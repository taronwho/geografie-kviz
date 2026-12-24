// Hádej, co jsem a Hádej, kde jsem: sestaví data/hadej-co.json a data/hadej-kde.json z dat témat (data/*.json) a z Wikidat.
// Spuštění: WIKIDATA_USER_AGENT=quiz-data-builder/1.0 BUILD_CACHE=.cache/hadej node scripts/build-hadej.mjs
// Odpovědi se počítají jen z polí, která data opravdu znají. Co by bylo sporné (hranice Evropy, hraniční roky, okraje
// prahů jako 10 milionů obyvatel), otázku u věci nedostane. Věc bez odpovědi na povinnou otázku do hry nejde.
// Z Wikidat: pohlaví, úmrtí a rodiště osobností (stát a poloha), Nobelovy ceny, vnitrozemské státy, úřední jazyky a hlavní města,
// zbořené a zničené stavby, roky vzniku měst a staveb a počet článků ve Wikipedii. Lehká a Střední podle známosti v Česku
// (návštěvnost české Wikipedie a počet jazykových verzí z scripts/hadej-cs-zobrazeni.json, pravidlo v scripts/lib/hadej-urovne.mjs).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { sparql, values, cached, inBatches, id, parsePoint } from './lib/wikidata.mjs';
import { continentOfPoint, continentByName, europeOfLands, TWO_CONTINENTS, AMBIGUOUS_STATES } from './lib/hadej-misto.mjs';
import { buildKde } from './lib/hadej-kde-data.mjs';
import { extendCo } from './lib/hadej-co-v2.mjs';
import { KIND_OF_TYPE, coTiers, coPool, readFame } from './lib/hadej-urovne.mjs';

const require = createRequire(import.meta.url);
const Co = require('../hadej-co.js');
const core = require('../quiz-core.js');
// Fotka z Wikimedia Commons do výsledku (spis s fotkou), jen skutečné fotky
const photoOf = (item) => (item.im && item.ih && core.isRealPhoto(item.im) ? [item.im, item.ih] : null);
const read = (topic) => JSON.parse(readFileSync(new URL(`../data/${topic}.json`, import.meta.url), 'utf8'));
const countries = JSON.parse(readFileSync(new URL('../data/countries.json', import.meta.url), 'utf8')).countries;
const lands = continentByName(countries);
const CZECHIA_AREA = 78871;

const topics = Object.fromEntries(['zemepis', 'architektura', 'historie', 'film', 'hudba', 'literatura', 'fyzika', 'chemie', 'sport', 'umeni', 'technika', 'biologie', 'jidlo']
    .map(topic => [topic, read(topic)]));
const usable = (item) => !item.x;
const countryByName = new Map(Object.entries(countries).map(([q, country]) => [country.name, q]));
// Sportoviště mají místo seznamu států jen jméno státu
const withCountry = (item) => (item.co || !item.f || !countryByName.has(item.f.land) ? item : { ...item, co: [countryByName.get(item.f.land)] });
const inCat = (topic, ...cats) => topics[topic].items.filter(item => cats.includes(item.c) && usable(item));

// --- Pomocníci odpovědí ---
const firstLetter = (name) => {
    const text = String(name || '').trim();
    if (!/^\p{L}/u.test(text)) return undefined;
    if (/^ch/i.test(text)) return 'Ch';
    return text.charAt(0).toLocaleUpperCase('cs');
};
const wordCount = (name) => {
    const parts = String(name || '').trim().split(/\s+/);
    return parts.every(part => /^\p{L}+$/u.test(part)) ? parts.length : undefined;
};
// Ano a ne s okrajem: hodnota blízko prahu (relativně nebo absolutně) nedostane odpověď
const above = (value, limit, margin) => {
    if (!Number.isFinite(value)) return undefined;
    if (Math.abs(value - limit) <= margin) return undefined;
    return value > limit ? 1 : 0;
};
const aboveRel = (value, limit, rel) => above(value, limit, limit * rel);
const century = (year) => {
    if (!Number.isInteger(year) || year === 0 || Math.abs(year) % 100 === 0) return undefined;
    return year > 0 ? Math.ceil(year / 100) : -Math.ceil(-year / 100);
};
const lowerCzech = (text) => (typeof text === 'string' && /^[a-záčďéěíňóřšťúůýž]+( [a-záčďéěíňóřšťúůýž]+)*$/.test(text) ? text : undefined);
const singleLand = (land) => {
    const list = Array.isArray(land) ? land : land ? String(land).split(', ') : [];
    return list.length === 1 && list[0].length <= 40 ? list[0] : undefined;
};

