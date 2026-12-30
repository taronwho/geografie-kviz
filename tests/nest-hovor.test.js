// Hlášky tvorů při klepání a svěření po dlouhém klepání (nest-hovor.js, docs/sovicka/201-hovor.md)
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Hovor = require('../nest-hovor.js');

test('každý druh má skupinu hlášek, bez skupiny jen ptakopysk a ježura', () => {
    const none = Object.keys(Nest.SPECIES).filter(sp => !Hovor.groupOf(Nest, sp));
    assert.deepEqual(none.sort(), ['jezura', 'ptakopysk']);
    assert.equal(Hovor.groupOf(Nest, 'sycek'), 'sova');
    assert.equal(Hovor.groupOf(Nest, 'koi'), 'voda');
    assert.equal(Hovor.groupOf(Nest, 'tucnak'), 'ptak');
    assert.equal(Hovor.groupOf(Nest, 'rohatka'), 'vlhko');
});

test('hlášky jsou krátké, houká jen sova', () => {
    for (const [group, list] of Object.entries(Hovor.CALLS)) for (const text of list) {
        assert.ok(text.length <= 17, text);
        if (group !== 'sova') assert.doesNotMatch(text, /^h[uú]/i, text);
    }
    const seen = [], said = new Set();
    for (let i = 0; i < 200; i++) { const text = Hovor.call(Nest, 'koi', Nest.petCall ? Nest.petCall('koi') : 'Blub!', seen); assert.notEqual(text, seen[1]); said.add(text); }
    assert.ok(said.size >= 14, `jen ${said.size}`);
});

test('zajímavost je celá ze SPECIES.fact, po částech a nic se neztratí', () => {
    for (const [sp, s] of Object.entries(Nest.SPECIES)) {
        const parts = Hovor.factParts(s.fact);
        assert.equal(parts.join(' '), s.fact, sp);
        parts.forEach(text => assert.ok(text.length <= 290, `${sp}: ${text.length}`));
    }
});

test('svěření: zajímavosti i pocity, neopakují se hned, božský tvor nežertuje', () => {
    const seen = [], facts = new Set(), feelings = new Set();
    let last = '';
    for (let i = 0; i < 300; i++) {
        const told = Hovor.confide(Nest, 'chameleon', { pers: 'mlsna', seen });
        assert.notEqual(told.text, last);
        last = told.text;
        (Hovor.factParts(Nest.SPECIES.chameleon.fact).includes(told.text) ? facts : feelings).add(told.text);
    }
    assert.ok(facts.size >= 2 && feelings.size >= 15, `${facts.size} ${feelings.size}`);
    for (let i = 0; i < 40; i++) assert.match(Hovor.confide(Nest, 'pchanku').who, /o svém druhu/);
});

test('věty jsou stručné a bez rodu', () => {
    for (const text of Object.values(Hovor.FEELINGS).flat()) {
        assert.ok(text.length <= 90, text);
        assert.doesNotMatch(text, /\b(rád|ráda|sám|sama|jsem [a-zá-ž]+l[a]?|bych [a-zá-ž]+l[a]?|smutný|smutná)\b/, text);
    }
});
