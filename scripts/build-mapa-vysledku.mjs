// Vlastní mapa ve výsledku otázky (mapa-vysledku.js): z Natural Earth 1 : 10 mil. (volné dílo) a míst, která hra už zná z Wikidat
// (CC0), sestaví přehled světa data/mapa-vysledku.json (přiblížení 2–5 a záloha bez připojení) a dílky podrobností
// data/mapa-vysledku/<z>-<x>-<y>.json (přiblížení 6–8). Popis formátu: docs/sovicka/154-vlastni-mapa-ve-vysledku.md.
//   BUILD_CACHE=/cesta/k/mezipameti npm run build:mapa-vysledku
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { layer, polygonsOf, linesOf, simplify, planarArea, clipPolygon, clipLine } from './lib/natural-earth.mjs';
import { encodePoints } from './lib/regional-encode.mjs';
import { simplifyShared, snapRing, joinLines } from './lib/mapa-vysledku-topologie.mjs';
import { TERRITORIES, SEAS, SEAS_BY_NAME, REGIONS, REGIONS_BY_NAME, LAKES, RIVERS, cityName } from './lib/mapa-vysledku-jmena.mjs';
import { isLatin } from './lib/mapa-vysledku-prepis.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(root + path, 'utf8'));
const OVERVIEW_FILE = root + 'data/mapa-vysledku.json', TILES_DIR = root + 'data/mapa-vysledku/';

// Jednotky: přehled má svět 2^14 (2 jednotky na pixel při přiblížení 5), podrobnosti 2^17 (2 jednotky na pixel při přiblížení 8)
const OVERVIEW_BITS = 14, DETAIL_BITS = 17;
const TILE_LIMIT = 58000, MIN_TILE_ZOOM = 3, MAX_TILE_ZOOM = 6, TILE_BUFFER = 64;
const MAX_LAT = 85.05112878;

const projectTo = (bits) => {
    const world = 2 ** bits;
    return ([lon, lat]) => {
        const sin = Math.sin(Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)) * Math.PI / 180);
        return [(lon + 180) / 360 * world, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * world];
    };
};

// --- Jména -----------------------------------------------------------------------------------------------------------------
const countries = readJson('data/countries.json').countries;
const zemepis = readJson('data/zemepis.json').items;
const gameNames = new Map(Object.entries(countries).map(([qid, country]) => [qid, country.name]));
const addNames = (items) => { for (const item of items || []) if (item.q && item.n && !gameNames.has(item.q)) gameNames.set(item.q, item.n); };
addNames(zemepis);
const guess = readJson('data/hadej-kde.json');
addNames(guess.items);
addNames(guess.navic);
// Jméno z hry bez rozlišovacího dovětku v závorce
const gameName = (qid) => { const name = gameNames.get(qid); return name ? name.replace(/\s*\([^)]*\)/g, '').trim() : ''; };
const checkedName = (name) => name && isLatin(name) ? name : '';

// --- Státy -----------------------------------------------------------------------------------------------------------------
// Části, které hra počítá ke státu (stejně jako slepá mapa, MERGED_STATES v build-mapa.mjs), a výsostné základny uvnitř států
const PART_OF = {
    Q23792: 'Q219060', Q34754: 'Q1045', Q23681: 'Q229', Q9206745: 'Q229', Q9143535: 'Q229', Q116970: 'Q229', Q762570: 'Q241', Q165413: 'Q232', Q2093778: 'Q155'
};
// Krym patří ve hře k Ukrajině (zemepis.json: Simferopol, Jalta, Kerč), zdroj ho kreslí k Rusku
const CRIMEA = [34.4, 45.3], UKRAINE = 'Q212';
const inside = (ring, [x, y]) => {
    let odd = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ax, ay] = ring[i], [bx, by] = ring[j];
        if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) odd = !odd;
    }
    return odd;
};
const stateFeatures = (await layer('ne_10m_admin_0_countries')).features;
const states = [], stateIndex = new Map();
const stateOf = (qid, source) => {
    const id = PART_OF[qid] || qid;
    if (!stateIndex.has(id)) {
        stateIndex.set(id, states.length);
        const own = countries[id];
        states.push({ id, name: own ? own.name : TERRITORIES[id] || '', sovereign: Boolean(own), rank: source.LABELRANK });
    }
    return stateIndex.get(id);
};
// Nejdřív suverénní státy, ať mají nízká pořadová čísla (kratší zápis)
const ringsOfStates = (features) => {
    const rings = [];
    for (const feature of [...features].sort((a, b) => Number(Boolean(countries[b.properties.WIKIDATAID])) - Number(Boolean(countries[a.properties.WIKIDATAID])))) {
        for (const polygon of polygonsOf(feature.geometry)) {
            const crimea = feature.properties.ADM0_A3 === 'RUS' && inside(polygon[0], CRIMEA);
            const owner = crimea ? stateOf(UKRAINE, feature.properties) : stateOf(feature.properties.WIKIDATAID, feature.properties);
            for (const ring of polygon) rings.push({ owner, ring });
        }
    }
    return rings;
};
const rawRings = ringsOfStates(stateFeatures);
// Přehled bere hrubší vrstvu 1 : 50 mil. (čistší fjordy i ostrovy); co v ní chybí, doplní tečka z podrobné vrstvy
const coarseRings = ringsOfStates((await layer('ne_50m_admin_0_countries')).features);
const missingStates = Object.keys(countries).filter(qid => !stateIndex.has(qid));
if (missingStates.length) throw new Error(`Chybí státy: ${missingStates.join(', ')}`);
const unnamedStates = states.filter(state => !state.name);

