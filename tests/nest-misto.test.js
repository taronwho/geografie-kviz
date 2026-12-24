// Do hnízda u obsazeného hnízda (nest-misto-ui.js, docs/sovicka/108-dva-ucty-a-do-hnizda.md): nic se nevymění bez zeptání, okno ukáže,
// kdo v hnízdě je a kolik mu zbývá, o vejci neprozradí druh ani barvu dospělého. A pravdivé texty Poslat do lesa a Vzít do hnízda.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Profile = require('../nest-profile.js');
const { nestScreens } = require('./nest-obrazovky.js');

const DAY = '2026-12-07';
const NOW = 1765100000000;
const ago = (n) => Nest.addDays(DAY, -n);
const COMMON = { s: 'ovalne-hladke', c: 'kremova' };
const RARE = { s: 'ovalne-kropenate', c: 'modra' };
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni' };
const grown = (n) => Array.from({ length: n }, (_, i) => ago(n - i));
// Vejce zahřáté days dní (do líhnutí jich je 7), v hnízdě w nebo ve skladu
const egg = (w, days = 0, extra = {}) => ({ ...base, eg: COMMON, got: ago(9), grown: grown(days), done: { teplo: DAY }, w, at: 1, st: w === 'sklad' ? ago(2) : '', ...extra });
const adult = (name, extra = {}) => ({ ...base, eg: COMMON, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name, nameAt: 1, w: 'forest', at: 2, adult: ago(13), ...extra });
const young = (name, extra = {}) => ({ ...base, eg: COMMON, sp: 'kalous', got: ago(20), hatched: ago(12), grown: grown(10), done: Object.fromEntries(['hlad', 'cistota', 'nalada', 'odpocinek', 'voda', 'uklid'].map(need => [need, DAY])), name, nameAt: 1, w: 'nest', at: 1, ...extra });
const LIPA = { bd: { 'lipa|1': ago(9), 'lipa|2': ago(8), 'lipa|3': ago(7) } };
const make = (c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'mistoseed', start: ago(200), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra
});
const plain = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
// Klepnutí na Do hnízda (sklad) nebo Vzít do hnízda (les); last = poslední otevřené okno (nebo undefined)
const press = (state, id, action = 'nest-to-nest') => {
    const screens = nestScreens(state, DAY, { now: NOW });
    screens.ctl.actions[action]({ dataset: { id } });
    return { ...screens, get last() { return screens.out.dialogs.at(-1); }, homes: () => Object.fromEntries(Object.entries(screens.state().c).map(([key, c]) => [key, c.w])) };
};

test('Do hnízda k jinému vejci: nejdřív se zeptá, ukáže obě vejce a dny do líhnutí', () => {
    const state = make({ stare: egg('nest', 4), nove: egg('sklad', 0, { eg: RARE }) });
    const x = press(state, 'nove');
    assert.equal(x.out.dialogs.length, 1);
    assert.deepEqual(x.homes(), { stare: 'nest', nove: 'sklad' }, 'bez potvrzení se nic nevymění');
    assert.equal(plain(x.last.html), `Hnízdo je obsazené Teď Běžné vejce Líhnutí za 3 dny Nově Vzácné vejce Líhnutí za 7 dní Vejce se vrátí do skladu, zahřáté dny mu zůstanou. Ve skladu vydrží ${Nest.STORE_DAYS} dní. Nechat Vyměnit`);
    x.last.click('[data-close]');
    assert.deepEqual(x.homes(), { stare: 'nest', nove: 'sklad' });
    x.last.click('[data-swap-yes]');
    assert.deepEqual(x.homes(), { stare: 'sklad', nove: 'nest' });
    assert.equal(Nest.growth(x.state().c['stare']), 4, 'zahřáté dny zůstanou');
    assert.equal(x.out.dialogs.length, 1);
    // Prázdné hnízdo: rovnou bez okna
    const free = press(make({ nove: egg('sklad') }), 'nove');
    assert.deepEqual([free.out.dialogs.length, free.homes()], [0, { nove: 'nest' }]);
});

