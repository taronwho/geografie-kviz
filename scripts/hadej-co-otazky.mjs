// Hádej, co jsem: doplní do hotových dat (data/hadej-co.json) odpovědi na další otázky od 22. 12. 2026, které jdou spočítat jen
// z dat témat a z odpovědí věci (scripts/lib/hadej-co-dalsi.mjs, bez Wikidat a sítě). Sloupce těchto otázek spočítá znovu (nové
// přidá na konec pořadí otázek druhu), ostatní odpovědi, věci, úrovně ani další názvy (alt) nemění, takže hádanky dne zůstanou
// stejné. Celé sestavení (scripts/build-hadej-v2.mjs) počítá tytéž odpovědi. Spuštění: node scripts/hadej-co-otazky.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { sourceFinder } from './lib/hadej-co-v2.mjs';
import { answersMore, moreContext, moreIdsOf } from './lib/hadej-co-dalsi.mjs';

const require = createRequire(import.meta.url);
const Co = require('../hadej-co.js');
const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}.json`, import.meta.url), 'utf8'));
const TOPICS = ['zemepis', 'architektura', 'historie', 'film', 'hudba', 'literatura', 'fyzika', 'chemie', 'sport', 'umeni', 'technika', 'biologie', 'jidlo'];
const topics = Object.fromEntries(TOPICS.map(topic => [topic, read(topic)]));
const countries = read('countries').countries;
const file = new URL('../data/hadej-co.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));

// Pořadí otázek druhu: dosavadní (bez otázek, které už k druhu nepatří) a za nimi otázky druhu (qs2), které v datech ještě nejsou.
// Otázka, která v datech chybí a tento skript ji nespočítá, potřebuje celé sestavení s Wikidaty.
const order = {};
for (const [kind, def] of Object.entries(Co.KINDS)) {
    const own = new Set([...Co.GENERAL_ALL, ...def.qs, ...def.qs2]);
    const old = raw.qs[kind].filter(id => own.has(id));
    const added = [...Co.GENERAL2, ...def.qs2].filter(id => !old.includes(id));
    const unknown = added.filter(id => !moreIdsOf(kind).includes(id));
    if (unknown.length) throw new Error(`${kind}: otázky ${unknown.join(', ')} spočítá jen scripts/build-hadej-v2.mjs`);
    order[kind] = [...old, ...added];
}
const countryByName = new Map(Object.entries(countries).map(([q, country]) => [country.name, q]));
const find = sourceFinder(topics, countryByName);
const ctx = moreContext({ raw, topics });
const filled = {};
const items = raw.items.map(([q, n, kind, tier, list, ...rest]) => {
    const a = {};
    raw.qs[kind].forEach((id, i) => { if (list[i] !== null && list[i] !== undefined) a[id] = list[i]; });
    const more = answersMore({ q, n, kind, a }, find({ q, kind }), ctx);
    const ids = moreIdsOf(kind);
    const values = order[kind].map((id) => {
        const i = raw.qs[kind].indexOf(id);
        if (!ids.includes(id)) return i >= 0 && i < list.length && list[i] !== undefined ? list[i] : null;
        const key = `${kind}.${id}`;
        filled[key] = filled[key] || [0, 0];
        filled[key][1] += 1;
        if (!(id in more)) return null;
        filled[key][0] += 1;
        return more[id];
    });
    return [q, n, kind, tier, values, ...rest];
});
writeFileSync(file, JSON.stringify({ ...raw, qs: order, items }));
console.log('Další otázky (máme/celkem):', Object.fromEntries(Object.entries(filled).map(([key, [have, all]]) => [key, `${have}/${all}`])));
