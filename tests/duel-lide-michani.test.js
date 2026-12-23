// Karetní duel proti lidem: míchání balíčků před Odvetou v telefonu (duel-lide-michani.js, oddíl 98.26) se skutečnou logikou serveru nad
// databází v paměti. Čas i síť řídí test (tests/duel-lide-telefony.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./duel-lide-db.js');
const Lide = require('../duel-lide.js');
const Michani = require('../duel-lide-michani.js');
const Ui = require('../duel-lide-michani-ui.js');
const Vyber = require('../duel-vyber-ui.js');
const { world } = require('./duel-lide-telefony.js');

const { DAY } = L;
// Dohraná hra a oba hráči po zmáčknutí Odvety (kdo = kteří ji zmáčkli). U každého telefonu: state = Hnízdo, choice = co má na obrazovce
const ready = async (kdo = [0, 1]) => {
    const w = await world();
    const hra = await w.start();
    await w.wait(w.phones[0].game.concede());
    await w.run(4000, () => { while (w.phones[1].game.take()); return Boolean(w.phones[1].game.over); });
    w.phones.forEach(p => p.game.close());
    const mixes = [];
    for (const [i, p] of w.phones.entries()) {
        const state = i ? L.nestOf({}) : L.playerNest();
        const { seminko } = await w.db.as(p.uid, 'duel_offer', { p_new: false });
        const base = Vyber.autofill(state, DAY, { seed: seminko, pick: null, picks: [], others: [], looks: {} });
        const choice = ({ pick, picks, others, looks }) => ({ pick, picks, others, looks, hero: '' });
        const m = { hra: '', novy: null, end: '', log: [], choice: choice(base), state, lobby: p.lobby(), p };
        // Výměna jedné z ostatních karet za jinou z nabídky
        m.change = (n = 0) => { const plan = Vyber.plan(state, DAY, { ...m.choice, seed: seminko }); m.choice = choice(Vyber.exchange(plan, m.choice, plan.others[n], Vyber.spareFor(plan, plan.others[n])[0])); };
        m.make = (known = true) => {
            m.mix = Michani.create({
                id: hra, device: p.env('').device, rpc: p.rpc, verify: (x) => m.lobby.deck(x), now: () => w.db.clock.t, later: w.later, cancel: w.cancel, base: known ? choice(base) : null, choice: () => m.choice,
                onChange: () => {}, onMix: () => m.log.push('micha'), onAuto: () => m.log.push('cas'), onOld: (why) => m.log.push(`stary-${why}`), onGame: (id, used) => { m.hra = id; m.used = used; m.novy = Boolean(used) && Lide.canon(used) !== Lide.canon(choice(base)); }, onEnd: (kod) => { m.end = kod; }
            });
        };
        m.open = async (known) => { const r = await w.wait(p.rpc('duel_rematch', { p_game: hra, p_michat: true })); m.make(known); m.mix.take(r); m.mix.start(); };
        mixes.push(m);
    }
    for (const i of kdo) await mixes[i].open();
    const next = () => w.db.games.get(w.db.games.get(hra).next);
    const deck = (g, i) => g.players[i].setup.deck.map(card => card.id).sort();
    return { w, hra, mixes, next, deck, old: () => w.db.games.get(hra) };
};
const calls = (m, name) => m.p.sent.filter(x => x.co === name);

