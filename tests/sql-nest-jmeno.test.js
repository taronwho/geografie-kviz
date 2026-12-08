// Jméno tvora jde s ním k jinému majiteli (blok 68 v supabase/schema.sql, docs/sovicka/33-vymeny.md a 34-burza.md): dárek kamarádovi,
// výměna i Burza nesou jméno (name, nameAt) a rodné jméno (rn), rozpracované přejmenování (nz) zmizí, nebezpečné či dlouhé jméno se
// vyprázdní, vejce jméno nemá. Hledání na Burze najde tvora i podle jména (bez diakritiky). Už uložené dárky se nemění.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_jmeno_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const as = (uid, sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const json = (r) => JSON.parse(ok(r).stdout.trim().split('\n').pop());
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const nest = (uid, h) => q(`insert into bonus_progress (user_id, data, updated_at) values ('${uid}', jsonb_build_object('hnizdo', ${lit(h)}), now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = excluded.updated_at`);
// Každá nabídka v testu jako by byla z jiného dne (denní limit hlídá jiný test)
const offer = (uid, key, kind, creature, price = { f: 100 }) => {
    q(`update nest_market set created_at = created_at - interval '1 day' where created_at > now() - interval '1 hour'`);
    return as(uid, `select nest_market_offer('${key}', '${kind}', '${creature}', null, ${lit(price)}, 'bezne', 'fixed', null);`);
};
const find = (uid, f) => json(as(uid, `select nest_market_find(null, 0, ${lit(f)})`));
const carried = (c) => ({ name: c.name, nameAt: c.nameAt, rn: c.rn, nz: c.nz });

const NZ = { n: 'Plamínek', d: '2026-12-07' };
const adult = (name, extra = {}) => ({ sp: 'kalous', hatched: '2026-09-01', w: 'forest', adult: '2026-11-01', name, nameAt: 1765000000000, ...extra });

