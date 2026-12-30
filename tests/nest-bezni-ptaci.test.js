// Běžní ptáci z běžných vajec (docs/SOVICKA.md oddíl 61, docs/OBRAZKY.md oddíl 78, schéma 83): sýkora koňadra, kos černý,
// vrabec domácí, čáp bílý, vlaštovka obecná a kachna divoká. Pohádkové barvy jako vzácní ptáci, dělí se o běžné vejce se sovami.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Nest = require('../nest.js');
const Promena = require('../nest-promena.js');

const ROOT = path.join(__dirname, '..');
const BIRDS = ['sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna'];
const FEM = ['sykora', 'vlastovka', 'kachna'];
const bird = (sp, over = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: '2026-09-01', hatched: '2026-09-08', st: '', grown: [], gn: 80, boost: [], done: {}, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '2026-11-01', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', ...over });

test('druhy: běžné vejce, ptačí fáze, pohádkové barvy a všechny tabulky', () => {
    for (const sp of BIRDS) {
        const s = Nest.SPECIES[sp];
        assert.equal(s.tier, 'bezne', sp);
        assert.equal(s.g, FEM.includes(sp) ? 'f' : 'm', sp);
        assert.ok(s.fact.length > 60, `${sp}: fakt`);
        assert.ok(Nest.isBirdSp(sp) && Nest.isCreatureSp(sp) && Nest.isPaintSp(sp) && Nest.isReadySp(sp), sp);
        assert.ok(!Nest.isSuperSp(sp), sp);
        assert.deepEqual(Nest.phaseNames(sp), sp === 'kachna' ? ['Vejce', 'Káčátko', 'Větší káčátko', 'Mladá kachna', 'Dospívající', 'Dospělý'] : ['Vejce', 'Holátko', 'Mládě', 'Odrostlé mládě', 'Dospívající', 'Dospělý']);
        assert.deepEqual(Nest.colorsFor(sp), Nest.colorsFor('tukan'), `${sp}: barvy jako vzácní ptáci`);
        assert.match(Nest.formFact(sp, 'puvodni'), /formy nemají/);
        assert.match(Nest.formFact(sp, 'mesicni'), /vymyšlen/);
        assert.ok(Nest.FAVS[sp] && Nest.ITEMS[Nest.FAVS[sp].hlad] && Nest.ITEMS[Nest.FAVS[sp].nalada], `${sp}: oblíbené věci`);
        const t = Nest.TALENTS[sp];
        assert.ok(t && t.name && t.brings && Object.keys(t.gift.i).every(id => Nest.ITEMS[id]), `${sp}: talent s dárkem`);
        assert.match(Nest.SPECIES_CODE[sp], /^[A-Z]{3}$/);
        assert.ok(Nest.LATIN[sp], `${sp}: latina`);
        for (let k = 0; k < 4; k++) assert.doesNotMatch(Nest.petCall(sp, () => (k + 0.5) / 4), /h[úu]/i, `${sp}: nehouká`);
    }
    assert.equal(new Set(BIRDS.map(sp => Nest.SPECIES_CODE[sp])).size, BIRDS.length);
    const codes = Object.values(Nest.SPECIES_CODE);
    assert.equal(new Set(codes).size, codes.length, 'kódy druhů se neopakují');
});

test('líhnutí: všech šest padá z běžného vejce, vzácná a super vejce se nemění', () => {
    const seen = new Set();
    for (let i = 0; i < 1500; i++) seen.add(Nest.speciesFor('semeno', `b-${i}`, 'bezne'));
    for (const sp of BIRDS) assert.ok(seen.has(sp), `${sp} padá z běžného vejce`);
    for (let i = 0; i < 300; i++) assert.ok(!BIRDS.includes(Nest.speciesFor('semeno', `v-${i}`, 'vzacne')));
});

test('texty: proměna podle rodu, pravdivá věta o skutečném zbarvení, 4. pád v nest-ui.js', () => {
    for (const sp of BIRDS) {
        const short = Nest.SPECIES[sp].short.toLowerCase();
        const f = FEM.includes(sp);
        assert.equal(Promena.sayOf(bird(sp), 5).title, f ? `Je z ní dospělá ${short}!` : `Je z něj dospělý ${short}!`);
        assert.match(Nest.formFact(sp, 'rubinova'), /^Rubínová barva je pohádková, jen ve hře\. (Skutečn|Sameček skutečn)/);
        assert.match(Nest.treatFact('kastany', sp), /jen ve hře/);
    }
    const ui = fs.readFileSync(path.join(ROOT, 'nest-ui.js'), 'utf8');
    for (const [sp, acc] of [['sykora', 'sýkoru'], ['kos', 'kosa'], ['vrabec', 'vrabce'], ['cap', 'čápa'], ['vlastovka', 'vlaštovku'], ['kachna', 'kachnu']]) {
        assert.ok(ui.includes(`${sp}: '${acc}'`), `${sp}: 4. pád`);
    }
});

test('schéma 83: katalog Hnízda zná šest ptáků a aktualizace jen přidá katalog a verzi', () => {
    const sql = fs.readFileSync(path.join(ROOT, 'supabase/schema.sql'), 'utf8');
    const akt = fs.readFileSync(path.join(ROOT, 'supabase/aktualizace-82-na-83.sql'), 'utf8');
    for (const sp of BIRDS) {
        assert.ok(sql.includes(`('${sp}', 'bezne', 70, 'malba', '[]', false, false)`), sp);
        assert.ok(akt.includes(`('${sp}', 'bezne', 70, 'malba', '[]', false, false)`), sp);
    }
    assert.match(akt, /select 83 \$\$/);
    assert.ok(Number(/const REQUIRED_SCHEMA = (\d+);/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'))[1]) >= 83);
});
