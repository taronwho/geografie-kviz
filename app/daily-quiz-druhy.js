// Ukaž na mapě a Seřaď v Kvízu dne (přání hráče 24. 12. 2026, docs/sovicka/106-kviz-dne-mapa-a-serad.md): od FROM je v každých třech dnech
// po sobě aspoň jedna otázka Ukaž na mapě a aspoň jedna Seřaď. Které dny a na které pozici kvízu, určuje jen semínko dne, takže to mají
// všichni hráči stejně bez ohledu na zařízení, přihlášení a pořadí hraní, a archiv dá i po letech stejnou otázku. Dřívější dny se nemění.
// Témata, jejich pořadí a obtížnost pozic zůstávají z daily-quiz.js (slotsFor); mění se jen druh otázky a položka, když se základní
// položka na mapu nebo do řazení nehodí. Odhadni číslo v Kvízu dne není.
// Čistá logika bez DOMu a sítě, data témat a mapy podá app.js (quizSpecial). Testy: tests/daily-quiz-druhy.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = isNode ? factory(require('./daily-quiz.js'), require('./time-questions.js'), require('./question-map.js'), require('./numeric-questions.js'), require('./quiz-core.js'), require('./denni-vyber.js'))
        : factory(root.MudrlantDailyQuiz, root.MudrlantTime, root.MudrlantMapQuestion, root.MudrlantNumeric, root.MudrlantCore, root.MudrlantDenniVyber);
    if (isNode) module.exports = api;
    else root.MudrlantDailyQuizDruhy = api;
})(typeof self !== 'undefined' ? self : this, (Q, TimeQ, MapQuestion, Numeric, core, Vyber) => {
    'use strict';

    const FROM = '2026-12-26';
    // Rozestup dvou dnů se stejným druhem: losuje se z těchto mezer (průměr 2,3 dne, nejvýš 3). Mapa a Seřaď mají každá svůj los
    const GAPS = [1, 2, 2, 3, 3, 3];
    const MAX_GAP = 3;
    // Map nejvýš za den: zaručená a k ní nejvýš jedna z náhodného losu (MapQuestion.multiplayerDue, asi desetina vhodných otázek)
    const MAX_MAPS = 2;
    // Náhradní položka není nic, co má téma v Kvízu dne v tolika dnech před ním a po něm (od denni-vyber.js FROM)
    const NEAR_DAYS = 45;
    // Jídlo se neřadí: jediná vlastnost s čísly je tam rok narození kuchařů (28 lidí)
    const NO_ORDER = new Set(['jidlo']);
    const TOPICS = {
        map: new Set(MapQuestion ? MapQuestion.MAP_TOPICS : []),
        order: new Set(Numeric ? Numeric.SPECS.filter(spec => spec.order && !NO_ORDER.has(spec.topic)).map(spec => spec.topic) : [])
    };
    // Testy bez map (MUDRLANT_MAP_SHARE = 0) a bez číselných otázek (MUDRLANT_NUMERIC_RATE = 0) je nemají ani tady
    const switchedOn = (kind) => (kind === 'map' ? Boolean(MapQuestion) && MapQuestion.multiplayerShare > 0 : Boolean(Numeric) && Numeric.rate > 0);
    const applies = (day) => Q.isDay(day) && day >= FROM;
    const draw = (day, kind, what) => Q.hash32(`${Q.seedFor(day)}:druhy:${kind}:${what}`);

    // --- Rozvrh: dny a pozice (jen ze semínka dne a témat, bez dat) ---

    // Pozice dne, kam druh může: téma ho umí, nejsou tam Časové souvislosti ani druhý druh. První otázka jen v nouzi (otevírá kvíz a mapa
    // si k ní nejdřív stahuje podklady)
    const openSlots = (kind, day, groups, taken = -1) => {
        const slots = Q.slotsFor(day, groups);
        const time = TimeQ ? TimeQ.quizSlots(day, slots.map(slot => slot.topic)) : [];
        const open = slots.filter(({ slot, topic }) => TOPICS[kind].has(topic) && !time.includes(slot) && slot !== taken).map(({ slot }) => slot);
        const later = open.filter(slot => slot > 0);
        return later.length ? later : open;
    };
    const placeOf = (kind, day, open) => (open.length ? open[draw(day, kind, 'pozice') % open.length] : -1);
    // Místo mapy v den, který na ni vyšel (Seřaď se jí vyhne)
    const mapSlot = (day, groups) => (schedule('map', groups, day).has(day) ? placeOf('map', day, openSlots('map', day, groups)) : -1);
    const fits = (kind, day, groups) => openSlots(kind, day, groups, kind === 'order' ? mapSlot(day, groups) : -1).length > 0;
    // Další den s druhem po dni last: vylosovaná mezera, a když ten den nejde, jiný ze stejných tří dnů (od nejpozdějšího), takže záruka
    // platí dál. Kdyby nešel žádný z nich (při dnešních tématech se nestává, hlídá test), první další den, který jde.
    const nextDay = (kind, last, groups) => {
        const drawn = GAPS[draw(last, kind, 'mezera') % GAPS.length];
        const gaps = [drawn, ...[3, 2, 1].filter(gap => gap !== drawn), ...Array.from({ length: 27 }, (_, index) => MAX_GAP + 1 + index)];
        return Q.addDays(last, gaps.find(gap => fits(kind, Q.addDays(last, gap), groups)) || MAX_GAP);
    };
    // Dny s druhem od FROM do dne until (včetně): řetěz mezer od začátku platnosti, počítá se jednou a jen se prodlužuje
    const schedules = new Map();
    const schedule = (kind, groups, until) => {
        const key = `${kind}|${JSON.stringify(groups)}`;
        if (!schedules.has(key)) schedules.set(key, { days: new Set(), last: Q.addDays(FROM, -1) });
        const chain = schedules.get(key);
        while (chain.last < until) { chain.last = nextDay(kind, chain.last, groups); chain.days.add(chain.last); }
        return chain.days;
    };
    // Pozice dne: { map, order } = pozice zaručené otázky (-1 = dnes není), chance = kde může být ještě mapa z náhodného losu
    const slotsOf = (day, groups) => {
        const none = { map: -1, order: -1, chance: [] };
        if (!applies(day)) return none;
        const map = mapSlot(day, groups);
        const order = schedule('order', groups, day).has(day) ? placeOf('order', day, openSlots('order', day, groups, map)) : -1;
        const slots = Q.slotsFor(day, groups);
        const time = TimeQ ? TimeQ.quizSlots(day, slots.map(slot => slot.topic)) : [];
        const chance = !MapQuestion ? [] : slots.filter(({ slot, topic }) => TOPICS.map.has(topic) && slot !== map && slot !== order && !time.includes(slot)
            && MapQuestion.multiplayerDue(Q.questionSeed(day, slot))).map(({ slot }) => slot).slice(0, MAX_MAPS - (map >= 0 ? 1 : 0));
        return { map, order, chance };
    };
    // Druh otázky na pozici: 'map', 'order', nebo '' (obyčejná, Časové souvislosti)
    const kindAt = (day, groups, index) => {
        const { map, order } = slotsOf(day, groups);
        const kind = index < 0 ? '' : index === map ? 'map' : index === order ? 'order' : '';
        return kind && switchedOn(kind) ? kind : '';
    };
    // Smí být obyčejná otázka na pozici z náhodného losu na mapě? Od FROM s denním stropem, dřív jen podle semínka otázky jako dosud
    const mapChance = (day, groups, index) => Boolean(MapQuestion)
        && (applies(day) ? slotsOf(day, groups).chance.includes(index) : MapQuestion.multiplayerDue(Q.questionSeed(day, index)));

    // --- Položka (s daty tématu, u mapy i s mapovými daty) ---

    const dataOf = (ctx) => ({ items: ctx.items, categories: (ctx.topic.categories || []).map(category => category.key) });
    const slotOfTopic = (day, topic, groups) => Q.slotsFor(day, groups).find(slot => slot.topic === topic) || null;
    // Základní položka tématu v daný den (daily-quiz.js planDay), null = téma ten den v kvízu není
    const basePick = (day, topic, groups, ctx) => {
        const slot = slotOfTopic(day, topic, groups);
        const data = dataOf(ctx);
        const item = slot ? Q.pickOn(day, slot, groups, data, () => Q.previousPicks(day, topic, groups, data, Q.CHAIN_DEPTH)) : null;
        return item ? item.q : null;
    };
    // Potřebuje výběr mapová data? Mapa vždy, Seřaď jen když mělo totéž téma včera mapu (její položka se nesmí vrátit)
    const needsMap = (day, index, groups) => {
        const kind = kindAt(day, groups, index);
        if (kind !== 'order') return kind === 'map';
        const { topic } = Q.slotsFor(day, groups)[index];
        const before = slotOfTopic(Q.addDays(day, -1), topic, groups);
        return Boolean(before) && needsMap(Q.addDays(day, -1), before.slot, groups);
    };
    // Obtížnosti od nejbližší pozici (stejně daleko: dřív snadnější)
    const nearest = (tier) => [0, 1, 2].sort((a, b) => Math.abs(a - tier) - Math.abs(b - tier) || a - b);
    // Kolikátá zaručená otázka druhu u tématu to od denni-vyber.js FROM je (0, 1, 2…); tier = jen na pozicích té obtížnosti, null = na všech
    const counts = new Map();
    const nthOf = (day, kind, topic, tier, groups) => {
        const key = `${kind}|${topic}|${tier}|${JSON.stringify(groups)}|${day}`;
        if (!counts.has(key)) {
            let n = -1;
            for (let other = Vyber.FROM; other <= day; other = Q.addDays(other, 1)) {
                if (!schedule(kind, groups, other).has(other)) continue;
                const slot = Q.slotsFor(other, groups)[slotsOf(other, groups)[kind]];
                if (slot && slot.topic === topic && (tier === null || slot.tier === tier)) n += 1;
            }
            counts.set(key, Math.max(0, n));
        }
        return counts.get(key);
    };
    // Náhradní známé položky od denni-vyber.js FROM: ze seznamu známých věcí, dokola bez opakování. Na snadnější pozici ty, které zná skoro
    // každý, na ostatních zbytek; když by těch nejznámějších bylo málo (vlajky regionů), střídají se všechny společně
    const MIN_EASY = 30;
    const rotated = (day, kind, topic, tier, groups, ctx, suits) => {
        const levels = Q.levelsOn(day, topic, ctx.items);
        const usable = ctx.items.filter(item => levels.has(item.q) && suits(item));
        const pools = [0, 1].map(level => usable.filter(item => levels.get(item.q) === level));
        if (pools.some(pool => pool.length < MIN_EASY)) return Vyber.nthOrder(`${kind}|${topic}`, usable, nthOf(day, kind, topic, null, groups), day);
        const own = tier === 0 ? 0 : 1;
        return [...Vyber.nthOrder(`${kind}|${topic}|${own}`, pools[own], nthOf(day, kind, topic, tier, groups), day), ...pools[1 - own]];
    };
    // Náhradní známé položky tématu, které druh umí: nejdřív obtížnost pozice, v ní vylosovaná kategorie, v ní nejmenší otisk (jako pickFor)
    const ranked = (day, kind, topic, tier, ctx, suits) => {
        const tiers = Q.levelsOn(day, topic, ctx.items);
        const usable = ctx.items.filter(item => tiers.has(item.q) && suits(item));
        const order = dataOf(ctx).categories;
        const rng = Q.seededRandom(`${Q.seedFor(day)}:druhy:${kind}:${topic}:kategorie`);
        return nearest(tier).flatMap(level => {
            const pool = usable.filter(item => tiers.get(item.q) === level);
            if (!pool.length) return [];
            const present = [...new Set(pool.map(item => item.c))];
            const category = Q.weightedCategory([...order.filter(key => present.includes(key)), ...present.filter(key => !order.includes(key))], pool, rng);
            return pool.map(item => ({ item, other: item.c === category ? 0 : 1, value: Q.hash32(`${Q.seedFor(day)}|druhy|${topic}|${item.q}`) }))
                .sort((a, b) => a.other - b.other || a.value - b.value || (String(a.item.q) < String(b.item.q) ? -1 : 1)).map(entry => entry.item);
        });
    };
    const orderSpecs = (topic) => Numeric.specsFor(topic).filter(spec => spec.order);
    const canOrder = (topic, item) => orderSpecs(topic).some(spec => Numeric.isEligible(spec, item));
    // Seřaď s položkou anchor mezi čtyřmi: ostatní tři ze známých, u snadnějších pozic přednostně ne ty nejtěžší
    const orderRound = (day, slot, anchor, ctx, banned) => {
        const tiers = Q.levelsOn(day, slot.topic, ctx.items);
        const known = ctx.items.filter(item => tiers.has(item.q) && (item === anchor || !banned.has(item.q)));
        for (const pool of [known.filter(item => item === anchor || tiers.get(item.q) <= Math.max(1, slot.tier)), known]) {
            const planned = Numeric.plan({ topic: ctx.topic, item: anchor, pool, rng: core.createSeededRandom(`${Q.questionSeed(day, slot.slot)}:cisla`), force: 'order' });
            const round = planned && planned.ids.includes(anchor.q) ? Numeric.buildRound(planned, ctx) : null;
            if (round) return { ...round, id: anchor.q, title: anchor.t || anchor.n };
        }
        return null;
    };
    // Co téma ukázalo v daný den navíc proti základnímu plánu (zaručená mapa nebo čtyři položky Seřaď)
    const shownIds = (day, topic, groups, ctx, mapData) => {
        const slot = applies(day) ? slotOfTopic(day, topic, groups) : null;
        const found = slot ? pick(day, slot.slot, groups, { ctx, mapData, base: basePick(day, topic, groups, ctx) }) : null;
        return found ? found.ids : [];
    };
    // Otázka zaručené pozice: { kind, q, ids, round } (round = hotová otázka Seřaď, u mapy null), nebo null (obyčejná otázka).
    // base = položka základního plánu dne, saved = už ukázaná položka rozehraného pokusu, used = položky dřívějších otázek dne.
    // Základní položka zůstane, když ji druh umí; jinak ji nahradí jiná ze stejného tématu. Nic, co má téma v základním plánu včera, dnes
    // nebo zítra, ani co ukázalo včera, se nevrátí.
    const pick = (day, index, groups, { ctx, mapData = null, base = null, saved = null, used = [] }) => {
        const kind = kindAt(day, groups, index);
        const slot = Q.slotsFor(day, groups)[index];
        if (!kind || !ctx || !slot || (kind === 'map' && !mapData)) return null;
        const { topic } = slot;
        const banned = new Set([...used, base, basePick(Q.addDays(day, 1), topic, groups, ctx), ...Q.previousPicks(day, topic, groups, dataOf(ctx), Q.CHAIN_DEPTH),
            ...shownIds(Q.addDays(day, -1), topic, groups, ctx, mapData), ...Q.around(day, topic, groups, dataOf(ctx), NEAR_DAYS)].filter(Boolean));
        const suits = kind === 'map' ? (item) => Boolean(MapQuestion.candidate(item, ctx, mapData)) : (item) => canOrder(topic, item);
        const kept = [saved, base].map(q => (q ? ctx.byId.get(q) : null)).filter(item => item && (item.k === 1 || (Vyber && Vyber.applies(day) && Vyber.levelOf(topic, item.q))) && !item.nq && suits(item));
        const others = Vyber && Vyber.applies(day) && Vyber.tiersOf(topic, ctx.items)
            ? rotated(day, kind, topic, slot.tier, groups, ctx, suits).filter(item => !banned.has(item.q)) : ranked(day, kind, topic, slot.tier, ctx, entry => !banned.has(entry.q) && suits(entry));
        for (const item of [...kept, ...others]) {
            if (kind === 'map') { if (MapQuestion.buildQuestion(item, ctx, mapData)) return { kind, q: item.q, ids: [item.q], round: null }; continue; }
            const round = orderRound(day, slot, item, ctx, banned);
            if (round) return { kind, q: item.q, ids: round.numeric.items.map(row => row.id), round };
        }
        return null;
    };

    return { FROM, GAPS, MAX_GAP, MAX_MAPS, TOPICS, applies, slotsOf, kindAt, mapChance, needsMap, pick };
});
