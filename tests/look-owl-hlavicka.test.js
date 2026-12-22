// Mudrlant v hlavičce reaguje a XP pruh přiteče (hlavicka-pohyb.js, look-owl.js expressionSrc, docs/sovicka/68-pohyb-otazky.md):
// plán pohybu proti minule ukázanému stavu, snímky pruhu, vrstvy výrazu očí (soubory pro všechny stupně stárnutí, monokl a barvy obleku,
// bez výrazu s doplňkem přes oči), pokračování po překreslení hlavičky, omezený pohyb a zapojení do app.js. Prohlížeč: tests/e2e-owl.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Look = require('../look.js');
const Owl = require('../look-owl.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const fresh = () => {
    delete require.cache[require.resolve('../hlavicka-pohyb.js')];
    return require('../hlavicka-pohyb.js');
};

// Malý falešný DOM: obal loga (img loga a vrstva doplňku), pruh v dráze, animate() si pamatuje snímky, volby a posun
const fakeEl = (tag, attrs = {}) => {
    const el = {
        tag, attrs: { ...attrs }, className: '', children: [], parent: null, anims: [],
        get parentElement() { return el.parent; },
        setAttribute(name, value) { el.attrs[name] = String(value); },
        getAttribute(name) { return Object.prototype.hasOwnProperty.call(el.attrs, name) ? el.attrs[name] : null; },
        append(child) { child.parent = el; el.children.push(child); return child; },
        after(node) { const list = el.parent.children; node.parent = el.parent; list.splice(list.indexOf(el) + 1, 0, node); },
        remove() { if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1); el.parent = null; },
        querySelector(selector) {
            const vyraz = /^\[data-owl-vyraz="([a-z]+)"\]$/.exec(selector);
            return el.children.find(child => (vyraz ? child.attrs['data-owl-vyraz'] === vyraz[1] : child.tag === selector)) || null;
        },
        animate(frames, options) { const animation = { frames, options, currentTime: null, finished: new Promise(() => {}) }; el.anims.push(animation); return animation; }
    };
    return el;
};
const header = () => {
    const doc = { createElement: (tag) => fakeEl(tag) };
    const owl = fakeEl('span', { 'data-owl': '' });
    owl.ownerDocument = doc;
    owl.append(fakeEl('img', { src: 'icons/logo.webp' }));
    owl.append(fakeEl('img', { src: 'icons/doplnky/sala.webp', 'data-owl-layer': '' }));
    const track = fakeEl('span');
    const bar = track.append(fakeEl('span', { 'data-progress': '40' }));
    return { owl, bar, track };
};
const expression = (name) => `icons/vyrazy/${name}-vek1-monokl.webp`;
const layersOf = (owl) => owl.children.filter(child => child.attrs['data-owl-vyraz']).map(child => child.attrs['data-owl-vyraz']);

