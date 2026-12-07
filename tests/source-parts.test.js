// Části rozdělených souborů (tests/source-read.js PARTS) musí být všude, kde je hlavní soubor: v index.html se načtou před ním
// (hlavní soubor je hned při načtení skládá), v sw.js (APP_SHELL, offline), v nasazení (.github/workflows/pages.yml) a v
// tailwind.config.js (třídy v nich se musí najít, jinak by v styles.css chyběly).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PARTS } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('části rozdělených souborů: v index.html před hlavním souborem, v sw.js, v nasazení a v tailwind.config.js', () => {
    const html = read('index.html');
    const sw = read('sw.js');
    const pages = read('.github/workflows/pages.yml');
    const tailwind = read('tailwind.config.js');
    const tag = (file) => html.indexOf(`<script src="${file}" defer></script>`);
    for (const [main, parts] of Object.entries(PARTS)) {
        assert.ok(tag(main) > 0, `${main} v index.html`);
        for (const part of parts.filter(file => file !== main)) {
            assert.ok(fs.existsSync(path.join(ROOT, part)), part);
            assert.ok(tag(part) > 0 && tag(part) < tag(main), `${part} se v index.html načte před ${main}`);
            assert.ok(sw.includes(`'${part}'`), `${part} v sw.js`);
            assert.match(pages, new RegExp(`cp [^\\n]* ${part.replace(/\./g, '\\.')}[ \\n]`), `${part} v nasazení`);
            if (tailwind.includes(`'./${main}'`)) assert.ok(tailwind.includes(`'./${part}'`), `${part} v tailwind.config.js`);
        }
    }
});
