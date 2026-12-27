// Počítání pro cíle božských vajec (docs/sovicka/139-bozska-vejce-za-cile.md): správné odpovědi podle témat ze všech her
// (statistiky.js recordOther, correctIn, spojení přes účet hlídá tests/bonus-sync.test.js), a kdo u hráče dospěl (nest.js raised, state.dch).
const test = require('node:test');
const assert = require('node:assert/strict');
const Stats = require('../statistiky.js');
const Nest = require('../nest.js');
const { readSource } = require('./source-read.js');

const today = '2026-12-27';
const ago = (n) => Nest.addDays(today, -n);

test('odpovědi z ostatních her se počítají zvlášť a Statistiky se jimi nemění', () => {
    let s = Stats.record({}, { topic: 'mytologie', category: 'recko', correct: true, mode: 'practice' }, today);
    const before = JSON.stringify({ t: s.t, m: s.m, days: s.days });
    s = Stats.recordOther(s, 'mytologie', true);
    s = Stats.recordOther(s, 'mytologie', false);
    s = Stats.recordOther(s, 'historie', true);
    assert.equal(JSON.stringify({ t: s.t, m: s.m, days: s.days }), before, 'okno Statistiky ukazuje totéž co dřív');
    assert.deepEqual(s.g, { mytologie: [2, 1], historie: [1, 1] });
    assert.equal(Stats.correctIn(s, 'mytologie'), 2);
    assert.equal(Stats.correctIn(s, 'hudba'), 0);
    assert.equal(Stats.correctIn(null, 'mytologie'), 0);
    assert.deepEqual(Stats.recordOther(s, '', true), s, 'bez tématu beze změny');
    assert.deepEqual(Stats.parse({ g: { mytologie: [3, 9], 'NE!': [1, 1], prazdne: [0, 0], x: 'nic' } }).g, { mytologie: [3, 3] }, 'poškozená data se vyčistí');
});

const adult = (sp, got, day) => ({ sp, got, hatched: got, adult: day, w: 'forest', gn: 70 });
const nest = (c, extra = {}) => Nest.settle(Nest.parse({ v: 1, seed: 's', c, ...extra }), today).state;

test('dochovaný = dospěl u hráče; kdo přišel dospělý, se nepočítá', () => {
    const s = nest({ 'v-a': adult('cap', ago(90), ago(10)), 'v-b': adult('konipas', ago(5), ago(5)), 'v-c': adult('beruska', ago(3), ago(40)) });
    assert.deepEqual(Object.keys(Nest.raised(s)), ['cap']);
    assert.deepEqual(s.dch, { cap: ago(10) }, 'zapíše se do uložení');
});

test('záznam zůstane, i když tvor odejde, a při sloučení platí dřívější den', () => {
    const s = nest({ 'v-a': adult('cap', ago(90), ago(10)) });
    const gone = Nest.parse({ ...s, c: {} });
    assert.deepEqual(Nest.raised(gone), { cap: ago(10) });
    const other = nest({}, { dch: { cap: ago(30), beruska: ago(2), nesmysl: ago(1), sokol: 'kdysi' } });
    assert.deepEqual(other.dch, { cap: ago(30), beruska: ago(2) }, 'cizí a poškozené záznamy vypadnou');
    assert.deepEqual(Nest.merge(s, other).dch, { cap: ago(30), beruska: ago(2) });
    assert.deepEqual(Nest.merge(other, s).dch, { cap: ago(30), beruska: ago(2) });
});

test('všechny hry mimo Statistiky hlásí odpověď', () => {
    const app = readSource('app.js');
    assert.match(app, /const noteModeAnswer = \(data, correct\) => \{\s*(?:if \(!data\.topic\) return;\s*)?statsOther\(data\.topic, correct\);/, 'Bleskovka, Přežití, Půlnoční výzva, svačinka, Boss a Karetní duel');
    assert.match(app, /answered: \(topic, correct\) => statsOther\(topic, correct\)/, 'Dobývání');
    assert.match(app, /learned: \(topic, correct\) => statsOther\(topic, correct\)/, 'Učit se v Hnízdě');
    assert.equal((readSource('conquest-ui.js').match(/deps\.answered\(move\.question\.topic/g) || []).length, 2, 'tah i bitva');
    assert.match(readSource('nest-ui.js'), /deps\.learned\(q\.topic/);
});
