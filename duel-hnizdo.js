// Karetní duel: napojení na Hnízdo (docs/sovicka/85-karetni-duel.md, oddíly 85.0 body 1 až 3 a 11, 85.2, 85.4, 85.9, 85.19, 85.22).
// Jen čte uložená data Hnízda a používá jeho funkce (fáze, vlastnosti, výchova, parťák, obory, Sbírka karet), nic
// nepočítá po svém a nic neukládá: síla v duelu se vždy spočítá znovu (85.11).
// - entriesFromNest: vlastní karty (živí tvorové doma, v domovech, v lese i čekající na domov; karty ze Sbírky v základní síle).
// - eggCardsFromNest: vlastní karty vajec (oddíl 30, c.ke.e), v duelu mění jen vzhled karty vejce (85.34).
// - heroFromNest: hrdina = tvor zvolený jen pro duel (85.38), jinak parťák (Nest.partnerId): výdrž HERO_HP + polovina Pouta, Moudrost pro
//   rady, obory pro okruhy. Bez parťáka i volby Mudrlant se základní výdrží a jednou radou (85.22).
// - heroes: z koho jde vybírat, pickOf: co se z volby uloží, heroStats: co hrdina ovlivňuje v číslech (okno Tvůj hrdina).
// - deckFromNest: obojí dohromady, návrh tvorů do balíčku, plán výběru a síla sbírky pro skrytou úroveň.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelHnizdo = api;
})(typeof self !== 'undefined' ? self : this, (Nest, Duel, K, Balicek) => {
    'use strict';
    const R = K.RULES;
    const YOUNG_MAX_PHASE = 3;

    // Živý tvor hráče: vylíhnutý a ne vzpomínka (darovaný, prodaný a odletěný má w 'memory'), druh, který duel zná
    const isLiving = (c) => Boolean(c && c.hatched && c.w !== 'memory' && K.SPECIES[c.sp]);
    // Vlastní karty z Hnízda. Tvor: fáze 4 (dospívající) a 5 (dospělý) = vlastní síla (own) a výchova (oddíl 136): dospívající má tělo vy
    // podle jídla, dospělý k němu schopnost sk podle hraní. Fáze 1 až 3 = mládě v základní síle (jen na přání hráče, 85.0 bod 3). Karta ze
    // Sbírky = základní síla. Pouto tvora v balíčku sílu karty nemění, určuje jen výdrž hrdiny.
    const entryOf = (nestState, id) => {
        const c = nestState && nestState.c ? nestState.c[id] : null;
        if (!isLiving(c)) return null;
        const phase = Nest.phaseOf(c);
        const own = phase > YOUNG_MAX_PHASE;
        const entry = { id: c.sp, own, st: 1, src: 'tvor', ref: id, name: c.name || '', phase, ob: [...(c.ob || [])] };
        if (own) {
            const { t, s } = Nest.duelVychova(c, id);
            if (t) entry.vy = R.BODY_FROM_NEST[t];
            if (s) entry.sk = s;
        } else entry.young = true;
        return entry;
    };
    const entriesFromNest = (nestState, today = '') => {
        const out = Object.keys((nestState && nestState.c) || {}).map(id => entryOf(nestState, id)).filter(Boolean);
        for (const card of Nest.collectionList(nestState || {})) {
            if (!K.SPECIES[card.sp]) continue;
            out.push({ id: card.sp, own: false, st: 1, src: 'sbirka', ref: card.key });
        }
        return out;
    };

    // Balíček z hry, která začala podle dřívějších pravidel (vlastní karty mají hvězdičky st a ani vy, ani sk, nebo z jídla jen jeden bod),
    // pro odvetu: dnešní síla podle Hnízda.
    // Kdo mezitím odešel, tomu zůstane, co měl
    const renewDeck = (nestState, deck) => deck.map(card => {
        if (!card.own || !Duel.isDated(card)) return card;
        const entry = entryOf(nestState, card.ref);
        if (!entry || !entry.own || entry.id !== card.id) return card;
        return { ...card, st: 1, ...(entry.vy ? { vy: entry.vy } : {}), ...(entry.sk ? { sk: entry.sk } : {}) };
    });

    // Vlastní karty vajec: jen ty, které má hráč v albu (vejce nebo tvor není předaný ani ve vzpomínkách a kartu už odhalil).
    // Vzácnost podle karty (Nest.eggCardClass), nejvzácnější styl první. Druh tu schválně není: z karty nejde poznat, kdo se z vejce
    // v Hnízdě vylíhne, a v duelu se z ní líhne náhodný tvor. Obrázek karty nakreslí UI podle ref (Nest.cardData(stav, ref, den, 'e'))
    const EGG_BY_CLASS = { sovaVzacna: 'vejce-vzacne', super: 'vejce-super', barva: 'vejce-legendarni' };
    const eggCardsFromNest = (nestState) => {
        const out = [];
        for (const [ref, c] of Object.entries((nestState && nestState.c) || {})) {
            if (!c || c.w === 'memory' || !c.ke || !c.ke.e || c.ke.e.v !== 1) continue;
            const style = Nest.Cards.extraStyle(c.ke.e);
            const id = Nest.eggTier(c) === 'bezne' ? 'vejce-bezne' : EGG_BY_CLASS[Nest.eggCardClass(c)];
            out.push({ id, src: 'album', ref, style, tier: Nest.Cards.tierOf(style) });
        }
        const rank = (e) => Nest.Cards.tierIndex(e.tier);
        return out.sort((a, b) => rank(b) - rank(a) || (a.ref < b.ref ? -1 : 1));
    };

    // Karty Prostředí za božské tvory, kteří hráči doma dospěli (oddíl 180). Platí napořád, i když se tvor později vypustí
    const divineFromNest = (nestState) => {
        const raised = nestState && nestState.c ? Nest.raised(nestState) : {};
        return K.DIVINE_IDS.filter(id => raised[K.OTHERS[id].divine]);
    };

    // --- Hrdina duelu (85.38) ---
    // Bez volby je to parťák z Hnízda (zvolený dospělý v lese, jinak tvor doma), bez parťáka Mudrlant. Volba platí jen pro duel,
    // state.pt v Hnízdě se nemění. pick = id zvoleného tvora z uložení duelu ('' = bez volby)
    const partnerOf = (nestState) => (nestState && nestState.c ? Nest.partnerId(nestState) : '');
    const livingId = (nestState, id) => (id && nestState && nestState.c && isLiving(nestState.c[id]) ? id : '');
    const heroOf = (nestState, id, today = '') => {
        const c = id ? nestState.c[id] : null;
        if (!c || !c.hatched) return { name: 'Mudrlant', hp: R.HERO_HP, m: 0, ob: [], ref: '' };
        const traits = Nest.traitsOf(nestState, c, id, today) || { m: 1, p: 1 };
        const short = (Nest.SPECIES[c.sp] && Nest.SPECIES[c.sp].short) || '';
        return {
            name: c.name || short, sp: c.sp, ref: id, phase: Nest.phaseOf(c), look: Nest.lookOf(c), pouto: traits.p,
            hp: Duel.heroHpOf(traits.p), m: traits.m, ob: Nest.oboryOf(c).map(o => ({ t: o.topic, s: o.stars }))
        };
    };
    // Zvolený tvor, který mezitím odešel (prodaný, darovaný, vzpomínka), neplatí a hrdinou je zase parťák
    const heroFromNest = (nestState, today = '', pick = '') => heroOf(nestState, livingId(nestState, pick) || partnerOf(nestState), today);
    // Co se z volby uloží: zvolený parťák není žádná vlastní volba, takže se hrdina dál řídí Hnízdem
    const pickOf = (nestState, id) => (id === partnerOf(nestState) ? '' : livingId(nestState, id));
    // Z koho jde vybírat: první je ten, kdo je hrdinou bez volby (parťák, nebo Mudrlant), potom každý vylíhlý tvor doma, v domovech
    // i v lese od nejužitečnějšího: Moudrost (počet i přesnost rad), obory a jejich hvězdičky, Pouto (výdrž)
    const heroes = (nestState, today = '') => {
        const first = partnerOf(nestState);
        const stars = (hero) => hero.ob.reduce((sum, o) => sum + 1 + o.s, 0);
        const rest = Object.keys((nestState && nestState.c) || {}).filter(id => id !== first && livingId(nestState, id)).map(id => heroOf(nestState, id, today))
            .sort((a, b) => b.m - a.m || stars(b) - stars(a) || b.pouto - a.pouto || a.name.localeCompare(b.name, 'cs') || (a.ref < b.ref ? -1 : 1));
        return [heroOf(nestState, first, today), ...rest];
    };
    // Přesnost rady v okruhu (stejná tabulka jako v tréninku, ve vlastním oboru +5 %, 85.22). Mudrlant bez parťáka radí jako parťák
    // s Moudrostí ADVICE_NO_PARTNER_M, ať vylíhnutí prvního parťáka radu nikdy nezhorší
    const adviceAccuracy = (hero, topic) => (hero ? Nest.partakAccuracy(hero.m >= 1 ? hero.m : R.ADVICE_NO_PARTNER_M, (hero.ob || []).some(o => o.t === topic)) : 0);

    // Co hrdina ovlivňuje v číslech: výdrž, počet rad za hru, kolik procent rad je správných (ve vlastních oborech víc) a obory
    const heroStats = (hero) => {
        const percent = (inObor) => Math.round(100 * Nest.partakAccuracy(hero.m >= 1 ? hero.m : R.ADVICE_NO_PARTNER_M, inObor));
        return { hp: hero.hp || R.HERO_HP, advice: Duel.adviceOf(hero.m), right: percent(false), rightObor: percent(true), obory: (hero.ob || []).map(o => Nest.TOPIC_NAMES[o.t]), owl: !hero.sp };
    };

    // Témata hráče pro okruhy, když parťák ani tvorové nemají obory: nejhranější témata (state.pf.t), nejvýš tři
    const playerTopics = (nestState) => {
        const pf = (nestState && nestState.pf && nestState.pf.t) || {};
        return Nest.TOPIC_IDS.filter(t => pf[t] > 0).sort((a, b) => pf[b] - pf[a] || Nest.TOPIC_IDS.indexOf(a) - Nest.TOPIC_IDS.indexOf(b)).slice(0, 3);
    };

    // Vše pro okno balíčku: opts = { young, prefer, pick } jako Balicek.suggestOwn, results = výsledky proti lidem pro úroveň,
    // hero = hrdina zvolený jen pro duel
    const deckFromNest = (nestState, today = '', opts = {}) => {
        const entries = entriesFromNest(nestState, today);
        const hero = heroFromNest(nestState, today, opts.hero);
        const own = Balicek.suggestOwn(entries, opts);
        const points = Balicek.collectionPoints(entries, hero.hp);
        return {
            hero, entries, own, plan: Balicek.draftPlan(own.length), points,
            eggs: eggCardsFromNest(nestState), divine: divineFromNest(nestState), level: points + Balicek.resultPoints(opts.results), advice: Duel.adviceOf(hero.m), topics: playerTopics(nestState)
        };
    };

    return { isLiving, entryOf, entriesFromNest, renewDeck, eggCardsFromNest, divineFromNest, heroFromNest, heroes, pickOf, heroStats, adviceAccuracy, playerTopics, deckFromNest };
});
