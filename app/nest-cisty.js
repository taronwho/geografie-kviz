// Hnízdo: odměna za Čistý den (docs/sovicka/77-cisty-den.md, SQL bloky 92 a 96), část logiky nest.js. Server zapíše čistý den
// s odměnou (clean_days: claim_clean_day, clean_days_list) a aplikace ji připíše do Hnízda jako odměnu cisty|RRRR-MM-DD: jednou za den,
// z druhého zařízení nic navíc (klíč odměny je stejný). Zůstatek na serveru (nest_market_wallet) ji přičte, až se Hnízdo uloží
// do účtu. Starší dny (schéma 92) mají jen peříčka 20 / 30 / 40, nové dny (blok 96) peříčka 10 / 15 / 20 a předměty: materiál na stavbu
// hnízd, posilovač, hlídací babičku sovu nebo ozdobu ('ozdoba': konkrétní vybere tady). Balíček karet dne přidává app.js přes
// Nest.packReward (liga|cisty-RRRR-MM-DD-<druh>, nest-karty.js LEAGUE_PACKS).
// nest.js volá create(ctx) hned za sázkami o peříčka (nest-sazky.js); výstupy jsou v API Nest.*. Čistá logika bez DOMu.
// Pomocníci, které nest.js definuje až později (stavba, výzdoba), přicházejí jako funkce a volají se až při připsání odměny.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestCisty = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { balance, building, clone, decoIds, ensureSeed, grant, has, inSeason, isDay, isObject, ITEMS, materials, rand } = ctx;
    // Peříčka dne: 20 / 30 / 40 do schématu 92, 10 / 15 / 20 od bloku 96
    const CLEAN_F = [10, 15, 20, 30, 40];
    const CLEAN_ROWS_MAX = 400;
    // Předměty, které server do dárků dává (blok 96, clean_day_items_ok); 'ozdoba' = ozdoba mimo sezónu, kterou hráč ještě nemá
    const CLEAN_ITEMS = ['vetvicky', 'mech', 'vlna', 'vitaminy', 'zlaty-pamlsek', 'teply-kamen', 'lekarnicka', 'pomocnik-babicka-sova', 'ozdoba'];
    const CLEAN_ITEM_MAX = 9;
    // Materiál, když už není co stavět: peříčka za kus (prodej v Tržnici dává 2); ozdoba, když hráč má všechny mimo sezónu: peříčka
    const CLEAN_MAT_F = 3;
    const CLEAN_DECO_F = 10;
    const cleanKey = (day) => `cisty|${day}`;
    // Předměty z řádku serveru: jen známé, celé počty 1 až 9 ({} když nic)
    const cleanItems = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const id of CLEAN_ITEMS) {
            const n = Number(raw[id]);
            if (Number.isInteger(n) && n >= 1 && n <= CLEAN_ITEM_MAX) out[id] = n;
        }
        return out;
    };
    // Ozdoba do dárku: ta, kterou hráč ještě nemá a která se den odměny v Tržnici neprodává (sezónní ozdoba mimo svou sezónu),
    // ze semínka a dne (stejná na všech zařízeních se stejným Hnízdem); žádná taková = ''
    const decoFor = (state, day) => {
        const have = balance(state).items;
        const list = decoIds().filter(id => ITEMS[id].season && !inSeason(id, day) && !(have[id] > 0));
        return list.length ? list[Math.floor(rand(ensureSeed(state), `${cleanKey(day)}|ozdoba`) * list.length)] : '';
    };
    // Obsah odměny dne v Hnízdě: { f, i } s proměnou materiálu (nic se nestaví) a ozdoby (nic nechybí) v peříčka
    const contentFor = (state, day, f, items) => {
        const content = { f, i: {} };
        const build = building(state);
        for (const [id, n] of Object.entries(items)) {
            if (materials().includes(id) && !build) { content.f += CLEAN_MAT_F * n; continue; }
            if (id === 'ozdoba') {
                const deco = decoFor(state, day);
                if (deco) content.i[deco] = (content.i[deco] || 0) + 1;
                else content.f += CLEAN_DECO_F;
                continue;
            }
            content.i[id] = (content.i[id] || 0) + n;
        }
        if (!Object.keys(content.i).length) delete content.i;
        return content;
    };
    // Řádky ze serveru ([{ d, f, i }] z clean_days_list, nebo odpověď claim_clean_day { day, feathers, items }) → Hnízdo:
    // { state, changed, got: [{ day, f, i? }] } (co opravdu přibylo, po proměnách). Den, který už odměnu má (nebo je starší než
    // sloučené odměny), se přeskočí.
    const reconcileCleanDays = (input, rows) => {
        let state = input;
        const got = [];
        for (const row of (Array.isArray(rows) ? rows : [rows]).slice(0, CLEAN_ROWS_MAX)) {
            if (!isObject(row)) continue;
            const day = row.d || row.day;
            const f = Number(row.f !== undefined ? row.f : row.feathers);
            if (!isDay(day) || !CLEAN_F.includes(f) || has(state.g || {}, cleanKey(day))) continue;
            const next = state === input ? clone(input) : state;
            const out = grant(next, cleanKey(day), day, contentFor(next, day, f, cleanItems(row.i !== undefined ? row.i : row.items)));
            if (out) { state = next; got.push({ day, f: out.f || 0, ...(out.i ? { i: { ...out.i } } : {}) }); }
        }
        return { state: got.length ? state : input, changed: got.length > 0, got };
    };
    return { CLEAN_F, CLEAN_ITEMS, CLEAN_MAT_F, CLEAN_DECO_F, cleanKey, cleanItems, reconcileCleanDays };
});
