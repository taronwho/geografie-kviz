// Dobývání: kdy zazní zvuky ze zvuky/dobyvani-*.mp3 (docs/sovicka/170-zvuky-v-kvizech.md). Čistá logika bez DOMu, volá ji conquest-ui.js.
// Každý děj zazní jednou: začátek hry, začátek kola a vyhlášení si pamatuje zařízení (localStorage mudrlant.conquestZvuky), útok pozná
// podle bitvy a výsledek útoku podle nového záznamu tahu, takže překreslení ani obnova ze serveru nic nezopakují.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestZvuky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.conquestZvuky';
    const GAMES = 30; // her v paměti
    const GAP_MS = 1300; // nové kolo zazní až po výsledku útoku

    // Výsledek útoků, které se mě týkají (útočím já, nebo je území moje): nejsilnější děj z nových záznamů, '' = nic
    const outcome = (before, after, meId, isHome = () => false) => {
        const known = new Set((before || []).map(move => move.id));
        const fresh = (after || []).filter(move => !known.has(move.id));
        const mine = fresh.filter(move => meId && (move.u === meId || move.v === meId) && ['attack', 'defend'].includes(move.k));
        const won = new Set(fresh.filter(move => ['capture', 'breach'].includes(move.r)).map(move => move.t));
        const has = (test) => mine.some(test);
        if (has(move => move.r === 'capture' && (move.h || isHome(move.t)))) return 'dobyvani-pad-hradu';
        if (has(move => move.r === 'capture')) return 'dobyvani-dobyto';
        if (has(move => move.r === 'breach')) return 'dobyvani-zasah-hradu';
        if (has(move => !won.has(move.t) && (move.r === 'repel' || (move.r === 'fail' && move.k === 'attack' && move.v)))) return 'dobyvani-ubraneno';
        return '';
    };
    // Výsledek mého vlastního tahu: done = odpověď serveru { r }, info = území před tahem, taken = území získal někdo jiný
    const ownOutcome = (done, info, { attack = false, defend = false, taken = false } = {}) => {
        if (done.r === 'capture') return info.home ? 'dobyvani-pad-hradu' : 'dobyvani-dobyto';
        if (done.r === 'breach') return 'dobyvani-zasah-hradu';
        if (done.r === 'repel' || (done.r === 'fail' && attack && !defend && !taken && info.owner)) return 'dobyvani-ubraneno';
        return '';
    };

    // deps: { storage() = localStorage nebo null, sound(jméno), later(fn, ms) }
    const create = ({ storage, sound, later = (fn, ms) => setTimeout(fn, ms) }) => {
        const session = {}; // bez úložiště platí aspoň do zavření aplikace
        const all = () => { try { const s = storage(); const value = s ? JSON.parse(s.getItem(KEY) || '{}') : null; return value && typeof value === 'object' && !Array.isArray(value) ? { ...session, ...value } : session; } catch (error) { return session; } };
        const get = (id) => all()[id] || {};
        const put = (id, change) => {
            const { [id]: old, ...rest } = all();
            const row = { ...old, ...change };
            session[id] = row;
            try { const s = storage(); if (s) s.setItem(KEY, JSON.stringify(Object.fromEntries([[id, row], ...Object.entries(rest)].slice(0, GAMES)))); } catch (error) { /* bez úložiště */ }
        };
        // Hráč je na tahu: jednou za kolo, když má tahy. Poprvé v prvním kole místo toho začátek hry. wait = právě zní výsledek útoku
        const turn = (state, out = false, wait = false) => {
            const budget = state && state.budget;
            if (!budget || out || state.status === 'finished' || !(budget.left > 0)) return;
            const row = get(state.id);
            if (row.t !== undefined && row.t >= budget.period) return;
            put(state.id, { t: budget.period });
            const name = row.t === undefined && budget.period === 0 ? 'dobyvani-zacatek' : 'dobyvani-muj-tah';
            if (wait) later(() => sound(name), GAP_MS); else sound(name);
        };
        // Vyhlášení pořadí, jednou za hru. quiet = závěr už hráč dřív viděl
        const end = (id, quiet = false) => { if (get(id).k) return; put(id, { k: 1 }); if (!quiet) sound('dobyvani-konec'); };
        // Někdo útočí na moje nebo sousední území: i víc bitev naráz zazní jednou
        const attack = () => sound('dobyvani-utok');
        const result = (name) => { if (name) sound(name); return Boolean(name); };
        return { turn, end, attack, result };
    };
    return { KEY, outcome, ownOutcome, create };
});
