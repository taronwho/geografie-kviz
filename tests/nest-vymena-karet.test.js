// Hnízdo, oddíl 33b (docs/SOVICKA.md): výměna karet mezi přáteli. Karta ze Sbírky karet (state.sb) nebo jeden styl karty tvora (c.kr).
// Úschova až po potvrzení serveru (cardOut), návrat nevyřízené nabídky (cardBack, vymkz|<id>), přijatá karta vždy do Sbírky karet
// (cardIn, vymk|<id>, původ „Z výměny“), poslední karta tvora nejde, nasazená se nahradí nejvzácnější zbylou, klíče stejné na všech
// zařízeních a sloučení dvou zařízení nic nezdvojí ani nevzkřísí. Srovnání se serverem (reconcileCardTrades).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');

const DAY = '2026-12-06';
const NOW = 1765000000000;
const ago = (n) => Nest.addDays(DAY, -n);
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
// Dospělý kalous se třemi styly karty: los v dospělosti (list), leštění (akvarel) a Duhová fólie (legendární), nasazená fólie
const adult = (extra = {}) => ({
    ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2,
    adult: ago(13), col: 'puvodni', card: 'folie',
    kr: { s: { list: ago(13), akvarel: ago(8), folie: ago(5) }, r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], l: [{ d: ago(8), s: 'akvarel', t: 'vzacna' }, { d: ago(5), s: 'folie', t: 'legendarni' }], wa: 5 },
    ...extra
});
const player = (seed, c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed, start: ago(100), offer: { n: 0, next: '' }, c,
    x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: `d${seed}`, play: { d: '', n: 0 }, ...extra
});
const SB = { 'liga|2026-10#0': { sp: 'sycek', s: 'kronika', d: ago(20) }, 'liga|2026-10#1': { sp: 'dracek', s: 'hologram', d: ago(20) } };
const alice = () => player('alice', { kal: adult(), solo: adult({ name: 'Sólo', card: 'list', kr: { s: { list: ago(13) }, r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }] } }) }, { sb: SB });
const bob = () => player('bobik', { jeho: adult({ name: 'Sýkorka', sp: 'sycek' }) });
const TID = '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10';
const TID2 = '1f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c11';
const visible = (s) => Nest.collectionList(s).map(x => x.key);

test('co jde vyměnit: karta ze sbírky a styl karty tvora, poslední karta tvora ne', () => {
    const s = alice();
    const refs = Nest.cardTradeable(s, DAY, 'trade').map(v => v.ref);
    assert.ok(refs.includes('sb:liga|2026-10#0'));
    assert.ok(refs.includes('sb:liga|2026-10#1'));
    assert.ok(refs.includes('kr:kal:folie') && refs.includes('kr:kal:list') && refs.includes('kr:kal:akvarel'));
    assert.ok(!refs.includes('kr:solo:list'), 'jediná karta tvora');
    assert.match(Nest.canCardTrade(s, 'kr:solo:list', DAY).reason, /Poslední kartu tvora/);
    assert.match(Nest.canCardTrade(s, 'kr:kal:mraz', DAY).reason, /Tuhle kartu už nemáš/);
    assert.equal(Nest.canCardTrade(s, 'nesmysl', DAY).ok, false);
    // Od nejvzácnějšího stylu
    assert.equal(Nest.cardTradeable(s, DAY)[0].t, 'legendarni');
    // Vzácná a luxusní se potvrzují
    assert.equal(Nest.tradeCardSpecial(Nest.cardRefView(s, 'kr:kal:folie')), 'rare');
    assert.equal(Nest.tradeCardSpecial(Nest.cardRefView(s, 'kr:kal:list')), '');
    assert.equal(Nest.tradeCardSpecial({ t: 'luxus' }), 'luxus');
    for (const r of [Nest.canCardTrade(s, 'kr:solo:list', DAY), Nest.canCardTrade(s, 'kr:kal:mraz', DAY)]) assert.doesNotMatch(r.reason, /…|\.\.\.$/);
});

