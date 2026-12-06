// Hnízdo, oddíl 33 (docs/SOVICKA.md): výměny mezi hráči. Vypínač je vypnutý; co jde darovat (vejce ze skladu, dospělý z lesa),
// nabídka pro server bez péče a údajů o darech, odebrání až po potvrzení serveru (giftOut), přijetí pod pevným klíčem (giftIn: podruhé
// ani po sloučení dvou zařízení nic nepřidá), zákaz darovat dál 30 dní, denní limit, potvrzení vzácných darů, návrat nepřijatého dárku
// (giftBack) a srovnání se seznamem ze serveru (reconcileGifts).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-06';
const NOW = 1765000000000;
const ago = (n) => Nest.addDays(DAY, -n);
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', mw: 6, ...extra });
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3, ...extra });
const young = { ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(17 - i)), name: 'Pírko', nameAt: 1, w: 'nest', at: 1 };
const player = (seed, c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed, start: ago(100), offer: { n: 0, next: '' }, c,
    x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: `d${seed}`, play: { d: '', n: 0 }, ...extra
});
const sender = () => player('alice', { kal: adult(), vejce: egg(), tvor: young, drak: egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek' }) });
const receiver = () => player('bobik', { jeho: adult({ name: 'Sýkorka', sp: 'sycek' }) });
const GID = '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10';
// Dar tak, jak ho vrátí server (nest_gift_inbox): id dárku, klíč, původní id tvora, jméno a obsah
const serverRow = (offer, extra = {}) => ({ id: GID, key: offer.key, creature: offer.creature, from: 'Alice', to: 'Bobík', payload: offer.payload, status: 'sent', ...extra });

test('vypínač je vypnutý a limity mají rozumné hodnoty', () => {
    assert.equal(Nest.TRADE_ON, false);
    assert.equal(Nest.GIFT_DAY_MAX, 3);
    assert.equal(Nest.GIFT_REGIFT_DAYS, 30);
    assert.equal(Nest.GIFT_EXPIRE_DAYS, 30);
});

test('co jde darovat: vejce ze skladu a dospělý z lesa, mladý tvor ani tvor doma ne', () => {
    const s = sender();
    assert.equal(Nest.giftKind(s.c.kal), 'tvor');
    assert.equal(Nest.giftKind(s.c.vejce), 'egg');
    assert.equal(Nest.canGift(s, 'kal', DAY).ok, true);
    assert.equal(Nest.canGift(s, 'vejce', DAY).ok, true);
    const y = Nest.canGift(s, 'tvor', DAY);
    assert.equal(y.ok, false);
    assert.match(y.reason, /Mladý tvor potřebuje tvou péči/);
    const home = player('alice', { kal: adult({ w: 'nest' }) });
    assert.match(Nest.canGift(home, 'kal', DAY).reason, /Nejdřív ho pošli do lesa/);
    assert.equal(Nest.canGift(s, 'nikdo', DAY).ok, false);
    for (const r of [Nest.canGift(s, 'tvor', DAY), Nest.canGift(home, 'kal', DAY)]) assert.doesNotMatch(r.reason, /…|\.\.\.$/);
});

test('vzácné dary se potvrzují: super, sváteční a legendární', () => {
    const s = sender();
    assert.equal(Nest.giftSpecial(s.c.kal), '');
    assert.equal(Nest.giftSpecial(s.c.vejce), '');
    assert.equal(Nest.giftSpecial(s.c.drak), 'super');
    assert.equal(Nest.giftSpecial(egg({ eg: { s: 'vanocni', c: 'kremova' }, sp: 'hyl' })), 'season');
    assert.equal(Nest.giftSpecial(egg({ eg: { s: 'balvanove', c: 'kremova' }, sp: 'noh' })), 'legend');
    assert.equal(Nest.giftSpecial(adult({ sp: 'hipogryf' })), 'legend');
});

test('nabídka: pevný klíč, kopie bez péče, místa a údajů o darech; dospělému se dny růstu sečtou', () => {
    const s = sender();
    s.c.kal.done = { hlad: ago(1) };
    s.c.kal.grown = [ago(3), ago(2)];
    const offer = Nest.prepareGift(s, 'kal', DAY);
    assert.equal(offer.ok, true);
    assert.equal(offer.kind, 'tvor');
    assert.equal(offer.creature, 'kal');
    assert.match(offer.key, /^kal-[a-z0-9]+$/);
    assert.equal(offer.key, Nest.prepareGift(Nest.parse(JSON.parse(JSON.stringify(s))), 'kal', DAY).key, 'stejný klíč i po načtení');
    assert.deepEqual(offer.payload.c.done, {});
    assert.deepEqual(offer.payload.c.grown, []);
    assert.equal(offer.payload.c.gn, 72);
    assert.equal(offer.payload.c.name, 'Hůhů');
    assert.equal(offer.payload.c.mw, 6);
    assert.equal(offer.payload.v, 1);
    assert.ok(JSON.stringify(offer.payload).length < 16384);
    // Nabídka nic neodebere
    assert.equal(s.c.kal.w, 'forest');
    assert.equal(Nest.prepareGift(s, 'tvor', DAY).ok, false);
});

test('odebrání až po potvrzení serveru: vzpomínka Darováno, opakování nic nezmění, parťák se uvolní', () => {
    const s = sender();
    s.pt = 'kal';
    const offer = Nest.prepareGift(s, 'kal', DAY);
    const out = Nest.giftOut(s, { id: 'kal', key: offer.key, to: 'Bobík' }, DAY, NOW);
    assert.equal(out.ok, true);
    assert.equal(out.changed, true);
    const c = out.state.c.kal;
    assert.deepEqual([c.w, c.end, c.endDay, c.gk, c.kd], ['memory', 'gift', DAY, offer.key, 'Bobík']);
    assert.equal(out.state.pt, '');
    assert.equal(s.c.kal.w, 'forest', 'vstup se nemění');
    const again = Nest.giftOut(out.state, { id: 'kal', key: offer.key, to: 'Bobík' }, DAY, NOW + 5);
    assert.equal(again.changed, false);
    assert.equal(again.state, out.state);
    // Vzpomínka přežije parse a do Alba se počítá dál
    const parsed = Nest.parse(JSON.parse(JSON.stringify(out.state)));
    assert.equal(parsed.c.kal.end, 'gift');
    assert.equal(parsed.c.kal.kd, 'Bobík');
    assert.ok(Nest.albumKeys(parsed)['kalous|puvodni'] || Nest.albumKeys(parsed).kalous);
    assert.equal(Nest.forest(parsed).includes('kal'), false);
});

test('denní limit: po třech darech dnes další nejde', () => {
    let s = player('alice', { a: adult(), b: adult(), c: adult(), d: adult() });
    for (const id of ['a', 'b', 'c']) s = Nest.giftOut(s, { id, key: Nest.giftKey(s, id), to: 'Bobík' }, DAY, NOW).state;
    assert.equal(Nest.giftsToday(s, DAY), 3);
    const r = Nest.canGift(s, 'd', DAY);
    assert.equal(r.ok, false);
    assert.match(r.reason, /Další zítra\./);
    assert.equal(Nest.canGift(s, 'd', Nest.addDays(DAY, 1)).ok, true);
});

test('přijetí: dospělý do lesa, vejce do skladu; pevný klíč, podruhé nic; 30 dní nejde darovat dál', () => {
    const offer = Nest.prepareGift(sender(), 'kal', DAY);
    const r = receiver();
    const got = Nest.giftIn(r, serverRow(offer), DAY, NOW);
    assert.equal(got.ok, true);
    assert.equal(got.fresh, true);
    assert.equal(got.id, 'kal');
    const c = got.state.c.kal;
    assert.deepEqual([c.w, c.dr, c.od, c.name, c.mw, c.end], ['forest', DAY, 'Alice', 'Hůhů', 6, '']);
    assert.ok(Nest.isAdult(c));
    assert.ok(Nest.forest(got.state).includes('kal'));
    assert.ok(got.state.g[`vym|${GID}`]);
    const twice = Nest.giftIn(got.state, serverRow(offer), DAY, NOW + 9);
    assert.equal(twice.fresh, false);
    assert.equal(twice.state, got.state);
    const no = Nest.canGift(got.state, 'kal', Nest.addDays(DAY, 29));
    assert.equal(no.ok, false);
    assert.match(no.reason, /až od 5\. 1\./);
    assert.equal(Nest.canGift(got.state, 'kal', Nest.addDays(DAY, 30)).ok, true);
    // Vejce do skladu i nad limit a ve skladu nevychladne
    const eggOffer = Nest.prepareGift(sender(), 'vejce', DAY);
    const full = player('bobik', Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`e${i}`, egg({ got: DAY, st: DAY })])));
    const e = Nest.giftIn(full, serverRow(eggOffer, { id: 'a1b2c3d4-0000-4000-8000-000000000001' }), DAY, NOW);
    assert.equal(e.state.c.vejce.w, 'sklad');
    assert.equal(Nest.stored(e.state).length, 6);
    const later = Nest.settle(e.state, Nest.addDays(DAY, 70), NOW).state;
    assert.ok(later.c.vejce, 'darované vejce ve skladu nevychladne');
});

