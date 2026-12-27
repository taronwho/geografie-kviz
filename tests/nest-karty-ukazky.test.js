// Ukázky stylů karet ve výběrech (docs/sovicka/144-ukazky-karet.md): každý styl má hotový obrázek a místo pro tvora, žádný obrázek nezbývá
// a ve výběru stylu se nekreslí skutečné karty. Nový styl bez ukázky = pustit node scripts/karty-ukazky.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Ukazky = require('../nest-karty-ukazky.js');
const KartaUi = require('../nest-burza-karta-ui.js');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'icons', 'karty', 'ukazky');
const STYLES = Nest.Cards.STYLE_IDS;

test('každý styl karty má ukázku a místo pro tvora, nic nezbývá', () => {
    assert.deepEqual(Object.keys(Ukazky.MISTA).sort(), [...STYLES].sort(), 'chybí nebo přebývá: node scripts/karty-ukazky.js');
    assert.deepEqual(fs.readdirSync(DIR).sort(), STYLES.map(s => `${s}.webp`).sort());
    let sum = 0;
    for (const s of STYLES) {
        const size = fs.statSync(path.join(ROOT, Ukazky.file(s))).size;
        assert.ok(size > 1000 && size < 24000, `${s}: ${size} B`);
        sum += size;
        const [x, y, w, h] = Ukazky.MISTA[s];
        assert.ok(w > 20 && w <= 100 && h > 15 && h <= 80, `${s}: rozumně velký tvor`);
        assert.ok(x > -15 && y > -15 && x + w < 115 && y + h < 100, `${s}: tvor je na kartě`);
    }
    assert.ok(sum < 2.4e6, `dohromady ${Math.round(sum / 1024)} kB`);
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (const s of Ukazky.BARVA) assert.ok(STYLES.includes(s) && css.includes(`.hn-ukazka-${s} {`), `${s}: barva tvora v CSS`);
});

test('ukázka: obrázek stylu líně, tvor na svém místě, bez inline stylů', () => {
    const html = Ukazky.html('zlato', 'icons/hnizdo/hnizdo-sycek-5.webp', 'x');
    assert.match(html, /^<span data-ukazka="zlato" class="hn-ukazka x" aria-hidden="true"><img src="icons\/karty\/ukazky\/zlato\.webp"[^>]*loading="lazy"/);
    assert.match(html, /<svg viewBox="0 0 100 140"[^>]*><image href="icons\/hnizdo\/hnizdo-sycek-5\.webp" x="[\d.-]+" y="[\d.]+" width="[\d.]+" height="[\d.]+"\/><\/svg><\/span>$/);
    assert.doesNotMatch(html, /style=/);
    assert.equal(Ukazky.html('neznamy', 'x'), '');
    assert.equal(Ukazky.html('constructor', 'x'), '');
});

test('malá karta: do nakreslení je vidět ukázka, dlaždice výběru zůstane ukázkou', () => {
    const spec = { key: 'nahled|sycek|zlato', card: { sp: 'sycek', s: 'zlato' } };
    const drawn = KartaUi.thumbHtml(Nest, spec, '', { open: false });
    assert.match(drawn, /data-kn-thumb="nahled\|sycek\|zlato"/);
    assert.match(drawn, /data-ukazka="zlato" class="hn-ukazka hn-kn-ph"/);
    const still = KartaUi.thumbHtml(Nest, spec, '', { open: false, still: true });
    assert.match(still, /data-kn-still="nahled\|sycek\|zlato"/);
    assert.doesNotMatch(still, /data-kn-thumb=/, 'kreslení (paint) si jí nevšimne');
    const vyber = fs.readFileSync(path.join(ROOT, 'nest-mudrlant-vyber-ui.js'), 'utf8');
    assert.match(vyber, /cardPic\(cardOf\(form, kind, what, s\), 'hn-vyber-card', false, true\)/);
    const dev = fs.readFileSync(path.join(ROOT, 'nest-dev-ui.js'), 'utf8');
    assert.match(dev, /data-dev-card-thumb="\$\{esc\(style\)\}"[^`]*`?[^`]*MudrlantNestKartyUkazky\.html\(style/);
    assert.doesNotMatch(dev, /Card\.render/);
});