test('víc hnízd: volné rovnou, všude vejce výběr s vejci, vedle dospělého se nabídne druhé hnízdo', () => {
    const one = press(make({ a: egg('nest', 4), nove: egg('sklad') }, LIPA), 'nove');
    assert.deepEqual([one.out.dialogs.length, one.homes()], [0, { a: 'nest', nove: 'lipa' }]);
    const both = press(make({ a: egg('nest', 4), b: egg('lipa', 6, { eg: RARE }), nove: egg('sklad') }, LIPA), 'nove');
    assert.equal(plain(both.last.html), `Všude je obsazeno ${Nest.SITE_INFO.nest.name} Běžné vejce · líhnutí za 3 dny Vyměnit ${Nest.SITE_INFO.lipa.name} Vzácné vejce · líhnutí za 1 den Vyměnit Vejce z hnízda se vrátí do skladu, zahřáté dny mu zůstanou.`);
    assert.deepEqual(both.homes(), { a: 'nest', b: 'lipa', nove: 'sklad' });
    both.last.click('[data-place-pick]', { placePick: 'lipa' });
    assert.deepEqual(both.homes(), { a: 'nest', b: 'sklad', nove: 'lipa' });
    // V dubu dospělý, v lípě vejce: dřív jen hláška o dospělém, teď otázka na výměnu v lípě
    const mixed = press(make({ a: adult('Alfa', { w: 'nest' }), b: egg('lipa', 6), nove: egg('sklad') }, LIPA), 'nove');
    assert.match(plain(mixed.last.html), /Hnízdo je obsazené Teď Běžné vejce Líhnutí za 1 den/);
    mixed.last.click('[data-swap-yes]');
    assert.deepEqual(mixed.homes(), { a: 'nest', b: 'sklad', nove: 'lipa' });
    // Nikam to nejde: důvod jako dřív, nic se nestane
    const none = press(make({ a: young('Alfa'), nove: egg('sklad') }), 'nove');
    assert.deepEqual([none.out.dialogs.length, none.homes()], [0, { a: 'nest', nove: 'sklad' }]);
    assert.match(none.out.toasts.at(-1), /^V hnízdě už je sovička\./);
});

test('Vzít do hnízda k dospělému: zeptá se, ukáže ho a řekne, že odejde do lesa', () => {
    const x = press(make({ a: adult('Alfa'), b: adult('Beta', { w: 'nest' }) }), 'a', 'nest-bring');
    assert.deepEqual(x.homes(), { a: 'forest', b: 'nest' });
    assert.match(plain(x.last.html), /^Hnízdo je obsazené Teď Beta .+ Nově Alfa .+ Beta odejde do Sovího lesa\. Vyměnit zpátky je můžeš kdykoli\. Nechat Vyměnit$/);
    x.last.click('[data-swap-yes]');
    assert.deepEqual(x.homes(), { a: 'nest', b: 'forest' });
    assert.match(x.out.toasts.at(-1), /Beta odeš(el|la) do Sovího lesa\./);
    const free = press(make({ a: adult('Alfa') }), 'a', 'nest-bring');
    assert.deepEqual([free.out.dialogs.length, free.homes()], [0, { a: 'nest' }]);
    const two = press(make({ a: adult('Alfa'), b: adult('Beta', { w: 'nest' }), c: adult('Gama', { w: 'lipa' }) }, LIPA), 'a', 'nest-bring');
    assert.match(plain(two.last.html), /Vymění se s: Beta Vyměnit .*Vymění se s: Gama Vyměnit Kdo v hnízdě bydlí, odejde do Sovího lesa\.$/);
    // Domov a krmítko (bez výběru místa) se ptají taky
    const home = Nest.placeOf({ sp: 'dracek' });
    const sluj = press(make({ a: adult('Alfa', { sp: 'dracek' }), b: adult('Beta', { sp: 'dracek', w: home }) }), 'a', 'nest-bring');
    assert.match(plain(sluj.last.html), /: obsazeno Teď Beta/);
    assert.deepEqual(sluj.homes(), { a: 'forest', b: home });
    const krm = press(make({ a: adult('Alfa', { sp: 'hyl' }), b: adult('Beta', { sp: 'hyl', w: 'krmitko' }) }), 'a', 'nest-bring');
    assert.match(plain(krm.last.html), /^Krmítko je obsazené Teď Beta/);
});

test('změna mezi otevřením okna a potvrzením: vymění se jen to, co hráč viděl', () => {
    const state = make({ a: egg('nest', 4), nove: egg('sklad') });
    const x = press(state, 'nove');
    const other = make({ a: egg('sklad', 4), b: egg('nest', 6, { eg: RARE }), nove: egg('sklad') });
    x.put(other);
    x.last.click('[data-swap-yes]');
    assert.equal(x.homes().b, 'nest', 'jiné vejce se bez zeptání nevymění');
    assert.equal(x.out.dialogs.length, 2);
    assert.match(plain(x.last.html), /Teď Vzácné vejce Líhnutí za 1 den/);
    x.last.click('[data-swap-yes]');
    assert.deepEqual(x.homes(), { a: 'sklad', b: 'sklad', nove: 'nest' });
    // Totéž u výběru místa: volné hnízdo mezitím obsadilo vejce
    const two = press(make({ nove: egg('sklad') }, LIPA), 'nove');
    two.put(make({ b: egg('lipa', 6), nove: egg('sklad') }, LIPA));
    two.last.click('[data-place-pick]', { placePick: 'lipa' });
    assert.deepEqual(two.homes(), { b: 'lipa', nove: 'sklad' });
    assert.match(plain(two.last.html), /^Hnízdo je obsazené/);
    // A u výběru vejce do prázdného hnízda (Vložit vejce)
    const pick = nestScreens(make({ nove: egg('sklad') }), DAY, { now: NOW });
    pick.ctl.actions['nest-pick-egg']({ dataset: { place: 'nest' } });
    pick.put(make({ b: egg('nest', 6), nove: egg('sklad') }));
    pick.out.dialogs.at(-1).click('[data-pick]', { pick: 'nove' });
    assert.equal(pick.state().c.b.w, 'nest');
    assert.match(plain(pick.out.dialogs.at(-1).html), /^Hnízdo je obsazené/);
});

