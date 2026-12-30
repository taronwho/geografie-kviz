// Nátěr realistického vejce (nest-nater.js, docs/sovicka/82-realisticka-vejce.md): přání uživatele 22. 12. 2026 „Jak to je, zůstane tvar
// a opravdu se jen přebarví? Třeba u vážky, aby najednou nebylo kulaté místo protáhlého“. Nabarvené vejce s c.re má vždy obrázek,
// obrys, velikost a místo přírodního vejce svého druhu, mění se jen barva a vzor. Vejce bez c.re a super vzácná jsou beze změny.
// Spuštění: node --test tests/nest-nater.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const Nest = require('../nest.js');
const Nater = require('../nest-nater.js');
const Lihnuti = require('../nest-lihnuti-ui.js');
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const has = (src) => fs.existsSync(path.join(ROOT, src));
const PATTERNS = [...new Set(Object.keys(Nest.EGG_SHAPES).filter(s => !Nest.EGG_SHAPES[s].sp).map(Nater.patternOf))];
const egg = (sp, s, n = 1, c = 'modra') => ({ eg: { s, c }, re: { s: sp, t: Nest.SPECIES[sp].tier, n, k: 0, p: 0, v: 1 } });

test('každý druh s přírodním vejcem má podklad pro nátěr a řádek v tabulce, každý vzor svou vrstvu (nový druh: python3 scripts/vejce-nater.py)', () => {
    const dir = path.join(ROOT, 'icons', 'hnizdo');
    const files = fs.readdirSync(dir);
    const natural = files.map(f => f.match(/^vejce-prirodni-([a-z]+)\.webp$/)).filter(Boolean).map(m => m[1]).sort();
    assert.deepEqual(Object.keys(Nater.EGGS).sort(), natural, 'tabulka EGGS = všechna přírodní vejce');
    for (const sp of Nest.REAL_IDS) {
        const row = Nater.EGGS[sp];
        assert.ok(row && row.length === 10, sp);
        assert.ok(has(`icons/hnizdo/vejce-prirodni-${sp}-skorapka.webp`), `${sp}: skořápka`);
        assert.equal(has(`icons/hnizdo/vejce-prirodni-${sp}-podklad.webp`), row[8] === 1, `${sp}: podklad pod vzor mají jen vejce s vlastní kresbou`);
        const [x0, y0, x1, y1, X0, Y0, X1, Y1] = row;
        assert.ok(X0 < x0 && Y0 < y0 && X1 > x1 && Y1 > y1 && X0 >= 0 && Y0 >= 0 && X1 <= 512 && Y1 <= 512, `${sp}: skořápka uvnitř samolepky`);
    }
    const layers = files.map(f => f.match(/^nater-([a-z]+)\.webp$/)).filter(Boolean).map(m => m[1]).sort();
    assert.deepEqual(layers, PATTERNS.filter(p => p !== 'hladke').sort(), 'jedna vrstva na vzor');
});

// Vzory v plných barvách (nest-vzory.js) si nechávají barvy malby, ostatní mají barvu nátěru
const tone = (pattern) => (Nest.Vzory.COLORED.includes(pattern) ? '#808080' : Nest.EGG_TINTS.modra[1]);
test('tvar se nátěrem nemění: obrázek, obrys, skořápky, měřítko i místo prasklin jsou stejné jako u přírodního vejce', () => {
    for (const sp of Nest.REAL_IDS) {
        const natural = Nest.eggLook(egg(sp, 'ovalne-hladke', 0));
        assert.equal(natural.r, sp);
        assert.deepEqual(Nest.eggLayers(natural), [], `${sp}: přírodní vejce bez nátěru`);
        const art = Nest.lookArt(natural);
        for (const s of Object.keys(Nest.EGG_SHAPES).filter(id => !Nest.EGG_SHAPES[id].sp)) {
            const look = Nest.eggLook(egg(sp, s));
            assert.deepEqual(look, { s, c: 'modra', o: sp });
            assert.equal(Nest.lookArt(look), art, `${sp} ${s}`);
            assert.equal(Nest.maskArt(Nest.lookArt(look)), Nest.maskArt(art));
            for (const part of ['spodni', 'vicko']) assert.equal(Nest.shellArt(look, part), Nest.shellArt(natural, part));
            assert.equal(Lihnuti.sizeOf(Nest.lookArt(look)), Lihnuti.sizeOf(art));
            assert.deepEqual(Lihnuti.fitOf(Nest.lookArt(look)), Lihnuti.fitOf(art));
            const layers = Nest.eggLayers(look);
            const pattern = Nater.patternOf(s);
            assert.equal(layers.length, pattern === 'hladke' ? 1 : 2, `${sp} ${s}`);
            for (const l of layers) for (const src of [l.mask, l.shade].filter(Boolean)) assert.ok(has(src), src);
            assert.equal(layers[0].color, Nest.EGG_TINTS.modra[0]);
            assert.match(layers[0].mask, new RegExp(`/vejce-prirodni-${sp}-${pattern !== 'hladke' && Nater.EGGS[sp][8] ? 'podklad' : 'skorapka'}\\.webp$`));
            if (layers[1]) {
                assert.equal(layers[1].color, tone(pattern));
                assert.equal(layers[1].mask, `icons/hnizdo/nater-${pattern}.webp`);
                assert.equal(layers[1].shade, layers[0].mask, `${sp}: vzor ořízne a vystínuje skořápka druhu`);
            }
        }
    }
});