test('přijetí: obsah dárku je cizí vstup; neplatný dárek nic nepřidá, mladý tvor také ne', () => {
    const r = receiver();
    assert.equal(Nest.giftIn(r, { id: GID, creature: 'x', payload: { v: 1, c: { nic: 1 } } }, DAY, NOW).ok, false);
    assert.equal(Nest.giftIn(r, { id: 'zly', creature: 'x', payload: {} }, DAY, NOW).ok, false);
    const bad = { v: 1, c: { ...young, w: 'forest' } };
    assert.equal(Nest.giftIn(r, { id: GID, creature: 'mlady', payload: bad }, DAY, NOW).ok, false);
    assert.equal(Nest.giftView(bad), null);
    const view = Nest.giftView(Nest.prepareGift(sender(), 'drak', DAY).payload);
    assert.deepEqual([view.kind, view.special, view.title], ['egg', 'super', Nest.eggName({ s: 'supinate', c: 'kremova' })]);
});

test('kolize id: cizí tvor se stejným id dostane odvozené id, stejné na všech zařízeních', () => {
    const offer = Nest.prepareGift(sender(), 'kal', DAY);
    const r = player('bobik', { kal: adult({ name: 'Můj', sp: 'sycek' }) });
    const a = Nest.giftIn(r, serverRow(offer), DAY, NOW);
    const b = Nest.giftIn(r, serverRow(offer), DAY, NOW + 50);
    assert.notEqual(a.id, 'kal');
    assert.equal(a.id, b.id);
    assert.equal(a.state.c.kal.name, 'Můj');
    assert.equal(a.state.c[a.id].name, 'Hůhů');
});