// Švy na 180. poledníku a pod jižním okrajem se vysunou ven, ať mezi kopiemi světa nezůstane vlasová mezera
const pushSeam = (points, world, push) => points.map(([x, y]) => [x <= 0 ? -push : x >= world ? world + push : x, y >= world ? world + push : y]);
const seamTest = (world) => ([x]) => x <= 0 || x >= world;

const boundaryFeatures = (await layer('ne_10m_admin_0_boundary_lines_land')).features;
const coarseBoundaries = (await layer('ne_50m_admin_0_boundary_lines_land')).features;
// Hranice jiné než mezinárodní (sporné, linie kontroly) se kreslí čárkovaně
const softPoints = (features, project) => {
    const set = new Set();
    for (const feature of features) if (!/^International|^Indefinite|^Lease|^Overlay/.test(feature.properties.FEATURECLA)) for (const line of linesOf(feature.geometry)) for (const point of line) { const [x, y] = project(point); set.add(`${Math.round(x)},${Math.round(y)}`); }
    return set;
};

const buildStates = (source, borderFeatures, bits, tolerance) => {
    const world = 2 ** bits, project = projectTo(bits);
    const rings = source.map(({ owner, ring }) => ({ owner, points: snapRing(ring.map(project)) })).filter(ring => ring.points.length >= 3);
    const shared = simplifyShared(rings, tolerance, seamTest(world));
    const soft = softPoints(borderFeatures, project);
    const groups = { solid: [], dashed: [] };
    for (const border of shared.borders) {
        const disputed = border.source.filter(([x, y]) => soft.has(`${x},${y}`)).length > border.source.length / 2;
        const crimea = border.owners.every(owner => ['Q212', 'Q159'].includes(states[owner].id)) && border.source.every(([x, y]) => { const lon = x / world * 360 - 180; return lon < 35.3 && y > world * 0.3585; });
        groups[disputed || crimea ? 'dashed' : 'solid'].push(border.points);
    }
    return { world, project, rings: shared.rings, solid: joinLines(groups.solid), dashed: joinLines(groups.dashed) };
};

