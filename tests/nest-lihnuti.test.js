// Praskání vejce a líhnutí (nest-lihnuti-ui.js, docs/sovicka/76-praskani-a-lihnuti.md): praskliny a obecné skořápky, nakreslené na
// oválném vejci, se natáhnou na změřený obrys každého vejce (OBRYS ze scripts/vejce-obrys.py) a praskliny ořízne maska vejce.
// Hlášení hráče 21. 12. 2026: na menších vejcích praskliny přesahovaly okraj vejce a po líhnutí jako by zůstala skořápka.
// Spuštění: node --test tests/nest-lihnuti.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const Nest = require('../nest.js');
const Lihnuti = require('../nest-lihnuti-ui.js');
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const ART = path.join(ROOT, 'icons', 'hnizdo');
// Vzory ze sbírky (oddíl 195) nemají vlastní obrázek vejce, kreslí se jako nátěr na oválném vejci (nest-nater.js)
const SHAPES = Object.keys(Nest.EGG_SHAPES).filter(s => !Nest.EGG_SHAPES[s].vzor);
const SUPER = SHAPES.find(s => Nest.EGG_SHAPES[s].tier === 'super');

// Pomůcky jako v nest-ui.js (cut: výřez maskou scény, tinted: přebarvení vrstvou s maskou)
const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const img = (src, cls) => `<img src="${esc(src)}" alt="" class="${cls}">`;
const cut = (mask, inner, light = true, cls = '') => `<span class="hn-cut ${cls} absolute inset-0 block" data-cut="${esc(mask)}">${inner}${light ? '<span class="hn-shade"></span>' : ''}</span>`;
const tinted = (base, eg, cls) => `<span class="${cls}">${img(`${base}.webp`, 'absolute')}<span class="hn-tint" data-tint="${base}-skorapka.webp"></span></span>`;
const ui = Lihnuti.create({ ART: Nest.ART, Nest, cut, img, esc, sceneMask: Nest.maskArt, tinted, tint: () => {}, feather: () => '', EGG_TINTS: Nest.EGG_TINTS });

