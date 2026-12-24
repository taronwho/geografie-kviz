// Karetní duel proti lidem v databázi (blok 102 ve schema.sql, docs/sovicka/98-duel-proti-lidem.md, oddíly 98.10 a 98.20): práva, přístup,
// nabídka, náhodný soupeř, pozvánky, odveta, liga, úklid, upozornění, nahlášení, export a smazání účtu. Hru na serveru zkouší
// tests/sql-duel-server.test.js. Spouští se jen s psql a serverem (viz tests/sql-rating.test.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('./duel-lide-db.js');
const Rating = require('../rating.js');

const { id } = L;
const NAMES = ['Adam', 'Bára', 'Cyril', 'Dana', 'Emil', 'Fany'];
const [A, B, C, D, E, F] = NAMES.map((_, i) => id(i + 1));
const ALL = [A, B, C, D, E, F];
const [M1, M2] = ['1', '2'].map(x => x.repeat(32));
const block = (() => { const s = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8'); return s.slice(s.indexOf('-- ===== 102:'), s.indexOf('-- ===== 102: Karetní duel proti lidem — KONEC')); })();

test('SQL: Karetní duel proti lidem (blok 102)', { skip: !L.available && 'PostgreSQL není dostupný' }, async (t) => {
    const db = L.open('duel_lide');
    t.after(() => db.drop());
    db.setup(2);
    const { as, q, clock } = db;
    const rows = (sql) => JSON.parse(q(`select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (${sql}) x`));
    ALL.forEach((uid, i) => db.player(uid, NAMES[i]));
    for (const [a, b] of [[A, B], [A, C], [B, C]]) db.friends(a, b);
    q(`insert into duel_motory (otisk, kod, created_at, used_at) values ('${M1}', repeat('x', 2000), duel_now() - interval '2 hours', duel_now() - interval '1 hour'), ('${M2}', repeat('y', 2000), duel_now() - interval '1 hour', duel_now() - interval '1 hour')`);
    // Balíček, jako by ho právě ověřil server
    const ready = (uid, { level = 1, motor = M1, side = { deck: [], hero: { name: uid.slice(-1) } } } = {}) => q(`insert into duel_offers (user_id, seed, motor, side, level, saved_at) values ('${uid}', 'semeno', '${motor}', '${JSON.stringify(side)}', ${level}, duel_now())
        on conflict (user_id) do update set motor = excluded.motor, side = excluded.side, level = excluded.level, saved_at = excluded.saved_at`);
    const finish = (game, win, why = 'hero', rated = true, xp = [100, 10]) => q(`select duel_finish('${game}', ${win === null ? 'null' : `${win}::smallint`}, '${why}', ${rated}, ${xp[0]}, ${xp[1]})`);
    const clean = () => q('delete from duel_games; delete from duel_queue; delete from duel_invites; delete from duel_rating; delete from duel_rating_history');
    const make = (a, b, kind = 'pritel') => q(`select duel_make('${kind}', '${M1}', '${a}', '${b}', '{"deck": ["${a}"]}', '{"deck": ["${b}"]}')`).split('\n').pop();
    const join = (uid, extra = {}) => as(uid, 'duel_queue_join', { p_motor: M1, ...extra });
    const fails = (p, details, message) => assert.rejects(p, (e) => { assert.equal(e.details, details, e.message); if (message) assert.match(e.message, message); return true; });
    const later = (s) => { clock.t += s * 1000; };
    const START = clock.t;
    t.beforeEach(() => { clock.t = START; clean(); q(`update duel_settings set value = to_jsonb(duel_now()) where key = 'uklid'`); });

    await t.test('tabulky jsou zamčené a každá funkce má jen svou roli', async () => {
        assert.ok(Number(q('select schema_version()')) >= 102);
        const tables = [...block.matchAll(/create table if not exists public\.(duel_\w+)/g)].map(m => m[1]);
        assert.equal(tables.length, 12);
        const list = tables.map(x => `'${x}'`).join(', ');
        assert.deepEqual(rows(`select relname from pg_class where relnamespace = 'public'::regnamespace and relname in (${list}) and relrowsecurity order by 1`).map(x => x.relname), [...tables].sort());
        assert.deepEqual(rows(`select tablename from pg_policies where tablename in (${list})`), []);
        assert.deepEqual(rows(`select r, x, p from unnest(array['anon', 'authenticated']) r, unnest(array[${list}]) x, unnest(array['select', 'insert', 'update', 'delete', 'truncate']) p where has_table_privilege(r, 'public.' || x, p)`), []);
        const names = [...new Set([...block.matchAll(/create or replace function public\.(\w+)\(/g)].map(m => m[1]))];
        const player = ['duel_home', 'duel_offer', 'duel_queue_join', 'duel_queue_leave', 'duel_confirm', 'duel_invite', 'duel_invite_answer', 'duel_invite_cancel', 'duel_pulse', 'duel_claim', 'duel_rematch', 'duel_league',
            'duel_weekly_leaderboard', 'duel_balance', 'dev_duel_prehled', 'dev_duel_hra', 'dev_spatna_jmena'];
        const server = ['duel_prep_load', 'duel_prep_save', 'duel_motor_get', 'duel_motor_put', 'duel_load', 'duel_commit'];
        const can = rows(`select p.proname as name, has_function_privilege('anon', p.oid, 'execute') as anon, has_function_privilege('authenticated', p.oid, 'execute') as player, has_function_privilege('service_role', p.oid, 'execute') as server
            from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (${names.map(x => `'${x}'`).join(', ')})`);
        assert.equal(can.length, names.length, 'každá funkce jen v jedné podobě');
        for (const f of can) assert.deepEqual([f.anon, f.player, f.server || !server.includes(f.name)], [false, player.includes(f.name), true], f.name);
        for (const name of [...player, ...server]) assert.ok(names.includes(name), name);
        // Funkce s právy vlastníka mají pevný search_path
        assert.equal(q(`select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname ~ 'duel_' and proconfig is null`), '0');
        await assert.rejects(as('', 'duel_home'), { code: '42501' });
    });

    await t.test('přístup: nejdřív jen vývojářský a zkušební účet, pak všichni', async () => {
        assert.deepEqual(await as(A, 'duel_home'), { pristup: false });
        await fails(as(A, 'duel_offer'), 'zavreno', /zatím není otevřená/);
        db.set('zkusebni', [A]);
        assert.equal((await as(A, 'duel_home')).pristup, true);
        assert.equal((await as(B, 'duel_home')).pristup, false);
        q(`insert into dev_admins values ('${B}')`);
        assert.equal((await as(B, 'duel_home')).pristup, true);
        // Kdo smí, pozve jen toho, kdo smí taky
        ready(A);
        await fails(as(A, 'duel_invite', { p_friend: C, p_motor: M1 }), 'zavreno', /přítel/);
        q(`delete from dev_admins`); db.set('zkusebni', []);
        db.set('pristup', 'vsichni');
        assert.equal((await as(F, 'duel_home')).pristup, true);
    });

    await t.test('nabídka karet: nové semínko až po odehrané hře', async () => {
        q('delete from duel_offers');
        const first = await as(A, 'duel_offer');
        assert.match(first.seminko, /^[0-9a-f]{32}$/);
        assert.deepEqual([first.pouzita, first.hotovo], [false, false]);
        assert.equal((await as(A, 'duel_offer', { p_new: true })).seminko, first.seminko, 'zrušením přípravy se lepší nabídka nevylosuje');
        assert.equal(await db.rpc('duel_prep_save', { p_user: A, p_seed: 'cizi', p_motor: M1, p_side: { deck: [] }, p_level: 1 }), false, 'balíček z jiné nabídky');
        assert.equal(await db.rpc('duel_prep_save', { p_user: A, p_seed: first.seminko, p_motor: M1, p_side: { deck: [] }, p_level: 1 }), true);
        assert.equal((await as(A, 'duel_offer')).hotovo, true);
        ready(B);
        make(A, B);
        const used = await as(A, 'duel_offer');
        assert.deepEqual([used.seminko, used.pouzita, used.hotovo], [first.seminko, true, true], 'balíček z minula jde použít znovu');
        const next = await as(A, 'duel_offer', { p_new: true });
        assert.ok(next.seminko !== first.seminko && !next.hotovo && !next.pouzita);
        clean();
        // Balíček platí hodinu a jen pro svou verzi karet
        ready(A);
        await fails(join(A, { p_motor: M2 }), 'verze');
        later(3601);
        await fails(join(A), 'balicek');
    });

    await t.test('náhodný soupeř: nejdřív jen blízká úroveň, po 10 a 20 sekundách širší, čeká se oboustranně', async () => {
        for (const [uid, level] of [[A, 1], [B, 1.4], [C, 2.9], [D, 9]]) ready(uid, { level });
        assert.equal((await join(A)).stav, 'hledam');
        assert.equal((await join(D)).stav, 'hledam');
        const r = await join(B);
        assert.equal(r.stav, 'hra');
        assert.equal((await join(A)).hra, r.hra, 'první dostane tutéž hru');
        assert.equal(q(`select kind || status from duel_games where id = '${r.hra}'`), 'nahodnynova');
        assert.equal(q('select count(*) from duel_queue'), '1', 've frontě zůstal jen ten daleko');
        clean();
        // Rozdíl 1,5: až po 20 sekundách hledání obou
        ready(B, { level: 1.4 });
        await join(B);
        later(12); await join(B); assert.equal((await join(C)).stav, 'hledam');
        later(12); await join(B); assert.equal((await join(C)).stav, 'hledam', 'druhý hledá teprve 12 s');
        later(9); await join(B); assert.equal((await join(C)).stav, 'hra');
    });

    await t.test('kdo se 30 s neozval, je zablokovaný, má jinou verzi nebo už hraje, se nespáruje; vybírá se nejbližší rating', async () => {
        for (const uid of ALL) ready(uid);
        await join(A);
        later(31);
        assert.equal((await join(B)).stav, 'hledam', 'A už nehledá');
        ready(C, { motor: M2 });
        assert.equal((await as(C, 'duel_queue_join', { p_motor: M2 })).stav, 'hledam');
        q(`insert into player_blocks (blocker, blocked) values ('${D}', '${B}')`);
        assert.equal((await join(D)).stav, 'hledam', 'zablokovaní se nepotkají');
        await as(B, 'duel_queue_leave');
        await as(D, 'duel_queue_leave');
        q(`delete from player_blocks`);
        ready(C);
        clean();
        q(`insert into duel_rating (user_id, rating) values ('${A}', 1010), ('${B}', 1060), ('${C}', 1030)`);
        q(`insert into duel_queue (user_id, motor, level, rating, since, seen_at) select u, '${M1}', 1.1, r, duel_now(), duel_now() from (values ('${A}'::uuid, 1010), ('${B}'::uuid, 1060)) x(u, r)`);
        const r = await join(C);
        assert.deepEqual(rows(`select user_id from duel_players where game_id = '${r.hra}' order by side`).map(x => x.user_id), [C, A]);
        assert.equal((await as(C, 'duel_queue_join', { p_motor: M1 })).hra, r.hra);
    });

    await t.test('hledají naráz: každý je nejvýš v jedné hře a nikdo se neztratí', async () => {
        for (let round = 0; round < 5; round++) {
            for (const uid of ALL) ready(uid);
            const first = await Promise.all(ALL.map(uid => join(uid)));
            const again = await Promise.all(ALL.map(uid => join(uid)));
            assert.ok(again.every(r => r.stav === 'hra'), JSON.stringify([first, again]));
            assert.deepEqual([q('select count(*) from duel_games'), q('select count(distinct user_id) from duel_players')], ['3', '6']);
            clean();
        }
    });

    await t.test('hledání při hře s botem: soupeř se musí potvrdit do 20 sekund', async () => {
        ready(A); ready(B);
        assert.equal((await join(A, { p_waiting: true })).stav, 'hledam');
        const { hra } = await join(B);
        assert.equal(q(`select status from duel_games where id = '${hra}'`), 'ceka');
        const [a, b] = [await as(A, 'duel_pulse', { p_game: hra }), await as(B, 'duel_pulse', { p_game: hra })];
        assert.deepEqual([a.stav, a.potvrdit, b.potvrdit, a.do], ['ceka', true, false, 20000]);
        assert.equal((await as(A, 'duel_home')).hra.potvrdit, true);
        assert.equal((await as(A, 'duel_confirm', { p_game: hra, p_yes: true })).stav, 'nova');
        clean();
        // Neozve se: A přestane hledat, B hledá dál
        await join(A, { p_waiting: true });
        const second = await join(B);
        later(21);
        assert.equal((await join(B)).stav, 'hledam');
        assert.equal((await as(B, 'duel_pulse', { p_game: second.hra })).stav, 'neni');
        assert.equal((await as(A, 'duel_confirm', { p_game: second.hra, p_yes: true })).stav, 'neni', 'pozdě');
        assert.deepEqual(rows('select user_id from duel_queue').map(x => x.user_id), [B]);
        clean();
        // Odmítne
        await join(A, { p_waiting: true });
        const third = await join(B);
        assert.equal((await as(A, 'duel_confirm', { p_game: third.hra, p_yes: false })).stav, 'neni');
        assert.deepEqual(rows('select user_id from duel_queue').map(x => x.user_id), [B]);
    });

    await t.test('utíkání před špatným začátkem: po třetí hře vzdané před čtvrtým tahem 10 minut bez náhodného soupeře', async () => {
        for (let i = 0; i < 3; i++) {
            ready(A); ready(B);
            assert.equal((await join(A)).stav, 'hledam');
            const { hra } = await join(B); // B je strana 0
            finish(hra, 0, 'concede', false, [0, 0]);
            later(60);
        }
        ready(A); ready(B);
        await fails(join(A), 'pauza', /za 9 min/);
        assert.equal((await join(B)).stav, 'hledam', 'soupeře se to netýká');
        await as(B, 'duel_queue_leave');
        assert.equal((await as(A, 'duel_invite', { p_friend: B, p_motor: M1 })).stav, 'ceka', 's přítelem jde hrát hned');
        later(541);
        ready(A);
        assert.equal((await join(A)).stav, 'hledam');
        // Hry s přítelem se do pauzy nepočítají (107)
        clean();
        for (let i = 0; i < 4; i++) { finish(make(A, B), 1, 'concede', false, [0, 0]); later(60); }
        ready(A);
        assert.equal((await join(A)).stav, 'hledam');
    });

    await t.test('skrytá úroveň: soupeř se vybírá podle balíčku, který má právě uložený, ne podle toho, se kterým hledat začal (107)', async () => {
        ready(A, { level: 0 }); ready(B, { level: 0 });
        assert.equal((await join(A)).stav, 'hledam');
        ready(A, { level: 28 });
        assert.equal((await join(B)).stav, 'hledam', 'silný balíček k nováčkovi nejde');
        clean();
        ready(A, { level: 28 }); ready(B, { level: 28 });
        assert.equal((await join(A)).stav, 'hledam');
        assert.equal((await join(B)).stav, 'hra', 'stejně silní ano');
        clean();
    });

    await t.test('potvrzení na konci 20 sekund: buď hra začne, nebo není, nikdy obojí (107)', async () => {
        for (let i = 0; i < 40; i++) {
            ready(A); ready(B);
            q(`update duel_offers set used_at = null`);
            await join(A, { p_waiting: true });
            const { hra } = await join(B);
            later(20);
            const sure = as(A, 'duel_confirm', { p_game: hra, p_yes: true });
            const tidy = as(B, 'duel_home', { p_motor: M1 });
            const [r] = await Promise.all([sure, tidy]);
            const left = q(`select status from duel_games where id = '${hra}'`);
            assert.equal(r.stav, left || 'neni');
            if (!left) assert.equal(q('select count(*) from duel_offers where used_at is not null'), '0', 'balíčky zůstaly připravené');
            clean();
        }
    });

    await t.test('pozvánka: jen přítel, platí 10 minut a jen dokud ten, kdo zve, čeká', async () => {
        for (const uid of ALL) ready(uid);
        await fails(as(A, 'duel_invite', { p_friend: D, p_motor: M1 }), 'pritel');
        await fails(as(A, 'duel_invite', { p_friend: A, p_motor: M1 }), 'pritel');
        const i = await as(A, 'duel_invite', { p_friend: B, p_motor: M1 });
        assert.equal(i.stav, 'ceka');
        assert.equal((await as(A, 'duel_invite', { p_friend: B, p_motor: M1 })).id, i.id, 'podruhé je to tatáž');
        const seen = await as(B, 'duel_home', { p_motor: M1 });
        assert.deepEqual([seen.zvou.length, seen.zvou[0].od.display_name, seen.zvou[0].verze, seen.zvou[0].do], [1, 'Adam', 'stejna', 600000]);
        await fails(as(C, 'duel_invite_answer', { p_id: i.id, p_answer: 'ano', p_motor: M1 }), 'pryc', /už neplatí/);
        // Pozvaný zve zpátky: dozví se, že už pozvaný je
        assert.deepEqual(await as(B, 'duel_invite', { p_friend: A, p_motor: M1 }), { stav: 'zve_te', id: i.id });
        assert.equal((await as(B, 'duel_invite_answer', { p_id: i.id, p_answer: 'pripravuje' })).stav, 'ceka');
        assert.equal((await as(A, 'duel_home')).pozval.stav, 'pripravuje');
        // Ten, kdo zve, je dál v aplikaci: s přípravou platí 15 minut
        for (let s = 0; s < 14 * 60; s += 40) { later(40); await as(A, 'duel_home'); }
        ready(B);
        const both = await Promise.all([1, 2].map(() => as(B, 'duel_invite_answer', { p_id: i.id, p_answer: 'ano', p_motor: M1 })));
        assert.deepEqual(both[0], both[1], 'dvojí přijetí je jedna hra');
        assert.equal(q('select count(*) from duel_games'), '1');
        const mine = await as(A, 'duel_home');
        assert.deepEqual([mine.pozval.stav, mine.pozval.hra, mine.hra.id, mine.hra.druh, mine.hra.souper.display_name, mine.hra.strana], ['prijata', both[0].hra, both[0].hra, 'pritel', 'Bára', 0]);
        // Kdo hraje, další hru nezačne
        await fails(as(B, 'duel_invite', { p_friend: C, p_motor: M1 }), 'hra');
        const c = await as(C, 'duel_invite', { p_friend: B, p_motor: M1 });
        await fails(as(B, 'duel_invite_answer', { p_id: c.id, p_answer: 'ano', p_motor: M1 }), 'hra');
        clean();
        // Zavřená aplikace: po 45 s pozvánka neplatí a obnovením se nevrátí
        const j = await as(A, 'duel_invite', { p_friend: B, p_motor: M1 });
        later(46);
        assert.deepEqual([(await as(A, 'duel_home')).pozval.stav, (await as(B, 'duel_home')).zvou], ['vyprsela', []]);
        await fails(as(B, 'duel_invite_answer', { p_id: j.id, p_answer: 'ano', p_motor: M1 }), 'pryc');
        const k = await as(A, 'duel_invite', { p_friend: B, p_motor: M1 });
        assert.notEqual(k.id, j.id);
        assert.equal((await as(B, 'duel_invite_answer', { p_id: k.id, p_answer: 'ne' })).stav, 'odmitnuta');
        assert.equal((await as(A, 'duel_home')).pozval.stav, 'odmitnuta');
        const l = await as(A, 'duel_invite', { p_friend: C, p_motor: M1 });
        await as(A, 'duel_invite_cancel', { p_id: l.id });
        assert.deepEqual((await as(C, 'duel_home')).zvou, []);
        // Blokování platí hned
        const m = await as(A, 'duel_invite', { p_friend: C, p_motor: M1 });
        q(`insert into player_blocks (blocker, blocked) values ('${C}', '${A}')`);
        assert.deepEqual((await as(C, 'duel_home')).zvou, []);
        await fails(as(C, 'duel_invite_answer', { p_id: m.id, p_answer: 'ano', p_motor: M1 }), 'pryc');
        await fails(as(A, 'duel_invite', { p_friend: C, p_motor: M1 }), 'pritel');
        q('delete from player_blocks'); db.friends(A, C);
    });

    await t.test('dva zvou naráz jeden druhého: vznikne jedna pozvánka', async () => {
        for (let round = 0; round < 5; round++) {
            ready(A); ready(B);
            const r = await Promise.all([as(A, 'duel_invite', { p_friend: B, p_motor: M1 }), as(B, 'duel_invite', { p_friend: A, p_motor: M1 })]);
            assert.deepEqual(r.map(x => x.stav).sort(), ['ceka', 'zve_te']);
            assert.equal(r[0].id, r[1].id);
            clean();
        }
    });

    await t.test('odveta bez míchání (starší telefon): do 60 sekund, chtějí ji oba, stejné balíčky a začíná ten druhý', async () => {
        ready(A); ready(B);
        const game = make(A, B);
        q(`update duel_games set status = 'hraje', first = 0 where id = '${game}'`);
        finish(game, 0);
        assert.deepEqual((await as(A, 'duel_pulse', { p_game: game })).odveta, { ja: false, on: false, do: 60000, michani: null, michat: true, odesel: false, hra: null, novy: null });
        assert.equal((await as(A, 'duel_rematch', { p_game: game })).hra, null);
        assert.equal((await as(B, 'duel_pulse', { p_game: game })).odveta.on, true);
        const [x, y] = await Promise.all([as(B, 'duel_rematch', { p_game: game }), as(B, 'duel_rematch', { p_game: game })]);
        assert.ok(x.hra && x.hra === y.hra);
        assert.equal((await as(A, 'duel_pulse', { p_game: game })).odveta.hra, x.hra);
        assert.deepEqual(rows(`select g.first, g.kind, g.status, p.user_id, p.setup from duel_games g join duel_players p on p.game_id = g.id where g.id = '${x.hra}' order by p.side`),
            [{ first: 1, kind: 'pritel', status: 'nova', user_id: A, setup: { deck: [A] } }, { first: 1, kind: 'pritel', status: 'nova', user_id: B, setup: { deck: [B] } }]);
        finish(x.hra, 1);
        later(61);
        await fails(as(A, 'duel_rematch', { p_game: x.hra }), 'pryc', /pozdě/);
    });

    await t.test('liga: stejný vzorec jako u výzev, co jeden získá, druhý ztratí, a s týmž soupeřem 3 hry za 7 dní', async () => {
        for (const [ra, rb, win] of [[1000, 1000, 0], [1000, 1000, -1], [1300, 1000, 1], [1000, 1300, 0], [104, 1000, 1], [1700, 1695, -1]]) {
            q(`insert into duel_rating (user_id, rating) values ('${A}', ${ra}), ('${B}', ${rb})`);
            const game = make(A, B);
            finish(game, win);
            const want = Rating.ratingChange(ra, rb, win === 0 ? 1 : win === 1 ? 0 : 0.5) || 0;
            const [a, b] = rows(`select delta, rating_after from duel_rating_history order by user_id`);
            assert.deepEqual([a.delta, b.delta, a.rating_after, b.rating_after], [want, 0 - want, ra + want, rb - want], `${ra} ${rb} ${win}`);
            const claim = await as(B, 'duel_claim', { p_game: game });
            assert.deepEqual(claim.liga, { zmena: 0 - want, rating: rb - want, liga: Rating.leagueFor(rb - want).id, nad_limit: false });
            clean();
        }
        // Krátká a zrušená hra se nepočítá
        finish(make(A, B), 0, 'concede', false, [0, 0]);
        finish(make(A, B), null, 'zrusena', false, [0, 0]);
        assert.equal(q('select count(*) from duel_rating_history'), '0');
        const deltas = [];
        for (let i = 0; i < 6; i++) { const g = make(A, B); finish(g, 0); deltas.push((await as(A, 'duel_claim', { p_game: g })).liga); later(86400); }
        assert.deepEqual(deltas.map(d => d.nad_limit), [false, false, false, true, true, true]);
        assert.deepEqual(deltas.slice(3).map(d => d.zmena), [0, 0, 0]);
        later(2 * 86400);
        const g = make(A, B); finish(g, 0);
        assert.equal((await as(A, 'duel_claim', { p_game: g })).liga.nad_limit, false, 'po týdnu se zase počítá');
        assert.deepEqual(await as(A, 'duel_balance', { p_player: B }), { win: 7, loss: 0, draw: 0 });
        assert.deepEqual(await as(B, 'duel_balance', { p_player: A }), { win: 0, loss: 7, draw: 0 });
        const board = rows(`select * from duel_rating order by rating desc`);
        assert.deepEqual([board[0].user_id, board[0].games, board[0].wins, board[1].losses], [A, 4, 4, 4], 'hry nad limit se do počtu výher nepřidají (rámečky, 107)');
        const league = await as(A, 'duel_league', { p_player: null });
        assert.deepEqual([league.her, league.vyhry, league.seasons.reduce((n, x) => n + x.games, 0)], [4, 4, 4]);
        // V týdnu jsou jen hry, které se počítaly
        const week = rows(`select id, week_games, week_wins from (select (duel_weekly_leaderboard()).* from (select set_config('request.jwt.claim.sub', '${D}', false)) z) w`).find(x => x.id === A);
        const real = q(`select count(*) from duel_rating_history where user_id = '${A}' and not capped and created_at >= (date_trunc('week', duel_now() at time zone 'Europe/Prague') at time zone 'Europe/Prague')`);
        assert.deepEqual([week.week_games, week.week_wins], [Number(real), Number(real)]);
        // Rating výzev se nezměnil
        assert.equal(q(`select count(*) from rating_history`), '0');
    });

    await t.test('sezóny a týdenní žebříček mají stejný tvar jako u výzev, liga duelu odemyká vlastní rámečky', async () => {
        q(`insert into duel_rating_history (game_id, user_id, opponent_id, outcome, delta, rating_after, created_at) values
            (gen_random_uuid(), '${A}', '${B}', 'win', 12, 1260, '2026-10-10T12:00:00Z'), (gen_random_uuid(), '${A}', '${B}', 'loss', -9, 1251, '2026-10-31T23:30:00Z'), (gen_random_uuid(), '${A}', '${C}', 'win', 14, 1110, '2026-12-22T12:00:00Z'),
            (gen_random_uuid(), '${C}', '${A}', 'loss', -14, 986, '2026-12-22T12:00:00Z'), (gen_random_uuid(), '${B}', '${C}', 'win', 30, 1030, '2026-12-20T12:00:00Z');
            insert into duel_rating (user_id, rating, games, wins) values ('${A}', 1110, 3, 2), ('${B}', 1030, 1, 1), ('${C}', 986, 1, 0)`);
        const league = await as(B, 'duel_league', { p_player: A });
        assert.deepEqual([league.rating, league.liga, league.her, league.month], [1110, 'stribro', 3, '2026-12']);
        assert.deepEqual(league.seasons, [{ month: '2026-12', league: 'stribro', peak: 1110, games: 1, finished: false }, { month: '2026-11', league: 'zlato', peak: 1251, games: 1, finished: true }, { month: '2026-10', league: 'zlato', peak: 1260, games: 1, finished: true }]);
        assert.deepEqual(league.best, { month: '2026-10', league: 'zlato', peak: 1260 });
        const keys = (sql) => q(sql).split('\n').pop();
        assert.equal(keys(`select pg_get_function_result('public.duel_weekly_leaderboard()'::regprocedure)`), keys(`select pg_get_function_result('public.weekly_leaderboard()'::regprocedure)`));
        const week = rows(`select id, week_delta, week_wins, rating from (select (duel_weekly_leaderboard()).* from (select set_config('request.jwt.claim.sub', '${D}', false)) z) w`);
        assert.deepEqual(week.map(w => [w.id, w.week_delta, w.week_wins]), [[A, 14, 1], [C, -14, 0]]);
        assert.equal(q(`select league_best_rank('${A}')`), '0', 'liga výzev o duelu neví');
        assert.equal(q(`select duel_best_rank('${A}')`), '3', 'zlato z října');
        const ok = (id, frame) => q(`select unlock_ok(p, 'frames', '${frame}') from profiles p where id = '${id}'`);
        assert.deepEqual(['stribro', 'zlato', 'platina', 'diamant', 'mistr'].map(liga => ok(A, `duel-${liga}`)), ['t', 't', 'f', 'f', 'f'], 'vyšší liga odemyká i nižší');
        assert.equal(ok(A, 'liga-stribro'), 'f', 'rámečky výzev zůstávají za výzvy');
        assert.equal(ok(B, 'duel-stribro'), 'f', 'běžící sezóna se nepočítá');
        // Uložit jde jen odemčený rámeček, deset nových podle darů v účtu
        const frame = (id, value) => q(`set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false); update profiles set frame = '${value}' where id = '${id}'; reset role; select coalesce(frame, '-') from profiles where id = '${id}'`).split('\n').pop();
        assert.equal(frame(C, 'duel-zlato'), '-');
        assert.equal(frame(B, 'arena'), '-');
        q(`update profiles set rewards = '{"gifts": {"frames": ["arena", "srdce-robota"]}}' where id = '${B}'`);
        assert.equal(frame(B, 'arena'), 'arena');
        assert.equal(frame(B, 'poklad'), 'arena');
        assert.deepEqual(rows(`select item, rule from unlock_catalog() where cat = 'frames' and item in ('hnizdo', 'plny-les', 'bajna-kridla', 'karetni-vejir', 'karetni-koruna', 'srdce-robota', 'bublinky', 'zlate-koste', 'arena', 'poklad')`).map(r => r.rule), Array(10).fill('gift'));
        const home = await as(A, 'duel_home');
        assert.deepEqual(home.liga, { nejlepsi: 'zlato', vyhry: 2 });
        assert.deepEqual((await as(C, 'duel_home')).liga, { nejlepsi: null, vyhry: 0 });
    });

    await t.test('úklid: stav a balíčky hodinu po hře, znění otázek po týdnu, výsledek po 90 dnech, rating zůstává', async () => {
        ready(A); ready(B);
        const game = make(A, B);
        q(`update duel_games set status = 'hraje', state = '{"st": 1}' where id = '${game}'; update duel_players set view = '{"ver": 1}' where game_id = '${game}'; insert into duel_events (game_id, side, ver, msg) values ('${game}', 1, 1, '{}');
            insert into duel_answers (game_id, user_id, turn, topic, item, data, pick, good, correct, ms, created_at) values ('${game}', '${A}', 1, 'zemepis', 'Q1', '{"title": "x"}', 0, 0, true, 900, duel_now())`);
        finish(game, 0);
        const look = () => rows(`select g.state, (select count(*) from duel_events) as e, (select count(*) from duel_players where setup is not null or view is not null) as p, (select data from duel_answers) as d from duel_games g`)[0];
        q('select duel_cleanup()');
        assert.deepEqual(look(), { state: { st: 1 }, e: 1, p: 2, d: { title: 'x' } }, 'hned po hře nic (Odveta, výsledek)');
        later(3700);
        const r = JSON.parse(q('select duel_cleanup()'));
        assert.equal(r.stavy, 1);
        assert.deepEqual(look(), { state: null, e: 0, p: 0, d: { title: 'x' } });
        assert.equal(q('select count(*) from duel_motory'), '2');
        later(7 * 86400);
        // Bez pg_cron uklidí otevření duelu, nejvýš jednou za 10 minut
        await as(C, 'duel_home');
        assert.equal(look().d, null);
        assert.equal(q('select count(*) from duel_motory'), '0', 'nepoužívané enginy po 2 dnech');
        assert.equal(q(`select value #>> '{}' from duel_settings where key = 'uklid'`).slice(0, 16), new Date(clock.t).toISOString().slice(0, 16));
        assert.equal((await as(A, 'duel_claim', { p_game: game })).vysledek, 'win');
        later(84 * 86400);
        q('select duel_cleanup()');
        assert.deepEqual([q('select count(*) from duel_games'), q('select count(*) from duel_answers'), q('select count(*) from duel_rating_history')], ['0', '0', '2']);
        q(`insert into duel_motory (otisk, kod, created_at, used_at) values ('${M1}', repeat('x', 2000), duel_now() - interval '2 hours', duel_now()), ('${M2}', repeat('y', 2000), duel_now() - interval '1 hour', duel_now())`);
    });

    await t.test('limit volání: varování pro vývojářský účet a volitelné zastavení nových her', async () => {
        ready(A); ready(B);
        q(`insert into duel_usage (day, shard, calls) values ((duel_now() at time zone 'Europe/Prague')::date, 0, 460000), (((duel_now() at time zone 'Europe/Prague')::date - 40), 0, 900000)`);
        assert.equal((await as(A, 'duel_home')).plno, false, 'bez nastavení se nic nezastaví');
        db.set('volani_stop', 90);
        assert.equal((await as(A, 'duel_home')).plno, true);
        await fails(join(A), 'plno', /S botem hrát můžeš dál/);
        await fails(as(A, 'duel_invite', { p_friend: B, p_motor: M1 }), 'plno');
        await assert.rejects(as(A, 'dev_duel_prehled'), { code: '42501' });
        q(`insert into dev_admins values ('${A}')`);
        const r = await as(A, 'dev_duel_prehled');
        assert.deepEqual([r.volani.mesic, r.volani.procent, r.volani.varovat, r.volani.plno], [460000, 92, true, true]);
        db.set('volani_stop', null);
        q('delete from duel_usage');
    });

    await t.test('nahlášení: důvod Jméno tvora, číslo hry jen u opravdové společné hry, přehled pro vývojářský účet', async () => {
        const game = make(A, B);
        const report = (from, whom, reason, duel) => q(`set role authenticated; set request.jwt.claim.sub = '${from}'; insert into player_reports (reporter, reported, reason, duel_id) values ('${from}', '${whom}', '${reason}', ${duel ? `'${duel}'` : 'null'})`);
        report(A, B, 'jmeno', game);
        report(C, B, 'jine', game);
        report(B, A, 'podvadeni', null);
        assert.deepEqual(rows(`select reporter, reason, duel_id from player_reports order by id`), [{ reporter: A, reason: 'jmeno', duel_id: game }, { reporter: C, reason: 'jine', duel_id: null }, { reporter: B, reason: 'podvadeni', duel_id: null }]);
        q(`insert into duel_answers (game_id, user_id, turn, topic, item, data, pick, good, correct, ms) select '${game}', '${B}', 1, 'zemepis', 'Q' || n, '{}', 1, 1, true, 900 from generate_series(1, 120) n;
            insert into duel_answers (game_id, user_id, turn, topic, item, data, pick, good, correct, ms) select '${game}', '${A}', 1, 'zemepis', 'Q' || n, '{}', 1, 1, true, 4000 from generate_series(1, 120) n`);
        const r = await as(A, 'dev_duel_prehled');
        assert.deepEqual(r.podezreli.map(p => [p.id, p.otazek, p.spravne, p.ms]), [[B, 100, 100, 900]]);
        assert.deepEqual(r.hlaseni.map(h => [h.hra, h.koho, h.duvod]), [[game, 'Bára', 'jmeno']]);
        const detail = await as(A, 'dev_duel_hra', { p_game: game });
        assert.deepEqual([detail.otazky.length, detail.hraci.map(h => h.hrac.display_name), 'state' in detail.hra], [240, ['Adam', 'Bára'], false]);
        await assert.rejects(as(B, 'dev_duel_hra', { p_game: game }), { code: '42501' });
        q('delete from player_reports; delete from dev_admins');
    });

    await t.test('pozvánka v upozorněních: jednou, jen dokud platí, podle předvolby výzev', async () => {
        const push = () => rows(`select user_id, kind, title, body, url, dedupe_key from push_pending() where kind = 'duel_invite'`);
        q(`insert into push_subscriptions (user_id, endpoint, p256dh, auth) values ('${B}', 'https://push.example.com/b', repeat('p', 87), repeat('a', 22)); insert into app_secrets (name, value) values ('push_cron', 'tajemstvi-pro-testy-123')`);
        clock.t = Date.now(); // push_pending počítá se skutečným časem
        ready(A); ready(B);
        const i = await as(A, 'duel_invite', { p_friend: B, p_motor: M1 });
        const [item, ...rest] = push();
        assert.deepEqual([rest.length, item.user_id, item.title, item.url, item.dedupe_key], [0, B, 'Adam tě zve na Karetní duel', `./?tab=multi&duel=${i.id}`, `dui:${i.id}:${B}`]);
        assert.ok(!/…|\.\.\./.test(item.title + item.body));
        q(`update profiles set push_challenge = false where id = '${B}'`);
        assert.equal(push().length, 0);
        q(`update profiles set push_challenge = true where id = '${B}'`);
        assert.equal(push().length, 1);
        await as(B, 'duel_invite_answer', { p_id: i.id, p_answer: 'pripravuje' });
        assert.equal(push().length, 0, 'kdo už si vybírá balíček, upozornění nepotřebuje');
        q(`update duel_invites set preparing_at = null`);
        q(`select push_mark('tajemstvi-pro-testy-123', array['${item.dedupe_key}'])`);
        assert.equal(q(`select user_id || kind from push_sent where dedupe_key = '${item.dedupe_key}'`), `${B}duel_invite`);
        await as(A, 'duel_invite_cancel', { p_id: i.id });
        await as(A, 'duel_invite', { p_friend: B, p_motor: M1 });
        assert.equal(push().length, 0, 'další pozvánka nejdřív po 3 minutách');
        q(`update push_sent set sent_at = now() - interval '4 minutes'`);
        assert.equal(push().length, 1);
    });

    await t.test('export dat a smazání účtu', async () => {
        ready(D); ready(E);
        const game = make(D, E);
        q(`insert into duel_answers (game_id, user_id, turn, topic, item, data, pick, good, correct, ms) values ('${game}', '${D}', 1, 'zemepis', 'Q1', '{"title": "x"}', 0, 1, false, 900), ('${game}', '${E}', 2, 'hudba', 'Q2', '{}', 0, 0, true, 900)`);
        finish(game, 0);
        const { karetni_duel: mine } = await as(D, 'export_my_data');
        assert.deepEqual([mine.hry.length, mine.hry[0].vysledek, mine.odpovedi.length, mine.odpovedi[0].item, mine.liga.rating, mine.liga_historie.length], [1, 'vyhra', 1, 'Q1', 1012, 1]);
        assert.ok(mine.balicek.balicek.deck && !/level|seed|seminko|uroven/.test(JSON.stringify(mine)), 'bez skryté úrovně');
        assert.ok(!JSON.stringify(mine.hry).includes(E), 'hry bez údajů soupeře');
        await as(E, 'delete_my_account');
        const home = await as(D, 'duel_home');
        assert.deepEqual([home.odmeny[0].souper.display_name, home.odmeny[0].vysledek], ['Smazaný hráč', 'win']);
        assert.equal((await as(D, 'duel_claim', { p_game: game })).claimed_now, true);
        for (const table of ['duel_offers', 'duel_answers', 'duel_rating', 'duel_rating_history', 'duel_queue']) assert.equal(q(`select count(*) from ${table} where user_id = '${E}'`), '0', table);
        assert.equal(q(`select count(*) from duel_rating_history where opponent_id is null`), '1');
    });
});
