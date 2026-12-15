// Otázka bez opory (quiz-core.js composeRound: rescue, od SUPPORT_FROM): chudý popis bez konkrétního údaje, který mezi možnostmi
// odpověď neurčí, a nic dalšího ukázaného hned (fakta, rozlišující údaj, obrázek). Doplní se jen zobrazením (možnosti stejné):
// další věty úvodu v popisu, jinak ověřená fotka hned jako obrázek otázky, jinak fakta z pozdější nápovědy; co nemá nic, vrátí
// rescue 'none' (trénink ji vymění, app.js roundWeakness). Hlášení: Dnešní otázky 7. 12. 2026, Jídlo a pití 7/16, „Co je to?“
// se štítkem jedlá houba a jediným popisem „[***] je rod vřeckovýtrusných hub.“ mezi Lanýžem, Žampionem, Hlívou ústřičnou
// a Šiitake, jediná nápověda Fotka. Položka nemá fakta (f: {}) a Dnešní otázky ji vyměnit nesmí (stejná pro všechny).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadContext } = require('./pipeline.js');
const { readSource } = require('./source-read.js');
const core = require('../quiz-core.js');

const jidlo = loadContext('jidlo');
const LANYZ = 'Q2690965';
const CHOICES = [LANYZ, 'Q227690', 'Q186451', 'Q320999'];
// Úvod článku Lanýž z cs.wikipedia.org: jediná věta
const INTRO = 'Lanýž (Tuber) je rod vřeckovýtrusných hub.';
const DAY = '2026-12-07';

const lanyzQuestion = () => ({
    type: 'name', title: 'Co je to?', showName: false, accepted: core.nameAnswers(jidlo.byId.get(LANYZ), []), answerLabel: 'Lanýž', placeholder: '',
    choices: CHOICES.map(id => ({ id, label: jidlo.byId.get(id).n, correct: id === LANYZ }))
});
const article = (intro = INTRO) => ({ ...core.processWikiText(intro), fallback: false });
const wikidata = () => ({ description: '', funFacts: [], more: '', fallback: true });
// Dnešní otázka: možnosti jen podle dat (stableChoices), semínko dne. Pravidlo skoro prázdného popisu (SCANT_TEXT_FROM) je vypnuté
// (legacyScant), ať se tu ověří jen otázka bez opory; skoro prázdný popis hlídá tests/popis-skoro-prazdny.test.js
const compose = ({ ctx = jidlo, item = jidlo.byId.get(LANYZ), fetched = article(), ...options } = {}) => core.composeRound({ item, ctx, question: lanyzQuestion(), fetched,
    stableChoices: true, swaps: true, rng: core.createSeededRandom(`mudrlant-jidlo-${DAY}`), photoUrl: 'https://upload.wikimedia.org/lanyz.jpg', textPhotos: new Set(), legacyScant: true, ...options });
const labels = (round) => round.question.choices.map(choice => choice.label);
const kinds = (round) => round.plan.hints.map(hint => hint.kind);

test('pravidlo platí od 8. 12. 2026 (dnešní sada se nezmění)', () => {
    assert.equal(core.SUPPORT_FROM, '2026-12-08');
    assert.ok(core.SUPPORT_FROM > DAY);
    assert.ok(core.SUPPORT_FROM > core.RICH_TEXT_FROM && core.SUPPORT_FROM > core.BARE_TEXT_FROM);
});

test('Lanýž před pravidlem: jen chudý popis, žádná fakta ani rozlišující údaj, jediná nápověda Fotka', () => {
    assert.deepEqual(jidlo.byId.get(LANYZ).f, {}, 'položka nemá fakta');
    const before = compose({ legacySupport: true, photoReady: true });
    assert.equal(before.texts.questionText, '[***] je rod vřeckovýtrusných hub.');
    assert.equal(before.plan.thin, true);
    assert.deepEqual(before.plan.leadFacts, []);
    assert.deepEqual(before.plan.clue, []);
    assert.equal(before.leadPhoto, null);
    assert.deepEqual(kinds(before), ['photo']);
    assert.equal(before.rescue, '');
});

test('Lanýž po pravidle: fotka je hned součástí otázky, popis je nápověda, možnosti se nezmění', () => {
    const before = compose({ legacySupport: true, photoReady: true });
    const after = compose({ photoReady: true });
    assert.equal(after.rescue, 'photo');
    assert.ok(after.leadPhoto, 'fotka je obrázek otázky');
    assert.equal(after.leadPhoto.file, jidlo.byId.get(LANYZ).im);
    assert.equal(after.plan.thin, false, 'otázku nese fotka');
    assert.ok(!kinds(after).includes('photo'), 'fotka už není placená nápověda');
    assert.deepEqual(after.plan.hints.filter(hint => hint.kind === 'text').map(hint => hint.text), ['[***] je rod vřeckovýtrusných hub.'], 'popis zůstal jako nápověda');
    assert.deepEqual(labels(after), labels(before), 'jen zobrazení: možnosti stejné');
    assert.equal(after.ambiguous, false);
});

test('bez Wikipedie (prázdný popis z Wikidat): stejné možnosti i fotka hned, nezávisle na tom, jestli se úvod načetl', () => {
    const withWiki = compose({ photoReady: true });
    const without = compose({ fetched: wikidata(), photoReady: true });
    assert.deepEqual(labels(without), labels(withWiki));
    assert.equal(without.rescue, 'photo');
    assert.equal(without.leadPhoto.file, withWiki.leadPhoto.file);
});

