// Hnízdo: jednorázové nápovědy, část logiky nest.js (docs/sovicka/42-tipy-hnizdo.md). Stav Hnízda nese pole nap
// (id nápovědy → den, kdy ji hráč poprvé viděl), které se ukládá do účtu a slučuje mezi zařízeními (dřívější den vyhrává),
// takže co hráč jednou viděl, neuvidí znovu ani na druhém zařízení.
// - 'pruvodce': krátký průvodce při první návštěvě Hnízda (nest-pruvodce-ui.js). Jen pro nové hráče: v Hnízdě (či krmítku) je
//   vejce nebo tvor, hráč nemá žádného dospělého tvora a nikdy se s žádným tvorem nemazlil (c.pet), nehlídá babička sova.
// - 'pruvodceMlade': druhá část průvodce o péči, jednou v prvních třech dnech po vylíhnutí prvního tvora.
// - 'prvniVejce': okno s nabídkou prvního vejce se na záložce Dnes jednou otevře samo (potom už jen řádek na Dnes).
// - 'posilovace': karta K čemu jsou v záložce Posílit zmizí, jakmile na ni hráč poprvé klepne.
// - 'novinkaBurza': okno Novinka: Burza (nest-ohlaseni-ui.js) jednou pro každého hráče, kterému se v Hnízdě ukazuje tlačítko Burzy
//   (i tomu, kdo Burzu už otevřel); ne v tutéž návštěvu Hnízda jako průvodce.
// - 'novinkaSklad': okno Novinka: Sklad vajec (nest-ohlaseni-ui.js) jednou, až je v Hnízdě poprvé vidět přepravka s vejci (oddíl 209).
// - 'praniDo30': dřívější jednorázová pozvánka Přání pro Mudrlanta, od 25. 12. 2026 se ukazuje pokaždé a značka se nepoužívá.
// - 'novinkaDuel' (do 25. 12. 2026) a 'novinkaLide' (Duel proti lidem): okno Novinka (app.js openNews, texty duel-nacteni.js) jednou
//   každému hráči, i bez Hnízda.
// - 'duelZaklady', 'duelTaktika': hrané lekce Karetního duelu (duel-lekce-ui.js). Základy se spustí samy při úplně prvním otevření
//   duelu, Taktika se jednou nabídne po první skutečné hře.
// - 'tazeni': hráč už jednou přetáhl věc na tvora, nápověda „Táhni na mládě“ nad záložkami se mu dál neukazuje (dragHintFor).
// - 'vychova': věta Mudrlanta při prvním krmení nebo hraní, které mládě něco učí: jídlo posiluje útok, nebo výdrž, hraní učí schopnost (oddíl 135).
// - 'vychovaVolba': jednou řečeno, že dospělí tvorové čekají na volbu výchovy (nest-vychova-ui.js). Řádek ve Víc zůstává, dokud čekají.
// - 'bozske1' až 'bozske3': okno za splněný cíl božského vejce (nest-bozske-ui.js, oddíl 180) už hráč viděl.
// - 'krajina': hráč už otevřel krajinu z dálky, věta v Sovím lese o přestěhovaných tvorech se dál neukazuje (oddíl 198).
// - 'fakt:<klíč>': dlouhý fakt od Mudrlanta v bublině po použití věci (barevný pamlsek, miska s vodou u zvláštních druhů) jen
//   poprvé pro každý druh věci (klíč z Nest.factKey, např. 'fakt:rasy', 'fakt:sova', 'fakt:voda-tucnak'); pak je popis věci už jen
//   v Zásobě po klepnutí na věc (nest-zasoba-ui.js). Přání hráče 13. 12. 2026: „Tohle se nemůže objevovat pokaždé.“
// nest.js volá create(ctx) vedle rodného jména (nest-jmeno.js); výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestNapovedy = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { activeSit, addDays, clone, fail, homeId, isAdult, isDay, isObject, minDay } = ctx;

    const HINT_IDS = ['pruvodce', 'pruvodceMlade', 'prvniVejce', 'posilovace', 'novinkaBurza', 'novinkaSklad', 'duelZaklady', 'duelTaktika', 'novinkaDuel', 'novinkaLide', 'praniDo30', 'tazeni', 'vychova', 'vychovaVolba', 'bozske1', 'bozske2', 'bozske3', 'krajina'];
    // Viděné fakty od Mudrlanta: klíč 'fakt:<druh věci>' (nejvýš FACT_MAX klíčů, ať stav neroste bez konce)
    const FACT_RE = /^fakt:[a-z0-9-]{1,40}$/;
    const FACT_MAX = 150;
    const isHintId = (id) => HINT_IDS.includes(id) || FACT_RE.test(id);
    const factIds = (raw) => (isObject(raw) ? Object.keys(raw).filter(id => FACT_RE.test(id) && isDay(raw[id])).sort() : []);

    // --- Čištění (parse) a sloučení (merge) ---
    const cleanNap = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const id of HINT_IDS) if (isDay(raw[id])) out[id] = raw[id];
        for (const id of factIds(raw).slice(0, FACT_MAX)) out[id] = raw[id];
        return out;
    };
    const mergeNap = (a, b) => {
        const out = {};
        const facts = [...new Set([...factIds(a), ...factIds(b)])].sort().slice(0, FACT_MAX);
        for (const id of [...HINT_IDS, ...facts]) {
            const day = minDay((a || {})[id], (b || {})[id]);
            if (day) out[id] = day;
        }
        return out;
    };

    // Den, kdy hráč nápovědu viděl ('' = ještě ne)
    const hintSeen = (state, id) => ((state && state.nap) || {})[id] || '';
    // Zápis „viděno“ (jen poprvé; další zápis nic nemění)
    const seeHint = (input, id, today) => {
        if (!isHintId(id) || !isDay(today)) return fail(input, 'Neznámá nápověda.');
        if (hintSeen(input, id)) return { state: input, ok: false };
        if (FACT_RE.test(id) && factIds((input && input.nap) || {}).length >= FACT_MAX) return { state: input, ok: false };
        const state = clone(input);
        state.nap = { ...(state.nap || {}), [id]: today };
        return { state, ok: true };
    };

    // Patří průvodce Hnízdem tomuto hráči? (stavová část podmínky; okna, tutoriál a vypnuté tipy hlídá nest-pruvodce-ui.js)
    // Vrací null (ne), nebo { id, egg: true | false } = co je na místě place k ukázání. Kdo ho viděl u vejce, dostane po vylíhnutí ještě
    // krátkou druhou část o péči ({ young: true }), nejvýš YOUNG_DAYS dní po vylíhnutí.
    const YOUNG_DAYS = 3;
    const guideFor = (state, place, today) => {
        if (!state) return null;
        const all = Object.values(state.c || {});
        if (all.some(c => c && c.hatched && (c.adult || isAdult(c)))) return null;
        if (activeSit(state, today)) return null;
        const id = homeId(state, place);
        const c = id ? state.c[id] : null;
        if (!c) return null;
        if (hintSeen(state, 'pruvodce')) return c.hatched && !hintSeen(state, 'pruvodceMlade') && addDays(c.hatched, YOUNG_DAYS) >= today ? { id, egg: false, young: true } : null;
        if (all.some(one => one && one.pet)) return null;
        return { id, egg: !c.hatched };
    };

    // Nápověda k přetažení jen nováčkovi: ještě nic nepřetáhl a nemá žádného dospělého tvora
    const dragHintFor = (state) => Boolean(state && !hintSeen(state, 'tazeni')
        && !Object.values(state.c || {}).some(c => c && c.hatched && (c.adult || isAdult(c))));

    // Patří hráči okno Novinka: Burza? (stavová část: ještě ho neviděl a Hnízdo už má; tlačítko Burzy, průvodce a okna hlídá UI)
    const burzaNewsFor = (state) => Boolean(state && !hintSeen(state, 'novinkaBurza') && Object.keys(state.c || {}).length);

    return { HINT_IDS, FACT_RE, cleanNap, mergeNap, hintSeen, seeHint, guideFor, dragHintFor, burzaNewsFor };
});
