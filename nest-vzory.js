// Hnízdo: sbírka vzorů na vejce, část logiky nest.js (docs/sovicka/195-vzory-na-vejce.md). Vzor je napořád a jde použít na všechna vejce.
// Základní má každý, další se jednou koupí za peříčka, vzor tématu je odměna za 4. hvězdičku Mistrovství tématu a pár vzorů padá z truhel.
// Že vzor hráč má, je jednorázová odměna v state.g pod klíčem vzor|<id> (bez obsahu, nikdy se nesčítá), takže se mezi zařízeními sloučí
// sama. Vzor jde do tvaru vejce (EGG_SHAPES), nové vzory v plných barvách mají tvar ovalne-<id> s vzor: true: v losech vajec nejsou.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestVzory = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Pořadí ve sbírce: od nejlevnějšího k nejdražšímu
    const FREE = ['hladke', 'kropenate', 'pruhovane', 'puntikate', 'vlnkovane'];
    const SHOP = [
        [120, ['klikate', 'kosoctverne', 'hvezdickove', 'srdickove', 'listkove', 'spiralove', 'mramorovane']],
        [250, ['kvetinove', 'girlandove', 'krajkove', 'perlove', 'vejirove', 'mrazive', 'hvezdne']],
        [400, ['krystalove', 'mandalove', 'mesicni', 'pavi', 'plamenove', 'vitrazove']],
        // Luxusní v plných barvách: jen koupit, žádná jiná cesta
        [800, ['motyli', 'kolibrici', 'zilkovane', 'emailove']],
        [1200, ['koralove', 'perske', 'artdeco', 'alebrije']],
        [2000, ['polarni', 'fenixove', 'draci', 'cisarske']]
    ];
    const LUX_FROM = 800;
    // Vzor tématu za velký pokrok: 4. hvězdička Mistrovství (quiz-core.js MASTERY_STEPS), 150 poznaných položek
    const TOPIC_STARS = 4;
    const TOPIC_KNOWN = 150;
    const TOPICS = {
        zemepis: 'mapove', historie: 'vavrinove', biologie: 'sovi', hudba: 'hudebni', fyzika: 'vesmirne', mytologie: 'supinove', technika: 'soukolove', architektura: 'goticke',
        chemie: 'chemicke', film: 'filmove', jidlo: 'hodovni', geologie: 'mineralove', sport: 'sportovni', umeni: 'malirske', vlajky: 'praporkove', literatura: 'knizni'
    };
    const CHEST = ['ctyrlistkove', 'pirkove', 'lisci', 'ohnostrojove'];
    // Truhla bez vejce: šance, že v ní je vzor, který hráč ještě nemá
    const CHEST_CHANCE = { truhla: 0.2, zlata: 0.35 };
    const PATTERNS = {};
    FREE.forEach(id => { PATTERNS[id] = { id, from: 'zaklad' }; });
    SHOP.forEach(([price, ids]) => ids.forEach(id => { PATTERNS[id] = { id, from: 'koupit', price, ...(price >= LUX_FROM ? { lux: true, colored: true } : {}) }; }));
    Object.entries(TOPICS).forEach(([topic, id]) => { PATTERNS[id] = { id, from: 'tema', topic, colored: true }; });
    CHEST.forEach(id => { PATTERNS[id] = { id, from: 'truhla', colored: true }; });
    const PATTERN_IDS = Object.keys(PATTERNS);
    const COLORED = PATTERN_IDS.filter(id => PATTERNS[id].colored);
    // Tvary vajec pro vzory v plných barvách (nest.js EGG_SHAPES)
    const SHAPES = Object.fromEntries(COLORED.map(id => [`ovalne-${id}`, { tier: 'vzacne', vzor: true, stand: 'ovalne-hladke' }]));
    const NAMES = {
        cisarske: 'císařské', emailove: 'emailové', zilkovane: 'žilkované', draci: 'dračí', motyli: 'motýlí', alebrije: 'pestré', koralove: 'korálové', kolibrici: 'kolibří',
        polarni: 'polární', artdeco: 've stylu art deco', perske: 'perské', fenixove: 'fénixové', mapove: 'mapové', vavrinove: 'vavřínové', sovi: 'soví', hudebni: 'hudební',
        ctyrlistkove: 'čtyřlístkové', vesmirne: 'vesmírné', supinove: 'šupinové', soukolove: 'soukolové', goticke: 'gotické', chemicke: 'chemické', filmove: 'filmové',
        hodovni: 'hodovní', mineralove: 'minerálové', sportovni: 'sportovní', malirske: 'malířské', praporkove: 'praporkové', knizni: 'knižní', pirkove: 'pírkové',
        lisci: 'liščí', ohnostrojove: 'ohňostrojové'
    };
    // Vejce získaná před sbírkou: jejich vzor si hráč nechá (settlePatterns)
    const FROM_DAY = '2026-12-31';
    const keyOf = (id) => `vzor|${id}`;

    const create = ({ balance, clone, fail, grant, has, isSuperEgg, patternOf, rand, spend }) => {
        const known = (id) => has(PATTERNS, id);
        const ownsPattern = (state, id) => known(id) && (PATTERNS[id].from === 'zaklad' || has(state.g, keyOf(id)));
        const ownedPatterns = (state) => PATTERN_IDS.filter(id => ownsPattern(state, id));
        // Koupě: jednou, vzor pak platí napořád
        const buyPattern = (input, id, today) => {
            if (!known(id) || !PATTERNS[id].price) return fail(input, 'Tenhle vzor koupit nejde.');
            if (ownsPattern(input, id)) return fail(input, 'Tenhle vzor už máš.');
            const { price } = PATTERNS[id];
            if (balance(input).feathers < price) return fail(input, 'Nemáš dost peříček.');
            const state = clone(input);
            if (!grant(state, keyOf(id), today, {})) return fail(input, 'Tenhle vzor už máš.');
            spend(state, price);
            return { state, ok: true, price };
        };
        // Vzory témat podle hvězdiček Mistrovství { téma: hvězdičky }; platí i zpětně. ids = nově získané
        const topicPatterns = (input, stars, today) => {
            const ids = Object.keys(TOPICS).filter(topic => (stars || {})[topic] >= TOPIC_STARS && !ownsPattern(input, TOPICS[topic])).map(topic => TOPICS[topic]);
            if (!ids.length) return { state: input, ids };
            const state = clone(input);
            return { state, ids: ids.filter(id => grant(state, keyOf(id), today, {})) };
        };
        // Vzor z truhly (chestReward, když v ní není vejce): '' = nic
        const chestPattern = (state, seed, key, kind) => {
            const missing = CHEST.filter(id => !ownsPattern(state, id));
            return missing.length && rand(seed, `${key}|vzor`) < CHEST_CHANCE[kind] ? missing[Math.floor(rand(seed, `${key}|kteryvzor`) * missing.length)] : '';
        };
        const givePattern = (state, id, today) => grant(state, keyOf(id), today, {});
        // Vzor, který má hráč na vlastním vejci z doby před sbírkou, je jeho
        const settlePatterns = (state, today) => {
            for (const c of Object.values(state.c)) {
                if (c.hatched || c.end || c.w === 'memory' || !c.got || c.got >= FROM_DAY || isSuperEgg(c.eg) || (c.re && !c.re.n)) continue;
                const id = patternOf(c.eg.s);
                if (known(id) && PATTERNS[id].price && !ownsPattern(state, id)) givePattern(state, id, today);
            }
        };
        return { ownsPattern, ownedPatterns, buyPattern, topicPatterns, chestPattern, givePattern, settlePatterns };
    };
    return { create, PATTERNS, PATTERN_IDS, COLORED, SHAPES, NAMES, TOPICS, TOPIC_STARS, TOPIC_KNOWN, CHEST, CHEST_CHANCE, FROM_DAY, keyOf };
});
