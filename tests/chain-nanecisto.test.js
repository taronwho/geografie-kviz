'use strict';
// Dohrání nanečisto po přetržení řetězu (chain-nanecisto.js) a jeho obrazovky (chain-ui.js, chain-vysledek-ui.js): platný pokus se jen čte,
// chyba nic nepřetrhne a do výsledku, bodů, XP, sdílení ani uloženého stavu se nic nedostane. Ovladač v prohlížeči hlídá tests/e2e-chain.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Chain = require('../chain.js');

const N = Chain.nanecisto;
const deepFreeze = (value) => { if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(deepFreeze); } return value; };
// Malý řetěz: sedm otázek „Uzel k“ s možnostmi a–d, správná je vždy první
const chain = () => ({ seed: 'zkouska', start: { id: 'n0', name: 'Uzel 0', kind: 'city' }, questions: Array.from({ length: Chain.LINKS }, (_, i) => {
    const k = i + 1;
    return { k, text: `Otázka ${k}?`, from: { id: `n${i}`, name: `Uzel ${i}`, kind: 'city' }, to: { id: `n${k}`, name: `Uzel ${k}`, kind: 'river' }, explain: `Věta ${k}.`, answer: 0,
        options: ['a', 'b', 'c', 'd'].map((id, n) => ({ id: `x${k}${id}`, name: n ? `Jiný ${k}${id}` : `Uzel ${k}` })), rescue: null };
}) });
// Pokus přetržený na k. článku
const brokenOn = (k) => {
    let attempt = Chain.newAttempt('2026-12-20', 'host', chain());
    for (let n = 1; n < k; n++) attempt = Chain.answer(attempt, `x${n}a`).attempt;
    attempt = Chain.answer(attempt, `x${k}b`).attempt;
    return attempt.done ? attempt : Chain.giveUp(attempt);
};

test('nanečisto jde jen po přetržení, za kterým ještě nějaký článek zbývá', () => {
    assert.equal(N.canTry(null), false);
    assert.equal(N.canTry(Chain.newAttempt('2026-12-20', 'host', chain())), false, 'rozehraný řetěz ne');
    for (let k = 1; k <= 6; k++) assert.equal(N.canTry(brokenOn(k)), true, `přetržení na ${k}. článku`);
    assert.equal(N.canTry(brokenOn(7)), false, 'po posledním článku není co dohrát');
    assert.equal(N.start(brokenOn(7)), null);
    let full = Chain.newAttempt('2026-12-20', 'host', chain());
    for (let k = 1; k <= 7; k++) full = Chain.answer(full, `x${k}a`).attempt;
    assert.equal(N.canTry(full), false, 'celý řetěz ne');
});

test('nanečisto: chyba nic nepřetrhne, jde se až na konec a platný pokus zůstane do posledního písmene stejný', () => {
    const attempt = deepFreeze(brokenOn(4));
    const before = JSON.stringify([attempt, Chain.summaryOf(attempt), Chain.shareText({ day: attempt.day, attempt }), Chain.xpFor(Chain.summaryOf(attempt)), Chain.cardInput({ day: attempt.day, attempt })]);
    let trial = deepFreeze(N.start(attempt));
    assert.deepEqual([trial.from, trial.results, trial.done], [5, [], false]);
    assert.equal(N.ask(trial).k, 5);
    assert.equal(N.ask(trial).question.from.name, 'Uzel 4', 'pokračuje se od správné odpovědi přetrženého článku');
    assert.deepEqual(N.states(trial), ['done', 'done', 'done', 'broken', 'current', 'todo', 'todo']);

    let step = N.answer(trial, 'x5c');
    assert.equal(step.outcome, 'miss');
    trial = deepFreeze(step.trial);
    assert.equal(trial.done, false, 'chyba nic neukončí');
    assert.deepEqual(N.states(trial, 'miss'), ['done', 'done', 'done', 'broken', 'trial-wrong', 'todo', 'todo']);
    assert.equal(N.ask(trial).k, 6);
    step = N.answer(trial, 'x6a');
    assert.equal(step.outcome, 'right');
    trial = deepFreeze(step.trial);
    assert.deepEqual(N.answer(trial, 'neznámá'), { trial, outcome: null }, 'cizí odpověď nic neudělá');
    trial = deepFreeze(N.answer(trial, 'x7d').trial);
    assert.equal(trial.done, true);
    assert.equal(N.ask(trial), null);
    assert.deepEqual(N.answer(trial, 'x7a'), { trial, outcome: null }, 'po konci už se neodpovídá');
    assert.deepEqual(N.summary(trial), { right: 1, total: 3 });
    assert.deepEqual(N.states(trial, 'miss'), ['done', 'done', 'done', 'broken', 'trial-wrong', 'trial-right', 'trial-wrong']);
    assert.equal(trial.attempt, attempt, 'zkouška drží platný pokus, ne kopii');
    assert.equal(JSON.stringify([attempt, Chain.summaryOf(attempt), Chain.shareText({ day: attempt.day, attempt }), Chain.xpFor(Chain.summaryOf(attempt)), Chain.cardInput({ day: attempt.day, attempt })]), before);
});