// --- Hranice krajů a provincií ------------------------------------------------------------------------------------------------
const MIN_REGION_KM2 = 4500;
const SMALL_REGIONS = new Set(['CZE', 'SVK', 'AUT', 'HUN', 'CHE', 'BEL', 'NLD', 'DNK', 'HRV', 'EST', 'LTU', 'DOM', 'TWN', 'KOR', 'ISR', 'LUX']);
const GROUP_BY = { FRA: 'region', ITA: 'region', ESP: 'region', PHL: 'region', GBR: 'geonunit' };
const regionFeatures = (await layer('ne_10m_admin_1_states_provinces')).features;
const KRAJ_NAMES = { Prague: 'Praha', Vysočina: 'Kraj Vysočina' };
const buildRegionLines = (bits, tolerance) => {
    const project = projectTo(bits), world = 2 ** bits;
    const byState = new Map();
    for (const feature of regionFeatures) {
        const { adm0_a3: a3 } = feature.properties;
        if (!byState.has(a3)) byState.set(a3, []);
        byState.get(a3).push(feature);
    }
    const lines = [];
    for (const [a3, features] of byState) {
        const field = GROUP_BY[a3], owners = new Map(), rings = [];
        let km2 = 0;
        for (const feature of features) {
            const owner = field ? feature.properties[field] || feature.properties.name : feature.properties.adm1_code;
            if (!owners.has(owner)) owners.set(owner, owners.size);
            for (const polygon of polygonsOf(feature.geometry)) {
                const lat = polygon[0][0][1];
                km2 += planarArea(polygon[0]) * 111.32 * 111.32 * Math.cos(lat * Math.PI / 180);
                for (const ring of polygon) rings.push({ owner: owners.get(owner), points: snapRing(ring.map(project)) });
            }
        }
        if (owners.size < 2 || a3 === 'ATA' || (km2 / owners.size < MIN_REGION_KM2 && !SMALL_REGIONS.has(a3))) continue;
        const shared = simplifyShared(rings.filter(ring => ring.points.length >= 3), tolerance, seamTest(world));
        for (const points of joinLines(shared.borders.map(border => border.points))) lines.push(points);
    }
    return lines;
};

// --- Vody a ledovce -----------------------------------------------------------------------------------------------------------
const lakeName = (properties) => {
    const qid = properties.wikidataid;
    if (LAKES[qid] !== undefined) return LAKES[qid];
    const known = checkedName(gameName(qid));
    return known || checkedName((properties.label || '').trim());
};
const featureKey = (feature) => feature.properties.wikidataid || `${feature.properties.name}:${JSON.stringify(feature.geometry?.coordinates?.[0]?.[0])}`;
const gather = async (names) => {
    const out = [], seen = new Set();
    for (const name of names) for (const feature of (await layer(name)).features) {
        const key = `${featureKey(feature)}`;
        if (feature.properties.wikidataid && seen.has(`${name}:${key}`) === false && [...names].some(other => other !== name && seen.has(`${other}:${key}`))) continue;
        seen.add(`${name}:${key}`);
        out.push(feature);
    }
    return out;
};
const lakeFeatures = await gather(['ne_10m_lakes', 'ne_10m_lakes_europe', 'ne_10m_lakes_north_america', 'ne_10m_lakes_australia']);
const iceFeatures = [...(await layer('ne_10m_glaciated_areas')).features, ...(await layer('ne_10m_antarctic_ice_shelves_polys')).features];
const coarseLakes = (await layer('ne_50m_lakes')).features;
const coarseIce = [...(await layer('ne_50m_glaciated_areas')).features, ...(await layer('ne_50m_antarctic_ice_shelves_polys')).features];
const minorIslands = (await layer('ne_10m_minor_islands')).features;
const riverFeatures = [];
for (const name of ['ne_10m_rivers_lake_centerlines', 'ne_10m_rivers_europe', 'ne_10m_rivers_north_america', 'ne_10m_rivers_australia']) for (const feature of (await layer(name)).features) riverFeatures.push({ ...feature, layer: name });

// Řeky v doplňkové evropské vrstvě mají u pár úseků jméno jiné řeky (kontrola podle polohy)
const RIVER_FIXES = {};
const riverName = (feature) => {
    const { name, wikidataid, ne_id: id } = feature.properties;
    if (RIVER_FIXES[id] !== undefined) return RIVER_FIXES[id];
    if (!name) return '';
    if (RIVERS[name] !== undefined) return RIVERS[name];
    const known = checkedName(gameName(wikidataid));
    if (known) return known;
    return checkedName(name.replace(/\s+/g, ' ').trim());
};

