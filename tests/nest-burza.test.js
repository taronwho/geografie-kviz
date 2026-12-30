// Hnízdo, oddíl 34 (docs/SOVICKA.md): burza (prodej tvorů ostatním hráčům) a zrušený prodej hře. Prodej hře už v nest.js není,
// starší vzpomínky „Prodáno“ (end 'sold') a odměny prodat|<id> projdou načtením i sloučením. Burza: cena z krokovačů (peříčka,
// kterýkoli předmět z Hnízda, nejvýš 6 druhů v mezích), co jde vystavit (vejce ze skladu, dospělý z lesa, ne 30 dní po příchodu), úschova až po potvrzení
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
    assert.deepEqual([Nest.MARKET_F_MAX, Nest.MARKET_F_STEP, Nest.MARKET_KINDS_MAX, Nest.MARKET_N_MAX], [1000000, 10, 6, 9999]);
    // Věc v ceně: kterýkoli předmět z Hnízda (přání hráče 7. 12. 2026), nejvýš 6 druhů
    assert.deepEqual(Nest.MARKET_ITEM_IDS, Nest.ITEM_IDS);
    for (const id of Nest.ITEM_IDS) assert.deepEqual(Nest.cleanPrice({ i: { [id]: 2 } }), { i: { [id]: 2 } }, id);
    const six = { brouci: 1, sala: 1, venecek: 1, decka: 2, vitaminy: 3, vlna: 40 };
    assert.deepEqual(Nest.cleanPrice({ f: 5, i: six }), { f: 5, i: six });
    assert.deepEqual(Nest.cleanPrice({ f: 120, i: { vetvicky: 10, mech: 0 } }), { f: 120, i: { vetvicky: 10 } });
    assert.deepEqual(Nest.cleanPrice({ i: { lekarnicka: 1 } }), { i: { lekarnicka: 1 } });
    // Bez horního limitu ceny: jen technická mez 1 000 000 peříček a 9999 kusů
    assert.deepEqual(Nest.cleanPrice({ f: 1000000, i: { vetvicky: 9995, lekarnicka: 9999 } }), { f: 1000000, i: { vetvicky: 9995, lekarnicka: 9999 } });
    for (const bad of [null, {}, { f: 0 }, { f: -10 }, { f: 1000010 }, { f: 1.5 }, { f: '10' }, { i: { nic: 1 } }, { i: { kakao: 1 } }, { i: { vetvicky: 10000 } }, { i: { lekarnicka: 10000 } },
        { i: { ...six, mech: 1 } }, { i: { brouci: 1.5 } }, { f: 10, i: [] }]) assert.equal(Nest.cleanPrice(bad), null, JSON.stringify(bad));
    const s = buyer();
    assert.equal(Nest.marketAfford(s, PRICE).ok, true);
    const short = Nest.marketAfford(s, { f: 400, i: { vetvicky: 25, mech: 5 } });
    assert.deepEqual([short.ok, short.missing], [false, { f: 100, i: { vetvicky: 5, mech: 5 } }]);
});

