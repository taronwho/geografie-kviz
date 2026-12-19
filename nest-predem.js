// Obrázky Hnízda předem (docs/sovicka/52-obrazky-predem.md): chvíli po spuštění aplikace, když prohlížeč nemá co dělat, se po
// několika naráz stáhnou obrázky, které okna Hnízda ukazují nejčastěji: tvorové a vejce doma (tělo, výrazy, křídla, masky scény),
// pozadí míst, předměty (Tržnice, zásoba, záložky péče), sovy v lese s pozadím lesa a vejce ve skladu. Service worker je uloží do
// mezipaměti obrázků, která přežije nasazení (sw.js IMAGE_CACHE), takže okno je pak ukáže hned. Neběží při úspoře dat ani na 2G
// a se stejným seznamem nejvýš jednou za den (uložené obrázky se pak berou z mezipaměti bez sítě).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPredem = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Výrazy jsou vrstvy jen s očima přes tělo (nest-ui.js owlPic), mrk = mrknutí
    const FACES = ['zavrene', 'stastne', 'smutne', 'velke', 'mrk'];
    const MAX = 300;
    const PARALLEL = 3;
    const DELAY = 4000;
    const KEY = 'mudrlant.hnizdo-predem';

    // Obrázky jednoho tvora nebo vejce, jak je kreslí scéna (nest-ui.js thumb, tinted, eggImg)
    const creatureArt = (Nest, c, full) => {
        if (!c) return [];
        if (!c.hatched) {
            const eg = c.eg || {};
            const egg = Nest.eggArt(eg.s);
            if (Nest.isSuperEgg(eg)) return [egg, ...(full ? [Nest.maskArt(egg)] : [])];
            const base = egg.replace(/\.webp$/, '');
            const shape = Nest.EGG_SHAPES[eg.s];
            return [egg, `${base}-skorapka.webp`, ...(shape && shape.tier === 'vzacne' ? [`${base}-vzor.webp`] : []), ...(full ? [Nest.maskArt(egg)] : [])];
        }
        const look = Nest.lookOf(c);
        const phase = Nest.phaseOf(c);
        const body = Nest.owlArt(look, phase);
        if (!full) return [body];
        const wings = Nest.wingArt(look, phase);
        const moods = Nest.moodArt ? FACES.map(face => Nest.moodArt(look, phase, face)).filter(Boolean) : [];
        return [body, ...moods, ...FACES.map(face => Nest.owlArt(look, phase, face)), Nest.maskArt(body), ...(wings ? [wings, Nest.maskArt(wings)] : [])];
    };

    // Seznam adres v pořadí důležitosti; extra(tod, forest) = obrázky, které zná jen nest-ui.js (pozadí Sovího lesa)
    const urls = (Nest, state, tod, extra) => {
        const out = [];
        const add = (list) => list.forEach(url => { if (url && !out.includes(url)) out.push(url); });
        if (!state || !state.c) return out;
        for (const place of Nest.HOMES) {
            const id = Nest.homeId(state, place);
            if (!id) continue;
            add(creatureArt(Nest, state.c[id], true));
            add([Nest.sceneArt(place, tod)]);
        }
        add(Nest.ITEM_IDS.map(Nest.itemArt));
        const forest = Nest.forest(state);
        if (forest.length && extra) add(extra(tod));
        add(forest.flatMap(id => creatureArt(Nest, state.c[id], false)));
        add([...Nest.stored(state), ...Nest.waiting(state)].flatMap(id => creatureArt(Nest, state.c[id], false)));
        return out.slice(0, MAX);
    };

    // Stáhne adresy po PARALLEL naráz s nízkou prioritou (tělo se přečte celé, ať se uloží); chyby nevadí
    const warm = (list, fetcher) => {
        let next = 0;
        const one = () => {
            if (next >= list.length) return Promise.resolve();
            const url = list[next++];
            return Promise.resolve().then(() => fetcher(url, { priority: 'low' })).then(response => (response && response.ok ? response.blob() : null)).catch(() => null).then(one);
        };
        return Promise.all(Array.from({ length: Math.min(PARALLEL, list.length) }, one));
    };

    // Krátký otisk seznamu (stejný seznam týž den se znovu nestahuje)
    const sign = (list) => {
        let h = 0;
        for (const ch of list.join('|')) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
        return `${list.length}:${(h >>> 0).toString(36)}`;
    };

    let started = false;
    // deps: Nest, load() = stav Hnízda, tod() = denní doba scény, day() = dnešek, extra(tod) = další adresy, read/write = localStorage
    const start = (deps) => {
        if (started || typeof window === 'undefined' || typeof fetch !== 'function') return false;
        started = true;
        const conn = (typeof navigator !== 'undefined' && navigator.connection) || {};
        if (conn.saveData || /2g$/.test(conn.effectiveType || '')) return false;
        // Automatické testy v prohlížeči (navigator.webdriver) bez stahování na pozadí, ať neměří cizí provoz; zkouška ho zapne přes __mudrlantPredem
        if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__mudrlantPredem) return false;
        const run = () => {
            let list;
            try {
                const state = deps.load();
                if (!state || !Object.keys(state.c || {}).length) return;
                list = urls(deps.Nest, state, deps.tod(), deps.extra);
            } catch (e) { return; }
            if (!list.length) return;
            const mark = `${deps.day()}|${sign(list)}`;
            try { if (localStorage.getItem(KEY) === mark) return; } catch (e) { /* bez úložiště se stáhne vždy */ }
            warm(list, (url, init) => fetch(url, init)).then(() => { try { localStorage.setItem(KEY, mark); } catch (e) { /* nic */ } });
        };
        setTimeout(() => (typeof requestIdleCallback === 'function' ? requestIdleCallback(run, { timeout: 5000 }) : run()), DELAY);
        return true;
    };

    return { FACES, MAX, KEY, creatureArt, urls, warm, sign, start };
});
