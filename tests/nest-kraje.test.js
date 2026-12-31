// Krajina z dálky (docs/sovicka/198-prostredi-dospelych.md): kam který dospělý patří, místa, hnízda na mapě a obrázky letů.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Kraje = require('../nest-kraje.js');
const DIR = path.join(__dirname, '..', 'icons/hnizdo/krajina');
const TODS = ['den', 'soumrak', 'noc'];
const adult = (sp, at, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: '2026-01-01', hatched: '2026-01-08', st: '', grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: sp, nameAt: 1, pet: '', w: 'forest', at, adult: '2026-03-01', end: '', endDay: '', endCare: 0, ...extra });

test('každý druh patří do jednoho kraje a najde se tam pro něj místo, na kterém se vejde do obrazu', () => {
    for (const sp of Object.keys(Nest.SPECIES)) {
        const kraj = Kraje.krajOf(sp);
        assert.ok(Kraje.ORDER.includes(kraj), sp);
        if (kraj === 'les') continue;
        const good = Kraje.KRAJE[kraj].spots.map((_, i) => i).filter(i => Kraje.fits(kraj, i, sp));
        assert.ok(good.length >= 2, `${sp}: aspoň dvojice míst`);
        for (const i of good) {
            const b = Kraje.boxAt(kraj, i, sp);
            assert.ok(b.x > -0.05 && b.x + b.size < 1.05 && b.y > 0, `${sp} na místě ${i}`);
            assert.ok(b.size < 0.6, `${sp}: rozumná velikost`);
        }
    }
    assert.equal(Kraje.krajOf('sycek'), 'les');
    assert.equal(Kraje.krajOf('kachna~zlata'), 'rybnik', 'barva na kraji nic nemění');
});

test('kdo do lesa nepatří, bydlí jinde; dárky a pořadí v lese zůstávají', () => {
    const state = { ...Nest.fresh?.() || {}, c: { a: adult('sycek', 1), b: adult('kachna', 2), c: adult('kareta', 3), d: adult('labut', 4) }, g: {}, x: {}, bd: {} };
    assert.deepEqual(Nest.forest(state, 'les'), ['a']);
    assert.deepEqual(Nest.forest(state, 'rybnik').sort(), ['b', 'd']);
    assert.equal(Nest.forest(state).length, 4);
    assert.deepEqual(Nest.krajList(state).map(k => k.id), ['les', 'rybnik', 'pobrezi']);
    assert.equal(Nest.forestSpot(state, 'c').kraj, 'pobrezi');
    assert.equal(Nest.movePerch(state, 'b', 4).ok, false, 'kachna nesedne na místo ve stráni');
    assert.equal(Nest.krajWord('kachna', 'kam'), 'na louku k rybníku');
});

test('každé hnízdo kromě Tajemných má v krajině místo a krajina i cesty mají obrázky pro celý den', () => {
    const without = Object.keys(Nest.SITE_INFO).filter(home => home !== 'nest' && !Kraje.placeOf(home));
    assert.ok(without.every(home => /tajemn/i.test(Nest.SITE_INFO[home].name) || !Nest.isDomov(home)), without.join(', '));
    const has = (name) => TODS.forEach(t => assert.ok(fs.existsSync(path.join(DIR, `${name}-${t}.webp`)), `${name}-${t}`));
    ['krajina', 'prales-dalka', 'les-nitro', 'les-oblouk', 'les-stromy', 'les-siroky', 'les-zavoj', 'les-brana', 'les-brana2'].forEach(has);
    Kraje.ORDER.filter(k => k !== 'les').forEach(has);
    for (const [home, steps] of Object.entries(Kraje.LETY)) steps.forEach((_, i) => (home === 'louka' && i === 2 ? has('let-louka-3bez') : has(`let-${home}-${i + 1}`)));
});
