// Tajemná otázka dne (mystery.js): čím je položka známá (Známé dílo, Slavné dílo, Filmy, Rekord…) je od KNOWN_LAST_FROM (22. 12. 2026)
// úplně poslední nápovědou, i za ostrou fotkou, a nic dřív ji neprozradí. Zpětná vazba hráče k Tajemné otázce 21. 12. 2026 (Technika
// a vynálezy, Alexander Graham Bell): 1. nápověda „Co hledáme“ ukázala „Známé dílo: telefon“. „Je blbý dát hned do první nápovědy telefon,
// hlavní věc proč je Bell známý“ a „To měla být úplně poslední nápověda spíš“. Den 21. 12. a dřívější se nemění (hráči je už viděli).
// Zamrzlé otázky 21. 12. (tests/mystery-known-rounds.json) mají otisk nápověd sestavených před změnou. Kontrola i na skutečných datech:
// vzorek položek všech témat s takovým faktem, otázka sestavená jako v aplikaci (app.js createRoundData s options.plain).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../mystery.js');
const core = require('../quiz-core.js');
const { rounds: ROUNDS } = require('./mystery-known-rounds.json');
const FROZEN = require('./mystery-frozen-rounds.json').rounds;
const BAGGIO = require('./mystery-baggio-round.json');

const KNOWN_TITLE = 'Čím je to známé';
const round = (name) => ROUNDS.find(entry => entry.data.name === name);
const clues = (entry, day) => M.buildClues(entry.data, { topicTitle: entry.topicTitle, day });
// Co hráč v nápovědě vidí (obrázky tématu a fotky ne: časová osa jméno díla skrývá sama)
const shownText = (clue) => clue.parts.map(part => (part.type === 'facts' ? part.facts.map(fact => `${fact.label}: ${fact.value}`).join(' · ')
    : part.type === 'text' || part.type === 'note' || part.type === 'pattern' ? part.text : part.type === 'keywords' ? part.words.join(' · ')
        : part.type === 'related' || part.type === 'near' ? part.name : part.type === 'others' || part.type === 'cast' ? part.names.join(' · ')
            : part.type === 'yesno' ? part.items.map(item => item.q).join(' · ') : part.type === 'era' ? part.value : part.type === 'type' ? part.label : '')).join(' · ');
const knownWorks = (clue) => clue.parts.filter(part => part.type === 'facts').flatMap(part => part.facts).flatMap(fact => fact.value.split(/,\s+/));
// Díla z poslední nápovědy, která se objeví v textu dřívější nápovědy (doslova, bez ohledu na velikost písmen)
const leaks = (list) => {
    const last = list[list.length - 1];
    if (last.title !== KNOWN_TITLE) return [];
    const earlier = list.slice(0, -1).map(shownText).join(' · ').toLocaleLowerCase('cs');
    return knownWorks(last).filter(work => work.length >= 4 && earlier.includes(work.toLocaleLowerCase('cs')));
};

test('KNOWN_LAST_FROM: od 22. 12. 2026, štítky „čím je to známé“ ze všech témat', () => {
    assert.equal(M.KNOWN_LAST_FROM, '2026-12-22');
    for (const label of ['Známé dílo', 'Známé objevy a díla', 'Cesty a objevy', 'Díla', 'Rekord', 'Slavné dílo', 'Slavná díla', 'Dílo', 'Slavná stavba', 'Film', 'Filmy',
        'Módní domy', 'Písma a díla']) assert.ok(M.KNOWN_LAST_LABELS.has(label), label);
    // Kapela, členové a slavné stavby slohu jsou související jména, ne to, čím je položka známá
    for (const label of ['Kapela', 'Členové', 'Slavné stavby', 'Autor', 'Země']) assert.ok(!M.KNOWN_LAST_LABELS.has(label), label);
});