test('míchání: beze změny hraje oba se stejným balíčkem a hra začne, jak dají Hrát oba', async () => {
    const { w, mixes: [a, b], next, deck, old } = await ready();
    await w.run(2500);
    assert.deepEqual([a.mix.state().faze, b.mix.state().faze, a.log, b.log], ['micha', 'micha', ['micha'], []], 'kdo Odvetu přijal jako druhý, žádnou novinku nedostane');
    assert.ok(Math.abs(a.mix.left() - b.mix.left()) < 200, 'čas je společný');
    a.mix.ready();
    await w.run(5000);
    assert.deepEqual([a.hra, b.mix.state().souper, a.mix.state().souper], ['', true, false]);
    assert.equal(calls(a, 'balicek').length, 0, 'nezměněný balíček se znovu neověřuje');
    b.mix.ready();
    await w.run(2500);
    assert.ok(a.hra && a.hra === b.hra);
    assert.deepEqual([a.novy, b.novy, a.log, b.log], [false, false, ['micha'], []]);
    assert.deepEqual([deck(next(), 0), deck(next(), 1)], [deck(old(), 0), deck(old(), 1)]);
    const asked = a.p.sent.length;
    await w.run(30000);
    assert.equal(a.p.sent.length, asked, 'po začátku hry se telefon neptá');
});

test('míchání: změněný balíček se ověří a hraje se s ním, soupeř se o změně nedozví', async () => {
    const { w, mixes: [a, b], next, deck, old } = await ready([0]);
    // Hrát jde dát ještě dřív, než Odvetu přijme soupeř
    a.change();
    a.mix.ready();
    assert.deepEqual([a.mix.state().overuje, a.mix.state().hotovo], [true, true]);
    await w.run(3000);
    assert.deepEqual([a.mix.state().overuje, a.mix.state().faze, a.hra], [false, 'ceka', '']);
    assert.deepEqual(calls(a, 'duel_rematch_ready').map(x => x.body.p_novy), [true]);
    await b.open();
    assert.deepEqual(b.mix.state(), { ...b.mix.state(), faze: 'micha', souper: true });
    assert.ok(!JSON.stringify(b.p.sent).includes('novy'));
    await w.run(3000);
    assert.deepEqual(a.log, [], 'kdo už má hotovo, toho nic nevyrušuje');
    b.mix.ready();
    await w.run(3000);
    assert.deepEqual([a.novy, b.novy, a.log], [true, false, []]);
    assert.notDeepEqual(deck(next(), 0), deck(old(), 0));
    assert.deepEqual(deck(next(), 0).filter(id => a.choice.others.includes(id)).length, 6);
    assert.deepEqual(deck(next(), 1), deck(old(), 1));
});

test('míchání: čas doběhne a každý telefon pošle, co je na obrazovce, změněný i nezměněný balíček', async () => {
    const { w, mixes: [a, b], next, deck, old } = await ready();
    b.change();
    await w.run(56000);
    assert.deepEqual([a.log, b.log, a.mix.state().hotovo], [['micha'], [], false]);
    await w.run(1500);
    assert.deepEqual([a.log, b.log], [['micha', 'cas'], ['cas']]);
    await w.run(3000);
    assert.ok(a.hra && a.hra === b.hra);
    assert.deepEqual([a.novy, b.novy], [false, true]);
    assert.deepEqual(deck(next(), 0), deck(old(), 0));
    assert.notDeepEqual(deck(next(), 1), deck(old(), 1));
});

test('míchání: ověření se nepovede nebo se nestihne, hraje se s minulým balíčkem a hráč to ví', async () => {
    // Výpadek funkce, která balíček ověřuje
    const x = await ready();
    const [a, b] = x.mixes;
    a.change();
    a.p.net = (co) => (co === 'balicek' ? { ztrata: 'chyba' } : {});
    a.mix.ready();
    b.mix.ready();
    await x.w.run(6000);
    assert.deepEqual([a.log, a.novy, b.novy, a.hra === b.hra], [['stary-overeni'], false, false, true]);
    assert.deepEqual(x.deck(x.next(), 0), x.deck(x.old(), 0));
    // Ověření visí a čas mezitím doběhne
    const y = await ready();
    const [c, d] = y.mixes;
    c.change();
    c.p.net = (co) => (co === 'balicek' ? { ztrata: 'tam' } : {});
    d.mix.ready();
    await y.w.run(70000);
    assert.ok(c.hra && c.hra === d.hra);
    assert.deepEqual([c.log, c.novy], [['micha', 'cas', 'stary-cas'], false]);
    // Odmítnutý balíček (jiné Hnízdo v účtu)
    const z = await ready();
    const [e, f] = z.mixes;
    e.choice = { ...e.choice, pick: ['kos'] };
    e.mix.ready();
    f.mix.ready();
    await z.w.run(4000);
    assert.deepEqual([e.log, e.novy, Boolean(e.hra)], [['stary-overeni'], false, true]);
});