// --- Wikidata ---
const PERSON_TOPICS = [
    ['historie', 'panovnik', 'panovnik'], ['historie', 'statnik', 'statnik'], ['historie', 'osobnost', 'dejiny'], ['film', 'herci', 'herec'],
    ['film', 'reziseri', 'reziser'], ['hudba', 'skladatele', 'skladatel'], ['hudba', 'hudebnici', 'hudebnik'], ['literatura', 'spisovatele', 'spisovatel'],
    ['literatura', 'filozofove', 'filozof'], ['fyzika', 'fyzici', 'fyzik'], ['fyzika', 'astronomove', 'astronom'], ['chemie', 'chemici', 'chemik'],
    ['sport', 'sportovci', 'sportovec'], ['umeni', 'umelci', 'umelec'], ['technika', 'vynalezci', 'vynalezce']
];
const NOBEL = ['Q38104', 'Q44585', 'Q37922', 'Q80061', 'Q35637'];
const NOBEL_ECONOMY = 'Q47170';
const FEMALE = 'Q6581072';
const MALE = 'Q6581097';

const seenPerson = new Set();
const persons = [];
for (const [topic, cat, kind] of PERSON_TOPICS) for (const item of inCat(topic, cat)) {
    if (seenPerson.has(item.q)) continue;
    seenPerson.add(item.q);
    persons.push({ item, kind });
}

const personRows = await cached('hadej-osobnosti', async () => {
    const rows = [];
    await inBatches(persons.map(p => p.item.q), 120, (qids) => `SELECT ?p ?sex ?dead ?coord ?bc ?sl ?aw ?human WHERE {
        VALUES ?p { ${values(qids)} }
        OPTIONAL { ?p wdt:P21 ?sex }
        OPTIONAL { ?p wdt:P570 ?dd }
        BIND(IF(BOUND(?dd), 1, 0) AS ?dead)
        OPTIONAL { ?p wdt:P19 ?bp . OPTIONAL { ?bp wdt:P625 ?coord } OPTIONAL { ?bp wdt:P17 ?bc } }
        OPTIONAL { ?p wikibase:sitelinks ?sl }
        OPTIONAL { ?p wdt:P166 ?aw . VALUES ?aw { ${values([...NOBEL, NOBEL_ECONOMY])} } }
        OPTIONAL { ?p wdt:P31 wd:Q5 . BIND(1 AS ?human) }
    }`, (row) => rows.push({
        p: id(row.p.value), sex: row.sex && id(row.sex.value), dead: row.dead && Number(row.dead.value), coord: row.coord && row.coord.value,
        bc: row.bc && id(row.bc.value), sl: row.sl && Number(row.sl.value), aw: row.aw && id(row.aw.value), human: row.human ? 1 : 0
    }));
    return rows;
});
const personInfo = new Map();
for (const row of personRows) {
    const info = personInfo.get(row.p) || { sex: new Set(), dead: 0, points: new Set(), countries: new Set(), sl: 0, aw: new Set(), human: 0 };
    if (row.sex) info.sex.add(row.sex);
    if (row.dead) info.dead = 1;
    if (row.coord) info.points.add(row.coord);
    if (row.bc) info.countries.add(row.bc);
    if (row.sl) info.sl = Math.max(info.sl, row.sl);
    if (row.aw) info.aw.add(row.aw);
    if (row.human) info.human = 1;
    personInfo.set(row.p, info);
}

// Místa a stavby: počet článků, roky vzniku, zbořené a zničené stavby
const zemepis = topics.zemepis.items;
const stateItems = zemepis.filter(item => item.c === 'stat');
const stateRows = await cached('hadej-staty', async () => sparql(`SELECT ?p ?ll (COUNT(DISTINCT ?lang) AS ?langs) (GROUP_CONCAT(DISTINCT ?cap) AS ?caps) WHERE {
    VALUES ?p { ${values(stateItems.map(item => item.q))} }
    OPTIONAL { ?p wdt:P31 wd:Q123480 . BIND(1 AS ?ll) }
    OPTIONAL { ?p wdt:P37 ?lang }
    OPTIONAL { ?p wdt:P36 ?cap }
} GROUP BY ?p ?ll`));
const stateInfo = new Map(stateRows.map(row => [id(row.p.value), {
    landlocked: row.ll ? 1 : 0, langs: Number(row.langs.value), caps: row.caps.value ? row.caps.value.split(' ').map(id) : []
}]));
const capitalOf = new Map();
for (const [q, info] of stateInfo) for (const capital of info.caps) capitalOf.set(capital, q);

