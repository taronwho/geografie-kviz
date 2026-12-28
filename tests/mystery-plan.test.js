// Tajemná otázka od PLAN_FROM (24. 12. 2026, přání hráče 22. 12. 2026, docs/sovicka/73-tajemna-otazka-archiv.md): okruhy podle zásoby
// místo bloků, kandidáti bez povinné fotky (Film s filmy a seriály, širší podíl kategorie u malých okruhů), ve Vlajkách a znacích vlajky
// států s nápovědami o vlajce a obrázek podle toho, kolik prozradí (IMAGE_REVEAL). Dny před PLAN_FROM beze změny (vlastní výpočet bloků
// a stará pravidla), licence obrázků pro komerční užití (data/licenses.json).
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
const TOPICS = fs.readdirSync(path.join(ROOT, 'topics')).filter(file => file.endsWith('.js')).map(file => file.replace(/\.js$/, '')).sort();
const SKIP = { mytologie: new Set(['nabozenstvi', 'svetci', 'zahady']) };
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
const cluesFor = (topicId, name, day) => {
    const ctx = asOf(contextOf(topicId), day);
    const item = ctx.items.find(entry => entry.n === name);
    assert.ok(item, `${topicId}: ${name}`);
    const data = roundFor(item, ctx, day);
    return { data, item, clues: M.buildClues(data, { topicTitle: ctx.topic.title, day }) };
};
// Kde je obrázek (bez záložní nápovědy Hodně rozmazaná fotka, heavy, která tu je od FILL_FROM, když chybí jiný materiál)
const photoAt = (clues) => clues.filter(clue => clue.parts.some(part => part.type === 'photo' && !part.heavy)).map(clue => ({ n: clue.n, blur: clue.parts.find(part => part.type === 'photo').blur }));

// Bloky jako do 23. 12. 2026, nezávisle na mystery.js (jen náhoda ze semínka)
const shuffle = (list, rng) => {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};
const blockTopic = (day, ids) => {
    const number = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
    const order = (block) => shuffle(ids, M.seededRandom(`mudrlant-tajemna-blok-${block}`));
    const block = Math.floor(number / ids.length);
    const current = order(block);
    const previous = order(block - 1);
    if (current[0] === previous[previous.length - 1]) [current[0], current[1]] = [current[1], current[0]];
    return current[number % ids.length];
};
// Kandidáti podle plánu, nezávisle na mystery.js: známé, z nejznámější části kategorie (CATEGORY_SHARE), s fotkou dva fakty, bez tří
const planned = (topicId, items) => {
    const realPhoto = (item) => Boolean(item.ih && /\.(jpe?g|webp)$/i.test(String(item.im || '')));
    const facts = (item) => Object.keys(item.f || {}).length;
    const share = (category) => M.CATEGORY_SHARE[`${topicId}:${category}`] || M.CATEGORY_SHARE[`${topicId}:*`] || 4;
    const groups = new Map();
    for (const item of items) {
        if (!item.q || !item.n || item.k !== 1 || item.nq || item.c === 'meny' || (SKIP[topicId] && SKIP[topicId].has(item.c))) continue;
        if (topicId === 'vlajky' && item.c !== 'vlajka') continue;
        if (!groups.has(item.c)) groups.set(item.c, []);
        groups.get(item.c).push(item);
    }
    return [...groups].flatMap(([category, group]) => group.slice(0, Math.ceil(group.length / share(category)))).filter(item => facts(item) >= (realPhoto(item) ? 2 : 3));
};

