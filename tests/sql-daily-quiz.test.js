// Kvíz dne v databázi (PostgreSQL 16, schéma 6): jeden pokus na hráče a den (den určuje server, Praha), odpovědi jen po pořadí, body a čas
// v mezích (příliš rychlá odpověď, body nad maximum, přepsání, přeskočení, cizí den), čas měří i server (zavření aplikace čas nezastaví),
// limit volání, pořadí dne (top N, moje místo, shoda, nedohrané jen u minulých dnů), pořadí přátel, série, pravidla řádků a oprávnění
// (hráč nezapíše nic přímo, cizí řádky nevidí, anon nic), jen veřejné údaje profilu, export a smazání účtu; série přes dny zachráněné
// ochranou série (schéma 61) stejně jako v aplikaci (rewards.js, daily-quiz.js, quiz-streak.js) a pravidla ochrany proti zneužití.
// Spouští se jen s psql a serverem (viz tests/sql-rating.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const DQ = require('../daily-quiz.js');
const QS = require('../quiz-streak.js');
const Rewards = require('../rewards.js');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_dailyquiz_${process.pid}`;
const psql = (db, sql, file) => spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])], { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;
const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');

const DAY = '2026-11-08';
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
// Jako přihlášený hráč (role authenticated) v daný den (Praha); anon bez přihlášení
const as = (uid, sql, day = DAY, role = 'authenticated') => psql(dbName, `set mudrlant.test_today = '${day}'; set role ${role}; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`);
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const last = (r) => r.stdout.trim().split('\n').pop();
const json = (r) => JSON.parse(last(ok(r)));
const denied = (r, pattern, message) => {
    assert.notEqual(r.status, 0, message || 'mělo selhat');
    if (pattern) assert.match(r.stderr, pattern, message);
    return r.stderr;
};
const start = (uid, day = DAY) => json(as(uid, 'select daily_quiz_start();', day));
const answer = (uid, idx, correct, points, ms = 4000, day = DAY, forDay = day) => as(uid, `select daily_quiz_answer('${forDay}', ${idx}, ${correct}, ${points}, ${ms});`, day);
const row = (uid, day = DAY) => q(`select answered || ':' || correct || ':' || score || ':' || bitmap || ':' || (finished_at is not null) from daily_quiz_results where user_id = '${uid}' and day = '${day}'`);
// Celý kvíz: odpovědi podle masky (1 = správně za body, 0 = špatně), čas na otázku ms
const play = (uid, mask, points = 4, ms = 3000, day = DAY) => {
    start(uid, day);
    [...mask].forEach((bit, idx) => ok(answer(uid, idx, bit === '1', bit === '1' ? points : 0, ms, day)));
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

test('SQL: Kvíz dne', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    for (let run = 0; run < 2; run++) ok(psql(dbName, '', schema));
    q(Array.from({ length: 5 }, (_, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${id(i + 1)}', 'u${i + 1}@example.com', '{"full_name": "Hráč ${i + 1}"}');`).join('\n'));

    await t.test('verze schématu 7 a tabulka s pravidly řádků', () => {
        assert.ok(Number(last(ok(as(A, 'select schema_version();')))) >= 7);
        assert.equal(q(`select relrowsecurity from pg_class where oid = 'public.daily_quiz_results'::regclass`), 't');
    });

    await t.test('anon nic; hráč nezapíše přímo do tabulky a pomocné funkce nevolá', () => {
        for (const sql of ['select daily_quiz_state();', 'select daily_quiz_start();', `select daily_quiz_answer('${DAY}', 0, true, 4, 3000);`, 'select daily_quiz_board();', 'select daily_quiz_friends();', 'select * from daily_quiz_results;']) {
            denied(as(null, sql, DAY, 'anon'), null, `anon: ${sql}`);
        }
        denied(as(A, `insert into daily_quiz_results (user_id, day, answered, correct, score, bitmap, finished_at) values ('${A}', '${DAY}', 10, 10, 40, 1023, now());`), /permission denied/);
        denied(as(A, `update daily_quiz_results set score = 40;`), /permission denied/);
        denied(as(A, `delete from daily_quiz_results;`), /permission denied/);
        for (const sql of ['select daily_quiz_today();', `select * from daily_quiz_streaks('${A}', '${DAY}');`, `select * from daily_quiz_counted('${DAY}', '${DAY}');`]) denied(as(A, sql), /permission denied/, sql);
        // Nepřihlášený s rolí authenticated (bez tokenu) taky ne
        denied(as(null, 'select daily_quiz_start();'), /Přihlas se/);
    });

    await t.test('stav a začátek: den určuje server, řádek jen jednou, druhý start nic nezaloží', () => {
        const before = json(as(A, 'select daily_quiz_state();'));
        assert.deepEqual([before.day, before.started, before.answered, before.finished], [DAY, false, 0, false]);
        assert.equal(q(`select count(*) from daily_quiz_results`), '0', 'stav nic nezakládá');
        const first = start(A);
        assert.deepEqual([first.day, first.started, first.answered], [DAY, true, 0]);
        start(A);
        assert.equal(q(`select count(*) from daily_quiz_results where user_id = '${A}'`), '1');
        // Pražský den: 23:30 UTC 8. 11. je v Praze už 9. 11.
        assert.equal(q(`select (timestamptz '2026-11-08 23:30:00+00' at time zone 'Europe/Prague')::date`), '2026-11-09');
    });

    await t.test('odpovědi: jen další v pořadí, stejná znovu nic nemění, přepsat ani přeskočit nejde, body a čas v mezích', () => {
        denied(answer(B, 0, true, 4), /nejdřív začni/, 'bez začátku');
        denied(answer(A, 1, true, 4), /předchozí otázka/, 'přeskočení');
        ok(answer(A, 0, true, 3));
        assert.equal(row(A), '1:1:3:1:false');
        // Ztracená odpověď serveru: stejná odpověď znovu projde a nic nezmění
        ok(answer(A, 0, true, 3));
        assert.equal(row(A), '1:1:3:1:false');
        denied(answer(A, 0, false, 0), /už odpověď máš/, 'přepsání');
        denied(answer(A, 1, true, 5), /Neplatné body/, 'nad maximum výběru z možností');
        denied(answer(A, 1, true, 0), /Neplatné body/, 'správně bez bodu');
        denied(answer(A, 1, false, 2), /Neplatné body/, 'špatně s body');
        denied(answer(A, 10, true, 4), /Neplatná odpověď/);
        denied(answer(A, -1, true, 4), /Neplatná odpověď/);
        denied(answer(A, 1, true, 4, 200), /příliš rychle/, 'odpověď za 0,2 s');
        denied(answer(A, 1, true, 4, 4000, DAY, '2026-11-07'), /už skončil/, 'otázky jiného dne');
        assert.equal(row(A), '1:1:3:1:false', 'odmítnuté nic nezapsaly');
        ['1', '0', '1', '1', '1', '1', '0', '1', '1'].forEach((bit, i) => ok(answer(A, i + 1, bit === '1', bit === '1' ? 4 : 0)));
        assert.equal(row(A), `10:8:31:${0b1101111011}:true`);
        const done = json(as(A, 'select daily_quiz_state();'));
        assert.deepEqual([done.answered, done.correct, done.score, done.finished, done.bitmap], [10, 8, 31, true, 0b1101111011]);
        denied(answer(A, 9, false, 0), /už odpověď máš/, 'po dohrání nic nepřepíše');
        assert.equal(json(as(A, 'select daily_quiz_start();')).finished, true, 'začít znovu nejde: start vrátí dohraný pokus');
        assert.equal(row(A), `10:8:31:${0b1101111011}:true`);
    });

    await t.test('čas: server započte aspoň dobu od předchozí odpovědi (bez 15 s), nejvýš 5 minut na otázku', () => {
        start(C);
        ok(answer(C, 0, true, 4, 2000));
        assert.equal(q(`select time_ms from daily_quiz_results where user_id = '${C}'`), '2000');
        // Hráč otázku nechal otevřenou 2 minuty (třeba hledal odpověď) a tvrdí, že odpověděl za sekundu
        q(`update daily_quiz_results set last_at = now() - interval '2 minutes' where user_id = '${C}'`);
        ok(answer(C, 1, true, 4, 1000));
        const after = Number(q(`select time_ms from daily_quiz_results where user_id = '${C}'`));
        assert.ok(after >= 2000 + 105000 && after < 2000 + 110000, `započteno ${after - 2000} ms`);
        // Aplikace zavřená na hodinu: nejvýš 5 minut
        q(`update daily_quiz_results set last_at = now() - interval '1 hour' where user_id = '${C}'`);
        ok(answer(C, 2, false, 0, 1000));
        assert.equal(Number(q(`select time_ms from daily_quiz_results where user_id = '${C}'`)) - after, 300000);
    });

    await t.test('limit: nejvýš 40 volání za den', () => {
        start(D);
        q(`update daily_quiz_results set calls = 40 where user_id = '${D}'`);
        denied(as(D, 'select daily_quiz_start();'), /Příliš mnoho/);
        denied(answer(D, 0, true, 4), /Příliš mnoho/);
        q(`update daily_quiz_results set calls = 0 where user_id = '${D}'`);
    });

    await t.test('kontroly tabulky: body, mřížka a dohrání musí sedět (ani správce nezapíše nesmysl)', () => {
        const bad = (values) => denied(psql(dbName, `insert into daily_quiz_results (user_id, day, answered, correct, score, bitmap, time_ms, finished_at) values ('${E}', '2026-10-01', ${values})`));
        bad('10, 10, 41, 1023, 1000, now()');
        bad('10, 9, 36, 1023, 1000, now()');
        bad('3, 1, 4, 8, 1000, null');
        bad('10, 10, 40, 1023, 1000, null');
        bad('5, 5, 20, 31, 1000, now()');
        ok(psql(dbName, `insert into daily_quiz_results (user_id, day, answered, correct, score, bitmap, time_ms, finished_at) values ('${E}', '2026-10-01', 3, 2, 5, 5, 1000, null)`));
        q(`delete from daily_quiz_results where user_id = '${E}'`);
    });

    await t.test('pravidla řádků: hráč čte jen své řádky', () => {
        assert.equal(last(ok(as(B, 'select count(*) from daily_quiz_results;'))), '0');
        assert.equal(last(ok(as(A, 'select count(*) from daily_quiz_results;'))), '1');
    });

    await t.test('pořadí dne: body, pak čas; shoda sdílí místo; top N a moje místo; nedohraný dnes chybí, minulý den se počítá, jak stál', () => {
        play(B, '1111111111', 4, 2000); // 40 b., 20 s
        play(E, '1111111111', 4, 2000); // 40 b., 20 s – stejně jako B
        // D rozehráno: dnes se nepočítá
        ok(answer(D, 0, true, 4));
        const board = json(as(A, 'select daily_quiz_board();'));
        assert.equal(board.day, DAY);
        assert.equal(board.total, 3);
        assert.deepEqual(board.top.map(r => [r.rank, r.id, r.score]), [[1, B, 40], [1, E, 40], [3, A, 31]]);
        assert.deepEqual(board.me && [board.me.rank, board.me.score, board.me.correct, board.me.answered], [3, 31, 8, 10]);
        assert.ok(board.top.find(r => r.id === A).me);
        assert.ok(!board.top.find(r => r.id === B).me);
        // Jen veřejné údaje profilu: žádné e-maily, mřížka cizích hráčů ani čas začátku
        const keys = Object.keys(board.top[0]).sort();
        assert.deepEqual(keys, ['avatar', 'color', 'correct', 'display_name', 'frame', 'id', 'me', 'owl', 'prestige', 'rank', 'score', 'time_ms', 'title_pref']);
        assert.doesNotMatch(last(ok(as(A, 'select daily_quiz_board();'))), /@example\.com/);
        // Top 1: jsem mimo, moje místo zůstává
        const top1 = json(as(A, 'select daily_quiz_board(null, 1);'));
        assert.equal(top1.top.length, 1);
        assert.equal(top1.me.rank, 3);
        assert.equal(json(as(A, 'select daily_quiz_board(null, 5000);')).top.length, 3, 'limit se ořízne');
        // D (nedohráno) dnes nemá místo
        assert.equal(json(as(D, 'select daily_quiz_board();')).me, null);
        // Další den: včerejší nedohraný pokus D se počítá, jak stál
        const yesterday = json(as(D, `select daily_quiz_board('${DAY}');`, '2026-11-09'));
        assert.equal(yesterday.total, 5, 'i nedohrané pokusy C a D');
        assert.deepEqual([yesterday.me.rank, yesterday.me.score, yesterday.me.answered], [5, 4, 1]);
        denied(as(A, `select daily_quiz_board('2026-11-09');`), /posledních 30 dní/, 'budoucí den');
        denied(as(A, `select daily_quiz_board('2026-09-01');`), /posledních 30 dní/, 'moc starý den');
        // Po půlnoci dnešní pokus nejde dohrát
        denied(answer(D, 1, true, 4, 4000, '2026-11-09', DAY), /už skončil/);
    });

    await t.test('rozpis (schéma 15): odpovědi s textem a nápovědami; cizí jen po vlastním dohrání, za minulé dny vždy', () => {
        const details = (uid, players, day = DAY, forDay = day) => as(uid, `select user_id || '|' || idx || '|' || correct || '|' || points || '|' || coalesce(answer, '-') || '|' || coalesce(hints::text, '-') from daily_quiz_details('${forDay}', array[${players.map(p => `'${p}'`).join(',')}]::uuid[]);`, day);
        const rows = (r) => r.stdout.trim().split('\n').filter(line => line.split('|').length === 6);
        // D má rozehráno: své odpovědi vidí, cizí ne (stejné otázky)
        assert.equal(rows(ok(details(D, [D]))).length, 1);
        assert.match(denied(details(D, [B])), /až dnešní kvíz dohraješ/);
        // A dohrál: vidí své i B (po 10 odpovědích)
        assert.equal(rows(ok(details(A, [A, B]))).length, 20);
        // Nová odpověď s textem a nápovědami (text se vyčistí, nápovědy mimo 0–4 se neuloží); nový hráč F
        const F = id(6);
        q(`insert into auth.users (id, email, raw_user_meta_data) values ('${F}', 'u6@example.com', '{"full_name": "Hráč 6"}');`);
        ok(as(F, 'select daily_quiz_start();'));
        ok(as(F, `select daily_quiz_answer('${DAY}', 0, true, 2, 4000, 'Řím <b>', 2);`));
        ok(as(F, `select daily_quiz_answer('${DAY}', 1, false, 0, 4000, 'Paříž', 9);`));
        assert.deepEqual(rows(ok(details(F, [F]))).map(line => line.replace(/^[^|]+\|/, '')), ['0|true|2|Řím b|2', '1|false|0|Paříž|-']);
        // starší volání s pěti parametry dál funguje (bez textu a nápověd)
        ok(answer(F, 2, true, 4));
        assert.equal(rows(ok(details(F, [F]))).pop().replace(/^[^|]+\|/, ''), '2|true|4|-|-');
        // minulý den: cizí odpovědi vidí i ten, kdo tehdy nehrál; budoucí den ani anon nejde
        assert.equal(rows(ok(details(D, [B], '2026-11-10', DAY))).length, 10);
        denied(details(A, [A], DAY, '2026-12-31'));
        denied(as(null, `select * from daily_quiz_details('${DAY}', array['${A}']::uuid[]);`, DAY, 'anon'));
        assert.equal(q('select count(*) from daily_quiz_answers where answer is not null or hints is not null'), '2');
        // Sprostou odpověď vidí celou jen autor (schéma 103)
        q(`update daily_quiz_answers set answer = 'kurva' where user_id = '${F}' and idx = 1`);
        assert.deepEqual([F, A].map(uid => rows(ok(details(uid, [F])))[1].replace(/^[^|]+\|/, '')), ['1|false|0|kurva|-', '1|false|0|-|-']);
    });

    await t.test('pořadí přátel: jen přijatí přátelé a já', () => {
        // A a B jsou přátelé, A → E jen žádost
        q(`insert into friendships (user_id, friend_id) values ('${A}', '${B}'); update friendships set status = 'accepted' where user_id = '${A}' and friend_id = '${B}';
           insert into friendships (user_id, friend_id) values ('${A}', '${E}');`);
        const friends = json(as(A, 'select daily_quiz_friends();'));
        assert.equal(friends.friends, 1);
        assert.deepEqual(friends.rows.map(r => [r.rank, r.id, r.me]), [[1, B, false], [2, A, true]]);
        const lonely = json(as(C, 'select daily_quiz_friends();'));
        assert.deepEqual([lonely.friends, lonely.rows.length], [0, 0], 'C nedohrál a přátele nemá');
    });

    await t.test('série: dny po sobě, dnešek jen dohraný, nejdelší série', () => {
        for (const day of ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-06', '2026-11-07']) play(B, '1010101010', 4, 3000, day);
        const today = json(as(B, 'select daily_quiz_state();'));
        assert.deepEqual([today.streak, today.best_streak], [3, 3], '6., 7. a dnes 8. 11.');
        const board = json(as(B, 'select daily_quiz_board();'));
        assert.deepEqual([board.streak, board.best_streak], [3, 3]);
        // Ráno dalšího dne (ještě nehráno): série od včerejška trvá
        assert.equal(json(as(B, 'select daily_quiz_state();', '2026-11-09')).streak, 3);
        assert.equal(json(as(B, 'select daily_quiz_state();', '2026-11-11')).streak, 0, 'vynechaný den sérii ukončí');
        // Rozehraný dnešek se do série ještě nepočítá
        assert.equal(json(as(D, 'select daily_quiz_state();')).streak, 0);
    });

    await t.test('série přes zachráněné dny (schéma 61): jako v aplikaci, nechráněný den sérii ukončí, ochrana nejde zneužít', () => {
        const [G, H, I, J, K, L, M, N] = [7, 8, 9, 10, 11, 12, 13, 14].map(id);
        q([G, H, I, J, K, L, M, N].map((uid, i) => `insert into auth.users (id, email, raw_user_meta_data) values ('${uid}', 's${i}@example.com', '{"full_name": "Série ${i}"}');`).join('\n'));
        const span = (from, to) => { const out = []; for (let day = from; day <= to; day = QS.addDays(day, 1)) out.push(day); return out; };
        // Dohrané dny přímo v tabulce (jako by je hráč dohrál); zachráněné dny zapisuje aplikace sama do účtu (syncRewards → profiles.rewards)
        const played = (uid, days) => q(`insert into daily_quiz_results (user_id, day, answered, correct, score, bitmap, time_ms, finished_at)
            select '${uid}', d, 10, 10, 40, 1023, 30000, now() from unnest(array[${days.map(day => `'${day}'`).join(', ')}]::date[]) d`);
        const saveRewards = (uid, rewards) => ok(as(uid, `update profiles set rewards = '${JSON.stringify(rewards)}'::jsonb where id = auth.uid();`));
        const server = (uid, today) => { const s = json(as(uid, 'select daily_quiz_state();', today)); return [s.streak, s.best_streak]; };
        // Totéž v aplikaci: série DailyQuiz.streakOf a nejdelší úsek QuizStreak.runsOf přes zachráněné dny (rewards.js frozenForQuiz)
        const client = (days, today, rewards) => {
            const frozen = Rewards.frozenForQuiz(rewards);
            const past = days.filter(day => day <= today);
            return [DQ.streakOf(past, today, frozen), Math.max(0, ...QS.runsOf(new Set(past), new Set(frozen.filter(day => day < today))).map(run => run.length))];
        };
        // Automatická ochrana Kvízu dne v aplikaci (rewards.js checkFreeze) postupně po dnech spuštění; vrátí stav a zachráněné dny
        const freezeRun = (state, days, launches) => {
            const used = [];
            for (const today of launches) {
                const result = Rewards.checkFreeze(state, today, [{ id: 'kviz-dne', ok: (day) => days.includes(day) }]);
                state = result.state;
                if (result.used) used.push(result.day);
            }
            return { state, used };
        };

        // Jeden zachráněný den: 13. 11. vynechán, aplikace 14. 11. ráno použila ochranu (série 3 dny) a den zapsala do frozenQuiz
        const g = [...span('2026-11-10', '2026-11-12'), ...span('2026-11-14', '2026-11-19')];
        played(G, g);
        assert.deepEqual(server(G, '2026-11-20'), [6, 6], 'dřív: vynechaný den sérii přerušil');
        const gs = freezeRun({ ...Rewards.empty(), freezes: 1 }, g, ['2026-11-14']);
        assert.deepEqual([gs.used, gs.state.frozenQuiz, gs.state.freezes], [['2026-11-13'], ['2026-11-13'], 0]);
        saveRewards(G, Rewards.payload(gs.state));
        assert.deepEqual(server(G, '2026-11-20'), [9, 9], 'zachráněný den sérii nepřeruší a do délky se nepočítá');
        assert.deepEqual(server(G, '2026-11-20'), client(g, '2026-11-20', gs.state), 'stejně jako aplikace');
        const board = json(as(G, 'select daily_quiz_board();', '2026-11-20'));
        assert.deepEqual([board.streak, board.best_streak], [9, 9], 'pořadí dne má stejnou sérii');
        // Nechráněný vynechaný den (20. 11.) sérii ukončí, nejlepší zůstane
        assert.deepEqual(server(G, '2026-11-21'), [0, 9]);
        assert.deepEqual(client(g, '2026-11-21', gs.state), [0, 9]);
        // Nesmysly v seznamech nic nerozbijí; odehraný den v seznamu se počítá jen jednou; dnešek ani budoucnost zachránit nejde
        saveRewards(G, { ...Rewards.payload(gs.state), frozen: 'x', frozenQuiz: ['2026-02-30', '2026-04-31', 'zitra', 5, { a: 1 }, null, '2026-11-13', '2026-11-14', '2026-11-20', '2026-11-21'] });
        assert.deepEqual(server(G, '2026-11-20'), [9, 9]);
        assert.equal(q(`select string_agg(saved_day::text, ',' order by saved_day) from daily_quiz_saved_days('${G}', '2026-11-20')`), '2026-11-13',
            'platí jen 13. 11.: 14. 11. je odehraný, 20. 11. je dnešek a 21. 11. budoucnost');

        // Dva vynechané dny po sobě: hráč měl obě ochrany a aplikaci otevřel i ve vynechaný den; pak další dva do včerejška
        const h = [...span('2026-11-10', '2026-11-13'), ...span('2026-11-16', '2026-11-19')];
        played(H, h);
        const hs = freezeRun({ ...Rewards.empty(), freezes: Rewards.MAX_FREEZES }, h, ['2026-11-15', '2026-11-16']);
        assert.deepEqual(hs.used, ['2026-11-14', '2026-11-15']);
        saveRewards(H, Rewards.payload(hs.state));
        assert.deepEqual(server(H, '2026-11-20'), [8, 8]);
        assert.deepEqual(server(H, '2026-11-20'), client(h, '2026-11-20', hs.state));
        // Mezitím nové ochrany (truhla): 21. a 22. 11. ráno zachrání 20. a 21. 11., série do včerejška trvá
        const hs2 = freezeRun({ ...hs.state, freezes: Rewards.MAX_FREEZES }, h, ['2026-11-21', '2026-11-22']);
        assert.deepEqual(hs2.used, ['2026-11-20', '2026-11-21']);
        saveRewards(H, Rewards.payload(hs2.state));
        assert.deepEqual(server(H, '2026-11-22'), [8, 8]);
        assert.deepEqual(server(H, '2026-11-22'), client(h, '2026-11-22', hs2.state));
        // Třetí vynechaný den bez ochrany sérii ukončí
        assert.deepEqual(server(H, '2026-11-23'), [0, 8]);
        assert.deepEqual(client(h, '2026-11-23', hs2.state), [0, 8]);

        // Zneužití: seznam zapsaný přímo do účtu (PATCH profiles.rewards) víc, než by aplikace dovolila
        const i = span('2026-11-01', '2026-11-05');
        played(I, [...i, '2026-11-09']);
        // Tři vynechané dny po sobě: aplikace s plným počtem ochran (MAX_FREEZES) zachrání jen první dva
        assert.deepEqual(freezeRun({ ...Rewards.empty(), freezes: Rewards.MAX_FREEZES }, i, ['2026-11-07', '2026-11-08', '2026-11-09']).used, ['2026-11-06', '2026-11-07']);
        saveRewards(I, { frozenQuiz: ['2026-11-06', '2026-11-07', '2026-11-08'] });
        assert.deepEqual(server(I, '2026-11-10'), [1, 5], 'mezeru tří dnů ochrana nepřeklene');
        // Každý den do konce měsíce v obou seznamech: bez hraní série vydrží nejvýš 2 dny, pak skončí
        saveRewards(I, { frozenQuiz: span('2026-11-06', '2026-11-30'), frozen: span('2026-10-01', '2026-11-30') });
        assert.deepEqual(server(I, '2026-11-07'), [5, 5]);
        assert.deepEqual(server(I, '2026-11-08'), [5, 5]);
        assert.deepEqual(server(I, '2026-11-09'), [1, 5]);
        assert.deepEqual(server(I, '2026-11-20'), [0, 5]);
        // Jen zachráněné dny bez hraní nedají nic
        saveRewards(N, { frozenQuiz: span('2026-09-01', '2026-11-19'), frozen: span('2026-09-01', '2026-11-19') });
        assert.deepEqual(server(N, '2026-11-20'), [0, 0]);
        // Chrání se jen série aspoň 3 dnů (rewards.js MIN_PROTECTED): po dvou dnech aplikace ochranu nepoužije a server ji nevezme
        const j = ['2026-11-01', '2026-11-02', '2026-11-04'];
        played(J, j);
        assert.equal(Rewards.MIN_PROTECTED, 3);
        assert.deepEqual(freezeRun({ ...Rewards.empty(), freezes: 1 }, j, ['2026-11-04']).used, []);
        saveRewards(J, { frozenQuiz: ['2026-11-03'] });
        assert.deepEqual(server(J, '2026-11-05'), [1, 2]);
        // Starý seznam frozen (do 22. 11. 2026 jedna ochrana pro všechny série, podmínku mohla splnit jiná série) platí jako v aplikaci
        saveRewards(J, { frozen: ['2026-11-03'] });
        assert.deepEqual(server(J, '2026-11-05'), [3, 3]);
        assert.deepEqual(server(J, '2026-11-05'), client(j, '2026-11-05', { frozen: ['2026-11-03'] }));
        // Ze seznamu platí posledních 90 dnů jako v aplikaci (rewards.js parse): starší den vypadne
        const k = ['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-05'];
        played(K, k);
        saveRewards(K, { frozenQuiz: ['2026-06-04'] });
        assert.deepEqual(server(K, '2026-06-06'), [4, 4]);
        const long = { frozenQuiz: ['2026-06-04', ...span('2026-06-10', '2026-09-17')] };
        saveRewards(K, long);
        assert.deepEqual(server(K, '2026-06-06'), [1, 3]);
        assert.deepEqual(server(K, '2026-06-06'), client(k, '2026-06-06', long));

        // Milník série pro Ankh vzkříšení (conquest_revive_streak): 7 dní se zachráněným dnem dá Ankh, bez ochrany jen 4 dny a nic
        const finish = (uid) => { start(uid); let res = null; for (let idx = 0; idx < 10; idx++) res = json(answer(uid, idx, true, 4)); return res; };
        const l = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-05', '2026-11-06', '2026-11-07'];
        played(L, l);
        played(M, l);
        saveRewards(L, Rewards.payload(freezeRun({ ...Rewards.empty(), freezes: 1 }, l, ['2026-11-05']).state));
        const withSaved = finish(L);
        assert.deepEqual([withSaved.streak, withSaved.revive_item && withSaved.revive_item.source, withSaved.revive_item && withSaved.revive_item.at], [7, 'daily-streak', 7]);
        const without = finish(M);
        assert.deepEqual([without.streak, without.revive_item], [4, undefined]);

        // Výsledek není nikdy menší než dřívější výpočet bez ochrany (blok 7) – pro všechny hráče a několik dnů
        const compared = q(`with pairs as (
                select u.user_id, t.today from (select distinct user_id from daily_quiz_results) u
                cross join unnest(array['2026-06-06', '2026-11-05', '2026-11-08', '2026-11-10', '2026-11-20', '2026-11-22']::date[]) t (today)
            ), runs as (
                select x.user_id, x.today, max(x.day) as last_day, count(*)::integer as len
                from (select p.user_id, p.today, r.day, r.day - (row_number() over (partition by p.user_id, p.today order by r.day))::integer as grp
                    from pairs p join daily_quiz_results r on r.user_id = p.user_id and r.answered > 0
                        and (r.finished_at is not null or r.day < p.today) and r.day <= p.today) x
                group by x.user_id, x.today, x.grp
            ), old as (
                select p.user_id, p.today,
                    coalesce((select k.len from runs k where k.user_id = p.user_id and k.today = p.today and k.last_day >= p.today - 1 order by k.last_day desc limit 1), 0) as streak,
                    coalesce((select max(k.len) from runs k where k.user_id = p.user_id and k.today = p.today), 0) as best
                from pairs p
            )
            select count(*) filter (where n.streak < o.streak or n.best < o.best) || ':' || count(*) filter (where n.streak > o.streak or n.best > o.best)
            from old o cross join lateral daily_quiz_streaks(o.user_id, o.today) n`);
        const [smaller, longer] = compared.split(':').map(Number);
        assert.equal(smaller, 0, 'nikdy menší');
        assert.ok(longer > 0, 'se zachráněnými dny delší');

        // Pomocné funkce přes API volat nejde
        for (const sql of [`select * from daily_quiz_saved_days('${G}', '2026-11-20');`, `select daily_quiz_bridged('2026-11-01', '2026-11-03', 5, '{}', '{}');`]) {
            denied(as(G, sql), /permission denied/, sql);
            denied(as(null, sql, DAY, 'anon'), /permission denied/, `anon: ${sql}`);
        }
    });

    await t.test('export dat obsahuje Kvíz dne (jen vlastní) a smazání účtu ho smaže', () => {
        const exported = json(as(A, 'select export_my_data();'));
        assert.equal(exported.kviz_dne.length, 1);
        assert.ok(exported.kviz_dne.every(r => r.user_id === A));
        ok(as(E, 'select delete_my_account();'));
        assert.equal(q(`select count(*) from daily_quiz_results where user_id = '${E}'`), '0');
    });
});
