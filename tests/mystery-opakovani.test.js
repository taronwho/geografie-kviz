// Tajemná otázka dne (mystery.js pickItem s historií, app.js mysteryPick): od NO_REPEAT_FROM (23. 12. 2026) se položka v tématu neopakuje,
// dokud téma nevyčerpá zásobu kandidátů, a pak přijde nejdéle nepoužitá. Hlášení hráče 22. 12. 2026: Richard Feynman ve Fyzice 7. 12. i 22. 12.
// Kontrola na skutečných datech na rok dopředu, dny před NO_REPEAT_FROM beze změny (vlastní výpočet starého pravidla), stejný výběr pro jinou
// kopii dat, jiné pořadí položek i jiné pořadí dotazů (Archiv), a na malých vymyšlených datech vyčerpání zásoby a nová položka.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../mystery.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
// Témata jako v aplikaci (app.js mysteryTopicIds: všechna témata)
const TOPICS = fs.readdirSync(path.join(ROOT, 'topics')).filter(file => file.endsWith('.js')).map(file => file.replace(/\.js$/, '')).sort();
const raw = Object.fromEntries(TOPICS.map(id => [id, read(`data/${id}.json`)]));
// Každý hráč má vlastní kopii dat (jako po stažení do svého telefonu)
const copyOf = (id) => JSON.parse(raw[id]).items;
// Kategorie, které tajemná otázka nebere (mystery.js SKIP_CATEGORIES)
const SKIP = { mytologie: new Set(['nabozenstvi', 'svetci', 'zahady']) };
// Od PLAN_FROM (24. 12. 2026) kandidáti podle plánu (tests/mystery-plan.test.js ho ověřuje vlastním výpočtem)
const candidatesFor = (topicId, items, day) => (day >= M.PLAN_FROM ? M.topicCandidates(day, topicId, items)
    : M.candidatesOf(SKIP[topicId] ? items.filter(item => !SKIP[topicId].has(item.c)) : items, day));
// Staré pravidlo (do 22. 12. 2026) nezávisle na mystery.js: z kandidátů dne nejmenší otisk semínka dne, tématu a id
const hashOf = (day, topicId, item) => M.hash32(`${M.seedFor(day)}|${topicId}|${item.q}`);
const smallest = (day, topicId, list) => list.reduce((best, item) => {
    if (!best) return item;
    const a = hashOf(day, topicId, item);
    const b = hashOf(day, topicId, best);
    return a < b || (a === b && String(item.q) < String(best.q)) ? item : best;
}, null);
const oldPick = (day, topicId, items) => smallest(day, topicId, candidatesFor(topicId, items, day));
// Výběr jako v aplikaci: data jako v ten den, historie z celých dat tématu
const pick = (day, topicId, all, topicIds = TOPICS) => M.pickItem(day, topicId, core.itemsAsOf(all, day), { topicIds, all });
const YEAR_END = M.addDays(M.NO_REPEAT_FROM, 366);

// Projde dny tématu od HISTORY_FROM a ověří pravidlo: před NO_REPEAT_FROM starý výběr; potom položka, kterou téma od HISTORY_FROM
// ještě nemělo, s nejmenším otiskem (tedy starý výběr, pokud nebyl použitý); opakování jen při vyčerpané zásobě, a to nejdéle nepoužitá
const verifyTopic = (topicId, all, until, topicIds = TOPICS) => {
    const lastUsed = new Map();
    const problems = [];
    const picks = [];
    let repeats = 0;
    for (const day of M.topicDays(topicId, topicIds, M.HISTORY_FROM, until)) {
        const items = core.itemsAsOf(all, day);
        const item = M.pickItem(day, topicId, items, { topicIds, all });
        const candidates = candidatesFor(topicId, items, day);
        const old = oldPick(day, topicId, items);
        if (!item) { problems.push(`${day}: bez položky`); continue; }
        if (!candidates.includes(item)) problems.push(`${day}: ${item.n} není mezi kandidáty dne`);
        if (day < M.NO_REPEAT_FROM) {
            if (item !== old) problems.push(`${day}: ${item.n} místo ${old.n} (starý výběr)`);
        } else if (lastUsed.has(item.q)) {
            repeats++;
            const unused = candidates.filter(entry => !lastUsed.has(entry.q));
            if (unused.length) problems.push(`${day}: ${item.n} znovu (naposled ${lastUsed.get(item.q)}), i když zbývá ${unused.length} nepoužitých`);
            const oldest = candidates.map(entry => lastUsed.get(entry.q)).sort()[0];
            if (lastUsed.get(item.q) !== oldest) problems.push(`${day}: ${item.n} (naposled ${lastUsed.get(item.q)}) není nejdéle nepoužitá (${oldest})`);
        } else {
            const fresh = smallest(day, topicId, candidates.filter(entry => !lastUsed.has(entry.q)));
            if (item !== fresh) problems.push(`${day}: ${item.n} místo ${fresh.n} (nejmenší otisk z nepoužitých)`);
            if (!lastUsed.has(old.q) && item !== old) problems.push(`${day}: ${item.n} místo ${old.n}, i když ten se ještě neopakoval`);
        }
        lastUsed.set(item.q, day);
        picks.push({ day, q: item.q, n: item.n, pool: candidates.length });
    }
    return { problems, picks, repeats };
};

