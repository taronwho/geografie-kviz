// Sestaví denni-zname.js: ruční seznam známých věcí pro Kvíz dne a Dnešní otázky (od 28. 12. 2026, denni-vyber.js FROM).
// Seznam je v scripts/denni-zname.txt: „# téma“, „## kategorie“ a řádky „1: …“ (zná skoro každý dospělý v Česku) a „2: …“ (zná většina
// lidí, nebo to z popisu a čtyř možností rozumně odvodí). Názvy jsou přesně jako v data/<téma>.json, oddělené znakem |; když jsou v kategorii
// dvě věci stejného názvu, za názvem je [Q-id]. Státní vlajky jsou v seznamu všechny (ALL), i těch států, které jinde mezi známé nepatří.
// „0: …“ jsou samozřejmosti (věci z řádků 1 a 2 téže kategorie, které pozná i malé dítě: nos, banán, mlha z fotky): od denni-vyber.js EASY_FROM se
// na ně Kvíz dne ani Dnešní otázky neptají. „0 jinak: …“ = neptají se na název, ale na jiný údaj (vynálezce, století, řád, značka).
// „+Název“ = věc zná hodně lidí, i když ji data mezi známé neřadí (Othello, Psohlavci).
// Druhý seznam scripts/denni-otazky.txt říká, u kterých věcí se smí ptát na autora, studio nebo sloh a u kterých ne na desetiletí.
// Spuštění: node scripts/build-denni-zname.js [--kontrola] (s --kontrola jen ověří, že je soubor aktuální). Skript skončí chybou, když název
// v datech chybí, věc není mezi známými (k: 1, u „+“ naopak), nebo je v seznamu dvakrát (i ve dvou tématech, kromě Vlajek).
// POZOR: jakákoli změna seznamu přeskládá naplánované dny. Změnu proto dělej s novým datem (docs/sovicka/127-kviz-dne-zname-veci.md).
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(__dirname, 'denni-zname.txt');
const ASKING = path.join(__dirname, 'denni-otazky.txt');
const TARGET = path.join(ROOT, 'denni-zname.js');
// Kategorie, ze kterých jsou v seznamu všechny věci bez ohledu na známost (k)
const ALL = new Set(['vlajky:vlajka']);
// Méně věcí v tématu by se začalo opakovat už po pár měsících
const MIN = 100;

