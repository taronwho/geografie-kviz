// Dalších 16 vzácných vajec (docs/SOVICKA.md oddíl 62, docs/OBRAZKY.md oddíl 79, schéma 84): nové tvary a vzory, losování, katalog a obrázky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Nest = require('../nest.js');

const ROOT = path.join(__dirname, '..');
const NEW = ['protahle-kropenate', 'kulate-pruhovane', 'velke-pruhovane', 'protahle-pruhovane', 'kulate-mramorovane', 'velke-mramorovane',
    'protahle-mramorovane', 'ovalne-vlnkovane', 'kulate-puntikate', 'ovalne-klikate', 'ovalne-hvezdickove', 'ovalne-kvetinove', 'ovalne-listkove',
    'ovalne-kosoctverne', 'ovalne-spiralove', 'velke-srdickove'];
const OLD = ['ovalne-kropenate', 'kulate-kropenate', 'velke-kropenate', 'ovalne-pruhovane', 'ovalne-mramorovane'];

test('nové tvary jsou vzácné a ke každému je obrázek se skořápkou, vzorem a maskou scény', () => {
    assert.equal(NEW.length, 16);
    for (const id of NEW) {
        assert.equal(Nest.EGG_SHAPES[id].tier, 'vzacne', id);
        for (const suffix of ['', '-skorapka', '-vzor', '-scena']) assert.ok(fs.existsSync(path.join(ROOT, `icons/hnizdo/vejce-${id}${suffix}.webp`)), `${id}${suffix}`);
        assert.ok(fs.existsSync(path.join(ROOT, `branding/hnizdo/vejce-${id}.png`)), `${id}: zdroj`);
    }
    const rare = Object.keys(Nest.EGG_SHAPES).filter(id => Nest.EGG_SHAPES[id].tier === 'vzacne');
    for (const id of [...OLD, ...NEW]) assert.ok(rare.includes(id), id);
});

test('vzácné vejce se losuje ze všech vzácných tvarů (výběr podle stupně v eggSpec), běžných zůstávají čtyři', () => {
    const byTier = (tier) => Object.keys(Nest.EGG_SHAPES).filter(id => Nest.EGG_SHAPES[id].tier === tier);
    assert.ok(byTier('vzacne').length >= 21);
    assert.deepEqual(byTier('bezne').sort(), ['kulate-hladke', 'ovalne-hladke', 'protahle-hladke', 'velke-hladke']);
    assert.match(fs.readFileSync(path.join(ROOT, 'nest.js'), 'utf8'), /const shapes = Object\.keys\(EGG_SHAPES\)\.filter\(id => EGG_SHAPES\[id\]\.tier === tier && !EGG_SHAPES\[id\]\.vzor\);/);
});

test('popisek vzoru je v nest.js pro každý nový vzor a jméno vejce se skládá z tvaru', () => {
    const src = fs.readFileSync(path.join(ROOT, 'nest.js'), 'utf8');
    const block = /const EGG_PATTERN = \{([\s\S]*?)\};/.exec(src)[1];
    for (const id of NEW) assert.match(block, new RegExp(`\\b${id.split('-')[1]}:`), id);
    assert.match(Nest.eggName({ s: 'ovalne-vlnkovane', c: 'modra' }), /vzácné vejce/i);
});

test('schéma 84: katalog zná všechny nové tvary a aktualizace 83 na 84 jen přidá katalog a verzi', () => {
    const sql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');
    const akt = fs.readFileSync(path.join(ROOT, 'supabase/aktualizace-83-na-84.sql'), 'utf8');
    for (const id of NEW) {
        assert.ok(sql.includes(`"${id}": {"tier": "vzacne"}`), `${id}: schema.sql`);
        assert.ok(akt.includes(`"${id}": {"tier": "vzacne"}`), `${id}: aktualizace`);
    }
    assert.match(akt, /select 84 \$\$/);
    assert.ok(Number(/language sql immutable as \$\$ select (\d+) \$\$;/.exec(sql)[1]) >= 84);
    assert.ok(Number(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1]) >= 84);
});
