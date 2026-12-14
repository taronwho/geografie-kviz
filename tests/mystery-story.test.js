// Tajemná otázka dne: děj a postavy díla (mystery-story.js) a nápovědy, které nic neopakují (mystery.js, od STORY_FROM, 15. 12. 2026).
// Hlášení hráče k Tajemné otázce 14. 12. 2026 (Zimní pohádka): „V podstatě tři nápovědy za sebou říkají jen to, že je to Shakespeare…
// A ta rozmazaná fotka je až moc rozmazaná, je to nápověda k ničemu… Určitě musí být v popisu víc věcí, které mohly sloužit jako
// nápovědy, třeba úryvky z děje, jména postav, zápletka.“ Otázka se sestaví jako v aplikaci (app.js createRoundData s options.plain)
// z článku Zimní pohádka (prostý text s nadpisy oddílů jako z API Wikipedie, tests/mystery-story-zimni-pohadka.txt). 14. 12. musí
// dát přesně stejné nápovědy jako dřív (hráči je už viděli), od 15. 12. bez opakování a s postavami a dějem.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const M = require('../mystery.js');
const Story = require('../mystery-story.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const COUNTRIES = JSON.parse(read('data/countries.json')).countries;
const ARTICLE = read('tests/mystery-story-zimni-pohadka.txt');
// Úvod článku (app.js loadWikiExtract: exintro) = text před prvním oddílem
const INTRO = ARTICLE.split(/\n==/)[0];
const photoMasks = JSON.parse(read('data/photo-masks.json'));
const sandbox = { self: { MudrlantCore: core } };
vm.runInNewContext(read('visuals.js'), sandbox);
const describeVisual = (spec) => sandbox.self.MudrlantVisuals.info(spec);
const DAY = '2026-12-14';
const h = { photoFrame: (attrs) => `<div ${attrs}></div>`, visualFrame: (spec, id) => `<div id="${id}"></div>`, avatarHtml: () => '<span></span>', xpLine: () => '' };

const contextOf = (id) => {
    core.setCountries(COUNTRIES);
    const topic = { ...require(`../topics/${id}.js`), nameAliases: (item) => [...(item.al || [])] };
    const data = JSON.parse(read(`data/${id}.json`));
    const items = core.itemsAsOf(data.items, DAY);
    return { topic, items, collections: data.collections || [], countries: COUNTRIES, byId: new Map(items.map(item => [item.q, item])) };
};
// Otázka dne 14. 12. 2026 (Zimní pohádka) ve tvaru createRoundData s úvodem z článku a dějem (data.story)
const zimniPohadka = (() => {
    let cached = null;
    return () => {
        if (cached) return cached;
        const ctx = contextOf('literatura');
        const topicIds = fs.readdirSync(path.join(ROOT, 'topics')).filter(file => file.endsWith('.js')).map(file => file.replace(/\.js$/, '')).sort();
        assert.equal(M.topicForDay(DAY, topicIds), 'literatura');
        const item = M.pickItem(DAY, 'literatura', ctx.items);
        const { topic } = ctx;
        const rng = core.createSeededRandom(M.seedFor(DAY));
        const category = topic.categories.find(entry => entry.key === item.c) || { one: topic.words.one };
        const question = {
            type: 'name', title: (topic.questionTitle && topic.questionTitle(item)) || category.question || topic.words.question, showName: false,
            choices: core.buildItemChoices(item, ctx.items, rng, other => (topic.similarity ? topic.similarity(item, other, ctx) : 0), core.cultureLandsFor(topic, ctx)),
            accepted: core.nameAnswers(item, topic.nameAliases(item, ctx)), placeholder: category.placeholder || topic.words.placeholder, answerLabel: item.n
        };
        const shown = topic.questionImage ? topic.questionImage(item, ctx, 'name') : null;
        const fallback = { description: item.d ? `${item.d.charAt(0).toUpperCase()}${item.d.slice(1)}.` : '', funFacts: [], more: '', fallback: true };
        const photoUrl = core.isRealPhoto(item.im) && item.ih ? core.commonsPhotoUrl(item.im, item.ih, 960) : null;
        const fetched = core.processWikiText(INTRO);
        const composed = core.composeRound({ item, ctx, question, fetched, fallback, stableChoices: true, shown, rng, photoUrl, describeVisual, photoMasks, swaps: true, plain: true, photoReady: true });
        const { hints, leadFacts } = composed.plan;
        const resultFacts = topic.facts(item, ctx, 'result');
        const texts = [composed.texts.questionText, ...hints.filter(hint => (hint.kind === 'excerpt' || hint.kind === 'text') && hint.text).map(hint => hint.text)];
        const data = {
            topic: topic.id, id: item.q, name: item.n, category: item.c, known: item.k === 1, typeLabel: composed.typeLabel, question: composed.question,
            questionText: composed.texts.questionText, photoUrl, hints, leadFacts, resultFacts, questionImage: null, coords: null, isCzech: false,
            riddle: M.riddleOf(item, { ctx, question: composed.question, typeLabel: composed.typeLabel, facts: resultFacts, year: 2026, day: DAY, texts })
        };
        const story = Story.storyData({ extract: ARTICLE, item, ctx, question: composed.question, core, aliases: fetched.aliases || [] });
        cached = { item, ctx, data, story, topicTitle: topic.title };
        return cached;
    };
})();
const partsOf = (clues, type) => clues.flatMap(clue => clue.parts.filter(part => part.type === type));
const textOf = (clues) => clues.flatMap(clue => clue.parts.filter(part => part.type === 'text').map(part => part.text)).join(' | ');

test('děj a postavy: z oddílů Děj a Postavy, začátek příběhu, bez odpovědi a bez konce', () => {
    const { item, story } = zimniPohadka();
    assert.equal(item.n, 'Zimní pohádka');
    assert.ok(story, 'děj se našel');
    assert.deepEqual(story.cast, ['Leontes', 'Hermiona', 'Perdita']);
    assert.equal(story.lines[0].text, 'Děj začíná na Sicílii.');
    assert.ok(story.lines.length >= 4 && story.lines.length <= 8, `${story.lines.length} vět`);
    story.lines.forEach((line, i) => {
        assert.ok(Number.isInteger(line.at) && Number.isInteger(line.p), JSON.stringify(line));
        if (i) assert.ok(line.at > story.lines[i - 1].at, 'věty v pořadí děje');
        assert.ok(line.text.length <= 230, line.text);
        assert.doesNotMatch(line.text, /Zimní pohád|[„“"]|nakonec|na konci|vyjde najevo|ukáže se/iu, line.text);
    });
    // Konec příběhu (Hermiona ožije jako socha) se do nápověd nedostane
    assert.ok(!story.lines.some(line => /sochu|socha/iu.test(line.text)), 'bez rozuzlení');
});

test('děj: pomocné části (nadpisy, jména postav, kategorie)', () => {
    assert.equal(Story.castName('Leontes – sicilský král'), 'Leontes');
    assert.equal(Story.castName('Paní Müllerová: posluhovačka'), 'Paní Müllerová');
    assert.equal(Story.castName('Lady Macbeth, manželka'), 'Lady Macbeth');
    assert.equal(Story.castName('Starý pastýř – Perditin pěstoun'), '');
    assert.equal(Story.castName('dvořané, sluhové, pastýři'), '');
    assert.ok(Story.PLOT_HEADING.test('Děj') && Story.PLOT_HEADING.test('Obsah románu') && Story.PLOT_HEADING.test('Stručný obsah opery') && Story.PLOT_HEADING.test('Nástin děje'));
    assert.ok(!Story.PLOT_HEADING.test('Dějiny') && !Story.PLOT_HEADING.test('Obsazení') && !Story.PLOT_HEADING.test('Námět'));
    assert.ok(Story.CAST_HEADING.test('Postavy') && Story.CAST_HEADING.test('Hlavní postavy') && Story.CAST_HEADING.test('Osoby a obsazení'));
    assert.ok(Story.hasStory('literatura', 'hry') && Story.hasStory('film', 'filmy') && Story.hasStory('hudba', 'opery'));
    assert.ok(!Story.hasStory('zemepis', 'hory') && !Story.hasStory('hudba', 'skladby'));
    const { item, ctx, data } = zimniPohadka();
    assert.equal(Story.storyData({ extract: 'Jen úvod bez oddílů a děje.', item, ctx, question: data.question, core }), null);
    // Děj v pododdílech (jednání) i seznam postav; řádek bez věty (Krátké.) děj není
    const article = 'Úvod.\n\n== Postavy ==\nHamlet – dánský princ\nOfélie – dcera Polonia\n\n== Děj ==\nKrátké.\n=== Jednání 1 ===\nNa hradbách Elsinoru se v noci zjeví duch zesnulého krále a jeho syn se o tom dozví od přátel.';
    assert.deepEqual(Story.sectionsOf(article).map(section => section.title), ['', 'Postavy', 'Děj', 'Jednání 1']);
    assert.deepEqual(Story.storyOf(article), { plot: ['Na hradbách Elsinoru se v noci zjeví duch zesnulého krále a jeho syn se o tom dozví od přátel.'], cast: ['Hamlet', 'Ofélie'] });
});

test('uložený děj: jen v očekávaném tvaru', () => {
    assert.deepEqual(M.cleanStory(null), { lines: [], cast: [] });
    assert.deepEqual(M.cleanStory({ lines: [{ at: 0, p: 0, text: ' Věta. ' }, { at: -1, p: 0, text: 'x' }, { at: 1, p: 0, text: '' }, { at: 2, p: '0', text: 'y' }, 'z'],
        cast: ['Leontes', 'malé', 7, 'A'.repeat(41), 'Hermiona', 'Perdita', 'Paulina'] }),
    { lines: [{ at: 0, p: 0, text: 'Věta.' }], cast: ['Leontes', 'Hermiona', 'Perdita'] });
    assert.equal(M.cleanStory({ lines: Array.from({ length: 12 }, (_, i) => ({ at: i, p: 0, text: `Věta ${i}.` })) }).lines.length, 8);
});

test('14. 12. 2026 (hráči ho už viděli): nápovědy stejné jako dřív, děj se nepoužije', () => {
    const { data, story, topicTitle } = zimniPohadka();
    const before = M.buildClues(data, { topicTitle, day: DAY });
    assert.deepEqual(M.buildClues({ ...data, story }, { topicTitle, day: DAY }), before);
    assert.deepEqual(before.map(clue => clue.title), ['Co hledáme', 'Ano, nebo ne', 'Délka odpovědi · Doba', 'Indicie', 'Souvislost', 'Z popisu', 'Rozmazaná fotka', 'Ostrá fotka']);
    assert.deepEqual(partsOf(before, 'keywords')[0].words, ['Shakespearovy hry', 'Drama']);
    assert.match(textOf(before), /hra Williama Shakespearea, napsaná pravděpodobně/);
    const blur = partsOf(before, 'photo').find(part => part.blur);
    assert.ok(blur && !blur.soft);
    assert.match(M.screenHtml({ day: DAY, shown: 8, clues: before, entry: M.newEntry({}), canGuess: true, pointsNow: 1 }, h), /data-mystery-photo="blur"[^>]*class="[^"]*blur-lg[^"]*"/);
});

test('od 15. 12. 2026: nic se neopakuje, přibudou postavy a děj, fotka rozmazaná méně', () => {
    const { data, story, topicTitle } = zimniPohadka();
    const clues = M.buildClues({ ...data, story }, { topicTitle, day: M.STORY_FROM });
    const titles = clues.map(clue => clue.title);
    assert.equal(clues.length, 8);
    // Indicie se stejným kmenem jako související jméno (Shakespearovy hry × William Shakespeare) vypadne, zůstane Drama
    assert.deepEqual(partsOf(clues, 'keywords').flatMap(part => part.words), ['Drama']);
    assert.equal(partsOf(clues, 'related')[0].name, 'William Shakespeare');
    // Věta, která po odečtení Shakespeara, hry, doby (letopočty) a plnicích slov nic neřekne, se neukáže
    assert.doesNotMatch(textOf(clues), /napsaná pravděpodobně/);
    assert.deepEqual(partsOf(clues, 'cast')[0].names, ['Leontes', 'Hermiona', 'Perdita']);
    const plot = clues.find(clue => /Z děje/.test(clue.title));
    assert.ok(plot, titles.join(' / '));
    assert.match(plot.parts.find(part => part.type === 'text').text, /^Děj začíná na Sicílii\. Český král Polixenes/);
    // Postavy a děj po souvisejícím jménu, před fotkami
    const at = (pattern) => titles.findIndex(title => pattern.test(title));
    assert.ok(at(/Souvislost/) <= at(/Postavy/) && at(/Postavy/) < at(/Z děje/) && at(/Z děje/) < at(/Rozmazaná fotka/), titles.join(' / '));
    // Druhá nápověda Z děje by se musela spojit s jinou: neukáže se (žádné dva úryvky děje v jedné nápovědě)
    assert.equal(clues.filter(clue => /Z děje/.test(clue.title)).length, 1);
    assert.equal(plot.parts.filter(part => part.type === 'text').length, 1);
    const blur = partsOf(clues, 'photo').find(part => part.blur);
    assert.ok(blur && blur.soft);
    const html = M.screenHtml({ day: M.STORY_FROM, shown: 8, clues, entry: M.newEntry({}), canGuess: true, pointsNow: 1 }, h);
    assert.match(html, /data-mystery-photo="blur"[^>]*class="[^"]*blur-\[6px\][^"]*"[^>]*><\/div><span[^>]*>Rozmazaná fotka</);
    assert.match(html, /<ul data-mystery-cast[^>]*>.*Leontes.*Hermiona.*Perdita.*<\/ul>/);
    assert.doesNotMatch(html, /style="/);
    // Třída rozmazání je ve vygenerovaném CSS
    assert.ok(read('styles.css').includes('.blur-\\[6px\\]'), 'blur-[6px] v styles.css');
});

test('od 15. 12. 2026 bez děje (článek se nenačetl): stejné nápovědy bez opakování, jen bez postav a děje', () => {
    const { data, topicTitle } = zimniPohadka();
    const clues = M.buildClues(data, { topicTitle, day: M.STORY_FROM });
    assert.equal(clues.length, 8);
    assert.ok(!clues.some(clue => /Postavy|Z děje/.test(clue.title)));
    assert.doesNotMatch(textOf(clues), /napsaná pravděpodobně/);
    assert.deepEqual(partsOf(clues, 'keywords').flatMap(part => part.words), ['Drama']);
});

test('od 15. 12. 2026: věta s novým údajem zůstane (rozměry nejsou letopočet, pořadí ani délka života nejsou opakování)', () => {
    const data = {
        topic: 'fyzika', id: 'Q1', name: 'Gonggong', typeLabel: 'trpasličí planeta',
        question: { type: 'name', title: 'Který objekt to je?', accepted: ['Gonggong'], choices: [{ label: 'Gonggong', correct: true }] },
        questionText: '[***] je trpasličí planeta za drahou Neptunu. Má rozměry asi 1500×1250 km. Byla objevena v roce 2007.',
        photoUrl: null, leadFacts: [], hints: [],
        riddle: { yesno: [], era: { label: 'Objeveno', value: 'začátek 21. století' }, keywords: [], related: null, names: [], usualWords: [1], spare: [] }
    };
    const shown = (day) => textOf(M.buildClues(data, { topicTitle: 'Fyzika a vesmír', day }));
    assert.match(shown(M.STORY_FROM), /1500×1250 km/);
    // Objev v roce 2007 už říká doba
    assert.doesNotMatch(shown(M.STORY_FROM), /objevena v roce/);
    assert.match(shown(DAY), /objevena v roce/);
});