test('dny před PLAN_FROM beze změny: téma jako bloky, kandidáti, riddle i obrázek jako dřív', () => {
    assert.equal(M.PLAN_FROM, '2026-12-24');
    assert.equal(M.TOPIC_PLANS[0].from, M.PLAN_FROM);
    for (let day = '2026-11-01'; day < M.PLAN_FROM; day = M.addDays(day, 1)) {
        assert.equal(M.topicForDay(day, TOPICS), blockTopic(day, TOPICS), day);
        assert.equal(M.topicForDay(day, [...TOPICS].reverse()), blockTopic(day, TOPICS), `${day} jiné pořadí seznamu`);
    }
    const day = '2026-12-23';
    for (const topicId of TOPICS) {
        const items = core.itemsAsOf(contextOf(topicId).items, day);
        const list = SKIP[topicId] ? items.filter(item => !SKIP[topicId].has(item.c)) : items;
        assert.deepEqual(M.topicCandidates(day, topicId, items).map(item => item.q), M.candidatesOf(list, day).map(item => item.q), topicId);
    }
    // Riddle bez nových údajů (vlajka, známost) a obrázek podle dřívějšího pravidla (obecná fotka brzy, jinak na konec)
    const japan = cluesFor('vlajky', 'Japonsko', day);
    assert.ok(!('flag' in japan.data.riddle) && !('fame' in japan.data.riddle));
    assert.deepEqual(japan.clues.slice(-2).map(clue => clue.title), ['Rozmazaná fotka', 'Ostrá fotka']);
    assert.ok(japan.clues.some(clue => clue.parts.some(part => part.type === 'visual' && part.spec.highlightIso)), 'slepá mapa zůstává');
    assert.equal(M.imageRevealOf({ topic: 'chemie', category: 'latky', id: 'Q1' }, day), 'brzy');
    assert.equal(M.imageRevealOf({ topic: 'fyzika', category: 'fyzici', id: 'Q1' }, day), 'konec');
    assert.equal(M.imageRevealOf({ topic: 'zemepis', category: 'reka', id: 'Q7348' }, day), 'konec', 'Indus dřív s fotkou');
});

test('okruhy podle zásoby: nikdy dva dny po sobě, poměrně k váhám, každý okruh nejpozději za MAX_GAP dní, stejné pro všechny', () => {
    // Od ZNAME_FROM (28. 12. 2026) váhy podle seznamu známých věcí (tests/mystery-zname.test.js)
    const plan = M.TOPIC_PLANS[M.TOPIC_PLANS.length - 1];
    assert.equal(plan.from, M.ZNAME_FROM);
    const weights = plan.weights;
    assert.deepEqual(Object.keys(weights).sort(), TOPICS, 'pevná tabulka vah má všechna témata');
    assert.ok(Object.values(weights).every(value => Number.isInteger(value) && value > 0));
    const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
    const days = Array.from({ length: 3 * 365 }, (_, i) => M.addDays(M.ZNAME_FROM, i));
    const topics = days.map(day => M.topicForDay(day, TOPICS));
    assert.notEqual(topics[0], M.topicForDay(M.addDays(M.ZNAME_FROM, -1), TOPICS), 'přechod mezi plány');
    assert.notEqual(M.topicForDay(M.PLAN_FROM, TOPICS), M.topicForDay(M.addDays(M.PLAN_FROM, -1), TOPICS), 'přechod z bloků');
    for (let i = 1; i < topics.length; i++) assert.notEqual(topics[i], topics[i - 1], `${days[i]}: stejné téma jako včera`);
    for (const id of TOPICS) {
        const at = topics.map((topic, i) => (topic === id ? i : -1)).filter(i => i >= 0);
        const expected = (3 * 365 * weights[id]) / total;
        assert.ok(Math.abs(at.length - expected) <= 3, `${id}: ${at.length} dní za 3 roky, čeká se ${expected.toFixed(1)}`);
        const gaps = [at[0] + 1, ...at.slice(1).map((value, i) => value - at[i])];
        assert.ok(Math.max(...gaps) <= M.MAX_GAP, `${id}: nejdelší mezera ${Math.max(...gaps)} dní`);
    }
    // Jiné pořadí seznamu a jiné pořadí dotazů (Archiv: nejdřív vzdálený den) dají totéž; nové téma mimo tabulku dostane průměrnou váhu
    assert.equal(M.topicForDay('2027-09-30', [...TOPICS].reverse()), topics[days.indexOf('2027-09-30')]);
    const extra = [...TOPICS, 'zkouska'];
    const withExtra = days.slice(0, 365).map(day => M.topicForDay(day, extra));
    const share = withExtra.filter(topic => topic === 'zkouska').length;
    assert.ok(share >= 15 && share <= 30, `nové téma ${share}krát za rok`);
    assert.equal(M.topicForDay('2026-12-23', extra), blockTopic('2026-12-23', [...extra].sort()));
});

