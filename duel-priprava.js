// Karetní duel proti lidem: ověření balíčku na serveru (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.5 a 98.20).
// Aplikace pošle jen volbu hráče, server vezme Hnízdo z účtu a balíček složí znovu stejným kódem jako obrazovka přípravy (Vyber.plan a
// Vyber.deckOf), takže výdrže, výchovu tvorů, obory, počet rad ani nabídku půjčených karet nejde podvrhnout.
// - volba = stejná pole jako příprava proti botům: { pick: [druhy] nebo null (doporučená sestava), picks: [[id] za kolo], others: [id],
//   looks: { vejce: karta z Hnízda }, hero: id tvora zvoleného jen pro duel ('' = parťák) }. Semínko nabídky dává server.
// - Vrací { error } nebo { side: { hero, deck, topics, advice, pamet }, level }. level je skrytá úroveň a nikdy nesmí odejít do telefonu.
// Na server jde v balíku duel-priprava-<otisk>.js s celým Hnízdem (scripts/duel-motor.js). V aplikaci není.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek,
        isNode ? require('./duel-vyber-ui.js') : root.MudrlantDuelVyber,
        isNode ? require('./slova.js') : root.MudrlantSlova
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelPriprava = api;
})(typeof self !== 'undefined' ? self : this, (Nest, K, Balicek, Vyber, Slova) => {
    'use strict';
    const R = K.RULES;
    // Skrytá úroveň (98.5, přeměřeno 23. 12. 2026): body sbírky a hrdiny a k nim cena doporučené sestavy ze sbírky nad cenou, kterou má
    // sestava nováčka. Místa bez vlastního druhu se počítají průměrnou cenou půjčené karty. Část za rating ligy přičte databáze
    const LEVEL = { PER_COIN: 0.4, NOVICE_COST: 37, BORROWED_COST: 3.07, MAX: 6 };
    const costPoints = (entries) => {
        const own = Balicek.recommendOwn(entries);
        const cost = own.reduce((sum, id) => sum + K.SPECIES[id].c, 0) + (R.CREATURES - own.length) * LEVEL.BORROWED_COST;
        return Math.max(0, Math.min(LEVEL.MAX, LEVEL.PER_COIN * (cost - LEVEL.NOVICE_COST)));
    };
    const levelOf = (entries, heroHp) => Math.round(100 * (Balicek.collectionPoints(entries, heroHp) + costPoints(entries))) / 100;

    // --- Volba z telefonu je cizí vstup ---
    const ID = /^[a-z0-9-]{1,40}$/;
    const ids = (list, max) => (Array.isArray(list) ? list.filter(id => typeof id === 'string' && ID.test(id)).slice(0, max) : []);
    const cleanChoice = (raw) => {
        const v = raw && typeof raw === 'object' ? raw : {};
        const looks = v.looks && typeof v.looks === 'object' ? Object.fromEntries(K.EGG_IDS.filter(id => typeof v.looks[id] === 'string' && ID.test(v.looks[id])).map(id => [id, v.looks[id]])) : {};
        return {
            pick: Array.isArray(v.pick) ? ids(v.pick, R.CREATURES) : null, picks: (Array.isArray(v.picks) ? v.picks : []).slice(0, 6).map(list => ids(list, R.CREATURES)),
            others: ids(v.others, R.OTHERS), looks, hero: typeof v.hero === 'string' && ID.test(v.hero) ? v.hero : ''
        };
    };

    const prepare = (rawNest, today, seed, rawChoice) => {
        const state = Nest.parse(rawNest);
        // Sprosté jméno tvora soupeř neuvidí: v duelu se tvor jmenuje podle druhu (docs/sovicka/99-sprosta-slova.md)
        for (const c of Object.values(state.c)) if (Slova.bad(c.name)) c.name = '';
        const { hero: pickHero, ...choice } = cleanChoice(rawChoice);
        const plan = Vyber.plan(state, today, { ...choice, seed: String(seed) }, pickHero);
        // Hráč zvolil tvora, kterého v Hnízdě v účtu nemá: telefon a účet se liší
        const same = !choice.pick || (choice.pick.length === plan.own.length && choice.pick.every(id => plan.own.some(card => card.id === id)));
        if (!same || !plan.ready) return { error: 'Balíček nesedí s Hnízdem v účtu. Sestav ho znovu.' };
        const { deck, error } = Vyber.deckOf(plan);
        if (error) return { error };
        const { hero } = plan;
        const c = hero.ref ? state.c[hero.ref] : null;
        return {
            side: { hero: { ...hero, fem: c ? !Nest.isMasc(c, state, hero.ref) : false }, deck, topics: plan.topics, advice: plan.advice, pamet: Object.keys((c && c.pz) || {}) },
            level: levelOf(plan.entries, hero.hp)
        };
    };
    return { LEVEL, levelOf, costPoints, cleanChoice, prepare };
});
