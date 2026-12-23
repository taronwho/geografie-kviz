// Hledání náhodného soupeře (duel-hledani.js) proti skutečnému schématu v PostgreSQL: stejné scénáře jako tests/duel-hledani.test.js
// (tests/duel-hledani-svet.js), balíčky ověřuje skutečná funkce duel. Spouští se jen s psql a serverem (viz tests/sql-rating.test.js).
'use strict';
const test = require('node:test');
const L = require('./duel-lide-db.js');
const S = require('./duel-hledani-svet.js');

test('SQL: hledání náhodného soupeře', { skip: !L.available && 'PostgreSQL není dostupný' }, async (t) => {
    const db = L.open('duel_hledani');
    t.after(() => db.drop());
    db.setup();
    const built = L.build();
    const motor = built.motor.otisk;
    const nest = L.playerNest();
    for (const [uid, name] of S.PEOPLE) db.player(uid, name, nest);
    db.friends(S.A, S.C);
    const server = await L.serve(db, L.pagesOf(built));
    const START = db.clock.t;
    const list = (sql) => JSON.parse(db.q(`select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (${sql}) x`).split('\n').pop());
    const jobs = [];
    S.register((name, run) => jobs.push([name, run]), async () => {
        db.clock.t = START;
        db.q("delete from duel_games; delete from duel_queue; delete from duel_invites; delete from duel_offers; delete from duel_rating; delete from duel_rating_history; update duel_settings set value = to_jsonb(duel_now()) where key = 'uklid'");
        db.set('pristup', 'vsichni');
        db.set('volani_stop', 'vypnuto');
        return {
            motor, as: db.as, clock: db.clock, queue: () => list('select user_id from duel_queue order by since').map(x => x.user_id), games: () => list('select id, status from duel_games order by created_at'),
            deck: async (uid) => { const r = await L.prepare(db, server, uid, nest, motor); if (!r.ok) throw new Error(JSON.stringify(r)); },
            full: () => db.set('volani_stop', 0),
            // Třetí hra za den opuštěná hned na začátku, naposledy před 10 minutami bez ms
            pause: (ms) => db.q(`insert into duel_games (id, kind, status, motor, win, why, rated, created_at, changed_at, ended_at) select gen_random_uuid(), 'nahodny', 'konec', '${motor}', 1, 'concede', false, x, x, x
                from (select duel_now() - interval '${600000 - ms} milliseconds' as x from generate_series(1, 3)) y; insert into duel_players (game_id, side, user_id, ok, active, seen_at) select id, 0, '${S.A}', true, false, ended_at from duel_games where status = 'konec'`),
            close: () => db.set('pristup', 'dev')
        };
    });
    for (const [name, run] of jobs) await t.test(name, run);
});