test('topicDays od PLAN_FROM sedí s topicForDay a přes hranici PLAN_FROM', () => {
    const from = '2026-12-01';
    const until = '2027-03-01';
    for (const id of TOPICS) {
        const expected = [];
        for (let day = from; day < until; day = M.addDays(day, 1)) if (M.topicForDay(day, TOPICS) === id) expected.push(day);
        assert.deepEqual(M.topicDays(id, TOPICS, from, until), expected, id);
    }
});

test('kandidáti od PLAN_FROM: bez povinné fotky, širší podíl u malých okruhů, ve Vlajkách vlajky států; víc než dřív', (t) => {
    const sizes = [];
    for (const topicId of TOPICS) {
        const items = core.itemsAsOf(contextOf(topicId).items, M.PLAN_FROM);
        const after = M.topicCandidates(M.PLAN_FROM, topicId, items);
        const before = M.topicCandidates('2026-12-23', topicId, items);
        assert.deepEqual(after.map(item => item.q).sort(), planned(topicId, items).map(item => item.q).sort(), topicId);
        assert.ok(after.length >= before.length && after.length >= 100, `${topicId}: ${before.length} → ${after.length}`);
        sizes.push(`${topicId} ${before.length} → ${after.length}`);
    }
    t.diagnostic(sizes.join(', '));
    const film = M.topicCandidates(M.PLAN_FROM, 'film', contextOf('film').items);
    assert.ok(film.filter(item => ['filmy', 'animovane', 'serialy'].includes(item.c)).length >= 140, 'Film: filmy, animované filmy a seriály');
    for (const name of ['Forrest Gump', 'Titanic', 'Kmotr', 'Lví král', 'Přátelé', 'Simpsonovi']) assert.ok(film.some(item => item.n === name), name);
    const flags = M.topicCandidates(M.PLAN_FROM, 'vlajky', contextOf('vlajky').items);
    assert.ok(flags.length >= 100 && flags.every(item => item.c === 'vlajka'), 'vlajky států, ne znaky českých obcí');
    for (const [topicId, names] of Object.entries({ geologie: ['Pyrit', 'Stalaktit', 'Pískovec'], mytologie: ['Pandora', 'Íkaros', 'Orfeus'], chemie: ['Železo', 'Měď', 'Teflon'], fyzika: ['Sirius', 'Polárka', 'Telefon'] })) {
        const list = M.topicCandidates(M.PLAN_FROM, topicId, contextOf(topicId).items);
        for (const name of names) assert.ok(list.some(item => item.n === name), `${topicId}: ${name}`);
    }
});

test('vlajka státu: barvy a co na vlajce je, bez slepé mapy se státem a vzdálenosti od Prahy, na konci rozmazaná a ostrá vlajka', () => {
    const day = '2027-01-05';
    for (const name of ['Japonsko', 'Kanada', 'Brazílie', 'Turecko']) {
        const { data, clues } = cluesFor('vlajky', name, day);
        assert.equal(data.question.title, 'Čí je to vlajka?');
        assert.equal(clues.length, M.CLUES);
        assert.ok(data.riddle.flag && data.riddle.flag.colors.length, name);
        assert.ok(clues.some(clue => clue.title.includes('Hlavní barvy vlajky')), name);
        assert.ok(!clues.some(clue => clue.parts.some(part => part.type === 'compass' || (part.type === 'visual' && part.spec.highlightIso))), name);
        assert.deepEqual(clues.slice(-2).map(clue => clue.title), ['Rozmazaná vlajka', 'Vlajka'], name);
        assert.equal(clues[M.CLUES - 2].parts[0].label, 'Rozmazaná vlajka');
        assert.ok(!clues.some(clue => clue.parts.some(part => part.type === 'facts' && part.facts.some(fact => /obyvatel/i.test(fact.label)))), name);
    }
    assert.deepEqual(M.flagOf(contextOf('vlajky').items.find(item => item.n === 'Turecko' && item.c === 'vlajka'), day), { colors: ['červená'], motifs: ['hvězdy', 'půlměsíc'] });
    assert.equal(M.flagOf(contextOf('vlajky').items.find(item => item.n === 'Turecko' && item.c === 'vlajka'), '2026-12-23'), null);
});

