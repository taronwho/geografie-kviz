// Péče a nemoci podle skupiny tvora (nest-skupiny.js, docs/sovicka/148-ryba-kreveta-dinosauri.md): kdo nemá peří, nemá ho ani v textech,
// kdo žije pod vodou, nemá žízeň a v zimě chce místo tepla odhrnout sníh z ledu. Spuštění: node --test tests/nest-skupiny.test.js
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
    assert.deepEqual(of('voda'), ['axolotl', 'chobotnice', 'koi', 'konik', 'krevetka']);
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

test('zima: tučňák potřebu nemá a ví proč, ostatní ano', () => {
    for (const sp of Nest.SPECIES_IDS) {
        assert.equal(Boolean(Nest.winterJoke(young(sp), DAY)), sp === 'tucnak', sp);
        assert.equal(Nest.winterNeed(young(sp)), sp !== 'tucnak', sp);
    }
    assert.equal(Nest.winterJoke(young('tucnak'), '2027-07-01'), '');
});

test('zima pod vodou: místo tepla sníh z ledu, zdarma, bez předmětu a se stejným peříčkem jako teplo', () => {
    const day = DAY;
    const zima = (s, d) => Nest.creatureView(s, 'a', d).extras.find(x => x.id === 'zima');
    const feathers = (s) => Nest.balance(s).feathers;
    for (const sp of ['koi', 'krevetka', 'axolotl', 'chobotnice']) {
        const s = Nest.settle(make({ a: young(sp) }), day, 1).state;
        assert.equal(Nest.balance(s).items.sala, undefined, `${sp}: šálu nepotřebuje`);
        const x = zima(s, day);
        assert.deepEqual([x.action, x.card, x.free, x.feathers, x.today], ['Odhrnout', 'Odhrnout sníh z ledu', true, Nest.EXTRA_NEEDS.zima.feathers, false], sp);
        const care = (state, item) => Nest.careExtra(state, day, 'zima', item, 1, state.c.a.w);
        assert.equal(care(s, 'sala').reason, 'Tohle jde bez předmětu.');
        const done = care(s, null);
        assert.ok(done.ok, sp);
        assert.match(done.fact, /^Led je bez sněhu\./);
        assert.equal(feathers(done.state), feathers(s) + 1, `${sp}: peříčko`);
        assert.equal(zima(done.state, day).today, true);
        assert.equal(care(done.state, null).reason, 'Na dnes už hotovo.');
        assert.equal(zima(done.state, '2027-01-13').today, false, 'každý zimní den');
        assert.equal(zima(done.state, '2027-03-01'), undefined, 'na jaře ne');
    }
    // Kareta dýchá vzduch: teplo jako dřív (šála od Mudrlanta), odměna stejná
    const kareta = Nest.settle(make({ a: young('kareta') }), day, 1).state;
    assert.equal(zima(kareta, day).action, 'Zahřát');
    assert.equal(feathers(Nest.careExtra(kareta, day, 'zima', 'sala', 1, kareta.c.a.w).state), feathers(kareta) + 1);
});

test('odchod: kdo má křídla, odletí, kapr koi a triceratops odejdou', () => {
    const FORMS = ['ted', 'ona', 'on', 'ony', 'oni'];
    assert.deepEqual(FORMS.map(f => Nest.partWord('sycek', f)), ['odletí', 'odletěla', 'odletěl', 'odletěly', 'odletěli']);
    for (const sp of ['koi', 'triceratops', 'robot']) assert.deepEqual(FORMS.map(f => Nest.partWord(sp, f)), ['odejde', 'odešla', 'odešel', 'odešly', 'odešli'], sp);
    assert.match(Nest.creatureView(make({ a: young('koi') }), 'a', '2027-01-14').warning.text, /ať neodejde\.$/);
    assert.match(Nest.creatureView(make({ a: young('sycek') }), 'a', '2027-01-14').warning.text, /ať neodletí\.$/);
});

test('zásoba: popis nemoci podle toho, kdo je v hnízdě', () => {
    const Zasoba = require('../nest-zasoba-ui.js');
    assert.match(Zasoba.purpose(Nest, 'mineralka', 'koi'), /Kalná voda poznáš takhle: Voda je dlouho nevyměněná/);
    assert.match(Zasoba.purpose(Nest, 'levandulova-koupel', 'triceratops'), /Svědění poznáš takhle: Pořád se o něco otírá/);
    assert.match(Zasoba.purpose(Nest, 'levandulova-koupel'), /Svědění peří poznáš takhle/);
});
