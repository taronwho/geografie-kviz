// Hledání náhodného soupeře (duel-hledani.js) proti databázi v paměti se stejnými odpověďmi jako schéma 102 (tests/duel-lide-pamet.js).
// Čas i síť řídí test: hledání dvou i jednoho hráče, potvrzení, odmítnutí, zavřená aplikace, výpadek, pozvánka přítele a konec hledání.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Pamet = require('./duel-lide-pamet.js');
const Hledani = require('../duel-hledani.js');

const MOTOR = 'motor-1';
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, C] = [id(1), id(2), id(3)];
const breathe = async () => { for (let i = 0; i < 8; i++) await new Promise(done => setImmediate(done)); };

const world = async () => {
    const db = Pamet.open();
    db.set('pristup', 'vsichni');
    await db.rpc('duel_motor_put', { p_otisk: MOTOR, p_kod: '' });
    [[A, 'Karel'], [B, 'Jana'], [C, 'Petra']].forEach(([uid, name]) => db.player(uid, name, {}));
    db.friends(A, C);
    let timers = [], n = 0;
    const later = (fn, ms) => { timers.push({ id: (n += 1), at: db.clock.t + Math.max(0, ms), fn }); return n; };
    const cancel = (timer) => { timers = timers.filter(t => t.id !== timer); };
    const run = async (ms, until = () => false) => {
        const end = db.clock.t + ms;
        await breathe();
        while (!until()) {
            const next = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
            if (!next) { db.clock.t = Math.max(db.clock.t, end); return; }
            cancel(next.id);
            db.clock.t = Math.max(db.clock.t, next.at);
            next.fn();
            await breathe();
        }
    };
    const deck = async (uid) => {
        const { seminko } = await db.as(uid, 'duel_offer', { p_new: true });
        await db.rpc('duel_prep_save', { p_user: uid, p_seed: seminko, p_motor: MOTOR, p_side: { deck: [] } });
    };
    const phone = (uid) => {
        const p = { uid, free: true, hidden: false, net: true, slow: 0, sent: [], stavy: [], games: [], lost: 0, decks: 0, live: MOTOR };
        const via = (name, args, go) => new Promise((resolve, reject) => {
            p.sent.push({ name, args, at: db.clock.t });
            if (!p.net) { later(() => reject(new Error('síť')), 30); return; }
            later(() => go().then(r => later(() => resolve(r), 30 + p.slow), e => later(() => reject(Object.assign(new Error(e.message), { kod: e.details || (e.code === '42501' ? 'prihlas' : 'server') })), 30)), 30);
        });
        p.search = Hledani.create({
            rpc: (name, args) => via(name, args, () => db.as(uid, name, args)), call: (body) => via(body.co, body, async () => ({ motor: p.live })), motor: MOTOR, now: () => db.clock.t, later, cancel,
            free: () => p.free, hidden: () => p.hidden, deck: async () => { p.decks += 1; await deck(uid); },
            onChange: (s) => { if (p.stavy.at(-1) !== s.stav) p.stavy.push(s.stav); }, onGame: (x) => { p.games.push(x); p.search.stop(); }, onLost: () => { p.lost += 1; }
        });
        p.s = () => p.search.state();
        p.joins = () => p.sent.filter(x => x.name === 'duel_queue_join');
        return p;
    };
    // Slib, který čeká na síť: čas běží, dokud neskončí
    const wait = async (promise, ms = 60000) => { let out, bad, done = false; promise.then(x => { done = true; out = x; }, e => { done = true; bad = e; }); await run(ms, () => done); if (bad) throw bad; assert.ok(done, 'neskončilo včas'); return out; };
    for (const uid of [A, B, C]) await deck(uid);
    return { db, run, wait, deck, phones: [phone(A), phone(B), phone(C)] };
};

test('dva hráči na obrazovce hledání: hra začne oběma sama, telefon se ptá po 3 s', async () => {
    const { db, run, phones: [a, b] } = await world();
    a.search.start();
    await run(9500);
    assert.equal(a.s().stav, 'hleda');
    assert.deepEqual(a.joins().map(x => x.args), Array(4).fill({ p_motor: MOTOR, p_waiting: false }));
    b.search.start();
    await run(4000);
    assert.equal(a.games.length, 1);
    assert.equal(b.games.length, 1);
    assert.equal(a.games[0].id, b.games[0].id);
    assert.equal(a.games[0].souper.display_name, 'Jana');
    assert.equal(db.games.get(a.games[0].id).status, 'nova');
    assert.equal(db.queue.size, 0);
    // Po nalezení už se telefon neptá
    const before = a.sent.length;
    await run(20000);
    assert.equal(a.sent.length, before);
});

test('hráč ve hře s botem dostane výzvu, druhý čeká na jeho potvrzení', async () => {
    const { run, wait, phones: [a, b] } = await world();
    a.free = false;
    a.search.start();
    await run(1000);
    assert.equal(a.joins()[0].args.p_waiting, true);
    b.search.start();
    await run(4000);
    assert.equal(a.s().stav, 'potvrdit');
    assert.equal(b.s().stav, 'ceka');
    assert.ok(a.s().konci > 0 && b.s().konci > 0);
    assert.equal(a.games.length + b.games.length, 0);
    await wait(a.search.confirm());
    await run(3000);
    assert.equal(a.games[0].id, b.games[0].id);
});