test('obrázek podle toho, kolik prozradí: ukázky napříč okruhy', () => {
    const day = '2027-01-05';
    const cases = [
        // [téma, položka, kde je obrázek: 'konec' | 'brzy' | 'stred' | 'ne']
        ['vlajky', 'Japonsko', 'konec'], ['architektura', 'Eiffelova věž', 'konec'], ['biologie', 'Lev', 'konec'], ['fyzika', 'Albert Einstein', 'konec'],
        ['chemie', 'Wilhelm Ostwald', 'stred'], ['mytologie', 'Pandora', 'stred'], ['zemepis', 'Dunaj', 'stred'], ['historie', 'Bitva u Slavkova', 'stred'],
        ['geologie', 'Pyrit', 'brzy'], ['chemie', 'Manganistan draselný', 'brzy'],
        ['film', 'Forrest Gump', 'ne'], ['film', 'Přátelé', 'ne'], ['biologie', 'Kukačka obecná', 'ne']
    ];
    for (const [topicId, name, where] of cases) {
        const { clues } = cluesFor(topicId, name, day);
        const photos = photoAt(clues);
        assert.equal(clues.length, M.CLUES, name);
        assert.ok(clues.every(clue => clue.parts.length && !clue.gap), `${name}: žádné prázdné místo`);
        if (where === 'konec') assert.deepEqual(photos, [{ n: 7, blur: true }, { n: 8, blur: false }], name);
        if (where === 'brzy') assert.deepEqual(photos, [{ n: 2, blur: false }], name);
        if (where === 'ne') assert.deepEqual(photos, [], name);
        if (where === 'stred') {
            assert.equal(photos.length, 1, name);
            assert.ok(photos[0].n > 2 && photos[0].n < M.CLUES && !photos[0].blur, `${name}: obrázek ${photos[0].n}.`);
            assert.equal(clues[photos[0].n - 1].parts.length, 1, `${name}: obrázek sám`);
        }
    }
    // Známost: portrét nejznámější desetiny kategorie na konec, ostatní mezi středními nápovědami
    assert.equal(M.imageRevealOf({ topic: 'fyzika', category: 'fyzici', id: 'Q1', riddle: { fame: 0.01 } }, day), 'konec');
    assert.equal(M.imageRevealOf({ topic: 'fyzika', category: 'fyzici', id: 'Q1', riddle: { fame: 0.3 } }, day), 1);
});

test('známé tváře (herci, zpěváci, sportovci, politici) mají od FACE_LAST_FROM fotku až na konci, dřív a u vědců se nic nemění', () => {
    const before = M.addDays(M.FACE_LAST_FROM, -1), day = M.FACE_LAST_FROM;
    for (const key of M.FACE_LAST) {
        const [topic, category] = key.split(':'), data = { topic, category, id: 'Q1', riddle: { fame: 0.5 } };
        assert.equal(M.imageRevealOf(data, before), 1, `${key} dřív uprostřed`);
        assert.equal(M.imageRevealOf(data, day), 'konec', key);
    }
    assert.equal(M.imageRevealOf({ topic: 'fyzika', category: 'fyzici', id: 'Q1', riddle: { fame: 0.5 } }, day), 1);
    // Skutečné hádanky: každá fotka známé tváře je mezi posledními třemi nápovědami (za ní smí být už jen Čím je to známé) a před ní rozmazaná
    let checked = 0;
    for (const key of M.FACE_LAST) {
        const [topicId, category] = key.split(':'), ctx = asOf(contextOf(topicId), day);
        for (const item of M.topicCandidates(day, topicId, ctx.items).filter(entry => entry.c === category).slice(0, 12)) {
            const photos = photoAt(M.buildClues(roundFor(item, ctx, day), { topicTitle: ctx.topic.title, day }));
            if (!photos.length) continue;
            checked++;
            assert.equal(photos.length, 2, `${key} ${item.n}`);
            assert.ok(photos[0].blur && !photos[1].blur && photos[0].n >= M.CLUES - 2, `${key} ${item.n}: ${JSON.stringify(photos)}`);
        }
    }
    assert.ok(checked > 40, `${checked} tváří`);
});

