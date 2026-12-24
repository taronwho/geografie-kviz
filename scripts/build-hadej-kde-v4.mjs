// Hádej, kde jsem: doplní do hotových dat (data/hadej-kde.json) jiná jména míst (jmena), opravené údaje (opravy) a místa navíc jen
// pro tipování (navic) z ručně ověřeného seznamu scripts/lib/hadej-kde-v4-data.json. Položky items zůstanou beze změny: vybírá se
// podle nich hádanka dne a přehrávají se starší hry. Opravy a místa navíc platí od hádanky 26. 12. 2026 (hadej-kde-opravy.js).
// Spuštění po build-hadej-kde-v3.mjs: node scripts/build-hadej-kde-v4.mjs. Popis: docs/sovicka/111-hadej-kde-revize.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { applyKdeV4 } from './lib/hadej-kde-v4.mjs';

const file = new URL('../data/hadej-kde.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));
const before = readFileSync(file).length;
const source = JSON.parse(readFileSync(new URL('./lib/hadej-kde-v4-data.json', import.meta.url), 'utf8'));
const { data, report } = applyKdeV4(raw, source);
const text = JSON.stringify(data);
writeFileSync(file, text);
console.log(report.join('\n'));
console.log(`data/hadej-kde.json: ${before} → ${Buffer.byteLength(text)} bajtů`);
