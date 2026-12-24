// Karetní duel: losování balíčku (docs/sovicka/85-karetni-duel.md, oddíl 85.45). Čistá logika bez DOMu, všechno ze semínka: stejné
// vstupy dají vždy stejné karty.
// - Karty se neporovnávají a nic se nevybírá jako nejlepší: každá má uvnitř svého druhu stejnou šanci.
// - Proti botům se losuje přímo ze všech: 28 ostatních karet a všechny druhy, které se půjčují (běžné a vzácné, 85.0 bod 4). Proti
//   lidem nabídku ověřuje server, tam se losuje z ní (fromOffer).
// - Drží se jen stropy, bez kterých se balíček nedá hrát: nejvýš tolik Lstí a Prostředí, kolik jich mohlo být v nabídce (OTHER_MIX),
//   nejvýš CHEAP_OK levných a HIGH_OK drahých tvorů a aspoň CHEAP_MIN levných, ať je co zahrát v prvních tazích.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelLosovani = api;
})(typeof self !== 'undefined' ? self : this, (Duel, K, Balicek) => {
    'use strict';
    const R = K.RULES;
    const CHEAP_MIN = 2;
    // Kolik karet druhu smí být mezi šesti ostatními. Pomůcky strop nemají
    const KIND_MAX = { prostredi: R.OTHER_MIX.prostredi, lest: R.OTHER_MIX.lest };
    const isCheap = (id) => K.SPECIES[id].c <= 2;
    const isHigh = (id) => K.SPECIES[id].c >= 5;
    const count = (ids, test) => ids.filter(test).length;
    const mix = (ids, seed, tag) => { let n = 0; return Duel.shuffleBy(ids, () => Duel.rndKey(seed, `los|${tag}|${n++}`)); };

    // --- Ostatní karty ---
    const kindOf = (id) => (K.OTHERS[id] || {}).k || '';
    const hasRoom = (id, list) => !KIND_MAX[kindOf(id)] || count(list, x => kindOf(x) === kindOf(id)) < KIND_MAX[kindOf(id)];
    // Karty nad strop druhu vypadnou (třeba z příliš starého uložení)
    const capped = (list) => list.reduce((out, id) => (hasRoom(id, out) ? [...out, id] : out), []);
    // n karet k těm, které už v balíčku jsou (have). pool = z čeho se losuje
    const others = (seed, n, have = [], pool = K.OTHER_IDS) => {
        const out = [];
        for (const id of mix(pool.filter(x => !have.includes(x)), seed, 'ostatni')) if (out.length < n && hasRoom(id, [...have, ...out])) out.push(id);
        return out;
    };

    // --- Půjčení tvorové ---
    // Vezme n druhů v zamíchaném pořadí, have = vlastní a už vybraní. Strop levných a drahých ustoupí, jen když by jich jinak bylo málo
    const takeCreatures = (order, n, have) => {
        const out = [];
        for (const id of order) {
            const all = [...have, ...out];
            if (out.length < n && !(isCheap(id) && count(all, isCheap) >= R.CHEAP_OK) && !(isHigh(id) && count(all, isHigh) >= R.HIGH_OK)) out.push(id);
        }
        for (const id of order) if (out.length < n && !out.includes(id)) out.push(id);
        for (const id of order.filter(x => isCheap(x) && !out.includes(x))) {
            const other = out.filter(x => !isCheap(x)).pop();
            if (other && count([...have, ...out], isCheap) < CHEAP_MIN) out[out.indexOf(other)] = id;
        }
        return out;
    };
    // Kola výběru jako v draftu (nejvýš 4 karty a 2 na výměnu), jen vylosovaná ze všech půjčovaných druhů: { pick, show, offer, best }
    const rounds = (seed, own) => {
        const plan = Balicek.draftPlan(own.length);
        const order = mix(Balicek.BORROW.filter(id => !own.includes(id)), seed, 'tvorove');
        const deck = takeCreatures(order, plan.reduce((sum, spec) => sum + spec.pick, 0), own);
        const rest = order.filter(id => !deck.includes(id));
        return plan.map(spec => { const best = deck.splice(0, spec.pick); return { ...spec, offer: [...best, ...rest.splice(0, spec.show - spec.pick)], best }; });
    };
    // Náhodně n karet z hotové nabídky kola (proti lidem)
    const fromOffer = (seed, offer, n, have, round) => { const picked = takeCreatures(mix(offer, seed, `kolo${round}`), n, have); return offer.filter(id => picked.includes(id)); };

    // --- Vlastní tvorové ---
    // Dospělí se do balíčku dávají všichni. Kdo jich má víc, než se vejde (12, z nich nejvýš CHEAP_BEST levných a HIGH_BEST drahých jako
    // v doporučené sestavě), dostane náhodné z nich, ne pořád ty nejsilnější. Vrací druhy v pořadí síly
    const adults = (entries) => Object.keys(Balicek.ownBySpecies(entries));
    const fits = (id, list) => list.length < R.CREATURES && !(isCheap(id) && count(list, isCheap) >= R.CHEAP_BEST) && !(isHigh(id) && count(list, isHigh) >= R.HIGH_BEST);
    const own = (seed, entries) => {
        const all = adults(entries);
        const picked = mix([...all].sort(), seed, 'vlastni').reduce((out, id) => (fits(id, out) ? [...out, id] : out), []);
        return all.filter(id => picked.includes(id));
    };
    // Zůstane při míchání ruční výběr vlastních tvorů? Ano, když v něm hráč nechal místo schválně (doma zůstal někdo, kdo by se ještě
    // vešel) nebo když nikdo další dospělý není. Plná sestava se losuje znovu ze všech vlastních
    const keepsOwn = (pick, entries) => {
        if (!Array.isArray(pick)) return false;
        const out = adults(entries).filter(id => !pick.includes(id));
        return !out.length || out.some(id => fits(id, pick));
    };

    return { CHEAP_MIN, KIND_MAX, hasRoom, capped, others, rounds, fromOffer, own, keepsOwn };
});
