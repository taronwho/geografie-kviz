// Péče a nemoci podle skupiny tvora (nest-skupiny.js, docs/sovicka/147-ryba-kreveta-dinosauri.md): kdo nemá peří, nemá ho ani v textech,
// kdo žije pod vodou, nemá žízeň a zima mu nevadí. Spuštění: node --test tests/nest-skupiny.test.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Skupiny = require('../nest-skupiny.js');

const DAY = '2027-01-12';
const make = (c) => Nest.parse({
    v: Nest.VERSION, seed: 'skupiny', start: '2026-12-01', offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dsku', play: { d: '', n: 0 }
});
const young = (sp) => ({ sp, name: 'Zkouška', nameAt: 1, eg: { s: 'ovalne-hladke', c: 'kremova' }, got: '2027-01-01', hatched: '2027-01-05', w: 'nest', done: {}, sick: {}, cured: {}, grown: [], gn: 8, boost: [], pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, at: 1 });

test('skupiny: sovy, ptáci a opeření tvorové, pod vodou jen kdo tam dýchá, ostatní bez peří', () => {
    const of = (group) => Nest.SPECIES_IDS.filter(sp => Nest.careGroup(sp) === group).sort();
    assert.deepEqual(of('voda'), ['axolotl', 'chobotnice', 'koi', 'krevetka']);
    for (const sp of Skupiny.PEROVI) assert.ok(Nest.isSuperSp(sp), `${sp}: v PEROVI jen super tvorové, ptáky pozná příznak`);
    for (const sp of ['sycek', 'vyr', 'cap', 'ara', 'raptor', 'archaeopteryx', 'tucnak']) assert.equal(Nest.careGroup(sp), 'pero', sp);
    for (const sp of ['triceratops', 'stegosaurus', 'brachiosaurus', 'pterodaktyl', 'dracek', 'robot', 'snek', 'uzovka', 'kareta', 'lochneska']) assert.equal(Nest.careGroup(sp), 'bez', sp);
    assert.equal(Nest.careGroup(''), 'pero', 'neznámý druh jako sova');
});

test('nemoci: tvor bez peří ho nemá ani v textu, zobák, křídla a břicho v křídlech taky ne, lék i potřeba zůstávají', () => {
    for (const sp of Nest.SPECIES_IDS) for (const id of Object.keys(Nest.ILLS)) {
        const ill = Nest.illOf(id, sp);
        assert.deepEqual([ill.cure, ill.need], [Nest.ILLS[id].cure, Nest.ILLS[id].need], `${sp} ${id}`);
        assert.ok(ill.name && ill.acc && /\.$/.test(ill.sign) && !/…|\.\.\./.test(ill.sign), `${sp} ${id}`);
        if (Nest.careGroup(sp) !== 'pero') assert.ok(!/peř|zobák|křídl|drb|drží se|v krku/i.test(`${ill.name} ${ill.acc} ${ill.sign}`) || (Nest.careGroup(sp) === 'bez' && id === 'zizen'), `${sp} ${id}: ${ill.name} ${ill.sign}`);
    }
    assert.equal(Nest.illOf('peri', 'sycek').name, 'Svědění peří');
    assert.equal(Nest.illOf('peri', 'triceratops').name, 'Svědění');
    assert.equal(Nest.illOf('zizen', 'koi').name, 'Kalná voda');
    assert.equal(Nest.illOf('zizen', 'triceratops').name, 'Žízeň');
});

test('stav hnízda: nemoc i potřeby kapra koi pod jeho jmény, sova beze změny', () => {
    const view = (sp) => {
        const v = Nest.creatureView(make({ a: { ...young(sp), sick: { zizen: DAY, peri: DAY } } }), 'a', DAY);
        return { need: Object.fromEntries(v.list.needs.map(n => [n.id, n])), ills: v.sick.map(i => i.name), mood: v.mood.text };
    };
    const koi = view('koi');
    assert.deepEqual([koi.need.voda.label, koi.need.voda.action, koi.need.cistota.action], ['Voda', 'Nová voda', 'Vyčistit']);
    assert.deepEqual(koi.ills.sort(), ['Kalná voda', 'Svědění']);
    assert.match(koi.mood, /^Nemocn(ý|á): (Svědění|Kalná voda)$/);
    const owl = view('sycek');
    assert.deepEqual([owl.need.voda.label, owl.need.voda.action, owl.need.cistota.action], ['Žízeň', 'Napojit', 'Vykoupat']);
    assert.deepEqual(owl.ills.sort(), ['Svědění peří', 'Žízeň']);
    assert.equal(view('robot').need.voda.label, 'Olej');
    // Popisky záložek se vejdou na kartu potřeby v telefonu (jedno slovo nebo devět písmen)
    for (const group of Object.values(Skupiny.SKUPINY_NEEDS)) for (const need of Object.values(group)) assert.ok(need.action.length <= 9, need.action);
});

test('zima: tučňák a tvorové pod vodou potřebu nemají a vědí proč, ostatní ano', () => {
    for (const sp of Nest.SPECIES_IDS) {
        const why = Nest.winterJoke(young(sp), DAY);
        const free = sp === 'tucnak' || Nest.isWaterSp(sp);
        assert.equal(Boolean(why), free, sp);
        assert.equal(Nest.winterNeed(young(sp)), !free, sp);
    }
    assert.match(Nest.winterJoke(young('koi'), DAY), /^Pod vodou/);
    assert.equal(Nest.winterJoke(young('koi'), '2027-07-01'), '');
});

test('odchod: kdo má křídla, odletí, kapr koi a triceratops odejdou', () => {
    assert.deepEqual(['ted', 'ona', 'on'].map(f => Nest.partWord('sycek', f)), ['odletí', 'odletěla', 'odletěl']);
    for (const sp of ['koi', 'triceratops', 'robot']) assert.deepEqual(['ted', 'ona', 'on'].map(f => Nest.partWord(sp, f)), ['odejde', 'odešla', 'odešel'], sp);
    assert.match(Nest.creatureView(make({ a: young('koi') }), 'a', '2027-01-14').warning.text, /ať neodejde\.$/);
    assert.match(Nest.creatureView(make({ a: young('sycek') }), 'a', '2027-01-14').warning.text, /ať neodletí\.$/);
});

test('zásoba: popis nemoci podle toho, kdo je v hnízdě', () => {
    const Zasoba = require('../nest-zasoba-ui.js');
    assert.match(Zasoba.purpose(Nest, 'mineralka', 'koi'), /Kalná voda poznáš takhle: Voda je dlouho nevyměněná/);
    assert.match(Zasoba.purpose(Nest, 'levandulova-koupel', 'triceratops'), /Svědění poznáš takhle: Pořád se o něco otírá/);
    assert.match(Zasoba.purpose(Nest, 'levandulova-koupel'), /Svědění peří poznáš takhle/);
});
