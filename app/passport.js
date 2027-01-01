// Cestovní pas: sbírka razítek za státy světa. Za každý stát, který hráč správně pozná, dostane do pasu razítko s vlajkou a datem
// prvního získání. Čistá logika bez DOMu (stav, razítka, stránky knihy, výběr otázek cesty). Obrazovky pasu, listování, zvuk a cestu
// má passport-ui.js, kresbu razítek passport-razitko.js a mapu světa passport-mapa.js; zápis po odpovědi dělá app.js (notePassport).
//
// Pravidla (předvídatelná, bez trestů):
// - Razítko dává správná odpověď na položku, která je státem: v Zeměpisu stát sám (kategorie Státy, i otázka Ukaž na mapě)
//   a hlavní město státu (Města, druh „hlavní město“), ve Vlajkách a znacích vlajka nebo státní znak státu. Na druhu otázky
//   (výběr, psaní, mapa) nezáleží. Chyba nic nebere, razítko zůstane navždy.
// - Státy jsou podle data/countries.json (197 států, kontinent v poli continent). Stránky světadílu ukazují jen získaná razítka
//   (nejvýš PAGE_MAX na stránku, nejnovější napřed), co chybí, je jen v seznamu jmen. Světadíl bez razítka má jednu prázdnou stránku.
// - Datum je den prvního získání. Pas zpětně naplní dosavadní poznané položky (mudrlant.learned), jejich den ale neznáme:
//   taková razítka mají místo data „dřív“. Doplnění proběhne pro každé téma jednou (filled), až je téma načtené.
// - Za kompletní kontinent je velké razítko s dnem, kdy se kontinent doplnil (u zpětně doplněného kontinentu „dřív“).
// - Nová razítka (seen je nemá) se v pasu „bouchnou“ (animace, při „omezit pohyb“ jen štítek Nové) a pak se zapíšou jako viděná.
// - Vyrazit na cestu: krátká hra jen ze států bez razítka (tripPlan). Ptá se běžnými otázkami Zeměpisu a Vlajek a znaků a nemá
//   žádné odměny navíc.
// Stav je jen v zařízení (mudrlant.passport) jako poznané položky; server nepotřebuje.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root.MudrlantCore || (isNode ? require('./quiz-core.js') : null), root.MudrlantFlags || (isNode ? require('./look-flags.js') : null));
    if (isNode) module.exports = api;
    else root.MudrlantPassport = api;
})(typeof self !== 'undefined' ? self : this, (Core, Flags) => {
    'use strict';
    const KEY = 'mudrlant.passport';
    // Témata, ze kterých jdou razítka
    const TOPICS = ['zemepis', 'vlajky'];
    // Pořadí světadílů v pasu; barvu inkoustu mají v src/input.css (.pas-c-EU a další), short = krátký název do záhlaví otázky
    const CONTINENTS = [
        { id: 'EU', name: 'Evropa', short: 'Evropa' },
        { id: 'AS', name: 'Asie', short: 'Asie' },
        { id: 'AF', name: 'Afrika', short: 'Afrika' },
        { id: 'NA', name: 'Severní Amerika', short: 'Severní Amerika' },
        { id: 'SA', name: 'Jižní Amerika', short: 'Jižní Amerika' },
        { id: 'OC', name: 'Austrálie a Oceánie', short: 'Oceánie' }
    ];
    const CONTINENT_BY_ID = new Map(CONTINENTS.map(continent => [continent.id, continent]));
    // Razítek na stránku; na první stránce kompletního světadílu zabere velké razítko místo čtyř malých
    const PAGE_MAX = 12, BIG_CELLS = 4;
    // Nejvýš tolik otázek má jedna cesta a tolik z nich je na známější státy (k = 1), dokud nějaké chybí
    const TRIP_MAX = 10, TRIP_KNOWN = 8;
    // Počet států v data/countries.json (dlaždice v Mém postupu ho ukáže, i když data států ještě nejsou načtená; hlídá tests/passport.test.js)
    const TOTAL = 197;
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const QID = /^Q\d{1,10}$/;
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const esc = (text) => (Core && Core.escapeHtml ? Core.escapeHtml(String(text)) : String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`));

    // --- Stav ---
    // { v: 1, stamps: { QID: 'RRRR-MM-DD' | '' (zpětně, den neznámý) }, done: { kontinent: den | '' }, filled: { téma: true }, seen: [QID], doneSeen: [kontinent] }
    const EMPTY = { v: 1, stamps: {}, done: {}, filled: {}, seen: [], doneSeen: [] };
    const parse = (value) => {
        const v = isObject(value) ? value : {};
        const stamps = {};
        if (isObject(v.stamps)) for (const [id, day] of Object.entries(v.stamps)) if (QID.test(id) && (day === '' || DAY.test(day))) stamps[id] = day;
        const done = {};
        if (isObject(v.done)) for (const [id, day] of Object.entries(v.done)) if (CONTINENT_BY_ID.has(id) && (day === '' || DAY.test(day))) done[id] = day;
        const filled = {};
        if (isObject(v.filled)) for (const topic of TOPICS) if (v.filled[topic] === true) filled[topic] = true;
        const seen = Array.isArray(v.seen) ? [...new Set(v.seen.filter(id => Object.prototype.hasOwnProperty.call(stamps, id)))] : [];
        const doneSeen = Array.isArray(v.doneSeen) ? [...new Set(v.doneSeen.filter(id => Object.prototype.hasOwnProperty.call(done, id)))] : [];
        return { v: 1, stamps, done, filled, seen, doneSeen };
    };

    // --- Který stát položka představuje ---
    const single = (item) => (Array.isArray(item.co) && item.co.length === 1 ? item.co[0] : null);
    // QID státu, za který položka tématu dává razítko, jinak null; countries = data/countries.json (countries)
    const stampOf = (topicId, item, countries) => {
        if (!item || !isObject(countries)) return null;
        let id = null;
        if (topicId === 'zemepis') {
            if (item.c === 'stat') id = item.q;
            else if (item.c === 'mesto' && item.ty === 'hlavní město') id = single(item);
        } else if (topicId === 'vlajky' && (item.c === 'vlajka' || item.c === 'znak')) id = single(item);
        return id && Object.prototype.hasOwnProperty.call(countries, id) && CONTINENT_BY_ID.has(countries[id].continent) ? id : null;
    };

    // Státy kontinentu podle abecedy: [{ id, name }]
    const collator = typeof Intl !== 'undefined' ? new Intl.Collator('cs') : null;
    const byName = (a, b) => (collator ? collator.compare(a.name, b.name) : a.name.localeCompare(b.name));
    const countriesOf = (countries, continentId) => Object.entries(countries || {})
        .filter(([, country]) => country && country.continent === continentId)
        .map(([id, country]) => ({ id, name: country.name })).sort(byName);
    // Kontinenty, které právě zkompletovalo razítko (nebo zpětné doplnění): den se zapíše jen jednou
    const settleDone = (state, countries, day) => {
        const done = { ...state.done };
        for (const continent of CONTINENTS) {
            if (Object.prototype.hasOwnProperty.call(done, continent.id)) continue;
            const list = countriesOf(countries, continent.id);
            if (list.length && list.every(country => Object.prototype.hasOwnProperty.call(state.stamps, country.id))) done[continent.id] = day;
        }
        return { ...state, done };
    };

    // Zpětné doplnění z poznaných položek tématu (ids) podle položek tématu (byId: Map id → položka). Razítka bez data, rovnou viděná
    // (nebouchají se), celé kontinenty také. Vrací { state, added: počet nových razítek }.
    const backfill = (stateInput, topicId, ids, byId, countries) => {
        const state = parse(stateInput);
        if (!TOPICS.includes(topicId) || state.filled[topicId]) return { state, added: 0 };
        const stamps = { ...state.stamps };
        const seen = new Set(state.seen);
        let added = 0;
        for (const id of Array.isArray(ids) ? ids : []) {
            const country = stampOf(topicId, byId && byId.get ? byId.get(id) : null, countries);
            if (!country || Object.prototype.hasOwnProperty.call(stamps, country)) continue;
            stamps[country] = '';
            seen.add(country);
            added += 1;
        }
        const next = settleDone({ ...state, stamps, seen: [...seen], filled: { ...state.filled, [topicId]: true } }, countries, '');
        next.doneSeen = [...new Set([...next.doneSeen, ...Object.keys(next.done).filter(id => !Object.prototype.hasOwnProperty.call(state.done, id))])];
        return { state: next, added };
    };

    // Správná odpověď na položku: razítko, pokud ho stát ještě nemá. Vrací { state, stamp: QID | null, continent: id | null (právě kompletní) }
    const record = (stateInput, topicId, item, countries, day) => {
        const state = parse(stateInput);
        const id = stampOf(topicId, item, countries);
        if (!id || Object.prototype.hasOwnProperty.call(state.stamps, id) || !DAY.test(String(day))) return { state, stamp: null, continent: null };
        const next = settleDone({ ...state, stamps: { ...state.stamps, [id]: day } }, countries, day);
        const continent = countries[id].continent;
        return { state: next, stamp: id, continent: !Object.prototype.hasOwnProperty.call(state.done, continent) && Object.prototype.hasOwnProperty.call(next.done, continent) ? continent : null };
    };

    // Razítka a celé kontinenty, které hráč v pasu ještě neviděl
    const freshStamps = (stateInput) => { const state = parse(stateInput); const seen = new Set(state.seen); return Object.keys(state.stamps).filter(id => !seen.has(id)); };
    const freshDone = (stateInput) => { const state = parse(stateInput); const seen = new Set(state.doneSeen); return Object.keys(state.done).filter(id => !seen.has(id)); };
    const markSeen = (stateInput, ids = [], continents = []) => {
        const state = parse(stateInput);
        return parse({ ...state, seen: [...state.seen, ...ids], doneSeen: [...state.doneSeen, ...continents] });
    };

    // --- Kniha ---
    // Vlajka státu podle jména (look-flags.js: vlajky států z Vlajek a znaků); stát bez vlajky v datech má null
    let flagsByName = null;
    const flagOf = (name) => {
        if (!Flags || !Flags.list) return null;
        if (!flagsByName) flagsByName = new Map(Flags.list().map(flag => [flag.name, flag]));
        return flagsByName.get(name) || null;
    };
    // Vlajka na razítku (Commons); jediné místo, kde pas skládá adresu obrázku
    const flagUrl = (cell) => (cell && cell.flag && cell.flag.file && cell.flag.hash && Core && Core.commonsPhotoUrl ? Core.commonsPhotoUrl(cell.flag.file, cell.flag.hash, 120) : '');
    // Pořadí razítek na stránkách: nejnovější napřed (ve stejném dni to, které přibylo později), bez data nakonec podle abecedy
    const newestFirst = (order) => (a, b) => (a.day === b.day ? (a.day ? order.get(b.id) - order.get(a.id) : byName(a, b)) : a.day < b.day ? 1 : -1);
    const chunk = (list, first) => {
        const parts = [list.slice(0, first)];
        for (let at = first; at < list.length; at += PAGE_MAX) parts.push(list.slice(at, at + PAGE_MAX));
        return parts;
    };
    // { have, total, percent, issued: den prvního razítka s datem | '', continents: [{ ...světadíl, have, total, complete, doneDay, doneFresh, fresh, missing: [{ id, name }], firstPage }],
    //   pages: [{ kind: 'cover' } | { kind: 'continent', continent, part, parts, cells, big }] }
    // buňka: { id, name, continent, flag, day, fresh }; big = na stránce je velké razítko za celý světadíl
    const book = (stateInput, countries) => {
        const state = parse(stateInput);
        const fresh = new Set(freshStamps(state));
        const order = new Map(Object.keys(state.stamps).map((id, index) => [id, index]));
        const pages = [{ kind: 'cover' }];
        const continents = CONTINENTS.map(continent => {
            const all = countriesOf(countries, continent.id);
            const cells = all.filter(country => Object.prototype.hasOwnProperty.call(state.stamps, country.id))
                .map(country => ({ ...country, continent: continent.id, flag: flagOf(country.name), day: state.stamps[country.id], fresh: fresh.has(country.id) }))
                .sort(newestFirst(order));
            const complete = all.length > 0 && cells.length === all.length;
            const done = Object.prototype.hasOwnProperty.call(state.done, continent.id);
            const entry = {
                ...continent, have: cells.length, total: all.length, complete, missing: all.filter(country => !Object.prototype.hasOwnProperty.call(state.stamps, country.id)),
                doneDay: done ? state.done[continent.id] : null, doneFresh: done && !state.doneSeen.includes(continent.id),
                fresh: cells.filter(cell => cell.fresh).length, firstPage: pages.length
            };
            const parts = chunk(cells, complete ? PAGE_MAX - BIG_CELLS : PAGE_MAX);
            if (all.length) parts.forEach((list, part) => pages.push({ kind: 'continent', continent: entry, part, parts: parts.length, cells: list, big: complete && part === 0 }));
            return entry;
        }).filter(continent => continent.total > 0);
        const have = continents.reduce((sum, continent) => sum + continent.have, 0);
        const total = continents.reduce((sum, continent) => sum + continent.total, 0);
        const days = Object.values(state.stamps).filter(Boolean).sort();
        return { have, total, percent: total ? Math.floor((have / total) * 100 + 1e-9) : 0, issued: days[0] || '', continents, pages, fresh: fresh.size };
    };
    // První stránka s novým razítkem (nebo nově kompletním světadílem), jinak 0 (osobní stránka)
    const firstFreshPage = (pass) => {
        const index = pass.pages.findIndex(page => page.kind === 'continent' && (page.cells.some(cell => cell.fresh) || (page.big && page.continent.doneFresh)));
        return index < 0 ? 0 : index;
    };
    // Kde světadíl začíná; bez světadílu (cesta celým světem) osobní stránka
    const pageOf = (pass, continentId) => { const entry = pass.continents.find(continent => continent.id === continentId); return entry ? entry.firstPage : 0; };

    // --- Vyrazit na cestu ---
    // Druhy otázek na stát v pořadí, ve kterém se zkoušejí jako náhrada (chudý popis, položka v datech chybí)
    const TRIP_KINDS = ['stat', 'vlajka', 'mesto', 'znak'];
    // Střídání druhů napříč cestou: státní znaky jsou nejtěžší, proto jen občas
    const TRIP_ROTA = ['stat', 'vlajka', 'mesto', 'stat', 'vlajka', 'mesto', 'stat', 'vlajka', 'znak', 'stat'];
    const shuffled = (list, rng) => {
        const out = [...list];
        for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
        return out;
    };
    // Kolik otázek cesta dostane: 10, nebo kolik států ještě chybí; area = světadíl, prázdné = celý svět
    const tripSize = (pass, area = '') => Math.min(TRIP_MAX, area ? (pass.continents.find(continent => continent.id === area) || { missing: [] }).missing.length : pass.total - pass.have);
    // Otázky cesty: { area, states: [{ id, keys: ['zemepis:Q213', 'vlajky:Q…'] }] }, každý stát jednou a jen státy bez razítka.
    // První klíč je otázka, která se položí, další jsou náhrady ke stejnému státu. items = { zemepis: položky, vlajky: položky }.
    // Známější státy (položka státu má k = 1) mají přednost, dvě otázky z deseti jsou z méně známých. Bez států vrací null.
    const tripPlan = (stateInput, countries, items, area = '', rng = Math.random) => {
        const state = parse(stateInput);
        const byState = new Map();
        for (const topicId of TOPICS) for (const item of (items && items[topicId]) || []) {
            const id = stampOf(topicId, item, countries);
            if (!id || Object.prototype.hasOwnProperty.call(state.stamps, id) || (area && countries[id].continent !== area)) continue;
            const kind = item.c === 'stat' ? 'stat' : item.c === 'mesto' ? 'mesto' : item.c;
            const entry = byState.get(id) || byState.set(id, { id, known: false, kinds: {} }).get(id);
            if (kind === 'stat') entry.known = item.k === 1;
            // Málo známý znak dostane stát jen jako poslední náhradu
            if (!entry.kinds[kind]) entry.kinds[kind] = { key: `${topicId}:${item.q}`, known: item.k === 1 };
        }
        const all = shuffled([...byState.values()], rng);
        if (!all.length) return null;
        const known = all.filter(entry => entry.known), rest = all.filter(entry => !entry.known);
        const size = Math.min(TRIP_MAX, all.length);
        const fromKnown = Math.min(known.length, Math.max(Math.min(TRIP_KNOWN, size), size - rest.length));
        const picked = shuffled([...known.slice(0, fromKnown), ...rest.slice(0, size - fromKnown)], rng);
        const start = Math.floor(rng() * TRIP_ROTA.length);
        return {
            area, states: picked.map((entry, index) => {
                const has = TRIP_KINDS.filter(kind => entry.kinds[kind]);
                const wish = TRIP_ROTA[(start + index) % TRIP_ROTA.length];
                const first = entry.kinds[wish] && (wish !== 'znak' || entry.kinds.znak.known) ? wish : index % 2 && entry.kinds.vlajka ? 'vlajka' : has[0];
                return { id: entry.id, keys: [first, ...has.filter(kind => kind !== first)].map(kind => entry.kinds[kind].key) };
            })
        };
    };

    // --- Texty ---
    const plural = (count, one, few, many) => (Core && Core.plural ? Core.plural(count, one, few, many) : `${count} ${many}`);
    const formatDay = (day) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || '')); return m ? `${Number(m[3])}. ${Number(m[2])}. ${m[1]}` : ''; };
    const dayLabel = (day) => formatDay(day) || 'dřív';
    const RULES = 'Razítko dostaneš, když správně poznáš stát, jeho hlavní město, vlajku nebo státní znak. Cesta se ptá jen na státy, které ti chybí.';
    const shareText = (pass) => [
        `Můj cestovní pas v Mudrlantovi: ${pass.have} / ${pass.total} států`,
        ...pass.continents.map(continent => `${continent.complete ? '✅' : '▫️'} ${continent.name} ${continent.have} / ${continent.total}`)
    ].join('\n');
    // Malý signál po odpovědi (čip pod výsledkem)
    const chipText = (name) => `Razítko do pasu: ${name}`;

    // Vlajky z Commons na stránce pro jedno „i“ v záhlaví stránky (zdroj obrázku, photo-source.js; napojí passport-ui.js
    // do [data-pas-source]): [{ url, label }] s názvem státu, nic tajného (stát je v pasu napsaný)
    const pageSources = (page) => ((page && page.cells) || []).filter(flagUrl).map(cell => ({ url: flagUrl(cell), label: `Vlajka: ${cell.name}` }));
    // Zpoždění bouchnutí po sobě (nejvýš 8 tříd, další razítka bouchnou s posledním)
    const delayOf = (index) => `pas-d${Math.min(index, 7)}`;

    // --- Napojení do hry (app.js) ---
    // Dlaždice Pas v Mém postupu: obrázek (icons/topics/cestovni-pas.webp, docs/OBRAZKY.md č. 1307), hodnota a popis; ready = čekají nová razítka (zlatý lem)
    const TILE_ART = '<img src="icons/topics/cestovni-pas.webp" alt="" aria-hidden="true" draggable="false" class="h-9 w-9 shrink-0 select-none object-contain drop-shadow-sm short:h-8 short:w-8 tiny:h-6 tiny:w-6">';
    const tile = (stateInput) => {
        const state = parse(stateInput);
        const have = Object.keys(state.stamps).length;
        const fresh = freshStamps(state).length;
        return {
            art: TILE_ART, ready: fresh > 0,
            value: fresh ? `+${plural(fresh, 'nové', 'nová', 'nových')}` : `${have} / ${TOTAL}`,
            label: `Cestovní pas: ${have} z ${TOTAL} států${fresh ? `, ${plural(fresh, 'nové razítko', 'nová razítka', 'nových razítek')}` : ''}`
        };
    };
    // Souhrn Bleskovky a Přežití: nová razítka hry (názvy států) a tlačítko do pasu; card, cardTitle = třídy karty aplikace
    const modeResultHtml = (names, { reduced = false, card = '', cardTitle = '' } = {}) => (!Array.isArray(names) || !names.length ? '' : `
        <section data-mode-passport class="${card} p-3">
            <h3 class="${cardTitle}"><i data-lucide="stamp" class="h-4 w-4 text-brand-700 dark:text-brand-300"></i> ${names.length === 1 ? 'Nové razítko do pasu' : `Nová razítka do pasu: ${names.length}`}</h3>
            <ul class="mt-1.5 flex flex-wrap gap-1.5">${names.slice(0, 6).map((name, index) => `<li class="pas-ink ${reduced ? '' : `pas-thud ${delayOf(index)}`} inline-flex items-center gap-1 rounded-lg border-2 border-brand-700 px-2 py-0.5 text-[12px] font-black text-brand-800 dark:border-brand-300 dark:text-brand-200"><i data-lucide="stamp" class="h-3.5 w-3.5"></i>${esc(name)}</li>`).join('')}${names.length > 6 ? `<li class="self-center text-xs font-bold text-slate-500 dark:text-slate-400">a ${names.length - 6} další</li>` : ''}</ul>
            <button type="button" data-action="open-passport" class="mt-2 inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-slate-700">Otevřít pas <i data-lucide="chevron-right" class="h-4 w-4"></i></button>
        </section>`);
    // Přejetí prstem (nebo myší) po stránce doleva / doprava listuje: turn(1) dál, turn(-1) zpět; svislý pohyb ne
    const bindSwipe = (element, turn) => {
        let start = null;
        element.addEventListener('pointerdown', (event) => { start = { x: event.clientX, y: event.clientY }; });
        element.addEventListener('pointerup', (event) => {
            if (!start) return;
            const dx = event.clientX - start.x;
            const dy = event.clientY - start.y;
            start = null;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
        });
        element.addEventListener('pointercancel', () => { start = null; });
    };

    return {
        KEY, TOPICS, CONTINENTS, PAGE_MAX, BIG_CELLS, TRIP_MAX, TRIP_KNOWN, TOTAL, EMPTY, RULES, parse, stampOf, countriesOf, backfill, record, freshStamps, freshDone, markSeen,
        flagOf, flagUrl, book, firstFreshPage, pageOf, tripSize, tripPlan, formatDay, dayLabel, plural, shareText, chipText, pageSources, delayOf, tile, modeResultHtml, bindSwipe
    };
});
