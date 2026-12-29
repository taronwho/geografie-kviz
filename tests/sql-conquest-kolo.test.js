// Další kolo v Dobývání (PostgreSQL 16, blok 129, docs/sovicka/167-dobyvani-revize.md): v rychlé hře začne samo, jakmile všichni dohrají, odpočet
// 5 s, nevyužité tahy, otevřená bitva, vyřazený hráč a Ankh, boti, poslední kolo, souběh, hra rozehraná před aktualizací, starší aplikace.
// Spouští se jen s psql a serverem (viz tests/sql-rating.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');

const host = process.env.PGHOST || '/tmp';
const port = process.env.PGPORT || '5439';
const dbName = `mudrlant_dobkolo_${process.pid}`;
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
const TEN = { minutes: 60, per: 'min10', actions: 2 };
const DAY = { hours: 72, minutes: null, per: 'day', actions: 5 };
const HOUR = { hours: 12, minutes: null, per: 'hour', actions: 3 };
const join = (uid, code, colour = 'modra') => as(uid, `select conquest_join(null, ${lit(code)}, ${lit(colour)}, 'orel');`);
const enter = (uid, game, colour = 'modra') => as(uid, `select conquest_join(${lit(game)}, null, ${lit(colour)}, 'orel');`);
const ready = (uid, game) => json(as(uid, `select conquest_ready(${lit(game)}, true);`));
const addBots = (uid, game, n, level) => json(as(uid, `select conquest_add_bots(${lit(game)}, ${n}, ${lit(level)});`));
const state = (uid, game) => json(as(uid, `select conquest_state(${lit(game)});`));
const pulse = (uid, game) => json(as(uid, `select conquest_pulse(${lit(game)});`));
const begin = (uid, game, target, source = null) => as(uid, `select conquest_siege_begin(${lit(game)}, ${lit(target)}, ${lit(JSON.stringify(QUESTION))}::jsonb, 0::smallint, ${lit(source)});`);
const joinSiege = (uid, siege) => as(uid, `select conquest_siege_join(${lit(siege)}, null);`);
const answer = (uid, siege, choice) => json(as(uid, `select conquest_siege_answer(${lit(siege)}, ${choice}::smallint);`));
const build = (uid, game, target, kind = 'fortify', correct = true) => as(uid, `select conquest_move(${lit(game)}, ${lit(target)}, ${lit(kind)}, ${correct}, null);`);
const roundReady = (uid, game, on = true) => as(uid, `select conquest_round_ready(${lit(game)}, ${on});`);
const quit = (uid, game) => as(uid, `select conquest_quit(${lit(game)});`);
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
// Hráč propálí n tahů neúspěšným opevněním domova (stejná cesta jako aplikace), vrátí stav po posledním
const burn = (uid, game, home, n) => { let st = null; for (let i = 0; i < n; i++) st = json(build(uid, game, home, 'fortify', false)); return st; };
const round = (uid, game) => pulse(uid, game).round;
const row = (game) => JSON.parse(q(`select jsonb_build_object('no', round_no, 'at', round_at, 'ends', ends_at, 'status', status) from conquest_games where id = '${game}'`));
const give = (uid, kind, count) => q(`insert into player_items (user_id, kind, count) values ('${uid}', '${kind}', ${count}) on conflict (user_id, kind) do update set count = excluded.count`);

