// Hnízdo: odměny za Karetní duel (docs/sovicka/114-odmeny-za-duel.md), část logiky nest.js. Výhra a remíza dají peříčka podle pořadí
// v ten den a síly soupeře a k tomu kus materiálu na stavbu, dohraná prohra pár peříček. Za výhry v týdnu, měsíci a čtvrtletí jsou milníky.
// - Každá hra má vlastní klíč <den>|duel|<čas>-<výsledek><síla>-<číslo hry>. Pořadí v něm není: peříčka podle pořadí spočítá rankDuel
//   ze všech her dne, takže dva telefony, které hrály každý zvlášť, dají po sloučení přesně to, co jeden, a nic nad denní strop.
// - Stejná hra (hra proti člověku na dvou telefonech) má stejné číslo a platí jednou, i když ji každý zapsal v jiný den.
// - Výhry pro milníky drží state.dv (den → čísla nejvýš 5 her), protože denní odměny se po čase sečtou do base (nest-odmeny.js).
// - Milník dá i usazení (settle): výhry ze dvou telefonů se můžou sečíst až sloučením. Klíč má období, takže každý přijde jednou.
// nest.js volá create(ctx) hned za vejci za sérii; výstupy jsou v API Nest.*. Čistá logika bez DOMu.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestDuelOdmeny = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        addDays, addMats, addPack, addRare, addSuperEgg, AUTO_AT, BASIC, building, clone, dayNum, ensureSeed, grant, has, hash, hasPack, inBase, isDay, isObject,
        matPick, minDay, pickWeighted, rand, started, STREAK_RARE_SUPER, superHome, homeDrop, homeNext, joinCounts
    } = ctx;
    // Kolikátá výhra v ten den kolik peříček dá, podle síly soupeře (level v duel-katalog.js). Člověk platí jako těžký soupeř
    const DUEL_FEATHERS = { easy: [8, 6, 5, 3, 2], medium: [16, 13, 10, 6, 3], hard: [24, 19, 14, 10, 5] };
    const LEVELS = Object.keys(DUEL_FEATHERS);
    const DUEL_DAY = DUEL_FEATHERS.hard.length; // kolik her s odměnou je za den (výhry a remízy dohromady)
    const DUEL_LOSS = { feathers: 3, max: 2 }; // dohraná prohra: peříčka a kolik takových za den. Místo výhře nebere
    const DUEL_FIRST = { mats: 1, items: 2 }; // první výhra dne navíc: materiál a běžné věci
    const DUEL_MATS = DUEL_DAY + DUEL_FIRST.mats; // denní strop materiálu z duelu, zvlášť od ostatních her (MAT_SOURCE_CAP.duel)
    // Milníky za výhry v období. pre = předložka v „4 ze 7“
    const DUEL_GOALS = [
        { id: 'posilovac', per: 'tyden', need: 3, pre: 'ze' },
        { id: 'balicek', per: 'tyden', need: 7, pre: 'ze' },
        { id: 'vejce', per: 'mesic', need: 20, pre: 'z' },
        { id: 'velky', per: 'ctvrtleti', need: 75, pre: 'ze' }
    ];
    const BOOSTERS = ['zlaty-pamlsek', 'vitaminy', 'teply-kamen'];
    const KINDS = { win: 'v', draw: 'r', loss: 'p' };
    const KEY = /^(\d{4}-\d{2}-\d{2})\|duel\|([0-9a-z]{4})-([vrp])([123])-([0-9a-z]{1,7})$/;
    const DAYS_MAX = 400;

    // --- Období ---
    const monday = (day) => addDays(day, -((dayNum(day) + 3) % 7));
    const quarterOf = (day) => `${day.slice(0, 4)}-q${Math.ceil(Number(day.slice(5, 7)) / 3)}`;
    const periodOf = { tyden: monday, mesic: (day) => day.slice(0, 7), ctvrtleti: quarterOf };
    // První den předchozího čtvrtletí: starší výhry už žádný milník nečeká
    const keepFrom = (day) => { const m = Number(day.slice(0, 4)) * 12 + Math.floor((Number(day.slice(5, 7)) - 1) / 3) * 3 - 3; return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}-01`; };

    // --- Hry dne ---
    const parseKey = (key) => { const m = KEY.exec(key); return m ? { key, day: m[1], at: m[2], kind: m[3], level: LEVELS[m[4] - 1], id: m[5] } : null; };
    const gamesOf = (state, day = '') => Object.keys(state.g).filter(key => !day || key.startsWith(`${day}|duel|`)).map(parseKey).filter(Boolean)
        .sort((a, b) => (a.key < b.key ? -1 : 1));
    const firstKey = (day) => `${day}|duel|prvni`;
    // Číslo hry (semínko hry proti botovi, číslo hry ze serveru) zkrácené do klíče
    const gameId = (id) => hash(`duel|${id}`).toString(36);
    // Čas v pražském dni v sekundách, čtyři znaky. Počítá se od půlnoci UTC dne hry, ať se v něm pořadí her nikdy neotočí
    const timeIn = (day, at) => Math.max(0, Math.min(107999, Math.floor((at - dayNum(day) * 86400000) / 1000) + 7200)).toString(36).padStart(4, '0');
    const count = (i) => Object.values(i || {}).reduce((sum, n) => sum + n, 0);
    const feathersFor = (level, place, kind = 'v') => { const f = DUEL_FEATHERS[level][place - 1] || 0; return kind === 'r' ? Math.ceil(f / 2) : f; };
    // Peříčka podle pořadí ve dni, hry nad denní počet pryč a každá hra jen jednou (nejdřívější). Výsledek závisí jen na tom, které hry
    // ve stavu jsou, ne na pořadí sloučení
    const rankDuel = (state) => {
        const seen = new Set();
        const days = new Map();
        for (const game of gamesOf(state)) {
            const day = days.get(game.day) || { places: 0, losses: 0 };
            days.set(game.day, day);
            const g = state.g[game.key];
            const over = seen.has(game.id) || (game.kind === 'p' ? day.losses >= DUEL_LOSS.max : day.places >= DUEL_DAY);
            seen.add(game.id);
            if (over) { delete state.g[game.key]; continue; }
            if (game.kind === 'p') { day.losses += 1; g.f = DUEL_LOSS.feathers; continue; }
            day.places += 1;
            // (věc, která se nevešla do plné zásoby, je peříčko navíc, viz grant v nest.js)
            g.f = feathersFor(game.level, day.places, game.kind) + 1 - Math.min(1, count(g.i));
        }
    };

    // --- Výhry pro milníky (state.dv) ---
    const cleanWins = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const day of Object.keys(raw).filter(isDay).sort().slice(-DAYS_MAX)) {
            const list = Array.isArray(raw[day]) ? [...new Set(raw[day].filter(id => typeof id === 'string' && /^[0-9a-z]{1,7}$/.test(id)))].sort().slice(0, DUEL_DAY) : [];
            if (list.length) out[day] = list;
        }
        return out;
    };
    const setWins = (state, wins) => { const next = cleanWins(wins); if (Object.keys(next).length) state.dv = next; else delete state.dv; };
    // Sjednocení výher víc stran, stejná hra jen v nejdřívějším dni
    const joinWins = (...sides) => {
        const out = {};
        const seen = new Set();
        for (const day of [...new Set(sides.flatMap(side => Object.keys(side || {})))].sort()) {
            out[day] = [...new Set(sides.flatMap(side => (side && side[day]) || []))].filter(id => !seen.has(id));
            out[day].forEach(id => seen.add(id));
        }
        return out;
    };
    // Výhry z odměn her: pojistka, kdyby je stav ve starší verzi aplikace ztratil
    const winsIn = (state) => { const out = {}; for (const game of gamesOf(state)) if (game.kind === 'v') (out[game.day] = out[game.day] || []).push(game.id); return out; };
    const tidy = (state, ...wins) => { rankDuel(state); setWins(state, joinWins(...wins, winsIn(state))); };
    // Sloučení dvou zařízení (nest.js merge, až za odměnami)
    const mergeDuel = (out, a, b) => { if (a.dv || b.dv || gamesOf(out).length) tidy(out, a.dv, b.dv); };
    const winsBy = (state, per) => {
        const out = new Map();
        for (const [day, list] of Object.entries(state.dv || {})) { const key = periodOf[per](day); out.set(key, (out.get(key) || 0) + list.length); }
        return out;
    };

    // --- Milníky ---
    const goalKey = { posilovac: (p) => `duel-tyden|${p}`, balicek: (p) => `liga|duel-${p}`, vejce: (p) => `duel-vejce|${p}`, velky: (p) => `liga|duel-${p}` };
    const waitKey = (period) => `ceka|${goalKey.vejce(period)}`;
    const WAIT = /^ceka\|duel-vejce\|(\d{4}-\d{2})$/;
    const reached = (state, goal, period) => {
        const key = goalKey[goal.id](period);
        return has(state.g, key) || hasPack(state, key) || (goal.id === 'posilovac' && inBase(state, key, period));
    };
    // Vzácné vejce za měsíc, se stejnou šancí na super vzácné jako za 30 dní série. Do plného skladu se vzácné nevejde a počká (jako v
    // nest-serie.js), nárok drží odměna bez obsahu. Id je z měsíce a semínka Hnízda: dva telefony téhož hráče ho mají stejné, vejce za
    // tentýž měsíc od jiného hráče (dar, výměna, Burza) jiné, takže se s ním nikdy nespojí
    const eggId = (state, period) => `dv-${period}-${hash(`${ensureSeed(state)}|${goalKey.vejce(period)}`).toString(36)}`;
    const giveEgg = (state, period, today, now) => {
        const key = goalKey.vejce(period);
        const id = eggId(state, period);
        // (vlastní vejce už v Hnízdě je nebo bylo a chybí jen zápis o něm)
        if (has(state.c, id) || has(state.x, id)) { grant(state, key, today, { e: id }); return null; }
        const lucky = rand(ensureSeed(state), `${key}|super`) < STREAK_RARE_SUPER;
        const content = { e: id };
        if (lucky ? addSuperEgg(state, ensureSeed(state), id, today, now) : addRare(state, id, today, now, ensureSeed(state))) {
            const home = lucky ? superHome(state, id, today, now, content) : { place: 'sklad', moved: '' };
            grant(state, key, today, content);
            return { egg: { key, id, why: 'duel', place: home.place, moved: home.moved }, late: has(state.g, waitKey(period)) };
        }
        return has(state.g, waitKey(period)) || !grant(state, waitKey(period), today, { e: id }) ? null : { waits: true };
    };
    const give = {
        posilovac: (state, period, today) => {
            const key = goalKey.posilovac(period);
            const item = BOOSTERS[Math.floor(rand(ensureSeed(state), key) * BOOSTERS.length)];
            return grant(state, key, today, { i: { [item]: 1 } }) ? { item } : null;
        },
        balicek: (state, period, today) => (addPack(state, ensureSeed(state), goalKey.balicek(period), today) ? { pack: goalKey.balicek(period) } : null),
        vejce: giveEgg,
        velky: (state, period, today) => (addPack(state, ensureSeed(state), goalKey.velky(period), today) ? { pack: goalKey.velky(period) } : null)
    };
    // Všechny dosažené milníky, které hráč ještě nemá. Prochází se každé období, ne jen to dnešní: výhry z neděle můžou z druhého
    // telefonu dorazit až v pondělí
    const settleGoals = (state, today, now) => DUEL_GOALS.flatMap(goal => [...winsBy(state, goal.per)].filter(([period, wins]) => wins >= goal.need && !reached(state, goal, period)).sort()
        .map(([period]) => { const got = give[goal.id](state, period, today, now); return got ? { kind: 'duel-goal', goal: goal.id, period, ...got } : null; }).filter(Boolean));
    // Měsíce, jejichž vejce čeká na místo ve skladu. Nárok drží klíč čekání, ne výhry: ty se po konci dalšího čtvrtletí smažou
    const eggWaits = (state) => Object.keys(state.g).map(key => WAIT.exec(key)).filter(Boolean).map(m => m[1]).filter(period => !has(state.g, goalKey.vejce(period))).sort();
    const settleDuel = (state, today, events, now = AUTO_AT) => {
        if (!started(state)) return;
        if (state.dv || gamesOf(state).length) {
            tidy(state, state.dv);
            // (staré výhry pryč dřív než milníky: starší otevřené balíčky se ze stavu uklízejí a za dávný týden by přišel další)
            const from = keepFrom(today);
            if (state.dv) setWins(state, Object.fromEntries(Object.entries(state.dv).filter(([day]) => day >= from)));
            events.push(...settleGoals(state, today, now));
        }
        for (const period of eggWaits(state)) {
            const got = giveEgg(state, period, today, now);
            if (got) events.push({ kind: 'duel-goal', goal: 'vejce', period, ...got });
        }
    };

    // --- Odměna za dohranou hru ---
    const dayView = (state, day) => {
        const games = gamesOf(state, day);
        const wins = ((state.dv && state.dv[day]) || []).length;
        const places = games.filter(game => game.kind !== 'p').length;
        return { places, losses: games.length - places, wins, left: DUEL_DAY - places, first: !has(state.g, firstKey(day)) };
    };
    const sumOf = (state, day) => {
        const out = { f: 0, i: {} };
        for (const [key, g] of Object.entries(state.g)) {
            if (!key.startsWith(`${day}|duel|`)) continue;
            out.f += g.f || 0;
            for (const [id, n] of Object.entries(g.i || {})) out.i[id] = (out.i[id] || 0) + n;
        }
        return out;
    };
    // Kus materiálu, a když není co stavět, běžná věc. (Stejně nest-dobyvani-odmeny.js.)
    const piece = (state, content, day, key, source = 'duel') => {
        if (addMats(state, content, day, [matPick(ensureSeed(state), key, 'hra')], source)) return;
        basic(state, content, `${key}|vec`);
    };
    const basic = (state, content, salt) => { const id = pickWeighted(BASIC, rand(ensureSeed(state), salt)); content.i = content.i || {}; content.i[id] = (content.i[id] || 0) + 1; };
    // game = { id: číslo hry, level: síla soupeře, result: win | draw | loss, at: kdy skončila }, ctx = { today, day = den hry, now }.
    // Vrací { state, got: { f, i } | null, events: [milníky] }. Hru, kterou už stav zná, neodmění podruhé
    const duelReward = (input, game, { today, day = today, now = Date.now() } = {}) => {
        const none = { state: input, got: null, events: [] };
        if (!isDay(today) || !isDay(day) || !started(input) || !game || !game.id || !KINDS[game.result] || !LEVELS.includes(game.level)) return none;
        const state = clone(input);
        const id = gameId(game.id);
        if (gamesOf(state).some(x => x.id === id) || Object.values(state.dv || {}).some(list => list.includes(id))) return none;
        // Den hry, nejvýš dnešek. Den, který už je sečtený v base, by odměnu nepustil: hra pak platí za dnešek
        const on = state.base.before && minDay(day, today) < state.base.before ? today : minDay(day, today);
        const before = sumOf(state, on);
        const key = `${on}|duel|${timeIn(on, on === day && Number.isFinite(game.at) ? game.at : now)}-${KINDS[game.result]}${LEVELS.indexOf(game.level) + 1}-${id}`;
        const content = {};
        if (game.result !== 'loss') piece(state, content, on, key);
        grant(state, key, on, content);
        tidy(state, state.dv, game.result === 'win' ? { [on]: [id] } : {});
        // Materiál a dvě běžné věci navíc za první výhru dne mají vlastní klíč, na obou telefonech stejný. Hra nad denní počet je nedá
        if (game.result === 'win' && has(state.g, key) && !has(state.g, firstKey(on))) {
            const extra = {};
            for (let k = 0; k < DUEL_FIRST.mats; k++) piece(state, extra, on, `${firstKey(on)}|${k}`);
            for (let k = 0; k < DUEL_FIRST.items; k++) basic(state, extra, `${firstKey(on)}|vec${k}`);
            grant(state, firstKey(on), on, extra);
        }
        // Kus na domov pro ptáka ze země (nest-domov-stavba.js, oddíl 164) navíc, má vlastní klíč podle čísla hry
        const home = game.result !== 'loss' && has(state.g, key) ? homeDrop(state, on, 'hra', `duel|${id}`) : null;
        const events = [];
        settleDuel(state, today, events, now);
        const after = sumOf(state, on);
        const got = { f: Math.max(0, after.f - before.f), i: joinCounts(Object.fromEntries(Object.entries(after.i).map(([item, n]) => [item, n - (before.i[item] || 0)]).filter(([, n]) => n > 0)), home) };
        const any = got.f > 0 || Object.keys(got.i).length > 0;
        return { state: JSON.stringify(state) === JSON.stringify(input) ? input : state, got: any ? got : null, events };
    };

    // --- Pro obrazovky ---
    // Co by teď dala výhra: { f, mats, items, building }, nebo null (bez Hnízda, nebo už je dnešní počet odměn pryč)
    const duelOffer = (state, level, today) => {
        const day = started(state) && isDay(today) && LEVELS.includes(level) ? dayView(state, today) : null;
        if (!day || day.left <= 0) return null;
        const mats = 1 + (day.first ? DUEL_FIRST.mats : 0);
        const items = day.first ? DUEL_FIRST.items : 0;
        const home = homeNext(state, today) ? 1 : 0; // kus na domov (oddíl 164)
        return building(state) ? { f: feathersFor(level, day.places + 1), mats: mats + home, items } : { f: feathersFor(level, day.places + 1), mats: home, items: items + mats };
    };
    // Milníky dnešního týdne, měsíce a čtvrtletí a ten, který je na řadě (next = null, když jsou všechny splněné)
    const duelView = (state, today) => {
        const goals = DUEL_GOALS.map(goal => {
            const period = periodOf[goal.per](today);
            const wins = winsBy(state, goal.per).get(period) || 0;
            const waits = goal.id === 'vejce' && has(state.g, waitKey(period)) && !has(state.g, goalKey.vejce(period));
            return { ...goal, period, wins: Math.min(wins, goal.need), all: wins, done: wins >= goal.need || reached(state, goal, period), waits };
        });
        return { ...dayView(state, today), cap: DUEL_DAY, goals, next: goals.find(goal => !goal.done) || null };
    };
    // Vejce, které čekalo na místo ve skladu a právě dorazilo, a vejce, které teprve čeká
    const duelEggText = 'Ve skladu je místo a dorazilo vzácné vejce za 20 výher v duelu.';
    const duelWaitText = 'Sklad je plný. Vzácné vejce za 20 výher v duelu počká, až v něm bude místo.';
    return {
        basic, cleanWins, DUEL_DAY, DUEL_FEATHERS, DUEL_FIRST, DUEL_GOALS, DUEL_LOSS, DUEL_MATS, duelEggText, duelOffer, duelReward, duelView, duelWaitText, mergeDuel,
        piece, settleDuel, timeIn
    };
});