test('Alexander Graham Bell 21. 12. 2026: den beze změny (telefon v 1. nápovědě, jak to hráči viděli)', () => {
    const bell = round('Alexander Graham Bell');
    assert.equal(bell.day, '2026-12-21');
    const before = clues(bell, bell.day);
    assert.deepEqual(before.map(clue => clue.title), bell.titles);
    assert.equal(M.hash32(JSON.stringify(before)), bell.hash, '21. 12. jiné nápovědy než před změnou');
    assert.deepEqual(before[0].parts[1], { type: 'facts', facts: [{ label: 'Známé dílo', value: 'telefon' }] });
    assert.deepEqual(before.slice(-2).map(clue => clue.title), ['Rozmazaná fotka', 'Ostrá fotka']);
});

test('Alexander Graham Bell od KNOWN_LAST_FROM: telefon až v poslední nápovědě, za ostrou fotkou', () => {
    const bell = round('Alexander Graham Bell');
    const after = clues(bell, M.KNOWN_LAST_FROM);
    assert.equal(after.length, M.CLUES);
    assert.deepEqual(after.map(clue => clue.title), ['Co hledáme', 'Ano, nebo ne', 'Délka odpovědi', 'Doba', 'Z popisu', 'Rozmazaná fotka', 'Ostrá fotka', KNOWN_TITLE]);
    assert.deepEqual(after.map(clue => clue.hour), M.CLUE_HOURS);
    assert.deepEqual(after[0].parts, [{ type: 'type', topic: 'Technika a vynálezy', label: 'vědec' }], 'v 1. nápovědě jen druh');
    assert.deepEqual(after[7].parts, [{ type: 'facts', facts: [{ label: 'Známé dílo', value: 'telefon' }] }]);
    assert.ok(after.slice(0, -1).every(clue => !/telefon/i.test(JSON.stringify(clue))), 'telefon dřív nikde');
    // Ostatní nápovědy se posunou o jedno místo dřív (fotky předposlední a před ní) a jsou stejné jako 21. 12.
    const before = clues(bell, bell.day);
    assert.deepEqual(after.slice(1, 4), before.slice(1, 4));
    assert.deepEqual([4, 5, 6].map(i => after[i].parts), [5, 6, 7].map(i => before[i].parts));
    // I každý další den
    assert.equal(clues(bell, '2027-03-01').pop().title, KNOWN_TITLE);
});

test('věta popisu, úryvek z článku a indicie, které dílo prozradí, se od KNOWN_LAST_FROM neukážou', () => {
    const bell = round('Alexander Graham Bell');
    const telling = 'Je považován za vynálezce prvního prakticky použitelného telefonu.';
    const plain = 'Narodil se ve skotském Edinburghu a později působil v Kanadě a ve Spojených státech.';
    const data = {
        ...bell.data,
        questionText: `${bell.data.questionText} ${telling} ${plain}`,
        hints: [...bell.data.hints, { kind: 'excerpt', text: 'Telefon si nechal patentovat v roce 1876 a založil společnost Bell Telephone Company.' }],
        riddle: { ...bell.data.riddle, keywords: ['akustika', 'telefonie', 'hluchota'] }
    };
    const on = (day) => M.buildClues(data, { topicTitle: bell.topicTitle, day });
    // Před změnou telefon prozradily i věty a indicie
    assert.ok(on(bell.day).some(clue => clue.parts.some(part => (part.type === 'text' && /telefon/i.test(part.text)) || (part.type === 'keywords' && part.words.includes('telefonie')))));
    const after = on(M.KNOWN_LAST_FROM);
    assert.equal(after.length, M.CLUES);
    assert.equal(after[7].title, KNOWN_TITLE);
    assert.ok(after.slice(0, -1).every(clue => !/telefon/i.test(shownText(clue))), after.map(shownText).join(' | '));
    // Věta, která dílo neřekne, zůstane, a indicie bez díla také
    assert.ok(after.some(clue => clue.parts.some(part => part.type === 'text' && /Edinburgh/.test(part.text))), after.map(shownText).join(' | '));
    assert.ok(after.some(clue => clue.parts.some(part => part.type === 'keywords' && part.words.includes('akustika') && !part.words.includes('telefonie'))));
});