test('klíč nabídky je stejný na všech zařízeních a po návratu karty se změní', () => {
    const s = alice();
    const a = Nest.prepareCardTrade(s, 'sb:liga|2026-10#1', DAY);
    assert.equal(a.ok, true);
    assert.match(a.key, /^[a-z0-9-]{1,60}$/);
    assert.equal(a.key, Nest.prepareCardTrade(Nest.parse(JSON.parse(JSON.stringify(s))), 'sb:liga|2026-10#1', DAY).key);
    assert.equal(a.special, 'rare');
    const out = Nest.tradeCardOut(s, { ref: a.card, key: a.key }, DAY, NOW);
    const back = Nest.cardBack(out.state, { id: TID, key: a.key, card: a.card }, DAY);
    assert.notEqual(Nest.tradeCardKey(back.state, a.card), a.key, 'nová nabídka téže karty má nový klíč');
    const k = Nest.prepareCardTrade(s, 'kr:kal:list', DAY).key;
    assert.match(k, /^[a-z0-9-]{1,60}$/);
    assert.notEqual(k, a.key);
});

test('karta ze sbírky: úschova, návrat a sloučení zařízení ji nevzkřísí ani neztratí', () => {
    const s = alice();
    const ref = 'sb:liga|2026-10#1';
    const offer = Nest.prepareCardTrade(s, ref, DAY);
    const out = Nest.tradeCardOut(s, { ref, key: offer.key }, DAY, NOW);
    assert.equal(out.changed, true);
    assert.ok(!visible(out.state).includes('liga|2026-10#1'), 'v úschově není v albu');
    assert.equal(Nest.sbCardData(out.state, 'liga|2026-10#1'), null);
    assert.equal(Nest.canCardTrade(out.state, ref, DAY).ok, false, 'podruhé nabídnout nejde');
    assert.equal(Nest.tradeCardOut(out.state, { ref, key: offer.key }, DAY, NOW).changed, false, 'opakované volání nic nezmění');
    // Druhé zařízení o nabídce neví: po sloučení je karta v úschově i tam
    const merged = Nest.merge(s, Nest.parse(JSON.parse(JSON.stringify(out.state))));
    assert.ok(!visible(merged).includes('liga|2026-10#1'));
    // Balíček se zpětně nedoplní (karta zůstane schovaná, nezdvojí se)
    assert.equal(Object.keys(merged.sb).filter(k => k === 'liga|2026-10#1').length, 1);
    // Odmítnutí: karta se vrátí, pevný klíč vymkz|<id>
    const back = Nest.cardBack(out.state, { id: TID, key: offer.key, card: ref }, DAY);
    assert.equal(back.fresh, true);
    assert.ok(visible(back.state).includes('liga|2026-10#1'));
    assert.ok(back.state.g[`vymkz|${TID}`]);
    assert.equal(Nest.cardBack(back.state, { id: TID, key: offer.key, card: ref }, DAY).fresh, false);
    // Sloučení vrácené karty se starší kopií v úschově: návrat platí
    const both = Nest.merge(Nest.parse(JSON.parse(JSON.stringify(out.state))), back.state);
    assert.ok(visible(both).includes('liga|2026-10#1'));
    const both2 = Nest.merge(back.state, Nest.parse(JSON.parse(JSON.stringify(out.state))));
    assert.ok(visible(both2).includes('liga|2026-10#1'));
});

