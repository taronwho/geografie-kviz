// Karetní duel: vejce v přípravě balíčku (docs/sovicka/85-karetni-duel.md oddíl 85.34): nabídka, nejvýš jedno, vzhled vlastní karty,
// uložení a soupeř. Pravidla vajec ve hře hlídá tests/duel-vejce.test.js, okno tests/e2e-duel-vejce-balicek.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const Balicek = require('../duel-balicek.js');
const Boti = require('../duel-boti.js');
const Nest = require('../nest.js');
const Vyber = require('../duel-vyber-ui.js');
const P = require('./duel-prohlizec.js');

const R = K.RULES;
const nestOf = (eggs) => Nest.parse(eggs ? P.withEggs(P.nestOf(4), eggs) : P.nestOf(4));
const base = { seed: 'vejce', foe: 'oriska', step: 'prehled', pick: null, picks: [], others: [] };
// Nabídka zapnutá jen pro tenhle test, ať na přepínači nezáleží
const withEggsOpen = (open, run) => { const was = Balicek.EGGS_OPEN; Balicek.EGGS_OPEN = open; try { run(); } finally { Balicek.EGGS_OPEN = was; } };
const ready = (state, prep = base) => { const next = Vyber.autofill(state, P.DAY, prep); return [next, Vyber.plan(state, P.DAY, next)]; };
const put = (state, prep, egg, at = 0) => { const p = Vyber.plan(state, P.DAY, prep); const next = Vyber.exchange(p, prep, p.others[at], egg); return [next, Vyber.plan(state, P.DAY, next)]; };

test('hotový balíček vejce sám neobsahuje, hra ho jen nabídne: běžné a vzácné každému, ostatní s vlastní kartou', () => withEggsOpen(true, () => {
    for (const [eggs, ids] of [[null, ['vejce-bezne', 'vejce-vzacne']], [{ rare: 2 }, ['vejce-bezne', 'vejce-vzacne']], [{ rare: 0, sup: true }, ['vejce-bezne', 'vejce-vzacne', 'vejce-super']], [{ sup: true, legend: true }, K.EGG_IDS]]) {
        const [, p] = ready(nestOf(eggs));
        assert.ok(p.ready);
        assert.deepEqual(p.eggs.map(e => e.id), ids);
        assert.ok(p.others.every(id => K.OTHERS[id]), 'samo se do balíčku nedostalo');
        for (const id of p.others) assert.deepEqual(Vyber.eggsFor(p, id), ids, 'jde dát místo kterékoli z ostatních karet');
        for (const id of [...p.own.map(c => c.id), ...p.borrowed]) assert.deepEqual(Vyber.eggsFor(p, id), [], 'místo tvora ne');
    }
}));

test('vypnutý přepínač: žádná nabídka a z uloženého balíčku vejce zmizí', () => {
    const state = nestOf({ rare: 2, sup: true });
    let saved;
    withEggsOpen(true, () => { const [prep] = ready(state); [saved] = put(state, prep, 'vejce-super'); });
    withEggsOpen(false, () => {
        const before = Vyber.plan(state, P.DAY, saved);
        assert.deepEqual(before.eggs, []);
        assert.ok(!before.ready);
        const [next, p] = ready(state, saved);
        assert.ok(p.ready && !next.others.some(id => K.EGGS[id]));
        assert.equal(Vyber.deckOf(p).error, '');
        assert.equal(Balicek.eggOf(Vyber.deckOf(p).deck), '');
    });
});

test('nejvýš jedno vejce: jiná karta se za druhé vyměnit nedá, vejce za jiné vejce ano a zpátky za obyčejnou kartu taky', () => withEggsOpen(true, () => {
    const state = nestOf({ sup: true });
    const [prep] = ready(state);
    const first = Vyber.plan(state, P.DAY, prep).others;
    let [next, p] = put(state, prep, 'vejce-bezne');
    assert.ok(p.ready);
    assert.deepEqual(p.others, ['vejce-bezne', ...first.slice(1)], 'změnila se jen jedna karta');
    assert.equal(Vyber.deckOf(p).error, '');
    for (const id of p.others.slice(1)) {
        assert.deepEqual(Vyber.eggsFor(p, id), []);
        assert.equal(Vyber.exchange(p, next, id, 'vejce-vzacne'), next, 'druhé vejce se do balíčku nedostane');
        assert.equal(Vyber.spareFor(p, id).length, R.OTHER_OFFER - R.OTHERS + 1, 'karty z nabídky jdou vyměnit dál');
    }
    assert.deepEqual(Vyber.eggsFor(p, 'vejce-bezne'), ['vejce-vzacne', 'vejce-super']);
    [next, p] = [Vyber.exchange(p, next, 'vejce-bezne', 'vejce-super'), null];
    p = Vyber.plan(state, P.DAY, next);
    assert.deepEqual(p.others, ['vejce-super', ...first.slice(1)]);
    assert.ok(Vyber.spareFor(p, 'vejce-super').includes(first[0]));
    const back = Vyber.exchange(p, next, 'vejce-super', first[0]);
    assert.deepEqual(Vyber.plan(state, P.DAY, back).others, first);
    // I kdyby v uložení byla dvě, platí jen první a zbytek se doplní
    const two = Vyber.plan(state, P.DAY, { ...prep, others: ['vejce-vzacne', 'vejce-bezne', ...first.slice(2)] });
    assert.ok(!two.ready && two.kept.filter(id => K.EGGS[id]).length === 1);
}));

