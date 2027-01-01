// Hnízdo: stavba dalších hnízd, část logiky nest.js (docs/SOVICKA.md oddíl 25). Místa, šest kroků stavby, materiál za hry a péči,
// denní strop, stavba kroku a hotová hnízda.
// nest.js volá create(ctx) na místě, kde kód dřív byl (pořadí se nemění): ctx dává pomocníky a tabulky nest.js, výstupy jsou
// dál ve veřejném API Nest.* beze změny. Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, create) {
    const node = typeof module === 'object' && module.exports;
    const Domov = node ? require('./nest-domov-stavba.js') : root.MudrlantNestDomovStavba;
    const api = { create: (ctx) => create(ctx, Domov) };
    if (node) module.exports = api;
    else root.MudrlantNestStavba = api;
})(typeof self !== 'undefined' ? self : this, (ctx, Domov) => {
    'use strict';
    const { HOME_KEY, homeNeed } = Domov;
    const {
        balance, clone, ensureDevice, ensureSeed, fail, grant, has, homeId, isDay, isObject, NESTS, pickWeighted, rand, SITES, started
    } = ctx;
    // --- Oddíl 25 (docs/SOVICKA.md): další hnízda ze stavby ---
    // Hráč sbírá materiál (větvičky, mech, chomáčky vlny) z her, péče, Sovího lesa a od strážce, nejvýš MAT_DAY_CAP kusů denně (strop
    // proti farmení), a staví krok za krokem (šest kroků) nejdřív hnízdo v dutině staré lípy u potoka, pak ve skalním výklenku. V každém
    // hnízdě bydlí jeden tvor (vejce nebo rostoucí tvor, i dospělý), takže hráč vychovává víc tvorů naráz; Vánoční krmítko zůstává jen pro
    // Vánočního tvora. Postavené kroky jsou v state.bd (klíč → den), materiál za ně odečte balance (ne po zařízeních), sloučení
    // je sjednotí: co jedno zařízení postavilo, stojí, a nic se nezaplatí dvakrát. Tempo s dřívějšími plnými cenami (simulace
    // v tests/nest-stavba.test.js; běžné hraní = Kvíz dne, péče a jedna až dvě další hry denně): lípa za 2–3 měsíce, skála celkem za 5–6;
    // od 16. 12. 2026 stojí stavba polovinu, takže zhruba za polovinu času (lípa asi za 1–1,5 měsíce, skála celkem za 2–3).
    const SITE_INFO = {
        nest: { name: 'Hnízdo v dubu', short: 'Dub', where: 'v dubu', place: 'Dutina starého dubu' },
        lipa: { name: 'Hnízdo v lípě', short: 'Lípa', where: 'v lípě', place: 'Dutina staré lípy u potoka', text: 'Stará lípa u potoka má velkou dutinu s měkkým mechem. Lípy se dožívají i přes tisíc let a v dutinách starých stromů hnízdí sovy, datli i netopýři.' },
        skala: { name: 'Hnízdo ve skále', short: 'Skála', where: 've skále', place: 'Skalní výklenek', text: 'Chráněný výklenek vysoko v pískovcové skále. Na skalních římsách hnízdí třeba výr velký nebo sokol stěhovavý: dravci se k nim nedostanou.' },
        krmitko: { name: 'Vánoční krmítko', short: 'Krmítko', where: 'v krmítku', place: 'Vánoční krmítko' }
    };
    const MATERIALS = ['vetvicky', 'mech', 'vlna'];
    // Šest kroků stavby (od 14. 12. 2026; dřív tři etapy: kostra, mechová výplň, teplá výstelka). Každá stará etapa k (1–3) je
    // rozdělená na dva kroky: krok 2k−1 zapíše poloviční klíč „místo|ka“, krok 2k hraniční klíč „místo|k“ se stejným významem jako
    // dřív (stará etapa hotová). Obrázek kroku n je icons/hnizdo/stavba-<místo>-<n>.webp (Nest.stageArt).
    // Ceny od 16. 12. 2026 poloviční (přání hráče): dva kroky dají dohromady přesně polovinu ceny staré etapy (lípa 145 kusů místo 290,
    // skála 169 místo 340; kde vyjde půlka kusu, rozdělí se mezi kroky, u skály se zaokrouhlí dolů). Cena se počítá z klíčů v state.bd,
    // takže i dřív postavené kroky stojí nově polovinu (hráč dostal polovinu materiálu zpět). Stejné ceny má zůstatek na serveru
    // (supabase/schema.sql blok 74, nest_market_wallet).
    const STAGES = {
        lipa: [
            { id: 'zaklad', name: 'Základ z větviček', text: 'Silné větvičky napříč dnem dutiny. Hnízdo pak neleží na holém dřevě.', need: { vetvicky: 25 } },
            { id: 'venec', name: 'Věnec z větviček', text: 'Tenčí větvičky propletené do věnce. Drží tvar hnízda.', need: { vetvicky: 15, mech: 10 } },
            { id: 'mezery', name: 'Mech do mezer', text: 'Mech ucpe mezery mezi větvičkami, aby hnízdem netáhlo.', need: { vetvicky: 15, mech: 12 } },
            { id: 'polstar', name: 'Mechový polštář', text: 'Silná vrstva mechu uvnitř věnce. Je měkká a drží teplo.', need: { vetvicky: 5, mech: 18 } },
            { id: 'vlna', name: 'Chomáčky vlny', text: 'První chomáčky vlny na mech. Vlna hřeje, i když trochu navlhne.', need: { vetvicky: 5, mech: 7, vlna: 7 } },
            { id: 'vystelka', name: 'Teplá výstelka', text: 'Hustá vrstva vlny a pár peříček: teplá peřinka pro vejce i mládě.', need: { vetvicky: 5, mech: 8, vlna: 13 } }
        ],
        skala: [
            { id: 'zaklad', name: 'Základ z větviček', text: 'Silné větvičky zapřené o skálu, ať hnízdo po římse nesjede.', need: { vetvicky: 28 } },
            { id: 'venec', name: 'Věnec z větviček', text: 'Větvičky propletené do pevného věnce. Drží tvar hnízda i ve větru.', need: { vetvicky: 17, mech: 12 } },
            { id: 'mezery', name: 'Mech do mezer', text: 'Mech utěsní mezery proti větru od údolí.', need: { vetvicky: 18, mech: 15 } },
            { id: 'polstar', name: 'Mechový polštář', text: 'Silná vrstva mechu na dno, ať studený kámen nestudí.', need: { vetvicky: 7, mech: 22 } },
            { id: 'vlna', name: 'Chomáčky vlny', text: 'První chomáčky vlny do středu hnízda. Vlna hřeje, i když trochu navlhne.', need: { vetvicky: 5, mech: 7, vlna: 10 } },
            { id: 'vystelka', name: 'Teplá výstelka', text: 'Hustá vlna a pár peříček, aby na studeném kameni nikomu nebyla zima.', need: { vetvicky: 5, mech: 8, vlna: 15 } }
        ]
    };
    const STAGE_COUNT = 6;
    // Klíč kroku n (1–6) v state.bd: lichý krok poloviční klíč „místo|ka“, sudý hraniční „místo|k“ (k = staré číslo etapy)
    const stepKey = (site, n) => `${site}|${Math.ceil(n / 2)}${n % 2 ? 'a' : ''}`;
    const MAT_DAY_CAP = 5;
    // Šance na druh materiálu podle zdroje (váhy): Kvíz dne dává vždy větvičky a k nim jeden kus navíc, další hry jeden kus, hotová
    // péče (celé „Co dnes potřebuje“ u kteréhokoli tvora, jednou denně) mech nebo vlnu, dárek ze Sovího lesa hlavně vlnu, strážce vlnu
    const MAT_ODDS = {
        kviz: [['vetvicky', 45], ['mech', 30], ['vlna', 25]],
        hra: [['vetvicky', 40], ['mech', 35], ['vlna', 25]],
        pece: [['mech', 70], ['vlna', 30]],
        les: [['vlna', 60], ['mech', 40]]
    };
    // Klíče stavby: hraniční „místo|1“ až „místo|3“ (stará etapa hotová, plná cena etapy) a poloviční „místo|1a“ až „místo|3a“ (první
    // krok etapy, jeho cena se počítá, jen když hraniční klíč chybí). Starší aplikace poloviční klíče při čtení zahodí a sloučení zařízení
    // je vrátí; hráč tak nikdy nezaplatí dvakrát a součet je stejný jako dřív.
    const BUILD_KEY = /^(lipa|skala)\|[1-3]a?$/;
    // V bd jsou i kroky stavby domovů (nest-domov-stavba.js, oddíl 164): klíč „domov|1“ až „domov|3“ a jejich vlastní materiál
    const addNeed = (a, b) => { const out = { ...a }; for (const [id, n] of Object.entries(b)) out[id] = (out[id] || 0) + n; return out; };
    // Materiál, který klíč v bd spotřeboval (bd = celé state.bd: poloviční klíč vedle hraničního nestojí nic)
    const stageNeed = (key, bd = null) => {
        if (!BUILD_KEY.test(key)) return homeNeed(key);
        const [site, part] = key.split('|');
        const k = Number(part[0]);
        const first = STAGES[site][2 * k - 2].need;
        if (part.length === 1) return addNeed(first, STAGES[site][2 * k - 1].need);
        return bd && bd[`${site}|${k}`] ? {} : { ...first };
    };
    const cleanBuild = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [key, day] of Object.entries(raw)) if ((BUILD_KEY.test(key) || HOME_KEY.test(key)) && isDay(day)) out[key] = day;
        return out;
    };
    // Je krok n místa hotový: lichý krok, když je jeho poloviční nebo hraniční klíč (starší aplikace postavila celou etapu naráz),
    // sudý jen s hraničním klíčem
    const stepDay = (state, site, n) => {
        const bd = state.bd || {};
        const k = Math.ceil(n / 2);
        return (n % 2 ? bd[`${site}|${k}a`] || bd[`${site}|${k}`] : bd[`${site}|${k}`]) || '';
    };
    // Kolik kroků místa stojí (po sobě od prvního), postavené hnízdo, postavená hnízda v pořadí a místo, které se právě staví (null = vše stojí).
    // Hnízdo stojí, když jsou všechny tři hraniční klíče (jako dřív), proto se na serveru nest_market_house nemění.
    const stagesDone = (state, site) => { let n = 0; while (n < STAGE_COUNT && stepDay(state, site, n + 1)) n++; return n; };
    const siteBuilt = (state, place) => !SITES.includes(place) || stagesDone(state, place) >= STAGE_COUNT;
    const builtNests = (state) => NESTS.filter(place => siteBuilt(state, place));
    const buildSite = (state) => SITES.find(site => stagesDone(state, site) < STAGE_COUNT) || null;
    const building = (state) => started(state) && Boolean(buildSite(state));
    // První volné postavené místo pro tvora daného druhu bydlení ('nest' = kterékoli hnízdo v pořadí, 'krmitko', nebo id domova
    // z docs/sovicka/72-specialni-domovy.md: má jediné místo, sám sebe); '' = žádné
    const freeHome = (state, kind = 'nest') => (kind !== 'nest' ? (homeId(state, kind) ? '' : kind) : builtNests(state).find(place => !homeId(state, place)) || '');
    // Materiál, který dnes už daly hry (odměny her mají klíč den|hra; péče, les a strážce mají vlastní jednou denně či řidčeji),
    // a přidání materiálu do obsahu odměny až po strop (jen dokud je co stavět). source: 'hra' (strop MAT_DAY_CAP), 'pece', 'les'
    // (jednou denně: jen první dárek dne z lesa), 'strazce' (dárek strážce, nejvýš jednou za 4 dny) a 'duel' (Karetní duel má vlastní
    // strop, ať ostatním hrám nic neubírá: za každou z pěti výher dne kus a za první o jeden víc, nest-duel-odmeny.js), stejně i 'dobyvani'
    // (nest-dobyvani-odmeny.js)
    const MAT_SOURCE_CAP = { hra: MAT_DAY_CAP, pece: 1, les: 1, strazce: 1, duel: 6, dobyvani: 5 };
    const OWN_CAP = ['duel', 'dobyvani'];
    const matCount = (g) => (g.i ? MATERIALS.reduce((n, id) => n + (g.i[id] || 0), 0) : 0);
    const matsOn = (state, day, source = 'hra') => Object.entries(state.g).filter(([key, g]) => g.d === day && (source === 'hra' ? key.startsWith(`${day}|`) && !key.includes('|mat|') && !OWN_CAP.some(own => key.startsWith(`${day}|${own}|`))
        : OWN_CAP.includes(source) ? key.startsWith(`${day}|${source}|`)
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
    // Přehled stavby pro okno Stavba hnízda: místo, kroky (hotové s dnem), co má hráč, co chybí na další krok, postup v procentech
    // (postavené kroky + materiál, který na rozestavěný krok už je, z celku), dnešní materiál a strop. Zůstatek pod nulou (souběh se
    // starší aplikací, která poloviční klíč nezná) se počítá jako 0.
    const buildInfo = (state, today = '') => {
        const items = balance(state).items;
        const have = Object.fromEntries(MATERIALS.map(id => [id, Math.max(0, items[id] || 0)]));
        const day = isDay(today) ? { got: matsOn(state, today), cap: MAT_DAY_CAP, all: matsToday(state, today), duel: matsOn(state, today, 'duel'), duelCap: MAT_SOURCE_CAP.duel, conquest: matsOn(state, today, 'dobyvani'), conquestCap: MAT_SOURCE_CAP.dobyvani } : null;
        const site = buildSite(state);
        if (!site) return { site: null, done: true, built: builtNests(state), have, day };
        const stage = stagesDone(state, site);
        const stages = STAGES[site].map((st, i) => ({ ...st, n: i + 1, done: i < stage, day: stepDay(state, site, i + 1) }));
        const current = stages[stage];
        const missing = Object.fromEntries(MATERIALS.map(id => [id, Math.max(0, (current.need[id] || 0) - have[id])]));
        const sum = (need) => Object.values(need).reduce((n, k) => n + k, 0);
        const total = stages.reduce((n, st) => n + sum(st.need), 0);
        const got = stages.slice(0, stage).reduce((n, st) => n + sum(st.need), 0) + MATERIALS.reduce((n, id) => n + Math.min(have[id], current.need[id] || 0), 0);
        return {
            site, info: SITE_INFO[site], index: SITES.indexOf(site) + 2, stage, stages, current, have, missing, can: MATERIALS.every(id => !missing[id]),
            // Nejvýš 99 %: „hotovo 100 %“ až když hnízdo stojí (s materiálem na poslední krok ještě nestojí)
            pct: Math.min(99, Math.floor(got / total * 100)), built: builtNests(state), day, done: false
        };
    };
    // Postavit další krok rozestavěného hnízda: lichý krok zapíše poloviční klíč, sudý hraniční (materiál se odečte z klíčů, balance:
    // sudý krok stojí plnou cenu etapy minus už zaplacenou polovinu); šestý krok hnízdo dokončí
    const buildStage = (input, today, now = Date.now()) => {
        if (!started(input) || !isDay(today)) return fail(input, 'Hnízdo zatím nemáš.');
        const info = buildInfo(input);
        if (!info.site) return fail(input, 'Všechna hnízda už stojí.');
        if (!info.can) return fail(input, 'Na tenhle krok ještě chybí materiál.');
        const state = clone(input);
        const n = info.stage + 1;
        state.bd = { ...(state.bd || {}), [stepKey(info.site, n)]: today };
        ensureDevice(state);
        void now;
        return { state, ok: true, site: info.site, stage: stagesDone(state, info.site), done: siteBuilt(state, info.site) };
    };
    return {
        MATERIALS, MAT_DAY_CAP, MAT_ODDS, MAT_SOURCE_CAP, SITE_INFO, STAGES, STAGE_COUNT, addMats, buildInfo, buildSite, buildStage, building,
        builtNests, careMats, cleanBuild, freeHome, matPick, matsOn, matsToday, siteBuilt, stageNeed, stagesDone, stepKey
    };
});
