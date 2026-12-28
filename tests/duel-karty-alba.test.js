// Karetní duel, karty z alba na ploše (docs/sovicka/85-karetni-duel.md, oddíl 85.28): každý styl karty má změřenou polohu tvora
// a vlastního jména (scripts/duel-karty-mereni.js), jednotný proužek jméno neřízne a v nízké podobě v ruce je vidět celý tvor.
// K tomu klíče mezipaměti, podpis vlastní karty a Základní styl půjčených karet.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../duel-katalog.js');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');
const Alba = require('../duel-karta-alba-ui.js');
const Karta = require('../duel-karta-ui.js');
const M = require('../scripts/duel-karty-mereni.json');
const P = require('./duel-prohlizec.js');

const CSS = fs.readFileSync(path.join(__dirname, '../src/input.css'), 'utf8');
const W = 20; // karta má 20 × 28 em
const H = 28;
const LOW_H = 13.4; // výška okna nad proužkem v ruce o dvou řadách
const rule = (selector) => { const at = CSS.indexOf(`\n${selector} {`); assert.ok(at >= 0, `v CSS chybí ${selector}`); return CSS.slice(at, CSS.indexOf('}', at)); };

test('každý styl karty je změřený a má svou polohu v ruce', () => {
    assert.deepEqual(Object.keys(M).sort(), [...Cards.STYLE_IDS].sort(), 'scripts/duel-karty-mereni.json: pustit node scripts/duel-karty-mereni.js');
    for (const id of Cards.STYLE_IDS) assert.ok((id in Alba.PLACE) !== (id in Alba.LOW), `${id}: právě jedna z poloh MISTA a LOW v duel-karta-alba-ui.js`);
    for (const id of [...Object.keys(Alba.PLACE), ...Object.keys(Alba.LOW), ...Object.keys(Alba.ZOOM)]) assert.ok(Cards.STYLE_IDS.includes(id), `${id} je styl karty`);
    for (const line of Alba.cssRules()) assert.ok(CSS.includes(line), `src/input.css: ${line}`);
});

test('jednotný proužek: na všech kartách stejný a vlastní jméno je celé vidět, nebo celé zakryté', () => {
    const strip = rule('.dk-name');
    const top = Number(strip.match(/top: ([\d.]+)em/)[1]);
    const height = Number(strip.match(/height: ([\d.]+)em/)[1]);
    for (const [id, m] of Object.entries(M)) {
        const zoom = Alba.ZOOM[id] || 1;
        const [from, to] = [m[4] * H * zoom, m[5] * H * zoom];
        assert.ok(to <= top + 0.02 || (from >= top - 0.02 && to <= top + height + 0.02), `${id}: jméno ${from.toFixed(2)} až ${to.toFixed(2)} em, proužek ${top} až ${top + height}`);
        // 0,2 em = nejvýš jeden bod okraje samolepky na největší kartě hry (styl Polární záře má 0,12)
        assert.ok(m[3] * H * zoom <= top + 0.2, `${id}: proužek nezakrývá tvora`);
    }
    // Barva, tvar, výška ani poloha nezávisí na stylu, druhu karty ani na světlém a tmavém režimu
    for (const [, selector] of CSS.matchAll(/(?:^|[\n},])\s*([^{}\n,]*\.dk-name[^{}\n,]*)(?=[,{])/g)) {
        assert.ok(!/data-style|data-alb|data-up|dk-o\b|dk-o-/.test(selector), `proužek je jednotný: ${selector}`);
    }
    for (const block of CSS.split('@media (prefers-color-scheme: dark)').slice(1)) {
        const dark = block.slice(0, block.indexOf('\n}'));
        assert.ok(!dark.includes('.dk-name'), 'proužek nemá tmavou verzi');
    }
    const strips = [...Object.keys(K.SPECIES), ...Object.keys(K.OTHERS), ...Object.keys(K.TOKENS)].map(id => Karta.face({ id }).match(/<span class="dk-name"><b class="dk-s\d dk-c\d">[^<]+<\/b><\/span>/g));
    for (const found of strips) assert.equal(found && found.length, 1);
});

