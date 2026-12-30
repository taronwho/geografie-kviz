// Symboly schopností na kartách Karetního duelu (duel-symboly.js, docs/sovicka/85-karetni-duel.md oddíl 85.41): každá schopnost má svůj
// symbol, na poli zůstane jen to, co ještě platí, stejný symbol je v detailu u své věty a všechny vysvětluje návod.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../duel-katalog.js');
const Texty = require('../duel-texty.js');
const Symboly = require('../duel-symboly.js');
const Karta = require('../duel-karta-ui.js');
const Navod = require('../duel-navod-ui.js');

const ROOT = path.join(__dirname, '..');
const mark = (b) => [(b.ne ? '!' : '') + b.sym, ...b.c.map(c => (c.ne ? '!' : '') + c.i + c.n)].join(' ');
const marks = (card) => Symboly.list(card).map(mark);
const onField = (id, more = {}) => { const s = K.SPECIES[id]; return { id, a: s.a, h: s.h, m: s.h, kw: [...s.kw], ...more }; };

test('Symboly: každá schopnost, Pomůcka, Prostředí a Lest má symbol a ten má obrázek', () => {
    for (const file of Object.values(Symboly.FILES)) assert.ok(fs.existsSync(path.join(ROOT, `icons/duel/${file}.webp`)), file);
    assert.deepEqual(Object.keys(Symboly.TRAITS).sort(), Object.keys(Texty.TRAITS).sort(), 'všechny vlastnosti');
    assert.deepEqual(Object.keys(Symboly.CARDS).sort(), [...K.OTHER_IDS, ...K.DIVINE_IDS].sort(), 'všechny ostatní karty');
    for (const [id, parts] of Object.entries(Texty.EFFECTS)) {
        assert.equal(Symboly.EFFECTS[id].length, parts.length, `${id}: účinky jeden ku jedné`);
        // Bez vlastního symbolu smí být jen lov (terč se bere z katalogu) a druhá věta o tomtéž (Oko)
        Symboly.EFFECTS[id].forEach((x, i) => assert.ok(x || K.SPECIES[id].ab.hunt || (i > 0 && !parts[i].s), `${id} ${i}`));
    }
    for (const id of [...K.SPECIES_IDS, ...K.OTHER_IDS, ...K.DIVINE_IDS]) {
        const list = Symboly.list({ id });
        assert.ok(list.length >= 1 && list.length <= 3, `${id}: ${list.map(mark)}`);
        assert.equal(new Set(list.map(mark)).size, list.length, `${id}: žádný symbol dvakrát`);
        for (const b of list) { assert.ok(Symboly.FILES[b.sym], b.sym); assert.ok(b.c.length <= 2); b.c.forEach(c => assert.ok(!c.i || Symboly.FILES[c.i], `${id}: ${c.i}`)); }
    }
});

test('Symboly: čísla v rohu jsou čísla z katalogu', () => {
    for (const id of K.SPECIES_IDS) {
        const { ab } = K.SPECIES[id];
        const list = marks({ id });
        if (ab.hunt) assert.ok(list.includes(`terc ${ab.hunt.join(' ')}`), `${id}: terč s kořistí`);
        const v = ab.vedeni;
        if (v) assert.ok(list.includes(['spravne', v.atk && `utok${v.atk}`, v.hp && `vydrz${v.hp}`, v.draw && `karta${v.draw}`, v.heroHp && `koruna${v.heroHp}`].filter(Boolean).join(' ')), `${id}: ${list}`);
        else assert.ok(!list.some(x => x.startsWith('spravne')), id);
    }
    // Číslo v symbolu musí být i ve větě, kterou zastupuje
    for (const id of [...K.SPECIES_IDS, ...K.OTHER_IDS, ...K.DIVINE_IDS]) for (const b of Symboly.list({ id })) for (const { n } of b.c) if (b.title && /^\d$/.test(n)) assert.ok(b.title.includes(n), `${id}: ${n} v „${b.title}“`);
});

