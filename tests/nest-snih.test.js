// Vánoční sníh (nest-snih.js, docs/sovicka/200-snih.md): padá jen tam, kde na obrázku opravdu leží
const test = require('node:test');
const assert = require('node:assert/strict');
const Snih = require('../nest-snih.js');
const { readSource } = require('./source-read.js');

test('sníh jen v krmítku a na kře', () => {
    assert.deepEqual(Snih.PLACES, ['krmitko']);
    assert.match(readSource('nest-ui.js'), /Snih\.PLACES\.includes\(kind\)/);
});

test('vločky padají dolů, blízké jsou větší a rychlejší, žádná se neztratí', () => {
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const all = Array.from({ length: Snih.COUNT }, () => Snih.flake(random, 300, 500)).sort((a, b) => a.z - b.z);
    assert.ok(all.at(-1).r > all[0].r * 2 && all.at(-1).v > all[0].v * 1.5);
    assert.ok(all.filter(f => f.z < 0.4).length > Snih.COUNT / 2, 'většina je vzdálená');
    const y = all[0].y;
    Snih.move(all[0], 0, 0.03, 300, 5000, random);
    assert.ok(all[0].y > y);
    for (let i = 0; i < 4000; i++) all.forEach(f => Snih.move(f, i * 0.05, 0.05, 300, 500, random));
    all.forEach(f => assert.ok(f.x > -20 && f.x < 320 && f.y > -20 && f.y < 520, JSON.stringify(f)));
});

test('vítr se mění a nikdy není vichřice', () => {
    const values = Array.from({ length: 600 }, (_, i) => Snih.wind(i / 2));
    assert.ok(Math.min(...values) < -5 && Math.max(...values) > 8 && Math.max(...values.map(Math.abs)) < 25);
});