test('výraz očí: vrstva pro stupeň stárnutí, monokl a barvu obleku, soubor existuje; s doplňkem přes oči nic', () => {
    assert.equal(Owl.expressionSrc('mrknuti', {}, 'vinova', 1), 'icons/vyrazy/mrknuti-vek1-monokl.webp');
    assert.equal(Owl.expressionSrc('srdicka', { face: { id: Look.NO_MONOCLE } }, 'modra', 3), 'icons/vyrazy/srdicka-vek3-modra.webp', 'bez monoklu jako logo');
    assert.equal(Owl.expressionSrc('prekvapeni', { face: { id: 'knir', color: 'original' } }, 'zlata', 5), 'icons/vyrazy/prekvapeni-vek5-monokl-zlata.webp', 'knír nechá oči volné');
    assert.equal(Owl.expressionSrc('prekvapeni', {}, Look.ROBE_CUSTOM, 2), 'icons/vyrazy/prekvapeni-vek2-monokl.webp', 'vlastní barva obleku: vínová vrstva');
    assert.equal(Owl.expressionSrc('mrknuti', {}, 'neznama', 9), 'icons/vyrazy/mrknuti-vek1-monokl.webp', 'neznámá barva a stupeň: výchozí');
    assert.equal(Owl.expressionSrc('nic', {}, 'vinova', 1), null);
    // Doplněk v obličeji přes oči (brýle, maska, páska): výraz se vynechá
    for (const id of ['bryle', 'slunecni-bryle', 'maska', 'karneval', 'paska', 'snorchl']) assert.equal(Owl.expressionSrc('mrknuti', { face: { id, color: 'original' } }, 'vinova', 1), null, id);
    assert.deepEqual(Look.ACCESSORIES.filter(item => item.eyesFree).map(item => item.id).sort(), ['dali-knir', 'knir'], 'oči volné jen u knírů');
    assert.ok(Look.ACCESSORIES.filter(item => item.eyesFree).every(item => item.slot === 'face' && item.keepsMonocle));
    // Každá kombinace, kterou hlavička může chtít, má soubor
    const robes = Look.ROBES.map(robe => robe.id);
    for (const expr of ['mrknuti', 'prekvapeni', 'srdicka']) {
        for (const age of [1, 2, 3, 4, 5]) {
            for (const acc of [{}, { face: { id: Look.NO_MONOCLE } }]) {
                for (const robe of robes) {
                    const src = Owl.expressionSrc(expr, acc, robe, age);
                    assert.ok(src && fs.existsSync(path.join(ROOT, src)), `${src} existuje`);
                }
            }
        }
    }
});

test('plán pohybu: XP na stejné úrovni doteče, nová úroveň doběhne do konce, jinak nic', () => {
    const H = fresh();
    const at = (xp, level, pct, prestige = 0) => ({ xp, level, pct, prestige });
    assert.deepEqual(H.plan(at(100, 4, 20), at(160, 4, 35)), { kind: 'xp', from: 20, to: 35 });
    assert.deepEqual(H.plan(at(100, 4, 90), at(260, 5, 12)), { kind: 'level', from: 90, to: 12 });
    assert.deepEqual(H.plan(at(100, 4, 90), at(5000, 9, 50)), { kind: 'level', from: 90, to: 50 }, 'víc úrovní naráz je jedna nová úroveň');
    assert.deepEqual(H.plan(at(100, 100, 100), at(160, 100, 100)), { kind: 'xp', from: 100, to: 100 }, 'nejvyšší úroveň: jen mrknutí');
    assert.equal(H.plan(null, at(100, 4, 20)), null, 'první vykreslení stojí');
    assert.equal(H.plan(at(100, 4, 20), at(100, 4, 20)), null, 'stejný stav');
    assert.equal(H.plan(at(100, 4, 20), at(90, 4, 18)), null, 'méně XP');
    assert.equal(H.plan(at(9000, 100, 100), at(9100, 1, 3, 1)), null, 'nová prestiž: bez pohybu pruhu');
    // Snímky pruhu: šířka v %, nová úroveň přes 100 % a 0 %
    assert.deepEqual(H.barFrames({ kind: 'xp', from: 20, to: 35 }).map(frame => frame.width), ['20%', '35%']);
    const level = H.barFrames({ kind: 'level', from: 90, to: 12 });
    assert.deepEqual(level.map(frame => frame.width), ['90%', '100%', '100%', '0%', '12%']);
    assert.deepEqual(level.map(frame => frame.offset), [0, 0.4, 0.62, 0.62, 1]);
    // Délky podle stylového průvodce: pruh 600 ms, nová úroveň do 1,25 s, výrazy do 1,7 s
    assert.equal(H.totalOf({ kind: 'xp' }), 600);
    assert.equal(H.totalOf({ kind: 'level' }), 1700);
    assert.deepEqual(H.expressionsOf({ kind: 'xp' }).map(([name]) => name), ['mrknuti']);
    assert.deepEqual(H.expressionsOf({ kind: 'level' }).map(([name]) => name), ['prekvapeni', 'srdicka']);
});

