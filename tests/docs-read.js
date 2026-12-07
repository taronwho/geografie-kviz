// Dokumentace rozdělená po oddílech: docs/SOVICKA.md a docs/OBRAZKY.md jsou jen rejstříky, text je v docs/sovicka/ a docs/obrazky/
// (jeden soubor na oddíl, název začíná číslem oddílu). readDoc('OBRAZKY') vrátí spojený text všech dílů v pořadí čísel oddílů,
// takže testy hledají v celé dokumentaci jako dřív v jednom souboru.
const fs = require('node:fs');
const path = require('node:path');

const DOCS = path.join(__dirname, '..', 'docs');
const DIRS = { SOVICKA: 'sovicka', OBRAZKY: 'obrazky' };

// Díly v pořadí: číslo na začátku názvu, při shodě název (47-… před 47a-…)
const partsOf = (name) => {
    const dir = DIRS[name];
    if (!dir) throw new Error(`Neznámý dokument ${name}`);
    return fs.readdirSync(path.join(DOCS, dir)).filter(file => file.endsWith('.md'))
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || (a < b ? -1 : a > b ? 1 : 0))
        .map(file => path.join(DOCS, dir, file));
};

const readDoc = (name) => partsOf(name).map(file => fs.readFileSync(file, 'utf8')).join('\n');

module.exports = { DIRS, partsOf, readDoc };
