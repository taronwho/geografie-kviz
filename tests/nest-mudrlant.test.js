// Hnízdo, oddíl 34b (docs/sovicka/34b-mudrlant.md): dárek od Mudrlanta v aplikaci. Náhled a přijetí řádku ze schránky (mladý tvor
// a karta jen od Mudrlanta, karta pod klíčem burza|<id> s odměnou vym|<id>, podruhé nic nepřidá), srovnání se seznamem got,
// skládačka obsahu pro vývojářský formulář (mudrlantBuild) a obsah ze zkušebního Hnízda bez údajů o péči (mudrlantItems, mudrlantItem).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-07';
const NOW = 1765100000000;
const ago = (n) => Nest.addDays(DAY, -n);
const GID = '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10';
const GID2 = '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c11';
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const player = (c = {}, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'mudr', start: ago(100), offer: { n: 0, next: '' }, c,
    x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dmudr', play: { d: '', n: 0 }, ...extra
});
const system = (kind, payload, extra = {}) => ({ id: GID, key: '', creature: 'mudrlant-0123456789ab', from: 'Mudrlant', to: 'Bobík', system: true, note: 'Pro tebe', kind, payload, status: 'sent', ...extra });

test('náhled řádku ze schránky: mladý tvor a karta jen od Mudrlanta', () => {
    const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'sycek', phase: 2, name: 'Pírko' }, DAY);
    const view = Nest.giftRowView(system('mlady', young.payload, { young: true }));
    assert.deepEqual([view.kind, view.title, view.c.sp], ['mlady', 'Pírko', 'sycek']);
    assert.equal(Nest.giftRowView({ ...system('mlady', young.payload, { young: true }), system: false }), null, 'mladý od přítele neplatí');
    const card = Nest.mudrlantBuild({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni', pose: { e: 'm' } }, DAY);
    const cv = Nest.giftRowView(system('karta', card.payload));
    assert.deepEqual([cv.kind, cv.card, cv.tier, cv.title], ['karta', { sp: 'kalous', s: 'zlato', c: 'mesicni', o: { e: 'm' } }, 'luxus', 'Kalous']);
    assert.equal(Nest.giftRowView({ ...system('karta', card.payload), system: undefined }), null, 'karta od přítele neplatí');
    const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }, DAY);
    assert.equal(Nest.giftRowView(system('egg', egg.payload)).kind, 'egg');
    assert.equal(Nest.giftRowView({ payload: egg.payload, from: 'Alice' }).kind, 'egg', 'dárek od přítele jako dřív');
    assert.equal(Nest.giftRowView(null), null);
    assert.equal(Nest.giftRowView(system('karta', { v: 1, k: { sp: 'nikdo', s: 'zlato' } })), null);
});

test('karta od Mudrlanta do Sbírky karet pod klíčem burza|<id>, podruhé nic nepřidá', () => {
    const card = Nest.mudrlantBuild({ kind: 'karta', sp: 'kalous', card: 'zlato', col: 'mesicni' }, DAY);
    const r = Nest.giftRowIn(player(), system('karta', card.payload, { id: GID.toUpperCase() }), DAY, NOW);
    assert.deepEqual([r.ok, r.fresh, r.key], [true, true, `burza|${GID}`]);
    assert.deepEqual(r.state.sb[`burza|${GID}`], { sp: 'kalous', s: 'zlato', c: 'mesicni', d: DAY });
    assert.equal(r.state.ka.zlato, DAY, 'styl v albu');
    assert.ok(r.state.g[`vym|${GID}`], 'pevný klíč odměny');
    const again = Nest.giftRowIn(r.state, system('karta', card.payload), DAY, NOW);
    assert.deepEqual([again.ok, again.fresh, again.state], [true, false, r.state]);
    // Po uložení a načtení zůstane (SB_KEY přijme burza|<uuid>)
    const back = Nest.parse(JSON.parse(JSON.stringify(r.state)));
    assert.deepEqual(back.sb[`burza|${GID}`], { sp: 'kalous', s: 'zlato', c: 'mesicni', d: DAY });
    assert.equal(Nest.giftRowIn(player(), system('karta', card.payload, { id: 'neni-uuid' }), DAY).ok, false);
    assert.equal(Nest.giftRowIn(player(), system('karta', { v: 1, k: { sp: 'kalous', s: 'nic' } }), DAY).ok, false);
    assert.equal(Nest.giftRowIn(player(), { ...system('karta', card.payload), system: false }, DAY).ok, false, 'kartu posílá jen Mudrlant');
    assert.equal(Nest.giftRowIn(player(), null, DAY).ok, false);
});

test('mladý tvor od Mudrlanta do volného hnízda, od přítele ne; vejce a dospělý jako dřív', () => {
    const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'sycek', phase: 3 }, DAY);
    const r = Nest.giftRowIn(player(), system('mlady', young.payload, { young: true }), DAY, NOW);
    assert.ok(r.ok, r.reason);
    const c = r.state.c[r.id];
    assert.deepEqual([r.id, c.sp, c.od, Nest.isAdult(c), Boolean(c.hatched)], ['mudrlant-0123456789ab', 'sycek', 'Mudrlant', false, true]);
    assert.notEqual(c.w, 'forest');
    assert.equal(Nest.giftRowIn(player(), { ...system('mlady', young.payload), young: true, system: false }, DAY, NOW).ok, false, 'mladý od přítele neplatí');
    assert.equal(Nest.giftRowIn(player(), system('mlady', young.payload), DAY, NOW).ok, false, 'bez young jen dospělý');
    const adult = Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: Nest.colorsFor('kalous').at(-1), name: 'Hůhů' }, DAY);
    const a = Nest.giftRowIn(player(), system('tvor', adult.payload, { id: GID2 }), DAY, NOW);
    assert.deepEqual([a.state.c[a.id].w, a.state.c[a.id].col, a.state.c[a.id].name], ['forest', Nest.colorsFor('kalous').at(-1), 'Hůhů']);
    const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'perite', ec: 'zlata' }, DAY);
    const e = Nest.giftRowIn(player(), system('egg', egg.payload), DAY, NOW);
    assert.deepEqual([e.state.c[e.id].w, e.state.c[e.id].sp, e.state.c[e.id].eg], ['sklad', 'hipogryf', { s: 'perite', c: 'zlata' }]);
});

