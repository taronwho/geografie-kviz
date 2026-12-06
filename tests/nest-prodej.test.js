// Hnízdo, oddíl 34 (docs/SOVICKA.md): prodej tvorů hře. Vejce ze skladu a dospělý ze Sovího lesa jdou prodat za peříčka a materiál
// na stavbu hnízd; cena podle vzácnosti a moudrosti, náhled se rovná výsledku, materiál na rozestavěnou etapu (nejvýš 15 kusů denně,
// jinak peříčka), vzpomínka „Prodáno“, pevný klíč odměny (podruhé ani po sloučení nic), poměr k vypuštění a cenám v Tržnici.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-06';
const NOW = 1765000000000;
const ago = (n) => Nest.addDays(DAY, -n);
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', ...extra });
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3, ...extra });
const young = { ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(17 - i)), name: 'Pírko', nameAt: 1, w: 'nest', at: 1 };
const player = (c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'prodej', start: ago(100), offer: { n: 0, next: '' }, c,
    x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dprodej', play: { d: '', n: 0 }, ...extra
});
const mats = (i) => Nest.MATERIALS.reduce((n, m) => n + (i[m] || 0), 0);

test('ceník: roste se vzácností, dospělý víc než vejce, prodej víc než vypuštění, vejce levněji než v Tržnici', () => {
    let prev = { egg: -1, adult: -1 };
    for (const cls of Nest.SALE_CLASSES) {
        const e = Nest.SALE_EGG[cls];
        const a = Nest.SALE_ADULT[cls];
        assert.ok(e.f > prev.egg && a.f > prev.adult, cls);
        assert.ok(a.f > e.f && a.m > e.m, `${cls}: dospělý víc než vejce`);
        prev = { egg: e.f, adult: a.f };
    }
    for (const tier of ['bezne', 'vzacne', 'super']) assert.ok(Nest.SALE_ADULT[tier].f > Nest.RELEASE_FEATHERS[tier] * 2, `${tier}: víc než vypuštění`);
    for (const tier of ['bezne', 'vzacne']) assert.ok(Nest.SALE_EGG[tier].f + Nest.SALE_EGG[tier].m * Nest.SALE_MAT_FEATHERS < Nest.EGG_PRICE[tier] / 2, `${tier}: koupit a prodat se nevyplatí`);
    // Vejce za stejná peříčka jako dřív Předat do dobrých rukou, navíc materiál
    for (const tier of ['bezne', 'vzacne', 'super']) assert.equal(Nest.SALE_EGG[tier].f, Nest.sellPrice({ eg: { s: tier === 'super' ? 'supinate' : tier === 'vzacne' ? 'ovalne-kropenate' : 'ovalne-hladke', c: 'modra' }, hatched: '' }));
});

test('co jde prodat: vejce ze skladu a dospělý z lesa; mladý tvor, tvor doma a vzpomínka ne', () => {
    const s = player({ kal: adult(), vejce: egg(), mlady: young, doma: adult({ w: 'nest' }), pryc: adult({ w: 'memory', end: 'wild' }) });
    assert.equal(Nest.canSale(s, 'kal').ok, true);
    assert.equal(Nest.canSale(s, 'vejce').ok, true);
    assert.match(Nest.canSale(s, 'mlady').reason, /až dospělý tvor ze Sovího lesa/);
    assert.match(Nest.canSale(s, 'doma').reason, /Nejdřív ho pošli do lesa/);
    assert.equal(Nest.canSale(s, 'pryc').ok, false);
    assert.equal(Nest.canSale(s, 'nikdo').ok, false);
    for (const id of ['mlady', 'doma', 'pryc']) assert.doesNotMatch(Nest.canSale(s, id).reason, /…|\.\.\.$/);
    assert.equal(Nest.sale(s, 'mlady', DAY, NOW).ok, false);
});

test('náhled = výsledek: peříčka a materiál, moudrost přidá, vzpomínka Prodáno, parťák se uvolní', () => {
    const s = player({ kal: adult({ mw: 54 }), vejce: egg() });
    s.pt = 'kal';
    const offer = Nest.saleOffer(s, 'kal', DAY);
    assert.deepEqual([offer.kind, offer.cls, offer.level], ['tvor', 'bezne', 10]);
    assert.equal(offer.f, Nest.SALE_ADULT.bezne.f + 9 * Nest.SALE_WISDOM_F);
    assert.equal(mats(offer.i), Nest.SALE_ADULT.bezne.m + 3);
    const before = Nest.balance(s);
    const r = Nest.sale(s, 'kal', DAY, NOW);
    assert.equal(r.ok, true);
    assert.equal(r.feathers, offer.f);
    assert.deepEqual(r.items, offer.i);
    const after = Nest.balance(r.state);
    assert.equal(after.feathers, before.feathers + offer.f);
    for (const m of Nest.MATERIALS) assert.equal(after.items[m] || 0, (before.items[m] || 0) + (offer.i[m] || 0));
    assert.deepEqual([r.state.c.kal.w, r.state.c.kal.end, r.state.c.kal.endDay, r.state.pt], ['memory', 'sold', DAY, '']);
    assert.ok(r.state.g['prodat|kal']);
    assert.equal(s.c.kal.w, 'forest', 'vstup se nemění');
    assert.equal(Nest.forest(r.state).includes('kal'), false);
    assert.equal(Nest.parse(JSON.parse(JSON.stringify(r.state))).c.kal.end, 'sold');
    assert.equal(Nest.sale(r.state, 'kal', DAY, NOW + 1).ok, false, 'podruhé nejde');
    // Běžné vejce: 20 peříček a 2 kusy
    const e = Nest.saleOffer(s, 'vejce', DAY);
    assert.deepEqual([e.kind, e.cls, e.f, mats(e.i)], ['egg', 'bezne', 20, 2]);
});

