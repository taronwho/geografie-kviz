// Skoro prázdný popis (quiz-core.js isScantText, composeRound od SCANT_TEXT_FROM): po zakrytí jediná krátká věta (nejvýš
// MAX_SCANT_WORDS obsahových slov) nebo žádný popis je chudý vždy, i když fakta ukázaná hned odpověď mezi možnostmi určí.
// Hlášení: Kvíz dne 7/10, Měna, „Která měna to je?“, popis jen „Oficiální platidlo v [***].“ s fakty Kontinent: Jižní Amerika
// a Od roku: 1994, možnosti Americký dolar, Bolivijský boliviano, Paraguayský guaraní, Brazilský real, nápověda 1/2 Čísla a fakta.
// Příčina: úvod článku Brazilský real má po zakrytí pět [***] v první větě (nečitelný, tooManyMasks), takže popis je krátký popis
// z Wikidat (origin 'fallback'), poslední věta úvodu („Do oběhu se dostal v roce 1994.“) jen opakuje fakt Od roku a vypadne.
// Pravidlo otázky bez opory (SUPPORT_FROM) se nespustilo, protože hráč hned viděl fakta a Od roku 1994 vyvrátil všechny nesprávné
// možnosti (unresolved prázdné). Teď se takový popis doplní: další věty úvodu, jinak fotka hned, jinak fakta z pozdější nápovědy,
// dokud hráč nevidí aspoň MIN_SCANT_LEAD_FACTS faktů; co nemá nic, vrátí rescue 'none' (trénink ji vymění).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadContext } = require('./pipeline.js');
const { readSource } = require('./source-read.js');
const core = require('../quiz-core.js');

const vlajky = loadContext('vlajky');
const REAL = 'Q173117';
const CHOICES = [REAL, 'Q4917', 'Q207514', 'Q200737'];
// Úvod článku Brazilský real z cs.wikipedia.org (prostý text úvodu, jak ho aplikace načte)
const INTRO = 'Real je zákonné platidlo jihoamerického státu Brazílie. Jeho ISO 4217 kód je BRL. Jedna setina realu se nazývá centavo. Do oběhu se dostal v roce 1994.';
const DAY = '2026-12-13';

const realQuestion = () => ({
    type: 'name', title: 'Která měna to je?', showName: false, accepted: core.nameAnswers(vlajky.byId.get(REAL), []), answerLabel: 'Brazilský real', placeholder: '',
    choices: CHOICES.map(id => ({ id, label: vlajky.byId.get(id).n, correct: id === REAL }))
});
const article = (intro = INTRO) => ({ ...core.processWikiText(intro), fallback: false });
const wikidata = () => ({ description: 'Oficiální platidlo v Brazílii.', funFacts: [], more: '', fallback: true });
// Kvíz dne: možnosti jen podle dat (stableChoices), semínko dne; vlajka státu jako poslední nápověda
// legacyStars: stav před STARS_FROM; po něm má real vlastní zajímavost (tests/popis-citelnost.test.js)
const describeVisual = (spec) => (spec && spec.type ? { name: spec.type === 'image' ? 'vlajka' : spec.type, icon: 'flag' } : null);
const compose = ({ ctx = vlajky, item = vlajky.byId.get(REAL), fetched = article(), ...options } = {}) => core.composeRound({ item, ctx, question: realQuestion(), fetched,
    stableChoices: true, swaps: true, rng: core.createSeededRandom(`mudrlant-quiz-${DAY}`), photoUrl: null, describeVisual, textPhotos: new Set(), photoReady: true, legacyStars: true, ...options });
const labels = (round) => round.question.choices.map(choice => choice.label);
const factLabels = (round) => round.plan.leadFacts.map(fact => fact.label);

test('pravidlo platí od 14. 12. 2026 (dnešní sada se nezmění)', () => {
    assert.equal(core.SCANT_TEXT_FROM, '2026-12-14');
    assert.ok(core.SCANT_TEXT_FROM > DAY);
    assert.ok(core.SCANT_TEXT_FROM > core.SUPPORT_FROM);
});

