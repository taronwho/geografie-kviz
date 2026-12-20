// Dalších 12 ozdobných vzácných vajec (docs/SOVICKA.md oddíl 63, docs/OBRAZKY.md oddíl 80, schéma 85): krystalová, mrazivá, perlová a další.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Nest = require('../nest.js');

const ROOT = path.join(__dirname, '..');
const NEW = ['ovalne-krystalove', 'ovalne-mrazive', 'ovalne-perlove', 'ovalne-krajkove', 'ovalne-vitrazove', 'kulate-hvezdne', 'ovalne-pavi', 'velke-mandalove', 'ovalne-girlandove', 'ovalne-vejirove', 'protahle-plamenove', 'kulate-mesicni'];

test('ozdobná vejce jsou vzácná a ke každému je obrázek se skořápkou, vzorem a maskou scény', () => {
    assert.equal(NEW.length, 12);
    for (const id of NEW) {
        assert.equal(Nest.EGG_SHAPES[id].tier, 'vzacne', id);
        for (const suffix of ['', '-skorapka', '-vzor', '-scena']) assert.ok(fs.existsSync(path.join(ROOT, `icons/hnizdo/vejce-${id}${suffix}.webp`)), `${id}${suffix}`);
        assert.ok(fs.existsSync(path.join(ROOT, `branding/hnizdo/vejce-${id}.png`)), `${id}: zdroj`);
    }
});

test('popisek vzoru a tvaru je v nest.js pro každé ozdobné vejce', () => {
    const src = fs.readFileSync(path.join(ROOT, 'nest.js'), 'utf8');
    const pattern = /const EGG_PATTERN = \{([\s\S]*?)\};/.exec(src)[1];
    const look = /const EGG_LOOK = \{([^}]*)\}/.exec(src)[1];
    for (const id of NEW) {
        const [shape, name] = id.split('-');
        assert.match(pattern, new RegExp(`\\b${name}:`), id);
        assert.match(look, new RegExp(`\\b${shape}:`), id);
    }
});

test('schéma 85: katalog zná všechna ozdobná vejce a aktualizace 84 na 85 jen přidá katalog a verzi', () => {
    const sql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');
    const akt = fs.readFileSync(path.join(ROOT, 'supabase/aktualizace-84-na-85.sql'), 'utf8');
    for (const id of NEW) {
        assert.ok(sql.includes(`"${id}": {"tier": "vzacne"}`), `${id}: schema.sql`);
        assert.ok(akt.includes(`"${id}": {"tier": "vzacne"}`), `${id}: aktualizace`);
    }
    assert.match(akt, /select 85 \$\$/);
    // Pozdější schémata verzi zvyšují: stačí aspoň 85
    assert.ok(Number(/schema_version\(\) returns integer\nlanguage sql immutable as \$\$ select (\d+) \$\$;/.exec(sql)[1]) >= 85);
    assert.ok(Number(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1]) >= 85);
});
