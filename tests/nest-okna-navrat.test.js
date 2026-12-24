// Hnízdo, oddíl 105 (docs/sovicka/105-okna-po-navratu.md): texty u dospělého v lese (kdo mu uvolní místo, o jakou roli hráč přijde
// vypuštěním) a okna událostí po návratu (nest-udalosti-ui.js): hráč se dozví o všem, nejvýš ve třech oknech.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Profile = require('../nest-profile.js');
const LesUi = require('../nest-les-ui.js');

const DAY = '2026-12-07';
const NOW = 1765100000000;
const ago = (n) => Nest.addDays(DAY, -n);
const EGG = { s: 'ovalne-hladke', c: 'kremova' };
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni' };
const adult = (name, extra = {}) => ({ ...base, eg: EGG, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name, nameAt: 1, w: 'forest', at: 2, adult: ago(13), ...extra });
const young = (name, extra = {}) => ({ ...base, eg: EGG, sp: 'kalous', got: ago(20), hatched: ago(12), grown: Array.from({ length: 10 }, (_, i) => ago(11 - i)), name, nameAt: 1, w: 'nest', at: 1, ...extra });
const make = (c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'oknaseed', start: ago(200), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra
});
const itemOf = (s, id, item) => Profile.moreItems(s, id, DAY).find(it => it.id === item);

test('Vzít domů: text řekne pravdu, když v hnízdě bydlí dospělý', () => {
    const empty = make({ a: adult('Alfa') });
    assert.equal(Nest.bringSwap(empty, 'a'), '');
    assert.equal(itemOf(empty, 'a', 'bring').text, 'Vrátí se domů do prázdného hnízda.');
    const full = make({ a: adult('Alfa'), b: adult('Beta', { w: 'nest' }) });
    assert.equal(Nest.bringSwap(full, 'a'), 'b');
    const item = itemOf(full, 'a', 'bring');
    assert.deepEqual([item.off, item.text], [false, 'Vrátí se do hnízda. Beta odtud odejde do Sovího lesa.']);
    const r = Nest.bringHome(full, 'a', DAY, NOW);
    assert.deepEqual([r.swapped, r.state.c.b.w], ['b', 'forest'], 'text odpovídá tomu, co se stane');
    // Mládě v hnízdě: jít domů nejde
    const kid = make({ a: adult('Alfa'), b: young('Beta') });
    assert.equal(Nest.bringSwap(kid, 'a'), '');
    assert.equal(itemOf(kid, 'a', 'bring').off, true);
    // Bez jména druh
    assert.match(itemOf(make({ a: adult('Alfa'), b: adult('', { w: 'nest' }) }), 'a', 'bring').text, /^Vrátí se do hnízda\. [^ ]+.* odtud odejde do Sovího lesa\.$/);
});

test('Vzít domů: krmítko, domov a víc obsazených hnízd', () => {
    const krm = make({ a: adult('Alfa', { sp: 'hyl' }), b: adult('Beta', { sp: 'hyl', w: 'krmitko' }) });
    assert.equal(itemOf(krm, 'a', 'bring').text, 'Vrátí se do Vánočního krmítka. Beta odtud odejde do Sovího lesa.');
    const domov = make({ a: adult('Alfa', { sp: 'dracek' }), b: adult('Beta', { sp: 'dracek', w: Nest.placeOf({ sp: 'dracek' }) }) });
    assert.equal(itemOf(domov, 'a', 'bring').text, `Vrátí se ${Nest.SITE_INFO[Nest.placeOf({ sp: 'dracek' })].to}. Beta odtud odejde do Sovího lesa.`);
    // Postavená lípa, v obou hnízdech dospělí: hráč si místo vybere v okně; s jedním volným hnízdem prázdné hnízdo
    const bd = { 'lipa|1': ago(9), 'lipa|2': ago(8), 'lipa|3': ago(7) };
    const two = make({ a: adult('Alfa'), b: adult('Beta', { w: 'nest' }), c: adult('Gama', { w: 'lipa' }) }, { bd });
    assert.equal(itemOf(two, 'a', 'bring').text, 'Vybereš si, kam půjde. Kdo tam teď bydlí, odejde do Sovího lesa.');
    const free = make({ a: adult('Alfa'), b: adult('Beta', { w: 'nest' }) }, { bd });
    assert.equal(itemOf(free, 'a', 'bring').text, 'Vrátí se domů do prázdného hnízda.');
});

test('Vypuštění parťáka nebo strážce řekne, o co hráč přijde', () => {
    const c = { a: adult('Alfa'), b: adult('Beta', { at: 3 }) };
    const lost = (s, id = 'a') => LesUi.rolesLost(Nest, s, id);
    assert.equal(lost(make(c)), '', 'bez role nic');
    assert.equal(lost(make(c, { pt: 'a', ptAt: 5 })), 'Přijdeš tím o parťáka, který radí v otázkách. Vybrat si pak můžeš jiného.');
    assert.equal(lost(make(c, { pt: 'a', ptAt: 5 }), 'b'), '', 'jiný tvor roli nemá');
    assert.equal(lost(make(c, { gd: 'a', gdAt: 5 })), 'Přijdeš tím o strážce hnízda. Vybrat si pak můžeš jiného.');
    assert.equal(lost(make({ a: c.a }, { pt: 'a', ptAt: 5, gd: 'a', gdAt: 5 })), 'Přijdeš tím o parťáka i strážce hnízda.', 'v lese nikdo další');
});