test('srovnání se seznamem got: karta i mladý tvor z druhého zařízení', () => {
    const card = Nest.mudrlantBuild({ kind: 'karta', sp: 'sycek', card: 'list' }, DAY);
    const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'kalous', phase: 1 }, DAY);
    const got = [system('karta', card.payload, { status: 'claimed' }), system('mlady', young.payload, { id: GID2, young: true, status: 'claimed' })];
    const r = Nest.reconcileGifts(player(), { got }, DAY, NOW);
    assert.equal(r.changed, true);
    assert.deepEqual(r.got, ['mudrlant-0123456789ab'], 'v got jen tvor (karta nemá id)');
    assert.deepEqual(r.state.sb[`burza|${GID}`], { sp: 'sycek', s: 'list', d: DAY });
    assert.equal(r.state.c['mudrlant-0123456789ab'].sp, 'kalous');
    assert.equal(Nest.reconcileGifts(r.state, { got }, DAY, NOW).changed, false, 'podruhé nic');
});

test('skládačka obsahu: vejce, dospělý, mladý a karta tak, aby prošly kontrolou', () => {
    const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra', sp: 'kalous' }, DAY);
    assert.deepEqual(egg, { kind: 'egg', payload: { v: 1, c: { eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'kalous', got: DAY } } });
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', sp: 'kalous' }, DAY).payload.c.sp, 'dracek', 'super vejce zná svůj druh');
    assert.deepEqual(Nest.mudrlantBuild({ kind: 'egg', s: 'nic', ec: 'nic' }, DAY).payload.c.eg, { s: 'ovalne-hladke', c: 'kremova' });
    const adult = Nest.mudrlantBuild({ kind: 'tvor', sp: 'fenix', col: Nest.colorsFor('fenix').at(-1), name: '  Fénix<b>  ', card: 'zlato', pose: { e: 'm', a: 'x' } }, DAY);
    assert.deepEqual(adult.payload.c, { eg: { s: 'ohnive', c: 'kremova' }, sp: 'fenix', got: DAY, hatched: DAY, gn: 70, name: 'Fénixb', col: Nest.colorsFor('fenix').at(-1), card: 'zlato', kr: { s: { zlato: DAY }, o: { e: 'm' } } });
    assert.equal(Nest.marketView(adult.payload, 'tvor').kind, 'tvor');
    assert.equal(Nest.giftView(adult.payload).kind, 'tvor');
    assert.equal(Nest.mudrlantBuild({ kind: 'tvor', sp: 'hyl' }, DAY).payload.c.gn, 22, 'hýl dospívá dřív');
    assert.equal(Nest.mudrlantBuild({ kind: 'tvor', sp: 'vyr' }, DAY).payload.c.eg.s, 'ovalne-kropenate', 'vzácný z kropenatého');
    for (const phase of [1, 2, 3, 4]) {
        const y = Nest.mudrlantBuild({ kind: 'mlady', sp: 'sycek', phase, col: 'nic' }, DAY);
        assert.equal(Nest.marketView(y.payload, 'mlady').kind, 'mlady', `fáze ${phase}`);
        assert.equal(Nest.phaseOf(Nest.giftCreature(y.payload, true)), phase, `fáze ${phase}`);
        assert.ok(!('col' in y.payload.c), 'mladý bez barvy');
    }
    assert.equal(Nest.phaseOf(Nest.giftCreature(Nest.mudrlantBuild({ kind: 'mlady', sp: 'sycek', phase: 9 }, DAY).payload, true)), 4);
    const card = Nest.mudrlantBuild({ kind: 'karta', sp: 'kalous', card: '', col: 'puvodni', pose: {} }, DAY);
    assert.deepEqual(card.payload, { v: 1, k: { sp: 'kalous', s: Nest.Cards.STYLE_IDS[0] } });
    assert.deepEqual(Nest.cardFromPayload(card.payload), { sp: 'kalous', s: Nest.Cards.STYLE_IDS[0] });
    assert.equal(Nest.mudrlantBuild(null, DAY).kind, 'egg');
    assert.equal(Nest.mudrlantNote(`  Ahoj\n  světe ${'x'.repeat(300)}`).length, Nest.MUDRLANT_NOTE_MAX);
    assert.equal(Nest.mudrlantNote('  Ahoj\n  světe '), 'Ahoj světe');
    assert.deepEqual(Nest.MUDRLANT_KINDS, ['egg', 'tvor', 'mlady', 'karta']);
});

test('zkušební Hnízdo: co jde poslat do mého účtu a obsah bez údajů o péči', () => {
    const owl = { ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: Nest.colorsFor('kalous').at(-1),
        dr: ago(3), od: 'Alice', ps: 4, done: { hlad: DAY }, card: 'list', kr: Nest.Cards.clean({ s: { list: ago(10) }, o: { e: 'm' } }), rn: 'Bubu', nz: { n: 'Kometa', d: ago(2) } };
    const chick = { ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(17 - i)), name: 'Pírko', nameAt: 1, w: 'nest', at: 1, col: 'puvodni', done: { hlad: DAY } };
    const egg = { ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 3 };
    const gone = { ...owl, w: 'memory', end: 'gift', endDay: ago(1) };
    const s = player({ kal: owl, chick, vejce: egg, pryc: gone }, { sb: { [`burza|${GID}`]: { sp: 'sycek', s: 'zlato', c: 'mesicni', d: ago(1) } } });
    const items = Nest.mudrlantItems(s);
    assert.deepEqual(items.map(i => [i.ref, i.kind]), [['c:chick', 'mlady'], ['c:kal', 'tvor'], ['c:vejce', 'egg'], [`sb:burza|${GID}`, 'karta'], ['kr:kal:list', 'karta']]);
    const a = Nest.mudrlantItem(s, 'c:kal');
    assert.equal(a.kind, 'tvor');
    for (const key of ['dr', 'od', 'ps', 'done', 'w', 'at', 'pe', 'peAt', 'end', 'sick', 'cured', 'st']) assert.ok(!(key in a.payload.c), `bez ${key}`);
    assert.deepEqual([a.payload.c.gn, a.payload.c.col, a.payload.c.name, a.payload.c.grown, a.payload.c.kr.o], [70, Nest.colorsFor('kalous').at(-1), 'Hůhů', [], { e: 'm' }]);
    assert.equal(Nest.giftView(a.payload).kind, 'tvor', 'dospělý projde jako dárek');
    // Rodné jméno a zvykání (oddíl 41) server u obsahu od správce nezná: neposílají se, příjemce má za rodné jméno to současné
    assert.deepEqual([s.c.kal.rn, s.c.kal.nz && s.c.kal.nz.n], ['Bubu', 'Kometa'], 'zkušební tvor obojí má');
    assert.ok(!('rn' in a.payload.c) && !('nz' in a.payload.c), 'bez rn a nz');
    assert.deepEqual([Nest.giftCreature(a.payload).name, Nest.giftCreature(a.payload).rn], ['Hůhů', 'Hůhů']);
    const y = Nest.mudrlantItem(s, 'c:chick');
    // Barva dospělého zvolená předem (oddíl 34b) jde s mladým tvorem dál, když ji druh má
    assert.deepEqual([y.kind, y.payload.c.gn, y.payload.c.col, 'adult' in y.payload.c], ['mlady', Nest.growth(chick), 'puvodni', false]);
    assert.equal(Nest.phaseOf(Nest.giftCreature(y.payload, true)), Nest.phaseOf(chick), 'mladý přijde ve stejné fázi');
    const e = Nest.mudrlantItem(s, 'c:vejce');
    assert.deepEqual([e.kind, e.payload.c.hatched, e.payload.c.gn, e.payload.c.eg], ['egg', '', 0, { s: 'ovalne-kropenate', c: 'modra' }]);
    assert.deepEqual(Nest.mudrlantItem(s, `sb:burza|${GID}`), { ok: true, kind: 'karta', payload: { v: 1, k: { sp: 'sycek', s: 'zlato', c: 'mesicni' } } });
    assert.deepEqual(Nest.mudrlantItem(s, 'kr:kal:list'), { ok: true, kind: 'karta', payload: { v: 1, k: { sp: 'kalous', s: 'list', c: Nest.colorsFor('kalous').at(-1), o: { e: 'm' } } } });
    assert.equal(Nest.mudrlantItem(s, 'c:pryc').ok, false, 'vzpomínka ne');
    assert.equal(Nest.mudrlantItem(s, 'kr:kal:zlato').ok, false);
    assert.equal(Nest.mudrlantItem(s, 'sb:nic').ok, false);
    assert.equal(Nest.mudrlantItem(s, 'nic').ok, false);
    assert.ok(JSON.stringify(a.payload).length < 16384, 'pod limitem serveru');
});

