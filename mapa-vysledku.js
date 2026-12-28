// Vlastní mapa ve výsledku otázky (záložka Mapa): logika bez DOM. Projekce, rozbalení dat (data/mapa-vysledku.json a dílky
// data/mapa-vysledku/*.json, skript scripts/build-mapa-vysledku.mjs), výběr dílků, nejbližší stát a rozmístění popisků.
// Kreslí mapa-vysledku-ui.js, testy v tests/mapa-vysledku.test.js. Podklad Natural Earth, žádný cizí server.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = api;
    else root.MudrlantMapaVysledku = api;
})(typeof self !== 'undefined' ? self : this, (core) => {
    'use strict';

    const { distanceKm, REGIONAL_DIGITS } = core;

    // Místo na pobřeží nebo na hranici: tak daleko může být stát, ke kterému ještě patří (obrysy jsou zjednodušené)
    const NEAR_KM = 15, BORDER_KM = 30;
    const DEFAULT_ZOOM = 5, MIN_ZOOM = 2, MAX_ZOOM = 8;
    // Od tohohle přiblížení se kreslí podrobné dílky, pod ním přehled světa
    const DETAIL_ZOOM = 6;
    // Svět přehledu a podrobností v jednotkách (2^n); jeden dílek má počátek ve svém levém horním rohu
    // a obrysy pro hledání místa jménu mají hrubší krok 1/2^12 světa
    const OVERVIEW_BITS = 14, DETAIL_BITS = 17, AREA_BITS = 12;
    const TILE_SIZE = 256, MAX_LAT = 85.05112878;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    // Zámořské části států: na mapě mají svoje jméno (Martinik, ne Francie uprostřed Karibiku). Jižní, severní, západní a východní okraj.
    const PARTS = {
        Francie: [['Martinik', 14.2, 15, -61.4, -60.7], ['Guadeloupe', 15.7, 16.7, -62, -60.9], ['Réunion', -21.6, -20.7, 55, 56], ['Mayotte', -13.2, -12.4, 44.8, 45.5], ['Francouzská Guyana', 1.9, 6, -55, -51.3]],
        Nizozemsko: [['Svatý Eustach', 17.4, 17.57, -63.1, -62.9], ['Saba', 17.58, 17.7, -63.35, -63.15], ['Bonaire', 11.9, 12.4, -68.6, -68.1]],
        Španělsko: [['Kanárské ostrovy', 27.4, 29.6, -18.4, -13.2]],
        Portugalsko: [['Azory', 36.7, 40, -31.5, -24.8], ['Madeira', 32.2, 33.3, -17.5, -16.1]],
        Norsko: [['Špicberky', 74, 81, 10, 34], ['Jan Mayen', 70.6, 71.3, -9.3, -7.7]],
        Ekvádor: [['Galapágy', -1.7, 1, -92.2, -89]],
        Chile: [['Velikonoční ostrov', -27.4, -26.9, -109.7, -109]],
        'Spojené státy americké': [['Havaj', 18.6, 22.6, -160.7, -154.5]]
    };
    // Jméno části státu, do které padnou všechny dané body [šířka, délka], jinak prázdné
    const partName = (state, points) => ((PARTS[state] || []).find(([, south, north, west, east]) => points.every(([lat, lon]) => lat >= south && lat <= north && lon >= west && lon <= east)) || [''])[0];

    // --- Projekce ---

    // Poloha ve světě Mercatora 0–1 (zleva od 180. poledníku, shora od 85. rovnoběžky)
    const project = (lat, lon) => {
        const sin = Math.sin(clamp(lat, -MAX_LAT, MAX_LAT) * Math.PI / 180);
        return [(((lon + 180) % 360 + 360) % 360) / 360, 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)];
    };
    const unproject = (x, y) => [Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI, x * 360 - 180];
    // Výřez s místem uprostřed; left, top = levý horní roh v pixelech světa daného přiblížení
    const createView = ({ lat, lon, zoom, width, height }) => {
        const size = TILE_SIZE * 2 ** zoom, [x, y] = project(lat, lon);
        return { lat, lon, zoom, width, height, size, x, y, left: x * size - width / 2, top: y * size - height / 2 };
    };
    // Kopie světa, které výřez protíná (u 180. poledníku dvě)
    const worldCopies = (view, margin = 0) => {
        const copies = [];
        for (let copy = Math.floor((view.left - margin) / view.size); copy * view.size < view.left + view.width + margin; copy++) copies.push(copy);
        return copies;
    };

    // --- Data ---

    // Stejný zápis jako decodeNumbers v quiz-core.js, jen rovnou do pole souřadnic: přehled má přes 100 tisíc čísel a na telefonu
    // se rozbaluje před prvním kreslením
    const DIGITS = new Uint8Array(128);
    [...REGIONAL_DIGITS].forEach((digit, value) => { DIGITS[digit.charCodeAt(0)] = value; });
    let buffer = new Int32Array(4096);
    // step = krok souřadnic; ty jsou zapsané jako rozdíly od předchozího bodu. Bez step jde o prostá čísla.
    const decode = (text, step) => {
        const length = text.length;
        if (buffer.length < length) buffer = new Int32Array(length * 2);
        let at = 0, value = 0, shift = 0;
        for (let i = 0; i < length; i++) {
            const chunk = DIGITS[text.charCodeAt(i)];
            if (chunk > 31) { value |= (chunk & 31) << shift; shift += 5; continue; }
            value |= chunk << shift;
            const number = value & 1 ? -((value + 1) >> 1) : value >> 1;
            buffer[at] = step ? number * step + (at > 1 ? buffer[at - 2] : 0) : number;
            at++; value = 0; shift = 0;
        }
        return buffer.slice(0, at);
    };
    const decodeNumbers = (text) => decode(text, 0);
    const decodePath = (text, step = 1) => decode(text, step);
    const withBox = (item, paths) => {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const path of paths) for (let i = 0; i < path.length; i += 2) {
            if (path[i] < x0) x0 = path[i];
            if (path[i] > x1) x1 = path[i];
            if (path[i + 1] < y0) y0 = path[i + 1];
            if (path[i + 1] > y1) y1 = path[i + 1];
        }
        item.x0 = x0; item.y0 = y0; item.x1 = x1; item.y1 = y1;
        return item;
    };
    const shapes = (list, kind) => (list || []).map(entry => { const paths = (Array.isArray(entry) ? entry : [entry]).map(ring => decodePath(ring)); return withBox({ kind, paths }, paths); });
    const decodePlaces = (text) => text ? text.split(';').map(entry => { const [name, numbers] = entry.split('='); return [name, ...decodeNumbers(numbers)]; }) : [];
    // Rozbalí jeden kus dat (přehled, nebo dílek); bits = velikost světa, x a y = počátek dílku v jeho jednotkách
    const decodeCell = (raw, bits, x = 0, y = 0) => ({
        bits, x, y,
        // Každý prstenec zvlášť, ať jde vynechat, co je mimo výřez; díry (Lesotho) drží u svého státu
        states: (raw.s || []).map(([state, ...rings]) => { const paths = rings.map(ring => decodePath(ring)); const boxes = paths.map(path => withBox({}, [path])); return { state, paths, boxes, x0: Math.min(...boxes.map(box => box.x0)), y0: Math.min(...boxes.map(box => box.y0)), x1: Math.max(...boxes.map(box => box.x1)), y1: Math.max(...boxes.map(box => box.y1)) }; }),
        islands: shapes(raw.i), ice: shapes(raw.g), shelves: shapes(raw.f), lakes: shapes(raw.l),
        borders: shapes(raw.b), dashed: shapes(raw.d), regions: shapes(raw.k),
        rivers: (raw.r || []).map(([rank, name, text]) => { const path = decodePath(text); return withBox({ rank, name, paths: [path] }, [path]); }),
        cities: decodePlaces(raw.c).map(([name, cx, cy, rank]) => ({ name, x: cx, y: cy, zoom: (rank >> 1) / 10, capital: rank % 2 === 1 })),
        peaks: decodePlaces(raw.h).map(([name, px, py, elevation]) => ({ name, x: px, y: py, elevation })),
        areas: (raw.a || []).map(([kind, name, zoom, ...rings]) => { const paths = rings.map(ring => decodePath(ring, 2 ** (bits - AREA_BITS))); return withBox({ kind, name, zoom: zoom / 10, paths }, paths); })
    });
    const decodeOverview = (raw) => ({ names: raw.states, tiles: new Set(raw.tiles.split(' ')), cell: Object.assign(decodeCell(raw, OVERVIEW_BITS), { tiny: raw.m || [] }) });
    const tileOrigin = (name) => { const [z, x, y] = name.split('-').map(Number), size = 2 ** (DETAIL_BITS - z); return [x * size, y * size]; };
    const decodeTile = (name, raw) => decodeCell(raw, DETAIL_BITS, ...tileOrigin(name));

    // Dílky, které výřez potřebuje: nejmenší buňky (přiblížení 6) se dohledají v soupisu i mezi většími. Kde dílek není, je moře.
    const tilesFor = (view, available) => {
        const found = new Set(), count = 2 ** DETAIL_ZOOM, size = view.size / count;
        for (let row = Math.floor(view.top / size); row * size < view.top + view.height; row++) {
            if (row < 0 || row >= count) continue;
            for (let column = Math.floor(view.left / size); column * size < view.left + view.width; column++) {
                const x = ((column % count) + count) % count;
                for (let up = 0; up <= DETAIL_ZOOM; up++) {
                    const name = `${DETAIL_ZOOM - up}-${x >> up}-${row >> up}`;
                    if (available.has(name)) { found.add(name); break; }
                }
            }
        }
        return [...found];
    };

    // --- Umístění na obrazovce ---

    // Převod jednotek kusu dat na pixely výřezu; volá visit(měřítko, posun x, posun y) pro každou viditelnou kopii světa
    // V přiblížení 2 a 3 stačí mřížka celých pixelů, celý svět má pak míň bodů. GRID = dílků na pixel.
    const GRID = 2;
    const placements = (cell, view, margin = 0) => {
        const scale = view.size / 2 ** cell.bits;
        // west, east = okraje světa v jednotkách kusu dat (šev na 180. poledníku, viz trace)
        return worldCopies(view, margin).map(copy => ({ scale, dx: cell.x * scale + copy * view.size - view.left, dy: cell.y * scale - view.top, west: -cell.x, east: 2 ** cell.bits - cell.x, wide: view.width, high: view.height, grid: view.zoom <= 3 ? 1 : GRID }));
    };
    const isVisible = (item, { scale, dx, dy }, view, margin = 0) => item.x1 * scale + dx >= -margin && item.x0 * scale + dx <= view.width + margin && item.y1 * scale + dy >= -margin && item.y0 * scale + dy <= view.height + margin;
    // Cesta do kreslicího plátna (moveTo, lineTo, closePath). Body padnou na mřížku (grid) a opakované se vynechají: v malém
    // přiblížení ubude většina bodů a sousedé na sebe pořád navazují, protože se zaokrouhlují stejně.
    // Body za okrajem světa se vysunou o SEAM pixelů: kopie světa se na 180. poledníku překryjí a nezůstane mezi nimi čára.
    // Část cesty, která celá leží za stejným okrajem výřezu (wide, high), se zkrátí na spojnici krajních bodů: ve výřezu se tím
    // nic nezmění a z Ruska nebo Kanady zbude pár bodů. OUTSIDE = rezerva na tloušťku čar.
    const SEAM = 1.5, OUTSIDE = 16;
    const trace = (target, path, { scale, dx, dy, west = -Infinity, east = Infinity, wide = Infinity, high = Infinity, grid = GRID }, closed) => {
        const far = wide + OUTSIDE, low = high + OUTSIDE;
        let lastX = NaN, lastY = NaN, lastSide = 0, drawnSide = 0, count = 0, waiting = false;
        for (let i = 0; i < path.length; i += 2) {
            const unit = path[i], shift = unit < west ? -SEAM : unit > east ? SEAM : 0;
            const x = Math.round((unit * scale + dx + shift) * grid) / grid, y = Math.round((path[i + 1] * scale + dy) * grid) / grid;
            if (x === lastX && y === lastY) continue;
            const side = (x < -OUTSIDE ? 1 : x > far ? 2 : 0) | (y < -OUTSIDE ? 4 : y > low ? 8 : 0);
            // Předchozí bod počká: když leží se sousedy za stejným okrajem, vynechá se
            if (waiting && !(drawnSide & lastSide & side)) { target.lineTo(lastX, lastY); drawnSide = lastSide; }
            if (count) waiting = true; else { target.moveTo(x, y); drawnSide = side; }
            lastX = x; lastY = y; lastSide = side; count++;
        }
        if (waiting) target.lineTo(lastX, lastY);
        if (closed && count) {
            // Ostrůvek menší než půl pixelu by zmizel, zůstane jako tečka
            if (count < 3) { target.lineTo(lastX + 1, lastY); target.lineTo(lastX + 1, lastY + 1); target.lineTo(lastX, lastY + 1); }
            target.closePath();
        }
        return count;
    };

    // --- Který stát ---

    const insideRing = (path, x, y) => {
        let odd = false;
        for (let i = 0, j = path.length - 2; i < path.length; j = i, i += 2) {
            const ay = path[i + 1], by = path[j + 1];
            if (ay > y !== by > y && x < (path[j] - path[i]) * (y - ay) / (by - ay) + path[i]) odd = !odd;
        }
        return odd;
    };
    const insidePaths = (paths, x, y) => paths.reduce((odd, path) => insideRing(path, x, y) !== odd, false);
    const EARTH_KM = 40075;
    // Vzdálenost bodu od obrysu nejbližšího z daných států v km, i přes 180. poledník
    const nearestState = (cell, entries, px, py, lat) => {
        const world = 2 ** cell.bits;
        let state = -1, best = Infinity;
        for (const entry of entries) for (const [index, path] of entry.paths.entries()) for (const turn of [-world, 0, world]) {
            const box = entry.boxes[index], x = px + turn;
            if (Math.max(box.x0 - x, 0, x - box.x1) ** 2 + Math.max(box.y0 - py, 0, py - box.y1) ** 2 >= best) continue;
            for (let i = 0, j = path.length - 2; i < path.length; j = i, i += 2) {
                const ax = path[j], ay = path[j + 1], ex = path[i] - ax, ey = path[i + 1] - ay, length = ex * ex + ey * ey;
                const t = length ? clamp(((x - ax) * ex + (py - ay) * ey) / length, 0, 1) : 0;
                const distance = (ax + ex * t - x) ** 2 + (ay + ey * t - py) ** 2;
                if (distance < best) { best = distance; state = entry.state; }
            }
        }
        return { state, km: Math.sqrt(best) / world * EARTH_KM * Math.cos(clamp(lat, -84, 84) * Math.PI / 180) };
    };
    // Stát (nebo území), na kterém místo leží nebo je u jeho břehu (own), jinak nejbližší: { state, own, km }.
    // prefer = pořadí státu, ke kterému místo podle hry patří: na hranici (Sněžka) má přednost před sousedem.
    const stateAt = (cell, lat, lon, prefer = -1) => {
        const world = 2 ** cell.bits, [fx, fy] = project(lat, lon), px = fx * world - cell.x, py = fy * world - cell.y;
        const own = (state) => ({ state, own: true, km: 0 });
        if (prefer >= 0 && nearestState(cell, cell.states.filter(entry => entry.state === prefer), px, py, lat).km <= BORDER_KM) return own(prefer);
        // Vatikán a další státečky v přehledu splynou se sousedem, mají proto střed a poloměr zvlášť
        for (const [state, tinyLat, tinyLon, radius] of cell.tiny || []) if (distanceKm({ la: lat, lo: lon }, { la: tinyLat, lo: tinyLon }) <= radius) return own(state);
        for (const entry of cell.states) if (px >= entry.x0 && px <= entry.x1 && py >= entry.y0 && py <= entry.y1 && insidePaths(entry.paths, px, py)) return own(entry.state);
        const { state, km } = nearestState(cell, cell.states, px, py, lat);
        return { state, own: state >= 0 && km < NEAR_KM, km };
    };

    // --- Popisky ---

    // Hrubá mřížka výřezu: který stát je v kterém políčku (−1 moře). Popisky států, moří a krajiny si v ní hledají místo.
    const MASK = 6;
    const createMask = (view) => ({ columns: Math.ceil(view.width / MASK), rows: Math.ceil(view.height / MASK) });
    // Vyplní políčka mnohoúhelníku (sudá–lichá), visit(index políčka)
    const fillShape = (mask, paths, { scale, dx, dy }, visit) => {
        const { columns, rows } = mask, crossings = new Map();
        for (const path of paths) {
            for (let i = 0, j = path.length - 2; i < path.length; j = i, i += 2) {
                const ay = (path[j + 1] * scale + dy) / MASK - 0.5, by = (path[i + 1] * scale + dy) / MASK - 0.5;
                if (ay === by) continue;
                const first = Math.max(0, Math.ceil(Math.min(ay, by))), last = Math.min(rows - 1, Math.ceil(Math.max(ay, by)) - 1);
                if (first > last) continue;
                const ax = (path[j] * scale + dx) / MASK - 0.5, bx = (path[i] * scale + dx) / MASK - 0.5;
                for (let row = first; row <= last; row++) {
                    const x = ax + (bx - ax) * (row - ay) / (by - ay);
                    const list = crossings.get(row);
                    if (list) list.push(x); else crossings.set(row, [x]);
                }
            }
        }
        for (const [row, list] of crossings) {
            list.sort((a, b) => a - b);
            for (let i = 0; i + 1 < list.length; i += 2) {
                const from = Math.max(0, Math.ceil(list[i])), to = Math.min(columns - 1, Math.ceil(list[i + 1]) - 1);
                for (let column = from; column <= to; column++) visit(row * columns + column);
            }
        }
    };
    const ownerMask = (view, cells) => {
        const mask = createMask(view), owners = new Int16Array(mask.columns * mask.rows).fill(-1);
        for (const cell of cells) for (const at of placements(cell, view)) for (const entry of cell.states) {
            if (isVisible(entry, at, view)) fillShape(mask, entry.paths, at, index => { owners[index] = entry.state; });
        }
        return { ...mask, owners };
    };

    // Obsazená místa: obdélníky [x0, y0, x1, y1]
    const overlaps = (a, b, pad = 0) => a[0] < b[2] + pad && a[2] > b[0] - pad && a[1] < b[3] + pad && a[3] > b[1] - pad;
    const EDGE = 4;
    const createBoard = (view, reserved) => {
        const boxes = [...reserved];
        const fits = (list, pad) => list.every(box => box[0] >= EDGE && box[1] >= EDGE && box[2] <= view.width - EDGE && box[3] <= view.height - EDGE && !boxes.some(other => overlaps(box, other, pad)));
        return { fits: (list, pad = 2) => fits(list, pad), take: (list) => { boxes.push(...list); } };
    };
    // Špička připínáčku je uprostřed výřezu, tělo (40 px) nad ní; tlačítka vpravo nahoře, řádek o původu dole
    const PIN = { half: 19, height: 41 }, BUTTONS = { width: 54, height: 98 }, FOOTER = 24;
    const reservedBoxes = (view) => [
        // Připínáček: hlava a užší špička, vedle špičky je na mapě místo pro tečku blízkého města
        [view.width / 2 - PIN.half, view.height / 2 - PIN.height, view.width / 2 + PIN.half, view.height / 2 - 11],
        [view.width / 2 - 11, view.height / 2 - 11, view.width / 2 + 11, view.height / 2 + 5],
        [view.width - BUTTONS.width, 0, view.width, BUTTONS.height],
        [0, view.height - FOOTER, view.width, view.height]
    ];

    const MIN_FONT = 11;
    const STYLES = {
        state: { weight: 700, size: 13 }, pinState: { weight: 800, size: 15 }, ocean: { weight: 600, size: 14, italic: true }, sea: { weight: 500, size: 12, italic: true },
        islet: { weight: 700, size: 12 }, capital: { weight: 700, size: 12.5 }, city: { weight: 600, size: 11.5 }, town: { weight: 500, size: 11 }, region: { weight: 600, size: 11, italic: true },
        range: { weight: 600, size: 11, italic: true }, kraj: { weight: 600, size: 11.5 }, river: { weight: 500, size: 11, italic: true }, lake: { weight: 500, size: 11, italic: true }, peak: { weight: 500, size: 11 }
    };
    const LINE = 1.16;
    // Možná rozdělení jména na řádky, od jednoho řádku po nejužší
    const wraps = (name, limit = 3) => {
        const words = name.split(' '), out = [[name]];
        for (let count = 2; count <= Math.min(limit, words.length); count++) {
            let best = null;
            const pick = (start, left, lines) => {
                if (left === 1) {
                    const all = [...lines, words.slice(start).join(' ')], longest = Math.max(...all.map(line => line.length));
                    if (!best || longest < best.longest) best = { all, longest };
                    return;
                }
                for (let end = start + 1; end <= words.length - left + 1; end++) pick(end, left - 1, [...lines, words.slice(start, end).join(' ')]);
            };
            pick(0, count, []);
            // Jednoslabičné předložky a spojky nezůstanou na konci řádku
            if (best && best.all.slice(0, -1).every(line => !/(^| )[a-zA-Z]$/.test(line))) out.push(best.all);
        }
        return out;
    };

    // Rozmístí popisky výřezu. measure(text, styl) vrací šířku v pixelech. Výsledek: [{ kind, style, lines, x, y, angle, dot }],
    // x a y = střed textu; dot = tečka města nebo vrchol hory.
    const layoutLabels = ({ view, cells, seas, names, pinState = -1, measure }) => {
        const board = createBoard(view, reservedBoxes(view)), labels = [], used = new Set();
        const mask = ownerMask(view, cells), { columns, rows, owners } = mask;
        const total = columns * rows;
        const blockOf = (lines, style) => { const size = STYLES[style].size; return { width: Math.max(...lines.map(line => measure(line, STYLES[style]))), height: lines.length * size * LINE }; };
        const boxAt = (x, y, { width, height }) => [x - width / 2, y - height / 2, x + width / 2, y + height / 2];
        const put = (label, boxes) => { board.take(boxes); labels.push({ ...label, boxes }); if (label.name) used.add(label.name); };
        const centreX = view.width / 2, centreY = view.height / 2;
        // Podíl pevniny pod obdélníkem
        const landShare = (box) => {
            let land = 0, all = 0;
            for (let row = Math.max(0, Math.floor(box[1] / MASK)); row <= Math.min(rows - 1, Math.floor(box[3] / MASK)); row++) for (let column = Math.max(0, Math.floor(box[0] / MASK)); column <= Math.min(columns - 1, Math.floor(box[2] / MASK)); column++) { all++; if (owners[row * columns + column] >= 0) land++; }
            return all ? land / all : 1;
        };

        // Součtová tabulka políček oblasti: podíl oblasti pod obdélníkem popisku
        const sums = new Int32Array((columns + 1) * (rows + 1));
        // Oblast = políčka pole field s hodnotou value (u moří jen mimo pevninu); vrátí i obdélník, ve kterém leží
        const loadSums = ({ field, value, offshore }) => {
            let count = 0, sumX = 0, sumY = 0, left = columns, right = -1, top = rows, bottom = -1;
            for (let row = 0, index = 0; row < rows; row++) {
                let line = 0;
                for (let column = 0, sum = (row + 1) * (columns + 1) + 1; column < columns; column++, index++, sum++) {
                    if (field[index] === value && !(offshore && owners[index] >= 0)) {
                        line++; sumX += column; sumY += row;
                        if (column < left) left = column;
                        if (column > right) right = column;
                    }
                    sums[sum] = sums[sum - columns - 1] + line;
                }
                if (line) { count += line; if (row < top) top = row; bottom = row; }
            }
            return { count, x: (sumX / count + 0.5) * MASK, y: (sumY / count + 0.5) * MASK, x0: left * MASK, y0: top * MASK, x1: (right + 1) * MASK, y1: (bottom + 1) * MASK };
        };
        const share = (left, top, right, bottom) => {
            const x0 = clamp(Math.floor(left / MASK), 0, columns), x1 = clamp(Math.ceil(right / MASK), 0, columns), y0 = clamp(Math.floor(top / MASK), 0, rows), y1 = clamp(Math.ceil(bottom / MASK), 0, rows);
            const area = (x1 - x0) * (y1 - y0), wide = columns + 1;
            return area > 0 ? (sums[y1 * wide + x1] - sums[y0 * wide + x1] - sums[y1 * wide + x0] + sums[y0 * wide + x0]) / area : 0;
        };
        // Nejlepší místo pro jméno uvnitř oblasti: co nejvíc v oblasti, co nejblíž jejímu středu
        const placeInside = (name, style, kind, where, { least = 0.9, limit = 3, minimum = 6 } = {}) => {
            if (!name || used.has(name)) return false;
            const region = loadSums(where);
            if (region.count < minimum) return false;
            let best = null;
            for (const lines of wraps(name, limit)) {
                const block = blockOf(lines, style);
                if (block.width > view.width - 2 * EDGE || block.width * block.height > region.count * MASK * MASK * 1.6) continue;
                const halfX = block.width / 2, halfY = block.height / 2;
                // Střed jména, které má v oblasti ležet z větší části, je vždy v jejím obdélníku
                const firstX = EDGE + halfX + Math.max(0, Math.ceil((region.x0 - EDGE - halfX) / 9)) * 9, firstY = EDGE + halfY + Math.max(0, Math.ceil((region.y0 - EDGE - halfY) / 7)) * 7;
                const lastX = Math.min(view.width - EDGE - halfX, region.x1), lastY = Math.min(view.height - EDGE - halfY, region.y1);
                for (let y = firstY; y <= lastY; y += 7) {
                    for (let x = firstX; x <= lastX; x += 9) {
                        const covered = share(x - halfX, y - halfY, x + halfX, y + halfY);
                        if (covered < least) continue;
                        const score = covered * 1.4 - Math.hypot((x - region.x) / view.width, (y - region.y) / view.height) - lines.length * 0.06;
                        if (best && score <= best.score) continue;
                        const box = boxAt(x, y, block);
                        if (board.fits([box], 3)) best = { score, x, y, lines, box };
                    }
                }
            }
            if (!best) return false;
            put({ kind, style, name, lines: best.lines, x: best.x, y: best.y, angle: 0 }, [best.box]);
            return true;
        };

        // Bod s tečkou: jméno vpravo, vlevo, nad, pod nebo šikmo
        const placePoint = (name, style, kind, x, y, radius, { pad = 3, allowed = null, reachY = radius, marked = true, behind = false } = {}) => {
            if (!name || used.has(name) || x < 6 || y < 6 || x > view.width - 6 || y > view.height - 6) return false;
            // Místo pod připínáčkem: tečka je zakrytá špičkou, jméno se dá vedle něj
            const away = Math.hypot(x - centreX, y - centreY), atPin = away < (kind === 'peak' ? 2.5 : 9 + Math.max(0, view.zoom - 5) * 2.5);
            const dot = marked ? [x - radius, y - reachY, x + radius, y + reachY] : [x - 3, y - 3, x + 3, y + 3];
            // Tečka velkého města schovaná za připínáčkem (behind): jméno hned vedle něj na straně tečky, ať je u malého místa vidět, u čeho leží
            const hidden = behind && !atPin && reservedBoxes(view).slice(0, 2).some(pin => overlaps(dot, pin, 1));
            if (!atPin && !hidden && !board.fits([dot], 1)) return false;
            const block = blockOf([name], style), sideX = radius + 3 + block.width / 2, sideY = reachY + 2 + block.height / 2;
            const spots = atPin
                ? [[centreX - x, centreY - y + sideY + 5], ...[1, -1].map(side => [centreX - x + (x < centreX ? -side : side) * (PIN.half + 4 + block.width / 2), centreY - y - 6]), ...(away < 2.5 ? [[0, -PIN.height - block.height / 2 - 4]] : [])]
                : hidden ? [[(x < centreX ? -1 : 1) * Math.max(PIN.half + 4 - Math.abs(x - centreX) + block.width / 2, sideX), 0]]
                : [[sideX, 0], [-sideX, 0], [0, -sideY], [0, sideY], [sideX - 2, -sideY + 3], [sideX - 2, sideY - 3], [-sideX + 2, -sideY + 3], [-sideX + 2, sideY - 3]];
            for (const [dx, dy] of spots) {
                const box = boxAt(x + dx, y + dy, block);
                if (!board.fits([box], atPin || hidden ? 2 : pad) || (allowed && !allowed(box))) continue;
                put({ kind, style, name, lines: [name], x: x + dx, y: y + dy, angle: 0, dot: atPin || !marked ? null : { x, y, radius } }, atPin || hidden ? [box] : [box, dot]);
                return true;
            }
            return false;
        };
        const pointsOf = (key) => cells.flatMap(cell => placements(cell, view).flatMap(at => cell[key].map(item => ({ item, x: item.x * at.scale + at.dx, y: item.y * at.scale + at.dy })).filter(point => point.x > 0 && point.y > 0 && point.x < view.width && point.y < view.height)));

        // 1. Státy podle viditelné plochy, stát s připínáčkem první
        const visible = new Map();
        // Rohy viditelné části států se zámořím: je vidět jen ostrov, dostane jeho jméno
        const placeAt = (x, y) => unproject((((view.left + x) / view.size) % 1 + 1) % 1, (view.top + y) / view.size);
        const extents = new Map();
        for (let index = 0; index < total; index++) {
            const state = owners[index];
            if (state < 0) continue;
            visible.set(state, (visible.get(state) || 0) + 1);
            if (state === pinState || !PARTS[names[state]]) continue;
            const x = (index % columns + 0.5) * MASK, y = (Math.floor(index / columns) + 0.5) * MASK, box = extents.get(state);
            if (!box) extents.set(state, [x, y, x, y]);
            else { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
        }
        const shownName = (state) => { const box = extents.get(state); return box && partName(names[state], [placeAt(box[0], box[1]), placeAt(box[2], box[3])]) || names[state]; };
        const order = [...visible.keys()].sort((a, b) => (b === pinState) - (a === pinState) || visible.get(b) - visible.get(a));
        const alone = order.length === 1 && order[0] === pinState;
        const stateLabel = (state, least) => placeInside(shownName(state), state === pinState ? 'pinState' : 'state', 'state', { field: owners, value: state }, { least, minimum: state === pinState ? 6 : 12 });
        const waiting = [];
        // Zblízka uvnitř jednoho státu mají přednost města, jméno státu se vejde až nakonec
        const pinLater = view.zoom >= 7 && alone;
        // Státeček, který celý zmizí pod připínáčkem, má jméno hned pod ním nebo vedle něj, v plné mapě na nejbližším volném místě
        const besidePin = () => {
            const block = blockOf([names[pinState]], 'pinState'), below = 9 + block.height / 2;
            const free = [];
            for (let dy = -centreY; dy < centreY; dy += 12) for (const dx of [0, 40, -40, 80, -80, 120, -120]) free.push([dx, dy]);
            free.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
            for (const [dx, dy] of [[0, below], [PIN.half + 5 + block.width / 2, -8], [-PIN.half - 5 - block.width / 2, -8], ...free]) {
                const box = boxAt(centreX + dx, centreY + dy, block);
                if (board.fits([box], 2)) return put({ kind: 'state', style: 'pinState', name: names[pinState], lines: [names[pinState]], x: centreX + dx, y: centreY + dy, angle: 0 }, [box]);
            }
        };
        // Ve velkém státě má velké město hned u připínáčku přednost před jménem státu, které se vejde i jinam (Čcheng-tu u zemětřesení v S’-čchuanu)
        const cities = pointsOf('cities').sort((a, b) => a.item.zoom - b.item.zoom);
        const placeCity = ({ item, x, y }) => (item.capital ? placePoint(item.name, 'capital', 'capital', x, y, 3.2, { behind: true }) : placePoint(item.name, item.zoom <= view.zoom - 0.6 ? 'city' : 'town', 'city', x, y, 2.4, { pad: 5, behind: item.zoom <= view.zoom }));
        if (view.zoom >= 4 && !pinLater && pinState >= 0 && (visible.get(pinState) || 0) * MASK * MASK >= view.width * view.height * 0.35) {
            const nearest = cities.filter(({ item, x, y }) => item.zoom <= view.zoom && Math.hypot(x - centreX, y - centreY) <= 50);
            if (nearest.length) placeCity(nearest[0]);
        }
        if (pinState >= 0 && names[pinState] && !pinLater && !stateLabel(pinState, 0.92) && !stateLabel(pinState, 0.75)) besidePin();
        for (const state of order) if (state !== pinState && !stateLabel(state, 0.92)) waiting.push(state);

        // Malé ostrovní státy a území: jméno vedle nich, ale nikdy přes cizí pevninu
        const mostlySea = (box) => landShare(box) <= 0.25;
        if (view.zoom >= 5) {
            const small = [];
            for (const cell of cells) for (const at of placements(cell, view)) for (const entry of cell.states) {
                if (!names[entry.state] || entry.state === pinState || !isVisible(entry, at, view)) continue;
                // Největší viditelný kus státu
                const boxes = entry.boxes.filter(item => isVisible(item, at, view, -8)).map(item => ({ x: (item.x0 + item.x1) / 2 * at.scale + at.dx, y: (item.y0 + item.y1) / 2 * at.scale + at.dy, wide: (item.x1 - item.x0) * at.scale, high: (item.y1 - item.y0) * at.scale }));
                const box = boxes.sort((one, other) => other.wide * other.high - one.wide * one.high)[0];
                // Ostrov z větší části za okrajem by měl jméno daleko v moři, třeba nad sousedem
                const inside = (middle, length, limit) => Math.min(limit, middle + length / 2) - Math.max(0, middle - length / 2) >= length * 0.75;
                if (box && Math.min(box.wide, box.high) <= 60 && Math.max(box.wide, box.high) <= 150 && inside(box.x, box.wide, view.width) && inside(box.y, box.high, view.height)) small.push({ ...box, name: partName(names[entry.state], [placeAt(box.x, box.y)]) || names[entry.state] });
            }
            for (const { name, x, y, wide, high } of small.sort((one, other) => other.wide * other.high - one.wide * one.high)) placePoint(name, 'islet', 'state', x, y, clamp(wide / 2, 3, 60), { reachY: clamp(high / 2, 3, 60), allowed: mostlySea, marked: false });
        }

        // 2. Hlavní města (víc přiblížení = víc měst)
        for (const { item, x, y } of cities) if (item.capital && (view.zoom >= 4 || (view.zoom >= 3 && item.zoom <= 3))) placeCity({ item, x, y });
        // Státy, které se celé pod jméno nevejdou: jméno smí přesahovat, ale jen kus
        for (const state of waiting) stateLabel(state, 0.62);

        // 3. Oceány a moře
        const seaMask = new Uint8Array(total);
        const areaCells = (area, at) => { seaMask.fill(0); let count = 0; fillShape(mask, area.paths, at, index => { if (!seaMask[index]) count++; seaMask[index] = 1; }); return count; };
        const areasIn = (list, wanted) => list.flatMap(cell => placements(cell, view).flatMap(at => cell.areas.filter(area => wanted(area) && isVisible(area, at, view)).map(area => ({ area, at })))).sort((a, b) => a.area.zoom - b.area.zoom);
        let seaCount = 0;
        const seaLimit = Math.max(3, Math.round(view.width * view.height / 26000));
        for (const { area, at } of areasIn(seas, entry => (entry.kind === 'o' || entry.kind === 'm') && entry.zoom <= view.zoom + 1.3)) {
            if (seaCount >= seaLimit) break;
            areaCells(area, at);
            if (placeInside(area.name, area.kind === 'o' ? 'ocean' : 'sea', 'sea', { field: seaMask, value: 1, offshore: true }, { least: 0.94, minimum: 20 })) seaCount++;
        }

        // 4. Větší města
        const cityLimit = Math.round(view.width * view.height / 8200);
        let cityCount = 0;
        const tryCities = (reach, limit) => { for (const { item, x, y } of cities) { if (cityCount >= limit) return; if (!item.capital && item.zoom <= view.zoom + reach && placeCity({ item, x, y })) cityCount++; } };
        tryCities(0, Math.round(cityLimit * 0.55));

        // 5. Pohoří, pouště, ostrovy, jezera, kraje
        let areaCount = 0;
        const areaLimit = Math.round(view.width * view.height / 16000);
        const AREA_STYLES = { h: 'range', r: 'region', i: 'region', j: 'lake', k: 'kraj' };
        const lands = areasIn(cells, entry => AREA_STYLES[entry.kind] && entry.zoom <= view.zoom + (entry.kind === 'j' ? 0.4 : 0.6));
        // Celek mnohem větší než výřez (Západní Indie z blízka) jen tam, kde je mapa jinak skoro prázdná
        const vast = (area, at) => area.kind !== 'k' && Math.max(area.x1 - area.x0, area.y1 - area.y0) * at.scale > view.width * 5;
        const near = lands.filter(({ area, at }) => !vast(area, at)), far = lands.filter(({ area, at }) => vast(area, at));
        for (const { area, at } of [...near, ...far]) {
            if (areaCount >= areaLimit) break;
            if (used.has(area.name) || (vast(area, at) && labels.length >= 5)) continue;
            const count = areaCells(area, at), x = (area.x0 + area.x1) / 2 * at.scale + at.dx, y = (area.y0 + area.y1) / 2 * at.scale + at.dy;
            const small = count * MASK * MASK < 1500;
            let placed = false;
            if (count && !(small && (area.kind === 'i' || area.kind === 'j'))) placed = placeInside(area.name, AREA_STYLES[area.kind], area.kind === 'j' ? 'lake' : 'area', { field: seaMask, value: 1 }, { least: area.kind === 'k' ? 0.9 : 0.8, minimum: 10 });
            // Malý ostrov nebo jezero: jméno vedle něj jako u města
            if (!placed && small && 'ij'.includes(area.kind)) {
                const reach = clamp((area.x1 - area.x0) * at.scale / 2, 2, 16);
                placed = placePoint(area.name, AREA_STYLES[area.kind], area.kind === 'j' ? 'lake' : 'area', x, y, reach, { reachY: clamp((area.y1 - area.y0) * at.scale / 2, 2, 16), allowed: area.kind === 'i' ? mostlySea : null, marked: false });
            }
            if (placed) areaCount++;
        }

        // 6. Řeky podél toku
        let riverCount = 0;
        const riverLimit = Math.max(3, Math.round(view.width * view.height / 24000));
        const rivers = cells.flatMap(cell => placements(cell, view).flatMap(at => cell.rivers.filter(river => river.name && river.rank <= view.zoom && isVisible(river, at, view)).map(river => ({ river, at })))).sort((a, b) => a.river.rank - b.river.rank);
        for (const { river, at } of rivers) {
            if (riverCount >= riverLimit) break;
            if (used.has(river.name)) continue;
            const width = measure(river.name, STYLES.river), size = STYLES.river.size, spot = alongPath(river.paths[0], at, view, width + 6, (x, y, angle) => {
                const boxes = [], steps = Math.max(1, Math.ceil(width / size)), dx = Math.cos(angle), dy = Math.sin(angle);
                for (let step = 0; step <= steps; step++) { const offset = (step / steps - 0.5) * (width - size * 0.6); boxes.push([x + dx * offset - size * 0.55, y + dy * offset - size * 0.55, x + dx * offset + size * 0.55, y + dy * offset + size * 0.55]); }
                return board.fits(boxes, 2) ? boxes : null;
            });
            if (spot) { put({ kind: 'river', style: 'river', name: river.name, lines: [river.name], x: spot.x, y: spot.y, angle: spot.angle }, spot.boxes); riverCount++; }
        }

        // 7. Zbylé místo: hory s výškou, menší města a jméno státu, uvnitř kterého výřez leží
        if (view.zoom >= 7) {
            let peakCount = 0;
            for (const { item, x, y } of pointsOf('peaks').sort((a, b) => b.item.elevation - a.item.elevation)) if (peakCount < 5 && placePoint(item.name, 'peak', 'peak', x, y, 3.4)) peakCount++;
        }
        if (pinLater && !stateLabel(pinState, 0.92) && !stateLabel(pinState, 0.62)) besidePin();
        tryCities(0.7, Math.round(cityLimit * 0.8));
        tryCities(view.zoom >= DETAIL_ZOOM ? 1.4 : 1, cityLimit);
        return labels;
    };

    // Nejrovnější úsek čáry, na který se jméno vejde, co nejblíž středu výřezu; text se nakloní podle toku a sedí těsně nad ním
    const alongPath = (path, { scale, dx, dy }, view, length, check) => {
        const points = [];
        for (let i = 0; i < path.length; i += 2) {
            const x = path[i] * scale + dx, y = path[i + 1] * scale + dy, last = points[points.length - 1];
            if (!last || Math.hypot(x - last[0], y - last[1]) >= 3) points.push([x, y]);
        }
        const options = [];
        for (let start = 0; start < points.length; start++) {
            let travelled = 0, end = start;
            while (end + 1 < points.length && Math.hypot(points[end][0] - points[start][0], points[end][1] - points[start][1]) < length) { end++; travelled += Math.hypot(points[end][0] - points[end - 1][0], points[end][1] - points[end - 1][1]); }
            const chord = Math.hypot(points[end][0] - points[start][0], points[end][1] - points[start][1]);
            if (chord < length) break;
            const straight = chord / travelled;
            if (straight < 0.9) continue;
            let angle = Math.atan2(points[end][1] - points[start][1], points[end][0] - points[start][0]);
            if (angle > Math.PI / 2) angle -= Math.PI; else if (angle <= -Math.PI / 2) angle += Math.PI;
            // Střed mezi body úseku, posunutý kolmo nad čáru o výšku písma
            let sumX = 0, sumY = 0;
            for (let i = start; i <= end; i++) { sumX += points[i][0]; sumY += points[i][1]; }
            const x = sumX / (end - start + 1) + Math.sin(angle) * 9, y = sumY / (end - start + 1) - Math.cos(angle) * 9;
            options.push({ x, y, angle, score: straight * 3 - Math.hypot(x - view.width / 2, y - view.height / 2) / view.width - Math.abs(angle) * 0.4 });
        }
        options.sort((a, b) => b.score - a.score);
        for (const option of options.slice(0, 24)) { const boxes = check(option.x, option.y, option.angle); if (boxes) return { ...option, boxes }; }
        return null;
    };

    // Popis mapy pro odečítač: „Mapa s polohou: Česko“, na moři nejbližší stát
    const describe = (names, spot) => {
        const name = spot && spot.state >= 0 ? names[spot.state] : '';
        if (!name) return 'Mapa s polohou';
        return spot.own ? `Mapa s polohou: ${name}` : `Mapa s polohou, nejblíž je ${name}`;
    };

    return {
        DEFAULT_ZOOM, MIN_ZOOM, MAX_ZOOM, DETAIL_ZOOM, OVERVIEW_BITS, DETAIL_BITS, MAX_LAT, MIN_FONT, STYLES, LINE, PIN, BUTTONS, FOOTER, EDGE,
        project, unproject, createView, worldCopies, decodePath, decodeCell, decodeOverview, decodeTile, tileOrigin, tilesFor, placements, isVisible, trace,
        stateAt, ownerMask, reservedBoxes, overlaps, wraps, layoutLabels, alongPath, describe
    };
});
