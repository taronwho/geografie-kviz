// Čistý den v databázi (PostgreSQL 16, blok 92 v supabase/schema.sql, docs/sovicka/77-cisty-den.md): zápis jen přihlášeného hráče,
// jen dnešní pražský den (včerejší do 00:10), jen s dohraným Kvízem dne, jednou za den; odměna peříček podle hráče a dne (20 / 30 / 40
// zhruba 40 / 35 / 25 %), série a balíček každý 7. den v řadě, seznam pro kalendář, export dat a odznak Čistý měsíc v katalogu.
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

test('SQL: Čistý den (blok 92)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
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
    q(Array.from({ length: 6 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));
    const [A, B, C, D] = [1, 2, 3, 4].map(id);

    await t.test('verze, odznak v katalogu a pomocné funkce klient nevolá', () => {
        assert.ok(Number(q('select schema_version()')) >= 92, 'Čistý den je od schématu 92');
        assert.equal(q(`select 'cisty-mesic' = any (badge_catalog())`), 't');
        const group = Core.BADGE_GROUPS.find(g => g.id === 'cisty-mesic');
        assert.equal(q(`select array_to_string(tiers, ',') from badge_tiers() where grp = 'cisty-mesic'`), group.badges.map(b => b.id).join(','));
        for (const sql of [`select clean_day_feathers('${A}', '2026-12-21')`, 'select * from clean_days', `insert into clean_days (user_id, day, feathers, streak) values ('${A}', '2026-12-21', 40, 1)`]) {
            assert.match(as(A, sql).stderr, /permission denied/, sql);
        }
        // Host (anon) nic nezapíše ani nepřečte
        const anon = psql(dbName, `set role anon; ${clock('2026-12-21')} select claim_clean_day('2026-12-21');`);
        assert.match(anon.stderr, /permission denied/);
        assert.match(as('', `select claim_clean_day('2026-12-21');`).stderr, /Přihlas se/);
        assert.match(as('', `select clean_days_list('2026-12-01', '2026-12-31');`).stderr, /Přihlas se/);
    });

    await t.test('odměna: podle hráče a dne, 20 / 30 / 40 peříček zhruba 40 / 35 / 25 %', () => {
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

    await t.test('zápis: jen s dohraným Kvízem dne, jednou za den, jen ten den', () => {
        const day = '2026-12-21';
        assert.match(claim(A, day).stderr, /Kvíz dne/);
        quizDone(A, [day]);
        const first = json(claim(A, day));
        const f = Number(q(`select clean_day_feathers('${A}', '${day}')`));
        assert.deepEqual(first, { day, feathers: f, streak: 1, pack: false, fresh: true });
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

    await t.test('série: balíček každý 7. den v řadě, mezera ji přeruší', () => {
        const days = Array.from({ length: 16 }, (_, i) => addDays('2026-11-01', i));
        quizDone(D, days);
        const run = (list) => list.map(day => json(claim(D, day)));
        const first = run(days.slice(0, 15));
        assert.deepEqual(first.map(r => r.streak), Array.from({ length: 15 }, (_, i) => i + 1));
        assert.deepEqual(first.filter(r => r.pack).map(r => r.day), ['2026-11-07', '2026-11-14']);
        assert.ok(first.every(r => [20, 30, 40].includes(r.feathers)));
        // 16. 11. vynechaný, 17. 11. začíná nová série
        quizDone(D, ['2026-11-17']);
        assert.deepEqual([json(claim(D, '2026-11-17')).streak, json(claim(D, '2026-11-17')).pack], [1, false]);
    });

    await t.test('kalendář: dny v rozsahu, dnešní série a hlídaný rozsah', () => {
        const list = json(as(D, `select clean_days_list('2026-11-01', '2026-11-30');`, '2026-11-17'));
        assert.equal(list.today, '2026-11-17');
        assert.equal(list.streak, 1);
        assert.equal(list.days.length, 16);
        assert.deepEqual(list.days[6], { d: '2026-11-07', f: list.days[6].f, s: 7, p: true });
        // Dnes ještě nic: série od včerejška; předevčírem nic
        assert.equal(json(as(D, `select clean_days_list('2026-11-01', '2026-11-30');`, '2026-11-16')).streak, 15);
        assert.equal(json(as(D, `select clean_days_list('2026-11-01', '2026-11-30');`, '2026-11-19')).streak, 0);
        // Cizí dny nevidí
        assert.deepEqual(json(as(B, `select clean_days_list('2026-11-01', '2026-12-31');`)).days, []);
        assert.match(as(D, `select clean_days_list('2025-01-01', '2026-12-31');`).stderr, /rozsah/);
        assert.match(as(D, `select clean_days_list('2026-12-31', '2026-12-01');`).stderr, /rozsah/);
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
