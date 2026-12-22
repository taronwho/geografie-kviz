// Hádej, kde jsem: doplní do hotových dat (data/hadej-kde.json) pole pro nápovědy od hádanky 23. 12. 2026 (bb, hl, rg, mo, ja,
// eu, so, popis a důvod v scripts/lib/hadej-kde-v3.mjs). Zdroje jsou jen soubory v data/ (data/hadej-co.json a data/mapa-tvary.json),
// nic se nestahuje. Místa, úrovně a čísla starých nápověd zůstanou, takže hádanky dne do 22. 12. 2026 se nezmění.
// Spuštění: node scripts/build-hadej-kde-v3.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { extendKdeV3 } from './lib/hadej-kde-v3.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const file = new URL('../data/hadej-kde.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));
const before = readFileSync(file).length;
const { items, report } = extendKdeV3(raw.items, { co: read('hadej-co.json'), shapes: read('mapa-tvary.json').shapes });
const text = JSON.stringify({ ...raw, items });
writeFileSync(file, text);
console.log('Hádej, kde jsem: pole nápověd od 23. 12. 2026', report);
console.log(`data/hadej-kde.json: ${before} → ${Buffer.byteLength(text)} bajtů`);