test('Symboly: na poli zůstane jen to, co ještě platí', () => {
    assert.deepEqual(marks({ id: 'jezura' }), ['stit 2', 'ostny 1']);
    assert.deepEqual(marks(onField('jezura')), ['stit 2', 'ostny 1']);
    assert.deepEqual(marks(onField('jezura', { kw: [] })), ['ostny 1'], 'po útoku se už nesvine');
    assert.deepEqual(marks({ id: 'virginsky' }), ['blesk !koruna', 'prorazi']);
    assert.deepEqual(marks(onField('virginsky')), ['prorazi'], 'útok hned po zahrání už neplatí');
    assert.deepEqual(marks({ id: 'hyl' }), ['spravne koruna3']);
    assert.deepEqual(marks(onField('hyl')), [], 'bonus za odpověď proběhl');
    assert.deepEqual(marks({ id: 'dracek' }), ['kridlo', 'plamen 1']);
    assert.deepEqual(marks(onField('dracek')), ['kridlo'], 'dech proběhl při zahrání, útok přes Hlídku zůstal');
    assert.deepEqual(marks(onField('fenix')), ['zivot']);
    assert.deepEqual(marks(onField('fenix', { rb: false })), [], 'Fénix už se vrátil');
    // Znovu skrytý tvor má jeden keř se šipkou, ne dva
    assert.deepEqual(marks({ id: 'chameleon' }), ['skryty znovu', 'terc bezob']);
    for (const id of K.EGG_IDS) assert.deepEqual(marks({ id }), []);
});

test('Symboly na kartě: v ruce pod cenou, na poli nahoře, měsíc jen na poli, u celého vysvětlení žádné', () => {
    const has = (html) => (html.match(/<span class="dk-umi[^>]*>/) || [''])[0];
    for (const id of K.SPECIES_IDS) {
        assert.match(has(Karta.face({ id })), /class="dk-umi" data-n="[123]" aria-hidden="true"/, id);
        assert.equal(has(Karta.face({ id }, { plain: true })), '', id);
        assert.equal(/dk-umi-pole/.test(Karta.face(onField(id), { cost: false, states: true })), marks(onField(id)).length > 0, id);
        assert.doesNotMatch(Karta.face({ id }), / style=/);
    }
    assert.doesNotMatch(Karta.face({ id: 'kalous', na: true }), /stav-spanek/);
    assert.match(Karta.face(onField('kalous', { na: true }), { states: true }), /stav-spanek/);
    // Bonus po odpovědi: svítí, nebo zešedne. Ostatní symboly ne
    assert.match(Karta.face({ id: 'sycek' }, { bonus: 'on' }), /class="ds ds-bonus ds-on"/);
    assert.match(Karta.face({ id: 'sycek' }, { bonus: 'off' }), /class="ds ds-bonus ds-off"/);
    assert.doesNotMatch(Karta.face({ id: 'kalous' }, { bonus: 'off' }), /ds-off/);
});

test('Symboly v detailu: u věty je stejný symbol jako na kartě', () => {
    for (const id of [...K.SPECIES_IDS, ...K.OTHER_IDS, ...K.DIVINE_IDS]) {
        const html = Karta.detail({ id });
        for (const b of Symboly.list({ id })) {
            const [open, body] = Symboly.one({ ...b, title: '' }).match(/^<span class="[^"]*"( data-ds.*)$/).slice(0, 2);
            assert.ok(html.includes(body), `${id}: ${mark(b)} chybí v detailu (${open})`);
        }
    }
});

test('Symboly: návod vysvětlí každý symbol, krátce a bez zakázaných slov', () => {
    const page = Navod.PAGES.find(p => p.id === 'symboly');
    const art = page.art({});
    const known = new Set(Symboly.SYMBOLS.map(s => s.mark.split(' ')[0]));
    for (const id of [...K.SPECIES_IDS, ...K.OTHER_IDS, ...K.DIVINE_IDS]) for (const b of Symboly.list({ id })) assert.ok(known.has((b.ne ? '!' : '') + b.sym) || known.has(b.sym), `${id}: ${b.sym}`);
    for (const { name, text } of Symboly.SYMBOLS) {
        assert.ok(art.includes(`<b>${name}.</b> ${text}`), name);
        assert.match(text, /^\p{Lu}.*\.$/u);
        assert.doesNotMatch(text, /…|\.\.\.|;|\(|zraněn|zásah|vyléč|aura/i, name);
        assert.ok(text.length <= 105, `${name}: ${text.length}`);
    }
});
