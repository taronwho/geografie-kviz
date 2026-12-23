// Zkušební Hnízda pro testy Karetního duelu proti lidem (není to test): stejná výchozí data jako tests/duel-hnizdo.test.js
'use strict';
const Nest = require('../nest.js');

const DAY = '2026-12-23';
const NOW = Date.parse(`${DAY}T12:00:00Z`);
const ago = (n) => Nest.addDays(DAY, -n);
const youngAt = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(15 - i)), gn: 7, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1, ...extra });
const adultAt = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(120), hatched: ago(113), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Dospělák', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(40), ...extra });
const nestOf = (c, extra = {}) => Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra });
// Sbírka s parťákem: pár dospělých s různým Poutem, jedno mládě, karta ve Sbírce a parťák s obory a pamětí
const playerNest = (names = ['Mistr', 'Kosík', 'Pavlína', 'Pírko'], sp = ['vyr', 'kos', 'pav', 'sycek']) => {
    let s = nestOf({
        mistr: adultAt(sp[0], { name: names[0], pk: { p: 5, m: 4 }, ob: ['historie', 'zemepis'], kp: { historie: 600 }, pz: { 'zemepis:Q213': ago(3) } }),
        druhy: adultAt(sp[1], { name: names[1], pk: { p: 3 }, ob: ['hudba'] }),
        treti: adultAt(sp[2], { name: names[2] }),
        mlade: youngAt(sp[3], { name: names[3] })
    }, { sb: { k1: { sp: 'tukan', s: 'list', d: ago(2) } } });
    s = Nest.setHelper(s, 'pt', 'mistr', DAY, NOW).state;
    return s;
};
module.exports = { DAY, NOW, ago, youngAt, adultAt, nestOf, playerNest };
