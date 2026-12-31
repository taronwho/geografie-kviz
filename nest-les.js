// Hnízdo: Soví les, část logiky nest.js (docs/SOVICKA.md oddíly 14 a 26). Dospělá z hnízda do lesa a zpátky domů,
// vypuštění do divočiny, větve po stránkách a stěhování, dárky sov v lese a úroveň moudrosti dospělých v lese.
// nest.js volá create(ctx) na místě, kde kód dřív byl (pořadí se nemění): ctx dává pomocníky a tabulky nest.js, výstupy jsou
// dál ve veřejném API Nest.* beze změny. Čistá logika bez DOMu a bez sítě; v Node přes require, v prohlížeči se načte před nest.js.
(function (root, factory) {
    const Kraje = typeof module === 'object' && module.exports ? require('./nest-kraje.js') : root.MudrlantNestKraje;
    const create = (ctx) => factory(ctx, Kraje);
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestLes = { create };
})(typeof self !== 'undefined' ? self : this, (ctx, Kraje) => {
    'use strict';
    const {
        bump, clone, eggTier, ensureSeed, fail, GAME_ITEMS, grant, has, homeId, HOMES, inHome, isAdult, isCreatureSp, kindOf, lastCare, MAX_PERCH,
        pickWeighted, placeOf, rand, settle, addAct, addMats, builtNests, cleanDayTopics, cleanFact, cleanLearned, matPick, siteBuilt,
        canPlace, hostDomovy, isDomov, homeDrop, withDrop, isDivineSp
    } = ctx;
    // Dospělá z hnízda do Sovího lesa (hnízdo pak zůstane prázdné) a zpátky do prázdného hnízda (nebo výměnou za dospělou v hnízdě)
    const sendToForest = (input, id, now = Date.now()) => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || !inHome(c) || !isAdult(c)) return fail(input, c && isCreatureSp(c.sp) ? 'Do Sovího lesa může jen dospělý tvor.' : 'Do Sovího lesa může jen dospělá sova.');
        // Božský tvor má svůj domov jen pro sebe, do lesa neodchází (přání uživatele 30. 12. 2026, oddíl 198)
        if (isDivineSp(c.sp)) return fail(input, 'Božský tvor zůstává ve svém domově.');
        c.w = 'forest'; c.at = bump(c.at, now); c.pe = -1; c.peAt = bump(c.peAt, now);
        return { state, ok: true };
    };
    // Z lesa domů: sova do hnízda, Vánoční tvor do Vánočního krmítka, speciální tvor do svého domova (docs/sovicka/72-specialni-domovy.md)
    // a host přednostně do svého získaného domova, jinak do hnízda (id = kdo jde domů; bez id se ptá na hnízdo). S více hnízdy (oddíl 25)
    // do prvního prázdného, jinak do prvního, kde sedí dospělý (vymění se); place = konkrétní místo
    const homeFor = (state, id = '', place = '') => {
        const c = id && state.c[id] ? state.c[id] : null;
        const kind = c ? placeOf(c) : 'nest';
        const list = place ? [place] : kind === 'nest' ? [...(c ? hostDomovy(c.sp) : []), ...builtNests(state)] : [kind];
        const places = list.filter(p => HOMES.includes(p) && (c ? canPlace(state, c, p) : kindOf(p) === kind) && siteBuilt(state, p));
        return places.find(p => !homeId(state, p)) || places.find(p => isAdult(state.c[homeId(state, p)])) || '';
    };
    const canBringHome = (state, id = '', place = '') => Boolean(homeFor(state, id, place));
    // Kdo by odešel do lesa, kdyby šel id domů ('' = místo je prázdné, nebo domů nemůže). Bez place platí jako homeFor: prázdné místo má
    // přednost, takže neprázdná odpověď znamená, že prázdné žádné není (oddíl 105)
    const bringSwap = (state, id, place = '') => { const to = homeFor(state, id, place); return to ? homeId(state, to) || '' : ''; };
    // Proč tvor z lesa domů nemůže ('' = může): všude, kam patří, je vejce nebo mládě. S dospělým se vymění (oddíl 108)
    const bringBlock = (state, id) => {
        const c = state.c[id];
        if (!c || canBringHome(state, id)) return '';
        const kind = placeOf(c);
        const homes = kind === 'nest' ? builtNests(state) : [kind];
        if (homes.length > 1) return 'Počkej, až se některé hnízdo uvolní, nebo v něm někdo dospěje. Teď je všude vejce nebo mládě.';
        const other = state.c[homeId(state, homes[0])];
        const who = other && !other.hatched ? 'vejce' : 'mládě';
        return kind === 'krmitko' ? `Počkej, až se krmítko uvolní, nebo v něm někdo dospěje. Teď je v něm ${who}.`
            : isDomov(kind) ? `Počkej, až se domov uvolní, nebo v něm někdo dospěje. Teď je v něm ${who}.`
                : `Počkej, až se hnízdo uvolní, nebo v něm někdo dospěje. Teď je v něm ${who}.`;
    };
    const bringHome = (input, id, today, now = Date.now(), target = '') => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || c.w !== 'forest') return fail(input, 'Tahle sova v lese není.');
        const place = homeFor(state, id, target);
        if (!place) return fail(input, bringBlock(state, id) || 'Tady už někdo bydlí.');
        const current = homeId(state, place);
        if (current) { state.c[current].w = 'forest'; state.c[current].at = bump(state.c[current].at, now); state.c[current].pe = -1; state.c[current].peAt = bump(state.c[current].peAt, now); }
        c.w = place; c.at = bump(c.at, now); c.adult = c.adult || today; c.pe = -1; c.peAt = bump(c.peAt, now);
        return { state, ok: true, swapped: current, place };
    };
    // Vypuštění do divočiny: dospělá sova z lesa odletí natrvalo (vzpomínka zůstane), na rozloučenou nechá pár peříček
    const RELEASE_FEATHERS = { bezne: 15, vzacne: 30, super: 60 };
    const release = (input, id, today, now = Date.now()) => {
        const state = clone(input);
        const c = state.c[id];
        if (!c || c.w !== 'forest') return fail(input, 'Tahle sova v lese není.');
        const out = grant(state, `divocina|${id}`, today, { f: RELEASE_FEATHERS[eggTier(c)] });
        c.w = 'memory'; c.end = 'wild'; c.endDay = today; c.endCare = lastCare(c); c.at = bump(c.at, now); c.st = '';
        return { state, ok: true, feathers: out ? out.f || 0 : 0 };
    };

    // --- Soví les: dospělé sovy, pohlazení a dárky ---
    const PERCHES = 6;
    // Dospělí venku; kraj = jen ti, kdo v něm bydlí (podle druhu, nest-kraje.js, oddíl 198)
    const krajOf = (sp) => Kraje.krajOf(sp);
    const forest = (state, kraj = '') => Object.keys(state.c).filter(id => state.c[id].w === 'forest' && (!kraj || krajOf(state.c[id].sp) === kraj)).sort((a, b) => (state.c[a].at - state.c[b].at) || (a < b ? -1 : 1));
    // Místa v kraji (v lese větve): { číslo místa: id }. Tvor s vybraným místem (pe ≥ 0) je na něm (o stejné místo z dvou zařízení
    // rozhodne novější stěhování), ostatní v pořadí příchodu na prvním volném, kam se hodí (do vody jen vodní). V lese jsou větve 0–5
    // 1. stránka, 6–11 druhá…
    const forestSlots = (state, kraj = 'les') => Kraje.arrange(state.c, forest(state, kraj), kraj);
    const krajPerPage = (kraj = 'les') => Kraje.perPage(kraj);
    const forestPages = (state, kraj = 'les') => Math.max(1, Math.ceil((Math.max(-1, ...Object.keys(forestSlots(state, kraj)).map(Number)) + 1) / krajPerPage(kraj)));
    // Kde tvor venku je: { kraj, slot, page }, nebo null
    const forestSpot = (state, id) => {
        const c = state.c[id];
        if (!c || c.w !== 'forest') return null;
        const kraj = krajOf(c.sp);
        const slots = forestSlots(state, kraj);
        const slot = Number(Object.keys(slots).find(key => slots[key] === id));
        return { kraj, slot, page: Math.floor(slot / krajPerPage(kraj)) };
    };
    // Kraje, kde někdo bydlí (Soví les vždycky): [{ id, n }]
    const krajList = (state) => Kraje.ORDER.map(id => ({ id, n: forest(state, id).length })).filter(k => k.n || k.id === 'les');
    // Slova o kraji tvora: 'kde' (v Sovím lese), 'kam' (do Sovího lesa), 'z' (ze Sovího lesa), 'name'
    const krajWord = (sp, form = 'kde') => Kraje.KRAJE[krajOf(sp)][form];
    // Přestěhovat sovu na jinou větev (i na jinou stránku); obsazenou větev si sovy vymění. Při prvním stěhování se ostatním sovám
    // jejich větve zapamatují (samočinná změna, čas jen o 1 vyšší: přebije starší stav z účtu, ne stěhování z jiného zařízení), ať se
    // nic samo nepřeskupí, když se nějaká větev uvolní.
    const movePerch = (input, id, slot, now = Date.now()) => {
        const c = input.c[id];
        if (!c || c.w !== 'forest') return fail(input, 'Tahle sova v lese není.');
        if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_PERCH) return fail(input, 'Tahle větev neexistuje.');
        const kraj = krajOf(c.sp);
        if (!Kraje.fits(kraj, slot, c.sp)) return fail(input, 'Sem se tenhle tvor nehodí.');
        const slots = forestSlots(input, kraj);
        const from = Number(Object.keys(slots).find(key => slots[key] === id));
        if (from === slot) return { state: input, ok: true, moved: false, swapped: '' };
        const state = clone(input);
        for (const [key, other] of Object.entries(slots)) if (state.c[other].pe < 0) { state.c[other].pe = Number(key); state.c[other].peAt = bump(state.c[other].peAt); }
        const other = slots[slot] || '';
        state.c[id].pe = slot; state.c[id].peAt = bump(state.c[id].peAt, now);
        if (other) { state.c[other].pe = from; state.c[other].peAt = bump(state.c[other].peAt, now); }
        return { state, ok: true, moved: true, swapped: other };
    };
    const memories = (state) => Object.keys(state.c).filter(id => state.c[id].w === 'memory').sort((a, b) => (state.c[b].endDay > state.c[a].endDay ? 1 : -1));
    const giftReady = (state, id, today) => {
        const c = state.c[id];
        if (!c || c.w !== 'forest' || has(state.g, `dar|${id}|${today}`)) return false;
        // Moudrý obyvatel lesa (oddíl 26, úroveň 5 a 8) nosí dárek častěji
        return rand(state.seed || 'les', `dar|${id}|${today}`) < wisdomGiftChance(c);
    };
    const claimGift = (input, id, today) => {
        if (!giftReady(input, id, today)) return fail(input, 'Dárek dnes není.');
        const state = clone(input);
        const seed = state.seed || 'les';
        const key = `dar|${id}|${today}`;
        const r = rand(seed, `${key}|co`);
        const content = r < 0.7 ? { f: 3 + Math.floor(rand(seed, `${key}|kolik`) * 4) } : { i: { [pickWeighted(GAME_ITEMS.basic, rand(seed, `${key}|predmet`))]: 1 } };
        // Obyvatel lesa přinese i kousek materiálu na stavbu (hlavně vlnu), dokud se staví (oddíl 25)
        addMats(state, content, today, [matPick(seed, key, 'les')], 'les');
        const out = withDrop(grant(state, key, today, content), homeDrop(state, today, 'les'));
        state.c[id].pet = today;
        return { state, ok: true, grant: out };
    };

    // Úroveň moudrosti (docs/SOVICKA.md oddíl 26): dospělý tvor v Sovím lese se dál učí stejnými otázkami jako mládě (oddíl 128)
    // (správná odpověď = naučená věta v c.ln). Každá správná odpověď = 1 bod moudrosti (c.mw), nejvýš jedna za den a tvora
    // (c.mwd = den posledního učení), takže se nedá farmit. Úrovně 1–10 podle WISDOM_XP (rostoucí rozestupy); úroveň 1 má každý
    // dospělý. Při dosažení úrovně 2–10 dá tvor jednou dárek (WISDOM_REWARDS, klíč moud|tvor|úroveň, takže ani po sloučení dvou
    // zařízení nikdy dvakrát) a od úrovně 5 a 8 nosí v lese dárek častěji (giftReady). Sloučení: body i den učení na maximum.
    const WISDOM_XP = [0, 2, 5, 9, 14, 20, 27, 35, 44, 54];
    const WISDOM_MAX = WISDOM_XP.length;
    // Sudé úrovně peříčka, liché předmět z Tržnice (běžný předmět nad stropem se promění v peříčko) a k němu 2 peříčka
    const WISDOM_REWARDS = { 2: { f: 3 }, 3: { f: 2, item: true }, 4: { f: 5 }, 5: { f: 2, item: true }, 6: { f: 8 }, 7: { f: 2, item: true }, 8: { f: 10 }, 9: { f: 2, item: true }, 10: { f: 20, item: true } };
    const WISDOM_GIFT = [[8, 0.35], [5, 0.3]];
    const wisdomLevel = (xp) => { let level = 1; while (level < WISDOM_MAX && xp >= WISDOM_XP[level]) level++; return level; };
    // { xp, level, max, from, next (body na další úroveň, null = nejvyšší), left (kolik ještě), reward (co dá další úroveň) }
    const wisdomOf = (c) => {
        const xp = (c && c.mw) || 0;
        const level = wisdomLevel(xp);
        const max = level >= WISDOM_MAX;
        return { xp, level, max: WISDOM_MAX, top: max, from: WISDOM_XP[level - 1], next: max ? null : WISDOM_XP[level], left: max ? 0 : WISDOM_XP[level] - xp, reward: max ? null : WISDOM_REWARDS[level + 1] || null, day: (c && c.mwd) || '' };
    };
    const wisdomGiftChance = (c) => { const level = wisdomLevel((c && c.mw) || 0); const hit = WISDOM_GIFT.find(([min]) => level >= min); return hit ? hit[1] : 0.25; };
    // Může se dnes učit: dospělý tvor v lese, který se dnes ještě neučil
    const wisdomReady = (state, id, today) => {
        const c = state && state.c[id];
        return Boolean(c) && c.w === 'forest' && isAdult(c) && c.mwd !== today;
    };
    const wisdomContent = (seed, id, level) => {
        const r = WISDOM_REWARDS[level];
        if (!r) return null;
        const content = { f: r.f || 0 };
        if (r.item) content.i = { [pickWeighted(GAME_ITEMS.basic, rand(seed, `moud|${id}|${level}|predmet`))]: 1 };
        return content;
    };
    // Správná odpověď dospělého v lese: +1 bod, věta do c.ln (jako u mláděte), při nové úrovni jednou dárek
    const learnWisdom = (input, id, today, fact, now = Date.now(), topic = '') => {
        const text = cleanFact(fact);
        if (!text) return fail(input, 'Tohle si zapamatovat nejde.');
        const c0 = input.c[id];
        if (!c0 || c0.w !== 'forest' || !isAdult(c0)) return fail(input, 'Učit se v lese může jen dospělý tvor.');
        if (c0.mwd === today) return fail(input, 'Na dnes už hotovo. Další otázka zítra.');
        const state = clone(input);
        const c = state.c[id];
        const before = wisdomLevel(c.mw || 0);
        c.mw = Math.min(ctx.WISDOM_CAP, (c.mw || 0) + 1);
        c.mwd = today;
        c.ln = cleanLearned({ ...(c.ln || {}), [today]: text });
        const lt = { ...(c.lt || {}) };
        if (ctx.TOPIC_IDS.includes(topic)) lt[today] = topic; else delete lt[today];
        c.lt = cleanDayTopics(lt, c.ln);
        if (!Object.keys(c.lt).length) delete c.lt;
        addAct(state, today, 'm', 1);
        const level = wisdomLevel(c.mw);
        let gift = null;
        for (let n = before + 1; n <= level; n++) {
            const content = wisdomContent(ensureSeed(state), id, n);
            const out = content ? grant(state, `moud|${id}|${n}`, today, content) : null;
            if (out) gift = gift ? { f: (gift.f || 0) + (out.f || 0), i: { ...(gift.i || {}), ...(out.i || {}) } } : out;
        }
        return { state: settle(state, today, now).state, ok: true, level, up: level > before, gift };
    };

    return {
        PERCHES, RELEASE_FEATHERS, WISDOM_GIFT, WISDOM_MAX, WISDOM_REWARDS, WISDOM_XP, bringBlock, bringHome, bringSwap, canBringHome, claimGift, forest, forestPages,
        forestSlots, forestSpot, krajList, krajOf, krajPerPage, krajWord, giftReady, homeFor, learnWisdom, memories, movePerch, release, sendToForest, wisdomGiftChance, wisdomLevel, wisdomOf,
        wisdomReady
    };
});
