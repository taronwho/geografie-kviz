// Noví skuteční ptáci ze vzácných vajec (docs/SOVICKA.md oddíl 28, docs/OBRAZKY.md oddíl 57): výr Blakistonův a kulíšek trpasličí
// (sovy), ledňáček, tukan a plameňák (ptáci, kteří nejsou sovy). Tukan a plameňák zatím bez obrázků (ready: false).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Nest = require('../nest.js');
const Promena = require('../nest-promena.js');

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
        assert.deepEqual(Nest.colorsFor(sp), ['puvodni', 'mesicni'], `${sp}: jen Původní a Měsíční (formy nemá)`);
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

test('texty: ptáci nehoukají, nejsou „sova“ a pamlsek jim barvu nepostrčí', () => {
    for (const sp of BIRDS) {
        for (let k = 0; k < 4; k++) assert.doesNotMatch(Nest.petCall(sp, () => (k + 0.5) / 4), /h[úu]/i);
        const c = bird(sp);
        assert.equal(Promena.sayOf(c, 5).title, `Je z něj dospělý ${Nest.SPECIES[sp].short.toLowerCase()}!`);
        assert.equal(Promena.sayOf({ ...c, col: 'mesicni' }, 5).title, `Je z něj Měsíční ${Nest.SPECIES[sp].short.toLowerCase()}!`);
        assert.equal(Promena.sayOf(c, 3).title, 'Povyrostl!');
        const young = bird(sp, { gn: 30, adult: '', col: undefined });
        assert.match(Nest.treatNote(young, 'kastany'), new RegExp(`Tenhle ${Nest.SPECIES[sp].short.toLowerCase()} barevné formy nemá`));
        assert.match(Nest.colorInfo(young).text, /druh ptáka/);
        assert.doesNotMatch(Nest.colorInfo(young).text, /sov/);
    }
    assert.match(Nest.petCall('blakiston', () => 0), /^Hú/);
    assert.equal(Promena.sayOf(bird('trpaslici'), 5).title, 'Je z ní dospělá sova!');
});

test('obrázky: hotoví ptáci mají tělo, výrazy, mrk, křídla a Měsíční; tukan a plameňák zatím nic', () => {
    for (const sp of ['blakiston', 'trpaslici', 'lednacek']) {
        for (let p = 1; p <= 5; p++) {
            for (const e of Nest.EXPRESSIONS) assert.ok(fs.existsSync(path.join(ROOT, Nest.owlArt(sp, p, e))), `${sp} ${p} ${e}`);
            if (p >= 2) assert.ok(fs.existsSync(path.join(ROOT, Nest.wingArt(sp, p))), `${sp} ${p} křídla`);
        }
        assert.ok(fs.existsSync(path.join(ROOT, Nest.owlArt(`${sp}~mesicni`, 5))), `${sp} Měsíční`);
    }
    for (const sp of ['tukan', 'plamenak']) assert.ok(!fs.existsSync(path.join(ROOT, 'icons', 'hnizdo', `hnizdo-${sp}-5.webp`)), sp);
    // Prompty tukana a plameňáka jsou připravené v docs/OBRAZKY.md (oddíl 57)
    const doc = fs.readFileSync(path.join(ROOT, 'docs', 'OBRAZKY.md'), 'utf8');
    for (const sp of NEW) for (let p = 1; p <= 5; p++) assert.ok(doc.includes(`\`hnizdo-${sp}-${p}.png\``), `${sp} ${p} prompt`);
});