// Barva dospělého předem (14. 12. 2026): vejce a mladý tvor od Mudrlanta s barvou, kterou správce vybral. Zůstane v c.col, nádech
// od mláděte míří k ní, pamlsky ji nezmění, v dospělosti se nelosuje a do alba, karet a vzácnosti karty se počítá až v dospělosti
test('barva dospělého předem: skládačka, úprava, vejce i mladý ji donesou až do dospělosti', () => {
    const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', ec: 'kremova', ac: 'mechova' }, DAY);
    assert.deepEqual(egg.payload.c, { eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', col: 'mechova', got: DAY }, 'druh podle tvaru vejce');
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra', ac: 'mesicni' }, DAY).payload.c.col, undefined, 'vejce bez druhu barvu nemá');
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra', sp: 'kalous', ac: 'mesicni' }, DAY).payload.c.col, 'mesicni');
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra', sp: 'kalous', ac: 'mechova' }, DAY).payload.c.col, undefined, 'cizí barva druhu ne');
    assert.equal(Nest.mudrlantBuild({ kind: 'mlady', sp: 'sycek', phase: 2, ac: 'mechova' }, DAY).payload.c.col, undefined, 'sova bez té formy ne');
    assert.equal(Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: 'puvodni', ac: 'mesicni' }, DAY).payload.c.col, 'puvodni', 'dospělý má svůj výběr barvy');
    // Úprava nabídky: barva se předvyplní a složí znovu stejně
    const f = Nest.mudrlantForm('egg', egg.payload).form;
    assert.deepEqual(f, { kind: 'egg', s: 'supinate', ec: 'kremova', sp: 'dracek', ac: 'mechova', dk: '' });
    assert.deepEqual(Nest.mudrlantBuild(f, DAY), egg);
    const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'dracek', phase: 2, ac: 'rubinova' }, DAY);
    assert.equal(Nest.mudrlantForm('mlady', young.payload).form.ac, 'rubinova');
    assert.deepEqual(Nest.mudrlantBuild(Nest.mudrlantForm('mlady', young.payload).form, DAY), young);
    // Náhled v okně Od Mudrlanta a na Burze čte surový obsah (bez seznamů grown a boost): barva se ukáže, nic nespadne
    assert.deepEqual([Nest.presetCol(young.payload.c), Nest.presetCol(egg.payload.c), Nest.presetCol(Nest.mudrlantBuild({ kind: 'mlady', sp: 'fenix', phase: 4, ac: 'rubinova' }, DAY).payload.c)], ['rubinova', 'mechova', 'rubinova']);
    assert.equal(Nest.presetCol(Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: 'mesicni' }, DAY).payload.c), '', 'dospělý nemá barvu předem');
    // Dárek: vejce ve skladu s barvou, kterou zatím nikde neukazuje
    const got = Nest.giftRowIn(player(), system('egg', egg.payload), DAY, NOW);
    assert.ok(got.ok, got.reason);
    const c0 = got.state.c[got.id];
    assert.deepEqual([c0.w, c0.col, Nest.presetCol(c0), Nest.colorOf(c0), Nest.lookOf(c0)], ['sklad', 'mechova', 'mechova', 'puvodni', 'dracek']);
    // Holátko původní, od mláděte nádech k vybrané barvě, i když pamlsky táhnou jinam
    const at = (gn, extra = {}) => { const s = JSON.parse(JSON.stringify(got.state)); Object.assign(s.c[got.id], { w: 'nest', at: 1, st: '', hatched: ago(10), name: 'Jiskra', nameAt: 1, gn, ...extra }); return Nest.parse(s); };
    const tr = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [ago(40 - i), 'boruvky']));
    assert.equal(Nest.colorOf(at(3, { tr }).c[got.id]), 'puvodni', 'holátko');
    for (const gn of [20, 49]) assert.equal(Nest.colorOf(at(gn, { tr }).c[got.id]), 'mechova', `růst ${gn}`);
    assert.equal(Nest.treatNote(at(20).c[got.id], 'boruvky'), 'Barvu už vybral Mudrlant, teď jen chutná.');
    assert.match(Nest.colorInfo(at(20).c[got.id]).text, /Barvu vybral Mudrlant/);
    // Album, karta a karty fází: barvu do dospělosti neznají
    const teen = at(49, { tr });
    assert.ok(!Nest.albumKeys(teen)['dracek|mechova'], 'album ne');
    assert.equal(Nest.cardClass(teen.c[got.id]), Nest.cardClass({ ...teen.c[got.id], col: undefined }), 'vzácnost karty bez barvy');
    // Dospělost: barva se nelosuje, zůstane vybraná; teď ji zná album i karta
    const grown = Nest.settle(at(70, { tr }), DAY, NOW).state;
    const c5 = grown.c[got.id];
    assert.ok(Nest.isAdult(c5));
    assert.deepEqual([c5.col, Nest.presetCol(c5), Nest.colorOf(c5), Nest.colorInfo(c5).name], ['mechova', '', 'mechova', Nest.COLORS.mechova.name]);
    assert.notEqual(Nest.rollColor(grown.seed, got.id, { ...c5, col: undefined }), 'mechova', 'losování by dalo jinou (test má smysl)');
    assert.ok(Nest.albumKeys(grown)['dracek|mechova'], 'album v dospělosti');
    // Mladý tvor od Mudrlanta se vzácnou barvou: nádech k ní, v dospělosti ji má
    const y = Nest.giftRowIn(player(), system('mlady', young.payload, { young: true, id: GID2 }), DAY, NOW);
    assert.ok(y.ok, y.reason);
    assert.deepEqual([y.state.c[y.id].col, Nest.colorOf(y.state.c[y.id])], ['rubinova', 'rubinova']);
    const ys = JSON.parse(JSON.stringify(y.state));
    Object.assign(ys.c[y.id], { gn: 70, grown: [] , boost: [] });
    assert.equal(Nest.settle(Nest.parse(ys), DAY, NOW).state.c[y.id].col, 'rubinova');
});

