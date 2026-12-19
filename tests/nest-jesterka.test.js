// Vzácný tvor ještěrka obecná (docs/sovicka/57-jesterka.md, docs/obrazky/75-jesterka.md):
// druhý vzácný plaz ze vzácného vejce, ženský rod, bez křídel, s pohádkovými barvami.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Promena = require('../nest-promena.js');

const jes = (over = {}) => ({
    eg: { s: 'ovalne-kropenate', c: 'zelena' }, sp: 'jesterka', got: '2026-12-01', hatched: '2026-12-08',
    st: '', grown: [], gn: 80, boost: [], done: {}, sick: {}, cured: {}, name: 'Zelenka', nameAt: 1, pet: '',
    w: 'nest', at: 1, adult: '2026-12-19', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', ...over
});

test('ještěrka: vzácný plaz ženského rodu ze vzácného vejce, bez křídel, s pohádkovými barvami', () => {
    const sp = 'jesterka';
    assert.equal(Nest.SPECIES[sp].tier, 'vzacne');
    assert.equal(Nest.SPECIES[sp].g, 'f');
    assert.ok(Nest.isReadySp(sp));
    assert.ok(Nest.isReptileSp(sp) && Nest.isCreatureSp(sp) && !Nest.isMoodColSp(sp));
    assert.ok(!Nest.isBirdSp(sp) && !Nest.isSuperSp(sp));
    assert.ok(Nest.isOwlSp(sp) && Nest.isPaintSp(sp));
    assert.equal(Nest.SPECIES[sp].wings, false);
    assert.deepEqual(Nest.phaseNames(sp), ['Vejce', 'Mláďátko', 'Mládě', 'Odrostlé mládě', 'Dospívající', 'Dospělá']);
    assert.equal(Nest.wingArt(sp, 3), '');
    assert.ok(Nest.FAVS[sp] && Nest.ITEMS[Nest.FAVS[sp].hlad] && Nest.ITEMS[Nest.FAVS[sp].nalada]);
    assert.ok(Nest.TALENTS[sp] && Nest.SPECIES_CODE[sp] === 'JES' && Nest.LATIN[sp] === 'Lacerta agilis');
    assert.deepEqual(Nest.colorsFor(sp), [...Nest.colorsFor('dracek').filter(id => id !== 'kostliva'), 'mesicni']);
    assert.match(Nest.formFact(sp, 'puvodni'), /Sameček/);
    assert.match(Nest.formFact(sp, 'mesicni'), /vymyšlená/);
    assert.equal(Nest.factKey('boruvky', sp), 'fakt:barva-jesterka');
    for (let k = 0; k < 4; k++) assert.doesNotMatch(Nest.petCall(sp, () => (k + 0.5) / 4), /h[úu]/i);
    assert.equal(Promena.sayOf(jes({ pe: 0 }), 5).title, 'Je z ní dospělá ještěrka!');
    assert.deepEqual(Promena.sayOf(jes({ pe: 0, col: 'rubinova' }), 5), { title: 'Je z ní Rubínová ještěrka!', sub: 'Vzácná pohádková barva' });

    const seen = new Set();
    for (let i = 0; i < 600; i++) seen.add(Nest.speciesFor('semeno', `j-${i}`, 'vzacne'));
    assert.ok(seen.has(sp), 'ještěrka padá ze vzácného vejce');
});
