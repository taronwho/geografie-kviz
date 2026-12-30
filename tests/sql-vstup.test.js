// Vstup do účtu na serveru (PostgreSQL 16, schéma 141, docs/sovicka/189-vstup-do-uctu.md): první přezdívka není jméno z Googlu, souhlas
// se zapíše jen s potvrzeným věkem, k tabulce se nedostane nikdo a úklid maže podle dob v zásadách.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_vstup_${process.pid}`;
const args = (db) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1'];
const psql = (db, sql, file) => spawnSync('psql', [...args(db), ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const USER = '11111111-1111-4111-8111-111111111111';
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const denied = (r, message) => { assert.notEqual(r.status, 0, message || 'mělo selhat'); return r.stderr; };
const asUser = (sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${USER}', false); ${sql}`);
const last = (r) => { assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };

const bootstrap = `
do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated, public;`;

test('SQL: vstup do účtu', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    for (let run = 0; run < 2; run++) { const r = psql(dbName, '', schema); assert.equal(r.status, 0, r.stderr); }
    assert.ok(Number(q('select schema_version()')) >= 142);
    q(`insert into auth.users (id, email, raw_user_meta_data) values ('${USER}', 'jana.novakova@example.com', '{"full_name": "Jana Nováková"}')`);

    await t.test('nový účet má neutrální přezdívku', () => {
        assert.match(q(`select display_name from profiles where id = '${USER}'`), /^Hráč \d{4}$/);
    });

    await t.test('souhlas: bez věku nic, přihlášenému se zapíše verze a starší ji nepřepíše', () => {
        assert.deepEqual(last(asUser('select my_terms();')), { version: null });
        assert.match(denied(asUser("select accept_terms('2026-12-31', false);")), /od 16 let/);
        assert.match(denied(asUser("select accept_terms('2026-12-31', null);")), /od 16 let/);
        assert.match(denied(asUser("select accept_terms('cokoli', true);")), /Neplatná verze/);
        assert.deepEqual(last(asUser('select my_terms();')), { version: null });
        assert.deepEqual(last(asUser("select accept_terms('2026-12-31', true);")), { version: '2026-12-31' });
        assert.deepEqual(last(asUser("select accept_terms('2025-01-01', true);")), { version: '2026-12-31' });
        assert.deepEqual(last(asUser("select accept_terms('2027-06-01', true);")), { version: '2027-06-01' });
        denied(asUser('select * from account_terms;'), 'tabulka není čitelná');
        denied(psql(dbName, 'set role anon; select my_terms();'), 'bez přihlášení ne');
        denied(asUser('select osobni_uklid();'), 'úklid jen server');
        denied(asUser('select * from report_push_items();'), 'upozornění jen server');
        assert.equal(last(asUser('select export_my_data();')).souhlas.podminky, '2027-06-01');
    });

    await t.test('úklid smaže jen to, čemu vypršela doba', () => {
        q("insert into client_errors (hash, message) values ('a', 'stará'), ('b', 'nová')");
        q("update client_errors set created_at = now() - interval '91 days' where hash = 'a'");
        q("update client_errors set created_at = now() - interval '89 days' where hash = 'b'");
        q('select osobni_uklid()');
        assert.equal(q('select string_agg(message, \',\') from client_errors'), 'nová');
    });

    await t.test('smazání účtu odnese i souhlas', () => {
        asUser('select delete_my_account();');
        assert.equal(q('select count(*) from account_terms'), '0');
    });
});