const architektura = topics.architektura.items;
const sportoviste = inCat('sport', 'sportoviste');
const otherQids = [...new Set([
    ...zemepis.filter(usable).map(item => item.q), ...architektura.filter(usable).map(item => item.q), ...sportoviste.map(item => item.q),
    ...inCat('biologie', 'savci', 'ptaci', 'plazi', 'ryby', 'hmyz', 'pravek').map(item => item.q),
    ...inCat('film', 'filmy', 'animovane', 'serialy').map(item => item.q), ...inCat('literatura', 'dila').map(item => item.q),
    ...inCat('umeni', 'obrazy').map(item => item.q), ...inCat('jidlo', 'pokrmy', 'sladkosti', 'syry', 'napoje', 'alkohol').map(item => item.q),
    ...inCat('chemie', 'prvky').map(item => item.q)
])];
const siteRows = await cached('hadej-clanky', async () => {
    const rows = [];
    await inBatches(otherQids, 400, (qids) => `SELECT ?p ?sl WHERE { VALUES ?p { ${values(qids)} } ?p wikibase:sitelinks ?sl }`,
        (row) => rows.push([id(row.p.value), Number(row.sl.value)]));
    return rows;
});
const sitelinks = new Map(siteRows);
for (const [q, info] of personInfo) sitelinks.set(q, info.sl);

const buildingQids = [...new Set([...zemepis.filter(item => usable(item) && ['stavba', 'mesto'].includes(item.c)).map(item => item.q),
    ...architektura.filter(usable).map(item => item.q), ...sportoviste.map(item => item.q)])];
const buildingRows = await cached('hadej-stavby', async () => {
    const rows = [];
    await inBatches(buildingQids, 200, (qids) => `SELECT ?p ?gone ?state ?inc WHERE {
        VALUES ?p { ${values(qids)} }
        OPTIONAL { ?p wdt:P576 ?g . BIND(1 AS ?gone) }
        OPTIONAL { ?p wdt:P5817 ?state }
        OPTIONAL { ?p wdt:P571 ?inc }
    }`, (row) => rows.push({ p: id(row.p.value), gone: row.gone ? 1 : 0, state: row.state && id(row.state.value), inc: row.inc && row.inc.value }));
    return rows;
});
// Města bez roku založení: první písemná zmínka
const cityQids = zemepis.filter(item => usable(item) && item.c === 'mesto').map(item => item.q);
const mentionRows = await cached('hadej-mesta-zminky', async () => {
    const rows = [];
    await inBatches(cityQids, 200, (qids) => `SELECT ?p ?m WHERE { VALUES ?p { ${values(qids)} } ?p wdt:P1249 ?m }`,
        (row) => rows.push({ p: id(row.p.value), inc: row.m.value }));
    return rows;
});
buildingRows.push(...mentionRows);
const buildingInfo = new Map();
const yearOfDate = (value) => {
    const match = /^(-?\d{1,4})-/.exec(String(value || '').replace(/^\+/, ''));
    return match ? Number(match[1]) : undefined;
};
for (const row of buildingRows) {
    const info = buildingInfo.get(row.p) || { gone: 0, states: new Set(), years: new Set() };
    if (row.gone) info.gone = 1;
    if (row.state) info.states.add(row.state);
    const year = yearOfDate(row.inc);
    if (Number.isFinite(year)) info.years.add(year);
    buildingInfo.set(row.p, info);
}

// --- Odpovědi podle druhu ---
const BASE = { clovek: 0, zvire: 0, mapa: 0, stavba: 0, dilo: 0, jidlo: 0 };
const named = (item) => ({ pismeno: firstLetter(item.n), slova: wordCount(item.n) });
const skipped = {};
const skip = (reason) => { skipped[reason] = (skipped[reason] || 0) + 1; return null; };
// Rok před rokem 1900 s okrajem: 1 = jasně dřív, 0 = jasně později, undefined = sporné
const before1900 = (years, margin) => {
    const list = years.filter(Number.isFinite);
    if (!list.length) return undefined;
    if (list.every(year => year < 1900 - margin)) return 1;
    if (list.every(year => year > 1900 + margin)) return 0;
    return undefined;
};

const personAnswers = ({ item, kind }) => {
    const info = personInfo.get(item.q);
    if (!info || !info.human) return skip('osobnost: není člověk nebo chybí ve Wikidatech');
    const f = item.f || {};
    if (info.sex.size !== 1) return skip('osobnost: pohlaví');
    const sex = [...info.sex][0];
    if (![FEMALE, MALE].includes(sex) || (item.sx === 'f') !== (sex === FEMALE)) return skip('osobnost: pohlaví');
    const born = Number.isInteger(f.born) ? f.born : undefined;
    if (born === undefined) return skip('osobnost: rok narození');
    let alive;
    if (info.dead || Number.isInteger(f.died)) alive = 0;
    else if (born >= 1926) alive = 1;
    else if (born < 1900) alive = 0;
    if (alive === undefined) return skip('osobnost: žije?');
    if (info.points.size !== 1 || info.countries.size !== 1) return skip('osobnost: rodiště');
    const point = parsePoint([...info.points][0]);
    const birthCountry = [...info.countries][0];
    const continent = point ? continentOfPoint(countries, birthCountry, point.lat, point.lon) : null;
    if (!continent) return skip('osobnost: kontinent rodiště');
    const nobels = [...info.aw];
    const a = {
        ...BASE, clovek: 1, dnes: alive, stari: born < 1900 ? 'n1' : 'n0', evropa: continent === 'EU' ? 1 : 0, ...named(item),
        zena: sex === FEMALE ? 1 : 0, odkud: continent, rodiste: countries[birthCountry].name,
        stoleti: century(born),
        nobel: nobels.some(award => NOBEL.includes(award)) ? 1 : nobels.length ? undefined : 0
    };
    if (kind === 'herec' || kind === 'reziser') a.oscar = f.osc ? 1 : 0;
    if (kind === 'sportovec') a.sport = lowerCzech(f.sport);
    return a;
};

