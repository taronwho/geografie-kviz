// Balíček od Mudrlanta v okně (nest-balicek-ui.js, docs/sovicka/34b-mudrlant.md): skupiny předmětů pokrývají celé ITEMS, okno rozbalení
// (zavřené, otevřené s věcmi a peříčky, věta o proměně na peříčka), skládačka správce (přidat, odebrat, nejvýš 12 druhů, peříčka) a sdílený výběr předmětů do ceny na Burze.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Ui = require('../nest-balicek-ui.js');

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const h = { esc, img: (src, cls) => `<img src="${src}" class="${cls}">`, feather: () => '<img src="pericko">', BTN: 'btn', BTN_SOFT: 'soft', SEL: 'sel', INPUT: 'inp', Nest };

test('skupiny: každý předmět v právě jedné skupině', () => {
    for (const id of Nest.ITEM_IDS) assert.equal(Ui.GROUPS.filter(([, , t]) => t(Nest.ITEMS[id])).length, 1, id);
    assert.equal(Ui.groupOf(Nest.ITEMS.vitaminy), 'vitaminy');
    assert.equal(Ui.groupOf(Nest.ITEMS.brouci), 'jidlo');
    assert.equal(Ui.groupOf(Nest.ITEMS.mech), 'material');
});

test('okno rozbalení: zavřené, pak věci a peříčka; věta o proměně jen při přebytku', () => {
    const shut = Ui.unwrapHtml(h, { box: { f: 10, i: { mak: 2 } }, got: { f: 10, i: { mak: 2 } }, note: 'Pro <tebe>', open: false });
    assert.match(shut, /data-box-unwrap="shut"/);
    assert.match(shut, /data-box-open/);
    assert.match(shut, /„Pro &lt;tebe>“/);
    assert.doesNotMatch(shut, /data-box-tile/, 'obsah se ukáže až po rozbalení');
    const open = Ui.unwrapHtml(h, { box: { f: 10, i: { mak: 2, vitaminy: 1 } }, got: { f: 25, i: { mak: 2, vitaminy: 1 } }, open: true });
    assert.deepEqual([...open.matchAll(/data-box-tile="([^"]+)"/g)].map(m => m[1]), ['f', 'mak', 'vitaminy']);
    assert.match(open, /25×/);
    assert.match(open, /3 věci a 25 peříček/);
    assert.match(open, /data-box-changed/);
    assert.match(open, /data-box-done/);
    assert.doesNotMatch(Ui.unwrapHtml(h, { box: { f: 10, i: { mak: 2 } }, got: { f: 10, i: { mak: 2 } }, open: true }), /data-box-changed/);
    for (const html of [shut, open]) { assert.doesNotMatch(html, /style=/); assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), /…|\.\.\./); }
});

test('skládačka: přidat, sečíst, odebrat, nejvýš 12 druhů, peříčka v mezích', () => {
    let f = { box: { f: 0, i: {} }, item: 'vitaminy', n: '3', error: '' };
    f = Ui.addItem(Nest, f);
    f = Ui.addItem(Nest, { ...f, n: 98 });
    assert.deepEqual(f.box.i, { vitaminy: Nest.BOX_N_MAX });
    f = Ui.delItem(f, 'vitaminy');
    assert.deepEqual(f.box.i, {});
    for (const id of Nest.ITEM_IDS.slice(0, 12)) f = Ui.addItem(Nest, { ...f, item: id, n: 1 });
    const over = Ui.addItem(Nest, { ...f, item: Nest.ITEM_IDS[12] });
    assert.match(over.error, /nejvýš 12 druhů/);
    assert.equal(Object.keys(over.box.i).length, 12);
    assert.equal(Ui.setFeathers(Nest, f, '99999').box.f, Nest.BOX_F_MAX);
    assert.equal(Ui.setFeathers(Nest, f, '-4').box.f, 0);
    const html = Ui.composerHtml(h, { ...f, item: Nest.ITEM_IDS[12] });
    assert.doesNotMatch(Ui.composerHtml(h, f), /data-box-add disabled/, 'předmět, který v balíčku je, jde přidat dál');
    assert.equal((html.match(/data-box-del=/g) || []).length, 12);
    assert.match(html, /data-box-add disabled/, 'plný balíček nový druh nepřidá');
    assert.equal((html.match(/<optgroup/g) || []).length, Ui.GROUPS.length);
    assert.equal((html.match(/<option /g) || []).length, Nest.ITEM_IDS.length);
    assert.match(Ui.previewHtml(h, null), /Zatím prázdný/);
    assert.match(Ui.previewHtml(h, { f: 5, i: {} }), /5 peříček[^]*data-box-surprise/);
});

