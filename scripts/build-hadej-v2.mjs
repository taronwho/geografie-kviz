// Hádej, co jsem: doplní do hotových dat (data/hadej-co.json) odpovědi na otázky od 22. 12. 2026 (hadej-co.js GENERAL2
// a KINDS[druh].qs2). Věci, jejich úrovně a dřívější odpovědi zůstanou, takže hádanky dne do 21. 12. 2026 se nezmění.
// Údaje z Wikidat (místo a rok úmrtí, část státu) jdou přes veřejné SPARQL dotazy a ukládají se do BUILD_CACHE.
// Spuštění: WIKIDATA_USER_AGENT="…" BUILD_CACHE=.cache/hadej node scripts/build-hadej-v2.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extendCo } from './lib/hadej-co-v2.mjs';

const require = createRequire(import.meta.url);
const Co = require('../hadej-co.js');
const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}.json`, import.meta.url), 'utf8'));
const TOPICS = ['zemepis', 'architektura', 'historie', 'film', 'hudba', 'literatura', 'fyzika', 'chemie', 'sport', 'umeni', 'technika', 'biologie', 'jidlo'];
const topics = Object.fromEntries(TOPICS.map(topic => [topic, read(topic)]));
const countries = read('countries').countries;
const file = new URL('../data/hadej-co.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));
// Vždy z odpovědí do 21. 12. 2026: nové sloupce se počítají znovu, staré zůstanou beze změny
const base = {
    ...raw,
    qs: Object.fromEntries(Object.entries(raw.qs).map(([kind, ids]) => [kind, ids.filter(id => Co.GENERAL.includes(id) || Co.KINDS[kind].qs.includes(id))])),
    items: raw.items.map(([q, n, kind, tier, list, ...rest]) => [q, n, kind, tier, list.filter((_, i) => Co.GENERAL.includes(raw.qs[kind][i]) || Co.KINDS[kind].qs.includes(raw.qs[kind][i])), ...rest])
};
const { result, missing } = await extendCo({ raw: base, topics, countries });
writeFileSync(file, JSON.stringify(result));
const filled = {};
for (const [, , kind, , list] of result.items) {
    result.qs[kind].forEach((id, i) => {
        if (Co.GENERAL.includes(id) || Co.KINDS[kind].qs.includes(id)) return;
        const key = `${kind}.${id}`;
        filled[key] = filled[key] || [0, 0];
        filled[key][0] += list[i] === null ? 0 : 1;
        filled[key][1] += 1;
    });
}
console.log('Bez zdrojové položky:', missing);
console.log('Vyplněné nové otázky (máme/celkem):', Object.fromEntries(Object.entries(filled).map(([key, [have, all]]) => [key, `${have}/${all}`])));
