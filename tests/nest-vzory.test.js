// Sbírka vzorů na vejce (docs/sovicka/195-vzory-na-vejce.md): ceny, vlastnictví, odměny za témata, vzory z truhel a přemalování
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Core = require('../quiz-core.js');
const { PATTERNS, PATTERN_IDS, COLORED, SHAPES, TOPICS, CHEST, TOPIC_STARS, TOPIC_KNOWN, keyOf } = Nest.Vzory;
const ROOT = path.join(__dirname, '..');
const DAY = '2027-01-02';
const withFeathers = (f) => Nest.parse({ v: 1, start: '2026-12-01', seed: 'zkouska', c: { p: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: '2026-12-01', hatched: '2026-12-08', w: 'nest', at: 1 } }, g: f ? { 'dar|zkouska': { d: '2026-12-01', f, i: {} } } : {} });
const egg = (over = {}, re = {}) => ({ eg: { s: 'ovalne-hladke', c: 'modra' }, sp: '', got: DAY, w: 'sklad', st: DAY, re: { s: 'sycek', t: 'bezne', n: 0, k: 0, p: 0, v: 1, ...re }, ...over });

test('vzory: 5 základních, 20 za 120 až 400, 12 luxusních, 16 za témata a 4 z truhel; každý má obrázek a jméno', () => {
    const by = (fn) => PATTERN_IDS.filter(id => fn(PATTERNS[id])).length;
    assert.equal(by(p => p.from === 'zaklad'), 5);
    assert.deepEqual([120, 250, 400].map(price => by(p => p.price === price)), [7, 7, 6]);
    assert.deepEqual([800, 1200, 2000].map(price => by(p => p.price === price && p.lux)), [4, 4, 4]);
    assert.equal(by(p => p.from === 'tema'), 16);
    assert.equal(CHEST.length, 4);
    const names = PATTERN_IDS.map(id => Nest.eggPatternName(`ovalne-${id}`));
    assert.equal(new Set(names).size, PATTERN_IDS.length, 'každý vzor má vlastní jméno');
    for (const id of PATTERN_IDS) if (id !== 'hladke') assert.ok(fs.existsSync(path.join(ROOT, `icons/hnizdo/nater-${id}.webp`)), id);
    assert.equal(Nest.repaintShapes().length, PATTERN_IDS.length);
    assert.ok(Nest.repaintShapes().every((s, i) => Nest.Nater.patternOf(s) === PATTERN_IDS[i]));
});

test('vzory: témata sedí na témata hry a hvězdičku Mistrovství', () => {
    assert.equal(Core.MASTERY_STEPS[TOPIC_STARS - 1], TOPIC_KNOWN);
    const ids = fs.readdirSync(path.join(ROOT, 'topics')).filter(f => f.endsWith('.js') && !f.includes('-')).map(f => f.slice(0, -3));
    for (const topic of Object.keys(TOPICS)) assert.ok(ids.includes(topic), topic);
    assert.equal(new Set(Object.values(TOPICS)).size, 16);
});

test('vzory: koupě jednou, napořád a jen za dost peříček', () => {
    const s = withFeathers(300);
    const before = Nest.balance(s).feathers;
    const a = Nest.buyPattern(s, 'krajkove', DAY);
    assert.equal(a.ok, true);
    assert.equal(Nest.balance(a.state).feathers, before - 250);
    assert.equal(Nest.ownsPattern(Nest.parse(JSON.parse(JSON.stringify(a.state))), 'krajkove'), true);
    assert.equal(Nest.ownsPattern(s, 'krajkove'), false);
    assert.equal(Nest.buyPattern(a.state, 'krajkove', DAY).ok, false);
    assert.equal(Nest.buyPattern(a.state, 'draci', DAY).ok, false, 'málo peříček');
    for (const id of ['hudebni', 'lisci', 'hladke', 'neznamy', '__proto__']) assert.equal(Nest.buyPattern(withFeathers(9000), id, DAY).ok, false, id);
});

