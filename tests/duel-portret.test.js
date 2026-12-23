// Karetní duel: portréty hrdinů v kroužku (duel-portret-ui.js, duel-portrety.js, docs/sovicka/85-karetni-duel.md, oddíl 85.34). Hýlek byl
// v kroužku posunutý ke kraji, protože všechny druhy měly stejný výřez (nahlášeno 23. 12. 2026).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const Nest = require('../nest.js');
const K = require('../duel-katalog.js');
const Portrety = require('../duel-portrety.js');
const Portret = require('../duel-portret-ui.js');

const ROOT = path.join(__dirname, '..');
const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
const viewOf = (html) => /viewBox="([^"]+)"/.exec(html)[1];

test('každý druh má výřez pro všech pět fází a hrdina ho dostane', () => {
    assert.deepEqual(Object.keys(Portrety.WINDOWS).sort(), Object.keys(Nest.SPECIES).sort());
    for (const [sp, list] of Object.entries(Portrety.WINDOWS)) {
        assert.equal(list.length, 5, sp);
        list.forEach(([x, y, side], i) => {
            assert.ok(side >= 230 && side <= 480, `${sp} ${i + 1}: strana ${side}`);
            assert.ok(x + side / 2 > 90 && x + side / 2 < 422 && y > -120 && y + side / 2 < 440, `${sp} ${i + 1}: střed v obrázku`);
            assert.equal(viewOf(Portret.meFace({ sp, phase: i + 1 })), `${x} ${y} ${side} ${side}`, sp);
        });
    }
    // Fáze 6 (starší dospělý) a chybějící fáze se kreslí jako dospělý
    assert.equal(viewOf(Portret.meFace({ sp: 'hyl', phase: 6 })), viewOf(Portret.meFace({ sp: 'hyl', phase: 5 })));
    assert.equal(viewOf(Portret.meFace({ sp: 'hyl' })), viewOf(Portret.meFace({ sp: 'hyl', phase: 5 })));
});

test('výřezy odpovídají obrázkům (scripts/duel-portrety.py --kontrola)', { timeout: 300000 }, () => {
    const done = spawnSync('python3', [path.join(ROOT, 'scripts', 'duel-portrety.py'), '--kontrola'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.ifError(done.error);
    assert.equal(done.status, 0, `${done.stdout}${done.stderr}`);
});

test('na ploše má portrét vrstvy pro mrkání a výrazy, jinde jen základ', () => {
    for (const sp of Object.keys(Nest.SPECIES)) for (const phase of [1, 3, 5]) {
        const live = Portret.meFace({ sp, phase }, '', { live: true });
        for (const name of ['zavrene', 'smutne', 'stastne']) assert.match(live, new RegExp(`<g class="du-por-${name}">`), `${sp} ${phase} ${name}`);
        for (const src of hrefs(live)) assert.ok(fs.existsSync(path.join(ROOT, src)), src);
        assert.equal(hrefs(Portret.meFace({ sp, phase })).length, 1, 'mimo plochu se výrazy nestahují');
    }
    // Obarvený tvor má i výrazy ve své barvě
    const col = Portret.meFace({ sp: 'hyl', phase: 5, look: 'hyl~koralova' }, '', { live: true });
    assert.ok(hrefs(col).every(src => src.endsWith('-koralova.webp')), hrefs(col).join(' '));
    for (const id of [...Object.keys(K.BOTS), '']) {
        const live = Portret.foeFace(id, '', { live: true });
        assert.equal(hrefs(live).length, 3, id);
        for (const src of hrefs(live)) assert.ok(fs.existsSync(path.join(ROOT, src)), src);
    }
    const owl = Portret.meFace({ name: 'Mudrlant' }, '', { live: true });
    assert.equal(hrefs(owl).length, 3);
    for (const src of hrefs(owl)) assert.ok(fs.existsSync(path.join(ROOT, src)), src);
});

test('stálý výraz v okně výsledku a žádný inline styl (CSP)', () => {
    const won = Portret.meFace({ sp: 'sycek', phase: 5 }, 'du-mini', { mood: 'stastne' });
    assert.match(won, /^<span class="du-face du-mini" data-mood="stastne">/);
    assert.equal(hrefs(won).length, 2);
    for (const html of [won, Portret.foeFace('usacek', '', { live: true, mood: 'smutne' })]) assert.doesNotMatch(html, / style="|<img/);
});

test('mrknutí a výraz po zásahu: smutný má přednost, sám zmizí a konec hry vše zastaví', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    global.document = { hidden: false };
    t.after(() => { delete global.document; });
    const make = () => { const names = new Set(); const group = { dataset: {}, querySelectorAll: () => [] }; return { dataset: {}, names, group, querySelector: () => group, classList: { add: (n) => names.add(n), remove: (n) => names.delete(n) } }; };
    const els = [make(), make()];
    const life = Portret.create(side => els[side]);
    life.start();
    const winks = [0, 0];
    for (let i = 0; i < 400; i++) { const was = els.map(el => el.names.has('du-mrk')); t.mock.timers.tick(50); els.forEach((el, side) => { if (!was[side] && el.names.has('du-mrk')) winks[side] += 1; }); }
    assert.ok(winks.every(n => n >= 3 && n <= 9), `za 20 s mrknou oba několikrát (${winks})`);
    assert.equal(els[0].group.dataset.ready, '1', 'vrstva se ukáže, až když je stažená');
    life.mood(0, 'smutne', 1900);
    life.mood(0, 'stastne', 1300);
    life.mood(1, 'stastne', 1300);
    assert.deepEqual(els.map(el => el.dataset.mood), ['smutne', 'stastne']);
    t.mock.timers.tick(1400);
    assert.deepEqual(els.map(el => el.dataset.mood), ['smutne', undefined]);
    t.mock.timers.tick(600);
    assert.equal(els[0].dataset.mood, undefined);
    life.stop();
    els.forEach(el => el.names.clear());
    t.mock.timers.tick(20000);
    assert.ok(els.every(el => !el.names.size), 'po odchodu z hry se nemrká');
});