const buildWaters = (bits, tolerance, { lakeSource, iceSource, lakeZoom, riverZoom, minArea, iceArea, extra }) => {
    const project = projectTo(bits), world = 2 ** bits;
    const area = (features, limit) => features.flatMap(feature => polygonsOf(feature.geometry).map(polygon => {
        const rings = polygon.map(ring => snapRing(ring.map(project)));
        if (rings[0].length < 3 || planarArea(rings[0]) < limit) return null;
        const simplified = rings.filter((ring, index) => ring.length >= 3 && (!index || planarArea(ring) >= limit)).map(ring => pushSeam(simplify([...ring, ring[0]], tolerance, seamTest(world)).slice(0, -1), world, 2)).filter(ring => ring.length >= 3);
        return simplified.length ? { feature, rings: simplified, area: planarArea(rings[0]) } : null;
    }).filter(Boolean));
    const lakes = area(lakeSource.filter(feature => feature.properties.min_zoom <= lakeZoom), minArea);
    const ice = area(iceSource, iceArea);
    const byRiver = new Map();
    for (const feature of riverFeatures) {
        if (feature.properties.min_zoom > riverZoom || (!extra && feature.layer !== 'ne_10m_rivers_lake_centerlines')) continue;
        const name = riverName(feature), rank = Math.max(2, Math.round(feature.properties.min_zoom));
        const key = `${name}|${rank}`;
        if (!byRiver.has(key)) byRiver.set(key, { name, rank, lines: [] });
        for (const line of linesOf(feature.geometry)) { const points = snapLine(line.map(project)); if (points.length > 1) byRiver.get(key).lines.push(points); }
    }
    const rivers = [];
    for (const { name, rank, lines } of byRiver.values()) for (const points of joinLines(lines)) {
        const simplified = simplify(points, tolerance);
        if (Math.hypot(simplified[0][0] - simplified[simplified.length - 1][0], simplified[0][1] - simplified[simplified.length - 1][1]) >= tolerance * 4 || simplified.length > 3) rivers.push({ name, rank, points: simplified });
    }
    return { lakes, ice, rivers };
};
const snapLine = (points) => { const out = []; for (const [x, y] of points) { const point = [Math.round(x), Math.round(y)], last = out[out.length - 1]; if (!last || last[0] !== point[0] || last[1] !== point[1]) out.push(point); } return out; };

// --- Popisky: města ---------------------------------------------------------------------------------------------------------------
// Přiblížení, od kterého se město může ukázat, v desetinách; malé číslo = důležitější
const places = [];
const placeKeys = new Map();
const nearPlace = (lat, lon, name) => (placeKeys.get(name) || []).some(place => Math.abs(place.lat - lat) < 0.35 && Math.abs(place.lon - lon) < 0.5);
const addPlace = (place) => { places.push(place); if (!placeKeys.has(place.name)) placeKeys.set(place.name, []); placeKeys.get(place.name).push(place); };
const populated = (await layer('ne_10m_populated_places')).features;
const capitalNames = new Map(zemepis.filter(item => item.c === 'stat' && item.f && item.f.cap).map(item => [item.q, item.f.cap]));
const stateByCode = new Map(stateFeatures.map(feature => [feature.properties.ADM0_A3, PART_OF[feature.properties.WIKIDATAID] || feature.properties.WIKIDATAID]));
const placeIds = new Set();
const czech = zemepis.filter(item => item.c === 'mesto' && (item.co || []).includes('Q213') && item.la);
const czechIds = new Set(czech.map(item => item.q));
for (const feature of populated) {
    const { properties } = feature, qid = properties.WIKIDATAID;
    if (czechIds.has(qid) || properties.ADM0_A3 === 'CZE' || !feature.geometry) continue;
    const known = checkedName(gameName(qid));
    const name = known || checkedName(cityName(properties));
    if (!name || /station|base$/i.test(properties.FEATURECLA + properties.NAME)) continue;
    const state = stateByCode.get(properties.ADM0_A3);
    const capital = /^Admin-0 capital/.test(properties.FEATURECLA) && Boolean(countries[state]);
    // Titulní souřadnice bodu (geometrie), jméno podle hry; co hra zná, se ukáže o kousek dřív
    const [lon, lat] = feature.geometry.coordinates;
    addPlace({ name, lat, lon, capital, zoom: Math.max(1, properties.MIN_ZOOM - (known ? 0.4 : 0)), population: properties.POP_MAX || 0 });
    if (qid) placeIds.add(qid);
}
const czechZoom = (population) => population > 1e6 ? 2 : population > 250000 ? 4.5 : population > 90000 ? 5.4 : population > 45000 ? 6 : population > 20000 ? 6.6 : population > 9000 ? 7.2 : population > 4000 ? 7.8 : 8.3;
for (const item of czech) addPlace({ name: gameName(item.q), lat: item.la, lon: item.lo, capital: item.q === 'Q1085', zoom: czechZoom((item.f && item.f.pop) || 0), population: (item.f && item.f.pop) || 0 });
// Další města, která hra zná a Natural Earth ne
for (const item of zemepis) {
    if (item.c !== 'mesto' || czechIds.has(item.q) || placeIds.has(item.q) || !Number.isFinite(item.la)) continue;
    const name = checkedName(gameName(item.q));
    if (!name || nearPlace(item.la, item.lo, name)) continue;
    const population = (item.f && item.f.pop) || 0;
    addPlace({ name, lat: item.la, lon: item.lo, capital: false, zoom: population > 1e6 ? 5 : population > 200000 ? 6 : 7, population });
}
const capitalCount = places.filter(place => place.capital).length;
void capitalNames;