test('zamrzlé otázky 21. 12. 2026 s faktem „čím je to známé“: ten den beze změny, od KNOWN_LAST_FROM dílo nakonec a nikde dřív', () => {
    for (const entry of ROUNDS) {
        const before = clues(entry, entry.day);
        assert.equal(M.hash32(JSON.stringify(before)), entry.hash, `${entry.data.name}: 21. 12. jiné nápovědy než před změnou`);
        assert.ok(!before.some(clue => clue.title === KNOWN_TITLE));
        const after = clues(entry, M.KNOWN_LAST_FROM);
        const name = `${entry.data.name}: ${after.map(clue => clue.title).join(' / ')}`;
        assert.equal(after.length, M.CLUES, name);
        assert.equal(after[7].title, KNOWN_TITLE, name);
        assert.equal(after.filter(clue => clue.title === KNOWN_TITLE).length, 1, name);
        assert.deepEqual(leaks(after), [], name);
        assert.ok(after.every(clue => clue.parts.length && !clue.gap), name);
        // S fotkou jsou fotky hned před poslední nápovědou
        if (before[7].title === 'Ostrá fotka') assert.deepEqual(after.slice(5, 7).map(clue => clue.title), ['Rozmazaná fotka', 'Ostrá fotka'], name);
    }
    const last = (name) => clues(round(name), M.KNOWN_LAST_FROM)[7].parts[0].facts;
    // Souvislost, která je dílem (Proměna, Mona Lisa, Psycho), se sama neukáže: dílo je jen v poslední nápovědě, výčet celý
    assert.ok(clues(round('Franz Kafka'), '2026-12-21').some(clue => clue.parts.some(part => part.type === 'related' && part.name === 'Proměna')));
    assert.deepEqual(last('Franz Kafka'), [{ label: 'Slavné dílo', value: 'Proměna' }]);
    assert.deepEqual(last('Leonardo da Vinci'), [{ label: 'Slavná díla', value: 'Mona Lisa, Poslední večeře, Vitruviánský muž' }]);
    assert.deepEqual(last('Alfred Hitchcock'), [{ label: 'Filmy', value: 'Psycho, Vertigo, Mrtvá a živá' }]);
    for (const name of ['Franz Kafka', 'Leonardo da Vinci', 'Alfred Hitchcock']) {
        assert.ok(!clues(round(name), M.KNOWN_LAST_FROM).some(clue => clue.parts.some(part => part.type === 'related')), name);
    }
    assert.deepEqual(last('Kryštof Kolumbus'), [{ label: 'Cesty a objevy', value: 'objevení Ameriky pro Evropu, plavby přes Atlantik' }]);
    assert.deepEqual(last('Alexander Fleming'), [{ label: 'Známé objevy a díla', value: 'penicilin' }]);
    // Rekord (jen ve faktech výsledku, dřív záložní nápověda) je také poslední a věta popisu, která ho říká jinými slovy, se neukáže
    assert.deepEqual(last('Mount Everest'), [{ label: 'Rekord', value: 'nejvyšší hora světa' }]);
    assert.ok(clues(round('Mount Everest'), '2026-12-21').some(clue => /Nejvyšší hora na Zemi/.test(shownText(clue))));
    assert.ok(clues(round('Mount Everest'), M.KNOWN_LAST_FROM).every(clue => clue.title === KNOWN_TITLE || !/nejvyšší/i.test(shownText(clue))));
    assert.ok(clues(round('Andy'), M.KNOWN_LAST_FROM).every(clue => clue.title === KNOWN_TITLE || !/nejdelší/i.test(shownText(clue))));
    // Úvod z Wikipedie: věta se slavným dílem („…patří například Obraz Doriana Graye…“) až nakonec, jako dílo samo
    assert.ok(clues(round('Oscar Wilde'), '2026-12-21').some(clue => /Doriana/.test(shownText(clue))));
    assert.ok(clues(round('Oscar Wilde'), M.KNOWN_LAST_FROM).every(clue => clue.title === KNOWN_TITLE || !/Doriana|Filipa/.test(shownText(clue))));
});

