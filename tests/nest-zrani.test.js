// Vejce věků a tři bájní ptáci (docs/sovicka/120-garuda-aruna-cikavac.md): volba před líhnutím, dozrávání, sloučení zařízení, šance,
// vlastní vzor, atlas vajec a dárek. Spuštění: node --test tests/nest-zrani.test.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const D = '2027-02-01';
const day = (n) => Nest.addDays(D, n);
// Vejce věků připravené k líhnutí v Tajemném hnízdě
const egg = (shape = 'veku', gn = 7) => {
    const s = Nest.emptyState();
    s.seed = 'zrani'; s.lastSeen = D;
    s.c.v = { sp: Nest.EGG_SHAPES[shape].sp, src: 'odmena', got: D, eg: { s: shape, c: 'kremova' }, w: 'tajne1', gn, at: 1 };
    return Nest.parse(s);
};
const PLACE = 'tajne1';

test('Vejce věků se před líhnutím zeptá, ostatní vejce ne', () => {
    assert.equal(Nest.eggAsks(egg('veku', 6).c.v), false, 'ještě není zahřáté');
    assert.equal(Nest.eggAsks(egg().c.v), true);
    assert.equal(Nest.hatchReady(egg().c.v), true);
    for (const shape of Nest.SUPER_SHAPES.filter(id => id !== 'veku')) assert.equal(Nest.eggAsks(egg(shape).c.v), false, shape);
    assert.equal(Nest.ripen(egg('uhlove'), D, PLACE).ok, false);
    assert.equal(Nest.ripen(egg('veku', 5), D, PLACE).ok, false);
});

test('pomoct ven hned = Aruna, nechat dozrát = Garuda až po pěti dnech tepla navíc', () => {
    const hned = Nest.hatch(egg(), D, '', 9, PLACE);
    assert.equal(hned.ok, true);
    assert.equal(hned.state.c.v.sp, 'aruna');
    const r = Nest.ripen(egg(), D, PLACE);
    assert.equal(r.ok, true);
    let s = Nest.parse(JSON.parse(JSON.stringify(r.state)));
    assert.equal(s.c.v.zr, D);
    assert.deepEqual([Nest.hatchReady(s.c.v), Nest.eggAsks(s.c.v), Nest.ripening(s.c.v), Nest.phaseInfo(s.c.v).left], [false, false, true, 5]);
    assert.equal(Nest.ripen(s, D, PLACE).ok, false, 'podruhé už ne');
    s.c.v.gn = 11;
    assert.equal(Nest.hatchReady(s.c.v), false);
    s.c.v.gn = 12;
    assert.equal(Nest.hatchReady(s.c.v), true);
    const born = Nest.hatch(s, day(5), '', 9, PLACE);
    assert.equal(born.state.c.v.sp, 'garuda');
    assert.equal(Nest.phaseOf(born.state.c.v), 1);
    assert.equal(Nest.SPECIES[born.state.c.v.sp].tier, 'super');
    assert.ok(Nest.isLegendSp('garuda') && Nest.isLegendSp('aruna') && Nest.isLegendSp('cikavac'));
});

test('cikavac se líhne z Uhlového vejce bez ptaní', () => {
    assert.equal(Nest.hatch(egg('uhlove'), D, '', 9, PLACE).state.c.v.sp, 'cikavac');
});

test('texty volby neprozradí, kdo se vylíhne', () => {
    const all = [...Object.values(Nest.ZRANI_TEXTS), ...['veku', 'uhlove'].flatMap(id => [Nest.EGG_SHAPES[id].name, Nest.EGG_SHAPES[id].hint])].join(' ');
    assert.doesNotMatch(all, /garud|arun|cikava|pták|slepic/i);
    assert.match(Nest.ZRANI_TEXTS.choice, new RegExp(`${Nest.ZRANI} dní`));
});

test('sloučení zařízení: volba dozrát se neztratí, vylíhlý tvor platí, ze dvou různých ten dočkaný', () => {
    const raw = egg();
    const zraje = Nest.ripen(raw, D, PLACE).state;
    for (const m of [Nest.merge(raw, zraje), Nest.merge(zraje, raw)]) assert.equal(m.c.v.zr, D);
    const aruna = Nest.hatch(raw, D, '', 9, PLACE).state;
    for (const m of [Nest.merge(raw, aruna), Nest.merge(aruna, raw), Nest.merge(zraje, aruna), Nest.merge(aruna, zraje)]) {
        assert.equal(m.c.v.sp, 'aruna');
        assert.ok(m.c.v.hatched);
        assert.equal(m.c.v.zr, undefined);
    }
    zraje.c.v.gn = 12;
    const garuda = Nest.hatch(zraje, day(5), '', 9, PLACE).state;
    for (const m of [Nest.merge(garuda, aruna), Nest.merge(aruna, garuda)]) assert.equal(m.c.v.sp, 'garuda');
});

test('barva zvolená předem: vzor druhého tvora se změní na vlastní, běžná barva zůstane', () => {
    const s = egg();
    s.c.v.col = 'zlatotepana';
    assert.equal(Nest.hatch(s, D, '', 9, PLACE).state.c.v.col, 'perletova');
    s.c.v.col = 'rubinova';
    assert.equal(Nest.hatch(s, D, '', 9, PLACE).state.c.v.col, 'rubinova');
    assert.deepEqual(['garuda', 'aruna', 'cikavac'].map(sp => Nest.colorsFor(sp).filter(c => Nest.COLORS[c].tier === 'vzor')), [['zlatotepana'], ['perletova'], ['medova']]);
});

test('Vejce věků chybí, dokud hráč nemá oba tvory; dokud leží nevylíhnuté, druhé se nehledá', () => {
    const others = Nest.SUPER_SHAPES.filter(id => id !== 'veku');
    const s = egg();
    s.c.v = { ...s.c.v, sp: 'aruna', hatched: D, gn: 70, w: 'forest' };
    others.forEach((shape, i) => { s.c[`x${i}`] = { ...s.c.v, eg: { s: shape, c: 'kremova' }, sp: Nest.EGG_SHAPES[shape].sp, at: 5 + i }; });
    const legends = (state) => {
        const out = new Set();
        for (let i = 0; i < 1500; i++) { const id = Nest.superPick(state, 'kdo', `k${i}`); if (Nest.EGG_SHAPES[id].legend) out.add(id); }
        return [...out];
    };
    assert.deepEqual(legends(s), ['veku'], 'chybí už jen Garuda');
    s.c.v = { ...s.c.v, sp: 'garuda', hatched: '', gn: 0, w: 'tajne1' };
    assert.ok(legends(s).length > 1, 'vejce leží, další stejné se nehledá');
});

test('domovy: Garuda a Aruna na štítu nad oblaky, cikavac ve včelíně', () => {
    assert.deepEqual(['garuda', 'aruna', 'cikavac'].map(sp => Nest.homeOf(sp)), ['usvit', 'usvit', 'vcelin']);
    assert.equal(Nest.DOMOVY.vcelin.care.label, 'Ochutnat med');
});
