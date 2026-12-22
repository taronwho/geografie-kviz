// Mudrlant v hlavičce reaguje a XP pruh přiteče (docs/sovicka/68-pohyb-otazky.md, oddíl „Hlavička“): malý pomocník bez herní logiky.
// app.js (updateControlsUI) po každém vykreslení hlavičky s logem zavolá paint() se skutečným stavem (XP, úroveň, prestiž, pruh v %).
// Proti minule ukázanému stavu:
// - získané XP na stejné úrovni: pruh plynule doteče z minulé hodnoty (600 ms) a logo jednou mrkne (vrstva mrknuti),
// - nová úroveň: pruh doběhne do konce, jednou zazáří zlatě, začne od nuly a doteče na novou hodnotu (1,25 s); logo se překvapí,
//   lehce nadskočí a pak se mu v očích objeví srdíčka (vrstvy prekvapeni a srdicka),
// - méně XP, nižší úroveň nebo jiná prestiž: rovnou nový stav, bez pohybu.
// Pravidla:
// - Konečný stav je v HTML od začátku (šířka pruhu z data-progress, text úrovně): pohyb je jen WAAPI (element.animate) přes něj.
//   Animuje se šířka pruhu průběhu, opacity, transform a filter. Rozměry hlavičky se nemění.
// - Pohyb je funkcí času od změny: překreslení hlavičky během pohybu (updateControlsUI se volá často) ho jen dovede dál (currentTime
//   = uběhlý čas), pozdější překreslení ukáže konečný stav. Úplně první vykreslení po spuštění aplikace se nehýbe.
// - Výraz očí jen bez doplňku v obličeji, který zakrývá oči (look-owl.js expressionSrc vrátí null). Pruh se hýbe vždy.
// - Při „omezit pohyb“ (prefers-reduced-motion: reduce) nic, hned konečný stav. Vzácné mrknutí naprázdno se nedělá.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantHlavicka = api;
})(typeof self !== 'undefined' ? self : this, (G) => {
    'use strict';
    const FLOW_MS = 600;
    const LEVEL_MS = 1250;
    // Nová úroveň: do konce pruhu do 40 % (500 ms), záře a plný pruh do 62 % (775 ms), pak od nuly na novou hodnotu
    const FILL_END = 0.4;
    const GLOW_END = 0.62;
    // Výrazy loga (ms od začátku pohybu): mrknutí, když pruh teče; překvapení, když pruh dobíhá do konce, pak srdíčka
    const BLINK = { delay: 300, ms: 240 };
    const SURPRISE = { delay: 400, ms: 580 };
    const HEARTS = { delay: 980, ms: 720 };
    const HOP = { delay: 400, ms: 380 };
    const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.3, 1)';
    const GOLD = 'rgb(239 197 92 / 0.95)';
    const monotonic = () => (G && G.performance && typeof G.performance.now === 'function' ? G.performance.now() : Date.now());
    const calm = () => {
        try { return !(G && typeof G.matchMedia === 'function') || G.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { return true; }
    };
    const pctOf = (value) => { const n = Math.round(Number(value)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0; };
    const stateOf = ({ xp = 0, level = 1, prestige = 0, pct = 0 } = {}) => ({ xp: Math.max(0, Number(xp) || 0), level: Math.max(1, Math.floor(Number(level) || 1)), prestige: Math.max(0, Math.floor(Number(prestige) || 0)), pct: pctOf(pct) });

    // --- Čistá část (testy v Node) ---
    // Co se má přehrát mezi minule ukázaným a novým stavem: null (jen nový stav), { kind: 'xp', from, to } nebo { kind: 'level', from, to }
    const plan = (prev, next) => {
        if (!prev || !next || !(next.xp > prev.xp) || next.prestige !== prev.prestige) return null;
        if (next.level > prev.level) return { kind: 'level', from: prev.pct, to: next.pct };
        if (next.level === prev.level) return { kind: 'xp', from: prev.pct, to: next.pct };
        return null;
    };
    // Snímky pruhu (šířka v %): stejná úroveň doteče, nová úroveň doběhne do konce, chvíli stojí plný (záře) a od nuly doteče znovu
    const barFrames = (step) => (step.kind === 'level'
        ? [
            { width: `${step.from}%`, offset: 0, easing: 'cubic-bezier(0.4, 0, 0.7, 1)' },
            { width: '100%', offset: FILL_END },
            { width: '100%', offset: GLOW_END },
            { width: '0%', offset: GLOW_END, easing: EASE_OUT },
            { width: `${step.to}%`, offset: 1 }
        ]
        : [{ width: `${step.from}%`, easing: EASE_OUT }, { width: `${step.to}%` }]);
    // Zlatá záře celé dráhy pruhu, když je plný (jen nová úroveň)
    const GLOW_FRAMES = [
        { filter: `brightness(1) drop-shadow(0 0 0 ${GOLD})`, offset: 0 },
        { filter: `brightness(1) drop-shadow(0 0 0 ${GOLD})`, offset: FILL_END - 0.06 },
        { filter: `brightness(1.25) drop-shadow(0 0 4px ${GOLD})`, offset: FILL_END + 0.06 },
        { filter: `brightness(1.25) drop-shadow(0 0 4px ${GOLD})`, offset: GLOW_END - 0.04 },
        { filter: `brightness(1) drop-shadow(0 0 0 ${GOLD})`, offset: GLOW_END + 0.1 },
        { filter: `brightness(1) drop-shadow(0 0 0 ${GOLD})`, offset: 1 }
    ];
    // Vrstva výrazu se rozsvítí a zase zhasne (krátké prolnutí na začátku a na konci)
    const showFrames = (fade) => [{ opacity: 0 }, { opacity: 1, offset: fade }, { opacity: 1, offset: 1 - fade }, { opacity: 0 }];
    const HOP_FRAMES = [
        { transform: 'translateY(0) scale(1)', transformOrigin: '50% 100%' },
        { transform: 'translateY(-3px) scale(1.06)', transformOrigin: '50% 100%', offset: 0.4 },
        { transform: 'translateY(0) scale(0.98)', transformOrigin: '50% 100%', offset: 0.75 },
        { transform: 'translateY(0) scale(1)', transformOrigin: '50% 100%' }
    ];
    // Výrazy loga k pohybu: [výraz, zpoždění, délka]
    const expressionsOf = (step) => (step.kind === 'level'
        ? [['prekvapeni', SURPRISE.delay, SURPRISE.ms], ['srdicka', HEARTS.delay, HEARTS.ms]]
        : [['mrknuti', BLINK.delay, BLINK.ms]]);
    // Jak dlouho celý pohyb trvá (po něm překreslení ukáže konečný stav)
    const totalOf = (step) => (step.kind === 'level' ? Math.max(LEVEL_MS, HEARTS.delay + HEARTS.ms) : Math.max(FLOW_MS, BLINK.delay + BLINK.ms));

    // --- Prohlížeč ---
    let shown = null; // naposledy ukázaný stav { xp, level, prestige, pct }
    let run = null; // běžící pohyb { kind, from, to, start }
    let preloaded = false;
    const owlApi = () => (G && G.MudrlantOwl) || null;
    const defaultExpression = (name) => { const Owl = owlApi(); return Owl && Owl.expressionSrc ? Owl.expressionSrc(name) : null; };
    // Spustí animaci a posune ji o uběhlý čas (překreslení během pohybu); bez WAAPI nic
    const animate = (el, frames, options, elapsed) => {
        if (!el || typeof el.animate !== 'function') return null;
        try {
            const animation = el.animate(frames, { fill: 'backwards', ...options });
            animation.currentTime = Math.max(0, elapsed);
            return animation;
        } catch (error) { return null; }
    };
    // Vrstva výrazu hned za obrázkem loga (doplňky zůstávají nad ní); po doběhnutí zmizí
    const addLayer = (owl, name, src) => {
        const logo = owl && owl.querySelector ? owl.querySelector('img') : null;
        const doc = owl && owl.ownerDocument;
        if (!logo || !doc || !src) return null;
        const old = owl.querySelector(`[data-owl-vyraz="${name}"]`);
        if (old) old.remove();
        const layer = doc.createElement('img');
        layer.setAttribute('src', src);
        layer.setAttribute('alt', '');
        layer.setAttribute('aria-hidden', 'true');
        layer.setAttribute('data-owl-vyraz', name);
        layer.className = 'owl-vyraz';
        logo.after(layer);
        return layer;
    };
    const play = (step, elapsed, { owl, bar, expression }) => {
        const total = step.kind === 'level' ? LEVEL_MS : FLOW_MS;
        const played = { bar: Boolean(animate(bar, barFrames(step), { duration: total }, elapsed)), glow: false, hop: false, layers: [] };
        if (step.kind === 'level') {
            played.glow = Boolean(animate(bar && bar.parentElement, GLOW_FRAMES, { duration: total }, elapsed));
            played.hop = Boolean(animate(owl, HOP_FRAMES, { duration: HOP.ms, delay: HOP.delay, easing: 'ease-out' }, elapsed));
        }
        for (const [name, delay, ms] of expressionsOf(step)) {
            if (elapsed >= delay + ms) continue;
            const layer = addLayer(owl, name, expression(name));
            const animation = layer ? animate(layer, showFrames(ms > 300 ? 0.08 : 0.16), { duration: ms, delay }, elapsed) : null;
            if (!layer) continue;
            if (animation && animation.finished) animation.finished.then(() => layer.remove(), () => {});
            else layer.remove();
            played.layers.push(name);
        }
        return played;
    };
    // Vrstva mrknutí se stáhne dopředu (malý obrázek), ať první mrknutí nečeká na síť
    const preload = (expression) => {
        if (preloaded || !G || typeof G.Image !== 'function') return;
        preloaded = true;
        const src = expression('mrknuti');
        if (!src) return;
        const later = typeof G.requestIdleCallback === 'function' ? (fn) => G.requestIdleCallback(fn, { timeout: 4000 }) : (fn) => G.setTimeout(fn, 2500);
        later(() => { const image = new G.Image(); image.src = src; });
    };
    // Po vykreslení hlavičky s logem. owl = obal loga [data-owl], bar = pruh [data-progress] (jeho rodič je dráha pruhu).
    // Vrátí { kind, elapsed, played } u pohybu, jinak null. now, still a expression jen pro testy.
    const paint = ({ owl = null, bar = null, xp = 0, level = 1, prestige = 0, pct = 0, now = monotonic(), still = calm(), expression = defaultExpression } = {}) => {
        const next = stateOf({ xp, level, prestige, pct });
        const prev = shown;
        shown = next;
        if (!prev) { if (!still) preload(expression); return null; }
        const step = plan(prev, next);
        if (step) run = still ? null : { ...step, start: now };
        else if (next.xp !== prev.xp || next.level !== prev.level || next.prestige !== prev.prestige) run = null;
        if (!run || still) { run = null; return null; }
        const elapsed = now - run.start;
        if (!(elapsed >= 0) || elapsed >= totalOf(run)) { run = null; return null; }
        return { kind: run.kind, elapsed, played: play(run, elapsed, { owl, bar, expression }) };
    };
    // Jen pro testy v Node: zapomene ukázaný stav
    const reset = () => { shown = null; run = null; preloaded = false; };

    return { FLOW_MS, LEVEL_MS, BLINK, SURPRISE, HEARTS, HOP, plan, barFrames, expressionsOf, totalOf, paint, reset, calm };
});