test('ruka o dvou řadách ukazuje část karty, kde je celý tvor, a jméno na kartě neřízne', () => {
    assert.match(rule('.du-hand[data-rows="2"] .du-h'), /var\(--du-w\) \* 0\.41\) - 8px\) \/ 2/, 'výška ruky se změnila: přeměřit LOW_H a polohy');
    for (const [id, m] of Object.entries(M)) {
        const [zoom, left, top] = Alba.LOW[id] || [Alba.ZOOM[id] || 1, -((Alba.ZOOM[id] || 1) - 1) * W / 2, -Alba.PLACE[id] / 2];
        const y = (part) => part * H * zoom + top;
        const x = (part) => part * W * zoom + left;
        assert.ok(y(m[1]) >= -0.15 && y(m[3]) <= LOW_H + 0.15, `${id}: tvor ${y(m[1]).toFixed(1)} až ${y(m[3]).toFixed(1)} em z ${LOW_H}`);
        // Cestovní pas má tvora podruhé na okraji jako vodoznak, portrét vlevo je vidět celý
        if (id !== 'pas') assert.ok(x(m[0]) >= 0 && x(m[2]) <= W, `${id}: tvor do šířky ${x(m[0]).toFixed(1)} až ${x(m[2]).toFixed(1)}`);
        const [from, to] = [y(m[4]), y(m[5])];
        for (const edge of [0, LOW_H]) assert.ok(!(from < edge - 0.12 && to > edge + 0.12), `${id}: okraj ${edge} řízne jméno (${from.toFixed(2)} až ${to.toFixed(2)})`);
    }
});

test('vlastní karta: styl, jméno a barva z Hnízda, podpis se změní jen s kartou', () => {
    const nest = P.nestOf(2);
    nest.c.t0.card = 'zlato';
    const state = Nest.parse(nest);
    const card = { id: state.c.t0.sp, src: 'tvor', ref: 't0' };
    const sign = Alba.signOf(state, card, P.DAY);
    assert.match(sign, /^zlato\./);
    assert.equal(Alba.signOf(Nest.parse(nest), card, P.DAY), sign, 'stejná karta, stejný podpis');
    nest.c.t0.name = 'Jiné';
    assert.notEqual(Alba.signOf(Nest.parse(nest), card, P.DAY), sign, 'nové jméno, nová karta');
    const own = { ...card, alb: sign };
    assert.equal(Alba.styleOf(own), 'zlato');
    assert.equal(Alba.keyOf(own), `${card.id}|${sign}`);
    assert.equal(Alba.signOf(state, { ...card, ref: 'neni' }, P.DAY), '');
    // Karta bez vlastního stylu dostane stejný styl jako v albu
    assert.ok(Cards.STYLE_IDS.includes(Alba.signOf(state, { id: state.c.t1.sp, src: 'tvor', ref: 't1' }, P.DAY).split('.')[0]));
});

test('karta soupeře proti člověku: jeho styl, barva a jméno, vlastní klíč v zásobě a nic z jeho Hnízda (98.14)', () => {
    const id = K.SPECIES_IDS.find(sp => Nest.colorsFor(sp).includes('zlata'));
    // Tak přijde ze serveru: bez odkazu do Hnízda (duel-server.js foeCard)
    const foe = { id, src: 'tvor', name: 'Pan Jahoda', phase: 5, look: `${id}~zlata`, alb: 'zlato.abc' };
    const d = Alba.dataOf(foe);
    assert.deepEqual([d.sp, d.name, d.color.id, d.look, Alba.styleOf(foe)], [id, 'Pan Jahoda', 'zlata', `${id}~zlata`, 'zlato']);
    assert.equal(Alba.keyOf(foe), `${id}|zlato.abc|soupere`);
    assert.equal(Alba.keyOf({ ...foe, ref: 't0' }), `${id}|zlato.abc`, 'na telefonu se dvěma účty nepřepíše úplnou kartu majitele');
    // Karta ze Sbírky vlastní jméno nemá, mládě je v podobě své fáze a barvu ještě neprozradí
    assert.equal(Alba.dataOf({ ...foe, src: 'sbirka', name: 'Cokoli' }).name, Nest.SPECIES[id].short);
    const young = Alba.dataOf({ id, src: 'tvor', name: 'Malý', phase: 3, alb: 'les.abc' });
    assert.deepEqual([young.phase, young.adult, young.name], [3, false, 'Malý']);
});

test('půjčené a robotí karty: Základní styl podle skupiny, jedna podoba druhu', () => {
    assert.deepEqual(Object.keys(Alba.BASE).sort(), [...K.GROUP_IDS].sort());
    const basic = Object.values(Alba.BASE);
    assert.equal(new Set(basic).size, basic.length, 'každá skupina má jiný styl');
    for (const id of basic) assert.ok(Cards.STYLE_IDS.includes(id), id);
    for (const id of K.SPECIES_IDS) {
        assert.equal(Alba.styleOf({ id }), Alba.BASE[K.SPECIES[id].g]);
        assert.equal(Alba.keyOf({ id, src: 'pujcena' }), Alba.keyOf({ id }), 'půjčená a robotí karta sdílí obrázek');
        const d = Alba.dataOf({ id });
        assert.equal(d.sp, id);
    }
    for (const id of [...Object.keys(K.OTHERS), ...Object.keys(K.TOKENS)]) assert.ok(!Alba.isAlbum({ id }), `${id} v albu není`);
});
