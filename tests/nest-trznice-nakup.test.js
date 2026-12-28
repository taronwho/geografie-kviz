// Hnízdo, oddíl 49 (docs/SOVICKA.md): nákup víc kusů naráz v Tržnici. Nest.buyItem(stav, věc, den, počet): bez počtu 1 jako dřív,
// peříčka, strop zásoby běžných věcí (COMMON_CAP) a věci, které stačí jednou (keep), se hlídají pro celý počet naráz; zápis jako
// u jednoho kusu (dev.f o cenu všech kusů, dev.b o počet). Nest.buyLimit řekne, kolik kusů jde koupit a co počet omezuje.
// Sloučení dvou zařízení a zůstatek, jak ho počítá server (nest_market_wallet: base + odměny − dev.f, věci + dev.b − dev.u),
// sedí i pro víc kusů.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-14';
const ago = (n) => Nest.addDays(DAY, -n);
const player = (f, items = {}, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'nakup', start: ago(100), offer: { n: 0, next: '' }, c: {},
    x: {}, g: { 'test|start': { d: ago(2), f, i: items } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dnakup', play: { d: '', n: 0 }, ...extra
});
const feathers = (s) => Nest.balance(s).feathers;
const count = (s, id) => Nest.balance(s).items[id] || 0;
const common = (s) => Nest.commonCount(Nest.balance(s).items);
// Zůstatek jako v nest_market_wallet (bez burzy a výměn, které tu nejsou)
const serverWallet = (s) => {
    const items = { ...s.base.i };
    let f = s.base.f;
    for (const g of Object.values(s.g)) { f += g.f || 0; for (const [id, n] of Object.entries(g.i || {})) items[id] = (items[id] || 0) + n; }
    for (const d of Object.values(s.dev)) {
        f -= d.f;
        for (const [id, n] of Object.entries(d.b)) items[id] = (items[id] || 0) + n;
        for (const [id, n] of Object.entries(d.u)) items[id] = (items[id] || 0) - n;
    }
    return { f, items: Object.fromEntries(Object.entries(items).filter(([, n]) => n > 0)) };
};

test('bez počtu se koupí jeden kus jako dřív, s počtem 3 tři kusy za trojnásobek', () => {
    const s = player(100);
    const one = Nest.buyItem(s, 'zizalky', DAY);
    assert.equal(one.ok, true, one.reason);
    assert.equal(one.n, 1);
    assert.equal(count(one.state, 'zizalky'), 1);
    assert.equal(feathers(one.state), 100 - 6);
    assert.deepEqual(one.state.dev.dnakup, { f: 6, b: { zizalky: 1 }, u: {} }, 'zápis jako dřív');
    assert.deepEqual(Nest.buyItem(s, 'zizalky', DAY, 1).state, one.state, 'počet 1 = bez počtu');
    const three = Nest.buyItem(s, 'zizalky', DAY, 3);
    assert.equal(three.ok, true, three.reason);
    assert.equal(three.n, 3);
    assert.equal(count(three.state, 'zizalky'), 3);
    assert.equal(feathers(three.state), 100 - 18);
    assert.deepEqual(three.state.dev.dnakup, { f: 18, b: { zizalky: 3 }, u: {} });
    assert.equal(count(s, 'zizalky'), 0, 'vstupní stav se nemění');
    // Další nákup se přičte ke stejnému počítadlu zařízení
    const more = Nest.buyItem(three.state, 'zizalky', DAY, 2);
    assert.deepEqual(more.state.dev.dnakup, { f: 30, b: { zizalky: 5 }, u: {} });
    // Lék do stropu nepatří: 4 čaje za 48
    const tea = Nest.buyItem(s, 'bylinkovy-caj', DAY, 4);
    assert.equal(tea.ok, true, tea.reason);
    assert.deepEqual([count(tea.state, 'bylinkovy-caj'), feathers(tea.state)], [4, 100 - 48]);
});

test('peříčka pro celý počet: na víc kusů, než na kolik mám, nekoupím nic', () => {
    const s = player(20);
    assert.equal(Nest.buyItem(s, 'zizalky', DAY, 3).ok, true, '3 × 6 = 18 z 20');
    const no = Nest.buyItem(s, 'zizalky', DAY, 4);
    assert.equal(no.ok, false);
    assert.equal(no.reason, 'Nemáš dost peříček.');
    assert.equal(no.state, s, 'nic se nezapíše');
    assert.deepEqual(Nest.buyLimit(s, 'zizalky', DAY), { max: 3, by: 'peri' });
    assert.deepEqual(Nest.buyLimit(player(5), 'zizalky', DAY), { max: 0, by: 'peri' }, 'ani na jeden kus');
});

