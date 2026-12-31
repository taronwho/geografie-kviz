// Přesun vzácnosti (docs/sovicka/184-presun-vzacnosti.md): šest vzácných druhů je běžných, Fénix a Dráček jsou legendární.
// Nic, co hráč měl před přesunem, neztratí vzácnost: tvor, nevylíhnuté vejce, karta ve sbírce ani neotevřený balíček.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const FROM = Nest.COMMON_FROM;
const BEFORE = Nest.addDays(FROM, -3);
const AFTER = Nest.addDays(FROM, 3);
const MOVED = ['husa', 'labut', 'drozd', 'jesterka', 'snek', 'rumenice'];
const start = () => Nest.acceptOffer(Nest.emptyState('presun'), BEFORE, 1).state;
const count = (tier) => Nest.READY_IDS.filter(sp => Nest.SPECIES[sp].tier === tier).length;

test('šest druhů je běžných a Fénix s Dráčkem legendární', () => {
    assert.deepEqual([...Nest.NOW_COMMON].sort(), [...MOVED].sort());
    for (const sp of MOVED) assert.equal(Nest.SPECIES[sp].tier, 'bezne', sp);
    assert.deepEqual([count('bezne'), count('vzacne')], [42, 57]);   // 40.–42. běžní jsou křivka, brkoslav a králíček (30. 12. 2026)
    for (const sp of ['fenix', 'dracek']) assert.ok(Nest.isLegendSp(sp), sp);
    for (const s of ['ohnive', 'supinate', 'halloweenske']) assert.ok(Nest.isLegendEgg({ s }), s);
    const legends = Nest.READY_IDS.filter(Nest.isLegendSp);
    assert.equal(legends.length, 24);
    // V balíčku padnou jen mezi legendárními, jednou
    assert.equal(Nest.packPool('super', true).filter(sp => sp === 'dracek').length, 1);
    for (const sp of ['fenix', 'dracek']) assert.ok(!Nest.packPool('super').includes(sp), sp);
    for (const sp of MOVED) assert.ok(Nest.packPool('bezne').includes(sp) && !Nest.packPool('vzacne').includes(sp), sp);
});

test('tvor vylíhnutý před přesunem nebo ze vzácného vejce zůstane vzácný, nový je běžný', () => {
    const eg = { s: 'ovalne-hladke', c: 'kremova' };
    for (const sp of MOVED) {
        const old = Nest.rankOf({ sp, eg, hatched: BEFORE });
        assert.equal(old, Nest.isBugSp(sp) && BEFORE < '2026-12-24' ? 'super' : 'vzacne', sp);
        assert.equal(Nest.rankOf({ sp, eg: { s: 'ovalne-kropenate', c: 'kremova' }, hatched: AFTER }), 'vzacne', `${sp}: vzácné vejce`);
        assert.equal(Nest.rankOf({ sp, eg, re: { s: sp, t: 'vzacne' }, hatched: AFTER }), 'vzacne', `${sp}: přírodní vzácné vejce`);
        assert.equal(Nest.rankOf({ sp, eg: { s: 'ovalne-kropenate', c: 'kremova' }, re: { s: sp, t: 'bezne' }, hatched: AFTER }), 'bezne', `${sp}: nabarvené běžné vejce`);
        assert.equal(Nest.rankOf({ sp, eg, hatched: AFTER }), 'bezne', sp);
    }
});

test('nevylíhnuté vzácné vejce z doby před přesunem si nechá vzhled, vzácnost i tvora', () => {
    for (const sp of MOVED) {
        const state = start();
        const id = Object.keys(state.c)[0];
        state.c[id] = { ...state.c[id], sp: '', eg: { s: 'ovalne-kropenate', c: 'modra' }, re: { s: sp, t: 'vzacne', n: 0, k: 0, p: 0, v: 1 } };
        const back = Nest.parse(JSON.parse(JSON.stringify(state)));
        assert.deepEqual([back.c[id].re.s, back.c[id].re.t, Nest.eggTier(back.c[id])], [sp, 'vzacne', 'vzacne'], sp);
        // Obráceně ne: vzácný druh v běžném vejci platný není
        state.c[id].re = { s: 'vyr', t: 'bezne', n: 0, k: 0, p: 0, v: 1 };
        assert.equal(Nest.parse(JSON.parse(JSON.stringify(state))).c[id].re, undefined);
    }
});

test('karta ve sbírce, balíček a nabídka na Burze: rozhoduje den', () => {
    const card = (d) => ({ sp: 'labut', s: 'list', c: 'puvodni', d });
    const at = (d) => Nest.sbCardData({ seed: 'x', sb: { 'burza|00000000-0000-4000-8000-000000000001': card(d) } }, 'burza|00000000-0000-4000-8000-000000000001').tier;
    assert.deepEqual([at(BEFORE), at(AFTER)], ['vzacne', 'bezne']);
    const pack = (d) => ({ d, c: ['labut', 'sycek', 'kos', 'vrabec', 'cap'], b: 1 });
    assert.deepEqual([Nest.packTier('labut', pack(BEFORE)), Nest.packTier('labut', pack(AFTER)), Nest.packTier('labut')], ['vzacne', 'bezne', 'bezne']);
    assert.equal(Nest.packTier('vyr', pack(AFTER)), 'vzacne');
    // Nový majitel má kartu s dnem nabídky, i když se vyřídí až po přesunu
    assert.equal(Nest.cardDay('labut', `${BEFORE}T10:00:00Z`, AFTER), BEFORE);
    assert.equal(Nest.cardDay('labut', `${AFTER}T10:00:00Z`, AFTER), AFTER);
    assert.equal(Nest.cardDay('kos', `${BEFORE}T10:00:00Z`, AFTER), AFTER);
    // Prodej staré karty po přesunu: kupující ji dostane jako běžnou, hráč se to dozví předem
    const sb = { sb: 'burza|00000000-0000-4000-8000-000000000001' };
    assert.equal(Nest.cardDrops({ c: {}, sb: { 'burza|00000000-0000-4000-8000-000000000001': card(BEFORE) } }, sb, AFTER), 'bezne');
    assert.equal(Nest.cardDrops({ c: {}, sb: { 'burza|00000000-0000-4000-8000-000000000001': card(AFTER) } }, sb, AFTER), '');
});