test('vzor pokryje celou skořápku každého druhu a není zmáčknutý', () => {
    const { STD, SIZE, STRETCH } = Nater;
    for (const sp of Nest.REAL_IDS) {
        const [x, y, w, h] = Nater.fitOf(sp);
        const [x0, y0, x1, y1] = Nater.EGGS[sp];
        const box = [x * SIZE + STD[0] * w, y * SIZE + STD[1] * h, x * SIZE + STD[2] * w, y * SIZE + STD[3] * h];
        assert.ok(box[0] <= x0 + 0.1 && box[1] <= y0 + 0.1 && box[2] >= x1 - 0.1 && box[3] >= y1 - 0.1, `${sp}: ${box} proti ${[x0, y0, x1, y1]}`);
        assert.ok(Math.max(w / h, h / w) <= STRETCH + 0.001, `${sp}: natažení ${w} × ${h}`);
    }
});

test('vejce bez re a super vzácná vejce beze změny', () => {
    const old = { eg: { s: 'protahle-plamenove', c: 'zlata' } };
    assert.equal(Nest.eggLook(old), old.eg);
    assert.equal(Nest.lookArt(old.eg), 'icons/hnizdo/vejce-protahle-plamenove.webp');
    assert.deepEqual(Nest.eggLayers(old.eg), [
        { mask: 'icons/hnizdo/vejce-protahle-plamenove-skorapka.webp', color: Nest.EGG_TINTS.zlata[0] },
        { mask: 'icons/hnizdo/vejce-protahle-plamenove-vzor.webp', color: Nest.EGG_TINTS.zlata[1] }
    ]);
    assert.deepEqual(Nest.eggLayers({ s: 'velke-hladke', c: 'seda' }).map(l => l.mask), ['icons/hnizdo/vejce-velke-hladke-skorapka.webp']);
    assert.equal(Nest.shellArt(old.eg, 'vicko'), 'icons/hnizdo/skorapka-vicko.webp');
    for (const s of Nest.SUPER_SHAPES) {
        assert.deepEqual(Nest.eggLayers({ s, c: 'kremova' }), [], `${s}: bez přebarvení`);
        assert.equal(Nest.realOf({ s, c: 'kremova' }), '');
    }
});

