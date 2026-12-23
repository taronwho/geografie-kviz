// Rozbalení dárku (nest-rozbaleni-ui.js, docs/sovicka/34c-rozbaleni-darku.md): zavřený dárek v obalu (obrázek, konfety, od koho,
// poznámka), obsah po rozbalení (balíček po dlaždicích, vejce se září a větou, co se vylíhne; barvu dospělého neprozradí ani
// u vejce, ani u mladého tvora, je to překvapení; tvor, karta, kde to je) a Hotovo; žádné inline styly (CSP) a žádný text nekončí třemi tečkami.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const BalicekUi = require('../nest-balicek-ui.js');
const BalickyUi = require('../nest-balicky-ui.js');
const Ui = require('../nest-rozbaleni-ui.js');

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const h = {
    esc, img: (src, cls, alt = '') => `<img src="${src}" alt="${esc(alt)}" class="${cls}">`, feather: () => '<img src="pericko">', BTN: 'btn', BTN_SOFT: 'soft', Nest, BalicekUi, BalickyUi,
    thumb: (c, cls) => `<span data-thumb class="${cls}"></span>`, cardThumb: (key, card, cls) => `<span data-card="${esc(key)}" class="${cls}"></span>`, styleName: (s) => `styl ${s}`
};
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const clean = (html) => {
    assert.doesNotMatch(html, /style="/, 'žádné inline styly (CSP)');
    assert.doesNotMatch(text(html), /…|\.\.\./, 'žádné tři tečky');
};

test('zavřený dárek: obal podle id (neznámý = Obyčejný), konfety, od koho a poznámka', () => {
    const shut = Ui.stageHtml(h, { wrap: 'vanoce', head: 'Dárek od Mudrlanta', note: 'Pro <tebe>' });
    assert.match(shut, /data-unwrap-gift="vanoce"/);
    assert.match(shut, /src="icons\/hnizdo\/darek-vanoce\.webp" alt="Vánoční obal"/);
    assert.equal((shut.match(/<i><\/i>/g) || []).length, Ui.CONFETTI);
    assert.match(shut, /id="nest-unwrap-title"[^>]*>Dárek od Mudrlanta</);
    assert.match(shut, /data-unwrap-note[^>]*>„Pro &lt;tebe>“/);
    assert.match(shut, /data-unwrap-reveal[^>]*aria-live="polite"><\/div>/, 'obsah až po rozbalení');
    clean(shut);
    assert.doesNotMatch(shut, /data-unwrap-from/, 'od Mudrlanta stačí nadpis');
    // Dárek od kamaráda: Obyčejný obal, jméno jako Od: v Dárcích (bez skloňování)
    const plain = Ui.stageHtml(h, { wrap: 'podzim', head: 'Dárek', from: 'Petr <Svoboda>' });
    assert.match(plain, /data-unwrap-gift="mudrlant"/);
    assert.match(plain, /darek-mudrlant\.webp" alt="Obyčejný obal"/);
    assert.match(plain, /data-unwrap-from[^>]*>Od: Petr &lt;Svoboda></);
    assert.doesNotMatch(plain, /data-unwrap-note/);
    clean(plain);
});

test('obsah: balíček po dlaždicích s Hotovo, bez druhého tlačítka a obrázku obalu', () => {
    const open = Ui.revealHtml(h, { kind: 'balicek', box: { f: 10, i: { mak: 2, vitaminy: 1 } }, got: { f: 25, i: { mak: 2, vitaminy: 1 } } });
    assert.match(open, /data-unwrap-open="balicek"/);
    assert.deepEqual([...open.matchAll(/data-box-tile="([^"]+)"/g)].map(m => m[1]), ['f', 'mak', 'vitaminy']);
    assert.match(open, /data-box-changed/);
    assert.equal((open.match(/data-unwrap-done/g) || []).length, 1);
    assert.doesNotMatch(open, /data-box-done|darek-od-sovy/);
    clean(open);
});

test('samotný balíček karet od Mudrlanta: velký obal se jménem a obsahem, s čímkoli navíc zase dlaždice', () => {
    const solo = Ui.revealHtml(h, { kind: 'balicek', got: { f: 0, i: {}, p: [{ key: 'liga|dar-1-0', t: 'cistyk' }] } });
    assert.match(solo, /data-box-tile="pack"/);
    assert.doesNotMatch(solo, /data-box-tiles/);
    assert.match(text(solo), /Pískový balíček 5 karet tvorů, bez vejce Balíček karet čeká v Hnízdě na otevření\. Hotovo/);
    clean(solo);
    const more = Ui.revealHtml(h, { kind: 'balicek', got: { f: 5, i: {}, p: [{ key: 'liga|dar-1-0', t: 'liga' }] } });
    assert.match(more, /data-box-tiles/);
});

test('obsah: vejce se září, co se vylíhne ani barvu dospělého neprozradí, i když vejce svůj druh zná', () => {
    const egg = { eg: { s: 'supinate', c: 'zelena' }, sp: 'dracek', hatched: false, gn: 0, grown: [], boost: [], col: 'pulnocni' };
    const html = Ui.revealHtml(h, { kind: 'egg', c: egg, where: 'Vejce je ve skladu vajec.' });
    assert.match(html, /data-unwrap-open="egg"/);
    assert.match(html, /hn-unwrap-eggglow/);
    // Přání hráče 23. 12. 2026: vylíhnutí musí být vždy překvapení (dřív „Vylíhne se Dráček.“)
    assert.match(html, /data-unwrap-hatch[^>]*>Co se z něj vylíhne, ukáže až líhnutí\.</);
    assert.doesNotMatch(html, /dráč|drač|dracek/i);
    // Barvu dospělého určil Mudrlant (col), hráči ji okno neprozradí: překvapení až v dospělosti (přání hráče 14. 12. 2026)
    assert.doesNotMatch(html, /data-unwrap-grown|V dospělosti|Půlnoční/);
    assert.match(html, /data-unwrap-where[^>]*>Vejce je ve skladu vajec\.</);
    clean(html);
    const plain = Ui.revealHtml(h, { kind: 'egg', c: { eg: { s: 'ovalne', c: 'hneda' }, hatched: false }, where: '' });
    assert.match(plain, /data-unwrap-hatch[^>]*>Co se z něj vylíhne, ukáže až líhnutí\.</);
    assert.doesNotMatch(plain, /data-unwrap-grown|data-unwrap-where/);
});

test('obsah: mladý tvor bez prozrazené barvy dospělého, karta s obrázkem a stylem', () => {
    const young = { sp: 'kalous', hatched: true, gn: 20, grown: [], boost: [], col: 'mesicni', name: 'Jiskra', eg: { s: 'ovalne', c: 'hneda' } };
    const html = Ui.revealHtml(h, { kind: 'mlady', c: young, where: 'Je v hnízdě.' });
    assert.match(html, /data-unwrap-what[^>]*>Jiskra</);
    assert.doesNotMatch(html, /data-unwrap-grown|V dospělosti|Měsíční/);
    assert.match(html, /data-unwrap-where[^>]*>Je v hnízdě\.</);
    clean(html);
    const card = Ui.revealHtml(h, { kind: 'karta', card: { sp: 'sycek', s: 'kronika', c: 'puvodni' }, cardKey: 'k1', where: 'Karta je ve Sbírce karet.' });
    assert.match(card, /data-card="k1" class="h-40 w-\[7\.15rem\]"/);
    assert.match(card, /data-unwrap-what[^>]*>Karta: /);
    assert.match(card, /data-unwrap-sub[^>]*>[^<]* · styl kronika/);
    clean(card);
});

test('ve všech obalech má okno třídu obalu a Hotovo jen jedno', () => {
    for (const id of Nest.WRAP_IDS) {
        const shut = Ui.stageHtml(h, { wrap: id, head: 'Dárek' });
        assert.match(shut, new RegExp(`data-unwrap-gift="${id}"`));
        clean(shut);
    }
    assert.equal(Ui.HATCH_TEXT, 'Co se z něj vylíhne, ukáže až líhnutí.');
    assert.equal(Ui.grownText, undefined, 'věta o barvě dospělého není');
});

test('barvu dospělého určenou Mudrlantem (presetCol) zná jen logika a okno Mudrlanta pro správce, hráčům ji nic neprozradí', () => {
    // Přání hráče 14. 12. 2026: barva v dárku (vejce, mladý tvor) je překvapení až v dospělosti, ani Burza a Historie ji neukážou
    const fs = require('node:fs');
    const path = require('node:path');
    const root = path.join(__dirname, '..');
    const users = fs.readdirSync(root).filter(f => f.endsWith('.js') && /presetCol\(/.test(fs.readFileSync(path.join(root, f), 'utf8')));
    assert.deepEqual(users.sort(), ['nest-mudrlant-ui.js', 'nest.js']);
});