// Velikost zvířete proti člověku: jen u skupin, kde je odpověď jasná (myš ne, slon ano). Jinde otázka není.
const SMALL_MAMMAL_ORDERS = new Set(['hlodavci', 'letouni', 'Eulipotyphla', 'zajícovci', 'kunovci', 'vačice', 'letuchy', 'pásovci', 'luskouni', 'ptakořitní', 'bandikuti', 'afrosoricidi', 'damani', 'Vakokrtovití']);
const BIG_MAMMAL_ORDERS = new Set(['chobotnatci', 'lichokopytníci', 'sirény']);
const SMALL_MAMMAL_FAMILIES = new Set(['lasicovití', 'mývalovití', 'skunkovití', 'promykovití', 'cibetkovití', 'kosmanovití', 'lemurovití', 'makakovití', 'malpovití', 'chápanovití', 'kočkodanovití']);
const BIG_MAMMAL_FAMILIES = new Set(['žirafovití', 'hrochovití', 'mrožovití', 'plejtvákovití', 'velrybovití', 'vorvaňovití', 'nosorožcovití', 'koňovití', 'slonovití']);
const BIG_MAMMAL_NAMES = /^(lev|tygr|los|zubr|bizon|medvěd hnědý|medvěd lední|grizzly|lední medvěd|kosatka|buvol|jak divoký|gaur|velbloud)( |$)/;
const SMALL_MAMMAL_NAMES = /kočka|^rys |^ocelot|^serval|^karakal|^koala|^vombat|^liška|^veverka/;
const SAFE_SMALL_FISH = new Set(['máloostní', 'lososotvární', 'štikotvární', 'halančíkovci', 'Labyrinthici', 'jehlotvární', 'Osmeriformes', 'hlaváči', 'Centrarchiformes', 'Mulliformes', 'Spariformes']);
const BIG_REPTILE_FAMILIES = new Set(['varanovití', 'hroznýšovití', 'krajtovití', 'korálovcovití', 'krokodýlovití', 'aligátorovití', 'gaviálovití']);
const animalSize = (item, kind) => {
    const f = item.f || {};
    const name = String(item.n || '').toLowerCase();
    if (kind === 'hmyz') return 0;
    if (kind === 'savec') {
        if (BIG_MAMMAL_ORDERS.has(f.ord) || BIG_MAMMAL_FAMILIES.has(f.fam) || BIG_MAMMAL_NAMES.test(name)) return 1;
        if (/kapybara|hrabáč|mravenečník|gorila|orangutan/.test(name)) return undefined;
        if (SMALL_MAMMAL_ORDERS.has(f.ord) || SMALL_MAMMAL_FAMILIES.has(f.fam) || SMALL_MAMMAL_NAMES.test(name)) return 0;
        return undefined;
    }
    if (kind === 'ptak') {
        if (/^pštros/.test(name)) return 1;
        if (['Struthioniformes', 'kasuárové', 'nanduové', 'trubkonosí'].includes(f.ord) || /kondor|pelikán|albatros|emu|kasuár/.test(name)) return undefined;
        return 0;
    }
    if (kind === 'obojzivelnik') return /velemlok/.test(name) ? undefined : 0;
    if (kind === 'plaz') {
        if (f.ord === 'šupinatí' && !BIG_REPTILE_FAMILIES.has(f.fam) && !/anakonda|krajta|kobra|mamba|varan|leguán/.test(name)) return 0;
        return undefined;
    }
    if (kind === 'ryba') return SAFE_SMALL_FISH.has(f.ord) && !/sumec|jeseter|vyza/.test(name) ? 0 : undefined;
    if (kind === 'pravek') return Number.isFinite(f.len) ? (f.len >= 3 ? 1 : f.len <= 1 ? 0 : undefined) : undefined;
    return undefined;
};
const AMPHIBIAN_ORDERS = new Set(['žáby', 'Urodela', 'ocasatí', 'červoři']);
const ANIMAL_KIND = { savci: 'savec', ptaci: 'ptak', ryby: 'ryba', hmyz: 'hmyz', pravek: 'pravek' };
const animalAnswers = (item) => {
    const f = item.f || {};
    const kind = item.c === 'plazi' ? (AMPHIBIAN_ORDERS.has(f.ord) ? 'obojzivelnik' : 'plaz') : ANIMAL_KIND[item.c];
    const extinctList = (item.g || []).includes('vyhynule');
    let alive;
    if (item.c === 'pravek' || f.iucn === 'EX') alive = 0;
    else if (f.iucn === 'EW' || extinctList) return [kind, skip('zvíře: vyhynulé jen v přírodě nebo nejasně')];
    else alive = 1;
    const a = {
        ...BASE, zvire: 1, dnes: alive, stari: 1, evropa: '-', ...named(item),
        velky: animalSize(item, kind),
        ohrozeny: ['VU', 'EN', 'CR'].includes(f.iucn) ? 1 : f.iucn === 'LC' ? 0 : undefined
    };
    if (kind !== 'pravek') {
        a.rad = lowerCzech(f.ord);
        a.celed = lowerCzech(f.fam);
    }
    return [kind, a];
};

