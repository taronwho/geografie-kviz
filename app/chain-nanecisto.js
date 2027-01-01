// Řetězovka: dohrání nanečisto po přetržení řetězu. Platný výsledek je v tu chvíli zapsaný a odeslaný, tady se jen odpovídá na zbylé
// články pro radost: bez bodů, XP, série, odznaků, statistik a serveru, bez Záchrany a chyba nic nepřetrhne. Pokus (attempt) se jen čte
// a zkouška žije jen v paměti ovladače (chain.js), takže obnovení stránky ji zahodí a výsledek zůstane.
// Čistá logika bez DOMu. Popis: docs/sovicka/142-retezovka-vzhled.md, testy: tests/chain-nanecisto.test.js, tests/e2e-chain.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantChainNanecisto = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // ctx = { LINKS, stripStates (chain-ui.js: stavy článků pokusu) }
    const create = ({ LINKS, stripStates }) => {
        const brokenAt = (attempt) => { const row = attempt && attempt.done ? attempt.results.find(entry => !entry.correct) : null; return row ? row.k : 0; };
        // Dohrát jde jen přetržený řetěz, za kterým ještě nějaký článek zbývá (po přetržení na posledním není co)
        const canTry = (attempt) => { const k = brokenAt(attempt); return k > 0 && k < LINKS; };
        // Zkouška = { attempt (platný pokus, jen ke čtení), from (první zbylý článek), results [{ k, correct, chosen }], done }
        const start = (attempt) => (canTry(attempt) ? { attempt, from: brokenAt(attempt) + 1, results: [], done: false } : null);
        const ask = (trial) => {
            if (!trial || trial.done) return null;
            const k = trial.from + trial.results.length;
            const question = trial.attempt.chain.questions[k - 1];
            return question ? { k, question, rescue: null } : null;
        };
        // Odpověď: vrátí novou zkoušku a výsledek ('right' | 'miss'), po chybě se jde dál stejně jako po správné odpovědi
        const answer = (trial, chosenId) => {
            const now = ask(trial);
            if (!now || !now.question.options.some(option => option.id === chosenId)) return { trial, outcome: null };
            const correct = now.question.options[now.question.answer].id === chosenId;
            return { trial: { ...trial, results: [...trial.results, { k: now.k, correct, chosen: chosenId }], done: now.k >= LINKS }, outcome: correct ? 'right' : 'miss' };
        };
        const rowOf = (trial, k) => (trial ? trial.results.find(row => row.k === k) || null : null);
        // Stavy článků pro řetěz nad hrou: platná část beze změny, za ní zodpovězené nanečisto a článek na řadě
        const states = (trial, phase = 'ask') => stripStates(trial.attempt, { phase: 'result' }).map((state, i) => {
            const row = rowOf(trial, i + 1);
            if (row) return row.correct ? 'trial-right' : 'trial-wrong';
            const now = phase === 'ask' ? ask(trial) : null;
            return now && now.k === i + 1 ? 'current' : state;
        });
        const summary = (trial) => ({ right: trial ? trial.results.filter(row => row.correct).length : 0, total: trial ? trial.results.length : 0 });
        return { brokenAt, canTry, start, ask, answer, rowOf, states, summary };
    };
    return { create };
});
