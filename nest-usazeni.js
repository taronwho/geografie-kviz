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
        const finish = (key) => {
            const waited = asked.key === key && ready !== key;
            ready = key;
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
    return { WAIT_MS, create };
});