// Hory, které hra zná (jména česky, výška)
const peaks = zemepis.filter(item => item.c === 'hora' && item.f && item.f.elev && Number.isFinite(item.la)).map(item => ({ name: checkedName(gameName(item.q)), lat: item.la, lon: item.lo, elevation: item.f.elev, czech: (item.co || []).includes('Q213') })).filter(peak => peak.name);

// --- Popisky: moře a krajina (hrubé obrysy, ve kterých se hledá místo pro jméno) ---------------------------------------------------
const AREA_SCALE = 2 ** (DETAIL_BITS - OVERVIEW_BITS);
const areaLabels = [];
const addArea = (kind, name, zoom, geometry, limit) => {
    const project = projectTo(OVERVIEW_BITS);
    const rings = polygonsOf(geometry).map(polygon => snapRing(polygon[0].map(project))).filter(ring => ring.length >= 3).map(points => ({ points, area: planarArea(points) })).sort((a, b) => b.area - a.area);
    if (!rings.length) return;
    // U souostroví a moří o víc kusech stačí největší kusy
    const kept = rings.filter((ring, index) => !index || ring.area > rings[0].area * 0.12).slice(0, limit);
    const size = Math.sqrt(rings[0].area);
    const tolerance = Math.max(2, size / 9);
    areaLabels.push({ kind, name, zoom, rings: kept.map(ring => simplify([...ring.points, ring.points[0]], tolerance).slice(0, -1)).filter(ring => ring.length >= 3), size, fallback: rings[0].points });
};
const seaNames = new Set(), regionNames = new Set();
for (const feature of (await layer('ne_10m_geography_marine_polys')).features) {
    const { name: source, wikidataid: qid, min_label: zoom, featurecla } = feature.properties;
    if (featurecla === 'river') continue;
    const name = SEAS_BY_NAME[source] !== undefined ? SEAS_BY_NAME[source] : SEAS[qid] || checkedName(gameName(qid));
    if (!name) continue;
    seaNames.add(name);
    addArea(featurecla === 'ocean' ? 'o' : 'm', name, zoom, feature.geometry, 2);
}
const REGION_KINDS = { Island: 'i', 'Island group': 'i', 'Range/mtn': 'h', Foothills: 'h' };
const unnamedRegions = [];
for (const feature of (await layer('ne_10m_geography_regions_polys')).features) {
    const { NAME: source, WIKIDATAID: qid, MIN_LABEL: zoom, FEATURECLA } = feature.properties;
    if (/Continent|Lake|Dragons/.test(FEATURECLA) || !source) continue;
    const name = REGIONS_BY_NAME[source] !== undefined ? REGIONS_BY_NAME[source] : REGIONS[qid] !== undefined ? REGIONS[qid] : checkedName(gameName(qid));
    if (!name) { if (REGIONS_BY_NAME[source] === undefined && REGIONS[qid] === undefined) unnamedRegions.push(source); continue; }
    regionNames.add(name);
    addArea(REGION_KINDS[FEATURECLA] || 'r', name, zoom, feature.geometry, FEATURECLA === 'Island group' ? 4 : 1);
}

// --- Zápis ------------------------------------------------------------------------------------------------------------------------
const encode = (points) => encodePoints(points, 1).text;
const shift = (points, x, y) => points.map(point => [point[0] - x, point[1] - y]);

