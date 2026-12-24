// Férové domovy v Dobývání (conquest_home_sets v supabase/schema.sql, docs/DOBYVANI-KONTROLA.md): každá mapa má pro každý počet hráčů několik sad,
// domovy v sadě spolu nesousedí a hry hráčů stejné síly na modelu (scripts/dobyvani-model.js) žádný domov výrazně nezvýhodní.
// Totéž proti databázi hlídá tests/sql-conquest-kontrola.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { MAPS, shuffle, seed, rnd } = require('../scripts/dobyvani-model.js');
const { setsFromSchema, measure, oldRule } = require('../scripts/dobyvani-domovy.js');

const SETS = setsFromSchema();

test('sady domovů: každá mapa a počet hráčů, území z mapy, žádní dva sousedé, víc různých domovů', () => {
    assert.deepEqual(Object.keys(SETS).sort(), Object.keys(MAPS).sort());
    for (const [map, M] of Object.entries(MAPS)) for (let n = 2; n <= M.maxPlayers; n++) {
        const sets = SETS[map][n] || [], name = `${map} ${n}`;
        assert.ok(sets.length >= 4, `${name}: aspoň 4 sady, ne ${sets.length}`);
        assert.equal(new Set(sets.map(s => [...s].sort().join(' '))).size, sets.length, `${name}: žádná sada dvakrát`);
        for (const set of sets) {
            assert.equal(set.length, n, `${name}: ${set}`);
            assert.equal(new Set(set).size, n, `${name}: ${set}`);
            for (const h of set) { assert.ok(M.adj[h], `${name}: ${h} na mapě není`); assert.ok(!set.some(o => M.adj[h].includes(o)), `${name}: ${M.names[h]} sousedí s jiným domovem`); }
        }
    }
});

test('férovost: domov ze sady nemá v hrách hráčů stejné síly výraznou výhodu ani nevýhodu, dřívější pravidlo ji mělo', () => {
    const number = (text) => Number(text.match(/(\d+,\d+)$/)[1].replace(',', '.'));
    for (const map of Object.keys(MAPS)) {
        seed(1);
        const list = SETS[map][4], r = measure(map, 4, 1200, 'blesk', 'medium', () => shuffle(list[Math.floor(rnd() * list.length)]));
        assert.ok(number(r.best) < 1.8, `${map}: nejlepší domov ${r.best}`);
        assert.ok(number(r.worst) > 0.35, `${map}: nejhorší domov ${r.worst}`);
    }
    const before = measure('evropa', 4, 1200, 'blesk', 'medium', oldRule('evropa', 4));
    assert.ok(number(before.best) > 1.7 && number(before.worst) < 0.25, `dřív ${before.best} a ${before.worst}`);
});