test('oba hrají s botem: hra začne, až ji potvrdí oba', async () => {
    const { run, wait, phones: [a, b] } = await world();
    a.free = b.free = false;
    a.search.start();
    b.search.start();
    await run(4000);
    assert.deepEqual([a.s().stav, b.s().stav], ['potvrdit', 'potvrdit']);
    await wait(a.search.confirm());
    assert.equal(a.s().stav, 'ceka');
    await run(5000);
    assert.equal(a.games.length, 0);
    await wait(b.search.confirm());
    await run(3000);
    assert.equal(a.games.length, 1);
    assert.equal(b.games.length, 1);
});

test('odmítnutí: hráč přestane hledat, druhý se to dozví a hledá dál', async () => {
    const { db, run, wait, phones: [a, b, c] } = await world();
    a.free = false;
    a.search.start();
    b.search.start();
    await run(4000);
    await wait(a.search.refuse());
    assert.equal(a.s().stav, 'nic');
    await run(3000);
    assert.equal(b.s().stav, 'hleda');
    assert.equal(b.s().zprava, 'nepotvrdil');
    assert.deepEqual([...db.queue.keys()], [B]);
    c.search.start();
    await run(4000);
    assert.equal(b.games[0].id, c.games[0].id);
    assert.equal(a.games.length, 0);
});

test('nepotvrzení do 20 s: hledání skončí s vysvětlením, druhý hledá dál a zpátky do fronty se samo nevrátí', async () => {
    const { db, run, phones: [a, b] } = await world();
    a.free = false;
    a.search.start();
    b.search.start();
    await run(4000);
    assert.equal(a.s().stav, 'potvrdit');
    await run(26000);
    assert.equal(a.s().stav, 'konec');
    assert.equal(a.s().kod, 'nepotvrzeno');
    assert.equal(b.s().stav, 'hleda');
    assert.deepEqual([...db.queue.keys()], [B]);
    const before = a.joins().length;
    await run(30000);
    assert.equal(a.joins().length, before);
    // Znovu hledat jde hned
    a.search.start();
    await run(4000);
    assert.equal(a.s().stav, 'potvrdit');
});

test('soupeř zavře aplikaci dřív, než první potvrdí: hledá se dál', async () => {
    const { run, wait, phones: [a, b] } = await world();
    a.free = false;
    b.free = false;
    a.search.start();
    b.search.start();
    await run(4000);
    b.net = false;
    await wait(a.search.confirm());
    assert.equal(a.s().stav, 'ceka');
    await run(25000);
    assert.equal(a.s().stav, 'hleda');
    assert.equal(a.s().zprava, 'nepotvrdil');
    a.search.seen();
    assert.equal(a.s().zprava, '');
    assert.equal(a.s().stav, 'hleda');
});

test('zrušení: hráč z fronty zmizí a odpověď na cestě ho do ní nevrátí', async () => {
    const { db, run, wait, phones: [a] } = await world();
    a.search.start();
    await run(3010);
    a.slow = 2000;
    await run(3050);
    const end = a.search.cancel();
    assert.equal(a.s().stav, 'nic');
    assert.equal(await wait(end), null);
    assert.equal(db.queue.size, 0);
    const before = a.sent.length;
    await run(30000);
    assert.equal(a.sent.length, before);
});

test('zrušení ve chvíli, kdy druhý hru právě založil: hráč se o ní dozví a může do ní', async () => {
    const { db, run, wait, phones: [a, b] } = await world();
    a.search.start();
    await run(500);
    b.search.start();
    await run(200); // hra je na serveru, telefon A o ní ještě neví
    assert.equal(a.s().stav, 'hleda');
    const late = await wait(a.search.cancel());
    assert.equal(late.id, [...db.games.keys()][0]);
    assert.equal(late.souper.display_name, 'Jana');
});

test('zrušení nalezené hry, která čeká na potvrzení: hra zmizí a druhý hledá dál', async () => {
    const { db, run, wait, phones: [a, b] } = await world();
    a.free = false;
    a.search.start();
    b.search.start();
    await run(4000);
    assert.equal(b.s().stav, 'ceka');
    await wait(b.search.cancel());
    assert.equal(db.games.size, 0);
    await run(3000);
    assert.equal(a.s().stav, 'hleda');
    assert.equal(a.s().zprava, 'odesel');
});

test('výpadek: hledání zkouší dál, řekne to a po návratu sítě pokračuje', async () => {
    const { run, phones: [a, b] } = await world();
    a.search.start();
    await run(2000);
    a.net = false;
    await run(8000);
    assert.equal(a.s().stav, 'hleda');
    assert.equal(a.s().spojeni, false);
    a.net = true;
    a.search.wake();
    await run(1000);
    assert.equal(a.s().spojeni, true);
    b.search.start();
    await run(4000);
    assert.equal(a.games.length, 1);
});

