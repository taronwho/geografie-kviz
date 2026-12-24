// Hádej: společná logika her Hádej, co jsem (hadej-co.js) a Hádej, kde jsem (hadej-kde.js). Bez DOMu: dny, semínka, našeptávač
// nad známými věcmi, napsaný tip mimo data hry (špatný tip ['t', text]), skóre pro pořadí dne (body × 1000 + sekundy), uložený stav
// (hra dne s historií 60 dní, rozehraná hra, dnešní XP volné hry se stropem) a XP podle vzoru Vah. Každá hra si přes make(config)
// vyrobí vlastní sadu funkcí nad svým klíčem v úložišti.
// Testy: tests/hadej.test.js. Popis: docs/sovicka/66-hadej.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = api;
    else root.MudrlantHadej = api;
})(typeof self !== 'undefined' ? self : this, (core) => {
    'use strict';
    const { normalizeAnswer, createSeededRandom, shuffle } = core;

    const HISTORY_DAYS = 60;
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const dayNumber = (day) => { const [y, m, d] = String(day).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
    const shiftDay = (day, count) => new Date((dayNumber(day) + count) * 86400000).toISOString().slice(0, 10);
    // Pořadí skupin hry dne se točí od pevného dne (stejné pro všechny hráče)
    const ROTATION_FROM = '2026-12-21';
    const rotationIndex = (day, length) => ((dayNumber(day) - dayNumber(ROTATION_FROM)) % length + length) % length;

    const NBSP = '\u00a0';
    const num = (value) => String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    const word = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
    const plural = (n, one, few, many) => `${n}${NBSP}${word(n, one, few, many)}`;

    // --- Našeptávač: známé věci podle jména (předpona slova má přednost, pak část jména), bez diakritiky ---
    // entry: { q, n, label } → { q, n, label, key, words }
    const indexEntry = (entry) => {
        const key = normalizeAnswer(entry.n);
        return { ...entry, key, words: key.split(' ') };
    };
    const buildIndex = (entries) => entries.map(indexEntry);
    // Levenshteinova vzdálenost se stropem: nad most vrátí most + 1 (rychlé odmítnutí vzdálených jmen)
    const editDistance = (a, b, most = 2) => {
        if (Math.abs(a.length - b.length) > most) return most + 1;
        let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
        for (let i = 1; i <= a.length; i++) {
            const row = [i];
            let low = i;
            for (let j = 1; j <= b.length; j++) {
                row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                if (row[j] < low) low = row[j];
            }
            if (low > most) return most + 1;
            prev = row;
        }
        return prev[b.length];
    };
    // Rejstřík s jinými jmény (index.jmena, jen Hádej, kde jsem: hadej-kde-jmena.js) hledá sám
    const suggest = (index, text, limit = 6, skip = new Set()) => {
        if (index && index.jmena) return index.jmena.suggest(text, limit, skip);
        const query = normalizeAnswer(text);
        if (!query) return [];
        const scored = [];
        for (const entry of index) {
            if (skip.has(entry.q)) continue;
            let score = -1;
            if (entry.key === query) score = 0;
            else if (entry.key.startsWith(query)) score = 1;
            else if (entry.words.some(part => part.startsWith(query))) score = 2;
            else if (query.length >= 3 && entry.key.includes(query)) score = 3;
            if (score >= 0) scored.push({ entry, score });
        }
        // Překlep (nic jiného nesedí): jméno nebo jeho začátek stejně dlouhý jako dotaz se liší nejvýš o jedno písmeno (od 8 znaků o dvě)
        if (!scored.length && query.length >= 4) {
            const most = query.length >= 8 ? 2 : 1;
            for (const entry of index) {
                if (skip.has(entry.q)) continue;
                const near = Math.min(editDistance(query, entry.key, most), editDistance(query, entry.key.slice(0, query.length), most));
                if (near <= most) scored.push({ entry, score: 4 + near });
            }
        }
        scored.sort((a, b) => a.score - b.score || (a.entry.rank || 0) - (b.entry.rank || 0) || a.entry.n.length - b.entry.n.length || a.entry.n.localeCompare(b.entry.n, 'cs'));
        return scored.slice(0, limit).map(item => item.entry);
    };
    // Napsaný text na jednu známou věc: přesná shoda jména (jen když je jediná), jinak null (hráč vybere z nabídky)
    const resolve = (index, text) => {
        if (index && index.jmena) return index.jmena.resolve(text);
        const query = normalizeAnswer(text);
        if (!query) return null;
        const exact = index.filter(entry => entry.key === query);
        return exact.length === 1 ? exact[0] : null;
    };

    // --- Napsaný tip mimo data hry (přání hráče 21. 12. 2026): je to prostě špatný tip, v zápisu ['t', text] ---
    // Text v zápisu: bez řídicích a neviditelných znaků, mezery sloučené, oříznutý, nejvýš 60 znaků (jako pole tipu)
    const TEXT_MAX = 60;
    const cleanGuessText = (text) => Array.from(String(text ?? '').replace(/[\p{Cf}]/gu, '').replace(/[\p{Cc}\p{Z}\s]+/gu, ' ').trim())
        .slice(0, TEXT_MAX).join('').trim();
    // Klíč pro porovnání (velikost písmen ani diakritika nevadí, jako u jmen v našeptávači); '' = není co tipnout
    const guessTextKey = (text) => normalizeAnswer(cleanGuessText(text));
    const textKeys = (log) => new Set((Array.isArray(log) ? log : []).filter(entry => Array.isArray(entry) && entry[0] === 't').map(entry => guessTextKey(entry[1])));
    // Napsaný tip: null = prázdný, { entry } = známá věc, { pick } = text jde doplnit z nabídky (rozepsané jméno, překlep),
    // { used } = tenhle tip už padl (i rozepsané jméno jen už tipnutých věcí), { text, key } = tip mimo data hry (špatný tip)
    const readGuess = (index, text, skip = new Set(), said = new Set()) => {
        const clean = cleanGuessText(text);
        const key = normalizeAnswer(clean);
        if (!key) return null;
        const entry = resolve(index, clean);
        if (entry) return skip.has(entry.q) ? { used: true, entry } : { entry };
        // Část státu, kterou hra zná jen jménem (Hádej, kde jsem, hadej-kde-jmena.js)
        if (index && index.jmena && index.jmena.area(clean)) return said.has(key) ? { used: true } : { text: clean, key };
        if (suggest(index, clean, 1, skip).length) return { pick: true };
        if (said.has(key) || suggest(index, clean, 1).length) return { used: true };
        return { text: clean, key };
    };
    // Záznam ['t', text] ze zápisu: očištěný, nebo null (poškozený nebo prázdný se zahodí)
    const parseTextEntry = (entry) => {
        if (!Array.isArray(entry) || entry[0] !== 't' || typeof entry[1] !== 'string') return null;
        const text = cleanGuessText(entry[1]);
        return normalizeAnswer(text) ? ['t', text] : null;
    };

    // --- Skóre pro pořadí dne: vyřešené před nevyřešeným (vzdaným), pak méně bodů (otázek a tipů), při shodě rychlejší čas ---
    // value = (nevyřešeno ? 1 000 000 : 0) + body × 1000 + sekundy (body nejvýš 999, sekundy nejvýš 999), tedy 0 až 1 999 999
    const RANK_SECONDS_CAP = 999;
    const RANK_POINTS_MAX = 999;
    const RANK_UNSOLVED = 1000000;
    const RANK_VALUE_MAX = RANK_UNSOLVED + RANK_POINTS_MAX * 1000 + RANK_SECONDS_CAP;
    const RANK_VARIANT_RE = /^Q[0-9]{1,10}$/;
    const seconds = (ms) => Math.min(RANK_SECONDS_CAP, Math.max(0, Math.round((Number(ms) || 0) / 1000)));
    const rankValue = (points, ms, solved = true) => (solved ? 0 : RANK_UNSOLVED) + Math.min(RANK_POINTS_MAX, Math.max(0, Math.floor(Number(points) || 0))) * 1000 + seconds(ms);
    const decodeRankValue = (value) => ({ solved: value < RANK_UNSOLVED, points: Math.floor((value % RANK_UNSOLVED) / 1000), seconds: value % 1000 });

    const count = (value, max = 1e7) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);
    const QID = /^Q\d{1,10}$/;
    const LEVEL_IDS = ['easy', 'medium', 'hard'];

    // Sada funkcí jedné hry. config: { key, name (Hádej, co jsem), dailyName (hra dne), xp: { daily, bonus, practice: {easy, medium, hard},
    // practiceBonus, cap }, isBonus(points, round), bonusLabel (text nebo funkce kola, Co jsem má hranici podle sady pravidel kola),
    // parseLog(list) → log, entryText(entry) }
    const make = (config) => {
        const parsePlay = (play) => {
            if (!play || typeof play !== 'object' || !QID.test(play.q) || typeof play.seed !== 'string' || !play.seed) return null;
            if (!['daily', 'practice'].includes(play.mode) || (play.mode === 'daily' && !DAY.test(play.day))) return null;
            return {
                mode: play.mode, day: DAY.test(play.day) ? play.day : '', seed: play.seed.slice(0, 120), q: play.q,
                level: LEVEL_IDS.includes(play.level) ? play.level : 'medium', log: config.parseLog(play.log), ms: count(play.ms, 864e5)
            };
        };
        const parseEntry = (entry) => {
            if (!entry || typeof entry !== 'object' || !QID.test(entry.q)) return null;
            return { q: entry.q, points: count(entry.points, RANK_POINTS_MAX), ms: count(entry.ms, 864e5), won: Boolean(entry.won), log: config.parseLog(entry.log) };
        };
        const parse = (raw) => {
            const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
            const daily = {};
            for (const [day, entry] of Object.entries(data.daily && typeof data.daily === 'object' ? data.daily : {})) {
                const parsed = DAY.test(day) ? parseEntry(entry) : null;
                if (parsed) daily[day] = parsed;
            }
            const last = data.last && typeof data.last === 'object' ? data.last : {};
            return {
                v: 1, day: typeof data.day === 'string' && DAY.test(data.day) ? data.day : '', xp: count(data.xp, 100000),
                games: count(data.games), wins: count(data.wins), daily, play: parsePlay(data.play),
                recent: Array.isArray(data.recent) ? data.recent.filter(q => QID.test(q)).slice(-40) : [],
                last: { level: LEVEL_IDS.includes(last.level) ? last.level : 'medium' }
            };
        };
        const forDay = (state, day) => (state.day === day ? state : { ...state, day, xp: 0 });
        const xpLeftToday = (state, day) => Math.max(0, config.xp.cap - forDay(state, day).xp);
        const dailyDone = (state, day) => state.daily[day] || null;
        const dailyStreak = (state, day) => {
            let cursor = state.daily[day] ? day : shiftDay(day, -1);
            let streak = 0;
            while (state.daily[cursor] && streak < HISTORY_DAYS) { streak++; cursor = shiftDay(cursor, -1); }
            return streak;
        };
        const savePlay = (state, round) => (round.done ? { ...state, play: null } : {
            ...state, play: { mode: round.mode, day: round.day, seed: round.seed, q: round.item.q, level: round.level, log: round.log.map(entry => [...entry]), ms: round.ms }
        });
        const clearPlay = (state) => ({ ...state, play: null });
        const playFits = (play, round) => Boolean(play && round) && play.mode === round.mode && play.seed === round.seed && play.q === round.item.q
            && (play.mode !== 'daily' || play.day === round.day);

        const xpPart = (label, xp) => ({ label, xp });
        // Dohraná hra: zapíše hru dne (jen poprvé), počty a dnešní XP volné hry se stropem. Vzdání dá jen menší XP za účast.
        const finish = (stateInput, round, day) => {
            const state = forDay(parse(stateInput), day);
            if (!round.done) return { state, xp: { total: 0, parts: [], note: '' } };
            const won = Boolean(round.won);
            const recent = [...state.recent.filter(q => q !== round.item.q), round.item.q].slice(-40);
            const base = { ...state, games: state.games + 1, wins: state.wins + (won ? 1 : 0), play: null, recent };
            const bonus = won && config.isBonus(round.points, round);
            const bonusLabel = typeof config.bonusLabel === 'function' ? config.bonusLabel(round) : config.bonusLabel;
            if (round.mode === 'daily') {
                if (state.daily[round.day]) return { state: { ...state, play: null }, xp: { total: 0, parts: [], note: '' } };
                const daily = { ...state.daily, [round.day]: { q: round.item.q, points: round.points, ms: round.ms, won, log: round.log.map(entry => [...entry]) } };
                for (const key of Object.keys(daily)) if (dayNumber(key) < dayNumber(day) - HISTORY_DAYS) delete daily[key];
                const parts = won
                    ? [xpPart(`za ${config.dailyName}`, config.xp.daily), ...(bonus ? [xpPart(bonusLabel, config.xp.bonus)] : [])]
                    : [xpPart('za účast', config.xp.giveUp)];
                return { state: { ...base, daily }, xp: { total: parts.reduce((sum, part) => sum + part.xp, 0), parts, note: '' } };
            }
            const level = config.levels[round.level] || config.levels.medium;
            const room = Math.max(0, config.xp.cap - state.xp);
            const earnedParts = won
                ? [xpPart(`za kolo (${level.title})`, level.xp), ...(bonus ? [xpPart(bonusLabel, config.xp.practiceBonus)] : [])]
                : [xpPart('za účast', Math.min(level.xp, config.xp.giveUp))];
            const earned = earnedParts.reduce((sum, part) => sum + part.xp, 0);
            let left = room;
            const parts = [];
            for (const part of earnedParts) {
                const paid = Math.min(part.xp, left);
                if (paid > 0) parts.push(xpPart(paid < part.xp ? `${part.label} (dnešní strop ${config.xp.cap} XP)` : part.label, paid));
                left -= paid;
            }
            const paid = room - left;
            const note = earned > paid
                ? (paid > 0 ? `Dnešní strop ${config.xp.cap} XP za volnou hru je naplněný.` : `Dnešní strop ${config.xp.cap} XP za volnou hru je vyčerpaný, hrát můžeš dál pro radost.`)
                : '';
            return { state: { ...base, xp: state.xp + paid, last: { level: level.id } }, xp: { total: paid, parts, note } };
        };
        return { parse, parsePlay, forDay, xpLeftToday, dailyDone, dailyStreak, savePlay, clearPlay, playFits, finish };
    };

    // Náhodný výběr ze seznamu podle semínka, mimo nedávno hrané (když to jde)
    const pickSeeded = (list, seed, avoid = []) => {
        if (!list.length) return null;
        const rng = createSeededRandom(seed);
        const avoidSet = new Set(avoid);
        const fresh = list.filter(item => !avoidSet.has(item.q));
        const pool = fresh.length ? fresh : list;
        return pool[Math.floor(rng() * pool.length)];
    };
    const practiceSeed = (rng = Math.random) => Math.floor(rng() * 1e9).toString(36);

    // Hádanka dne od EASY_FROM (23. 12. 2026, přání hráče 22. 12. 2026: „primárně používej lehké na denní hádanky“): asi 4 dny z 5
    // Lehká, Střední jen občas (MEDIUM_SHARE podle semínka dne) a nikdy dva dny po sobě. Věc se neopakuje, dokud ve skupině zbývá
    // nehraná: nejdřív nehraná věc stupně dne, pak nehraná ze známých (Lehká a Střední), teprve potom znovu. Hrané se počítají od
    // START (první den archivu) včetně dnů před EASY_FROM, které zůstávají podle dřívějšího pravidla (legacy). Plán se počítá
    // postupně den po dni a pamatuje se pro data (WeakMap v hře), takže den v archivu i za rok stojí jen jeden průchod.
    const EASY_FROM = '2026-12-23';
    const MEDIUM_SHARE = 0.2;
    const dailyPlanner = ({ start, seedOf, groupOf, bucketsOf, legacy }) => {
        const picks = new Map();
        const used = new Map();
        let cursor = start;
        let lastTier = 1;
        const usedOf = (group) => { if (!used.has(group)) used.set(group, new Set()); return used.get(group); };
        const step = (day) => {
            let item = null;
            let tier = 0;
            if (day < EASY_FROM) item = legacy(day);
            else {
                const group = groupOf(day);
                const buckets = bucketsOf(group);
                const seen = usedOf(group);
                const roll = createSeededRandom(`${seedOf(day)}|stupen`)();
                tier = lastTier !== 2 && roll < MEDIUM_SHARE && buckets[2].length ? 2 : 1;
                const fresh = (list) => list.filter(entry => !seen.has(entry.q));
                const known = [...buckets[1], ...buckets[2]].sort((a, b) => a.q.localeCompare(b.q));
                const pool = [fresh(buckets[tier]), fresh(known), buckets[tier].length ? buckets[tier] : known].find(list => list.length) || [];
                item = pool.length ? pool[Math.floor(createSeededRandom(seedOf(day))() * pool.length)] : null;
                lastTier = tier;
            }
            if (item) usedOf(groupOf(day)).add(item.q);
            picks.set(day, item);
        };
        return (day) => {
            if (day < start) return legacy(day);
            while (cursor <= day) { step(cursor); cursor = shiftDay(cursor, 1); }
            return picks.get(day) || null;
        };
    };

    // Směr ze světových stran: azimut ve stupních (0 = sever, po směru hodinových ručiček) a osm stran
    const bearing = (from, to) => {
        const rad = Math.PI / 180;
        const y = Math.sin((to.lo - from.lo) * rad) * Math.cos(to.la * rad);
        const x = Math.cos(from.la * rad) * Math.sin(to.la * rad) - Math.sin(from.la * rad) * Math.cos(to.la * rad) * Math.cos((to.lo - from.lo) * rad);
        return (Math.atan2(y, x) / rad + 360) % 360;
    };
    const SIDES = [
        { id: 's', name: 'sever', to: 'na sever', arrow: '↑' }, { id: 'sv', name: 'severovýchod', to: 'na severovýchod', arrow: '↗' },
        { id: 'v', name: 'východ', to: 'na východ', arrow: '→' }, { id: 'jv', name: 'jihovýchod', to: 'na jihovýchod', arrow: '↘' },
        { id: 'j', name: 'jih', to: 'na jih', arrow: '↓' }, { id: 'jz', name: 'jihozápad', to: 'na jihozápad', arrow: '↙' },
        { id: 'z', name: 'západ', to: 'na západ', arrow: '←' }, { id: 'sz', name: 'severozápad', to: 'na severozápad', arrow: '↖' }
    ];
    const sideOf = (degrees) => SIDES[Math.round(((degrees % 360) + 360) % 360 / 45) % 8];

    return {
        HISTORY_DAYS, DAY, LEVEL_IDS, ROTATION_FROM, RANK_SECONDS_CAP, RANK_POINTS_MAX, RANK_UNSOLVED, RANK_VALUE_MAX, RANK_VARIANT_RE, SIDES,
        dayNumber, shiftDay, rotationIndex, num, word, plural, buildIndex, editDistance, suggest, resolve, rankValue, decodeRankValue, seconds,
        TEXT_MAX, cleanGuessText, guessTextKey, textKeys, readGuess, parseTextEntry, make, pickSeeded, practiceSeed, EASY_FROM, MEDIUM_SHARE, dailyPlanner, bearing, sideOf, shuffle
    };
});
