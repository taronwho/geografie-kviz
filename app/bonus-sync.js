// Postup bonusových funkcí v účtu (schéma 52, tabulka bonus_progress): přihlášený hráč nepřijde o Cestovní pas, odškrtané položky okruhů
// a Můj obor, Skládačku, Seřaď to, Jednohubku ani Statistiky pro nadšence, když vymění telefon nebo hraje na dvou zařízeních.
// Čistá logika bez DOMu a bez sítě: app.js (oddíl „Postup bonusových funkcí v účtu“) načte stav ze zařízení a z účtu, zavolá sync()
// a výsledek zapíše zpět do zařízení a (podmíněně podle čísla verze řádku) do účtu.
//
// Slučování (nic se neztratí, ani když dvě zařízení zapisují současně – server přijme zápis jen ke stejné verzi, jinak se sloučí znovu):
// - Množiny se sjednotí: poznané položky (mudrlant.learned; z nich je i odškrtávací seznam okruhu), razítka pasu, pečeti okruhů,
//   složené skládačky, odehraná Řazení dne a Skládačky dne. U data prvního získání vyhraje dřívější („dřív“ = '' je nejdřív).
// - Rekordy se berou jako maximum (nejlepší série Jednohubky, dnešní XP se stropem ve stejný den, nejčastější záměny).
// - Počítadla (odehrané hry, odpovědi a souhrny Statistik) se nesčítají naslepo: každé zařízení má v účtu svůj díl (dev[id].c) a zařízení
//   si pamatuje, kolik z cizích dílů už má v sobě započítáno (meta.base). Vlastní díl = místní − base; místní = vlastní + součet cizích.
//   Dvě zařízení hrající souběžně se tak sečtou přesně jednou. Nejvýš MAX_DEVICES zařízení má vlastní díl, starší se sloučí do gone.
//   Který svůj stav v gone má (zápis se nemusel povést), pozná zařízení podle značky v dílu (MARK).
// - Když se na zařízení střídají účty, patří počítadla v něm tomu, komu patří meta (user). Než ho jiný účet vystřídá, swap() odloží jeho
//   díl k jeho účtu (SHARES) a novému vrátí jeho vlastní (docs/sovicka/113-postup-podle-uctu.md).
// - Do účtu jdou jen agregáty: ze Statistik souhrny po dnech, tématech a okruzích, ne jednotlivé odpovědi; rozehraná hra, poslední volba
//   a „naposledy složené“ zůstávají jen v zařízení. Velikost je omezená (LIMIT bajtů JSON; server přijme nejvýš 512 KiB).
(function (root, factory) {
    // Hnízdo (nest.js) je volitelné: bez něj se část „hnizdo“ jen přenese z účtu beze změny
    const nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest || null;
    const ucet = typeof module === 'object' && module.exports ? require('./look-ucet.js') : root.MudrlantLookUcet || null;
    const api = factory(nest, ucet);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantBonusSync = api;
})(typeof self !== 'undefined' ? self : this, (Nest, Ucet) => {
    'use strict';
    const VERSION = 1;
    const META_KEY = 'mudrlant.bonussync';
    // Počítadla účtů, které zrovna nejsou na řadě: { účet: { d: id zařízení, c: vlastní díl, o: vlastní díl při posledním sloučení, b: base,
    // s: meta.sent, f: true = účet se tu ještě s účtem na serveru nesloučil, k, p = převod ze staré adresy (viz copied) } },
    // k tomu jen během výměny to: účet, který přichází na řadu
    const SHARES = 'mudrlant.bonusUcty';
    // Do účtu nejvýš tolik bajtů JSON (server: 524 288 bajtů textu jsonb, ten má po čárkách a dvojtečkách mezery navíc)
    const LIMIT = 380000;
    const MAX_DEVICES = 4;
    // Id zařízení, jejichž díl už je v gone (vrátí-li se, začne pod novým id a starý díl si nepřičte podruhé)
    const MAX_GONE_IDS = 60;
    // Značka dílu: c[MARK] = { id zařízení: součet všech čísel dílu }. Se sloučením do gone se sečte s ním (i ve starší verzi aplikace, která
    // ji nezná), takže v gone zůstane, kolik se z kterého zařízení přičetlo. Čísla dílu jen rostou, stejný součet = stejný díl
    const MARK = 'z';
    const MAX_MARKS = 200;
    const MAX_SENT = 3;
    // Stejné stropy jako v modulech (passport.js, obor.js, puzzle.js, sorting.js, statistiky.js)
    const MAX_LEARNED = 20000;
    const MAX_FIELDS = 40;
    const MAX_PUZZLES = 2000;
    const SORTING_DAYS = 62;
    const PUZZLE_DAYS = 62;
    const MAX_PAIRS = 150;
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const TOPIC = /^[a-z0-9-]{1,24}$/;
    const ITEM = /^[A-Za-z0-9:_.-]{1,40}$/;
    const QID = /^Q\d{1,12}$/;
    const KEY = /^[A-Za-z0-9_|:.-]{1,90}$/;
    const DEVICE = /^[a-z0-9]{6,24}$/;
    const CONTINENTS = ['EU', 'AS', 'AF', 'NA', 'SA', 'OC'];
    const PASSPORT_TOPICS = ['zemepis', 'vlajky'];

    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
    // Vlastní hodnota klíče (ne zděděná z Object.prototype, např. u tématu „constructor“)
    const own = (object, key) => (has(object, key) ? object[key] : undefined);
    const safeKey = (key) => KEY.test(key) && key !== '__proto__' && key !== 'constructor' && key !== 'prototype';
    const num = (value, max = 1e13) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);
    const isDay = (value) => typeof value === 'string' && DAY.test(value);
    const dayOrEmpty = (value) => value === '' || isDay(value);
    // Dřívější den; '' (den neznámý, zpětně doplněné) je nejdřív
    const earlier = (a, b) => (a === undefined ? b : b === undefined ? a : a === '' || b === '' ? '' : a < b ? a : b);
    const later = (a, b) => (a > b ? a : b);
    const bytes = (text) => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(text).length : unescape(encodeURIComponent(text)).length);
    // JSON se seřazenými klíči (porovnání, jestli se účet změnil)
    const stable = (value) => {
        if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
        if (isObject(value)) return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
        return JSON.stringify(value === undefined ? null : value);
    };
    const idList = (list, pattern, max) => (Array.isArray(list) ? [...new Set(list.filter(id => typeof id === 'string' && pattern.test(id)))].slice(-max) : []);
    // Sjednocení: pořadí z prvního seznamu, nové z druhého na konec
    const union = (a, b, max) => { const set = new Set(a); for (const id of b) set.add(id); return [...set].slice(-max); };
    const dayXp = (raw) => (isObject(raw) && isDay(raw.day) ? { day: raw.day, xp: num(raw.xp, 100000) } : { day: '', xp: 0 });
    // Dnešní XP se stropem: pozdější den vyhrává, ve stejný den větší XP (strop pak platí přes obě zařízení)
    const mergeDayXp = (a, b) => { const x = dayXp(a); const y = dayXp(b); return x.day > y.day ? x : y.day > x.day ? y : { day: x.day, xp: Math.max(x.xp, y.xp) }; };

    // --- Počítadla jako strom čísel (objekty a pole, listy čísla); sčítání, odečítání (nejméně 0) a maximum po listech ---
    const treeClean = (value, depth = 0) => {
        if (depth > 5) return undefined;
        if (Array.isArray(value)) return value.slice(0, 12).map(item => (Array.isArray(item) || isObject(item) ? treeClean(item, depth + 1) : num(item)));
        if (isObject(value)) {
            const out = {};
            for (const [key, item] of Object.entries(value)) {
                if (!safeKey(key)) continue;
                const clean = typeof item === 'number' ? num(item) : treeClean(item, depth + 1);
                if (clean !== undefined && !treeZero(clean)) out[key] = clean;
            }
            return out;
        }
        return num(value);
    };
    const treeZero = (value) => (Array.isArray(value) ? value.every(treeZero) : isObject(value) ? Object.keys(value).length === 0 : !value);
    const combine = (a, b, op) => {
        if (Array.isArray(a) || Array.isArray(b)) {
            const left = Array.isArray(a) ? a : [];
            const right = Array.isArray(b) ? b : [];
            return Array.from({ length: Math.max(left.length, right.length) }, (_, i) => combine(left[i], right[i], op));
        }
        if (isObject(a) || isObject(b)) {
            const left = isObject(a) ? a : {};
            const right = isObject(b) ? b : {};
            const out = {};
            for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
                const value = combine(left[key], right[key], op);
                if (!treeZero(value)) out[key] = value;
            }
            return out;
        }
        return op(typeof a === 'number' ? a : 0, typeof b === 'number' ? b : 0);
    };
    const add = (a, b) => combine(a, b, (x, y) => x + y);
    const sub = (a, b) => combine(a, b, (x, y) => Math.max(0, x - y));
    const max = (a, b) => combine(a, b, (x, y) => Math.max(x, y));
    const total = (tree) => (Array.isArray(tree) || isObject(tree) ? Object.values(tree).reduce((sum, item) => sum + total(item), 0) : num(tree));
    // Díl bez značky, se značkou zařízení id, a značka zařízení id v dílu (nebo v gone); 0 = není (díl ze starší verze)
    const bare = (tree) => { if (!isObject(tree)) return tree; const { [MARK]: mark, ...rest } = tree; return rest; };
    const marked = (tree, id) => { const c = bare(tree); return treeZero(c) ? c : { ...c, [MARK]: { [id]: num(total(c)) } }; };
    const markOf = (tree, id) => num(own(isObject(tree[MARK]) ? tree[MARK] : {}, id));
    // Značky v gone: nejvýš MAX_MARKS, id začíná časem vzniku, takže vypadnou nejstarší zařízení
    const trimMarks = (tree) => (isObject(tree[MARK]) && Object.keys(tree[MARK]).length > MAX_MARKS
        ? { ...tree, [MARK]: Object.fromEntries(Object.entries(tree[MARK]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-MAX_MARKS)) } : tree);
    const STATS_COUNTERS = ['days', 't', 'm', 'k', 'h', 'w', 'ms', 'g'];
    const pick = (state, keys) => { const out = {}; for (const key of keys) if (state[key] !== undefined) out[key] = state[key]; return out; };
    // Počítadla ze stavů v zařízení (chybějící modul = prázdná část)
    const countersOf = (local) => treeClean({
        stats: local.stats ? pick(local.stats, STATS_COUNTERS) : {},
        skladacka: local.skladacka ? pick(local.skladacka, ['done', 'guessed']) : {},
        sorting: local.sorting ? pick(local.sorting, ['games', 'perfect', 'cards']) : {},
        snack: local.snack ? pick(local.snack, ['played', 'correct']) : {},
        duel: local.duel ? pick(local.duel, ['wins']) : {}
    });

    // --- Části dokumentu v účtu (vše čištěné: data z účtu se berou jako cizí vstup) ---
    // Vymyšlené poznané položky ze zkoušky (nástroj Vše ve vývojářském režimu: dev0, dev1…) do účtu nepatří a z účtu se odstraní
    const TRIAL_ITEM = /^dev\d+$/;
    const withoutTrialItems = (raw) => isObject(raw)
        ? Object.fromEntries(Object.entries(raw).map(([topic, ids]) => [topic, Array.isArray(ids) ? ids.filter(id => !TRIAL_ITEM.test(id)) : ids]))
        : raw;
    const cleanLearned = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [topic, ids] of Object.entries(raw)) {
            if (!TOPIC.test(topic)) continue;
            const list = idList(Array.isArray(ids) ? ids.filter(id => !TRIAL_ITEM.test(id)) : ids, ITEM, MAX_LEARNED);
            if (list.length) out[topic] = list;
        }
        return out;
    };
    const mergeLearned = (a, b) => {
        const out = { ...a };
        for (const [topic, ids] of Object.entries(b)) out[topic] = union(own(out, topic) || [], ids, MAX_LEARNED);
        return out;
    };
    const dayMap = (raw, keyOk) => {
        const out = {};
        if (isObject(raw)) for (const [key, day] of Object.entries(raw)) if (keyOk(key) && dayOrEmpty(day)) out[key] = day;
        return out;
    };
    const mergeDayMap = (a, b) => { const out = { ...a }; for (const [key, day] of Object.entries(b)) out[key] = earlier(out[key], day); return out; };
    const cleanPassport = (raw) => {
        const v = isObject(raw) ? raw : {};
        const stamps = dayMap(v.stamps, key => QID.test(key));
        const done = dayMap(v.done, key => CONTINENTS.includes(key));
        return { stamps, done, seen: idList(v.seen, QID, 400).filter(id => has(stamps, id)), doneSeen: idList(v.doneSeen, /^[A-Z]{2}$/, 6).filter(id => has(done, id)) };
    };
    const mergePassport = (a, b) => ({
        stamps: mergeDayMap(a.stamps, b.stamps), done: mergeDayMap(a.done, b.done),
        seen: union(a.seen, b.seen, 400), doneSeen: union(a.doneSeen, b.doneSeen, 6)
    });
    const oborKey = (key) => typeof key === 'string' && key.length <= 90 && /^[a-z0-9-]{1,24}\|[^|]{1,60}$/.test(key);
    const cleanObor = (raw) => {
        const v = isObject(raw) ? raw : {};
        const fields = {};
        if (isObject(v.fields)) {
            for (const [key, field] of Object.entries(v.fields)) {
                if (!oborKey(key) || !isObject(field)) continue;
                fields[key] = { cursor: typeof field.cursor === 'string' && ITEM.test(field.cursor) ? field.cursor : null, at: num(field.at),
                    label: typeof field.label === 'string' ? field.label.slice(0, 80) : '' };
            }
        }
        return { current: typeof v.current === 'string' && has(fields, v.current) ? v.current : null, fields: trimFields(fields), seals: dayMap(v.seals, oborKey) };
    };
    const trimFields = (fields) => Object.fromEntries(Object.entries(fields).sort((x, y) => y[1].at - x[1].at).slice(0, MAX_FIELDS));
    const mergeObor = (a, b) => {
        const fields = { ...a.fields };
        // Rozehraný obor: novější pozice vyhrává
        for (const [key, field] of Object.entries(b.fields)) if (!fields[key] || field.at > fields[key].at) fields[key] = field;
        const kept = trimFields(fields);
        const current = a.current && kept[a.current] ? a.current : b.current && kept[b.current] ? b.current : null;
        return { current, fields: kept, seals: mergeDayMap(a.seals, b.seals) };
    };
    const cleanPuzzle = (raw) => {
        const v = isObject(raw) ? raw : {};
        const got = {};
        if (isObject(v.got)) for (const [variant, ids] of Object.entries(v.got)) { if (!/^[a-z]{1,12}$/.test(variant)) continue; const list = idList(ids, QID, MAX_PUZZLES); if (list.length) got[variant] = list; }
        const daily = {};
        if (isObject(v.daily)) {
            for (const [day, entry] of Object.entries(v.daily)) {
                if (isDay(day) && isObject(entry) && num(entry.moves, 10000)) {
                    daily[day] = { moves: num(entry.moves, 10000), v: typeof entry.v === 'string' && /^[a-z]{1,12}$/.test(entry.v) ? entry.v : '', id: typeof entry.id === 'string' && QID.test(entry.id) ? entry.id : '' };
                }
            }
        }
        return { got, daily: trimPuzzleDays(daily), ...dayXp(v) };
    };
    const trimPuzzleDays = (daily) => Object.fromEntries(Object.entries(daily).sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, PUZZLE_DAYS));
    // Skládačka dne je dohraná, když je dohraná kdekoli (XP za ni se pak nevyplatí podruhé); lepší výsledek = méně tahů
    const mergePuzzleDaily = (a, b) => {
        const daily = { ...a };
        for (const [day, entry] of Object.entries(b)) if (!daily[day] || entry.moves < daily[day].moves) daily[day] = entry;
        return trimPuzzleDays(daily);
    };
    const mergePuzzle = (a, b) => {
        const got = { ...a.got };
        for (const [variant, ids] of Object.entries(b.got)) got[variant] = union(own(got, variant) || [], ids, MAX_PUZZLES);
        return { got, daily: mergePuzzleDaily(a.daily, b.daily), ...mergeDayXp(a, b) };
    };
    const cleanSorting = (raw) => {
        const v = isObject(raw) ? raw : {};
        const daily = {};
        if (isObject(v.daily)) {
            for (const [day, entry] of Object.entries(v.daily)) {
                if (isDay(day) && isObject(entry) && num(entry.attempts, 1000)) daily[day] = { attempts: num(entry.attempts, 1000), spec: typeof entry.spec === 'string' && /^[a-z0-9:_-]{0,40}$/.test(entry.spec) ? entry.spec : '' };
            }
        }
        return { daily: trimDays(daily), ...dayXp(v) };
    };
    const trimDays = (daily) => Object.fromEntries(Object.entries(daily).sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, SORTING_DAYS));
    const mergeSorting = (a, b) => {
        const daily = { ...a.daily };
        // Řazení dne je dohrané, když je dohrané kdekoli (XP za něj se pak nevyplatí podruhé); lepší výsledek = méně pokusů
        for (const [day, entry] of Object.entries(b.daily)) if (!daily[day] || entry.attempts < daily[day].attempts) daily[day] = entry;
        return { daily: trimDays(daily), ...mergeDayXp(a, b) };
    };
    const cleanSnack = (raw) => { const v = isObject(raw) ? raw : {}; return { best: num(v.best, 1000000), ...dayXp(v) }; };
    const mergeSnack = (a, b) => ({ best: Math.max(a.best, b.best), ...mergeDayXp(a, b) });
    const cleanLabel = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 60) : '');
    const cleanStats = (raw) => {
        const v = isObject(raw) ? raw : {};
        const x = {};
        if (isObject(v.x)) {
            for (const [key, value] of Object.entries(v.x)) {
                if (!Array.isArray(value) || !/^[a-z0-9-]{1,24}\|[^|]{1,40}\|[^|]{1,40}$/.test(key)) continue;
                const right = cleanLabel(value[1]);
                const wrong = cleanLabel(value[2]);
                if (num(value[0]) && right && wrong) x[key] = [num(value[0], 1e7), right, wrong, isDay(value[3]) ? value[3] : ''];
            }
        }
        return { since: isDay(v.since) ? v.since : '', x: trimPairs(x) };
    };
    const trimPairs = (x) => Object.fromEntries(Object.entries(x).sort((p, q) => q[1][0] - p[1][0] || (p[1][3] < q[1][3] ? 1 : p[1][3] > q[1][3] ? -1 : 0)).slice(0, MAX_PAIRS));
    // Záměny: kolikrát = maximum (počet ze dvou zařízení se nedá rozdělit, nejčastější se ale neztratí), popisky z pozdějšího výskytu
    const mergeStats = (a, b) => {
        const x = { ...a.x };
        for (const [key, value] of Object.entries(b.x)) {
            const mine = x[key];
            if (!mine) { x[key] = value; continue; }
            const newer = value[3] > mine[3] ? value : mine;
            x[key] = [Math.max(mine[0], value[0]), newer[1], newer[2], later(mine[3], value[3])];
        }
        const since = a.since && b.since ? (a.since < b.since ? a.since : b.since) : a.since || b.since;
        return { since, x: trimPairs(x) };
    };
    // Pražský den (klíč RRRR-MM-DD) pro data problémů Hnízda, když ho volající nedal
    const pragueDay = (now) => {
        try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now)); } catch (error) { return new Date(now).toISOString().slice(0, 10); }
    };
    // Karetní duel (docs/sovicka/85-karetni-duel.md, 85.35): dnešní XP se stropem jako u Skládačky, výhry nad soupeři jsou počítadla
    // po zařízeních. Dokud duel hráči nemají, část je prázdná a do dokumentu v účtu se nezapíše
    const cleanDuel = (raw) => { const x = dayXp(raw); return x.day ? x : undefined; };
    // Stav v zařízení (mudrlant.duelXp), čísla vyplacených her zůstávají jen v něm
    const duelState = (raw) => {
        const v = isObject(raw) ? raw : {};
        return { ...dayXp(v), paid: Array.isArray(v.paid) ? v.paid.filter(id => typeof id === 'string' && id) : [], wins: treeClean(isObject(v.wins) ? v.wins : {}) };
    };
    const withAlerts = (state, today) => (Nest && Nest.withAlerts && isDay(today) ? Nest.withAlerts(state, today) : state);
    const PARTS = {
        learned: { clean: cleanLearned, merge: mergeLearned },
        passport: { clean: cleanPassport, merge: mergePassport },
        obor: { clean: cleanObor, merge: mergeObor },
        skladacka: { clean: cleanPuzzle, merge: mergePuzzle },
        sorting: { clean: cleanSorting, merge: mergeSorting },
        snack: { clean: cleanSnack, merge: mergeSnack },
        stats: { clean: cleanStats, merge: mergeStats },
        duel: { clean: cleanDuel, merge: (a, b) => cleanDuel(mergeDayXp(a, b)) },
        // Oblečení Mudrlanta: platí poslední volba (look-ucet.js, docs/sovicka/214-obleceni-v-uctu.md)
        ...(Ucet ? { obleceni: { clean: Ucet.clean, merge: (a, b) => Ucet.merge(a, b) } } : {}),
        // Hnízdo: sovičky, vejce, odměny, utracené po zařízeních a hlídání; slučuje nest.js merge (sovička se nikdy neztratí).
        // Sloučený stav dostane přepočítaná data problémů pro upozornění ze serveru (state.up, Nest.withAlerts, docs/sovicka/38-upozorneni.md)
        // k dnešku (ctx.today, pražský den); stav z účtu je má, jak je server zná, takže se do účtu zapíše i jejich samotná změna
        // Následky dnů v budoucnosti (zařízení mělo špatné datum) se před sloučením vrátí na obou stranách (mend, oddíl 107)
        ...(Nest ? { hnizdo: { clean: (raw) => Nest.forAccount(raw), merge: (a, b, { today, mend = (state) => state } = {}) => withAlerts(Nest.forAccount(Nest.merge(mend(a), mend(b), today)), today) } } : {})
    };
    const PART_IDS = Object.keys(PARTS);

    const cleanDevices = (raw) => {
        const list = [];
        if (isObject(raw)) for (const [id, entry] of Object.entries(raw)) if (DEVICE.test(id) && isObject(entry)) list.push([id, { at: num(entry.at), c: treeClean(entry.c) }]);
        return list;
    };
    // Dokument z účtu, vyčištěný; víc zařízení, než se drží, se nezahodí, ale přičte do gone (součet zůstane stejný)
    const cleanDoc = (raw) => {
        const v = isObject(raw) ? raw : {};
        const doc = { v: VERSION };
        for (const id of PART_IDS) { const part = PARTS[id].clean(v[id]); if (part) doc[id] = part; }
        let gone = treeClean(v.gone);
        let goneIds = idList(v.goneIds, DEVICE, MAX_GONE_IDS);
        const devices = cleanDevices(v.dev).sort((a, b) => b[1].at - a[1].at);
        for (const [id, entry] of devices.slice(MAX_DEVICES * 2)) { gone = add(gone, entry.c); goneIds = union(goneIds, [id], MAX_GONE_IDS); }
        doc.dev = Object.fromEntries(devices.slice(0, MAX_DEVICES * 2));
        doc.gone = gone;
        doc.goneIds = goneIds;
        return doc;
    };
    const emptyDoc = () => cleanDoc(null);

    // --- Ze stavů modulů do částí dokumentu a zpět ---
    const partsOf = (local) => ({
        learned: local.learned ? cleanLearned(local.learned) : null,
        passport: local.passport ? cleanPassport(local.passport) : null,
        obor: local.obor ? cleanObor(local.obor) : null,
        skladacka: local.skladacka ? cleanPuzzle(local.skladacka) : null,
        sorting: local.sorting ? cleanSorting(local.sorting) : null,
        snack: local.snack ? cleanSnack(local.snack) : null,
        stats: local.stats ? cleanStats(local.stats) : null,
        hnizdo: Nest && local.hnizdo ? Nest.forAccount(local.hnizdo) : null,
        duel: local.duel ? cleanDuel(local.duel) : null,
        obleceni: Ucet && local.obleceni ? Ucet.clean(local.obleceni) : null
    });
    // Sloučenou část a počítadla zapíše do stavu modulu (ostatní pole stavu zůstanou, jak jsou v zařízení)
    const applyParts = (local, merged, counters) => {
        const out = {};
        // Zbytky zkoušky v zařízení mimo zkoušku (ztracená záloha zkoušky) zmizí i ze zařízení
        if (local.learned) out.learned = mergeLearned(withoutTrialItems(local.learned), merged.learned);
        if (local.passport) {
            const before = local.passport;
            const stamps = { ...before.stamps };
            for (const [id, day] of Object.entries(merged.passport.stamps)) stamps[id] = has(stamps, id) ? earlier(stamps[id], day) : day;
            const done = { ...before.done };
            for (const [id, day] of Object.entries(merged.passport.done)) done[id] = has(done, id) ? earlier(done[id], day) : day;
            // Razítka z jiného zařízení se v pasu „nebouchnou“ jako nová: berou se jako viděná
            const arrived = Object.keys(stamps).filter(id => !has(before.stamps, id));
            const arrivedDone = Object.keys(done).filter(id => !has(before.done || {}, id));
            const filled = { ...(before.filled || {}) };
            // Z účtu přibyly poznané státy či vlajky: pas je zpětně doplní (razítko „dřív“), až se téma načte
            for (const topic of PASSPORT_TOPICS) {
                const mine = new Set((local.learned && local.learned[topic]) || []);
                if ((merged.learned[topic] || []).some(id => !mine.has(id))) delete filled[topic];
            }
            out.passport = { ...before, stamps, done, filled,
                seen: union(union(before.seen || [], merged.passport.seen, 1e6), arrived, 1e6).filter(id => has(stamps, id)),
                doneSeen: union(union(before.doneSeen || [], merged.passport.doneSeen, 6), arrivedDone, 6).filter(id => has(done, id)) };
        }
        if (local.obor) {
            const fields = { ...(local.obor.fields || {}) };
            for (const [key, field] of Object.entries(merged.obor.fields)) if (!fields[key] || field.at > (fields[key].at || 0)) fields[key] = field;
            const kept = trimFields(fields);
            const seals = { ...(local.obor.seals || {}) };
            for (const [key, day] of Object.entries(merged.obor.seals)) seals[key] = has(seals, key) ? earlier(seals[key], day) : day;
            const current = local.obor.current && kept[local.obor.current] ? local.obor.current : merged.obor.current && kept[merged.obor.current] ? merged.obor.current : null;
            out.obor = { ...local.obor, current, fields: kept, seals };
        }
        if (local.skladacka) {
            const got = { ...(local.skladacka.got || {}) };
            for (const [variant, ids] of Object.entries(merged.skladacka.got)) got[variant] = union(Array.isArray(own(got, variant)) ? got[variant] : [], ids, MAX_PUZZLES);
            const c = counters.skladacka || {};
            const daily = mergePuzzleDaily(cleanPuzzle(local.skladacka).daily, merged.skladacka.daily);
            out.skladacka = { ...local.skladacka, got, daily, ...mergeDayXp(local.skladacka, merged.skladacka), done: c.done || 0, guessed: c.guessed || 0 };
        }
        if (local.sorting) {
            const daily = { ...(local.sorting.daily || {}) };
            for (const [day, entry] of Object.entries(merged.sorting.daily)) if (!daily[day] || entry.attempts < daily[day].attempts) daily[day] = entry;
            const c = counters.sorting || {};
            out.sorting = { ...local.sorting, daily, ...mergeDayXp(local.sorting, merged.sorting), games: c.games || 0, perfect: c.perfect || 0, cards: c.cards || 0 };
        }
        if (local.snack) {
            const snack = local.snack;
            const c = counters.snack || {};
            const best = Math.max(num(snack.best), merged.snack.best);
            // Nejlepší série z jiného zařízení: tady skončená, nový rekord je až nad ní (oslava jen jednou, viz snack.js past)
            const past = merged.snack.best > num(snack.best) ? Math.max(num(snack.past), merged.snack.best) : num(snack.past);
            const played = c.played || 0;
            out.snack = { ...snack, ...mergeDayXp(snack, merged.snack), played, correct: Math.min(c.correct || 0, played), best, past: Math.min(past, best) };
        }
        if (has(local, 'obleceni')) out.obleceni = merged.obleceni || null;
        if (local.duel) out.duel = { ...local.duel, ...mergeDayXp(local.duel, merged.duel), wins: (counters.duel || {}).wins || {} };
        // Každé počítadlo Statistik se přepíše (chybějící = prázdné, parse v statistiky.js doplní nuly)
        // Hnízdo: sloučený stav, místní pole (id zařízení, dnešní trénink) zůstanou
        if (Nest && local.hnizdo) out.hnizdo = { ...merged.hnizdo, me: local.hnizdo.me || '', play: local.hnizdo.play || { d: '', n: 0 } };
        if (local.stats) out.stats = { ...local.stats, ...Object.fromEntries(STATS_COUNTERS.map(key => [key, own(counters.stats || {}, key) || {}])), since: merged.stats.since, x: mergeStats(cleanStats(local.stats), merged.stats).x };
        return out;
    };

    // --- Střídání účtů na jednom zařízení ---
    const deviceOf = (id) => (typeof id === 'string' && DEVICE.test(id) ? id : '');
    // Stavy vlastního dílu, které v účtu můžou být místo own (meta.sent, viz sync); prázdný seznam se neukládá
    const sentOf = (raw, key = 'sent') => { const list = Array.isArray(raw) ? raw.slice(0, MAX_SENT).map(item => treeClean(item)).filter(isObject) : []; return list.length ? { [key]: list } : {}; };
    const sharesOf = (raw) => Object.fromEntries(Object.entries(isObject(raw) ? raw : {}).filter(([id, entry]) => safeKey(id) && isObject(entry))
        .map(([id, entry]) => [id, { d: deviceOf(entry.d), c: treeClean(entry.c), o: treeClean(entry.o), b: treeClean(entry.b), ...sentOf(entry.s, 's'), ...(entry.f === true ? { f: true } : {}), ...(entry.k === true ? { k: true } : {}), ...fromOf(entry.p) }]));
    // Převod hry na novou adresu (prenos.js, docs/sovicka/158-prevod-na-novou-adresu.md): obě adresy jsou pro účet dvě zařízení. Převzatá
    // počítadla mají značku copy (odložený díl k) a při prvním zařazení (copied) se z nich stane opsaný díl starého zařízení
    // (from: [{ d: jeho id, c: stav při převodu }], v odloženém dílu p). Nová adresa pak pod vlastním id počítá jen to, co se nahraje na ní.
    // Opsaný díl se do účtu doplní zařízení, od kterého je (sync), takže se nic nespočítá dvakrát, ani když se hraje dál i na staré adrese
    const fromList = (raw) => (Array.isArray(raw) ? raw.slice(0, MAX_DEVICES).filter(isObject).map(item => ({ d: deviceOf(item.d), c: treeClean(item.c) || {} })).filter(item => item.d && !treeZero(item.c)) : []);
    const fromOf = (raw, key = 'p') => { const list = fromList(raw); return list.length ? { [key]: list } : {}; };
    const copied = (local, meta, newDevice = makeDevice) => {
        if (!isObject(meta) || meta.copy !== true) return null;
        const device = deviceOf(meta.device);
        const base = treeClean(meta.base) || {};
        const here = sub(countersOf(local), base);
        const next = { v: VERSION, device: newDevice(), ...(typeof meta.user === 'string' && meta.user ? { user: meta.user } : {}) };
        // Účet, který se na starém zařízení ještě nesloučil (fresh): kolik z jeho dílu už v účtu je, se neví, a nic se nesmí ztratit
        if (!device || meta.fresh === true) return { ...next, base, own: {}, ...fromOf(meta.from, 'from') };
        return { ...next, base: add(base, here), own: {}, ...fromOf([...fromList(meta.from), { d: device, c: here }], 'from') };
    };
    // Vlastní díl here (na zařízení device) a dřív odložený díl téhož účtu. Stejné zařízení = větší z obou (nic neubude ani se nezdvojí),
    // jiné = přidá se jen to, co se do účtu ještě neposlalo
    const joinShare = (here, kept, device) => (kept.d && kept.d === device ? max(here, kept.c) : add(here, sub(kept.c, kept.o)));
    // Počítadla v zařízení na řadu pro přihlášený účet user. local() = stavy modulů s počítadly (jako u sync), shares = SHARES.
    // Vrací null, když se nic nestřídá (vždy, když je na zařízení jen jeden účet), jinak { local, meta, both, shares }: nejdřív se uloží both
    // (odložené díly obou účtů a značka to), pak local a meta a nakonec shares. Když se both neuloží, nesmí se změnit nic. Přeruší-li se
    // výměna později, je v zařízení směs obou: podle značky se pozná a platí odložené díly, takže se dá zopakovat
    // fresh = účet je tu poprvé: jeho starší díl z tohoto zařízení může být v účtu, sync() k němu přičte, co tu mezitím nahrál
    const swap = ({ local = () => ({}), meta = null, shares = null, user = '' } = {}) => {
        const metaIn = isObject(meta) ? meta : {};
        const from = typeof metaIn.user === 'string' ? metaIn.user : '';
        const all = sharesOf(shares);
        const kept = own(all, user);
        if (!user || (from === user || !from ? !kept : false)) return null;
        const { [user]: taken, ...rest } = all;
        const states = local();
        const device = deviceOf(metaIn.device);
        const to = isObject(shares) && typeof shares.to === 'string' ? shares.to : '';
        const torn = to && to !== from ? own(all, from) : undefined;
        // Přerušilo se to až po zápisu meta: díl účtu, který přišel na řadu, už v zařízení je, jen se uklidí
        if (from === user && to === from) return { local: states, meta: metaIn, both: rest, shares: rest };
        const base = treeClean(metaIn.base);
        const here = sub(countersOf(states), base);
        const first = (share) => ({ ...sentOf(share.s), ...(share.f ? { fresh: true } : {}), ...(share.k ? { copy: true } : {}), ...fromOf(share.p, 'from') });
        const done = (counters, nextMeta, others = rest) => ({ local: applyParts(states, partsOf(states), counters), meta: { v: VERSION, ...nextMeta, user }, both: { ...all, ...others, to: user }, shares: others });
        // Účet, který už na řadě je, má ještě odložený díl (hrálo se ve starší verzi aplikace, která střídat neumí)
        if (from === user) return done(add(torn ? kept.c : joinShare(here, kept, device), base), { ...metaIn, device });
        // Host na zařízení, kde účet už hrál (mezitím se smazal jiný účet): co host nahrál, přibude k dílu účtu
        // (host z převodu má v base opsaný stav ze staré adresy, ten k účtu patří taky)
        if (!from) return done(add(here, add(add(kept.c, kept.b), base)), { device: kept.d, base: add(kept.b, base), own: kept.o, ...first(kept), ...fromOf([...fromList(kept.p), ...fromList(metaIn.from)], 'from') });
        const before = to === from ? undefined : own(all, from);
        const others = { ...rest, [from]: torn || { d: device, c: before ? joinShare(here, before, device) : here, o: treeClean(metaIn.own), b: base, ...sentOf(metaIn.sent, 's'), ...(metaIn.fresh === true ? { f: true } : {}), ...fromOf(metaIn.from) } };
        return kept ? done(add(kept.c, kept.b), { device: kept.d || device, base: kept.b, own: kept.o, ...first(kept) }, others) : done({}, { device, base: {}, own: {}, fresh: true }, others);
    };

    // První přihlášení: co je v zařízení, patří od té chvíle účtu user, i když účet ještě neodpověděl (jinak by si to vzal, kdo přijde po něm).
    // Vrací meta s majitelem, nebo null, když už ho má
    const claim = (meta, user) => (user && !(isObject(meta) && meta.user) ? { ...(isObject(meta) ? meta : {}), v: VERSION, user } : null);

    // Host na telefonu, kde má účet postup odložený (postup-ucty.js): sbírky se sjednotí, rekordy jsou maximum a počítadla se sečtou, protože
    // se hrálo zvlášť. local, guest = stavy z parse modulů jako u sync. Meta účtu se nemění, přidané hry jsou jeho vlastní, ještě neodeslané
    const join = (local, guest) => {
        const [mine, other] = [partsOf(local), partsOf(guest)];
        const merged = Object.fromEntries(PART_IDS.filter(id => id !== 'hnizdo').map(id => [id, mine[id] && other[id] ? PARTS[id].merge(mine[id], other[id]) : mine[id] || other[id] || PARTS[id].clean(null)]));
        return applyParts({ ...local, hnizdo: null }, merged, add(countersOf(local), countersOf(guest)));
    };

    // --- Sloučení zařízení s účtem ---
    // local = { learned, passport, obor, skladacka, sorting, snack, stats, hnizdo, duel } (stavy z parse modulů, null = modul chybí; jeho část v účtu zůstane)
    // remote = dokument z účtu (nebo null), meta = mudrlant.bonussync ({ device, user, base }), user = id účtu, today = pražský den
    // (data problémů Hnízda pro upozornění; bez něj se vezme z now)
    // Vrací { local: nové stavy modulů, doc: dokument do účtu, upload: liší se od účtu, tooBig: nevejde se, meta: nové meta }
    const sync = ({ local = {}, remote = null, meta = null, user = '', now = Date.now(), newDevice, today = '', mend } = {}) => {
        const doc = cleanDoc(remote);
        const metaIn = isObject(meta) ? meta : {};
        const sameUser = metaIn.user === user;
        let device = deviceOf(metaIn.device);
        // base patří k účtu. Bez meta (první přihlášení) se všechno v zařízení bere jako vlastní: co hráč nahrál bez účtu, mu zůstane.
        // Počítadla, která patří jinému účtu (na řadu ho měl dát swap), se do tohohle nikdy nezapočítají
        const foreign = Boolean(metaIn.user) && !sameUser;
        // Opsané díly ze staré adresy: jejich zařízení se do účtu doplní aspoň tenhle stav. Pamatují se, dokud je účet nemá (zápis se nemusí
        // povést). Zařízení, které už je v gone, tam svůj díl má
        const from = foreign ? [] : fromList(metaIn.from);
        const devs = { ...doc.dev };
        const owed = from.filter(({ d, c }) => {
            if (!has(devs, d) && (doc.goneIds.includes(d) || markOf(doc.gone, d))) return false;
            const was = has(devs, d) ? bare(devs[d].c) : {};
            const next = max(was, c);
            if (stable(next) === stable(was)) return false;
            devs[d] = { at: has(devs, d) ? devs[d].at : now, c: marked(next, d) };
            return true;
        });
        let base = sameUser || from.length ? treeClean(metaIn.base) : {};
        const tried = sameUser ? [treeClean(metaIn.own), ...(sentOf(metaIn.sent).sent || [])] : [];
        // Jiné zařízení přičetlo můj dlouho nehraný díl do gone: ten díl je teď „cizí“ a zařízení pokračuje pod novým id. Přičetl se stav,
        // který byl v účtu, a poslední zápis se povést nemusel: který to byl, řekne značka. Co v něm nebylo, zůstane vlastní
        if (device && sameUser && (doc.goneIds.includes(device) || markOf(doc.gone, device)) && !has(doc.dev, device)) {
            const mark = markOf(doc.gone, device);
            const larger = tried.filter(c => markOf(c, device) >= mark).sort((a, b) => markOf(a, device) - markOf(b, device));
            base = add(base, bare(mark && larger.length ? larger[0] : tried.find(c => markOf(c, device) === mark) || tried[0]));
            device = '';
        }
        if (!device) device = newDevice ? newDevice() : makeDevice();
        const mine = own(doc.dev, device);
        const here = foreign ? {} : sub(countersOf(local), base);
        const ownCounters = (sameUser && metaIn.fresh === true ? add : max)(here, mine ? bare(mine.c) : {});
        let gone = doc.gone;
        const others = Object.entries(devs).filter(([id]) => id !== device).sort((a, b) => b[1].at - a[1].at);
        let goneIds = doc.goneIds;
        for (const [id, entry] of others.slice(MAX_DEVICES - 1)) { gone = add(gone, entry.c); goneIds = union(goneIds, [id], MAX_GONE_IDS); }
        const kept = others.slice(0, MAX_DEVICES - 1);
        const othersSum = kept.reduce((sum, [, entry]) => add(sum, entry.c), gone);
        const counters = add(ownCounters, othersSum);
        const parts = partsOf(local);
        const merged = {};
        const ctx = { today: isDay(today) ? today : pragueDay(now), mend };
        for (const id of PART_IDS) { const part = parts[id] ? PARTS[id].merge(parts[id], doc[id], ctx) : doc[id]; if (part) merged[id] = part; }
        const ownSame = mine && stable(bare(mine.c)) === stable(ownCounters);
        const share = marked(ownCounters, device);
        // Dokud účet nepotvrdí poslední díl (own), může v něm být ten, který je tam teď, nebo některý z dřívějších zápisů bez odpovědi
        const seen = mine ? mine.c : {};
        const sent = [seen, ...tried.filter(c => markOf(c, device) > markOf(seen, device))].filter((c, i, all) => markOf(c, device) !== markOf(share, device) && all.findIndex(x => markOf(x, device) === markOf(c, device)) === i);
        // Zařízení bez vlastních počítadel (a bez záznamu v účtu) se do dev nezapisuje
        const dev = Object.fromEntries(kept);
        if (mine || !treeZero(ownCounters)) dev[device] = { at: ownSame ? mine.at : now, c: share };
        const next = { v: VERSION, ...merged, dev, gone: trimMarks(gone), goneIds };
        // Příliš velký dokument: nejdřív bez záměn Statistik, jinak se do účtu nezapíše (zařízení si sloučená data nechá)
        let tooBig = bytes(JSON.stringify(next)) > LIMIT;
        if (tooBig) { next.stats = { ...next.stats, x: {} }; tooBig = bytes(JSON.stringify(next)) > LIMIT; }
        return {
            local: applyParts(local, merged, counters), doc: next, upload: !tooBig && stable(next) !== stable(doc), tooBig,
            meta: { v: VERSION, device, user, base: bare(othersSum), own: share, ...sentOf(sent), ...fromOf(owed, 'from') }
        };
    };
    const makeDevice = () => {
        let text = '';
        try {
            const random = new Uint8Array(9);
            (typeof crypto !== 'undefined' ? crypto : require('node:crypto').webcrypto).getRandomValues(random);
            text = Array.from(random, value => (value % 36).toString(36)).join('');
        } catch (e) { text = Math.random().toString(36).slice(2, 11); }
        return `d${Date.now().toString(36)}${text}`.slice(0, 24).toLowerCase();
    };

    return { VERSION, META_KEY, SHARES, LIMIT, MAX_DEVICES, PART_IDS, duelState, stable, bytes, treeClean, add, sub, max, countersOf, cleanDoc, emptyDoc, partsOf, applyParts, swap, claim, copied, join, sync, makeDevice };
});
