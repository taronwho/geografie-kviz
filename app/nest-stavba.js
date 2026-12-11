// Hnízdo: stavba dalších hnízd, část logiky nest.js (docs/SOVICKA.md oddíl 25). Místa, etapy, materiál za hry a péči,
// denní strop, stavba etapy a hotová hnízda.
// nest.js volá create(ctx) na místě, kde kód dřív byl (pořadí se nemění): ctx dává pomocníky a tabulky nest.js, výstupy jsou
// dál ve veřejném API Nest.* beze změny. Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestStavba = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        balance, clone, ensureDevice, ensureSeed, fail, grant, has, homeId, isDay, isObject, NESTS, pickWeighted, rand, SITES, started
    } = ctx;
    // --- Oddíl 25 (docs/SOVICKA.md): další hnízda ze stavby ---
    // Hráč sbírá materiál (větvičky, mech, chomáčky vlny) z her, péče, Sovího lesa a od strážce, nejvýš MAT_DAY_CAP kusů denně (strop
    // proti farmení), a staví po třech etapách nejdřív hnízdo v dutině staré lípy u potoka, pak ve skalním výklenku. V každém hnízdě
    // bydlí jeden tvor (vejce nebo rostoucí tvor, i dospělý), takže hráč vychovává víc tvorů naráz; Vánoční krmítko zůstává jen pro
    // Vánočního tvora. Postavené etapy jsou v state.bd (místo|etapa → den), materiál za ně odečte balance (ne po zařízeních), sloučení
    // etapy sjednotí: co jedno zařízení postavilo, stojí, a nic se nezaplatí dvakrát. Spočítané tempo (simulace v tests/nest-stavba.test.js;
    // běžné hraní = Kvíz dne, péče a jedna až dvě další hry denně): lípa za 66–91 dní (2–3 měsíce), skála celkem za 145–189 dní
    // (5–6 měsíců); kdo hraje hodně, narazí na strop her (5 kusů denně) a má lípu nejdřív asi za 2 měsíce, skálu za 4; jen Kvíz dne
    // a péče: lípa asi za 4 měsíce, skála za 8.
    const SITE_INFO = {
        nest: { name: 'Hnízdo v dubu', short: 'Dub', where: 'v dubu', place: 'Dutina starého dubu' },
        lipa: { name: 'Hnízdo v lípě', short: 'Lípa', where: 'v lípě', place: 'Dutina staré lípy u potoka', text: 'Stará lípa u potoka má velkou dutinu s měkkým mechem. Lípy se dožívají i přes tisíc let a v dutinách starých stromů hnízdí sovy, datli i netopýři.' },
        skala: { name: 'Hnízdo ve skále', short: 'Skála', where: 've skále', place: 'Skalní výklenek', text: 'Chráněný výklenek vysoko v pískovcové skále. Na skalních římsách hnízdí třeba výr velký nebo sokol stěhovavý: dravci se k nim nedostanou.' },
        krmitko: { name: 'Vánoční krmítko', short: 'Krmítko', where: 'v krmítku', place: 'Vánoční krmítko' }
    };
    const MATERIALS = ['vetvicky', 'mech', 'vlna'];
    const STAGES = {
        lipa: [
            { id: 'kostra', name: 'Kostra z větviček', text: 'Větvičky propletené do pevného věnce.', need: { vetvicky: 80, mech: 20 } },
            { id: 'vypln', name: 'Mechová výplň', text: 'Měkký mech vyplní mezery a drží teplo.', need: { vetvicky: 40, mech: 60 } },
            { id: 'vystelka', name: 'Teplá výstelka', text: 'Chomáčky vlny jako peřinka pro vejce i mládě.', need: { vetvicky: 20, mech: 30, vlna: 40 } }
        ],
        skala: [
            { id: 'kostra', name: 'Kostra z větviček', text: 'Silné větvičky zapřené o skálu, ať hnízdo nesjede.', need: { vetvicky: 90, mech: 25 } },
            { id: 'vypln', name: 'Mechová výplň', text: 'Mech utěsní hnízdo proti větru od údolí.', need: { vetvicky: 50, mech: 75 } },
            { id: 'vystelka', name: 'Teplá výstelka', text: 'Chomáčky vlny, aby na studeném kameni nikomu nebyla zima.', need: { vetvicky: 20, mech: 30, vlna: 50 } }
        ]
    };
    const STAGE_COUNT = 3;
    const MAT_DAY_CAP = 5;
    // Šance na druh materiálu podle zdroje (váhy): Kvíz dne dává vždy větvičky a k nim jeden kus navíc, další hry jeden kus, hotová
    // péče (celé „Co dnes potřebuje“ u kteréhokoli tvora, jednou denně) mech nebo vlnu, dárek ze Sovího lesa hlavně vlnu, strážce vlnu
    const MAT_ODDS = {
        kviz: [['vetvicky', 45], ['mech', 30], ['vlna', 25]],
        hra: [['vetvicky', 40], ['mech', 35], ['vlna', 25]],
        pece: [['mech', 70], ['vlna', 30]],
        les: [['vlna', 60], ['mech', 40]]
    };
    const BUILD_KEY = /^(lipa|skala)\|[1-3]$/;
    const stageNeed = (key) => { if (!BUILD_KEY.test(key)) return {}; const [site, n] = key.split('|'); return STAGES[site][Number(n) - 1].need; };
    const cleanBuild = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [key, day] of Object.entries(raw)) if (BUILD_KEY.test(key) && isDay(day)) out[key] = day;
        return out;
    };
    // Kolik etap místa stojí (po sobě od první), postavené hnízdo, postavená hnízda v pořadí a místo, které se právě staví (null = vše stojí)
    const stagesDone = (state, site) => { let n = 0; while (n < STAGE_COUNT && state.bd && state.bd[`${site}|${n + 1}`]) n++; return n; };
    const siteBuilt = (state, place) => !SITES.includes(place) || stagesDone(state, place) >= STAGE_COUNT;
    const builtNests = (state) => NESTS.filter(place => siteBuilt(state, place));
    const buildSite = (state) => SITES.find(site => stagesDone(state, site) < STAGE_COUNT) || null;
    const building = (state) => started(state) && Boolean(buildSite(state));
    // První volné postavené místo pro tvora daného druhu bydlení ('nest' = kterékoli hnízdo v pořadí, 'krmitko'); '' = žádné
    const freeHome = (state, kind = 'nest') => (kind === 'krmitko' ? (homeId(state, 'krmitko') ? '' : 'krmitko') : builtNests(state).find(place => !homeId(state, place)) || '');
    // Materiál, který dnes už daly hry (odměny her mají klíč den|hra; péče, les a strážce mají vlastní jednou denně či řidčeji),
    // a přidání materiálu do obsahu odměny až po strop (jen dokud je co stavět). source: 'hra' (strop MAT_DAY_CAP), 'pece', 'les'
    // (jednou denně: jen první dárek dne z lesa) a 'strazce' (dárek strážce, nejvýš jednou za 4 dny)
    const MAT_SOURCE_CAP = { hra: MAT_DAY_CAP, pece: 1, les: 1, strazce: 1 };
    const matCount = (g) => (g.i ? MATERIALS.reduce((n, id) => n + (g.i[id] || 0), 0) : 0);
    const matsOn = (state, day, source = 'hra') => Object.entries(state.g).filter(([key, g]) => g.d === day && (source === 'hra' ? key.startsWith(`${day}|`) && !key.includes('|mat|')
        : source === 'pece' ? key === `${day}|mat|pece` : source === 'les' ? key.startsWith('dar|') : key.startsWith('talent|'))).reduce((sum, [, g]) => sum + matCount(g), 0);
    const matsToday = (state, day) => Object.values(state.g).filter(g => g.d === day).reduce((sum, g) => sum + matCount(g), 0);
    const addMats = (state, content, day, list, source = 'hra') => {
        if (!building(state)) return 0;
        let room = MAT_SOURCE_CAP[source] - matsOn(state, day, source) - MATERIALS.reduce((n, id) => n + ((content.i && content.i[id]) || 0), 0);
        let added = 0;
        for (const id of list) {
            if (room <= 0) break;
            content.i = content.i || {};
            content.i[id] = (content.i[id] || 0) + 1;
            room--; added++;
        }
        return added;
    };
    const matPick = (seed, key, source) => pickWeighted(MAT_ODDS[source], rand(seed, `${key}|mat|${source}`));
    // Hotová péče (celý dnešní seznam u kteréhokoli tvora doma): jednou denně kus mechu nebo vlny pod pevným klíčem
    const careMats = (state, today) => {
        const key = `${today}|mat|pece`;
        if (has(state.g, key) || !building(state)) return null;
        const content = {};
        if (!addMats(state, content, today, [matPick(ensureSeed(state), key, 'pece')], 'pece')) return null;
        const out = grant(state, key, today, content);
        return out ? out.i || null : null;
    };
    // Přehled stavby pro okno Stavba hnízda: místo, etapy (hotové s dnem), co má hráč, co chybí na další etapu, postup v procentech
    // (postavené etapy + materiál, který na rozestavěnou etapu už je, z celku), dnešní materiál a strop
    const buildInfo = (state, today = '') => {
        const items = balance(state).items;
        const have = Object.fromEntries(MATERIALS.map(id => [id, items[id] || 0]));
        const day = isDay(today) ? { got: matsOn(state, today), cap: MAT_DAY_CAP, all: matsToday(state, today) } : null;
        const site = buildSite(state);
        if (!site) return { site: null, done: true, built: builtNests(state), have, day };
        const stage = stagesDone(state, site);
        const stages = STAGES[site].map((st, i) => ({ ...st, n: i + 1, done: i < stage, day: (state.bd && state.bd[`${site}|${i + 1}`]) || '' }));
        const current = stages[stage];
        const missing = Object.fromEntries(MATERIALS.map(id => [id, Math.max(0, (current.need[id] || 0) - have[id])]));
        const sum = (need) => Object.values(need).reduce((n, k) => n + k, 0);
        const total = stages.reduce((n, st) => n + sum(st.need), 0);
        const got = stages.slice(0, stage).reduce((n, st) => n + sum(st.need), 0) + MATERIALS.reduce((n, id) => n + Math.min(have[id], current.need[id] || 0), 0);
        return {
            site, info: SITE_INFO[site], index: SITES.indexOf(site) + 2, stage, stages, current, have, missing, can: MATERIALS.every(id => !missing[id]),
            pct: Math.min(100, Math.floor(got / total * 100)), built: builtNests(state), day, done: false
        };
    };
    // Postavit další etapu rozestavěného hnízda (materiál se odečte z etapy, balance); třetí etapa hnízdo dokončí
    const buildStage = (input, today, now = Date.now()) => {
        if (!started(input) || !isDay(today)) return fail(input, 'Hnízdo zatím nemáš.');
        const info = buildInfo(input);
        if (!info.site) return fail(input, 'Všechna hnízda už stojí.');
        if (!info.can) return fail(input, 'Na tuhle etapu ještě chybí materiál.');
        const state = clone(input);
        state.bd = { ...(state.bd || {}), [`${info.site}|${info.stage + 1}`]: today };
        ensureDevice(state);
        void now;
        return { state, ok: true, site: info.site, stage: info.stage + 1, done: info.stage + 1 >= STAGE_COUNT };
    };
    return {
        MATERIALS, MAT_DAY_CAP, MAT_ODDS, MAT_SOURCE_CAP, SITE_INFO, STAGES, STAGE_COUNT, addMats, buildInfo, buildSite, buildStage, building,
        builtNests, careMats, cleanBuild, freeHome, matPick, matsOn, matsToday, siteBuilt, stageNeed, stagesDone
    };
});
