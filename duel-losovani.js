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
    const takeOthers = (order, n, have = []) => {
        const out = [];
        for (const id of order) if (out.length < n && hasRoom(id, [...have, ...out])) out.push(id);
        return out;
    };
    // n karet k těm, které už v balíčku jsou (have). pool = z čeho se losuje
    const others = (seed, n, have = [], pool = K.OTHER_IDS) => takeOthers(mix(pool.filter(x => !have.includes(x)), seed, 'ostatni'), n, have);
    // Šest karet bota (duel-boti.js): taky ze všech, jen oblíbený druh jeho povahy přichází častěji. weight = { druh: kolikrát navíc }
    const othersOf = (seed, n, weight = {}) => {
        const order = K.OTHER_IDS.map(id => ({ id, x: -Math.log(1 - Duel.rndKey(seed, `los|bot|${id}`)) / (1 + (weight[kindOf(id)] || 0)) })).sort((a, b) => a.x - b.x);
        return takeOthers(order.map(c => c.id), n);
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
    // home = dospělí, které má hráč doma a do balíčku je nevzal. Půjčí se, až když nikdo jiný nezbývá: za vyřazeného má přijít někdo jiný
    // keep = půjčení, kteří mají zůstat, když hráč změnil jen své tvory. Zbylá místa se dolosují
    const rounds = (seed, own, home = [], keep = []) => {
        const plan = Balicek.draftPlan(own.length);
        const mixed = mix(Balicek.BORROW.filter(id => !own.includes(id)), seed, 'tvorove');
        const order = [...mixed.filter(id => !home.includes(id)), ...mixed.filter(id => home.includes(id))];
        const n = plan.reduce((sum, spec) => sum + spec.pick, 0);
        const stay = [...new Set(keep)].filter(id => mixed.includes(id)).slice(0, n);
        const deck = [...stay, ...takeCreatures(order.filter(id => !stay.includes(id)), n - stay.length, [...own, ...stay])];
        const rest = order.filter(id => !deck.includes(id));
        return plan.map(spec => { const best = deck.splice(0, spec.pick); return { ...spec, offer: [...best, ...rest.splice(0, spec.show - spec.pick)], best }; });
    };
    // Náhodně n karet z hotové nabídky kola (proti lidem)
    const fromOffer = (seed, offer, n, have, round) => { const picked = takeCreatures(mix(offer, seed, `kolo${round}`), n, have); return offer.filter(id => picked.includes(id)); };

    // --- Vlastní tvorové ---
    // Dospělí se do balíčku dávají všichni. Kdo jich má víc, než se vejde (12, z nich nejvýš CHEAP_OWN levných a HIGH_BEST drahých jako
    // v doporučené sestavě), dostane náhodné z nich, ne pořád ty nejsilnější. Vrací druhy v pořadí síly
    const adults = (entries) => Object.keys(Balicek.ownBySpecies(entries));
    const fits = (id, list, n = R.CREATURES) => list.length < n && !(isCheap(id) && count(list, isCheap) >= R.CHEAP_OWN) && !(isHigh(id) && count(list, isHigh) >= R.HIGH_BEST);
    const own = (seed, entries, n = R.CREATURES) => {
        const all = adults(entries);
        const picked = mix([...all].sort(), seed, 'vlastni').reduce((out, id) => (fits(id, out, n) ? [...out, id] : out), []);
        return all.filter(id => picked.includes(id));
    };
    // Kolik vlastních při míchání losovat. Kdo si ve Změnit tvory nechal místa pro půjčené, tomu zůstane jejich počet. null = ruční
    // výběr zůstane přesně: nikdo další dospělý doma není, nebo by se do balíčku vešli všichni, takže koho hráč vyřadil, toho nechce
    const ownCount = (pick, entries) => {
        if (!Array.isArray(pick)) return R.CREATURES;
        const all = adults(entries);
        return all.every(id => pick.includes(id)) || own('', entries).length === all.length ? null : pick.length;
    };

    return { CHEAP_MIN, KIND_MAX, hasRoom, capped, others, othersOf, rounds, fromOffer, own, ownCount };
});