test('hlavička: první vykreslení stojí, získané XP rozteče pruh a mrkne, překreslení pohyb dovede dál, potom konečný stav', () => {
    const H = fresh();
    let view = header();
    assert.equal(H.paint({ ...view, xp: 1000, level: 4, pct: 20, now: 0, still: false, expression }), null, 'po spuštění bez pohybu');
    assert.deepEqual(view.bar.anims, []);
    view = header();
    const played = H.paint({ ...view, xp: 1100, level: 4, pct: 40, now: 5000, still: false, expression });
    assert.equal(played.kind, 'xp');
    assert.deepEqual(view.bar.anims[0].frames.map(frame => frame.width), ['20%', '40%']);
    assert.equal(view.bar.anims[0].options.duration, 600);
    assert.equal(view.bar.anims[0].currentTime, 0);
    assert.deepEqual(view.track.anims, [], 'bez nové úrovně bez záře');
    // Mrknutí: vrstva hned za logem (doplněk zůstává nad ní), skrytá třídou, rozsvítí ji animace se zpožděním
    assert.deepEqual(view.owl.children.map(child => child.attrs['data-owl-vyraz'] || child.attrs.src), ['icons/logo.webp', 'mrknuti', 'icons/doplnky/sala.webp']);
    const blink = view.owl.children[1];
    assert.equal(blink.attrs.src, 'icons/vyrazy/mrknuti-vek1-monokl.webp');
    assert.equal(blink.className, 'owl-vyraz');
    assert.equal(blink.attrs['aria-hidden'], 'true');
    assert.deepEqual([blink.anims[0].options.delay, blink.anims[0].options.duration], [300, 240]);
    assert.deepEqual(blink.anims[0].frames.map(frame => frame.opacity), [0, 1, 1, 0]);
    // Překreslení hlavičky během pohybu (nové prvky): pokračuje od uběhlého času, mrknutí jen jednou
    view = header();
    const again = H.paint({ ...view, xp: 1100, level: 4, pct: 40, now: 5200, still: false, expression });
    assert.equal(again.elapsed, 200);
    assert.equal(view.bar.anims[0].currentTime, 200);
    assert.deepEqual(layersOf(view.owl), ['mrknuti']);
    assert.equal(view.owl.children[1].anims[0].currentTime, 200);
    // Po doběhnutí konečný stav
    view = header();
    assert.equal(H.paint({ ...view, xp: 1100, level: 4, pct: 40, now: 5600, still: false, expression }), null);
    assert.deepEqual([view.bar.anims, layersOf(view.owl)], [[], []]);
});

