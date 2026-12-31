// Káď s vodou v Sovím lese (nest-kad-ui.js, docs/sovicka/150-ryba-kreveta-dinosauri.md): stojí v ní jen tvorové, kteří dýchají pod vodou,
// a dokud obrázky chybí, sedí na větvi jako dřív. Spuštění: node --test tests/nest-kad.test.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Kad = require('../nest-kad-ui.js');

const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const kad = Kad.create({ Nest, ART: Nest.ART, img: (src, cls) => `<img src="${src}" class="${cls}">`, cut: (mask, inner) => `<span data-cut="${mask}">${inner}</span>` });
const withKad = (fn) => { const { ready } = Kad; Kad.ready = true; try { fn(); } finally { Kad.ready = ready; } };

test('obrázky kádě: ready je zapnuté právě tehdy, když jsou oba soubory hotové', () => {
    const files = Kad.NAMES.map(name => path.join(ROOT, 'icons/hnizdo', `${name}.webp`));
    const done = files.filter(file => fs.existsSync(file));
    assert.equal(Kad.ready, done.length === files.length, 'po uložení obou obrázků přepni ready v nest-kad-ui.js na true');
    for (const file of done) assert.ok(fs.statSync(file).size < 40000, path.basename(file));
});

test('v kádi stojí jen kdo dýchá pod vodou, ve všech barvách, bez obrázků nikdo', () => {
    withKad(() => {
        assert.deepEqual(Nest.SPECIES_IDS.filter(kad.needs).sort(), ['axolotl', 'chobotnice', 'koi', 'konik', 'krevetka']);
        assert.ok(kad.needs('axolotl~modra'));
        assert.ok(!kad.needs('kareta') && !kad.needs('lochneska') && !kad.needs(''), 'kareta a Lochneska dýchají vzduch');
        assert.deepEqual(kad.files(['sycek', 'koi']), Kad.NAMES.map(name => `${Nest.ART}/${name}.webp`));
        assert.deepEqual(kad.files(['sycek']), []);
    });
    const { ready } = Kad;
    Kad.ready = false;
    try {
        assert.ok(!kad.needs('koi'));
        assert.equal(kad.wrap('koi', '<b></b>'), '<b></b>');
        assert.deepEqual(kad.files(['koi']), []);
    } finally { Kad.ready = ready; }
});

test('tvor je před zadní stěnou a za přední: v lese se světlem scény, pod prstem jako samolepka', () => {
    withKad(() => {
        for (const html of [kad.wrap('koi', '<b>tvor</b>')]) {
            const order = ['data-kad="vzadu"', '<b>tvor</b>', 'data-kad="vpredu"'].map(part => html.indexOf(part));
            assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], html);
            assert.doesNotMatch(html, /style=/);
        }
        // Přední vrstva ve scéně: celý obrázek oříznutý maskou přední stěny
        assert.match(kad.wrap('koi', ''), /data-cut="[^"]*kad-les-predek\.webp"><img src="[^"]*kad-les\.webp"/);
        assert.equal(kad.wrap('sycek', '<b></b>'), '<b></b>');
    });
});

test('rozměry kádě: skript, styl i kód mají stejná čísla', () => {
    const script = read('scripts/hnizdo-kad.py');
    const css = read('src/input.css');
    assert.match(script, new RegExp(`FRAME_W, FRAME_H = ${Kad.FRAME.w}, ${Kad.FRAME.h}\\n`));
    assert.match(script, new RegExp(`WATER_Y = ${Kad.FRAME.water} `));
    assert.match(script, new RegExp(`BOTTOM_Y = ${Kad.FRAME.bottom} `));
    const [, width, bottom] = css.match(new RegExp(`\\.hn-kad \\{ left: -8%; width: (\\d+)%; aspect-ratio: ${Kad.FRAME.w} / ${Kad.FRAME.h}; bottom: ([\\d.]+)%; \\}`));
    // Dno kádě v 91 % výšky větve (box tvora je čtverec)
    const floor = 100 - Number(bottom) - Number(width) * (Kad.FRAME.h - Kad.FRAME.bottom) / Kad.FRAME.w;
    assert.ok(Math.abs(floor - 91) < 0.1, `dno ${floor}`);
    assert.ok(css.includes(`.hn-v-kadi { transform: ${Kad.POSE}; transform-origin: 50% 88%; }`), 'poloha tvora v kádi');
    // Les, kopie pod prstem, cesta do lesa i stahování předem počítají s kádí
    const les = read('nest-les-ui.js');
    assert.ok(les.includes('(les ? kad.wrap : (look, inner) => inner)(Nest.lookOf(c)') && les.includes("(ctx.kraj === 'les' ? kad.wrap : (look, inner) => inner)(d.sp, liveOwlCut("));
    assert.ok(read('nest-prechody-ui.js').includes('kad.wrap(owl.sp'));
    assert.ok(read('nest-ui.js').includes('kad.files('));
});