test('míchání: ztracené Hrát se pošle znovu a celkový výpadek hru jen zdrží', async () => {
    const { w, mixes: [a, b] } = await ready();
    let lost = 0;
    a.p.net = (co) => (co === 'duel_rematch_ready' && lost++ < 1 ? { ztrata: 'chyba' } : {});
    a.mix.ready();
    b.mix.ready();
    await w.run(5000);
    assert.equal(calls(a, 'duel_rematch_ready').length, 2);
    assert.ok(a.hra && a.hra === b.hra);
    const x = await ready();
    const [c, d] = x.mixes;
    c.p.net = () => ({ ztrata: 'chyba' });
    await x.w.run(5000);
    assert.equal(c.mix.state().spojeni, false);
    d.mix.ready();
    await x.w.run(10000);
    c.p.net = () => ({});
    c.mix.wake();
    await x.w.run(500);
    assert.deepEqual([c.mix.state().spojeni, c.mix.state().souper], [true, true]);
    c.mix.ready();
    await x.w.run(3000);
    assert.ok(c.hra && c.hra === d.hra);
});

test('míchání: soupeř odejde, nepřijme ji nebo se odmlčí, hra nevznikne', async () => {
    const { w, mixes: [a, b], next } = await ready();
    await w.run(1000);
    assert.equal(await w.wait(b.mix.leave()), null);
    await w.run(2500);
    assert.deepEqual([a.end, a.mix.state().stav, next()], ['odesel', 'konec', undefined]);
    // Nepřijal
    const x = await ready([0]);
    x.mixes[0].change();
    await x.w.run(63000);
    assert.deepEqual([x.mixes[0].end, x.mixes[0].hra, x.w.db.games.size], ['neprijal', '', 1]);
    const asked = x.mixes[0].p.sent.length;
    await x.w.run(20000);
    assert.equal(x.mixes[0].p.sent.length, asked);
    // Zavřel aplikaci: 30 s ticha
    const y = await ready();
    y.mixes[1].mix.close();
    await y.w.run(36000);
    assert.equal(y.mixes[0].end, 'odesel');
    // Kdo sám na půl minuty vypadl, dozví se jen, že Odveta skončila
    const z = await ready();
    z.mixes[0].p.net = () => ({ ztrata: 'chyba' });
    await z.w.run(36000);
    z.mixes[0].p.net = () => ({});
    await z.w.run(3000);
    assert.deepEqual([z.mixes[0].end, z.mixes[1].end], ['pryc', 'odesel']);
});

test('míchání: odejít jde i přes krátký výpadek, a když už hra vznikla, telefon se to dozví', async () => {
    const { w, mixes: [a, b] } = await ready();
    let lost = 0;
    a.p.net = (co) => (co === 'duel_rematch_leave' && lost++ < 1 ? { ztrata: 'chyba' } : {});
    assert.equal(await w.wait(a.mix.leave()), null);
    await w.run(2500);
    assert.equal(b.end, 'odesel');
    const x = await ready();
    const [c, d] = x.mixes;
    c.mix.ready();
    await x.w.run(300);
    d.mix.ready();
    await x.w.run(100);
    assert.equal(c.hra, '');
    assert.equal(await x.w.wait(c.mix.leave()), d.hra || x.next().id);
});

