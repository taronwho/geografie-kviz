// Rámečky profilu: skupiny pro okno výběru, postup k nezískaným rámečkům a cíle ve hře (look.js GOAL_FRAMES), za které se rámeček
// zapíše mezi dary v účtu (docs/sovicka/100-ramecky-profilu.md). Okno a napojení na aplikaci je v look-ramecky-okno-ui.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root.MudrlantLook || (isNode ? require('./look.js') : null));
    if (isNode) module.exports = api;
    else root.MudrlantLookRamecky = api;
})(typeof self !== 'undefined' ? self : this, (Look) => {
    'use strict';
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const whole = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

    // --- Skupiny okna (Moje = co hráč má). Pořadí v seznamu je pořadí dlaždic ---
    const PLAIN = 'zadny';
    const GROUPS = [
        { id: 'moje', title: 'Moje' },
        { id: 'urovne', title: 'Úrovně', ids: ['bronz', 'stribro', 'zlato', 'ohen', 'more', 'diamant', 'soukoli', 'galaxie', 'kralovsky-vavrin', 'prestiz'] },
        { id: 'ligy', title: 'Ligy', ids: ['liga-stribro', 'liga-zlato', 'liga-platina', 'liga-diamant', 'liga-mistr', 'medailista', 'mistr-turnaje', 'duel-stribro', 'duel-zlato', 'duel-platina', 'duel-diamant', 'duel-mistr'] },
        { id: 'sezony', title: 'Sezóny', ids: Look ? Look.FRAMES.filter(item => item.source === 'season').map(item => item.id) : [] },
        { id: 'vykony', title: 'Výkony', ids: ['jiskra', 'plamen', 'stovka', 'vecny-ohen', 'vavrin', 'blesk', 'led', 'dobyvatel', 'drak', 'sberatel', 'pratelsky', 'parta'] },
        { id: 'hry', title: 'Hry', ids: ['hnizdo', 'plny-les', 'bajna-kridla', 'karetni-vejir', 'karetni-koruna', 'srdce-robota', 'bublinky', 'zlate-koste', 'arena', 'poklad', 'duha-mracky', 'ruze'] }
    ];
    const groupOf = (id) => { const group = GROUPS.find(entry => entry.ids && entry.ids.includes(id)); return group ? group.id : 'moje'; };
    // Rámečky skupiny (položky katalogu). Moje: „Bez rámečku“ a pak získané v pořadí skupin; rámeček mimo skupiny (kdyby v GROUPS chyběl) na konci
    const itemsOf = (groupId, ctx) => {
        const group = GROUPS.find(entry => entry.id === groupId);
        if (!Look || !group) return [];
        if (group.ids) return group.ids.map(id => Look.find('frames', id)).filter(Boolean);
        const order = GROUPS.flatMap(entry => entry.ids || []);
        const rank = (item) => (item.id === PLAIN ? -1 : order.includes(item.id) ? order.indexOf(item.id) : order.length);
        return Look.FRAMES.filter(item => item.id === PLAIN || Look.isUnlocked(item, ctx)).sort((a, b) => rank(a) - rank(b));
    };
    // Kolik ze skupiny hráč má: { have, all } („Bez rámečku“ se nepočítá)
    const countOf = (groupId, ctx) => {
        const items = itemsOf(groupId, ctx).filter(item => item.id !== PLAIN);
        return { have: items.filter(item => Look.isUnlocked(item, ctx)).length, all: items.length };
    };
    // Stránky mřížky (12 dlaždic = tři řady po čtyřech)
    const PAGE = 12;
    const pagesOf = (items) => Math.max(1, Math.ceil(items.length / PAGE));
    const pageOf = (items, id) => { const at = items.findIndex(item => item.id === id); return at < 0 ? 0 : Math.floor(at / PAGE); };

    // --- Cíle ve hře ---
    // Počítadla z uložených dat: nest = stav Hnízda (Nest.parse), Nest = modul, duelWins = výhry v Karetním duelu proti botům { soupeř: počet },
    // peopleWins = výhry proti lidem (číslo ze serveru), cleanDays = počet Čistých dnů, badges = odznaky { id: den }, bossIds = poražení bossové
    const countsOf = ({ nest = null, Nest = null, duelWins = null, peopleWins = 0, cleanDays = 0, badges = null, bossIds = [] } = {}) => {
        const wins = isObject(duelWins) ? duelWins : {};
        const species = nest && Nest ? Nest.album(nest).list.filter(entry => entry.seen).map(entry => entry.sp) : [];
        const bosses = new Set([...(Array.isArray(bossIds) ? bossIds : []), ...Object.keys(isObject(badges) ? badges : {}).filter(id => /^boss-[a-z]+$/.test(id)).map(id => id.slice(5))]);
        return {
            dospely: nest && Nest ? Object.values(nest.c || {}).filter(creature => Nest.isAdult(creature)).length : 0,
            druhy: species.length,
            legendy: Nest ? species.filter(sp => Nest.isLegendSp(sp)).length : 0,
            duely: Object.values(wins).reduce((sum, value) => sum + whole(value), 0) + whole(peopleWins),
            super: whole(wins.super),
            ciste: whole(cleanDays),
            bossove: bosses.size
        };
    };
    // Postup k cíli { have, need }, nebo null (rámeček není za cíl)
    const goalProgress = (item, counts) => (item && item.goal ? { have: Math.min(item.need, whole((counts || {})[item.goal])), need: item.need } : null);
    // Splněné cíle, jejichž rámeček hráč ještě nemá mezi dary (gifts = rewards.gifts)
    const dueGoals = (gifts, counts) => {
        const owned = isObject(gifts) && Array.isArray(gifts.frames) ? gifts.frames : [];
        return (Look ? Look.GOAL_FRAMES : []).filter(item => item.goal && !owned.includes(item.id) && whole((counts || {})[item.goal]) >= item.need);
    };
    // Rámečky mezi dary: nový stav odměn (rewards.js), zůstanou navždy, i když tvor z Hnízda odejde
    const withFrames = (state, items) => ({ ...state, gifts: { ...state.gifts, frames: [...new Set([...((state.gifts || {}).frames || []), ...items.map(item => item.id)])] } });

    return { PLAIN, GROUPS, groupOf, itemsOf, countOf, PAGE, pagesOf, pageOf, countsOf, goalProgress, dueGoals, withFrames };
});
