// Hádej, kde jsem: pole pro nápovědy od hádanky 23. 12. 2026 (přání hráče 22. 12. 2026: víc druhů nápověd, hadej-kde-napovedy.js,
// docs/sovicka/66-hadej.md). Doplní je do hraných míst v data/hadej-kde.json. Místa, úrovně, polohy ani čísla starých nápověd
// se nemění, takže hádanky dne do 22. 12. 2026 mají nápovědy beze změny.
// Proč data: tyhle údaje se z polohy a čísel spolehlivě spočítat nedají. Odpovědi už jednou pečlivě spočítalo sestavení Hádej,
// co jsem (data/hadej-co.json, sporné hodnoty tam odpověď nemají), takže obě hry říkají o stejném místě totéž.
//   bb: obdélník kolem obrysu ostrova nebo jezera [jih, sever, západ, východ] ve stupních (z data/mapa-tvary.json, zaokrouhlený
//       ven na setiny). Polokoule, pásmo, rovnoběžky a strana od Prahy pak platí pro celý ostrov (Velká Británie sahá
//       jižněji než Praha, Viktoriino jezero leží přes rovník). Obrys přes 180. poledník má délky za 180.
//   hl: 1 = město je hlavní město svého státu, 0 = není (Hádej, co jsem: hlavni, sporná hlavní města odpověď nemají).
//   rg: část státu první úrovně (kraj, spolková země, stát USA) s českým názvem (Hádej, co jsem: region, z Wikidat).
//   mo, ja, eu, so (jen státy): přístup k moři, jediný úřední jazyk, člen Evropské unie, soused Česka (Hádej, co jsem: more,
//       jazyk, eu, soused).
//   nb (jen státy): sousední státy po souši (QID). Wikidata P47 (sdílí hranici) uvádí i hranice po moři (Japonsko a Rusko), proto
//       platí jen dvojice, jejichž obrysy z data/mapa-tvary.json jsou nejvýš BORDER_KM od sebe, s opravami BORDER_FIX (zjednodušené
//       obrysy malých států a exkláv mezeru mají, Singapur s Malajsií spojují jen mosty). Pro „Ležím v sousedním státě.“ u tipu.
//   sx (jen státy): obdélník státu podle kontinentu { EU: [jih, sever, západ, východ] } z kroužků obrysu a míst státu v datech
//       (kroužek patří kontinentu nejbližšího hraného místa státu, zámořské území bez místa se vynechá). Po tipu na stát pak hra
//       ví, jestli celý stát leží na jedné polokouli nebo v jednom pásmu (Brazílie přes rovník). Východ přes 180. poledník má
//       délky za 180.
// Použití: scripts/build-hadej-kde-v3.mjs (doplní hotová data) a scripts/lib/hadej-kde-data.mjs (nové sestavení).

export const V3_FIELDS = ['bb', 'hl', 'rg', 'mo', 'ja', 'eu', 'so', 'nb', 'sx'];
export const BORDER_KM = 10;
// Opravy sousedů podle skutečných pozemních hranic: přidat (obrys má mezeru: San Marino, Vatikán, Kaliningrad, Ceuta a Melilla,
// Kazungula) a ubrat (jen most přes průliv)
export const BORDER_FIX = {
    add: [['San Marino', 'Itálie'], ['Vatikán', 'Itálie'], ['Rusko', 'Norsko'], ['Rusko', 'Estonsko'], ['Rusko', 'Gruzie'], ['Rusko', 'Litva'],
        ['Rusko', 'Polsko'], ['Zambie', 'Botswana'], ['Maroko', 'Španělsko']],
    drop: [['Singapur', 'Malajsie']]
};
// Dotaz na hranice států z Wikidat (P47), řádky { a, b } s QID
export const BORDERS_QUERY = (qids) => `SELECT ?a ?b WHERE { VALUES ?a { ${qids.map(q => `wd:${q}`).join(' ')} } ?a wdt:P47 ?b . }`;
const BOX_KINDS = new Set(['ostrov', 'jezero']);
// Druhy Hádej, co jsem, které jsou v Hádej, kde jsem stavbou
const BUILDING_KINDS = new Set(['most', 'hrad', 'vez', 'chram', 'palac', 'stadion', 'budova']);
const SAME_KIND = { stat: ['stat'], mesto: ['mesto'], hora: ['hora'], jezero: ['jezero'], ostrov: ['ostrov'], stavba: [...BUILDING_KINDS] };

// Obrys z data/mapa-tvary.json (stejný zápis jako question-map.js decodeShape): kroužky oddělené „;“, první bod a pak rozdíly
// v tisícinách stupně. Čára (řeka, „~“) obdélník nedostane.
export const boxOfShape = (encoded) => {
    if (typeof encoded !== 'string' || !encoded || encoded.startsWith('~')) return null;
    let s = Infinity, n = -Infinity, w = Infinity, e = -Infinity;
    for (const text of encoded.split(';')) {
        const numbers = text.split(',').map(Number);
        let lat = 0, lon = 0;
        for (let i = 0; i + 1 < numbers.length; i += 2) {
            lat += numbers[i];
            lon += numbers[i + 1];
            s = Math.min(s, lat / 1000); n = Math.max(n, lat / 1000);
            w = Math.min(w, lon / 1000); e = Math.max(e, lon / 1000);
        }
    }
    if (![s, n, w, e].every(Number.isFinite)) return null;
    const down = (v) => Math.floor(v * 100 - 1e-9) / 100;
    const up = (v) => Math.ceil(v * 100 + 1e-9) / 100;
    return [down(s), up(n), down(w), up(e)];
};

