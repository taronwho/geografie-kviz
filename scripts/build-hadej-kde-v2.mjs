// Hádej, kde jsem: doplní do hotových dat (data/hadej-kde.json) pole pro pravidla od 22. 12. 2026 a pro pohlednici ve výsledku
// (in, pa, ci, z, yz, popis v scripts/lib/hadej-kde-v2.mjs). Místa, úrovně a čísla do nápověd zůstanou, takže hádanky dne
// do 21. 12. 2026 se nezmění. Údaje z Wikidat jdou přes veřejné SPARQL dotazy a ukládají se do BUILD_CACHE.
// Spuštění: WIKIDATA_USER_AGENT=quiz-data-builder/1.0 BUILD_CACHE=.cache/hadej node scripts/build-hadej-kde-v2.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { extendKde } from './lib/hadej-kde-v2.mjs';

const file = new URL('../data/hadej-kde.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));
const before = readFileSync(file).length;
const { items, report } = await extendKde(raw.items);
const text = JSON.stringify({ ...raw, items });
writeFileSync(file, text);
console.log(report);
console.log(`data/hadej-kde.json: ${before} → ${Buffer.byteLength(text)} bajtů`);
