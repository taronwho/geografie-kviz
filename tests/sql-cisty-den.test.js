// Čistý den v databázi (PostgreSQL 16, bloky 92 a 96 v supabase/schema.sql, docs/sovicka/77-cisty-den.md): zápis jen přihlášeného
// hráče, jen dnešní pražský den (včerejší do 00:10), jen s dohraným Kvízem dne, jednou za den; pestré dárky podle hráče a dne
// (peříčka 10 / 15 / 20, materiál, posilovač, babička sova, ozdoba), balíček dne (Pískový jen s běžnými kartami s šancí 5 %, milníky
// 60, 120 a 360 dnů v řadě jednou za sérii), série, seznam pro kalendář, starší dny beze změny, export dat a odznak Čistý měsíc.
// Spouští se jen když je dostupný psql a server (viz tests/sql-rating.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Core = require('../quiz-core.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_cisty_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
// Pražský den a okamžik (jen testy: mudrlant.test_today a mudrlant.test_now)
const clock = (today, now) => `select set_config('mudrlant.test_today', '${today}', false), set_config('mudrlant.test_now', '${now || `${today} 12:00:00+01`}', false);`;
const as = (uid, sql, today = '2026-12-21', now = '') => psql(dbName, `set role authenticated; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${clock(today, now)} ${sql}`);
const json = (r) => { assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };
const claim = (uid, day, today = day, now = '') => as(uid, `select claim_clean_day('${day}');`, today, now);
const addDays = (day, n) => { const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Dohraný Kvíz dne (jako by ho hráč dohrál přes server)
const quizDone = (uid, days) => q(`insert into daily_quiz_results (user_id, day, answered, correct, score, bitmap, time_ms, finished_at)
    select '${uid}', d, 10, 10, 40, 1023, 30000, now() from unnest(array[${days.map(day => `'${day}'`).join(', ')}]::date[]) d on conflict do nothing`);

test('SQL: Čistý den (bloky 92 a 96)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    for (let run = 0; run < 2; run++) assert.equal(psql(dbName, '', schema).status, 0);
    q(Array.from({ length: 8 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    const [A, B, C, D] = [1, 2, 3, 4].map(id);

    await t.test('verze, odznak v katalogu a pomocné funkce klient nevolá', () => {
        assert.ok(Number(q('select schema_version()')) >= 96, 'pestré dárky Čistého dne jsou od schématu 96');
        assert.equal(q(`select 'cisty-mesic' = any (badge_catalog())`), 't');
        const group = Core.BADGE_GROUPS.find(g => g.id === 'cisty-mesic');
        assert.equal(q(`select array_to_string(tiers, ',') from badge_tiers() where grp = 'cisty-mesic'`), group.badges.map(b => b.id).join(','));
        for (const sql of [`select clean_day_feathers('${A}', '2026-12-21')`, `select clean_day_gifts('${A}', '2026-12-21')`, `select clean_day_pack_kind('${A}', '2026-12-21', 60)`, `select clean_day_items_ok('{}')`, 'select * from clean_days', `insert into clean_days (user_id, day, feathers, streak) values ('${A}', '2026-12-21', 40, 1)`]) {
            assert.match(as(A, sql).stderr, /permission denied/, sql);
        }
        // Host (anon) nic nezapíše ani nepřečte
        const anon = psql(dbName, `set role anon; ${clock('2026-12-21')} select claim_clean_day('2026-12-21');`);
        assert.match(anon.stderr, /permission denied/);
        assert.match(as('', `select claim_clean_day('2026-12-21');`).stderr, /Přihlas se/);
        assert.match(as('', `select clean_days_list('2026-12-01', '2026-12-31');`).stderr, /Přihlas se/);
    });

    await t.test('starší odměna (schéma 92, dny před blokem 96): podle hráče a dne, 20 / 30 / 40 peříček zhruba 40 / 35 / 25 %', () => {
        assert.equal(q(`select clean_day_feathers('${A}', '2026-12-21')`), q(`select clean_day_feathers('${A}', '2026-12-21')`));
        const rows = q(`select f || ':' || count(*) from (select clean_day_feathers(('00000000-0000-0000-0000-' || lpad(u::text, 12, '0'))::uuid, date '2026-01-01' + d) f
            from generate_series(1, 60) u, generate_series(0, 99) d) t group by f order by f`).split('\n').map(line => line.split(':').map(Number));
        assert.deepEqual(rows.map(([f]) => f), [20, 30, 40]);
        const total = rows.reduce((sum, [, n]) => sum + n, 0);
        const share = Object.fromEntries(rows.map(([f, n]) => [f, n / total]));
        assert.ok(Math.abs(share[20] - 0.4) < 0.03, `20: ${share[20]}`);
        assert.ok(Math.abs(share[30] - 0.35) < 0.03, `30: ${share[30]}`);
        assert.ok(Math.abs(share[40] - 0.25) < 0.03, `40: ${share[40]}`);
    });

    await t.test('dárky dne (blok 96): podle hráče a dne, peříčka 10 / 15 / 20, materiál vždy, posilovač, babička sova a ozdoba občas', () => {
        assert.equal(q(`select clean_day_gifts('${A}', '2026-12-21')::text`), q(`select clean_day_gifts('${A}', '2026-12-21')::text`));
        assert.notEqual(q(`select clean_day_gifts('${A}', '2026-12-21')::text`), q(`select clean_day_gifts('${B}', '2026-12-21')::text`));
        const rows = JSON.parse(q(`select jsonb_agg(clean_day_gifts(('00000000-0000-0000-0000-' || lpad(u::text, 12, '0'))::uuid, date '2026-01-01' + d))
            from generate_series(1, 60) u, generate_series(0, 99) d`));
        const n = rows.length;
        const share = (test) => rows.filter(test).length / n;
        const near = (x, want, tol, what) => assert.ok(Math.abs(x - want) < tol, `${what}: ${x}`);
        near(share(g => g.f === 10), 0.4, 0.03, '10 peříček');
        near(share(g => g.f === 15), 0.35, 0.03, '15 peříček');
        near(share(g => g.f === 20), 0.25, 0.03, '20 peříček');
        assert.ok(rows.every(g => [10, 15, 20].includes(g.f)));
        const MAT = ['vetvicky', 'mech', 'vlna'];
        const BETTER = ['vitaminy', 'zlaty-pamlsek', 'teply-kamen', 'lekarnicka'];
        const mats = (g) => MAT.reduce((sum, id) => sum + (g.i[id] || 0), 0);
        // Materiál je v každém dni (dárek 2: 2 nebo 3 kusy), druhý dárek je posilovač, babička, ozdoba, nebo 2 kusy jiného materiálu
        for (const g of rows) {
            const ids = Object.keys(g.i);
            assert.ok(ids.length === 2, JSON.stringify(g));
            assert.ok(ids.some(id => MAT.includes(id)), JSON.stringify(g));
            assert.ok(Object.values(g.i).every(k => Number.isInteger(k) && k >= 1 && k <= 3), JSON.stringify(g));
            const other = ids.filter(id => !MAT.includes(id));
            assert.ok(other.length <= 1 && other.every(id => [...BETTER, 'pomocnik-babicka-sova', 'ozdoba'].includes(id) && g.i[id] === 1), JSON.stringify(g));
            assert.ok(other.length ? mats(g) >= 2 && mats(g) <= 3 : mats(g) >= 4 && mats(g) <= 5, JSON.stringify(g));
        }
        near(share(g => BETTER.some(id => g.i[id])), 0.10, 0.02, 'posilovač');
        near(share(g => g.i['pomocnik-babicka-sova']), 0.01, 0.007, 'babička sova');
        near(share(g => g.i.ozdoba), 0.12, 0.02, 'ozdoba');
        near(share(g => g.i.vitaminy), 0.03, 0.012, 'vitamíny');
        near(rows.reduce((sum, g) => sum + mats(g), 0) / n, 4.04, 0.12, 'materiálu za den');
        near(rows.reduce((sum, g) => sum + g.f, 0) / n, 14.25, 0.6, 'peříček za den');
        assert.equal(q(`select bool_and(clean_day_items_ok(clean_day_gifts(('00000000-0000-0000-0000-' || lpad(u::text, 12, '0'))::uuid, date '2026-03-01' + d) -> 'i'))
            from generate_series(1, 20) u, generate_series(0, 50) d`), 't');
        assert.equal(q(`select clean_day_items_ok('{"vetvicky": 2}') and not clean_day_items_ok('{"brouci": 1}') and not clean_day_items_ok('{"mech": 0}')
            and not clean_day_items_ok('{"mech": "2"}') and not clean_day_items_ok('{"mech": 1.5}') and not clean_day_items_ok('[]')`), 't');
    });

    await t.test('balíček dne (blok 96): Pískový s šancí 5 %, milníky 60, 120 a 360 dnů v řadě', () => {
        const kinds = q(`select coalesce(clean_day_pack_kind(('00000000-0000-0000-0000-' || lpad(u::text, 12, '0'))::uuid, date '2026-01-01' + d, 5), '-')
            from generate_series(1, 60) u, generate_series(0, 99) d`).split('\n');
        assert.deepEqual([...new Set(kinds)].sort(), ['-', 'karty']);
        const weak = kinds.filter(k => k === 'karty').length / kinds.length;
        assert.ok(Math.abs(weak - 0.05) < 0.012, `Pískový: ${weak}`);
        for (const n of [60, 120, 360]) assert.equal(q(`select clean_day_pack_kind('${A}', '2026-12-21', ${n})`), `m${n}`);
        for (const n of [7, 14, 59, 61, 180, 365, 720]) assert.notEqual(q(`select coalesce(clean_day_pack_kind('${A}', '2026-12-21', ${n}), '')`).slice(0, 1), 'm');
        assert.equal(q('select clean_day_milestone_each_series()'), 't');
    });

    await t.test('zápis: jen s dohraným Kvízem dne, jednou za den, jen ten den', () => {
        const day = '2026-12-21';
        assert.match(claim(A, day).stderr, /Kvíz dne/);
        quizDone(A, [day]);
        const first = json(claim(A, day));
        const gifts = JSON.parse(q(`select clean_day_gifts('${A}', '${day}')`));
        const pk = q(`select coalesce(clean_day_pack_kind('${A}', '${day}', 1), '')`) || null;
        assert.deepEqual(first, { day, feathers: gifts.f, streak: 1, pack: false, fresh: true, items: gifts.i, pk });
        assert.equal(q(`select v from clean_days where user_id = '${A}' and day = '${day}'`), '2');
        // Podruhé týž řádek, nic nového
        assert.deepEqual(json(claim(A, day)), { ...first, fresh: false });
        assert.equal(q(`select count(*) from clean_days where user_id = '${A}'`), '1');
        // Den dopředu ani zpětně nejde (i s dohraným Kvízem dne)
        quizDone(A, ['2026-12-18', '2026-12-22']);
        assert.match(claim(A, '2026-12-22', day).stderr, /jen ten den/);
        assert.match(claim(A, '2026-12-18', day).stderr, /jen ten den/);
        // Nedohraný Kvíz dne (rozehraný) nestačí
        q(`insert into daily_quiz_results (user_id, day, answered, correct, score, bitmap) values ('${B}', '${day}', 3, 3, 12, 7)`);
        assert.match(claim(B, day).stderr, /Kvíz dne/);
    });

    await t.test('včerejšek jde zapsat jen do 00:10 pražského času', () => {
        quizDone(C, ['2026-12-21']);
        assert.match(claim(C, '2026-12-21', '2026-12-22', '2026-12-22 00:15:00+01').stderr, /jen ten den/);
        const late = json(claim(C, '2026-12-21', '2026-12-22', '2026-12-22 00:05:00+01'));
        assert.equal(late.day, '2026-12-21');
        assert.equal(late.fresh, true);
        // Už zapsaný den vrátí i později (aplikace se jen ptá znovu)
        assert.equal(json(claim(C, '2026-12-21', '2026-12-25')).fresh, false);
    });

    await t.test('série: žádný balíček každý 7. den, mezera ji přeruší', () => {
        const days = Array.from({ length: 16 }, (_, i) => addDays('2026-11-01', i));
        quizDone(D, days);
        const run = (list) => list.map(day => json(claim(D, day)));
        const first = run(days.slice(0, 15));
        assert.deepEqual(first.map(r => r.streak), Array.from({ length: 15 }, (_, i) => i + 1));
        assert.ok(first.every(r => r.pack === false && [10, 15, 20].includes(r.feathers) && (r.pk === null || r.pk === 'karty')));
        assert.deepEqual(first.map(r => r.pk), days.slice(0, 15).map(day => q(`select coalesce(clean_day_pack_kind('${D}', '${day}', 3), '')`) || null));
        // 16. 11. vynechaný, 17. 11. začíná nová série
        quizDone(D, ['2026-11-17']);
        assert.equal(json(claim(D, '2026-11-17')).streak, 1);
    });

    // Celá série přes server v jednom sezení: každý den Kvíz dne a zápis s tím dnem jako dneškem
    const series = (uid, from, n) => {
        quizDone(uid, Array.from({ length: n }, (_, i) => addDays(from, i)));
        const r = as(uid, `do $d$ declare d date; begin for i in 0..${n - 1} loop d := date '${from}' + i;
            perform set_config('mudrlant.test_today', d::text, false); perform set_config('mudrlant.test_now', d::text || ' 12:00:00+01', false);
            perform claim_clean_day(d); end loop; end $d$;`);
        assert.equal(r.status, 0, r.stderr);
    };
    const milestones = (uid) => q(`select coalesce(string_agg(streak || ':' || pk, ',' order by day), '') from clean_days where user_id = '${uid}' and pk like 'm%'`);

    await t.test('milníky série: 60, 120 a 360 dnů v řadě jednou za sérii, po přerušení znovu', () => {
        const E = id(5);
        series(E, '2025-01-01', 365);
        assert.equal(milestones(E), '60:m60,120:m120,360:m360');
        assert.equal(q(`select max(streak) from clean_days where user_id = '${E}'`), '365');
        // Kalendář: den milníku s balíčkem a předměty
        const list = json(as(E, `select clean_days_list('2025-02-25', '2025-03-05');`, '2025-12-31'));
        const day60 = list.days.find(d => d.s === 60);
        assert.equal(day60.d, '2025-03-01');
        assert.equal(day60.k, 'm60');
        assert.equal(day60.p, false);
        assert.deepEqual(Object.keys(day60).sort(), ['d', 'f', 'i', 'k', 'p', 's']);
        // Přerušení (1. 1. 2026 chybí) a nová série: milník 60 znovu
        series(E, '2026-01-02', 60);
        assert.equal(milestones(E), '60:m60,120:m120,360:m360,60:m60');
        // Varianta jen jednou za život hráče (clean_day_milestone_each_series() = false): podruhé už ne
        const F = id(6);
        q('create or replace function public.clean_day_milestone_each_series() returns boolean language sql immutable as $$ select false $$');
        try {
            series(F, '2025-01-01', 60);
            series(F, '2025-03-03', 60);
            assert.equal(milestones(F), '60:m60');
            assert.equal(q(`select count(*) from clean_days where user_id = '${F}' and streak = 60`), '2');
        } finally {
            q('create or replace function public.clean_day_milestone_each_series() returns boolean language sql immutable as $$ select true $$');
        }
    });

    await t.test('kalendář: dny v rozsahu, dnešní série a hlídaný rozsah', () => {
        const list = json(as(D, `select clean_days_list('2026-11-01', '2026-11-30');`, '2026-11-17'));
        assert.equal(list.today, '2026-11-17');
        assert.equal(list.streak, 1);
        assert.equal(list.days.length, 16);
        const seventh = list.days[6];
        assert.deepEqual(seventh, { d: '2026-11-07', f: seventh.f, s: 7, p: false, i: JSON.parse(q(`select items from clean_days where user_id = '${D}' and day = '2026-11-07'`)), ...(seventh.k ? { k: 'karty' } : {}) });
        // Dnes ještě nic: série od včerejška; předevčírem nic
        assert.equal(json(as(D, `select clean_days_list('2026-11-01', '2026-11-30');`, '2026-11-16')).streak, 15);
        assert.equal(json(as(D, `select clean_days_list('2026-11-01', '2026-11-30');`, '2026-11-19')).streak, 0);
        // Cizí dny nevidí
        assert.deepEqual(json(as(B, `select clean_days_list('2026-11-01', '2026-12-31');`)).days, []);
        assert.match(as(D, `select clean_days_list('2025-01-01', '2026-12-31');`).stderr, /rozsah/);
        assert.match(as(D, `select clean_days_list('2026-12-31', '2026-12-01');`).stderr, /rozsah/);
    });

    await t.test('starší dny (schéma 92) zůstanou, jak byly, a série přes ně pokračuje', () => {
        const G = id(7);
        q(`insert into clean_days (user_id, day, feathers, streak, pack) select '${G}', date '2027-01-01' + i, 30, i + 1, (i + 1) % 7 = 0 from generate_series(0, 6) i`);
        assert.equal(q(`select string_agg(v || ':' || feathers || ':' || pack, ',' order by day) from clean_days where user_id = '${G}' and day >= '2027-01-06'`), '1:30:false,1:30:true');
        const old = json(as(G, `select clean_days_list('2027-01-07', '2027-01-07');`, '2027-01-07')).days[0];
        assert.deepEqual(old, { d: '2027-01-07', f: 30, s: 7, p: true });
        quizDone(G, ['2027-01-08']);
        const next = json(claim(G, '2027-01-08'));
        assert.equal(next.streak, 8);
        assert.ok([10, 15, 20].includes(next.feathers));
        // Kontrola hodnot: nový den jen s novými hodnotami, starý jen se starými
        for (const sql of [
            `insert into clean_days (user_id, day, feathers, streak, pack, v, items) values ('${G}', '2027-02-01', 30, 1, false, 2, '{"mech": 2}')`,
            `insert into clean_days (user_id, day, feathers, streak, pack, v, items) values ('${G}', '2027-02-01', 10, 1, false, 2, '{"brouci": 2}')`,
            `insert into clean_days (user_id, day, feathers, streak, pack, v, items, pk) values ('${G}', '2027-02-01', 10, 7, true, 2, '{"mech": 2}', null)`,
            `insert into clean_days (user_id, day, feathers, streak, pack, v, items, pk) values ('${G}', '2027-02-01', 10, 1, false, 2, '{"mech": 2}', 'zlata')`,
            `insert into clean_days (user_id, day, feathers, streak, pack, v, items) values ('${G}', '2027-02-01', 20, 1, false, 1, '{"mech": 2}')`
        ]) assert.match(psql(dbName, sql).stderr, /clean_days_values/, sql);
    });

    await t.test('export dat má čisté dny a smazání účtu je smaže', () => {
        const data = json(as(A, 'select export_my_data();'));
        assert.equal(data.ciste_dny.length, 1);
        assert.equal(data.ciste_dny[0].day, '2026-12-21');
        assert.equal(data.ciste_dny[0].user_id, undefined);
        assert.ok(data.vikendovy_kviz, 'ostatní části exportu zůstaly');
        q(`delete from profiles where id = '${A}'`);
        assert.equal(q(`select count(*) from clean_days where user_id = '${A}'`), '0');
    });
});
