// Kontrola Dobývání (PostgreSQL 16, schéma 109, docs/DOBYVANI-KONTROLA.md): zámky bez uváznutí a chyba jedné hry v minutovém běhu, odměna
// až do potvrzení, strop tří her denně, hra ve dvou od 20 minut, shoda podle vyhraných bitev, opuštění hry, odebrání z lobby, vyřazený člověk
// a další kolo, tahy v posledních sekundách, přidání do bitvy, Rychlá hra (úklid, blokovaní), souběh přes limit her a pozvánek, férové domovy.
// Spouští se jen s psql a serverem (viz tests/sql-rating.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_dobkontrola_${process.pid}`;
const args = (db, sql, file) => ['-h', host, '-p', port, '-U', 'postgres', '-d', db, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...(file ? ['-f', file] : ['-c', sql])];
const psql = (db, sql, file) => spawnSync('psql', args(db, sql, file), { encoding: 'utf8' });
const probe = spawnSync('psql', ['-h', host, '-p', port, '-U', 'postgres', '-d', 'postgres', '-Atc', 'select 1'], { encoding: 'utf8' });
const available = probe.status === 0;
const schema = path.join(__dirname, '..', 'supabase', 'schema.sql');

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const q = (sql) => { const r = psql(dbName, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
let clock = '2026-12-10T07:00:00Z';
const sys = (sql) => q(`set mudrlant.test_now = '${clock}'; ${sql}`);
const wrap = (uid, sql, role = 'authenticated') => `set mudrlant.test_now = '${clock}'; set role ${role}; select set_config('request.jwt.claim.sub', '${uid || ''}', false); ${sql}`;
const as = (uid, sql, role) => psql(dbName, wrap(uid, sql, role));
// Souběžné spojení: { done: Promise<{ status, stdout, stderr }> }
const run = (sql) => new Promise(resolve => {
    const p = spawn('psql', args(dbName, sql));
    let stdout = ''; let stderr = '';
    p.stdout.on('data', d => { stdout += d; }); p.stderr.on('data', d => { stderr += d; });
    p.on('close', status => resolve({ status, stdout, stderr }));
});
const wait = (ms) => new Promise(resolve => { setTimeout(resolve, ms); });
const ok = (r) => { assert.equal(r.status, 0, r.stderr); return r; };
const last = (r) => r.stdout.trim().split('\n').pop();
const json = (r) => JSON.parse(last(ok(r)));
const denied = (r, pattern, message) => { assert.notEqual(r.status, 0, message || 'mělo selhat'); if (pattern) assert.match(r.stderr, pattern, message); };
const lit = (text) => (text === null || text === undefined ? 'null' : `'${String(text).replace(/'/g, "''")}'`);
const plus = (iso, seconds) => new Date(Date.parse(iso) + seconds * 1000).toISOString();
const iso = (value) => (value === null || value === undefined ? null : new Date(value).toISOString());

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

const QUESTION = { kind: 'flag', prompt: 'Čí je tahle vlajka?', choices: [{ label: 'Litva', correct: true }, { label: 'Lotyšsko' }, { label: 'Estonsko' }, 'Polsko'], answerItem: 'Litva' };
const COLOURS = ['cervena', 'modra', 'zelena', 'zluta', 'fialova', 'oranzova'];
let person = 100;
const people = (n) => { const list = Array.from({ length: n }, () => id(++person)); q(list.map(u => `insert into auth.users (id, email, raw_user_meta_data) values ('${u}', 'u${u}@example.com', '{"full_name": "Hráč ${Number(u.slice(-6))}"}');`).join('\n')); return list; };
const create = (uid, { map = 'evropa', players = 4, hours = null, minutes = 20, per = 'min5', actions = 2, vis = 'private' } = {}) =>
    json(as(uid, `select conquest_create(${lit(map)}, ${players}, ${hours === null ? 'null' : hours}, ${lit(per)}, ${actions}, ${lit(vis)}, 'cervena', 'lev', ${minutes === null ? 'null' : minutes});`));
const DAY = { hours: 72, minutes: null, per: 'day', actions: 5 };
const HOUR = { hours: 12, minutes: null, per: 'hour', actions: 3 };
const join = (uid, code, colour = 'modra') => as(uid, `select conquest_join(null, ${lit(code)}, ${lit(colour)}, 'orel');`);
const enter = (uid, game, colour = 'modra') => as(uid, `select conquest_join(${lit(game)}, null, ${lit(colour)}, 'orel');`);
const ready = (uid, game) => json(as(uid, `select conquest_ready(${lit(game)}, true);`));
const addBots = (uid, game, n, level) => json(as(uid, `select conquest_add_bots(${lit(game)}, ${n}, ${lit(level)});`));
const lobby = (uid) => json(as(uid, 'select conquest_lobby();'));
const state = (uid, game) => json(as(uid, `select conquest_state(${lit(game)});`));
const pulse = (uid, game) => json(as(uid, `select conquest_pulse(${lit(game)});`));
const claim = (uid, game, confirm = true) => json(as(uid, `select conquest_claim(${lit(game)}${confirm ? ', true' : ''});`));
const ack = (uid, game) => as(uid, `select conquest_claim_ack(${lit(game)});`);
const begin = (uid, game, target, source = null) => as(uid, `select conquest_siege_begin(${lit(game)}, ${lit(target)}, ${lit(JSON.stringify(QUESTION))}::jsonb, 0::smallint, ${lit(source)});`);
const joinSiege = (uid, siege) => as(uid, `select conquest_siege_join(${lit(siege)}, null);`);
const answer = (uid, siege, choice) => json(as(uid, `select conquest_siege_answer(${lit(siege)}, ${choice}::smallint);`));
const build = (uid, game, target, kind = 'fortify', correct = true) => as(uid, `select conquest_move(${lit(game)}, ${lit(target)}, ${lit(kind)}, ${correct}, null);`);
const roundReady = (uid, game) => as(uid, `select conquest_round_ready(${lit(game)}, true);`);
const quit = (uid, game) => as(uid, `select conquest_quit(${lit(game)});`);
const kick = (uid, game, player) => as(uid, `select conquest_kick(${lit(game)}, ${lit(player)});`);
const invite = (uid, game, friends) => as(uid, `select conquest_invite(${lit(game)}, array[${friends.map(lit).join(', ')}]::uuid[]);`);
const befriend = (a, b) => q(`insert into friendships (user_id, friend_id) values ('${a}', '${b}'); update friendships set status = 'accepted' where user_id = '${a}' and friend_id = '${b}'`);
const status = (game) => q(`select status from conquest_games where id = '${game}'`);
const place = (game, territory, owner, { level = 0, home = false, treasure = false, building = null } = {}) =>
    q(`update conquest_territories set owner = ${lit(owner)}, level = ${level}, home = ${home}, treasure = ${treasure}, building = ${lit(building)} where game_id = ${lit(game)} and territory = ${lit(territory)}`);
const clearMap = (game) => q(`update conquest_territories set owner = null, level = 0, home = false, treasure = false, building = null where game_id = ${lit(game)}`);
// Rozehraná hra lidí se známou mapou: homes = domovské území každého hráče
const started = (list, options, homes) => {
    const game = create(list[0], { players: list.length, ...options });
    list.slice(1).forEach((uid, i) => ok(join(uid, game.code, COLOURS[i + 1])));
    assert.equal(status(game.id), 'running', 'plná hra začne sama');
    clearMap(game.id);
    homes.forEach((t, i) => place(game.id, t, list[i], { home: true }));
    return game;
};
// Zápis tahů: caps dobytí a forts neúspěšných opevnění v kole 0 (nárok na odměnu potřebuje dobytí, 3 tahy a bod)
const moves = (game, uid, caps = 1, forts = 2) => q(`insert into conquest_moves (game_id, user_id, period, kind, territory, success, result, at)
    select '${game}', '${uid}', 0, case when i <= ${caps} then 'attack' else 'fortify' end, 'Q40', i <= ${caps}, case when i <= ${caps} then 'capture' else 'fail' end, '${clock}' from generate_series(1, ${caps + forts}) i`);
const score = (game, uid, points, at) => q(`update conquest_players set score = ${points}, score_at = '${at}' where game_id = '${game}' and user_id = '${uid}'`);
// Dohraná hra: trvala minutes a skončila v end
const finished = (game, end, minutes) => q(`update conquest_games set started_at = '${plus(end, -60 * minutes)}', ends_at = '${end}' where id = '${game}'`);
const items = (uid) => { const x = JSON.parse(q(`select player_items_json('${uid}')`)); return [x.revive, x.fifty]; };

test('SQL: kontrola Dobývání (schéma 109)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    for (let i = 0; i < 2; i++) ok(psql(dbName, '', schema));

    await t.test('zámky (bod 1): lobby i minutový běh zamykají hry podle id, takže se nezablokují navzájem', async () => {
        const [A, B] = people(2);
        clock = '2026-12-10T07:00:00Z';
        const games = [1, 2, 3].map(() => started([A, B], {}, ['Q213', 'Q36'])).map(g => g.id).sort();
        // Pořadí v tabulce i podle konce opačné než podle id
        [...games].reverse().forEach((g, i) => q(`update conquest_games set ends_at = ends_at + interval '${i + 1} seconds' where id = '${g}'`));
        clock = plus(clock, 1300);
        for (const [name, sql] of [['lobby', wrap(A, 'select conquest_lobby();')], ['minutový běh', `set mudrlant.test_now = '${clock}'; select conquest_bots_tick();`]]) {
            // Někdo drží poslední hru podle id: kdo zamyká podle id, má už obě předchozí a čeká na ni
            const holder = run(`begin; select id from conquest_games where id = '${games[2]}' for update; select pg_sleep(2.5); rollback;`);
            await wait(700);
            const worker = run(`begin; ${sql} rollback;`);
            await wait(1000);
            for (const g of games.slice(0, 2)) {
                const probeLock = await run(`select id from conquest_games where id = '${g}' for update nowait`);
                assert.match(probeLock.stderr, /could not obtain lock/, `${name}: hry s menším id drží dřív než poslední`);
            }
            ok(await holder); ok(await worker);
        }
    });

    await t.test('minutový běh (body 1 a 14): chyba jedné hry nezastaví ostatní ani upozornění; hry jen s lidmi skončí a vyhodnotí bitvu i se zavřenou aplikací', () => {
        const [A, B] = people(2);
        clock = '2026-12-10T08:00:00Z';
        const [bad, good, battle] = [1, 2, 3].map(() => started([A, B], {}, ['Q213', 'Q36']));
        q(`create function test_broken() returns trigger language plpgsql as $f$ begin if new.id = '${bad.id}' then raise exception 'zkažená hra'; end if; return new; end $f$;
           create trigger test_broken before update on conquest_games for each row execute function test_broken();`);
        const s = json(begin(A, battle.id, 'Q214'));
        clock = plus(clock, 70);
        q(`set mudrlant.test_now = '${clock}'; select tournament_tick();`);
        assert.equal(q(`select status from conquest_sieges where id = '${s.id}'`), 'resolved', 'bitva po termínu je vyhodnocená');
        assert.equal(q(`select count(*) from conquest_moves where game_id = '${battle.id}' and kind = 'attack' and result = 'fail'`), '1');
        clock = plus(clock, 1300);
        const r = psql(dbName, `set mudrlant.test_now = '${clock}'; select tournament_tick(); select count(*) from push_pending();`);
        assert.equal(r.status, 0, r.stderr);
        assert.match(r.stderr, /zkažená hra/, 'chyba je v záznamu jako varování');
        assert.deepEqual([bad, good, battle].map(g => status(g.id)), ['running', 'finished', 'finished']);
        q('drop trigger test_broken on conquest_games; drop function test_broken();');
    });

    await t.test('odměna (bod 2): vrací se s pevným klíčem, dokud ji aplikace nepotvrdí; nevyzvednuté hry do 60 dní; starší aplikace beze změny', () => {
        const [A, B, C, X] = people(4);
        clock = '2026-12-01T08:00:00Z';
        const g = started([A, B, C], DAY, ['Q213', 'Q36', 'Q142']);
        moves(g.id, A); moves(g.id, B);
        score(g.id, A, 5, clock); score(g.id, B, 3, clock); score(g.id, C, 1, clock);
        denied(as(A, `select conquest_claim('${g.id}', true);`), /Hra ještě neskončila/);
        clock = plus(clock, 3 * 86400 + 60);
        assert.deepEqual(lobby(A).unclaimed, [g.id]);
        const first = claim(A, g.id);
        assert.deepEqual([first.place, first.players, first.reward, first.reason, first.xp, first.eligible, first.claimed_now, first.key], [1, 3, true, '', 150, true, true, `dobyvani|${g.id}`]);
        assert.deepEqual(first.items.map(x => [x.kind, x.granted, x.full, x.count, x.max]), [['fifty', true, false, 1, 2], ['revive', true, false, 2, 3]]);
        assert.deepEqual(claim(A, g.id), first, 'nepotvrzená odměna se vrátí stejně');
        assert.deepEqual(items(A), [2, 1], 'pomůcky přibyly jednou');
        assert.deepEqual(lobby(A).unclaimed, [g.id]);
        ok(ack(A, g.id)); ok(ack(A, g.id));
        const later = claim(A, g.id);
        assert.deepEqual([later.key, later.claimed_now, later.reward, later.xp], [null, false, true, 150]);
        assert.deepEqual(lobby(A).unclaimed, []);
        denied(ack(X, g.id), /neexistuje, nebo ji nehraješ/);
        denied(as(X, `select conquest_claim('${g.id}', true);`), /neexistuje, nebo ji nehraješ/);
        // Druhý si odměnu nevyzvedl: v lobby mezi hrami zmizí po 7 dnech, nabídka odměny trvá 60 dní
        clock = plus(clock, 50 * 86400);
        const late = lobby(B);
        assert.deepEqual([late.mine.length, late.unclaimed], [0, [g.id]]);
        // Starší aplikace (bez confirm): odměna jen při prvním volání, hra je tím hotová
        const old = claim(B, g.id, false);
        assert.deepEqual([old.claimed_now, old.eligible, old.place, old.key, old.xp, old.revive_item.kind], [true, true, 2, null, 100, 'revive']);
        assert.equal(claim(B, g.id, false).claimed_now, false);
        assert.deepEqual(lobby(B).unclaimed, []);
        // Kdo nic nedobyl, odměnu nemá a mezi nevyzvednutými ji nevidí
        assert.deepEqual([claim(C, g.id).reason, lobby(C).unclaimed], ['nic', []]);
    });

    await t.test('strop odměn (bod 20): tři hry za pražský den podle konce hry; hra od 12 hodin se nepočítá; odměna jen s dobytím', () => {
        const [A, B, C] = people(3);
        clock = '2026-12-05T08:00:00Z';
        const ends = ['2026-12-05T10:00:00Z', '2026-12-05T09:00:00Z', '2026-12-05T11:00:00Z', '2026-12-05T12:00:00Z', '2026-12-05T13:00:00Z', '2026-12-05T22:59:00Z', '2026-12-05T23:01:00Z'];
        const games = ends.map((end, i) => {
            const g = started([A, B, C], {}, ['Q213', 'Q36', 'Q142']);
            moves(g.id, A, i === 0 ? 0 : 1, 3); score(g.id, A, 5, clock); score(g.id, B, 3, clock);
            q(`update conquest_games set status = 'finished' where id = '${g.id}'`);   // jen aby šlo mít víc než 6 her naráz
            return g.id;
        });
        q(`update conquest_games set status = 'running' where id in (${games.map(lit).join(', ')})`);
        // 1: nic nedobyl, 5: trvala 13 hodin, 6: 23:59 pražského času týž den, 7: 0:01 dalšího dne; vyzvedává se až ráno a v jiném pořadí
        games.forEach((g, i) => finished(g, ends[i], i === 4 ? 13 * 60 : 20));
        clock = '2026-12-05T14:00:00Z';
        const early = lobby(A);
        assert.equal(early.rewards_left, 0, 'tři odměny z dnešních her pryč');
        assert.deepEqual(early.mine.find(g => g.id === games[1]).rewards_left, 0);
        clock = '2026-12-06T07:00:00Z';
        const got = [5, 6, 4, 3, 2, 1, 0].map(i => [i, claim(A, games[i])]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        assert.deepEqual(got.map(x => x.reason), ['nic', '', '', '', '', 'limit', '']);
        assert.deepEqual(got.map(x => x.xp), [0, 150, 150, 150, 150, 0, 150]);
        assert.deepEqual([got[5].reward, got[5].items, got[6].rewards_left], [false, [], 2], 'nový den: jedna ze tří už použitá');
        assert.equal(q(`select count(*) from player_item_grants where user_id = '${A}' and key like 'revive:%-%'`), '5', 'pomůcky jen za hry s odměnou');
        assert.equal(q(`select count(*) from player_item_grants where user_id = '${A}' and key like 'conquest:%'`), '5', '50/50 za výhru má stejné podmínky (bod 18)');
    });

    await t.test('hra ve dvou (bod 20): odměna od 20 minut skutečného trvání; počet hráčů podle začátku hry (bod 11)', () => {
        const [A, B, C] = people(3);
        clock = '2026-12-07T08:00:00Z';
        const waiting = create(A, { players: 2, ...DAY });
        assert.equal(waiting.reward_rule, 'aspon20');
        const short = started([A, B], DAY, ['Q213', 'Q36']);
        const long = started([A, B], {}, ['Q213', 'Q36']);
        for (const g of [short.id, long.id]) { moves(g, A); score(g, A, 4, clock); score(g, B, 2, clock); }
        assert.equal(state(A, short.id).reward_rule, 'aspon20');
        finished(short.id, plus(clock, 19 * 60), 19); finished(long.id, plus(clock, 20 * 60), 20);
        clock = plus(clock, 3600);
        const [x, y] = [claim(A, short.id), claim(A, long.id)];
        assert.deepEqual([x.reason, x.xp, x.items, y.reason, y.xp], ['kratka', 0, [], '', 150], 'hra na 3 dny dohraná za 19 minut nic');
        assert.deepEqual([state(A, short.id).reward_rule, state(A, long.id).reward_rule], ['kratka', 'ok']);
        // Tři začali, jeden mezitím smazal účet: pořád hra tří hráčů
        const three = started([A, B, C], {}, ['Q213', 'Q36', 'Q142']);
        moves(three.id, B); score(three.id, B, 4, clock); score(three.id, A, 6, clock);
        q(`delete from auth.users where id = '${C}'`);
        finished(three.id, plus(clock, 300), 5);
        clock = plus(clock, 3600);
        const z = claim(B, three.id);
        assert.deepEqual([z.players, z.place, z.reason, z.xp], [3, 2, '', 100]);
    });

    await t.test('XP podle průměru botů (bod 20), zaokrouhlené na celá procenta', () => {
        const [A] = people(1);
        clock = '2026-12-08T08:00:00Z';
        const g = create(A, { players: 4 });
        addBots(A, g.id, 1, 'hard');
        assert.equal(addBots(A, g.id, 1, 'easy').xp_share, 60);
        assert.equal(addBots(A, g.id, 1, 'easy').xp_share, 47, '(100 + 20 + 20) / 3');
        moves(g.id, A); score(g.id, A, 9, clock);
        q(`update conquest_players set score = 1 where game_id = '${g.id}' and bot_level is not null`);
        finished(g.id, clock, 20);
        assert.deepEqual([claim(A, g.id).xp, claim(A, g.id).xp_share], [71, 47], '150 × 0,47');
    });

    await t.test('shoda bodů i času (bod 20): rozhodne víc vyhraných bitev (dobytí, pobourání i obrana), jinak společné místo s plnou odměnou', () => {
        const [A, B, C, D] = people(4);
        clock = '2026-12-09T08:00:00Z';
        const g = started([A, B, C, D], {}, ['Q213', 'Q36', 'Q142', 'Q29']);
        const at = plus(clock, 60);
        [A, B, C].forEach(u => score(g.id, u, 4, at)); score(g.id, D, 6, at);
        moves(g.id, A, 1, 2); moves(g.id, C, 1, 2); moves(g.id, B, 1, 2);
        q(`insert into conquest_moves (game_id, user_id, period, kind, territory, success, result) values ('${g.id}', '${B}', 1, 'defend', 'Q36', true, 'repel')`);
        finished(g.id, plus(clock, 1200), 20);
        clock = plus(clock, 1300);
        assert.deepEqual([D, B, A, C].map(u => claim(u, g.id).place), [1, 2, 3, 3]);
        assert.deepEqual([A, C].map(u => claim(u, g.id).xp), [50, 50], 'společné třetí místo: oba plnou odměnu');
    });

    await t.test('další kolo (bod 3, kola po hodině): vyřazený člověk ve hře už jen s boty smí Chci další kolo; dokud na mapě je jiný člověk, ne a server to řekne', () => {
        const [A, B] = people(2);
        clock = '2026-12-10T10:00:00Z';
        const solo = create(A, { players: 2, ...HOUR });
        const bot = addBots(A, solo.id, 1, 'easy').players.find(p => p.bot).id;
        clearMap(solo.id); place(solo.id, 'Q36', bot, { home: true });
        q(`delete from player_items where user_id = '${A}'`);
        clock = plus(clock, 30);
        let st = state(A, solo.id);
        clock = plus(clock, 10); st = state(A, solo.id);
        assert.deepEqual([st.round.done, st.round.can_ready], [true, true], 'bot dohrál, vyřazený rozhoduje');
        assert.ok(json(roundReady(A, solo.id)).next_at, 'odpočet běží');
        clock = plus(clock, 6);
        assert.equal(state(A, solo.id).round.period, 1);
        // Ve hře je další člověk s územím: vyřazený chce další kolo sám a nic neblokuje
        const pair = started([A, B], HOUR, ['Q213', 'Q36']);
        place(pair.id, 'Q213', null);
        for (let i = 0; i < 3; i++) ok(build(B, pair.id, 'Q36', 'fortify', false));
        st = state(A, pair.id);
        assert.deepEqual([st.round.done, st.round.can_ready, st.round.ready], [true, false, [A]]);
        denied(roundReady(A, pair.id), /Další kolo chtějí hráči, kteří mají na mapě území\./);
        assert.ok(json(roundReady(B, pair.id)).next_at);
    });

    await t.test('konec kola (body 4 a 5): bot nedohraje kolo, dokud běží bitva s člověkem; důl a strážní věž se za opevnitelné nepočítají', () => {
        const [A, B] = people(2);
        clock = '2026-12-10T11:00:00Z';
        const g = started([A, B], {}, ['Q213', 'Q36']);
        const check = (sql) => sys(`select ${sql} from conquest_games g where g.id = '${g.id}'`);
        ok(build(B, g.id, 'Q36', 'fortify', false)); ok(build(B, g.id, 'Q36', 'fortify', false)); ok(build(A, g.id, 'Q213', 'fortify', false));
        const s = json(begin(A, g.id, 'Q214'));
        assert.equal(check('conquest_round_humans_done(g)'), 'f', 'poslední tah člověka je ještě bitva');
        clock = plus(clock, 5); answer(A, s.id, 0);
        // Celá mapa A, všechno opevněné naplno, jen jedno území s dolem a jedno s věží: opevnit už nejde nic
        q(`update conquest_territories set owner = '${A}', level = case when home then 3 else 2 end, building = case when home then null else 'wall' end where game_id = '${g.id}'`);
        place(g.id, 'Q214', A, { building: 'mine' }); place(g.id, 'Q40', A, { building: 'tower' });
        q(`update conquest_moves set period = -1 where game_id = '${g.id}' and user_id = '${A}'`);
        assert.ok(Number(sys(`select conquest_budget('${g.id}', '${A}') ->> 'left'`)) > 0, 'tahy má');
        assert.equal(check(`conquest_round_player_done(g, '${A}')`), 't', 'nemá co hrát, kolo na něj nečeká');
        place(g.id, 'Q40', A, { level: 1, building: 'wall' });
        assert.equal(check(`conquest_round_player_done(g, '${A}')`), 'f', 'palisádu opevnit jde');
    });

    await t.test('bitva před koncem hry (bod 6): termín nejpozději s koncem hry, pod 20 s nezačne a pod 10 s se do ní nejde přidat', () => {
        const [A, B, C] = people(3);
        clock = '2026-12-10T12:00:00Z';
        const g = started([A, B, C], {}, ['Q213', 'Q36', 'Q40']);
        const end = plus(clock, 1200);
        clock = plus(end, -30);
        const s = json(begin(A, g.id, 'Q214'));
        assert.deepEqual([iso(s.ends_at), iso(s.deadline)], [end, end]);
        clock = plus(end, -19);
        denied(begin(B, g.id, 'Q34'), /Hra za chvíli skončí, bitva by se nestihla\./);
        assert.equal(pulse(B, g.id).sieges[0].can_join, true);
        clock = plus(end, -15);
        const second = json(joinSiege(B, s.id));
        assert.deepEqual([iso(second.ends_at), iso(second.deadline)], [end, end]);
        clock = plus(end, -9);
        assert.equal(pulse(C, g.id).sieges[0].can_join, false);
        denied(joinSiege(C, s.id), /Hra za chvíli skončí, bitva by se nestihla\./);
        assert.equal(Number(q(`select count(*) from conquest_moves where game_id = '${g.id}' and user_id in ('${B}', '${C}') and kind = 'attack'`)), 0, 'odmítnutý útok nestojí tah');
    });

    await t.test('poklad přes hranici kola (bod 7): tah navíc patří do kola, kdy se bitva vyhodnotila', () => {
        const [A, B] = people(2);
        clock = '2026-12-10T13:00:00Z';
        const g = started([A, B], {}, ['Q213', 'Q36']);
        place(g.id, 'Q214', null, { treasure: true });
        clock = plus(clock, 290);
        const s = json(begin(A, g.id, 'Q214'));
        clock = plus(clock, 15);
        assert.equal(answer(A, s.id, 0).move.r, 'capture');
        const budget = state(A, g.id).budget;
        assert.deepEqual([budget.period, budget.treasures, budget.total, budget.left], [1, 1, 3, 3]);
        clock = plus(clock, 300);
        assert.deepEqual([state(A, g.id).budget.period, state(A, g.id).budget.treasures], [2, 0], 'jen jednou');
    });

    await t.test('přidání do bitvy (bod 8): can_join slibuje přesně to, co conquest_siege_join přijme; název odpovědi až po vlastní odpovědi (bod 16)', () => {
        const [A, B, V] = people(3);
        clock = '2026-12-10T14:00:00Z';
        const g = started([A, B, V], {}, ['Q213', 'Q36', 'Q142']);
        place(g.id, 'Q214', V, { building: 'tower' });
        const s = json(begin(A, g.id, 'Q214'));
        assert.deepEqual([s.question.prompt, 'answerItem' in s.question], [QUESTION.prompt, false], 'otázka bez prozrazené odpovědi');
        assert.equal(pulse(B, g.id).sieges[0].can_join, true);
        assert.equal(JSON.stringify([A, B, V].map(u => [pulse(u, g.id), state(u, g.id)])).includes('answerItem'), false, 'neprozradí ji ani puls a stav hry');
        clock = plus(clock, 4);
        const waiting = answer(A, s.id, 0);
        assert.equal(waiting.status, 'waiting', 'bitva čeká na obránce s věží');
        assert.equal(waiting.siege.question.answerItem, 'Litva', 'kdo odpověděl, název dostane');
        // Všichni útočníci odpověděli: jako útočník už ne, majitel s věží ano
        assert.equal(pulse(B, g.id).sieges[0].can_join, false);
        denied(joinSiege(B, s.id), /Bitva už skončila\./);
        assert.deepEqual([pulse(V, g.id).sieges[0].can_join, pulse(V, g.id).sieges[0].can_defend], [true, true]);
        ok(joinSiege(V, s.id));
    });

    await t.test('lobby (bod 9): odchod i odebrání bota spustí hru, když všichni zbylí chtějí hrát', () => {
        const [A, B, C] = people(3);
        clock = '2026-12-10T15:00:00Z';
        const g = create(A, { players: 4 });
        ok(join(B, g.code)); ok(join(C, g.code, 'zelena'));
        ready(A, g.id); ready(B, g.id);
        assert.equal(status(g.id), 'lobby', 'C ještě nechce');
        ok(as(C, `select conquest_leave('${g.id}');`));
        assert.equal(status(g.id), 'running');
        assert.equal(q(`select players_start from conquest_games where id = '${g.id}'`), '2');
        // Lobby, které takhle uvázlo ještě ve schématu 107 (všichni zbylí připravení, a přesto nezačalo), rozjede i odebrání bota
        const h = create(B, { players: 5 });
        addBots(B, h.id, 3, 'easy');
        q(`update conquest_players set ready = true where game_id = '${h.id}'`);
        const bot = q(`select user_id from conquest_players where game_id = '${h.id}' and bot_level is not null limit 1`);
        assert.equal(json(as(B, `select conquest_remove_bot('${h.id}', '${bot}');`)).status, 'running');
        assert.equal(q(`select players_start from conquest_games where id = '${h.id}'`), '3');
    });

    await t.test('správce lobby (bod 20): odebere hráče, který neklikl na Chci hrát; ten dostane zprávu a vrátí se jen na pozvání; zbylí připravení hned hrají', () => {
        const [A, B, C, D] = people(4);
        clock = '2026-12-10T16:00:00Z';
        const g = create(A, { players: 4 });
        ok(join(B, g.code)); ok(join(C, g.code, 'zelena')); ready(B, g.id);
        const flags = (list) => list.map(p => [p.id, p.can_kick]);
        assert.deepEqual(flags(state(A, g.id).players), [[A, false], [B, false], [C, true]]);
        assert.deepEqual(flags(state(B, g.id).players), [[A, false], [B, false], [C, false]]);
        denied(kick(B, g.id, C), /správce lobby/);
        denied(kick(D, g.id, C), /nehraješ/);
        denied(kick(A, g.id, B), /Kdo klikl na Chci hrát, toho odebrat nejde\./);
        denied(kick(A, g.id, A), /Sebe odebrat nejde/);
        const after = json(kick(A, g.id, C));
        assert.deepEqual([after.status, after.players.map(p => p.id)], ['lobby', [A, B]]);
        assert.deepEqual(json(kick(A, g.id, C)).players.length, 2, 'podruhé beze změny');
        assert.deepEqual(lobby(C).kicked.map(k => [k.id, k.map]), [[g.id, 'evropa']]);
        denied(join(C, g.code, 'zelena'), /odebral správce lobby\. Vrátit se můžeš jen na pozvání\./);
        befriend(A, C);
        ok(invite(A, g.id, [C]));
        ok(join(C, g.code, 'zelena'));
        assert.deepEqual(lobby(C).kicked, [], 'zpátky ve hře');
        ready(A, g.id);
        assert.equal(json(kick(A, g.id, C)).status, 'running', 'zbyli jen připravení');
        denied(kick(A, g.id, B), /ještě nezačala/);
        clock = plus(clock, 25 * 3600);
        assert.deepEqual(lobby(C).kicked, [], 'zpráva jen 24 hodin');
    });

    await t.test('opuštění hry (bod 20): jen vyřazený, místo se uvolní, na odměnu nárok zůstane a na jeho Ankh se nečeká', () => {
        const [A, B, C] = people(3);
        clock = '2026-12-10T17:00:00Z';
        const g = started([A, B, C], {}, ['Q213', 'Q36', 'Q142']);
        moves(g.id, A);
        denied(quit(A, g.id), /jen když ti na mapě nezbylo žádné území/);
        assert.equal(state(A, g.id).can_quit, false);
        place(g.id, 'Q213', null);
        const active = () => Number(sys(`select conquest_active_count('${A}')`));
        assert.deepEqual([state(A, g.id).can_quit, active()], [true, 1]);
        const out = json(quit(A, g.id)); ok(quit(A, g.id));
        assert.deepEqual([out.can_quit, out.players.find(p => p.id === A).quit, active()], [false, true, 0]);
        assert.equal(lobby(A).mine.some(x => x.id === g.id), false);
        denied(as(A, `select conquest_use_revive('${g.id}', 'Q213');`), /opuštěnou/);
        assert.deepEqual(state(B, g.id).round.ready.includes(A), true, 'na další kolo na něj nikdo nečeká');
        // Skončí s bodem (dostal ho dřív) a s dobytím: odměnu dostane i tak
        score(g.id, A, 1, clock); score(g.id, B, 4, clock); score(g.id, C, 2, clock);
        clock = plus(clock, 1201);
        assert.deepEqual(lobby(A).unclaimed, [g.id]);
        assert.deepEqual([claim(A, g.id).place, claim(A, g.id).reward], [3, true]);
    });

    await t.test('Ankh v posledním kole (bod 19): dohrané kolo počká na vyřazeného 60 s; bez Ankhu nebo po opuštění hry skončí hned', () => {
        const [A, B] = people(2);
        const scene = (at) => {
            clock = at;
            const g = started([A, B], {}, ['Q213', 'Q36']);
            place(g.id, 'Q213', null);
            q(`delete from player_items where user_id = '${A}'; insert into player_items (user_id, kind, count) values ('${A}', 'revive', 1)`);
            clock = plus(at, 910);
            for (let i = 0; i < 2; i++) ok(build(B, g.id, 'Q36', 'fortify', false));
            return g;
        };
        const g = scene('2026-12-10T18:00:00Z');
        const st = state(A, g.id);
        assert.deepEqual([st.status, st.round.last, st.round.done, iso(st.round.wait_until), st.items.can_revive], ['running', true, true, plus('2026-12-10T18:00:00Z', 970), true]);
        clock = plus(clock, 30);
        ok(as(A, `select conquest_use_revive('${g.id}', 'Q213');`));
        assert.deepEqual([state(A, g.id).status, state(A, g.id).round.done], ['running', false], 'vrácený hráč ještě hraje');
        // Nepoužije ho: po minutě konec
        const h = scene('2026-12-10T19:00:00Z');
        clock = plus(clock, 59);
        assert.equal(pulse(B, h.id).status, 'running');
        clock = plus(clock, 2);
        assert.equal(pulse(B, h.id).status, 'finished', 'konec i jen z pulsu');
        // Opustí hru: konec hned
        const k = scene('2026-12-10T20:00:00Z');
        assert.equal(state(B, k.id).status, 'running');
        assert.equal(json(quit(A, k.id)).status, 'finished');
    });

    await t.test('Rychlá hra (body 10 a 13): zmizí až 7 dní po posledním přidání; blokovaní hráči se v ní nepotkají a každý má svou', () => {
        const [A, B, C] = people(3);
        clock = '2027-03-10T08:00:00Z';
        const open = (uid) => lobby(uid).open.find(x => x.preset === 'evropa-3d');
        const first = open(A);
        clock = plus(clock, 6 * 86400);
        ok(enter(A, first.id));
        clock = plus(clock, 2 * 86400);
        assert.equal(open(C).id, first.id, 'založená před 8 dny, ale hráč se přidal předevčírem');
        q(`insert into player_blocks (blocker, blocked) values ('${A}', '${B}')`);
        denied(enter(B, first.id), /přidat se nemůžeš|se přidat nemůžeš/);
        const other = open(B);
        assert.notEqual(other.id, first.id, 'blokovanému se založí jiná');
        assert.equal(open(B).id, other.id, 'jen jedna navíc');
        ok(enter(B, other.id));
        assert.equal(lobby(A).open.some(x => x.id === other.id), false, 'ani obráceně');
        clock = plus(clock, 5 * 86400 + 60);
        lobby(C);
        assert.equal(q(`select count(*) from conquest_games where id = '${first.id}'`), '0', '7 dní od posledního přidání');
    });

    await t.test('souběh (bod 12): šest her a třicet pozvánek za hodinu nepřekročí ani dvě zařízení naráz; zrušené hry se do pozvánek počítají', async () => {
        const [A, ...friends] = people(9);
        clock = '2026-12-11T08:00:00Z';
        for (let i = 0; i < 5; i++) { create(A, { players: 4 }); q(`update conquest_games set creator = null where creator = '${A}'`); }   // vlastní otevřené smí být jen 2
        const others = friends.slice(0, 2).map(f => create(f, { players: 4 }));
        const r = await Promise.all(others.map(g => run(`begin; ${wrap(A, `select conquest_join(null, '${g.code}', 'modra', 'orel');`)} select pg_sleep(0.6); commit;`)));
        assert.deepEqual(r.map(x => x.status === 0).sort(), [false, true], r.map(x => x.stderr).join(''));
        assert.equal(sys(`select conquest_active_count('${A}')`), '6');
        // Pozvánky: 7 přátel na hru, hra se vždy zruší; pátá dávka je přes limit
        const [host] = people(1);
        friends.slice(0, 7).forEach(f => befriend(host, f));
        for (let i = 0; i < 4; i++) {
            const g = create(host, { map: 'afrika', players: 8 });
            ok(invite(host, g.id, friends.slice(0, 7)));
            ok(as(host, `select conquest_leave('${g.id}');`));
        }
        const g = create(host, { map: 'afrika', players: 8 });
        denied(invite(host, g.id, friends.slice(0, 7)), /Pozvánek je teď moc/);
        ok(invite(host, g.id, friends.slice(0, 2)));
    });

    await t.test('útok jen bitvou (bod 15): conquest_move útok odmítne a nic nezmění, stavět jde dál', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T10:00:00Z';
        const g = started([A, B], {}, ['Q213', 'Q36']);
        denied(as(A, `select conquest_move('${g.id}', 'Q214', 'attack', true, 'Q213');`), /Útok začíná bitvou\. Obnov aplikaci a zkus to znovu\./);
        assert.equal(q(`select count(*) from conquest_moves where game_id = '${g.id}' and kind <> 'home'`), '0');
        ok(build(A, g.id, 'Q213'));
    });

    await t.test('domovy (bod 17): každá mapa má pro každý počet hráčů ověřené sady (kromě Evropy pro 7 a 8); hra vezme jednu z nich a rozdá ji v náhodném pořadí', () => {
        const maps = JSON.parse(q(`select json_agg(json_build_object('id', id, 'max', max_players)) from conquest_maps`));
        for (const map of maps) {
            const all = JSON.parse(q(`select json_agg(distinct territory) from conquest_regions where map = '${map.id}'`));
            const links = JSON.parse(q(`select json_agg(a || ' ' || b) from conquest_links where map = '${map.id}'`));
            for (let n = 2; n <= map.max; n++) {
                const sets = JSON.parse(q(`select coalesce(json_agg(homes), '[]') from conquest_home_sets('${map.id}', ${n})`));
                if (map.id === 'evropa' && n > 6) { assert.equal(sets.length, 0); continue; } // férová sada zatím není, domovy se vybírají po jednom
                assert.ok(sets.length >= (n > 6 ? 2 : 6), `${map.id} ${n}: málo sad (${sets.length})`);
                assert.equal(new Set(sets.map(s => [...s].sort().join(' '))).size, sets.length, `${map.id} ${n}: žádná sada dvakrát`);
                for (const set of sets) {
                    assert.equal(new Set(set).size, n, `${map.id} ${n}: ${set}`);
                    for (const home of set) assert.ok(all.includes(home), `${map.id} ${n}: ${home} na mapě není`);
                    // Česko má jen 14 území, pro 6 hráčů tam smí sousedit jedna dvojice
                    const pairs = set.flatMap((a, i) => set.slice(i + 1).filter(b => links.includes(`${a} ${b}`)).map(b => `${a} a ${b}`));
                    assert.ok(pairs.length <= (map.id === 'cesko' && n === 6 ? 1 : 0), `${map.id} ${n}: domovy ${pairs} sousedí`);
                }
            }
        }
        // Hry dvou lidí a dvou botů: domovy vždy tvoří ověřenou sadu a zakladatel nezačíná pořád na stejném místě sady
        const sets = JSON.parse(q(`select json_agg(homes) from conquest_home_sets('evropa', 4)`));
        const key = (list) => [...list].sort().join(' ');
        const spots = new Set(); const used = new Set();
        for (let i = 0; i < 16; i++) {
            const [A, B] = people(2);
            clock = plus('2027-04-01T08:00:00Z', i * 7200);
            const g = create(A, { players: 4 });
            ok(join(B, g.code)); addBots(A, g.id, 2, 'medium');
            assert.equal(status(g.id), 'running');
            const homes = JSON.parse(q(`select json_agg(t.territory order by p.seat) from conquest_territories t join conquest_players p on p.game_id = t.game_id and p.user_id = t.owner where t.game_id = '${g.id}' and t.home`));
            const set = sets.find(s => key(s) === key(homes));
            assert.ok(set, `domovy ${homes} nejsou ověřená sada`);
            used.add(key(set)); spots.add(set.indexOf(homes[0]));
        }
        assert.ok(used.size >= 4, `sady se střídají (${used.size})`);
        assert.ok(spots.size >= 3, `zakladatel začíná na různých místech sady (${[...spots]})`);
        // Mapa nebo počet hráčů bez sady: domovy po jednom co nejdál, jako dřív
        const [A, B] = people(2);
        clock = '2027-04-10T08:00:00Z';
        const real = q(`select pg_get_functiondef('conquest_home_sets(text, integer)'::regprocedure)`);
        q(`create or replace function conquest_home_sets(map_id text, players integer) returns table (homes text[]) language sql immutable as $$ select array['Q1', 'Q2'] where players = 2 $$`);
        const g = create(A, { players: 2 }); ok(join(B, g.code));
        assert.equal(q(`select count(*) from conquest_territories where game_id = '${g.id}' and home and owner is not null`), '2', 'neznámá sada se vynechá');
        q(real);
    });

    await t.test('upozornění „hra začala“: všem lidem kromě toho, kdo hru spustil; ne tomu, kdo už hraje, ne botům; jen čerstvě a vypnutelné', () => {
        const [A, B, C] = people(3);
        clock = '2026-12-11T11:00:00Z';
        const g = create(A, { players: 4 });
        ok(join(B, g.code)); ok(join(C, g.code, 'zelena'));
        addBots(A, g.id, 1, 'easy');
        const due = () => sys(`select string_agg(user_id::text || '|' || title || '|' || body || '|' || dedupe_key, ' ; ' order by user_id) from conquest_start_push_items() where dedupe_key like '%${g.id}%'`);
        const text = (u) => `${u}|Dobývání: hra začala|Hra Evropa na 20 minut právě běží. Zahraj první tahy, než kolo skončí.|cqs:${g.id}:${u}`;
        assert.equal(due(), [B, C].map(text).join(' ; '), 'A hru spustil přidáním bota');
        const home = q(`select territory from conquest_territories where game_id = '${g.id}' and owner = '${B}'`);
        ok(build(B, g.id, home));
        assert.equal(due(), text(C));
        q(`update profiles set push_conquest = false where id = '${C}'`);
        assert.equal(due(), '');
        q(`update profiles set push_conquest = true where id = '${C}'`);
        clock = plus(clock, 301);
        assert.equal(due(), '', 'po 5 minutách rychlé hry už ne');
    });

    await t.test('oprávnění: pomocné funkce a tabulky schématu 109 jen přes server; anon nic', () => {
        for (const fn of ['conquest_rewards_settle(uuid)', 'conquest_reward_day(uuid, date)', 'conquest_rewards_left(uuid)', 'conquest_reward_item(uuid, text)', 'conquest_battles_won(uuid, uuid)',
            'conquest_player_lock(uuid)', 'conquest_entry_block(conquest_games, uuid)', 'conquest_ensure_lobbies(uuid)', 'conquest_siege_join_block(conquest_sieges, conquest_games, uuid)',
            'conquest_round_voter(conquest_games, uuid)', 'conquest_revive_wait(conquest_games)', 'conquest_can_quit(conquest_games, uuid)', 'conquest_start_push_items()', 'conquest_bots_tick()',
            'conquest_far_territory(uuid, text)', 'conquest_homes(conquest_games, integer)', 'conquest_home_sets(text, integer)']) {
            assert.equal(q(`select has_function_privilege('authenticated', '${fn}', 'execute') or has_function_privilege('anon', '${fn}', 'execute')`), 'f', fn);
        }
        for (const fn of ['conquest_claim(uuid, boolean)', 'conquest_claim_ack(uuid)', 'conquest_quit(uuid)', 'conquest_kick(uuid, uuid)']) {
            assert.deepEqual([q(`select has_function_privilege('authenticated', '${fn}', 'execute')`), q(`select has_function_privilege('anon', '${fn}', 'execute')`)], ['t', 'f'], fn);
        }
        const [A] = people(1);
        for (const table of ['conquest_kicks', 'conquest_invite_log']) denied(as(A, `select * from ${table};`), /permission denied/);
        for (const sql of ['conquest_quit', 'conquest_claim_ack', 'conquest_claim']) denied(as(null, `select ${sql}('${id(1)}');`), /Přihlas se/);
    });
});
