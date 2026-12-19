// Víkendový kvíz v databázi (PostgreSQL 16, schéma 73): víkend určuje server (pátek 18:00 až neděle 24:00 pražského času, jen tematický
// víkend od 18. 12. 2026, stejně jako weekend-quiz.js), jeden pokus na hráče a víkend, odpovědi jen po pořadí, body a čas v mezích,
// pořadí víkendu (top N, moje místo, nedohrané až po konci víkendu) a přátel, zamrzlé otázky víkendu (uložit jen během víkendu, číst
// i host), odznaky, oprávnění (hráč nezapíše nic přímo, cizí řádky nevidí, anon nic), export a smazání účtu.
// Spouští se jen s psql a serverem (viz tests/sql-rating.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const WQ = require('../weekend-quiz.js');
const Core = require('../quiz-core.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_weekendquiz_${process.pid}`;
const psql = (db, sql, file) => spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;
const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');

// Sobota víkendu architektury (12:00 v Praze)
const SAT = '2026-12-19T11:00:00Z';
const FRIDAY = '2026-12-18';
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const pragueDay = (iso) => new Date(new Date(iso).getTime() + 3600000).toISOString().slice(0, 10);
// Jako přihlášený hráč (role authenticated) v okamžiku now; anon bez přihlášení
const as = (uid, sql, now = SAT, role = 'authenticated') => psql(dbName, `set mudrlant.test_now = '${now}'; set mudrlant.test_today = '${pragueDay(now)}'; set role ${role}; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const last = (r) => r.stdout.trim().split('\n').pop();
const json = (r) => JSON.parse(last(ok(r)));
const denied = (r, pattern, message) => {
    assert.notEqual(r.status, 0, message || 'mělo selhat');
    if (pattern) assert.match(r.stderr, pattern, message);
    return r.stderr;
};
const start = (uid, now = SAT) => json(as(uid, 'select weekend_quiz_start();', now));
const answer = (uid, idx, correct, points, ms = 4000, now = SAT, friday = FRIDAY) => as(uid, `select weekend_quiz_answer('${friday}', ${idx}, ${correct}, ${points}, ${ms});`, now);
const row = (uid, friday = FRIDAY) => q(`select answered || ':' || correct || ':' || score || ':' || bitmap || ':' || (finished_at is not null) from weekend_quiz_results where user_id = '${uid}' and friday = '${friday}'`);
// Celý kvíz: odpovědi podle masky (1 = správně za body, 0 = špatně), čas na otázku ms
const play = (uid, mask, points = 4, ms = 3000, now = SAT) => {
    start(uid, now);
    [...mask].forEach((bit, idx) => ok(answer(uid, idx, bit === '1', bit === '1' ? points : 0, ms, now)));
};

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

const [A, B, C, D, E] = [1, 2, 3, 4, 5].map(id);

test('SQL: Víkendový kvíz', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    for (let run = 0; run < 2; run++) ok(psql(dbName, '', schema));
    q(Array.from({ length: 5 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));

    await t.test('verze schématu 73 a tabulka s pravidly řádků', () => {
        assert.ok(Number(last(ok(as(A, 'select schema_version();')))) >= 73);
        assert.equal(q(`select relrowsecurity from pg_class where oid = 'public.weekend_quiz_results'::regclass`), 't');
    });

    await t.test('víkend na serveru je stejný jako v aplikaci (weekend-quiz.js active)', () => {
        const moments = [];
        // Každé 3 hodiny od 1. 12. 2026 do 31. 1. 2027 a hraniční okamžiky (pátek 17:59/18:00, neděle 23:59/pondělí 0:00, letní čas)
        for (let ms = Date.parse('2026-12-01T00:00:00Z'); ms < Date.parse('2027-01-31T00:00:00Z'); ms += 3 * 3600000) moments.push(new Date(ms).toISOString());
        moments.push('2026-12-18T16:59:00Z', '2026-12-18T17:00:00Z', '2026-12-20T22:59:00Z', '2026-12-20T23:00:00Z', '2027-06-25T15:59:00Z', '2027-06-25T16:00:00Z', '2027-06-27T21:59:00Z', '2027-06-27T22:00:00Z');
        const server = new Map();
        for (const m of moments) {
            const r = psql(dbName, `set mudrlant.test_now = '${m}'; select coalesce(weekend_quiz_friday()::text, '-');`);
            server.set(m, last(ok(r)));
        }
        let mismatches = 0;
        for (const m of moments) {
            const app = WQ.active(new Date(m));
            const expected = app ? app.friday : '-';
            if (server.get(m) !== expected) { mismatches += 1; assert.equal(server.get(m), expected, m); }
        }
        assert.equal(mismatches, 0);
        assert.equal(server.get('2026-12-18T16:59:00Z'), '-');
        assert.equal(server.get('2026-12-18T17:00:00Z'), FRIDAY);
        // Od 25. 12. 2026 každý víkend (blok 76), dřív jen sudé
        assert.equal(server.get('2026-12-26T12:00:00.000Z'), '2026-12-25');
        assert.equal(server.get('2027-01-09T12:00:00.000Z'), '2027-01-08');
        assert.equal(server.get('2026-12-12T12:00:00.000Z'), '-');
        assert.equal(server.get('2027-06-25T16:00:00Z'), WQ.active(new Date('2027-06-25T16:00:00Z')) ? '2027-06-25' : '-', 'letní čas');
    });

    await t.test('anon nic; hráč nezapíše přímo do tabulky a pomocné funkce nevolá', () => {
        for (const sql of ['select weekend_quiz_state();', 'select weekend_quiz_start();', `select weekend_quiz_answer('${FRIDAY}', 0, true, 4, 3000);`, 'select weekend_quiz_board();', 'select weekend_quiz_friends();', 'select * from weekend_quiz_results;']) {
            denied(as(null, sql, SAT, 'anon'), null, `anon: ${sql}`);
        }
        denied(as(A, `insert into weekend_quiz_results (user_id, friday, answered, correct, score, bitmap, finished_at) values ('${A}', '${FRIDAY}', 10, 10, 40, 1023, now());`), /permission denied/);
        denied(as(A, `update weekend_quiz_results set score = 40;`), /permission denied/);
        denied(as(A, `delete from weekend_quiz_results;`), /permission denied/);
        for (const sql of ['select weekend_quiz_friday();', `select * from weekend_quiz_counted('${FRIDAY}');`, `select weekend_quiz_board_friday('${FRIDAY}');`, `select weekend_quiz_day_ok('${FRIDAY}');`]) denied(as(A, sql), /permission denied/, sql);
        denied(as(null, 'select weekend_quiz_start();'), /Přihlas se/);
    });

    await t.test('mimo víkend s kvízem: stav bez víkendu, začít nejde', () => {
        for (const now of ['2026-12-18T16:30:00Z', '2026-12-16T12:00:00Z', '2026-12-12T12:00:00Z', '2026-12-05T12:00:00Z']) {
            const state = json(as(A, 'select weekend_quiz_state();', now));
            assert.equal(state.friday, null, now);
            assert.equal(state.started, false);
            denied(as(A, 'select weekend_quiz_start();', now), /neběží/, now);
        }
        assert.equal(q(`select count(*) from weekend_quiz_results`), '0');
    });

    await t.test('stav a začátek: víkend určuje server, řádek jen jednou', () => {
        const before = json(as(A, 'select weekend_quiz_state();'));
        assert.deepEqual([before.friday, before.started, before.answered, before.finished], [FRIDAY, false, 0, false]);
        assert.equal(q(`select count(*) from weekend_quiz_results`), '0', 'stav nic nezakládá');
        const first = start(A);
        assert.deepEqual([first.friday, first.started, first.answered], [FRIDAY, true, 0]);
        start(A, '2026-12-20T20:00:00Z');
        assert.equal(q(`select count(*) from weekend_quiz_results where user_id = '${A}'`), '1', 'v neděli pořád tentýž pokus');
        // Pátek musí být pátek (pravidlo řádků)
        assert.notEqual(psql(dbName, `insert into weekend_quiz_results (user_id, friday) values ('${B}', '2026-12-19')`).status, 0);
    });

    await t.test('odpovědi: jen další v pořadí, stejná znovu nic nemění, přepsat ani přeskočit nejde, body a čas v mezích', () => {
        denied(answer(B, 0, true, 4), /nejdřív začni/, 'bez začátku');
        denied(answer(A, 1, true, 4), /předchozí otázka/, 'přeskočení');
        ok(answer(A, 0, true, 3));
        assert.equal(row(A), '1:1:3:1:false');
        ok(answer(A, 0, true, 3));
        assert.equal(row(A), '1:1:3:1:false', 'stejná odpověď znovu nic nezmění');
        denied(answer(A, 0, false, 0), /už odpověď máš/, 'přepsání');
        denied(answer(A, 1, true, 5), /Neplatné body/);
        denied(answer(A, 1, true, 0), /Neplatné body/);
        denied(answer(A, 1, false, 2), /Neplatné body/);
        denied(answer(A, 10, true, 4), /Neplatná odpověď/);
        denied(answer(A, 1, true, 4, 200), /příliš rychle/);
        denied(answer(A, 1, true, 4, 4000, SAT, '2026-12-04'), /skončil/, 'otázky jiného víkendu');
        denied(answer(A, 1, true, 4, 4000, '2026-12-21T08:00:00Z'), /skončil/, 'po konci víkendu');
        assert.equal(row(A), '1:1:3:1:false', 'odmítnuté nic nezapsaly');
        ['1', '0', '1', '1', '1', '1', '1', '1', '1'].forEach((bit, i) => ok(answer(A, i + 1, bit === '1', bit === '1' ? 4 : 0)));
        assert.equal(row(A), `10:9:35:${0b1111111011}:true`);
        const done = json(as(A, 'select weekend_quiz_state();'));
        assert.deepEqual([done.answered, done.correct, done.score, done.finished], [10, 9, 35, true]);
        denied(answer(A, 9, false, 0), /už odpověď máš/, 'po dohrání nic');
        denied(answer(A, 10, true, 4), /Neplatná odpověď/, 'za koncem nic');
        assert.equal(json(as(A, 'select weekend_quiz_start();')).finished, true, 'začít znovu nejde');
    });

    await t.test('limit: nejvýš 40 volání za víkend', () => {
        start(E);
        q(`update weekend_quiz_results set calls = 40 where user_id = '${E}'`);
        denied(as(E, 'select weekend_quiz_start();'), /Příliš mnoho/);
        q(`delete from weekend_quiz_results where user_id = '${E}'`);
    });

    await t.test('pořadí víkendu a přátel: body, pak čas; nedohraný až po konci víkendu; jen veřejné údaje', () => {
        play(B, '1111111111');
        play(C, '1111111000', 3, 3000);
        start(D);
        ok(answer(D, 0, true, 4));
        const board = json(as(A, 'select weekend_quiz_board();'));
        assert.equal(board.friday, FRIDAY);
        assert.deepEqual(board.top.map(r => r.id), [B, A, C]);
        assert.deepEqual(board.top.map(r => r.rank), [1, 2, 3]);
        assert.equal(board.me.rank, 2);
        assert.equal(board.total, 3, 'nedohraný D o víkendu ne');
        assert.ok(board.top.every(r => !('email' in r)), 'bez e-mailu');
        assert.ok(board.top.find(r => r.id === A).me);
        const after = json(as(A, `select weekend_quiz_board('${FRIDAY}');`, '2026-12-22T10:00:00Z'));
        assert.equal(after.total, 4, 'po konci víkendu i nedohraný');
        for (const [now, friday] of [[SAT, '2027-01-01'], [SAT, '2026-12-04'], [SAT, '2026-12-11'], [SAT, '2026-12-19'], ['2026-12-16T12:00:00Z', null]]) {
            denied(as(A, `select weekend_quiz_board(${friday ? `'${friday}'` : 'null'});`, now), /není/, `${now} ${friday}`);
        }
        q(`insert into friendships (user_id, friend_id) values ('${A}', '${B}'); update friendships set status = 'accepted' where user_id = '${A}' and friend_id = '${B}';
           insert into friendships (user_id, friend_id) values ('${A}', '${C}');`);
        const friends = json(as(A, 'select weekend_quiz_friends();'));
        assert.equal(friends.friends, 1, 'jen přijaté přátelství');
        assert.deepEqual(friends.rows.map(r => [r.id, r.rank, r.me]), [[B, 1, false], [A, 2, true]]);
        assert.deepEqual(JSON.parse(last(ok(as(B, 'select coalesce(json_agg(user_id), \'[]\') from weekend_quiz_results;')))), [B], 'hráč vidí jen svůj řádek');
    });

    await t.test('zamrzlé otázky víkendu: uložit jen během víkendu, číst může i host', () => {
        const seed = WQ.questionSeed(FRIDAY, 0);
        const data = `'{"topic":"architektura","id":"Q1"}'::jsonb`;
        const stored = json(as(A, `select question_snapshot_claim('${seed}', ${data});`));
        assert.equal(stored.id, 'Q1');
        assert.equal(json(as(B, `select question_snapshot_claim('${seed}', '{"topic":"architektura","id":"Q2"}'::jsonb);`)).id, 'Q1', 'platí první uložená');
        denied(as(A, `select question_snapshot_claim('${WQ.questionSeed('2027-01-01', 0)}', ${data});`), /jen za dnešek/, 'budoucí víkend');
        denied(as(A, `select question_snapshot_claim('${WQ.questionSeed(FRIDAY, 1)}', ${data});`, '2026-12-21T08:00:00Z'), /jen za dnešek/, 'pondělí po víkendu');
        denied(as(A, `select question_snapshot_claim('${WQ.questionSeed('2026-12-11', 1)}', ${data});`, '2026-12-12T12:00:00Z'), /jen za dnešek/, 'víkend bez kvízu');
        // Od 25. 12. 2026 je Víkendový kvíz každý víkend (blok 76): i lichý víkend 25.–27. 12. otázky uloží
        assert.equal(json(as(A, `select question_snapshot_claim('${WQ.questionSeed('2026-12-25', 1)}', ${data});`, '2026-12-26T12:00:00Z')).id, 'Q1', 'lichý víkend od 25. 12.');
        const read = as(null, `select coalesce(json_agg(seed), '[]') from daily_snapshots_get(array['${seed}']);`, SAT, 'anon');
        assert.deepEqual(JSON.parse(last(ok(read))), [seed], 'host otázku víkendu přečte');
        // Ostatní denní módy dál jako dřív
        assert.equal(json(as(A, `select question_snapshot_claim('mudrlant-tajemna-2026-12-19', ${data});`)).id, 'Q1');
    });

    await t.test('odznaky, export dat a smazání účtu', () => {
        const ids = Core.BADGES.filter(badge => badge.id.startsWith('vikend-')).map(badge => badge.id);
        assert.equal(ids.length, 10);
        assert.equal(q(`select count(*) from unnest(badge_catalog()) b where b = any (array['${ids.join("', '")}'])`), String(ids.length));
        for (const group of ['vikend-kviz', 'vikend-perfekt']) {
            const tiers = Core.BADGE_GROUPS.find(entry => entry.id === group).badges.map(badge => badge.id);
            assert.equal(q(`select array_to_string(tiers, ',') from badge_tiers() where grp = '${group}'`), tiers.join(','), group);
        }
        const exported = json(as(A, 'select export_my_data();'));
        assert.equal(exported.vikendovy_kviz.length, 1);
        assert.ok(exported.vikendovy_kviz.every(r => r.user_id === A));
        ok(as(D, 'select delete_my_account();'));
        assert.equal(q(`select count(*) from weekend_quiz_results where user_id = '${D}'`), '0');
    });
});
