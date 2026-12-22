const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// SQL testy bloků nesmí čekat jednu pevnou verzi schématu: každé další schéma by je shodilo
// (21. 12. 2026 tak spadl test Čistého dne po schématu 93). Povolené je ">= číslo bloku",
// nebo porovnání s REQUIRED_SCHEMA z app.js.
test('SQL testy nekontrolují pevnou verzi schématu', () => {
    const dir = __dirname;
    const fixed = /schema_version\(\)'\)\s*,\s*'?\d+'?\s*\)/;
    const bad = [];
    for (const name of fs.readdirSync(dir).filter(f => /^sql-.*\.test\.js$/.test(f))) {
        fs.readFileSync(path.join(dir, name), 'utf8').split('\n').forEach((line, i) => {
            if (/assert\.(strict)?[eE]qual/.test(line) && fixed.test(line)) bad.push(`${name}:${i + 1}`);
        });
    }
    assert.deepEqual(bad, [], 'místo pevné verze použij assert.ok(Number(q(\'select schema_version()\')) >= <blok>)');
});