test('SQL: další kolo Dobývání (blok 129)', { skip: !available && 'PostgreSQL není dostupný' }, async (t) => {
    assert.equal(psql('postgres', `create database ${dbName}`).status, 0);
    t.after(() => psql('postgres', `drop database if exists ${dbName} with (force)`));
    q(bootstrap);
    for (let i = 0; i < 2; i++) ok(psql(dbName, '', schema));

    await t.test('rychlá hra (kolo 5 i 10 minut): po posledním tahu všech začne odpočet 5 s bez klepnutí a hra se zkrátí o přeskočený zbytek', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T07:00:00Z';
        for (const [options, length, total] of [[{}, 300, 1200], [TEN, 600, 3600]]) {
            const from = clock;
            const g = started([A, B], options, ['Q213', 'Q36']);
            const first = burn(A, g.id, 'Q213', 2);
            assert.deepEqual([first.round.auto, first.round.done, first.round.next_at, first.round.can_ready], [true, false, null, false], 'B má tahy: čeká se');
            clock = plus(from, 40);
            burn(B, g.id, 'Q36', 1);
            assert.equal(round(A, g.id).next_at, null, 'B má ještě tah');
            const st = burn(B, g.id, 'Q36', 1);
            assert.deepEqual([st.round.done, iso(st.round.next_at), st.round.period, st.round.can_ready], [true, plus(from, 45), 0, false]);
            assert.equal(iso(st.ends_at), plus(from, 45 + total - length));
            clock = plus(from, 44);
            assert.equal(round(A, g.id).period, 0);
            clock = plus(from, 45);
            const next = state(A, g.id);
            assert.deepEqual([next.round.period, next.budget.left, next.round.done, next.round.next_at, iso(next.round.ends_at)], [1, 2, false, null, plus(from, 45 + length)]);
            // Nové kolo se samo neposune, dokud nikdo nehrál
            clock = plus(from, 60);
            assert.deepEqual([round(B, g.id).period, row(g.id).no], [1, 1]);
            clock = plus(from, 7200);
        }
    });

    await t.test('odměna ve dvou: přeskočené zbytky kol se do 20 minut počítají, předčasný konec v prvním kole odměnu nedá', () => {
        const [A, B] = people(2);
        clock = '2026-12-12T07:00:00Z';
        const rule = (g) => q(`set mudrlant.test_now = '${clock}'; select conquest_reward_rule(g) from conquest_games g where id = '${g.id}'`);
        const g = started([A, B], {}, ['Q213', 'Q36']);
        const early = started([A, B], {}, ['Q213', 'Q36']);
        assert.equal(rule(g), 'aspon20');
        for (let i = 0; i < 4; i++) {
            burn(A, g.id, 'Q213', 2); burn(B, g.id, 'Q36', 2);
            if (i < 3) assert.equal(rule(g), 'aspon20', `kolo ${i}`);
            clock = plus(clock, 10);
        }
        assert.deepEqual([state(A, g.id).status, rule(g)], ['finished', 'ok'], 'čtyři kola dohraná za minutu');
        q(`update conquest_games set status = 'finished', ends_at = '${plus('2026-12-12T07:00:00Z', 200)}' where id = '${early.id}'`);
        assert.equal(rule(early), 'kratka');
    });

    await t.test('kola po hodině a po dni: samo nezačne nic, čeká se na klepnutí všech; odpočet má také 5 s', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T09:00:00Z';
        for (const [options, n] of [[HOUR, 3], [DAY, 5]]) {
            const g = started([A, B], options, ['Q213', 'Q36']);
            burn(A, g.id, 'Q213', n - 1);
            denied(roundReady(A, g.id), /Další kolo jde chtít, až všichni dohrají své tahy\./, 'se zbylými tahy to jde jen v rychlé hře');
            burn(A, g.id, 'Q213', 1); burn(B, g.id, 'Q36', n);
            sys('select conquest_bots_tick()');
            const st = round(A, g.id);
            assert.deepEqual([st.auto, st.done, st.next_at, st.can_ready, st.ready], [false, true, null, true, []]);
            assert.equal(json(roundReady(A, g.id)).next_at, null);
            assert.equal(iso(json(roundReady(B, g.id)).next_at), plus(clock, 5));
            assert.equal(row(g.id).no, 1);
        }
    });

    await t.test('nevyužité tahy: kolo drží, dokud hráč neklepne na Chci další kolo; vzít zpět jde; i pak smí tahy zahrát', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T10:00:00Z';
        const g = started([A, B], { actions: 3 }, ['Q213', 'Q36']);
        burn(A, g.id, 'Q213', 1);
        // A se zbylých dvou tahů vzdá hned, B ještě hraje: nic se neděje
        let st = json(roundReady(A, g.id));
        assert.deepEqual([st.ready, st.done, st.next_at, st.can_ready], [[A], false, null, false]);
        assert.deepEqual(json(roundReady(A, g.id)).ready, [A], 'podruhé beze změny');
        assert.deepEqual(json(roundReady(A, g.id, false)).ready, [], 'Ještě ne');
        assert.equal(state(A, g.id).round.can_ready, true);
        burn(B, g.id, 'Q36', 3);
        sys('select conquest_bots_tick()');
        st = round(B, g.id);
        assert.deepEqual([st.ready, st.done, st.next_at, st.can_ready], [[B], false, null, false], 'A má dva tahy a nic nechtěl: čeká se na něj');
        // A klepne: byl poslední, na koho se čekalo
        clock = plus(clock, 30);
        st = json(roundReady(A, g.id));
        assert.deepEqual([st.done, iso(st.next_at), st.ready], [true, plus(clock, 5), [A, B]]);
        clock = plus(clock, 6);
        st = state(A, g.id);
        assert.deepEqual([st.round.period, st.budget.left, st.round.ready], [1, 3, []], 'zbylé tahy propadly a klepnutí platilo jen pro minulé kolo');
        // Kdo klepl, smí tahy ještě zahrát, jeho klepnutí platí dál
        json(roundReady(B, g.id));
        burn(B, g.id, 'Q36', 1);
        assert.deepEqual(round(B, g.id).ready, [B]);
        // Nikdo nic nedělá: kolo skončí až po své délce
        json(roundReady(B, g.id, false));
        clock = plus(clock, 298);
        assert.equal(state(A, g.id).round.period, 1);
        clock = plus(clock, 2);
        assert.equal(state(A, g.id).round.period, 2);
    });

    await t.test('Tah navíc: smaže klepnutí hráče a na něj se zase čeká; v odpočtu nejde, v novém kole ano', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T11:00:00Z';
        const g = started([A, B], {}, ['Q213', 'Q36']);
        give(A, 'extra_move', 1); give(B, 'extra_move', 1);
        burn(A, g.id, 'Q213', 1);
        json(roundReady(A, g.id));
        const used = json(as(A, `select conquest_use_extra('${g.id}');`));
        assert.deepEqual([used.round.ready, used.round.can_ready, used.budget.left], [[], true, 2]);
        burn(B, g.id, 'Q36', 2);
        assert.equal(round(B, g.id).next_at, null, 'A má tahy');
        burn(A, g.id, 'Q213', 2);
        assert.ok(round(B, g.id).next_at);
        denied(as(B, `select conquest_use_extra('${g.id}');`), /Další kolo právě začíná\. Tah navíc použij až v něm\./);
        clock = plus(clock, 6);
        assert.equal(json(as(B, `select conquest_use_extra('${g.id}');`)).budget.left, 3);
    });

    await t.test('otevřená bitva i s obráncem ve věži kolo drží, i když všichni klepli; začne až po vyhodnocení', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T12:00:00Z';
        const g = started([A, B], {}, ['Q213', 'Q36']);
        place(g.id, 'Q214', B, { building: 'tower' });
        burn(B, g.id, 'Q36', 1);
        burn(A, g.id, 'Q213', 1);
        const s = json(begin(A, g.id, 'Q214', 'Q213'));
        assert.equal(state(A, g.id).budget.left, 0);
        json(roundReady(B, g.id));
        assert.deepEqual([round(A, g.id).done, round(A, g.id).next_at], [false, null], 'poslední tah je ještě v bitvě');
        // Obránce s věží má ještě tah: přidá se, otázku má rozehranou a útočník už odpověděl
        clock = plus(clock, 2);
        ok(joinSiege(B, s.id));
        clock = plus(clock, 1);
        assert.notEqual(answer(A, s.id, 0).status, 'resolved', 'čeká se na obránce');
        clock = plus(clock, 20);
        sys('select conquest_bots_tick()');
        assert.deepEqual([round(B, g.id).done, round(B, g.id).next_at], [false, null], 'rozehraná otázka obránce');
        // Neodpoví: bitva skončí po termínu a kolo se posune
        clock = plus(clock, 60);
        const st = state(A, g.id);
        assert.deepEqual([st.sieges.filter(x => x.status === 'open').length, st.round.done, iso(st.round.next_at)], [0, true, plus(clock, 5)]);
    });

    await t.test('vyřazený hráč kolo nedrží; Ankh použije v odpočtu i v dalším kole', () => {
        const [A, B, C] = people(3);
        clock = '2026-12-11T13:00:00Z';
        const g = started([A, B, C], {}, ['Q213', 'Q36', 'Q183']);
        place(g.id, 'Q183', null);
        q(`update conquest_players set lost_period = 0 where game_id = '${g.id}' and user_id = '${C}'`);
        give(C, 'revive', 2);
        burn(A, g.id, 'Q213', 2);
        const st = burn(B, g.id, 'Q36', 2);
        assert.deepEqual([iso(st.round.next_at), st.round.hold_until], [plus(clock, 5), null], 'na mapě jsou lidé: na Ankh se nečeká');
        clock = plus(clock, 3);
        assert.equal(json(as(C, `select conquest_use_revive('${g.id}', 'Q183');`)).round.period, 0);
        clock = plus(clock, 2);
        const back = state(C, g.id);
        assert.deepEqual([back.round.period, back.budget.left > 0], [1, true], 'v novém kole hraje');
        burn(A, g.id, 'Q213', 2); burn(B, g.id, 'Q36', 2);
        assert.equal(round(A, g.id).next_at, null, 'teď se čeká i na C');
    });

    await t.test('na mapě zbyli jen boti: kolo vyřazení počká s Ankhem 60 s, klepnutí nebo odchod čekání zkrátí, bez Ankhu nic; hra doběhne sama do konce', () => {
        const [A] = people(1);
        const solo = () => {
            const g = create(A, { players: 2 });
            const bot = addBots(A, g.id, 1, 'easy').players.find(p => p.bot).id;
            clearMap(g.id); place(g.id, 'Q36', bot, { home: true });
            q(`update conquest_players set lost_period = 0 where game_id = '${g.id}' and user_id = '${A}'`);
            return g;
        };
        clock = '2026-12-11T14:00:00Z';
        give(A, 'revive', 1);
        let g = solo();
        let st = state(A, g.id);
        clock = plus(clock, 1); st = state(A, g.id);
        assert.deepEqual([st.round.done, st.round.next_at, st.round.can_ready, st.round.wait_until], [true, null, true, null]);
        const until = iso(st.round.hold_until);
        assert.ok(Date.parse(until) - Date.parse(clock) > 50e3 && Date.parse(until) - Date.parse(clock) <= 60e3, until);
        assert.ok(json(roundReady(A, g.id)).next_at, 'klepnutí: odpočet hned');
        // Odchod ze hry
        g = solo();
        clock = plus(clock, 1); state(A, g.id); clock = plus(clock, 1);
        assert.ok(state(A, g.id).round.hold_until);
        ok(quit(A, g.id));
        assert.equal(row(g.id).no, 1, 'po odchodu se nečeká');
        // Čekání vyprší samo: stačí puls
        g = solo();
        clock = plus(clock, 1); state(A, g.id); clock = plus(clock, 62);
        assert.ok(round(A, g.id).next_at);
        // Bez Ankhu: kola botů se střídají samy až do konce hry, bez jediného klepnutí
        q(`delete from player_items where user_id = '${A}'`);
        g = solo();
        const seen = new Set();
        const start = Date.parse(clock);
        for (let i = 0; i < 80 && row(g.id).status === 'running'; i++) { const r = round(A, g.id); if (r) seen.add(r.period); clock = plus(clock, 5); }
        assert.equal(row(g.id).status, 'finished');
        assert.deepEqual([...seen], [0, 1, 2], 'poslední kolo dohrají boti hned a hra v něm skončí');
        assert.equal(q(`select max(period) from conquest_moves where game_id = '${g.id}'`), '3');
        assert.ok(Date.parse(clock) - start < 300e3, 'dřív než jedno celé kolo');
    });

    await t.test('boti s tahy rozloženými v kole: po posledním tahu člověka (nebo jeho klepnutí) dohrají hned a začne odpočet', () => {
        const [A] = people(1);
        clock = '2026-12-11T15:00:00Z';
        for (const tap of [false, true]) {
            const g = create(A, { players: 4 });
            const bots = addBots(A, g.id, 3, 'medium').players.filter(p => p.bot).map(p => p.id);
            const home = state(A, g.id).territories.find(x => x.o === A && x.h).t;
            const count = () => Number(q(`select count(*) from conquest_moves where game_id = '${g.id}' and user_id <> '${A}' and kind in ('attack', 'fortify')`));
            burn(A, g.id, home, 1);
            const before = state(A, g.id);
            assert.deepEqual([before.round.done, before.round.next_at], [false, null]);
            assert.ok(count() < 6, 'boti ještě nedohráli');
            const after = tap ? json(roundReady(A, g.id)) : burn(A, g.id, home, 1).round;
            // Rozehraná bitva bota se nejdřív dohraje
            let r = after;
            for (let i = 0; i < 20 && !r.next_at; i++) { clock = plus(clock, 5); r = round(A, g.id); }
            assert.ok(r.next_at, 'odpočet běží');
            assert.deepEqual([...r.ready].sort(), [A, ...bots].sort());
            const left = Object.entries(state(A, g.id).budgets).filter(([who]) => who !== A && bots.includes(who)).filter(([who, b]) => b.left > 0
                && q(`select bot_idle from conquest_players where game_id = '${g.id}' and user_id = '${who}'`) !== '0');
            assert.deepEqual(left, [], 'žádný bot nemá zbylý tah, který mohl zahrát');
            clock = plus(clock, 6);
            assert.equal(state(A, g.id).round.period, 1);
        }
    });

    await t.test('dva hráči dohrají ve stejnou chvíli a více pulsů najednou: kolo se posune jen o jedno', async () => {
        const [A, B] = people(2);
        clock = '2026-12-11T16:00:00Z';
        for (let i = 0; i < 4; i++) {
            const g = started([A, B], {}, ['Q213', 'Q36']);
            burn(A, g.id, 'Q213', 1); burn(B, g.id, 'Q36', 1);
            const last1 = wrap(A, `select conquest_move('${g.id}', 'Q213', 'fortify', false, null);`);
            const last2 = wrap(B, `select conquest_move('${g.id}', 'Q36', 'fortify', false, null);`);
            const look = (u) => wrap(u, `select conquest_pulse('${g.id}'); select conquest_state('${g.id}');`);
            const done = await Promise.all([run(last1), run(last2), run(look(A)), run(look(B)), run(`set mudrlant.test_now = '${clock}'; select conquest_bots_tick();`)]);
            done.forEach(r => assert.equal(r.status, 0, r.stderr));
            const at = row(g.id);
            assert.deepEqual([at.no, iso(at.at), iso(at.ends)], [1, plus(clock, 5), plus(clock, 5 + 900)]);
            await Promise.all([run(look(A)), run(look(B)), run(look(A))]);
            assert.equal(row(g.id).no, 1);
        }
        // Druhá cesta drží zámek hry, první mezitím kolo posune: po uvolnění se neposune podruhé
        const g = started([A, B], {}, ['Q213', 'Q36']);
        burn(A, g.id, 'Q213', 2); burn(B, g.id, 'Q36', 1);
        const holder = run(`begin; ${wrap(B, `select conquest_move('${g.id}', 'Q36', 'fortify', false, null);`)} select pg_sleep(1.2); commit;`);
        await wait(500);
        const late = run(`set mudrlant.test_now = '${clock}'; select conquest_round_auto_next('${g.id}'); select conquest_round_begin_next('${g.id}');`);
        assert.equal((await holder).status, 0); assert.equal((await late).status, 0);
        assert.equal(row(g.id).no, 1);
    });

    await t.test('poslední kolo: další nezačne, klepnout nejde a po dohrání hra hned skončí', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T17:00:00Z';
        const g = started([A, B], {}, ['Q213', 'Q36']);
        for (let p = 0; p < 3; p++) { burn(A, g.id, 'Q213', 2); burn(B, g.id, 'Q36', 2); clock = plus(clock, 5); }
        const st = state(A, g.id);
        assert.deepEqual([st.round.period, st.round.last, st.round.can_ready], [3, true, false]);
        denied(roundReady(A, g.id), /Tohle kolo je poslední\. Hra skončí, až ho všichni dohrají\./);
        burn(A, g.id, 'Q213', 2);
        assert.equal(round(A, g.id).next_at, null);
        const end = burn(B, g.id, 'Q36', 2);
        assert.deepEqual([end.status, iso(end.ends_at), end.round], ['finished', iso(clock), null]);
        assert.equal(row(g.id).no, 3);
        assert.deepEqual([...new Set(end.moves.map(m => m.n))].sort(), [0, 1, 2, 3], 'čtyři kola, žádné nepřibylo ani neubylo');
    });

    await t.test('těsně před koncem kola: nové začne v řádný čas a hra se nezkrátí', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T18:00:00Z';
        const g = started([A, B], {}, ['Q213', 'Q36']);
        clock = plus('2026-12-11T18:00:00Z', 297);
        burn(A, g.id, 'Q213', 2);
        const st = burn(B, g.id, 'Q36', 2);
        assert.deepEqual([iso(st.round.next_at), iso(st.ends_at)], [plus('2026-12-11T18:00:00Z', 300), plus('2026-12-11T18:00:00Z', 1200)]);
        clock = plus('2026-12-11T18:00:00Z', 301);
        assert.equal(round(A, g.id).period, 1);
    });

    await t.test('hra rozehraná před aktualizací: dohrané kolo čekající na klepnutí se posune při pulsu i minutovým během; běžící odpočet 10 s doběhne', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T19:00:00Z';
        const waiting = () => {
            const g = started([A, B], {}, ['Q213', 'Q36']);
            // Tahy zapsané bez úklidu hry = stav, ve kterém ji nechalo schéma 128; A už klepl
            q(`insert into conquest_moves (game_id, user_id, period, kind, territory, success, result, at) select '${g.id}', u, 0, 'fortify', 'Q213', false, 'fail', '${clock}'
                from unnest(array['${A}', '${B}']::uuid[]) u, generate_series(1, 2);
                insert into conquest_round_marks (game_id, period, user_id) values ('${g.id}', 0, '${A}')`);
            return g;
        };
        let g = waiting();
        assert.equal(row(g.id).at, null);
        assert.equal(iso(round(B, g.id).next_at), plus(clock, 5), 'puls');
        g = waiting();
        sys('select conquest_bots_tick()');
        assert.equal(iso(row(g.id).at), plus(clock, 5), 'aplikaci nikdo nemá otevřenou');
        g = waiting();
        q(`update conquest_games set round_no = 1, round_prev_at = started_at, round_at = '${plus(clock, 10)}' where id = '${g.id}'`);
        assert.equal(iso(round(B, g.id).next_at), plus(clock, 10));
        assert.equal(row(g.id).no, 1);
    });

    await t.test('starší aplikace: všechna dosavadní pole kola zůstala a klepnutí během odpočtu ani po něm nic nerozbije', () => {
        const [A, B] = people(2);
        clock = '2026-12-11T20:00:00Z';
        const g = started([A, B], {}, ['Q213', 'Q36']);
        burn(A, g.id, 'Q213', 2);
        const r = round(A, g.id);
        for (const key of ['period', 'started_at', 'ends_at', 'done', 'ready', 'next_at', 'can_ready', 'last', 'wait_until']) assert.ok(key in r, key);
        assert.equal(json(roundReady(A, g.id)).next_at, null, 'klepnutí bez tahů nic nezmění');
        burn(B, g.id, 'Q36', 2);
        const at = row(g.id).at;
        assert.equal(iso(json(roundReady(B, g.id)).next_at), iso(at));
        assert.equal(row(g.id).no, 1);
    });
});
