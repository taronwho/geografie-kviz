// Doplnění Řetězovky (od chain.js CALENDAR_FROM a v cvičné řetězovce hned): úzká místa grafu dostanou další cesty a řetěz dne si vybere
// semínko z kalendáře (data/retezovka-kalendar.json), ať se dny neopakují.
// 1. Úzká místa (scripts/audit-retezovka.mjs, část Úzká místa): města s 0–2 stavbami (Madrid, San Francisco, Turín, Lipsko), malé státy (Chorvatsko),
//    olympijské hry s málo vítězi (ZOH 2006: Janica Kostelićová) a výtvarná díla jen s muzeem a autorem (Svoboda vede lid na barikády).
//    - Stavby ve městech: město z Wikidat (P131, nejvýš o patro výš: čtvrť → město) u známých staveb, které ho v datech nemají, a méně známé
//      stavby z dat témat (k = 0, s článkem na české Wikipedii) do měst a států, kde je staveb málo. Údaje jsou v části more souboru
//      data/retezovka.json (scripts/build-retezovka.mjs).
//    - Olympijští vítězové: méně známí sportovci z dat (k = 0, s článkem na české Wikipedii a se zlatem z dat) u her, které mají málo vítězů.
//    - Výtvarné dílo a umělecký směr (data Umění f.mk): nesprávná možnost je jen směr, který se s žádným směrem díla nepřekrývá a nepokrývá
//      rok vzniku díla (chain-pestrost.js overlaps a MOVEMENT_SPAN).
//    Graf dnů před CALENDAR_FROM tyto uzly ani vazby nemá (chain.js buildGraph s options.more === false), ať se jejich řetěz nezmění.
// 2. Kalendář řetězů: pro každý den od CALENDAR_FROM číslo varianty (jiné semínko), kterou vybral scripts/build-retezovka-kalendar.mjs tak, aby
//    řetěz nesdílel žádný úsek dvou kroků s předchozími 30 dny a co nejméně uzlů s posledními 14 dny. Aplikace jen vezme semínko, nic
//    nepočítá navíc. Den mimo kalendář (nebo bez kalendáře) má variantu 0 = semínko dne jako dřív. Kalendář platí jen pro data a kód,
//    ze kterých vznikl: po každé změně dat témat, data/retezovka.json nebo generátoru se musí přepočítat (hlídá tests/chain-kalendar.test.js).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory();
    if (isNode) module.exports = api;
    else root.MudrlantChainDoplneni = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // --- Kalendář řetězů ---
    const CALENDAR_FILE = 'data/retezovka-kalendar.json';
    // Varianta je jeden znak (0–9, a–z), semínko varianty 0 je semínko dne jako dřív
    const VARIANT_DIGITS = 36;
    const variantSeed = (seed, variant) => (variant ? `${seed}#${variant}` : String(seed));
    const dayNumber = (day) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
    // Varianta dne z kalendáře ({ from, days: '0310…' }); den mimo kalendář 0
    const variantOf = (calendar, day) => {
        if (!calendar || typeof calendar.from !== 'string' || typeof calendar.days !== 'string' || typeof day !== 'string' || day < calendar.from) return 0;
        const at = dayNumber(day) - dayNumber(calendar.from);
        const digit = Number.isInteger(at) && at >= 0 ? calendar.days.charAt(at) : '';
        const value = digit ? parseInt(digit, VARIANT_DIGITS) : 0;
        return Number.isInteger(value) && value > 0 ? value : 0;
    };

    // --- Úzká místa ---
    // Kolik staveb má mít město a stát a kolik zlatých medailistů olympiáda, než se doplní méně známými z dat
    const CITY_LANDMARKS = 4;
    const COUNTRY_LANDMARKS = 5;
    const GAMES_WINNERS = 5;
    // Známost doplněných uzlů (0 = nejznámější v kategorii): za známými, podle pořadí v datech (data jsou v kategorii seřazená podle známosti)
    const fameAfter = (rank, count, from, span) => Math.min(0.85, from + span * (count > 1 ? rank / (count - 1) : 0));
    // Kategorie, ze kterých se doplňují méně známé stavby (mrakodrapy ne: Torre Moeve nebo 875 North Michigan Avenue skoro nikdo nezná)
    const LANDMARK_CATEGORIES = { architektura: ['stavby', 'hrady', 'mosty'], zemepis: ['stavba'] };
    // Obecný název: staveb toho jména je po světě víc (kostel zasvěcený světci, Národní muzeum, Stará mešita, Mariánský sloup), otázka „Ve kterém
    // městě stojí Kostel svaté Anny?“ by nebyla jednoznačná a nesprávná možnost by mohla platit; skupina staveb („Malované kostely v pohoří
    // Troodos“) nestojí v jednom městě. Takové stavby se nedoplňují a nedostanou ani město z Wikidat.
    const GENERIC_SACRAL = /^((římsko|řecko|staro)?katolick\p{L}* |pravoslavn\p{L}* |evangelick\p{L}* |husitsk\p{L}* )?(kostel(ík)?|katedrála|konkatedrála|chrám|bazilika|kaple|klášter|mešita|synagoga|dóm)( |$)(?!.*\s(ve?|na|u) \p{Lu})(svat|sv\.|nejsvětější|panny|jména|božsk|církve|páně|archanděla|nanebevzetí|nanebevstoupení|kristov|krista|ježíš|neposkvrněn|povýšení|narození|zvěstování|všech|proměnění|seslání|vzkříšení|matky|evangelick|$)/iu;
    const GENERIC_NAMES = /^(národní (muzeum|divadlo|galerie|dům|knihovna|palác)|městské (muzeum|divadlo)|stará (mešita|synagoga|radnice)|nová (synagoga|radnice)|velká (mešita|synagoga)|evangelický kostel|červený kostel|kamenný most|starý most|nový most|karlův most|radnice|mariánský sloup|morový sloup|sloup nejsvětější trojice|staré město|nové město|velký palác|královský palác|velmistrovský palác|parliament house|národní dům|biskupský palác|arcibiskupský palác|zámek|hrad|tvrz|pevnost|citadela)$/iu;
    const GROUP_NAME = /(^|\s)(kostely|chrámy|kláštery|pyramidy|hrobky|mešity|hrady|zámky|mosty|stavby|kostelíky)(\s|$)/iu;
    // Název jen z obecných slov s druhem stavby (Palác umění, Knížecí palác, Panenská věž, Oblouk): bez vlastního jména není jednoznačný
    const BUILDING_WORD = /^(palác|hrad|zámek|kostel|chrám|katedrála|mešita|synagoga|most|muzeum|galerie|divadlo|věž|dům|radnice|brána|klášter|kaple|bazilika|město|pevnost|tvrz|citadela|sloup|knihovna|nádraží|lázně|oblouk|kolonáda|vila|hotel|kino|stadion|park|zahrada|pagoda|mauzoleum|hrobka|pomník|památník|lékárna|spořitelna|rozhledna|škola|nemocnice|pošta|banka|tržnice|krematorium|vodojem|sokolovna|opera|filharmonie|chata|pavilon|sbor|fara|mlýn|obchodní|kostelík)$/iu;
    const plainWords = (name) => { const words = name.split(/\s+/); return words.slice(1).every(word => /^[\p{Ll}-]+$/u.test(word)) && words.some(word => BUILDING_WORD.test(word)); };
    const genericName = (name) => { const text = String(name || '').trim(); return GENERIC_SACRAL.test(text) || GENERIC_NAMES.test(text) || GROUP_NAME.test(text) || plainWords(text); };
    // Město z Wikidat, které je správně celou provincií (Čchung-čching, Danang po sloučení s provincií Quang Nam): „stojí ve městě“ by klamalo
    const BROAD_CITIES = new Set(['Čchung-čching', 'Danang']);

    const create = (ctx) => {
        const { norm, reveals, low, cap, kindOf, overlaps, spanOf } = ctx;
        const ids = (node, key) => (node && node[key]) || [];
        const artNominative = (node) => ctx.artNominative(node);
        // Výtvarné dílo a směr: nesprávná možnost se nesmí překrývat se směrem díla ani pokrývat rok vzniku (s rezervou 10 let)
        const coversYear = (movement, year) => {
            const span = spanOf(movement);
            if (!year || span === undefined) return false;
            if (span === null) return true;
            return span[0] - 10 <= year && year <= span[1] + 10;
        };
        const artFits = (graph, work, movement) => ids(work, 'movementIds').includes(movement.id)
            || ids(work, 'movementIds').some(id => overlaps(graph, graph.nodes.get(id), movement)) || coversYear(movement, work.year) || !work.year;
        const relations = [
            { id: 'artworkMovement', since: 'doplneni', from: ['artwork'], to: ['movement'], photo: false,
                ask: (a) => [`Ke kterému uměleckému směru patří ${artNominative(a)} ${a.name}?`, `Ke kterému směru se řadí ${artNominative(a)} ${a.name}?`],
                explain: (a, b) => `${cap(artNominative(a))} ${a.name} patří ke směru ${low(b.name)}.`, pool: (b, graph) => kindOf(graph, 'movement').filter(x => spanOf(x)),
                fits: (a, x, graph) => artFits(graph, a, x) },
            { id: 'movementArtwork', since: 'doplneni', from: ['movement'], to: ['artwork'], photo: false,
                ask: (a) => [`Které z těchto děl patří ke směru ${low(a.name)}?`, `Které z těchto děl se řadí ke směru ${low(a.name)}?`],
                explain: (a, b) => `${cap(artNominative(b))} ${b.name} patří ke směru ${low(a.name)}.`, pool: (b, graph) => kindOf(graph, 'artwork').filter(x => x.year && ids(x, 'movementIds').length),
                fits: (a, x, graph) => artFits(graph, x, a) }
        ];
        // (otázka na směr díla a na směr autora ve stejném řetězu by se opakovala)
        const REL_GROUP = { artworkMovement: 'school', movementArtwork: 'school' };

        // Známost doplněných položek (téma:q → známost) podle počtu článků na Wikipediích (more.landmarks a more.athletes: [q, články]);
        // volá buildGraph před uzly
        const fame = (g) => {
            const more = g.more || {};
            const result = new Map();
            for (const [key, topics, from] of [['landmarks', LANDMARK_CATEGORIES, 0.5], ['athletes', { sport: ['sportovci'] }, 0.45]]) {
                const links = new Map((more[key] || []).filter(row => Array.isArray(row)));
                const list = Object.entries(topics).flatMap(([topic, categories]) => g.itemsOf(topic)
                    .filter(item => item && categories.includes(item.c) && item.k !== 1 && links.has(item.q)).map(item => ({ topic, q: item.q, links: links.get(item.q) })));
                list.sort((x, y) => y.links - x.links || x.q.localeCompare(y.q));
                list.forEach((entry, i) => { if (!result.has(`${entry.topic}:${entry.q}`)) result.set(`${entry.topic}:${entry.q}`, fameAfter(i, list.length, from, 0.3)); });
            }
            return result;
        };
        const eligibleOf = (g, key) => new Set(((g.more || {})[key] || []).map(row => (Array.isArray(row) ? row[0] : row)));
        // Stavby: město z Wikidat u známých staveb bez města, pak méně známé stavby do měst a států, kde je staveb málo (volá buildGraph po
        // známých stavbách; addLandmark postaví uzel stejně jako u známých)
        const landmarks = (g) => {
            const more = g.more || {};
            const cityOf = new Map((more.landmarkCity || []).map(([q, c]) => [q, c]));
            const cityFor = (q, country) => { const city = g.nodes.get(`city:${cityOf.get(q)}`); return city && city.country === country && !BROAD_CITIES.has(city.name) ? city : null; };
            const all = kindOf(g, 'landmark');
            // (jen stavba s jednoznačným názvem, která není zároveň výtvarným dílem: David je v Zeměpisu „stavba“, otázka by zněla „stavbu David“)
            const artworks = new Set((g.itemsOf('umeni') || []).map(item => item && item.q).filter(Boolean));
            for (const landmark of all) {
                if (landmark.city || genericName(landmark.name) || artworks.has(landmark.q)) continue;
                const city = cityFor(landmark.q, landmark.country);
                if (city) { landmark.city = city.id; landmark.cityFrom = 'wikidata'; }
            }
            // Stavby, které vazbu na město a stát opravdu dostanou (název nesmí město ani stát prozradit)
            const inCity = new Map();
            const inCountry = new Map();
            const count = (landmark) => {
                const city = g.nodes.get(landmark.city);
                const country = g.nodes.get(landmark.country);
                if (city && !g.revealsCity(landmark.name, city.name)) inCity.set(city.id, (inCity.get(city.id) || 0) + 1);
                if (country && !g.revealsCountry(landmark.name, country.name)) inCountry.set(country.id, (inCountry.get(country.id) || 0) + 1);
            };
            all.forEach(count);
            const names = new Set(all.map(landmark => norm(landmark.name)));
            const eligible = eligibleOf(g, 'landmarks');
            const candidates = [];
            for (const [topic, categories] of Object.entries(LANDMARK_CATEGORIES)) {
                for (const c of categories) for (const item of g.itemsOf(topic)) if (item && item.c === c && item.k !== 1 && item.n && !item.nq && eligible.has(item.q)) candidates.push({ topic, item });
            }
            candidates.sort((x, y) => g.fame(x.topic, x.item) - g.fame(y.topic, y.item) || x.item.q.localeCompare(y.item.q));
            for (const { topic, item } of candidates) {
                if (g.nodes.has(`landmark:${item.q}`)) continue;
                const pending = g.landmarkFields(item.q, topic === 'architektura' ? { a: item } : { z: item });
                if (!pending || names.has(norm(pending.name)) || genericName(pending.name) || genericName(item.n) || artworks.has(item.q)) continue;
                // Město z dat méně známé stavby bývá jen nejbližší větší město (Zámek Velké Losiny „Šumperk“, Tolštejn „Varnsdorf“): platí, jen
                // když ho potvrdí Wikidata (P131), jinak stavba město nedostane
                const wikidataCity = cityFor(item.q, pending.country);
                const city = pending.city ? (wikidataCity && wikidataCity.id === pending.city ? wikidataCity : null) : wikidataCity;
                const country = g.nodes.get(pending.country);
                const cityNeeds = city && !g.revealsCity(pending.name, city.name) && (inCity.get(city.id) || 0) < CITY_LANDMARKS;
                const countryNeeds = country && !g.revealsCountry(pending.name, country.name) && (inCountry.get(country.id) || 0) < COUNTRY_LANDMARKS;
                if (!cityNeeds && !countryNeeds) continue;
                const node = g.addLandmark({ ...pending, city: city ? city.id : null, extra: true });
                if (!node) continue;
                names.add(norm(node.name));
                count(node);
            }
        };
        // Méně známí olympijští vítězové pro hry s málo vítězi (volá buildGraph u osobností druhu athlete)
        const athletes = (g) => {
            const eligible = eligibleOf(g, 'athletes');
            const all = g.itemsOf('sport').filter(item => item && item.c === 'sportovci' && item.n && !item.nq);
            const winners = new Map();
            for (const item of all) if (item.k === 1) for (const q of (item.f || {}).goldAt || []) winners.set(q, (winners.get(q) || 0) + 1);
            const taken = [];
            const candidates = all.filter(item => item.k !== 1 && eligible.has(item.q) && Array.isArray((item.f || {}).goldAt) && item.f.goldAt.length)
                .sort((x, y) => g.fame('sport', x) - g.fame('sport', y) || x.q.localeCompare(y.q));
            for (const item of candidates) {
                const thin = item.f.goldAt.filter(q => (winners.get(q) || 0) < GAMES_WINNERS);
                if (!thin.length) continue;
                item.f.goldAt.forEach(q => winners.set(q, (winners.get(q) || 0) + 1));
                taken.push(item);
            }
            return taken;
        };
        // Vazby (volá buildGraph po ostatních hranách)
        const edges = (g) => {
            const movementNamed = g.nameIndex(['movement']);
            const itemOf = new Map(g.itemsOf('umeni').filter(item => item && item.k === 1).map(item => [item.q, item]));
            for (const work of kindOf(g, 'artwork')) {
                const item = itemOf.get(work.q);
                const found = ((item && item.f && item.f.mk) || []).map(name => movementNamed(name)).filter(Boolean);
                if (!found.length) continue;
                work.movementIds = [...new Set(found.map(movement => movement.id))];
                // Jen dílo s jediným směrem: u víc směrů (Žlutý Kristus: impresionismus, symbolismus i postimpresionismus) by odpověď „impresionismus“
                // byla sporná; movementIds se ale nastaví všem, ať je žádné dílo nesprávnou možností u směru, ke kterému patří. Název nesmí směr prozradit.
                const [movement] = found;
                if (work.movementIds.length === 1 && !reveals(work.name, movement.name) && spanOf(movement)) g.pair('artworkMovement', 'movementArtwork', work, movement);
            }
        };
        return { relations, REL_GROUP, fame, landmarks, athletes, edges, artFits };
    };

    return { CALENDAR_FILE, VARIANT_DIGITS, variantSeed, variantOf, dayNumber, CITY_LANDMARKS, COUNTRY_LANDMARKS, GAMES_WINNERS, LANDMARK_CATEGORIES, genericName, create };
});