// Karta v dospělosti (blok 72, oddíl 53): Mudrlant vybere vejci či mladému tvorovi styl karty, která v dospělosti padne místo losu
test('karta v dospělosti: skládačka, úprava, dárek, karta místo losu a pojistka losů beze změny', () => {
    const lux = 'zlato';
    assert.equal(Nest.Cards.tierOf(lux), 'luxus');
    const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', ec: 'kremova', dk: lux }, DAY);
    assert.deepEqual(egg.payload.c, { eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', dk: lux, got: DAY });
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', ec: 'modra', dk: 'nebe' }, DAY).payload.c.dk, 'nebe', 'styl karty na druhu nezávisí');
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', ec: 'modra', dk: 'nic' }, DAY).payload.c.dk, undefined, 'neznámý styl ne');
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-hladke', ec: 'modra', dk: Nest.Cards.EGG_STYLE_IDS.find(s => !Nest.Cards.isCardStyle(s)) }, DAY).payload.c.dk, undefined, 'styl karty vejce ne');
    assert.equal(Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: 'puvodni', dk: lux }, DAY).payload.c.dk, undefined, 'dospělý kartu už má');
    const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'kalous', phase: 3, dk: 'nebe', card: 'les' }, DAY);
    assert.deepEqual([young.payload.c.dk, young.payload.c.card], ['nebe', 'les'], 'karta mladého tvora a karta v dospělosti jsou dvě věci');
    // Úprava nabídky: předvyplní se a složí znovu stejně
    assert.equal(Nest.mudrlantForm('egg', egg.payload).form.dk, lux);
    assert.deepEqual(Nest.mudrlantBuild(Nest.mudrlantForm('egg', egg.payload).form, DAY), egg);
    assert.equal(Nest.mudrlantForm('mlady', young.payload).form.dk, 'nebe');
    assert.deepEqual(Nest.mudrlantBuild(Nest.mudrlantForm('mlady', young.payload).form, DAY), young);
    assert.equal(Nest.mudrlantForm('tvor', Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: 'puvodni' }, DAY).payload).form.dk, undefined);
    // Náhled pro správce čte surový obsah (presetCard); dospělý ji nemá
    assert.deepEqual([Nest.presetCard(egg.payload.c), Nest.presetCard(young.payload.c), Nest.presetCard({ ...young.payload.c, dk: 'nic' }), Nest.presetCard(null)], [lux, 'nebe', '', '']);
    // Dárek: vejce ve skladu s kartou, o které hráč zatím neví (žádný styl ani los)
    const got = Nest.giftRowIn(player(), system('egg', egg.payload), DAY, NOW);
    assert.ok(got.ok, got.reason);
    const c0 = got.state.c[got.id];
    assert.deepEqual([c0.dk, c0.card, c0.kr], [lux, undefined, undefined]);
    const at = (gn, extra = {}) => { const s = JSON.parse(JSON.stringify(got.state)); Object.assign(s.c[got.id], { w: 'nest', at: 1, st: '', hatched: ago(10), name: 'Jiskra', nameAt: 1, gn, ...extra }); return Nest.parse(s); };
    assert.equal(at(49).c[got.id].dk, lux, 'mladý ji nese dál');
    // Zkušební Hnízdo: vejce a mladý kartu pošlou dál, dospělý ne
    assert.equal(Nest.mudrlantItem(at(49), `c:${got.id}`).payload.c.dk, lux);
    assert.equal(Nest.mudrlantItem(got.state, `c:${got.id}`).payload.c.dk, lux);
    // Dospělost: místo losu padne vybraná karta, nasadí se, odhalí se otočením jako každý los a dk zmizí
    const grown = Nest.settle(at(70), DAY, NOW).state;
    const c5 = grown.c[got.id];
    assert.ok(Nest.isAdult(c5));
    assert.deepEqual(c5.kr.r, [{ k: 'd', d: DAY, s: lux, t: 'luxus', u: 1 }]);
    assert.deepEqual([c5.card, c5.dk, Nest.presetCard(c5)], [lux, undefined, '']);
    assert.deepEqual(Nest.Cards.unseen(c5.kr).map(r => r.s), [lux]);
    assert.notEqual(Nest.Cards.roll(grown.seed, got.id, 'd', Nest.cardClass(c5), '', DAY).s, lux, 'los by dal jiný styl (test má smysl)');
    assert.equal(Nest.mudrlantItem(grown, `c:${got.id}`).payload.c.dk, undefined);
    // Dospělý, který dospěl dřív (jiné zařízení, starší verze), dostane vybranou kartu i v dodatečném losu
    const late = Nest.settle(at(70, { adult: ago(3) }), DAY, NOW).state.c[got.id];
    assert.deepEqual([late.kr.r.map(r => [r.k, r.s, r.u]), late.card, late.dk], [[['g', lux, 1]], lux, undefined]);
    // Sloučení: dk z kteréhokoli zařízení zůstane, dokud tvor nemá kartu dospělosti; pak zmizí
    const plain = JSON.parse(JSON.stringify(at(49)));
    delete plain.c[got.id].dk;
    assert.equal(Nest.merge(at(49), Nest.parse(plain)).c[got.id].dk, lux);
    assert.equal(Nest.merge(Nest.parse(plain), at(49)).c[got.id].dk, lux);
    assert.equal(Nest.merge(at(49), grown).c[got.id].dk, undefined);
    // Mladý tvor se stylem karty i kartou v dospělosti: v dospělosti nasazená ta vybraná, styl mladého zůstane ve sbírce
    const y = Nest.giftRowIn(player(), system('mlady', young.payload, { young: true, id: GID2 }), DAY, NOW);
    assert.ok(y.ok, y.reason);
    const ys = JSON.parse(JSON.stringify(y.state));
    Object.assign(ys.c[y.id], { gn: Nest.growOf('kalous')[5], grown: [], boost: [] });
    const ya = Nest.settle(Nest.parse(ys), DAY, NOW).state.c[y.id];
    assert.deepEqual([ya.card, ya.kr.r.map(r => [r.k, r.s, r.u]), Object.keys(ya.kr.s).sort()], ['nebe', [['d', 'nebe', 1]], ['les', 'nebe']]);
    // Pojistka losů (Cards.pityOf) kartu od Mudrlanta nepočítá: luxusní karta nezkrátí čekání na vzácnou ani nepřidá los
    const rolls = (r) => ({ a: { kr: Nest.Cards.clean({ r: [{ k: 'd', d: ago(3), s: 'les', t: 'zakladni' }] }) }, b: { kr: Nest.Cards.clean({ r: [r] }) } });
    assert.deepEqual(Nest.Cards.clean({ r: [{ k: 'd', d: DAY, s: lux, t: 'luxus', u: 1 }] }).r, [{ k: 'd', d: DAY, s: lux, t: 'luxus', u: 1 }], 'clean příznak nechá');
    const mud = Nest.Cards.pityOf(rolls({ k: 'd', d: ago(1), s: lux, t: 'luxus', u: 1 }));
    assert.deepEqual([mud.since, mud.total], [[1, 1], 1]);
    assert.deepEqual(Nest.Cards.pityOf(rolls({ k: 'd', d: ago(1), s: lux, t: 'luxus' })).since, [0, 0], 'skutečný los pojistku vynuluje');
});