test('vzhled: nejvzácnější vlastní karta, šipky jdou dokola, volba je v balíčku i v dalším a síla se nemění', () => withEggsOpen(true, () => {
    const state = nestOf({ rare: 3 });
    const [prep] = ready(state);
    const p = Vyber.plan(state, P.DAY, prep);
    const rare = p.eggs.find(e => e.id === 'vejce-vzacne');
    assert.deepEqual([rare.src, rare.ref, rare.looks], ['album', 'e0', 3], 'nejvzácnější styl první');
    const step = (ref, by) => Balicek.nextLook(p.ownEggs, 'vejce-vzacne', ref, by);
    assert.deepEqual([step('e0', 1), step('e1', 1), step('e2', 1), step('e0', -1)], ['e1', 'e2', 'e0', 'e2']);
    assert.equal(Balicek.nextLook(p.ownEggs, 'vejce-bezne', ''), '', 'půjčené vejce vzhledy nemá');
    const looks = { 'vejce-vzacne': 'e2' };
    const [next, own] = put(state, { ...prep, looks }, 'vejce-vzacne');
    const { deck, error } = Vyber.deckOf(own);
    assert.equal(error, '');
    const card = deck.find(c => c.id === 'vejce-vzacne');
    assert.deepEqual([card.ref, card.src, card.looks], ['e2', 'album', undefined]);
    assert.equal(own.others.length, R.OTHERS);
    assert.deepEqual(next.others.filter(id => K.EGGS[id]), ['vejce-vzacne'], 'v uložení je jen druh vejce, vzhled drží looks');
    assert.equal(Balicek.deckPoints(deck), Balicek.deckPoints(Vyber.deckOf(p).deck));
    // Další balíček (duel-ui.js newPrep) nese jen looks, vejce v něm samo není
    const [, later] = ready(state, { ...base, seed: 'dalsi', looks });
    assert.equal(later.eggs.find(e => e.id === 'vejce-vzacne').ref, 'e2');
    assert.ok(!later.others.some(id => K.EGGS[id]));
}));

test('zmizelá vlastní karta: vzácné vejce zůstane půjčené, super vzácné a legendární nahradí jedna karta, ostatních pět zůstane', () => withEggsOpen(true, () => {
    const had = nestOf({ rare: 1, sup: true, legend: true });
    const without = nestOf(null);
    const [prep] = ready(had);
    // Obě Hnízda mají stejnou volbu vlastních tvorů, ať se mění jen vejce
    const pick = Vyber.plan(without, P.DAY, prep).own.map(c => c.id);
    for (const [id, stays] of [['vejce-vzacne', true], ['vejce-super', false], ['vejce-legendarni', false]]) {
        const [start] = ready(had, { ...prep, pick, picks: [] });
        const [saved, p] = put(had, { ...start, looks: { 'vejce-vzacne': 'e0', 'vejce-super': 'es', 'vejce-legendarni': 'el' } }, id, 2);
        assert.equal(Balicek.eggOf(p.others), id);
        const [, after] = ready(without, saved);
        const { deck, error } = Vyber.deckOf(after);
        assert.equal(error, '');
        assert.ok(after.ready);
        const rest = p.others.filter(x => x !== id);
        assert.deepEqual(after.others.filter(x => rest.includes(x)), rest, 'zvolené karty zůstaly');
        if (stays) assert.deepEqual(deck.find(c => K.EGGS[c.id]), { id, src: 'pujcena' });
        else assert.equal(Balicek.eggOf(deck), '', `${id} bez vlastní karty hrát nejde`);
    }
}));

test('starší uložený balíček bez vajec a bez looks platí beze změny', () => withEggsOpen(true, () => {
    const state = nestOf({ rare: 2 });
    const [old] = ready(state);
    delete old.looks;
    const p = Vyber.plan(state, P.DAY, old);
    assert.ok(p.ready);
    assert.deepEqual(p.others, old.others);
    assert.equal(p.eggs.find(e => e.id === 'vejce-vzacne').ref, 'e0');
}));

test('soupeř: stejně vzácné vejce jako hráč, na vzhledu nezáleží, bez vejce hráče žádné', () => withEggsOpen(true, () => {
    const state = nestOf({ rare: 2, sup: true, legend: true });
    const [prep, plain] = ready(state);
    const foeEgg = (p) => { const { deck } = Vyber.deckOf(p); return Balicek.eggOf(Boti.botDeck('oriska', { seed: 's', points: 3, heroHp: 20, tiers: Balicek.tiersOf(deck), egg: Balicek.eggOf(deck) }).deck); };
    assert.equal(foeEgg(plain), '');
    for (const id of K.EGG_IDS) for (const looks of [{}, { 'vejce-vzacne': 'e1' }]) assert.equal(foeEgg(put(state, { ...prep, looks }, id)[1]), id);
}));