test('dřívější zamrzlé otázky (24. 11. – 13. 12. 2026) pravidlo KNOWN_LAST_FROM nezmění', () => {
    for (const entry of FROZEN) assert.equal(M.hash32(JSON.stringify(clues(entry, entry.day))), entry.hash, `${entry.day} ${entry.data.name}`);
    assert.equal(M.hash32(JSON.stringify(clues(BAGGIO, BAGGIO.day))), BAGGIO.hash);
});

// --- Skutečná data: vzorek položek všech témat, které mají fakt „čím je to známé“ (jako tests/mystery-fill.test.js) ---
const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const COUNTRIES = JSON.parse(read('data/countries.json')).countries;
const TOPIC_IDS = fs.readdirSync(path.join(ROOT, 'topics')).filter(file => file.endsWith('.js')).map(file => file.replace(/\.js$/, '')).sort();
const SKIP = { mytologie: new Set(['nabozenstvi', 'svetci', 'zahady']) };
const contextOf = (id) => {
    core.setCountries(COUNTRIES);
    const topic = { ...require(`../topics/${id}.js`), nameAliases: (item) => [...(item.al || [])] };
    const data = JSON.parse(read(`data/${id}.json`));
    return { topic, items: data.items, collections: data.collections || [], countries: COUNTRIES, byId: new Map(data.items.map(item => [item.q, item])) };
};
// Data otázky dne ve tvaru createRoundData (app.js) s options.plain, bez nesprávných možností (rychlé)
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
    const composed = core.composeRound({ item, ctx, question, fetched: fallback, fallback, stableChoices: true, shown, rng, photoUrl, describeVisual: () => null, photoMasks: {},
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

test('skutečná data: s faktem „čím je to známé“ je od KNOWN_LAST_FROM vždy poslední nápovědou a dřív ho nic neřekne, bez něj beze změny', () => {
    const day = M.KNOWN_LAST_FROM;
    let known = 0;
    let other = 0;
    const problems = [];
    for (const id of TOPIC_IDS) {
        const ctx = contextOf(id);
        const candidates = M.candidatesOf(ctx.items, day).filter(item => !(SKIP[id] && SKIP[id].has(item.c)));
        const hasKnown = (item) => (ctx.topic.facts(item, ctx, 'result') || []).some(fact => M.KNOWN_LAST_LABELS.has(fact.label));
        // Každá třetí položka s faktem „čím je to známé“ a každá dvacátá bez něj
        const items = [...candidates.filter(hasKnown).filter((item, i) => i % 3 === 0), ...candidates.filter(item => !hasKnown(item)).filter((item, i) => i % 20 === 0)];
        for (const item of items) {
            const data = roundFor(item, ctx, day);
            const list = M.buildClues(data, { topicTitle: ctx.topic.title, day });
            const name = `${id} ${item.n}: ${list.map(clue => clue.title).join(' / ')}`;
            if (list.length !== M.CLUES || list.some(clue => !clue.parts.length || clue.gap)) problems.push(`${name} (počet nebo prázdná nápověda)`);
            const titles = list.map(clue => clue.title);
            if (titles.slice(0, -1).includes(KNOWN_TITLE)) problems.push(`${name} (dílo dřív než nakonec)`);
            if (titles[titles.length - 1] === KNOWN_TITLE) {
                known++;
                if (leaks(list).length) problems.push(`${name} (prozradí dřív: ${leaks(list).join(', ')})`);
            } else {
                other++;
                // Bez faktu „čím je to známé“ je den stejný jako podle pravidel do 21. 12.
                const before = M.buildClues(data, { topicTitle: ctx.topic.title, day: '2026-12-21' });
                if (JSON.stringify(before.map(clue => ({ ...clue, hour: 0 }))) !== JSON.stringify(list.map(clue => ({ ...clue, hour: 0 })))) problems.push(`${name} (změna bez faktu)`);
            }
        }
    }
    assert.deepEqual(problems, []);
    assert.ok(known >= 100, `položek s dílem nakonec jen ${known}`);
    assert.ok(other >= 100, `položek beze změny jen ${other}`);
});
