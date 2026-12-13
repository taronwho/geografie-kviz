// Fakt od Mudrlanta po použití věci jen poprvé pro každý druh věci (přání hráče 13. 12. 2026, docs/sovicka/42-tipy-hnizdo.md):
// bublina „Mudrlant: Spirulina je…“ se ukáže při prvním podání Řasové kuličky, podruhé už ne, jiný druh věci ji ukáže znovu.
// Viděno se zapíše do stavu Hnízda (nap 'fakt:<druh>', Nest.factKey, Nest.seeHint), jde do účtu a slučuje se mezi zařízeními.
// Popis věci pak zůstává v Zásobě po klepnutí na věc (nest-zasoba-ui.js detail.fact).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const ZasobaUi = require('../nest-zasoba-ui.js');
const { readSource } = require('./source-read.js');

const D0 = '2026-12-10';
const at = (n) => Nest.addDays(D0, n);
const ago = (n) => Nest.addDays(D0, -n);
const creature = (over) => ({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: ago(90), hatched: ago(80), st: '', grown: [], gn: 50, boost: [],
    done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Ohníček', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const seeded = (c) => Nest.parse({
    v: Nest.VERSION, seed: 'testseed', start: ago(100), offer: { n: 0, next: '' }, c: { t1: c }, x: {},
    g: { 'test|start': { d: ago(2), f: 200, i: { rasy: 3, krevetky: 2 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }
});
// Stejné rozhodnutí jako factOnce v nest-pece-ui.js: text k ukázání ('' = už viděno) a nový stav s nap
const factOnce = (state, itemId, sp, text, day) => {
    const key = Nest.factKey(itemId, sp);
    if (!text) return { text: '', state };
    if (!key) return { text, state };
    if (Nest.hintSeen(state, key)) return { text: '', state };
    const seen = Nest.seeHint(state, key, day);
    return { text, state: seen.ok ? seen.state : state };
};
const feed = (state, itemId, day) => {
    const result = Nest.care(state, day, 'hlad', itemId, Date.parse(`${day}T10:00:00Z`));
    assert.ok(result.ok, result.reason);
    assert.ok(result.treat, `${itemId}: pamlsek se započítal`);
    const sp = state.c.t1.sp;
    return factOnce(result.state, itemId, sp, Nest.treatFact(itemId, sp), day);
};

test('fakt po pamlsku: poprvé bublina, podruhé stejný druh ne, jiný druh znovu; Zásoba fakt ukáže vždy', () => {
    let state = seeded(creature());
    const first = feed(state, 'rasy', D0);
    assert.match(first.text, /^Spirulina je drobná modrozelená sinice/);
    assert.equal(first.state.nap['fakt:rasy'], D0);
    state = first.state;
    const second = feed(state, 'rasy', at(1));
    assert.equal(second.text, '', 'stejný druh podruhé bez bubliny');
    assert.equal(second.state.nap['fakt:rasy'], D0);
    state = second.state;
    const other = feed(state, 'krevetky', at(2));
    assert.match(other.text, /Plameňáci/, 'jiný druh věci znovu s bublinou');
    assert.equal(other.state.nap['fakt:krevetky'], at(2));
    assert.equal(feed(other.state, 'krevetky', at(3)).text, '');
    // Zásoba: popis i fakt od Mudrlanta pro obě věci (i po tom, co bublina už nevyskočí)
    for (const id of ['rasy', 'krevetky']) {
        const d = ZasobaUi.detail(Nest, id, 1, null, at(3));
        assert.equal(d.fact, Nest.ITEMS[id].fact, id);
        assert.match(d.text, /Barevný pamlsek/, id);
    }
});

test('každá věc, která mohla mít bublinu s faktem, ho má v Zásobě; ostatní věci fakt nemají', () => {
    const withFact = Nest.ITEM_IDS.filter(id => Nest.ITEMS[id].fact);
    assert.ok(withFact.length >= 10);
    for (const id of Nest.TREAT_IDS) {
        assert.ok(Nest.ITEMS[id].fact, `${id}: má fakt`);
        assert.equal(Nest.treatFact(id, 'dracek'), Nest.ITEMS[id].fact, id);
        assert.equal(ZasobaUi.detail(Nest, id, 1).fact, Nest.ITEMS[id].fact, id);
        assert.doesNotMatch(Nest.ITEMS[id].fact, /…|\.\.\./, id);
    }
    assert.equal(ZasobaUi.detail(Nest, 'zizalky', 1).fact, '');
});

test('klíče faktů: věc, sova, pohádkově barevný pták, voda podle druhu', () => {
    assert.equal(Nest.factKey('rasy', 'dracek'), 'fakt:rasy');
    assert.equal(Nest.factKey('rasy', 'hyl'), 'fakt:rasy');
    assert.equal(Nest.factKey('kastany', 'pustik'), 'fakt:sova');
    assert.equal(Nest.factKey('krevetky', 'plamenak'), 'fakt:barva-plamenak');
    assert.equal(Nest.factKey('boruvky', 'lednacek'), 'fakt:barva-ptak');
    assert.equal(Nest.factKey('voda', 'tucnak'), 'fakt:voda-tucnak');
    assert.equal(Nest.factKey('nic', 'dracek'), '');
    for (const sp of Nest.SPECIES_IDS) for (const id of [...Nest.TREAT_IDS, 'voda']) {
        const key = Nest.factKey(id, sp);
        assert.ok(Nest.FACT_RE.test(key), `${id}|${sp}: ${key}`);
    }
});

test('viděné fakty jdou do účtu: parse je zachová, sloučení vezme oba a dřívější den, cizí klíče zahodí', () => {
    const a = Nest.parse({ ...seeded(creature()), nap: { pruvodce: ago(5), 'fakt:rasy': at(2), 'fakt:Spatne': at(1), divne: at(1) } });
    assert.deepEqual(a.nap, { pruvodce: ago(5), 'fakt:rasy': at(2) });
    const b = Nest.parse({ ...seeded(creature()), nap: { 'fakt:rasy': at(1), 'fakt:sova': at(3) } });
    const merged = Nest.merge(a, b);
    assert.equal(merged.nap['fakt:rasy'], at(1));
    assert.equal(merged.nap['fakt:sova'], at(3));
    assert.equal(merged.nap.pruvodce, ago(5));
    assert.equal(Nest.parse(JSON.parse(JSON.stringify(merged))).nap['fakt:sova'], at(3));
    assert.equal(Nest.seeHint(a, 'fakt:Spatne', D0).ok, false);
});

test('UI: bublina s faktem po pamlsku i u misky s vodou jde přes factOnce (nap), krátké reakce zůstávají', () => {
    const src = readSource('nest-pece-ui.js');
    assert.match(src, /const factOnce = \(itemId, sp, text\)/);
    assert.match(src, /result\.treat \? factOnce\(itemId, sp, Nest\.treatFact\(itemId, sp\)\)/);
    assert.match(src, /factOnce\('voda', sp, Nest\.waterOf\(sp\)\.fact\)/);
    assert.doesNotMatch(src, /toast\(`Mudrlant: \$\{Nest\.(treatFact|waterOf)/);
    assert.match(src, /react\(CARE_FX\[need\]/);
    assert.match(readSource('nest-zasoba-ui.js'), /data-zasoba-fact/);
});