test('výběr předmětů do ceny na Burze: všechny předměty po skupinách, nejvýš 6 druhů, počet do 9999, odebrání klepnutím', () => {
    const cfg = (items, item = 'brouci') => ({ key: 'mkt-cena', items, item, n: 1, nMax: Nest.MARKET_N_MAX, kindsMax: Nest.MARKET_KINDS_MAX, add: 'Přidat k ceně', clear: 'Bez věcí', hint: 'Vyber předmět' });
    const empty = Ui.pickerHtml(h, cfg({}));
    assert.equal((empty.match(/<option /g) || []).length, Nest.ITEM_IDS.length);
    assert.equal((empty.match(/<optgroup/g) || []).length, Ui.GROUPS.length);
    for (const attr of ['data-mkt-cena-item', 'data-mkt-cena-n', 'data-mkt-cena-add', 'data-mkt-cena-items', 'data-mkt-cena-hint', 'max="9999"']) assert.ok(empty.includes(attr), attr);
    assert.doesNotMatch(empty, /data-mkt-cena-clear|style=/);
    let items = {};
    for (const [id, n] of [['brouci', 12], ['sala', 1], ['venecek', '2'], ['vlna', 50000], ['decka', 1], ['lekarnicka', 1]]) {
        const r = Ui.pickAdd(Nest, items, id, n, Nest.MARKET_KINDS_MAX, Nest.MARKET_N_MAX);
        assert.equal(r.error, '', id);
        items = r.items;
    }
    assert.deepEqual(items, { brouci: 12, sala: 1, venecek: 2, vlna: 9999, decka: 1, lekarnicka: 1 });
    assert.equal(Ui.pickAdd(Nest, items, 'brouci', 3, Nest.MARKET_KINDS_MAX, Nest.MARKET_N_MAX).items.brouci, 15, 'stejný předmět se sečte');
    const over = Ui.pickAdd(Nest, items, 'mech', 1, Nest.MARKET_KINDS_MAX, Nest.MARKET_N_MAX);
    assert.deepEqual([over.items, over.error], [items, 'V ceně je nejvýš 6 druhů předmětů.']);
    const full = Ui.pickerHtml(h, cfg(items, 'mech'));
    assert.match(full, /data-mkt-cena-add disabled/);
    assert.deepEqual([...full.matchAll(/data-mkt-cena-del="([^"]+)"/g)].map(m => m[1]), Object.keys(items));
    assert.match(full, /data-mkt-cena-clear/);
    assert.doesNotMatch(full, /data-mkt-cena-hint/);
    assert.doesNotMatch(Ui.pickerHtml(h, cfg(items, 'sala')), /data-mkt-cena-add disabled/);
    assert.deepEqual(Ui.pickDel(items, 'sala'), { brouci: 12, venecek: 2, vlna: 9999, decka: 1, lekarnicka: 1 });
    assert.ok(Nest.cleanPrice({ f: 1, i: items }), 'co výběr složí, projde cleanPrice');
    assert.doesNotMatch(full.replace(/<[^>]+>/g, ' '), /…|\.\.\./);
});

test('blok 68: balíček na Burze: nadpis okna rozbalení, obsah v Koupit? jako dlaždice, náhled se zaškrtávátkem Balíček překvapení', () => {
    // Okno rozbalení po koupi či vyhrané dražbě má vlastní nadpis, jinak dárkový
    assert.match(Ui.unwrapHtml(h, { box: { f: 5, i: {} }, got: { f: 5, i: {} }, open: false, head: 'Balíček z Burzy je tvůj' }), /data-box-head[^>]*>Balíček z Burzy je tvůj</);
    assert.match(Ui.unwrapHtml(h, { box: { f: 5, i: {} }, got: { f: 5, i: {} }, open: false }), /data-box-head[^>]*>Mudrlant ti posílá balíček</);
    // Obsah bez překvapení: peříčka a věci jako dlaždice s počtem, slovy pro čtečku; prázdný (překvapení) nic
    const tiles = Ui.contentsHtml(h, { f: 20, i: { brouci: 5, vitaminy: 1 }, e: [], k: [], p: [] }, 'abcdef01-2345-4678-89ab-cdef01234567');
    assert.match(tiles, /data-box-contents aria-label="Uvnitř: 6 věcí a 20 peříček"/);
    assert.deepEqual([...tiles.matchAll(/data-box-tile="([^"]+)"/g)].map(m => m[1]).sort(), ['brouci', 'f', 'vitaminy']);
    assert.match(tiles, /20×/);
    assert.equal(Ui.contentsHtml(h, null, 'abcdef01-2345-4678-89ab-cdef01234567'), '');
    // Náhled na Burze: místo názvu zaškrtávátko (head), věta pod obsahem (foot), Překvapení jen ikonou s popiskem
    const market = Ui.previewHtml(h, { f: 5, i: {} }, '', { head: '<label data-mudr-surprise>Balíček překvapení</label>', foot: '<span data-mudr-surprise-hint>Obsah nebude na Burze vidět</span>' });
    assert.match(market, /data-mudr-surprise>Balíček překvapení[^]*5 peříček[^]*Obsah nebude na Burze vidět[^]*data-box-surprise aria-label="Překvapení: náhodný obsah"/);
    assert.doesNotMatch(market, /data-box-title/);
    assert.match(Ui.previewHtml(h, { f: 5, i: {} }), /data-box-title[^>]*>Balíček od Mudrlanta<[^]*Překvapení<\/button>/);
    for (const html of [tiles, market]) assert.doesNotMatch(html, /style=/);
});
