// Na mapě: výprava po deseti místech (režim Ukaž na mapě na záložce Hrát, přání hráče 25. 12. 2026). Hráč si zvolí okruhy (druhy míst
// z question-map.js MAP_GROUPS), výprava je střídá, žádné místo se v ní neopakuje a body se sčítají. Otázku, body za ni, XP, chyby
// a odznaky počítá aplikace jako u každé otázky na mapě (app.js), tady je jen výběr okruhů, místo na řadě, průběh a rekord v zařízení.
// Logika bez DOM, obrazovky jsou v mapa-hra-ui.js. Testy: tests/mapa-hra.test.js. Popis: docs/sovicka/122-na-mape.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./question-map.js') : root.MudrlantMapQuestion, isNode ? require('./quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = api;
    else root.MudrlantMapaHra = api;
})(typeof self !== 'undefined' ? self : this, (MapQuestion, core) => {
    'use strict';

    const KEY = 'mudrlant.mapaHra';
    const PLACES = 10;
    // Od kolika známých míst okruhu platí známost z nastavení (méně = berou se i méně známá, jako dřív v režimu)
    const MIN_KNOWN = 8;
    // Dlaždice okruhů v úvodu: krátký název a ikona (icons.js)
    const LOOK = {
        mesta: ['Města', 'building-2'], staty: ['Státy', 'flag'], hory: ['Hory', 'mountain'], pohori: ['Pohoří', 'mountain-snow'], reky: ['Řeky', 'waves'],
        jezera: ['Jezera', 'droplets'], more: ['Moře', 'ship'], ostrovy: ['Ostrovy', 'palmtree'], priroda: ['Příroda', 'trees'], stavby: ['Stavby', 'castle'],
        pamatky: ['UNESCO', 'landmark'], bitvy: ['Bitvy', 'swords'], udalosti: ['Události', 'scroll-text'], regiony: ['Regiony', 'map'], sportoviste: ['Sport', 'trophy']
    };
    const GROUPS = MapQuestion.MAP_GROUPS.map(group => ({ ...group, title: (LOOK[group.id] || [group.label])[0], icon: (LOOK[group.id] || ['', 'map-pin'])[1] }));
    const GROUP_IDS = GROUPS.map(group => group.id);
    const groupById = (id) => GROUPS.find(group => group.id === id) || null;

    // --- Okruhy ---
    // Platná volba: jen známé okruhy v pevném pořadí; prázdná nebo vadná = všechny
    const cleanGroups = (value) => {
        const chosen = Array.isArray(value) ? GROUP_IDS.filter(id => value.includes(id)) : [];
        return chosen.length ? chosen : [...GROUP_IDS];
    };
    const isAll = (groups) => groups.length === GROUP_IDS.length;
    // Klepnutí na okruh: ze „Vše“ zbude jen on, jinak se přidá nebo ubere; poslední zapnutý ubrat nejde (vrátí null)
    const toggleGroup = (groups, id) => {
        if (!GROUP_IDS.includes(id)) return groups;
        if (isAll(groups)) return [id];
        if (!groups.includes(id)) return cleanGroups([...groups, id]);
        return groups.length > 1 ? groups.filter(other => other !== id) : null;
    };
    const groupsOfTopic = (topicId) => cleanGroups(GROUPS.filter(group => group.topics.includes(topicId)).map(group => group.id));
    const groupsText = (groups) => (isAll(groups) ? 'Všechny okruhy' : groups.length < 3 ? groups.map(id => groupById(id).title).join(' a ')
        : `${groups.length} ${groups.length < 5 ? 'okruhy' : 'okruhů'}`);

    // --- Výprava ---
    const newTrip = (groups, id = `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`) => ({ id, groups: cleanGroups(groups), log: [], done: false, seen: false, record: false });
    const count = (value, max = 1e6) => (Number.isFinite(value) && value >= 0 ? Math.min(max, value) : 0);
    // Řádek průběhu: q položka, t téma, n název, g okruh, p body, m nejvíc bodů, km vzdálenost (null = bez tipu), e = 'okraj' | 'reka' | ''
    const cleanRow = (row) => (row && typeof row === 'object' && typeof row.q === 'string' && typeof row.n === 'string'
        ? { q: row.q, t: String(row.t || ''), n: row.n, g: String(row.g || ''), p: count(row.p, 100), m: count(row.m, 100) || MapQuestion.maxPoints(false),
            km: Number.isFinite(row.km) && row.km >= 0 ? row.km : null, e: ['okraj', 'reka'].includes(row.e) ? row.e : '' } : null);
    const cleanTrip = (trip) => {
        if (!trip || typeof trip !== 'object' || typeof trip.id !== 'string' || !Array.isArray(trip.log)) return null;
        const log = trip.log.map(cleanRow).filter(Boolean).slice(0, PLACES);
        return { id: trip.id, groups: cleanGroups(trip.groups), log, done: Boolean(trip.done) || log.length >= PLACES, seen: Boolean(trip.seen), record: Boolean(trip.record) };
    };
    const summary = (trip) => ({
        places: trip.log.length, points: trip.log.reduce((sum, row) => sum + row.p, 0), max: trip.log.reduce((sum, row) => sum + row.m, 0),
        hits: trip.log.filter(row => row.p > 0).length, exact: trip.log.filter(row => row.p >= row.m).length
    });
    const rowOf = (data, round, typed = false) => {
        const map = data.question.map;
        return cleanRow({ q: data.id, t: data.topic, n: data.question.answerLabel || data.name, g: map.kind || '', p: round.points,
            m: round.map ? round.map.max : MapQuestion.maxPoints(typed), km: round.map ? round.map.km : null,
            e: MapQuestion.isLine(map.shape) ? 'reka' : map.shape ? 'okraj' : '' });
    };
    // Odpověď se zapíše jen jednou (stejné místo podruhé nic)
    const addRow = (trip, row) => {
        if (!row || trip.done || trip.log.some(other => other.q === row.q)) return trip;
        const log = [...trip.log, row];
        return { ...trip, log, done: log.length >= PLACES };
    };
    const distanceText = (row) => (row.km === null ? 'bez tipu' : row.e === 'okraj' && row.km === 0 ? 'uvnitř' : MapQuestion.formatKm(row.km));

    // --- Uložený stav v zařízení ---
    const cleanBest = (best) => (best && typeof best === 'object' && count(best.max) > 0 ? { points: count(best.points, best.max), max: best.max, hits: count(best.hits, PLACES), day: String(best.day || '') } : null);
    const parse = (raw) => {
        const state = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        const play = cleanTrip(state.play);
        const open = play && !play.done && state.open && typeof state.open === 'object' && state.open.data && state.open.round && state.open.trip === play.id ? state.open : null;
        return { v: 1, groups: cleanGroups(state.groups), best: cleanBest(state.best), games: Math.floor(count(state.games)), play, open };
    };
    // Rekord podle podílu bodů (výběr i psaní mají jiné maximum), při shodě víc tref
    const better = (a, b) => !b || a.points / a.max > b.points / b.max + 1e-9 || (Math.abs(a.points / a.max - b.points / b.max) < 1e-9 && a.hits > b.hits);
    // Zápis průběhu; celá dohraná výprava se jednou započítá do rekordu (výprava zkrácená kvůli nedostatku míst ne)
    const saveTrip = (state, trip, day = '') => {
        const before = state.play && state.play.id === trip.id ? state.play : null;
        const finished = trip.done && !(before && before.done);
        const result = summary(trip);
        const full = finished && result.places >= PLACES;
        const record = full && Boolean(state.best) && better(result, state.best);
        return {
            ...state, play: finished ? { ...trip, record } : trip, open: before && !trip.done && state.open && !trip.log.some(row => row.q === state.open.data.id) ? state.open : null,
            games: state.games + (full ? 1 : 0),
            best: full && better(result, state.best) ? { points: result.points, max: result.max, hits: result.hits, day } : state.best
        };
    };
    // Rozehraná hra z aplikace (pool) na výpravu: uložená výprava v zařízení platí; starší uložená hra bez výpravy se převede na novou
    // z okruhů svého tématu
    const tripFor = (pool, state) => {
        const own = cleanTrip(pool && pool.trip);
        if (own) return state.play && state.play.id === own.id && state.play.log.length >= own.log.length ? state.play : own;
        if (state.play && !state.play.done) return state.play;
        return newTrip(pool && pool.topic ? groupsOfTopic(pool.topic) : state.groups);
    };
    const poolOf = (trip) => ({ kind: 'map', topic: null, trip });

    // --- Místo na řadě ---
    const shuffled = (list, rng) => list.map(value => [rng(), value]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
    // Okruhy v pořadí, v jakém se zkusí: nejdřív ty, které ve výpravě byly nejméně, náhodně mezi stejnými; naposledy hraný až nakonec
    const groupOrder = (trip, rng = Math.random) => {
        const last = trip.log.length ? trip.log[trip.log.length - 1].g : '';
        const played = (id) => trip.log.filter(row => row.g === id).length;
        const order = shuffled(trip.groups, rng).sort((a, b) => played(a) - played(b));
        return [...order.filter(id => id !== last), ...order.filter(id => id === last)];
    };
    // Místo patří do prvního okruhu, který mu odpovídá (stejně ho pak označí i otázka: question.map.kind)
    const inGroup = (item, group) => { const own = group.test(item) && MapQuestion.groupOf(item); return Boolean(own) && own.id === group.id; };
    // Místo okruhu v tématu, které jde nakreslit a ve výpravě ještě nebylo. Známost platí, když je známých míst dost
    const placeIn = (group, ctx, { map, tier, history = [], used, rng }) => {
        const all = ctx.items.filter(item => inGroup(item, group) && MapQuestion.candidate(item, ctx, map));
        const known = core.filterItems(all, { tier });
        const lists = [known.length >= MIN_KNOWN ? known : [], all];
        for (const list of lists) {
            let free = list.filter(item => !used.has(item.q));
            for (let attempt = 0; attempt < 12 && free.length; attempt++) {
                const item = core.pickItem(free, rng, history, ctx.topic.categories.map(category => category.key), null, { balanced: true });
                if (item && MapQuestion.buildQuestion(item, ctx, map)) return item;
                free = free.filter(other => other !== item);
            }
        }
        return null;
    };
    // { ctx, item, group }, nebo null (v okruzích už žádné nehrané místo není). Téma, které se nestáhlo, se přeskočí; když nezbude nic,
    // vyhodí se jeho chyba (aplikace ukáže Chyba spojení a Zkusit znovu)
    const pickPlace = async (trip, { loadTopic, map, tier, history, rng = Math.random }) => {
        const used = new Set(trip.log.map(row => row.q));
        const failed = new Map();
        for (const id of groupOrder(trip, rng)) {
            const group = groupById(id);
            for (const topicId of shuffled(group.topics, rng)) {
                if (failed.has(topicId)) continue;
                let ctx;
                try { ctx = await loadTopic(topicId); } catch (error) { failed.set(topicId, error); continue; }
                const item = placeIn(group, ctx, { map, tier, history, used, rng });
                if (item) return { ctx, item, group };
            }
        }
        if (failed.size) throw [...failed.values()][0];
        return null;
    };

    return { KEY, PLACES, MIN_KNOWN, GROUPS, GROUP_IDS, groupById, cleanGroups, isAll, toggleGroup, groupsOfTopic, groupsText, newTrip, cleanTrip, summary, rowOf, addRow,
        distanceText, parse, better, saveTrip, tripFor, poolOf, groupOrder, placeIn, pickPlace };
});