test('okno neprozradí druh ani barvu dospělého: vejce stejného vzhledu dají do písmene stejné HTML', () => {
    const shown = (hide) => {
        const one = press(make({ a: egg('nest', 4, hide), nove: egg('sklad', 0, hide) }), 'nove').last.html;
        const two = press(make({ a: egg('nest', 4, hide), b: egg('lipa', 2, hide), nove: egg('sklad', 0, hide) }, LIPA), 'nove').last.html;
        return `${one}\n${two}`;
    };
    const plainEgg = shown({});
    // (vejce speciálního tvora s předem daným druhem leží v Tajemném hnízdě a nevyměňuje se, nest-tajne-hnizdo.test.js)
    const known = Nest.READY_IDS.filter(sp => Nest.placeOf({ sp }) === 'nest');
    assert.ok(known.length > 5);
    for (const sp of known) for (const col of ['puvodni', ...Object.keys(Nest.COLORS).filter(c => c !== 'puvodni').slice(0, 2)]) assert.equal(shown({ sp, col }), plainEgg, `${sp} ${col}`);
});

test('z profilu: Nechat se vrátí do profilu, když to nikam nejde, profil zůstane', () => {
    const x = nestScreens(make({ a: egg('nest', 4), nove: egg('sklad') }), DAY, { now: NOW });
    x.ctl.actions['nest-profile']({ dataset: { id: 'nove' } });
    x.out.dialogs.at(-1).click('[data-profile-act]', { profileAct: 'nest' });
    assert.match(x.out.dialogs.at(-1).title, /Hnízdo je obsazené/);
    const count = x.out.dialogs.length;
    x.out.dialogs.at(-1).click('[data-swap-no]');
    assert.equal(x.out.dialogs.length, count + 1);
    assert.match(x.out.dialogs.at(-1).html, /data-profile-act="nest"/);
    assert.equal(x.state().c.nove.w, 'sklad');
});

test('Poslat do lesa a šedé Vzít do hnízda řeknou pravdu o výměně s dospělým', () => {
    const send = (state, id = 'a') => { const x = press(state, id, 'nest-send'); return plain(x.last.html); };
    assert.match(send(make({ a: adult('Alfa', { w: 'nest' }) })), /můžeš vzít, když v hnízdě nebude vejce ani mládě\./);
    assert.match(send(make({ a: adult('Alfa', { w: 'nest' }) }, LIPA)), /můžeš vzít, když aspoň v jednom hnízdě nebude vejce ani mládě\./);
    assert.match(send(make({ a: adult('Alfa', { sp: 'hyl', w: 'krmitko' }) })), /můžeš vzít, když v krmítku nebude vejce ani mládě\./);
    assert.match(send(make({ a: adult('Alfa', { sp: 'dracek', w: Nest.placeOf({ sp: 'dracek' }) }) })), /můžeš vzít, když tam nebude mládě\./);
    // Šedá položka i hláška z kartičky v lese říkají totéž
    const cases = [
        [make({ a: adult('Alfa'), b: egg('nest', 3) }), 'Počkej, až se hnízdo uvolní, nebo v něm někdo dospěje. Teď je v něm vejce.'],
        [make({ a: adult('Alfa'), b: young('Beta') }), 'Počkej, až se hnízdo uvolní, nebo v něm někdo dospěje. Teď je v něm mládě.'],
        [make({ a: adult('Alfa'), b: young('Beta'), c: egg('lipa', 3) }, LIPA), 'Počkej, až se některé hnízdo uvolní, nebo v něm někdo dospěje. Teď je všude vejce nebo mládě.']
    ];
    for (const [state, text] of cases) {
        const item = Profile.moreItems(state, 'a', DAY).find(it => it.id === 'bring');
        assert.deepEqual([item.off, item.text], [true, text]);
        assert.equal(Nest.bringHome(state, 'a', DAY, NOW).reason, text);
        assert.equal(press(state, 'a', 'nest-bring').out.toasts.at(-1), text);
        // Až mládě dospěje, jít domů opravdu jde
        const later = make({ ...state.c, b: adult('Beta', { w: 'nest' }) }, { bd: state.bd });
        assert.equal(Nest.bringHome(later, 'a', DAY, NOW).ok, true);
    }
});
