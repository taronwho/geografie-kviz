// Nečitelný úvod kvůli přívlastku nesprávné možnosti (quiz-core.js hideOtherChoices loose, tooManyMasksLoose, composeRound od SCANT_TEXT_FROM).
// Hlášení: Kvíz dne 13. 12. 2026, 5/10, Fyzika, Pojem, „Který zákon, jev nebo pojem to je?“, popis jen „Fyzikální veličina.“, možnosti
// Izolátor, Magnetické pole, Polovodič, Elektrický vodič; po odpovědi dlouhý úvod a tři zajímavosti.
// Příčina: z nesprávné možnosti Elektrický vodič se zakrývalo její odlišující slovo „Elektrický“ (vodič je přívlastek malým písmenem,
// ten se nezakrývá), takže každé „elektrický, elektrických, elektrické“ v úvodu zmizelo. Spolu se zakrytým „pole“ a „magnetů“ (slova
// odpovědi) měla úvodní věta pět [***] a další věty po dvou [***] na sedm slov: všechno nečitelné (tooManyMasks), popis byl krátký
// popis z Wikidat. Od 14. 12. se skoro prázdný popis (isScantText) sestaví znovu: úvodní přívlastek nesprávné možnosti se zakryje jen
// ve spojení celé možnosti (elektrických vodičů) a zakrytý podmět věty („[***] je …“) se do čitelnosti nepočítá. Odpověď se zakrývá
// stejně, poslední pojistka (leakFreeText) platí a možnosti se nemění.
// Od 14. 12. se zakryjí i složeniny s kmenem odpovědi (elektro|magnet|ického: hideAnswerCompounds), jen v zobrazeném textu.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadContext, loadIntros, questionsFor } = require('./pipeline.js');
const { readSource } = require('./source-read.js');
const core = require('../quiz-core.js');

const fyzika = loadContext('fyzika');
const byName = (name) => fyzika.items.find(item => item.n === name);
const REAL = byName('Magnetické pole');
const CHOICES = ['Izolátor', 'Magnetické pole', 'Polovodič', 'Elektrický vodič'].map(byName);
// Úvod článku Magnetické pole z cs.wikipedia.org (prostý text úvodu, jak ho aplikace načte): dvě věty popisu a tři zajímavosti
const INTRO = 'Magnetické pole je fyzikální pole, jehož zdrojem je pohybující se elektrický náboj, tj. elektrický proud. Magnetické pole lze tedy pozorovat kolem elektrických vodičů, kde je zdrojem pole volný elektrický proud, ale také kolem tzv. permanentních magnetů, kde jsou zdrojem pole vázané elektrické proudy. Magnetické pole může být také vyvoláno změnami elektrického pole. V případě časově neměnného magnetického pole (tj. pole, které se v čase nemění) mluvíme o magnetostatickém poli. Magnetické pole je dílčím projevem obecného elektromagnetického pole.';
const DAY = '2026-12-13';

const question = () => ({
    type: 'name', title: 'Který zákon, jev nebo pojem to je?', showName: false, accepted: core.nameAnswers(REAL, []), answerLabel: REAL.n, placeholder: '',
    choices: CHOICES.map(item => ({ id: item.q, label: item.n, correct: item === REAL }))
});
const article = () => ({ ...core.processWikiText(INTRO), fallback: false });
const compose = (options = {}) => core.composeRound({ item: REAL, ctx: fyzika, question: question(), fetched: article(), stableChoices: true, swaps: true,
    rng: core.createSeededRandom(`mudrlant-quiz-${DAY}`), photoUrl: null, describeVisual: () => null, textPhotos: new Set(), photoReady: true, ...options });
const labels = (round) => round.question.choices.map(choice => choice.label);
const leftOver = (text) => core.answerWordsLeft(text, question().choices, { isGeneric: (word) => core.isGenericWord(word, core.genericWordsOf(fyzika)) });

test('položky a úvod odpovídají hlášení', () => {
    assert.ok(REAL && CHOICES.every(Boolean));
    assert.equal(REAL.d, 'fyzikální veličina');
    const fetched = article();
    assert.match(fetched.description, /^Magnetické pole je fyzikální pole/);
    assert.equal(fetched.funFacts.length, 3);
});