// Póza karty v dospělosti (schéma 120, oddíl 143): Mudrlant ji vybere vejci či mladému tvorovi, i když styl karty nechá na losu
test('póza karty v dospělosti: skládačka, úprava, dárek, ustálení u karty, sloučení a náhodná beze změny', () => {
    const pose = { e: 'm', a: 'k', f: 1 };
    const egg = Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', ec: 'kremova', dp: { ...pose, x: 5, z: 2 } }, DAY);
    assert.deepEqual(egg.payload.c, { eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', dp: pose, got: DAY }, 'jen platné vlastnosti');
    // Tři různé věci: náhodná (klíč chybí), obyčejná ({}) a vybraná
    assert.equal('dp' in Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', dp: null }, DAY).payload.c, false);
    assert.equal('dp' in Nest.mudrlantBuild({ kind: 'egg', s: 'supinate' }, DAY).payload.c, false);
    assert.deepEqual(Nest.mudrlantBuild({ kind: 'egg', s: 'supinate', dp: {} }, DAY).payload.c.dp, {});
    assert.deepEqual(Nest.mudrlantBuild({ kind: 'egg', re: 'kos', nt: 'hrac', dp: pose }, DAY).payload.c.dp, pose, 'skutečné vejce');
    assert.equal(Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: 'puvodni', dp: pose }, DAY).payload.c.dp, undefined, 'dospělý má pózu u karty');
    const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'kalous', phase: 3, card: 'les', pose: { a: 's' }, dp: { a: 'k' } }, DAY);
    assert.deepEqual([young.payload.c.kr.o, young.payload.c.dp], [{ a: 's' }, { a: 'k' }], 'póza karty hned a v dospělosti jsou dvě věci');
    // Úprava nabídky a dárku složí totéž
    // (pózu karty hned drží formulář jako jedno slovo, na objekt ji převádí až skládačka nest-mudrlant-vyber-ui.js)
    for (const b of [egg, young, Nest.mudrlantBuild({ kind: 'egg', re: 'kos', nt: 'hrac', dp: {} }, DAY)]) {
        const { form } = Nest.mudrlantForm(b.kind, b.payload);
        assert.deepEqual(Nest.mudrlantBuild({ ...form, pose: form.pose ? { a: form.pose } : {} }, DAY), b);
    }
    assert.equal('dp' in Nest.mudrlantForm('egg', Nest.mudrlantBuild({ kind: 'egg', s: 'supinate' }, DAY).payload).form, false);
    // Balíček věcí ji u vejce i mladého nese dál
    assert.deepEqual(Nest.boxOf(Nest.boxBuild({ e: [egg.payload.c], t: [young.payload.c] }).payload).e[0].dp, pose);
    // Dárek: vejce ji nese, náhled vidí jen správce (presetPose), mladý v Hnízdě má na kartě dál svou pózu ze semínka
    const got = Nest.giftRowIn(player(), system('egg', egg.payload), DAY, NOW);
    assert.ok(got.ok, got.reason);
    assert.deepEqual([got.state.c[got.id].dp, got.state.c[got.id].kr], [pose, undefined]);
    const at = (gn, extra = {}) => { const s = JSON.parse(JSON.stringify(got.state)); Object.assign(s.c[got.id], { w: 'nest', at: 1, st: '', hatched: ago(10), name: 'Jiskra', nameAt: 1, gn, ...extra }); return Nest.parse(s); };
    const without = (state) => { const s = JSON.parse(JSON.stringify(state)); delete s.c[got.id].dp; return Nest.parse(s); };
    assert.deepEqual(Nest.presetPose(at(49).c[got.id]), pose);
    assert.deepEqual(Nest.cardData(at(49), got.id, DAY).pose, Nest.cardData(without(at(49)), got.id, DAY).pose, 'před dospělostí se neprozradí');
    assert.deepEqual(Nest.mudrlantItem(at(49), `c:${got.id}`).payload.c.dp, pose);
    // Dospělost: los stylu je stejný jako bez pózy, u karty se ustálí vybraná póza a dp zmizí
    const grown = Nest.settle(at(70), DAY, NOW).state;
    const c5 = grown.c[got.id];
    const plain = Nest.settle(without(at(70)), DAY, NOW).state.c[got.id];
    assert.deepEqual([c5.kr.o, c5.dp, Nest.presetPose(c5)], [pose, undefined, null]);
    assert.deepEqual([c5.kr.r, c5.card], [plain.kr.r, plain.card], 'styl a pojistka beze změny');
    assert.notDeepEqual(plain.kr.o, pose, 'ze semínka by padla jiná (test má smysl)');
    assert.deepEqual(Nest.cardData(grown, got.id, DAY).pose, pose);
    assert.equal(Nest.mudrlantItem(grown, `c:${got.id}`).payload.c.dp, undefined);
    assert.deepEqual(Nest.settle(Nest.parse(JSON.parse(JSON.stringify(grown))), Nest.addDays(DAY, 1), NOW).state.c[got.id].kr.o, pose, 'a už se nezmění');
    // I dodatečný los (dospěl dřív na jiném zařízení) a obyčejná póza
    assert.deepEqual(Nest.settle(at(70, { adult: ago(3) }), DAY, NOW).state.c[got.id].kr.o, pose);
    assert.deepEqual(Nest.settle(at(70, { dp: {} }), DAY, NOW).state.c[got.id].kr.o, {});
    // Křídla u druhu, který je nemá (druh určilo až líhnutí): zbytek pózy platí
    assert.equal(Nest.wingArt('krtnik', 5), '');
    assert.deepEqual(Nest.presetPose({ sp: 'krtnik', dp: pose }), { e: 'm', f: 1 });
    assert.deepEqual(Nest.presetPose({ sp: 'jednorozec', dp: { a: 'k' } }), { a: 'k' }, 'jednorožec zvedne nohu');
    assert.deepEqual([Nest.presetPose({ sp: 'kalous' }), Nest.presetPose(null), Nest.presetPose({ dp: 'k' })], [null, null, null]);
    // Sloučení: z kteréhokoli zařízení, dokud karta dospělosti nepadla; pak platí póza zařízení, kde tvor dospěl, i proti kartě hned
    assert.deepEqual(Nest.merge(at(49), without(at(49))).c[got.id].dp, pose);
    assert.deepEqual(Nest.merge(without(at(49)), at(49)).c[got.id].dp, pose);
    assert.equal(Nest.merge(at(49), grown).c[got.id].dp, undefined);
    const y = Nest.giftRowIn(player(), system('mlady', young.payload, { young: true, id: GID2 }), DAY, NOW);
    assert.ok(y.ok, y.reason);
    const ys = JSON.parse(JSON.stringify(y.state));
    Object.assign(ys.c[y.id], { gn: Nest.growOf('kalous')[5], grown: [], boost: [] });
    const ya = Nest.settle(Nest.parse(ys), DAY, NOW).state;
    assert.deepEqual([y.state.c[y.id].kr.o, ya.c[y.id].kr.o], [{ a: 's' }, { a: 'k' }]);
    assert.deepEqual([Nest.merge(y.state, ya).c[y.id].kr.o, Nest.merge(ya, y.state).c[y.id].kr.o], [{ a: 'k' }, { a: 'k' }]);
});