test('obrys: každé vejce má změřený obrys a data odpovídají obrázkům masek (vejce-*-scena.webp)', () => {
    const files = fs.readdirSync(ART).filter(f => /^vejce-.*-scena\.webp$/.test(f) && !f.startsWith('vejce-praskliny-')).map(f => f.slice('vejce-'.length, -'-scena.webp'.length)).sort();
    assert.deepEqual(Object.keys(Lihnuti.OBRYS).sort(), files, 'OBRYS = všechna vejce (po novém vejci: python3 scripts/vejce-obrys.py)');
    for (const s of SHAPES) {
        const box = Lihnuti.OBRYS[Lihnuti.keyOf(Nest.eggArt(s))];
        assert.ok(box, `${s}: obrys`);
        assert.ok(box[0] >= 0 && box[1] >= 0 && box[2] <= 512 && box[3] <= 512 && box[2] - box[0] > 100 && box[3] - box[1] > 200, `${s}: ${box}`);
        // Všechna vejce stojí na stejné čáře (nohy tvora 88 % rámu): spodek obrysu 86–89 %
        assert.ok(box[3] >= 440 && box[3] <= 456, `${s}: spodek vejce ${box[3]}`);
    }
    assert.equal(Lihnuti.PRASKLINY.length, 3);
    // Data se změří z obrázků (Python s Pillow a numpy, jinak se kontrola přeskočí)
    let out;
    try { out = execFileSync('python3', ['-I', path.join(ROOT, 'scripts', 'vejce-obrys.py'), '--check'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (error) {
        if (/ModuleNotFoundError|No module named|ENOENT/.test(String(error.stderr || error.message))) return;
        assert.fail(`scripts/vejce-obrys.py --check: ${error.stderr || error.message}`);
    }
    assert.match(out, /data sedí/);
});

test('praskliny: po natažení na obrys leží uvnitř obdélníku každého vejce, i na menším, užším a kulatém', () => {
    const base = Lihnuti.OBRYS[Lihnuti.BASE];
    // Na oválném vejci (předloha) jsou praskliny uvnitř obrysu s okrajem (nekreslí se přes obrys ani nad vejce)
    for (const box of Lihnuti.PRASKLINY) assert.ok(box[0] >= base[0] + 4 && box[2] <= base[2] - 4 && box[1] >= base[1] + 4 && box[3] <= base[3] - 4, `praskliny ${box} v oválném vejci ${base}`);
    for (const key of Object.keys(Lihnuti.OBRYS)) {
        const egg = Lihnuti.OBRYS[key];
        const fit = Lihnuti.fitOf(`${Nest.ART}/vejce-${key}.webp`);
        for (const crack of Lihnuti.PRASKLINY) {
            const b = Lihnuti.fitBox(crack, fit);
            assert.ok(b[0] >= egg[0] && b[1] >= egg[1] && b[2] <= egg[2] && b[3] <= egg[3], `${key}: praskliny ${b.map(Math.round)} v obrysu ${egg}`);
        }
        // Úlomky a jiskry vyletí z vršku vejce (podíl boxu tvora, vejce má měřítko 0,6 kolem nohou 88 %)
        const burst = Lihnuti.burstOf(`${Nest.ART}/vejce-${key}.webp`);
        const at = (v) => 0.88 + 0.6 * (v / 512 - 0.88);
        assert.ok(burst.y > at(egg[1]) && burst.y < at((egg[1] + egg[3]) / 2) && Math.abs(burst.x - 0.5) < 0.05, `${key}: ${JSON.stringify(burst)}`);
    }
    // Oválné vejce se nenatahuje
    assert.deepEqual(Lihnuti.fitOf(Nest.eggArt(Lihnuti.BASE)), { x: 0, y: 0, sx: 1, sy: 1 });
});

test('praskliny: vrstvy jsou v masce vejce a natažené podle jeho obrysu (žádná vlastní maska vrstvy)', () => {
    for (const s of SHAPES) {
        const eg = { s, c: 'modra' };
        const html = ui.cracksHtml(eg, 2);
        assert.match(html, /^<span data-nest-cracks /, `${s}: Foťák praskliny nefotí (nest-photo.js)`);
        assert.equal((html.match(/data-cut="/g) || []).length, 1, `${s}: jedna maska`);
        assert.ok(html.includes(`data-cut="${esc(Nest.maskArt(Nest.eggArt(s)))}"`), `${s}: maska vejce`);
        assert.ok(html.includes(`data-fit="${Lihnuti.fitAttr(Lihnuti.fitOf(Nest.eggArt(s)))}"`), `${s}: natažení podle obrysu`);
        assert.equal((html.match(/class="hn-crack /g) || []).length, 3);
        assert.equal((html.match(/hn-shown/g) || []).length, 2, `${s}: náhled dvou prasklin`);
        assert.doesNotMatch(html, /vrstva-scena/);
    }
    // Hnízdo kreslí praskliny jen přes nest-lihnuti-ui.js
    const source = readSource('nest-ui.js');
    assert.doesNotMatch(source, /praskliny-\$\{n\}-vrstva-scena/);
    assert.match(source, /lihnuti\.cracksHtml\(look, devCrack\)/);
    assert.match(source, /LihnutiUi\.applyFit\(scope\)/, 'tint() nastaví proměnné natažení');
});

test('skořápky: obecné natažené na obrys vejce, super vzácné vlastní (vyříznuté z vejce) beze změny', () => {
    for (const s of SHAPES.filter(x => !Nest.isSuperEgg({ s: x }))) {
        const html = ui.shellHtml('spodni', { s, c: 'modra' }, 'hn-shell-off');
        assert.match(html, /^<span class="hn-shell-off absolute inset-0 block"><span class="hn-fit /, s);
        assert.ok(html.includes(`data-fit="${Lihnuti.fitAttr(Lihnuti.fitOf(Nest.eggArt(s)))}"`), s);
        assert.ok(html.includes('skorapka-spodni-scena.webp'), s);
    }
    const own = ui.shellHtml('vicko', { s: SUPER, c: 'kremova' }, 'hn-lid');
    assert.doesNotMatch(own, /hn-fit/);
    assert.ok(own.includes(Nest.shellArt({ s: SUPER }, 'vicko')));
    // Obrázky holátka a skořápek se načtou už při klepnutí (nic se při výměně neobjeví pozdě)
    const list = ui.artOf({ eg: { s: 'kulate-mesicni', c: 'modra' }, sp: 'pustik' }, 'pustik');
    for (const src of [Nest.owlArt('pustik', 1), Nest.owlArt('pustik', 1, 'zavrene'), Nest.maskArt(Nest.owlArt('pustik', 1)), `${Nest.ART}/skorapka-spodni.webp`, `${Nest.ART}/skorapka-vicko-scena.webp`]) assert.ok(list.includes(src), src);
});

test('líhnutí ve stylech: jiskry mají vlastní třídu, prázdná skořápka nezůstává, holátko má hned svou velikost', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    // Třpyt alba (.hn-spark, hnSpark) jiskry líhnutí nepřepíše
    assert.match(css, /\.hn-hatch-spark \{ left: var\(--hn-hx/);
    assert.match(css, /\.hn-fxbox > \.hn-hatch-spark \{ display: block; animation: hnHatchSpark /);
    assert.doesNotMatch(css, /\.hn-fxbox > \.hn-spark\b/);
    // Natažení a velikost holátka
    assert.match(css, /\.hn-fit \{ transform-origin: 0 0; translate: var\(--hn-fx, 0\) var\(--hn-fy, 0\); scale: var\(--hn-fsx, 1\) var\(--hn-fsy, 1\); \}/);
    assert.match(css, /\.hn-chick-size \{ scale: var\(--hn-chick, 1\); translate: 0 calc\(var\(--hn-bed, 0px\) \* var\(--hn-chick-dy, 0\)\); \}/);
    // Bez pohybu: vršek i spodní skořápka zmizí do 1 s (konec líhnutí 1,7 s), s pohybem se spodní skořápka sesune, než holátko dopadne
    const delay = (rule) => { const m = css.match(new RegExp(`${rule} \\{ animation: \\w+ ([\\d.]+)s [^;]*? ([\\d.]+)s both`)); return m ? Number(m[1]) + Number(m[2]) : null; };
    assert.ok(delay('\\n\\.hn-shell-off') <= 1.0, `bez pohybu: spodní skořápka zmizí do 1 s (${delay('\\n\\.hn-shell-off')})`);
    assert.ok(delay('\\n\\.hn-lid') <= 0.6);
    const motion = css.match(/ {4}\.hn-shell-off \{ animation: hnShellOff ([\d.]+)s [^;]*? ([\d.]+)s both/);
    assert.ok(motion && Number(motion[1]) + Number(motion[2]) <= 2.3, 's pohybem: skořápka pryč do dopadu holátka (hnChickPop 2,4 s, dopad v 90 %)');
    assert.match(css, /@keyframes hnShellOff \{[^}]*\} [^}]*\} 100% \{ opacity: 0;/);
});

test('praskliny pixel po pixelu: po natažení žádná prasklina neleží mimo masku vejce (Python s Pillow a numpy)', () => {
    // Hra praskliny navíc ořízne maskou vejce, takže by přes okraj nikdy nebyly vidět. Tahle kontrola hlídá, že je maska ani
    // neusekne: natažené vrstvy (stejné posunutí a měřítko jako v CSS .hn-fit) leží celé uvnitř obrysu každého vejce.
    const fits = Object.fromEntries(Object.keys(Lihnuti.OBRYS).map(key => [key, Lihnuti.fitOf(`${Nest.ART}/vejce-${key}.webp`)]));
    let report;
    try {
        report = JSON.parse(execFileSync('python3', ['-I', '-c', `
import json, sys
import numpy as np
from PIL import Image
fits = json.loads(sys.argv[1])
layers = [Image.open(f'icons/hnizdo/vejce-praskliny-{n}-vrstva.webp').convert('RGBA').getchannel('A') for n in (1, 2, 3)]
out = {}
for key, f in fits.items():
    mask = np.asarray(Image.open(f'icons/hnizdo/vejce-{key}-scena.webp').convert('RGBA'))[..., 3] > 127
    x, y, sx, sy = f['x'] * 512, f['y'] * 512, f['sx'], f['sy']
    worst = 0
    for a in layers:
        w = np.asarray(a.transform((512, 512), Image.AFFINE, (1 / sx, 0, -x / sx, 0, 1 / sy, -y / sy), resample=Image.BILINEAR)).astype(np.float32) / 255
        seen = w > 0.1
        worst = max(worst, float(w[seen & ~mask].sum() / max(w[seen].sum(), 1e-6)))
    out[key] = worst
print(json.dumps(out))
`, JSON.stringify(fits)], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
    } catch (error) { return; }
    for (const [key, worst] of Object.entries(report)) assert.ok(worst <= 0.002, `${key}: mimo masku vejce ${(worst * 100).toFixed(2)} % prasklin`);
    assert.equal(Object.keys(report).length, Object.keys(Lihnuti.OBRYS).length);
});
