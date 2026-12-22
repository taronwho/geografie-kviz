// Tajemná otázka dne (mystery.js): výrok ano/ne nikdy nezodpoví údaj ve stejné ani v dřívější nápovědě (od YESNO_FROM, 9. 12. 2026).
// Hlášení 8. 12. 2026 (Architektura, Královský hrad na Wawelu): 2. nápověda „Ano, nebo ne · Doba“ ukázala „Je to starší než 2 000 let? Ne“
// a hned pod tím „Doba vzniku: 1. polovina 11. století“. „Ta otázka ‚starší než 2000‘ tím ztrácí smysl, když je ve stejné nápovědě přesné
// časové období.“ Otázka se sestaví jako v aplikaci (app.js createRoundData s options.plain: quiz-core composeRound a riddleOf). Kontrola
// vlastní tabulkou, co na který výrok odpoví (stáří × doba a letopočty, Evropa × stát, mapa a směr od Prahy, UNESCO × zápis, plyn × hustota
// a další), na všech položkách, které tajemná otázka může vybrat, na denním výběru na čtvrt roku, na položkách s úvodem z Wikipedie
// a na zamrzlých otázkách 24. 11. – 8. 12. 2026, které musí dát přesně stejné nápovědy jako před změnou (hráči je už viděli).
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
// Zamrzlé otázky (data ve tvaru createRoundData s úvodem z Wikipedie) a otisk nápověd, jak je hráči viděli před změnou
const FROZEN = JSON.parse(read('tests/mystery-frozen-rounds.json')).rounds;
const INTROS = JSON.parse(read('tests/wiki-intros.json')).items;
const photoMasks = JSON.parse(read('data/photo-masks.json'));
// Obrazové nápovědy (slepá mapa, osa a podobně) jako v aplikaci: visuals.js v izolovaném kontextu (kreslí až v prohlížeči)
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
// Data otázky dne ve tvaru createRoundData (app.js) s options.plain; withChoices = nesprávné možnosti jako ve hře (pomalé),
// extract = úvod z Wikipedie (bez něj jen krátký popis z Wikidat)
const roundFor = (item, ctx, day, withChoices, extract = null) => {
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
    const composed = core.composeRound({ item, ctx, question, fetched: extract ? core.processWikiText(extract) : fallback, fallback, stableChoices: true, shown, rng, photoUrl,
        describeVisual, photoMasks, swaps: true, plain: true, photoReady: true });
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

// Vlastní tabulka (nezávislá na mystery.js): který údaj odpoví na který výrok ano/ne
const YEAR = /(?<![\d.,])(1\d{3}|20\d{2})(?![\d.,])/;
const TIME_LABELS = new Set(['Vznik', 'Objeven', 'Objeveno', 'Premiéra', 'Rok', 'Založena', 'Založen', 'Založení', 'Otevřeno', 'Od roku', 'Doba', 'Doba trvání',
    'Narození', 'Úmrtí', 'Život', 'Vláda', 'V úřadu', 'Kariéra', 'Termín', 'Století', 'První let', 'V provozu od', 'Výroba od', 'Uvedení na trh', 'Konec služby',
    'Na olympiádě od', 'Poprvé', 'Zápis do UNESCO']);
const PLACE_LABELS = new Set(['Stát', 'Státy', 'Země', 'Země původu', 'Země vynálezce', 'Kontinent', 'Město', 'Hlavní město', 'Místo', 'Místo vzniku', 'Kraj', 'Krajské město',
    'Region', 'Ostrov', 'Sídlo', 'Umístění', 'Pořadatel', 'Patří k', 'Kde', 'Kde to je', 'Kde je dnes', 'Kde vzniklo', 'Pohoří', 'Moře', 'Oceán', 'Ústí do', 'Správní centrum',
    'Naleziště v Česku', 'Známá naleziště', 'Úřední jazyk', 'Úřední jazyky', 'Domácí tým', 'Domácí týmy', 'Domácí aréna']);
const visual = (part, ...types) => part.type === 'visual' && Boolean(part.spec) && types.includes(part.spec.type);
const mapImage = (part) => visual(part, 'image') && /map/.test(part.spec.icon || '');
const RULES = [
    { name: 'stáří', q: /starší než|před víc než|Žije ještě/, labels: TIME_LABELS, year: true, parts: (p) => p.type === 'era' || visual(p, 'timeline', 'chronology'),
        text: (t) => YEAR.test(t) || /století|tisíciletí/.test(t) },
    // Fakta o poloze podle popisku; jiná jména ve faktech (Předchozí hry: Lake Placid, Architekt) místo hledaného neurčí
    { name: 'kde', q: /v Evropě|jižní polokouli/, labels: PLACE_LABELS, values: false, text: (t) => /[\p{Ll},] \p{Lu}/u.test(t),
        parts: (p) => p.type === 'compass' || p.type === 'near' || p.type === 'related' || visual(p, 'map') || mapImage(p) },
    { name: 'hlavní město', q: /hlavní město/, labels: new Set(['Hlavní město']), text: (t) => /hlavn\p{L}* měst/u.test(t) },
    { name: 'obyvatel', q: /obyvatel/, labels: new Set(['Počet obyvatel']), text: (t) => /\d[\d\s ,]*(?:mil\p{L}*\s+)?obyvatel/u.test(t) },
    { name: 'rozloha', q: /větší než Česko/, labels: new Set(['Rozloha']), text: (t) => /km²|km2|čtverečn/.test(t) },
    { name: 'výška', q: /vyšší než/, labels: new Set(['Nadmořská výška', 'Výška']), text: (t) => /\d\s?m\b|metr/.test(t) },
    { name: 'délka', q: /delší než/, labels: new Set(['Délka']), text: (t) => /\d\s?km\b|kilometr/.test(t) },
    { name: 'UNESCO', q: /UNESCO/, labels: new Set(['Zápis do UNESCO']), text: (t) => /UNESCO|světového dědictví|světové dědictví/.test(t) },
    { name: 'ohrožení', q: /ohrožený|vyhynulý/, labels: new Set(['Ohrožení']), text: (t) => /ohrožen|vyhynul|vymřel|vyhuben/.test(t) },
    { name: 'hmotnost', q: /vážit/, labels: new Set(['Hmotnost']), text: (t) => /\d\s?(?:kg|g|t)\b|kilogram|ton/.test(t) },
    { name: 'naše příroda', q: /naší přírodě/, labels: new Set(), parts: mapImage, text: (t) => /v Česk|u nás|ve střední Evrop|v České republice/.test(t) },
    { name: 'domácí', q: /domácí zvíře/, labels: new Set(['Skupina FCI']), text: (t) => /domácí|plemen|domestik|chová/.test(t) },
    { name: 'kov', q: /kov\?/, labels: new Set(['Skupina prvků']), parts: (p) => visual(p, 'periodic'), text: (t) => /kov|plyn/.test(t) },
    { name: 'plyn', q: /plyn\?/, labels: new Set(['Skupina prvků', 'Hustota', 'Skupenství', 'Teplota varu', 'Teplota tání']), parts: (p) => visual(p, 'periodic'),
        text: (t) => /plyn|kapalin|pevn/.test(t) },
    { name: 'tvrdost', q: /nehtem|sklo/, labels: new Set(['Tvrdost']), parts: (p) => visual(p, 'scale') && p.spec.name === 'tvrdost', text: (t) => /tvrdost/.test(t) },
    { name: 'zlato', q: /olympijské zlato/, labels: new Set(['Olympijské zlato']), text: (t) => /olympijsk/.test(t) },
    { name: 'Nobel', q: /Nobelovu/, labels: new Set(['Nobelova cena']), text: (t) => /Nobelov/.test(t) },
    { name: 'Oscar', q: /Oscara/, labels: new Set(['Oscar']), text: (t) => /Oscar/.test(t) }
];
// Čím je výrok zodpovězen (null = ničím)
const answeredBy = (q, part) => {
    const rule = RULES.find(entry => entry.q.test(q));
    if (!rule) return null;
    if (part.type === 'type') return rule.text && rule.text(`${part.label || ''}`) ? `druh ${part.label}` : null;
    if (part.type === 'facts') {
        const hit = part.facts.find(fact => rule.labels.has(fact.label) || (rule.year && YEAR.test(fact.value)) || (rule.text && rule.values !== false && rule.text(`${fact.value}`)));
        return hit ? `${hit.label}: ${hit.value}` : null;
    }
    if (rule.parts && rule.parts(part)) return part.type === 'visual' ? `obrázek ${part.spec.type}` : part.type;
    if ((part.type === 'text' || part.type === 'keywords' || part.type === 'note') && rule.text) {
        const text = part.type === 'keywords' ? part.words.join(' · ') : part.text;
        return rule.text(text) ? `${part.type} „${text.slice(0, 80)}“` : null;
    }
    return null;
};
// Výroky ano/ne zodpovězené údajem ve stejné nebo dřívější nápovědě
const problemsOf = (clues) => {
    const problems = [];
    clues.forEach((clue, k) => clue.parts.filter(part => part.type === 'yesno').forEach(part => part.items.forEach(entry => {
        for (let i = 0; i <= k; i++) {
            const why = clues[i].parts.filter(other => other !== part).map(other => answeredBy(entry.q, other)).find(Boolean);
            if (why) { problems.push(`${k + 1}. „${entry.q}“ ← ${i + 1}. ${why}`); return; }
        }
    })));
    return problems;
};
const asked = (clues) => clues.some(clue => clue.parts.some(part => part.type === 'yesno'));
const titles = (clues) => clues.map(clue => clue.title).join(' / ');
const partText = (part) => (part.type === 'facts' ? part.facts.map(fact => `${fact.label}: ${fact.value}`).join(', ')
    : part.type === 'yesno' ? part.items.map(entry => `${entry.q} ${entry.a ? 'Ano' : 'Ne'}`).join(', ') : part.type === 'era' ? `${part.label}: ${part.value}` : part.type);

test('Královský hrad 8. 12. 2026: ten den beze změny, od YESNO_FROM ano/ne zvlášť před dobou a doba před rokem vzniku', (t) => {
    assert.equal(M.YESNO_FROM, '2026-12-09');
    const round = FROZEN.find(entry => entry.day === '2026-12-08');
    assert.equal(round.data.name, 'Královský hrad');
    const before = M.buildClues(round.data, { topicTitle: round.topicTitle, day: round.day });
    // Jak to hráči 8. 12. viděli (hlášení): otázka na stáří a doba vzniku v jedné 2. nápovědě
    assert.equal(before[1].title, 'Ano, nebo ne · Doba');
    assert.deepEqual(before[1].parts.map(part => part.type), ['yesno', 'era']);
    assert.match(before[1].parts[0].items[0].q, /starší než 2\s000 let/);
    const reported = problemsOf(before);
    assert.equal(reported.length, 1, reported.join(', '));
    assert.match(reported[0], /^2\. „Je to starší než 2\s000 let\?“ ← 2\. era$/);
    const clues = M.buildClues(round.data, { topicTitle: round.topicTitle, day: M.YESNO_FROM });
    t.diagnostic(clues.map(clue => `${clue.n}. ${clue.title}: ${clue.parts.map(partText).join(' + ')}`).join(' | '));
    assert.deepEqual(problemsOf(clues), []);
    const indexOf = (matches) => clues.findIndex(clue => clue.parts.some(matches));
    const yesno = indexOf(part => part.type === 'yesno');
    const era = indexOf(part => part.type === 'era');
    const year = indexOf(part => part.type === 'facts' && part.facts.some(fact => fact.label === 'Vznik'));
    // Tři kroky od hrubého k přesnému: 2. otázka na stáří, 3. doba vzniku, rok vzniku až potom
    assert.equal(clues[yesno].title, 'Ano, nebo ne');
    assert.match(clues[yesno].parts[0].items[0].q, /starší než 2\s000 let/);
    assert.ok(yesno === 1 && era === 2 && year > era, titles(clues));
    assert.equal(clues[0].parts[0].type, 'type');
    assert.deepEqual(clues.slice(-2).map(clue => clue.title), ['Rozmazaná fotka', 'Ostrá fotka']);
});

test('zamrzlé otázky 24. 11. – 8. 12. 2026 (s úvodem z Wikipedie): přesně stejné nápovědy jako před změnou; od YESNO_FROM bez zodpovězeného ano/ne', (t) => {
    assert.equal(FROZEN.length, 15);
    let changed = 0;
    for (const round of FROZEN) {
        assert.ok(round.day < M.YESNO_FROM, round.day);
        const clues = M.buildClues(round.data, { topicTitle: round.topicTitle, day: round.day });
        assert.deepEqual(clues.map(clue => clue.title), round.titles, `${round.day} ${round.data.name}`);
        assert.equal(M.hash32(JSON.stringify(clues)), round.hash, `${round.day} ${round.data.name}: jiné nápovědy než před změnou`);
        const later = M.buildClues(round.data, { topicTitle: round.topicTitle, day: M.YESNO_FROM });
        assert.deepEqual(problemsOf(later), [], `${round.day} ${round.data.name} od YESNO_FROM: ${titles(later)}`);
        if (JSON.stringify(later) !== JSON.stringify(clues)) changed++;
    }
    t.diagnostic(`${changed} z ${FROZEN.length} otázek by od YESNO_FROM vypadalo jinak`);
});

test('všechny položky tajemné otázky od YESNO_FROM (bez Wikipedie a bez nesprávných možností): žádné ano/ne zodpovězené stejnou ani dřívější nápovědou', (t) => {
    const day = M.YESNO_FROM;
    const failures = [];
    let items = 0;
    let withYesNo = 0;
    let lost = 0;
    for (const topicId of TOPIC_IDS) {
        const ctx = asOf(contextOf(topicId), day);
        const skip = SKIP[topicId];
        for (const item of M.candidatesOf(skip ? ctx.items.filter(entry => !skip.has(entry.c)) : ctx.items, day)) {
            const data = roundFor(item, ctx, day, false);
            items++;
            for (const when of [day, M.addDays(day, 40)]) {
                const clues = M.buildClues(data, { topicTitle: ctx.topic.title, day: when });
                const problems = problemsOf(clues);
                if (problems.length) failures.push(`${topicId}/${item.n} ${when}: ${problems.join(', ')} (${titles(clues)})`);
                if (when !== day) continue;
                if (asked(clues)) withYesNo++;
                else if (asked(M.buildClues(data, { topicTitle: ctx.topic.title, day: '2026-12-08' }))) lost++;
            }
        }
    }
    t.diagnostic(`${items} položek, ano/ne u ${withYesNo}, ano/ne oproti 8. 12. chybí u ${lost}`);
    assert.ok(items > 1000, `${items} položek`);
    assert.ok(lost <= items / 100, `ano/ne zmizelo u ${lost} položek`);
    assert.deepEqual(failures.slice(0, 20), [], `${failures.length} problémů`);
});

test('denní výběr tajemné otázky na čtvrt roku od YESNO_FROM (možnosti jako ve hře): žádné ano/ne zodpovězené předem', (t) => {
    const failures = [];
    let withYesNo = 0;
    for (let i = 0; i < 92; i++) {
        const day = M.addDays(M.YESNO_FROM, i);
        const topicId = M.topicForDay(day, TOPIC_IDS);
        const ctx = asOf(contextOf(topicId), day);
        const item = M.pickItem(day, topicId, ctx.items, { topicIds: TOPIC_IDS, all: contextOf(topicId).items });
        const data = roundFor(item, ctx, day, true);
        const clues = M.buildClues(data, { topicTitle: ctx.topic.title, day });
        const problems = problemsOf(clues);
        if (problems.length) failures.push(`${day} ${topicId}/${item.n}: ${problems.join(', ')} (${titles(clues)})`);
        if (asked(clues)) withYesNo++;
    }
    t.diagnostic(`92 dní, ano/ne ve ${withYesNo} dnech (bez Wikipedie)`);
    assert.deepEqual(failures, []);
});

test('položky s úvodem z Wikipedie (tests/wiki-intros.json) od YESNO_FROM: žádné ano/ne zodpovězené stejnou ani dřívější nápovědou', (t) => {
    const day = M.YESNO_FROM;
    const failures = [];
    let items = 0;
    for (const [key, entry] of Object.entries(INTROS)) {
        const [topicId, q] = key.split(':');
        if (!entry.extract || !TOPIC_IDS.includes(topicId)) continue;
        const ctx = asOf(contextOf(topicId), day);
        const item = ctx.byId.get(q);
        if (!item || !item.n) continue;
        const data = roundFor(item, ctx, day, false, entry.extract);
        items++;
        const clues = M.buildClues(data, { topicTitle: ctx.topic.title, day });
        const problems = problemsOf(clues);
        if (problems.length) failures.push(`${topicId}/${item.n}: ${problems.join(', ')} (${titles(clues)})`);
    }
    t.diagnostic(`${items} položek s úvodem z Wikipedie`);
    assert.ok(items > 500, `${items} položek`);
    assert.deepEqual(failures.slice(0, 20), [], `${failures.length} problémů`);
});
