// Sestaví denni-zname.js: ruční seznam známých věcí pro Kvíz dne a Dnešní otázky (od 28. 12. 2026, denni-vyber.js FROM).
// Seznam je v scripts/denni-zname.txt: „# téma“, „## kategorie“ a řádky „1: …“ (zná skoro každý dospělý v Česku) a „2: …“ (zná většina
// lidí, nebo to z popisu a čtyř možností rozumně odvodí). Názvy jsou přesně jako v data/<téma>.json, oddělené znakem |; když jsou v kategorii
// dvě věci stejného názvu, za názvem je [Q-id].
// Spuštění: node scripts/build-denni-zname.js [--kontrola] (s --kontrola jen ověří, že je soubor aktuální). Skript skončí chybou, když název
// v datech chybí, věc není mezi známými (k: 1), nebo je v seznamu dvakrát (i ve dvou tématech, kromě Vlajek).
// POZOR: jakákoli změna seznamu přeskládá naplánované dny. Změnu proto dělej s novým datem (docs/sovicka/127-kviz-dne-zname-veci.md).
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(__dirname, 'denni-zname.txt');
const TARGET = path.join(ROOT, 'denni-zname.js');
// Méně věcí v tématu by se začalo opakovat už po pár měsících
const MIN = 100;

const problems = [];
const lists = {}; // téma → { 1: [Q-id], 2: [Q-id] }
const where = new Map(); // Q-id → místo v seznamu
let topic = '';
let category = '';
let items = [];
for (const raw of fs.readFileSync(SOURCE, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('## ')) { category = line.slice(3).trim(); continue; }
    if (line.startsWith('# ')) {
        topic = line.slice(2).trim();
        items = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items;
        lists[topic] = { 1: [], 2: [] };
        continue;
    }
    const match = /^([12]):\s*(.*)$/.exec(line);
    if (!match) { problems.push(`nečitelný řádek: ${line.slice(0, 60)}`); continue; }
    for (const entry of match[2].split('|').map(name => name.trim()).filter(Boolean)) {
        const exact = /^(.*) \[(Q\d+)\]$/.exec(entry);
        const name = exact ? exact[1] : entry;
        const place = `${topic}:${category} ${name}`;
        const found = items.filter(item => item.c === category && item.n === name && item.k === 1 && !item.nq && (!exact || item.q === exact[2]));
        if (found.length !== 1) { problems.push(`${place}: v datech mezi známými ${found.length}krát`); continue; }
        const { q } = found[0];
        // Ve Vlajkách je otázka na obrázek (znak Prahy), proto tam smí být i věc z jiného tématu
        const key = topic === 'vlajky' ? `vlajky:${q}` : q;
        if (where.has(key)) { problems.push(`${place}: položka už je v ${where.get(key)}`); continue; }
        where.set(key, place);
        lists[topic][match[1]].push(q);
    }
}
const topics = Object.keys(lists);
for (const id of topics) if (lists[id][1].length + lists[id][2].length < MIN) problems.push(`${id}: jen ${lists[id][1].length + lists[id][2].length} položek`);
if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
const lines = [
    '// Známé věci pro Kvíz dne a Dnešní otázky od 28. 12. 2026 (KNOWN: téma → úroveň 1 a 2 → Q-id, denni-vyber.js).',
    '// Soubor generuje scripts/build-denni-zname.js ze seznamu scripts/denni-zname.txt, ručně NEUPRAVOVAT. Popis: docs/sovicka/127-kviz-dne-zname-veci.md.',
    '(function (root, factory) {', '    const api = factory();', "    if (typeof module === 'object' && module.exports) module.exports = api;",
    '    else root.MudrlantDenniZname = api;', "})(typeof self !== 'undefined' ? self : this, () => {", "    'use strict';",
    '    // Čísla z Q-id bez písmene Q: úroveň 1 | úroveň 2', '    const LISTS = {',
    ...topics.map((id, i) => `        ${id}: '${[1, 2].map(level => lists[id][level].map(q => q.slice(1)).join(' ')).join('|')}'${i < topics.length - 1 ? ',' : ''}`), '    };',
    "    const setOf = (text) => new Set(text ? text.split(' ').map(number => `Q${number}`) : []);",
    "    return { KNOWN: Object.fromEntries(Object.entries(LISTS).map(([id, text]) => { const [easy, rest] = text.split('|'); return [id, { 1: setOf(easy), 2: setOf(rest) }]; })) };",
    '});', ''
];
if (process.argv.includes('--kontrola')) {
    if (!fs.existsSync(TARGET) || fs.readFileSync(TARGET, 'utf8') !== lines.join('\n')) { console.error('denni-zname.js neodpovídá seznamu, spusť skript bez --kontrola'); process.exit(1); }
} else fs.writeFileSync(TARGET, lines.join('\n'));
console.log(`denni-zname.js: ${where.size} položek, ${topics.map(id => `${id} ${lists[id][1].length}+${lists[id][2].length}`).join(', ')}`);
