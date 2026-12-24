// Hádej, co jsem: opravy odpovědí v datech (revize 24. 12. 2026). Po novém sestavení dat se opravy nesmí ztratit.
// Popis: docs/sovicka/112-hadej-co-revize.md, skript scripts/hadej-co-opravy.mjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Co = require('../hadej-co.js');

const read = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'));
const data = Co.prepare(read('data/hadej-co.json'));
const byId = new Map(data.items.map(item => [item.q, item]));
const byName = (name) => data.items.find(item => item.n === name);
const nature = read('scripts/hadej-co-priroda.json');
const fixes = read('scripts/hadej-co-opravy.json');

test('opravené odpovědi jsou v datech (když padá: node scripts/hadej-co-opravy.mjs a node scripts/hadej-co-jmena.mjs)', () => {
    for (const [q, [name, fields]] of Object.entries(fixes)) {
        const item = byId.get(q);
        assert.equal(item && item.n, name, q);
        for (const [id, value] of Object.entries(fields)) assert.equal(item.a[id], value, `${name}: ${id}`);
    }
    const palace = byName('Westminsterský palác');
    assert.deepEqual([palace.a.stoletiDila, palace.a.sloh, palace.a.pred1500], [19, 'novogotika', 0]);
    // Celá Indonésie leží v Asii, i ostrovy a hory
    for (const name of ['Sulawesi', 'Lombok', 'Borobudur', 'Flores']) assert.equal(byName(name).a.kontinent, 'AS', name);
});

test('Žiješ volně v české přírodě?: odpověď podle záznamů GBIF, ano jen s doloženým výskytem', () => {
    assert.match(nature.zdroj, /GBIF/);
    const rows = Object.entries(nature.polozky);
    assert.ok(rows.length > 300, `druhů ${rows.length}`);
    for (const [q, [name, latin, records, value]] of rows) {
        const item = byId.get(q);
        assert.equal(item && item.n, name, q);
        assert.equal(item.a.priroda, value, `${name} (${latin})`);
        assert.ok([0, 1, '-'].includes(value), name);
        if (value === 1) assert.ok(records >= (item.kind === 'ptak' ? 50 : 3), `${name}: jen ${records} záznamů v Česku`);
    }
    for (const name of ['Drozd kvíčala', 'Medvěd hnědý', 'Rys ostrovid', 'Volavka popelavá']) assert.equal(byName(name).a.priroda, 1, name);
    // Zimní host a zvíře jen z dovozu: nedá se jednoznačně říct, cizí zvířata ne
    assert.equal(byName('Káně rousná').a.priroda, '-');
    for (const name of ['Lev', 'Tučňák císařský', 'Lední medvěd']) if (byName(name)) assert.equal(byName(name).a.priroda, 0, name);
});