test('sloučení dvou zařízení: dárek se nezdvojí a darovaný tvor se nevrátí', () => {
    const offer = Nest.prepareGift(sender(), 'kal', DAY);
    const r = receiver();
    const one = Nest.giftIn(r, serverRow(offer), DAY, NOW).state;
    const two = Nest.giftIn(r, serverRow(offer), DAY, NOW + 1000).state;
    const merged = Nest.merge(one, two, DAY, NOW + 2000);
    assert.equal(Object.keys(merged.c).filter(id => merged.c[id].name === 'Hůhů').length, 1);
    assert.equal(Object.keys(merged.g).filter(k => k.startsWith('vym|')).length, 1);
    // Odesílatel: jedno zařízení dar odeslalo, druhé mezitím tvora přestěhovalo (novější at): po sloučení je tvor pryč
    const s = sender();
    const gave = Nest.giftOut(s, { id: 'kal', key: offer.key, to: 'Bobík' }, DAY, NOW).state;
    const moved = Nest.movePerch(s, 'kal', 3, NOW + 5000).state;
    for (const m of [Nest.merge(gave, moved, DAY, NOW + 6000), Nest.merge(moved, gave, DAY, NOW + 6000)]) {
        assert.equal(m.c.kal.w, 'memory');
        assert.equal(m.c.kal.end, 'gift');
        assert.equal(m.c.kal.gk, offer.key);
    }
});

