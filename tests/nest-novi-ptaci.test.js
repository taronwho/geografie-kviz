// Noví skuteční ptáci ze vzácných vajec (docs/SOVICKA.md oddíl 29, docs/OBRAZKY.md oddíl 59): výr Blakistonův a kulíšek trpasličí
// (sovy), ledňáček, tukan a plameňák (ptáci, kteří nejsou sovy). Tukan a plameňák zatím bez obrázků (ready: false).
// Od 1. 12. 2026 pohádkové barvy jako super tvorové (paint, rozhodnutí hráče): nižší šance (PAINT_CHANCE), pravdivá věta o skutečném zbarvení.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Nest = require('../nest.js');
const Promena = require('../nest-promena.js');
const { readDoc } = require('./docs-read.js');

const ROOT = path.join(__dirname, '..');
const NEW = ['blakiston', 'trpaslici', 'lednacek', 'tukan', 'plamenak'];
const BIRDS = ['lednacek', 'tukan', 'plamenak'];
const bird = (sp, over = {}) => ({ eg: { s: 'ovalne-kropenate', c: 'kremova' }, sp, got: '2026-09-01', hatched: '2026-09-08', st: '', grown: [], gn: 80, boost: [], done: {}, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '2026-11-01', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', ...over });

test('druhy: vzácné vejce, ptáci mají vlastní fáze a rod, tukan a plameňák se zatím nelíhnou', () => {
    for (const sp of NEW) {
        assert.equal(Nest.SPECIES[sp].tier, 'vzacne', sp);
        assert.ok(Nest.SPECIES[sp].fact.length > 60, `${sp}: fakt`);
        assert.ok(Nest.isOwlSp(sp), `${sp}: barvy jako sova`);
        assert.ok(!Nest.isSuperSp(sp), sp);
        assert.ok(Nest.isPaintSp(sp), `${sp}: pohádkové barvy`);
        assert.deepEqual(Nest.colorsFor(sp), [...Nest.colorsFor('dracek').filter(id => id !== 'kostliva'), 'mesicni'], `${sp}: barvy super tvorů a Měsíční`);
        assert.ok(Nest.formFact(sp, 'puvodni').length > 30, `${sp}: věta o formách`);
        assert.ok(Nest.FAVS[sp] && Nest.ITEMS[Nest.FAVS[sp].hlad] && Nest.ITEMS[Nest.FAVS[sp].nalada], `${sp}: oblíbené věci`);
        assert.ok(Nest.TALENTS[sp] && Nest.SPECIES_CODE[sp] && Nest.LATIN[sp], `${sp}: talent, kód a latina`);
    }
    for (const sp of BIRDS) {
        assert.ok(Nest.isBirdSp(sp) && Nest.isCreatureSp(sp), sp);
        assert.equal(Nest.SPECIES[sp].g, 'm');
        assert.deepEqual(Nest.phaseNames(sp), ['Vejce', 'Holátko', 'Mládě', 'Odrostlé mládě', 'Dospívající', 'Dospělý']);
        assert.match(Nest.formFact(sp, 'mesicni'), /vymyšlený/);
    }
    for (const sp of ['blakiston', 'trpaslici']) {
        assert.ok(!Nest.isCreatureSp(sp), sp);
        assert.deepEqual(Nest.phaseNames(sp), Nest.PHASES);
    }
    assert.match(Nest.FAVS.plamenak.fact, /karotenoid/i, 'plameňák: růžový z potravy');
    assert.equal(Nest.FAVS.plamenak.hlad, 'krevetky');
    assert.equal(Nest.FAVS.lednacek.hlad, 'rybicka');
    assert.deepEqual(NEW.filter(sp => !Nest.isReadySp(sp)), ['tukan', 'plamenak']);
    const seen = new Set();
    for (let i = 0; i < 600; i++) seen.add(Nest.speciesFor('semeno', `v-${i}`, 'vzacne'));
    for (const sp of ['blakiston', 'trpaslici', 'lednacek']) assert.ok(seen.has(sp), `${sp} padá ze vzácného vejce`);
    for (const sp of ['tukan', 'plamenak']) assert.ok(!seen.has(sp), `${sp} zatím nepadá`);
});

test('texty: ptáci nehoukají, nejsou „sova“; pamlsek postrčí pohádkovou barvu a Mudrlant řekne pravdu', () => {
    for (const sp of BIRDS) {
        for (let k = 0; k < 4; k++) assert.doesNotMatch(Nest.petCall(sp, () => (k + 0.5) / 4), /h[úu]/i);
        const c = bird(sp);
        assert.equal(Promena.sayOf(c, 5).title, `Je z něj dospělý ${Nest.SPECIES[sp].short.toLowerCase()}!`);
        assert.equal(Promena.sayOf({ ...c, col: 'mesicni' }, 5).title, `Je z něj Měsíční ${Nest.SPECIES[sp].short.toLowerCase()}!`);
        assert.equal(Promena.sayOf(c, 3).title, 'Povyrostl!');
        assert.deepEqual(Promena.sayOf({ ...c, col: 'rubinova' }, 5), { title: `Je z něj Rubínový ${Nest.SPECIES[sp].short.toLowerCase()}!`, sub: 'Vzácná pohádková barva' });
        assert.equal(Promena.sayOf({ ...c, col: 'pulnocni' }, 5).sub, 'Pohádková barva');
        const young = bird(sp, { gn: 30, adult: '', col: undefined });
        assert.ok(Nest.treatWorks('kastany', sp));
        assert.equal(Nest.treatNote(young, 'kastany'), `${Nest.ITEMS.kastany.note.replace(/\.$/, '')}, pohádková barva jen ve hře.`);
        assert.match(Nest.colorInfo(young).text, /^Ve skutečnosti barevné formy nemá, ve hře se ale může zbarvit do pohádkové barvy\./);
        assert.doesNotMatch(Nest.colorInfo(young).text, /sov/);
    }
    for (const sp of NEW) {
        assert.match(Nest.treatFact('kastany', sp), /jen ve hře/);
        // Dospělý v pohádkové barvě: věta, že je jen ve hře, a skutečné zbarvení; Původní dál pravdivě bez forem
        assert.match(Nest.formFact(sp, 'rubinova'), /^Rubínová barva je pohádková, jen ve hře\. Skutečný /);
        assert.match(Nest.formFact(sp, 'puvodni'), /formy nemají/);
        const adult = bird(sp, { col: 'zlata' });
        assert.equal(Nest.colorInfo(adult).fact, Nest.formFact(sp, 'zlata'));
    }
    assert.match(Nest.treatFact('krevetky', 'plamenak'), /opravdu růžový z potravy/);
    assert.match(Nest.petCall('blakiston', () => 0), /^Hú/);
    assert.equal(Promena.sayOf(bird('trpaslici'), 5).title, 'Je z ní dospělá sova!');
});

test('šance: pohádkové barvy vzácněji než u super tvorů, Původní nejčastější, Měsíční dál asi 1,5 %', () => {
    const roll = (c, n = 6000) => Array.from({ length: n }, (_, i) => Nest.rollColor('semeno1', `b${i}`, c));
    const share = (list, pred) => list.filter(pred).length / list.length;
    assert.deepEqual(Nest.PAINT_CHANCE, { trpytiva: 0.03, vzacne: 0.15 });
    for (const sp of ['lednacek', 'blakiston']) {
        const list = roll(bird(sp, { gn: 30, adult: '', col: undefined, tr: {} }));
        const tier = (t) => (col) => Nest.COLORS[col].tier === t;
        assert.ok(Math.abs(share(list, tier('trpytiva')) - 0.03) < 0.008, `${sp} třpytivá ${share(list, tier('trpytiva'))}`);
        assert.ok(Math.abs(share(list, c => c === 'mesicni') - 0.015) < 0.006, `${sp} Měsíční`);
        assert.ok(Math.abs(share(list, tier('vzacne')) - 0.15) < 0.02, `${sp} vzácná ${share(list, tier('vzacne'))}`);
        // Krémové vejce táhne k Původní (+4) a Původní má váhu navíc (+3): 8 z 18 běžných vah
        assert.ok(Math.abs(share(list, c => c === 'puvodni') - 0.82 * 8 / 18) < 0.03, `${sp} původní ${share(list, c => c === 'puvodni')}`);
        assert.ok(list.every(col => Nest.colorsFor(sp).includes(col)));
    }
});

test('obrázky: hotoví ptáci mají tělo, výrazy, mrk, křídla a všechny pohádkové barvy; tukan a plameňák zatím nic', () => {
    for (const sp of ['blakiston', 'trpaslici', 'lednacek']) {
        for (let p = 1; p <= 5; p++) {
            for (const e of Nest.EXPRESSIONS) assert.ok(fs.existsSync(path.join(ROOT, Nest.owlArt(sp, p, e))), `${sp} ${p} ${e}`);
            if (p >= 2) assert.ok(fs.existsSync(path.join(ROOT, Nest.wingArt(sp, p))), `${sp} ${p} křídla`);
        }
        for (const col of Nest.colorsFor(sp).filter(id => id !== 'puvodni')) {
            assert.ok(fs.existsSync(path.join(ROOT, Nest.owlArt(`${sp}~${col}`, 5))), `${sp} ${col}`);
            if (['bezne', 'vzacne'].includes(Nest.COLORS[col].tier)) assert.ok(fs.existsSync(path.join(ROOT, Nest.owlArt(`${sp}~${col}`, 2))), `${sp} ${col} nádech`);
        }
    }
    for (const sp of ['tukan', 'plamenak']) assert.ok(!fs.existsSync(path.join(ROOT, 'icons', 'hnizdo', `hnizdo-${sp}-5.webp`)), sp);
    // Prompty tukana a plameňáka jsou připravené v docs/OBRAZKY.md (oddíl 59)
    const doc = readDoc('OBRAZKY');
    for (const sp of NEW) for (let p = 1; p <= 5; p++) assert.ok(doc.includes(`\`hnizdo-${sp}-${p}.png\``), `${sp} ${p} prompt`);
});
