// Hádej, co jsem: další otázky od hádanky 22. 12. 2026 (přání hráče 21. 12. 2026: víc typů otázek, hlavně obecné a navádějící).
// Všechny jdou spočítat jen z dat témat v repozitáři (data/<téma>.json) a z odpovědí, které věc už má, bez Wikidat a bez odhadů.
// Odpověď dostane jen věc, u které ji data znají jednoznačně (hodnoty blízko prahu, sporné a chybějící údaje otázku nedostanou).
// Použití: scripts/lib/hadej-co-v2.mjs (augmentCo, celé doplnění) a scripts/hadej-co-otazky.mjs (doplní jen tyto otázky do hotových
// dat). Test: tests/hadej-co-dalsi.test.js. Popis: docs/sovicka/74-hadej-stupne.md.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Co = require('../../hadej-co.js');

const kindsOf = (group) => Object.keys(Co.KINDS).filter(kind => Co.KINDS[kind].group === group);
const BUILDINGS = kindsOf('stavba');
const PERSONS = kindsOf('osobnost');
const FOODS = kindsOf('jidlo');
const ANIMALS = ['savec', 'ptak', 'plaz', 'obojzivelnik', 'ryba', 'hmyz'];
const POINTS = ['mesto', 'hora', 'jezero', 'ostrov', ...BUILDINGS];

// Otázky a druhy, u kterých je spočítá tento modul (sloupce v data/hadej-co.json)
export const MORE = {
    jih: POINTS, tropy: POINTS, praha: BUILDINGS, pred1500: BUILDINGS,
    vekUmrti: PERSONS, zimni: ['sportovec'],
    zenaAutor: ['kniha'], autorZije: ['kniha'], rezieZije: ['film', 'animak'],
    obrazM2: ['obraz'], naVysku: ['obraz'], dilu100: ['serial'],
    ohrozeni: ANIMALS, selma: ['savec'], pevec: ['ptak'], piti: FOODS,
    hustota: ['prvek'], radioaktivni: ['prvek'], perioda: ['prvek'],
    rozloha1000: ['jezero'], vyska500: ['jezero']
};
export const moreIdsOf = (kind) => Object.keys(MORE).filter(id => MORE[id].includes(kind));

const above = (value, limit, margin) => {
    if (!Number.isFinite(value) || Math.abs(value - limit) <= margin) return undefined;
    return value > limit ? 1 : 0;
};
const century = (year) => {
    if (!Number.isInteger(year) || year === 0 || Math.abs(year) % 100 === 0) return undefined;
    return year > 0 ? Math.ceil(year / 100) : -Math.ceil(-year / 100);
};
// Jeden tvůrce: jméno bez čárky a spojky a Q z dat tématu
const single = (names, q) => {
    const list = (Array.isArray(names) ? names : typeof names === 'string' ? [names] : []).map(name => String(name).trim()).filter(Boolean);
    return list.length === 1 && !/,| a /.test(list[0]) && typeof q === 'string' && /^Q\d+$/.test(q) ? q : undefined;
};

// Obratníky (23° 26′) a okraj podle velikosti místa ve stupních: stavba 0,1°, hora 0,3°, město aspoň 0,5°, jezero a ostrov podle
// rozlohy (strana čtverce se stejnou rozlohou + 0,2°, bez rozlohy 1°). Státy otázku nemají (souostroví a protáhlé státy).
const TROPIC = 23.44;
const marginOf = (kind, src) => {
    const area = Number((src.f || {}).area);
    const side = Number.isFinite(area) && area > 0 ? Math.sqrt(area) / 111 : undefined;
    if (BUILDINGS.includes(kind)) return 0.1;
    if (kind === 'hora') return 0.3;
    if (kind === 'mesto') return Math.max(0.5, side || 0);
    return side === undefined ? 1 : side + 0.2;
};
// Mezinárodní červený seznam (IUCN) → odpověď Jak moc je tvůj druh ohrožený? (DD = nedostatek údajů a NE se nenabízí)
const IUCN = new Set(['LC', 'NT', 'VU', 'EN', 'CR', 'EX']);
// Perioda podle protonového čísla (poslední prvek periody)
const PERIOD_END = [2, 10, 18, 36, 54, 86, 118];
export const periodOf = (z) => (Number.isInteger(z) && z >= 1 && z <= 118 ? PERIOD_END.findIndex(end => z <= end) + 1 : undefined);
// Radioaktivní prvek = bez stabilního izotopu: technecium (43), promethium (61) a od polonia (84) výš. Bismut (83) má poločas
// rozpadu mnohem delší než stáří vesmíru, odpověď by byla sporná, otázku nedostane.
export const radioactiveOf = (z) => (!Number.isInteger(z) || z === 83 ? undefined : z === 43 || z === 61 || z >= 84 ? 1 : 0);