test('hlavička: nová úroveň doběhne do konce, zazáří, sova nadskočí, překvapí se a pak srdíčka', () => {
    const H = fresh();
    H.paint({ ...header(), xp: 1000, level: 4, pct: 85, now: 0, still: false, expression });
    const view = header();
    const played = H.paint({ ...view, xp: 1400, level: 5, pct: 10, now: 100, still: false, expression });
    assert.equal(played.kind, 'level');
    assert.deepEqual(played.played, { bar: true, glow: true, hop: true, layers: ['prekvapeni', 'srdicka'] });
    assert.equal(view.bar.anims[0].options.duration, 1250);
    assert.deepEqual(view.bar.anims[0].frames.map(frame => frame.width), ['85%', '100%', '100%', '0%', '10%']);
    assert.match(view.track.anims[0].frames.map(frame => frame.filter).join(' '), /drop-shadow\(0 0 4px/, 'dráha pruhu zazáří zlatě');
    assert.deepEqual([view.owl.anims[0].options.delay, view.owl.anims[0].options.duration], [400, 380]);
    assert.deepEqual(layersOf(view.owl), ['srdicka', 'prekvapeni'], 'obě vrstvy hned za logem');
    const [hearts, surprise] = [view.owl.querySelector('[data-owl-vyraz="srdicka"]'), view.owl.querySelector('[data-owl-vyraz="prekvapeni"]')];
    assert.ok(surprise.anims[0].options.delay < hearts.anims[0].options.delay, 'nejdřív překvapení');
    assert.ok(surprise.anims[0].options.delay + surprise.anims[0].options.duration <= hearts.anims[0].options.delay, 'srdíčka až po překvapení');
    // Překreslení po překvapení: zbydou jen srdíčka
    const later = header();
    H.paint({ ...later, xp: 1400, level: 5, pct: 10, now: 1200, still: false, expression });
    assert.deepEqual(layersOf(later.owl), ['srdicka']);
});

test('hlavička: omezený pohyb, doplněk přes oči a pokles bez pohybu', () => {
    let H = fresh();
    H.paint({ ...header(), xp: 1000, level: 4, pct: 20, now: 0, still: true, expression });
    let view = header();
    assert.equal(H.paint({ ...view, xp: 1200, level: 5, pct: 5, now: 10, still: true, expression }), null, 'omezit pohyb: hned konečný stav');
    assert.deepEqual([view.bar.anims, view.track.anims, view.owl.anims, layersOf(view.owl)], [[], [], [], []]);
    // S brýlemi se pruh hýbe, výraz očí ne
    H = fresh();
    H.paint({ ...header(), xp: 1000, level: 4, pct: 20, now: 0, still: false, expression: () => null });
    view = header();
    const played = H.paint({ ...view, xp: 1100, level: 4, pct: 30, now: 10, still: false, expression: () => null });
    assert.deepEqual(played.played, { bar: true, glow: false, hop: false, layers: [] });
    assert.equal(view.owl.children.length, 2);
    // Pokles (nová prestiž, ztráta) zastaví běžící pohyb
    H.paint({ ...header(), xp: 1200, level: 4, pct: 40, now: 20, still: false, expression });
    view = header();
    assert.equal(H.paint({ ...view, xp: 50, level: 1, pct: 2, prestige: 1, now: 30, still: false, expression }), null);
    assert.deepEqual(view.bar.anims, []);
    // Bez prvků hlavičky (sova bez look-owl.js) nic nespadne
    H = fresh();
    H.paint({ xp: 1, level: 1, pct: 1, now: 0, still: false, expression });
    assert.equal(H.paint({ xp: 2, level: 1, pct: 2, now: 1, still: false, expression }).kind, 'xp');
});

test('zapojení: app.js volá pohyb hlavičky po vykreslení loga, vrstva výrazu má třídu, modul je všude, kde má být', () => {
    const app = read('app.js');
    const branch = app.slice(app.indexOf('if (place.logo) {'), app.indexOf("text.className = `wrap-anywhere"));
    assert.match(branch, /const level = prestigeView\(xpNow\)/);
    assert.match(branch, /applyProgress\(text\);[\s\S]*Hlavicka\.paint\(\{ owl: iconSlot\.querySelector\('\[data-owl\]'\), bar: text\.querySelector\('\[data-progress\]'\)/);
    assert.match(app, /const Hlavicka = window\.MudrlantHlavicka \|\| null;/);
    const css = read('src/input.css');
    assert.match(css, /\.owl-vyraz \{ position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; opacity: 0;/);
    assert.ok(read('index.html').indexOf('<script src="hlavicka-pohyb.js" defer></script>') < read('index.html').indexOf('<script src="app.js" defer></script>'));
    // Pohyb jen přes WAAPI po kontrole omezeného pohybu, žádné inline styly
    const source = read('hlavicka-pohyb.js');
    assert.match(source, /prefers-reduced-motion: reduce/);
    assert.doesNotMatch(source, /style\s*=|\.style\./);
    // Vzácné mrknutí naprázdno se nedělá (jen reakce na XP)
    assert.doesNotMatch(source, /setInterval/);
});