// Místo v jednom státě: kontinent podle polohy (u států na dvou kontinentech oba)
const placeContinent = (item) => {
    const co = item.co || [];
    if (!co.length) return null;
    const found = co.map(q => continentOfPoint(countries, q, item.la, item.lo));
    if (found.some(code => !code)) return null;
    return new Set(found).size === 1 ? found[0] : null;
};
const europeOf = (code) => (code === 'EU' ? 1 : String(code).includes('EU') ? 'cast' : 0);
const singleState = (item) => ((item.co || []).length === 1 && countries[item.co[0]] ? countries[item.co[0]].name : undefined);

const stateAnswers = (item) => {
    const info = stateInfo.get(item.q);
    if (!info || AMBIGUOUS_STATES.has(item.q) || !countries[item.q]) return skip('stát: sporný kontinent');
    const continent = TWO_CONTINENTS[item.q] || countries[item.q].continent;
    const f = item.f || {};
    // Státy u Kaspického moře (je to jezero, nebo moře?) otázku na moře nedostanou
    const caspian = ['Q232', 'Q874', 'Q227'].includes(item.q);
    return {
        ...BASE, mapa: 1, dnes: 1, stari: '-', evropa: europeOf(continent), ...named(item),
        kontinent: continent, more: caspian ? undefined : (info.landlocked ? 0 : 1),
        obyv10: aboveRel(f.pop, 1e7, 0.1), vetsiCesko: item.q === 'Q213' ? undefined : aboveRel(f.area, CZECHIA_AREA, 0.1),
        hlavniPismeno: info.caps.length === 1 ? firstLetter(f.cap) : undefined, jazyk: info.langs === 1 ? lowerCzech(f.lang) : undefined
    };
};
// Státy, kde se o hlavním městě dá vést spor (dvě hlavní města, sídlo vlády jinde, Švýcarsko bez hlavního města ze zákona)
const CAPITAL_DISPUTED = new Set(['Q750', 'Q55', 'Q258', 'Q1008', 'Q833', 'Q854', 'Q962', 'Q924', 'Q801', 'Q39', 'Q236', 'Q219060', 'Q1028', 'Q114']);
const capitalNames = new Map(stateItems.map(item => [item.q, (item.f || {}).cap]));
const cityAnswers = (item) => {
    const f = item.f || {};
    const co = item.co || [];
    if (co.length !== 1 || !countries[co[0]]) return skip('město: více států');
    if (CAPITAL_DISPUTED.has(co[0])) return skip('město: sporné hlavní město státu');
    const continent = placeContinent(item);
    if (!continent) return skip('město: kontinent');
    const info = buildingInfo.get(item.q);
    const years = [f.year, ...(info ? [...info.years] : [])].filter(Number.isFinite);
    const old = before1900(years, 5);
    if (old === undefined) return skip('město: rok založení');
    const isCapital = capitalOf.get(item.q) === co[0] ? 1 : 0;
    const byName = capitalNames.get(co[0]) === item.n ? 1 : 0;
    if (isCapital !== byName) return skip('město: hlavní město nesedí');
    return {
        ...BASE, mapa: 1, dnes: 1, stari: old, evropa: europeOf(continent), ...named(item),
        stat: countries[co[0]].name, kontinent: continent, hlavni: isCapital, milion: aboveRel(f.pop, 1e6, 0.2)
    };
};
const natureAnswers = (item, kind) => {
    const f = item.f || {};
    const continent = placeContinent(item);
    if (!continent) return skip(`${kind}: kontinent`);
    const a = { ...BASE, mapa: 1, dnes: 1, stari: 1, evropa: europeOf(continent), ...named(item), kontinent: continent, stat: singleState(item) };
    if (kind === 'hora') a.vyska4 = above(f.elev, 4000, 150);
    if (kind === 'jezero') a.hloubka = above(f.depth, 100, 10);
    if (kind === 'ostrov') a.milion = aboveRel(f.pop, 1e6, 0.2);
    return a;
};

