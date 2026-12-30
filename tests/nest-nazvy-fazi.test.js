'use strict';
// Názvy fází podle druhu (docs/sovicka/197-nazvy-fazi.md)
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Skupiny = require('../nest-skupiny.js');

test('každý druh má šest krátkých a různých názvů fází', () => {
    for (const sp of Object.keys(Skupiny.FAZE)) assert.ok(Nest.SPECIES[sp], `neznámý druh ${sp}`);
    for (const sp of Nest.SPECIES_IDS) {
        const names = Nest.phaseNames(sp);
        assert.equal(names.length, 6, sp);
        assert.equal(new Set(names).size, 6, sp);
        assert.equal(names[0], 'Vejce', sp);
        assert.match(names[5], /^Dospěl[ýá]$/, sp);
        for (const name of names) assert.ok(name && name.length <= 19, `${sp}: ${name}`);
    }
});

test('motýl má housenku a kuklu, šídlo a ruměnice kuklu nemají', () => {
    assert.deepEqual(Nest.phaseNames('motyl').slice(1, 5), ['Malá housenka', 'Velká housenka', 'Kukla', 'Mladý motýl']);
    for (const sp of ['vazka', 'rumenice']) assert.ok(!Nest.phaseNames(sp).includes('Kukla'), sp);
    for (const sp of Nest.SPECIES_IDS.filter(Nest.isBugSp)) assert.ok(!Nest.phaseNames(sp).includes('Odrostlé mládě'), sp);
});

test('vejce názvem další fáze neprozradí druh', () => {
    for (const sp of Object.keys(Skupiny.FAZE)) {
        for (const eg of [null, { s: 'obsidian' }]) {
            const names = Nest.phaseNamesOf({ sp, eg, hatched: '' });
            assert.ok([Nest.PHASES, Nest.CREATURE_PHASES].some(x => x === names), sp);
        }
    }
});
