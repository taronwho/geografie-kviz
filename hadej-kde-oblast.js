// Hádej, kde jsem: co hráč ví ze všech tipů, ne jen z blízkých (hlášení hráče 22. 12. 2026: „Když už jsem tipl Peking a je to
// 1 700 km od něj, je jasné, že to bude v Asii.“). Platí tam, kde platí nápovědy podle znalosti (HINTS_V3_FROM v hadej-kde.js:
// volná hra hned, hádanka dne od 23. 12. 2026). Hádanky dne do 22. 12. 2026 se nemění.
// Oblast: každý špatný tip se vzdáleností dá mezikruží kolem tipu (zaokrouhlení jako na kartě a rezerva), od třetího špatného tipu
// i výseč podle strany světa, odhalená vzdálenost od Prahy totéž kolem Prahy. Průnik se počítá na mřížce po 0,5° (buňka se bere,
// když v ní oblast ležet může, takže oblast je spíš větší) a s tím, co hráč ví z nápověd a tipů (pásma, obdélník státu).
// Co z oblasti plyne (jen to, co je jisté, raději nápověda navíc):
//   - zeměpisná šířka a délka: úseky, ve kterých leží celá oblast (polokoule, pásmo, rovnoběžky, strana od Prahy)
//   - kontinent: všechna místa z dat v oblasti a 150 km kolem ní leží na jednom kontinentu, v okolí není šev kontinentů
//     (CONTINENT_SEAMS) ani obdélník státu z jiného kontinentu (pevnina bez míst v datech) a místo bez jistého kontinentu
//   - vzdálenost od Prahy: celá oblast leží na stejnou stranu od Prahy a v rozpětí nejvýš 3 kroků zaokrouhlení nápovědy
// Popis: docs/sovicka/80-hadej-kde-napovedy.md. Testy: tests/hadej-kde-oblast.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej,
        isNode ? require('./hadej-kde-napovedy.js') : root.MudrlantHadejKdeNapovedy, isNode ? require('./hadej-kde-mapa.js') : root.MudrlantHadejKdeMapa);
    if (isNode) module.exports = api;
    else root.MudrlantHadejKdeOblast = api;
})(typeof self !== 'undefined' ? self : this, (core, H, Napovedy, Mapa) => {
    'use strict';

    const EARTH = 6371;
    const RAD = Math.PI / 180;
    const KM_PER_DEG = EARTH * RAD;
    // Mřížka po 0,5°: 360 řad × 720 sloupců, buňka se bere podle středu s rezervou poloviny úhlopříčky
    const G = 0.5;
    const ROWS = 180 / G;
    const COLS = 360 / G;
    const CELL_KM = Math.SQRT2 * (G / 2) * KM_PER_DEG + 0.5;
    // Okolí oblasti pro kontinent (jako CONTINENT_MARGIN_KM u blízkého tipu)
    const MARGIN_KM = 150;
    // Rezerva vzdálenosti (zaokrouhlení výpočtu) a úhlu (stupně)
    const TOL_KM = 2;
    const TOL_SHARE = 0.002;
    const SECTOR_TOL = 1;
    // Vzdálenost od Prahy je známá, když rozpětí oblasti je nejvýš PRAGUE_STEPS kroků zaokrouhlení nápovědy (asi 9 000 km = po 100 km)
    const PRAGUE_STEPS = 3;
    // Místa jiného státu bez kontinentu: kontinent podle míst stejného státu do SAME_STATE_KM
    const SAME_STATE_KM = 300;

    const rowLat = (i) => -90 + (i + 0.5) * G;
    const colLon = (j) => -180 + (j + 0.5) * G;
    const SIN_ROW = new Float64Array(ROWS);
    const COS_ROW = new Float64Array(ROWS);
    for (let i = 0; i < ROWS; i++) { SIN_ROW[i] = Math.sin(rowLat(i) * RAD); COS_ROW[i] = Math.cos(rowLat(i) * RAD); }
    const COL_RAD = new Float64Array(COLS);
    for (let j = 0; j < COLS; j++) COL_RAD[j] = colLon(j) * RAD;
    const rowOf = (la) => Math.min(ROWS - 1, Math.max(0, Math.floor((la + 90) / G)));
    const colOf = (lo) => ((Math.floor((lo + 180) / G) % COLS) + COLS) % COLS;
    const cellOf = (la, lo) => rowOf(la) * COLS + colOf(lo);
    const SEAM_CELLS = Int32Array.from(Napovedy.SEAM_POINTS.map(point => cellOf(point.la, point.lo)));
    const SEAM_CELLS_V4 = Int32Array.from(Napovedy.SEAM_POINTS_V4.map(point => cellOf(point.la, point.lo)));

    // --- Směr podle mapy (od 26. 12. 2026, hadej-kde-mapa.js): výseč od bodu tipu na Mercatorově mapě, vše ve stupních délky ---
    // Řada mřížky na mapě a poloměr buňky na ní (reach km = okolí navíc), u pólů se mapa bere jako v hadej-kde-mapa.js
    const ROW_MAP = Float64Array.from({ length: ROWS }, (_, i) => Mapa.mercator(rowLat(i)));
    const mapRadius = (la, km) => {
        const deg = km / KM_PER_DEG;
        return deg / Math.cos(Math.min(Mapa.LAT_MAX, Math.abs(la) + deg) * RAD);
    };
    const cellRadii = (km) => Float64Array.from({ length: ROWS }, (_, i) => {
        const edge = Math.min(Mapa.LAT_MAX, Math.abs(rowLat(i)) + G / 2);
        return Math.hypot(G / 2, G / 2 / Math.cos(edge * RAD)) + (km ? mapRadius(rowLat(i), km) : 0);
    });
    let mapCells = null;
    const mapRadii = () => { if (!mapCells) mapCells = { R: cellRadii(0), E: cellRadii(MARGIN_KM) }; return mapCells; };
    // Leží něco z kruhu (dx, dy, poloměr) ve výseči? U meze datové hranice (210 stupňů) a u 180. poledníku se zkusí obě cesty.
    const inMapSector = (plain, lon, dy, radius, mid, half) => {
        const test = (dx) => {
            const length = Math.hypot(dx, dy);
            return length <= radius || angleGap(Mapa.angle(dx, dy), mid) <= half + Math.asin(radius / length) / RAD;
        };
        if (test(Math.abs(plain) > Mapa.EDGE ? plain - Math.sign(plain) * 360 : plain)) return true;
        const wide = Math.abs(plain);
        if (Math.abs(wide - Mapa.EDGE) <= radius && (test(plain) || test(plain - Math.sign(plain) * 360))) return true;
        if (180 - Math.abs(lon) > radius) return false;
        const other = plain - Math.sign(lon) * 360;
        return Math.abs(other) <= Mapa.EDGE + radius && test(other);
    };

    // Úhlový rozdíl dvou azimutů (0 až 180)
    const angleGap = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
    const sideIndex = (side) => H.SIDES.findIndex(entry => entry && side && entry.id === side.id);
    // Nejmenší a největší skutečná vzdálenost, kterou karta ukáže stejně (value: zaokrouhlení jako na kartě nebo v nápovědě)
    const kmRange = (km, value) => {
        const shown = value(km);
        const first = (test) => {
            let lo = 0, hi = 20100;
            for (let k = 0; k < 48; k++) { const mid = (lo + hi) / 2; if (test(value(mid))) hi = mid; else lo = mid; }
            return hi;
        };
        return [first(v => v >= shown), first(v => v > shown)];
    };
    // Nejistota bodu tipu: střed státu, ostrova nebo jezera hráč přesně nezná (polovina poloměru kruhu se stejnou plochou
    // nebo poloviny úhlopříčky obrysu), velké přírodní místo bez rozměru 50 km, bod (město, stavba, hora) 2 km
    const refKm = (item) => {
        if (!item) return 0;
        if (Array.isArray(item.bb) && item.bb.length === 4) {
            const [s, n, w, e] = item.bb;
            return 0.5 * core.distanceKm({ la: s, lo: w }, { la: n, lo: e }) / 2 + 2;
        }
        if (Number.isFinite(item.a) && item.a > 0 && ['stat', 'ostrov', 'jezero'].includes(item.k)) return 0.5 * Math.sqrt(item.a / Math.PI) + 2;
        if (['stat', 'ostrov', 'jezero', 'priroda'].includes(item.k)) return 50;
        return 2;
    };
    // Omezení: mezikruží kolem bodu [min, max] km a výseč (azimut od bodu ke středu strany ± half)
    const ringFrom = (center, km, value, ref, side, map = false) => {
        const [lo, hi] = kmRange(km, value);
        const tol = TOL_KM + TOL_SHARE * hi + ref;
        const ring = { la: center.la, lo: center.lo, min: Math.max(0, lo - tol), max: hi + tol, ref };
        const index = sideIndex(side);
        if (index >= 0 && map) ring.sector = { mid: index * 45, half: 22.5 + SECTOR_TOL, map: true, ref: ref > 0 ? mapRadius(center.la, ref) : 0 };
        else if (index >= 0 && km > ref * 2) ring.sector = { mid: index * 45, half: 22.5 + SECTOR_TOL + (ref > 0 ? Math.asin(Math.min(1, ref / km)) / RAD : 0) };
        return ring;
    };

    // --- Místa z dat: buňka a kontinent (jen jistý, jinak 'X'), obdélníky států (pevnina bez míst) ---
    const singleCt = (ct) => (/^[A-Z]{2}$/.test(String(ct || '')) ? String(ct) : '');
    // Obdélník [jih, sever, západ, východ] jako úseky délek (i přes 180. poledník)
    const boxOf = (box, pad) => ({ s: box[0] - pad, n: box[1] + pad, lon: Napovedy.lonSpan(box[2] - pad, box[3] + pad) });
    const inside = (b, la, lo) => {
        if (la < b.s || la > b.n) return false;
        for (const [a, c] of b.lon) if (lo >= a && lo <= c) return true;
        return false;
    };
    // Státy na dvou kontinentech: obdélníky pevniny po kontinentech ručně (obdélníky z dat jdou přes oba, Turecko má jen
    // evropský přes celou Anatolii), ať pevnina bez míst v datech (sibiřská Arktida) nezůstane bez kontinentu
    const SPLIT_BOXES = {
        'Rusko': { EU: [41.1, 81.9, 19.6, 60], AS: [41.1, 81.9, 60, 190.4] },
        'Kazachstán': { EU: [45, 52, 46.5, 51.5], AS: [40.5, 55.5, 51.5, 87.4] },
        'Turecko': { EU: [40.3, 42.2, 25.5, 29.3], AS: [35.8, 42.2, 26, 44.9] },
        'Egypt': { AF: [21.9, 31.8, 24.6, 32.6], AS: [27.7, 31.4, 32.3, 35] },
        'Indonésie': { AS: [-8.8, 5.9, 95, 119.5], OC: [-11, 4.5, 115.5, 141.1] }
    };
    // Od 26. 12. 2026 (data.v4 z hadej-kde.js): Nová Guinea v Oceánii, zbytek Indonésie v Asii
    const SPLIT_BOXES_V4 = { ...SPLIT_BOXES, 'Indonésie': { AS: [-11, 5.9, 95, 129.9], OC: [-9.2, 0.6, 129.9, 141.1] } };
    const cache = new WeakMap();
    // Buňky míst hned, kontinent místa bez vlastního až při potřebě (jen místa v okolí oblasti, telefon nečeká na všechna)
    const prepared = (data) => {
        if (cache.has(data)) return cache.get(data);
        const items = data.items.filter(item => Number.isFinite(item.la) && Number.isFinite(item.lo));
        // Obdélníky států s jedním kontinentem z dat (sx), státy na dvou kontinentech podle SPLIT_BOXES
        const boxes = [];
        for (const state of items) {
            if (state.k !== 'stat') continue;
            const sx = (data.v4 ? SPLIT_BOXES_V4 : SPLIT_BOXES)[state.n] || (singleCt(state.ct) && state.sx && typeof state.sx === 'object' ? state.sx : null);
            if (!sx) continue;
            for (const [ct, box] of Object.entries(sx)) {
                if (singleCt(ct) && Array.isArray(box) && box.length === 4) boxes.push({ ct, q: state.q, cell: boxOf(box, G / 2), item: boxOf(box, 0.3) });
            }
        }
        // Místa států s vlastním kontinentem po šířce (hledá se jen v pásu SAME_STATE_KM), u státu s jedním kontinentem stačí první blízké
        const byState = new Map();
        for (const other of items) if (other.co && singleCt(other.ct)) { if (!byState.has(other.co)) byState.set(other.co, []); byState.get(other.co).push(other); }
        for (const [q, list] of byState) {
            list.sort((a, b) => a.la - b.la);
            byState.set(q, { list, single: new Set(list.map(other => other.ct)).size === 1 });
        }
        const labels = new Array(items.length).fill('');
        // Kontinent místa: vlastní (jen jeden), jinak podle míst stejného státu do SAME_STATE_KM, jinak podle obdélníků států
        // Vlastní kontinent místa: kód, 'X' u více kontinentů, '' bez kontinentu (ten se dopočítá v labelAt)
        const own = items.map(item => singleCt(item.ct) || (item.ct ? 'X' : ''));
        const labelAt = (k) => {
            if (labels[k]) return labels[k];
            const item = items[k];
            let label = own[k] || 'X';
            if (!own[k]) {
                const near = new Set();
                const group = byState.get(item.co);
                if (group) {
                    const band = SAME_STATE_KM / KM_PER_DEG;
                    let lo = 0, hi = group.list.length;
                    while (lo < hi) { const m = (lo + hi) >> 1; if (group.list[m].la < item.la - band) lo = m + 1; else hi = m; }
                    for (let m = lo; m < group.list.length && group.list[m].la <= item.la + band; m++) {
                        const other = group.list[m];
                        if (near.has(other.ct) || core.distanceKm(item, other) > SAME_STATE_KM) continue;
                        near.add(other.ct);
                        if (group.single) break;
                    }
                }
                if (!near.size) {
                    for (const entry of boxes) if (entry.q === item.co && inside(entry.item, item.la, item.lo)) near.add(entry.ct);
                    if (!near.size) for (const entry of boxes) if (inside(entry.item, item.la, item.lo)) near.add(entry.ct);
                }
                if (near.size === 1) label = [...near][0];
            }
            labels[k] = label;
            return label;
        };
        const out = { items, seams: data.v4 ? SEAM_CELLS_V4 : SEAM_CELLS, cells: Int32Array.from(items.map(item => cellOf(item.la, item.lo))), own, labelAt, boxes };
        cache.set(data, out);
        return out;
    };

    // Lomené úseky (šířka nebo délka) z řad či sloupců mřížky
    const spansOf = (hits, count, at) => {
        const out = [];
        for (let k = 0; k < count; k++) {
            if (!hits[k]) continue;
            const a = at(k) - G / 2, b = at(k) + G / 2;
            const last = out[out.length - 1];
            if (last && a <= last[1] + 1e-9) last[1] = b; else out.push([a, b]);
        }
        return out;
    };
    const overlaps = (set, a, b) => {
        for (const [c, d] of set) if (c <= b && a <= d) return true;
        return false;
    };
    const cosAt = (km) => Math.cos(Math.min(Math.PI, Math.max(0, km) / EARTH));
    // Sloupce řady, kde může ležet bod mezikruží: |Δλ| v [d1, d2] (radiány) kolem délky středu, o sloupec víc na každou stranu.
    // Blízko středu jeden oblouk, u velkého mezikruží (protinožci) oblouk naproti středu, jinak dva oblouky.
    const columnRanges = (lo, d1, d2) => {
        const a = d1 / RAD - G, b = d2 / RAD + G;
        if (a <= 0 && b >= 180) return [[0, COLS - 1]];
        const arcs = b >= 180 ? [[lo + a, 360 - 2 * a]] : a <= 0 ? [[lo - b, 2 * b]] : [[lo - b, b - a], [lo + a, b - a]];
        const out = [];
        for (const [first, length] of arcs) {
            const west = ((first + 180) % 360 + 360) % 360 - 180;
            const from = Math.floor((west + 180) / G), to = Math.floor((west + length + 180) / G);
            if (to >= COLS) out.push([from, COLS - 1], [0, Math.min(COLS - 1, to - COLS)]); else out.push([from, to]);
        }
        out.sort((p, q) => p[0] - q[0]);
        const merged = [];
        for (const range of out) {
            const last = merged[merged.length - 1];
            if (last && range[0] <= last[1] + 1) last[1] = Math.max(last[1], range[1]); else merged.push(range.slice());
        }
        return merged;
    };

    // Sloupce, jejichž buňka (s okrajem pad stupňů) zasahuje do známé délky: úseky sloupců, i přes 180. poledník
    const allowedCols = (lon, pad) => {
        const out = [];
        for (const [c, d] of lon) {
            if (d - c + 2 * pad + G >= 360) return [[0, COLS - 1]];
            for (const shift of [0, 360, -360]) {
                const from = Math.max(0, Math.ceil((c + shift - pad - G / 2 + 180) / G - 0.5 - 1e-9));
                const to = Math.min(COLS - 1, Math.floor((d + shift + pad + G / 2 + 180) / G - 0.5 + 1e-9));
                if (from <= to) out.push([from, to]);
            }
        }
        out.sort((p, q) => p[0] - q[0]);
        const merged = [];
        for (const range of out) {
            const last = merged[merged.length - 1];
            if (last && range[0] <= last[1] + 1) last[1] = Math.max(last[1], range[1]); else merged.push(range.slice());
        }
        return merged;
    };
    // Průnik dvou seřazených seznamů úseků sloupců
    const crossCols = (a, b) => {
        const out = [];
        for (let x = 0, y = 0; x < a.length && y < b.length;) {
            const from = Math.max(a[x][0], b[y][0]), to = Math.min(a[x][1], b[y][1]);
            if (from <= to) out.push([from, to]);
            if (a[x][1] < b[y][1]) x++; else y++;
        }
        return out;
    };

    // Oblast na mřížce: R (kde místo ležet může) a E (R a MARGIN_KM kolem). known omezí šířku a délku (nápovědy, stát).
    // Prochází se jen sloupce, kam sahá nejmenší mezikruží (výpočet v řadě), takže i první tip v telefonu stačí na pár milisekund.
    const area = (rings, known) => {
        const list = rings.slice().sort((a, b) => a.max - b.max);
        const n = list.length;
        const R = [], E = [];
        const rowHit = new Uint8Array(ROWS), colHit = new Uint8Array(COLS), colHitE = new Uint8Array(COLS);
        const mask = new Uint8Array(ROWS * COLS);
        const empty = () => ({ R, E, mask, colHitE, lat: [], lon: [] });
        if (!n) return empty();
        // Pole po mezikružích: sin a cos šířky středu, délka středu, meze cos úhlové vzdálenosti pro R a E, výseč (0 = bez)
        const sinC = new Float64Array(n), cosC = new Float64Array(n), lonC = new Float64Array(n);
        const inR = new Float64Array(n), outR = new Float64Array(n), inE = new Float64Array(n), outE = new Float64Array(n);
        const mid = new Float64Array(n), half = new Float64Array(n);
        const onMap = new Uint8Array(n), refC = new Float64Array(n), latM = new Float64Array(n);
        const radii = list.some(ring => ring.sector && ring.sector.map) ? mapRadii() : null;
        list.forEach((ring, k) => {
            sinC[k] = Math.sin(ring.la * RAD); cosC[k] = Math.cos(ring.la * RAD); lonC[k] = ring.lo * RAD;
            inR[k] = cosAt(ring.min - CELL_KM); outR[k] = cosAt(ring.max + CELL_KM);
            inE[k] = cosAt(ring.min - CELL_KM - MARGIN_KM); outE[k] = cosAt(ring.max + CELL_KM + MARGIN_KM);
            mid[k] = ring.sector ? ring.sector.mid : 0; half[k] = ring.sector ? ring.sector.half : 0;
            if (ring.sector && ring.sector.map) { onMap[k] = 1; refC[k] = ring.sector.ref; latM[k] = Mapa.mercator(ring.la); }
        });
        const lat = known && known.lat ? known.lat : [[-90, 90]];
        const lon = known && known.lon ? known.lon : [[-180, 180]];
        const lonAll = lon.length === 1 && lon[0][0] <= -180 && lon[0][1] >= 180;
        // Sloupce, kde může místo ležet podle známé délky (bez okraje), jednou pro celé volání
        const colR = new Uint8Array(COLS);
        for (const [from, to] of lonAll ? [[0, COLS - 1]] : allowedCols(lon, 0)) colR.fill(1, from, to + 1);
        const padLat = (CELL_KM + MARGIN_KM) / KM_PER_DEG;
        const reach = (list[0].max + CELL_KM + MARGIN_KM) / KM_PER_DEG;
        const rowLo = rowOf(list[0].la - reach), rowHi = rowOf(list[0].la + reach);
        for (let i = rowLo; i <= rowHi; i++) {
            const phi = rowLat(i);
            if (!overlaps(lat, phi - G / 2 - padLat, phi + G / 2 + padLat)) continue;
            const latR = overlaps(lat, phi - G / 2, phi + G / 2);
            const padLon = padLat / Math.max(0.05, COS_ROW[i]);
            // Sloupce nejmenšího mezikruží v této řadě (cos Δλ mezi mezemi E, s rezervou sloupce)
            const a0 = sinC[0] * SIN_ROW[i], b0 = cosC[0] * COS_ROW[i];
            let ranges;
            if (b0 < 1e-9) {
                if (a0 < outE[0] || a0 > inE[0]) continue;
                ranges = [[0, COLS - 1]];
            } else {
                const low = (outE[0] - a0) / b0, high = (inE[0] - a0) / b0;
                if (low > 1 || high < -1) continue;
                ranges = columnRanges(list[0].lo, Math.acos(Math.min(1, high)), Math.acos(Math.max(-1, low)));
            }
            // Jen sloupce, které s okrajem zasahují do známé délky
            if (!lonAll) ranges = crossCols(ranges, allowedCols(lon, padLon));
            for (const [from, to] of ranges) {
                for (let j = from; j <= to; j++) {
                    let r = latR && colR[j] === 1;
                    let e = true;
                    for (let k = 0; k < n; k++) {
                        const dl = COL_RAD[j] - lonC[k];
                        const cosDl = Math.cos(dl);
                        const cosd = sinC[k] * SIN_ROW[i] + cosC[k] * COS_ROW[i] * cosDl;
                        if (cosd < outE[k] || cosd > inE[k]) { e = false; break; }
                        if (r && (cosd < outR[k] || cosd > inR[k])) r = false;
                        if (onMap[k]) {
                            const lonJ = colLon(j), plain = lonJ - list[k].lo, dy = ROW_MAP[i] - latM[k];
                            if (!inMapSector(plain, lonJ, dy, radii.E[i] + refC[k], mid[k], half[k])) { e = false; break; }
                            if (r && !inMapSector(plain, lonJ, dy, radii.R[i] + refC[k], mid[k], half[k])) r = false;
                        } else if (half[k] > 0) {
                            const km = Math.acos(cosd > 1 ? 1 : cosd < -1 ? -1 : cosd) * EARTH;
                            const y = Math.sin(dl) * COS_ROW[i];
                            const x = cosC[k] * SIN_ROW[i] - sinC[k] * COS_ROW[i] * cosDl;
                            const gap = angleGap(Math.atan2(y, x) / RAD, mid[k]);
                            const slackE = km <= CELL_KM + MARGIN_KM ? 180 : Math.asin((CELL_KM + MARGIN_KM) / km) / RAD;
                            if (gap > half[k] + slackE) { e = false; break; }
                            const slackR = km <= CELL_KM ? 180 : Math.asin(CELL_KM / km) / RAD;
                            if (r && gap > half[k] + slackR) r = false;
                        }
                    }
                    if (!e) continue;
                    const cell = i * COLS + j;
                    mask[cell] = 1;
                    E.push(cell);
                    colHitE[j] = 1;
                    if (r) { R.push(cell); rowHit[i] = 1; colHit[j] = 1; }
                }
            }
        }
        return { R, E, mask, colHitE, lat: spansOf(rowHit, ROWS, rowLat), lon: spansOf(colHit, COLS, colLon) };
    };

    const create = (ctx) => {
        const { PRAGUE, cardKm, pragueKm, roundKm } = ctx;
        // Směr podle mapy (od 26. 12. 2026), dřív nejkratší cesta po kouli
        const map = Boolean(ctx.map);
        const bearing = map ? Mapa.bearing : H.bearing;
        // Mezikruží z tipu, jak ho ukázala karta (fb s výsečí od třetího špatného tipu), tip bez vzdálenosti nic nedá
        const ringOf = (guessItem, fb) => {
            if (!guessItem || !fb || fb.right || fb.inside || fb.near || !Number.isFinite(fb.km)) return null;
            return ringFrom(guessItem, fb.km, cardKm, refKm(guessItem), fb.side, map);
        };
        // Odhalená vzdálenost od Prahy je totéž jako tip na Prahu se směrem
        const pragueRing = (secret) => {
            const km = core.distanceKm(PRAGUE, secret);
            return ringFrom(PRAGUE, km, pragueKm, 0, H.sideOf(bearing(PRAGUE, secret)), map);
        };

        // Vzdálenost od Prahy z oblasti: stejná strana a malé rozpětí
        const sinP = Math.sin(PRAGUE.la * RAD), cosP = Math.cos(PRAGUE.la * RAD);
        const pragueKnown = (secret, cells) => {
            const km = core.distanceKm(PRAGUE, secret);
            if (!cells.length || km < 30) return false;
            const shown = roundKm(km);
            const step = shown >= 1000 ? 100 : shown >= 100 ? 50 : 10;
            const mid = H.SIDES.indexOf(H.sideOf(bearing(PRAGUE, secret))) * 45;
            const pragueMap = Mapa.mercator(PRAGUE.la);
            let low = Infinity, high = -Infinity;
            for (const cell of cells) {
                const i = Math.floor(cell / COLS), j = cell % COLS;
                const dl = COL_RAD[j] - PRAGUE.lo * RAD;
                const cosd = sinP * SIN_ROW[i] + cosP * COS_ROW[i] * Math.cos(dl);
                const d = Math.acos(Math.max(-1, Math.min(1, cosd))) * EARTH;
                if (d <= CELL_KM) return false;
                low = Math.min(low, d - CELL_KM);
                high = Math.max(high, d + CELL_KM);
                if (high - low > PRAGUE_STEPS * step) return false;
                if (map) {
                    const dx = Mapa.lonStep(PRAGUE.lo, colLon(j)), dy = ROW_MAP[i] - pragueMap;
                    if (angleGap(Mapa.angle(dx, dy), mid) + Math.asin(Math.min(1, mapRadii().R[i] / Math.hypot(dx, dy))) / RAD > 22.5) return false;
                    continue;
                }
                const y = Math.sin(dl) * COS_ROW[i];
                const x = cosP * SIN_ROW[i] - sinP * COS_ROW[i] * Math.cos(dl);
                if (angleGap(Math.atan2(y, x) / RAD, mid) + Math.asin(Math.min(1, CELL_KM / d)) / RAD > 22.5) return false;
            }
            return true;
        };

        // Kontinent z oblasti: místa z dat v E, švy a obdélníky států z jiného kontinentu
        const continentOf = (secret, shape, data) => {
            const ct = singleCt(secret.ct);
            if (!ct || !shape.E.length) return '';
            const { cells, own, labelAt, boxes, seams } = prepared(data);
            for (const cell of seams) if (shape.mask[cell]) return '';
            // Nejdřív místa s vlastním kontinentem (levné), pak místa bez něj
            const rest = [];
            for (let k = 0; k < cells.length; k++) {
                if (!shape.mask[cells[k]]) continue;
                if (!own[k]) rest.push(k); else if (own[k] !== ct) return '';
            }
            for (const k of rest) if (labelAt(k) !== ct) return '';
            let rowMin = ROWS, rowMax = -1;
            for (const cell of shape.E) { const i = Math.floor(cell / COLS); if (i < rowMin) rowMin = i; if (i > rowMax) rowMax = i; }
            // Obdélník státu z jiného kontinentu: buňky, jejichž střed leží v obdélníku (s okrajem půl buňky), proti masce E
            for (const { ct: other, cell: box } of boxes) {
                if (other === ct) continue;
                const rowA = Math.max(rowMin, Math.ceil((box.s + 90) / G - 0.5 - 1e-9)), rowB = Math.min(rowMax, Math.floor((box.n + 90) / G - 0.5 + 1e-9));
                if (rowA > rowB) continue;
                for (const [a, b] of box.lon) {
                    const colA = Math.max(0, Math.ceil((a + 180) / G - 0.5 - 1e-9)), colB = Math.min(COLS - 1, Math.floor((b + 180) / G - 0.5 + 1e-9));
                    let cols = false;
                    for (let j = colA; j <= colB && !cols; j++) if (shape.colHitE[j]) cols = true;
                    if (!cols) continue;
                    for (let i = rowA; i <= rowB; i++) {
                        const row = i * COLS;
                        for (let j = colA; j <= colB; j++) if (shape.mask[row + j]) return '';
                    }
                }
            }
            return ct;
        };

        // Znalost z oblasti: rings (tipy se vzdáleností, odhalená vzdálenost od Prahy), known (co hráč už ví), secret (hledané místo)
        const knowledge = (secret, rings, known, data) => {
            const list = (rings || []).filter(Boolean);
            if (!list.length || !secret) return {};
            const shape = area(list, known);
            // Pojistka: hledané místo musí v oblasti ležet, jinak se z oblasti nic nevyvozuje
            if (!shape.R.includes(cellOf(secret.la, secret.lo))) return {};
            const delta = { lat: shape.lat, lon: shape.lon };
            if (continentOf(secret, shape, data)) delta.continent = true;
            if (secret.k !== 'stat' && pragueKnown(secret, shape.R)) delta.prague = true;
            return delta;
        };
        return { ringOf, pragueRing, knowledge, continentOf, pragueKnown };
    };

    return { G, ROWS, COLS, CELL_KM, MARGIN_KM, SPLIT_BOXES, SPLIT_BOXES_V4, PRAGUE_STEPS, SAME_STATE_KM, kmRange, refKm, ringFrom, area, prepared, cellOf, columnRanges, create };
});