test('dárek se vrací dárci: přijetí zpět a sloučení se starou vzpomínkou', () => {
    const s = sender();
    const offer = Nest.prepareGift(s, 'kal', DAY);
    const gave = Nest.giftOut(s, { id: 'kal', key: offer.key, to: 'Bobík' }, DAY, NOW).state;
    // Bobík tvora za 40 dní daruje zpátky: vzpomínka ožije pod původním id a nic z ní se neztratí
    const day2 = Nest.addDays(DAY, 40);
    const bob = Nest.giftIn(receiver(), serverRow(offer), DAY, NOW).state;
    bob.c.kal.mw = 9;
    const back = Nest.prepareGift(bob, 'kal', day2);
    assert.equal(back.ok, true);
    assert.notEqual(back.key, offer.key);
    const home = Nest.giftIn(gave, { id: 'b0b0b0b0-1111-4222-8333-444455556666', creature: 'kal', from: 'Bobík', payload: back.payload }, day2, NOW + 9e6);
    assert.equal(home.id, 'kal');
    assert.deepEqual([home.state.c.kal.w, home.state.c.kal.end, home.state.c.kal.mw, home.state.c.kal.od], ['forest', '', 9, 'Bobík']);
    assert.equal(home.state.c.kal.gk, undefined);
    // Druhé zařízení má ještě starou vzpomínku: sloučení nechá tvora doma
    const m = Nest.merge(gave, home.state, day2, NOW + 9e6 + 1);
    assert.equal(m.c.kal.w, 'forest');
    assert.equal(m.c.kal.end, '');
});

test('nepřijatý dárek: vzít zpět (giftBack) obnoví tvora, podruhé nic; bez vzpomínky z kopie v dárku', () => {
    const s = sender();
    const offer = Nest.prepareGift(s, 'vejce', DAY);
    const gave = Nest.giftOut(s, { id: 'vejce', key: offer.key, to: 'Bobík' }, DAY, NOW).state;
    const row = serverRow(offer, { status: 'returned' });
    const back = Nest.giftBack(gave, row, DAY, NOW + 1);
    assert.equal(back.ok, true);
    assert.deepEqual([back.state.c.vejce.w, back.state.c.vejce.end], ['sklad', '']);
    assert.equal(Nest.giftBack(back.state, row, DAY, NOW + 2).fresh, false);
    // Vzpomínka chybí (jiné zařízení, nový stav): vejce se vrátí z kopie, ne jako dárek od kamaráda
    const fresh = Nest.giftBack(player('alice', {}), row, DAY, NOW + 3);
    assert.equal(fresh.state.c.vejce.w, 'sklad');
    assert.equal(fresh.state.c.vejce.dr, undefined);
});

test('srovnání se serverem: odeslaný dar zmizí i na druhém zařízení, ztracené přijetí se doplní, vrácený se vezme zpět', () => {
    const s = sender();
    const offer = Nest.prepareGift(s, 'kal', DAY);
    const other = Nest.reconcileGifts(s, { out: [serverRow(offer)] }, DAY, NOW);
    assert.equal(other.changed, true);
    assert.equal(other.state.c.kal.end, 'gift');
    assert.equal(other.state.c.kal.kd, 'Bobík');
    assert.equal(Nest.reconcileGifts(other.state, { out: [serverRow(offer)] }, DAY, NOW).changed, false);
    const got = Nest.reconcileGifts(receiver(), { got: [serverRow(offer, { status: 'claimed' })] }, DAY, NOW);
    assert.deepEqual(got.got, ['kal']);
    assert.equal(Nest.reconcileGifts(got.state, { got: [serverRow(offer, { status: 'claimed' })] }, DAY, NOW).changed, false);
    const back = Nest.reconcileGifts(other.state, { out: [serverRow(offer, { status: 'returned' })], back: [serverRow(offer, { status: 'returned' })] }, DAY, NOW);
    assert.equal(back.state.c.kal.w, 'forest');
    // Nesmysly ze serveru nic nerozbijí
    assert.equal(Nest.reconcileGifts(s, { out: [null, 5, { creature: 'nikdo' }], got: ['x'], back: [{}] }, DAY, NOW).changed, false);
    assert.equal(Nest.reconcileGifts(s, null, DAY, NOW).changed, false);
});
