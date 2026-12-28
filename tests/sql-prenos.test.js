// Převod hry na novou adresu na serveru (PostgreSQL 16, schéma 125, docs/sovicka/158-prevod-na-novou-adresu.md): balík uloží a vyzvedne i hráč
// bez účtu, k tabulce se nedostane nikdo, stropy velikosti a počtu, platnost 48 hodin, opakované vyzvednutí, potvrzení a úklid.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_prenos_${process.pid}`;
const args = (db) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1'];
const psql = (db, sql, file) => spawnSync('psql', [...args(db), ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const USER = '11111111-1111-4111-8111-111111111111';
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const denied = (r, message) => { assert.notEqual(r.status, 0, message || 'mělo selhat'); return r.stderr; };
const asAnon = (sql) => psql(dbName, `set role anon; ${sql}`);
const asUser = (sql) => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${USER}', false); ${sql}`);
const call = (role, sql) => { const r = role(`select coalesce(to_jsonb(${sql}), 'null');`); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };
const id = (n) => n.toString(16).padStart(64, '0');
// Balík: hlavička MP, verze 1, příznak a zbytek
const pack = (size = 200, fill = 7) => { const bytes = Buffer.alloc(size, fill); bytes[0] = 77; bytes[1] = 80; bytes[2] = 1; bytes[3] = 1; return bytes.toString('base64'); };
const save = (role, n, data = pack()) => call(role, `prenos_ulozit('${id(n)}', '${data}')`);
// Velký balík se do příkazové řádky nevejde, pošle se souborem
const saveBig = (n, size) => {
    const file = path.join(os.tmpdir(), `prenos-${process.pid}.sql`);
    fs.writeFileSync(file, `set role anon;\nselect prenos_ulozit('${id(n)}', '${pack(size)}');\n`);
    try { const r = psql(dbName, '', file); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim()); } finally { fs.unlinkSync(file); }
};
const HOURS = 3600000;

const bootstrap = `
do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated, public;`;

test('SQL: převod hry na novou adresu', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');
    for (let run = 0; run < 2; run++) { const r = psql(dbName, '', schema); assert.equal(r.status, 0, r.stderr); }
    assert.ok(Number(q('select schema_version()')) >= 125);

    await t.test('host i přihlášený: uložit, vyzvednout kolikrát chce, potvrdit a zjistit stav', () => {
        for (const [role, n] of [[asAnon, 1], [asUser, 2]]) {
            assert.equal(call(role, `prenos_stav('${id(n)}')`), null, 'neznámý převod');
            assert.equal(call(role, `prenos_vyzvednout('${id(n)}')`), null);
            const saved = save(role, n, pack(5000, n));
            assert.equal(saved.ok, true);
            assert.ok(Math.abs(saved.do - Date.now() - 48 * HOURS) < 5 * 60000, 'platí 48 hodin');
            for (let i = 0; i < 3; i++) assert.equal(call(role, `prenos_vyzvednout('${id(n)}')`).data, pack(5000, n), `vyzvednutí ${i + 1}`);
            const before = call(role, `prenos_stav('${id(n)}')`);
            assert.deepEqual([before.platne, before.prevzato, before.do], [true, null, saved.do]);
            assert.equal(call(role, `prenos_potvrdit('${id(n)}')`), true);
            const after = call(role, `prenos_stav('${id(n)}')`);
            assert.ok(after.platne && Math.abs(after.prevzato - Date.now()) < 5 * 60000);
            // I po potvrzení jde balík vyzvednout znovu (na iPhonu ještě ikona na ploše) a druhé potvrzení čas nemění
            assert.equal(call(role, `prenos_vyzvednout('${id(n)}')`).data, pack(5000, n));
            q('select pg_sleep(0.05)');
            assert.equal(call(role, `prenos_potvrdit('${id(n)}')`), true);
            assert.equal(call(role, `prenos_stav('${id(n)}')`).prevzato, after.prevzato);
        }
        assert.equal(call(asAnon, `prenos_potvrdit('${id(99)}')`), false, 'neznámý převod nejde potvrdit');
    });

    await t.test('stejný kód balík přepíše novějším a platnost začne znovu, převzatý se nepřepíše', () => {
        save(asAnon, 10, pack(300, 1));
        q(`update prenosy set expires_at = now() + interval '1 hour', saved_at = now() - interval '47 hours' where id = '${id(10)}'`);
        const again = save(asAnon, 10, pack(400, 2));
        assert.ok(again.ok && again.do - Date.now() > 47 * HOURS);
        assert.equal(call(asAnon, `prenos_vyzvednout('${id(10)}')`).data, pack(400, 2));
        assert.equal(q(`select size || ' ' || uploads from prenosy where id = '${id(10)}'`), '400 2');
        call(asAnon, `prenos_potvrdit('${id(10)}')`);
        const late = save(asAnon, 10, pack(500, 3));
        assert.deepEqual([late.ok, late.duvod], [false, 'prevzato']);
        assert.ok(late.prevzato > 0, 'stará adresa se dozví, kdy');
        assert.equal(call(asAnon, `prenos_vyzvednout('${id(10)}')`).data, pack(400, 2));
    });

    await t.test('špatný tvar se neuloží', () => {
        const count = q('select count(*) from prenosy');
        const bad = [[`'x'`, `'${pack()}'`], [`'${'A'.repeat(64)}'`, `'${pack()}'`], ['null', `'${pack()}'`], [`'${id(20)}'`, 'null'], [`'${id(20)}'`, `''`], [`'${id(20)}'`, `'není base64!'`],
            [`'${id(20)}'`, `'${Buffer.alloc(200, 7).toString('base64')}'`], [`'${id(20)}'`, `'${pack(32)}'`], [`'${id(20)}'`, `'${Buffer.concat([Buffer.from([77, 80, 2, 1]), Buffer.alloc(100)]).toString('base64')}'`]];
        for (const [key, data] of bad) assert.deepEqual(call(asAnon, `prenos_ulozit(${key}, ${data})`), { ok: false, duvod: 'tvar' }, `${key.slice(0, 20)} ${data.slice(0, 20)}`);
        for (const fn of ['prenos_vyzvednout', 'prenos_stav']) for (const key of ['null', `''`, `'; drop table prenosy'`]) assert.equal(call(asAnon, `${fn}(${key})`), null);
        assert.equal(q('select count(*) from prenosy'), count);
    });

    await t.test('velikost jednoho balíku: 3 MB projdou celé, víc ne', () => {
        const max = 3 * 1024 * 1024;
        assert.equal(saveBig(30, max).ok, true);
        assert.equal(q(`select octet_length(data) = ${max} and size = ${max} from prenosy where id = '${id(30)}'`), 't');
        assert.deepEqual(saveBig(31, max + 3), { ok: false, duvod: 'velke' });
        assert.deepEqual(saveBig(31, max * 2), { ok: false, duvod: 'velke' });
        q(`delete from prenosy where id = '${id(30)}'`);
    });

    await t.test('stropy: 60 MB dohromady, 2000 nových balíků za den, 200 uložení pod jedním kódem', () => {
        q(`insert into prenosy (id, data, size) select lpad(to_hex(1000 + n), 64, '0'), '\\x00', 3000000 from generate_series(1, 20) n`);
        assert.deepEqual([save(asAnon, 40, pack(90000)).ok], [true], 'pod stropem ještě projde');
        q(`insert into prenosy (id, data, size) values ('${id(2000)}', '\\x00', 2800000)`);
        assert.deepEqual(save(asAnon, 41, pack(90000)), { ok: false, duvod: 'plno' });
        assert.equal(save(asAnon, 40, pack(80000)).ok, true, 'vlastní balík se do stropu nepočítá dvakrát');
        q(`delete from prenosy where size > 1000000`);
        q(`insert into prenosy (id, data, size) select lpad(to_hex(10000 + n), 64, '0'), '\\x00', 1 from generate_series(1, 2000 - (select count(*) from prenosy)::integer) n`);
        assert.deepEqual(save(asAnon, 42), { ok: false, duvod: 'plno' });
        assert.equal(save(asAnon, 40).ok, true, 'rozdělaný převod se obnoví i v plném dni');
        q(`update prenosy set created_at = now() - interval '25 hours' where size = 1`);
        assert.equal(save(asAnon, 42).ok, true, 'druhý den zase jde');
        q(`update prenosy set uploads = 200 where id = '${id(42)}'`);
        assert.deepEqual(save(asAnon, 42), { ok: false, duvod: 'casto' });
    });

    await t.test('vypršení: po 48 hodinách se nevyzvedne, úklid smaže data a převzatý řádek nechá 90 dní', () => {
        q('delete from prenosy');
        save(asAnon, 50); save(asAnon, 51); save(asAnon, 52);
        call(asAnon, `prenos_potvrdit('${id(51)}')`);
        call(asAnon, `prenos_potvrdit('${id(52)}')`);
        q(`update prenosy set expires_at = now() - interval '1 second'; update prenosy set taken_at = now() - interval '91 days' where id = '${id(52)}'`);
        assert.equal(call(asAnon, `prenos_vyzvednout('${id(50)}')`), null, 'prošlý balík server nevydá ani před úklidem');
        assert.equal(call(asAnon, `prenos_stav('${id(50)}')`).platne, false);
        save(asAnon, 53); // úklid proběhne při uložení dalšího balíku
        assert.equal(q(`select string_agg(right(id, 2) || ':' || (data is null) || ':' || size, ' ' order by id) from prenosy where id <> '${id(53)}'`), `${id(51).slice(-2)}:true:0`);
        const taken = call(asAnon, `prenos_stav('${id(51)}')`);
        assert.ok(!taken.platne && taken.prevzato > 0, 'převzetí se stará adresa dozví i později');
        // Prošlý nepřevzatý kód jde použít znovu
        assert.equal(save(asAnon, 50).ok, true);
    });

    await t.test('tabulka je zavřená: přes API ji nikdo nečte ani nemění, úklid není k zavolání', () => {
        for (const role of [asAnon, asUser]) {
            denied(role('select * from prenosy;'));
            denied(role('select count(*) from prenosy;'));
            denied(role(`insert into prenosy (id) values ('${id(60)}');`));
            denied(role('update prenosy set taken_at = now();'));
            denied(role('delete from prenosy;'));
            denied(role('truncate prenosy;'));
            denied(role('select prenos_uklid();'));
            denied(role('select prenos_ms(now());'));
        }
        assert.equal(q(`select relrowsecurity from pg_class where relname = 'prenosy'`), 't');
        // Funkce s právy majitele mají pevnou cestu ke schématu
        assert.equal(q(`select count(*) from pg_proc where proname like 'prenos\\_%' and not coalesce(array_to_string(proconfig, ','), '') like '%search_path=public%'`), '0');
    });
});