test('nabídka v Tržnici: všechna vejce na stejném oválném vejci, liší se jen vzorem a barvou', () => {
    const shell = 'icons/hnizdo/vejce-ovalne-hladke-skorapka.webp';
    assert.ok(has('icons/hnizdo/vejce-ovalne-hladke.webp') && has(shell));
    const { STD, SIZE, OVAL } = Nater;
    const [x, y, w, h] = Nater.fitBox(OVAL);
    assert.ok(x * SIZE + STD[0] * w <= OVAL[0] + 0.1 && y * SIZE + STD[1] * h <= OVAL[1] + 0.1 && x * SIZE + STD[2] * w >= OVAL[2] - 0.1 && y * SIZE + STD[3] * h >= OVAL[3] - 0.1, 'vzor pokryje celé vejce');
    for (const s of Nest.repaintShapes('vzacne').concat('kulate-hladke', 'velke-hladke', 'protahle-hladke', 'kulate-puntikate')) {
        const look = Nest.offerLook({ s, c: 'modra' });
        assert.equal(Nest.lookArt(look), 'icons/hnizdo/vejce-ovalne-hladke.webp', s);
        const [base, pattern, ...rest] = Nest.eggLayers(look);
        assert.deepEqual(base, { mask: shell, color: Nest.EGG_TINTS.modra[0] }, s);
        assert.equal(rest.length, 0);
        const name = Nater.patternOf(s);
        assert.deepEqual(pattern, name === 'hladke' ? undefined : { mask: `icons/hnizdo/nater-${name}.webp`, color: tone(name), shade: shell, at: [x, y, w, h] }, s);
        assert.equal(Nest.realOf(look), '', 'nabídka druh neprozradí');
    }
    // Super vzácné vejce v nabídce být nemá, ale kdyby bylo, nakreslí se svým obrázkem
    const rare = { s: Nest.SUPER_SHAPES[0], c: 'kremova' };
    assert.equal(Nest.offerLook(rare), rare);
    const shop = readSource('nest-trznice-ui.js');
    assert.doesNotMatch(shop, /eggImg\(offer\.eg/);
    // Od 30. 12. 2026 ukazuje nabídka přesně to vejce, které si hráč odnese (nest-realvejce.test.js)
    assert.equal((shop.match(/eggImg\(Nest\.eggLook\(offer\.look\)/g) || []).length, 2, 'nabídka i okno koupě');
});

test('skořápky po líhnutí: nátěr jen na vnější straně podle zubaté hrany zlomu', () => {
    for (const sp of Nest.REAL_IDS) {
        const down = Nater.lomOf(sp, 'spodni');
        const up = Nater.lomOf(sp, 'vicko');
        for (const list of [down, up]) for (const [x, y] of list) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${sp}: ${x} ${y}`);
        // Spodní skořápka leží pod hranou, vršek nad ní, mezi nimi zůstane obrys hrany
        for (let i = 0; i < down.length - 2; i++) assert.ok(Math.abs(down[i][1] - up[i][1] - (200 * Nater.LOM.gap) / 512) < 0.02, `${sp}: mezera ${down[i][1] - up[i][1]}`);
    }
    const esc = (t) => String(t);
    const cut = (mask, inner, light, cls) => `<cut ${cls} ${mask}>${inner}</cut>`;
    const ui = Lihnuti.create({ ART: Nest.ART, Nest, cut, eggCoat: (eg) => `<coat ${eg.s}>`, img: (src) => `<img ${src}>`, esc, sceneMask: Nest.maskArt, tinted: () => '<tinted>', tint() {}, feather: () => '', EGG_TINTS: Nest.EGG_TINTS });
    const painted = ui.shellHtml('spodni', Nest.eggLook(egg('kos', 'kulate-puntikate')), 'hn-shell-off');
    assert.match(painted, /skorapka-prirodni-kos-spodni\.webp/);
    assert.match(painted, /data-lom="0% [\d.]+%, .*"><coat kulate-puntikate>/);
    assert.doesNotMatch(ui.shellHtml('spodni', Nest.eggLook(egg('kos', 'kulate-puntikate', 0)), ''), /data-lom|coat/, 'přírodní skořápka bez nátěru');
    assert.match(ui.shellHtml('spodni', { s: 'kulate-hladke', c: 'modra' }, ''), /<tinted>/, 'vejce bez re má obecné skořápky');
});

test('kreslení na plátno: barva, stínování v hard-light a ořez skořápkou; nenačtená maska vrstvu vynechá', () => {
    const log = [];
    const blank = (w, h) => ({ w, h, getContext: () => ({ set globalCompositeOperation(v) { log.push(v); }, set fillStyle(v) { log.push(v); }, fillRect() {}, drawImage: (...a) => log.push(a.join(' ')) }) });
    const drawn = [];
    const ctx = { drawImage: (...a) => drawn.push(a.length) };
    const [shell, pattern] = Nater.layersOf('A', 'kos', 'kulate-puntikate', ['#111', '#222']);
    Nater.paint(ctx, shell, 100, 100, src => src, blank);
    assert.deepEqual(log, ['#111', 'hard-light', `${shell.mask} 0 0 100 100`, 'destination-in', `${shell.mask} 0 0 100 100`]);
    log.length = 0;
    Nater.paint(ctx, pattern, 100, 100, src => src, blank);
    const at = pattern.at.map(v => v * 100).join(' ');
    assert.deepEqual(log, ['#222', 'hard-light', `${pattern.mask} ${at}`, `${shell.mask} 0 0 100 100`, 'destination-in', `${pattern.mask} ${at}`, `${shell.mask} 0 0 100 100`]);
    assert.equal(drawn.length, 2);
    Nater.paint(ctx, pattern, 100, 100, src => (src === pattern.mask ? null : src), blank);
    assert.equal(drawn.length, 2, 'bez masky se nic nenakreslí');
});

test('všechna místa kreslí vejce podle vzhledu (Nest.eggLook), ne podle tvaru nátěru', () => {
    // Mřížka obrázků oken Vývojář a Od Mudrlanta (nest-mrizka-ui.js) ukazuje tvary samotné (super vzácná vejce a starší typ bez re), ne vejce hráče
    for (const file of fs.readdirSync(ROOT).filter(f => /^nest.*\.js$/.test(f) && !['nest.js', 'nest-lihnuti-ui.js', 'nest-mrizka-ui.js'].includes(f))) {
        const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
        assert.doesNotMatch(code, /Nest\.eggArt\(/, `${file}: Nest.lookArt(Nest.eggLook(c)) místo Nest.eggArt`);
        assert.doesNotMatch(code, /eggImg\([\w.\[\]]*\bc\.eg[,)]/, `${file}: eggImg(Nest.eggLook(c))`);
    }
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    assert.match(css, /\.hn-vzor > span \{[^}]*mix-blend-mode: hard-light/);
    assert.match(readSource('nest-ui.js'), /data-real-coat="\$\{esc\(Nest\.Nater\.patternOf\(eg\.s\)\)\}"/);
});

test('karta vejce: nabarvené vejce na obrysu druhu, text jen o vzoru, druh se neprozradí', () => {
    const DAY = '2026-12-23';
    const c = { ...egg('uzovka', 'kulate-puntikate'), sp: '', got: DAY, hatched: '', st: DAY, w: 'sklad', at: 1, ke: { e: { d: DAY, s: 'mechove', t: 'obycejna', v: 1 } }, grown: [], boost: [], done: {}, sick: {}, cured: {} };
    const state = Nest.parse({ v: Nest.VERSION, seed: 'karta', start: DAY, offer: { n: 0, next: '' }, c: { e: c }, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'd', play: { d: '', n: 0 } });
    const d = Nest.cardData(state, 'e', DAY, 'e');
    assert.equal(d.art, 'icons/hnizdo/vejce-prirodni-uzovka.webp');
    assert.equal(d.cut, 'icons/hnizdo/vejce-prirodni-uzovka-scena.webp');
    assert.deepEqual(d.tints, Nest.eggLayers(Nest.eggLook(state.c.e)));
    assert.equal(d.fact, 'Nabarvené, puntíkaté. Co se z něj vylíhne, je překvapení.');
    assert.doesNotMatch(`${d.name} ${d.fact} ${d.species}`, /užovka|kulaté|oválné|protáhlé/i);
});

test('tabulka v nest-nater.js odpovídá obrázkům a masky nepřesahují přes vejce (Python s Pillow, numpy a OpenCV)', (t) => {
    try { execFileSync('python3', ['-I', '-c', 'import cv2, numpy, PIL'], { stdio: 'ignore' }); } catch (error) { t.skip('chybí Python s Pillow, numpy a OpenCV'); return; }
    execFileSync('python3', ['-I', path.join(ROOT, 'scripts', 'vejce-nater.py'), '--check'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = execFileSync('python3', ['-I', '-c', `
import glob, sys
import numpy as np
from PIL import Image
load = lambda p: np.asarray(Image.open(p).convert('RGBA'))
for p in sorted(glob.glob(sys.argv[1] + '/vejce-prirodni-*-skorapka.webp') + glob.glob(sys.argv[1] + '/vejce-prirodni-*-podklad.webp')):
    mask, egg = load(p)[..., 3], load(p.replace('-skorapka', '').replace('-podklad', ''))
    # Maska jen na plném vejci (uvnitř obrysu, krémový okraj zůstává) a bez děr (řádky bez dvou vyhlazených pixelů na každém kraji)
    ys, xs = np.nonzero(mask > 128)
    solid = all((mask[y, xs[ys == y].min() + 2:xs[ys == y].max() - 1] > 250).all() for y in range(ys.min() + 6, ys.max() - 5))
    if ((mask > 8) & (egg[..., 3] < 250)).any() or not solid: print(p)
`, path.join(ROOT, 'icons', 'hnizdo')], { encoding: 'utf8' });
    assert.equal(out.trim(), '', 'masky mimo vejce');
});
