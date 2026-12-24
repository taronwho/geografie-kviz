// Dárek od Mudrlanta v databázi (PostgreSQL 16, blok 106 v supabase/schema.sql, docs/sovicka/34b-mudrlant.md a 101-vanocni-darek.md):
// 1. dárek v obalu s vlastní scénou dostane jen aplikace, která ji umí, starší vidí zástupce, kterého nejde přijmout ani odmítnout, po
// třech dnech dostane dárek každá, 2. úprava nepřijatého dárku (obsah, poznámka, obal, den a čas, dny v obsahu, verze, práva, hlášky)
// a opakovaná aktualizace. Čas v testu neběží: doručení se posune úpravou deliver_at. Spouští se jen když je dostupný psql a server.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_darek_uprava_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const available = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' }).status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const as = (uid, sql) => psql(dbName, `set timezone = 'Pacific/Auckland'; set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const json = (r) => JSON.parse(ok(r).stdout.trim().split('\n').pop());
const denied = (r, re) => { assert.notEqual(r.status, 0, `mělo selhat: ${r.stdout}`); assert.match(r.stderr, re); };
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const str = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const clock = (minutes) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date(Date.now() + minutes * 60000)).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};
const today = clock(0).slice(0, 10);
const ADMIN = id(1);
const box = (raw) => Nest.boxBuild(raw).payload;
const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }, today).payload.c;
const send = (to, payload, { kind = 'balicek', note = null, wrap = 'vanoce', when = null } = {}) => json(as(ADMIN, `select dev_nest_grant(${str(to)}, ${str(kind)}, ${lit(payload)}, ${str(note)}, ${str(wrap)}, ${str(when)});`));
const edit = (uid, g, change = {}) => {
    const c = { edits: g.edits || 0, kind: g.kind, payload: g.payload, note: g.note, wrap: g.wrap, when: null, ...change };
    return as(uid, `select dev_nest_grant_edit(${str(g.id)}, ${c.edits}, ${str(c.kind)}, ${lit(c.payload)}, ${str(c.note)}, ${str(c.wrap)}, ${str(c.when)});`);
};
const oldApp = (uid) => json(as(uid, 'select nest_gift_inbox();'));
const newApp = (uid, n = 1) => json(as(uid, `select nest_gift_inbox(${n});`));
const claim = (uid, gid) => as(uid, `select nest_gift_claim('${gid}');`);
const row = (gid) => JSON.parse(q(`select to_jsonb(x) from nest_admin_grants x where id = '${gid}'`));
const deliver = (gid, interval = '0 minutes') => q(`update nest_admin_grants set deliver_at = now() - interval '${interval}' where id = '${gid}'`);

