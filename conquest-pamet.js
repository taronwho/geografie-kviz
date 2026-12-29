// Dobývání: jaké otázky hráč ve hře už dostal (localStorage mudrlant.conquestAsked). Čistá logika bez DOMu, používá ji conquest-ui.js.
// - Odpověď se ve hře neopakuje, odpovědi z posledních her jen když to jinak nejde a formy, obory a druhy otázek se střídají
//   (conquest.js prepareQuestion, avoid). Zapisuje se až zodpovězená otázka (remember), ne jen připravená.
// - Otázka, kterou hráč uviděl a zavřel tlačítkem Zpět, zůstane připnutá k místu na mapě (pin) i s odebranými možnostmi po 50/50.
//   Dokud na ni neodpoví, dostane tam zase ji, i po zavření aplikace: zavíráním si lehčí otázku nevybere.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestPamet = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.conquestAsked';
    const GAMES = 20; // her v paměti
    const RECENT_GAMES = 4; // z kolika posledních jiných her se odpovědi vynechávají, pokud to jde
    const PINS = 6; // nezodpovězených otázek v jedné hře (nejnovější)
    const PIN_GAMES = 5; // nezodpovězené otázky si pamatují jen naposledy hrané hry (popis může mít i několik kB)
    const list = (value) => (Array.isArray(value) ? value.map(String) : []);
    // Místo otázky na mapě: území, stupeň opevnění a druh tahu (všechny stavby dostávají stejnou otázku)
    const placeOf = (territory, level, kind) => `${territory}|${level || 0}|${kind === 'attack' ? 'attack' : 'fortify'}`;

    // deps: { storage() = localStorage nebo null, answerKey(otázka) (conquest.js) }
    const create = ({ storage, answerKey }) => {
        const all = () => { try { const s = storage(); const value = s ? JSON.parse(s.getItem(KEY) || '{}') : {}; return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; } catch (error) { return {}; } };
        const entry = (games, id) => {
            const row = games[id] && typeof games[id] === 'object' ? games[id] : {};
            const pins = Object.entries(row.p && typeof row.p === 'object' && !Array.isArray(row.p) ? row.p : {}).filter(([, pin]) => pin && pin.q && Array.isArray(pin.q.choices));
            return { answers: list(row.a), forms: list(row.f), domains: list(row.d), kinds: list(row.k), pins: Object.fromEntries(pins) };
        };
        const save = (id, change) => {
            try {
                const s = storage();
                if (!s) return;
                const games = all();
                const next = change(entry(games, id));
                games[id] = { a: next.answers.filter(Boolean).slice(-300), f: next.forms.filter(Boolean).slice(-6), d: next.domains.filter(Boolean).slice(-4), k: next.kinds.filter(Boolean).slice(-12), t: Date.now(),
                    ...(Object.keys(next.pins).length ? { p: Object.fromEntries(Object.entries(next.pins).slice(-PINS)) } : {}) };
                const kept = Object.entries(games).sort((x, y) => ((y[1] || {}).t || 0) - ((x[1] || {}).t || 0)).slice(0, GAMES);
                s.setItem(KEY, JSON.stringify(Object.fromEntries(kept.map(([key, row], i) => { if (i < PIN_GAMES || !row || !row.p) return [key, row]; const { p, ...rest } = row; return [key, rest]; }))));
            } catch (error) { /* bez úložiště se jen může otázka zopakovat */ }
        };
        // Co se už nemá ptát: zodpovězené otázky a ty, které čekají jinde na mapě
        const asked = (id, place = null) => {
            const games = all();
            const { answers, forms, domains, kinds, pins } = entry(games, id);
            // Odpovědi z posledních jiných her: nová hra se na ně ptá, až když pro území nic jiného není
            const recent = Object.entries(games).filter(([key, row]) => key !== id && row && typeof row === 'object').sort((x, y) => (y[1].t || 0) - (x[1].t || 0)).slice(0, RECENT_GAMES).flatMap(([, row]) => list(row.a));
            return { answers: [...answers, ...Object.entries(pins).filter(([key]) => key !== place).map(([, pin]) => answerKey(pin.q))].filter(Boolean), recent, forms, domains, kinds, count: answers.length };
        };
        const pinned = (id, place) => { const pin = entry(all(), id).pins[place]; return pin ? { question: pin.q, removed: Array.isArray(pin.r) ? pin.r : null } : null; };
        const pin = (id, place, question, removed = null) => save(id, (row) => {
            const { [place]: old, ...pins } = row.pins;
            return { ...row, pins: { ...pins, [place]: { q: question, ...(removed ? { r: removed } : {}) } } };
        });
        const remember = (id, question, place = null) => save(id, (row) => {
            const { [place]: old, ...pins } = row.pins;
            return { answers: [...row.answers, answerKey(question)], forms: [...row.forms, question.form || question.family || ''], domains: [...row.domains, question.domain || ''],
                kinds: [...row.kinds, `${question.form || ''}:${question.family || ''}`], pins };
        });
        return { asked, pinned, pin, remember };
    };

    return { KEY, PINS, placeOf, create };
});
