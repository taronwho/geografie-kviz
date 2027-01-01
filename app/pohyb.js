// Pohyb výsledků (docs/sovicka/70-pohyb-vysledku.md): malý pomocník bez herní logiky pro obrazovky výsledků Kvízu dne, Víkendového
// kvízu, Bleskovky, Přežití a výzvy. Skóre doběhne od nuly, řada políček se odkryje zleva, sova a štítky vyskočí, rekord dopadne
// jako razítko a za výjimečný výsledek krátce zaprší zlato (třídy pohyb-* a gold-rain v src/input.css, blok „Pohyb výsledků“).
// Pravidla:
// - Konečný stav je v HTML od začátku (text skóre čtou testy i čtečka): počítadlo je jen pseudoprvek ::after nad průhledným
//   skutečným textem, který po doběhnutí zmizí. Rozměry se nemění (číslice tabular-nums, chybějící řády jako číslicové mezery).
// - Pohyb je funkcí času od prvního vykreslení výsledku (start(klíč)): překreslení během pohybu (Kvíz dne po načtení pořadí) ho jen
//   dovede dál (zpoždění --pohyb-d minus uběhlý čas), pozdější překreslení ukáže rovnou konečný stav. Klíč je pokus (hra, den, hráč): textové klíče si
//   zařízení pamatuje (mudrlant.pohyb, posledních 40), ať se výsledek po restartu aplikace nepřehraje znovu; objekt (hra v paměti)
//   jen do zavření.
// - Při „omezit pohyb“ (prefers-reduced-motion: reduce) se nic nepřidá, je hned konečný stav.
// - Animují se jen opacity, scale, translate, rotate a filter; nic neuhne pod prstem. Žádné inline styly v HTML (CSP), proměnné
//   přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPohyb = api;
})(typeof self !== 'undefined' ? self : this, (G) => {
    'use strict';
    const KEY = 'mudrlant.pohyb';
    const KEEP = 40;
    // Jak dlouho od prvního vykreslení se pohyb ještě dovede dál (výchozí); po něm překreslení ukáže konečný stav
    const WINDOW = 2400;
    const COUNT_MS = 800;
    const STEP_MS = 60;
    const RAIN_SPARKS = 14;
    const monotonic = () => (G && G.performance && typeof G.performance.now === 'function' ? G.performance.now() : Date.now());
    const calm = () => {
        try { return !(G && typeof G.matchMedia === 'function') || G.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { return true; }
    };

    // --- Značka „ukázáno“ na pokus ---
    const starts = new Map();
    const objectStarts = new WeakMap();
    let stored = null;
    const storage = () => { try { return G && G.localStorage ? G.localStorage : null; } catch (error) { return null; } };
    const readStored = () => {
        if (stored) return stored;
        try { const store = storage(); stored = store ? JSON.parse(store.getItem(KEY) || '[]') : []; } catch (error) { stored = []; }
        if (!Array.isArray(stored)) stored = [];
        stored = stored.filter(item => typeof item === 'string');
        return stored;
    };
    const remember = (key) => {
        stored = [...readStored().filter(item => item !== key), key].slice(-KEEP);
        try { const store = storage(); if (store) store.setItem(KEY, JSON.stringify(stored)); } catch (error) { /* bez úložiště jen v paměti */ }
    };
    // Klíč pokusu z částí ('kviz-dne', den, hráč); prázdné části se vynechají
    const keyOf = (...parts) => parts.filter(part => part !== null && part !== undefined && part !== '').map(String).join('|');
    // Kolik ms pohyb pokusu běží: 0 = první vykreslení (pohyb začíná), číslo = překreslení během pohybu, null = už ukázáno
    // (nebo omezený pohyb, bez klíče). window = jak dlouho po začátku se ještě dovede dál.
    const start = (key, { window = WINDOW, now = monotonic(), still = calm() } = {}) => {
        if (still || key === null || key === undefined || key === '') return null;
        if (typeof key === 'object') {
            if (!objectStarts.has(key)) { objectStarts.set(key, now); return 0; }
        } else {
            const id = String(key);
            if (!starts.has(id)) {
                if (readStored().includes(id)) return null;
                starts.set(id, now);
                if (starts.size > KEEP) starts.delete(starts.keys().next().value);
                remember(id);
                return 0;
            }
        }
        const elapsed = now - (typeof key === 'object' ? objectStarts.get(key) : starts.get(String(key)));
        return elapsed >= 0 && elapsed < window ? Math.round(elapsed) : null;
    };
    // Jen pro testy v Node: zapomene všechny značky
    const reset = () => { starts.clear(); stored = null; };

    // --- Počítadlo ---
    // Text překryvu pro hodnotu n: stejné okolí jako skutečný text, chybějící řády doplní neviditelné nuly (stejná šířka)
    const countParts = (text, n) => {
        const match = /\d+/.exec(String(text || ''));
        if (!match) return null;
        const digits = match[0].length;
        const value = String(Math.max(0, Math.min(Number(match[0]), Math.round(n))));
        return { before: text.slice(0, match.index), pad: '0'.repeat(Math.max(0, digits - value.length)), value, after: text.slice(match.index + digits) };
    };
    // Text počítadla: chybějící řády jako číslicová mezera (U+2007, s tabular-nums široká jako číslice), takže šířka zůstává
    const FIGURE = '\u2007';
    const countText = (text, n) => { const parts = countParts(text, n); return parts ? `${parts.before}${FIGURE.repeat(parts.pad.length)}${parts.value}${parts.after}` : String(text || ''); };
    const targetOf = (text) => { const match = /\d+/.exec(String(text || '')); return match ? Number(match[0]) : null; };
    // Průběh 0 → 1 se zpomalením na konci (ease-out)
    const eased = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    // Hodnota počítadla v čase (ms od začátku jeho pohybu)
    const countValue = (target, elapsed, ms = COUNT_MS) => (elapsed <= 0 ? 0 : elapsed >= ms ? target : Math.round(target * eased(elapsed / ms)));
    // Délka počítadla podle cíle: malá čísla rychleji (600 až 900 ms)
    const countMs = (target) => Math.round(600 + Math.min(10, Math.max(0, Number(target) || 0)) * 30);

    // --- Pohyb v DOM (jen prohlížeč) ---
    const setDelay = (el, ms) => { el.style.setProperty('--pohyb-d', `${Math.round(ms)}ms`); };
    const addMotion = (el, cls, at, skip) => {
        if (!el) return null;
        el.classList.add(cls);
        setDelay(el, at - (skip || 0));
        return el;
    };
    // Prvek vyskočí (modePop) v čase at (ms od začátku pohybu výsledku)
    const pop = (el, { at = 0, skip = 0 } = {}) => addMotion(el, 'pohyb-pop', at, skip);
    // Prvek dopadne jako razítko (pohybRazitko, menší obdoba sealStamp)
    const stamp = (el, { at = 0, skip = 0 } = {}) => addMotion(el, 'pohyb-razitko', at, skip);
    // Řada prvků se odkryje zleva (otočení kolem svislé osy), krok step ms
    const reveal = (nodes, { at = 0, step = STEP_MS, skip = 0 } = {}) => {
        const list = Array.from(nodes || []);
        list.forEach((el, index) => addMotion(el, 'pohyb-odkryj', at + index * step, skip));
        if (list[0] && list[0].parentElement) list[0].parentElement.classList.add('pohyb-hloubka');
        return list.length ? at + (list.length - 1) * step + 320 : at;
    };
    // Číslo v textu prvku doběhne od nuly; vrátí čas konce (ms od začátku pohybu výsledku). Skutečný text zůstane v prvku (je jen
    // průhledný), počítadlo kreslí pseudoprvek ::after z atributu data-pohyb-n (není v textu prvku, čtečka ho nečte), takže testy
    // i čtečka mají od začátku konečný text. Mění se jen atribut, ne obsah (hlídači změn obsahu v app.js sledují přidané prvky).
    const count = (el, { at = 0, ms = null, skip = 0 } = {}) => {
        if (!el || !el.ownerDocument) return at;
        const text = el.textContent;
        const target = targetOf(text);
        if (!target) return at;
        const length = ms || countMs(target);
        if (skip >= at + length) return at + length;
        const paint = (n) => { el.setAttribute('data-pohyb-n', countText(text, n)); };
        const began = monotonic() - skip;
        const finish = () => { el.classList.remove('pohyb-cislo'); el.removeAttribute('data-pohyb-n'); };
        const frame = () => {
            if (!el.isConnected) return;
            const elapsed = monotonic() - began - at;
            paint(countValue(target, elapsed, length));
            if (elapsed >= length) { finish(); return; }
            G.requestAnimationFrame(frame);
        };
        paint(countValue(target, skip - at, length));
        el.classList.add('pohyb-cislo');
        G.requestAnimationFrame(frame);
        return at + length;
    };
    // Krátký zlatý déšť z karty (jiskry gold-rain zpoza prvku from, karta je při něm overflow-hidden); jen za výjimečný výsledek
    const rain = (box, { at = 0, skip = 0, from = null } = {}) => {
        if (!box || !box.ownerDocument || skip > at + 1200) return null;
        const doc = box.ownerDocument;
        box.classList.add('pohyb-dest-karta');
        const drops = doc.createElement('div');
        drops.className = 'gold-rain pohyb-dest';
        drops.setAttribute('aria-hidden', 'true');
        drops.dataset.pohybDest = '';
        for (let index = 0; index < RAIN_SPARKS; index++) drops.appendChild(Object.assign(doc.createElement('i'), { className: 'gold-rain-spark' }));
        if (from && from.getBoundingClientRect) {
            const outer = box.getBoundingClientRect();
            const inner = from.getBoundingClientRect();
            if (outer.width && inner.width) {
                drops.style.setProperty('left', `${Math.round(inner.left + inner.width / 2 - outer.left)}px`);
                drops.style.setProperty('top', `${Math.round(inner.top + inner.height / 2 - outer.top)}px`);
            }
        }
        setDelay(drops, at - skip);
        box.appendChild(drops);
        return drops;
    };

    // Celý výsledek jedním voláním po vykreslení: sova vyskočí, řada políček se odkryje zleva, skóre doběhne, pak štítky (after)
    // vyskočí, razítko (stampEl) dopadne a za výjimečný výsledek (gold) zaprší zlato z karty. Vrátí { skip, end } (end = konec
    // počítadla v ms od začátku pohybu), nebo null, když se nic nehýbe (už ukázáno, omezený pohyb).
    const result = ({ key, card = null, owl = null, score = null, cells = [], after = [], stampEl = null, gold = false, window = WINDOW } = {}) => {
        const skip = start(key, { window });
        if (skip === null) return null;
        pop(owl, { at: 0, skip });
        const cellsEnd = reveal(cells, { at: 120, skip });
        const end = Math.max(count(score, { at: 120, skip }), Array.from(cells || []).length ? cellsEnd - 200 : 0);
        Array.from(after || []).filter(Boolean).forEach((el, index) => pop(el, { at: end + 60 + index * 90, skip }));
        if (stampEl) stamp(stampEl, { at: end + 60, skip });
        if (gold) rain(card, { at: end + 160, skip, from: owl });
        return { skip, end };
    };

    return { KEY, KEEP, WINDOW, COUNT_MS, STEP_MS, calm, keyOf, start, reset, countParts, countText, countValue, countMs, eased, pop, stamp, reveal, count, rain, result };
});