// Balíček od Mudrlanta (blok 64): obsah, náhled, přijetí do zásoby (základní věci nad zásobu na peříčka), podruhé nic, Překvapení
test('balíček: čištění obsahu, boxBuild a texty', () => {
    assert.equal(Nest.cleanBox(null), null);
    assert.equal(Nest.cleanBox({ f: 0, i: {} }), null, 'prázdný balíček není');
    // Vejce, karty a balíčky karet (blok 67) jsou ve vyčištěném obsahu vždy, prázdné bez nich
    const NONE = { e: [], k: [], p: [], t: [] };
    assert.deepEqual(Nest.cleanBox({ f: 30, i: { vitaminy: 2, drak: 3, mak: 0, brouci: 100, maliny: 1.5 } }), { f: 30, i: { vitaminy: 2 }, ...NONE }, 'neznámé a špatné počty pryč');
    assert.deepEqual(Nest.cleanBox({ f: Nest.BOX_F_MAX + 1, i: { mak: 1 } }), { f: 0, i: { mak: 1 }, ...NONE });
    const many = Object.fromEntries(Nest.ITEM_IDS.slice(0, 15).map(id => [id, 1]));
    assert.equal(Object.keys(Nest.cleanBox({ i: many }).i).length, Nest.BOX_KINDS_MAX);
    assert.deepEqual(Nest.boxBuild({ f: 25, i: {} }), { kind: 'balicek', payload: { v: 1, b: { f: 25 } } });
    assert.deepEqual(Nest.boxBuild({ i: { mak: 2 } }), { kind: 'balicek', payload: { v: 1, b: { i: { mak: 2 } } } });
    assert.equal(Nest.boxBuild({}), null);
    assert.deepEqual(Nest.boxOf({ v: 1, b: { f: 5 } }), { f: 5, i: {}, ...NONE });
    assert.equal(Nest.boxOf({ v: 5, b: { f: 5 } }), null, 'neznámá verze');
    assert.deepEqual(Nest.boxOf({ v: 1, b: { f: 5, e: [{ eg: { s: 'ovalne-hladke', c: 'kremova' } }] } }), { f: 5, i: {}, ...NONE }, 'verze 1 vejce nezná');
    assert.equal(Nest.boxText({ f: 25, i: { vitaminy: 2 } }), '2 věci a 25 peříček');
    assert.equal(Nest.boxText({ f: 1, i: { vitaminy: 1 } }), '1 věc a 1 peříčko');
    assert.equal(Nest.boxText({ f: 0, i: { mak: 5 } }), '5 věcí');
    assert.equal(Nest.boxText({ f: 3, i: {} }), '3 peříčka');
});

test('balíček: Překvapení je pestré a vždy projde kontrolou', () => {
    let seed = 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let n = 0; n < 200; n++) {
        const b = Nest.boxSurprise(rnd);
        const built = Nest.boxBuild(b);
        assert.ok(built, 'nikdy prázdný');
        assert.deepEqual(Nest.boxOf(built.payload), { ...b, e: [], k: [], p: [], t: [] }, 'nic se neořízne');
        assert.ok(Object.keys(b.i).length >= 4 && Object.keys(b.i).length <= Nest.BOX_KINDS_MAX);
        assert.ok(b.f >= 20 && b.f <= 80 && b.f % 5 === 0);
        assert.ok(Object.keys(b.i).some(id => Nest.ITEMS[id].need === 'hlad'), 'vždy jídlo');
        for (const id of Object.keys(b.i)) assert.ok(!Nest.ITEMS[id].only && !Nest.ITEMS[id].season, id);
    }
});