test('od NO_REPEAT_FROM (23. 12. 2026) se položka v tématu rok dopředu neopakuje, dokud téma má zásobu; pak nejdéle nepoužitá', (t) => {
    assert.equal(M.NO_REPEAT_FROM, '2026-12-23');
    assert.equal(M.HISTORY_FROM, '2026-11-17');
    const problems = [];
    const exhausted = [];
    for (const id of TOPICS) {
        const result = verifyTopic(id, copyOf(id), YEAR_END);
        problems.push(...result.problems.map(problem => `${id} ${problem}`));
        const year = result.picks.filter(entry => entry.day >= M.NO_REPEAT_FROM);
        // Od PLAN_FROM okruhy podle zásoby: nejmenší (Jídlo, Vlajky) asi 12krát za rok
        assert.ok(year.length >= 10, `${id}: ${year.length} dní za rok`);
        // Opakovat se smí jen téma, které má míň kandidátů, než kolik dní od HISTORY_FROM do konce roku dostalo
        if (result.repeats) {
            exhausted.push(`${id} (${year[0].pool} kandidátů, ${result.picks.length} dní, ${result.repeats} opakování)`);
            assert.ok(year[0].pool < result.picks.length, `${id}: opakování, i když má ${year[0].pool} kandidátů na ${result.picks.length} dní`);
        }
    }
    t.diagnostic(`vyčerpaná zásoba: ${exhausted.join(', ') || 'žádné téma'}`);
    assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problémů`);
});

test('hlášená opakování zmizela: Feynman ve Fyzice rok po 22. 12., Harry Kane a Apatit nanejvýš jednou, od 24. 12. ve Vlajkách jen vlajky států', () => {
    const fyzika = copyOf('fyzika');
    assert.equal(pick('2026-12-07', 'fyzika', fyzika).n, 'Richard Feynman');
    assert.equal(pick('2026-12-22', 'fyzika', fyzika).n, 'Richard Feynman', 'dny před 23. 12. beze změny');
    const later = M.topicDays('fyzika', TOPICS, M.NO_REPEAT_FROM, YEAR_END).map(day => pick(day, 'fyzika', fyzika).n);
    assert.ok(later.length > 20 && !later.includes('Richard Feynman'), later.join(', '));
    const data = Object.fromEntries(['vlajky', 'sport', 'geologie'].map(id => [id, copyOf(id)]));
    const seen = (topicId, day) => {
        assert.equal(M.topicForDay(day, TOPICS), topicId, day);
        return [pick(day, topicId, data[topicId]).n, oldPick(day, topicId, core.itemsAsOf(data[topicId], day)).n];
    };
    assert.deepEqual(seen('geologie', '2026-12-20'), ['Apatit', 'Apatit']);
    // Od PLAN_FROM jsou okruhy dne jiné (podle zásoby): hlášené položky se od HISTORY_FROM do konce roku ve svém tématu neopakují
    // a ve Vlajkách a znacích jsou od PLAN_FROM jen vlajky států (Děčín a Strakonice už ne)
    const namesOf = (topicId, from) => M.topicDays(topicId, TOPICS, from, YEAR_END).map(day => pick(day, topicId, data[topicId]));
    const count = (list, name) => list.filter(item => item.n === name).length;
    const sport = namesOf('sport', M.HISTORY_FROM);
    const geologie = namesOf('geologie', M.HISTORY_FROM);
    assert.ok(count(sport, 'Harry Kane') <= 1 && count(geologie, 'Apatit') === 1, 'Harry Kane a Apatit nanejvýš jednou');
    const flags = namesOf('vlajky', M.PLAN_FROM);
    assert.ok(flags.length >= 10 && flags.every(item => item.c === 'vlajka'), flags.map(item => item.n).join(', '));
    assert.equal(new Set(flags.map(item => item.q)).size, flags.length, 'vlajky se za rok neopakují');
});

test('dny před NO_REPEAT_FROM beze změny: 1. 11. – 22. 12. 2026 jako staré pravidlo (s historií i bez ní)', () => {
    const data = Object.fromEntries(TOPICS.map(id => [id, copyOf(id)]));
    let days = 0;
    for (let day = '2026-11-01'; day < M.NO_REPEAT_FROM; day = M.addDays(day, 1)) {
        const topicId = M.topicForDay(day, TOPICS);
        const items = core.itemsAsOf(data[topicId], day);
        const expected = oldPick(day, topicId, items);
        assert.ok(expected, day);
        assert.equal(M.pickItem(day, topicId, items).q, expected.q, `${day} ${topicId} bez historie`);
        assert.equal(M.pickItem(day, topicId, items, { topicIds: TOPICS, all: data[topicId] }).q, expected.q, `${day} ${topicId} s historií`);
        days++;
    }
    assert.equal(days, 52);
    // Bez historie zůstává původní výběr jen ze dne i po NO_REPEAT_FROM (vymyšlené dny jako tests/mytologie-rozsireni.test.js);
    // od PLAN_FROM z kandidátů podle plánu (ve Vlajkách a znacích vlajky států)
    const day = '2026-12-23';
    assert.equal(M.pickItem(day, 'vlajky', core.itemsAsOf(data.vlajky, day)).q, oldPick(day, 'vlajky', core.itemsAsOf(data.vlajky, day)).q);
    const later = '2027-01-02';
    const flag = M.pickItem(later, 'vlajky', core.itemsAsOf(data.vlajky, later));
    assert.equal(flag.q, smallest(later, 'vlajky', M.topicCandidates(later, 'vlajky', core.itemsAsOf(data.vlajky, later))).q);
    assert.equal(flag.c, 'vlajka');
});

test('stejný výběr pro jinou kopii dat, jiné pořadí položek (kategorie jinak proložené) i jiné pořadí dotazů (Archiv)', () => {
    // Pořadí v kategorii je pořadí známosti (candidatesOf bere nejznámější čtvrtinu), takže se míchají jen kategorie mezi sebou
    const reorder = (items) => {
        const groups = new Map();
        items.forEach(item => { if (!groups.has(item.c)) groups.set(item.c, []); groups.get(item.c).push(item); });
        const lists = [...groups.values()].reverse();
        const out = [];
        for (let i = 0; out.length < items.length; i++) lists.forEach(list => { if (i < list.length) out.push(list[i]); });
        return out;
    };
    const first = Object.fromEntries(TOPICS.map(id => [id, copyOf(id)]));
    const second = Object.fromEntries(TOPICS.map(id => [id, reorder(copyOf(id))]));
    const third = Object.fromEntries(TOPICS.map(id => [id, copyOf(id)]));
    assert.notDeepEqual(second.zemepis.map(item => item.q), first.zemepis.map(item => item.q));
    const days = [];
    for (let day = M.NO_REPEAT_FROM; day < YEAR_END; day = M.addDays(day, 1)) days.push(day);
    const of = (data, day) => { const topicId = M.topicForDay(day, TOPICS); return `${topicId}:${pick(day, topicId, data[topicId]).q}`; };
    const forward = days.map(day => of(first, day));
    assert.deepEqual(days.map(day => of(second, day)), forward, 'jiné pořadí položek');
    // Archiv: dny na přeskáčku a odzadu (mezipaměť historie se prodlužuje jinak), výsledek stejný
    const order = [...days].reverse();
    const backward = new Map(order.filter((day, i) => i % 3 === 0).concat(order.filter((day, i) => i % 3 !== 0)).map(day => [day, of(third, day)]));
    assert.deepEqual(days.map(day => backward.get(day)), forward, 'jiné pořadí dotazů');
    // A znovu stejná data (z mezipaměti)
    assert.deepEqual(days.map(day => of(first, day)), forward);
});

// Vymyšlené téma: každá položka ve vlastní kategorii (všechny „nejznámější“), s fotkou a dvěma fakty
const fakeItems = (count, prefix = 'Q') => Array.from({ length: count }, (_, i) => ({ q: `${prefix}${i + 1}`, n: `Věc ${i + 1}`, c: `k${i}`, k: 1, im: `Foto_${i}.jpg`, ih: 'ab', f: { a: i, b: i } }));
const FAKE_TOPICS = Array.from({ length: 16 }, (_, i) => `t${String(i).padStart(2, '0')}`);

test('vymyšlená data: malá zásoba se vyčerpá a pak jde dokola od nejdéle nepoužité, velká se za rok neopakuje', () => {
    const small = fakeItems(8);
    const result = verifyTopic('t03', small, YEAR_END, FAKE_TOPICS);
    assert.deepEqual(result.problems, []);
    const after = result.picks.filter(entry => entry.day >= M.NO_REPEAT_FROM);
    assert.ok(result.repeats > 0, 'osm položek na rok nestačí');
    // Od vyčerpání se položky střídají v pevném kole: každých osm dní tématu všechny různé
    const cycle = after.slice(after.findIndex(entry => result.picks.filter(other => other.day < entry.day).some(other => other.q === entry.q)));
    for (let start = 0; start + 8 <= cycle.length; start++) assert.equal(new Set(cycle.slice(start, start + 8).map(entry => entry.q)).size, 8, `okno od ${cycle[start].day}`);
    const big = verifyTopic('t03', fakeItems(40), YEAR_END, FAKE_TOPICS);
    assert.deepEqual(big.problems, []);
    assert.equal(big.repeats, 0);
    assert.equal(new Set(big.picks.map(entry => entry.q)).size, big.picks.length);
    // Téma, které v seznamu témat není: bez historie (žádné dny tématu), vybere se jako dřív
    assert.equal(M.pickItem('2027-01-05', 'x', small, { topicIds: FAKE_TOPICS, all: small }).q, oldPick('2027-01-05', 'x', small).q);
    assert.equal(M.pickItem('2027-01-05', 'x', [], { topicIds: FAKE_TOPICS, all: [] }), null);
});

test('vymyšlená data: nová položka (známá od data, ks) přijde dřív, než se zásoba vyčerpá, a dřívější dny nezmění', () => {
    // 20 položek na asi 26 dní tématu od HISTORY_FROM: zásoba se během roku vyčerpá, takže nová položka musí přijít před prvním opakováním
    const base = fakeItems(20);
    const days = M.topicDays('t05', FAKE_TOPICS, M.NO_REPEAT_FROM, YEAR_END);
    const before = days.map(day => pick(day, 't05', base, FAKE_TOPICS).q);
    // Nová položka známá od 10. dne tématu: do té doby se nevybírá, dny před ní zůstanou
    const since = days[9];
    const added = [...base, { ...fakeItems(1, 'Qnova')[0], c: 'nova', ks: since }];
    const after = days.map(day => pick(day, 't05', added, FAKE_TOPICS).q);
    assert.deepEqual(after.slice(0, 9), before.slice(0, 9));
    assert.notDeepEqual(after, before);
    assert.ok(after.slice(9).includes('Qnova1'), after.join(', '));
    const result = verifyTopic('t05', added, YEAR_END, FAKE_TOPICS);
    assert.deepEqual(result.problems, []);
    assert.ok(result.repeats > 0, 'zásoba se vyčerpala');
});

test('zapojení: app.js mysteryPick předává seznam témat a celá data tématu (dnešní otázka i Archiv přes composeMysteryRound)', () => {
    const app = read('app.js');
    const start = app.indexOf('const mysteryPick = async (day) => {');
    assert.ok(start > 0);
    const body = app.slice(start, app.indexOf('};', start));
    assert.match(body, /const base = await loadTopic\(topicId\)/);
    assert.match(body, /Mystery\.pickItem\(day, topicId, ctx\.items, \{ topicIds, all: base\.items \}\)/);
    // Archiv i dnešní otázka skládají kolo stejnou cestou; zamrzlá otázka ze serveru má přednost
    const compose = app.slice(app.indexOf('const composeMysteryRound = async'), app.indexOf('const mysteryRoundFor = async'));
    assert.ok(compose.indexOf('frozenQuestions([seed])') < compose.indexOf('await mysteryPick(day)'));
    assert.match(app, /mysteryArchiveRounds\.set\(day, \(await composeMysteryRound\(day, \{ claim: false \}\)\)\.data\)/);
    // Jinde v aplikaci se tajemná položka nevybírá
    assert.equal((app.match(/Mystery\.pickItem\(/g) || []).length, 1);
});

test('rychlost: den za rok dopředu (historie asi 25 dní tématu) se spočítá rychle a podruhé z mezipaměti', (t) => {
    const far = M.addDays(M.NO_REPEAT_FROM, 365);
    const times = [];
    for (const id of TOPICS) {
        const all = copyOf(id);
        const items = core.itemsAsOf(all, far);
        let start = process.hrtime.bigint();
        const item = M.pickItem(far, id, items, { topicIds: TOPICS, all });
        const cold = Number(process.hrtime.bigint() - start) / 1e6;
        start = process.hrtime.bigint();
        assert.equal(M.pickItem(far, id, items, { topicIds: TOPICS, all }), item);
        const warm = Number(process.hrtime.bigint() - start) / 1e6;
        times.push(`${id} ${cold.toFixed(0)}/${warm.toFixed(0)} ms`);
        assert.ok(cold < 1000, `${id}: ${cold} ms`);
    }
    t.diagnostic(`poprvé/podruhé: ${times.join(', ')}`);
});
