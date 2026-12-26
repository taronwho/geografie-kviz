// Hnízdo: chytrý parťák a jedna Moudrost, část logiky nest.js (docs/sovicka/47-schopnosti-k-necemu.md, rozhodnutí hráče 13. 12. 2026).
// Schopnost určuje, jak dobře tvor dělá svou práci. Moudrost parťáka:
// - Pomoc mimo obor (jen trénink a procvičování): nápověda parťáka (škrtne špatnou možnost) s Moudrostí 4 i v příbuzných tématech
//   (TOPIC_FAMILIES), s Moudrostí 5 v jakémkoli tématu; mimo obor jednou denně v tématu (jako ★). Kvíz dne beze změny (hintInfo jen
//   s { outside: true }, které app.js posílá jen z tréninku).
// - Přivolat parťáka (jen trénink a procvičování, SUMMON_PLACES = výčet POVOLENÝCH míst): asi každá 6.–8. otázka (SUMMON_GAP ze semínka),
//   nejvýš SUMMON_MAX× za trénink. Rada má druhy podle toho, jak si je parťák jistý (ADVICE_PLAN): jistě, myslím, jedna ze dvou,
//   vyřazení, tip naslepo a poctivé „nevím“. Celková šance, že rada pomůže, je přesně PARTAK_ACCURACY podle Moudrosti (+5 bodů ve
//   vlastním oboru, nejvýš 95 %); slova odpovídají skutečnosti („jistě“ ≥ 95 %, „myslím“ asi 70–85 %, „tipla bych“ skoro jako mince).
//   Otázka, ve které se spletl (nebo kterou nevěděl), se mu zapamatuje (c.pz, nejvýš PARTAK_MEMORY_MAX): příště ji ví jistě.
// - Jedna Moudrost místo dvou: učení dospělého v Sovím lese (oddíl 26, c.mw = počet správných odpovědí) přidává jiskry Moudrosti,
//   jednu za každé LEARN_PER_SPARK správné odpovědi (learnSparks, započítá nest.js sparkCounts). Dárky za učení zůstávají jako milníky
//   podle počtu odpovědí (WISDOM_XP a WISDOM_REWARDS z nest-les.js, klíč moud|tvor|n beze změny).
// - Nová dovednost: když Moudrost dosáhne 4 nebo 5, hnízdo to jednou oznámí (událost moudrost-up, c.mn = nejvyšší oznámená úroveň).
// nest.js volá create(ctx) za nápovědou parťáka; výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestPartak = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { clone, fail, has, isAdult, isDay, isMasc, isObject, lookOf, phaseOf, rand, SPECIES } = ctx;

    // --- Přesnost parťáka podle Moudrosti (pírka 1–5) ---
    const PARTAK_ACCURACY = { 1: 0.55, 2: 0.65, 3: 0.75, 4: 0.85, 5: 0.92 };
    const PARTAK_OBOR_BONUS = 0.05;
    const PARTAK_ACCURACY_MAX = 0.95;
    const partakAccuracy = (m, inObor = false) => Math.min(PARTAK_ACCURACY_MAX, (PARTAK_ACCURACY[Math.max(1, Math.min(5, m || 1))]) + (inObor ? PARTAK_OBOR_BONUS : 0));

    // --- Druhy rady ---
    // S jistě (jedna možnost), L myslím (jedna), D jedna ze dvou (dvě možnosti), E vyřazení (jedna možnost to určitě není),
    // G tip naslepo (jedna, jen Moudrost 1–2), N poctivé „nevím“ (nic se neoznačí a bod se neubere, jen Moudrost 1–2).
    // ADVICE_PLAN[m][typ] = [podíl rad, cílová přesnost]: součet podíl × přesnost = PARTAK_ACCURACY[m] (±0,2 bodu). Rada se losuje ve dvou krocích:
    // nejdřív jestli pomůže (s přesností parťáka), pak druh podle vah pro „pomůže“ (podíl × přesnost) či „nepomůže“ (podíl × (1 − přesnost)).
    // Tak je celková šance přesně podle tabulky a každý druh má svou přesnost (jistě ≥ 95 %, vyřazení ≥ 95 %, myslím 70–85 %…).
    const ADVICE_TYPES = ['S', 'L', 'D', 'E', 'G', 'N'];
    const ADVICE_PLAN = {
        1: { S: [0.04, 0.97], L: [0.14, 0.72], D: [0.22, 0.56], E: [0.12, 0.96], G: [0.40, 0.43], N: [0.08, 0] },
        2: { S: [0.08, 0.97], L: [0.24, 0.70], D: [0.24, 0.65], E: [0.14, 0.96], G: [0.26, 0.44], N: [0.04, 0] },
        3: { S: [0.14, 0.97], L: [0.40, 0.70], D: [0.32, 0.62], E: [0.14, 0.96] },
        4: { S: [0.32, 0.97], L: [0.38, 0.77], D: [0.16, 0.70], E: [0.14, 0.96] },
        5: { S: [0.52, 0.98], L: [0.30, 0.82], D: [0.06, 0.80], E: [0.12, 0.97] }
    };
    const ADVICE_WEIGHTS = Object.fromEntries(Object.entries(ADVICE_PLAN).map(([m, plan]) => [m, {
        hit: Object.entries(plan).filter(([, [q, a]]) => q * a > 0).map(([t, [q, a]]) => [t, q * a]),
        miss: Object.entries(plan).filter(([, [q, a]]) => q * (1 - a) > 0).map(([t, [q, a]]) => [t, q * (1 - a)])
    }]));
    // Jistota v bublině (tečky 0–3) a vzhled označení: plné (jistě), čárkované (myslím, jedna ze dvou), tečkované (tip), přeškrtnuté (vyřazení)
    const ADVICE_CONF = { S: 3, L: 2, E: 2, D: 1, G: 1, N: 0 };
    const ADVICE_MARK = { S: 'sure', L: 'lean', D: 'lean', G: 'guess', E: 'out', N: '' };
    const pickWeighted = (list, r) => {
        const total = list.reduce((s, [, w]) => s + w, 0);
        let at = r * total;
        for (const [id, w] of list) { if (at < w) return id; at -= w; }
        return list[list.length - 1][0];
    };
    // Věty rady: {A} a {B} = názvy možností (v aplikaci nejsou písmena, možnosti mají jen text), f = tvor je ona
    const PHRASES = {
        S: [() => 'Tohle vím jistě: {A}.', () => 'Určitě {A}. To znám.', (f) => `{A}! Tím jsem si ${f ? 'jistá' : 'jistý'}.`, () => 'Jasně, že {A}.'],
        L: [() => 'Myslím, že je to {A}.', (f) => `Asi {A}, ale ${f ? 'jistá' : 'jistý'} si nejsem.`, () => 'Nejspíš {A}.', (f) => `${f ? 'Řekla' : 'Řekl'} bych {A}.`],
        D: [() => 'Je to {A}, nebo {B}. Víc nevím.', () => 'Buď {A}, nebo {B}.', () => 'Jedno z těch dvou: {A}, nebo {B}.'],
        E: [() => 'Nevím, ale {A} to určitě není.', () => '{A} to nebude.', () => 'Vím jen, že {A} je špatně.'],
        G: [(f) => `Netuším, ${f ? 'tipla' : 'tipl'} bych {A}.`, () => 'Hádám {A}, ale jen naslepo.', (f) => `Nevím. ${f ? 'Zkusila' : 'Zkusil'} bych {A}.`],
        N: [() => 'Tohle opravdu nevím, promiň.', () => 'Tady ti neporadím, to neznám.', () => 'Na tohle si nevzpomenu. Promiň.']
    };
    // Šablona věty ({A}, {B}) a hotový text s názvy možností
    const adviceText = (type, v, labels = [], fem = true) => {
        const list = PHRASES[type] || PHRASES.N;
        const template = list[((v % list.length) + list.length) % list.length](fem);
        return { template, text: template.replace('{A}', labels[0] || '').replace('{B}', labels[1] || '') };
    };

    // Rada parťáka k otázce. info = advisorInfo, choices = možnosti otázky ({ label, correct }), removed = index možnosti škrtnuté
    // nápovědou parťáka (nepočítá se), seed a key = semínko hráče a otázky (stejná otázka týž den = stejná rada).
    // Vrací { type, hit, picks (označené možnosti), out (vyřazená, -1), conf, mark, v, template, text, cost (0 u „nevím“, jinak 1) }.
    const advise = (info, choices, { seed = 'semeno', key = '', removed = -1 } = {}) => {
        const list = Array.isArray(choices) ? choices : [];
        const shown = list.map((c, i) => i).filter(i => i !== removed && list[i]);
        const right = shown.filter(i => list[i].correct);
        const wrong = shown.filter(i => !list[i].correct);
        if (!info || right.length !== 1 || !wrong.length) return null;
        const r = (k) => rand(seed, `rada|${key}|${k}`);
        const pick = (pool, k) => pool[Math.floor(r(k) * pool.length) % pool.length];
        const sure = Boolean(info.remembered);
        const hit = sure || r('trefa') < info.accuracy;
        const weights = ADVICE_WEIGHTS[Math.max(1, Math.min(5, info.m || 1))];
        let type = sure ? 'S' : pickWeighted(hit ? weights.hit : weights.miss, r('druh'));
        // Jedna ze dvou potřebuje aspoň tři možnosti (jinak by označila všechno): místo ní „myslím“
        if (type === 'D' && shown.length < 3) type = 'L';
        const one = hit ? right[0] : pick(wrong, 'spatna');
        let picks = [];
        let out = -1;
        if (type === 'D') {
            const other = hit ? pick(wrong, 'druha') : pick(wrong.filter(i => i !== one), 'druha');
            picks = [one, other].sort((a, b) => (r('poradi') < 0.5 ? a - b : b - a));
        } else if (type === 'E') out = hit ? pick(wrong, 'pryc') : right[0];
        else if (type !== 'N') picks = [one];
        const v = Math.floor(r('veta') * PHRASES[type].length);
        const labels = (type === 'E' ? [out] : picks).map(i => String(list[i].label || ''));
        const { template, text } = adviceText(type, v, labels, info.fem);
        return { type, hit: type !== 'N' && hit, picks, out, conf: ADVICE_CONF[type], mark: ADVICE_MARK[type], v, template, text, labels, cost: type === 'N' ? 0 : 1, sure };
    };
    // Reakce po odpovědi: { mood: 'proud' | 'sorry' | 'meh', text }. advice.hit = rada byla dobrá, correct = hráč odpověděl správně
    const REACTIONS = {
        S: [(f) => `${f ? 'Věděla' : 'Věděl'} jsem to!`, (f) => `${f ? 'Říkala' : 'Říkal'} jsem to.`, () => 'Jasná věc!'],
        L: [(f) => `Hurá, ${f ? 'myslela' : 'myslel'} jsem správně!`, () => 'Bylo to ono!', () => 'Dobrý odhad, co?'],
        D: [() => 'Jedna z těch dvou to byla!', (f) => `Napůl jsem to ${f ? 'věděla' : 'věděl'}!`, (f) => `Aspoň jsem to ${f ? 'zúžila' : 'zúžil'}.`],
        E: [(f) => `${f ? 'Říkala' : 'Říkal'} jsem, že tohle ne.`, (f) => `Aspoň jednu jsem ${f ? 'vyřadila' : 'vyřadil'}.`, () => 'Tahle to opravdu nebyla.'],
        G: [() => 'Hurá, trefa naslepo!', () => 'To se mi povedlo!', () => 'Ha, tip vyšel!'],
        meh: [() => 'Škoda! Příště mi věř.', () => 'Nevadí, příště to dáme spolu.', () => 'Škoda, tentokrát to nevyšlo.'],
        miss: [(f) => `Promiň, ${f ? 'spletla' : 'spletl'} jsem se. Příště už to budu vědět.`, (f) => `Jejda, to jsem ${f ? 'netrefila' : 'netrefil'}. Zapamatuju si to.`, (f) => `Tak tohle jsem ${f ? 'nevěděla' : 'nevěděl'}. Už to vím.`],
        missSure: [(f) => `Jejda, a to jsem si ${f ? 'byla tak jistá' : 'byl tak jistý'}! Zapamatuju si to.`, (f) => `Promiň, ${f ? 'spletla' : 'spletl'} jsem se, i když jsem si ${f ? 'byla jistá' : 'byl jistý'}. Příště už to budu vědět.`, (f) => `To mě mrzí, tohle jsem ${f ? 'měla' : 'měl'} jinak v hlavě. Už to vím.`],
        N: [() => 'Aha, tak tohle! Zapamatuju si to.', () => 'Teď už to vím i já.', () => 'Příště už to budu vědět.']
    };
    const reactionOf = (advice, correct, fem = true, seed = 'semeno', key = '') => {
        if (!advice) return null;
        const group = advice.type === 'N' ? 'N' : !advice.hit ? (advice.type === 'S' ? 'missSure' : 'miss') : correct ? advice.type : 'meh';
        const list = REACTIONS[group];
        const text = list[Math.floor(rand(seed, `reakce|${key}|${group}`) * list.length) % list.length](fem);
        return { mood: advice.type === 'N' || !advice.hit ? 'sorry' : correct ? 'proud' : 'meh', text, group };
    };

    // --- Přivolat parťáka: kde a jak často ---
    // Jen trénink a procvičování: výčet POVOLENÝCH míst (whitelist) jako HINT_PLACES. Kvíz dne, Dnešní otázky, výzvy, turnaj, liga, Boss,
    // Bleskovka, Přežití, Půlnoční výzva, Tajemná otázka, Dobývání a každý budoucí režim ne, dokud ho sem někdo výslovně nepřidá.
    const SUMMON_PLACES = { practice: ['topic', 'mix', 'collection', 'obor', 'mistakes', 'review'] };
    const summonAllowed = (where = {}) => Boolean(where) && where.screen === 'round' && typeof where.mode === 'string' && has(SUMMON_PLACES, where.mode)
        && SUMMON_PLACES[where.mode].includes(where.pool) && !where.daily && !where.challenge && !where.quiz && !where.timed && !where.ranked;
    // Odstup mezi nabídkami: 6–8 otázek (k = kolikátá nabídka v tréninku), nejvýš SUMMON_MAX nabídek za trénink
    const SUMMON_GAP = [6, 8];
    const SUMMON_MAX = 3;
    const summonGap = (seed, k) => SUMMON_GAP[0] + Math.floor(rand(seed, `privolat|${k}`) * (SUMMON_GAP[1] - SUMMON_GAP[0] + 1));
    // Kolikáté otázky tréninku dostanou nabídku (1 = první otázka): pro přehled a testy, aplikace jde otázku po otázce (partak-rada-ui.js)
    const summonPlan = (seed, gap = 0) => { const out = []; let at = 0; for (let k = 0; k < SUMMON_MAX; k++) { at += gap || summonGap(seed, k); out.push(at); } return out; };

    // --- Pomoc mimo obor (Moudrost 4 a 5) ---
    // Příbuzná témata: stejné skupiny jako na úvodní obrazovce (Svět a dějiny, Příroda a věda), jen Kultura a sport je rozdělená
    // na umění a volný čas (sport s uměním nesouvisí)
    const TOPIC_FAMILIES = [
        ['zemepis', 'vlajky', 'historie', 'mytologie'],
        ['biologie', 'geologie', 'chemie', 'fyzika', 'technika'],
        ['umeni', 'architektura', 'hudba', 'literatura', 'film'],
        ['sport', 'jidlo']
    ];
    const relatedTopics = (topic) => { const family = TOPIC_FAMILIES.find(f => f.includes(topic)); return family ? family.filter(t => t !== topic) : []; };
    const REACH_FROM = { related: 4, any: 5 };
    // Kam parťák dosáhne mimo své obory: 'related' (Moudrost 4, téma příbuzné některému oboru), 'any' (Moudrost 5), '' nikam
    const hintReach = (state, c, id, topic, today) => {
        if (!c || !ctx.TOPIC_IDS.includes(topic)) return '';
        const m = (ctx.traitsOf(state, c, id, today) || { m: 1 }).m;
        if (m >= REACH_FROM.any) return 'any';
        if (m >= REACH_FROM.related && (c.ob || []).some(t => relatedTopics(t).includes(topic))) return 'related';
        return '';
    };

    // --- Paměť chyb (c.pz: klíč otázky téma:položka → den) ---
    const PARTAK_MEMORY_MAX = 60;
    const MEMORY_KEY = /^[a-z]{3,14}:[A-Za-z0-9_.|-]{1,80}$/;
    const keepNewest = (map) => Object.fromEntries(Object.entries(map).sort((a, b) => (a[1] === b[1] ? (a[0] < b[0] ? -1 : 1) : a[1] < b[1] ? 1 : -1)).slice(0, PARTAK_MEMORY_MAX));
    const cleanMemory = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [key, day] of Object.entries(raw)) if (MEMORY_KEY.test(key) && isDay(day)) out[key] = day;
        return keepNewest(out);
    };
    const knows = (c, key) => Boolean(c && c.pz && MEMORY_KEY.test(key) && c.pz[key]);
    // Parťák se spletl (nebo nevěděl): otázku si zapamatuje, příště ji ví jistě
    const rememberMiss = (input, id, key, today) => {
        const c0 = input && input.c && input.c[id];
        if (!c0 || !c0.hatched || !MEMORY_KEY.test(key) || !isDay(today)) return fail(input, 'Tohle si zapamatovat nejde.');
        const state = clone(input);
        const c = state.c[id];
        c.pz = cleanMemory({ ...(c.pz || {}), [key]: today });
        return { state, ok: true };
    };

    // Kdo radí v otázce: parťák (Nest.partnerId), v Karetním duelu hrdina (who = id tvora), jeho Moudrost, jestli je téma jeho obor a jestli si otázku pamatuje.
    // null = parťák není (žádný dospělý parťák ani vylíhnutý tvor doma)
    const advisorInfo = (state, topic, key, today, who = '') => {
        const id = state ? who || ctx.partnerId(state) : '';
        const c = id ? state.c[id] : null;
        if (!c || !c.hatched) return null;
        const m = (ctx.traitsOf(state, c, id, today) || { m: 1 }).m;
        const inObor = (c.ob || []).includes(topic);
        const remembered = knows(c, key);
        return {
            id, name: c.name || SPECIES[c.sp].short, fem: !isMasc(c, state, id), m, inObor, remembered,
            accuracy: remembered ? 1 : partakAccuracy(m, inObor), look: lookOf(c), phase: phaseOf(c)
        };
    };

    // --- Jedna Moudrost: učení v lese přidává jiskry Moudrosti ---
    // Převod: c.mw (počet správných odpovědí při učení v lese, dřív body úrovně moudrosti) zůstává a dává floor(c.mw / 2) jisker Moudrosti.
    // Stará úroveň 10 (54 odpovědí) = 27 jisker = 4 pírka navíc, tedy zhruba plná Moudrost; nic se nebere (dárky za úrovně zůstaly
    // pod svými klíči, peříčka i předměty z nich hráč má).
    const LEARN_PER_SPARK = 2;
    const learnSparks = (c) => Math.floor(((c && c.mw) || 0) / LEARN_PER_SPARK);
    // Učí se v lese (Moudrost dospělého v lese roste učením, i bez role parťáka či strážce)
    const learnGrows = (c) => Boolean(c && c.w === 'forest' && isAdult(c));
    // Přehled učení pro profil sovy v lese: { count (správné odpovědi), m (pírka Moudrosti), prog (šestiny, null = Moudrost neroste),
    // left (odpovědí do dalšího pírka, null), gift ({ at, left, reward } další milník dárku, null = všechny dárky dané), day }
    const learnView = (state, id, today) => {
        const c = state && state.c && state.c[id];
        if (!c || !c.hatched || !isAdult(c)) return null;
        const count = c.mw || 0;
        const m = (ctx.traitsOf(state, c, id, today) || { m: 1 }).m;
        const progress = ctx.traitProgress(state, c, id, today);
        const prog = progress && learnGrows(c) ? progress.m : null;
        const left = prog === null ? null : (ctx.SPARK_COST - prog) * LEARN_PER_SPARK - (count % LEARN_PER_SPARK);
        const XP = ctx.WISDOM_XP;
        const at = XP.findIndex((x, i) => i > 0 && x > count);
        const gift = at > 0 ? { at: XP[at], left: XP[at] - count, reward: ctx.WISDOM_REWARDS[at + 1] || null } : null;
        return { count, m, prog, left, gift, day: c.mwd || '', top: m >= ctx.TRAIT_MAX };
    };

    // --- Nová dovednost: Moudrost 4 (příbuzná témata) a 5 (každé téma), jednou za tvora a úroveň (c.mn) ---
    const settleMoudrostUp = (state, today, events) => {
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched || c.w === 'memory' || phaseOf(c) < 4) continue;
            const m = (ctx.traitsOf(state, c, id, today) || { m: 1 }).m;
            if (m < REACH_FROM.related || m <= (c.mn || 3)) continue;
            c.mn = Math.min(5, m);
            events.push({ kind: 'moudrost-up', id, m: c.mn });
        }
    };
    const upLine = (name, m) => (m >= REACH_FROM.any ? `${name} teď jako parťák poradí v každém tématu!` : `${name} teď jako parťák poradí i v příbuzných tématech!`);
    // Text oznámení: nejvýš dva tvorové jménem, víc jednou větou (po nasazení může jednou přijít víc najednou)
    const moudrostUpText = (state, events) => {
        const list = (events || []).filter(e => e && e.kind === 'moudrost-up' && state.c[e.id]);
        if (!list.length) return '';
        const name = (e) => state.c[e.id].name || SPECIES[state.c[e.id].sp].short;
        if (list.length <= 2) return list.map(e => upLine(name(e), e.m)).join(' ');
        return `${list.length >= 5 ? `${list.length} tvorů` : `${list.length} tvorové`} s velkou Moudrostí teď jako parťáci poradí i mimo svůj obor!`;
    };
    // Věta k Moudrosti, která odemkla dovednost (okno učení v lese, kde se událost settle neukáže)
    const abilityLine = (name, m) => (m >= REACH_FROM.related ? upLine(name, m) : '');

    // Čištění a sloučení polí tvora: pz = paměť chyb parťáka (sjednocení, novější den, nejvýš PARTAK_MEMORY_MAX), mn = oznámená Moudrost
    const cleanPartak = (raw, out) => {
        if (!out.hatched) return;
        const pz = cleanMemory(raw.pz);
        if (Object.keys(pz).length) out.pz = pz;
        if (raw.mn === 4 || raw.mn === 5) out.mn = raw.mn;
    };
    const mergePartak = (x, y, out) => {
        if (!out.hatched) return;
        const pz = { ...((x && x.pz) || {}) };
        for (const [key, day] of Object.entries((y && y.pz) || {})) if (!pz[key] || day > pz[key]) pz[key] = day;
        const clean = cleanMemory(pz);
        if (Object.keys(clean).length) out.pz = clean;
        const mn = Math.max((x && x.mn) || 0, (y && y.mn) || 0);
        if (mn === 4 || mn === 5) out.mn = mn;
    };

    return {
        PARTAK_ACCURACY, PARTAK_OBOR_BONUS, PARTAK_ACCURACY_MAX, ADVICE_TYPES, ADVICE_PLAN, ADVICE_WEIGHTS, ADVICE_CONF, ADVICE_MARK, PHRASES, REACTIONS,
        SUMMON_PLACES, SUMMON_GAP, SUMMON_MAX, TOPIC_FAMILIES, REACH_FROM, PARTAK_MEMORY_MAX, LEARN_PER_SPARK,
        partakAccuracy, adviceText, advise, reactionOf, summonAllowed, summonGap, summonPlan, relatedTopics, hintReach, knows, rememberMiss,
        advisorInfo, learnSparks, learnGrows, learnView, settleMoudrostUp, moudrostUpText, abilityLine, cleanPartak, mergePartak, cleanMemory
    };
});
