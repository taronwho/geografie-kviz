// Hnízdo: odměny za Dobývání (docs/sovicka/114-odmeny-za-duel.md), část logiky nest.js. Místo na stupních dá peříčka podle toho, kolikátá
// hra dne to je, a materiál na stavbu, vítěz první hry dne i běžnou věc. Jestli hra odměnu dává, rozhoduje server (conquest-odmena.js).
// - Každá hra má vlastní klíč <den>|dobyvani|<čas konce>-<místo><kusy>-<podíl podle botů>-<číslo hry>. Pořadí v něm není: peříčka podle
//   pořadí spočítá rankConquest ze všech her dne, takže dva telefony dají po sloučení totéž co jeden a nic nad denní počet.
// - Stejná hra má stejné číslo a platí jednou, i když ji zapsala dvě zařízení nebo se aplikace zavřela před potvrzením serveru.
// nest.js volá create(ctx) hned za odměnami za duel; výstupy jsou v API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestDobyvaniOdmeny = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { basic, clone, grant, has, hash, isDay, minDay, piece, started, timeIn, homeDrop, joinCounts } = ctx;
    // Peříčka: řádek = 1. až 3. místo, sloupec = kolikátá hra dne. S boty krát jejich podíl (jako XP), nejméně CONQUEST_MIN
    const CONQUEST_FEATHERS = [[24, 18, 12], [16, 12, 8], [10, 8, 5]];
    const CONQUEST_MIN = 2;
    const CONQUEST_PIECES = [2, 1, 1]; // materiál podle místa, boti ho nekrátí
    const CONQUEST_DAY = 3; // kolik her s odměnou je za den
    const CONQUEST_MATS = 5; // denní strop materiálu z Dobývání, zvlášť od ostatních her (MAT_SOURCE_CAP.dobyvani)
    const KEY = /^(\d{4}-\d{2}-\d{2})\|dobyvani\|([0-9a-z]{4})-([123])([012])-(\d{1,3})-([0-9a-z]{1,7})$/;

    const parseKey = (key) => { const m = KEY.exec(key); return m ? { key, day: m[1], at: m[2], place: Number(m[3]), pieces: Number(m[4]), share: Number(m[5]), id: m[6] } : null; };
    // Hry podle konce. Stejnou hru s jiným počtem kusů (dvě zařízení zapsala jinak plný den) vede zápis s víc kusy
    const gamesOf = (state, day = '') => Object.keys(state.g).filter(key => key.includes('|dobyvani|') && (!day || key.startsWith(`${day}|`))).map(parseKey).filter(Boolean)
        .sort((a, b) => (`${a.day}${a.at}` < `${b.day}${b.at}` ? -1 : `${a.day}${a.at}` > `${b.day}${b.at}` ? 1 : a.key < b.key ? 1 : -1));
    const firstKey = (day) => `${day}|dobyvani|prvni`;
    const gameId = (id) => hash(`dobyvani|${id}`).toString(36);
    const count = (i) => Object.values(i || {}).reduce((sum, n) => sum + n, 0);
    const feathersFor = (place, order, share = 100) => Math.max(CONQUEST_MIN, Math.round(CONQUEST_FEATHERS[place - 1][order] * share / 100));
    // Nejvýš tolik kusů, vždy stejné: dvě zařízení, která den srovnají každé samo, se neliší
    const trim = (items, max) => { const out = {}; let left = max; for (const id of Object.keys(items || {}).sort()) { const n = Math.min(items[id], left); if (n > 0) out[id] = n; left -= n; } return out; };
    // Peříčka podle pořadí ve dni, hry a kusy nad denní počet pryč a každá hra jen jednou. Závisí jen na tom, které hry ve stavu jsou
    const rankConquest = (state) => {
        const seen = new Set();
        const days = new Map();
        for (const game of gamesOf(state)) {
            const day = days.get(game.day) || { games: 0, pieces: 0 };
            days.set(game.day, day);
            const over = seen.has(game.id) || day.games >= CONQUEST_DAY;
            seen.add(game.id);
            if (over) { delete state.g[game.key]; continue; }
            // Strop kusů hlídá conquestReward, přes něj se den dostane až sloučením dvou zařízení, z nichž každé vidělo jen své hry
            const pieces = Math.min(game.pieces, CONQUEST_MATS - day.pieces);
            const g = state.g[game.key];
            if (count(g.i) > pieces) { const i = trim(g.i, pieces); if (count(i)) g.i = i; else delete g.i; }
            // (věc, která se nevešla do plné zásoby, je peříčko navíc, viz grant v nest.js)
            g.f = feathersFor(game.place, day.games, game.share) + pieces - count(g.i);
            day.games += 1;
            day.pieces += pieces;
        }
    };
    const add = (out, g) => { if (!g) return out; out.f += g.f || 0; for (const [id, n] of Object.entries(g.i || {})) out.i[id] = (out.i[id] || 0) + n; return out; };
    const sumOf = (state, day) => Object.keys(state.g).filter(key => key.startsWith(`${day}|dobyvani|`)).reduce((out, key) => add(out, state.g[key]), { f: 0, i: {} });
    // Co má ve stavu jedna hra, u vítěze první hry dne i s věcí navíc
    const gotOf = (state, game) => add(add({ f: 0, i: {} }, state.g[game.key]), game.place === 1 && gamesOf(state, game.day)[0].id === game.id ? state.g[firstKey(game.day)] : null);

    // game = { id: číslo hry, place: 1 až 3, share: podíl podle botů v procentech, at: kdy hra skončila }, ctx = { today, day = den konce, now }.
    // Vrací { state, got: { f, i } | null, full = dnešní odměny už jsou pryč }. Hra, kterou stav zná, nic nepřidá a got je, co za ni přišlo
    const conquestReward = (input, game, { today, day = today, now = Date.now() } = {}) => {
        const none = { state: input, got: null };
        if (!isDay(today) || !isDay(day) || !started(input) || !game || !game.id || ![1, 2, 3].includes(game.place)) return none;
        const id = gameId(game.id);
        const known = gamesOf(input).find(x => x.id === id);
        if (known) return { ...none, got: gotOf(input, known) };
        // Den hry, nejvýš dnešek. Den, který už je sečtený v base, by odměnu nepustil: hra pak platí za dnešek
        const on = input.base.before && minDay(day, today) < input.base.before ? today : minDay(day, today);
        const games = gamesOf(input, on);
        if (games.length >= CONQUEST_DAY) return { ...none, full: true };
        const state = clone(input);
        const before = sumOf(state, on);
        const share = Number.isFinite(game.share) ? Math.max(0, Math.min(100, Math.round(game.share))) : 100;
        const pieces = Math.min(CONQUEST_PIECES[game.place - 1], Math.max(0, CONQUEST_MATS - games.reduce((sum, x) => sum + x.pieces, 0)));
        const key = `${on}|dobyvani|${timeIn(on, on === day && game.at > 0 ? game.at : now)}-${game.place}${pieces}-${share}-${id}`;
        const content = {};
        for (let k = 0; k < pieces; k++) piece(state, content, on, `${key}|${k}`, 'dobyvani');
        grant(state, key, on, content);
        rankConquest(state);
        if (game.place === 1 && gamesOf(state, on)[0].id === id && !has(state.g, firstKey(on))) {
            const extra = {};
            basic(state, extra, firstKey(on));
            grant(state, firstKey(on), on, extra);
        }
        // Kus na domov pro ptáka ze země (nest-domov-stavba.js, oddíl 164) navíc, má vlastní klíč podle čísla hry
        const home = has(state.g, key) ? homeDrop(state, on, 'hra', `dobyvani|${id}`) : null;
        const after = sumOf(state, on);
        return { state, got: { f: Math.max(0, after.f - before.f), i: joinCounts(Object.fromEntries(Object.entries(after.i).map(([item, n]) => [item, n - (before.i[item] || 0)]).filter(([, n]) => n > 0)), home) } };
    };
    return { CONQUEST_DAY, CONQUEST_FEATHERS, CONQUEST_MATS, CONQUEST_MIN, CONQUEST_PIECES, conquestReward, rankConquest };
});
