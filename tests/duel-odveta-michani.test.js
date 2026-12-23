// Míchání balíčků před Odvetou nad databází v paměti (tests/duel-lide-pamet.js): případy jsou v tests/duel-odveta-pripady.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Pamet = require('./duel-lide-pamet.js');
const { world, cases } = require('./duel-odveta-pripady.js');

for (const [name, run] of Object.entries(cases)) test(`odveta: ${name}`, async () => run(await world(Pamet.open())));

test('odveta: databáze před aktualizací 102 na 103 nové funkce ani parametr nezná', async () => {
    const db = Pamet.open();
    const w = await world(db);
    const { a, b, hra } = await w.pair();
    db.set('schema', 102);
    assert.deepEqual(await w.look(a, hra), { ja: false, on: false, do: 60000, hra: null });
    for (const call of [w.chci(a, hra), w.hrat(a, hra), w.pryc(a, hra)]) await assert.rejects(call, (e) => e.code === 'PGRST202');
    await w.chci(a, hra, {});
    assert.ok((await w.chci(b, hra, {})).hra);
});
