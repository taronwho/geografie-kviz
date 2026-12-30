// Karetní duel proti lidem: hra na serveru (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.20). Skutečná logika Edge Function
// (supabase/functions/duel/sluzba.mjs) nad skutečnou databází: celé partie, souběh, opakovaná volání, dva telefony, vypršelé termíny,
// cizí hráč a hra, která se dohraje na své verzi enginu. Spouští se jen s psql a serverem (viz tests/sql-rating.test.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./duel-lide-db.js');
const Motor = require('../scripts/duel-motor.js');
const Vyber = require('../duel-vyber-ui.js');

const { id, DAY } = L;
const built = L.build();
const MOTOR = built.motor.otisk;
const [A, B, C, D] = [1, 2, 3, 4].map(id);
const plain = (x) => JSON.parse(JSON.stringify(x));
const NESTS = { [A]: L.playerNest(), [B]: null, [C]: L.playerNest(['Alfa', 'Beta', 'Gama', 'Delta'], ['sycek', 'tukan', 'raptor', 'kos']), [D]: null };

test('SQL a server: hra dvou lidí', { skip: !L.available && 'PostgreSQL není dostupný' }, async (t) => {
    const db = L.open('duel_server');
    t.after(() => db.drop());
    db.setup();
    for (const [uid, name] of [[A, 'Karel'], [B, 'Jana'], [C, 'Olga'], [D, 'Cizinec']]) db.player(uid, name, NESTS[uid]);
    db.friends(A, B); db.friends(A, C); db.friends(B, C);
    db.set('pristup', 'vsichni');
    const pages = L.pagesOf(built);
    const server = await L.serve(db, pages);
    const { post, tah } = server;
    // Balíčky, pozvánka a přijetí. Vrací id hry
    const newGame = async (from, to, motor = MOTOR, by = server) => {
        db.clock.t += 60000;
        // Hra, která zbyla po spadlém testu, nesmí shodit ty další
        db.q(`update duel_games set status = 'zrusena', ended_at = now() where status in ('ceka', 'nova', 'hraje'); update duel_players set active = false where active`);
        for (const uid of [from, to]) assert.deepEqual(await L.prepare(db, by, uid, NESTS[uid], motor), { ok: true });
        const invite = await db.as(from, 'duel_invite', { p_friend: to, p_motor: motor });
        const r = await db.as(to, 'duel_invite_answer', { p_id: invite.id, p_answer: 'ano', p_motor: motor });
        assert.equal(r.stav, 'hra');
        return r.hra;
    };
    const start = async (from, to) => { const game = await newGame(from, to); const s = [await post(from, { co: 'hra', hra: game }), await post(to, { co: 'hra', hra: game })]; assert.ok(s[0].ok && s[1].ok); return { game, s, ids: [from, to] }; };
    // Hraje dál, dokud until neřekne dost. Soupeřovy zprávy chodí přes duel_pulse jako v aplikaci
    const play = async (g, until = () => false, by = server, onMove = () => {}) => {
        for (let n = 0; n < 700 && !g.s[0].zprava.over && !g.s[1].zprava.over; n++) {
            for (const i of [0, 1]) {
                const move = L.nextMove(g.s[i].zprava, n, i === 0 || n % 3 > 0);
                if (!move || g.s[i].zprava.over) continue;
                db.clock.t += 1200;
                const r = await by.tah(g.ids[i], g.game, g.s[i].ver, move);
                assert.equal(r.chyba, undefined, `${JSON.stringify(move)} ${JSON.stringify(r.chyba)}`);
                onMove({ i, move, r });
                g.s[i] = r;
                const p = await db.as(g.ids[1 - i], 'duel_pulse', { p_game: g.game, p_ver: g.s[1 - i].ver });
                assert.deepEqual([p.ver, p.skok, p.zpravy.length], [r.ver, false, 1], 'soupeř dostane přesně tuhle zprávu');
                g.s[1 - i] = { ...g.s[1 - i], ver: p.ver, zprava: p.zpravy[0].m };
                assert.equal(g.s[1 - i].zprava.ver, r.ver);
            }
            if (until(g)) return g;
        }
        return g;
    };

    await t.test('bez přihlášení, nesmyslný dotaz a hra, která ještě nemá přístup', async () => {
        assert.deepEqual((await server.service.handle('', { co: 'hra', hra: id(9) })), { status: 401, body: { ok: false, chyba: { kod: 'prihlas', text: 'Přihlas se.' } } });
        for (const body of [null, 'x', {}, { co: 'smaz' }, { co: 'hra' }, { co: 'hra', hra: "x'; drop table duel_games" }, { co: 'tah', hra: id(9), ver: 1, akce: { type: 'end' } }, { co: 'tah', hra: id(9), ver: '1', klic: 'abcd', akce: [] }, { co: 'balicek', motor: '../x' }]) {
            const r = await server.service.handle(A, body);
            assert.deepEqual([r.status, r.body.chyba.kod], [400, 'dotaz'], JSON.stringify(body));
        }
        db.set('pristup', 'dev');
        const r = await server.service.handle(A, { co: 'balicek', motor: MOTOR, volba: {} });
        assert.deepEqual([r.status, r.body.chyba], [403, { kod: 'zavreno', text: 'Hra proti lidem zatím není otevřená.' }]);
        db.set('pristup', 'vsichni');
        assert.deepEqual(server.log, [], 'chyby hráčů se do logu serveru nepíšou');
    });

    await t.test('pět celých partií dopadne přesně stejně jako místně a nikomu neunikne nic tajného', async () => {
        // Server dostane předvídatelnou náhodu a tytéž akce se přehrají čistým rozhodčím bez databáze
        for (let n = 0; n < 5; n++) {
            const seeds = [];
            const rnd = (key) => { let i = 0; return () => { const x = Math.sin((key + 1) * 991 + (i += 1) * 37.7) * 43758.5453; return x - Math.floor(x); }; };
            const mine = await L.serve(db, pages, { token: () => { seeds.push(`semeno-${n}-${seeds.length}`); return seeds.at(-1); }, random: rnd(n) });
            const pair = n % 2 ? [B, C] : [A, B];
            const game = await newGame(...pair, MOTOR, mine);
            const sides = JSON.parse(db.q(`select jsonb_agg(p.setup || jsonb_build_object('name', u.display_name) order by p.side) from duel_players p join profiles u on u.id = p.user_id where p.game_id = '${game}'`));
            const g = { game, ids: pair, s: [] };
            const S = L.Server.create();
            const local = rnd(n);
            for (const uid of pair) g.s.push(await mine.post(uid, { co: 'hra', hra: game }));
            let { game: ref, out } = S.newGame({ seed: 'semeno-' + n + '-0', first: local() < 0.5 ? 0 : 1, random: local, kind: 'pritel', now: db.clock.t, sides });
            assert.deepEqual(plain(g.s[0].zprava), plain(out[0]));
            assert.deepEqual(plain(g.s[1].zprava), plain(out[1]));
            await play(g, undefined, mine, ({ i, move, r }) => {
                const step = S.act(ref, i, move, db.clock.t, { heard: [db.clock.t, db.clock.t], seed: seeds.at(-1) });
                ref = step.game;
                assert.deepEqual(plain(r.zprava), plain(step.out[i]));
                assert.ok(!/"(seed|level|uroven|motor|rn|pamet)":(?!0[,}]|"")/.test(JSON.stringify(r)), 'odpověď nenese nic tajného');
            });
            assert.ok(ref.over && ref.over.rated);
            const saved = JSON.parse(db.q(`select to_jsonb(g) - 'state' from duel_games g where id = '${game}'`));
            assert.deepEqual([saved.status, saved.win, saved.why, saved.rated, saved.ver, saved.deadline, saved.turn], ['konec', ref.over.side, ref.over.why, true, ref.ver, null, null]);
        }
    });

    await t.test('oba založí hru naráz: vznikne jedna a oba mají stejnou', async () => {
        const game = await newGame(A, B);
        const [a, b] = await Promise.all([post(A, { co: 'hra', hra: game }), post(B, { co: 'hra', hra: game })]);
        assert.deepEqual([a.ok, b.ok, a.ver, b.ver, a.strana, b.strana], [true, true, 1, 1, 0, 1]);
        assert.equal(a.zprava.view.first, 1 - b.zprava.view.first);
        assert.equal(db.q(`select count(*) from duel_events where game_id = '${game}'`), '1', 'zpráva čeká jen na toho druhého');
        // Výměna karet: oba potvrdí naráz se stejným číslem verze a obojí platí
        const r = await Promise.all([tah(A, game, 1, { type: 'mulligan', cards: [] }), tah(B, game, 1, { type: 'mulligan', cards: [] })]);
        assert.deepEqual(r.map(x => x.ok), [true, true]);
        assert.deepEqual(r.map(x => x.ver).sort(), [2, 3]);
        await tah(A, game, 3, { type: 'concede' });
    });

    await t.test('dvě akce naráz: projde jedna, druhá dostane platný stav, dvojí poslání téhož se provede jednou', async () => {
        const g = await start(A, B);
        await play(g, ({ s }) => s.some(x => x.zprava.view.phase === 'topic' && x.zprava.view.cur === 0));
        const i = g.s.findIndex(x => x.zprava.view.cur === 0);
        const uid = g.ids[i];
        const { ver } = g.s[i];
        const all = await Promise.all([0, 1, 2].map(k => tah(uid, g.game, ver, [{ type: 'topic', i: k }])));
        assert.deepEqual(all.map(r => r.ok).sort(), [false, false, true]);
        for (const r of all.filter(x => !x.ok)) { assert.equal(r.chyba.kod, 'posun'); assert.equal(r.ver, ver + 1); assert.equal(r.zprava.view.phase, 'question'); }
        const won = all.find(r => r.ok);
        // Stejné volání dvakrát (telefon nedostal odpověď): podruhé se nic neprovede a přijde hotový stav
        const o = won.zprava.view.q.opts[won.zprava.view.q.pick];
        const body = { co: 'tah', hra: g.game, ver: won.ver, klic: 'stejny-klic', akce: { type: 'question', data: L.question(o.t, 8), correct: 0 } };
        const twice = await Promise.all([post(uid, body), post(uid, body), post(uid, body)]);
        assert.deepEqual(twice.map(r => r.ok), [true, true, true]);
        assert.equal(twice.filter(r => r.opakovane).length, 2);
        assert.deepEqual(new Set(twice.map(r => r.ver)), new Set([won.ver + 1]));
        const again = await post(uid, body);
        assert.ok(again.opakovane && again.zprava.steps.length === 0 && again.zprava.q.stav === 'odpovida');
        // Dávka s chybou uprostřed: co platí, se uloží, a klíč se nezapíše, takže nejde o opakování
        const batch = await tah(uid, g.game, again.ver, [{ type: 'answer', i: 0 }, { type: 'play', u: 999 }, { type: 'end' }]);
        assert.deepEqual([batch.ok, batch.chyba.kod, batch.ver, batch.zprava.view.phase], [false, 'tah', again.ver + 1, 'main']);
        // Druhý hráč mimo svůj tah: nic se nezmění
        const other = await tah(g.ids[1 - i], g.game, batch.ver, [{ type: 'end' }]);
        assert.deepEqual([other.ok, other.chyba, other.ver], [false, { kod: 'tah', text: 'Teď hraje soupeř.' }, batch.ver]);
        // Databáze sama odmítne zápis se starou verzí, od cizího hráče i neúplný
        const write = (p_user, p_ver, ver, zpravy = [{}, {}]) => db.rpc('duel_commit', { p_game: g.game, p_user, p_ver, p_data: { hra: { ver }, zpravy } });
        assert.equal(await write(uid, batch.ver - 1, batch.ver), null);
        assert.equal(await write(C, batch.ver, batch.ver + 1), null);
        await assert.rejects(write(uid, batch.ver, batch.ver), { code: '22023' });
        await assert.rejects(write(uid, batch.ver, batch.ver + 1, [{}]), { code: '22023' });
        assert.equal((await post(uid, { co: 'hra', hra: g.game })).ver, batch.ver);
        // Vzdát jde i se starým číslem verze
        const quit = await tah(g.ids[1 - i], g.game, 1, { type: 'concede' });
        assert.deepEqual([quit.ok, quit.stav, quit.vysledek.vysledek, quit.vysledek.pocita], [true, 'konec', 'loss', false]);
        assert.equal((await tah(uid, g.game, quit.ver, { type: 'end' })).chyba.text, 'Hra už skončila.');
    });

    await t.test('dva telefony jednoho hráče: hraje ten, kdo hru převzal, na druhém se nic neprovede', async () => {
        const g = await start(A, B);
        const phone = (zarizeni, body) => post(A, { hra: g.game, zarizeni, ...body });
        assert.ok((await phone('telefon', { co: 'hra' })).ok);
        assert.equal((await phone('tablet', { co: 'hra' })).chyba.kod, 'jinde');
        const p = await db.as(A, 'duel_pulse', { p_game: g.game, p_ver: 1, p_device: 'tablet' });
        assert.deepEqual([p.jinde, p.zpravy], [true, undefined]);
        // Pokračovat tady: tablet hru převezme a telefon to pozná
        const take = await db.as(A, 'duel_pulse', { p_game: g.game, p_ver: 0, p_device: 'tablet', p_take: true });
        assert.deepEqual([take.jinde, take.skok, take.zpravy.length], [false, true, 1]);
        const both = await Promise.all([phone('telefon', { co: 'tah', ver: 1, klic: 'z-telefonu', akce: { type: 'mulligan', cards: [] } }), phone('tablet', { co: 'tah', ver: 1, klic: 'z-tabletu', akce: { type: 'mulligan', cards: [] } })]);
        assert.deepEqual([both[0].chyba.kod, both[1].ok, both[1].ver], ['jinde', true, 2]);
        assert.equal((await db.as(A, 'duel_pulse', { p_game: g.game, p_ver: 2, p_device: 'telefon' })).jinde, true);
        await phone('tablet', { co: 'tah', ver: 2, klic: 'konec', akce: { type: 'concede' } });
    });

    await t.test('cizí hráč se do hry nedostane: ani čtením, ani tahem, ani odměnou', async () => {
        const g = await start(A, B);
        for (const body of [{ co: 'hra', hra: g.game }, { co: 'tah', hra: g.game, ver: 1, klic: 'cizi-klic', akce: { type: 'concede' } }]) {
            const r = await server.service.handle(D, body);
            assert.deepEqual([r.status, r.body], [403, { ok: false, chyba: { kod: 'cizi', text: 'Tahle hra není tvoje.' } }]);
        }
        for (const [fn, args] of [['duel_pulse', { p_game: g.game }], ['duel_claim', { p_game: g.game }], ['duel_rematch', { p_game: g.game }]]) await assert.rejects(db.as(D, fn, args), /není tvoje/, fn);
        assert.equal((await db.as(D, 'duel_confirm', { p_game: g.game, p_yes: false })).stav, 'neni');
        assert.equal((await db.as(D, 'duel_pulse', { p_game: id(99) })).stav, 'neni');
        // Zápis pod cizím hráčem neprojde ani přímo v databázi
        assert.equal(await db.rpc('duel_commit', { p_game: g.game, p_user: D, p_ver: 1, p_data: { hra: { ver: 2 }, zpravy: [{}, {}] } }), null);
        assert.equal(db.q(`select status || ver from duel_games where id = '${g.game}'`), 'hraje1');
        await tah(A, g.game, 1, { type: 'concede' });
    });

    await t.test('vypršelé termíny: druhý hráč je dořeší, dva prázdné tahy jsou prohra a dvojí volání nevadí', async () => {
        const g = await start(A, B);
        await play(g, ({ s }) => s[0].zprava.view.phase === 'topic' && s[0].zprava.view.cur === 0);
        // A zmizel, B se dál ptá
        let state = g.s[1];
        let over = null;
        for (let sec = 0; sec < 400 && !over; sec += 3) {
            db.clock.t += 3000;
            const p = await db.as(B, 'duel_pulse', { p_game: g.game, p_ver: state.ver });
            if (p.zpravy) state = { ver: p.ver, zprava: p.zpravy.at(-1).m };
            if (sec > 21) assert.ok(p.ticho > 20000, 'soupeř se neozývá');
            if (p.pozde) {
                const before = state.ver;
                const r = await Promise.all([post(B, { co: 'hra', hra: g.game }), post(B, { co: 'hra', hra: g.game })]);
                assert.ok(r.every(x => x.ok));
                assert.equal(Math.max(...r.map(x => x.ver)), before + 1, 'termín se dořeší jednou');
                state = r.find(x => x.zprava.steps.length) || r[0];
            }
            over = state.zprava.over;
            const { view } = state.zprava;
            if (!over && view.cur === 0) state = await tah(B, g.game, state.ver, L.nextMove(state.zprava, sec));
        }
        assert.deepEqual([over.vysledek, over.proc], ['win', 'idle']);
        // Návrat A: hotový stav, prohra a nic k vyzvednutí navíc
        const back = await post(A, { co: 'hra', hra: g.game });
        assert.deepEqual([back.stav, back.zprava.over.vysledek, back.zprava.steps], ['konec', 'loss', []]);
        const home = await db.as(A, 'duel_home', { p_motor: MOTOR });
        assert.deepEqual([home.hra, home.odmeny.map(o => [o.hra, o.vysledek, o.proc, o.souper.display_name]).at(-1)], [null, [g.game, 'loss', 'idle', 'Jana']]);
    });

    await t.test('odejdou oba: po návratu za chvíli jde hodiny znovu, po 10 minutách se hra zruší', async () => {
        const g = await start(A, B);
        db.clock.t += 120000;
        const r = await post(A, { co: 'hra', hra: g.game });
        assert.deepEqual([r.ok, r.stav, r.zprava.view.phase, r.zprava.clock.zbyva], [true, 'hraje', 'mulligan', 30000], 'nic nepropadlo');
        db.clock.t += 601000;
        const gone = await post(B, { co: 'hra', hra: g.game });
        assert.deepEqual([gone.stav, gone.zprava.over.vysledek, gone.vysledek.xp], ['zrusena', 'zrusena', 0]);
        // Nikdo se nevrátí: hru zruší úklid v databázi
        const h = await newGame(A, B);
        await post(A, { co: 'hra', hra: h });
        db.clock.t += 12 * 60000;
        await db.as(A, 'duel_home', { p_motor: MOTOR });
        const p = await db.as(B, 'duel_pulse', { p_game: h, p_ver: 1 });
        assert.deepEqual([p.stav, p.vysledek.vysledek, p.odveta], ['zrusena', 'zrusena', null]);
    });

    // Pauza (98.32) nemá v databázi nic vlastního: termín hry je konec pauzy, takže úklid i vypršelý čas musí sedět samy
    await t.test('pauza: termín je její konec, úklid ji nezruší, hráče na tahu dořeší soupeř a výsledek je normální prohra', async () => {
        const g = await play(await start(A, B), x => x.s.every(s => s.zprava.view.phase === 'main'));
        const me = g.s.findIndex(s => s.zprava.view.cur === 0);
        const [mine, his] = [g.ids[me], g.ids[1 - me]];
        const pauza = (uid, ver, co) => tah(uid, g.game, ver, [{ type: 'pauza', co }]);
        const { ver } = g.s[me];
        const late = await pauza(his, ver - 1, 'navrh');
        assert.deepEqual([late.chyba.kod, late.ver], ['posun', ver], 'kdo není na tahu, musí znát poslední verzi');
        const asked = await pauza(his, ver, 'navrh');
        assert.deepEqual([asked.ok, asked.zprava.pz.faze, asked.zprava.hv <= ver], [true, 'navrh', true]);
        const seen = await db.as(mine, 'duel_pulse', { p_game: g.game, p_ver: ver });
        assert.deepEqual([seen.skok, seen.zpravy.length, seen.zpravy[0].m.pz.faze, seen.zpravy[0].m.pz.moje], [false, 1, 'navrh', false]);
        const on = await pauza(mine, seen.ver, 'ano');
        const began = db.clock.t;
        assert.deepEqual([on.zprava.pz.faze, on.zprava.clock, on.zprava.hv], ['pauza', null, on.ver]);
        assert.equal(Number(db.q(`select extract(epoch from deadline) * 1000 from duel_games where id = '${g.game}'`)), began + 300000);
        for (const uid of [mine, his]) assert.equal((await db.as(uid, 'duel_home', {})).hra.id, g.game, 'do hry se jde celou pauzu vrátit');
        const wants = await pauza(his, on.ver, 'dal');
        assert.equal(wants.zprava.pz.chci, true);
        // Čtyři minuty pauzy: nikdo nepřišel pozdě a hra běží. Soupeř na tahu se neozývá, druhý se ptá
        for (let i = 0; i < 4; i++) { db.clock.t += 60000; db.q('select duel_tidy()'); const p = await db.as(his, 'duel_pulse', { p_game: g.game, p_ver: wants.ver }); assert.deepEqual([p.stav, p.pozde], ['hraje', false]); }
        db.clock.t = began + 304000;
        assert.equal((await db.as(his, 'duel_pulse', { p_game: g.game, p_ver: wants.ver })).pozde, true);
        const after = await post(his, { co: 'hra', hra: g.game });
        assert.deepEqual([after.zprava.pz.faze, after.zprava.clock.faze, after.zprava.clock.moje], ['', 'main', false]);
        // Hráč na tahu se nevrátil: tah doběhne, soupeř odehraje svůj a vyhrává
        const end = db.clock.t + after.zprava.clock.zbyva + 4000;
        while (db.clock.t < end) { db.clock.t += 3000; await db.as(his, 'duel_pulse', { p_game: g.game, p_ver: after.ver }); }
        let r = await post(his, { co: 'hra', hra: g.game });
        assert.equal(r.zprava.view.phase, 'topic');
        for (let n = 0; n < 40 && r.zprava.view.cur === 0; n++) { db.clock.t += 500; r = await tah(his, g.game, r.ver, L.nextMove(r.zprava, n)); assert.equal(r.chyba, undefined); }
        assert.equal(r.zprava.clock.celkem, 15000 + 8000);
        for (let i = 0; i < 9 && r.stav === 'hraje'; i++) { db.clock.t += 3000; await db.as(his, 'duel_pulse', { p_game: g.game, p_ver: r.ver }); r = await post(his, { co: 'hra', hra: g.game }); }
        assert.deepEqual([r.stav, r.zprava.over.vysledek, r.zprava.over.proc, r.zprava.over.poPauze], ['konec', 'win', 'idle', true]);
        const lost = await db.as(mine, 'duel_pulse', { p_game: g.game, p_ver: 0 });
        assert.deepEqual([lost.stav, lost.vysledek.vysledek, lost.vysledek.proc, lost.vysledek.xp], ['konec', 'loss', 'idle', 0]);
        // Odešli oba: úklid hru po konci pauzy nezruší a návrat prvního ji pustí dál od té chvíle
        const h = await play(await start(A, B), x => x.s.every(s => s.zprava.view.phase === 'main'));
        const one = h.s.findIndex(s => s.zprava.view.cur === 0);
        const first = await tah(h.ids[one], h.game, h.s[one].ver, [{ type: 'pauza', co: 'navrh' }]);
        await tah(h.ids[1 - one], h.game, first.ver, [{ type: 'pauza', co: 'ano' }]);
        db.clock.t += 8 * 60000;
        db.q('select duel_tidy()');
        await db.as(h.ids[1 - one], 'duel_pulse', { p_game: h.game, p_ver: 0 }); // telefon se po návratu nejdřív zeptá databáze
        const back = await post(h.ids[1 - one], { co: 'hra', hra: h.game });
        assert.deepEqual([back.stav, back.zprava.over, back.zprava.clock.faze, back.zprava.pz.faze], ['hraje', null, 'main', '']);
        assert.ok(back.zprava.clock.zbyva >= 20000);
    });

    await t.test('odměna jen jednou, i ze dvou zařízení naráz, a nevyzvednutá počká 7 dní', async () => {
        // Hry jsou náhodné a výjimečně skončí remízou (50 XP oběma) nebo do 4 tahů (nepočítá se, 0 XP), test potřebuje vítěze
        let g = await play(await start(A, B));
        for (let n = 0; n < 5 && (g.s[0].zprava.over.vysledek === 'draw' || !g.s[0].zprava.over.pocita); n++) g = await play(await start(A, B));
        const win = g.ids[g.s[0].zprava.over.vysledek === 'win' ? 0 : 1];
        const r = await Promise.all([1, 2, 3].map(() => db.as(win, 'duel_claim', { p_game: g.game })));
        assert.deepEqual(r.map(x => x.claimed_now).sort(), [false, false, true]);
        assert.deepEqual(new Set(r.map(x => x.xp)), new Set([100]));
        const lost = g.ids.find(uid => uid !== win);
        db.clock.t += 8 * 86400000;
        const late = await db.as(lost, 'duel_claim', { p_game: g.game });
        assert.deepEqual([late.claimed_now, late.xp, late.vysledek], [false, 10, 'loss']);
        db.clock.t -= 8 * 86400000;
        assert.equal((await db.as(lost, 'duel_claim', { p_game: g.game })).claimed_now, true);
    });

    await t.test('zpráva se ztratila: další dotaz vrátí hotový stav bez animací a pak zase jde dál', async () => {
        const g = await start(A, B);
        await play(g, ({ s }) => s[0].ver > 12);
        db.q(`delete from duel_events where game_id = '${g.game}'`);
        for (const [i, uid] of g.ids.entries()) {
            const p = await db.as(uid, 'duel_pulse', { p_game: g.game, p_ver: g.s[i].ver - 4 });
            assert.deepEqual([p.skok, p.zpravy.length, p.zpravy[0].ver, p.zpravy[0].m.steps], [true, 1, g.s[i].ver, []]);
            assert.deepEqual(p.zpravy[0].m.view, g.s[i].zprava.view);
        }
        await play(g);
        assert.ok(g.s[0].zprava.over);
    });

    await t.test('smazaný účet uprostřed hry: druhý dohraje a vidí Smazaný hráč', async () => {
        db.player(id(7), 'Dočasný'); db.friends(A, id(7));
        NESTS[id(7)] = null;
        const g = await start(A, id(7));
        await play(g, ({ s }) => s[0].ver > 20 && s[0].zprava.view.cur === 0 && s[0].zprava.view.phase === 'topic');
        db.q(`delete from profiles where id = '${id(7)}'`);
        let state = g.s[0];
        for (let sec = 0; sec < 400 && !state.zprava.over; sec += 3) {
            db.clock.t += 3000;
            // Vlastní tah jen odpoví a skončí: s útoky občas vyhrál poražením hrdiny dřív, než soupeři došel čas
            const { cur, phase } = state.zprava.view;
            const mv = cur !== 0 ? null : ['topic', 'question'].includes(phase) ? L.nextMove(state.zprava, sec) : [{ type: 'end' }];
            state = mv ? await tah(A, g.game, state.ver, mv) : await post(A, { co: 'hra', hra: g.game });
            assert.ok(state.ok, JSON.stringify(state.chyba));
        }
        assert.deepEqual([state.zprava.over.vysledek, state.zprava.over.proc], ['win', 'idle']);
        const home = await db.as(A, 'duel_home', { p_motor: MOTOR });
        const mine = home.odmeny.find(o => o.hra === g.game);
        assert.deepEqual([mine.souper, mine.liga], [{ id: null, display_name: 'Smazaný hráč' }, null]);
        assert.equal(db.q(`select count(*) from duel_answers where game_id = '${g.game}' and user_id <> '${A}'`), '0');
    });

    // --- Verze enginu (98.7) ---
    // Nové karty = jiný balík: tady dostane výhra 90 XP, ať je na výsledku vidět, který engine hru dohrál
    const nextCode = built.motor.code.replace('const XP = { win: 100,', 'const XP = { win: 90,');
    assert.notEqual(nextCode, built.motor.code);
    const next = { motor: { otisk: Motor.hashOf(nextCode), code: nextCode, file: Motor.fileOf('motor', Motor.hashOf(nextCode)) }, priprava: built.priprava };
    const NEXT = next.motor.otisk;

    await t.test('odveta s mícháním: minulý balíček jde načíst přesně stejný, změněný ověří server jako před každou hrou', async () => {
        const g = await start(A, B);
        const setups = (game) => JSON.parse(db.q(`select jsonb_agg(setup order by side) from duel_players where game_id = '${game}'`));
        const before = setups(g.game);
        db.clock.t += 60000;
        assert.equal((await tah(A, g.game, 1, { type: 'concede' })).stav, 'konec');
        for (const uid of g.ids) await db.as(uid, 'duel_rematch', { p_game: g.game, p_michat: true });
        // Stejná volba nad nabídkou z dohrané hry dá na serveru stejný balíček. Nová nabídka se při míchání nevylosuje ani na požádání
        const choice = async (uid, fresh) => { const { seminko } = await db.as(uid, 'duel_offer', { p_new: fresh }); return Vyber.autofill(NESTS[uid] || L.nestOf({}), DAY, { seed: seminko, pick: null, picks: [], others: [], looks: {} }); };
        assert.deepEqual(await post(B, { co: 'balicek', motor: MOTOR, volba: await choice(B, true) }), { ok: true });
        assert.deepEqual(JSON.parse(db.q(`select side from duel_offers where user_id = '${B}'`)), before[1]);
        assert.deepEqual(await post(A, { co: 'balicek', motor: MOTOR, volba: { ...(await choice(A, false)), hero: 'druhy' } }), { ok: true });
        await db.as(A, 'duel_rematch_ready', { p_game: g.game, p_novy: true });
        const { hra } = await db.as(B, 'duel_rematch_ready', { p_game: g.game, p_novy: true });
        const after = setups(hra);
        assert.deepEqual(after[1], before[1]);
        assert.deepEqual([before[0].hero.ref, after[0].hero.ref], ['mistr', 'druhy']);
        const s = [await post(A, { co: 'hra', hra }), await post(B, { co: 'hra', hra })];
        assert.deepEqual(s.map(x => [x.ok, x.stav, x.zprava.view.first]), [[true, 'hraje', g.s[0].zprava.view.first ? 0 : 1], [true, 'hraje', g.s[0].zprava.view.first ? 1 : 0]], 'začíná ten druhý');
        await tah(A, hra, s[0].ver, { type: 'concede' });
    });

    await t.test('rozehraná hra se dohraje na své verzi, i když vyjdou nové karty, funkce se spustí znovu a stránka nejde', async () => {
        const g = await start(A, B);
        await play(g, ({ s }) => s[0].ver > 15);
        // Nasazení nových karet: na stránce je jen nový balík, běžící funkce i nově spuštěná hrají dál na starém z databáze
        pages.live = next;
        await play(g, ({ s }) => s[0].ver > 30);
        const fresh = await L.serve(db, pages);
        pages.offline = true;
        pages.log.length = 0;
        await play(g, () => false, fresh);
        assert.deepEqual(pages.log, [], 'na stránku se hra ani nepodívala');
        assert.deepEqual([g.s[0].zprava.over.xp, g.s[1].zprava.over.xp].sort((a, b) => a - b), [10, 100], 'výhra podle staré verze');
        // Odveta je na stejné verzi, i ta jde bez stránky
        for (const uid of g.ids) await db.as(uid, 'duel_rematch', { p_game: g.game });
        const again = (await db.as(A, 'duel_pulse', { p_game: g.game, p_ver: g.s[0].ver })).odveta.hra;
        assert.equal((await post(A, { co: 'hra', hra: again })).ok, true);
        assert.equal(db.q(`select motor from duel_games where id = '${again}'`), MOTOR);
        await tah(A, again, 1, { type: 'concede' });
        // Nový balíček bez stránky připravit nejde a hráč dostane srozumitelnou chybu
        const off = await fresh.service.handle(A, { co: 'balicek', motor: NEXT, volba: {} });
        assert.deepEqual([off.status, off.body.chyba], [503, { kod: 'server', text: 'Server teď neodpovídá. Zkus to za chvíli.' }]);
        assert.match(fresh.log.at(-1), /stránka neodpovídá/);
        pages.offline = false;
    });

    await t.test('nová hra jen na nové verzi: starý telefon se dozví, co má udělat, a nespáruje se s novým', async () => {
        // Funkce si platnou verzi pamatuje minutu (INDEX_MS). Krátká hra z předchozího testu by se do ní vešla a starý balíček by ještě prošel
        db.clock.t += 61000;
        const old = await L.prepare(db, server, A, NESTS[A], MOTOR);
        assert.deepEqual(old.chyba, { kod: 'verze', text: 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.' });
        // B už má novou verzi, A dostal balíček ještě před nasazením
        pages.live = built;
        db.clock.t += 61000;
        assert.deepEqual(await L.prepare(db, server, A, NESTS[A], MOTOR), { ok: true });
        pages.live = next;
        db.clock.t += 61000;
        assert.deepEqual(await L.prepare(db, server, B, NESTS[B], NEXT), { ok: true });
        const invite = await db.as(A, 'duel_invite', { p_friend: B, p_motor: MOTOR });
        assert.equal((await db.as(B, 'duel_home', { p_motor: NEXT })).zvou[0].verze, 'jeho_stara');
        await assert.rejects(db.as(B, 'duel_invite_answer', { p_id: invite.id, p_answer: 'ano', p_motor: NEXT }), { details: 'verze', message: 'Čeká se, až si tvůj přítel aktualizuje aplikaci.' });
        await assert.rejects(db.as(B, 'duel_invite_answer', { p_id: invite.id, p_answer: 'ano', p_motor: MOTOR }), { details: 'verze' });
        await db.as(A, 'duel_invite_cancel', { p_id: invite.id });
        const back = await db.as(B, 'duel_invite', { p_friend: A, p_motor: NEXT });
        assert.equal((await db.as(A, 'duel_home', { p_motor: MOTOR })).zvou[0].verze, 'moje_stara');
        await assert.rejects(db.as(A, 'duel_invite_answer', { p_id: back.id, p_answer: 'ano', p_motor: MOTOR }), { details: 'verze', message: 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.' });
        await db.as(B, 'duel_invite_cancel', { p_id: back.id });
        // Hra na nové verzi hned po nasazení, v databázi jsou oba enginy vedle sebe
        const g = { game: await newGame(A, B, NEXT), ids: [A, B] };
        g.s = [await post(A, { co: 'hra', hra: g.game }), await post(B, { co: 'hra', hra: g.game })];
        await play(g);
        assert.deepEqual([g.s[0].zprava.over.xp, g.s[1].zprava.over.xp].sort((a, b) => a - b), [10, 90]);
        assert.equal(db.q('select count(*) from duel_motory'), '2');
        pages.live = built;
    });

    await t.test('jiná jen nabídka karet: starý telefon dostane pokyn otevřít aplikaci znovu, nový na právě nasazené stránce projde', async () => {
        const code = built.priprava.code.replaceAll('`dalsi|${n++}`', '`dalsi2|${n++}`');
        assert.notEqual(code, built.priprava.code);
        const otisk = Motor.hashOf(code);
        const later = { motor: built.motor, priprava: { otisk, code, file: Motor.fileOf('priprava', otisk) } };
        const NextVyber = Motor.loadBox(code).MudrlantDuelVyber;
        const own = await L.serve(db, pages);
        // Volba nad nabídkou z dané přípravy. Hledá se semínko, u kterého se obě nabídky opravdu liší
        const send = async (V, priprava) => {
            for (let n = 0; n < 20; n++) {
                db.clock.t += 61000;
                db.q(`update duel_offers set used_at = duel_now() where user_id = '${D}'`);
                const { seminko } = await db.as(D, 'duel_offer', { p_new: true });
                const volba = V.autofill(L.nestOf({}), DAY, { seed: seminko, pick: null, picks: [], others: [], looks: {} });
                const other = (V === Vyber ? NextVyber : Vyber).plan(L.nestOf({}), DAY, { ...volba, seed: seminko });
                if (other.ready) continue;
                return own.post(D, { co: 'balicek', motor: MOTOR, ...(priprava ? { priprava } : {}), volba });
            }
            throw new Error('nabídky se neliší');
        };
        assert.deepEqual(await send(Vyber, built.priprava.otisk), { ok: true });
        // Stránka se právě nasadila, server má v paměti ještě starou přípravu
        pages.live = later;
        assert.deepEqual(await send(NextVyber, otisk), { ok: true });
        const wrong = { ok: false, chyba: { kod: 'verze', text: 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.' } };
        assert.deepEqual(await send(Vyber, built.priprava.otisk), wrong);
        assert.deepEqual(await send(Vyber, ''), wrong, 'telefon z doby, kdy se otisk přípravy ještě neposílal');
        // Stejná verze a opravdu špatná volba: hláška o Hnízdu zůstává
        assert.equal((await own.post(D, { co: 'balicek', motor: MOTOR, priprava: otisk, volba: { others: ['nic'] } })).chyba.kod, 'balicek');
        pages.live = built;
    });

    await t.test('podvržený balík na stránce se nepoužije ani neuloží', async () => {
        const bad = { motor: { ...next.motor, otisk: 'a'.repeat(32), file: Motor.fileOf('motor', 'a'.repeat(32)) }, priprava: built.priprava };
        const own = await L.serve(db, L.pagesOf(bad));
        assert.equal((await own.post(A, { co: 'balicek', motor: bad.motor.otisk, volba: {} })).chyba.kod, 'server');
        assert.match(own.log[0], /nesedí na otisk/);
        assert.equal(db.q(`select count(*) from duel_motory where otisk = '${bad.motor.otisk}'`), '0');
        // Balíček se skrytou úrovní zůstává v databázi, do telefonu nejde nic než ok
        assert.deepEqual(await L.prepare(db, server, C, NESTS[C], MOTOR), { ok: true });
        assert.ok(Number(db.q(`select level from duel_offers where user_id = '${C}'`)) > 0);
        assert.ok(!/level|uroven/.test(JSON.stringify([await db.as(C, 'duel_offer'), await db.as(C, 'duel_home', { p_motor: MOTOR })])));
    });

    await t.test('úklid smazal engine, který si běžící funkce pamatuje: další balíček ho uloží znovu', async () => {
        db.q(`delete from duel_motory`);
        assert.deepEqual(await L.prepare(db, server, C, NESTS[C], MOTOR), { ok: true });
        assert.equal(db.q('select count(*) from duel_motory'), '1');
    });

    await t.test('souběh celou hru: ke každému tahu přijde naráz tatáž akce, jiná akce a dotazy druhého hráče', async () => {
        const g = await start(A, B);
        let races = 0;
        for (let n = 0; n < 700 && !g.s[0].zprava.over; n++) {
            for (const i of [0, 1]) {
                const move = L.nextMove(g.s[i].zprava, n);
                if (!move || g.s[i].zprava.over) continue;
                db.clock.t += 1200;
                const [me, foe] = [g.ids[i], g.ids[1 - i]];
                const { ver } = g.s[i];
                const body = { co: 'tah', hra: g.game, ver, klic: `hlavni-${n}-${i}`, akce: move };
                const other = move[0].type === 'mulligan' ? { type: 'ready' } : move[0].type === 'end' ? { type: 'clover' } : { type: 'end' };
                const [r1, r2, r3, tick] = await Promise.all([post(me, body), post(me, body), tah(me, g.game, ver, other), post(foe, { co: 'hra', hra: g.game }), db.as(foe, 'duel_pulse', { p_game: g.game, p_ver: g.s[1 - i].ver })]);
                assert.ok(tick.ok);
                // Buď prošla hlavní akce (jednou), nebo ta druhá. Nikdy obě ze stejného stavu
                const best = [r1, r2, r3].find(r => r.ver > ver);
                assert.ok(best, JSON.stringify([r1.chyba, r2.chyba, r3.chyba]));
                races += r3.ok || r1.opakovane || r2.opakovane ? 1 : 0;
                assert.equal(Number(db.q(`select ver from duel_games where id = '${g.game}'`)), ver + 1);
                for (const [k, uid] of g.ids.entries()) { const p = await db.as(uid, 'duel_pulse', { p_game: g.game, p_ver: 0 }); assert.equal(p.zpravy[0].ver, ver + 1); g.s[k] = { ver: ver + 1, zprava: p.zpravy[0].m }; }
            }
        }
        assert.ok(g.s[0].zprava.over && races > 10, `souběhů ${races}`);
        assert.deepEqual(server.log, []);
    });
});