test('SQL: dárek pro novou aplikaci a úprava dárku od Mudrlanta (blok 106)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(`do $$ begin
        if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
        if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    end $$;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated, public;`);
    const supabase = (name) => path.join(__dirname, '..', 'supabase', name);
    ok(psql(dbName, '', supabase('schema.sql')));
    q(Array.from({ length: 9 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    q(`insert into dev_admins (user_id) values ('${ADMIN}'), ('${id(9)}')`);

    await t.test('vánoční dárek: starší aplikace vidí zástupce, nová dárek, přijmout jde jen skutečný', () => {
        const g = send(id(2), box({ f: 55, i: { vitaminy: 2 }, e: [egg], u: { fifty: 1 } }), { note: 'Krásné Vánoce', when: clock(30) });
        assert.equal(oldApp(id(2)).in.length + newApp(id(2)).in.length, 0, 'před doručením o něm neví žádná');
        deliver(g.id);
        const wait = oldApp(id(2)).in;
        assert.equal(wait.length, 1);
        assert.notEqual(wait[0].id, g.id, 'zástupce má vlastní id');
        assert.equal(wait[0].id, oldApp(id(2)).in[0].id, 'pořád stejné');
        assert.match(wait[0].id, /^[0-9a-f]{8}-[0-9a-f-]{27}$/);
        assert.deepEqual([wait[0].system, wait[0].wrap, wait[0].kind, wait[0].status, wait[0].payload], [true, 'vanoce', 'balicek', 'sent', { v: 1, b: { f: 1 } }]);
        assert.match(wait[0].note, /^Překvapení ještě balím\. .*aplikace se sama načte znovu a dárek tu bude\.$/);
        assert.ok(wait[0].note.length <= 200);
        assert.ok(!('full' in wait[0]) && !JSON.stringify(wait).includes(g.id) && !JSON.stringify(wait).includes(g.key), 'o skutečném dárku nic neprozradí');
        assert.ok(Nest.giftRowView({ ...wait[0], system: true }), 'starší aplikace zástupce nakreslí');
        for (const name of ['claim', 'decline']) denied(as(id(2), `select nest_gift_${name}('${wait[0].id}');`), /Dárek se otevře až v nové verzi aplikace\./);
        denied(claim(id(3), wait[0].id), /Dárek neexistuje/);
        assert.equal(row(g.id).status, 'sent', 'dárek dál čeká celý');
        const real = newApp(id(2)).in;
        assert.equal(real.length, 1);
        assert.deepEqual([real[0].id, real[0].note, real[0].payload, real[0].full], [g.id, 'Krásné Vánoce', row(g.id).payload, {}]);
        assert.deepEqual(newApp(id(2), 0).in, wait, 'číslo 0 = starší aplikace');
        assert.equal(json(claim(id(2), g.id)).status, 'claimed');
        assert.equal(oldApp(id(2)).in.length, 0, 'po přijetí zástupce zmizí');
        assert.deepEqual(oldApp(id(2)).got.map(r => r.id), [g.id], 'přijatý dárek zná i starší aplikace na druhém zařízení');
        denied(claim(id(2), wait[0].id), /Dárek neexistuje/);
    });
    await t.test('po třech dnech dostane dárek každá aplikace, jiný obal hned, upozornění na telefon se nemění', () => {
        const g = send(id(3), box({ f: 10 }), { when: clock(30) });
        const plain = send(id(3), box({ f: 20 }), { wrap: 'mudrlant' });
        deliver(g.id, '2 days 23 hours');
        assert.deepEqual(oldApp(id(3)).in.map(r => r.id === g.id || r.id === plain.id), [false, true]);
        assert.equal(q(`select count(*) from nest_gift_push_items() where user_id = '${id(3)}' and dedupe_key like '%${plain.id}'`), '1');
        deliver(g.id, '3 days 1 minute');
        assert.deepEqual(oldApp(id(3)).in.map(r => r.id), [g.id, plain.id]);
        assert.equal(json(claim(id(3), g.id)).payload.b.f, 10);
    });
    await t.test('úprava naplánovaného: obsah, poznámka, obal i čas, dny podle dne doručení, id zůstane', () => {
        const day = (n) => Nest.addDays(today, n);
        const g = send(id(4), box({ f: 35, i: { vitaminy: 1 }, e: [egg] }), { note: 'Ahoj', when: `${day(3)}T12:00` });
        assert.equal(row(g.id).payload.b.e[0].got, day(3));
        // Jen poznámka: obsah z přehledu se vrátí beze změny, čas zůstane
        const first = json(edit(ADMIN, g, { note: ' Šťastné a veselé ' }));
        assert.deepEqual([first.id, first.note, first.payload, first.when, first.planned, first.edits, first.wrap], [g.id, 'Šťastné a veselé', g.payload, `${day(3)}T12:00`, true, 1, 'vanoce']);
        assert.ok(first.edited_at);
        // Nový den, obal a obsah, ve kterém je původní vejce (den doručení) i nově přidané (dnešek)
        const both = box({ f: 100, e: [first.payload.b.e[0], { ...egg, eg: { ...egg.eg, c: 'kremova' } }] });
        const second = json(edit(ADMIN, first, { payload: both, wrap: 'narozeniny', when: `${day(5)}T08:30` }));
        assert.deepEqual([second.when, second.wrap, second.payload.b.f, second.payload.b.e.map(e => e.got)], [`${day(5)}T08:30`, 'narozeniny', 100, [day(5), day(5)]]);
        // Zpátky na dřívější den a jiný druh obsahu
        const third = json(edit(ADMIN, second, { kind: 'egg', payload: { v: 1, c: second.payload.b.e[0] }, when: `${day(1)}T08:30` }));
        assert.deepEqual([third.kind, third.payload.c.got, third.edits], ['egg', day(1), 3]);
        assert.equal(oldApp(id(4)).in.length + newApp(id(4)).in.length, 0, 'hráč o něm pořád neví');
        // Hned: přijde teď, hráč dostane upravený obsah a správce ho vidí jako doručený
        const now = json(edit(ADMIN, third, { when: '' }));
        assert.equal(now.planned, false);
        assert.equal(now.payload.c.got, today);
        const got = newApp(id(4)).in;
        assert.deepEqual([got[0].id, got[0].note, got[0].payload.c.got], [g.id, 'Šťastné a veselé', today]);
        assert.equal(json(as(id(9), 'select dev_nest_mudrlant();')).grants.find(x => x.id === g.id).edits, 4);
        assert.equal(q(`select edited_by from nest_admin_grants where id = '${g.id}'`), ADMIN);
        assert.equal(q(`select count(*) from nest_gift_push_items() where user_id = '${id(4)}'`), '1');
    });
    await t.test('úprava doručeného: všechno kromě času, dokud ho hráč nemá', () => {
        const g = send(id(5), box({ f: 5 }), { wrap: 'mudrlant' });
        const next = json(edit(id(9), g, { payload: box({ f: 6, u: { serie: 1 } }), note: 'Od druhého správce', wrap: 'vanoce' }));
        assert.deepEqual([next.payload, next.note, next.wrap, next.when], [{ v: 4, b: { f: 6, u: { serie: 1 } } }, 'Od druhého správce', 'vanoce', null]);
        assert.notEqual(oldApp(id(5)).in[0].id, g.id, 'změněný obal platí i pro starší aplikaci');
        denied(edit(ADMIN, next, { when: clock(60) }), /Dárek už přišel, čas doručení změnit nejde\./);
        assert.equal(json(edit(ADMIN, next, { when: '' })).edits, 2, 'hned u doručeného nic nemění');
        denied(edit(ADMIN, next), /Dárek se mezitím změnil\. Načti přehled znovu\./);
        ok(claim(id(5), g.id));
        denied(edit(ADMIN, next, { edits: 2 }), /Dárek už je přijatý, upravit nejde\./);
        // Naplánovaný, který mezitím přišel: s původním časem se uloží
        const p = send(id(5), box({ f: 7 }), { when: clock(30) });
        deliver(p.id);
        const when = q(`select to_char(deliver_at at time zone 'Europe/Prague', 'YYYY-MM-DD"T"HH24:MI') from nest_admin_grants where id = '${p.id}'`);
        assert.equal(json(edit(ADMIN, p, { note: 'Ještě stihnuto', when })).note, 'Ještě stihnuto');
    });
    await t.test('kontroly: práva, obsah, poznámka, obal, čas a vyřízený dárek nic nezmění', () => {
        const g = send(id(6), box({ f: 5 }), { note: 'Původní', when: clock(600) });
        const before = row(g.id);
        denied(edit(id(6), g), /dev_admins/);
        denied(as('', `select dev_nest_grant_edit('${g.id}', 0, 'balicek', ${lit(g.payload)}, null, null, null);`), /./);
        denied(edit(ADMIN, { ...g, id: id(77) }), /Dárek od Mudrlanta neexistuje/);
        denied(edit(ADMIN, g, { payload: { v: 1, b: {} } }), /Balíček je prázdný/);
        denied(edit(ADMIN, g, { kind: 'nic' }), /./);
        denied(edit(ADMIN, g, { note: 'x'.repeat(201) }), /nejvýš 200 znaků/);
        denied(edit(ADMIN, g, { note: 'dva\nřádky' }), /nejvýš 200 znaků/);
        denied(edit(ADMIN, g, { wrap: 'podzim' }), /Neznámý vzhled dárku/);
        denied(edit(ADMIN, g, { when: clock(-5) }), /už byl/);
        denied(edit(ADMIN, g, { when: 'zítra' }), /Vyber platný den a čas/);
        assert.deepEqual(row(g.id), before, 'nic se nezměnilo');
        ok(as(ADMIN, `select dev_nest_grant_cancel('${g.id}');`));
        denied(edit(ADMIN, g), /Dárek už je zrušený, upravit nejde\./);
        const d = send(id(6), box({ f: 5 }), { wrap: 'mudrlant' });
        ok(as(id(6), `select nest_gift_decline('${d.id}');`));
        denied(edit(ADMIN, d), /Dárek už je odmítnutý, upravit nejde\./);
        for (const fn of ['nest_gift_wait_check(auth.uid(), null)', "nest_gift_wrap_app('vanoce')", `nest_gift_wait_id('${id(1)}')`, "nest_admin_when('')"]) denied(as(id(2), `select ${fn};`), /permission denied/);
    });
    await t.test('aktualizace jde spustit znovu a dárky zůstanou', () => {
        const before = q('select md5(string_agg(to_jsonb(x)::text, \'|\' order by x.id)) from nest_admin_grants x');
        ok(psql(dbName, '', supabase('aktualizace-105-na-106.sql')));
        assert.equal(q('select md5(string_agg(to_jsonb(x)::text, \'|\' order by x.id)) from nest_admin_grants x'), before);
        assert.ok(Number(q('select schema_version()')) >= 106);
        assert.equal(oldApp(id(5)).in.length, 1);
    });
});
