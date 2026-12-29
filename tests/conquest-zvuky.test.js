// Zvuky Dobývání (conquest-zvuky.js): který děj zazní a že zazní jen jednou
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Z = require('../conquest-zvuky.js');

const make = (data = {}) => {
    const heard = [];
    const box = { getItem: (key) => data[key] || null, setItem: (key, value) => { data[key] = value; } };
    return { heard, data, zvuky: Z.create({ storage: () => box, sound: (name) => heard.push(name), later: (fn) => fn() }) };
};
const state = (period, left = 5, status = 'active') => ({ id: 'g1', status, budget: { period, left } });

test('začátek hry a každé kolo zazní jednou, i po obnově a novém otevření aplikace', () => {
    const first = make();
    first.zvuky.turn(state(0));
    first.zvuky.turn(state(0));
    first.zvuky.turn(state(1));
    first.zvuky.turn(state(1, 3));
    const again = make(first.data);
    again.zvuky.turn(state(1));
    again.zvuky.turn(state(2, 0));
    again.zvuky.turn(state(3), true);
    again.zvuky.turn(state(3, 5, 'finished'));
    again.zvuky.turn(state(4));
    assert.deepEqual(first.heard, ['dobyvani-zacatek', 'dobyvani-muj-tah']);
    assert.deepEqual(again.heard, ['dobyvani-muj-tah'], 'bez tahů, po vyřazení a po konci ticho');
});

test('vyhlášení pořadí zazní jednou za hru a dřív viděný závěr mlčí', () => {
    const { heard, data, zvuky } = make();
    zvuky.end('g1');
    zvuky.end('g1');
    zvuky.end('stara', true);
    make(data).zvuky.end('g1');
    assert.deepEqual(heard, ['dobyvani-konec']);
});

test('nedostupné úložiště: děj se nezopakuje aspoň do zavření aplikace', () => {
    const heard = [];
    const zvuky = Z.create({ storage: () => null, sound: (name) => heard.push(name) });
    zvuky.turn(state(0));
    zvuky.turn(state(0));
    zvuky.end('g1');
    zvuky.end('g1');
    assert.deepEqual(heard, ['dobyvani-zacatek', 'dobyvani-konec']);
});

test('výsledek vlastního tahu', () => {
    const attack = { attack: true };
    assert.equal(Z.ownOutcome({ r: 'capture' }, {}, attack), 'dobyvani-dobyto');
    assert.equal(Z.ownOutcome({ r: 'capture' }, { home: true, owner: 'b' }, attack), 'dobyvani-pad-hradu');
    assert.equal(Z.ownOutcome({ r: 'breach' }, { home: true, owner: 'b' }, attack), 'dobyvani-zasah-hradu');
    assert.equal(Z.ownOutcome({ r: 'fail' }, { owner: 'b' }, attack), 'dobyvani-ubraneno');
    assert.equal(Z.ownOutcome({ r: 'fail' }, { owner: 'b' }, { attack: true, taken: true }), '', 'území získal jiný útočník');
    assert.equal(Z.ownOutcome({ r: 'fail' }, {}, attack), '', 'volné území se nebrání');
    assert.equal(Z.ownOutcome({ r: 'repel' }, { owner: 'a' }, { attack: true, defend: true }), 'dobyvani-ubraneno');
    assert.equal(Z.ownOutcome({ r: 'fortify' }, { owner: 'a' }), '');
});

test('útoky z obnovy ze serveru: jen nové a jen ty moje, z víc dějů nejsilnější', () => {
    const old = [{ id: 1, k: 'attack', u: 'b', v: 'me', t: 'x', r: 'capture' }];
    const add = (...moves) => Z.outcome(old, [...old, ...moves], 'me', (t) => t === 'domov');
    assert.equal(add(), '', 'známý záznam se neopakuje');
    assert.equal(add({ id: 2, k: 'attack', u: 'b', v: 'c', t: 'y', r: 'capture' }), '');
    assert.equal(add({ id: 2, k: 'attack', u: 'b', v: 'me', t: 'y', r: 'capture' }), 'dobyvani-dobyto');
    assert.equal(add({ id: 2, k: 'attack', u: 'b', v: 'me', t: 'domov', r: 'breach' }), 'dobyvani-zasah-hradu');
    assert.equal(add({ id: 2, k: 'attack', u: 'b', v: 'me', t: 'y', r: 'fail' }), 'dobyvani-ubraneno');
    assert.equal(add({ id: 2, k: 'attack', u: 'b', v: 'me', t: 'y', r: 'fail' }, { id: 3, k: 'attack', u: 'c', v: 'me', t: 'domov', r: 'capture' }), 'dobyvani-pad-hradu');
    assert.equal(add({ id: 2, k: 'attack', u: 'me', v: 'b', t: 'y', r: 'fail' }, { id: 3, k: 'attack', u: 'c', v: 'b', t: 'y', r: 'capture' }), '');
    assert.equal(add({ id: 2, k: 'fortify', u: 'me', v: null, t: 'y', r: 'fail' }), '');
});
