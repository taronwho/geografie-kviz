// Karetní duel: vejce na hrací ploše (docs/sovicka/85-karetni-duel.md, oddíl 85.34): tvar vejce a praskliny, skořápky, líhnutí a rozbití.
// Pravidla má engine (duel.js), kartu kreslí duel-karta-ui.js, kdy se co přehraje, řídí duel-pohyb-ui.js.
// - Skořápky se nekreslí zvlášť: jsou to výřezy (clip-path) z obrázku, který na kartě právě je. Obecné vejce praskne svým obrázkem,
//   vlastní karta z alba svým vejcem i s jeho barvou a vzorem (kde na kartě je, ví Alba.eggAt).
// - Líhnutí má vždy stejné pořadí: vejce se zakymácí na svém místě, vyletí doprostřed, praská a světlo v barvě vzácnosti sílí, skořápky
//   se rozletí a na místě vejce stojí karta tvora se jménem a větou, čí vejce to bylo. Potom karta letí na místo vejce.
// - Super vzácné a legendární vejce má navíc paprsky, víc jisker a otřes. Při omezení pohybu se vejce jen promění v kartu tvora.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog);
    if (isNode) module.exports = api;
    else root.MudrlantDuelSkorapky = api;
})(typeof self !== 'undefined' ? self : this, (K) => {
    'use strict';
    // --- Tvar ---
    // Obrys vejce v jednotkovém rámu: [výška shora, šířka] v podílech, změřeno na obrázcích icons/duel/karta-vejce-*.webp
    const PROFILE = [[0, 0], [0.02, 0.24], [0.08, 0.47], [0.14, 0.6], [0.2, 0.71], [0.26, 0.8], [0.32, 0.87], [0.38, 0.92], [0.44, 0.96], [0.5, 0.98], [0.59, 1], [0.68, 0.98], [0.74, 0.95], [0.8, 0.89], [0.86, 0.8], [0.92, 0.65], [0.97, 0.42], [1, 0]];
    const widthAt = (v) => {
        const i = Math.max(1, PROFILE.findIndex(p => p[0] >= v));
        const [a, b] = [PROFILE[i - 1], PROFILE[i]];
        return a[1] + (b[1] - a[1]) * ((v - a[0]) / (b[0] - a[0]));
    };
    const SIZE = 512;
    // Obecné obrázky: rám vejce [vlevo, nahoře, vpravo, dole] a lom na naprasklé verzi (-puk), obojí v bodech obrázku 512 × 512.
    // První a poslední bod lomu leží na obrysu, platí z něj jen výška
    const ART = {
        'vejce-bezne': { box: [129, 91, 384, 394], crack: [[129, 222], [163, 209], [183, 235], [218, 206], [255, 242], [291, 210], [322, 232], [345, 202], [384, 210]] },
        'vejce-vzacne': { box: [133, 105, 378, 401], crack: [[133, 251], [160, 248], [182, 264], [203, 226], [237, 254], [266, 206], [304, 250], [328, 214], [378, 221]] },
        'vejce-super': { box: [122, 94, 390, 414], crack: [[122, 221], [152, 212], [174, 240], [204, 194], [248, 236], [276, 190], [315, 220], [332, 184], [390, 195]] },
        'vejce-legendarni': { box: [138, 101, 374, 411], crack: [[138, 227], [162, 224], [180, 240], [212, 207], [249, 264], [292, 212], [330, 238], [346, 214], [374, 200]] }
    };
    // Lom vlastního vejce z alba (na obrázku karty není, kreslí ho crackSvg)
    const CRACK = [[0, 0.42], [0.11, 0.37], [0.2, 0.46], [0.31, 0.32], [0.48, 0.46], [0.59, 0.31], [0.73, 0.42], [0.82, 0.31], [1, 0.35]];
    // Lom v jednotkovém rámu s kraji přesně na obrysu
    const crackOf = (id) => {
        const art = ART[id];
        const line = art ? art.crack.map(([x, y]) => [(x - art.box[0]) / (art.box[2] - art.box[0]), (y - art.box[1]) / (art.box[3] - art.box[1])]) : CRACK;
        return line.map(([x, y], i) => (i === 0 ? [0.5 - widthAt(y) / 2, y] : i === line.length - 1 ? [0.5 + widthAt(y) / 2, y] : [x, y]));
    };
    const sideOf = (sign, from, to) => PROFILE.map(p => p[0]).filter(v => v > from && v < to).map(v => [0.5 + sign * widthAt(v) / 2, v]);
    // Mnohoúhelníky v jednotkovém rámu: vršek, spodek a celé vejce
    const shapesOf = (crack) => {
        const [l, r] = [crack[0][1], crack[crack.length - 1][1]];
        return {
            top: [...crack, ...sideOf(1, 0, r).reverse(), [0.5, 0], ...sideOf(-1, 0, l)],
            bottom: [...[...crack].reverse(), ...sideOf(-1, l, 1), [0.5, 1], ...sideOf(1, r, 1).reverse()],
            egg: [[0.5, 0], ...sideOf(1, 0, 1), [0.5, 1], ...sideOf(-1, 0, 1).reverse()]
        };
    };
    // Rám obecného vejce v podílech prvku w × h, na kterém je obrázek roztažený jako object-fit: cover
    const coverBox = (box, w, h) => {
        const s = Math.max(w, h) / SIZE;
        return [(box[0] * s - (SIZE * s - w) / 2) / w, (box[1] * s - (SIZE * s - h) / 2) / h, (box[2] * s - (SIZE * s - w) / 2) / w, (box[3] * s - (SIZE * s - h) / 2) / h];
    };
    const put = ([x, y], box) => [box[0] + x * (box[2] - box[0]), box[1] + y * (box[3] - box[1])];
    const clipOf = (points, box) => `polygon(${points.map(p => put(p, box).map(v => `${(v * 100).toFixed(2)}%`).join(' ')).join(', ')})`;
    // Lom na vlastní kartě vejce, box v podílech karty (1080 × 1512). Souřadnice jsou v atributech SVG, styl má src/input.css
    const crackSvg = (box) => {
        const at = (p) => { const [x, y] = put(p, box); return `${(x * 1080).toFixed(0)} ${(y * 1512).toFixed(0)}`; };
        const line = `M${crackOf('').map(at).join('L')}`;
        const branch = [[[0.2, 0.46], [0.23, 0.55], [0.18, 0.6]], [[0.48, 0.46], [0.53, 0.56]], [[0.73, 0.42], [0.78, 0.51], [0.84, 0.54]], [[0.31, 0.32], [0.28, 0.23]]].map(b => `M${b.map(at).join('L')}`).join('');
        return `<svg class="dk-crack" viewBox="0 0 1080 1512" aria-hidden="true"><path class="dk-crack-glow" d="${line}"/><path class="dk-crack-line" d="${line}${branch}"/></svg>`;
    };

    // --- Skořápky a líhnutí ---
    const TIER_N = { B: 0, V: 1, S: 2, L: 3 };
    const STRENGTH = { B: { sparks: 10, reach: 105 }, V: { sparks: 14, reach: 120 }, S: { sparks: 22, reach: 150 }, L: { sparks: 30, reach: 175 } };
    // ctx: { reduced(), board }, fx = duel-efekty-ui.js, Alba, CASY = duel-kroky.js
    const create = (ctx, { fx, Alba, CASY }) => {
        const { run, wait, add, drop, boxOf } = fx;
        const vars = (el, map) => { if (el) for (const [key, value] of Object.entries(map)) el.style.setProperty(key, value); };
        const tierOf = (id) => (K.EGGS[id] || { t: 'B' }).t;
        const hatchSound = (tier) => (TIER_N[tier] >= 2 ? 'duel-lihnuti-vzacne' : 'duel-lihnuti');

        // Vejce na kartě node ([.dk]): obrázek, jeho místo ve vrstvě efektů a rám vejce v podílech obrázku
        const eggIn = (node, card) => {
            const album = node && node.querySelector('.dk-card > .dk-alb');
            const own = album ? Alba.eggAt(card) : null;
            const im = own ? album : node && node.querySelector('.dk-win > .dk-bg');
            const rect = boxOf(im || album);
            if (!rect) return null;
            if (own) return { src: album.src, rect, box: own, crack: crackOf('') };
            const art = ART[card.id];
            // Vlastní karta v běžném stylu: skořápky obecného vejce uprostřed karty
            return { src: (im && im.getAttribute('src')) || `icons/duel/karta-${card.id}-puk.webp`, rect, box: coverBox(art.box, rect.w, rect.h), crack: crackOf(card.id) };
        };
        const layerAt = (egg, cls, clip, html = '') => {
            const el = add(html, cls, egg.rect, { width: `${egg.rect.w.toFixed(1)}px`, height: `${egg.rect.h.toFixed(1)}px` });
            if (el) el.style.setProperty('clip-path', clip);
            return el;
        };
        const centre = (egg) => { const [x, y] = put([0.5, 0.5], egg.box); return { x: egg.rect.x + (x - 0.5) * egg.rect.w, y: egg.rect.y + (y - 0.5) * egg.rect.h, w: (egg.box[2] - egg.box[0]) * egg.rect.w, h: (egg.box[3] - egg.box[1]) * egg.rect.h }; };

        // Úlomky v barvě vejce, k = síla (velké vejce uprostřed 1, vejce na poli 0.5)
        const shards = (at, tier, k) => {
            for (let i = 0; i < 8; i++) {
                const el = add('', `du-ulomek du-ulomek-${tier} du-ulomek-${i % 4}`, at);
                const a = ((i + 0.5) / 8) * Math.PI * 2;
                const far = (60 + (i % 3) * 26) * k + at.w * 0.3;
                const [dx, dy] = [Math.cos(a) * far, Math.sin(a) * far * 0.8 - 26 * k];
                run(el, [{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 0 }, { transform: `translate(calc(-50% + ${(dx * 0.7).toFixed(0)}px), calc(-50% + ${(dy * 0.8).toFixed(0)}px)) rotate(${120 + i * 40}deg) scale(1)`, opacity: 1, offset: 0.4 }, { transform: `translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${(dy + 74 * k).toFixed(0)}px)) rotate(${280 + i * 60}deg) scale(.7)`, opacity: 0 }], { ms: 820 + (i % 3) * 90, easing: 'cubic-bezier(.2,.7,.5,1)', soft: true }).then(() => drop(el));
            }
        };
        // Obě půlky odletí: vršek nahoru, spodek dolů, každá se otáčí kolem svého středu
        const shells = (egg, { k = 1, ms = 720 } = {}) => {
            const shape = shapesOf(egg.crack);
            for (const [part, dx, dy, turn] of [['top', -34, -96, -38], ['bottom', 30, 62, 24]]) {
                const el = layerAt(egg, 'du-skorapka', clipOf(shape[part], egg.box), `<img src="${egg.src}" alt="">`);
                if (!el) continue;
                const [ox, oy] = put([0.5, part === 'top' ? 0.2 : 0.7], egg.box);
                el.style.setProperty('transform-origin', `${(ox * 100).toFixed(1)}% ${(oy * 100).toFixed(1)}%`);
                run(el, [{ transform: 'translate(-50%, -50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${(dx * k * 0.75).toFixed(0)}px), calc(-50% + ${(dy * k * 0.9).toFixed(0)}px)) rotate(${turn * 0.7}deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(calc(-50% + ${(dx * k * 1.25).toFixed(0)}px), calc(-50% + ${((dy + 44) * k).toFixed(0)}px)) rotate(${turn * 1.5}deg) scale(.86)`, opacity: 0 }], { ms, easing: 'cubic-bezier(.15,.75,.5,1)', soft: true }).then(() => drop(el));
            }
        };
        const sparks = (at, tier) => {
            if (ctx.reduced()) return;
            const { sparks: n, reach } = STRENGTH[tier];
            for (let i = 0; i < n; i++) {
                const el = add('', `du-spark du-spark-${tier}`);
                const a = (i / n) * Math.PI * 2 + (i % 2) * 0.3;
                const far = reach * (0.6 + (i % 4) * 0.16);
                const to = (t) => `translate(${(at.x + Math.cos(a) * far * t).toFixed(1)}px, ${(at.y + Math.sin(a) * far * t + 34 * t * t).toFixed(1)}px) translate(-50%, -50%)`;
                run(el, [{ transform: `${to(0.1)} scale(.4)`, opacity: 0 }, { transform: `${to(0.6)} scale(${1 + (i % 3) * 0.35})`, opacity: 1, offset: 0.3 }, { transform: `${to(1)} scale(.3)`, opacity: 0 }], { ms: 700 + (i % 5) * 90, easing: 'cubic-bezier(.1,.7,.4,1)', soft: true }).then(() => drop(el));
            }
        };

        // Vejce položené na pole se po dosednutí zakolébá
        const wobble = (el, { force = 5, ms = 520 } = {}) => (ctx.reduced() ? wait(ms) : run(el, [0, -1, 0.8, -0.55, 0.3, 0].map(k => ({ transform: `rotate(${(k * force).toFixed(1)}deg)`, transformOrigin: '50% 82%' })), { ms, easing: 'ease-in-out' }));
        // Vejce, kterému útok ubral všechnu výdrž: skořápky a úlomky, žádné peří
        const smash = (el, card) => {
            const egg = ctx.reduced() ? null : eggIn(el && el.querySelector('.dk'), card);
            if (!egg) return;
            const at = centre(egg);
            fx.flash(at, 'efekt-zasah', at.w * 2.6, 380);
            shells(egg, { k: 0.5, ms: 800 });
            shards(at, tierOf(card.id), 0.5);
        };

        // Praská: tři otřesy, po každém je lom delší a světlo v něm silnější. node = karta vejce v pohledu uprostřed
        const crackUp = async (node, card, ripe) => {
            const egg = eggIn(node, card);
            const tier = tierOf(card.id);
            if (!egg) return null;
            const at = centre(egg);
            const layers = [];
            const keep = (el) => { layers.push(el); return el; };
            // Obecné vejce se prolne do naprasklého obrázku, na vlastní kartě se objeví lom. Zralé vejce už prasklé je (ripe)
            const puk = ripe ? null : node.querySelector('.dk-puk, .dk-crack');
            const light = keep(layerAt(egg, `du-vejce-svetlo du-vejce-svetlo-${tier}`, clipOf(shapesOf(egg.crack).egg, egg.box)));
            vars(light, { '--gx': `${(put([0.5, 0.42], egg.box)[0] * 100).toFixed(1)}%`, '--gy': `${(put([0.5, 0.42], egg.box)[1] * 100).toFixed(1)}%`, '--gr': `${at.w.toFixed(0)}px`, opacity: '0' });
            const halo = keep(add('', `du-vejce-zar du-vejce-zar-${tier}`, at, { '--size': `${(at.h * 2.5).toFixed(0)}px`, opacity: '0' }));
            if (puk) run(puk, [{ opacity: 0 }, { opacity: 1 }], { ms: 170, fill: 'forwards' });
            for (let i = 0; i < 3; i++) {
                fx.sound('duel-prasklina');
                fx.buzz('snap');
                run(light, [{ opacity: i * 0.22 }, { opacity: 0.35 + i * 0.3 }], { ms: 220, fill: 'forwards' });
                run(halo, [{ transform: `translate(-50%, -50%) scale(${0.7 + i * 0.12})`, opacity: i * 0.25 }, { transform: `translate(-50%, -50%) scale(${0.82 + i * 0.12})`, opacity: 0.35 + i * 0.28 }], { ms: 220, fill: 'forwards' });
                await wobble(node, { force: 3 + i * 2, ms: CASY.PUKANI / 3 });
            }
            return { egg, at, tier, clear: () => layers.forEach(drop) };
        };
        // Skořápky se rozletí a místo vejce stojí karta tvora
        // Skořápky letí z obrázku, na kterém vejce právě je, proto se měří před otřesy (crackUp) a shell = karta vejce, chick = karta tvora
        const burst = async (state, shell, chick) => {
            const { egg, at, tier } = state;
            const strong = TIER_N[tier] >= 2;
            const flash = add('', `du-vejce-blesk du-vejce-zar-${tier}`, at, { '--size': `${(at.h * 3.4).toFixed(0)}px` });
            run(flash, [{ transform: 'translate(-50%, -50%) scale(.5)', opacity: 0.4 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%, -50%) scale(1.25)', opacity: 0 }], { ms: 620, soft: true }).then(() => drop(flash));
            run(shell, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 0 }], { ms: 260, fill: 'forwards' });
            shells(egg, { k: strong ? 1.25 : 1 });
            shards(at, tier, 1);
            sparks(at, tier);
            fx.wave(at, tier, strong ? 3 : 2.2, 620);
            if (strong) {
                for (const side of [1, -1]) {
                    const rays = add('', `du-rays du-rays-${tier}${side < 0 ? ' du-rays-2' : ''}`, at, { '--size': `${(at.w * 5.6).toFixed(0)}px` });
                    run(rays, [{ transform: 'translate(-50%, -50%) rotate(0deg) scale(.3)', opacity: 0 }, { transform: `translate(-50%, -50%) rotate(${side * 18}deg) scale(1)`, opacity: 1, offset: 0.22 }, { transform: `translate(-50%, -50%) rotate(${side * 38}deg) scale(1.08)`, opacity: 1, offset: 0.7 }, { transform: `translate(-50%, -50%) rotate(${side * 52}deg) scale(1.2)`, opacity: 0 }], { ms: tier === 'L' ? 1700 : 1300, easing: 'ease-out', soft: true }).then(() => drop(rays));
                }
                fx.flash(at, 'efekt-jiskry', at.w * 3.4, 820);
                fx.quake(tier === 'L' ? 7 : 4, 420);
            }
            fx.sound(hatchSound(tier));
            fx.buzz('snap');
            await run(chick, [{ transform: 'translateY(18px) scale(.35)', opacity: 0 }, { transform: 'translateY(-10px) scale(1.09)', opacity: 1, offset: 0.55 }, { transform: 'translateY(2px) scale(.98)', opacity: 1, offset: 0.78 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { ms: CASY.VYLIHNUTI, fill: 'forwards' });
        };
        return { wobble, smash, crackUp, burst, hatchSound: (id) => hatchSound(tierOf(id)) };
    };

    return { PROFILE, ART, widthAt, crackOf, shapesOf, coverBox, clipOf, crackSvg, create };
});