const decodeRings = (encoded) => (typeof encoded !== 'string' || !encoded || encoded.startsWith('~') ? [] : encoded.split(';').map(text => {
    const numbers = text.split(',').map(Number);
    const ring = [];
    let lat = 0, lon = 0;
    for (let i = 0; i + 1 < numbers.length; i += 2) { lat += numbers[i]; lon += numbers[i + 1]; ring.push([lat / 1000, lon / 1000]); }
    return ring.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
}).filter(ring => ring.length));
const RAD = Math.PI / 180;
const kmBetween = ([la1, lo1], [la2, lo2]) => {
    const x = Math.sin((la2 - la1) * RAD / 2) ** 2 + Math.cos(la1 * RAD) * Math.cos(la2 * RAD) * Math.sin((lo2 - lo1) * RAD / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, x)));
};
// Nejmenší vzdálenost dvou obrysů v km (po bodech, jen body s rozdílem šířky do 1,5°)
export const shapeGapKm = (a, b) => {
    const pa = decodeRings(a).flat(), pb = decodeRings(b).flat();
    let best = Infinity;
    for (const p of pa) for (const q of pb) if (Math.abs(p[0] - q[0]) <= 1.5) best = Math.min(best, kmBetween(p, q));
    return best;
};
// Nejkratší oblouk délek, který pokryje všechny úseky [západ, východ] (délky v -180 až 180, nebo za 180 přes 180. poledník)
const coverLon = (spans) => {
    const parts = [];
    for (const [w, e] of spans) {
        if (e - w >= 360) return [-180, 180];
        const a = ((w + 180) % 360 + 360) % 360 - 180;
        const b = a + (e - w);
        if (b > 180) { parts.push([a, 180], [-180, b - 360]); } else parts.push([a, b]);
    }
    parts.sort((x, y) => x[0] - y[0]);
    const merged = [];
    for (const [a, b] of parts) {
        const last = merged[merged.length - 1];
        if (last && a <= last[1]) last[1] = Math.max(last[1], b); else merged.push([a, b]);
    }
    // Největší mezera mezi úseky (i přes 180. poledník) je mimo oblouk
    let gap = { size: -1 };
    for (let i = 0; i < merged.length; i++) {
        const end = merged[i][1];
        const next = i + 1 < merged.length ? merged[i + 1][0] : merged[0][0] + 360;
        if (next - end > gap.size) gap = { size: next - end, from: next, to: end };
    }
    if (gap.size <= 0) return [-180, 180];
    const w = gap.from > 180 ? gap.from - 360 : gap.from;
    let e = gap.to;
    while (e < w) e += 360;
    return [w, e];
};
const down = (v) => Math.floor(v * 100 - 1e-9) / 100;
const up = (v) => Math.ceil(v * 100 + 1e-9) / 100;
const singleCt = (ct) => (typeof ct === 'string' && /^[A-Z]{2}$/.test(ct) ? ct : '');
// Obdélník státu podle kontinentu: kroužky obrysu (s rezervou 0,1°) a místa státu (s rezervou 0,3°). Kontinent kroužku nebo místa
// bez kontinentu (jen v našeptávači) je kontinent nejbližšího hraného místa státu do 800 km, jinak kontinent státu do 1 500 km od
// jeho bodu, a jinak se vynechá (zámořské území: Guyana a Réunion k Francii v Evropě nepatří, kontinent místa tam napoví nápověda)
export const stateExtent = (state, places, shape) => {
    const anchors = places.filter(place => singleCt(place.ct)).map(place => ({ la: place.la, lo: place.lo, ct: place.ct }));
    const home = singleCt(state.ct) ? { la: state.la, lo: state.lo, ct: state.ct } : null;
    if (home) anchors.push(home);
    const groups = new Map();
    const add = (ct, s, n, w, e) => {
        if (!groups.has(ct)) groups.set(ct, { s: Infinity, n: -Infinity, spans: [] });
        const g = groups.get(ct);
        g.s = Math.min(g.s, s); g.n = Math.max(g.n, n); g.spans.push([w, e]);
    };
    const ctOf = (points) => {
        let best = null;
        for (const anchor of anchors) {
            const km = Math.min(...points.map(p => kmBetween(p, [anchor.la, anchor.lo])));
            if (!best || km < best.km) best = { km, ct: anchor.ct };
        }
        if (best && best.km <= 800) return best.ct;
        return home && Math.min(...points.map(p => kmBetween(p, [home.la, home.lo]))) <= 1500 ? home.ct : '';
    };
    for (const ring of decodeRings(shape)) {
        const lats = ring.map(p => p[0]), lons = ring.map(p => p[1]);
        const box = [Math.min(...lats) - 0.1, Math.max(...lats) + 0.1, Math.min(...lons) - 0.1, Math.max(...lons) + 0.1];
        const ct = ctOf([[(box[0] + box[1]) / 2, (box[2] + box[3]) / 2], ...ring.filter((_, i) => i % 25 === 0)]);
        if (ct) add(ct, ...box);
    }
    for (const place of places) {
        const ct = singleCt(place.ct) || ctOf([[place.la, place.lo]]);
        if (ct) add(ct, place.la - 0.3, place.la + 0.3, place.lo - 0.3, place.lo + 0.3);
    }
    const out = {};
    for (const [ct, g] of [...groups].sort((a, b) => a[0].localeCompare(b[0]))) {
        const [w, e] = coverLon(g.spans);
        out[ct] = [down(Math.max(-90, g.s)), up(Math.min(90, g.n)), down(w), up(e)];
    }
    return Object.keys(out).length ? out : undefined;
};
// Sousedé po souši: dvojice z P47, obrysy do BORDER_KM, opravy BORDER_FIX
export const landNeighbours = (states, borders, shapes) => {
    const byQ = new Map(states.map(state => [state.q, state]));
    const byName = new Map(states.map(state => [state.n, state.q]));
    const key = (a, b) => [a, b].sort().join('|');
    const pairs = new Set();
    for (const { a, b } of borders || []) {
        if (a === b || !byQ.has(a) || !byQ.has(b) || pairs.has(key(a, b))) continue;
        if (shapes && shapes[a] && shapes[b] && shapeGapKm(shapes[a], shapes[b]) <= BORDER_KM) pairs.add(key(a, b));
    }
    const named = ([x, y]) => {
        const a = byName.get(x), b = byName.get(y);
        if (!a || !b) throw new Error(`Soused mimo data: ${x}, ${y}`);
        return key(a, b);
    };
    BORDER_FIX.add.forEach(pair => pairs.add(named(pair)));
    BORDER_FIX.drop.forEach(pair => pairs.delete(named(pair)));
    const out = new Map();
    for (const pair of pairs) {
        const [a, b] = pair.split('|');
        out.set(a, [...(out.get(a) || []), b]);
        out.set(b, [...(out.get(b) || []), a]);
    }
    for (const [q, list] of out) out.set(q, list.sort());
    return out;
};