test('výpadek při potvrzení: jak to dopadlo, řekne další dotaz', async () => {
    const { run, wait, phones: [a, b] } = await world();
    a.free = false;
    a.search.start();
    b.search.start();
    await run(4000);
    a.net = false;
    await wait(a.search.confirm());
    assert.equal(a.s().stav, 'potvrdit');
    assert.equal(a.s().posila, false);
    a.net = true;
    await wait(a.search.confirm());
    await run(3000);
    assert.equal(a.games.length, 1);
    assert.equal(b.games.length, 1);
});

test('jiná aplikace: na pozadí hru musí potvrdit, po dvou minutách se telefon přestane ptát a po návratu hledá dál', async () => {
    const { db, run, phones: [a] } = await world();
    a.search.start();
    await run(1000);
    a.hidden = true;
    a.search.wake();
    await run(1000);
    assert.equal(a.joins().at(-1).args.p_waiting, true);
    await run(180000);
    const before = a.joins().length;
    await run(60000);
    assert.equal(a.joins().length, before);
    a.hidden = false;
    a.search.wake();
    await run(1000);
    assert.equal(a.joins().at(-1).args.p_waiting, false);
    assert.equal(a.s().stav, 'hleda');
    assert.equal(db.queue.size, 1);
    // Uspaný telefon: po deseti minutách už se hledání samo neobnoví
    a.hidden = true;
    db.clock.t += 700000;
    a.hidden = false;
    a.search.wake();
    await run(1000);
    assert.equal(a.s().kod, 'dlouho');
});

test('konec hledání podle serveru: plno, pauza, nová verze karet, zavřený přístup', async () => {
    for (const [kod, make] of [['plno', db => db.set('plno', true)], ['pauza', db => db.set('pauza', db.now() + 300000)], ['zavreno', db => db.set('pristup', 'dev')]]) {
        const { db, run, phones: [a] } = await world();
        make(db);
        a.search.start();
        await run(1000);
        assert.equal(a.s().stav, 'konec', kod);
        assert.equal(a.s().kod, kod);
        assert.ok(a.s().text.length > 10);
        a.search.seen();
        assert.equal(a.s().stav, 'nic');
    }
    const { db, run, phones: [a] } = await world();
    a.search.start();
    await run(60000);
    a.live = 'motor-2';
    await run(260000);
    assert.equal(a.s().kod, 'verze');
    assert.equal(a.s().text, Hledani.NEW_CARDS);
    assert.equal(db.queue.size, 0);
});

test('balíček po hodině: telefon ho nechá ověřit znovu a hledá dál', async () => {
    const { db, run, phones: [a, b] } = await world();
    a.search.start();
    await run(3605000);
    assert.equal(a.s().stav, 'hleda');
    assert.equal(a.decks, 1);
    await run(10000);
    assert.equal(db.queue.size, 1);
    assert.ok(b);
});

test('pozvánka přítele při hledání: telefon o ní ví a přijetí hledání ukončí', async () => {
    const { db, run, wait, phones: [a] } = await world();
    a.search.start();
    await run(1000);
    const { id: invite } = await db.as(C, 'duel_invite', { p_friend: A, p_motor: MOTOR });
    await run(13000);
    await db.as(C, 'duel_home', { p_motor: MOTOR });
    assert.equal(a.s().zvou[0].id, invite);
    await wait(a.search.take(() => db.as(A, 'duel_invite_answer', { p_id: invite, p_answer: 'ano', p_motor: MOTOR }), a.s().zvou[0].od));
    assert.equal(a.games.length, 1);
    assert.equal(a.games[0].souper.display_name, 'Petra');
    assert.equal(db.queue.size, 0);
    // Pozvánka, která mezitím zmizela: chyba se ukáže a hledá se dál
    const w = await world();
    const [x] = w.phones;
    x.search.start();
    await w.run(1000);
    await assert.rejects(w.wait(x.search.take(() => w.db.as(A, 'duel_invite_answer', { p_id: 'x', p_answer: 'ano', p_motor: MOTOR }), null)), /Pozvánka už neplatí/);
    await w.run(1000);
    assert.equal(x.s().stav, 'hleda');
    assert.equal(x.games.length, 0);
});

test('aplikace otevřená znovu během potvrzení: hra z minula se nabídne, a když nezačne, nehledá se dál', async () => {
    const { run, wait, phones: [a, b] } = await world();
    a.free = false;
    a.search.start();
    b.search.start();
    await run(4000);
    const hra = a.s().hra;
    a.search.stop(); // aplikace se zavřela
    a.search.start({ hra });
    await run(1000);
    assert.equal(a.s().stav, 'potvrdit');
    await wait(b.search.cancel());
    await run(3000);
    assert.equal(a.s().stav, 'nic');
    assert.equal(a.lost, 1);
    // Odmítnutá hra se podruhé nenabídne
    b.search.start();
    a.search.start();
    await run(4000);
    const next = a.s().hra;
    assert.ok(next);
    await wait(a.search.refuse());
    a.search.start({ hra: next });
    assert.equal(a.s().stav, 'nic');
});
