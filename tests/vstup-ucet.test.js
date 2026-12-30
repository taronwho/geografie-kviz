// Vstup do účtu (vstup-ucet.js): hranice 16 let podle měsíce a roku a stejná verze podmínek v kódu i na stránce.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Vstup = require('../vstup-ucet.js');

test('účet jde od 16 let, v měsíci šestnáctých narozenin ještě ne', () => {
    const now = new Date(2027, 0, 15);
    assert.equal(Vstup.oldEnough(12, 2010, now), true);
    assert.equal(Vstup.oldEnough(1, 2011, now), false);
    assert.equal(Vstup.oldEnough(2, 2011, now), false);
    assert.equal(Vstup.oldEnough(6, 1980, now), true);
});

test('verze podmínek v kódu je datum platnosti ze stránky soukromi.html', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'soukromi.html'), 'utf8');
    const [, d, m, y] = /Platí od (\d+)\. (\d+)\. (\d{4})/.exec(page);
    assert.equal(Vstup.VERSION, `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`);
});

test('bez potvrzení se přihlášení neotevře, po nedávném potvrzení ano', () => {
    const run = (store) => {
        const seen = [];
        Vstup.create({ now: () => 1e12, readJson: key => store[key] || null, writeJson: (key, value) => { store[key] = value; }, showDialog: (title) => seen.push(title), primary: () => '', secondary: () => '' }).login(() => seen.push('google'));
        return seen;
    };
    assert.deepEqual(run({}), ['Kdy máš narozeniny?']);
    assert.deepEqual(run({ [Vstup.KEY]: { v: Vstup.VERSION, t: 1e12 - 1000 } }), ['google']);
    assert.deepEqual(run({ [Vstup.KEY]: { v: Vstup.VERSION, t: 1e12 - 3600000 } }), ['Kdy máš narozeniny?']);
    assert.deepEqual(run({ [Vstup.ACCOUNTS]: { a: Vstup.VERSION } }), ['google']);
    assert.deepEqual(run({ [Vstup.KEY]: { stop: 1e12 + 1000 } }), ['Účet zatím nejde použít']);
});