test('uložený stav zkoušku nepustí: žádné další články ani body u dohraného pokusu', () => {
    const attempt = brokenOn(3);
    const trial = N.answer(N.start(attempt), 'x4a').trial;
    const state = Chain.parseState({ intro: true, days: {}, attempt: { ...attempt, trial, nanecisto: trial } });
    assert.deepEqual(Chain.summaryOf(state.attempt), Chain.summaryOf(attempt));
    assert.deepEqual(state.attempt.results.map(row => row.k), [1, 2, 3]);
    assert.ok(!('trial' in state.attempt) && !('nanecisto' in state.attempt));
    // Dohraný pokus už na další odpověď nereaguje
    assert.deepEqual(Chain.answer(attempt, 'x4a'), { attempt, outcome: null });
});

test('obrazovky: dotaz po přetržení, popisek nanečisto, výsledek s poznámkou a platnými body nahoře', () => {
    const attempt = brokenOn(4);
    const ask = { k: 4, question: attempt.chain.questions[3], rescue: null };
    const marks = { chosen: 'x4b', right: false, reveal: 'x4a' };
    const offer = Chain.playHtml({ attempt, ask, phase: 'broken', marks, offer: true });
    assert.match(offer, /data-chain-offer[\s\S]*Chceš dohrát nanečisto\?[\s\S]*Výsledek se nezmění\.[\s\S]*data-action="chain-trial"[\s\S]*Dohrát nanečisto[\s\S]*data-action="chain-result"[\s\S]*Ukázat výsledek/);
    assert.equal((offer.match(/btn-3d bg-brand-700/g) || []).length, 1, 'hlavní tlačítko je jen výsledek');
    assert.match(offer, /data-action="chain-result" class="[^"]*btn-3d bg-brand-700/);
    const last = Chain.playHtml({ attempt: brokenOn(7), ask: { ...ask, k: 7 }, phase: 'broken', marks, offer: N.canTry(brokenOn(7)) });
    assert.doesNotMatch(last, /nanečisto/i, 'po přetržení na posledním článku bez dotazu');

    let trial = N.start(attempt);
    const view = (phase, more = {}) => ({ attempt, phase, ask: N.ask(trial), trial: { done: trial.done, states: N.states(trial, phase) }, ...more });
    const asking = Chain.playHtml(view('ask'));
    assert.match(asking, /data-chain-trial/);
    assert.match(asking, /data-chain-status class="[^"]*ret-plaketa-zkus">Nanečisto</);
    assert.match(asking, /data-chain-trial-now[\s\S]*Hraješ nanečisto, výsledek se nemění a chyba nevadí/);
    assert.match(asking, /data-action="chain-result"/, 'skončit jde kdykoli');
    assert.doesNotMatch(asking, /bod|data-chain-rescue|Záchran/, 'bez bodů a bez Záchrany');
    const now = N.ask(trial);
    trial = N.answer(trial, 'x5b').trial;
    const miss = Chain.playHtml({ ...view('miss'), ask: now, marks: { chosen: 'x5b', right: false, reveal: 'x5a' } });
    assert.match(miss, /data-chain-miss[\s\S]*Vedle, ale jde se dál[\s\S]*Věta 5\./);
    assert.match(miss, /data-id="x5a"[^>]*data-chain-mark="right"/);
    assert.match(miss, /data-id="x5b"[^>]*data-chain-mark="wrong"/);
    assert.match(miss, /data-action="chain-next"[^>]*>Dál na 6\. článek/);
    assert.match(miss, />Nanečisto</, 'popisek je vidět i po odpovědi');
    trial = N.answer(N.answer(trial, 'x6a').trial, 'x7a').trial;

    const plain = Chain.resultHtml({ attempt, guest: true }, { uiArt: () => '', xpLine: () => '' });
    const html = Chain.resultHtml({ attempt, guest: true, trial }, { uiArt: () => '', xpLine: () => '' });
    const head = (text) => text.slice(0, text.indexOf('Jak na sebe články navazují'));
    assert.equal(head(html), head(plain), 'body, články, řetěz, série a pořadí jsou stejné jako bez nanečisto');
    assert.match(html, /data-chain-score[^>]*>6 bodů<[\s\S]*3 ze 7 článků/);
    assert.match(html, /data-chain-trial-note[^>]*><b>Nanečisto správně 2 ze 3<\/b>, do výsledku se to nepočítá\./);
    assert.deepEqual([...html.matchAll(/data-chain-tried="(right|wrong)"/g)].map(match => match[1]), ['wrong', 'right', 'right']);
    assert.doesNotMatch(plain, /nanečisto/i);
    assert.doesNotMatch(Chain.resultHtml({ attempt, guest: true, trial: N.start(attempt) }, { uiArt: () => '', xpLine: () => '' }), /nanečisto/i, 'bez jediné odpovědi žádná poznámka');
    assert.match(Chain.stepHtml(attempt, 5, trial), /Nanečisto vedle, do výsledku se to nepočítá\./);
    assert.match(Chain.stepHtml(attempt, 5), /Na tenhle článek už nedošlo\./);
    assert.match(Chain.stepHtml(attempt, 4, trial), /Tady se řetěz přetrhl\./, 'platný článek beze změny');
    for (const page of [offer, asking, miss, html, Chain.pathHtml(attempt, trial), Chain.stepHtml(attempt, 6, trial)]) {
        assert.doesNotMatch(page, /\sstyle=|\son[a-z]+=|<script/i);
        assert.doesNotMatch(page.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ''), /;|…|\.\.\./);
    }
});