const problems = [];
const lists = {}; // téma → { 1: [Q-id], 2: [Q-id] }
const where = new Map(); // Q-id → místo v seznamu
const easy = {}; // téma → [Q-id] z řádků „0:“
const onlyKinds = {}; // téma → [Q-id] z řádků „0 jinak:“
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
    const simple = /^0( jinak)?:\s*(.*)$/.exec(line);
    if (simple) {
        const target = simple[1] ? onlyKinds : easy;
        for (const name of simple[2].split('|').map(entry => entry.trim()).filter(Boolean)) {
            const listed = new Set([...lists[topic][1], ...lists[topic][2]]);
            const found = items.filter(item => item.c === category && item.n === name && listed.has(item.q));
            const done = [...(easy[topic] || []), ...(onlyKinds[topic] || [])];
            if (found.length !== 1 || done.includes(found[0].q)) problems.push(`${topic}:${category} ${name}: v řádku 0 má být věc z řádku 1 nebo 2 téže kategorie, a jen jednou`);
            else (target[topic] = target[topic] || []).push(found[0].q);
        }
        continue;
    }
    const match = /^([12]):\s*(.*)$/.exec(line);
    if (!match) { problems.push(`nečitelný řádek: ${line.slice(0, 60)}`); continue; }
    for (const entry of match[2].split('|').map(name => name.trim()).filter(Boolean)) {
        const extra = entry.startsWith('+');
        const exact = /^\+?(.*) \[(Q\d+)\]$/.exec(entry);
        const name = exact ? exact[1] : entry.slice(extra ? 1 : 0);
        const place = `${topic}:${category} ${name}`;
        const found = items.filter(item => item.c === category && item.n === name && ((item.k === 1) !== extra || ALL.has(`${topic}:${category}`)) && !item.nq && (!exact || item.q === exact[2]));
        if (found.length !== 1) { problems.push(`${place}: v datech mezi známými ${found.length}krát`); continue; }
        const { q } = found[0];
        // Ve Vlajkách je otázka na obrázek (znak Prahy), proto tam smí být i věc z jiného tématu
        const key = topic === 'vlajky' ? `vlajky:${q}` : q;
        if (where.has(key)) { problems.push(`${place}: položka už je v ${where.get(key)}`); continue; }
        where.set(key, place);
        lists[topic][match[1]].push(q);
    }
}
for (const key of ALL) {
    const [id, all] = key.split(':');
    JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${id}.json`), 'utf8')).items.filter(item => item.c === all && !item.nq && !where.has(id === 'vlajky' ? `${id}:${item.q}` : item.q))
        .forEach(item => problems.push(`${id}:${all} ${item.n}: chybí, tahle kategorie je v seznamu celá`));
}
const topics = Object.keys(lists);
for (const id of topics) if (lists[id][1].length + lists[id][2].length < MIN) problems.push(`${id}: jen ${lists[id][1].length + lists[id][2].length} položek`);
// Druhy otázek: druh → [Q-id], „bez desetiletí“ zvlášť
const kinds = {};
const noDecade = [];
topic = '';
for (const raw of fs.readFileSync(ASKING, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('# ')) {
        topic = line.slice(2).trim();
        const listed = new Set(lists[topic] ? [...lists[topic][1], ...lists[topic][2]] : []);
        items = lists[topic] ? JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items.filter(item => listed.has(item.q)) : [];
        continue;
    }
    const match = /^([a-z]+|bez desetiletí):\s*(.*)$/.exec(line);
    if (!match) { problems.push(`denni-otazky.txt, nečitelný řádek: ${line.slice(0, 60)}`); continue; }
    const target = match[1] === 'bez desetiletí' ? noDecade : (kinds[match[1]] = kinds[match[1]] || []);
    for (const entry of match[2].split('|').map(name => name.trim()).filter(Boolean)) {
        const exact = /^(.*) \[(Q\d+)\]$/.exec(entry);
        const found = items.filter(item => item.n === (exact ? exact[1] : entry) && (!exact || item.q === exact[2]));
        if (found.length !== 1) problems.push(`denni-otazky.txt ${topic} ${match[1]} ${entry}: v seznamu známých ${found.length}krát`);
        else if (target.includes(found[0].q)) problems.push(`denni-otazky.txt ${topic} ${match[1]} ${entry}: dvakrát`);
        else target.push(found[0].q);
    }
}
if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
const listOf = (lists) => Object.keys(lists).map((id, i, all) => `        ${id}: '${lists[id].map(q => q.slice(1)).join(' ')}'${i < all.length - 1 ? ',' : ''}`);
const lines = [
    '// Známé věci pro Kvíz dne a Dnešní otázky od 28. 12. 2026 (KNOWN: téma → úroveň 1 a 2 → Q-id, denni-vyber.js).',
    '// Soubor generuje scripts/build-denni-zname.js ze seznamu scripts/denni-zname.txt, ručně NEUPRAVOVAT. Popis: docs/sovicka/127-kviz-dne-zname-veci.md.',
    '(function (root, factory) {', '    const api = factory();', "    if (typeof module === 'object' && module.exports) module.exports = api;",
    '    else root.MudrlantDenniZname = api;', "})(typeof self !== 'undefined' ? self : this, () => {", "    'use strict';",
    '    // Čísla z Q-id bez písmene Q: úroveň 1 | úroveň 2', '    const LISTS = {',
    ...topics.map((id, i) => `        ${id}: '${[1, 2].map(level => lists[id][level].map(q => q.slice(1)).join(' ')).join('|')}'${i < topics.length - 1 ? ',' : ''}`), '    };',
    "    const setOf = (text) => new Set(text ? text.split(' ').map(number => `Q${number}`) : []);",
    '    // Druhy otázek jen u věcí, kde je odpověď obecně známá (scripts/denni-otazky.txt), a věci, u kterých se neptá na desetiletí', '    const KINDS = {',
    ...Object.keys(kinds).map((kind, i, all) => `        ${kind}: '${kinds[kind].map(q => q.slice(1)).join(' ')}'${i < all.length - 1 ? ',' : ''}`), '    };',
    '    // Samozřejmosti, na které se od EASY_FROM (denni-vyber.js) neptá, a věci, u kterých se neptá na název, ale na jiný údaj', '    const EASY = {', ...listOf(easy), '    };',
    '    const ONLY_KINDS = {', ...listOf(onlyKinds), '    };',
    `    const NO_DECADE = '${noDecade.map(q => q.slice(1)).join(' ')}';`,
    '    return {',
    "        KNOWN: Object.fromEntries(Object.entries(LISTS).map(([id, text]) => { const [easy, rest] = text.split('|'); return [id, { 1: setOf(easy), 2: setOf(rest) }]; })),",
    '        KINDS: Object.fromEntries(Object.entries(KINDS).map(([kind, text]) => [kind, setOf(text)])), NO_DECADE: setOf(NO_DECADE),',
    '        EASY: Object.fromEntries(Object.entries(EASY).map(([id, text]) => [id, setOf(text)])), ONLY_KINDS: Object.fromEntries(Object.entries(ONLY_KINDS).map(([id, text]) => [id, setOf(text)]))',
    '    };',
    '});', ''
];
if (process.argv.includes('--kontrola')) {
    if (!fs.existsSync(TARGET) || fs.readFileSync(TARGET, 'utf8') !== lines.join('\n')) { console.error('denni-zname.js neodpovídá seznamu, spusť skript bez --kontrola'); process.exit(1); }
} else fs.writeFileSync(TARGET, lines.join('\n'));
console.log(`denni-zname.js: ${where.size} položek, ${topics.map(id => `${id} ${lists[id][1].length}+${lists[id][2].length}`).join(', ')}, samozřejmostí ${Object.values(easy).flat().length}, jen jinak ${Object.values(onlyKinds).flat().length}`);
