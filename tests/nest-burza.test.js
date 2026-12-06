// Hnízdo, oddíl 34 (docs/SOVICKA.md): burza (prodej tvorů ostatním hráčům) a zrušený prodej hře. Prodej hře už v nest.js není,
// starší vzpomínky „Prodáno“ (end 'sold') a odměny prodat|<id> projdou načtením i sloučením. Burza: cena z krokovačů (peříčka,
// nejvýš 3 druhy věcí v mezích), co jde vystavit (vejce ze skladu, dospělý z lesa, ne 30 dní po příchodu), úschova až po potvrzení
// serveru, prodej (vzpomínka „Prodáno: kupující“, cena pod pevným klíčem), stažení a propadnutí (návrat), koupě (platba v bz
// a tvor pod pevným klíčem, bez jména od hráče), zůstatek po platbě a sloučení dvou zařízení (nic se nezdvojí).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
    x: {}, g: { 'test|start': { d: ago(2), f: 300, i: { vetvicky: 20, lekarnicka: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: `d${seed}`, play: { d: '', n: 0 }, ...extra
});
const seller = () => player('alice', { kal: adult(), vejce: egg(), tvor: young, dar: adult({ dr: ago(5), od: 'Eva' }), drak: egg({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek' }) });
const buyer = () => player('bobik', { jeho: adult({ name: 'Sýkorka', sp: 'sycek' }) });
const MID = '5a1c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10';
const PRICE = { f: 120, i: { vetvicky: 10 } };
// Nabídka tak, jak ji vrátí server (nest_market_*): obsah z Hnízda prodávajícího bez jména
const row = (offer, extra = {}) => ({ id: MID, key: offer.key, creature: offer.creature, kind: offer.kind, cls: offer.cls, price: offer.price, status: 'open', seller: 'Alice', buyer: '', created_at: new Date(NOW - 1000).toISOString(), payload: { v: 1, c: { ...JSON.parse(JSON.stringify(seller().c[offer.creature])), name: '', nameAt: 0 } }, ...extra });

test('prodej hře je zrušený: funkce zmizely, staré vzpomínky Prodáno a odměny prodat|<id> zůstávají', () => {
    for (const name of ['sale', 'saleOffer', 'canSale', 'SALE_EGG', 'SALE_ADULT']) assert.equal(Nest[name], undefined, name);
    const old = player('stary', { kal: adult({ w: 'memory', end: 'sold', endDay: ago(1), at: 9 }), vejce: egg() }, { g: { 'test|start': { d: ago(2), f: 50 }, 'prodat|kal': { d: ago(1), f: 97, i: { vetvicky: 5 } } } });
    const json = JSON.parse(JSON.stringify(old));
    const again = Nest.parse(json);
    assert.deepEqual([again.c.kal.w, again.c.kal.end], ['memory', 'sold']);
    assert.deepEqual(again.g['prodat|kal'], { d: ago(1), f: 97, i: { vetvicky: 5 } });
    assert.equal(Nest.balance(again).feathers, 50 + 97);
    // Sloučení se zařízením, kde tvor ještě žije: zůstane prodaný a odměna se nezdvojí
    const alive = player('stary', { kal: adult({ at: 5 }), vejce: egg() }, { g: { 'test|start': { d: ago(2), f: 50 } } });
    for (const m of [Nest.merge(again, alive, DAY, NOW), Nest.merge(alive, again, DAY, NOW)]) {
        assert.deepEqual([m.c.kal.w, m.c.kal.end], ['memory', 'sold']);
        assert.equal(Nest.balance(m).feathers, 50 + 97);
    }
    // Vejce ze skladu jde zase předat do dobrých rukou (jako před prodejem hře)
    assert.equal(Nest.canSell(again.c.vejce), true);
    const given = Nest.sell(again, 'vejce', DAY, NOW);
    assert.deepEqual([given.ok, given.state.c.vejce.end], [true, 'given']);
});

test('burza je za vypínačem, limity a meze ceny', () => {
    assert.equal(Nest.TRADE_ON, false);
    assert.deepEqual([Nest.MARKET_DAY_MAX, Nest.MARKET_OPEN_MAX, Nest.MARKET_BUY_DAY_MAX, Nest.MARKET_EXPIRE_DAYS], [3, 5, 5, 14]);
    assert.deepEqual([Nest.MARKET_F_MAX, Nest.MARKET_F_STEP, Nest.MARKET_KINDS_MAX], [1000, 10, 3]);
    for (const id of Nest.MARKET_GOOD_IDS) assert.ok(Nest.ITEMS[id], id);
    assert.deepEqual(Nest.cleanPrice({ f: 120, i: { vetvicky: 10, mech: 0 } }), { f: 120, i: { vetvicky: 10 } });
    assert.deepEqual(Nest.cleanPrice({ i: { lekarnicka: 1 } }), { i: { lekarnicka: 1 } });
    for (const bad of [null, {}, { f: 0 }, { f: -10 }, { f: 1010 }, { f: 1.5 }, { f: '10' }, { i: { brouci: 1 } }, { i: { vetvicky: 55 } }, { i: { lekarnicka: 6 } },
        { i: { vetvicky: 5, mech: 5, vlna: 5, vitaminy: 1 } }, { f: 10, i: [] }]) assert.equal(Nest.cleanPrice(bad), null, JSON.stringify(bad));
    const s = buyer();
    assert.equal(Nest.marketAfford(s, PRICE).ok, true);
    const short = Nest.marketAfford(s, { f: 400, i: { vetvicky: 25, mech: 5 } });
    assert.deepEqual([short.ok, short.missing], [false, { f: 100, i: { vetvicky: 5, mech: 5 } }]);
});

test('co jde vystavit: vejce ze skladu a dospělý z lesa; mladý, tvor z dárku do 30 dní a bez ceny ne', () => {
    const s = seller();
    assert.equal(Nest.canMarket(s, 'kal', DAY).ok, true);
    assert.equal(Nest.canMarket(s, 'vejce', DAY).ok, true);
    assert.match(Nest.canMarket(s, 'tvor', DAY).reason, /Prodat jde až dospělý tvor/);
    assert.match(Nest.canMarket(s, 'dar', DAY).reason, /Tvora od jiného hráče jde prodat až od/);
    assert.equal(Nest.prepareMarket(s, 'kal', DAY, {}).ok, false);
    const offer = Nest.prepareMarket(s, 'drak', DAY, PRICE);
    assert.deepEqual([offer.ok, offer.kind, offer.cls, offer.special], [true, 'egg', 'super', 'super']);
    assert.match(offer.key, /^drak-b[a-z0-9]+$/);
    assert.equal(Nest.marketKey(s, 'drak'), offer.key, 'stejný klíč na všech zařízeních');
    for (const id of ['tvor', 'dar']) assert.doesNotMatch(Nest.canMarket(s, id, DAY).reason, /…|\.\.\./);
});

test('vystavení: úschova až po potvrzení serveru (vzpomínka Na burze), parťák se uvolní, limity', () => {
    const s = seller();
    s.pt = 'kal';
    const offer = Nest.prepareMarket(s, 'kal', DAY, PRICE);
    const out = Nest.marketOut(s, { id: 'kal', key: offer.key }, DAY, NOW);
    assert.deepEqual([out.state.c.kal.w, out.state.c.kal.end, out.state.c.kal.gk, out.state.c.kal.mk, out.state.pt], ['memory', 'burza', offer.key, DAY, '']);
    assert.equal(s.c.kal.w, 'forest', 'vstup se nemění');
    assert.equal(Nest.marketOut(out.state, { id: 'kal', key: offer.key }, DAY, NOW + 1).changed, false);
    for (const can of [Nest.canMarket, Nest.canGift, Nest.canTrade]) assert.equal(can(out.state, 'kal', DAY).ok, false);
    assert.equal(Nest.parse(JSON.parse(JSON.stringify(out.state))).c.kal.end, 'burza');
    assert.equal(Nest.marketOpen(out.state), 1);
    // Tři nabídky denně, pak zítra
    let t = out.state;
    for (const id of ['vejce', 'drak']) t = Nest.marketOut(t, { id, key: Nest.marketKey(t, id) }, DAY, NOW + 2).state;
    assert.equal(Nest.marketsToday(t, DAY), 3);
    t.c.dalsi = egg();
    assert.match(Nest.canMarket(t, 'dalsi', DAY).reason, /všechny 3 nové nabídky/);
    assert.equal(Nest.canMarket(t, 'dalsi', Nest.addDays(DAY, 1)).ok, true);
});

test('prodáno: vzpomínka Prodáno: kupující, cena pod pevným klíčem, podruhé nic, i na zařízení, které o nabídce nevědělo', () => {
    const s = seller();
    const offer = Nest.prepareMarket(s, 'kal', DAY, PRICE);
    const listed = Nest.marketOut(s, { id: 'kal', key: offer.key }, DAY, NOW).state;
    const before = Nest.balance(listed);
    const r = Nest.reconcileMarket(listed, { mine: [row(offer, { status: 'sold', buyer: 'Bobík' })] }, DAY, NOW + 10);
    assert.equal(r.changed, true);
    assert.deepEqual([r.state.c.kal.w, r.state.c.kal.end, r.state.c.kal.kd], ['memory', 'sold', 'Bobík']);
    assert.ok(r.state.g[`burza|${MID}`]);
    const after = Nest.balance(r.state);
    assert.equal(after.feathers, before.feathers + 120);
    assert.equal(after.items.vetvicky, before.items.vetvicky + 10);
    assert.equal(Nest.reconcileMarket(r.state, { mine: [row(offer, { status: 'sold', buyer: 'Bobík' })] }, DAY, NOW + 20).changed, false);
    // Druhé zařízení o nabídce nevědělo (tvor tam žije): tvor odejde a cena přijde jednou
    const other = Nest.movePerch(s, 'kal', 3, NOW + 5).state;
    const r2 = Nest.reconcileMarket(other, { mine: [row(offer, { status: 'sold', buyer: 'Bobík' })] }, DAY, NOW + 30);
    assert.deepEqual([r2.state.c.kal.end, r2.state.c.kal.kd], ['sold', 'Bobík']);
    for (const m of [Nest.merge(r.state, r2.state, DAY, NOW + 40), Nest.merge(r2.state, other, DAY, NOW + 40), Nest.merge(listed, r.state, DAY, NOW + 40)]) {
        assert.equal(m.c.kal.end, 'sold');
        assert.equal(Nest.balance(m).feathers, after.feathers);
    }
});

test('stažení a propadnutí: tvor se vrátí (nový klíč), podruhé nic, otevřená nabídka dá tvora do úschovy i jinde', () => {
    const s = seller();
    const offer = Nest.prepareMarket(s, 'vejce', DAY, { f: 30 });
    const listed = Nest.marketOut(s, { id: 'vejce', key: offer.key }, DAY, NOW).state;
    // Zařízení, které o nabídce neví: srovnání ho dá do úschovy
    const there = Nest.reconcileMarket(s, { mine: [row(offer)] }, DAY, NOW + 5);
    assert.deepEqual([there.state.c.vejce.end, there.state.c.vejce.gk], ['burza', offer.key]);
    for (const status of ['cancelled', 'expired']) {
        const r = Nest.reconcileMarket(listed, { mine: [row(offer, { status })] }, DAY, NOW + 10);
        assert.deepEqual([r.state.c.vejce.w, r.state.c.vejce.end, r.state.c.vejce.tz], ['sklad', '', DAY], status);
        assert.ok(r.state.g[`burzaz|${MID}`]);
        assert.equal(Nest.reconcileMarket(r.state, { mine: [row(offer, { status })] }, DAY, NOW + 20).changed, false);
        // Sloučení se zařízením, kde tvor ještě čeká v úschově: zůstane doma
        for (const m of [Nest.merge(listed, r.state, DAY, NOW + 30), Nest.merge(r.state, listed, DAY, NOW + 30)]) assert.equal(m.c.vejce.w, 'sklad', status);
        assert.notEqual(Nest.marketKey(r.state, 'vejce'), offer.key, 'stažený tvor má nový klíč');
        // Stará otevřená nabídka (zpožděný seznam) vráceného tvora znovu neschová
        assert.equal(Nest.reconcileMarket(r.state, { mine: [row(offer, { created_at: new Date(NOW - 50000).toISOString() })] }, DAY, NOW + 40).state.c.vejce.w, 'sklad');
    }
});

test('koupě: platba v bz a tvor pod pevným klíčem, bez jména od hráče, podruhé ani po sloučení nic', () => {
    const offer = Nest.prepareMarket(seller(), 'kal', DAY, PRICE);
    const b = buyer();
    const before = Nest.balance(b);
    const got = Nest.marketBuy(b, row(offer, { status: 'sold', payload: { v: 1, c: { ...seller().c.kal } } }), DAY, NOW);
    assert.equal(got.ok, true);
    const c = got.state.c[got.id];
    assert.deepEqual([got.id, c.w, c.name, c.od, c.dr, c.sp], ['kal', 'forest', '', 'Alice', DAY, 'kalous']);
    assert.deepEqual(got.state.bz[MID], { d: DAY, f: 120, i: { vetvicky: 10 } });
    assert.ok(got.state.g[`burzak|${MID}`]);
    const after = Nest.balance(got.state);
    assert.deepEqual([after.feathers, after.items.vetvicky], [before.feathers - 120, before.items.vetvicky - 10]);
    // Podruhé (ztracená odpověď, srovnání) nic
    const again = Nest.reconcileMarket(got.state, { bought: [row(offer, { status: 'sold' })] }, DAY, NOW + 10);
    assert.equal(again.changed, false);
    // Druhé zařízení koupi zjistí ze srovnání: stejné id tvora, stejná platba; sloučení nezaplatí dvakrát
    const other = Nest.reconcileMarket(b, { bought: [row(offer, { status: 'sold' })] }, DAY, NOW + 20);
    assert.deepEqual([other.changed, other.got], [true, ['kal']]);
    for (const m of [Nest.merge(got.state, other.state, DAY, NOW + 30), Nest.merge(other.state, got.state, DAY, NOW + 30)]) {
        assert.equal(Nest.balance(m).feathers, after.feathers);
        assert.equal(Object.keys(m.c).filter(id => m.c[id].w === 'forest').length, 2);
    }
    // Platba přežije uložení do účtu; bez ní (starší zařízení ji zahodilo) ji srovnání vrátí
    const saved = Nest.parse(JSON.parse(JSON.stringify(Nest.forAccount(got.state))));
    assert.deepEqual(saved.bz, got.state.bz);
    const lost = Nest.parse({ ...JSON.parse(JSON.stringify(got.state)), bz: undefined });
    assert.equal(Nest.balance(lost).feathers, before.feathers);
    const fixed = Nest.reconcileMarket(lost, { bought: [row(offer, { status: 'sold' })] }, DAY, NOW + 40);
    assert.equal(Nest.balance(fixed.state).feathers, after.feathers);
    // Tvor z burzy 30 dní nejde dál
    assert.match(Nest.canMarket(got.state, 'kal', DAY).reason, /až od/);
    assert.equal(Nest.marketBuysToday(got.state, DAY), 1);
    // Nesmysly ze serveru nic nerozbijí
    for (const bad of [null, 7, { mine: [null, 1, { status: 'sold', id: 'x' }], bought: ['x', { id: MID, price: { f: 0 } }] }]) assert.equal(Nest.reconcileMarket(b, bad, DAY, NOW).changed, false);
    assert.equal(Nest.marketBuy(b, row(offer, { payload: { v: 1, c: { nic: 1 } } }), DAY, NOW).ok, false);
});

test('náhled nabídky: druh nebo název vejce místo jména, vzácnost', () => {
    const v = Nest.marketView({ v: 1, c: { ...seller().c.kal } });
    assert.deepEqual([v.title, v.cls, v.kind], [Nest.SPECIES.kalous.short, 'bezne', 'tvor']);
    const e = Nest.marketView({ v: 1, c: { ...seller().c.drak } });
    assert.deepEqual([e.cls, e.kind], ['super', 'egg']);
    assert.equal(Nest.marketView({ v: 2, c: {} }), null);
});

test('SQL blok 57: tabulka s RLS, funkce burzy, pomocné funkce klient volat nemůže', () => {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
    const start = sql.indexOf('-- ===== 57 (NENASAZENO): Burza v Hnízdě');
    const end = sql.indexOf('-- ===== 57: Burza v Hnízdě — KONEC BLOKU =====');
    assert.ok(start > sql.indexOf('-- ===== 56: Výměna dvou tvorů — KONEC BLOKU') && end > start);
    const block = sql.slice(start, end);
    assert.match(block, /create table if not exists public\.nest_market/);
    assert.match(block, /enable row level security/);
    assert.match(block, /for update/);
    assert.match(block, /pg_advisory_xact_lock\(hashtext\('nest_market_buy:'/);
    for (const fn of ['nest_market_offer', 'nest_market_buy', 'nest_market_cancel', 'nest_market_list', 'nest_market_mine']) assert.match(block, new RegExp(`create or replace function public\\.${fn}\\(`));
    assert.match(block, /revoke all on function public\.nest_market_num\(jsonb\), public\.nest_market_obj\(jsonb\), public\.nest_market_price\(jsonb\), public\.nest_market_wallet\(uuid\),\s+public\.nest_market_busy\(uuid, text, jsonb\), public\.nest_market_json\(public\.nest_market, uuid\), public\.nest_trade_item\(uuid, text\) from public, anon, authenticated/);
    assert.doesNotMatch(block, /^\s*(drop table|delete from|truncate)/mi);
    // Stejné meze jako v aplikaci
    assert.match(block, /> 1000 then return null/);
    assert.match(block, /'vetvicky', 'mech', 'vlna'\) then 50/);
    assert.match(block, /interval '14 days'/);
});
