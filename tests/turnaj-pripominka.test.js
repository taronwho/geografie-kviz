'use strict';
// Připomínka neodehraného zápasu turnaje ve hře (oddíl 192): třikrát denně po hodině a od 19:00 ještě jednou, dokud hráč nehraje
const test = require('node:test');
const assert = require('node:assert/strict');
const Remind = require('../turnaj-pripominka.js');

const at = (time) => Date.parse(`2026-12-30T${time}:00+01:00`);
const day = '2026-12-30';
const run = (times, mid = 'm1') => { let saved = null; return times.filter(time => { if (!Remind.due(saved, { mid, day, now: at(time) })) return false; saved = Remind.mark(saved, { mid, day, now: at(time) }); return true; }); };

test('okno: hned poprvé, pak po hodině, přes den třikrát a od 19:00 ještě jednou', () => {
    assert.deepEqual(run(['08:00', '08:30', '09:00', '09:59', '10:00', '11:30', '15:00', '18:59', '19:00', '20:30']), ['08:00', '09:00', '10:00', '19:00']);
    assert.deepEqual(run(['19:10', '19:40', '20:15', '21:20', '22:30']), ['19:10', '20:15', '21:20'], 'kdo přijde až večer, má tři');
    assert.deepEqual(run(['17:30', '18:40', '19:05', '19:45', '21:00']), ['17:30', '18:40', '19:45']);
});
test('nový zápas a nový den začínají znovu', () => {
    const saved = { mid: 'm1', d: day, n: 3, t: at('12:00') };
    assert.equal(Remind.due(saved, { mid: 'm1', day, now: at('14:00') }), false);
    assert.equal(Remind.due(saved, { mid: 'm2', day, now: at('12:05') }), true);
    assert.equal(Remind.due(saved, { mid: 'm1', day: '2026-12-31', now: at('14:00') }), true);
    assert.equal(Remind.due(saved, { day, now: at('14:00') }), false, 'bez zápasu se ptá podle naposledy připomínaného');
    assert.equal(Remind.due('rozbité', { mid: 'm1', day, now: at('14:00') }), true);
});
test('čeká jen zápas, který jde hrát nebo dohrát; okno jmenuje soupeře', () => {
    const view = (step) => ({ state: { step } });
    assert.equal(Remind.waiting([view('waiting'), view('later')]), null);
    assert.equal(Remind.waiting([view('waiting'), view('resume')]).state.step, 'resume');
    assert.equal(Remind.waiting(null), null);
    const esc = (text) => String(text).replace(/</g, '&lt;');
    const html = Remind.html({ round: '1. kolo', name: '<b>Petr', primary: 'p', secondary: 's' }, esc);
    assert.match(html, /Dnes hraješ proti:[\s\S]*&lt;b>Petr[\s\S]*Kolo končí o půlnoci\.[\s\S]*Později[\s\S]*Hrát</);
    assert.match(Remind.html({ resume: true, name: 'Petr', until: 've 20:00' }, esc), /rozehraný zápas proti:[\s\S]*Kolo končí ve 20:00\.[\s\S]*Hrát dál/);
    assert.doesNotMatch(html, /style=|…/);
});