test('každý den od PLAN_FROM do 31. 1. 2027: osm nápověd bez prázdného místa, obrázek tam, kam patří', () => {
    for (let day = M.PLAN_FROM; day <= '2027-01-31'; day = M.addDays(day, 1)) {
        const topicId = M.topicForDay(day, TOPICS);
        const ctx = asOf(contextOf(topicId), day);
        const item = M.pickItem(day, topicId, ctx.items, { topicIds: TOPICS, all: contextOf(topicId).items });
        const data = roundFor(item, ctx, day);
        const clues = M.buildClues(data, { topicTitle: ctx.topic.title, day });
        const photos = photoAt(clues);
        const level = M.imageRevealOf(data, day, M.cleanRiddle(data.riddle));
        // Obrázek nápovědy jako v buildClues: obrázek otázky, nebo fotka, když ji plán nápověd nabízí (ne fotka s napsaným názvem)
        const image = Boolean((data.questionImage && data.questionImage.url) || (data.hints.some(hint => hint.kind === 'photo') && data.photoUrl));
        assert.equal(clues.length, M.CLUES, `${day} ${item.n}`);
        assert.ok(clues.every(clue => clue.parts.length && !clue.gap), `${day} ${item.n}: prázdné místo`);
        if (!image || level === 'ne') assert.deepEqual(photos, [], `${day} ${item.n}`);
        else if (level === 'konec') assert.deepEqual(photos.map(photo => photo.n), [M.CLUES - 1, M.CLUES], `${day} ${item.n}`);
        else if (level === 'brzy') assert.deepEqual(photos.map(photo => photo.n), [2], `${day} ${item.n}`);
        else assert.ok(photos.length === 1 && photos[0].n > 1 && photos[0].n <= M.CLUES && !photos[0].blur, `${day} ${item.n}`);
    }
});

test('licence: obrázek kandidáta od PLAN_FROM je v data/licenses.json s licencí pro komerční užití, jinak se neukáže', () => {
    const files = JSON.parse(read('data/licenses.json')).files;
    const plain = (name) => String(name).replace(/_/g, ' ').trim();
    const problems = [];
    let checked = 0;
    for (const topicId of TOPICS) {
        const ctx = contextOf(topicId);
        const candidates = [M.PLAN_FROM, M.ZNAME_FROM].flatMap(day => M.topicCandidates(day, topicId, core.itemsAsOf(ctx.items, day)));
        for (const item of new Set(candidates)) {
            const shown = ctx.topic.questionImage ? ctx.topic.questionImage(item, ctx, 'name') : null;
            const file = shown ? shown.file : core.isRealPhoto(item.im) && item.ih ? item.im : null;
            if (!file || M.IMAGE_NOT_COMMERCIAL.has(item.q)) continue;
            const entry = files[plain(file)];
            checked++;
            if (!entry) problems.push(`${topicId} ${item.n}: ${file} chybí v seznamu licencí`);
            else if (/^(GFDL|GPL)/.test(entry.l) || /logo(?![a-z])/i.test(file)) problems.push(`${topicId} ${item.n}: ${file} (${entry.l})`);
        }
    }
    assert.ok(checked > 2000, `${checked} obrázků`);
    assert.deepEqual(problems, []);
    // Blokovaný obrázek se neukáže (Indus: GFDL)
    const { clues } = cluesFor('zemepis', 'Indus', '2027-01-05');
    assert.deepEqual(photoAt(clues), []);
});
