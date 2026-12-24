// Hnízdo se k novému dni usadí (Nest.settle: nemoci, odlet, vejce od páru, sklad) až nad stavem z účtu, část app.js
// (docs/sovicka/103-kontrola-hnizda.md). Zařízení, které se pár dní neotevřelo, má starou kopii: kdyby ji usadilo dřív, než se sloučí
// s účtem, založilo by nemoci a odlety tvorům, o které se hráč na druhém zařízení každý den stará. S přihlášeným účtem proto první
// usazení dne počká na synchronizaci, nejvýš WAIT_MS. Hnízdo se mezitím kreslí z toho, co je v zařízení, jen se nic neuloží a žádné
// okno neukáže. Bez účtu, bez sítě a po neúspěšné synchronizaci se usadí hned. Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUsazeni = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const WAIT_MS = 6000;
    // account() = id přihlášeného účtu ('' = bez účtu, nečeká se), day() = pražský den, online(), sync() = spustí synchronizaci hned,
    // redraw() = překreslí Dnes nebo otevřené Hnízdo, now a later (setTimeout) kvůli testům
    const create = ({ account, day, online = () => true, sync = () => {}, redraw = () => {}, now = () => Date.now(), later = (fn, ms) => setTimeout(fn, ms) }) => {
        let ready = ''; // účet a den, pro který je stav z účtu už sloučený (nebo se na něj přestalo čekat)
        let asked = { key: '', at: 0 };
        const keyOf = (id) => `${id}|${day()}`;
        // (den se mohl během čekání změnit: synchronizace zjistila, že zařízení má špatné datum, cas-serveru.js)
        const finish = (key) => {
            const waited = Boolean(asked.key);
            ready = key;
            asked = { key: '', at: 0 };
            if (waited) later(redraw, 0);
        };
        // Má usazení ještě počkat? První dotaz dne synchronizaci sám spustí
        const waiting = () => {
            const id = account();
            if (!id || !online()) return false;
            const key = keyOf(id);
            if (ready === key) return false;
            if (asked.key !== key) {
                asked = { key, at: now() };
                later(sync, 0);
                later(() => { if (asked.key === key) finish(key); }, WAIT_MS);
                return true;
            }
            const passed = now() - asked.at;
            if (passed >= 0 && passed < WAIT_MS) return true;
            ready = key;
            asked = { key: '', at: 0 };
            return false;
        };
        return {
            waiting,
            // Synchronizace doběhla (sloučeno, nebo se nepovedla): dnes se už nečeká
            done: (id) => { if (id) finish(keyOf(id)); },
            // Někdo na synchronizaci čeká (přihlášení se teprve obnovilo)
            pending: () => { const id = account(); return Boolean(id) && asked.key === keyOf(id) && ready !== asked.key; }
        };
    };
    // Následky, které v Hnízdě spočítalo zařízení se špatným datem (hodiny napřed), mají den v budoucnosti: nic z toho se ještě nestalo.
    // Nemoc zmizí, odletěný tvor a zchladlé vejce jsou zpátky (kde bydlely; je-li tam plno, tvor čeká u babičky a vejce ve skladu) a
    // hlídání se zruší. Péče z budoucího dne platí jako dnešní. Vejce, které ze skladu zmizelo, se tu jen přestane počítat za uklizené
    // a vrátí ho sloučení s účtem. Nic neudělá den, který se liší jen o jeden (cesty). Volá se, jen když je skutečný den jistý (čas
    // serveru): při usazení (nest-ui.js) a před sloučením na obou stranách (bonus-sync.js), jinak by nemoc v účtu přečkala až do svého dne.
    const undoFuture = (Nest, input, today) => {
        const soon = Nest.addDays(today, 1);
        let state = input;
        const edit = () => { if (state === input) state = JSON.parse(JSON.stringify(input)); return state; };
        for (const from of Object.keys(input.sits)) if (from > soon && Nest.activeSit(state, from)) state = Nest.endSit(state, from).state;
        for (const [id, day] of Object.entries(input.x)) if (day > soon) delete edit().x[id];
        // Vejce za sérii platí za příští v pořadí, jinak by další čekala až do dne z budoucnosti (nest-serie.js)
        for (const [key, day] of Nest.streakFuture(input, today)) edit().g[key].d = day;
        for (const [id, c] of Object.entries(input.c)) {
            for (const need of Object.keys(c.done)) if (c.done[need] > soon) edit().c[id].done[need] = today;
            for (const ill of Object.keys(c.sick)) if (c.sick[ill] > soon) delete edit().c[id].sick[ill];
            if (c.w !== 'memory' || (c.end !== 'flown' && c.end !== 'cooled') || !(c.endDay > soon)) continue;
            const place = Nest.placeOf(c);
            const free = Nest.HOMES.includes(place) && !Nest.isTajne(place) && !Nest.homeId(edit(), place);
            Object.assign(edit().c[id], { w: free ? place : c.hatched ? 'wait' : 'sklad', st: free || c.hatched ? '' : today, end: '', endDay: '', endCare: '', at: c.at + 1 });
        }
        return state;
    };
    return { WAIT_MS, create, undoFuture };
});
