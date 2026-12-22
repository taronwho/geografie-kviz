// Hádej, kde jsem: doplní do hotových dat (data/hadej-kde.json) pole pro nápovědy od hádanky 23. 12. 2026 (bb, hl, rg, mo, ja,
// eu, so, nb, sx, popis a důvod v scripts/lib/hadej-kde-v3.mjs). Zdroje jsou soubory v data/ (data/hadej-co.json a
// data/mapa-tvary.json) a jen hranice států z Wikidat (P47, s BUILD_CACHE uložené v mezipaměti). Místa, úrovně a čísla starých
// nápověd zůstanou, takže hádanky dne do 22. 12. 2026 se nezmění.
// Spuštění: WIKIDATA_USER_AGENT=quiz-data-builder/1.0 BUILD_CACHE=.cache/hadej node scripts/build-hadej-kde-v3.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { extendKdeV3, BORDERS_QUERY } from './lib/hadej-kde-v3.mjs';
import { sparql, cached, id } from './lib/wikidata.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const file = new URL('../data/hadej-kde.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));
const before = readFileSync(file).length;
const states = raw.items.filter(item => item.k === 'stat').map(item => item.q).sort();
const borders = await cached('hadej-kde-hranice', async () => (await sparql(BORDERS_QUERY(states))).map(row => ({ a: id(row.a.value), b: id(row.b.value) })));
const { items, report } = extendKdeV3(raw.items, { co: read('hadej-co.json'), shapes: read('mapa-tvary.json').shapes, borders });
const text = JSON.stringify({ ...raw, items });
writeFileSync(file, text);
console.log('Hádej, kde jsem: pole nápověd od 23. 12. 2026', report);
console.log(`data/hadej-kde.json: ${before} → ${Buffer.byteLength(text)} bajtů`);