test('dnes (před SCANT_TEXT_FROM) beze změny: úvod je nečitelný, popis z Wikidat „Fyzikální veličina.“', () => {
    assert.ok(core.SCANT_TEXT_FROM > DAY);
    const before = compose({ legacyScant: true });
    assert.equal(before.texts.questionText, 'Fyzikální veličina.');
    assert.equal(before.texts.origin, 'fallback');
    assert.equal(before.looseText, false);
    // Příčina: „elektrický“ z nesprávné možnosti Elektrický vodič zakryté všude, k tomu slova odpovědi
    const censored = core.hideAnswer(article().description, question(), REAL, fyzika, { lead: true });
    assert.ok((censored.match(/\[\*\*\*\]/g) || []).length >= 10, censored);
    assert.doesNotMatch(censored, /elektrick/i);
    assert.equal(core.tooManyMasks(censored), true);
});

test('od 14. 12.: popis je čitelná část úvodu bez odpovědi, možnosti stejné', () => {
    const before = compose({ legacyScant: true });
    const after = compose();
    assert.equal(after.texts.origin, 'article');
    assert.match(after.texts.questionText, /^\[\*\*\*\] je fyzikální \[\*\*\*\], jehož zdrojem je pohybující se elektrický náboj, to jest elektrický proud\./);
    assert.match(after.texts.questionText, /vyvoláno změnami elektrického \[\*\*\*\]/);
    // Složenina s kmenem odpovědi (elektro|magnet|ického) se zakryje také
    assert.match(after.texts.questionText, /dílčím projevem obecného \[\*\*\*\]\.$/);
    assert.doesNotMatch(after.texts.questionText, /magnet/i);
    assert.equal(core.isScantText(after.texts.questionText), false);
    assert.doesNotMatch(after.texts.questionText, /(?<!\p{L})pol(?:e|i)(?!\p{L})|(?<!\p{L})magnet/iu);
    assert.deepEqual(leftOver(after.texts.questionText), []);
    assert.deepEqual(labels(after), labels(before));
    assert.equal(after.looseText, true);
    // Výsledek ukáže věty, které otázka ukázala, celé
    assert.ok(after.texts.extra.some(sentence => sentence.startsWith('Magnetické pole může být také vyvoláno')));
});

test('hideOtherChoices loose: přívlastek nesprávné možnosti se zakryje jen ve spojení celé možnosti', () => {
    const text = 'Proud teče kolem elektrických vodičů, elektrický náboj se pohybuje a elektrický vodič vede proud.';
    const strict = core.hideOtherChoices(text, question(), fyzika).replaceAll(core.CHOICE_MARK, '[***]');
    const loose = core.hideOtherChoices(text, question(), fyzika, '', { loose: true }).replaceAll(core.CHOICE_MARK, '[***]');
    assert.equal(strict, 'Proud teče kolem [***] vodičů, [***] náboj se pohybuje a [***] vodič vede proud.');
    assert.equal(loose, 'Proud teče kolem [***], elektrický náboj se pohybuje a [***] vede proud.');
    // Odlišující slovo, které přívlastkem není (Polovodič, Izolátor), se zakrývá dál
    assert.equal(core.hideOtherChoices('Polovodič je látka, izolátor ne.', question(), fyzika, '', { loose: true }).replaceAll(core.CHOICE_MARK, '[***]'), '[***] je látka, [***] ne.');
});

test('Wikipedie se načetla později (retextRound): od 14. 12. stejný čitelný popis, dnes jako dřív', () => {
    const data = compose();
    const late = core.retextRound({ item: REAL, ctx: fyzika, question: data.question, fetched: article(), loose: true });
    assert.equal(late.origin, 'article');
    assert.equal(late.questionText, data.texts.questionText);
    const today = core.retextRound({ item: REAL, ctx: fyzika, question: data.question, fetched: article() });
    assert.notEqual(today.origin === 'article' && !core.isScantText(today.questionText), true);
});

