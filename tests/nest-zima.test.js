'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Zima = require('../nest-zima.js');
const Nest = require('../nest.js');

const dny = (od, kolik) => Array.from({ length: kolik }, (_, i) => Nest.addDays(od, i));

test('sníh leží jen od prosince do února, o Vánocích vždycky a padá jen tam, kde leží', () => {
    for (const day of dny('2026-03-01', 275)) assert.equal(Zima.lezi(day), false, day);
    for (const rok of [2026, 2027, 2028]) for (const day of dny(`${rok}-12-20`, 18)) assert.equal(Zima.lezi(day), true, day);
    for (const rok of [2026, 2027, 2028, 2029]) {
        const zima = dny(`${rok}-12-01`, 90);
        const lezi = zima.filter(Zima.lezi).length;
        assert.ok(lezi >= 35 && lezi < 90, `${rok}: sníh leží ${lezi} dní, chvílemi sleze`);
        const pada = zima.filter(Zima.pada);
        assert.ok(pada.length >= 10 && pada.length < lezi, `${rok}: sněží ${pada.length} dní`);
        assert.ok(pada.every(Zima.lezi));
    }
    for (const spatne of ['', undefined, 'nesmysl']) assert.equal(Zima.lezi(spatne), false);
});

test('zasněžený obrázek mají jen dub, lípa a skála, domovy a krmítko zůstanou a soubory existují', () => {
    try {
        Zima.napoj(() => '2026-12-30');
        for (const tod of ['den', 'soumrak', 'noc']) for (const [place, jmeno] of [['nest', 'hnizdo'], ['lipa', 'lipa'], ['skala', 'skala']]) {
            const file = Nest.sceneArt(place, tod);
            assert.equal(file, `icons/hnizdo/zima-${jmeno}-${tod}.webp`);
            assert.ok(fs.existsSync(path.join(__dirname, '..', file)), file);
        }
        for (const place of ['krmitko', ...Nest.DOMOV_IDS]) assert.doesNotMatch(Nest.sceneArt(place, 'den'), /zima-/, place);
        Zima.napoj(() => '2026-07-01');
        assert.equal(Nest.sceneArt('nest', 'den'), 'icons/hnizdo/hnizdo-den.webp');
    } finally { Zima.napoj(() => ''); }
});
