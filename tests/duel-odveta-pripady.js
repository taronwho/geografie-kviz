// Míchání balíčků před Odvetou (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.25): případy, které musí dopadnout stejně v databázi v paměti
// (tests/duel-odveta-michani.test.js) i v PostgreSQL se schématem (tests/sql-duel-odveta.test.js). Není to test.
'use strict';
const assert = require('node:assert/strict');

const [M1, M2] = ['a'.repeat(32), 'b'.repeat(32)];
const CODE = `/* balík */ ${'x'.repeat(1200)}`;
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NIC = { ja: false, on: false, do: 60000, michani: null, michat: true, odesel: false, hra: null, novy: null };

// db = open() z tests/duel-lide-pamet.js nebo tests/duel-lide-db.js. Každý případ si bere nové hráče, databáze je společná
const world = async (db) => {
    let last = 0;
    const all = [];
    const allow = () => db.set('zkusebni', all);
    const motor = async (otisk) => { await db.rpc('duel_motor_put', { p_otisk: otisk, p_kod: CODE }); db.clock.t += 1000; };
    await motor(M1);
    const people = (n) => { const ids = Array.from({ length: n }, () => uuid(last += 1)); ids.forEach(id => db.player(id, `Hráč ${id.slice(-3)}`)); all.push(...ids); allow(); return ids; };
    // Ověřený balíček jako po volání balicek: { deck: jméno }
    const deck = async (uid, name, otisk = M1) => {
        const { seminko } = await db.rpc('duel_prep_load', { p_user: uid });
        return db.rpc('duel_prep_save', { p_user: uid, p_seed: seminko, p_motor: otisk, p_side: { deck: name }, p_level: 1 });
    };
    const seed = async (uid, fresh = false) => (await db.as(uid, 'duel_offer', { p_new: fresh })).seminko;
    const start = async (a, b, otisk = M1) => {
        const invite = await db.as(a, 'duel_invite', { p_friend: b, p_motor: otisk });
        return (await db.as(b, 'duel_invite_answer', { p_id: invite.id, p_answer: 'ano', p_motor: otisk })).hra;
    };
    // Hra skončila: vyhrál ten, kdo zval. first = kdo začínal
    const finish = async (hra, uid, first = 0) => {
        const msg = { ver: 1, steps: [] };
        const r = await db.rpc('duel_commit', { p_game: hra, p_user: uid, p_ver: 0, p_data: { hra: { ver: 1 }, zpravy: [msg, msg], tah: 0, termin: db.clock.t + 60000, zacina: first, odpovedi: [], konec: { side: 0, why: 'hp', rated: true, xp: [100, 10] }, klic: 'klic' } });
        assert.equal(r.vysledek.vysledek, 'win');
    };
    // Dva přátelé po dohrané hře: a zval, měli balíčky A1 a B1, začínal a
    const pair = async () => {
        const [a, b] = people(2);
        db.friends(a, b);
        await deck(a, 'A1');
        await deck(b, 'B1');
        const seeds = [await seed(a), await seed(b)];
        const hra = await start(a, b);
        db.clock.t += 600000;
        await finish(hra, a);
        return { a, b, hra, seeds };
    };
    const w = { db, M1, M2, motor, people, deck, seed, start, finish, pair };
    w.look = async (uid, hra, extra = {}) => (await db.as(uid, 'duel_pulse', { p_game: hra, p_ver: 1000000, ...extra })).odveta;
    w.chci = (uid, hra, args = { p_michat: true }) => db.as(uid, 'duel_rematch', { p_game: hra, ...args });
    w.hrat = (uid, hra, args = {}) => db.as(uid, 'duel_rematch_ready', { p_game: hra, ...args });
    w.pryc = (uid, hra) => db.as(uid, 'duel_rematch_leave', { p_game: hra });
    // Kde hráč zrovna hraje
    w.playing = async (uid) => { const { hra } = await db.as(uid, 'duel_home', { p_motor: M1 }); return hra && hra.id; };
    // Co je v nové hře: balíčky stran a kdo začíná
    w.inGame = async (hra, uid) => { const d = await db.rpc('duel_load', { p_game: hra, p_user: uid }); return { stav: d.stav, balicky: d.strany.map(s => s.deck), zacina: d.zacina }; };
    // Čas běží a telefony se po 3 s ptají. until(odveta prvního) = skončit dřív
    w.run = async (ms, hra, uids, until = null) => {
        const end = db.clock.t + ms;
        const step = until ? 1000 : 3000;
        for (;;) {
            const next = Math.min(step, end - db.clock.t);
            if (next <= 0) return null;
            db.clock.t += next;
            let first = null;
            for (const uid of uids) { const o = await w.look(uid, hra); if (uid === uids[0]) first = o; }
            if (until && until(first)) return first;
        }
    };
    return w;
};
const refuses = (promise, kod, text) => assert.rejects(promise, (e) => { assert.equal(e.details, kod, e.message); assert.match(e.message, text); return true; });
const foreign = (promise) => assert.rejects(promise, (e) => e.code === '42501');

