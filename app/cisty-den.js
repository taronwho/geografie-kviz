// Čistý den (docs/sovicka/77-cisty-den.md, SQL bloky 92 a 96): hráč za pražský den dohraje všechny hry dne, splní potřeby tvorů
// v Hnízdě a odklikne všechna upozornění. Jednou za den pak přijde oslava s malou odměnou podle serveru (od bloku 96 peříčka a předměty
// do Hnízda, občas Pískový balíček jen s kartami, za 60, 120 a 360 čistých dnů v řadě lepší balíček; starší dny peříčka a každý
// 7. den v řadě balíček), den dostane razítko v kalendáři a za čistou neděli se odemkne tapeta. Čistá logika bez DOMu: stav podmínek,
// místní záznam dnů (host, čekající zápis na server), série, měsíc v kalendáři a výběr tvorů pro oslavu a tapetu.
// Okno, panel na záložce Dnes a zápis na server dělá cisty-den-ui.js. Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.CistyDen = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.cistyDen';
    // Za kolik čistých dnů v řadě byl balíček karet do schématu 95 (server: clean_days.pack = streak % 7 = 0, jen starší dny)
    const PACK_EVERY = 7;
    // Peříčka dne: 20 / 30 / 40 do schématu 95, od bloku 96 10 / 15 / 20
    const FEATHERS = [10, 15, 20, 30, 40];
    // Předměty dne od bloku 96 (clean_day_gifts; 'ozdoba' = ozdoba mimo sezónu, konkrétní vybere Hnízdo) a nejvyšší počet kusů
    const ITEMS = ['vetvicky', 'mech', 'vlna', 'vitaminy', 'zlaty-pamlsek', 'teply-kamen', 'lekarnicka', 'pomocnik-babicka-sova', 'ozdoba'];
    const ITEM_MAX = 9;
    // Balíček dne od bloku 96 (clean_days.pk): Pískový občas, milníky série 60, 120 a 360 čistých dnů v řadě (názvy jako
    // nest-karty.js LEAGUE_PACKS); starší balíček každý 7. den je Blankytný
    const PACKS = { karty: 'Pískový balíček', m60: 'Bronzový balíček', m120: 'Ametystový balíček', m360: 'Duhový balíček' };
    const OLD_PACK = 'Blankytný balíček';
    const MILESTONES = [60, 120, 360];
    // Kolik dnů zpět si aplikace pamatuje (kalendář sahá dál přes server)
    const KEEP_DAYS = 400;
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
    const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
    const MONTHS_GEN = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
    const WEEKDAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];

    const isDay = (value) => typeof value === 'string' && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
        && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const toDate = (day) => new Date(`${day}T00:00:00Z`);
    const addDays = (day, delta) => {
        const date = toDate(day);
        date.setUTCDate(date.getUTCDate() + delta);
        return date.toISOString().slice(0, 10);
    };
    // 0 = neděle … 6 = sobota
    const weekday = (day) => toDate(day).getUTCDay();
    const daysIn = (month) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();

    // --- Místní stav { v: 1, u: majitel ('host' nebo id účtu), days: { den: { f, s, p, i, k, srv } }, seen: den oslavy, kind: poslední animace } ---
    // days: srv = den potvrzený serverem (f peříčka, s série, p balíček starších dnů, i předměty { id: kusy }, k balíček dne od bloku 96);
    // bez srv = jen místní záznam (host, nebo zápis na server čeká)
    const cleanItems = (raw) => {
        const out = {};
        if (!isObject(raw)) return out;
        for (const id of ITEMS) { const n = Number(raw[id]); if (Number.isInteger(n) && n >= 1 && n <= ITEM_MAX) out[id] = n; }
        return out;
    };
    const cleanEntry = (raw) => {
        if (!isObject(raw)) return null;
        const out = {};
        if (raw.srv === 1) {
            out.srv = 1;
            if (FEATHERS.includes(raw.f)) out.f = raw.f;
            if (Number.isInteger(raw.s) && raw.s > 0 && raw.s <= 100000) out.s = raw.s;
            if (raw.p === 1) out.p = 1;
            const items = cleanItems(raw.i);
            if (Object.keys(items).length) out.i = items;
            if (typeof raw.k === 'string' && PACKS[raw.k]) out.k = raw.k;
        }
        return out;
    };
    const parse = (raw) => {
        const src = isObject(raw) ? raw : {};
        const days = {};
        if (isObject(src.days)) {
            const keys = Object.keys(src.days).filter(isDay).sort().slice(-KEEP_DAYS);
            for (const day of keys) { const e = cleanEntry(src.days[day]); if (e) days[day] = e; }
        }
        return {
            v: 1,
            u: typeof src.u === 'string' ? src.u.slice(0, 64) : '',
            days,
            seen: isDay(src.seen) ? src.seen : '',
            kind: typeof src.kind === 'string' ? src.kind.replace(/[^a-z0-9-]/g, '').slice(0, 40) : ''
        };
    };
    // Stav pro majitele: jiný účet (nebo host po odhlášení) začíná s prázdným záznamem, aby se dny různých hráčů nemíchaly
    const forUser = (raw, owner) => {
        const state = parse(raw);
        const u = String(owner || 'host');
        return state.u === u ? state : { v: 1, u, days: {}, seen: '', kind: state.kind };
    };
    // Místní záznam čistého dne (host, nebo dřív, než odpoví server)
    const markLocal = (raw, day) => {
        const state = parse(raw);
        if (!isDay(day) || state.days[day]) return state;
        return parse({ ...state, days: { ...state.days, [day]: {} } });
    };
    const markSeen = (raw, day, kind = '') => parse({ ...parse(raw), seen: day, ...(kind ? { kind } : {}) });
    // Řádky ze serveru (clean_days_list().days: [{ d, f, s, p[, i][, k] }], nebo odpověď claim_clean_day { day, feathers, streak, pack,
    // items, pk }). full = rozsah from–to celý ze serveru: místní nepotvrzené dny v něm zmizí (kromě dneška, ten může čekat na zápis)
    const rowOf = (row) => {
        if (!isObject(row)) return null;
        const day = row.d || row.day;
        if (!isDay(day)) return null;
        const f = Number(row.f !== undefined ? row.f : row.feathers);
        const s = Number(row.s !== undefined ? row.s : row.streak);
        const p = row.p !== undefined ? row.p : row.pack;
        const k = row.k !== undefined ? row.k : row.pk;
        return { day, f: FEATHERS.includes(f) ? f : 0, s: Number.isInteger(s) && s > 0 ? s : 0, p: p === true || p === 1,
            i: cleanItems(row.i !== undefined ? row.i : row.items), k: typeof k === 'string' && PACKS[k] ? k : '' };
    };
    const applyServer = (raw, rows, range = null, today = '') => {
        const state = parse(raw);
        const days = { ...state.days };
        if (range && isDay(range.from) && isDay(range.to)) {
            for (const day of Object.keys(days)) if (day >= range.from && day <= range.to && !days[day].srv && day !== today) delete days[day];
        }
        for (const row of (Array.isArray(rows) ? rows : [rows]).map(rowOf).filter(Boolean)) {
            days[row.day] = { srv: 1, ...(row.f ? { f: row.f } : {}), ...(row.s ? { s: row.s } : {}), ...(row.p ? { p: 1 } : {}),
                ...(Object.keys(row.i).length ? { i: row.i } : {}), ...(row.k ? { k: row.k } : {}) };
        }
        return parse({ ...state, days });
    };
    const isClean = (state, day) => Boolean(parse(state).days[day]);
    // Dny čekající na zápis na server: místní záznam bez potvrzení
    const pending = (state) => { const days = parse(state).days; return Object.keys(days).filter(day => !days[day].srv); };

    // --- Série: čisté dny po sobě končící daným dnem; dnešní série platí i včerejší, dokud dnešek neskončil ---
    const streakAt = (state, day) => {
        const days = parse(state).days;
        let n = 0;
        for (let d = day; isDay(d) && days[d]; d = addDays(d, -1)) n += 1;
        return n;
    };
    const streakNow = (state, today) => (isClean(state, today) ? streakAt(state, today) : streakAt(state, addDays(today, -1)));
    // Kolik čistých dnů zbývalo do balíčku do schématu 95 (série 7, 14 …): po balíčku zase 7
    const untilPack = (streak) => PACK_EVERY - (Math.max(0, Number(streak) || 0) % PACK_EVERY);
    // Další milník série (60, 120, 360) a kolik čistých dnů do něj zbývá; za 360 už žádný ({ at: 0, left: 0 })
    const nextMilestone = (streak) => {
        const n = Math.max(0, Number(streak) || 0);
        const at = MILESTONES.find(m => m > n) || 0;
        return { at, left: at ? at - n : 0 };
    };
    // Celé čisté měsíce (každý den měsíce čistý); odznak Čistý měsíc (quiz-core.js skupina cisty-mesic)
    const fullMonths = (state) => {
        const days = parse(state).days;
        const count = {};
        for (const day of Object.keys(days)) count[day.slice(0, 7)] = (count[day.slice(0, 7)] || 0) + 1;
        return Object.keys(count).filter(month => count[month] === daysIn(month)).length;
    };
    // Tapeta: za každou čistou neděli jedna (tvorové a domov podle dneška); seznam čistých nedělí v měsíci od nejnovější
    const sundays = (state, month = '') => Object.keys(parse(state).days).filter(day => weekday(day) === 0 && (!month || day.slice(0, 7) === month)).sort().reverse();

    // --- Kalendář ---
    const formatDay = (day) => (isDay(day) ? `${Number(day.slice(8, 10))}. ${Number(day.slice(5, 7))}.` : '');
    const longDay = (day) => (isDay(day) ? `${WEEKDAYS[weekday(day)]} ${Number(day.slice(8, 10))}. ${MONTHS_GEN[Number(day.slice(5, 7)) - 1]}` : '');
    const monthTitle = (month) => (MONTH.test(month) ? `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}` : '');
    const shiftMonth = (month, delta) => {
        const date = new Date(`${month}-01T00:00:00Z`);
        date.setUTCMonth(date.getUTCMonth() + delta);
        return date.toISOString().slice(0, 7);
    };
    // Mřížka měsíce po týdnech od pondělí: null = prázdné místo před prvním a za posledním dnem
    const monthGrid = (month) => {
        const first = `${month}-01`;
        const lead = (weekday(first) + 6) % 7;
        const days = [];
        for (let day = first; day.slice(0, 7) === month; day = addDays(day, 1)) days.push(day);
        const cells = [...Array(lead).fill(null), ...days];
        while (cells.length % 7) cells.push(null);
        return cells;
    };
    // Rozsah dnů měsíce pro dotaz na server (clean_days_list)
    const monthRange = (month) => ({ from: `${month}-01`, to: `${month}-${String(daysIn(month)).padStart(2, '0')}` });

    // --- Podmínky dne ---
    // Hnízdo z řádku nest-ui.js home(): null (bez Hnízda) a bez tvora splněno; care = { done, total } péče dne, clean = vše splněno
    // (i bez nemoci a bez čekajícího líhnutí). Nesplněné se všemi úkony péče hotovými (nemoc, líhnutí) ukáže o jeden úkon víc.
    const nestStatus = (row) => {
        if (!isObject(row)) return { done: 0, total: 0, met: true };
        const care = isObject(row.care) ? row.care : {};
        let total = Math.max(0, Number(care.total) || 0);
        let done = Math.min(total, Math.max(0, Number(care.done) || 0));
        const met = row.clean !== undefined ? Boolean(row.clean) : Boolean(row.done || row.offer || row.empty);
        if (!met && done >= total) total = done + 1;
        if (met) done = total;
        return { done, total, met };
    };
    // games = { done, total } (dnes-ui.js collect: počítané hry dne), nest = řádek Hnízda, alerts = počet čekajících upozornění
    const status = ({ games, nest, alerts } = {}) => {
        const g = { done: Math.max(0, Number(games && games.done) || 0), total: Math.max(0, Number(games && games.total) || 0) };
        g.done = Math.min(g.done, g.total);
        const n = nestStatus(nest);
        const left = Math.max(0, Math.floor(Number(alerts) || 0));
        return { games: g, nest: { done: n.done, total: n.total }, alerts: { left }, clean: g.total > 0 && g.done >= g.total && n.met && left === 0 };
    };
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    // Co ještě chybí (popisek čipu pro čtečku a okno kalendáře); prázdný text = čistý den
    const missingText = (st) => {
        if (!st || st.clean) return '';
        const parts = [];
        const games = st.games.total - st.games.done;
        if (!st.games.total) parts.push('dnes žádné hry');
        else if (games > 0) parts.push(`${plural(games, 'hra', 'hry', 'her')} dne`);
        if (st.nest.done < st.nest.total) parts.push('péče v Hnízdě');
        if (st.alerts.left) parts.push(plural(st.alerts.left, 'upozornění', 'upozornění', 'upozornění'));
        return `Zbývá: ${parts.join(', ')}`;
    };
    // Odměna pro oslavu a panel: { kind: 'feathers', amount } nebo { kind: 'pack', title } (CistyDenAnim.play), text do panelu
    const rewardText = (reward) => {
        if (!reward) return '';
        if (reward.kind === 'pack') return reward.title ? `Balíček karet: ${reward.title}` : 'Balíček karet';
        if (reward.kind === 'feathers') return `+${reward.amount} peříček`;
        return '';
    };
    // Id balíčku do Hnízda (Nest.packReward kind 'liga'): starší balíček za 7 dnů cisty-RRRR-MM-DD, od bloku 96 cisty-RRRR-MM-DD-<k>
    const packId = (day, k = '') => (PACKS[k] ? `cisty-${day}-${k}` : `cisty-${day}`);
    // Balíčky dne v záznamu (starší p, nové k): [{ id, k, title }]
    const packsOf = (entry) => {
        if (!isObject(entry)) return [];
        return [...(entry.p === 1 || entry.p === true ? [{ k: '', title: OLD_PACK }] : []), ...(entry.k && PACKS[entry.k] ? [{ k: entry.k, title: PACKS[entry.k] }] : [])];
    };
    const itemCount = (n) => (n > 1 ? ` ${n}×` : '');

    // --- Tvorové pro oslavu a tapetu: vylíhnutí tvorové v domovech (pořadí domovů), pak dospělí v lese, nejvýš 6 ---
    // N = Nest (phaseOf, colorOf, HOMES), state = stav Hnízda. Vrací [{ species, phase, color, name }] a domov home (id místa
    // prvního tvora v domově: 'nest', 'lipa', 'skala', 'krmitko' nebo id speciálního domova; bez tvora v domově 'nest', bez tvorů null)
    const MAX_CREATURES = 6;
    const creaturesOf = (N, state) => {
        if (!N || !isObject(state) || !isObject(state.c)) return { creatures: [], home: null };
        // Tajemné hnízdo (mládě čeká na svůj domov) není domov tapety: mládě stojí v domově jiného tvora, nebo v hnízdě
        const homes = Array.isArray(N.HOMES) ? N.HOMES : ['nest'];
        const tajne = (place) => typeof N.isTajne === 'function' && N.isTajne(place);
        const list = Object.keys(state.c).map(id => ({ id, c: state.c[id] })).filter(({ c }) => isObject(c) && c.hatched && c.sp);
        const rank = ({ c }) => (homes.includes(c.w) ? homes.indexOf(c.w) : c.w === 'forest' ? homes.length : homes.length + 1);
        const picked = list.filter(({ c }) => homes.includes(c.w) || c.w === 'forest')
            .sort((a, b) => rank(a) - rank(b) || String(b.c.at || '').localeCompare(String(a.c.at || '')) || (a.id < b.id ? -1 : 1))
            .slice(0, MAX_CREATURES);
        const creatures = picked.map(({ c }) => {
            let phase = 5;
            let color = 'puvodni';
            try { phase = N.phaseOf(c); } catch (e) { /* starý stav */ }
            try { color = N.colorOf(c); } catch (e) { /* starý stav */ }
            return { species: c.sp, phase, color, name: typeof c.name === 'string' ? c.name : '' };
        });
        const inHome = picked.find(({ c }) => homes.includes(c.w) && !tajne(c.w));
        return { creatures, home: inHome ? inHome.c.w : creatures.length ? 'nest' : null };
    };

    return {
        KEY, PACK_EVERY, FEATHERS, ITEMS, ITEM_MAX, PACKS, OLD_PACK, MILESTONES, MAX_CREATURES, isDay, addDays, weekday, daysIn, parse, forUser,
        markLocal, markSeen, applyServer, isClean, pending, cleanItems, streakAt, streakNow, untilPack, nextMilestone, fullMonths, sundays, formatDay,
        longDay, monthTitle, shiftMonth, monthGrid, monthRange, nestStatus, status, missingText, rewardText, packId, packsOf, itemCount, creaturesOf, plural
    };
});