test('karta tvora: úschova, nasazená se nahradí nejvzácnější zbylou, poslední zůstane, návrat', () => {
    const s = alice();
    const ref = 'kr:kal:folie';
    const offer = Nest.prepareCardTrade(s, ref, DAY);
    const out = Nest.tradeCardOut(s, { ref, key: offer.key }, DAY, NOW);
    const kal = out.state.c.kal;
    assert.deepEqual(Object.keys(kal.kr.s).sort(), ['akvarel', 'list']);
    assert.equal(kal.card, 'akvarel', 'nasadí se nejvzácnější zbylá');
    // Pojistka (losy) se nemění
    assert.deepEqual(Cards.pityOf(out.state.c), Cards.pityOf(s.c));
    // Další karta: zbude jediná, tu už nabídnout nejde
    const k2 = Nest.prepareCardTrade(out.state, 'kr:kal:akvarel', DAY);
    const out2 = Nest.tradeCardOut(out.state, { ref: 'kr:kal:akvarel', key: k2.key }, DAY, NOW);
    assert.equal(out2.state.c.kal.card, 'list');
    assert.match(Nest.canCardTrade(out2.state, 'kr:kal:list', DAY).reason, /Poslední kartu tvora/);
    // Uložení a načtení (parse) i sloučení se starou kopií styl nevzkřísí
    const reparsed = Nest.parse(JSON.parse(JSON.stringify(out.state)));
    assert.ok(!reparsed.c.kal.kr.s.folie);
    const merged = Nest.merge(s, reparsed);
    assert.ok(!merged.c.kal.kr.s.folie, 'stará kopie s fólií ji nevrátí');
    assert.notEqual(merged.c.kal.card, 'folie');
    // Vrácení z úschovy: styl je zpět
    const back = Nest.cardBack(out.state, { id: TID, key: offer.key, card: ref }, DAY);
    assert.ok(back.state.c.kal.kr.s.folie);
    const m2 = Nest.merge(Nest.parse(JSON.parse(JSON.stringify(out.state))), back.state);
    assert.ok(m2.c.kal.kr.s.folie, 'návrat platí i po sloučení');
    // Pozdější leštění do téhož stylu ho vrátí (karta ho získala znovu)
    const relearn = JSON.parse(JSON.stringify(out.state.c.kal.kr));
    relearn.l.push({ d: Nest.addDays(DAY, 9), s: 'folie', t: 'legendarni' });
    assert.ok(Cards.clean(relearn).s.folie);
});

test('přijatá karta jde do Sbírky karet s původem „Z výměny“, podruhé nic nepřidá', () => {
    const b = bob();
    const payload = { v: 1, sp: 'kalous', s: 'folie', o: { e: 'm' } };
    const got = Nest.cardIn(b, { id: TID, from: 'Alice', payload }, DAY);
    assert.equal(got.fresh, true);
    const key = `vymk|${TID}#0`;
    assert.equal(got.key, key);
    assert.deepEqual(got.state.sb[key], { sp: 'kalous', s: 'folie', d: DAY, z: 1, od: 'Alice', o: { e: 'm' } });
    assert.ok(got.state.g[`vymk|${TID}`]);
    assert.ok(got.state.ka.folie, 'styl je objevený v Albu stylů');
    const data = Nest.sbCardData(got.state, key);
    assert.equal(data.egg, 'Z výměny');
    assert.equal(data.trade, true);
    assert.deepEqual(data.pose, { e: 'm' });
    assert.equal(Nest.cardIn(got.state, { id: TID, from: 'Alice', payload }, DAY).fresh, false);
    // Dvě zařízení přijmou tutéž výměnu: po sloučení jedna karta
    const other = Nest.cardIn(bob(), { id: TID, from: 'Alice', payload }, DAY);
    const merged = Nest.merge(got.state, other.state);
    assert.equal(Object.keys(merged.sb).filter(k => k.startsWith('vymk|')).length, 1);
    // Karta z výměny 30 dní nejde dál
    assert.match(Nest.canCardTrade(got.state, `sb:${key}`, DAY).reason, /Kartu z výměny jde vyměnit až od/);
    assert.equal(Nest.canCardTrade(got.state, `sb:${key}`, Nest.addDays(DAY, 30)).ok, true);
    // Neplatný obsah se nepřijme; barva, kterou druh mít nemůže, se zahodí
    assert.equal(Nest.cardIn(b, { id: TID2, payload: { v: 1, sp: 'nikdo', s: 'folie' } }, DAY).ok, false);
    assert.equal(Nest.cardIn(b, { id: TID2, payload: { v: 1, sp: 'kalous', s: 'mechove' } }, DAY).ok, false, 'vaječný styl ne');
    const odd = Nest.cardIn(b, { id: TID2, payload: { v: 1, sp: 'sycek', s: 'list', c: 'pulnocni' } }, DAY);
    assert.equal(odd.state.sb[`vymk|${TID2}#0`].c, undefined);
    const fine = Nest.cardIn(b, { id: TID2, payload: { v: 1, sp: 'dracek', s: 'list', c: 'pulnocni' } }, DAY);
    assert.equal(fine.state.sb[`vymk|${TID2}#0`].c, 'pulnocni');
});