// Souvislosti z dat témat: osobnosti podle Q (pohlaví, roky), osobnosti ve hře (žije), zimní sporty
export const moreContext = ({ raw, topics }) => {
    const persons = new Map();
    for (const topic of Object.values(topics)) {
        for (const item of topic.items || []) {
            if (!item.f || !Number.isInteger(item.f.born) || persons.has(item.q)) continue;
            persons.set(item.q, { sx: item.sx, born: item.f.born, died: item.f.died });
        }
    }
    // Žije: jen z odpovědi Žiješ, nebo existuješ ještě dnes? u osobnosti ve hře (zemřelé i z roku úmrtí v datech témat)
    const alive = new Map();
    const order = raw.qs;
    for (const [q, , kind, , list] of raw.items) {
        if (!PERSONS.includes(kind)) continue;
        const i = order[kind].indexOf('dnes');
        if (i >= 0 && (list[i] === 0 || list[i] === 1)) alive.set(q, list[i]);
    }
    // Zimní sport: všichni sportovci daného sportu v datech témat mají (nebo nemají) štítek zimni-sporty
    const winterSets = new Map();
    for (const item of (topics.sport && topics.sport.items) || []) {
        if (item.c !== 'sportovci' || !item.f || typeof item.f.sport !== 'string') continue;
        const set = winterSets.get(item.f.sport) || new Set();
        set.add((item.g || []).includes('zimni-sporty') ? 1 : 0);
        winterSets.set(item.f.sport, set);
    }
    const winter = new Map([...winterSets].filter(([, set]) => set.size === 1).map(([sport, set]) => [sport, [...set][0]]));
    return { persons, alive, winter };
};

const woman = (ctx, q) => { const person = q && ctx.persons.get(q); return person ? (person.sx === 'f' ? 1 : 0) : undefined; };
const lives = (ctx, q) => {
    if (!q) return undefined;
    if (ctx.alive.has(q)) return ctx.alive.get(q);
    const person = ctx.persons.get(q);
    return person && Number.isInteger(person.died) ? 0 : undefined;
};