const cases = {
    'kdo zmáčkne Odvetu, míchá hned, a hra začne, jak dají Hrát oba': async (w) => {
        const { a, b, hra, seeds } = await w.pair();
        assert.deepEqual(await w.look(a, hra), NIC, 'michat je v první odpovědi po hře');
        assert.deepEqual(await w.chci(a, hra), { ...NIC, ja: true });
        assert.deepEqual([await w.seed(a), await w.seed(a, true)], [seeds[0], seeds[0]], 'nabídka karet se při míchání nezmění');
        await w.db.as(a, 'duel_rematch', { p_game: hra, p_michat: true });
        assert.equal(await w.deck(a, 'A2'), true);
        assert.deepEqual(await w.hrat(a, hra, { p_novy: true }), { ...NIC, ja: true }, 'Hrát jde i dřív, než odvetu přijme druhý');
        w.db.clock.t += 20000;
        assert.deepEqual(await w.look(b, hra), { ...NIC, on: true, do: 40000 }, 'soupeř vidí jen, že ji ten druhý chce');
        assert.deepEqual(await w.chci(b, hra), { ...NIC, ja: true, on: true, do: 40000, michani: { do: 60000, ja: false, on: true } });
        w.db.clock.t += 15000;
        assert.deepEqual(await w.look(a, hra), { ...NIC, ja: true, on: true, do: 25000, michani: { do: 45000, ja: true, on: false } });
        const r = await w.hrat(b, hra);
        assert.ok(r.hra);
        assert.deepEqual(r, { ...NIC, ja: true, on: true, do: 25000, hra: r.hra, novy: false });
        assert.deepEqual(await w.look(a, hra), { ...r, novy: true }, 'každý se dozví jen o svém balíčku');
        assert.deepEqual(await w.inGame(r.hra, a), { stav: 'nova', balicky: ['A2', 'B1'], zacina: 1 });
        for (const again of [w.hrat(b, hra, { p_novy: true }), w.pryc(b, hra), w.look(b, hra)]) assert.deepEqual(await again, r, 'další volání už nic nemění');
        for (const again of [w.chci(a, hra), w.hrat(a, hra), w.look(a, hra)]) assert.deepEqual(await again, { ...r, novy: true });
        assert.deepEqual([await w.playing(a), await w.playing(b)], [r.hra, r.hra]);
        // Odveta po odvetě: minulý balíček je ten z druhé hry a nabídka karet je pořád stejná
        await w.finish(r.hra, a, 1);
        await w.chci(a, r.hra);
        await w.chci(b, r.hra);
        assert.deepEqual([await w.seed(a), await w.seed(b)], seeds);
        await w.hrat(a, r.hra);
        const third = (await w.hrat(b, r.hra)).hra;
        assert.deepEqual(await w.inGame(third, b), { stav: 'nova', balicky: ['A2', 'B1'], zacina: 0 });
    },
    'Hrát beze změny bere minulý balíček, i když hráč mezitím ověřil jiný': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        await w.chci(b, hra);
        await w.deck(a, 'A2');
        await w.hrat(a, hra, { p_novy: true });
        await w.hrat(a, hra, { p_novy: false });
        await w.deck(b, 'B2');
        const r = await w.hrat(b, hra);
        assert.deepEqual((await w.inGame(r.hra, a)).balicky, ['A1', 'B1'], 'platí poslední volba');
        assert.deepEqual([(await w.look(a, hra)).novy, r.novy], [false, false]);
    },
    'nový balíček bez ověření po hře se nepoužije': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        await w.chci(b, hra);
        const { seminko } = await w.db.rpc('duel_prep_load', { p_user: b });
        assert.equal(await w.db.rpc('duel_prep_save', { p_user: b, p_seed: `${seminko}x`, p_motor: M1, p_side: { deck: 'B2' }, p_level: 1 }), false);
        await w.hrat(a, hra, { p_novy: true });
        const r = await w.hrat(b, hra, { p_novy: true });
        assert.deepEqual((await w.inGame(r.hra, a)).balicky, ['A1', 'B1']);
        assert.deepEqual([(await w.look(a, hra)).novy, r.novy], [false, false], 'chtít nový nestačí, musí se s ním opravdu hrát');
    },
    'po minutě začne hra sama s tím, co stihlo dorazit': async (w) => {
        const { a, b, hra } = await w.pair();
        w.db.clock.t += 50000;
        await w.chci(a, hra);
        w.db.clock.t += 5000;
        assert.equal((await w.chci(b, hra)).michani.do, 60000, 'na míchání je minuta, i když se odveta přijala na poslední chvíli');
        await w.run(57000, hra, [a, b]);
        await w.deck(a, 'A2'); // telefon výběr ověřil, ale Hrát se cestou ztratilo
        await w.run(3000, hra, [a, b]);
        assert.deepEqual(await w.look(a, hra), { ...NIC, ja: true, on: true, do: 0, michani: { do: 0, ja: false, on: false } });
        w.db.clock.t += 4000;
        assert.equal((await w.look(b, hra)).hra, null, 'rezerva na poslední výběr');
        w.db.clock.t += 1000;
        const { hra: next } = await w.look(b, hra);
        assert.deepEqual(await w.inGame(next, a), { stav: 'nova', balicky: ['A2', 'B1'], zacina: 1 });
        const late = await w.hrat(a, hra, { p_novy: false });
        assert.deepEqual([late.hra, late.novy, (await w.look(b, hra)).novy], [next, true, false], 'pozdní Hrát už jen vrátí hru a řekne, s čím se hraje');
    },
    'výběr odeslaný těsně před koncem ještě platí': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        await w.chci(b, hra);
        await w.hrat(b, hra);
        await w.run(60000, hra, [a, b]);
        w.db.clock.t += 3000;
        await w.deck(a, 'A2');
        const r = await w.hrat(a, hra, { p_novy: true });
        assert.deepEqual((await w.inGame(r.hra, a)).balicky, ['A2', 'B1']);
    },
    'souběžná volání založí jen jednu hru': async (w) => {
        for (const late of [false, true]) {
            const { a, b, hra } = await w.pair();
            const both = await Promise.all([w.chci(a, hra), w.chci(b, hra), w.chci(a, hra)]);
            assert.ok(both.every(o => o.hra === null));
            if (late) { await w.run(60000, hra, [a, b]); w.db.clock.t += 6000; }
            const calls = late ? [a, b, a, b, a, b].map(uid => w.look(uid, hra)) : [a, b, a, b].map(uid => w.hrat(uid, hra)).concat([a, b].map(uid => w.look(uid, hra)));
            const seen = (await Promise.all(calls)).map(o => o.hra).filter(Boolean);
            const { hra: next } = await w.look(a, hra);
            assert.ok(next && seen.every(id => id === next));
            assert.deepEqual([await w.playing(a), await w.playing(b)], [next, next]);
        }
    },
    'odchod z míchání ukončí odvetu oběma a nic se nezapočítá': async (w) => {
        const { a, b, hra, seeds } = await w.pair();
        const league = async () => (await w.db.as(a, 'duel_home', { p_motor: M1 })).ja;
        const before = await league();
        await w.chci(a, hra);
        await w.chci(b, hra);
        await w.hrat(a, hra);
        assert.deepEqual(await w.pryc(b, hra), { ...NIC, on: true, do: 0 });
        assert.deepEqual(await w.look(a, hra), { ...NIC, ja: true, do: 0, odesel: true });
        assert.deepEqual(await w.hrat(b, hra), { ...NIC, on: true, do: 0 }, 'kdo odešel, už se nevrátí');
        assert.deepEqual(await w.chci(b, hra), { ...NIC, on: true, do: 0 });
        w.db.clock.t += 70000;
        assert.deepEqual([(await w.look(a, hra)).hra, await w.playing(a), await w.playing(b)], [null, null, null]);
        assert.deepEqual(await league(), before);
        assert.notEqual(await w.seed(b, true), seeds[1], 'po odchodu je na další hru nová nabídka');
    },
    'kdo o odvetu nestojí, řekne to hned': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        await w.pryc(b, hra);
        assert.deepEqual(await w.look(a, hra), { ...NIC, ja: true, do: 0, odesel: true });
        const two = await w.pair();
        await w.pryc(two.b, two.hra);
        assert.deepEqual(await w.look(two.a, two.hra), { ...NIC, do: 0, odesel: true });
        await refuses(w.chci(two.a, two.hra), 'pryc', /Soupeř už odešel/);
        await refuses(w.chci(two.b, two.hra), 'pryc', /pozdě/);
    },
    'kdo se 30 s neozve, odešel, krátce v pozadí nevadí': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        await w.chci(b, hra);
        await w.hrat(b, hra);
        await w.run(30000, hra, [a]);
        assert.equal((await w.look(a, hra)).odesel, false);
        assert.equal((await w.look(b, hra)).michani.ja, true, 'vrátil se včas');
        await w.run(27000, hra, [a]);
        const { a: c, b: d, hra: second } = await w.pair();
        await w.chci(c, second);
        await w.chci(d, second);
        await w.run(30000, second, [c]);
        w.db.clock.t += 1000;
        assert.deepEqual(await w.look(c, second), { ...NIC, ja: true, do: 0, odesel: true });
        assert.deepEqual(await w.look(d, second), { ...NIC, on: true, do: 0 }, 'po návratu vidí, že odveta skončila');
        assert.deepEqual([await w.playing(c), await w.playing(d)], [null, null]);
    },
    'kdo zmáčkl Odvetu a zmizel dřív, než ji druhý přijal, hru nezačne': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        w.db.clock.t += 40000;
        assert.deepEqual(await w.look(b, hra), { ...NIC, do: 0, odesel: true });
        await refuses(w.chci(b, hra), 'pryc', /Soupeř už odešel/);
        const two = await w.pair();
        await w.chci(two.a, two.hra);
        w.db.clock.t += 40000;
        assert.deepEqual(await w.chci(two.b, two.hra), { ...NIC, ja: true, do: 0, odesel: true });
    },
    'jiná hra nebo hledání soupeře odvetu ukončí': async (w) => {
        const { a, b, hra } = await w.pair();
        const [c] = w.people(1);
        w.db.friends(c, b);
        await w.deck(c, 'C1');
        const invite = await w.db.as(c, 'duel_invite', { p_friend: b, p_motor: M1 });
        await w.chci(a, hra);
        await w.chci(b, hra);
        await w.deck(b, 'B2');
        const other = (await w.db.as(b, 'duel_invite_answer', { p_id: invite.id, p_answer: 'ano', p_motor: M1 })).hra;
        assert.deepEqual(await w.look(a, hra), { ...NIC, ja: true, do: 0, odesel: true });
        assert.deepEqual([await w.playing(a), await w.playing(b)], [null, other]);
        assert.deepEqual((await w.inGame(other, b)).balicky, ['C1', 'B2']);

        const two = await w.pair();
        await w.chci(two.a, two.hra);
        await w.chci(two.b, two.hra);
        await w.deck(two.b, 'B2');
        assert.equal((await w.db.as(two.b, 'duel_queue_join', { p_motor: M1 })).stav, 'hledam');
        assert.deepEqual(await w.look(two.a, two.hra), { ...NIC, ja: true, do: 0, odesel: true });
        await w.db.as(two.b, 'duel_queue_leave');

        // Kdo hledá a zmáčkne Odvetu, hledat přestane. Vlastní pozvánka skončí začátkem hry
        const three = await w.pair();
        w.db.friends(c, three.a);
        await w.deck(three.a, 'A2');
        await w.db.as(three.a, 'duel_queue_join', { p_motor: M1 });
        await w.chci(three.a, three.hra);
        await w.chci(three.b, three.hra);
        await w.hrat(three.b, three.hra);
        assert.ok((await w.hrat(three.a, three.hra)).hra);
        assert.equal((await w.db.as(three.a, 'duel_home', { p_motor: M1 })).hleda, null);
    },
    'blokace a zavřený provoz odvetu ukončí, soupeř se důvod nedozví': async (w) => {
        const over = { ...NIC, do: 0 };
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        await w.chci(b, hra);
        w.db.block(a, b);
        assert.deepEqual([await w.look(b, hra), await w.look(a, hra)], [over, over]);
        const two = await w.pair();
        w.db.block(two.a, two.b);
        await refuses(w.chci(two.a, two.hra), 'pryc', /pozdě/);

        const three = await w.pair();
        await w.chci(three.a, three.hra);
        await w.chci(three.b, three.hra);
        await w.hrat(three.a, three.hra);
        w.db.full(true);
        assert.deepEqual(await w.hrat(three.b, three.hra), over, 'plno: další hra nezačne');
        const four = await w.pair().catch(e => e);
        assert.equal(four.details, 'plno');
        w.db.full(false);
        assert.deepEqual(await w.look(three.a, three.hra), over);

        const five = await w.pair();
        await w.chci(five.a, five.hra);
        await w.chci(five.b, five.hra);
        w.db.set('zkusebni', []);
        assert.deepEqual(await w.look(five.a, five.hra), over);
        await refuses(w.chci(five.a, five.hra), 'zavreno', /není otevřená/);
        w.people(1);
    },
    'nové karty: nemíchá se a hra začne hned se stejnými balíčky': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.motor(M2);
        assert.equal((await w.look(a, hra)).michat, false);
        assert.deepEqual(await w.chci(a, hra), { ...NIC, ja: true, do: 59000, michat: false });
        await w.deck(a, 'A2', M2);
        await w.hrat(a, hra, { p_novy: true });
        const r = await w.chci(b, hra);
        assert.deepEqual(await w.inGame(r.hra, a), { stav: 'nova', balicky: ['A1', 'B1'], zacina: 1 });
        assert.equal((await w.look(a, hra)).novy, false);
        // Hra na nových kartách zase míchat jde, i když se starý engine někde dohrává
        await w.finish(r.hra, a);
        w.db.clock.t += 61000;
        for (const [uid, name] of [[a, 'A3'], [b, 'B3']]) { await w.seed(uid, true); await w.deck(uid, name, M2); }
        const fresh = await w.start(a, b, M2);
        w.db.clock.t += 5000;
        await w.finish(fresh, a);
        assert.equal((await w.look(a, fresh)).michat, true);
        // Karty vyjdou až během míchání: nečeká se do konce minuty
        const two = await w.pair();
        await w.chci(two.a, two.hra);
        await w.chci(two.b, two.hra);
        assert.equal((await w.look(two.a, two.hra)).michat, true);
        await w.deck(a, 'A4', M2);
        assert.deepEqual((await w.inGame((await w.look(two.a, two.hra)).hra, two.a)).balicky, ['A1', 'B1']);
    },
    'starší telefon bez míchání nic nezdrží': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra, {});
        const r = await w.chci(b, hra, {});
        assert.deepEqual(await w.inGame(r.hra, a), { stav: 'nova', balicky: ['A1', 'B1'], zacina: 1 }, 'dva starší telefony hrají hned');
        // Starší telefon se přestane ptát minutu po hře: do té doby hra vznikne, i když druhý ještě míchá
        const two = await w.pair();
        w.db.clock.t += 20000;
        await w.chci(two.a, two.hra, {});
        w.db.clock.t += 5000;
        assert.deepEqual((await w.chci(two.b, two.hra)).michani, { do: 30000, ja: false, on: true });
        await w.deck(two.b, 'B2');
        await w.run(34000, two.hra, [two.b]);
        assert.equal((await w.look(two.b, two.hra)).hra, null);
        w.db.clock.t += 1000;
        assert.deepEqual((await w.inGame((await w.look(two.a, two.hra)).hra, two.a)).balicky, ['A1', 'B2']);
        const three = await w.pair();
        await w.chci(three.b, three.hra);
        await w.hrat(three.b, three.hra);
        assert.ok((await w.chci(three.a, three.hra, {})).hra, 'hotový nový telefon a starší začnou hned');
    },
    'nabídka vylosovaná mezitím na jiném zařízení se vrátí': async (w) => {
        const { a, b, hra, seeds } = await w.pair();
        assert.notEqual(await w.seed(a, true), seeds[0]);
        await w.deck(a, 'jina');
        await w.chci(a, hra);
        await w.chci(b, hra);
        assert.equal(await w.seed(a), seeds[0]);
        await w.hrat(a, hra, { p_novy: true });
        const r = await w.hrat(b, hra);
        assert.deepEqual((await w.inGame(r.hra, a)).balicky, ['A1', 'B1']);
    },
    'na přijetí je 60 s od konce hry': async (w) => {
        const { a, b, hra } = await w.pair();
        await w.chci(a, hra);
        await w.run(60000, hra, [a, b]);
        assert.deepEqual(await w.look(a, hra), { ...NIC, ja: true, do: 0 });
        w.db.clock.t += 1000;
        await refuses(w.chci(b, hra), 'pryc', /pozdě/);
        assert.deepEqual(await w.hrat(a, hra), { ...NIC, ja: true, do: 0 });
        await refuses(w.hrat(b, hra), 'pryc', /pozdě/);
        assert.equal(await w.playing(a), null);
        const two = await w.pair();
        w.db.clock.t += 60000;
        await w.chci(two.a, two.hra);
        assert.equal((await w.chci(two.b, two.hra)).michani.do, 60000);
    },
    'cizí, rozehraná a neznámá hra': async (w) => {
        const { hra } = await w.pair();
        const [c] = w.people(1);
        for (const id of [hra, uuid(999999)]) for (const call of [w.chci, w.hrat, w.pryc]) await foreign(call(c, id));
        const [a, b] = w.people(2);
        w.db.friends(a, b);
        await w.deck(a, 'A1');
        await w.deck(b, 'B1');
        const running = await w.start(a, b);
        await refuses(w.chci(a, running), 'pryc', /pozdě/);
        await refuses(w.hrat(a, running), 'pryc', /pozdě/);
        assert.equal((await w.pryc(a, running)).hra, null);
        assert.equal(await w.playing(a), running, 'odejít z odvety nejde místo vzdání rozehrané hry');
    }
};

module.exports = { world, cases };