test('co jde vystavit: každý tvor (vejce, dospělý, i mladý v hnízdě); tvor z dárku do 30 dní a bez ceny ne', () => {
    const s = seller();
    assert.equal(Nest.canMarket(s, 'kal', DAY).ok, true);
    assert.equal(Nest.canMarket(s, 'vejce', DAY).ok, true);
    assert.equal(Nest.canMarket(s, 'tvor', DAY).ok, true, 'mladý tvor v hnízdě jde prodat');
    assert.equal(Nest.prepareMarket(s, 'tvor', DAY, PRICE).kind, 'mlady');
    assert.match(Nest.canMarket(s, 'dar', DAY).reason, /Tvora od jiného hráče jde prodat až od/);
    assert.equal(Nest.prepareMarket(s, 'kal', DAY, {}).ok, false);
    const offer = Nest.prepareMarket(s, 'drak', DAY, PRICE);
    assert.deepEqual([offer.ok, offer.kind, offer.cls, offer.special], [true, 'egg', 'legend', 'legend']);
    assert.match(offer.key, /^drak-b[a-z0-9]+$/);
    assert.equal(Nest.marketKey(s, 'drak'), offer.key, 'stejný klíč na všech zařízeních');
    for (const id of ['dar']) assert.doesNotMatch(Nest.canMarket(s, id, DAY).reason, /…|\.\.\./);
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

test('koupě: platba v bz a tvor pod pevným klíčem i se jménem od majitele (blok 68), podruhé ani po sloučení nic', () => {
    const offer = Nest.prepareMarket(seller(), 'kal', DAY, PRICE);
    const b = buyer();
    const before = Nest.balance(b);
    // Jméno, čas pojmenování a rodné jméno (rn, oddíl 41) jdou s tvorem, rozpracované přejmenování (nz) ne
    const got = Nest.marketBuy(b, row(offer, { status: 'sold', payload: { v: 1, c: { ...seller().c.kal, rn: 'Rodná', nz: { n: 'Nové', d: DAY } } } }), DAY, NOW);
    assert.equal(got.ok, true);
    const c = got.state.c[got.id];
    assert.deepEqual([got.id, c.w, c.name, c.nameAt, c.rn, c.od, c.dr, c.sp, 'nz' in c], ['kal', 'forest', 'Hůhů', 1, 'Rodná', 'Alice', DAY, 'kalous', false]);
    assert.deepEqual([Nest.nameInfo(c, DAY).born, Nest.nameInfo(c, DAY).next], ['Rodná', '']);
    // Starší nabídka bez jména: tvor přijde bez jména (pojmenuje ho nový majitel)
    const old = Nest.marketBuy(buyer(), row(offer, { status: 'sold', payload: { v: 1, c: { ...seller().c.kal, name: '', nameAt: 0 } } }), DAY, NOW);
    assert.equal(old.state.c[old.id].name, '');
    // Náhled nabídky: jméno jen u vylíhnutého tvora
    assert.equal(Nest.marketView({ v: 1, c: seller().c.kal }, 'tvor').name, 'Hůhů');
    assert.equal(Nest.marketView({ v: 1, c: { ...seller().c.vejce, name: 'Nemá' } }, 'egg').name, '');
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
    assert.deepEqual([e.cls, e.kind], ['legend', 'egg']);
    assert.equal(Nest.marketView({ v: 1, c: { ...seller().c.drak, eg: { s: 'vodni', c: 'kremova' }, sp: 'axolotl' } }).cls, 'super');
    assert.equal(Nest.marketView({ v: 2, c: {} }), null);
});

test('SQL blok 57: tabulka s RLS, funkce burzy, pomocné funkce klient volat nemůže', () => {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
    const start = sql.indexOf('-- ===== 57: Burza v Hnízdě, prodej');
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

// ----- Burza v2: dražby, karty, mladý tvor, připsání při vstupu, historie, sloučení -----
const AID = '7b2d3c4e-5f60-4a1b-8c2d-3e4f5a6b7c8d';
const KID = '9c8b7a6d-5e4f-4321-9abc-def012345678';
const at = (ms) => new Date(ms).toISOString();
const auction = (extra = {}) => ({ id: AID, kind: 'tvor', mode: 'auction', status: 'open', price: { f: 100 }, bid: 0, bids: 0, leading: false, mine: false,
    ends_at: at(NOW + 3600000), created_at: at(NOW - 1000), seller: 'Alice', payload: { v: 1, c: { ...seller().c.kal, name: '', nameAt: 0 } }, ...extra });

test('dražba: nejmenší příhoz, kdy přihodit nejde, blokovaná peříčka a jejich uvolnění, výhra zaplatí jednou', () => {
    assert.equal(Nest.minBid({ price: { f: 100 } }), 100);
    assert.equal(Nest.minBid({ price: { f: 3 } }), Nest.AUCTION_START_MIN);
    assert.equal(Nest.minBid({ price: { f: 100 }, bid: 150 }), 160, 'aspoň o 10');
    assert.equal(Nest.minBid({ price: { f: 100 }, bid: 1000 }), 1050, '5 %');
    const b = buyer();
    assert.match(Nest.canBid(b, auction({ mine: true }), 200, NOW).reason, /Do vlastní dražby/);
    assert.match(Nest.canBid(b, auction({ ends_at: at(NOW - 1) }), 200, NOW).reason, /Dražba už skončila/);
    assert.match(Nest.canBid(b, auction({ leading: true, bid: 120 }), 200, NOW).reason, /Teď vedeš/);
    assert.match(Nest.canBid(b, auction({ bid: 120 }), 125, NOW).reason, /aspoň 130 peříček/);
    assert.match(Nest.canBid(b, auction(), 5000, NOW).reason, /Na takový příhoz nemáš/);
    assert.equal(Nest.canBid(b, auction(), 200, NOW).ok, true);
    assert.equal(Nest.canBuy(b, auction({ mode: 'fixed' }), DAY).ok, true);
    // Vlastní příhoz zablokuje peříčka; snímek ze serveru (přehozeno) je uvolní, starší snímek nic nepřepíše
    const before = Nest.balance(b).feathers;
    const held = Nest.bidHold(b, auction(), 200, NOW);
    assert.deepEqual([Nest.balance(held).feathers, Nest.heldFeathers(held)], [before - 200, 200]);
    assert.equal(Nest.balance(Nest.parse(JSON.parse(JSON.stringify(held)))).feathers, before - 200, 'přežije uložení');
    assert.equal(Nest.reconcileMarket(held, { bids: [auction({ leading: true, bid: 200 })] }, DAY, NOW - 10).changed, false, 'starší snímek');
    const out = Nest.reconcileMarket(held, { bids: [auction({ leading: false, bid: 260 })] }, DAY, NOW + 10);
    assert.equal(Nest.balance(out.state).feathers, before);
    // Výhra: platba v bz (jednou), blokace zmizí, tvor přijde
    const won = Nest.reconcileMarket(held, { bought: [auction({ status: 'sold', price: { f: 200 }, leading: true })] }, DAY, NOW + 20);
    assert.deepEqual([won.won, won.bought, won.got.length], [1, 0, 1]);
    assert.equal(Nest.balance(won.state).feathers, before - 200);
    assert.equal(Nest.heldFeathers(won.state), 0);
    for (const m of [Nest.merge(won.state, held, DAY, NOW + 30), Nest.merge(held, won.state, DAY, NOW + 30)]) assert.equal(Nest.balance(m).feathers, before - 200, 'sloučení nezaplatí dvakrát');
});

test('mladý tvor: prodat jde, kupující potřebuje volné hnízdo, péče se přenese', () => {
    const s = seller();
    const offer = Nest.prepareMarket(s, 'tvor', DAY, PRICE, { mode: 'auction', days: 7 });
    assert.deepEqual([offer.ok, offer.kind, offer.mode, offer.days], [true, 'mlady', 'auction', 7]);
    const listed = Nest.marketOut(s, { id: 'tvor', key: offer.key }, DAY, NOW).state;
    assert.equal(Nest.freeHome(listed, 'nest'), 'nest', 'hnízdo se uvolnilo');
    const payload = { v: 1, c: { ...JSON.parse(JSON.stringify(s.c.tvor)), name: '', nameAt: 0, done: { hlad: DAY } } };
    const youngRow = { id: KID, kind: 'mlady', mode: 'fixed', status: 'sold', price: PRICE, payload, seller: 'Alice', created_at: at(NOW) };
    // Kupující s obsazeným hnízdem koupit nemůže
    const full = player('plny', { doma: { ...young } });
    const no = Nest.canBuy(full, { ...youngRow, status: 'open' }, DAY);
    assert.deepEqual([no.ok, no.house], [false, true]);
    assert.match(no.reason, /volné hnízdo/);
    assert.match(Nest.canBid(full, { ...youngRow, status: 'open', mode: 'auction', ends_at: at(NOW + 99999), price: { f: 50 } }, 50, NOW).reason, /volné hnízdo/);
    // S volným hnízdem: mladý přijde do hnízda a péče pokračuje
    const got = Nest.marketBuy(buyer(), youngRow, DAY, NOW);
    const c = got.state.c[got.id];
    assert.deepEqual([c.w, c.name, c.done.hlad, c.done.voda, c.grown.length], ['nest', '', DAY, ago(1), young.grown.length]);
    // Bez volného místa (koupeno z jiného zařízení) čeká u babičky
    const wait = Nest.marketBuy(full, youngRow, DAY, NOW);
    assert.equal(wait.state.c[wait.id].w, 'wait');
});

test('karty: tvor si nechá aspoň jednu, úschova schová kartu (i po sloučení), nasadí se nejvzácnější, prodej a návrat', () => {
    const s = seller();
    s.c.kal.kr = Nest.Cards.clean({ s: { les: ago(10), kronika: ago(9), folie: ago(8) } });
    s.c.kal.card = 'folie';
    s.c.vejce2 = adult({ sp: 'sycek', kr: Nest.Cards.clean({ s: { les: ago(5) } }) });
    const list = Nest.marketCardList(s);
    assert.ok(list.some(x => x.src.c === 'kal' && x.s === 'folie'));
    assert.ok(!list.some(x => x.src.c === 'vejce2'), 'poslední karta tvora v seznamu není');
    assert.match(Nest.canMarketCard(s, { c: 'vejce2', s: 'les' }, DAY).reason, /aspoň jednu kartu/);
    const offer = Nest.prepareCardMarket(s, { c: 'kal', s: 'folie' }, DAY, { f: 500 }, { mode: 'auction', days: 1 });
    assert.deepEqual([offer.ok, offer.kind, offer.cls, offer.special, offer.mode], [true, 'karta', 'karta', 'rare', 'auction']);
    assert.equal(Nest.cardKey(s, { c: 'kal', s: 'folie' }), offer.key, 'stejný klíč na všech zařízeních');
    const out = Nest.cardOut(s, { card: offer.card, key: offer.key }, DAY);
    assert.equal(out.changed, true);
    const k = out.state.c.kal;
    assert.deepEqual([Boolean(k.kr.s.folie), k.card], [false, 'kronika'], 'karta je v úschově, nasadí se nejvzácnější zbylá');
    assert.match(Nest.canMarket(out.state, 'kal', DAY).reason, /Karta tohoto tvora je na burze/);
    assert.match(Nest.canGift(out.state, 'kal', DAY).reason, /Karta tohoto tvora je na burze/);
    const saved = Nest.parse(JSON.parse(JSON.stringify(out.state)));
    assert.equal(Boolean(saved.c.kal.kr.s.folie), false, 'přežije uložení');
    for (const m of [Nest.merge(s, out.state, DAY, NOW), Nest.merge(out.state, s, DAY, NOW)]) assert.equal(Boolean(m.c.kal.kr.s.folie), false, 'sloučení kartu nevrátí');
    // Prodáno: karta zůstane pryč, cena jednou
    const row = { id: KID, kind: 'karta', key: offer.key, card: offer.card, status: 'sold', price: { f: 640 }, buyer: 'Bobík', created_at: at(NOW) };
    const before = Nest.balance(out.state).feathers;
    const sold = Nest.reconcileMarket(out.state, { mine: [row] }, DAY, NOW + 10);
    assert.deepEqual([sold.sold, Boolean(sold.state.c.kal.kr.s.folie), Nest.balance(sold.state).feathers], [1, false, before + 640]);
    assert.equal(Nest.reconcileMarket(sold.state, { mine: [row] }, DAY, NOW + 20).changed, false);
    // Stažená: karta se vrátí ke tvorovi (podruhé nic)
    const back = Nest.reconcileMarket(out.state, { mine: [{ ...row, status: 'cancelled' }] }, DAY, NOW + 10);
    assert.deepEqual([back.back, Boolean(back.state.c.kal.kr.s.folie)], [1, true]);
    assert.equal(Nest.reconcileMarket(back.state, { mine: [{ ...row, status: 'cancelled' }] }, DAY, NOW + 20).changed, false);
    assert.notEqual(Nest.cardKey(back.state, { c: 'kal', s: 'folie' }), offer.key, 'vrácená karta má nový klíč');
});

test('karta ze Sbírky karet: schová se, kupující ji dostane do sbírky s původem Z burzy', () => {
    const s = seller();
    s.sb = { 'liga|abc#1': { sp: 'kalous', s: 'kronika', d: ago(3) } };
    const parsed = Nest.parse(JSON.parse(JSON.stringify(s)));
    assert.equal(Nest.collectionList(parsed).length, 1);
    const offer = Nest.prepareCardMarket(parsed, { sb: 'liga|abc#1' }, DAY, { f: 80 });
    assert.deepEqual([offer.ok, offer.special], [true, 'rare']);
    const out = Nest.cardOut(parsed, { card: offer.card, key: offer.key }, DAY).state;
    assert.equal(Nest.collectionList(out).length, 0, 'na burze není ve sbírce vidět');
    assert.equal(Nest.collectionList(Nest.parse(JSON.parse(JSON.stringify(out)))).length, 0);
    const row = { id: KID, kind: 'karta', key: offer.key, card: offer.card, status: 'expired', price: { f: 80 }, created_at: at(NOW) };
    assert.equal(Nest.collectionList(Nest.reconcileMarket(out, { mine: [row] }, DAY, NOW).state).length, 1, 'propadlá se vrátí');
    // Kupující
    const b = buyer();
    const bought = Nest.reconcileMarket(b, { bought: [{ ...row, status: 'sold', seller: 'Alice', payload: { v: 1, k: { sp: 'kalous', s: 'kronika', c: 'seda' } } }] }, DAY, NOW);
    assert.equal(bought.bought, 1);
    const key = `burza|${KID}`;
    assert.ok(bought.state.sb[key]);
    assert.equal(Nest.sbCardData(bought.state, key).from, 'burza');
    assert.equal(Nest.balance(bought.state).feathers, Nest.balance(b).feathers - 80);
    assert.equal(Nest.reconcileMarket(bought.state, { bought: [{ ...row, status: 'sold', payload: { v: 1, k: { sp: 'kalous', s: 'kronika' } } }] }, DAY, NOW + 5).changed, false);
    // Nesmyslná karta ze serveru nic nepřidá
    assert.equal(Nest.marketBuy(b, { ...row, id: AID, status: 'sold', payload: { v: 1, k: { sp: 'nic', s: 'kronika' } } }, DAY, NOW).ok, false);
});

test('připsání bez časového limitu a historie z Hnízda', () => {
    const s = seller();
    const offer = Nest.prepareMarket(s, 'kal', DAY, PRICE);
    const listed = Nest.marketOut(s, { id: 'kal', key: offer.key }, ago(100), NOW - 100 * 86400000).state;
    // Prodej před 100 dny, který aplikace ještě nepřevzala: cena přijde i teď
    const r = Nest.reconcileMarket(listed, { mine: [row(offer, { status: 'sold', buyer: 'Bobík', created_at: at(NOW - 100 * 86400000), done_at: at(NOW - 99 * 86400000) })] }, DAY, NOW);
    assert.equal(r.sold, 1);
    assert.equal(Nest.balance(r.state).feathers, Nest.balance(listed).feathers + 120);
    const b = Nest.marketBuy(buyer(), row(offer, { id: AID, status: 'sold' }), DAY, NOW).state;
    const hist = Nest.marketHistoryLocal({ ...r.state, bz: b.bz });
    assert.deepEqual(hist.map(h => h.role).sort(), ['bought', 'sold']);
});

test('cena z jakýchkoli předmětů: kupující zaplatí jídlo, ozdobu i šálu, prodávajícímu se běžné věci nad zásobu promění v peříčka', () => {
    const price = { f: 10, i: { brouci: 12, venecek: 1, sala: 1, decka: 2 } };
    const offer = Nest.prepareMarket(seller(), 'kal', DAY, price);
    assert.deepEqual([offer.ok, offer.price], [true, price]);
    // Kupující: bez věcí koupit nejde, s věcmi se odečtou všechny (i ozdoba a šála)
    const poor = buyer();
    const can = Nest.canBuy(poor, row(offer), DAY);
    assert.deepEqual([can.ok, can.missing.i], [false, { brouci: 12, venecek: 1, sala: 1, decka: 2 }]);
    const rich = Nest.parse({ ...JSON.parse(JSON.stringify(poor)), g: { ...poor.g, 'test|veci': { d: ago(1), i: { brouci: 15, venecek: 1, sala: 1, decka: 2 } } } });
    assert.equal(Nest.canBuy(rich, row(offer), DAY).ok, true);
    const got = Nest.marketBuy(rich, row(offer, { status: 'sold', payload: { v: 1, c: { ...seller().c.kal } } }), DAY, NOW);
    assert.equal(got.ok, true);
    const left = Nest.balance(got.state).items;
    assert.deepEqual([left.brouci, left.venecek, left.sala, left.decka], [3, undefined, undefined, undefined]);
    // Prodávající: zásoba běžných věcí 85 z 90, takže z 12 brouků přijde 5 a 7 se promění v peříčka (jako každá odměna)
    const s = Nest.parse({ ...JSON.parse(JSON.stringify(seller())), g: { ...seller().g, 'test|plno': { d: ago(1), i: { zizalky: 85 } } } });
    const listed = Nest.marketOut(s, { id: 'kal', key: offer.key }, DAY, NOW).state;
    const before = Nest.balance(listed);
    const sold = Nest.marketSold(listed, row(offer, { status: 'sold', buyer: 'Bobík' }), DAY, NOW + 10);
    assert.deepEqual(sold.state.g[`burza|${MID}`], { d: DAY, f: 17, i: { brouci: 5, venecek: 1, sala: 1, decka: 2 } });
    const after = Nest.balance(sold.state);
    assert.deepEqual([after.feathers - before.feathers, Nest.commonCount(after.items), after.items.venecek, after.items.decka], [17, Nest.COMMON_CAP, 1, 2]);
});