// Stavby: druh podle typu z dat (BUILDING_KIND, KIND_OF_TYPE v scripts/lib/hadej-urovne.mjs), sporné typy (sochy, náměstí, muzea
// jako instituce, archeologická naleziště) do hry nejdou
// Stav stavby ve Wikidatech: zničená, zbořená (dnes už není), zřícenina
const GONE_STATES = new Set(['Q56556915', 'Q15893266', 'Q19860854']);
const RUIN_STATES = new Set(['Q109607', 'Q1188521']);
const knownCityNames = new Set(zemepis.filter(item => item.c === 'mesto').map(item => item.n));
// Sochy a obecné názvy zařazené mezi stavby a stavby postavené znovu jinak (spor, zda ještě existují)
const NOT_BUILDINGS = new Set(['Socha Svobody', 'Minaret', 'Terakotová armáda', 'Berlínský palác']);
const buildingAnswers = (item, kind) => {
    const f = item.f || {};
    if (NOT_BUILDINGS.has(item.n)) return skip('stavba: sporný druh');
    if ((item.co || []).length !== 1) return skip('stavba: více států');
    const continent = placeContinent(item);
    if (!continent) return skip('stavba: kontinent');
    const info = buildingInfo.get(item.q) || { gone: 0, states: new Set(), years: new Set() };
    const states = [...info.states];
    // Datum zániku (P576) mají u kostelů často farnost nebo řád, ne budova: takový kostel do hry nejde
    if (info.gone && kind === 'chram') return skip('stavba: zánik u kostela');
    let dnes = 1;
    if (info.gone || states.some(state => GONE_STATES.has(state))) dnes = 0;
    else if (item.ty === 'zřícenina hradu' || states.some(state => RUIN_STATES.has(state))) dnes = 'ruina';
    const old = before1900([f.y, f.year, f.opened, ...info.years], 5);
    if (old === undefined) return skip('stavba: rok');
    const height = Number.isFinite(f.h) ? f.h : undefined;
    return {
        ...BASE, mapa: 1, stavba: 1, dnes, stari: old, evropa: europeOf(continent), ...named(item),
        stat: singleState(item), kontinent: continent, mesto: knownCityNames.has(f.city) && f.city !== item.n ? f.city : undefined,
        vyska100: height === undefined ? undefined : aboveRel(height, 100, 0.1)
    };
};

const KNIHA_TYPES = new Set(['román', 'novela', 'kniha pro děti', 'sbírka povídek', 'básnická sbírka', 'sbírka próz']);
const workAnswers = (item, kind) => {
    const f = item.f || {};
    const year = Number.isInteger(f.year) ? f.year : undefined;
    if (year === undefined) return skip(`${kind}: rok`);
    const evropa = europeOfLands(lands, f.land);
    if (evropa === undefined) return skip(`${kind}: země`);
    const a = { ...BASE, dilo: 1, dnes: 1, stari: year < 1900 ? 1 : 0, evropa, ...named(item), zeme: singleLand(f.land) };
    if (kind === 'film' || kind === 'animak') {
        a.desetileti = year;
        a.delka = above(f.len, 120, 10);
        a.oscarFilm = f.osc ? 1 : 0;
    } else if (kind === 'serial') a.desetileti = year;
    else if (kind === 'kniha') {
        a.stoletiDila = century(year);
        a.jazykDila = lowerCzech(f.lang);
    } else if (kind === 'obraz') {
        a.stoletiDila = f.ya && year % 100 > 80 || f.ya && year % 100 < 20 ? undefined : century(year);
        if (f.ya && Math.abs(year - 1900) <= 30) return skip('obraz: rok kolem 1900');
        a.sbirka = typeof f.coll === 'string' && f.coll.length <= 50 ? f.coll : undefined;
        a.technika = lowerCzech(f.tech);
    }
    return a;
};
const FOOD_KIND = { pokrmy: 'pokrm', sladkosti: 'sladkost', syry: 'syr', napoje: 'napoj', alkohol: 'alkohol' };
const MILKS = new Set(['kravské mléko', 'ovčí mléko', 'kozí mléko', 'buvolí mléko']);
const foodAnswers = (item, kind) => {
    const f = item.f || {};
    const evropa = europeOfLands(lands, f.land);
    if (evropa === undefined) return skip('jídlo: země původu');
    const land = singleLand(f.land);
    const a = { ...BASE, jidlo: 1, dnes: 1, stari: '-', evropa, ...named(item), zeme: land && lands.get(land) ? land : undefined };
    if (kind === 'syr') {
        const milks = (f.mat || []).filter(m => /mléko$/.test(m));
        a.mleko = milks.length === 1 && MILKS.has(milks[0]) ? milks[0] : undefined;
    }
    return a;
};
const GASES = new Set(['H', 'He', 'N', 'O', 'F', 'Ne', 'Cl', 'Ar', 'Kr', 'Xe', 'Rn']);
const LIQUIDS = new Set(['Br', 'Hg']);
const NONMETALS = new Set(['nekovy', 'halogeny', 'vzacne-plyny']);
const elementAnswers = (item) => {
    const f = item.f || {};
    if (Number.isFinite(f.year) && f.year >= 1900) return skip('prvek: objevený po roce 1900');
    if (['Ga', 'Cs', 'Fr'].includes(f.sym) || !f.sym || !Number.isInteger(f.z)) return skip('prvek: skupenství');
    return {
        ...BASE, dnes: 1, stari: 1, evropa: '-', ...named(item),
        skupenstvi: GASES.has(f.sym) ? 'plyn' : LIQUIDS.has(f.sym) ? 'kapalina' : 'pevna',
        kov: f.fam === 'polokovy' ? undefined : NONMETALS.has(f.fam) ? 0 : 1,
        z20: f.z > 20 ? 1 : 0, znacka: firstLetter(f.sym)
    };
};

