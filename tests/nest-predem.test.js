// Obrázky Hnízda předem (nest-predem.js, docs/sovicka/52-obrazky-predem.md): seznam adres, které okna Hnízda ukazují, a stahování
// po několika naráz
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Predem = require('../nest-predem.js');

const D0 = '2026-11-01';
const at = (n) => Nest.addDays(D0, n);
const fresh = () => Nest.acceptOffer(Nest.emptyState('dev1'), D0, 1).state;
const give = (state, items, key, day) => { const s = JSON.parse(JSON.stringify(state)); s.g[key] = { d: day, i: items }; return s; };
const warmEgg = (state, n) => {
    let s = state;
    for (let i = 0; i < n; i++) {
        s = give(s, { decka: 1 }, `test|decka|${i}`, at(i));
        const r = Nest.care(s, at(i), 'teplo', 'decka', 10);
        assert.ok(r.ok, r.reason);
        s = r.state;
    }
    return s;
};
const exists = (url) => fs.existsSync(path.join(__dirname, '..', url));
const LES = (tod) => [`${Nest.ART}/sovi-les-${tod}.webp`];

test('vejce doma: obrázek, maska barvy, maska scény a pozadí místa první, pak předměty; všechny soubory existují', () => {
    const s = fresh();
    const list = Predem.urls(Nest, s, 'den', LES);
    const c = s.c[Nest.nestId(s)];
    const egg = Nest.eggArt(c.eg.s);
    assert.equal(list[0], egg);
    assert.ok(list.includes(egg.replace(/\.webp$/, '-skorapka.webp')));
    assert.ok(list.includes(Nest.maskArt(egg)));
    assert.ok(list.includes(`${Nest.ART}/hnizdo-den.webp`));
    assert.ok(list.indexOf(`${Nest.ART}/hnizdo-den.webp`) < list.indexOf(Nest.itemArt(Nest.ITEM_IDS[0])), 'domov před předměty');
    for (const id of Nest.ITEM_IDS) assert.ok(list.includes(Nest.itemArt(id)), id);
    assert.equal(list.some(url => /sovi-les/.test(url)), false, 'prázdný les: bez pozadí lesa');
    assert.deepEqual(list.filter(url => !exists(url)), []);
    assert.equal(new Set(list).size, list.length, 'bez opakování');
});

test('vylíhnutý tvor: tělo, výrazy, mrknutí, křídla a masky scény; sova v lese jen tělo a pozadí lesa', () => {
    let s = Nest.hatch(warmEgg(fresh(), 7), at(7), 'Pírko', 20).state;
    const id = Nest.nestId(s);
    const c = s.c[id];
    const look = Nest.lookOf(c);
    const phase = Nest.phaseOf(c);
    let list = Predem.urls(Nest, s, 'noc', LES);
    for (const face of ['base', ...Predem.FACES]) assert.ok(list.includes(Nest.owlArt(look, phase, face)), face);
    assert.ok(list.includes(Nest.maskArt(Nest.owlArt(look, phase))));
    assert.ok(list.includes(`${Nest.ART}/hnizdo-noc.webp`));
    assert.deepEqual(list.filter(url => !exists(url)), []);
    // Tentýž tvor v lese: jen tělo (malý obrázek na větvi), k tomu pozadí lesa
    s = JSON.parse(JSON.stringify(s));
    s.c[id].w = 'forest';
    list = Predem.urls(Nest, s, 'noc', LES);
    assert.ok(list.includes(Nest.owlArt(look, phase)));
    assert.equal(list.includes(Nest.owlArt(look, phase, 'velke')), false);
    assert.ok(list.includes(`${Nest.ART}/sovi-les-noc.webp`));
    assert.equal(list.includes(`${Nest.ART}/hnizdo-noc.webp`), false, 'prázdné hnízdo: bez pozadí');
});

test('prázdný stav nic, seznam nejvýš MAX adres', () => {
    assert.deepEqual(Predem.urls(Nest, null, 'den'), []);
    assert.deepEqual(Predem.urls(Nest, Nest.emptyState('dev1'), 'den').filter(url => !/predmet-|babicka/.test(url)), []);
    assert.ok(Predem.urls(Nest, fresh(), 'den').length <= Predem.MAX);
});

test('stahování: všechny adresy, nejvýš 3 naráz, s nízkou prioritou, chyby nevadí', async () => {
    const list = Array.from({ length: 10 }, (_, i) => `a${i}.webp`);
    let running = 0;
    let peak = 0;
    const seen = [];
    await Predem.warm(list, (url, init) => {
        seen.push([url, init.priority]);
        running++;
        peak = Math.max(peak, running);
        return new Promise(resolve => setTimeout(resolve, 5)).then(() => {
            running--;
            if (url === 'a3.webp') throw new Error('síť');
            return { ok: url !== 'a4.webp', blob: async () => null };
        });
    });
    assert.deepEqual(seen.map(([url]) => url).sort(), [...list].sort());
    assert.ok(seen.every(([, priority]) => priority === 'low'));
    assert.equal(peak, 3);
});

test('otisk seznamu: stejný seznam stejný otisk, jiný jiný', () => {
    assert.equal(Predem.sign(['a', 'b']), Predem.sign(['a', 'b']));
    assert.notEqual(Predem.sign(['a', 'b']), Predem.sign(['a', 'c']));
    assert.match(Predem.sign(['a']), /^1:[0-9a-z]+$/);
});
