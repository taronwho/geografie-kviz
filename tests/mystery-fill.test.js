// Tajemná otázka dne (mystery.js): každá hodina má skutečnou novou nápovědu – kontrola na všech položkách, které může vybrat.
// Hlášení 30. 11. 2026 (znak Pyšel, 5. nápověda „Bez nové nápovědy“): „Tohle jsem říkal, že nechci, aby se dělo... Vždycky musí být
// nějaká nápověda.“ Otázka se sestaví jako v aplikaci (app.js createRoundData s options.plain: quiz-core composeRound a riddleOf), popis
// jen krátký z Wikidat (Wikipedie materiál jen přidá), tedy nejhorší případ: všichni kandidáti všech témat bez nesprávných možností
// (ani „Co to není“) a denní výběr na čtvrt roku dopředu s možnostmi jako ve hře. Pro den před opravou (29. 11., prázdné hodiny se
// nahradí na místě), den opravy (30. 11.) a nová pravidla (od 1. 12.): osm nápověd, žádná prázdná ani stejná, nic dvakrát.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const M = require('../mystery.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const COUNTRIES = JSON.parse(read('data/countries.json')).countries;
const TOPIC_IDS = fs.readdirSync(path.join(ROOT, 'topics')).filter(file => file.endsWith('.js')).map(file => file.replace(/\.js$/, '')).sort();
// Kategorie, které tajemná otázka nebere (mystery.js SKIP_CATEGORIES v pickItem)
const SKIP = { mytologie: new Set(['nabozenstvi', 'svetci', 'zahady']) };
const DAYS = ['2026-11-29', M.FILL_FROM, M.FILL_ORDER_FROM];
const photoMasks = JSON.parse(read('data/photo-masks.json'));
// Obrazové nápovědy (slepá mapa, osa…) jako v aplikaci: visuals.js v izolovaném kontextu (kreslí až v prohlížeči)
const sandbox = { self: { MudrlantCore: core } };
vm.runInNewContext(read('visuals.js'), sandbox);
const describeVisual = (spec) => sandbox.self.MudrlantVisuals.info(spec);

const contexts = new Map();
// Přezdívky z celého tématu se v Node počítají sekundy, stačí přezdívky z dat položky (jako tests/mystery.test.js)
const contextOf = (id) => {
    if (!contexts.has(id)) {
        core.setCountries(COUNTRIES);
        const topic = { ...require(`../topics/${id}.js`), nameAliases: (item) => [...(item.al || [])] };
        const data = JSON.parse(read(`data/${id}.json`));
        contexts.set(id, { topic, items: data.items, collections: data.collections || [], countries: COUNTRIES, byId: new Map(data.items.map(item => [item.q, item])) });
    }
    return contexts.get(id);
};
const asOf = (ctx, day) => {
    const items = core.itemsAsOf(ctx.items, day);
    return items === ctx.items ? ctx : { ...ctx, items, byId: new Map(items.map(item => [item.q, item])) };
};
// Data otázky dne ve tvaru createRoundData (app.js) s options.plain; withChoices = nesprávné možnosti jako ve hře (pomalé)
const roundFor = (item, ctx, day, withChoices) => {
    const { topic } = ctx;
    const rng = core.createSeededRandom(M.seedFor(day));
    const category = topic.categories.find(entry => entry.key === item.c) || { one: topic.words.one };
    const question = {
        type: 'name', title: (topic.questionTitle && topic.questionTitle(item)) || category.question || topic.words.question, showName: false,
        choices: withChoices ? core.buildItemChoices(item, ctx.items, rng, other => (topic.similarity ? topic.similarity(item, other, ctx) : 0), core.cultureLandsFor(topic, ctx))
            : [{ id: item.q, label: item.n, correct: true }],
        accepted: core.nameAnswers(item, topic.nameAliases(item, ctx)), placeholder: category.placeholder || topic.words.placeholder, answerLabel: item.n
    };
    const shown = topic.questionImage ? topic.questionImage(item, ctx, 'name') : null;
    const fallback = { description: item.d ? `${item.d.charAt(0).toUpperCase()}${item.d.slice(1)}.` : '', funFacts: [], more: '', fallback: true };
    const photoUrl = core.isRealPhoto(item.im) && item.ih ? core.commonsPhotoUrl(item.im, item.ih, 960) : null;
    const composed = core.composeRound({ item, ctx, question, fetched: fallback, fallback, stableChoices: true, shown, rng, photoUrl, describeVisual, photoMasks,
        swaps: true, plain: true, photoReady: true });
    const { hints, leadFacts } = composed.plan;
    const resultFacts = topic.facts(item, ctx, 'result');
    const texts = [composed.texts.questionText, ...hints.filter(hint => (hint.kind === 'excerpt' || hint.kind === 'text') && hint.text).map(hint => hint.text)];
    return {
        topic: topic.id, id: item.q, name: item.n, category: item.c, known: item.k === 1, typeLabel: composed.typeLabel, question: composed.question,
        questionText: composed.texts.questionText, photoUrl, hints, leadFacts, resultFacts,
        questionImage: shown ? { url: core.commonsPhotoUrl(shown.file, shown.hash, 960), label: shown.label || 'Obrázek', icon: shown.icon || 'image' } : null,
        coords: topic.coords ? topic.coords(item, ctx) : null, isCzech: Boolean(topic.isCzech && topic.isCzech(item, ctx)),
        riddle: M.riddleOf(item, { ctx, question: composed.question, typeLabel: composed.typeLabel, facts: resultFacts, year: Number(day.slice(0, 4)), day, texts })
    };
};

