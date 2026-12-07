// Balíček od Mudrlanta v okně (nest-balicek-ui.js, docs/sovicka/34b-mudrlant.md): skupiny předmětů pokrývají celé ITEMS, okno rozbalení
// (zavřené, otevřené s věcmi a peříčky, věta o proměně na peříčka), skládačka správce (přidat, odebrat, nejvýš 12 druhů, peříčka).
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