test('strop zásoby běžných věcí pro celý počet; léky a vzácné věci bez stropu', () => {
    const s = player(500, { brouci: Nest.COMMON_CAP - 3 });
    assert.equal(common(s), 57);
    assert.deepEqual(Nest.buyLimit(s, 'zizalky', DAY), { max: 3, by: 'strop' });
    const ok = Nest.buyItem(s, 'zizalky', DAY, 3);
    assert.equal(ok.ok, true, ok.reason);
    assert.equal(common(ok.state), Nest.COMMON_CAP);
    const over = Nest.buyItem(s, 'zizalky', DAY, 4);
    assert.equal(over.ok, false);
    assert.equal(over.reason, 'V zásobě je místo už jen na 3 (57 z 60).');
    assert.equal(over.full, undefined, 'zásoba ještě není plná: bez okna Zásoba je plná');
    // Plná zásoba: full jako dřív, i pro víc kusů
    const full = Nest.buyItem(ok.state, 'zizalky', DAY, 2);
    assert.deepEqual([full.ok, full.full, full.common, full.reason], [false, true, 60, 'Zásoba je plná (60 z 60).']);
    assert.deepEqual(Nest.buyLimit(ok.state, 'zizalky', DAY), { max: 0, by: 'strop' });
    // Lék a posilovač se do stropu nepočítají
    assert.deepEqual(Nest.buyLimit(ok.state, 'bylinkovy-caj', DAY), { max: Math.floor(feathers(ok.state) / 12), by: 'peri' });
    assert.equal(Nest.buyItem(ok.state, 'vitaminy', DAY, 2).ok, true);
});

test('věc, která stačí jednou (šála, výzdoba): nejvýš 1, podruhé vůbec', () => {
    const s = player(500);
    for (const id of ['sala', 'venecek', 'lampion']) {
        assert.equal(Nest.ITEMS[id].keep, true, id);
        assert.deepEqual(Nest.buyLimit(s, id, DAY), { max: 1, by: 'jednou' }, id);
        const two = Nest.buyItem(s, id, DAY, 2);
        assert.deepEqual([two.ok, two.reason], [false, 'Tohle stačí mít jednou.'], id);
        const one = Nest.buyItem(s, id, DAY, 1);
        assert.equal(one.ok, true, id);
        assert.equal(count(one.state, id), 1, id);
        assert.deepEqual(Nest.buyLimit(one.state, id, DAY), { max: 0, by: 'jednou' }, id);
        assert.equal(Nest.buyItem(one.state, id, DAY).reason, 'Tohle už máš.', id);
    }
});

test('neplatný počet, zboží mimo sezónu a co se neprodává', () => {
    const s = player(5000);
    for (const n of [0, -1, NaN, 'x', null, Nest.BUY_MAX + 1, Infinity]) {
        const r = Nest.buyItem(s, 'bylinkovy-caj', DAY, n);
        assert.deepEqual([r.ok, r.reason], [false, 'Tolik kusů koupit nejde.'], String(n));
    }
    assert.equal(Nest.buyItem(s, 'bylinkovy-caj', DAY, 2.7).n, 2, 'zlomek kusu se zaokrouhlí dolů');
    assert.equal(Nest.buyItem(s, 'bylinkovy-caj', DAY, Nest.BUY_MAX).ok, true);
    assert.deepEqual(Nest.buyLimit(s, 'bylinkovy-caj', DAY), { max: Nest.BUY_MAX, by: 'max' });
    assert.deepEqual(Nest.buyLimit(s, 'dyne', DAY), { max: 0, by: '' }, 'dýně je jen na podzim');
    assert.equal(Nest.buyItem(s, 'dyne', DAY, 1).ok, false);
    assert.deepEqual(Nest.buyLimit(s, 'vetvicky', DAY), { max: 0, by: '' }, 'materiál se nekupuje');
    assert.deepEqual(Nest.buyLimit(s, 'nesmysl', DAY), { max: 0, by: '' });
    assert.deepEqual(Nest.buyLimit(s, 'constructor', DAY), { max: 0, by: '' });
});

test('buyLimit sedí s buyItem: nejvyšší počet projde, o kus víc ne', () => {
    const states = [player(0), player(13), player(100), player(100, { brouci: 55 }), player(40, { brouci: 58 }), player(5000, { brouci: 10 }), player(500, { sala: 1 })];
    for (const s of states) {
        for (const id of Nest.marketItems(DAY)) {
            const { max } = Nest.buyLimit(s, id, DAY);
            if (max) assert.equal(Nest.buyItem(s, id, DAY, max).ok, true, `${id}: ${max}`);
            if (max < Nest.BUY_MAX) assert.equal(Nest.buyItem(s, id, DAY, max + 1).ok, false, `${id}: ${max + 1}`);
        }
    }
});

test('sloučení dvou zařízení a zůstatek na serveru počítají každý kus jednou', () => {
    const s = player(200, { brouci: 2 });
    const a = Nest.buyItem(s, 'zizalky', DAY, 3).state;
    // Druhé zařízení (jiné me) koupí ze stejného výchozího stavu 2 kusy
    const other = Nest.parse({ ...JSON.parse(JSON.stringify(s)), me: 'djine' });
    const b = Nest.buyItem(other, 'zizalky', DAY, 2).state;
    const both = Nest.merge(a, b);
    assert.equal(count(both, 'zizalky'), 5);
    assert.equal(feathers(both), 200 - 30);
    assert.deepEqual(Nest.merge(both, a), both, 'opakované sloučení nic nepřidá');
    assert.deepEqual(Nest.merge(both, JSON.parse(JSON.stringify(both))), both);
    // Server čte uložené Hnízdo: stejný zůstatek peříček i věcí jako aplikace
    for (const st of [a, b, both]) {
        const w = serverWallet(st);
        assert.equal(w.f, feathers(st));
        assert.deepEqual(w.items, Nest.balance(st).items);
    }
    // Uložení a načtení (parse) počty zachová
    const back = Nest.parse(JSON.parse(JSON.stringify(both)));
    assert.deepEqual([count(back, 'zizalky'), feathers(back)], [5, 170]);
});