// Odpovědi pro jednu věc. entry = { q, n, kind, a } (a = všechny dosavadní odpovědi), src = položka tématu (scripts/lib/hadej-co-v2.mjs
// sourceFinder). Vrací jen otázky z MORE pro druh věci.
export const answersMore = (entry, src, ctx) => {
    const { kind, a } = entry;
    const f = (src && src.f) || {};
    const out = {};
    if (POINTS.includes(kind) && src && Number.isFinite(src.la)) {
        const margin = marginOf(kind, src);
        out.jih = src.la < -margin ? 1 : src.la > margin ? 0 : undefined;
        out.tropy = Math.abs(src.la) < TROPIC - margin ? 1 : Math.abs(src.la) > TROPIC + margin ? 0 : undefined;
    }
    if (BUILDINGS.includes(kind)) {
        // Praha podle odpovědí Ve kterém městě stojíš? a Ve kterém státě ležíš?
        out.praha = typeof a.mesto === 'string' ? (a.mesto === 'Praha' ? 1 : 0) : typeof a.stat === 'string' && a.stat !== 'Česko' ? 0 : undefined;
        // Před rokem 1500 podle století vzniku, stavby od roku 1900 podle otázky Pocházíš z doby před rokem 1900?
        out.pred1500 = Number.isInteger(a.stoletiDila) ? (a.stoletiDila <= 15 ? 1 : 0) : a.stari === 0 ? 0 : undefined;
    }
    if (PERSONS.includes(kind)) {
        // Věk při úmrtí po desetiletích (narozeniny neznáme: oba možné věky musí ležet ve stejném desetiletí), jen když roky sedí
        // se stoletím narození a úmrtí v datech hry (rok narození na celé století je často jen odhad a století narození nemá)
        if (a.dnes === 1) out.vekUmrti = 'zije';
        else if (a.dnes === 0 && Number.isInteger(f.born) && f.born >= 1000 && Number.isInteger(f.died) && f.died > f.born
            && a.stoleti === century(f.born) && a.stoletiUmrti === century(f.died)) {
            const low = Math.floor((f.died - f.born - 1) / 10);
            if (low === Math.floor((f.died - f.born) / 10)) out.vekUmrti = low * 10;
        }
    }
    if (kind === 'sportovec' && typeof f.sport === 'string' && f.sport === a.sport) out.zimni = ctx.winter.get(f.sport);
    if (kind === 'kniha') {
        const q = single(f.by, f.byq);
        out.zenaAutor = woman(ctx, q);
        out.autorZije = lives(ctx, q);
    }
    if (kind === 'film' || kind === 'animak') {
        out.rezieZije = lives(ctx, single(f.dir, f.dirq));
    }
    if (kind === 'obraz') {
        // Rozměry: výška × šířka v cm a plocha v m² (musí spolu sedět)
        const [height, width] = Array.isArray(f.cm) ? f.cm.map(Number) : [];
        if (height > 0 && width > 0) {
            const ratio = height / width;
            out.naVysku = ratio > 1.05 ? 'v' : ratio < 0.95 ? 's' : undefined;
            const area = (height * width) / 10000;
            if (Number.isFinite(f.m2) && Math.abs(f.m2 - area) <= area * 0.05) out.obrazM2 = above(f.m2, 1, 0.1);
        }
    }
    // Víc než 100 dílů: jen u seriálu, který skončil (počet dílů se už nezmění)
    if (kind === 'serial' && Number.isInteger(f.end) && Number.isInteger(f.eps)) out.dilu100 = above(f.eps, 100, 10);
    if (ANIMALS.includes(kind) && IUCN.has(f.iucn) && (f.iucn === 'EX') === (a.dnes === 0)) out.ohrozeni = f.iucn;
    if (kind === 'savec' && typeof a.rad === 'string') out.selma = a.rad === 'šelmy' ? 1 : 0;
    if (kind === 'ptak' && typeof a.rad === 'string') out.pevec = a.rad === 'pěvci' ? 1 : 0;
    if (FOODS.includes(kind)) out.piti = kind === 'napoj' || kind === 'alkohol' ? 1 : 0;
    if (kind === 'prvek') {
        // Hustota proti vodě (1 g/cm³): plyny ne, pevné látky a kapaliny podle hustoty v datech
        out.hustota = a.skupenstvi === 'plyn' ? 0 : ['pevna', 'kapalina'].includes(a.skupenstvi) ? above(f.dens, 1, 0.1) : undefined;
        out.radioaktivni = radioactiveOf(f.z);
        out.perioda = periodOf(f.z);
    }
    if (kind === 'jezero') {
        out.rozloha1000 = above(f.area, 1000, 100);
        out.vyska500 = above(f.elev, 500, 30);
    }
    const ids = moreIdsOf(kind);
    return Object.fromEntries(Object.entries(out).filter(([id, value]) => ids.includes(id) && value !== undefined && value !== null));
};