test('vzory: sloučení dvou zařízení nechá vzory z obou', () => {
    const s = withFeathers(3000);
    const a = Nest.buyPattern(s, 'pavi', DAY).state;
    const b = Nest.buyPattern(s, 'draci', DAY).state;
    const m = Nest.merge(a, b, DAY);
    assert.equal(Nest.ownsPattern(m, 'pavi') && Nest.ownsPattern(m, 'draci'), true);
});

test('vzory: téma od 4. hvězdičky, i zpětně, každé jednou', () => {
    const s = withFeathers(0);
    assert.deepEqual(Nest.topicPatterns(s, { hudba: 3 }, DAY).ids, []);
    const a = Nest.topicPatterns(s, { hudba: 4, sport: 5, film: 1 }, DAY);
    assert.deepEqual([...a.ids].sort(), ['hudebni', 'sportovni']);
    assert.deepEqual(Nest.topicPatterns(a.state, { hudba: 5, sport: 5 }, DAY).ids, []);
});

test('vzory: z truhly padají jen čtyři určené a nikdy podruhé', () => {
    let s = withFeathers(0);
    const got = [];
    for (let i = 0; i < 400; i++) {
        const r = Nest.chestReward(s, { today: DAY, id: `zkus-${i}`, seed: 'zkouska', gold: i % 2 === 0 });
        s = r.state;
        if (r.grant && r.grant.pattern) got.push(r.grant.pattern);
    }
    assert.deepEqual([...got].sort(), [...CHEST].sort());
    assert.ok(CHEST.every(id => Nest.ownsPattern(s, id)));
});

test('vzory: přemalovat jde jen vlastním vzorem, vzor je zdarma a platí se barva', () => {
    const s = withFeathers(1000);
    s.c.e = egg();
    const st = Nest.parse(s);
    assert.equal(Nest.realRepaint(st, 'e', { s: 'ovalne-draci', c: 'modra' }).ok, false);
    const own = Nest.buyPattern(st, 'krajkove', DAY).state;
    const a = Nest.realRepaint(own, 'e', { s: 'ovalne-krajkove', c: 'modra' });
    assert.equal(a.price, 20);
    const b = Nest.realRepaint(a.state, 'e', { s: 'kulate-puntikate', c: 'modra' });
    assert.equal(b.ok && b.price, 0);
    assert.equal(Nest.realRepaint(b.state, 'e', { s: 'ovalne-krajkove', c: 'zlata' }).price, 20);
});

test('vzory: vzor, který vejce má teď, jde ponechat při změně barvy, a vejce z doby před sbírkou vzor daruje', () => {
    const s = withFeathers(100);
    s.c.e = egg({ eg: { s: 'ovalne-pavi', c: 'modra' } }, { n: 1 });
    assert.equal(Nest.realRepaint(Nest.parse(s), 'e', { s: 'ovalne-pavi', c: 'zlata' }).ok, true);
    assert.equal(Nest.ownsPattern(Nest.settle(Nest.parse(s), DAY, Date.now()).state, 'pavi'), false, 'nové vejce vzor nedává');
    s.c.e.got = '2026-12-30';
    s.c.e.st = '2026-12-30';
    assert.equal(Nest.ownsPattern(Nest.settle(Nest.parse(s), DAY, Date.now()).state, 'pavi'), true);
});

test('vzory: plné barvy se kreslí beze změny barvy a v losu vajec nejsou', () => {
    for (const id of COLORED) {
        const layers = Nest.eggLayers({ s: `ovalne-${id}`, c: 'zlata', o: 'sycek' });
        assert.equal(layers[1].color, '#808080', id);
        assert.match(Nest.lookArt({ s: `ovalne-${id}`, c: 'zlata' }), /vejce-ovalne-hladke\.webp$/);
    }
    for (let i = 0; i < 3000; i++) assert.ok(!Object.hasOwn(SHAPES, Nest.eggSpec ? Nest.eggSpec('x', `k${i}`, 'vzacne').s : ''));
    assert.match(keyOf('draci'), /^[a-z0-9|:-]{1,90}$/);
});
