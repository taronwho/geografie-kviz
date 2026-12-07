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
        dr: ago(3), od: 'Alice', ps: 4, done: { hlad: DAY }, card: 'list', kr: Nest.Cards.clean({ s: { list: ago(10) }, o: { e: 'm' } }) };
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
    const y = Nest.mudrlantItem(s, 'c:chick');
    assert.deepEqual([y.kind, y.payload.c.gn, 'col' in y.payload.c, 'adult' in y.payload.c], ['mlady', Nest.growth(chick), false, false]);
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