test('balíček: náhled jen od Mudrlanta, přijetí do zásoby, podruhé nic, srovnání se seznamem got', () => {
    const payload = { v: 1, b: { f: 40, i: { vitaminy: 3, brouci: 99, lekarnicka: 1 } } };
    assert.deepEqual(Nest.giftRowView(system('balicek', payload)), { kind: 'balicek', box: { f: 40, i: { vitaminy: 3, brouci: 99, lekarnicka: 1 }, e: [], k: [], p: [], t: [] }, title: 'Balíček od Mudrlanta', text: '103 věcí a 40 peříček' });
    assert.equal(Nest.giftRowView(system('balicek', payload, { system: false })), null, 'od přítele balíček není');
    assert.equal(Nest.giftRowView(system('balicek', { v: 1, b: {} })), null);
    const before = Nest.stockOf(player());
    const got = Nest.giftRowIn(player(), system('balicek', payload), DAY, NOW);
    assert.ok(got.ok && got.fresh, got.reason);
    assert.equal(got.key, `vym|${GID}`);
    const after = Nest.stockOf(got.state);
    assert.equal(after.items.vitaminy, 3);
    assert.equal(after.items.lekarnicka, 1);
    assert.ok(after.items.brouci <= Nest.COMMON_CAP, 'základní jídlo jen do zásoby, zbytek peříčka');
    assert.ok(got.got.f > 40, 'přebytek je v peříčkách');
    assert.equal(after.feathers - before.feathers, got.got.f);
    const again = Nest.giftRowIn(got.state, system('balicek', payload), DAY, NOW);
    assert.equal(again.fresh, false);
    assert.equal(again.state, got.state, 'podruhé se nic nemění');
    assert.deepEqual(again.got, got.got);
    assert.equal(Nest.giftRowIn(player(), system('balicek', payload, { system: false }), DAY, NOW).ok, false);
    assert.equal(Nest.giftRowIn(player(), system('balicek', { v: 1, b: {} }), DAY, NOW).ok, false);
    const synced = Nest.reconcileGifts(player(), { in: [], back: [], out: [], got: [{ ...system('balicek', payload), status: 'claimed' }] }, DAY, NOW);
    assert.equal(Nest.stockOf(synced.state).items.vitaminy, 3, 'druhé zařízení si balíček doplní');
});

// ----- Blok 68: balíček věcí od Mudrlanta na Burze (i balíček překvapení) a úprava vystavené nabídky -----
const MID = '5a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const HEX = MID.replace(/-/g, '');
const fenixEgg = () => Nest.mudrlantBuild({ kind: 'egg', s: 'ohnive', ec: 'kremova' }, DAY).payload.c;
const boxRaw = () => ({ f: 30, i: { vitaminy: 2 }, e: [fenixEgg()], k: [{ sp: 'fenix', s: 'zlato' }], p: ['liga'] });
const offerRow = (payload, extra = {}) => ({ id: MID, kind: 'balicek', cls: 'balicek', mode: 'fixed', status: 'sold', price: { f: 40 }, payload, seller: 'Mudrlant', system: true, creature: 'mudrlant-5a1b2c3d4e5f', rev: 0, ...extra });

test('balíček na Burze: příznak překvapení, náhled nabídky, skrytý obsah', () => {
    const plain = Nest.boxBuild(boxRaw());
    const surprise = Nest.boxBuild(boxRaw(), true);
    assert.equal('s' in plain.payload, false);
    assert.deepEqual(surprise.payload, { ...plain.payload, s: 1 });
    assert.deepEqual([Nest.boxSurpriseOf(surprise.payload), Nest.boxSurpriseOf(plain.payload), Nest.boxSurpriseOf({ v: 1, s: true })], [true, false, false]);
    // Správce (celý obsah) i hráč (jen { v: 1, s: 1 }) vidí stejný název a obrázek; obsah slovy jen bez skrytí
    const admin = Nest.marketView(surprise.payload, 'balicek');
    assert.deepEqual([admin.kind, admin.cls, admin.title, admin.surprise, admin.text], ['balicek', 'balicek', Nest.BOX_SURPRISE_TITLE, true, '2 věci, 1 vejce, 1 karta, 1 balíček karet a 30 peříček']);
    assert.deepEqual(Nest.marketView({ v: 1, s: 1 }, 'balicek'), { kind: 'balicek', cls: 'balicek', box: null, surprise: true, title: 'Balíček překvapení', text: '', special: '' });
    const open = Nest.marketView(plain.payload, 'balicek');
    assert.deepEqual([open.title, open.surprise, open.box.e.length, open.box.k, open.box.p], [Nest.BOX_TITLE, false, 1, [{ sp: 'fenix', s: 'zlato' }], ['liga']]);
    for (const bad of [{ v: 1 }, { v: 1, b: {} }, { v: 1, s: 1, b: 'x' }, { v: 5, b: { f: 5 } }, { v: 4, b: { u: { fifty: 1 } } }, null, { v: 1, s: 2 }]) assert.equal(Nest.marketView(bad, 'balicek'), null, JSON.stringify(bad));
    // Překvapení se v aplikaci nepřipíše naslepo: bez obsahu od serveru se nic nepřidá ani nezaplatí
    assert.equal(Nest.marketBuy(player(), offerRow({ v: 1, s: 1 }), DAY, NOW).ok, false);
    assert.ok(Nest.canBuy(player(), offerRow({ v: 1, s: 1 }, { status: 'open' }), DAY).ok, 'cena je veřejná, koupit jde');
});

