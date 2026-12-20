// Váhy: na levé misce je jedna věc (cíl, třeba Německo a jeho obyvatelé), její číslo je skryté. Hráč skládá na pravou misku karty se
// stejnou vlastností (jiné státy), každou nejvýš jednou, a snaží se, aby součet byl co nejblíž cíli. Čísla jsou skrytá, hráč má tři
// zkušební zvážení: váha se nakloní podle rozdílu (při skoro stejné váze se jen zachvěje). Pak potvrdí a ukážou se všechna čísla.
// Hodnotí se jen přesnost (odchylka |součet − cíl| / cíl) a výsledek se porovná s nejlepší kombinací, kterou nabízené karty dovolí.
// Váhy dne: jedno zadání denně stejné pro všechny (semínko = pražský den, pevný seznam vlastností), 10 karet. Volná hra: Lehká 6,
// Střední 8, Těžká 10 karet. Vlastnosti jsou jen sčítatelná čísla z dat témat (obyvatelé, rozlohy, délky, hmotnosti, kapacity, díly,
// výkon a další), roky, pořadí ani tvrdost ne. Vlastnosti, které už mají otázky Seřaď (numeric-questions.js SPECS), berou stejný výběr
// spolehlivých položek (base), ostatní mají vlastní filtr tady.
// Hrací kusy vidí hráč jako závaží s nápisem, která přetahuje na misku (v kódu se jim říká karty: cards, toggleCard).
// Čistá logika bez DOMu: generátor zadání (s jistotou dobré nejlepší kombinace a hlídáním obtížnosti), zvážení, výsledek, XP s denním
// stropem, skóre pro pořadí dne a uložený stav (mudrlant.vahy). Vykreslení a napojení na app.js přijde v dalším kroku.
// Testy: tests/vahy.test.js (na skutečných datech). Popis: docs/sovicka/64-vahy.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./numeric-questions.js') : root.MudrlantNumeric);
    if (isNode) module.exports = api;
    else root.MudrlantVahy = api;
})(typeof self !== 'undefined' ? self : this, (core, Numeric) => {
    'use strict';
    const { shuffle, normalizeAnswer, createSeededRandom } = core;

    const KEY = 'mudrlant.vahy';
    const ART = 'vahy';
    const HISTORY_DAYS = 60;
    // Zkušební zvážení na jedno zadání
    const WEIGHINGS = 3;
    // Náklon vahadla ve stupních: kladný = pravá miska (karty) je těžší a klesá (CSS rotate(+úhel) otočí vahadlo po směru hodin).
    // Do TREMBLE odchylky se váha jen zachvěje (úhel 0), nad ní nejméně MIN_ANGLE a plynule (tanh logaritmu poměru) až k MAX_ANGLE
    const MAX_ANGLE = 18;
    const MIN_ANGLE = 1.5;
    const TREMBLE = 0.02;
    const TILT_SCALE = 0.4;
    // Kombinace s odchylkou do 5 % je „dobrá“ (hlídá obtížnost), karta sama nesmí být od cíle blíž než 25 %
    const GOOD_DEV = 0.05;
    const SINGLE_DEV = 0.25;
    // Trefa = nejlepší kombinace, nebo od ní nejvýš o 0,2 procentního bodu horší (v jednotkách skóre 20 desetin promile, stejně
    // počítá server z hodnoty pro pořadí)
    const TREFA_GAP = 0.002;
    // Bonus XP za trefu nebo za odchylku do 2 % (co je pro hráče výhodnější)
    const BONUS_DEV = 0.02;
    // Hodnocení podle toho, o kolik procentních bodů je výsledek horší než nejlepší kombinace (gap); první, kam se vejde
    const GRADES = [
        { id: 'trefa', title: 'Trefa!', gap: TREFA_GAP },
        { id: 'skoro', title: 'Skoro trefa', gap: 0.02 },
        { id: 'blizko', title: 'Blízko', gap: 0.05 },
        { id: 'odhad', title: 'Slušný odhad', gap: 0.15 },
        { id: 'priste', title: 'Příště líp', gap: Infinity }
    ];
    // XP: Váhy dne 20 XP a 10 XP navíc za trefu nebo odchylku do 2 % (jednou denně, mimo strop). Volná hra 6/8/10 XP za kolo podle
    // obtížnosti a 4 XP navíc za trefu nebo odchylku do 2 %, nejvýš 60 XP denně (jako Řazení)
    const DAILY_XP = 20;
    const DAILY_BONUS_XP = 10;
    const PRACTICE_BONUS_XP = 4;
    const DAILY_XP_CAP = 60;
    // Pořadí dne. Skóre (rankScore): odchylka hráče v desetinách promile (0,01 % = 1, strop 10000 = 100 % a víc) × 10 + počet použitých
    // zvážení (0–3), menší = lepší. Hodnota pro server (rankValue): skóre × 1000 + čas hry v sekundách (nejvýš 999), jedno celé číslo
    // 0 až 100 003 999, server řadí jen podle ní (přesnost > zvážení > čas). Varianta (rankVariant) = vlastnost a odchylka nejlepší
    // kombinace: pořadí se počítá jen mezi stejnou variantou a server z ní pozná trefu (floor(hodnota / 10000) <= nejlepší + 20)
    const RANK_DEV_CAP = 10000;
    const RANK_SECONDS_CAP = 999;
    const RANK_SCORE_MAX = RANK_DEV_CAP * 10 + WEIGHINGS;
    const RANK_VALUE_MAX = RANK_SCORE_MAX * 1000 + RANK_SECONDS_CAP;
    const RANK_VARIANT_RE = /^[a-z0-9-]{1,30}:[0-9]{1,5}$/;
    const RANK_TREFA = Math.round(TREFA_GAP * 10000);

    // Obtížnost: počet karet, jen známé položky, nejmenší poměr hodnot dvou karet (minRatio, Lehká má čísla daleko od sebe),
    // near = návnady s hodnotami blízko kartám nejlepší kombinace (Těžká), sizes = z kolika karet se skládá připravená kombinace
    // (los), good = kolik kombinací smí mít odchylku do 5 % (ani moc lehké, ani náhoda), best = nejvyšší odchylka nejlepší kombinace
    // (zkouší se postupně: nejdřív do 1 %, když se zadání nesestaví, povolí se víc)
    const LEVELS = {
        easy: { id: 'easy', title: 'Lehká', cards: 6, known: true, minRatio: 1.3, near: false, sizes: [2, 2, 3, 3, 3, 4], good: [2, 8], best: [0.01, 0.015, 0.02], xp: 6, note: '6 závaží, čísla daleko od sebe' },
        medium: { id: 'medium', title: 'Střední', cards: 8, known: true, minRatio: 1.12, near: false, sizes: [2, 3, 3, 4, 4, 5], good: [2, 14], best: [0.01, 0.015], xp: 8, note: '8 závaží' },
        hard: { id: 'hard', title: 'Těžká', cards: 10, known: false, minRatio: 1.03, near: true, sizes: [3, 3, 4, 4, 5, 5], good: [2, 20], best: [0.01, 0.015], xp: 10, note: '10 závaží, méně známé, čísla blízko u sebe' },
        daily: { id: 'daily', title: 'Váhy dne', cards: 10, known: true, minRatio: 1.08, near: false, sizes: [2, 3, 3, 4, 4, 5], good: [2, 20], best: [0.01, 0.015], xp: 0, note: '10 závaží, stejné pro všechny' }
    };
    const LEVEL_IDS = ['easy', 'medium', 'hard'];
    // Kolik zadání (cíl a sada karet) se zkusí na jeden stupeň povolení, než se povolí další
    const ATTEMPTS = 160;

    // --- Čísla česky: mezera mezi tisíci (nedělitelná), desetinná čárka, bez koncových nul ---
    const NBSP = '\u00a0';
    const num = (value, digits = 0) => {
        const fixed = Math.abs(Number(value)).toFixed(digits);
        const [whole, part = ''] = fixed.split('.');
        const decimals = part.replace(/0+$/, '');
        const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
        const negative = Number(value) < 0 && Number(fixed) !== 0;
        return `${negative ? '−' : ''}${grouped}${decimals ? `,${decimals}` : ''}`;
    };
    // Tvar slova podle počtu (1 obyvatel, 2 obyvatelé, 5 obyvatel)
    const word = (n, one, few, many) => (n === 1 ? one : Number.isInteger(n) && n >= 2 && n <= 4 ? few : many);
    // Počty (obyvatelé, diváci, sportovci, díly): nad milion v milionech, nad miliardu v miliardách, jinak celé číslo
    const counted = (forms) => (value) => {
        if (value >= 1e9) return `${num(value / 1e9, 2)} mld. ${forms[2]}`;
        if (value >= 1e6) return `${num(value / 1e6, 1)} mil. ${forms[2]}`;
        const n = Math.round(value);
        return `${num(n)} ${word(n, ...forms)}`;
    };
    // Odchylka v procentech: pod 1 % na setiny (0,35 %), jinak na desetiny (12,5 %)
    const percentText = (dev) => {
        const value = Math.max(0, dev) * 100;
        return `${num(value, value < 1 ? 2 : 1)}${NBSP}%`;
    };
    const UNITS = {
        people: counted(['obyvatel', 'obyvatelé', 'obyvatel']),
        seats: counted(['divák', 'diváci', 'diváků']),
        athletes: counted(['sportovec', 'sportovci', 'sportovců']),
        episodes: counted(['díl', 'díly', 'dílů']),
        km2: (value) => `${num(value, value < 10 ? 2 : value < 100 ? 1 : 0)}${NBSP}km²`,
        km: (value) => `${num(value, value < 100 ? 1 : 0)}${NBSP}km`,
        // Metry (výšky hor a staveb, délky lodí a pravěkých tvorů): vždy v metrech
        m: (value) => `${num(value, value < 1 ? 2 : value < 100 ? 1 : 0)}${NBSP}m`,
        // Mosty a tunely: do kilometru v metrech, pak v kilometrech
        mkm: (value) => (value < 1000 ? `${num(value)}${NBSP}m` : `${num(value / 1000, 2)}${NBSP}km`),
        // Hmotnost: od tuny v tunách
        kg: (value) => (value >= 1000 ? `${num(value / 1000, 2)}${NBSP}t` : `${num(value, value < 10 ? 2 : value < 100 ? 1 : 0)}${NBSP}kg`),
        // Relativní atomová hmotnost (u)
        u: (value) => `${num(value, value < 10 ? 3 : 2)}${NBSP}u`,
        mw: (value) => `${num(value)}${NBSP}MW`
    };

    // --- Vlastnosti ---
    const firstOf = (value) => (Array.isArray(value) ? value.slice(0, 2).join(', ') : value);
    // Krátký popisek pod názvem karty (země, město, rok), nikdy s hledaným číslem
    const detailOf = (...keys) => (item) => String(keys.map(key => firstOf((item.f || {})[key])).find(value => value !== undefined && value !== null && value !== '') || '');
    const countriesOf = (item, ctx) => (ctx && ctx.countries ? core.getCountryNames(item, ctx.countries).slice(0, 2).join(', ') : '');
    const yearsOf = (item) => {
        const from = (item.f || {}).y;
        const to = (item.f || {}).end;
        if (!Number.isFinite(from)) return '';
        if (!Number.isFinite(to)) return `od ${from}`;
        return to !== from ? `${from}–${to}` : String(from);
    };
    const has = (list) => (item) => list.includes(item.ty);

    // id, téma, kategorie v datech, pole s číslem, jednotka (UNITS), krátký název, otázka (název cíle v 1. pádě: „jako Německo“),
    // base = vlastnost z numeric-questions.js SPECS se stejným výběrem spolehlivých položek, filter = vlastní výběr, detail = popisek.
    // Vynechané po kontrole dat (20. 12. 2026): hmotnost savců (míchané jednotky: slon indický 95, klokan obrovský 0,0008), ptáci pod
    // 1 kg (u pěvců asi desetina skutečné hmotnosti), mluvčí jazyků (míchaní rodilí a všichni mluvčí), cestující na letištích (různé
    // roky), průměry vesmírných těles (jen 41 položek, zadání se většinou nedá sestavit), olympijská zlata (malá celá čísla, moc
    // trefných kombinací), délka filmů (jen 40 až 250 minut: chybí malé i velké návnady a skoro každá dvojice je „dobrá“)
    const PROPS = [
        // Zeměpis
        { id: 'zemepis-stat-obyvatele', topic: 'zemepis', category: 'stat', key: 'pop', unit: 'people', base: 'zemepis-stat-obyvatele',
            title: 'Obyvatelé států', ask: (name) => `Které státy mají dohromady tolik obyvatel jako ${name}?` },
        { id: 'zemepis-stat-rozloha', topic: 'zemepis', category: 'stat', key: 'area', unit: 'km2', base: 'zemepis-stat-rozloha',
            title: 'Rozloha států', ask: (name) => `Které státy mají dohromady stejnou rozlohu jako ${name}?` },
        { id: 'zemepis-reka-delka', topic: 'zemepis', category: 'reka', key: 'len', unit: 'km', base: 'zemepis-reka-delka', detail: countriesOf,
            title: 'Délka řek', ask: (name) => `Které řeky jsou dohromady stejně dlouhé jako ${name}?` },
        { id: 'zemepis-ostrov-rozloha', topic: 'zemepis', category: 'ostrov', key: 'area', unit: 'km2', base: 'zemepis-ostrov-rozloha', detail: countriesOf,
            title: 'Rozloha ostrovů', ask: (name) => `Které ostrovy mají dohromady stejnou rozlohu jako ${name}?` },
        { id: 'zemepis-jezero-rozloha', topic: 'zemepis', category: 'jezero', key: 'area', unit: 'km2', base: 'zemepis-jezero-rozloha', detail: countriesOf,
            title: 'Rozloha jezer', ask: (name) => `Která jezera mají dohromady stejnou rozlohu jako ${name}?` },
        { id: 'zemepis-mesto-obyvatele', topic: 'zemepis', category: 'mesto', key: 'pop', unit: 'people', base: 'zemepis-mesto-obyvatele',
            title: 'Obyvatelé českých měst', ask: (name) => `Která česká města mají dohromady tolik obyvatel jako ${name}?` },
        { id: 'zemepis-hora-vyska', topic: 'zemepis', category: 'hora', key: 'elev', unit: 'm', base: 'zemepis-hora-vyska', detail: countriesOf,
            title: 'Výška hor', ask: (name) => `Které hory by postavené na sebe měřily tolik co ${name}?` },
        // Architektura
        { id: 'architektura-mrakodrapy-vyska', topic: 'architektura', category: 'mrakodrapy', key: 'h', unit: 'm', base: 'architektura-mrakodrapy-vyska', detail: detailOf('city'),
            title: 'Výška mrakodrapů a věží', ask: (name) => `Které stavby by postavené na sebe měřily tolik co ${name}?` },
        { id: 'architektura-mosty-delka', topic: 'architektura', category: 'mosty', key: 'len', unit: 'mkm', base: 'architektura-mosty-delka', detail: detailOf('city'),
            title: 'Délka mostů a tunelů', ask: (name) => `Které mosty a tunely jsou dohromady stejně dlouhé jako ${name}?` },
        // Sport
        { id: 'sport-sportoviste-kapacita', topic: 'sport', category: 'sportoviste', key: 'capacity', unit: 'seats', base: 'sport-sportoviste-kapacita', detail: detailOf('loc', 'land'),
            title: 'Kapacita stadionů', ask: (name) => `Které stadiony a haly pojmou dohromady tolik diváků jako ${name}?` },
        { id: 'sport-olympiady-sportovci', topic: 'sport', category: 'olympiady', key: 'athletes', unit: 'athletes', detail: detailOf('host'),
            title: 'Sportovci na olympiádách', ask: (name) => `Které olympijské hry měly dohromady tolik sportovců jako ${name}?` },
        // Film
        { id: 'film-serialy-dily', topic: 'film', category: 'serialy', key: 'eps', unit: 'episodes', detail: yearsOf,
            title: 'Díly seriálů', ask: (name) => `Které seriály mají dohromady tolik dílů jako ${name}?` },
        // Biologie
        { id: 'biologie-psi-hmotnost', topic: 'biologie', category: 'plemena', key: 'mass', unit: 'kg', filter: has(['psí plemeno']), detail: detailOf('land'),
            title: 'Hmotnost psů', ask: (name) => `Která psí plemena váží dohromady tolik co ${name}?` },
        { id: 'biologie-ptaci-hmotnost', topic: 'biologie', category: 'ptaci', key: 'mass', unit: 'kg', filter: (item) => item.f.mass >= 1, detail: detailOf('fam'),
            title: 'Hmotnost ptáků', ask: (name) => `Kteří ptáci váží dohromady tolik co ${name}?` },
        { id: 'biologie-pravek-delka', topic: 'biologie', category: 'pravek', key: 'len', unit: 'm',
            title: 'Délka pravěkých tvorů', ask: (name) => `Kteří pravěcí tvorové měří dohromady tolik co ${name}?` },
        { id: 'biologie-pravek-hmotnost', topic: 'biologie', category: 'pravek', key: 'mass', unit: 'kg',
            title: 'Hmotnost pravěkých tvorů', ask: (name) => `Kteří pravěcí tvorové váží dohromady tolik co ${name}?` },
        // Chemie
        { id: 'chemie-prvky-hmotnost', topic: 'chemie', category: 'prvky', key: 'ar', unit: 'u', detail: detailOf('sym'),
            title: 'Atomová hmotnost prvků', ask: (name) => `Které prvky mají dohromady stejnou atomovou hmotnost jako ${name}?` },
        // Technika
        { id: 'technika-lode-delka', topic: 'technika', category: 'lode', key: 'len', unit: 'm', base: 'technika-lode-delka', filter: (item) => item.f.len <= 500, detail: (item) => item.ty || '',
            title: 'Délka lodí', ask: (name) => `Které lodě jsou dohromady stejně dlouhé jako ${name}?` },
        { id: 'technika-elektrarny-vykon', topic: 'technika', category: 'stavby', key: 'mw', unit: 'mw', base: 'technika-elektrarny-vykon', detail: detailOf('land'),
            title: 'Výkon elektráren', ask: (name) => `Které elektrárny mají dohromady stejný výkon jako ${name}?` }
    ];
    const PROP_BY_ID = new Map(PROPS.map(prop => [prop.id, prop]));
    const TOPIC_IDS = [...new Set(PROPS.map(prop => prop.topic))];
    const propsFor = (topicId) => PROPS.filter(prop => prop.topic === topicId);
    const BASE_SPECS = Numeric && Numeric.SPECS ? new Map(Numeric.SPECS.map(spec => [spec.id, spec])) : new Map();

    // Číslo položky pro vlastnost: jen konečné kladné číslo
    const valueOf = (prop, item) => {
        const value = item && item.f ? item.f[prop.key] : null;
        return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
    };
    const isEligible = (prop, item) => {
        if (!item || item.c !== prop.category || item.nq || valueOf(prop, item) === null) return false;
        const base = prop.base ? BASE_SPECS.get(prop.base) : null;
        if (prop.base && !(base && Numeric.isEligible(base, item))) return false;
        return !prop.filter || Boolean(prop.filter(item));
    };
    const formatValue = (prop, value) => UNITS[prop.unit](value);
    const deviation = (sum, target) => Math.abs(sum - target) / target;

    // --- Dny ---
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const dayNumber = (day) => { const [y, m, d] = String(day).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
    const shiftDay = (day, count) => new Date((dayNumber(day) + count) * 86400000).toISOString().slice(0, 10);
    // Váhy dne: pevný seznam vlastností, den po dni dokola (den d hraje DAILY_SPECS[d mod 19]). Sousední vlastnosti jsou z různých
    // témat (i poslední a první), takže dva dny po sobě nejsou ze stejného tématu. Seznam NEMĚNIT: změnil by už hrané dny. Nové
    // vlastnosti jen jako nový seznam s dnem, od kterého platí (starší dny dál podle tohoto)
    const DAILY_SPECS = [
        'zemepis-stat-obyvatele', 'biologie-psi-hmotnost', 'architektura-mrakodrapy-vyska', 'zemepis-reka-delka', 'chemie-prvky-hmotnost', 'zemepis-ostrov-rozloha', 'sport-sportoviste-kapacita', 'biologie-pravek-delka', 'technika-lode-delka',
        'zemepis-mesto-obyvatele', 'film-serialy-dily', 'architektura-mosty-delka', 'zemepis-stat-rozloha', 'biologie-ptaci-hmotnost',
        'sport-olympiady-sportovci', 'zemepis-hora-vyska', 'technika-elektrarny-vykon', 'zemepis-jezero-rozloha', 'biologie-pravek-hmotnost'
    ];
    // Od 21. 12. 2026 (přání uživatele: okruhy co nejvíc obměňovat): každý den jiný okruh v pevném pořadí, v okruhu jeho vlastnosti
    // dokola. Okruh se tak zopakuje nejdřív po týdnu (u sedmi okruhů), dny před 21. 12. hrají dál DAILY_SPECS. Pořadí NEMĚNIT: nové
    // okruhy nebo vlastnosti jen jako nový plán s dnem, od kterého platí (dřívější dny dál podle tohoto)
    const DAILY_ROTATION = {
        from: '2026-12-21',
        topics: [
            ['zemepis-reka-delka', 'zemepis-stat-obyvatele', 'zemepis-ostrov-rozloha', 'zemepis-hora-vyska', 'zemepis-mesto-obyvatele', 'zemepis-jezero-rozloha', 'zemepis-stat-rozloha'],
            ['chemie-prvky-hmotnost'],
            ['biologie-psi-hmotnost', 'biologie-pravek-delka', 'biologie-ptaci-hmotnost', 'biologie-pravek-hmotnost'],
            ['architektura-mrakodrapy-vyska', 'architektura-mosty-delka'],
            ['film-serialy-dily'],
            ['sport-sportoviste-kapacita', 'sport-olympiady-sportovci'],
            ['technika-lode-delka', 'technika-elektrarny-vykon']
        ]
    };
    const dailySpecId = (day) => {
        const index = dayNumber(day) - dayNumber(DAILY_ROTATION.from);
        if (index < 0) return DAILY_SPECS[(dayNumber(day) % DAILY_SPECS.length + DAILY_SPECS.length) % DAILY_SPECS.length];
        const specs = DAILY_ROTATION.topics[index % DAILY_ROTATION.topics.length];
        return specs[Math.floor(index / DAILY_ROTATION.topics.length) % specs.length];
    };
    const dailySeed = (day, specId) => `vahy|${day}|${specId}`;

    // --- Rozbor sady karet: všechny podmnožiny (u 10 karet 1023) ---
    const popcount = (mask) => { let total = 0; for (let m = mask; m; m &= m - 1) total++; return total; };
    const picksOf = (mask, n) => { const picks = []; for (let i = 0; i < n; i++) if (mask & (1 << i)) picks.push(i); return picks; };
    // Nejlepší kombinace (nejmenší odchylka, při shodě méně karet) a počet dobrých kombinací (odchylka do 5 %)
    const analyze = (values, target) => {
        const n = values.length;
        const total = 1 << n;
        const sums = new Float64Array(total);
        let best = { mask: 0, dev: 1, size: 0 };
        let good = 0;
        for (let mask = 1; mask < total; mask++) {
            const low = mask & -mask;
            sums[mask] = sums[mask ^ low] + values[31 - Math.clz32(low)];
            const dev = deviation(sums[mask], target);
            if (dev <= GOOD_DEV) good++;
            const size = popcount(mask);
            if (dev < best.dev - 1e-12 || (Math.abs(dev - best.dev) <= 1e-12 && size < best.size)) best = { mask, dev, size };
        }
        return { best: { picks: picksOf(best.mask, n), sum: sums[best.mask], dev: best.dev }, good };
    };
    // Triviální postupy (kdyby hráč čísla znal a jen sčítal): od největší karty, dokud se vejde; od největší, když přidání přiblíží;
    // od nejmenší, dokud se vejde; všechny karty menší než cíl. Žádný nesmí dát trefu (jinak by šla nejlepší kombinace „uhodnout“)
    const greedyPicks = (values, target) => {
        const order = values.map((value, index) => index).sort((a, b) => values[b] - values[a] || a - b);
        const run = (indices, accept) => {
            let sum = 0;
            const picks = [];
            for (const index of indices) if (accept(sum, values[index])) { sum += values[index]; picks.push(index); }
            return picks.sort((a, b) => a - b);
        };
        return {
            fitFromLargest: run(order, (sum, value) => sum + value <= target),
            closerFromLargest: run(order, (sum, value) => Math.abs(sum + value - target) < Math.abs(sum - target)),
            fitFromSmallest: run([...order].reverse(), (sum, value) => sum + value <= target),
            allBelow: order.filter(index => values[index] < target).sort((a, b) => a - b)
        };
    };
    const sumOf = (values, picks) => picks.reduce((sum, index) => sum + values[index], 0);
    // Trefa ve stejných jednotkách jako server (desetiny promile): nejvýš o 20 horší než nejlepší kombinace
    const devUnits = (dev) => (Number.isFinite(dev) ? Math.min(RANK_DEV_CAP, Math.max(0, Math.round(dev * 10000))) : RANK_DEV_CAP);
    const isTrefa = (dev, bestDev) => devUnits(dev) <= devUnits(bestDev) + RANK_TREFA;

    // --- Generátor zadání ---
    const fitsRatio = (chosen, value, minRatio) => chosen.every(other => Math.max(other.v, value) >= Math.min(other.v, value) * minRatio);
    const fitsCard = (chosen, candidate, minRatio) => !chosen.some(other => other.key === candidate.key) && fitsRatio(chosen, candidate.v, minRatio);
    // Index první položky s hodnotou aspoň value (pole seřazené vzestupně)
    const lowerBound = (sorted, value) => {
        let lo = 0;
        let hi = sorted.length;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid].v < value) lo = mid + 1; else hi = mid; }
        return lo;
    };
    const within = (sorted, min, max) => sorted.slice(lowerBound(sorted, min), lowerBound(sorted, max));
    const pickSize = (level, rng) => level.sizes[Math.floor(rng() * level.sizes.length)];

    // Připravená kombinace: size − 2 náhodných karet, poslední dvě se dohledají tak, aby součet byl do tol od cíle
    const solutionFor = (parts, t, size, tol, minRatio, rng) => {
        const chosen = [];
        let sum = 0;
        for (const candidate of shuffle(parts, rng)) {
            if (chosen.length >= size - 2) break;
            if (sum + candidate.v > t * 0.9 || !fitsCard(chosen, candidate, minRatio)) continue;
            chosen.push(candidate);
            sum += candidate.v;
        }
        if (chosen.length < size - 2) return null;
        const rest = t - sum;
        if (rest < t * 0.1) return null;
        const free = parts.filter(candidate => fitsCard(chosen, candidate, minRatio));
        const pairs = [];
        for (let i = 0; i < free.length && pairs.length < 40; i++) {
            const a = free[i];
            for (const b of within(free, Math.max(a.v, rest - a.v - tol * t), rest - a.v + tol * t + 1e-9)) {
                if (b === a || b.key === a.key || !fitsRatio([a], b.v, minRatio)) continue;
                pairs.push([a, b]);
                if (pairs.length >= 40) break;
            }
        }
        if (!pairs.length) return null;
        return [...chosen, ...pairs[Math.floor(rng() * pairs.length)]];
    };

    // Doplní karty ze seznamu (v náhodném pořadí) tak, aby byly různé a dost daleko od ostatních
    const fill = (cards, list, wanted, minRatio, rng) => {
        let added = 0;
        for (const candidate of shuffle(list, rng)) {
            if (added >= wanted) break;
            if (!fitsCard(cards, candidate, minRatio)) continue;
            cards.push(candidate);
            added++;
        }
        return added;
    };
    // Návnady: velká (sama přetíží), malé a střední (u Těžké s čísly blízko kartám připravené kombinace)
    const decoysFor = (cards, pool, t, level, rng) => {
        const need = level.cards - cards.length;
        const big = within(pool, t * 1.3, t * 4);
        const small = within(pool, t * 0.02, t * 0.1);
        const mid = within(pool, t * 0.05, t * 0.72);
        let bigCount = big.length ? (level.cards >= 10 && rng() < 0.5 ? 2 : 1) : 0;
        let smallCount = level.cards >= 10 ? 2 : 1;
        if (bigCount + smallCount > need) { smallCount = Math.min(smallCount, need); bigCount = Math.max(0, need - smallCount); }
        fill(cards, big, bigCount, level.minRatio, rng);
        fill(cards, small, smallCount, level.minRatio, rng);
        if (level.near) {
            const solution = cards.slice();
            const nearness = (candidate) => Math.min(...solution.map(card => Math.abs(Math.log(candidate.v / card.v))));
            fill(cards, mid.filter(candidate => nearness(candidate) <= Math.log(1.35)), level.cards - cards.length, level.minRatio, rng);
        }
        fill(cards, mid, level.cards - cards.length, level.minRatio, rng);
        if (cards.length < level.cards) fill(cards, within(pool, t * 0.02, t * 4).filter(candidate => deviation(candidate.v, t) > SINGLE_DEV), level.cards - cards.length, level.minRatio, rng);
        return cards.length === level.cards;
    };

    // Záruky zadání: nejlepší kombinace do maxBest a z 2 až 5 karet, dobrých kombinací v rozmezí obtížnosti, žádná karta sama do 25 %
    // od cíle, triviální postupy nedají trefu a mezi kartami mimo nejlepší kombinaci je velká nebo malá návnada. null = nevyhovuje
    const checkSet = (values, t, level, maxBest) => {
        if (values.some(value => deviation(value, t) <= SINGLE_DEV)) return null;
        const result = analyze(values, t);
        const size = result.best.picks.length;
        if (result.best.dev > maxBest || size < 2 || size > 5) return null;
        if (result.good < level.good[0] || result.good > level.good[1]) return null;
        const greedy = greedyPicks(values, t);
        if (Object.values(greedy).some(picks => picks.join() === result.best.picks.join() || isTrefa(deviation(sumOf(values, picks), t), result.best.dev))) return null;
        const inBest = new Set(result.best.picks);
        if (!values.some((value, index) => !inBest.has(index) && (value > t * (1 + SINGLE_DEV) || value < t * 0.1))) return null;
        return result;
    };

    // Jedna sada karet pro vlastnost a obtížnost; null, když se z dat nesestaví
    const generate = (prop, items, level, rng, knownOnly, maxBest) => {
        const entries = items.filter(item => isEligible(prop, item)).map(item => ({ item, v: valueOf(prop, item), key: normalizeAnswer(item.n) }));
        const cardPool = (knownOnly ? entries.filter(entry => entry.item.k === 1) : entries).sort((a, b) => a.v - b.v);
        const knownTargets = entries.filter(entry => entry.item.k === 1);
        // Cíl je vždy známá položka (když nějaké jsou), ať má hráč z čeho vycházet; musí pod sebou mít dost karet
        const targets = (knownTargets.length ? knownTargets : entries).filter(entry => within(cardPool, entry.v * 0.05, entry.v * 0.72).length >= level.cards - 2);
        if (!targets.length) return null;
        const order = shuffle(targets, rng);
        for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
            const target = order[attempt % order.length];
            const t = target.v;
            const pool = cardPool.filter(entry => entry.item.q !== target.item.q && entry.key !== target.key);
            const parts = within(pool, t * 0.05, t * 0.72);
            const solution = solutionFor(parts, t, pickSize(level, rng), Math.min(0.01, maxBest), level.minRatio, rng);
            if (!solution) continue;
            const cards = solution.slice();
            if (!decoysFor(cards, pool, t, level, rng)) continue;
            const shown = shuffle(cards, rng);
            const result = checkSet(shown.map(card => card.v), t, level, maxBest);
            if (result) return { target, cards: shown, result };
        }
        return null;
    };

    // Zadání pro vlastnost a obtížnost (seed = semínko, stejné semínko a data = stejné zadání). Když se z dat nesestaví, postupně se
    // povolí: víc odchylky nejlepší kombinace, méně známé položky (eased). Vrátí kolo, nebo null
    // Položky, které do Vah nepatří, se dnem, od kterého platí (Váhy dne, které už někdo hrál, se tím nezmění): Stalinovy mrakodrapy
    // jsou sedm budov, jedna výška k nim nesedí
    const LEFT_OUT = { Q521935: '2026-12-21' };
    const leftOut = (item, day) => Boolean(item && LEFT_OUT[item.q]) && !(DAY.test(day) && day < LEFT_OUT[item.q]);
    // Název na závaží: krátký obecný název (Minaret, Starý most, Národní stadion) dostane místo z plného názvu, třeba „Starý most
    // (Mostar)“. Upřesnění typu nebo čísla (řeka, ostrov, 1939, BB-63) se nepřidává, plyne z tématu; víc než tři slova jsou dost určitá.
    const nameOf = (item) => {
        const name = String(item.n || '');
        const full = /^(.*) \(([^()]+)\)$/.exec(String(item.t || ''));
        if (!full || full[1] !== name || name.split(/\s+/).length > 3) return name;
        return /^\p{Lu}/u.test(full[2]) && !/\d/.test(full[2]) ? `${name} (${full[2]})` : name;
    };
    const makeRound = ({ spec: specId, items: allItems, level: levelId = 'medium', seed = '', rng = null, ctx = null, mode = 'practice', day = '' }) => {
        const prop = PROP_BY_ID.get(specId);
        const level = LEVELS[levelId] || LEVELS.medium;
        if (!prop || !Array.isArray(allItems)) return null;
        const items = allItems.filter(item => !leftOut(item, day));
        const usedSeed = seed || `vahy|${specId}|${level.id}`;
        const random = rng || createSeededRandom(usedSeed);
        const tries = level.best.map(maxBest => ({ known: level.known, maxBest }));
        if (level.known) tries.push(...level.best.map(maxBest => ({ known: false, maxBest })));
        for (const [index, attempt] of tries.entries()) {
            const made = generate(prop, items, level, random, attempt.known, attempt.maxBest);
            if (!made) continue;
            // Popisek, který jen opakuje název (Stadion Wembley, Wembley), se vynechá; krátké značky (S u Síry) zůstanou
            const detailFor = (item) => {
                const text = String((prop.detail ? prop.detail(item, ctx) : '') || '');
                return text && (text.length < 4 || !normalizeAnswer(nameOf(item)).includes(normalizeAnswer(text))) ? text : '';
            };
            const card = (entry) => ({ id: entry.item.q, name: nameOf(entry.item), detail: detailFor(entry.item), value: entry.v, label: formatValue(prop, entry.v), known: entry.item.k === 1 });
            const { best, good } = made.result;
            return {
                v: 1, mode, day, seed: usedSeed, level: level.id, topic: prop.topic, spec: prop.id, unit: prop.unit, eased: index > 0,
                title: prop.title, question: prop.ask(nameOf(made.target.item)),
                target: card(made.target), cards: made.cards.map(card),
                best: { picks: best.picks, sum: best.sum, dev: best.dev, label: formatValue(prop, best.sum) }, good,
                pan: [], weighings: [], ms: 0, done: false, result: null
            };
        }
        return null;
    };

    // Váhy dne: stejné pro všechny (semínko = den a vlastnost, 10 karet); položky tak, jak byly v ten den (core.itemsAsOf).
    // loadItems(téma) → { items, ctx } (v aplikaci z loadTopic). Když by se vlastnost dne z dat nesestavila, vezme se další ze seznamu
    const dailyRound = (day, loadItems) => {
        const start = DAILY_SPECS.indexOf(dailySpecId(day));
        return (async () => {
            for (let step = 0; step < DAILY_SPECS.length; step++) {
                const specId = DAILY_SPECS[(start + step) % DAILY_SPECS.length];
                const prop = PROP_BY_ID.get(specId);
                if (!prop) continue;
                const { items, ctx } = await loadItems(prop.topic);
                const dayItems = core.itemsAsOf ? core.itemsAsOf(items, day) : items;
                const round = makeRound({ spec: specId, items: dayItems, level: 'daily', seed: dailySeed(day, specId), ctx, mode: 'daily', day });
                if (round) return round;
            }
            return null;
        })();
    };
    // Vlastnost pro volnou hru: daná (spec), nebo náhodná z tématu, nebo ze všech (topic 'mix')
    const pickSpec = ({ topic = 'mix', spec = '' } = {}, rng = Math.random) => {
        if (PROP_BY_ID.has(spec)) return spec;
        const list = topic && topic !== 'mix' && propsFor(topic).length ? propsFor(topic) : PROPS;
        return list[Math.floor(rng() * list.length)].id;
    };
    // Semínko volné hry (uloží se s rozehranou hrou: ze stejného semínka a dat vznikne stejné zadání)
    const practiceSeed = (rng = Math.random) => `vahy|volna|${Date.now().toString(36)}|${Math.floor(rng() * 1e9).toString(36)}`;
    const practiceRound = ({ topic = 'mix', spec = '', level = 'medium', seed = '', loadItems, day = '' }) => {
        const usedSeed = seed || practiceSeed();
        const specId = pickSpec({ topic, spec }, createSeededRandom(`${usedSeed}|vlastnost`));
        return (async () => {
            const { items, ctx } = await loadItems(PROP_BY_ID.get(specId).topic);
            return makeRound({ spec: specId, items, level: LEVEL_IDS.includes(level) ? level : 'medium', seed: usedSeed, ctx, mode: 'practice', day });
        })();
    };

    // --- Hra: karty na misce, zvážení, potvrzení ---
    const panSum = (round, pan = round.pan) => pan.reduce((sum, index) => sum + round.cards[index].value, 0);
    const validIndex = (round, index) => Number.isInteger(index) && index >= 0 && index < round.cards.length;
    // Klepnutí na kartu: na misku, nebo z ní dolů (pořadí na misce = pořadí přidání)
    const toggleCard = (round, index) => {
        if (round.done || !validIndex(round, index)) return round;
        const pan = round.pan.includes(index) ? round.pan.filter(other => other !== index) : [...round.pan, index];
        return { ...round, pan };
    };
    const addCard = (round, index) => (round.pan.includes(index) ? round : toggleCard(round, index));
    const removeCard = (round, index) => (round.pan.includes(index) ? toggleCard(round, index) : round);
    const clearPan = (round) => (round.done ? round : { ...round, pan: [] });
    const weighingsLeft = (round) => Math.max(0, WEIGHINGS - round.weighings.length);
    const canWeigh = (round) => !round.done && weighingsLeft(round) > 0;
    const samePan = (a, b) => a.length === b.length && [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
    // Stejná miska jako při posledním zvážení (UI může tlačítko Zvážit ztlumit, ať hráč zvážení nepromarní)
    const sameAsLastWeighing = (round) => round.weighings.length > 0 && samePan(round.pan, round.weighings[round.weighings.length - 1].pan);

    // Náklon pro součet na pravé misce a cíl na levé: angle ve stupních (kladný = karty těžší), tremble = skoro stejně (pod 2 %),
    // side = 'right' | 'left' | 'even'. Prázdná miska: plný náklon doleva
    const tilt = (sum, target) => {
        if (!(sum > 0)) return { angle: -MAX_ANGLE, tremble: false, side: 'left' };
        if (deviation(sum, target) < TREMBLE) return { angle: 0, tremble: true, side: 'even' };
        const x = Math.log(sum / target);
        const size = MIN_ANGLE + (MAX_ANGLE - MIN_ANGLE) * Math.tanh(Math.max(0, Math.abs(x) - Math.log(1 + TREMBLE)) / TILT_SCALE);
        return { angle: Math.round(Math.sign(x) * size * 100) / 100, tremble: false, side: x > 0 ? 'right' : 'left' };
    };
    // Zkušební zvážení toho, co je právě na misce (i prázdné); nejvýš třikrát. Vrátí { round, tilt }, nebo null (už nejde)
    const weigh = (round) => {
        if (!canWeigh(round)) return null;
        const result = tilt(panSum(round), round.target.value);
        const entry = { pan: [...round.pan], angle: result.angle, tremble: result.tremble };
        return { round: { ...round, weighings: [...round.weighings, entry] }, tilt: result };
    };

    // Hodnocení vůči nejlepší kombinaci: trefa = stejné karty, nebo nejvýš o 0,2 procentního bodu horší (v jednotkách skóre),
    // ostatní stupně podle toho, o kolik procentních bodů je výsledek horší
    const gradeOf = (dev, bestDev, sameAsBest = false) => {
        if (sameAsBest || isTrefa(dev, bestDev)) return GRADES[0];
        const gap = Math.max(0, dev - bestDev);
        return GRADES.slice(1).find(grade => gap <= grade.gap + 1e-12) || GRADES[GRADES.length - 1];
    };
    const GRADE_BY_ID = new Map(GRADES.map(grade => [grade.id, grade]));
    // Skóre pro pořadí dne (menší = lepší): odchylka hráče v desetinách promile se stropem × 10 + počet zvážení (0–3)
    const rankScore = (dev, weighings) => devUnits(dev) * 10 + Math.min(WEIGHINGS, Math.max(0, Math.floor(Number(weighings) || 0)));
    const decodeRankScore = (score) => ({ dev: Math.floor(score / 10) / 10000, weighings: score % 10 });
    // Hodnota pro server: skóre × 1000 + čas v sekundách (nejvýš 999)
    const rankValue = (score, ms) => {
        const seconds = Math.min(RANK_SECONDS_CAP, Math.max(0, Math.round((Number(ms) || 0) / 1000)));
        return Math.min(RANK_SCORE_MAX, Math.max(0, Math.floor(Number(score) || 0))) * 1000 + seconds;
    };
    const decodeRankValue = (value) => {
        const score = Math.floor(value / 1000);
        return { ...decodeRankScore(score), seconds: value % 1000 };
    };
    // Varianta pořadí: vlastnost a odchylka nejlepší kombinace v desetinách promile („zemepis-stat-obyvatele:37“)
    const rankVariant = (specId, bestDev) => `${specId}:${devUnits(bestDev)}`;

    // Potvrzení: miska je výsledek, ukážou se čísla. result: karty, součet, odchylka hráče a nejlepší kombinace, hodnocení, bonus,
    // zvážení, čas, skóre, hodnota a varianta pro pořadí
    const confirm = (round, ms = round.ms) => {
        if (round.done) return round;
        const picks = [...round.pan].sort((a, b) => a - b);
        const sum = panSum(round);
        const dev = sum > 0 ? deviation(sum, round.target.value) : 1;
        const bestDev = round.best.dev;
        const grade = gradeOf(dev, bestDev, picks.length > 0 && picks.join() === round.best.picks.join());
        const trefa = grade.id === 'trefa';
        const time = Math.max(0, Math.round(Number(ms) || 0));
        const score = rankScore(dev, round.weighings.length);
        const result = {
            picks, sum, label: formatValue(PROP_BY_ID.get(round.spec), sum), dev, bestDev, gap: Math.max(0, dev - bestDev),
            grade: grade.id, gradeTitle: grade.title, trefa, bonus: trefa || dev <= BONUS_DEV + 1e-12,
            weighings: round.weighings.length, ms: time, score, value: rankValue(score, time), variant: rankVariant(round.spec, bestDev)
        };
        return { ...round, ms: time, done: true, result };
    };
    // Čas hry v ms (UI počítá čas na obrazovce hry a přičítá ho i po obnovení rozehrané hry)
    const setTime = (round, ms) => ({ ...round, ms: Math.max(0, Math.round(Number(ms) || 0)) });

    // --- Uložený stav: dnešní XP volné hry, Váhy dne (historie 60 dní), rozehraná hra, počty a poslední výběr ---
    const count = (value, max = 1e7) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);
    const fraction = (value) => (Number.isFinite(value) && value >= 0 ? Math.min(100, Math.round(value * 1e6) / 1e6) : null);
    const indexList = (list, max = 10) => (Array.isArray(list) ? [...new Set(list.filter(index => Number.isInteger(index) && index >= 0 && index < max))] : []);
    const parsePlay = (play) => {
        if (!play || typeof play !== 'object' || !PROP_BY_ID.has(play.spec) || typeof play.seed !== 'string' || !play.seed) return null;
        if (!['daily', 'practice'].includes(play.mode) || (play.mode === 'daily' && !DAY.test(play.day))) return null;
        const weighings = Array.isArray(play.weighings) ? play.weighings.slice(0, WEIGHINGS).filter(entry => entry && typeof entry === 'object')
            .map(entry => ({ pan: indexList(entry.pan), angle: Number.isFinite(entry.angle) ? Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, entry.angle)) : 0, tremble: Boolean(entry.tremble) })) : [];
        return {
            mode: play.mode, day: DAY.test(play.day) ? play.day : '', seed: play.seed.slice(0, 120), spec: play.spec,
            level: LEVELS[play.level] ? play.level : 'medium', target: String(play.target || ''), cards: Array.isArray(play.cards) ? play.cards.slice(0, 10).map(String) : [],
            pan: indexList(play.pan), weighings, ms: count(play.ms, 864e5)
        };
    };
    const parse = (raw) => {
        const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        const daily = {};
        for (const [day, entry] of Object.entries(data.daily && typeof data.daily === 'object' ? data.daily : {})) {
            if (!DAY.test(day) || !entry || typeof entry !== 'object' || fraction(entry.dev) === null) continue;
            const weighings = Math.min(WEIGHINGS, count(entry.weighings));
            daily[day] = {
                dev: fraction(entry.dev), bestDev: fraction(entry.bestDev) ?? 0, weighings, ms: count(entry.ms, 864e5),
                score: rankScore(fraction(entry.dev), weighings), grade: GRADE_BY_ID.has(entry.grade) ? entry.grade : 'priste', spec: PROP_BY_ID.has(entry.spec) ? entry.spec : '',
                picks: indexList(entry.picks).sort((a, b) => a - b)
            };
        }
        const last = data.last && typeof data.last === 'object' ? data.last : {};
        return {
            v: 1, day: typeof data.day === 'string' && DAY.test(data.day) ? data.day : '', xp: count(data.xp, 100000),
            games: count(data.games), trefy: count(data.trefy), daily, play: parsePlay(data.play),
            last: {
                topic: last.topic === 'mix' || TOPIC_IDS.includes(last.topic) ? last.topic : 'mix',
                spec: PROP_BY_ID.has(last.spec) ? last.spec : '',
                level: LEVEL_IDS.includes(last.level) ? last.level : 'medium'
            }
        };
    };
    const forDay = (state, day) => (state.day === day ? state : { ...state, day, xp: 0 });
    const xpLeftToday = (state, day) => Math.max(0, DAILY_XP_CAP - forDay(state, day).xp);
    const dailyDone = (state, day) => state.daily[day] || null;
    // Série Vah dne: dny v řadě končící dneškem (nebo včerejškem, když dnešní ještě nehrál)
    const dailyStreak = (state, day) => {
        let cursor = state.daily[day] ? day : shiftDay(day, -1);
        let streak = 0;
        while (state.daily[cursor] && streak < HISTORY_DAYS) { streak++; cursor = shiftDay(cursor, -1); }
        return streak;
    };
    // Rozehraná hra (odchod z obrazovky ani zavření aplikace ji nezahodí): semínko, karty a co je na misce, zvážení, čas
    const savePlay = (state, round) => (round.done ? { ...state, play: null } : {
        ...state,
        play: {
            mode: round.mode, day: round.day, seed: round.seed, spec: round.spec, level: round.level, target: round.target.id,
            cards: round.cards.map(card => card.id), pan: [...round.pan], weighings: round.weighings.map(entry => ({ ...entry, pan: [...entry.pan] })), ms: round.ms
        }
    });
    const clearPlay = (state) => ({ ...state, play: null });
    // Uložená rozehraná hra do kola: jen když sedí semínko, cíl a karty (zadání ze stejných dat); jinak vrátí kolo beze změny
    const playFits = (play, round) => Boolean(play && round) && play.seed === round.seed && play.spec === round.spec && play.mode === round.mode
        && play.target === round.target.id && play.cards.join('|') === round.cards.map(card => card.id).join('|');
    const restorePlay = (state, round) => {
        const play = state.play;
        if (!playFits(play, round)) return round;
        const n = round.cards.length;
        const pan = play.pan.filter(index => index < n);
        const weighings = play.weighings.map(entry => ({ ...entry, pan: entry.pan.filter(index => index < n) }));
        return { ...round, pan, weighings, ms: play.ms };
    };
    // Obnovení rozehrané hry po zavření: Váhy dne podle dne, volná hra ze semínka. null = nic k obnovení, jiný den, nebo se data změnila
    const resumeRound = (state, loadItems, today) => {
        const play = state.play;
        if (!play || (play.mode === 'daily' && play.day !== today)) return Promise.resolve(null);
        const made = play.mode === 'daily'
            ? dailyRound(today, loadItems)
            : (async () => {
                const { items, ctx } = await loadItems(PROP_BY_ID.get(play.spec).topic);
                return makeRound({ spec: play.spec, items, level: play.level, seed: play.seed, ctx, mode: 'practice', day: play.day });
            })();
        return made.then(round => (playFits(play, round) ? restorePlay(state, round) : null));
    };

    // Hotové Váhy dne znovu (otevření po dohrání): stejné kolo (dailyRound) s kartami, které hráč dal na misku, a s výsledkem.
    // Zvážení se pamatují jen počtem. null = záznam k tomuto kolu nepatří (jiná vlastnost nebo karty mimo kolo)
    const doneRound = (entry, round) => {
        if (!entry || !round || entry.spec !== round.spec || entry.picks.some(index => index >= round.cards.length)) return null;
        const weighings = Array.from({ length: entry.weighings }, () => ({ pan: [], angle: 0, tremble: false }));
        return confirm({ ...round, pan: [...entry.picks], weighings }, entry.ms);
    };
    // Varianta pořadí z uloženého záznamu dne (vlastnost a odchylka nejlepší kombinace)
    const entryVariant = (entry) => rankVariant(entry.spec, entry.bestDev);

    const xpPart = (label, xp) => ({ label, xp });
    // Dohraná hra (po confirm): zapíše počty, Váhy dne a dnešní XP. Vrátí nový stav a XP s rozpisem ({ total, parts, note } jako Řazení)
    const finish = (stateInput, round, day) => {
        const state = forDay(parse(stateInput), day);
        const result = round.result;
        if (!round.done || !result) return { state, xp: { total: 0, parts: [], note: '' } };
        const base = { ...state, games: state.games + 1, trefy: state.trefy + (result.trefa ? 1 : 0), play: null };
        const bonusLabel = result.trefa ? 'za trefu' : 'za odchylku do 2 %';
        if (round.mode === 'daily') {
            if (state.daily[round.day]) return { state: { ...state, play: null }, xp: { total: 0, parts: [], note: '' } };
            const daily = {
                ...state.daily,
                [round.day]: { dev: fraction(result.dev), bestDev: fraction(result.bestDev), weighings: result.weighings, ms: result.ms, score: result.score, grade: result.grade, spec: round.spec, picks: [...result.picks] }
            };
            for (const key of Object.keys(daily)) if (dayNumber(key) < dayNumber(day) - HISTORY_DAYS) delete daily[key];
            const parts = [xpPart('za Váhy dne', DAILY_XP), ...(result.bonus ? [xpPart(bonusLabel, DAILY_BONUS_XP)] : [])];
            return { state: { ...base, daily }, xp: { total: parts.reduce((sum, part) => sum + part.xp, 0), parts, note: '' } };
        }
        const level = LEVELS[round.level] || LEVELS.medium;
        const room = Math.max(0, DAILY_XP_CAP - state.xp);
        const earnedParts = [xpPart(`za kolo (${level.title})`, level.xp), ...(result.bonus ? [xpPart(bonusLabel, PRACTICE_BONUS_XP)] : [])];
        const earned = earnedParts.reduce((sum, part) => sum + part.xp, 0);
        let left = room;
        const parts = [];
        for (const part of earnedParts) {
            const paid = Math.min(part.xp, left);
            if (paid > 0) parts.push(xpPart(paid < part.xp ? `${part.label} (dnešní strop ${DAILY_XP_CAP} XP)` : part.label, paid));
            left -= paid;
        }
        const paid = room - left;
        const note = earned > paid ? (paid > 0 ? `Dnešní strop ${DAILY_XP_CAP} XP za volné Váhy je naplněný.` : `Dnešní strop ${DAILY_XP_CAP} XP za volné Váhy je vyčerpaný, hrát můžeš dál pro radost.`) : '';
        return { state: { ...base, xp: state.xp + paid, last: { topic: base.last.topic, spec: round.spec, level: level.id } }, xp: { total: paid, parts, note } };
    };

    // Řádek Vah dne na záložce Dnes: new = ještě nehráno (vlastnost dne), progress = rozehráno, done = hotovo (hodnocení a odchylka)
    const homeView = (state, day) => {
        const prop = PROP_BY_ID.get(dailySpecId(day));
        const what = prop ? prop.title : 'Váhy dne';
        const done = dailyDone(state, day);
        const streak = dailyStreak(state, day);
        const series = streak > 1 ? `, série ${streak} dní` : '';
        if (done) {
            const grade = GRADE_BY_ID.get(done.grade) || GRADES[GRADES.length - 1];
            return { status: 'done', text: `${grade.title} · odchylka ${percentText(done.dev)}`, short: grade.title, cta: 'Ukázat', label: `Váhy dne: hotovo, ${grade.title}, odchylka ${percentText(done.dev)}${series}. Ukázat výsledek` };
        }
        const play = state.play && state.play.mode === 'daily' && state.play.day === day ? state.play : null;
        if (play) {
            const left = WEIGHINGS - play.weighings.length;
            return { status: 'progress', text: `Rozehráno · zbývá ${left} ${word(left, 'zvážení', 'zvážení', 'zvážení')}`, short: 'Rozehráno', cta: 'Hrát dál', label: `Váhy dne: rozehráno (${what}), zbývají ${left} zkušební zvážení. Hrát dál` };
        }
        return { status: 'new', text: what, short: `${LEVELS.daily.cards} závaží`, cta: 'Hrát', label: `Váhy dne: ${what}. Vyrovnej váhu závažími, stejné pro všechny${series}. Hrát` };
    };

    return {
        KEY, ART, HISTORY_DAYS, WEIGHINGS, MAX_ANGLE, MIN_ANGLE, TREMBLE, GOOD_DEV, SINGLE_DEV, TREFA_GAP, BONUS_DEV, GRADES, LEVELS, LEVEL_IDS,
        DAILY_XP, DAILY_BONUS_XP, PRACTICE_BONUS_XP, DAILY_XP_CAP, RANK_DEV_CAP, RANK_SECONDS_CAP, RANK_SCORE_MAX, RANK_VALUE_MAX, RANK_VARIANT_RE,
        DAILY_SPECS, DAILY_ROTATION, PROPS, PROP_BY_ID, TOPIC_IDS, UNITS,
        num, percentText, formatValue, propsFor, valueOf, isEligible, nameOf, LEFT_OUT, deviation, analyze, greedyPicks, sumOf, isTrefa,
        dailySpecId, dailySeed, makeRound, dailyRound, pickSpec, practiceSeed, practiceRound,
        panSum, toggleCard, addCard, removeCard, clearPan, weighingsLeft, canWeigh, sameAsLastWeighing, tilt, weigh,
        gradeOf, rankScore, decodeRankScore, rankValue, decodeRankValue, rankVariant, confirm, setTime,
        parse, forDay, xpLeftToday, dailyDone, dailyStreak, savePlay, clearPlay, restorePlay, resumeRound, doneRound, entryVariant, finish, homeView
    };
});
