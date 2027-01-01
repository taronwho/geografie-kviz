// Výběr položek Kvízu dne a Dnešních otázek od FROM (přání hráče 26. 12. 2026, docs/sovicka/127-kviz-dne-zname-veci.md): jen věci z ručního
// seznamu známých (denni-zname.js), v každém tématu dokola bez opakování a nikdy stejná věc v obou hrách pár dní po sobě. Vše určuje jen
// den, téma a data, takže to mají všichni hráči stejně, bez ohledu na zařízení, nastavení a pořadí hraní, a archiv dá i po letech totéž.
// Dřívější dny vybírají daily-quiz.js (pickFor) a quiz-core.js (dailyPick) jako dosud. Bez seznamu (testy s vymyšlenými daty, málo položek)
// vrací null a platí dosavadní výběr. Čistá logika bez DOMu a sítě. Testy: tests/denni-vyber.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = isNode ? factory(require('./quiz-core.js'), require('./denni-zname.js')) : factory(root.MudrlantCore, root.MudrlantDenniZname);
    if (isNode) module.exports = api;
    else root.MudrlantDenniVyber = api;
})(typeof self !== 'undefined' ? self : this, (core, Zname) => {
    'use strict';

    const FROM = '2026-12-28';
    // Kvíz dne: první čtyři otázky z věcí, které zná skoro každý (úroveň 1), zbytek z ostatních známých (úroveň 2)
    const QUIZ_TIERS = [0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
    // Kvíz dne nevezme věc, kterou mají Dnešní otázky téhož tématu nejvýš tolik dní před ním nebo po něm
    const APART = 30;
    // Od tohoto dne vypadnou úplné samozřejmosti (přání hráče 28. 12. 2026: mlha z fotky je „až příliš jednoduchá“, řádky „0:“ seznamu, EASY):
    // nos, banán, vodopád, fotbal. Na věci z řádků „0 jinak:“ (ONLY_KINDS) se hra neptá jménem, ale vynálezcem, stoletím, řádem nebo značkou.
    const EASY_FROM = '2026-12-30';
    // Když má téma v datech míň věcí ze seznamu (testy s vymyšlenými daty), platí dosavadní výběr
    const MIN_ITEMS = 20;
    // Druhy otázek, které jsou i u známých věcí většinou jen tip (podíl správných odpovědí hráčů 22–47 % ze čtyř možností): zůstanou jen
    // u věcí, kde odpověď zná hodně lidí (ruční seznam scripts/denni-otazky.txt, KINDS: autor Krtečka, studio Lvího krále, město olympiády),
    // jinak místo nich otázka na název. Autor obrazu, knihy a písně, režisér, architekt a vynálezce (author, director …) zůstávají vždy.
    const GUESS_KINDS = new Set(['creator', 'studio', 'formula', 'style', 'host', 'founder', 'myth', 'group', 'feast', 'unit', 'origin']);
    // Do kterého řádu patří: jen kde řády zná běžný hráč (šelmy, pěvci, brouci, želvy). Čeledi rostlin a hub a řády ryb jsou jen tip
    const TAXON_CATEGORIES = new Set(['savci', 'ptaci', 'hmyz', 'plazi']);
    // Století jen od 18. (po roce 1700 správně 69 %, dřív 32 %)
    const MIN_CENTURY = 18;
    // Desetiletí (přání hráče 26. 12. 2026): možnosti nejdou po sobě, ale ob jedno (30., 50., 70. a 90. léta), takže stačí znát dobu zhruba.
    // Nejstarší nabízené desetiletí podle kategorie, ať u televizního pořadu není 10. léta. Jiné kategorie (hurikány) se na desetiletí neptají.
    const DECADE_STEP = 20;
    const DECADE_SINCE = { filmy: 1920, animovane: 1920, komiksy: 1920, serialy: 1950, porady: 1950, vecernicky: 1950, elektronika: 1950, software: 1950, rakety: 1940,
        letadla: 1900, auta: 1900, firmy: 1900, vynalezy: 1900 };
    const decadeLabel = (decade) => (decade >= 1910 && decade < 2000 ? `${decade % 100}. léta` : `${decade}. léta`);
    const spacedDecades = (question, item, day) => {
        const correct = (question.choices || []).find(choice => choice.correct);
        const decade = correct ? Number(String(correct.id).replace('desetileti-', '')) : NaN;
        const since = DECADE_SINCE[item.c];
        if (!since || !(decade >= since) || (Zname && Zname.NO_DECADE.has(item.q))) return null;
        const last = Math.floor(Number(day.slice(0, 4)) / 10) * 10;
        const starts = [3, 2, 1, 0].map(back => decade - back * DECADE_STEP).filter(start => start >= since && start + 3 * DECADE_STEP <= last);
        if (!starts.length) return null;
        // Vlastní semínko: losování otázky (rng) zůstane stejné jako u ostatních druhů
        const start = starts[Math.floor(core.createSeededRandom(`desetileti|${item.q}|${day}`)() * starts.length)];
        return { ...question, choices: [0, 1, 2, 3].map(index => start + index * DECADE_STEP).map(other => (other === decade ? correct : { id: `desetileti-${other}`, label: decadeLabel(other), correct: false })) };
    };
    // Otázka tak, jak ji od FROM smí dostat hráč, nebo null (= zeptat se na název)
    const adjust = (question, item, day) => {
        if (!question) return null;
        if (question.type === 'decade') return spacedDecades(question, item, day);
        if (GUESS_KINDS.has(question.type)) return Zname && Zname.KINDS[question.type] && Zname.KINDS[question.type].has(item.q) ? question : null;
        if (question.type === 'taxon') return TAXON_CATEGORIES.has(item.c) ? question : null;
        const correct = question.type === 'century' ? (question.choices || []).find(choice => choice.correct) : null;
        return correct && !(Number(String(correct.id).replace('stoleti-', '')) >= MIN_CENTURY) ? null : question;
    };
    // Časové souvislosti jen se vztahy, které jde odhadnout z doby, kdy lidé žili (time-questions.js plan, types)
    const TIME_TYPES = ['meet', 'nomeet', 'born', 'order'];

    const applies = (day) => typeof day === 'string' && day >= FROM;
    const addDay = (day, count) => new Date(Date.parse(`${day}T00:00:00Z`) + count * 86400000).toISOString().slice(0, 10);
    const levelOf = (topic, q) => {
        const lists = Zname && Zname.KNOWN[topic];
        return !lists ? 0 : lists[1].has(q) ? 1 : lists[2].has(q) ? 2 : 0;
    };
    const hasIn = (lists, topic, q) => Boolean(lists && lists[topic] && lists[topic].has(q));
    // Známé položky tématu, na které se dá ptát
    const knownItems = (topic, items) => (items || []).filter(item => item && item.q && !item.nq && levelOf(topic, item.q) > 0);

    // Pravidla sestavení otázky dne (quiz-core.js composeRound daily): od FROM druhy otázek podle adjust, dřív a v jiných hrách nic
    const rules = (day) => (applies(day) ? { adjust: (question, item) => adjust(question, item, day) } : null);
    // Zvláštní druh otázky tématu, jak ho losuje samo téma (ve kterém státě, kdo je autor); od FROM podle adjust (null = otázka na název)
    const specialQuestion = (item, ctx, rng, day = '') => {
        const special = ctx.topic.specialQuestion ? ctx.topic.specialQuestion(item, ctx, rng) : null;
        if (!applies(day)) return special;
        const allowed = adjust(special, item, day);
        if (allowed || !ctx.topic.specialQuestion || !(day >= EASY_FROM && hasIn(Zname && Zname.ONLY_KINDS, ctx.topic.id, item.q))) return allowed;
        // Téma druh otázky losuje: zkouší se další hody s vlastním semínkem, takže losování otázky (rng) zůstane stejné
        for (let turn = 0; turn < 24; turn++) {
            const other = adjust(ctx.topic.specialQuestion(item, ctx, core.createSeededRandom(`jinak|${item.q}|${day}|${turn}`)), item, day);
            if (other) return other;
        }
        return null;
    };

    // --- Střídání bez opakování ---
    // Seznam má v každém kole pevné pořadí, ve kterém se kategorie rovnoměrně prolínají (velká je častěji, malá se nevrací dokola). Bere se
    // první nejméně použitá položka; věc, která se teď nehodí (banned: druhá hra ji má v blízkých dnech), počká na příště. Nové kolo má
    // jiné pořadí a nezačne tím, co bylo naposledy.
    const orderOf = (list, seed) => {
        const byCategory = new Map();
        list.forEach(item => { if (!byCategory.has(item.c)) byCategory.set(item.c, []); byCategory.get(item.c).push({ q: String(item.q), hash: core.hashText(`${seed}|${item.q}`) }); });
        const position = new Map();
        for (const [category, rows] of byCategory) {
            const shift = core.createSeededRandom(`${seed}|${category}`)();
            rows.sort((a, b) => a.hash - b.hash || (a.q < b.q ? -1 : 1)).forEach((row, index) => position.set(row.q, (index + shift) / rows.length));
        }
        return [...list].sort((a, b) => position.get(String(a.q)) - position.get(String(b.q)) || (String(a.q) < String(b.q) ? -1 : 1));
    };
    // Nejkratší odstup téže věci je tři čtvrtiny kola (geologie 150 dní, historie 519)
    const RECENT = 0.75;
    const rotation = (prefix) => {
        const lists = new Map();
        return (name, list, banned) => {
            if (!lists.has(name)) lists.set(name, { rounds: new Map(), used: new Map(), recent: [] });
            const state = lists.get(name);
            // Pořadí patří k seznamu: když se od EASY_FROM zkrátí, začne nové, ale co už bylo (used, recent), platí dál
            if (!state.rounds.has(list)) state.rounds.set(list, []);
            const rounds = state.rounds.get(list);
            const roundOf = (round) => rounds[round] || (rounds[round] = orderOf(list, `${prefix}${name}|${round}`));
            const usedBy = (item) => state.used.get(item.q) || 0;
            const least = list.reduce((low, item) => Math.min(low, usedBy(item)), Infinity);
            const late = new Set(state.recent);
            const fits = (item) => !banned.has(item.q) && !late.has(item.q);
            const item = roundOf(least).find(entry => usedBy(entry) === least && fits(entry)) || roundOf(least + 1).find(fits) || roundOf(least).find(entry => usedBy(entry) === least);
            state.used.set(item.q, usedBy(item) + 1);
            state.recent = [...state.recent, item.q].slice(-Math.floor(list.length * RECENT));
            return item;
        };
    };

    // --- Rozvrhy: den → položka, počítají se od FROM a jen se prodlužují ---
    const NOTHING = new Set();
    const cache = new WeakMap();
    const memo = (items, key, make) => {
        if (!cache.has(items)) cache.set(items, new Map());
        const found = cache.get(items);
        if (!found.has(key)) found.set(key, make());
        return found.get(key);
    };
    // Dny před EASY_FROM se počítají vždy s celým seznamem (i to, co druhá hra ukáže až po něm), aby se už rozehrané dny nezměnily
    const fromEasy = (day) => day >= EASY_FROM;
    const poolsOf = (topic, items, day = FROM) => memo(items, `pools|${topic}|${fromEasy(day)}`, () => {
        const known = knownItems(topic, items).filter(item => !(fromEasy(day) && hasIn(Zname && Zname.EASY, topic, item.q)));
        const first = known.filter(item => levelOf(topic, item.q) === 1);
        const rest = known.filter(item => levelOf(topic, item.q) === 2);
        return known.length < MIN_ITEMS ? null : { known, tiers: [first.length ? first : known, rest.length ? rest : known] };
    });
    const poolsOn = (topic, items, day, easy) => (easy ? poolsOf(topic, items, day) : poolsOf(topic, items));
    // Dnešní otázky tématu: Map den → položka až do dne until; easy = od EASY_FROM bez samozřejmostí
    const dailySchedule = (topic, items, until, easy) => {
        if (!poolsOf(topic, items) || !poolsOn(topic, items, until, easy)) return null;
        const chain = memo(items, `dnes|${topic}|${easy}`, () => ({ days: new Map(), last: addDay(FROM, -1), take: rotation(`denni|dnes|${topic}|`) }));
        while (chain.last < until) {
            const day = chain.last = addDay(chain.last, 1);
            chain.days.set(day, chain.take('vse', poolsOn(topic, items, day, easy).known, NOTHING));
        }
        return chain.days;
    };
    // Dnešní otázka tématu v daný den (null = dosavadní výběr)
    const dailyPick = (topic, day, items) => {
        const days = applies(day) ? dailySchedule(topic, items, day, fromEasy(day)) : null;
        return days ? days.get(day) || null : null;
    };
    // Kvíz dne: Map den → položky tématu (tierOf(den) = obtížnosti pozic, na kterých téma ten den je)
    const quizSchedule = (topic, { items }, tierOf, key, until, easy = fromEasy(until)) => {
        if (!poolsOf(topic, items) || !poolsOn(topic, items, until, easy)) return null;
        const chain = memo(items, `kviz|${topic}|${easy}|${key}`, () => ({ days: new Map(), last: addDay(FROM, -1), take: rotation(`denni|kviz|${topic}|`) }));
        while (chain.last < until) {
            const day = chain.last = addDay(chain.last, 1);
            const tiers = tierOf(day);
            if (!tiers.length) continue;
            const pools = poolsOn(topic, items, day, easy);
            const daily = dailySchedule(topic, items, addDay(day, APART), easy && fromEasy(day));
            const banned = new Set();
            for (let shift = -APART; shift <= APART; shift++) { const item = daily.get(addDay(day, shift)); if (item) banned.add(item.q); }
            chain.days.set(day, tiers.map(tier => {
                const item = chain.take(String(tier), pools.tiers[tier] || pools.known, banned);
                banned.add(item.q);
                return item;
            }));
        }
        return chain.days;
    };
    // Položky tématu v Kvízu dne kolem dne (radius dní před a po, Dnešní otázky apart dní): zaručená mapa, Seřaď a Víkendový kvíz je nevezmou
    const quizAround = (topic, day, data, tierOf, key, radius, apart = APART) => {
        const out = new Set();
        const days = applies(day) ? quizSchedule(topic, data, tierOf, key, addDay(day, radius), fromEasy(day)) : null;
        const daily = days ? dailySchedule(topic, data.items, addDay(day, apart), fromEasy(day)) : null;
        if (!days) return out;
        for (let shift = -radius; shift <= radius; shift++) (days.get(addDay(day, shift)) || []).forEach(item => out.add(item.q));
        for (let shift = -apart; shift <= apart; shift++) { const item = daily.get(addDay(day, shift)); if (item) out.add(item.q); }
        return out;
    };
    // Pořadí položek pro n-tou zaručenou mapu nebo Seřaď tématu (daily-quiz-druhy.js): začíná se vždy o krok dál (když se první nehodí, je po
    // ruce další) a dokola se projdou všechny, teprve pak přijde nové pořadí. Do EASY_FROM je krok 3, potom skoro dvě pětiny seznamu: po
    // několika zakázaných věcech za sebou by se jinak stejná věc vrátila hned v příští otázce (růženín třikrát za 16 dní).
    const STEP = 3;
    const divisor = (a, b) => (b ? divisor(b, a % b) : a);
    const nthOrder = (name, list, n, day = FROM) => {
        if (!list.length) return [];
        const size = list.length;
        const order = orderOf(list, `denni|druhy|${name}|${Math.floor(n / size)}`);
        let step = Math.max(1, Math.round(size * 0.382));
        while (divisor(size, step) > 1) step += 1;
        const start = fromEasy(day) ? (n * step) % size : (n * STEP + (size % STEP ? 0 : Math.floor((n % size) * STEP / size))) % size;
        return [...order.slice(start), ...order.slice(0, start)];
    };
    // Obtížnost známých položek pro náhradní výběr (daily-quiz-druhy.js): Map Q-id → 0 (zná skoro každý) nebo 1; null = dosavadní třetiny
    const tiersOf = (topic, items) => (poolsOf(topic, items) ? memo(items, `tiers|${topic}`, () => new Map(knownItems(topic, items).map(item => [item.q, levelOf(topic, item.q) - 1]))) : null);

    return { FROM, EASY_FROM, QUIZ_TIERS, APART, MIN_ITEMS, GUESS_KINDS, DECADE_STEP, TIME_TYPES, applies, levelOf, knownItems, rules, adjust, specialQuestion, dailyPick, quizSchedule, quizAround, nthOrder, tiersOf };
});