test('balíček z Burzy do Hnízda: klíč burzak|<id>, platba, vejce, karta, balíček karet Z Burzy, podruhé nic', () => {
    const row = offerRow(Nest.boxBuild(boxRaw(), true).payload);
    const before = Nest.stockOf(player());
    const got = Nest.marketBuy(player(), row, DAY, NOW);
    assert.ok(got.ok && got.fresh, got.reason);
    assert.equal(got.key, `burzak|${MID}`);
    assert.ok(got.state.g[`burzak|${MID}`]);
    assert.deepEqual(got.state.bz[MID], { d: DAY, f: 40 });
    assert.equal(got.state.g[`vym|${MID}`], undefined, 'není to dárek');
    assert.deepEqual([got.got.e.length, got.got.k.length, got.got.p.length, got.got.f, got.got.i], [1, 1, 1, 30, { vitaminy: 2 }]);
    const egg = got.state.c[got.got.e[0].id];
    assert.deepEqual([egg.w, egg.eg.s, egg.hatched], ['sklad', 'ohnive', '']);
    assert.deepEqual(got.state.sb[Nest.boxCardKey(MID, 0)], { sp: 'fenix', s: 'zlato', d: DAY });
    const key = Nest.packGiftKey('liga', MID, 0, 'burza');
    assert.equal(key, `liga|burza-${HEX}-0`);
    assert.equal(Nest.packGiftKey('liga', MID, 0), `liga|dar-${HEX}-0`, 'dárek dál pod dar-');
    assert.deepEqual(Nest.pendingPacks(got.state), [key]);
    assert.equal(Nest.packView(got.state, key).from, 'Z Burzy');
    assert.equal(Nest.stockOf(got.state).feathers - before.feathers, 30 - 40, 'peříčka z balíčku mínus cena');
    const again = Nest.marketBuy(got.state, row, DAY, NOW);
    assert.deepEqual([again.ok, again.fresh, again.state], [true, false, got.state]);
    assert.deepEqual(again.got.k, got.got.k);
    // Druhé zařízení: srovnání se serverem obsah doplní a vrátí ho pro okno rozbalení; podruhé nic
    const r = Nest.reconcileMarket(player(), { mine: [], bought: [row], bids: [] }, DAY, NOW);
    assert.deepEqual([r.changed, r.bought, r.boxes.length, r.boxes[0].mode, r.boxes[0].surprise, r.boxes[0].got.e.length], [true, 1, 1, 'fixed', true, 1]);
    const r2 = Nest.reconcileMarket(r.state, { mine: [], bought: [row], bids: [] }, DAY, NOW);
    assert.deepEqual([r2.changed, r2.boxes.length], [false, 0]);
    // Vyhraná dražba: připíše se při srovnání (mode auction, cena = příhoz)
    const won = Nest.reconcileMarket(player(), { mine: [], bought: [{ ...row, mode: 'auction', price: { f: 55 } }], bids: [] }, DAY, NOW);
    assert.deepEqual([won.won, won.boxes[0].mode, won.state.bz[MID].f], [1, 'auction', 55]);
    // Neplatný obsah: nic se nepřipíše, nic se nezaplatí
    assert.equal(Nest.marketBuy(player(), offerRow({ v: 2, b: { e: [{ eg: { s: 'drak' } }] } }), DAY, NOW).ok, false);
});

test('úprava nabídky: skládačka předvyplněná z obsahu (mudrlantForm) složí stejný obsah', () => {
    const egg = Nest.mudrlantForm('egg', Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra', sp: 'kalous' }, DAY).payload);
    assert.deepEqual(egg, { form: { kind: 'egg', s: 'ovalne-kropenate', ec: 'modra', sp: 'kalous', ac: '', dk: '' }, box: null, surprise: false });
    assert.equal(Nest.mudrlantForm('egg', Nest.mudrlantBuild({ kind: 'egg', s: 'ovalne-kropenate', ec: 'modra' }, DAY).payload).form.sp, '', 'druh podle vejce');
    const adult = Nest.mudrlantForm('tvor', Nest.mudrlantBuild({ kind: 'tvor', sp: 'kalous', col: 'mesicni', name: 'Pírko', card: 'zlato', pose: { e: 'm' } }, DAY).payload);
    assert.deepEqual(adult.form, { kind: 'tvor', sp: 'kalous', ec: 'kremova', col: 'mesicni', phase: 4, name: 'Pírko', card: 'zlato', pose: 'm' }, 'jméno zůstane (blok 68: jde s tvorem i na Burzu)');
    for (const phase of [1, 2, 3, 4]) {
        const young = Nest.mudrlantForm('mlady', Nest.mudrlantBuild({ kind: 'mlady', sp: 'sycek', phase, card: 'list' }, DAY).payload);
        assert.deepEqual([young.form.phase, young.form.card, young.form.sp], [phase, 'list', 'sycek'], `fáze ${phase}`);
    }
    const card = Nest.mudrlantForm('karta', Nest.mudrlantBuild({ kind: 'karta', sp: 'kalous', col: 'mesicni', card: 'zlato', pose: { a: 's' } }, DAY).payload);
    assert.deepEqual(card.form, { kind: 'karta', sp: 'kalous', col: 'mesicni', card: 'zlato', pose: 's' });
    // Skládačka z formuláře složí stejný obsah (póza z výběru jako v okně: oči e, moment a)
    const pose = (id) => (id === 'm' || id === 'z' ? { e: id } : id ? { a: id } : {});
    for (const [kind, raw] of [['egg', { kind: 'egg', s: 'supinate', ec: 'kremova' }], ['karta', { kind: 'karta', sp: 'sycek', card: 'list' }],
        ['tvor', { kind: 'tvor', sp: 'kalous', col: 'mesicni', name: 'Jiskra', card: 'zlato', pose: { e: 'z' } }], ['mlady', { kind: 'mlady', sp: 'sycek', phase: 3, name: 'Pírko' }]]) {
        const b = Nest.mudrlantBuild(raw, DAY);
        const f = Nest.mudrlantForm(kind, b.payload).form;
        assert.deepEqual(Nest.mudrlantBuild({ ...f, pose: pose(f.pose) }, DAY), b, `${kind} složený znovu`);
    }
    assert.deepEqual(Nest.mudrlantForm('pack', { v: 1, p: { t: 'serie' } }), { form: { kind: 'pack', pt: 'serie' }, box: null, surprise: false });
    const box = Nest.mudrlantForm('balicek', Nest.boxBuild(boxRaw(), true).payload);
    assert.deepEqual([box.form, box.surprise, box.box.f, box.box.e.length, box.box.p], [{ kind: 'balicek' }, true, 30, 1, ['liga']]);
    assert.deepEqual(Nest.boxBuild(box.box, box.surprise), Nest.boxBuild(boxRaw(), true), 'balíček složený znovu i s překvapením');
    for (const [kind, payload] of [['pack', { v: 1, p: { t: 'drak' } }], ['balicek', { v: 1, s: 1 }], ['karta', { v: 1, k: { sp: 'drak', s: 'zlato' } }],
        ['tvor', { v: 1, c: { eg: { s: 'ovalne-hladke' }, sp: 'drak' } }], ['drak', { v: 1 }], ['egg', null]]) {
        assert.equal(Nest.mudrlantForm(kind, payload), null, `${kind}: ${JSON.stringify(payload)}`);
    }
});