test('isScantText: jediná krátká věta nebo nic je skoro prázdný popis, delší či víc vět ne', () => {
    assert.equal(core.isScantText('Oficiální platidlo v [***].'), true);
    assert.equal(core.isScantText('[***] je rod vřeckovýtrusných hub.'), true);
    assert.equal(core.isScantText('Japonský judista.'), true);
    assert.equal(core.isScantText('[***] je americký filmový herec.'), true);
    assert.equal(core.isScantText(''), true);
    assert.equal(core.isScantText('Nejvyšší hora San Marina.'), false);
    assert.equal(core.isScantText('[***] je americký filmový režisér, producent a scenárista.'), false);
    assert.equal(core.isScantText('[***] je rod hub. Roste pod zemí.'), false);
});

test('Brazilský real před pravidlem: úvod je nečitelný, popis z Wikidat, fakta hned odpověď určí, takže pravidlo bez opory mlčí', () => {
    const before = compose({ legacyScant: true });
    assert.equal(before.texts.questionText, 'Oficiální platidlo v [***].');
    assert.equal(before.texts.origin, 'fallback', 'úvod článku má po zakrytí moc [***], popis je z Wikidat');
    assert.equal(before.texts.moreText, '', 'poslední věta úvodu jen opakuje fakt Od roku');
    assert.equal(before.plan.thin, true);
    assert.deepEqual(factLabels(before), ['Kontinent', 'Od roku']);
    assert.deepEqual(before.plan.unresolved, [], 'Od roku 1994 vyvrátí všechny nesprávné možnosti');
    assert.equal(before.rescue, '');
    assert.ok(before.plan.hints.some(hint => hint.kind === 'facts' && hint.label === 'čísla a fakta'));
});

// Od 14. 12. se nečitelný úvod zkusí znovu s mírnějším posouzením (zakrytý podmět věty se do čitelnosti nepočítá, tests/popis-necitelny-uvod.test.js):
// úvod Brazilského realu má pak čitelný popis z článku; skoro prázdný popis z Wikidat zůstane, když se Wikipedie nenačte
test('Brazilský real po pravidle: popis je čitelný úvod článku, fakta zůstanou nápovědou, možnosti stejné', () => {
    const before = compose({ legacyScant: true });
    const after = compose();
    assert.equal(after.texts.origin, 'article');
    assert.equal(after.texts.questionText, '[***] je zákonné platidlo jihoamerického státu [***]. Jeho ISO 4217 kód je [***]. Jedna setina [***] se nazývá centavo.');
    assert.equal(core.isScantText(after.texts.questionText), false);
    assert.equal(after.rescue, '');
    assert.ok(after.plan.hints.some(hint => hint.kind === 'facts'), 'fakta zůstanou nápovědou');
    assert.ok(after.plan.hints.some(hint => hint.kind === 'visual'), 'vlajka státu zůstane nápovědou');
    assert.deepEqual(labels(after), labels(before), 'jen zobrazení: možnosti stejné');
    assert.equal(after.ambiguous, false);
});

test('bez Wikipedie (popis z Wikidat „Oficiální platidlo v [***].“): fakta z pozdější nápovědy hned, možnosti stejné', () => {
    const before = compose({ legacyScant: true });
    const without = compose({ fetched: wikidata() });
    assert.equal(without.texts.questionText, 'Oficiální platidlo v [***].');
    assert.equal(without.rescue, 'facts');
    assert.ok(without.plan.leadFacts.length >= 3);
    assert.deepEqual(factLabels(without), ['Kontinent', 'Od roku', 'Kód ISO']);
    assert.ok(!without.plan.hints.some(hint => hint.kind === 'facts' && hint.facts.some(fact => fact.label === 'Kód ISO')), 'fakt se v nápovědě neopakuje');
    assert.ok(without.plan.hints.some(hint => hint.kind === 'visual'), 'vlajka státu zůstane nápovědou');
    assert.deepEqual(labels(without), labels(before));
    assert.equal(without.ambiguous, false);
});

test('nic k doplnění (položka bez dalších faktů): rescue none, trénink otázku vymění', () => {
    const item = { ...vlajky.byId.get(REAL), f: { from: 1994 } };
    const ctx = { ...vlajky, byId: new Map([...vlajky.byId, [REAL, item]]) };
    const after = compose({ ctx, item, describeVisual: () => null, fetched: wikidata() });
    assert.equal(after.rescue, 'none');
    assert.ok(after.plan.leadFacts.length < 3);
    assert.equal(core.roundWeakness({ thin: after.plan.thin, rescue: after.rescue }), 3);
});

