// Tajemná otázka od ZNAME_FROM (28. 12. 2026, docs/sovicka/124-tajemna-otazka-zname-veci.md): hledá se jen věc z ručně vybraného seznamu
// známých věcí (mystery-zname.js, generuje scripts/build-mystery-zname.js), okruhy podle velikosti seznamu a revize nápověd (druh, který
// nezavádí, obecné první tři nápovědy, žádné dvojí ani prázdné údaje). Dny do 27. 12. 2026 beze změny (zamrzlý výběr).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const M = require('../mystery.js');
const Z = require('../mystery-zname.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const COUNTRIES = JSON.parse(read('data/countries.json')).countries;
const TOPICS = fs.readdirSync(path.join(ROOT, 'topics')).filter(file => file.endsWith('.js')).map(file => file.replace(/\.js$/, '')).sort();
const photoMasks = JSON.parse(read('data/photo-masks.json'));
const sandbox = { self: { MudrlantCore: core } };
vm.runInNewContext(read('visuals.js'), sandbox);
const describeVisual = (spec) => sandbox.self.MudrlantVisuals.info(spec);

const contexts = new Map();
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
// Data otázky dne ve tvaru createRoundData (app.js) s options.plain (jako tests/mystery-fill.test.js, možnosti jen správná)
const roundFor = (item, ctx, day) => {
    const { topic } = ctx;
    const rng = core.createSeededRandom(M.seedFor(day));
    const category = topic.categories.find(entry => entry.key === item.c) || { one: topic.words.one };
    const question = {
        type: 'name', title: (topic.questionTitle && topic.questionTitle(item)) || category.question || topic.words.question, showName: false,
        choices: [{ id: item.q, label: item.n, correct: true }],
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
const cluesOf = (topicId, item, day) => {
    const ctx = asOf(contextOf(topicId), day);
    return M.buildClues(roundFor(ctx.byId.get(item.q), ctx, day), { topicTitle: ctx.topic.title, day });
};
const byName = (topicId, name) => contextOf(topicId).items.find(item => item.n === name && Z.KNOWN[topicId].has(item.q));
const factsOf = (clues) => clues.flatMap(clue => clue.parts.filter(part => part.type === 'facts').flatMap(part => part.facts));
const asked = (clues) => clues.flatMap(clue => clue.parts.filter(part => part.type === 'yesno').flatMap(part => part.items));
const pick = (day) => {
    const topicId = M.topicForDay(day, TOPICS);
    const all = contextOf(topicId).items;
    return { topicId, item: M.pickItem(day, topicId, core.itemsAsOf(all, day), { topicIds: TOPICS, all }) };
};
const daysFrom = (from, count) => Array.from({ length: count }, (_, i) => M.addDays(from, i));
// Den, kdy pravidla platí (nápovědy na dni jinak nezávisí)
const DAY = '2027-01-05';

// Výběr 1. – 27. 12. 2026 před změnou (okruh:položka po dnech)
const FROZEN = [
    'sport:Q2339 biologie:Q320999 literatura:Q190192 chemie:Q37525 hudba:Q1468901 geologie:Q41177 fyzika:Q39246',
    'architektura:Q18820 historie:Q37979 mytologie:Q34201 jidlo:Q234646 technika:Q8768 sport:Q67964 literatura:Q743194',
    'hudba:Q2306 mytologie:Q3954 film:Q7371 chemie:Q83320 historie:Q1523 geologie:Q178397 technika:Q34286',
    'fyzika:Q39246 architektura:Q223750 zemepis:Q8684 fyzika:Q2513 film:Q590132 sport:Q862240'
].join(' ').split(' ');

test('dny do 27. 12. 2026 beze změny: stejný okruh i stejná položka jako před změnou', () => {
    assert.equal(M.ZNAME_FROM, '2026-12-28');
    assert.equal(FROZEN.length, 27);
    const picked = daysFrom('2026-12-01', 27).map(pick).map(({ topicId, item }) => `${topicId}:${item.q}`);
    assert.deepEqual(picked, FROZEN);
    for (const topicId of TOPICS) {
        const items = core.itemsAsOf(contextOf(topicId).items, '2026-12-27');
        assert.ok(M.topicCandidates('2026-12-27', topicId, items).some(item => !Z.KNOWN[topicId].has(item.q)), `${topicId}: seznam ještě neplatí`);
    }
});

test('seznam známých věcí: odpovídá skriptu, aspoň 25 na okruh a 1 500 celkem, každá položka jen v jednom okruhu', (t) => {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-mystery-zname.js'), '--kontrola'], { stdio: 'pipe' });
    assert.deepEqual(Object.keys(Z.KNOWN).sort(), TOPICS);
    const seen = new Map();
    for (const topicId of TOPICS) {
        assert.ok(Z.KNOWN[topicId].size >= M.ZNAME_MIN, topicId);
        for (const id of Z.KNOWN[topicId]) {
            assert.ok(!seen.has(id), `${id} v ${topicId} i ${seen.get(id)}`);
            seen.set(id, topicId);
        }
        // Každá položka seznamu je ten den opravdu kandidát
        const items = core.itemsAsOf(contextOf(topicId).items, M.ZNAME_FROM);
        assert.deepEqual(new Set(M.topicCandidates(M.ZNAME_FROM, topicId, items).map(item => item.q)), Z.KNOWN[topicId], topicId);
    }
    assert.ok(seen.size >= 1500, `${seen.size} položek`);
    t.diagnostic(TOPICS.map(id => `${id} ${Z.KNOWN[id].size}`).join(', '));
});

test('bez dost dlouhého seznamu platí dosavadní pravidlo', () => {
    const items = contextOf('fyzika').items;
    assert.deepEqual(M.znameCandidates('neznamy', items), []);
    const listed = items.filter(item => Z.KNOWN.fyzika.has(item.q));
    const few = items.filter(item => !listed.includes(item) || listed.indexOf(item) < M.ZNAME_MIN - 1);
    assert.equal(M.znameCandidates('fyzika', few).length, M.ZNAME_MIN - 1);
    const old = M.topicCandidates(M.PLAN_FROM, 'fyzika', few);
    assert.ok(old.length > 100);
    assert.deepEqual(M.topicCandidates(M.ZNAME_FROM, 'fyzika', few), old);
});

// Přání hráče 26. 12. 2026: pět až šest let bez opakování
test('šest let od 28. 12. 2026: jen věci ze seznamu, nic dvakrát, okruh nejdřív za dva dny', () => {
    const seen = new Map();
    let before = M.topicForDay('2026-12-27', TOPICS);
    for (const day of daysFrom(M.ZNAME_FROM, 6 * 365 + 2)) {
        const { topicId, item } = pick(day);
        assert.ok(Z.KNOWN[topicId].has(item.q), `${day}: položka mimo seznam`);
        assert.ok(!seen.has(item.q), `${day}: totéž co ${seen.get(item.q)}`);
        assert.notEqual(topicId, before, `${day}: stejný okruh jako včera`);
        seen.set(item.q, day);
        before = topicId;
    }
});

test('okruhy: v průměru nejčastěji za 8 a nejvýš za 36 dní', () => {
    const { weights } = M.TOPIC_PLANS[M.TOPIC_PLANS.length - 1];
    const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
    for (const [topicId, weight] of Object.entries(weights)) assert.ok(total / weight >= 8 && total / weight <= 36, `${topicId}: ${(total / weight).toFixed(1)} dne`);
});

test('druh v první nápovědě nezavádí ani neprozradí: večerníček, prezident, sportovkyně, stavba', () => {
    const kind = (topicId, name, day = DAY) => cluesOf(topicId, byName(topicId, name), day)[0].parts[0].label;
    assert.equal(kind('film', 'O krtkovi'), 'večerníček');
    assert.notEqual(kind('film', 'O krtkovi', '2026-12-27'), 'večerníček', 'dřívější dny beze změny');
    assert.equal(kind('historie', 'Barack Obama'), 'prezident');
    assert.equal(kind('historie', 'Margaret Thatcherová'), 'státnice');
    assert.equal(kind('sport', 'Martina Sáblíková'), 'sportovkyně');
    assert.equal(kind('architektura', 'Palác Lucerna'), 'stavba');
    // Kde seznam nic neříká, platí druh z dat
    assert.equal(kind('zemepis', 'Karlovy Vary'), 'město');
});

test('nápovědy vzorku ze všech okruhů: osm neprázdných, první tři obecné, žádný údaj dvakrát, nic neúplného', (t) => {
    let count = 0;
    const early = [];
    for (const topicId of TOPICS) {
        const list = contextOf(topicId).items.filter(item => Z.KNOWN[topicId].has(item.q)).filter((item, i) => i % 5 === 0);
        for (const item of list) {
            const clues = cluesOf(topicId, item, DAY);
            const name = `${topicId} ${item.n}`;
            count++;
            assert.equal(clues.length, 8, name);
            assert.ok(clues.every(clue => clue.parts.length), name);
            const facts = factsOf(clues);
            const values = facts.map(fact => fact.value.toLowerCase());
            assert.equal(new Set(values).size, values.length, `${name}: ${values.join(' | ')}`);
            const bad = facts.filter(fact => /(?:^|\s)…/.test(fact.value) || fact.value === 'chybí údaje' || /^0(?:,\d)?\s?km$/.test(fact.value));
            assert.deepEqual(bad, [], name);
            if (facts.some(fact => fact.label === 'Ohrožení' && fact.value === 'málo dotčený')) assert.ok(!asked(clues).some(entry => /ohrožený druh/.test(entry.q)), name);
            if (facts.some(fact => fact.label === 'Kontinent' && fact.value === 'Evropa')) assert.ok(!asked(clues).some(entry => /v Evropě/.test(entry.q)), name);
            if (clues.slice(0, 3).some(clue => clue.parts.some(part => ['related', 'text', 'cast', 'pattern'].includes(part.type)))) early.push(name);
        }
    }
    t.diagnostic(`${count} položek, silná nápověda mezi prvními třemi u ${early.length}`);
    assert.ok(early.length <= count / 100, early.join(', '));
});

test('míry divokých zvířat a stáří filmu: nic zavádějícího ani samozřejmého', () => {
    for (const item of contextOf('biologie').items.filter(entry => Z.KNOWN.biologie.has(entry.q) && ['savci', 'ptaci'].includes(entry.c)).slice(0, 40)) {
        const clues = cluesOf('biologie', item, DAY);
        assert.ok(!factsOf(clues).some(fact => fact.label === 'Hmotnost') && !asked(clues).some(entry => /vážit/.test(entry.q)), item.n);
    }
    for (const item of contextOf('film').items.filter(entry => Z.KNOWN.film.has(entry.q)).filter((entry, i) => i % 6 === 0)) {
        assert.ok(!asked(cluesOf('film', item, DAY)).some(entry => /starší než 100 let/.test(entry.q)), item.n);
    }
});

test('fakt se začátkem jména odpovědi se neukáže (zakladatel u Buddhismu)', () => {
    const shown = (day) => factsOf(cluesOf('mytologie', byName('mytologie', 'Buddhismus'), day)).map(fact => fact.value).join(' | ');
    assert.doesNotMatch(shown(DAY), /buddh/i);
});