const EMPTY_CLUE = /Bez nové nápovědy|nic nového|neprozradí/;
const fold = (text) => String(text || '').toLocaleLowerCase('cs').normalize('NFD').replace(/[̀-ͯ]/g, '');
// Osm nápověd v hodinách dne, každá s obsahem, žádná prázdná ani stejná jako jiná, žádný fakt, výrok ani věta dvakrát; jméno
// nejbližšího místa ani nesprávné možnosti odpověď neobsahují
const problemsOf = (clues, name) => {
    const problems = [];
    if (clues.length !== 8 || clues.some((clue, index) => clue.hour !== M.CLUE_HOURS[index])) problems.push(`${clues.length} nápověd`);
    for (const clue of clues) {
        if (!clue.title || !clue.icon || !clue.parts.length || clue.gap) problems.push(`${clue.n}. bez obsahu`);
        else if (EMPTY_CLUE.test(clue.title) || clue.parts.some(part => part.type === 'note' && EMPTY_CLUE.test(part.text))) problems.push(`${clue.n}. ${clue.title}`);
    }
    const keys = clues.map(clue => JSON.stringify(clue.parts));
    if (new Set(keys).size !== keys.length) problems.push('dvě stejné nápovědy');
    const pieces = clues.flatMap(clue => clue.parts.filter(part => part.type !== 'photo' && part.type !== 'type')
        .flatMap(part => (part.type === 'facts' ? part.facts.map(fact => `fakt ${fact.label}|${fact.value}`) : part.type === 'yesno' ? part.items.map(entry => `ano/ne ${entry.q}`) : [JSON.stringify(part)])));
    pieces.filter((piece, index) => pieces.indexOf(piece) !== index).forEach(piece => problems.push(`dvakrát ${piece}`));
    const answer = fold(name);
    if (answer.length >= 4) {
        clues.flatMap(clue => clue.parts).filter(part => part.type === 'near' || part.type === 'others')
            .filter(part => fold(part.type === 'near' ? part.name : part.names.join(' · ')).includes(answer)).forEach(part => problems.push(`odpověď v ${part.type}`));
    }
    return problems;
};
const titles = (clues) => clues.map(clue => clue.title).join(' / ');

