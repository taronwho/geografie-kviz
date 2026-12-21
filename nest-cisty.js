// Hnízdo: odměna za Čistý den (docs/sovicka/76-cisty-den.md, SQL blok 92), část logiky nest.js. Server zapíše čistý den s peříčky
// (clean_days: claim_clean_day, clean_days_list) a aplikace je připíše do Hnízda jako odměnu cisty|RRRR-MM-DD: jednou za den,
// z druhého zařízení nic navíc (klíč odměny je stejný). Zůstatek na serveru (nest_market_wallet) je přičte, až se Hnízdo uloží
// do účtu. Balíček karet za 7 čistých dnů v řadě přidává app.js přes Nest.packReward (liga|cisty-RRRR-MM-DD).
// nest.js volá create(ctx) hned za sázkami o peříčka (nest-sazky.js); výstupy jsou v API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestCisty = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { clone, grant, has, isDay, isObject } = ctx;
    const CLEAN_F = [20, 30, 40];
    const CLEAN_ROWS_MAX = 400;
    const cleanKey = (day) => `cisty|${day}`;
    // Řádky ze serveru ([{ d, f }] z clean_days_list, nebo odpověď claim_clean_day { day, feathers }) → Hnízdo:
    // { state, changed, got: [{ day, f }] }. Den, který už odměnu má (nebo je starší než sloučené odměny), se přeskočí.
    const reconcileCleanDays = (input, rows) => {
        let state = input;
        const got = [];
        for (const row of (Array.isArray(rows) ? rows : [rows]).slice(0, CLEAN_ROWS_MAX)) {
            if (!isObject(row)) continue;
            const day = row.d || row.day;
            const f = Number(row.f !== undefined ? row.f : row.feathers);
            if (!isDay(day) || !CLEAN_F.includes(f) || has(state.g || {}, cleanKey(day))) continue;
            const next = state === input ? clone(input) : state;
            if (grant(next, cleanKey(day), day, { f })) { state = next; got.push({ day, f }); }
        }
        return { state: got.length ? state : input, changed: got.length > 0, got };
    };
    return { CLEAN_F, cleanKey, reconcileCleanDays };
});