test('vzácnosti: super, sváteční a legendární', () => {
    const s = player({
        drak: egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek' }),
        hyl: egg({ eg: { s: 'vanocni', c: 'kremova' }, sp: 'hyl' }),
        noh: egg({ eg: { s: 'balvanove', c: 'kremova' }, sp: 'noh' }),
        hip: adult({ eg: { s: 'balvanove', c: 'kremova' }, sp: 'hipogryf' })
    });
    assert.deepEqual(['drak', 'hyl', 'noh'].map(id => Nest.saleOffer(s, id, DAY).cls), ['super', 'season', 'legend']);
    assert.deepEqual(['drak', 'hyl', 'noh'].map(id => Nest.saleOffer(s, id, DAY).f), [150, 170, 200]);
    const hip = Nest.saleOffer(s, 'hip', DAY);
    assert.deepEqual([hip.cls, hip.f, mats(hip.i)], ['legend', 250, 15]);
});

test('materiál: jde na rozestavěnou etapu, nejvýš 15 kusů denně, pak a po stavbě v peříčkách', () => {
    const s = player({ a: adult({ mw: 54 }), b: adult({ mw: 54 }), c: adult() });
    const first = Nest.saleOffer(s, 'a', DAY);
    assert.equal(first.build, true);
    // Kostra lípy potřebuje hlavně větvičky
    assert.ok((first.i.vetvicky || 0) > 0);
    for (const m of Object.keys(first.i)) assert.ok(Nest.MATERIALS.includes(m));
    let t = Nest.sale(s, 'a', DAY, NOW).state;
    const second = Nest.saleOffer(t, 'b', DAY);
    assert.deepEqual([mats(second.i), second.swapped], [7, 0]);
    t = Nest.sale(t, 'b', DAY, NOW + 1).state;
    // 14 z 15 kusů dnes: třetí prodej dá 1 kus a 3 kusy v peříčkách
    const third = Nest.saleOffer(t, 'c', DAY);
    assert.deepEqual([mats(third.i), third.swapped], [1, 3]);
    assert.equal(third.f, Nest.SALE_ADULT.bezne.f + 3 * Nest.SALE_MAT_FEATHERS);
    const tired = Nest.sale(t, 'c', DAY, NOW + 2).state;
    assert.equal(Object.entries(tired.g).filter(([k, g]) => k.startsWith('prodat|') && g.d === DAY).reduce((n, [, g]) => n + mats(g.i || {}), 0), 15);
    // Další den zase materiál
    assert.equal(mats(Nest.saleOffer(t, 'c', Nest.addDays(DAY, 1)).i), 4);
    // Hnízda postavená: materiál v peříčkách
    const built = player({ c: adult() }, { bd: { 'lipa|1': ago(9), 'lipa|2': ago(8), 'lipa|3': ago(7), 'skala|1': ago(6), 'skala|2': ago(5), 'skala|3': ago(4) } });
    const done = Nest.saleOffer(built, 'c', DAY);
    assert.deepEqual([done.build, mats(done.i), done.f], [false, 0, 70 + 4 * Nest.SALE_MAT_FEATHERS]);
});

test('sloučení dvou zařízení: prodaný tvor se nevrátí a odměna se nezdvojí', () => {
    const s = player({ kal: adult() });
    const sold = Nest.sale(s, 'kal', DAY, NOW).state;
    const moved = Nest.movePerch(s, 'kal', 3, NOW + 5000).state;
    const again = Nest.sale(s, 'kal', DAY, NOW + 9000).state;
    for (const m of [Nest.merge(sold, moved, DAY, NOW + 6000), Nest.merge(moved, sold, DAY, NOW + 6000), Nest.merge(sold, again, DAY, NOW + 9500)]) {
        assert.deepEqual([m.c.kal.w, m.c.kal.end], ['memory', 'sold']);
        assert.equal(Nest.balance(m).feathers, Nest.balance(sold).feathers);
    }
});