// Odpovědi Hádej, co jsem podle QID: { druh, otázka → odpověď }
const answersOf = (co) => {
    const map = new Map();
    for (const row of co.items || []) {
        const [q, , kind, , answers] = row;
        const order = co.qs[kind] || [];
        map.set(q, { kind, get: (name) => { const at = order.indexOf(name); return at < 0 || !Array.isArray(answers) ? undefined : answers[at]; } });
    }
    return map;
};
const bit = (value) => (value === 0 || value === 1 ? value : undefined);
const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

export const extendKdeV3 = (inputItems, { co, shapes, borders }) => {
    const items = inputItems.map(item => Object.fromEntries(Object.entries(item).filter(([key]) => !V3_FIELDS.includes(key))));
    const answers = answersOf(co);
    const report = { bb: 0, hl: 0, rg: 0, mo: 0, ja: 0, eu: 0, so: 0, nb: 0, sx: 0, jinyDruh: 0 };
    const states = items.filter(item => item.k === 'stat');
    const neighbours = landNeighbours(states, borders, shapes);
    for (const state of states) {
        const list = neighbours.get(state.q);
        if (list && list.length) { state.nb = list; report.nb++; }
        const box = stateExtent(state, items.filter(item => item.co === state.q && item.k !== 'stat'), shapes && shapes[state.q]);
        if (box) { state.sx = box; report.sx++; }
    }
    for (const item of items) {
        if (!(item.t > 0)) continue;
        if (BOX_KINDS.has(item.k) && shapes) {
            const box = boxOfShape(shapes[item.q]);
            // Obrys musí sedět s polohou místa (jinak by šlo o jiné místo se stejným QID nebo chybu obrysu)
            if (box && item.la >= box[0] - 0.5 && item.la <= box[1] + 0.5) { item.bb = box; report.bb++; }
        }
        const found = answers.get(item.q);
        if (!found) continue;
        if (!(SAME_KIND[item.k] || []).includes(found.kind)) { report.jinyDruh++; continue; }
        const set = (field, value) => { if (value !== undefined) { item[field] = value; report[field]++; } };
        if (item.k === 'stat') {
            set('mo', bit(found.get('more')));
            set('ja', text(found.get('jazyk')));
            set('eu', bit(found.get('eu')));
            set('so', bit(found.get('soused')));
        } else {
            if (item.k === 'mesto') set('hl', bit(found.get('hlavni')));
            const region = text(found.get('region'));
            if (region && region !== item.n) set('rg', region);
        }
    }
    return { items, report };
};