test('všechny položky tajemné otázky (bez Wikipedie a bez nesprávných možností): každá hodina má novou nápovědu, nic dvakrát', (t) => {
    const day = M.FILL_ORDER_FROM;
    const failures = [];
    let items = 0;
    let letters = 0;
    for (const topicId of TOPIC_IDS) {
        const ctx = asOf(contextOf(topicId), day);
        const skip = SKIP[topicId];
        for (const item of M.candidatesOf(skip ? ctx.items.filter(entry => !skip.has(entry.c)) : ctx.items, day)) {
            const data = roundFor(item, ctx, day, false);
            items++;
            for (const when of DAYS) {
                const clues = M.buildClues(data, { topicTitle: ctx.topic.title, day: when });
                const problems = problemsOf(clues, item.n);
                if (problems.length) failures.push(`${topicId}/${item.n} ${when}: ${problems.join(', ')} (${titles(clues)})`);
                if (when === day && clues.some(clue => clue.parts.some(part => part.type === 'pattern' || part.letters))) letters++;
            }
        }
    }
    t.diagnostic(`${items} položek, písmena až nakonec u ${letters} (bez Wikipedie a možností)`);
    assert.ok(items > 1000, `${items} položek`);
    assert.deepEqual(failures.slice(0, 20), [], `${failures.length} problémů`);
});

test('denní výběr tajemné otázky na čtvrt roku od FILL_FROM (možnosti jako ve hře): každá hodina má novou nápovědu; Pyšely 30. 11.', (t) => {
    const failures = [];
    let letters = 0;
    for (let i = 0; i < 92; i++) {
        const day = M.addDays(M.FILL_FROM, i);
        const topicId = M.topicForDay(day, TOPIC_IDS);
        const ctx = asOf(contextOf(topicId), day);
        const item = M.pickItem(day, topicId, ctx.items);
        const data = roundFor(item, ctx, day, true);
        const clues = M.buildClues(data, { topicTitle: ctx.topic.title, day });
        const problems = problemsOf(clues, item.n);
        if (problems.length) failures.push(`${day} ${topicId}/${item.n}: ${problems.join(', ')} (${titles(clues)})`);
        if (clues.some(clue => clue.parts.some(part => part.type === 'pattern' || part.letters))) letters++;
        if (day !== M.FILL_FROM) continue;
        // 30. 11. 2026: znak Pyšel – 1.–4. nápověda jako dřív (odkryté do 11:00), 5. a 6. z dat (co to není, nejbližší místo), žádná písmena
        assert.equal(item.n, 'Pyšely');
        const before = M.buildClues(data, { topicTitle: ctx.topic.title, day: '2026-11-29' });
        assert.deepEqual(clues.slice(0, 4), before.slice(0, 4));
        assert.deepEqual(clues.map(clue => clue.title).slice(1, 4), ['Od Prahy', 'Slepá mapa', 'Fakta']);
        assert.deepEqual(clues.slice(4, 6).map(clue => clue.parts[0].type).sort(), ['near', 'others'], titles(clues));
        // Od 1. 12. (MAP_LATE_FROM): slepá mapa až po kraji – ukáže místo přesněji
        const later = M.buildClues(data, { topicTitle: ctx.topic.title, day: M.MAP_LATE_FROM }).map(clue => clue.title);
        assert.ok(later.indexOf('Slepá mapa') > later.findIndex(title => /Fakta/.test(title)), later.join(' / '));
        t.diagnostic(`Pyšely od 1. 12.: ${later.join(' / ')}`);
        t.diagnostic(`Pyšely 30. 11.: ${clues.map(clue => `${clue.n}. ${clue.title}: ${clue.parts.map(part => part.type === 'facts' ? part.facts.map(fact => `${fact.label} ${fact.value}`).join(', ')
            : part.type === 'others' ? part.names.join(', ') : part.type === 'near' ? `${part.name} (${part.km} km)` : part.text || part.type).join(' + ')}`).join(' | ')}`);
    }
    t.diagnostic(`92 dní, písmena až nakonec ve ${letters} dnech (bez Wikipedie)`);
    assert.deepEqual(failures, []);
});