test('delší popis z úvodu (víc vět) se nemění', () => {
    const intro = 'Real je zákonné platidlo Brazílie. Bankovky vydává centrální banka v hlavním městě. Jedna setina se nazývá centavo.';
    const before = compose({ fetched: article(intro), legacyScant: true });
    const after = compose({ fetched: article(intro) });
    assert.equal(core.isScantText(after.texts.questionText), false);
    assert.equal(after.rescue, before.rescue);
    assert.deepEqual(after.plan.leadFacts, before.plan.leadFacts);
});

test('Tajemná otázka (plain), Dobývání (fixed) a audit (unique: false) beze změny', () => {
    assert.equal(compose({ plain: true }).rescue, '');
    assert.equal(compose({ fixed: true, swaps: false }).rescue, '');
    assert.equal(compose({ unique: false }).rescue, '');
});

test('obecně napříč tématy: skoro prázdný popis z Wikidat má po pravidle oporu, nebo rescue none; možnosti stejné', () => {
    const { TOPIC_IDS, questionsFor } = require('./pipeline.js');
    let checked = 0;
    for (const id of TOPIC_IDS) {
        const ctx = loadContext(id);
        const step = Math.max(1, Math.floor(ctx.items.length / 6));
        for (const item of ctx.items.filter((_, index) => index % step === 0)) {
            const question = questionsFor(ctx, item)[0];
            if (!question || !question.choices || question.choices.length < 2) continue;
            const shown = ctx.topic.questionImage ? ctx.topic.questionImage(item, ctx, question.type) : null;
            if (shown) continue;
            const fetched = { description: item.d ? `${item.d.charAt(0).toUpperCase()}${item.d.slice(1)}.` : '', funFacts: [], more: '', fallback: true };
            const run = (legacyScant) => core.composeRound({ item, ctx, question: JSON.parse(JSON.stringify(question)), fetched, stableChoices: true, swaps: true,
                rng: core.createSeededRandom(item.q), photoUrl: 'https://upload.wikimedia.org/x.jpg', textPhotos: new Set(), photoReady: true, legacyScant });
            const before = run(true);
            const after = run(false);
            if (after.special) continue;
            assert.deepEqual(after.question.choices, before.question.choices, `${id}/${item.n}: možnosti stejné`);
            if (!core.isScantText(after.texts.questionText)) continue;
            checked += 1;
            const supported = Boolean(after.leadPhoto) || after.plan.leadFacts.length >= 3;
            assert.ok(supported || after.rescue === 'none', `${id}/${item.n}: „${after.texts.questionText}“ bez opory (${after.rescue})`);
        }
    }
    assert.ok(checked >= 20, `ověřeno ${checked} otázek se skoro prázdným popisem`);
});

test('app.js: denní módy podle dne otázky, výzvy a turnaj podle dneška, trénink hned', () => {
    const source = readSource('app.js');
    assert.match(source, /legacyScant: String\(options\.day \|\| \(\(options\.mode \|\| mode\) === 'challenge' \? getDayKey\(\) : SCANT_TEXT_FROM\)\) < SCANT_TEXT_FROM/);
});

test('Lanýž (jediná věta „[***] je rod vřeckovýtrusných hub.“) s jediným faktem: fakt se ukáže hned, ale opory je málo (none)', () => {
    const jidlo = loadContext('jidlo');
    const LANYZ = 'Q2690965';
    const item = { ...jidlo.byId.get(LANYZ), f: { lat: 'Tuber' } };
    const ctx = { ...jidlo, byId: new Map([...jidlo.byId, [LANYZ, item]]) };
    const question = { type: 'name', title: 'Co je to?', showName: false, accepted: core.nameAnswers(item, []), answerLabel: 'Lanýž', placeholder: '',
        choices: [LANYZ, 'Q227690', 'Q186451', 'Q320999'].map(id => ({ id, label: ctx.byId.get(id).n, correct: id === LANYZ })) };
    const round = (legacyScant) => core.composeRound({ item, ctx, question: { ...question }, fetched: article('Lanýž (Tuber) je rod vřeckovýtrusných hub.'), stableChoices: true, swaps: true,
        rng: core.createSeededRandom('mudrlant-jidlo-2026-12-07'), photoUrl: null, textPhotos: new Set(), photoReady: false, legacyScant });
    assert.equal(round(true).rescue, 'facts', 'otázka bez opory (SUPPORT_FROM) jako dřív');
    const after = round(false);
    assert.deepEqual(after.plan.leadFacts, [{ label: 'Vědecký název', value: 'Tuber' }]);
    assert.equal(after.rescue, 'none');
});