test('míchání: jiné zařízení minulý balíček nezná, ověří se vždycky a hraje se s tím, co je vidět', async () => {
    const { w, mixes: [a, b], next, deck, old } = await ready([1]);
    await a.open(false);
    a.mix.ready();
    b.mix.ready();
    await w.run(4000);
    assert.equal(calls(a, 'balicek').length, 1);
    assert.deepEqual([a.used, a.log], [a.choice, []]);
    assert.deepEqual(deck(next(), 0), deck(old(), 0));
});

test('míchání: na pozadí se změněný balíček ověří hned, hra pak začne s ním, i když telefon aplikaci uspí', async () => {
    const { w, mixes: [a, b], next, deck, old } = await ready();
    await w.run(48000); // déle než 30 s ticha server bere jako odchod
    a.change();
    a.mix.hide();
    await w.run(500);
    assert.deepEqual([calls(a, 'balicek').length, a.mix.state().hotovo], [1, false], 'soupeř hotovo nevidí');
    a.mix.hide();
    a.p.net = () => ({ ztrata: 'tam' }); // uspaná aplikace
    b.mix.ready();
    await w.run(19000);
    assert.ok(b.hra);
    assert.notDeepEqual(deck(next(), 0), deck(old(), 0));
    a.p.net = () => ({});
    a.mix.wake();
    await w.run(9000);
    assert.deepEqual([a.hra, calls(a, 'balicek').length], [b.hra, 1]);
    assert.ok(!a.log.includes('stary-cas'));
});

test('míchání: se kterým balíčkem se hraje, řekne telefon jen když to ví, server to může říct sám (novy)', async () => {
    // Odpověď na ověření se ztratila, server ho ale udělal. Hráč Hrát nedal a telefon uspal aplikaci
    const lost = async (tell) => {
        const x = await ready();
        const [a, b] = x.mixes;
        await x.w.run(50000);
        a.change();
        a.p.net = (co) => ({ ztrata: co === 'balicek' ? 'zpet' : 'tam' });
        a.mix.hide();
        await x.w.run(300);
        b.mix.ready();
        await x.w.run(17000);
        assert.notDeepEqual(x.deck(x.next(), 0), x.deck(x.old(), 0), 'server hraje s novým');
        a.p.net = () => ({});
        a.mix.take({ hra: x.next().id, ...(tell ? { novy: true } : {}) });
        return a;
    };
    const quiet = await lost(false);
    assert.equal(quiet.used, null);
    const sure = await lost(true);
    assert.deepEqual([sure.used, sure.log.includes('stary-cas')], [sure.choice, false]);
    // Vrácená změna: na pozadí se ověří i původní výběr, jinak by server hrál s dřív ověřeným
    const y = await ready();
    const [c, d] = y.mixes;
    await y.w.run(40000);
    const was = c.choice;
    c.change();
    c.mix.hide();
    await y.w.run(500);
    c.choice = was;
    c.mix.hide();
    await y.w.run(500);
    c.p.net = () => ({ ztrata: 'tam' });
    d.mix.ready();
    await y.w.run(26000);
    assert.deepEqual(y.deck(y.next(), 0), y.deck(y.old(), 0));
});

test('míchání: nové karty vyšly uprostřed, hraje se s minulými balíčky a hráč to ví, jen když něco změnil', async () => {
    const { w, mixes: [a, b], next, deck, old } = await ready();
    a.change();
    await w.db.rpc('duel_motor_put', { p_otisk: 'novy', p_kod: 'x' });
    await w.run(5000);
    assert.ok(a.hra && a.hra === b.hra);
    assert.deepEqual([a.novy, b.novy, a.log.includes('stary-verze'), b.log], [false, false, true, []]);
    assert.deepEqual(deck(next(), 0), deck(old(), 0));
});