// --- Sestavení: kandidáti → odpovědi → kontrola povinných otázek ---
const candidates = [];
const add = (item, kind, answers) => { if (answers) candidates.push({ item, kind, a: answers }); };
for (const p of persons) add(p.item, p.kind, personAnswers(p));
for (const item of inCat('biologie', 'savci', 'ptaci', 'plazi', 'ryby', 'hmyz', 'pravek')) {
    const [kind, answers] = animalAnswers(item);
    add(item, kind, answers);
}
for (const item of stateItems.filter(usable)) add(item, 'stat', stateAnswers(item));
for (const item of zemepis.filter(item => item.c === 'mesto' && usable(item))) add(item, 'mesto', cityAnswers(item));
for (const item of zemepis.filter(item => usable(item) && item.c === 'hora' && ['hora', 'stratovulkán', 'sopka', 'kopec'].includes(item.ty))) add(item, 'hora', natureAnswers(item, 'hora'));
for (const item of zemepis.filter(item => usable(item) && item.c === 'jezero' && ['jezero', 'laguna'].includes(item.ty))) add(item, 'jezero', natureAnswers(item, 'jezero'));
for (const item of zemepis.filter(item => usable(item) && item.c === 'ostrov' && item.ty === 'ostrov')) add(item, 'ostrov', natureAnswers(item, 'ostrov'));
const seenBuilding = new Set();
const buildingSources = [...architektura.filter(item => usable(item) && ['stavby', 'hrady', 'mosty', 'mrakodrapy'].includes(item.c)),
    ...zemepis.filter(item => usable(item) && item.c === 'stavba'), ...sportoviste.map(withCountry)];
const zemepisByQ = new Map(zemepis.map(item => [item.q, item]));
for (const item of buildingSources) {
    if (seenBuilding.has(item.q) || !KIND_OF_TYPE.has(item.ty)) continue;
    seenBuilding.add(item.q);
    const other = zemepisByQ.get(item.q);
    // Stejná stavba v zeměpisu i v architektuře: pole se doplní (výška, rok) a známá je, když je známá aspoň v jednom tématu
    const merged = other && other !== item ? { ...item, k: item.k || other.k, f: { ...(other.f || {}), ...(item.f || {}) } } : item;
    add(merged, KIND_OF_TYPE.get(item.ty), buildingAnswers(merged, KIND_OF_TYPE.get(item.ty)));
}
for (const item of inCat('film', 'filmy', 'animovane')) {
    const animated = item.c === 'animovane';
    if (!animated && (item.f.gen || []).some(genre => /animovan/.test(genre))) { skip('film: animovaný i hraný'); continue; }
    add(item, animated ? 'animak' : 'film', workAnswers(item, animated ? 'animak' : 'film'));
}
for (const item of inCat('film', 'serialy')) add(item, 'serial', workAnswers(item, 'serial'));
for (const item of inCat('literatura', 'dila').filter(item => KNIHA_TYPES.has(item.ty))) add(item, 'kniha', workAnswers(item, 'kniha'));
for (const item of inCat('umeni', 'obrazy')) add(item, 'obraz', workAnswers(item, 'obraz'));
for (const item of inCat('jidlo', 'pokrmy', 'sladkosti', 'syry', 'napoje', 'alkohol')) add(item, FOOD_KIND[item.c], foodAnswers(item, FOOD_KIND[item.c]));
for (const item of inCat('chemie', 'prvky')) add(item, 'prvek', elementAnswers(item));

