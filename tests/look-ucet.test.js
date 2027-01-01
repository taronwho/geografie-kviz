// Oblečení Mudrlanta v účtu (look-ucet.js, docs/sovicka/214-obleceni-v-uctu.md)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Ucet = require('../look-ucet.js');
const Sync = require('../bonus-sync.js');

const KEY = Ucet.KEY;
const phone = (look, time = 1000) => {
    const data = { 'mudrlant.look': look };
    const clock = { now: time };
    const ucet = Ucet.create({ read: (key) => data[key], write: (key, value) => { data[key] = JSON.parse(JSON.stringify(value)); }, now: () => clock.now });
    // Hráč se převlékne: look.js uloží volbu a app.js zavolá noted()
    const dress = (change, at) => { clock.now = at; data['mudrlant.look'] = { ...data['mudrlant.look'], ...change }; ucet.noted(); };
    return { data, ucet, dress, look: () => data['mudrlant.look'], meta: null };
};
const account = { doc: null };
const syncOne = (p) => {
    const r = Sync.sync({ local: { obleceni: p.ucet.state() }, remote: account.doc, meta: p.meta, user: 'u1', today: '2027-01-01' });
    p.meta = r.meta;
    const changed = r.local.obleceni ? p.ucet.wear(r.local.obleceni) : false;
    account.doc = JSON.parse(JSON.stringify(r.doc));
    return { changed, upload: r.upload };
};
const SCARF = { neck: { id: 'sala', color: 'original' } };
const HAT = { head: { id: 'kvetina', color: 'original' }, neck: { id: 'motylek', color: 'original' } };

test('druhé zařízení si vezme poslední oblečení, motiv a rámeček si nechá', () => {
    account.doc = null;
    const a = phone({ theme: 'les', robe: 'vinova', acc: {} });
    const b = phone({ theme: 'ocean', frame: 'bronz', robe: 'vinova', acc: {} });
    a.dress({ robe: 'modra', acc: SCARF }, 5000);
    assert.equal(syncOne(a).upload, true);
    assert.equal(syncOne(b).changed, true);
    assert.deepEqual(b.look(), { theme: 'ocean', frame: 'bronz', robe: 'modra', acc: SCARF });
    // Podruhé se nic neděje
    assert.deepEqual(syncOne(b), { changed: false, upload: false });
    // Převlečení na druhém zařízení se vrátí na první, i když má hodiny pozadu
    b.dress({ robe: 'vlastni', robeColor: '185.0', acc: HAT }, 2000);
    syncOne(b);
    assert.equal(syncOne(a).changed, true);
    assert.equal(a.look().robe, 'vlastni');
    assert.deepEqual(a.look().acc, HAT);
    assert.equal(a.look().theme, 'les');
});

test('svléknutí všeho se taky přenese', () => {
    account.doc = null;
    const a = phone({ robe: 'modra', acc: SCARF });
    const b = phone({ robe: 'modra', acc: SCARF });
    syncOne(a); syncOne(b);
    a.dress({ robe: 'vinova', acc: {} }, 9000);
    syncOne(a);
    syncOne(b);
    assert.equal(b.look().robe, 'vinova');
    assert.deepEqual(b.look().acc, {});
    assert.equal(b.ucet.chosen(), true);
});

test('oblečení z doby před účtem: bohatší platí, nová volba ho vždy přebije a holý Mudrlant nic nepřepíše', () => {
    account.doc = null;
    const bare = phone({ robe: 'vinova', acc: {} });
    const rich = phone({ robe: 'modra', acc: HAT });
    const poor = phone({ robe: 'vinova', acc: SCARF });
    assert.equal(bare.ucet.state(), null);
    syncOne(bare); syncOne(poor); syncOne(rich); syncOne(poor); syncOne(bare);
    for (const p of [bare, rich, poor]) assert.deepEqual([p.look().robe, p.look().acc], ['modra', HAT]);
    poor.dress({ acc: SCARF }, 7000);
    syncOne(poor); syncOne(rich);
    assert.deepEqual(rich.look().acc, SCARF);
});

test('stejný čas: obě zařízení skončí stejně', () => {
    const x = { at: 50, robe: 'modra', acc: SCARF };
    const y = { at: 50, robe: 'cerna', acc: {} };
    assert.deepEqual(Ucet.merge(x, y), Ucet.merge(y, x));
});

test('po sloučení s hrou bez účtu se oblékne poslední volba (settle)', () => {
    const a = phone({ theme: 'les', robe: 'vinova', acc: {} });
    a.data[KEY] = { at: 40, robe: 'modra', acc: SCARF };
    assert.equal(a.ucet.settle(), true);
    assert.deepEqual(a.look(), { theme: 'les', robe: 'modra', acc: SCARF });
    assert.equal(a.ucet.settle(), false);
});

test('poškozená data z účtu nic nerozbijí', () => {
    for (const bad of [null, 'x', [], { at: -1 }, { at: 'x', robe: 'modra' }, { at: NaN }]) assert.equal(Ucet.clean(bad), undefined);
    assert.deepEqual(Ucet.clean({ at: 3, robe: '<b>', robeColor: 'x', acc: { neck: 'sala', head: { id: 'kvetina', color: '"><' }, '<i>': { id: 'sala' } } }),
        { at: 3, robe: 'vinova', acc: { head: { id: 'kvetina' } } });
    const a = phone({ robe: 'modra', acc: SCARF });
    assert.equal(a.ucet.wear({ at: 'x' }), false);
    assert.equal(a.look().robe, 'modra');
});