test('fotka se nenačetla a položka nemá fakta: rescue none (trénink otázku vymění, dnešní ji nechá)', () => {
    const after = compose({ photoReady: false });
    assert.equal(after.rescue, 'none');
    assert.equal(after.leadPhoto, null);
    assert.equal(after.plan.thin, true);
    assert.deepEqual(after.plan.leadFacts, []);
});

test('bez fotky doplní otázku fakta z pozdější nápovědy (vědecký název), z nápovědy zmizí', () => {
    const item = { ...jidlo.byId.get(LANYZ), f: { lat: 'Tuber' } };
    const ctx = { ...jidlo, byId: new Map([...jidlo.byId, [LANYZ, item]]) };
    const before = compose({ ctx, item, legacySupport: true, photoReady: false });
    assert.deepEqual(before.plan.leadFacts, [], 'vědecký název je poslední nápověda, ne fakt ukázaný hned');
    const after = compose({ ctx, item, photoReady: false });
    assert.equal(after.rescue, 'facts');
    assert.deepEqual(after.plan.leadFacts, [{ label: 'Vědecký název', value: 'Tuber' }]);
    assert.ok(!after.plan.hints.some(hint => hint.kind === 'facts' && hint.facts.some(fact => fact.value === 'Tuber')), 'fakt se v nápovědě neopakuje');
    assert.deepEqual(labels(after), labels(before));
});

test('další věty úvodu, které zůstaly nápovědou, přejdou do popisu dřív než fotka', () => {
    // Popis z úvodu má nejvýš tři věty (processWikiText); bez bohatšího textu (legacyRich) je čtvrtá věta nápovědou Další věty
    const intro = 'Lanýž (Tuber) je rod hub. Roste pod zemí. Je velmi drahý. Plodnice rostou u kořenů dubů a lísek a k jejich hledání se používají cvičení psi nebo prasata.';
    const before = compose({ fetched: article(intro), legacyRich: true, legacySupport: true, photoReady: true });
    assert.ok(kinds(before).includes('excerpt'), 'věta je nápověda Další věty');
    assert.equal(before.plan.thin, true);
    const after = compose({ fetched: article(intro), legacyRich: true, photoReady: true });
    assert.equal(after.rescue, 'excerpt');
    assert.match(after.texts.questionText, /^\[\*\*\*\] je rod hub\. Roste pod zemí\. Je velmi drahý\. Plodnice rostou u kořenů/);
    assert.equal(after.plan.thin, false);
    assert.equal(after.leadPhoto, null, 'popis stačí, fotka zůstane nápovědou');
    assert.ok(kinds(after).includes('photo'));
    assert.deepEqual(labels(after), labels(before));
});

test('krátký popis s konkrétním údajem (jméno, rok) oporu má: nic se nemění', () => {
    const round = compose({ fetched: article('Lanýž (Tuber) je rod hub, který popsal Pier Antonio Micheli roku 1729.'), photoReady: true });
    assert.equal(round.plan.thin, true);
    assert.equal(round.rescue, '');
    assert.equal(round.leadPhoto, null);
});

test('Tajemná otázka (plain) a Dobývání (fixed) mají vlastní nápovědy: beze změny', () => {
    assert.equal(compose({ photoReady: true, plain: true }).rescue, '');
    assert.equal(compose({ photoReady: true, fixed: true, swaps: false }).rescue, '');
    assert.equal(compose({ photoReady: true, plain: true }).leadPhoto, null);
});

test('stav před úpravou pro audit (unique: false) se nemění', () => {
    const round = compose({ photoReady: true, unique: false });
    assert.equal(round.rescue, '');
    assert.equal(round.leadPhoto, null);
});

test('roundWeakness: výměna kvůli chudému popisu dá přednost otázce s lepší oporou', () => {
    assert.equal(core.roundWeakness({ thin: false }), 0);
    assert.equal(core.roundWeakness({ thin: true }), 1, 'chudý popis s fakty hned');
    assert.equal(core.roundWeakness({ thin: false, rescue: 'photo' }), 2, 'doplněná fotkou');
    assert.equal(core.roundWeakness({ thin: true, rescue: 'facts' }), 2);
    assert.equal(core.roundWeakness({ thin: true, rescue: 'none' }), 3, 'jen chudý popis');
    assert.equal(core.roundWeakness(null), 4);
});

test('app.js: trénink otázku bez opory vymění a nevezme horší náhradu; Dnešní otázky, výzva, Kvíz dne a Víkendový kvíz ji nemění', () => {
    const source = readSource('app.js');
    assert.match(source, /const swapsThin = !picked\.stable && mode !== 'challenge' && mode !== 'quiz' && mode !== 'vikend';/);
    assert.match(source, /if \(roundWeakness\(candidate\) >= weak\) continue;/);
    assert.match(source, /legacySupport: String\(options\.day \|\| \(\(options\.mode \|\| mode\) === 'challenge' \? getDayKey\(\) : SUPPORT_FROM\)\) < SUPPORT_FROM/);
    assert.doesNotMatch(source, /data\.thin && /, 'výměna se řídí oporou (roundWeakness), ne jen příznakem thin');
});