test('SQL: jméno tvora při dárku, výměně a na Burze (blok 68)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    for (let run = 0; run < 2; run++) ok(psql(dbName, '', schema));
    q(Array.from({ length: 4 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    // 1 a 2 jsou přátelé (dárek a výměna), 3 kupuje na Burze
    q(`insert into friendships (user_id, friend_id) values ('${id(1)}', '${id(2)}'); update friendships set status = 'accepted' where user_id = '${id(1)}' and friend_id = '${id(2)}';`);
    nest(id(1), { base: { f: 100 }, c: {
        jiskra: adult('Jiskra', { rn: 'Jiskřička', nz: NZ }),
        zly: adult('<b>zlý</b>', { rn: 'a\u0007b' }),
        vejce: { sp: '', hatched: '', w: 'sklad', eg: { s: 'ovalne-hladke', c: 'kremova' }, name: 'Nemá', rn: 'Nemá' },
        vymena: adult('Výměnka', { nz: NZ }),
        luna: adult('Luna', { rn: 'Lunka', nz: NZ }),
        stoural: adult('Šťoural'),
        dlouhy: adult('x'.repeat(17)),
        mlady: { sp: 'sycek', hatched: '2026-11-20', w: 'nest', name: 'Pírko', nameAt: 1765000000000, rn: 'Pírko', nz: NZ, done: { jidlo: '2026-12-05' } }
    } });
    nest(id(2), { base: { f: 100 }, c: { oplatka: adult('Oplátka', { rn: 'Malá', nz: NZ }) } });
    nest(id(3), { base: { f: 20000 }, c: {} });

    await t.test('pomocné funkce: ověřené jméno, rn zůstane, nz zmizí, vejce bez jména; klient je volat nesmí', () => {
        const carry = (c) => JSON.parse(q(`select nest_carry_creature(${lit(c)})`));
        assert.deepEqual(carried(carry(adult('Jiskra', { rn: 'Jiskřička', nz: NZ }))), { name: 'Jiskra', nameAt: 1765000000000, rn: 'Jiskřička', nz: undefined });
        for (const bad of ['<b>', 'a&b', 'a"b', 'a`b', 'a\\b', 'a{b', 'a}b', 'tab\tu', 'x'.repeat(17), '', '   ']) {
            assert.deepEqual(carried(carry(adult(bad, { rn: bad }))), { name: '', nameAt: 0, rn: undefined, nz: undefined }, JSON.stringify(bad));
        }
        assert.deepEqual(carried(carry(adult(5))), { name: '', nameAt: 0, rn: undefined, nz: undefined }, 'jméno musí být text');
        assert.equal(carry(adult('  Sova Bubu  ')).name, 'Sova Bubu', 'mezery okolo se oříznou');
        assert.equal(carry(adult('Ž'.repeat(16))).name, 'Ž'.repeat(16), '16 znaků i s diakritikou');
        assert.deepEqual(carried(carry({ sp: '', hatched: '', eg: { s: 'ovalne-hladke' }, name: 'Nemá', nameAt: 5, rn: 'Nemá' })), { name: '', nameAt: 0, rn: undefined, nz: undefined }, 'vejce jméno nemá');
        assert.equal(q(`select nest_fold('Šťastná Žluťoučká Ďáblice 7')`), 'stastna zlutoucka dablice 7');
        for (const sql of [`select nest_carry_creature('{}')`, `select nest_carry_name('"a"')`, `select nest_fold('a')`]) {
            assert.match(as(id(1), sql).stderr, /permission denied/);
        }
    });

    await t.test('dárek kamarádovi: jméno a rodné jméno jdou s tvorem, nz ne; nebezpečné jméno se vyprázdní, vejce bez jména', () => {
        ok(as(id(1), `select nest_gift_send('${id(2)}', 'dar-jiskra', 'jiskra')`));
        ok(as(id(1), `select nest_gift_send('${id(2)}', 'dar-zly', 'zly')`));
        ok(as(id(1), `select nest_gift_send('${id(2)}', 'dar-vejce', 'vejce')`));
        const gift = (key) => JSON.parse(q(`select payload -> 'c' from nest_gifts where gift_key = '${key}'`));
        assert.deepEqual(carried(gift('dar-jiskra')), { name: 'Jiskra', nameAt: 1765000000000, rn: 'Jiskřička', nz: undefined });
        assert.deepEqual(carried(gift('dar-zly')), { name: '', nameAt: 0, rn: undefined, nz: undefined });
        assert.deepEqual(carried(gift('dar-vejce')), { name: '', nameAt: 0, rn: undefined, nz: undefined });
        // Příjemce ve schránce vidí dárek se jménem
        assert.ok(JSON.stringify(json(as(id(2), 'select nest_gift_inbox()'))).includes('"Jiskra"'), 'schránka nese jméno');
        // Už uložený dárek (z doby před blokem 68) se nemění: trigger hlídá jen nové a změněné řádky
        q(`alter table nest_gifts disable trigger nest_gifts_carry_names;
            update nest_gifts set payload = jsonb_set(payload, '{c,name}', '""') where gift_key = 'dar-jiskra';
            alter table nest_gifts enable trigger nest_gifts_carry_names;
            update nest_gifts set status = status where gift_key = 'dar-jiskra';`);
        assert.equal(gift('dar-jiskra').name, '', 'změna stavu payload nepřepíše');
    });

    await t.test('výměna: obě strany nesou jméno a rodné jméno, nz zmizí', () => {
        const offered = json(as(id(1), `select nest_trade_offer('${id(2)}', 'vym-1', 'vymena', 'oplatka')`));
        assert.deepEqual(carried(offered.payload.c), { name: 'Výměnka', nameAt: 1765000000000, rn: undefined, nz: undefined });
        const done = json(as(id(2), `select nest_trade_accept('${offered.id}', 'vym-b1', 'oplatka')`));
        assert.equal(done.status, 'accepted');
        const back = JSON.parse(q(`select back_payload -> 'c' from nest_trades where id = '${offered.id}'`));
        assert.deepEqual(carried(back), { name: 'Oplátka', nameAt: 1765000000000, rn: 'Malá', nz: undefined });
    });

    await t.test('Burza: nabídka i koupě nesou jméno, hledání najde jméno bez diakritiky, u vejce jméno není', () => {
        const luna = json(offer(id(1), 'luna-1', 'tvor', 'luna'));
        assert.deepEqual(carried(luna.payload.c), { name: 'Luna', nameAt: 1765000000000, rn: 'Lunka', nz: undefined });
        const young = json(offer(id(1), 'mlady-1', 'mlady', 'mlady'));
        assert.deepEqual([young.payload.c.name, young.payload.c.rn, young.payload.c.nz, young.payload.c.done], ['Pírko', 'Pírko', undefined, { jidlo: '2026-12-05' }]);
        const stoural = json(offer(id(1), 'stoural-1', 'tvor', 'stoural'));
        assert.equal(stoural.payload.c.name, 'Šťoural');
        const long = json(offer(id(1), 'dlouhy-1', 'tvor', 'dlouhy'));
        assert.deepEqual([long.payload.c.name, long.payload.c.nameAt], ['', 0], 'dlouhé jméno se vyprázdní');
        const ids = (f) => find(id(3), { q: true, ...f }).rows.map(r => r.id);
        assert.deepEqual(ids({ n: ['luna'] }), [luna.id]);
        assert.deepEqual(ids({ n: ['stou'] }), [stoural.id], 'bez diakritiky, i část jména');
        assert.deepEqual(ids({ n: ['pirko'] }), [young.id], 'mladý tvor');
        assert.deepEqual(ids({ n: ['luna', 'x'] }), [], 'každé slovo musí být ve jméně');
        assert.deepEqual(ids({ n: ["luna'; drop table nest_market; --"] }), [], 'neplatné slovo nic');
        assert.deepEqual(ids({ n: ['l'.repeat(17)] }), []);
        // Koupě: kupující dostane tvora se jménem
        const bought = json(as(id(3), `select nest_market_buy('${luna.id}', 0)`));
        assert.deepEqual(carried(bought.payload.c), { name: 'Luna', nameAt: 1765000000000, rn: 'Lunka', nz: undefined });
        assert.equal(q(`select payload -> 'c' ->> 'name' from nest_market where id = '${luna.id}'`), 'Luna', 'prodaná nabídka jméno drží');
    });
});