test('míchání: po obnovení stránky pokračuje stejný čas a poslané Hrát platí', async () => {
    const { w, mixes: [a, b], hra } = await ready();
    await w.run(20000);
    a.mix.ready();
    await w.run(500);
    a.mix.close();
    a.make();
    a.mix.take((await w.wait(a.p.rpc('duel_pulse', { p_game: hra, p_ver: 1000000, p_device: a.p.env('').device, p_take: false }))).odveta);
    a.mix.start();
    assert.equal(a.mix.state().hotovo, true);
    assert.ok(Math.abs(a.mix.left() - b.mix.left()) < 200);
    b.mix.ready();
    await w.run(3000);
    assert.ok(a.hra && a.hra === b.hra);
    assert.deepEqual([a.used, a.log], [a.choice, ['micha']]);
    // Hrát se změněným balíčkem, jehož ověření selhalo. Po obnovení stránky telefon neví, co poslal, server to řekne sám
    const x = await ready();
    const [c, d] = x.mixes;
    const was = c.choice;
    c.change();
    c.p.net = (co) => (co === 'balicek' ? { ztrata: 'chyba' } : {});
    c.mix.ready();
    await x.w.run(8000);
    assert.deepEqual(c.log, ['stary-overeni']);
    c.mix.close();
    c.make();
    c.mix.start();
    await x.w.run(2500);
    assert.equal(c.mix.state().hotovo, true);
    d.mix.ready();
    await x.w.run(3000);
    assert.deepEqual([c.used, x.deck(x.next(), 0)], [was, x.deck(x.old(), 0)]);
});

test('míchání: starší telefon soupeře zkrátí čas, i nula hru jen urychlí', async () => {
    const { w, mixes: [a], hra } = await ready([]);
    await w.db.as(w.phones[1].uid, 'duel_rematch', { p_game: hra });
    await w.run(54000 - (w.db.clock.t - w.db.games.get(hra).ended));
    a.change();
    await a.open();
    assert.deepEqual([a.log, a.mix.state().hotovo, a.mix.left() < 2000], [['cas'], true, true]);
    await w.run(4000);
    assert.deepEqual([Boolean(a.hra), a.novy], [true, true]);
});

test('míchání: texty na obrazovce', () => {
    assert.deepEqual([60000, 41200, 10400, 10000, 7100, 0, -5].map(Ui.clock), ['1:00', '0:42', '0:11', '10', '8', '0', '0']);
    const s = { faze: 'micha', souper: false, hotovo: true, overuje: false, novy: false, stav: 'bezi', kod: '', spojeni: true };
    const title = (x, more) => Ui.waitText({ ...s, ...x }, { left: 20000, ...more }).title;
    assert.deepEqual([title({}), title({ faze: 'ceka' }), title({ overuje: true }), title({ souper: true }), title({}, { left: 0 }), title({ spojeni: false }), title({ stav: 'zacina' })],
        ['Soupeř ještě míchá', 'Čeká se na soupeře', 'Kontroluje se balíček', 'Hra začíná', 'Hra začíná', 'Spojení vypadlo', 'Hra začíná']);
    assert.equal(Ui.waitText(s, { left: 20000, note: Ui.OLD.overeni }).text, 'Nový balíček se nepodařilo ověřit. Hraješ s minulým.');
    const end = (kod, edited) => { const t = Ui.waitText({ ...s, stav: 'konec', kod }, { edited }); assert.ok(t.end); return `${t.title}. ${t.text}`; };
    assert.equal(end('odesel'), 'Soupeř odešel. Hra nezačala a nic se nezapočítalo.');
    assert.equal(end('neprijal', true), 'Soupeř Odvetu nepřijal. Upravený balíček ti zůstane na příště.');
    assert.equal(end('pryc'), 'Odveta skončila. Hra nezačala a nic se nezapočítalo.');
    const all = JSON.stringify([Ui.OLD, ...['odesel', 'neprijal', 'pryc', 'jinde'].map(end), ...[{}, { faze: 'ceka' }, { overuje: true }].map(x => Ui.waitText({ ...s, ...x }, { left: 9 }))]);
    assert.doesNotMatch(all, /[;()…]|\.\.\./);
});
