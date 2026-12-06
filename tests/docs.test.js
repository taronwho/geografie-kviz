// Dokumentace po oddílech (tests/docs-read.js): rejstříky docs/SOVICKA.md a docs/OBRAZKY.md odkazují na každý díl
// v docs/sovicka/ a docs/obrazky/, každý odkaz vede na existující díl a díl začíná nadpisem (číslo oddílu jako v názvu souboru)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DIRS, partsOf, readDoc } = require('./docs-read.js');

const DOCS = path.join(__dirname, '..', 'docs');

for (const [name, dir] of Object.entries(DIRS)) {
    test(`${name}.md: rejstřík a díly v docs/${dir}/`, () => {
        const index = fs.readFileSync(path.join(DOCS, `${name}.md`), 'utf8');
        const links = [...index.matchAll(/\]\(([^)]+\.md)\)/g)].map(match => match[1]);
        const parts = partsOf(name).map(file => `${dir}/${path.basename(file)}`);
        assert.ok(parts.length > 10, 'díly existují');
        for (const link of links) assert.ok(fs.existsSync(path.join(DOCS, link)), `odkaz ${link} vede na díl`);
        for (const part of parts) assert.ok(links.includes(part), `rejstřík odkazuje na ${part}`);
        for (const file of partsOf(name)) {
            const base = path.basename(file);
            const first = fs.readFileSync(file, 'utf8').split('\n')[0];
            if (base.startsWith('00-')) assert.match(first, /^# /, `${base}: úvod začíná nadpisem dokumentu`);
            else if (/^\d+-/.test(base)) assert.match(first, new RegExp(`^## ${parseInt(base, 10)}\\. `), `${base}: začíná oddílem ${parseInt(base, 10)}`);
            else assert.match(first, /^## /, `${base}: začíná oddílem`);
        }
        assert.ok(readDoc(name).length > index.length * 10, 'spojený text všech dílů');
    });
}
