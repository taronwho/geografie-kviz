// Přání nových tvorů do Hnízda v databázi (blok 113 v supabase/schema.sql, docs/sovicka/119-prani-tvoru.md): nejvýš tři čekající přání,
// stejný tvor napsaný různě je jeden, sprosté slovo a odkaz neprojdou, stav nastaví jen správce a hráč ho uvidí, cizí přání nejdou číst
// ani mazat, export dat a smazání účtu. Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_prani_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const available = spawnSync('psql', args('postgres', 'select 1'), { encoding: 'utf8' }).status === 0;
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const as = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const json = (r) => { assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); assert.match(r.stderr, re); };
const add = (uid, text) => as(uid, `select nest_wish_add('${text.replace(/'/g, "''")}');`);
const mine = (uid) => json(as(uid, 'select nest_wishes_mine();'));
const list = (uid) => json(as(uid, 'select dev_nest_wishes();'));
const set = (uid, key, status, from, user) => as(uid, `select dev_nest_wish_set('${key}', '${status}', ${from ? `'${from}'` : 'null'}, ${user ? `'${user}'` : 'null'});`);

test('přání tvorů v databázi', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    const created = psql('postgres', `create database ${dbName}`);
    assert.equal(created.status, 0, created.stderr);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(`do $$ begin if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
        if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if; end $$;
        create schema auth; create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
        create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
        grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);
    // Schéma dvakrát: opakované spuštění projde
    for (let i = 0; i < 2; i++) { const r = psql(dbName, '', path.join(__dirname, '..', 'supabase', 'schema.sql')); assert.equal(r.status, 0, r.stderr); }
    const [JANA, PETR, EVA, SPRAVCE] = [1, 2, 3, 9].map(id);
    [[JANA, 'Jana'], [PETR, 'Petr'], [EVA, 'Eva'], [SPRAVCE, 'Správce']].forEach(([uid, name]) => {
        q(`insert into auth.users (id, email) values ('${uid}', '${uid.slice(-2)}@example.com'); insert into profiles (id, display_name) values ('${uid}', '${name}') on conflict (id) do update set display_name = excluded.display_name;`);
    });
    q(`insert into dev_admins (user_id) values ('${SPRAVCE}')`);

    await t.test('hráč: tři přání, duplicita, kontrola textu', () => {
        // Uzávěrka 30. 12. 2026 23:59 v Praze; pro ostatní kroky se posune, ať test nezávisí na dnešku
        assert.equal(q("select nest_wish_until() at time zone 'Europe/Prague'"), '2026-12-31 00:00:00');
        const until = (when) => q(`create or replace function nest_wish_until() returns timestamptz language sql immutable as $$ select timestamptz '${when}' $$`);
        until('2020-01-01');
        assert.equal(mine(JANA).open, false);
        denied(add(JANA, 'Krab'), /do 30\. prosince/);
        until('2099-01-01');
        assert.deepEqual(mine(JANA), { max: 3, open: true, items: [] });
        assert.equal(json(add(JANA, '  Rys   ostrovní ')).items[0].text, 'Rys ostrovní');
        denied(add(JANA, 'RYS-OSTROVNI'), /už tu máš/);
        json(add(JANA, 'Ledoun'));
        assert.equal(json(add(JANA, 'Triceratops')).items.length, 3);
        denied(add(JANA, 'Krab'), /nejvýš tři/);
        for (const bad of ['x', '!!', '<b>krab</b>', 'krab@web.cz', 'https://krab.cz', '[krab]', 'k'.repeat(41)]) denied(add(PETR, bad), /Napiš/);
        denied(add(PETR, 'kurva'), /Tohle napsat nejde/);
        assert.equal(mine(PETR).items.length, 0);
    });
    await t.test('hráč nečte tabulky, cizí přání nesmaže a správcovské funkce nemá', () => {
        denied(as(PETR, 'select * from nest_wishes;'), /permission denied/);
        denied(as(PETR, 'select dev_nest_wishes();'), /dev_admins/);
        denied(set(PETR, 'triceratops', 'done'), /dev_admins/);
        denied(as('', 'select nest_wishes_mine();'), /Přihlas se/);
        denied(psql(dbName, 'set role anon; select nest_wishes_mine();'), /permission denied/);
        const first = mine(JANA).items[0];
        json(as(PETR, `select nest_wish_remove(${first.id});`));
        assert.equal(mine(JANA).items.length, 3);
    });
    await t.test('správce: součet podle tvora, stav a co s ním hráč uvidí', () => {
        json(add(PETR, 'triceratops'));
        json(add(EVA, 'Triceratops'));
        const rows = list(SPRAVCE);
        assert.deepEqual([rows[0].key, rows[0].text, rows[0].n, rows[0].status], ['triceratops', 'Triceratops', 3, 'open']);
        assert.deepEqual(rows[0].who.map(p => p.name), ['Jana', 'Petr', 'Eva']);
        assert.equal(rows[0].who[0].id, JANA);
        assert.equal(json(set(SPRAVCE, 'triceratops', 'plan')).find(r => r.key === 'triceratops').status, 'plan');
        assert.equal(mine(JANA).items[2].status, 'plan');
        denied(add(JANA, 'Krab'), /nejvýš tři/);
        // Splněné jen jednomu hráči: ostatním se dál chystá a přehled má dva řádky
        json(set(SPRAVCE, 'triceratops', 'done', 'plan', JANA));
        assert.deepEqual(list(SPRAVCE).filter(r => r.key === 'triceratops').map(r => [r.status, r.n]), [['plan', 2], ['done', 1]]);
        assert.equal(mine(JANA).items[2].status, 'done');
        // Splněné se dál počítá do tří a smazat nejde; za přání, které nejde, je místo na jiné
        denied(add(JANA, 'Krab'), /nejvýš tři/);
        json(as(JANA, `select nest_wish_remove(${mine(JANA).items[2].id});`));
        assert.equal(mine(JANA).items.length, 3);
        denied(add(JANA, 'Triceratops'), /už tu máš/);
        json(set(SPRAVCE, 'rys ostrovni', 'no'));
        assert.equal(json(add(JANA, 'Krab')).items.length, 4);
        denied(add(JANA, 'Rys ostrovní'), /nejvýš tři/);
        json(set(SPRAVCE, 'triceratops', 'done', 'plan'));
        assert.deepEqual(list(SPRAVCE).filter(r => r.key === 'triceratops').map(r => [r.status, r.n]), [['done', 3]]);
        json(set(SPRAVCE, 'krab', 'plan'));
        assert.equal(json(add(PETR, 'Krab')).items[1].status, 'plan', 'chystaný tvor se chystá i dalšímu hráči');
        denied(set(SPRAVCE, 'nic takového', 'plan'), /už neexistuje/);
        denied(set(SPRAVCE, 'krab', 'jiny'), /Neznámý stav/);
    });
    await t.test('převod ze schématu 113: stav tvora přejde na přání', () => {
        q(`drop function dev_nest_wish_set(text, text, text, uuid); alter table nest_wishes drop column status;
            create table nest_wish_states (key text primary key, status text not null); insert into nest_wish_states values ('ledoun', 'plan')`);
        for (let i = 0; i < 2; i++) { const r = psql(dbName, '', path.join(__dirname, '..', 'supabase', 'aktualizace-113-na-114.sql')); assert.equal(r.status, 0, r.stderr); }
        assert.deepEqual(mine(JANA).items.map(w => w.status), ['open', 'plan', 'open', 'open']);
    });
    await t.test('export dat a smazání účtu', () => {
        const out = json(as(JANA, 'select export_my_data();'));
        assert.deepEqual(out.hnizdo_prani.map(w => w.tvor), ['Rys ostrovní', 'Ledoun', 'Triceratops', 'Krab']);
        q(`delete from profiles where id = '${JANA}'`);
        assert.equal(q(`select count(*) from nest_wishes where user_id = '${JANA}'`), '0');
    });
});
