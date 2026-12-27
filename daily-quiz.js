// Kvíz dne: každý den (pražský čas) stejných 10 otázek pro všechny hráče, jeden započítaný pokus, pořadí dne a přátel a vlastní série dní.
// Liší se od „Dnešních otázek“ (jedna otázka z každého tématu): tady je jeden kvíz o deseti otázkách za sebou s pořadím hráčů.
// Čistá logika bez DOMu a sítě (výběr otázek ze semínka dne, součty, série, XP, text ke sdílení, uložený stav) a vykreslení obrazovek
// jako HTML; app.js jen napojí hru (runRound), server (social.js, schéma 6) a klepnutí. Testy: tests/daily-quiz.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = isNode ? factory(require('./medaile.js'), require('./denni-vyber.js')) : factory(root.MudrlantMedaile, root.MudrlantDenniVyber);
    if (isNode) module.exports = api;
    else root.MudrlantDailyQuiz = api;
})(typeof self !== 'undefined' ? self : this, (Medaile, Vyber) => {
    'use strict';
    const QUESTIONS = 10;
    // Výběr ze čtyř možností: bez nápovědy 4 body, každá nápověda bod dolů (pointsFor v quiz-core.js); psaní se v Kvízu dne nepoužívá
    const MAX_POINTS = 4;
    const MAX_SCORE = QUESTIONS * MAX_POINTS;
    // Obtížnost v rámci známých položek: 3 snadnější, 4 střední, 3 těžší; otázky jdou od snadnějších (stejný mix každý den).
    // Od denni-vyber.js FROM jen věci z ručního seznamu známých: 0 = zná skoro každý, 1 = ostatní známé (QUIZ_TIERS)
    const DIFFICULTY = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2];
    const tiersFor = (day) => (Vyber && Vyber.applies(day) ? Vyber.QUIZ_TIERS : DIFFICULTY);
    // Kolik dní zpět se dopočítává řetěz „žádná položka ze včerejška“ (víc nemá smysl: shoda tří dní po sobě prakticky nenastane)
    const CHAIN_DEPTH = 3;
    // XP za dokončený kvíz (odpovědi mají své XP jako jinde): základ, za sérii dní 2 XP za den (nejvýš 10 dní, jako u Dnešních otázek) a bonus bez chyby
    const COMPLETE_XP = 30;
    const PERFECT_XP = 20;
    const STREAK_XP = 2;
    const STREAK_XP_CAP = 10;
    const KEY = 'mudrlant.dailyQuiz';
    const HISTORY_DAYS = 120;

    // --- Dny (Praha) ---
    const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
    const isDay = (day) => DAY_PATTERN.test(String(day || '')) && Number.isFinite(Date.parse(`${day}T00:00:00Z`));
    const dayOf = (time) => new Date(time).toISOString().slice(0, 10);
    const addDays = (day, count) => dayOf(Date.parse(`${day}T00:00:00Z`) + count * 86400000);
    const pragueDay = (now = new Date()) => {
        try {
            const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
            const get = (type) => (parts.find(part => part.type === type) || {}).value;
            const text = `${get('year')}-${get('month')}-${get('day')}`;
            if (isDay(text)) return text;
        } catch (error) { /* bez Intl se vezme UTC */ }
        return dayOf(now.getTime());
    };
    // „8. 11.“ a „8. 11. 2026“
    const formatDay = (day, withYear = false) => {
        const match = DAY_PATTERN.exec(String(day || ''));
        return match ? `${Number(match[3])}. ${Number(match[2])}.${withYear ? ` ${match[1]}` : ''}` : '';
    };
    // Čas 95 000 ms → „1:35“ (přes hodinu „1:02:05“)
    const formatTime = (ms) => {
        const total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
        const hours = Math.floor(total / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const seconds = String(total % 60).padStart(2, '0');
        return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
    };
    const plural = (count, one, few, many) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;
    const pointsWord = (count) => plural(count, 'bod', 'body', 'bodů');
    const daysWord = (count) => plural(count, 'den', 'dny', 'dní');

    // --- Náhoda ze semínka (stejná pro všechny hráče) ---
    const hash32 = (text) => {
        let hash = 2166136261;
        for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
        // promíchání bitů, ať se podobné řetězce (Q123, Q124) neřadí podle sebe
        hash ^= hash >>> 16; hash = Math.imul(hash, 0x85ebca6b); hash ^= hash >>> 13; hash = Math.imul(hash, 0xc2b2ae35); hash ^= hash >>> 16;
        return hash >>> 0;
    };
    const seededRandom = (seedText) => {
        let state = hash32(seedText);
        return () => {
            state = (state + 0x6D2B79F5) >>> 0;
            let t = state;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    };
    const shuffle = (list, rng) => {
        const result = [...list];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    };
    const seedFor = (day) => `mudrlant-kviz-dne-${day}`;
    // Semínko pro sestavení otázky (druh otázky, nesprávné možnosti) – stejné pro všechny
    const questionSeed = (day, index) => `${seedFor(day)}:otazka:${index}`;

    // --- Výběr otázek ---
    // Témata dne: ze skupin (Svět a dějiny, Příroda a věda, Kultura a sport) poměrně k jejich velikosti (metoda největších zbytků), pak zamíchaná;
    // pozice i má obtížnost DIFFICULTY[i]. Témat méně než otázek (jen v testech): témata se opakují.
    const slotsFor = (day, groups) => {
        const lists = (groups || []).map(group => [...new Set(group)].filter(Boolean)).filter(group => group.length);
        const total = lists.reduce((sum, group) => sum + group.length, 0);
        if (!total) return [];
        const rng = seededRandom(`${seedFor(day)}:temata`);
        const take = Math.min(QUESTIONS, total);
        const exact = lists.map(group => take * group.length / total);
        const counts = exact.map(Math.floor);
        let left = take - counts.reduce((sum, count) => sum + count, 0);
        exact.map((value, index) => ({ index, rest: value - Math.floor(value) }))
            .sort((a, b) => b.rest - a.rest || a.index - b.index)
            .forEach(({ index }) => { if (left > 0 && counts[index] < lists[index].length) { counts[index] += 1; left -= 1; } });
        let chosen = lists.flatMap((group, index) => shuffle(group, rng).slice(0, counts[index]));
        while (chosen.length < QUESTIONS) chosen = chosen.concat(shuffle(chosen.slice(0, take), rng));
        return shuffle(chosen.slice(0, QUESTIONS), rng).map((topic, slot) => ({ slot, topic, tier: tiersFor(day)[slot] }));
    };
    // Obtížnost známé položky: data témat jsou v každé kategorii seřazená podle známosti (počtu jazykových verzí Wikipedie),
    // takže první třetina známých položek kategorie je snadnější (0), prostřední střední (1) a poslední těžší (2)
    const tierCache = typeof WeakMap === 'function' ? new WeakMap() : null;
    const tiersOf = (items) => {
        if (tierCache && tierCache.has(items)) return tierCache.get(items);
        const byCategory = new Map();
        items.forEach(item => {
            if (item.k !== 1 || item.nq) return;
            if (!byCategory.has(item.c)) byCategory.set(item.c, []);
            byCategory.get(item.c).push(item);
        });
        const tiers = new Map();
        byCategory.forEach(list => list.forEach((item, index) => tiers.set(item.q, Math.min(2, Math.floor(3 * index / list.length)))));
        if (tierCache) tierCache.set(items, tiers);
        return tiers;
    };
    // Položka pro jednu pozici: kategorie losem (každá kategorie tématu stejně často), v ní položka s nejmenším otiskem (semínko dne + id).
    // Otisk místo pořadí: když přibudou nové položky, změní se výběr jen tam, kde nová položka vyhraje. exclude = id, která už padla.
    // Od tohoto dne se kategorie losuje podle odmocniny z počtu položek (malá kategorie nedostane stejný podíl jako velká, její položky se pak
    // nevracejí dokola); dřívější dny zůstávají, jak byly
    const BALANCED_FROM = '2026-11-30';
    const weightedCategory = (categories, pool, rng) => {
        const weights = categories.map(key => Math.sqrt(Math.max(1, pool.filter(item => item.c === key).length)));
        let target = rng() * weights.reduce((sum, weight) => sum + weight, 0);
        for (let i = 0; i < categories.length; i++) { target -= weights[i]; if (target < 0) return categories[i]; }
        return categories[categories.length - 1];
    };
    const pickFor = (day, slot, topicId, tier, data, exclude = new Set()) => {
        const items = (data && data.items) || [];
        if (!items.length) return null;
        const tiers = tiersOf(items);
        const askable = items.filter(item => !item.nq);
        const known = items.filter(item => tiers.has(item.q));
        const base = known.length ? known : askable.length ? askable : items;
        const inTier = base.filter(item => tiers.get(item.q) === tier);
        const pool = inTier.length ? inTier : base;
        const present = new Set(pool.map(item => item.c));
        const order = (data.categories || []).filter(key => present.has(key));
        const categories = [...order, ...[...present].filter(key => !order.includes(key))];
        const rng = seededRandom(`${seedFor(day)}:${slot}:${topicId}:kategorie`);
        const category = String(day) >= BALANCED_FROM ? weightedCategory(categories, pool, rng) : categories[Math.floor(rng() * categories.length)];
        const fresh = (list) => list.filter(item => !exclude.has(item.q));
        const candidates = [pool.filter(item => item.c === category), pool, base, items].map(fresh).find(list => list.length) || pool;
        let best = null;
        let bestHash = Infinity;
        for (const item of candidates) {
            const value = hash32(`${seedFor(day)}|${topicId}|${item.q}`);
            if (value < bestHash || (value === bestHash && String(item.q) < String(best.q))) { best = item; bestHash = value; }
        }
        return best;
    };
    // Známé věci bez opakování (denni-vyber.js, od jeho FROM): položky tématu v daný den podle pozic; null = dosavadní výběr (pickFor)
    const tiersIn = (topicId, groups) => (day) => slotsFor(day, groups).filter(slot => slot.topic === topicId).map(slot => slot.tier);
    const knownPicks = (day, topicId, groups, data) => {
        if (!Vyber || !Vyber.applies(day) || !data) return null;
        const days = Vyber.quizSchedule(topicId, data, tiersIn(topicId, groups), JSON.stringify(groups), day);
        return days ? days.get(day) || [] : null;
    };
    // Položka pozice slot v daný den: ze známých věcí, jinak podle obtížnosti a otisku. exclude = co už téma ukázalo (jen dosavadní výběr)
    const pickOn = (day, slot, groups, data, exclude) => {
        const known = knownPicks(day, slot.topic, groups, data);
        if (!known) return pickFor(day, slot.slot, slot.topic, slot.tier, data, exclude());
        return known[slotsFor(day, groups).filter(entry => entry.topic === slot.topic).findIndex(entry => entry.slot === slot.slot)] || null;
    };
    // Co má téma v Kvízu dne do radius dní kolem dne (a v Dnešních otázkách těsně kolem): prázdné před FROM
    const around = (day, topicId, groups, data, radius, apart) => (Vyber && Vyber.applies(day)
        ? Vyber.quizAround(topicId, day, data, tiersIn(topicId, groups), JSON.stringify(groups), radius, apart) : new Set());
    // Obtížnost známých položek podle dne: od FROM ruční seznam (0 a 1), dřív třetiny podle známosti
    const levelsOn = (day, topicId, items) => (Vyber && Vyber.applies(day) && Vyber.tiersOf(topicId, items)) || tiersOf(items);
    // Co téma dostalo předchozí den (se stejným pravidlem, depth dní zpět); křížové shody mezi tématy se tu neřeší (stejná položka ve dvou tématech
    // dva dny po sobě je velmi vzácná a výsledek je pro všechny hráče stejný)
    const previousPicks = (day, topicId, groups, data, depth) => {
        const out = new Set();
        if (depth <= 0) return out;
        const yesterday = addDays(day, -1);
        const slots = slotsFor(yesterday, groups).filter(slot => slot.topic === topicId);
        if (!slots.length) return out;
        const before = previousPicks(yesterday, topicId, groups, data, depth - 1);
        slots.forEach(slot => {
            const item = pickOn(yesterday, slot, groups, data, () => new Set([...before, ...out]));
            if (item) out.add(item.q);
        });
        return out;
    };
    // Plán dne do pozice upTo (včetně): [{ slot, topic, tier, q }]. dataOf(id) → { items, categories } nebo null (téma se nenačetlo – plán skončí dřív).
    // Žádná položka se během dne nezopakuje a žádná není ze včerejška (ve stejném tématu).
    const planDay = (day, groups, dataOf, upTo = QUESTIONS - 1) => {
        const slots = slotsFor(day, groups);
        const used = new Set();
        const plan = [];
        for (const slot of slots.slice(0, upTo + 1)) {
            const data = dataOf(slot.topic);
            if (!data) break;
            const item = pickOn(day, slot, groups, data, () => new Set([...previousPicks(day, slot.topic, groups, data, CHAIN_DEPTH), ...used]));
            plan.push({ ...slot, q: item ? item.q : null });
            if (item) used.add(item.q);
        }
        return plan;
    };

    // --- Výsledek ---
    // results: [{ correct, points, ms }] po otázkách; bitmap: bit i = otázka i správně
    const summarize = (results) => {
        const out = { answered: 0, correct: 0, score: 0, time_ms: 0, bitmap: 0 };
        for (let i = 0; i < QUESTIONS; i++) {
            const row = (results || [])[i];
            if (!row) break;
            out.answered += 1;
            if (row.correct) { out.correct += 1; out.bitmap |= 1 << i; }
            out.score += Math.max(0, Math.min(MAX_POINTS, Math.floor(Number(row.points) || 0)));
            out.time_ms += Math.max(0, Math.floor(Number(row.ms) || 0));
        }
        return out;
    };
    // Správně / špatně / nezodpovězeno (null) po otázkách
    const bitsOf = (bitmap, answered = QUESTIONS) => Array.from({ length: QUESTIONS }, (_, i) => (i < answered ? Boolean(bitmap & (1 << i)) : null));
    const emojiGrid = (bits) => bits.map(bit => (bit === true ? '🟩' : bit === false ? '🟥' : '⬜')).join('');
    // „Mudrlant · Kvíz dne 8. 11. · 8/10 🟩🟩🟥… · https://…“
    const shareText = ({ appName = 'Mudrlant', day, summary, url = '' }) => [
        `${appName} · Kvíz dne ${formatDay(day)}`,
        // Pořadí rozhodují body, proto jsou první; pak správně a mřížka odpovědí
        `${pointsWord(summary.score)} · ${summary.correct}/${QUESTIONS} ${emojiGrid(bitsOf(summary.bitmap, summary.answered))}`,
        url
    ].filter(Boolean).join(' · ');
    // Sova k výsledku (obrázky icons/topics/sova-<póza>.webp)
    const poseFor = (correct) => (correct >= QUESTIONS ? 'vitez' : correct >= 7 ? 'oslava' : correct >= 4 ? 'radost' : 'premysleni');

    // --- Série a XP ---
    // Série = dny po sobě s odehraným kvízem; dnešek se počítá, jen když je odehraný (jinak se počítá od včerejška).
    // frozen = dny zachráněné ochranou série (rewards.js): série přes ně pokračuje, do délky se nepočítají
    const streakOf = (days, today, frozen = []) => {
        const set = new Set(days || []);
        const saved = new Set(frozen || []);
        let day = set.has(today) ? today : addDays(today, -1);
        let count = 0;
        for (let guard = 0; guard < 4000 && (set.has(day) || saved.has(day)); guard++) { if (set.has(day)) count += 1; day = addDays(day, -1); }
        return count;
    };
    const bestStreakOf = (days) => {
        const sorted = [...new Set(days || [])].filter(isDay).sort();
        let best = 0;
        let run = 0;
        sorted.forEach((day, index) => {
            run = index && addDays(sorted[index - 1], 1) === day ? run + 1 : 1;
            best = Math.max(best, run);
        });
        return best;
    };
    const xpFor = ({ correct, streak = 0 }) => {
        const parts = [{ label: 'za dokončený Kvíz dne', xp: COMPLETE_XP }];
        if (streak > 1) parts.push({ label: `za sérii ${streak} dní Kvízu dne`, xp: STREAK_XP * Math.min(streak, STREAK_XP_CAP) });
        if (correct >= QUESTIONS) parts.push({ label: 'za Kvíz dne bez chyby', xp: PERFECT_XP });
        return { total: parts.reduce((sum, part) => sum + part.xp, 0), parts };
    };

    // --- Pomoc parťáka z Hnízda (nest.js hintAllowed, docs/SOVICKA.md oddíl 23) ---
    // Jednou za kvíz, jen v otázce z tématu oboru parťáka: škrtne jednu špatnou odpověď a otázka je pak za bod méně, jako s každou nápovědou.
    // Bod musí opravdu ubýt (žádná výhoda v pořadí dne): odpověď s parťákem je za max(MAX_POINTS − nápovědy − 1, 1) bodů, proto parťák
    // pomůže jen do PARTNER_MAX_LEVEL (odpověď ještě aspoň za 2 body) a s parťákem se nápovědy odemknou nejvýš do téže úrovně
    // (s poslední nápovědou by jinak byla odpověď za 1 bod s parťákem i bez něj). Server body bere od aplikace (daily_quiz_answer
    // hlídá jen rozsah 1–4), pomoc se mu posílá jako jedna nápověda navíc (hints), takže rozpis i body sedí.
    const PARTNER_MAX_LEVEL = MAX_POINTS - 1;
    // Kolikrát parťák v tomto kvízu pomohl před otázkou index (0 nebo 1; v otázce, kde pomohl, se nepočítá, ať tlačítko zůstane jako štítek)
    const partnerUsed = (attempt, index) => (attempt && attempt.partner && attempt.partner.index !== index ? 1 : 0);
    // Smí parťák v otázce index pomoct teď (hintLevel = úroveň nápověd, 1 = žádná)?
    const partnerAllowed = (attempt, index, hintLevel) => Boolean(attempt) && !attempt.partner && Number.isInteger(index) && index >= 0 && index < QUESTIONS
        && Number.isInteger(hintLevel) && hintLevel >= 1 && hintLevel <= PARTNER_MAX_LEVEL;
    // Další nápověda nejde: parťák v otázce pomohl a odpověď je už za nejméně bodů, kolik s ním dává smysl
    const partnerBlocksHint = (attempt, index, hintLevel) => Boolean(attempt && attempt.partner && attempt.partner.index === index) && hintLevel >= PARTNER_MAX_LEVEL;
    // Body za správnou odpověď (level = úroveň nápověd, partner = parťák pomohl)
    const pointsWith = (level, partner) => Math.max(1, Math.min(MAX_POINTS, MAX_POINTS - (Math.max(1, level) - 1) - (partner ? 1 : 0)));

    // --- Uložený stav v zařízení (mudrlant.dailyQuiz) ---
    // days: odehrané dny tohoto zařízení { day: { answered, correct, score, time_ms, bitmap, done, xp } } (série hosta, XP jen jednou za den a zařízení);
    // attempt: dnešní pokus { day, owner ('host' nebo id hráče), results, plan [{ topic, q }], open { index, at, hint } (otázka na obrazovce),
    // synced (kolik odpovědí potvrdil server, -1 = neví se), done, partner ({ index, removed }: kde pomohl parťák a kterou možnost škrtl), xp ({ total, parts } po dokončení), rank ({ rank, total } z pořadí) }
    const whole = (value, max) => (Number.isFinite(Number(value)) ? Math.max(0, Math.min(max, Math.floor(Number(value)))) : 0);
    const cleanSummary = (row) => ({ answered: whole(row.answered, QUESTIONS), correct: whole(row.correct, QUESTIONS), score: whole(row.score, MAX_SCORE), time_ms: whole(row.time_ms, 36000000), bitmap: whole(row.bitmap, 1023) });
    // Text odpovědi a nápovědy (pro rozpis otázek) zůstanou, když je odpověď má
    const cleanResult = (row) => (row && typeof row === 'object' ? { correct: Boolean(row.correct), points: row.points === null ? null : whole(row.points, MAX_POINTS), ms: whole(row.ms, 3600000),
        ...(typeof row.answer === 'string' && row.answer ? { answer: row.answer.slice(0, 120) } : {}), ...(Number.isInteger(row.hints) && row.hints >= 0 && row.hints <= 4 ? { hints: row.hints } : {}) } : null);
    const cleanAttempt = (raw) => {
        if (!raw || typeof raw !== 'object' || !isDay(raw.day)) return null;
        const results = [];
        for (const row of (Array.isArray(raw.results) ? raw.results : []).slice(0, QUESTIONS)) { const clean = cleanResult(row); if (!clean) break; results.push(clean); }
        const plan = (Array.isArray(raw.plan) ? raw.plan : []).slice(0, QUESTIONS).map(entry => (entry && typeof entry.topic === 'string' && typeof entry.q === 'string' ? { topic: entry.topic, q: entry.q } : null));
        const open = raw.open && Number.isInteger(raw.open.index) && raw.open.index >= results.length && raw.open.index < QUESTIONS && Number.isFinite(raw.open.at)
            ? { index: raw.open.index, at: raw.open.at, hint: Math.max(1, whole(raw.open.hint, 9)) } : null;
        const xp = raw.xp && Number.isFinite(raw.xp.total) && Array.isArray(raw.xp.parts)
            ? { total: whole(raw.xp.total, 10000), parts: raw.xp.parts.filter(part => part && typeof part.label === 'string' && Number.isFinite(part.xp)).map(part => ({ label: part.label.slice(0, 80), xp: whole(part.xp, 1000) })) } : null;
        const partner = raw.partner && Number.isInteger(raw.partner.index) && raw.partner.index >= 0 && raw.partner.index < QUESTIONS
            && Number.isInteger(raw.partner.removed) && raw.partner.removed >= 0 && raw.partner.removed < 10 ? { index: raw.partner.index, removed: raw.partner.removed } : null;
        return {
            day: raw.day, owner: typeof raw.owner === 'string' && raw.owner ? raw.owner.slice(0, 64) : 'host', results, plan, open,
            synced: Number.isInteger(raw.synced) && raw.synced >= 0 ? Math.min(raw.synced, QUESTIONS) : -1,
            done: Boolean(raw.done) && results.length === QUESTIONS || Boolean(raw.done && raw.server),
            server: raw.server && typeof raw.server === 'object' ? cleanSummary(raw.server) : null,
            partner, xp, rank: raw.rank && Number.isInteger(raw.rank.rank) && raw.rank.rank > 0 ? { rank: raw.rank.rank, total: whole(raw.rank.total, 1e7) } : null
        };
    };
    const parseState = (raw) => {
        const state = { v: 1, days: {}, attempt: null };
        if (!raw || typeof raw !== 'object') return state;
        if (raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days)) {
            Object.keys(raw.days).filter(isDay).sort().slice(-HISTORY_DAYS).forEach(day => {
                const row = raw.days[day];
                // at = kdy se kvíz v tomto zařízení dohrál (ms; od 27. 11. 2026, starší dny ho nemají), pro přehled série (quiz-streak.js)
                if (row && typeof row === 'object') state.days[day] = { ...cleanSummary(row), done: Boolean(row.done), xp: Boolean(row.xp), ...(Number.isFinite(row.at) && row.at > 0 ? { at: Math.floor(row.at) } : {}) };
            });
        }
        state.attempt = cleanAttempt(raw.attempt);
        return state;
    };
    const newAttempt = (day, owner) => ({ day, owner: owner || 'host', results: [], plan: [], open: null, synced: -1, done: false, server: null, partner: null, xp: null, rank: null });
    // Souhrn pokusu: ze serveru, když má všechny odpovědi (jeho čas rozhoduje v pořadí, odpovědi z jiného zařízení nemají body), jinak z vlastních odpovědí
    const attemptSummary = (attempt) => {
        const own = summarize(attempt.results);
        if (attempt.server && attempt.server.answered >= own.answered) return { ...attempt.server };
        return own;
    };
    // Pokus z minulého dne se uzavře, jak stojí (nezodpovězené otázky se nepočítají), a dnešní místo se uvolní
    const rollover = (state, today) => {
        const attempt = state.attempt;
        if (!attempt || attempt.day === today) return state;
        const summary = attemptSummary(attempt);
        if (summary.answered && !state.days[attempt.day]) state.days[attempt.day] = { ...summary, done: summary.answered === QUESTIONS, xp: Boolean(attempt.xp) };
        state.attempt = null;
        return state;
    };
    // Dny, které se počítají do série (odehraný aspoň kus kvízu; dnešek jen dohraný)
    const playedDays = (state, today) => Object.keys(state.days).filter(day => state.days[day].answered > 0 && (day !== today || state.days[day].done));
    // Den, pro který se má začít hrát: den ze serveru platí (telefon může mít jiný čas), ale jen ze stejného dne zařízení, kdy se načetl.
    // Úvod otevřený před půlnocí a Začít klepnuté po ní by jinak rozehrálo včerejší kvíz, který už server nepřijme (odpovědi by se
    // neuložily a den by v účtu chyběl). null = stav ze serveru je z minulého dne, je potřeba ho načíst znovu.
    const startDay = ({ serverDay = null, fetchedOn = null, today }) => {
        if (!serverDay) return today;
        return fetchedOn && fetchedOn !== today ? null : serverDay;
    };
    // Další otázka k hraní (-1 = všechny zodpovězené)
    const nextIndex = (attempt) => (attempt.results.length < QUESTIONS ? attempt.results.length : -1);
    // Dnešní pokus s odpověďmi, které server ještě nemá (dopošlou se na pozadí, app.js flushQuiz): patří přihlášenému hráči, nebo je hostovský
    // (přihlášený si ho převezme, jako při otevření Kvízu dne). Dřív se neodeslané odpovědi zkoušely poslat znovu jen při další odpovědi
    // a při otevření Kvízu dne: po výpadku spojení při dohrání, obnovení stránky novou verzí uprostřed hry nebo hře před obnovením přihlášení
    // je server nedostal, a když se Kvíz dne ten den už neotevřel, po půlnoci je odmítl (den v účtu chyběl, hlášení 26. 11. 2026)
    const unsentAttempt = (attempt, userId, today) => Boolean(attempt && userId && attempt.day === today && Array.isArray(attempt.results) && attempt.results.length > 0
        && (attempt.owner === 'host' || (attempt.owner === userId && attempt.synced < attempt.results.length)));
    // Odstup dalšího pokusu o odeslání: 15 s, 30 s, 1 min, 2 min, 4 min, pak po 5 min
    const retryDelay = (tries) => Math.min(300000, 15000 * 2 ** Math.min(10, Math.max(0, Math.floor(Number(tries) || 0))));

    // --- Vykreslení (HTML; h = pomocné funkce z app.js: avatarHtml, topicIcon, xpLine) ---
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const art = (name, cls) => `<img src="icons/topics/${name}.webp" alt="" class="${cls} shrink-0 object-contain drop-shadow-sm">`;
    const PRIMARY = 'flex w-full items-center justify-center gap-2 rounded-2xl btn-3d bg-brand-700 px-4 py-3 text-base font-black text-white disabled:opacity-50';
    const SECONDARY = 'flex min-w-0 items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-2 py-2.5 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100';
    const LABEL = 'text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400';

    // Řádek mezi dnešními výzvami na záložce Dnes: stav dne a jedno tlačítko; zlatá tečka = dnes ještě nehráno
    // Dlaždice Kvízu dne v řadě Výzvy na úvodu (vykreslí app.js specialTile): krátký stav pod názvem, celý v popisku pro čtečku
    const homeTile = ({ status = 'new', answered = 0, summary = null, rank = null }) => {
        const done = status === 'done' && summary;
        const progress = status === 'progress';
        const text = done ? (rank ? `${rank}. místo · ${summary.correct}/${QUESTIONS}` : `${summary.correct}/${QUESTIONS} · ${pointsWord(summary.score)}`)
            : progress ? `Otázka ${Math.min(answered + 1, QUESTIONS)}/${QUESTIONS}` : `${QUESTIONS} otázek`;
        const label = done ? `Kvíz dne: ${pointsWord(summary.score)} · ${summary.correct}/${QUESTIONS}${rank ? ` · ${rank}. místo` : ''}`
            : progress ? `Kvíz dne: rozehráno, otázka ${Math.min(answered + 1, QUESTIONS)} z ${QUESTIONS}` : `Kvíz dne: ${QUESTIONS} otázek pro všechny, pořadí`;
        return { text, label, fresh: !done && !progress };
    };

    // Úvod: co Kvíz dne je, pravidla a tlačítko Začít / Pokračovat; topics = 10 témat dne (ikony). Na vysokém displeji nahoře v kartě
    // scéna (třída hra-hero, docs/sovicka/70-pohyb-vysledku.md): Mudrlant jako moderátor u pultíku na náměstí, místo stopek
    const HERO = 'icons/uvody/kviz-dne.webp';
    // Karta scény se nesmí smrštit (overflow-hidden by ji jinak při nedostatku místa ořízl, proto shrink-0). Na nejnižším displeji (320 × 568)
    // se úvod posouvá a tlačítko Začít zůstává přilepené dole (INTRO_FOOT, stejně Víkendový kvíz).
    const INTRO_FOOT = 'mt-auto flex shrink-0 flex-col gap-1.5 pt-1 tiny:sticky tiny:bottom-0 tiny:z-10 tiny:-mx-3 tiny:-mb-3 tiny:gap-0.5 tiny:bg-slate-50/95 tiny:px-3 tiny:pb-3 tiny:backdrop-blur dark:tiny:bg-slate-900/95';
    // pastLink = odkaz Minulé dny (Archiv denních her jen s Kvízem dne) vedle zaškrtnutí, jakmile má Kvíz dne v archivu aspoň jeden den
    const PAST = 'data-action="archiv-open" data-archiv-game="quiz"';
    const introHtml = ({ day, topics = [], answered = 0, open = false, guest = false, offline = false, skipIntro = false, pastLink = false }, h) => {
        const resume = answered > 0 || open;
        const rule = (icon, text) => `<li class="flex items-start gap-2.5 rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700/70"><i data-lucide="${icon}" class="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-300"></i><span class="text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${text}</span></li>`;
        return `
            <div id="quiz-intro" class="fade-in flex min-h-full w-full shrink-0 flex-col gap-2.5 bg-slate-50 p-4 short:gap-2 short:p-3 dark:bg-slate-900">
                <div data-intro-card class="shrink-0 overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-brand-600 to-brand-900 px-4 pb-3 pt-3 text-center text-white shadow-lg short:pt-2">
                    <img src="${HERO}" alt="" class="hra-hero [--hero-x:1rem]" draggable="false">
                    ${art('stopky', 'hra-hero-alt mx-auto h-14 w-14 short:h-10 short:w-10 tiny:hidden')}
                    <p class="mt-1 text-[11px] font-black uppercase tracking-widest text-gold-300">Kvíz dne · ${esc(formatDay(day, true))}</p>
                    <h1 class="mt-0.5 text-xl font-black leading-tight max-[389px]:text-[17px] max-[340px]:text-[15px]">Stejných ${QUESTIONS} otázek pro všechny</h1>
                    ${topics.length ? `<div class="mt-2 flex flex-wrap justify-center gap-1 max-[340px]:gap-0.5" aria-label="Témata dnešních otázek">${topics.map(id => h.topicIcon(id)).join('')}</div>` : ''}
                </div>
                <ul class="flex flex-col gap-1.5">
                    ${rule('users', 'Různá témata, odpovídáš výběrem z možností, klepnutím na mapu nebo řazením.')}
                    ${rule('trophy', 'Pořadí rozhodují body (nápověda bod ubere), při shodě rychlejší čas.')}
                    ${rule('timer', 'Jeden pokus za den. Když kvíz přerušíš, dokončíš ho později, čas ale běží dál.')}
                </ul>
                ${guest ? '<p data-quiz-guest class="rounded-2xl bg-gold-50 px-3 py-2 text-[12px] font-bold leading-snug text-gold-800 ring-1 ring-gold-200 dark:bg-gold-950/40 dark:text-gold-200 dark:ring-gold-800/60">Hraješ bez přihlášení: výsledek můžeš sdílet, do pořadí se ale nezapíše.</p>' : ''}
                ${offline ? '<p class="rounded-2xl bg-slate-100 px-3 py-2 text-[12px] font-bold leading-snug text-slate-600 dark:bg-slate-800 dark:text-slate-300">Pořadí teď není dostupné. Výsledek se uloží v zařízení a odešle, až to půjde.</p>' : ''}
                <div class="${INTRO_FOOT}">
                    ${pastLink ? '<div class="flex items-center justify-between gap-1">' : ''}
                    <button type="button" data-action="quiz-skip-intro" role="checkbox" aria-checked="${skipIntro}" class="flex min-h-[2.75rem] items-center gap-2 ${pastLink ? 'min-w-0 text-left' : 'self-center'} rounded-xl px-2 text-[13px] font-bold text-slate-600 dark:text-slate-300">
                        <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${skipIntro ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-400 dark:border-slate-500'}">${skipIntro ? '<i data-lucide="check" class="h-3.5 w-3.5"></i>' : ''}</span>
                        Příště začít bez úvodu
                    </button>
                    ${pastLink ? `<button type="button" ${PAST} class="flex min-h-[2.75rem] shrink-0 items-center gap-1 rounded-xl px-2 text-[13px] font-bold text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"><i data-lucide="calendar-range" class="h-4 w-4"></i> Minulé dny</button></div>` : ''}
                    <button type="button" data-action="quiz-start" class="${PRIMARY}"><i data-lucide="play" class="h-5 w-5"></i> ${resume ? `Pokračovat · otázka ${Math.min(answered + 1, QUESTIONS)}/${QUESTIONS}` : 'Začít kvíz'}</button>
                </div>
            </div>`;
    };

    // Řádek pořadí: místo (1. až 3. medaile z medaile.js), obrázek, přezdívka, body a pod nimi správně a čas
    const placeHtml = (row) => (Medaile ? Medaile.html(row.rank, { cls: 'h-6 w-6', me: row.me }) : `${row.rank}.`);
    const rowHtml = (row, h) => `
        <li data-quiz-row="${esc(row.id)}" class="flex items-center gap-2.5 rounded-2xl bg-white pl-2 shadow-sm dark:bg-slate-800 ${row.me ? 'ring-2 ring-brand-600 dark:ring-brand-400' : ''}">
            <span data-place="${row.rank}" class="w-7 shrink-0 text-center text-[13px] font-black text-slate-500 dark:text-slate-400">${placeHtml(row)}</span>
            ${h.avatarHtml(row, 'h-8 w-8 text-base', !row.me)}
            <button type="button" data-action="quiz-breakdown" data-player="${esc(row.id)}" aria-label="${esc(`Rozpis odpovědí: ${row.display_name || 'Hráč'}`)}" class="flex min-h-[3.25rem] min-w-0 flex-1 items-center gap-2 rounded-r-2xl py-1.5 pr-2.5 text-left">
                <span data-player-name class="min-w-0 flex-1 wrap-anywhere text-sm font-bold text-slate-800 dark:text-slate-100">${esc(row.display_name || 'Hráč')}${row.me ? ' (ty)' : ''}</span>
                <span class="shrink-0 text-right"><span class="block text-sm font-black text-slate-800 dark:text-slate-100">${esc(pointsWord(row.score))}</span><span class="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">${row.correct}/${QUESTIONS} · ${esc(formatTime(row.time_ms))}</span></span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-4 w-4 shrink-0 text-slate-400"><path d="M10 6h11M10 12h11M10 18h11M4 6h1M4 12h1M4 18h1"/></svg>
            </button>
        </li>`;
    // Pořadí dne (top + moje místo, když jsem mimo) nebo přátelé; board/friends null = načítá se, false = nedostupné.
    // archive = pořadí minulého dne s výsledkem z archivu (daily-quiz-archiv.js): texty o tom dni, ne o dnešku
    const rankingHtml = ({ tab = 'all', board, friends, archive = false }, h) => {
        const toggle = (id, label) => `<button type="button" role="tab" data-action="quiz-tab" data-tab="${id}" aria-selected="${tab === id}" class="flex min-h-[2.75rem] flex-1 items-center justify-center rounded-xl px-2 text-[13px] font-black ${tab === id ? 'btn-3d bg-brand-700 text-white' : 'text-slate-600 dark:text-slate-300'}">${label}</button>`;
        const note = (text) => `<p class="rounded-2xl bg-white px-3 py-3 text-center text-sm font-semibold text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-400">${esc(text)}</p>`;
        let body;
        if (tab === 'friends') {
            if (friends === null || friends === undefined) body = note('Načítám přátele');
            else if (friends === false) body = note('Přátele se teď nepodařilo načíst.');
            else if (!friends.friends) body = note('Zatím nemáš přátele. Najdeš je na záložce Soupeři: u Přátel klepni na plus.');
            else if (!friends.rows.some(row => !row.me)) body = `${friends.rows.length ? `<ol class="flex flex-col gap-1.5">${friends.rows.map(row => rowHtml(row, h)).join('')}</ol>` : ''}${note(archive ? 'Z přátel ten den nikdo nehrál.' : 'Z přátel dnes ještě nikdo nehrál.')}`;
            else body = `<ol class="flex flex-col gap-1.5">${friends.rows.map(row => rowHtml(row, h)).join('')}</ol>`;
        } else if (board === null || board === undefined) body = note('Načítám pořadí');
        else if (board === false) body = note('Pořadí se teď nepodařilo načíst.');
        else if (!board.top.length) body = note(archive ? 'Ten den Kvíz dne nikdo nedohrál.' : 'Zatím nikdo nedohrál. Budeš první!');
        else {
            const mine = board.me && !board.top.some(row => row.me)
                ? `<li aria-hidden="true" class="text-center text-sm font-black leading-none text-slate-400 dark:text-slate-500">⋯</li>${rowHtml({ ...board.me, ...h.meRow, me: true }, h)}` : '';
            body = `<ol class="flex flex-col gap-1.5">${board.top.map(row => rowHtml(row, h)).join('')}${mine}</ol>`;
        }
        const total = board && board.total ? ` · ${plural(board.total, 'hráč', 'hráči', 'hráčů')}` : '';
        return `
            <section id="quiz-ranking" class="flex flex-col gap-2">
                <div class="flex items-center justify-between gap-2 px-1"><h2 class="${LABEL}">Pořadí dne${tab === 'all' ? esc(total) : ''}</h2></div>
                <div role="tablist" class="flex gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">${toggle('all', 'Všichni')}${toggle('friends', 'Přátelé')}</div>
                <div data-quiz-list>${body}</div>
            </section>`;
    };

    // Kolik chybí na místo před hráčem (jen když je hráč nad ním v načteném seznamu): body, při shodě čas; první místo vede
    const gapText = (board, lead = 'Vedeš pořadí dne') => {
        const me = board && board.me;
        if (!me || !Number.isInteger(me.rank)) return '';
        if (me.rank === 1) return board.total > 1 ? lead : '';
        const above = (board.top || []).filter(row => row.rank < me.rank).pop();
        if (!above || above.rank < me.rank - 1) return '';
        const points = above.score - me.score;
        const seconds = Math.ceil(((me.time_ms || 0) - (above.time_ms || 0)) / 1000);
        if (points > 0) return `k ${above.rank}. místu chybí ${pointsWord(points)}`;
        return points === 0 && seconds > 0 ? `k ${above.rank}. místu chybí ${seconds < 60 ? `${seconds} s` : `${formatTime(seconds * 1000)} min`}` : '';
    };
    // Karta výsledku (i z archivu, daily-quiz-archiv.js): sova vedle bodů (na nízkém displeji) nebo nad nimi, místo v pořadí (place = { rank,
    // total, gap }, 'load' = načítá se, null = bez pořadí) a políčka otázek jako tlačítko Moje odpovědi. Správně a špatně se pozná
    // i podle značky, nejen podle barvy
    // kind = předpona atributů (Víkendový kvíz má 'weekend'), sub = řádek pod nadpisem, badge = obrázek v rohu, answers = akce mřížky ('' = jen mřížka)
    const cardHtml = ({ title, summary, place = null, note = '', xp = '', kind = 'quiz', sub = '', badge = '', answers = 'quiz-my-answers' }) => {
        const bits = bitsOf(summary.bitmap, summary.answered);
        const cell = (bit, index) => `<span class="flex aspect-square min-w-0 max-w-[1.6rem] flex-1 items-center justify-center rounded-md ${bit === true ? 'bg-emerald-400 text-emerald-950' : bit === false ? 'bg-rose-400 text-rose-950' : 'bg-white/25'}" title="${index + 1}. otázka: ${bit === true ? 'správně' : bit === false ? 'špatně' : 'bez odpovědi'}">${bit === true ? '<i data-lucide="check" class="h-4 w-4"></i>' : bit === false ? '<i data-lucide="x" class="h-4 w-4"></i>' : ''}</span>`;
        const right = bits.map((bit, index) => (bit ? index + 1 : null)).filter(Boolean);
        const gridLabel = `Správně: ${right.length ? `${right.join(', ')}. otázka` : 'žádná otázka'}`;
        const medal = place && place.rank && Medaile ? (place.rank <= 3 ? Medaile.html(place.rank, { cls: 'h-6 w-6', me: true }) : '<i data-lucide="trophy" class="h-4 w-4 shrink-0 text-gold-300"></i>') : '';
        const grid = `<span data-${kind}-grid role="img" aria-label="${esc(gridLabel)}" class="flex justify-center gap-1">${bits.map(cell).join('')}</span>`;
        return `
                <div data-${kind}-card class="shrink-0 rounded-[1.5rem] bg-gradient-to-br from-brand-600 to-brand-900 p-4 text-center text-white shadow-lg short:p-3">
                    <div class="short:flex short:items-center short:gap-3 short:text-left">
                        ${badge}${art(`sova-${poseFor(summary.correct)}`, 'mx-auto -mt-1 h-20 w-20 short:mx-0 short:mt-0')}
                        <div class="min-w-0 flex-1">
                            <p class="mt-1 text-xs font-black uppercase tracking-widest text-white/80 short:mt-0 short:text-[11px] short:tracking-wider">${esc(title)}</p>${sub}
                            <p data-${kind}-score class="mt-0.5 text-4xl font-black tabular-nums short:text-3xl">${esc(pointsWord(summary.score))}</p>
                            <p data-${kind}-correct class="mt-0.5 text-sm font-bold text-white/90">${summary.correct}/${QUESTIONS} správně · čas ${esc(formatTime(summary.time_ms))}</p>
                        </div>
                    </div>
                    ${place ? `<p data-${kind}-my-place class="mt-2 flex min-h-[2rem] flex-wrap items-center justify-center gap-x-2 rounded-xl bg-white/10 px-2 py-1 text-[13px] font-bold leading-tight text-white/90">${place.rank ? `<span class="inline-flex items-center gap-1.5">${medal}<b class="font-black text-white">${place.rank}. místo z ${esc(place.total === 1 ? '1 hráče' : `${place.total} hráčů`)}</b></span>${place.gap ? ` <span class="text-white/85">${esc(place.gap)}</span>` : ''}` : 'Načítám pořadí'}</p>` : ''}
                    ${answers ? `<button type="button" data-action="${answers}" class="mt-2 block w-full rounded-xl bg-white/10 px-2 pb-1.5 pt-2 ring-1 ring-white/20 active:scale-[0.99]">
                        ${grid}
                        <span class="mt-1 flex items-center justify-center gap-1 text-[13px] font-black">Moje odpovědi<i data-lucide="chevron-right" class="h-4 w-4"></i></span>
                    </button>` : `<div class="mt-2 rounded-xl bg-white/10 p-2 ring-1 ring-white/20">${grid}</div>`}
                    ${note ? `<p class="mt-2 text-[12px] font-semibold text-white/85">${esc(note)}</p>` : ''}
                    ${xp ? `<div class="mt-2">${xp}</div>` : ''}
                </div>`;
    };
    // Výsledek: karta (cardHtml), sdílení, série s odkazem Minulé dny (pastLink), pořadí (přihlášený) nebo pozvánka k přihlášení (host).
    // Pořadí je dlouhý seznam, Zpět domů a další hra dne (next(třídy) → HTML tlačítka, app.js) proto zůstávají dole lepkavě vidět.
    // rank = { rank, total } uložené u pokusu, dokud se pořadí nenačte
    const resultHtml = ({ day, summary, xp = null, streak = 0, best = 0, guest = false, canLogin = false, ranking = null, rank = null, closed = false, pending = false, freezes = '', pastLink = false, next = null }, h) => {
        const board = ranking ? ranking.board : false;
        const place = !ranking ? null : board && board.me ? { rank: board.me.rank, total: board.total, gap: gapText(board) } : board === null || board === undefined ? (rank && rank.rank ? rank : {}) : null;
        const login = guest && canLogin;
        const onward = next ? next(`${login ? SECONDARY : PRIMARY.replace('w-full ', '')} min-w-0 flex-1`) : '';
        return `
            <div id="quiz-result" class="fade-in flex min-h-full w-full flex-col gap-3 bg-slate-50 p-4 pb-6 short:gap-2 dark:bg-slate-900">
                ${cardHtml({ title: `Kvíz dne · ${formatDay(day, true)}`, summary, place, note: closed ? 'Kvíz nebyl dohraný, počítá se, jak stál.' : pending ? 'Výsledek čeká na odeslání, zkusím to znovu.' : '', xp: xp ? h.xpLine(xp) : '' })}
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-action="quiz-share" class="${SECONDARY}"><i data-lucide="share-2" class="h-4 w-4 shrink-0"></i> Sdílet výsledek</button>
                    <button type="button" data-action="quiz-share-image" class="${SECONDARY}"><i data-lucide="image" class="h-4 w-4 shrink-0"></i> Sdílet obrázek</button>
                </div>
                <div class="flex gap-2">
                <button type="button" data-quiz-streak data-action="quiz-streak-history" aria-label="Moje série Kvízu dne: ${esc(daysWord(streak))}${best > streak ? `, nejlepší ${esc(daysWord(best))}` : ''}. Přehled dnů" class="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white p-3 text-left shadow-sm short:py-2 ring-1 ring-slate-200/70 active:scale-[0.99] dark:bg-slate-800/70 dark:ring-slate-700/70">
                    ${art('serie', 'h-10 w-10')}
                    <span class="min-w-0 flex-1"><span class="flex items-center gap-1.5 ${LABEL.replace('tracking-widest', 'tracking-wide')}">Moje série Kvízu dne${freezes}</span><span class="block text-lg font-black leading-tight text-slate-800 dark:text-slate-100">${esc(daysWord(streak))}${best > streak ? ` <span class="text-xs font-bold text-slate-500 dark:text-slate-400">· nejlepší ${esc(daysWord(best))}</span>` : ''}</span></span>
                    <i data-lucide="chevron-right" class="h-5 w-5 shrink-0 text-brand-700 dark:text-brand-300"></i>
                </button>
                ${pastLink ? `<button type="button" ${PAST} class="flex w-[5.25rem] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl bg-white px-1 text-center text-[12px] font-bold leading-tight text-slate-700 shadow-sm ring-1 ring-slate-200/70 active:scale-[0.99] dark:bg-slate-800/70 dark:text-slate-200 dark:ring-slate-700/70"><i data-lucide="calendar-range" class="h-5 w-5 text-brand-700 dark:text-brand-300"></i> Minulé dny</button>` : ''}
                </div>
                ${guest ? `
                    <div data-quiz-login class="flex flex-col items-center gap-2 rounded-[1.4rem] bg-white p-4 text-center shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700/70">
                        ${art('sova-vyzva', 'h-16 w-16')}
                        <p class="text-base font-black text-slate-800 dark:text-slate-100">Přihlas se a uvidíš se v pořadí</p>
                        <p class="text-sm leading-snug text-slate-600 dark:text-slate-300">${canLogin ? 'Po přihlášení se dnešní výsledek zapíše do pořadí (pokud na účtu dnešní výsledek ještě není) a porovnáš se s přáteli.' : 'Pořadí je jen pro přihlášené hráče.'}</p>
                        ${canLogin ? `<button type="button" data-action="quiz-login" class="${PRIMARY}"><i data-lucide="log-in" class="h-5 w-5"></i> Přihlásit se přes Google</button>` : ''}
                    </div>` : ranking ? rankingHtml(ranking, h) : ''}
                <div class="sticky bottom-0 z-10 -mx-4 -mb-6 mt-auto flex gap-2 bg-slate-50/95 px-4 pb-6 pt-2 backdrop-blur short:pb-3 dark:bg-slate-900/95"><button type="button" data-action="quiz-home" class="${onward ? `${SECONDARY} shrink-0 px-3` : login ? SECONDARY.replace('px-2 py-2.5 text-sm', 'w-full px-4 py-3 text-base') : PRIMARY}"><i data-lucide="house" class="h-5 w-5 shrink-0"></i> ${onward ? '<span class="sr-only">Zpět </span>Domů' : 'Zpět domů'}</button>${onward}</div>
            </div>`;
    };

    return {
        QUESTIONS, MAX_POINTS, MAX_SCORE, DIFFICULTY, CHAIN_DEPTH, COMPLETE_XP, PERFECT_XP, STREAK_XP, STREAK_XP_CAP, KEY,
        isDay, addDays, pragueDay, formatDay, formatTime, pointsWord, daysWord, hash32, seededRandom, seedFor, questionSeed,
        slotsFor, tiersOf, weightedCategory, pickFor, pickOn, around, levelsOn, previousPicks, planDay,
        summarize, bitsOf, emojiGrid, shareText, poseFor, streakOf, bestStreakOf, xpFor,
        PARTNER_MAX_LEVEL, partnerUsed, partnerAllowed, partnerBlocksHint, pointsWith,
        parseState, newAttempt, attemptSummary, rollover, playedDays, startDay, nextIndex, unsentAttempt, retryDelay,
        INTRO_FOOT, homeTile, introHtml, placeHtml, gapText, cardHtml, rankingHtml, resultHtml
    };
});
