// Karetní duel (docs/sovicka/85-karetni-duel.md, oddíl 85.20 a 85.27): seznam okruhů otázek, které se smí nabídnout v tahu.
// Okruh = kategorie tématu (topics/<téma>.js categories, položky data/<téma>.json s c = klíč kategorie). Nabízí se jen okruh
// s aspoň OKRUH_MIN známými položkami (k: 1, bez x, obtížnost Základní), ať otázka hru nezdržuje. Výsledek je v duel-okruhy.js
// (engine ho čte bez načítání dat témat). Test tests/duel-okruhy.test.js hlídá, že soubor odpovídá datům.
// Spuštění: node scripts/duel-okruhy.js (zapíše duel-okruhy.js; s --check jen ověří, že je aktuální)
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const Nest = require('../nest.js');
const K = require('../duel-katalog.js');

// Okruhy všech témat: [téma, klíč kategorie, název, počet známých položek], v pořadí témat a kategorií
const countOkruhy = () => {
    const out = [];
    for (const topicId of Nest.TOPIC_IDS) {
        const topic = require(path.join(ROOT, 'topics', `${topicId}.js`));
        const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topicId}.json`), 'utf8'));
        for (const cat of topic.categories || []) {
            const known = data.items.filter(item => item.c === cat.key && item.k === 1 && !item.x).length;
            out.push([topicId, cat.key, cat.label, known]);
        }
    }
    return out;
};
const eligible = () => countOkruhy().filter(row => row[3] >= K.RULES.OKRUH_MIN);

const q = (text) => `'${String(text).replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'`;
const render = (rows) => `// Karetní duel: okruhy otázek, které se smí nabídnout v tahu (aspoň ${K.RULES.OKRUH_MIN} známých položek, oddíl 85.20).
// Vygenerováno: node scripts/duel-okruhy.js (ručně neupravovat). Řádek = [téma, klíč kategorie, název, známých položek].
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelOkruhy = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const OKRUHY = [
${rows.map(([t, k, n, known]) => `        [${q(t)}, ${q(k)}, ${q(n)}, ${known}],`).join('\n')}
    ];
    return { OKRUHY };
});
`;

if (require.main === module) {
    const file = path.join(ROOT, 'duel-okruhy.js');
    const text = render(eligible());
    if (process.argv.includes('--check')) {
        const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
        if (now !== text) { console.error('duel-okruhy.js není aktuální: node scripts/duel-okruhy.js'); process.exit(1); }
        console.log('duel-okruhy.js je aktuální');
    } else {
        fs.writeFileSync(file, text);
        console.log(`duel-okruhy.js: ${eligible().length} okruhů z ${countOkruhy().length}`);
    }
}

module.exports = { countOkruhy, eligible, render };