test('denní limit nabídek karet; karta dávaná při přijetí se nepočítá', () => {
    let s = alice();
    for (const ref of ['sb:liga|2026-10#0', 'sb:liga|2026-10#1', 'kr:kal:list']) {
        const o = Nest.prepareCardTrade(s, ref, DAY);
        assert.equal(o.ok, true, ref);
        s = Nest.tradeCardOut(s, { ref, key: o.key }, DAY, NOW).state;
    }
    assert.equal(Nest.cardTradesToday(s, DAY), 3);
    assert.match(Nest.canCardTrade(s, 'kr:kal:folie', DAY).reason, /všechny 3 výměny karet/);
    assert.equal(Nest.tradeCardCheck(s, 'kr:kal:folie', DAY, 'accept'), '');
    let t = alice();
    t = Nest.tradeCardOut(t, { ref: 'kr:kal:list', key: 'kal-list-x', accept: true }, DAY, NOW).state;
    assert.equal(Nest.cardTradesToday(t, DAY), 0);
});

test('srovnání se serverem: úschova, karta od kamaráda, návrat a přijaté výměny; podruhé nic', () => {
    const s = alice();
    const o1 = Nest.prepareCardTrade(s, 'sb:liga|2026-10#0', DAY);
    const o2 = Nest.prepareCardTrade(s, 'kr:kal:folie', DAY);
    const o3 = Nest.prepareCardTrade(s, 'kr:kal:list', DAY);
    const row = (id, extra) => ({ id, created_at: `${DAY}T10:00:00Z`, from: 'Alice', to: 'Bobík', ...extra });
    const data = {
        out: [
            row(TID, { key: o1.key, card: o1.card, status: 'offered' }),
            row(TID2, { key: o2.key, card: o2.card, status: 'accepted', back_key: 'x-k1', back_card: 'kr:jeho:list', back_payload: { v: 1, sp: 'sycek', s: 'mraz' } }),
            row('2f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c12', { key: o3.key, card: o3.card, status: 'expired' })
        ],
        acc: [row('3f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c13', { from: 'Cyril', key: 'c-k', card: 'sb:x', payload: { v: 1, sp: 'dracek', s: 'kronika' }, status: 'accepted', back_key: 'liga-k9', back_card: 'sb:liga|2026-10#1', done_at: `${DAY}T12:00:00Z` })]
    };
    const r = Nest.reconcileCardTrades(s, data, DAY, NOW);
    assert.equal(r.changed, true);
    assert.equal(r.got.length, 2);
    const v = visible(r.state);
    assert.ok(!v.includes('liga|2026-10#0'), 'nabídnutá je v úschově');
    assert.ok(!v.includes('liga|2026-10#1'), 'karta, kterou jsem dal při přijetí, je pryč');
    assert.ok(!r.state.c.kal.kr.s.folie, 'vyměněná karta tvora je pryč');
    assert.ok(r.state.c.kal.kr.s.list, 'propadlá nabídka se vrátila');
    assert.ok(r.state.sb[`vymk|${TID2}#0`] && r.state.sb[`vymk|${TID2}#0`].od === 'Bobík');
    assert.ok(r.state.sb['vymk|3f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c13#0'].od === 'Cyril');
    const again = Nest.reconcileCardTrades(r.state, data, DAY, NOW);
    assert.equal(again.changed, false);
});