test('hideAnswerCompounds: složenina s kmenem odpovědi za předponou, ne krátké kmeny ani obecná slova', () => {
    const q = question();
    const hide = (text) => core.hideAnswerCompounds(text, q, REAL, fyzika);
    assert.equal(hide('[***] je projevem obecného elektromagnetického [***].'), '[***] je projevem obecného [***].');
    assert.equal(hide('Elektromagnetismus je obor. Geomagnetické bouře.'), '[***] je obor. [***] bouře.');
    // Slovo, které kmenem začíná, zakrývá hideAnswer; tady zůstane, stejně jako slova bez kmene
    assert.equal(hide('Magnetismus, elektrický proud a pole.'), 'Magnetismus, elektrický proud a pole.');
    // Otázka se jménem (showName) a otázky jiného druhu beze změny
    assert.equal(core.hideAnswerCompounds('elektromagnetického', { ...q, showName: true }, REAL, fyzika), 'elektromagnetického');
    // Krátký kmen (Real, Brazilský real: „real“) nic nezakryje
    const vlajky = loadContext('vlajky');
    const realItem = vlajky.byId.get('Q173117');
    const realQuestion = { type: 'name', title: 'Která měna to je?', showName: false, choices: [{ id: realItem.q, label: realItem.n, correct: true }] };
    assert.equal(core.hideAnswerCompounds('Ireálné a surreálné číslo.', realQuestion, realItem, vlajky), 'Ireálné a surreálné číslo.');
});

test('Dobývání (fixed) beze změny', () => {
    const fixed = compose({ fixed: true, swaps: false });
    const legacy = compose({ fixed: true, swaps: false, legacyScant: true });
    assert.equal(fixed.texts.questionText, legacy.texts.questionText);
    assert.equal(fixed.looseText, false);
});

test('app.js: příznak looseText v datech otázky a retextRound s ním', () => {
    const source = readSource('app.js');
    assert.match(source, /\.\.\.\(composed\.looseText \? \{ looseText: true \} : \{\}\)/);
    assert.match(source, /retextRound\(\{ item, ctx, question: data\.question, fetched, loose: Boolean\(data\.looseText\), calmer: Boolean\(data\.calmText\), people: Boolean\(data\.peopleText\) \}\)/);
});

test('napříč tématy (vzorek úvodů): skoro prázdný popis dostane čitelný úvod bez odpovědi; složeniny s kmenem odpovědi jen výjimečně', () => {
    let scant = 0;
    let readable = 0;
    const compounds = new Set();
    for (const [key, entry] of Object.entries(loadIntros())) {
        const [topicId, id] = key.split(':');
        const ctx = loadContext(topicId);
        const item = ctx.byId.get(id);
        if (!item) continue;
        const q = questionsFor(ctx, item)[0];
        if (!q || !q.choices || q.choices.length < 2) continue;
        const fetched = { ...core.processWikiText(entry.extract), fallback: false };
        const short = { description: item.d ? `${item.d.charAt(0).toUpperCase()}${item.d.slice(1)}.` : '', funFacts: [], more: '', fallback: true };
        const strict = core.buildQuestionTexts(item, ctx, q, fetched, { short });
        // Složeniny s kmenem odpovědi (nikotinamidadenindinukleotid u Adeninu, tetrahydroxohlinitanový u Hydroxidu hlinitého)
        if ([strict.questionText, strict.moreText].some(value => core.hideAnswerCompounds(value, q, item, ctx) !== value)) compounds.add(key);
        if (!core.isScantText(strict.questionText)) continue;
        scant += 1;
        const loose = core.buildQuestionTexts(item, ctx, q, fetched, { short, looseChoices: true });
        if (loose.origin !== 'article' || !loose.questionText || core.isScantText(loose.questionText)) continue;
        readable += 1;
        const extra = core.genericWordsOf(ctx);
        const keep = [q.title, item.ty, ...(ctx.topic.keepWords ? ctx.topic.keepWords(q.type, item, ctx) : [])].filter(Boolean);
        assert.deepEqual(core.answerWordsLeft(loose.questionText, q.choices, { isGeneric: (word) => core.isGenericWord(word, extra), keep }), [], `${key}: ${loose.questionText}`);
        assert.ok(!core.tooManyMasks(loose.questionText.replace(/(^|[.!?]\s+)\[\*\*\*\](?=\s)/g, '$1X')), `${key}: čitelný ${loose.questionText}`);
    }
    assert.ok(compounds.has('chemie:Q15277') && compounds.has('chemie:Q407125'), [...compounds].join(', '));
    assert.ok(compounds.size <= 8, `složeniny zakryté u ${compounds.size} položek: ${[...compounds].join(', ')}`);
    // Vzorek úvodů (tests/wiki-intros.json, 1128 položek všech témat): 37 skoro prázdných popisů, z nich 9 dostane čitelný úvod
    assert.ok(scant >= 20, `skoro prázdných popisů ${scant}`);
    assert.ok(readable >= 8, `čitelný úvod místo skoro prázdného popisu: ${readable} z ${scant}`);
});
