// Hnízdo, oddíl 49 v databázi (PostgreSQL 16, supabase/schema.sql): nákup víc kusů v Tržnici zapíše jen počítadla zařízení
// (dev.f útrata, dev.b nákupy), takže zůstatek na serveru (nest_market_wallet) sedí s aplikací (Nest.balance) i pro víc kusů,
// po sloučení dvou zařízení i po prodeji. Schéma se kvůli tomu nemění.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Nest = require('../nest.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_trznice_nakup_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const q = (sql) => ok(psql(dbName, sql)).stdout.trim();
const lit = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
const wallet = (uid) => JSON.parse(q(`select nest_market_wallet('${uid}')`));
const nest = (uid, h) => q(`insert into bonus_progress (user_id, data, updated_at) values ('${uid}', jsonb_build_object('hnizdo', ${lit(h)}), now() - interval '1 minute')
    on conflict (user_id) do update set data = excluded.data, updated_at = excluded.updated_at`);

const DAY = '2026-12-14';
const NOW = Date.UTC(2026, 11, 14, 10);
const player = (me) => Nest.parse({
    v: Nest.VERSION, seed: 'nakup', start: Nest.addDays(DAY, -30), offer: { n: 0, next: '' }, c: {},
    x: {}, g: { 'test|start': { d: Nest.addDays(DAY, -2), f: 300, i: { brouci: 4 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me, play: { d: '', n: 0 }
});
const buy = (s, itemId, n) => { const r = Nest.buyItem(s, itemId, DAY, n); assert.equal(r.ok, true, r.reason); return r.state; };

test('SQL: zůstatek na serveru po nákupu víc kusů v Tržnici (oddíl 49)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    ok(psql(dbName, '', path.join(__dirname, '..', 'supabase', 'schema.sql')));
    q(`insert into auth.users (id, email) values ('${id(1)}', 'u1@example.com');`);

    const same = (s, label) => {
        nest(id(1), s);
        const w = wallet(id(1));
        const bal = Nest.balance(s);
        assert.equal(Number(w.f), bal.feathers, `${label}: peříčka`);
        const items = Object.fromEntries(Object.entries(w.i).map(([k, n]) => [k, Number(n)]).filter(([, n]) => n > 0));
        assert.deepEqual(items, bal.items, `${label}: věci`);
    };

    await t.test('víc kusů na jednom zařízení, na dvou zařízeních a po prodeji', () => {
        const start = player('dprvni');
        same(start, 'na začátku');
        // 5 žížal (30), 3 čaje (36), 2 vitamíny (160) na prvním zařízení
        const a = buy(buy(buy(start, 'zizalky', 5), 'bylinkovy-caj', 3), 'vitaminy', 2);
        assert.deepEqual(a.dev.dprvni, { f: 226, b: { zizalky: 5, 'bylinkovy-caj': 3, vitaminy: 2 }, u: {} });
        same(a, 'jedno zařízení');
        // Druhé zařízení ze stejného výchozího stavu koupí 4 žížaly (24); po sloučení platí oba nákupy jednou
        const b = buy(Nest.parse({ ...JSON.parse(JSON.stringify(start)), me: 'ddruhe' }), 'zizalky', 4);
        const both = Nest.merge(a, b, DAY, NOW);
        assert.deepEqual([Nest.balance(both).feathers, Nest.balance(both).items.zizalky], [300 - 226 - 24, 9]);
        same(both, 'dvě zařízení');
        same(Nest.merge(both, a, DAY, NOW), 'opakované sloučení');
        // Prodej 3 žížal ubere dev.u, peříčka jsou odměna pod klíčem trhp|…
        const sold = Nest.sellItem(both, 'zizalky', 3, DAY, NOW);
        assert.equal(sold.ok, true, sold.reason);
        same(sold.state, 'po prodeji');
    });
});
