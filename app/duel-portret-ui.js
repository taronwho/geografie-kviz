// Karetní duel: kulaté portréty hrdinů (docs/sovicka/85-karetni-duel.md, oddíl 85.36). Skládají se tu pro celou hru: plocha, příprava,
// návod, záznam tahu, rada parťáka i okno výsledku.
// - Tvor hráče má výřez podle svého druhu a fáze (duel-portrety.js), takže je v kroužku uprostřed. Bez parťáka je tu Mudrlant.
// - Přes obličej leží průhledné vrstvy výrazů: zavřené oči na mrknutí, smutný výraz po zásahu, veselý po uzdravení nebo zásahu soupeře.
//   Tvorové je mají z Hnízda (-zavrene, -smutne, -stastne), soupeři a Mudrlant v icons/duel (vyraz-<id>-zavrene, -smutne).
// - Kreslí se jako SVG: výřez je viewBox, takže obejde inline styl (CSP) a výrazy sedí přesně na základním obrázku.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-portrety.js') : root.MudrlantDuelPortrety
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelPortret = api;
})(typeof self !== 'undefined' ? self : this, (Nest, Karta, Portrety) => {
    'use strict';
    const { ART } = Karta;

    // Obrázky soupeřů: lesní z icons/duel, roboti jako v Dobývání (BOT_ART v conquest.js)
    const FOE_ART = {
        oriska: `${ART}/souper-veverka.webp`, usacek: `${ART}/souper-zajic.webp`, lstivka: `${ART}/souper-liska.webp`, brumla: `${ART}/souper-jezevec.webp`,
        bystrozor: `${ART}/souper-rys.webp`, mrakota: `${ART}/souper-krkavec.webp`, mudrlatko: 'icons/avatars/rmudra.webp', mudrlant: 'icons/avatars/rmudrl.webp', super: 'icons/avatars/rsuper.webp'
    };
    const foeArt = (id) => FOE_ART[id] || FOE_ART.mudrlant;
    // Výřezy v obrázku širokém 100: soupeři jsou poprsí uprostřed obrázku, Mudrlant rozhodčí je celá postava, do kroužku jde hlava a vějíř karet
    const FOE_VIEW = '2 -6 96 96';
    const OWL = { view: '7 0 94 94', w: 100, h: 158.42 };

    // Obrázek hrdiny hráče: parťák ve své podobě, bez parťáka Mudrlant
    const heroArt = (hero) => (hero && hero.sp ? Karta.creatureArt({ id: hero.sp, look: hero.look, phase: hero.phase }) : `${ART}/mudrlant-rozhodci.webp`);

    // Výraz, který se nepodařilo stáhnout (slabý signál), se neukáže: místo něj by přes tvora ležela značka rozbitého obrázku
    const loaded = new Set();
    const waiting = new Map(); // adresa → co udělat po stažení
    const isLoaded = (src) => typeof Image === 'undefined' || loaded.has(src);
    const fetchArt = (src, then) => {
        if (waiting.has(src)) { waiting.get(src).push(then); return; }
        waiting.set(src, [then]);
        const probe = new Image();
        const done = () => { const list = waiting.get(src); waiting.delete(src); return list; };
        probe.onload = () => { loaded.add(src); done().forEach(run => run()); };
        probe.onerror = done; // zkusí se znovu při dalším mrknutí
        probe.src = src;
    };

    const image = (src, w, h) => `<image href="${src}" width="${w}" height="${h}"/>`;
    const layer = (name, images) => (images.length ? `<g class="du-por-${name}">${images.join('')}</g>` : '');
    // opts.mood = stálý výraz (okno výsledku), opts.live = na ploše: i vrstvy pro mrkání a změnu výrazu (jinde se zbytečně nestahují)
    const face = (view, base, faces, cls, { mood = '', live = false } = {}) => {
        const layers = Object.entries(faces).filter(([name, images]) => live || (name === mood && images.every(one => isLoaded(/href="([^"]+)"/.exec(one)[1])))).map(([name, images]) => layer(name, images));
        return `<span class="du-face${cls ? ` ${cls}` : ''}"${mood ? ` data-mood="${mood}"` : ''}><svg class="du-por" viewBox="${view}" aria-hidden="true" focusable="false">${base}${layers.join('')}</svg></span>`;
    };
    const drawn = (id, w, h) => Object.fromEntries(['zavrene', 'smutne'].map(name => [name, [image(`${ART}/vyraz-${id}-${name}.webp`, w, h)]]));
    const meFace = (hero, cls = '', opts = {}) => {
        if (!hero || !hero.sp) return face(OWL.view, image(heroArt(null), OWL.w, OWL.h), drawn('rozhodci', OWL.w, OWL.h), cls, opts);
        const phase = hero.phase && hero.phase <= 5 ? hero.phase : 5;
        const look = hero.look || hero.sp;
        const N = Portrety.SIZE;
        // Chameleon mění s náladou i barvu kůže (Nest.moodArt), pak jde pod výraz celé tělo
        const faces = Object.fromEntries(['zavrene', 'smutne', 'stastne'].map(name => [name, [name === 'zavrene' ? '' : Nest.moodArt(look, phase, name), Nest.owlArt(look, phase, name)].filter(Boolean).map(src => image(src, N, N))]));
        return face(Portrety.viewOf(hero.sp, phase) || `0 0 ${N} ${N}`, image(heroArt(hero), N, N), faces, cls, opts);
    };
    // Soupeř je skutečný hráč (oddíl 98.21): { human, name, hero }, jeho hrdina je tvor jako můj
    const foeFace = (id, cls = '', opts = {}) => (id && id.human ? meFace(id.hero, cls, opts) : face(FOE_VIEW, image(foeArt(id), 100, 100), drawn(FOE_ART[id] ? id : 'mudrlant', 100, 100), cls, opts));

    // --- Život portrétů na ploše ---
    // Mrknutí je krátká třída du-mrk, výraz data-mood na rámečku hrdiny. Časovače místo nekonečné animace: na telefonu nic nepočítají,
    // dokud se nemrká. heroOf(side) = prvek rámečku, nebo null, reduced() = hráč nechce pohyb (nemrká se, výraz po zásahu zůstává)
    const BLINK = 150;
    const create = (heroOf, { reduced = () => false } = {}) => {
        const timers = {};
        const moods = {};
        // Vrstva výrazu smí být vidět, jen když jsou její obrázky stažené (data-ready). Chybějící se stáhnou a vrstva se pak odemkne sama
        const LAYERS = ['zavrene', 'smutne', 'stastne'];
        const prepare = (el, names = LAYERS) => {
            for (const name of names) {
                const group = el.querySelector(`.du-por-${name}`);
                if (!group || group.dataset.ready) continue;
                const srcs = [...group.querySelectorAll('image')].map(one => one.getAttribute('href'));
                const check = () => { if (srcs.every(isLoaded)) group.dataset.ready = '1'; };
                srcs.filter(src => !isLoaded(src)).forEach(src => fetchArt(src, check));
                check();
            }
        };
        const wink = (side, again) => {
            const el = heroOf(side);
            if (el) prepare(el);
            if (el && !document.hidden && !reduced()) el.classList.add('du-mrk');
            timers[side] = setTimeout(() => {
                if (el) el.classList.remove('du-mrk');
                timers[side] = setTimeout(() => wink(side, false), again ? 130 : 2600 + Math.random() * 4200);
            }, BLINK);
        };
        const start = () => {
            // Výrazy se stáhnou hned po vykreslení plochy, ať jsou hotové při prvním zásahu
            clearTimeout(timers.first);
            timers.first = setTimeout(() => { for (const el of [heroOf(0), heroOf(1)]) if (el) prepare(el); }, 300);
            for (const side of [0, 1]) { clearTimeout(timers[side]); timers[side] = setTimeout(() => wink(side, Math.random() < 0.25), 1400 + side * 900 + Math.random() * 1500); }
        };
        const mood = (side, name, ms) => {
            const el = heroOf(side);
            if (!el || (name === 'stastne' && el.dataset.mood === 'smutne')) return; // zásah má přednost před radostí
            prepare(el, [name]);
            clearTimeout(moods[side]);
            el.dataset.mood = name;
            moods[side] = setTimeout(() => { delete el.dataset.mood; }, ms);
        };
        const stop = () => { for (const t of [...Object.values(timers), ...Object.values(moods)]) clearTimeout(t); };
        return { start, stop, mood };
    };

    return { FOE_ART, foeArt, heroArt, meFace, foeFace, create };
});