// Přehled
const overviewStates = buildStates(coarseRings, coarseBoundaries, OVERVIEW_BITS, 1.35);
const byOwner = (rings, minArea, project) => {
    const list = states.map(() => []);
    const largest = states.map(() => null);
    for (const ring of rings) if (!largest[ring.owner] || ring.area > largest[ring.owner].area) largest[ring.owner] = ring;
    const dots = [];
    for (const ring of rings) {
        if (ring.points.length >= 3 && ring.area >= minArea) list[ring.owner].push(ring.points);
        else dots.push(ring);
    }
    return { list, largest, dots };
};
const diamond = ([x, y], size) => [[x - size, y], [x, y - size], [x + size, y], [x, y + size]].map(point => point.map(Math.round));
const centre = (points) => { const xs = points.map(point => point[0]), ys = points.map(point => point[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
const OVERVIEW_MIN_AREA = 6;
const overview = byOwner(overviewStates.rings, OVERVIEW_MIN_AREA);
{
    const present = new Set(overviewStates.rings.map(ring => ring.owner));
    const project = projectTo(OVERVIEW_BITS);
    for (const { owner, ring } of rawRings) if (!present.has(owner)) { const points = ring.map(project); overview.dots.push({ owner, points, area: planarArea(points) }); }
    for (const ring of overview.dots) if (!overview.largest[ring.owner] || ring.area > overview.largest[ring.owner].area) overview.largest[ring.owner] = ring;
    // Drobné ostrovy, které by zmizely, zůstanou jako tečky – jen daleko od nakreslené pevniny a nejvýš jedna na kousek moře
    const taken = new Set();
    const cellOf = ([x, y], size) => `${Math.floor(x / size)},${Math.floor(y / size)}`;
    for (const list of overview.list) for (const points of list) for (const point of points) taken.add(cellOf(point, 12));
    for (const ring of overview.dots.sort((a, b) => b.area - a.area)) {
        const point = centre(ring.points), only = overview.list[ring.owner].length === 0 && overview.largest[ring.owner] === ring;
        const key = cellOf(point, 12);
        if (!only && (taken.has(key) || ring.area < 0.3)) continue;
        taken.add(key);
        overview.list[ring.owner].push(diamond(point, 2));
    }
}
const overviewWaters = buildWaters(OVERVIEW_BITS, 1.35, { lakeSource: coarseLakes, iceSource: coarseIce, lakeZoom: 5, riverZoom: 4.7, minArea: 16, iceArea: 90, extra: false });
const overviewProject = projectTo(OVERVIEW_BITS);
const pointOf = (project, place) => project([place.lon, place.lat]).map(Math.round);
const cityEntry = (place, project, x = 0, y = 0) => { const [px, py] = pointOf(project, place); return [place.name, px - x, py - y, Math.round(place.zoom * 10), ...(place.capital ? [1] : [])]; };
const areaEntry = (label, x = 0, y = 0, scale = 1) => [label.kind, label.name, Math.round(label.zoom * 10), ...(label.rings.length ? label.rings : [label.fallback]).map(ring => encode(shift(ring.map(point => point.map(value => Math.round(value * scale))), x, y)))];
const stateRingText = (list, world) => list.map((rings, index) => rings.length ? [index, ...rings.map(points => encode(pushSeam(points, world, 2)))] : null).filter(Boolean);
const riverEntry = ({ name, rank, points }) => [rank, name, encode(points)];
const overviewData = {
    source: 'Natural Earth 5.1.2 (volné dílo), místa a česká jména Wikidata (CC0)',
    states: states.map(state => state.name),
    s: stateRingText(overview.list, overviewStates.world),
    b: overviewStates.solid.map(encode),
    d: overviewStates.dashed.map(encode),
    l: overviewWaters.lakes.map(lake => lake.rings.map(encode)),
    g: overviewWaters.ice.map(ice => ice.rings.map(encode)),
    r: overviewWaters.rivers.map(riverEntry),
    c: places.filter(place => place.capital || place.zoom <= 5.3).sort((a, b) => a.zoom - b.zoom || b.population - a.population).map(place => cityEntry(place, overviewProject)),
    a: areaLabels.filter(label => 'om'.includes(label.kind) || label.zoom <= 5.3).map(label => areaEntry(label)),
    tiles: []
};

// Podrobnosti po dílcích
const detailStates = buildStates(rawRings, boundaryFeatures, DETAIL_BITS, 1.1);
const detailWaters = buildWaters(DETAIL_BITS, 1.4, { lakeSource: lakeFeatures, iceSource: iceFeatures, lakeZoom: 8, riverZoom: 8, minArea: 40, iceArea: 80, extra: true });
const regionLines = buildRegionLines(DETAIL_BITS, 1.4);
const detailProject = projectTo(DETAIL_BITS), detailWorld = 2 ** DETAIL_BITS;
const boxOf = (points) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of points) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; };
const withBox = (item, points) => ({ ...item, box: boxOf(points) });
const detail = {
    rings: detailStates.rings.filter(ring => ring.points.length >= 3 || ring.area > 0).map(ring => {
        const points = ring.points.length >= 3 ? pushSeam(ring.points, detailWorld, 3) : diamond(centre(ring.points), 3);
        return withBox({ owner: ring.owner, points }, points);
    }),
    islands: minorIslands.flatMap(feature => polygonsOf(feature.geometry)).map(polygon => snapRing(polygon[0].map(detailProject))).filter(ring => ring.length).map(ring => { const points = ring.length >= 4 && planarArea(ring) > 12 ? ring : diamond(centre(ring), 2); return withBox({ points }, points); }),
    solid: detailStates.solid.map(points => withBox({ points }, points)),
    dashed: detailStates.dashed.map(points => withBox({ points }, points)),
    regions: regionLines.map(points => withBox({ points }, points)),
    lakes: detailWaters.lakes.map(lake => withBox(lake, lake.rings[0])),
    ice: detailWaters.ice.map(ice => withBox(ice, ice.rings[0])),
    rivers: detailWaters.rivers.map(river => withBox(river, river.points)),
    places: places.map(place => ({ place, at: pointOf(detailProject, place) })),
    peaks: peaks.map(peak => ({ peak, at: pointOf(detailProject, peak) })),
    areas: areaLabels.filter(label => !'om'.includes(label.kind)).map(label => { const rings = (label.rings.length ? label.rings : [label.fallback]).map(ring => ring.map(point => point.map(value => value * AREA_SCALE))); return withBox({ label }, rings.flat()); })
};
const lakeLabels = detailWaters.lakes.map(lake => ({ name: lakeName(lake.feature.properties), area: lake.area, zoom: lake.feature.properties.min_label || lake.feature.properties.min_zoom + 1, points: lake.rings[0] })).filter(lake => lake.name);
const touches = (box, frame) => box.x0 <= frame.x1 && box.x1 >= frame.x0 && box.y0 <= frame.y1 && box.y1 >= frame.y0;
const krajFeatures = regionFeatures.filter(feature => feature.properties.adm0_a3 === 'CZE');
const krajAreas = krajFeatures.map(feature => {
    const name = KRAJ_NAMES[feature.properties.name] || `${feature.properties.name} kraj`;
    const rings = polygonsOf(feature.geometry).map(polygon => snapRing(polygon[0].map(detailProject))).map(ring => simplify([...ring, ring[0]], 24).slice(0, -1));
    return withBox({ name, rings }, rings.flat());
}).filter(area => area.name !== 'Praha');

const buildTile = (z, x, y) => {
    const size = detailWorld / 2 ** z, ox = x * size, oy = y * size;
    const cell = { x0: ox, y0: oy, x1: ox + size, y1: oy + size };
    const frame = { x0: ox - TILE_BUFFER, y0: oy - TILE_BUFFER, x1: ox + size + TILE_BUFFER, y1: oy + size + TILE_BUFFER };
    const thin = { x0: ox - 2, y0: oy - 2, x1: ox + size + 2, y1: oy + size + 2 };
    const clip = (points, box) => { const cut = box.x0 >= frame.x0 && box.x1 <= frame.x1 && box.y0 >= frame.y0 && box.y1 <= frame.y1 ? points : clipPolygon(points, frame); return cut.length >= 3 ? encode(shift(cut, ox, oy)) : ''; };
    const cutLines = (list) => list.filter(item => touches(item.box, thin)).flatMap(item => clipLine(item.points, thin).map(points => encode(shift(points, ox, oy))));
    const data = {};
    const put = (key, list) => { if (list.length) data[key] = list; };
    const byState = new Map();
    for (const ring of detail.rings) {
        if (!touches(ring.box, frame)) continue;
        const text = clip(ring.points, ring.box);
        if (!text) continue;
        if (!byState.has(ring.owner)) byState.set(ring.owner, []);
        byState.get(ring.owner).push(text);
    }
    put('s', [...byState].map(([owner, texts]) => [owner, ...texts]));
    put('i', detail.islands.filter(island => touches(island.box, frame)).map(island => clip(island.points, island.box)).filter(Boolean));
    put('b', cutLines(detail.solid));
    put('d', cutLines(detail.dashed));
    put('k', cutLines(detail.regions));
    const areas = (list) => list.filter(item => touches(item.box, frame)).map(item => item.rings.map(ring => clip(ring, boxOf(ring))).filter(Boolean)).filter(rings => rings.length);
    put('l', areas(detail.lakes));
    put('g', areas(detail.ice));
    put('r', detail.rivers.filter(river => touches(river.box, thin)).flatMap(river => clipLine(river.points, thin).map(points => riverEntry({ ...river, points: shift(points, ox, oy) }))));
    const within = ([px, py]) => px >= cell.x0 && px < cell.x1 && py >= cell.y0 && py < cell.y1;
    put('c', detail.places.filter(({ at }) => within(at)).map(({ place }) => place).sort((a, b) => a.zoom - b.zoom || b.population - a.population).map(place => cityEntry(place, detailProject, ox, oy)));
    put('h', detail.peaks.filter(({ at }) => within(at)).sort((a, b) => b.peak.elevation - a.peak.elevation).map(({ peak, at }) => [peak.name, at[0] - ox, at[1] - oy, peak.elevation]));
    put('a', [
        ...detail.areas.filter(area => touches(area.box, cell)).map(({ label }) => areaEntry(label, ox, oy, AREA_SCALE)),
        ...krajAreas.filter(area => touches(area.box, cell)).map(area => ['k', area.name, 60, ...area.rings.map(ring => encode(shift(ring, ox, oy)))]),
        ...lakeLabels.filter(lake => within(centre(lake.points))).map(lake => ['j', lake.name, Math.round(lake.zoom * 10), encode(shift(simplify([...lake.points, lake.points[0]], Math.max(2, Math.sqrt(lake.area) / 10)).slice(0, -1), ox, oy))])
    ]);
    return data;
};
rmSync(TILES_DIR, { recursive: true, force: true });
mkdirSync(TILES_DIR, { recursive: true });
let total = 0;
const sizes = [];
const visit = (z, x, y) => {
    const data = buildTile(z, x, y);
    if (!Object.keys(data).length) return;
    const text = JSON.stringify(data);
    if (Buffer.byteLength(text) > TILE_LIMIT && z < MAX_TILE_ZOOM) {
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) visit(z + 1, x * 2 + dx, y * 2 + dy);
        return;
    }
    const name = `${z}-${x}-${y}`;
    writeFileSync(`${TILES_DIR}${name}.json`, text + '\n');
    overviewData.tiles.push(name);
    total += Buffer.byteLength(text) + 1;
    sizes.push([Buffer.byteLength(text), name]);
};
for (let y = 0; y < 2 ** MIN_TILE_ZOOM; y++) for (let x = 0; x < 2 ** MIN_TILE_ZOOM; x++) visit(MIN_TILE_ZOOM, x, y);
overviewData.tiles = overviewData.tiles.join(' ');
const overviewText = JSON.stringify(overviewData) + '\n';
writeFileSync(OVERVIEW_FILE, overviewText);
sizes.sort((a, b) => b[0] - a[0]);
console.log(`Přehled ${(Buffer.byteLength(overviewText) / 1000).toFixed(0)} kB: ${Object.entries(overviewData).map(([key, value]) => `${key} ${(JSON.stringify(value).length / 1000).toFixed(0)}`).join(', ')}`);
console.log(`Dílky: ${readdirSync(TILES_DIR).length} souborů, ${(total / 1e6).toFixed(2)} MB, největší ${sizes.slice(0, 5).map(([size, name]) => `${name} ${(size / 1000).toFixed(0)} kB`).join(', ')}`);
console.log(`Státy a území ${states.length} (beze jména: ${unnamedStates.map(state => state.id).join(', ') || 'žádné'}), hlavní města ${capitalCount}, města ${places.length}, hory ${peaks.length}, moře ${seaNames.size}, krajina ${regionNames.size}, bez českého jména ${unnamedRegions.length}: ${unnamedRegions.slice(0, 40).join(', ')}`);
