// Hádej, co jsem: doplní fotku (hlavní obrázek z Wikidat, P18) k věcem v data/hadej-co.json, které ji z dat témat nemají
// (filmy, seriály a knihy ji v datech témat nemají vůbec). Fotka se ukáže připíchnutá nahoře na kartě výsledku (spis). Bere se
// jen obrázek, který ukazuje samotnou věc nebo osobu:
// - skutečná fotka nebo malba (quiz-core.js isRealPhoto: ne mapa, vlajka, znak, logo ani kresba SVG), u osobností i portrét PNG,
// - bez slov názvu souboru, která u okruhu znamenají něco jiného (hrob, pamětní deska, rodný dům, socha, mince, model, interiér,
//   výhled z vrcholu, kostra, poštovní známka a podobně, quiz-core.js OFF_SUBJECT),
// - filmy, animované filmy, seriály a knihy jen ručně prohlédnuté (scripts/hadej-co-fotky.json, dila): jejich P18 často ukazuje
//   premiéru, kino, místo natáčení, kostým nebo herce, a ne samotné dílo,
// - bez ručně vyřazených věcí ostatních okruhů (tamtéž, skip).
// Věci, které fotku mají, ani odpovědi se nemění. Spuštění:
// WIKIDATA_USER_AGENT="quiz-data-builder/1.0" BUILD_CACHE=.cache/hadej node scripts/hadej-co-fotky.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { sparql, values, cached, inBatches, id, PHOTO_REPLACEMENTS } from './lib/wikidata.mjs';

const require = createRequire(import.meta.url);
const core = require('../quiz-core.js');
const Co = require('../hadej-co.js');
const file = new URL('../data/hadej-co.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));

// Slova názvu souboru, která u okruhu znamenají jiný předmět než věc samotnou
const OFF = core.OFF_SUBJECT;
const NATURE = [...OFF.depiction, 'location', 'topo', 'topographic', 'drainage basin'];
const WORDS = {
    osobnost: [...OFF.memorial, 'statue', 'socha', 'statua', 'denkmal', 'monument', 'pomnik', 'bust', 'busta', 'mural', 'house', 'dum', 'haus',
        'museum', 'muzeum', 'street', 'ulice', 'strasse', 'school', 'skola', 'coin', 'banknote', 'medal', 'signature', 'podpis', 'calligraphy'],
    zvire: ['stamp', 'briefmarke', 'znamka', 'coin', 'banknote', 'logo', 'skull', 'skeleton', 'lebka', 'kostra', 'distribution', 'range', 'rozsireni'],
    zeme: [...OFF.depiction, 'location'],
    priroda: [...NATURE, ...OFF.summit],
    stavba: OFF_SUBJECT_BUILDINGS_WORDS(),
    dilo: ['map', 'mapa', 'karte', 'carte', 'stamp', 'briefmarke', 'znamka', 'statue', 'socha', 'museum', 'house', 'grave', 'hrob', 'plaque'],
    jidlo: ['logo', 'label', 'etiketa', 'bottle cap', 'advert', 'advertisement', 'reklama', 'factory', 'továrna', 'tovarna', 'brewery', 'pivovar', 'distillery']
};
function OFF_SUBJECT_BUILDINGS_WORDS() { return core.OFF_SUBJECT_BUILDINGS.words(); }
// Ručně prohlédnuté (scripts/hadej-co-fotky.json): díla jen se schváleným souborem, u ostatních vyřazené věci
const REVIEWED = JSON.parse(readFileSync(new URL('./hadej-co-fotky.json', import.meta.url), 'utf8'));
const WORKS = new Set(['film', 'animak', 'serial', 'kniha']);
const SKIP = new Set(Object.keys(REVIEWED.skip));

const md5Prefix = (name) => createHash('md5').update(name.replace(/ /g, '_')).digest('hex').slice(0, 2);
const own = (row) => core.photoWords(row[1]);
// Jak soubor posoudit: portrét osobnosti bývá i PNG, tuleň je anglicky seal (jinak slovo pečeti mezi znaky a erby)
const photoName = (group, name) => (group === 'osobnost' ? name.replace(/\.png$/i, '.jpg') : group === 'zvire' ? name.replace(/\bseals?\b/gi, 'tulen') : name);
const fits = (row, name) => {
    // Vyřazený soubor (licence, chráněná postava) se do dat nevrátí
    if (Object.hasOwn(PHOTO_REPLACEMENTS, name)) return false;
    if (WORKS.has(row[2])) return Boolean(REVIEWED.dila[row[0]]) && REVIEWED.dila[row[0]][1] === name;
    const group = Co.KINDS[row[2]].group;
    if (!core.isRealPhoto(photoName(group, name)) || SKIP.has(row[0])) return false;
    const words = core.photoWords(name);
    const mine = new Set(own(row));
    return !(WORDS[group] || []).map(core.photoWords).some(phrase => phrase.length && !phrase.some(word => mine.has(word))
        && words.some((word, i) => phrase.every((part, j) => words[i + j] === part)));
};

const missing = raw.items.filter(row => !(Array.isArray(row[5]) && row[5].length === 2));
const rows = await cached('hadej-co-fotky', async () => {
    const found = [];
    await inBatches(missing.map(row => row[0]), 150, (batch) => `SELECT ?item ?img WHERE { VALUES ?item { ${values(batch)} } ?item wdt:P18 ?img }`,
        (row) => found.push([id(row.item.value), decodeURIComponent(row.img.value.split('/Special:FilePath/').pop())]), sparql);
    return found;
});
const images = new Map();
for (const [q, name] of rows) images.set(q, [...(images.get(q) || []), name]);
const byQ = new Map(raw.items.map(row => [row[0], row]));
const added = {};
const report = [];
for (const [q, names] of images) {
    const row = byQ.get(q);
    if (!row || (Array.isArray(row[5]) && row[5].length === 2)) continue;
    // Víc hlavních obrázků: první, který se hodí (pořadí ze SPARQL není dané, proto podle názvu)
    const name = names.slice().sort().find(candidate => fits(row, candidate));
    report.push(`${row[0]}\t${row[2]}\t${row[1]}\t${name || '-'}\t${names.join(' | ')}`);
    if (!name) continue;
    row[5] = [name, md5Prefix(name)];
    added[row[2]] = (added[row[2]] || 0) + 1;
}
// HADEJ_FOTKY_DRY=1: jen přehled (HADEJ_FOTKY_REPORT = soubor s řádky Q, druh, název, vybraný soubor, všechny soubory)
if (!process.env.HADEJ_FOTKY_DRY) writeFileSync(file, JSON.stringify(raw));
if (process.env.HADEJ_FOTKY_REPORT) writeFileSync(process.env.HADEJ_FOTKY_REPORT, report.join('\n'));
console.log(`Bez fotky bylo ${missing.length} věcí, P18 má ${images.size}, doplněno ${Object.values(added).reduce((a, b) => a + b, 0)}:`, added);