// Jen definované odpovědi, povinné otázky musí být všechny, otázek druhu aspoň MIN_KIND_QUESTIONS
const seenName = new Map();
const pool = [];
for (const { item, kind, a } of candidates) {
    const def = Co.KINDS[kind];
    const answers = {};
    for (const qid of [...Co.GENERAL, ...def.qs]) if (a[qid] !== undefined && a[qid] !== null && a[qid] !== '') answers[qid] = a[qid];
    const missing = [...Co.GENERAL_REQUIRED, ...def.req].filter(qid => !(qid in answers));
    if (missing.length) { skip(`${kind}: chybí ${missing.join(', ')}`); continue; }
    if (def.qs.filter(qid => qid in answers).length < Co.MIN_KIND_QUESTIONS) { skip(`${kind}: málo otázek druhu`); continue; }
    pool.push({ q: item.q, n: item.n, kind, known: Boolean(item.k), sl: sitelinks.get(item.q) || 0, a: answers, photo: photoOf(item) });
}
// Stejné jméno u dvou věcí (Paříž město a film) zůstane jen u slavnější, ať tip není dvojznačný
pool.sort((x, y) => y.sl - x.sl);
const unique = [];
for (const entry of pool) {
    const key = entry.n.toLocaleLowerCase('cs');
    if (seenName.has(key)) { skip('stejné jméno jako slavnější věc'); continue; }
    seenName.set(key, entry.q);
    unique.push(entry);
}
// Úrovně: v každé skupině známé věci Lehká nebo Střední podle známosti v Česku (scripts/lib/hadej-urovne.mjs, údaje
// v scripts/hadej-cs-zobrazeni.json), méně známé Těžká (nejvýš tolik jako známých). Věc, která v mezipaměti chybí, je Střední,
// dokud ji nedoplní node scripts/hadej-urovne.mjs --stahnout a potom node scripts/hadej-urovne.mjs.
const fame = readFame();
const tiers = coTiers(unique.filter(entry => entry.known).map(entry => ({ q: entry.q, group: Co.KINDS[entry.kind].group, ...coPool(entry.kind, Co.KINDS[entry.kind].group) })), fame);
const rows = [];
for (const group of Co.GROUPS) {
    const inGroup = unique.filter(entry => Co.KINDS[entry.kind].group === group.id);
    const known = inGroup.filter(entry => entry.known);
    known.forEach(entry => rows.push([entry.q, entry.n, entry.kind, tiers.get(entry.q), entry.a, entry.photo]));
    inGroup.filter(entry => !entry.known).slice(0, Math.max(known.length, 120)).forEach(entry => rows.push([entry.q, entry.n, entry.kind, 3, entry.a, entry.photo]));
}
const missingFame = rows.filter(row => row[3] < 3 && !fame[row[0]]).length;
if (missingFame) console.warn(`Hádej: ${missingFame} známých věcí chybí v scripts/hadej-cs-zobrazeni.json (jsou Střední), doplň node scripts/hadej-urovne.mjs --stahnout`);
rows.sort((x, y) => x[0].localeCompare(y[0]));
// Úsporný zápis: u každého druhu pořadí otázek, odpovědi v řádku jako pole (null = otázka se u věci nenabízí)
const order = Object.fromEntries(Object.entries(Co.KINDS).map(([kind, def]) => [kind, [...Co.GENERAL, ...def.qs]]));
const packed = rows.map(([q, n, kind, tier, a, photo]) => [q, n, kind, tier, order[kind].map(qid => (qid in a ? a[qid] : null)), ...(photo ? [photo] : [])]);
const today = new Date().toISOString().slice(0, 10);
// Otázky od 22. 12. 2026 (hadej-co.js GENERAL2, KINDS[druh].qs2): nové sloupce na konec, stejně jako scripts/build-hadej-v2.mjs
const { result: extended } = await extendCo({ raw: { generated: today, qs: order, items: packed }, topics, countries });
// Potom ještě scripts/hadej-co-opravy.mjs (ručně ověřené opravy odpovědí), scripts/hadej-co-jmena.mjs (další názvy pro psaný tip, alt) a scripts/hadej-co-fotky.mjs (fotky z Wikidat)
writeFileSync(new URL('../data/hadej-co.json', import.meta.url), JSON.stringify(extended));
const byGroup = Object.fromEntries(Co.GROUPS.map(group => [group.id, [1, 2, 3].map(tier => rows.filter(row => Co.KINDS[row[2]].group === group.id && row[3] === tier).length).join('/')]));
console.log(`Hádej, co jsem: ${rows.length} věcí (Lehká/Střední/Těžká po skupinách)`, byGroup);
console.log('Vynechané:', Object.entries(skipped).sort((x, y) => y[1] - x[1]).slice(0, 40));

// --- Hádej, kde jsem ---
await buildKde({ photoOf, topics, countries, withCountry, sitelinks, buildingInfo, placeContinent, KIND_OF_TYPE, firstLetter, today });
