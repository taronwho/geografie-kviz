// Vzácný tvor chameleon pardálí (docs/sovicka/56-chameleon.md, docs/obrazky/74-chameleon.md):
// první vzácný tvor mimo sovy a ptáky, bez křídel, s pohádkovými barvami a změnou barvy kůže podle nálady.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Promena = require('../nest-promena.js');

const cham = (over = {}) => ({
    eg: { s: 'ovalne-kropenate', c: 'zelena' }, sp: 'chameleon', got: '2026-12-01', hatched: '2026-12-08',
    st: '', grown: [], gn: 80, boost: [], done: {}, sick: {}, cured: {}, name: 'Kamil', nameAt: 1, pet: '',
    w: 'nest', at: 1, adult: '2026-12-19', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', ...over
});

test('chameleon: vzácný plaz ze vzácného vejce, vlastní fáze, hlášky a pohádkové barvy', () => {
    const sp = 'chameleon';
    assert.equal(Nest.SPECIES[sp].tier, 'vzacne');
    assert.ok(Nest.isReadySp(sp));
    assert.ok(Nest.isReptileSp(sp) && Nest.isCreatureSp(sp) && Nest.isMoodColSp(sp));
    assert.ok(!Nest.isBirdSp(sp) && !Nest.isSuperSp(sp));
    assert.ok(Nest.isOwlSp(sp) && Nest.isPaintSp(sp));
    assert.equal(Nest.SPECIES[sp].wings, false);
    assert.deepEqual(Nest.phaseNames(sp), Nest.CREATURE_PHASES);
    assert.equal(Nest.wingArt(sp, 3), '');
    assert.ok(Nest.FAVS[sp] && Nest.ITEMS[Nest.FAVS[sp].hlad] && Nest.ITEMS[Nest.FAVS[sp].nalada]);
    assert.ok(Nest.TALENTS[sp] && Nest.SPECIES_CODE[sp] === 'CHM' && Nest.LATIN[sp] === 'Furcifer pardalis');
    assert.deepEqual(Nest.colorsFor(sp), [...Nest.colorsFor('dracek').filter(id => id !== 'kostliva'), 'mesicni']);
    assert.match(Nest.formFact(sp, 'puvodni'), /nálady/);
    assert.match(Nest.formFact(sp, 'mesicni'), /vymyšlený/);
    assert.match(Nest.treatFact('boruvky', sp), /krystalk/);
    assert.equal(Nest.factKey('boruvky', sp), 'fakt:barva-chameleon');
    for (let k = 0; k < 4; k++) assert.doesNotMatch(Nest.petCall(sp, () => (k + 0.5) / 4), /h[úu]/i);
    assert.equal(Promena.sayOf(cham(), 5).title, 'Je z něj dospělý chameleon!');
    assert.deepEqual(Promena.sayOf(cham({ col: 'rubinova' }), 5), { title: 'Je z něj Rubínový chameleon!', sub: 'Vzácná pohádková barva' });

    const seen = new Set();
    for (let i = 0; i < 600; i++) seen.add(Nest.speciesFor('semeno', `ch-${i}`, 'vzacne'));
    assert.ok(seen.has(sp), 'chameleon padá ze vzácného vejce');
});

test('chameleon: změna barvy podle nálady platí jen pro původní barvu a ne při mrkání', () => {
    for (const p of [1, 2, 3, 4, 5]) {
        for (const expr of ['stastne', 'velke', 'smutne', 'zavrene']) {
            assert.equal(Nest.moodArt('chameleon', p, expr), `icons/hnizdo/barvy/hnizdo-chameleon-${p}-nalada-${expr}.webp`);
        }
        assert.equal(Nest.moodArt('chameleon', p, 'base'), '');
        assert.equal(Nest.moodArt('chameleon', p, 'mrk'), '');
    }
    assert.equal(Nest.moodArt('chameleon~rubinova', 5, 'stastne'), '');
    assert.equal(Nest.moodArt('chameleon~mesicni', 5, 'zavrene'), '');
    assert.equal(Nest.moodArt('dracek', 5, 'stastne'), '');
    assert.equal(Nest.moodArt('lednacek', 5, 'stastne'), '');
});