test('karta na burze nejde do výměny a karta ve výměně nejde na burzu (úschovy se navzájem vidí)', () => {
    const s = alice();
    // Na burze: karta ze sbírky (state.sbb) i styl karty tvora (c.kr.b)
    const m1 = Nest.prepareCardMarket(s, { sb: 'liga|2026-10#0' }, DAY, { f: 50 });
    let st = Nest.cardOut(s, { card: m1.card, key: m1.key }, DAY).state;
    const m2 = Nest.prepareCardMarket(st, { c: 'kal', s: 'akvarel' }, DAY, { f: 50 });
    st = Nest.cardOut(st, { card: m2.card, key: m2.key }, DAY).state;
    assert.equal(Nest.sbOnMarket(st, 'liga|2026-10#0'), true);
    assert.equal(Nest.styleOnMarket(st.c.kal, 'akvarel'), true);
    assert.match(Nest.canCardTrade(st, 'sb:liga|2026-10#0', DAY).reason, /na burze/);
    assert.match(Nest.canCardTrade(st, 'kr:kal:akvarel', DAY).reason, /na burze/);
    const refs = Nest.cardTradeable(st, DAY, 'trade').map(v => v.ref);
    assert.ok(!refs.includes('sb:liga|2026-10#0') && !refs.includes('kr:kal:akvarel'), 'karty na burze se k výměně nenabídnou');
    assert.ok(refs.includes('sb:liga|2026-10#1') && refs.includes('kr:kal:folie'));
    // Ve výměně: karta ze sbírky (state.kx) i styl karty tvora (c.kr.g)
    const t1 = Nest.prepareCardTrade(st, 'sb:liga|2026-10#1', DAY);
    st = Nest.tradeCardOut(st, { ref: t1.card, key: t1.key }, DAY, NOW).state;
    const t2 = Nest.prepareCardTrade(st, 'kr:kal:folie', DAY);
    st = Nest.tradeCardOut(st, { ref: t2.card, key: t2.key }, DAY, NOW).state;
    assert.equal(Nest.sbInTrade(st, 'liga|2026-10#1'), true);
    assert.equal(Nest.styleInTrade(st.c.kal, 'folie'), true);
    assert.match(Nest.canMarketCard(st, { sb: 'liga|2026-10#1' }, DAY).reason, /ve výměně/);
    assert.match(Nest.canMarketCard(st, { c: 'kal', s: 'folie' }, DAY).reason, /ve výměně/);
    const sell = Nest.marketCardList(st);
    assert.ok(!sell.some(x => x.src.sb === 'liga|2026-10#1') && !sell.some(x => x.src.c === 'kal' && x.s === 'folie'), 'karty ve výměně se na burzu nenabídnou');
    // Obě úschovy schovají kartu ze sbírky i po sloučení a uložení
    const saved = Nest.parse(JSON.parse(JSON.stringify(Nest.merge(st, s))));
    assert.deepEqual(visible(saved), []);
    for (const sb of ['liga|2026-10#0', 'liga|2026-10#1']) assert.equal(Nest.sbHidden(saved, sb), true, sb);
    assert.deepEqual(Object.keys(saved.c.kal.kr.s), ['list'], 'tvor má jen kartu, která není v žádné úschově');
    // Návrat z výměny kartu pro burzu uvolní, stažení z burzy pro výměnu
    const back = Nest.cardBack(st, { id: TID, key: t1.key, card: t1.card }, DAY).state;
    assert.equal(Nest.canMarketCard(back, { sb: 'liga|2026-10#1' }, DAY).reason, Nest.marketLimits(back, DAY));
    const row = { id: TID2, kind: 'karta', key: m1.key, card: m1.card, status: 'cancelled', price: { f: 50 }, created_at: new Date(NOW).toISOString() };
    const unlisted = Nest.reconcileMarket(st, { mine: [row] }, DAY, NOW + 10).state;
    assert.equal(Nest.sbOnMarket(unlisted, 'liga|2026-10#0'), false);
    assert.equal(Nest.canCardTrade(unlisted, 'sb:liga|2026-10#0', DAY).ok, true);
});
