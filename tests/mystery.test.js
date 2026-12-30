// Tajemná otázka dne (mystery.js): výběr položky ze semínka dne (stejný pro všechny, témata se střídají), rozvrh nápověd v pražském čase
// i při změně času, osm nápověd z dat otázky (od slabé po nejsilnější), krátké nápovědy (vzdálenost a směr od Prahy, ano/ne, doba,
// indicie a související jméno – správnost na skutečných datech, nic z odpovědi), body a XP, porovnání tipu (diakritika, překlepy, přijímané názvy),
// uložený stav (poškozená data, tipy po vyřešení), text a obrázek ke sdílení bez odpovědi, karta na úvodu a obrazovka (bez inline stylů)
// a zapojení do stránky (index.html, service worker, nasazení, Tailwind, schéma 19, odznaky, tip).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../mystery.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const TOPICS = ['zemepis', 'vlajky', 'historie', 'mytologie', 'biologie', 'geologie', 'chemie', 'fyzika', 'umeni', 'architektura', 'hudba', 'literatura', 'film', 'sport'];
const iso = (text) => Date.parse(text);

test('pražský čas: den, minuty a hodiny nápověd (zimní i letní čas)', () => {
    assert.deepEqual((({ day, minutes }) => [day, minutes])(M.pragueClock(iso('2026-11-12T08:41:00Z'))), ['2026-11-12', 9 * 60 + 41]);
    assert.equal(M.pragueDay(iso('2026-11-12T23:30:00Z')), '2026-11-13', '0:30 v Praze je už další den');
    assert.equal(M.pragueDay(iso('2026-07-12T22:30:00Z')), '2026-07-13', 'v létě je Praha o dvě hodiny napřed');
    assert.equal(M.formatClock(iso('2026-11-12T08:41:00Z')), '9:41');
    assert.equal(M.formatClock(iso('2026-11-11T23:12:00Z')), '0:12');
    assert.deepEqual(M.CLUE_HOURS, [0, 7, 9, 11, 13, 15, 17, 20]);
    // Zimní čas (UTC+1)
    const at = (utc) => M.cluesAt(iso(utc));
    assert.deepEqual(['2026-11-11T23:00:00Z', '2026-11-12T05:59:00Z', '2026-11-12T06:00:00Z', '2026-11-12T12:00:00Z', '2026-11-12T18:59:59Z', '2026-11-12T19:00:00Z', '2026-11-12T22:59:00Z'].map(at), [1, 1, 2, 5, 7, 8, 8]);
    // Letní čas (UTC+2): 7:00 v Praze = 5:00 UTC
    assert.equal(at('2026-07-12T04:59:00Z'), 1);
    assert.equal(at('2026-07-12T05:00:00Z'), 2);
    assert.deepEqual(M.nextClue(iso('2026-11-12T12:00:00Z')), { n: 6, label: '15:00' });
    assert.equal(M.nextClue(iso('2026-11-12T19:30:00Z')), null, 'po 20:00 je všech osm venku');
});

test('rozvrh nápověd v den změny času (29. 3. a 25. 10. 2026)', () => {
    // Jaro: 2:00 → 3:00, půlnoc je ještě zimní (UTC+1), 7:00 už letní (UTC+2)
    assert.equal(new Date(M.clueTime('2026-03-29', 1)).toISOString(), '2026-03-28T23:00:00.000Z');
    assert.equal(new Date(M.clueTime('2026-03-29', 2)).toISOString(), '2026-03-29T05:00:00.000Z');
    assert.equal(new Date(M.clueTime('2026-03-29', 8)).toISOString(), '2026-03-29T18:00:00.000Z');
    // Podzim: 3:00 → 2:00, půlnoc letní (UTC+2), 7:00 zimní (UTC+1)
    assert.equal(new Date(M.clueTime('2026-10-25', 1)).toISOString(), '2026-10-24T22:00:00.000Z');
    assert.equal(new Date(M.clueTime('2026-10-25', 2)).toISOString(), '2026-10-25T06:00:00.000Z');
    for (const day of ['2026-03-29', '2026-10-25', '2026-11-12', '2026-07-01']) {
        for (let n = 1; n <= 8; n++) {
            const unlock = M.clueTime(day, n);
            assert.equal(M.cluesAt(unlock), n, `${day} ${n}. nápověda`);
            assert.equal(M.pragueDay(unlock), day);
            assert.equal(M.formatClock(unlock), `${M.CLUE_HOURS[n - 1]}:00`);
            if (n > 1) assert.equal(M.cluesAt(unlock - 1000), n - 1);
        }
        // Den má na jaře 23 a na podzim 25 hodin: nápovědy jsou přesto ve stejné pražské hodiny
        assert.equal(M.cluesAt(M.clueTime(M.addDays(day, 1), 1) - 1000), 8);
    }
});

test('výběr: téma dne se střídá (každé jednou za 14 dní, nikdy dva dny po sobě), položka známá s fotkou, stejná pro všechny', () => {
    const days = Array.from({ length: 140 }, (_, i) => M.addDays('2026-11-13', i));
    const topics = days.map(day => M.topicForDay(day, TOPICS));
    for (let i = 1; i < topics.length; i++) assert.notEqual(topics[i], topics[i - 1], `${days[i]}: stejné téma jako včera`);
    // Do PLAN_FROM (24. 12. 2026) je v každém bloku 14 dní (podle čísla dne) každé téma právě jednou; potom podle zásoby
    // (tests/mystery-plan.test.js)
    const blockStart = days.findIndex(day => Math.floor(Date.parse(day) / 86400000) % 14 === 0);
    const blocks = days.filter(day => day < M.PLAN_FROM).length;
    for (let start = blockStart; start + 14 <= blocks; start += 14) assert.deepEqual([...topics.slice(start, start + 14)].sort(), [...TOPICS].sort());
    assert.ok(blocks - blockStart >= 28, 'aspoň dva celé bloky před PLAN_FROM');
    assert.equal(M.topicForDay('2026-11-12', [...TOPICS].reverse()), M.topicForDay('2026-11-12', TOPICS), 'pořadí seznamu nehraje roli');
    // Položka: známá (k: 1), ne nq, s fotkou JPG a fakty, z první poloviny kategorie
    const items = [];
    for (let i = 0; i < 40; i++) items.push({ q: `Q${i}`, n: `Věc ${i}`, c: i % 2 ? 'a' : 'b', k: i < 30 ? 1 : 0, im: i % 5 === 0 ? 'Mapa.svg' : `Foto_${i}.jpg`, ih: 'ab', f: i % 7 === 0 ? {} : { x: i }, ...(i === 2 ? { nq: 1 } : {}) });
    const picks = new Set();
    for (const day of days.filter(day => day < '2026-11-24')) {
        const item = M.pickItem(day, 'zemepis', items);
        picks.add(item.q);
        assert.equal(item.k, 1);
        assert.ok(!item.nq && /\.jpg$/.test(item.im) && Object.keys(item.f).length, item.q);
        const index = items.filter(other => other.c === item.c && other.k === 1 && !other.nq).indexOf(item);
        assert.ok(index < 4, `${item.q} je z první čtvrtiny kategorie (nejznámější)`);
    }
    assert.ok(picks.size >= 4, `různé položky v různé dny (${picks.size}; v testu jen pár nejznámějších)`);
    // Bez vhodných položek volnější výběr; prázdná data null
    assert.equal(M.pickItem('2026-11-12', 'x', [{ q: 'A', n: 'A', k: 0 }]).q, 'A');
    assert.equal(M.pickItem('2026-11-12', 'x', []), null);
    // Nová položka změní výběr jen tehdy, když sama vyhraje
    const extra = [...items, { q: 'Q999', n: 'Nová', c: 'a', k: 1, im: 'Nova.jpg', ih: 'ab', f: { x: 1 } }];
    const changed = days.filter(day => M.pickItem(day, 'zemepis', extra).q !== M.pickItem(day, 'zemepis', items).q);
    assert.ok(changed.every(day => M.pickItem(day, 'zemepis', extra).q === 'Q999'));
});

// Data otázky ve tvaru createRoundData (app.js)
const roundData = (over = {}) => ({
    topic: 'zemepis', id: 'Q1', name: 'Matterhorn', typeLabel: 'hora',
    question: { type: 'name', accepted: ['Matterhorn', 'Monte Cervino'], choices: [{ label: 'Matterhorn', correct: true }, { label: 'Eiger' }, { label: 'Mont Blanc' }, { label: 'Ortler' }], placeholder: 'Název hory' },
    questionText: '[***] je hora v Alpách na hranici dvou států. Je vysoká přes čtyři tisíce metrů a má tvar jehlanu. Poprvé byla zdolána roku 1865 po tragickém výstupu.',
    photoUrl: 'https://upload.wikimedia.org/foto.jpg',
    leadFacts: [],
    hints: [
        { key: 'excerpt', kind: 'excerpt', text: 'Patří k nejfotografovanějším horám světa a láká horolezce z celé Evropy.' },
        { key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' },
        { key: 'visual', kind: 'visual', spec: { type: 'map', lat: 46, lon: 7.6 }, label: 'slepá mapa', icon: 'map' },
        { key: 'facts', kind: 'facts', facts: [{ label: 'Výška', value: '4 478 m' }, { label: 'Stát', value: 'Švýcarsko, Itálie' }, { label: 'Pohoří', value: 'Alpy' }, { label: 'Prvovýstup', value: '1865' }] }
    ],
    ...over
});

test('nápovědy: osm od nejslabší po nejsilnější, poslední ostrá fotka (bez možností a písmen), nikde odpověď', () => {
    const clues = M.buildClues(roundData(), { topicTitle: 'Zeměpis' });
    assert.equal(clues.length, 8);
    assert.deepEqual(clues.map(clue => clue.hour), M.CLUE_HOURS);
    assert.deepEqual(clues[0].parts[0], { type: 'type', topic: 'Zeměpis', label: 'hora' });
    assert.deepEqual(clues[0].parts[1], { type: 'facts', facts: [{ label: 'Výška', value: '4 478 m' }] });
    assert.deepEqual(clues[6].parts, [{ type: 'photo', url: 'https://upload.wikimedia.org/foto.jpg', blur: true }], '7. rozmazaná fotka');
    assert.deepEqual(clues[7].parts, [{ type: 'photo', url: 'https://upload.wikimedia.org/foto.jpg', blur: false }], '8. ostrá fotka, nic víc');
    assert.ok(!clues.some(clue => clue.parts.some(part => part.type === 'choices' || part.type === 'pattern')), 'žádné možnosti ani písmena');
    const types = clues.slice(1, 6).flatMap(clue => clue.parts.map(part => part.type));
    assert.ok(types.includes('text') && types.includes('visual') && types.includes('facts'), types.join());
    // Všechna fakta a věty se použijí, nic dvakrát
    const facts = clues.flatMap(clue => clue.parts.filter(part => part.type === 'facts').flatMap(part => part.facts.map(fact => fact.label)));
    assert.deepEqual([...facts].sort(), ['Prvovýstup', 'Pohoří', 'Stát', 'Výška'].sort());
    assert.ok(!JSON.stringify(clues).includes('Matterhorn'), 'odpověď není v žádné nápovědě');
    // Chudá data: počet slov a počet písmen ve slovech, až po nich písmena odpovědi (bez dat, fotky i možností nic jiného není; celá
    // odpověď nikdy), téma se neopakuje (říká ho už první nápověda); bez fotky není rozmazaná fotka a poslední nápověda není prázdná
    const poor = M.buildClues(roundData({ name: 'Karel IV.', hints: [], questionText: '', photoUrl: null, question: { choices: [] } }), { topicTitle: 'Historie' });
    assert.equal(poor.length, 8);
    assert.ok(!poor.some(clue => clue.parts.some(part => part.type === 'photo')));
    assert.match(JSON.stringify(poor), /Odpověď má 2 slova\./);
    assert.match(JSON.stringify(poor), /Slova mají 5, 2 písmen\./);
    assert.doesNotMatch(JSON.stringify(poor), /začíná na|končí na|Hledáš něco z tématu|neprozradí|nic nového/);
    assert.equal(new Set(poor.map(clue => JSON.stringify(clue.parts))).size, 8, 'žádná nápověda dvakrát');
    assert.equal(poor[7].parts[0].type, 'pattern', 'bez fotky poslední nápověda s písmeny');
    assert.ok(poor[7].parts[0].text.includes('_'), 'celá odpověď nikdy');
    // Obrázek otázky (obraz, vlajka) je fotkou nápovědy
    const shown = M.buildClues(roundData({ hints: [], questionImage: { url: 'https://upload.wikimedia.org/obraz.jpg' } }));
    assert.equal(shown[6].parts[0].url, 'https://upload.wikimedia.org/obraz.jpg');
    assert.deepEqual(M.sentencesOf('[***] je hora. Krátká. Tady jsou tři slova.'), ['Tady jsou tři slova.']);
});

test('body a XP: dřív = víc, špatný tip bod ubere, nejméně 1', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(n => M.pointsFor(n)), [10, 9, 8, 7, 6, 5, 4, 3]);
    assert.equal(M.pointsFor(6, 1), 4);
    assert.equal(M.pointsFor(8, 2), 1);
    assert.equal(M.pointsFor(9, 5), 1);
    assert.equal(M.pointsFor(0), 10);
    assert.deepEqual([10, 3, 1, 0].map(M.xpFor), [30, 16, 12, 0]);
});

test('tip: porovnání jako u psané odpovědi (diakritika, velká písmena, překlep, další názvy), stav a vyřešení', () => {
    const question = { type: 'name', accepted: core.nameAnswers({ n: 'Česko', t: 'Česko' }, ['Česká republika']) };
    for (const input of ['Česko', 'cesko', 'ČESKO', 'Cesk', 'česká republika']) assert.ok(core.checkAnswer(input, question) || input === 'Cesk', input);
    assert.ok(!core.checkAnswer('Slovensko', question));
    assert.ok(core.checkAnswer('Matterhorm', { type: 'name', accepted: ['Matterhorn'] }), 'drobný překlep');
    let entry = M.newEntry({ topic: 'zemepis', q: 'Q1', name: 'Matterhorn' });
    assert.equal(M.statusOf(entry), 'new');
    assert.equal(M.tipsLeft(entry), 3);
    entry = M.addTip(entry, { text: 'Eiger', correct: false, clues: 4, at: iso('2026-11-12T08:41:00Z') });
    assert.deepEqual([M.statusOf(entry), M.tipsLeft(entry), M.wrongTips(entry)], ['open', 2, 1]);
    entry = M.addTip(entry, { text: 'Matterhorn', correct: true, clues: 6, at: iso('2026-11-12T12:05:00Z') });
    assert.deepEqual([M.statusOf(entry), entry.solved, entry.clues, entry.points, M.tipsLeft(entry)], ['solved', true, 6, 4, 0]);
    assert.equal(M.addTip(entry, { text: 'X', correct: false, clues: 8, at: 0 }), entry, 'po vyřešení se nic nepřidá');
    let failed = M.newEntry({});
    for (const text of ['A', 'B', 'C']) failed = M.addTip(failed, { text, correct: false, clues: 2, at: 1 });
    assert.deepEqual([M.statusOf(failed), failed.points, M.tipsLeft(failed)], ['failed', 0, 0]);
    assert.equal(M.addTip(failed, { text: 'D', correct: true, clues: 8, at: 2 }), failed, 'po třech tipech konec');
});

test('uložený stav: poškozená data, tipy za vyřešeným se zahodí, jen 40 dní a dvě otázky', () => {
    assert.deepEqual(M.parseState(null), { v: 1, days: {}, rounds: {} });
    const days = {};
    for (let i = 0; i < 50; i++) days[M.addDays('2026-09-01', i)] = { tips: [] };
    days['x'] = { tips: [] };
    days['2026-11-12'] = { name: 'M'.repeat(500), tips: [{ text: 'a', correct: false, clues: 99, at: 'x' }, { text: 'b', correct: true, clues: 3, at: 5 }, { text: 'c', correct: false, clues: 4, at: 6 }], synced: 9, xp: 1e9, dismissed: 'ano', seen: 50 };
    const rounds = { '2026-11-10': { question: { accepted: ['a'] } }, '2026-11-11': { question: { accepted: ['b'] } }, '2026-11-12': { question: { accepted: ['c'] } }, '2026-11-13': { question: {} } };
    const state = M.parseState({ days, rounds });
    assert.equal(Object.keys(state.days).length, 40);
    assert.ok(!state.days.x);
    const entry = state.days['2026-11-12'];
    assert.equal(entry.tips.length, 2, 'tip po správném se zahodí');
    assert.deepEqual([entry.tips[0].clues, entry.tips[0].at, entry.solved, entry.points, entry.synced, entry.xp, entry.dismissed, entry.seen, entry.name.length], [8, 0, true, 7, 2, 1000, true, 8, 120]);
    assert.deepEqual(Object.keys(state.rounds), ['2026-11-11', '2026-11-12'], 'jen poslední dva dny s platnou otázkou');
});

test('sdílení: text a obrázek bez odpovědi (🔍 nápovědy, ❌ špatný tip, ✅ správný)', () => {
    let entry = M.newEntry({ name: 'Matterhorn' });
    entry = M.addTip(entry, { text: 'Eiger', correct: false, clues: 2, at: 1 });
    entry = M.addTip(entry, { text: 'Matterhorn', correct: true, clues: 3, at: 2 });
    assert.equal(M.shareGrid(entry), '🔍🔍❌✅');
    const text = M.shareText({ appName: 'Mudrlant', day: '2026-11-12', entry, url: 'https://mudrlant.cz/' });
    assert.equal(text, 'Mudrlant · Tajemná otázka 12. 11. · 🔍🔍❌✅ · 3. nápověda · 7 bodů · https://mudrlant.cz/');
    let failed = M.newEntry({ name: 'Matterhorn' });
    for (const tip of ['Eiger', 'Ortler', 'Monte Rosa']) failed = M.addTip(failed, { text: tip, correct: false, clues: 8, at: 1 });
    const failedText = M.shareText({ day: '2026-11-12', entry: failed });
    assert.equal(failedText, 'Mudrlant · Tajemná otázka 12. 11. · 🔍🔍🔍🔍🔍🔍🔍❌❌❌ · tentokrát nevyřešeno');
    for (const sample of [text, failedText, JSON.stringify(M.cardInput({ day: '2026-11-12', entry, robe: 'vinova', url: 'x', appName: 'Mudrlant' })), JSON.stringify(M.cardInput({ day: '2026-11-12', entry: failed }))]) {
        assert.ok(!/Matterhorn|Eiger|Ortler|Monte/.test(sample), `bez odpovědi i bez tipů: ${sample}`);
    }
    const card = M.cardInput({ day: '2026-11-12', entry, robe: 'modra', url: 'u', appName: 'Mudrlant' });
    assert.deepEqual([card.headline, card.detail, card.grid, card.pose], ['Vyřešeno!', '3. nápověda · 7 bodů', [false, true], 'radost']);
});

test('text řádku na záložce Dnes: nápověda a další čas, vyřešeno, nevyšlo, včerejší odpověď; obrazovka bez inline stylů', () => {
    const now = iso('2026-11-12T12:00:00Z');
    const base = { kind: 'today', shown: M.cluesAt(now), next: M.nextClue(now) };
    assert.equal(M.homeText({ ...base, status: 'new', entry: null }), 'Nápověda 5/8 · další v 15:00');
    assert.equal(M.homeText({ ...base, next: null, shown: 8, status: 'open', entry: M.addTip(M.newEntry({}), { text: 'x', correct: false, clues: 8, at: 1 }) }), 'Nápověda 8/8 · zbývají 2 tipy');
    let solved = M.addTip(M.newEntry({}), { text: 'x', correct: true, clues: 2, at: iso('2026-11-12T08:41:00Z') });
    assert.equal(M.homeText({ ...base, status: 'solved', entry: solved, solvedAt: '9:41' }), 'Vyřešeno v 9:41 s 2 nápovědami');
    solved = M.addTip(M.newEntry({}), { text: 'x', correct: true, clues: 1, at: 1 });
    assert.equal(M.homeText({ ...base, status: 'solved', entry: solved, solvedAt: '0:12' }), 'Vyřešeno v 0:12 s 1 nápovědou');
    assert.equal(M.homeText({ ...base, status: 'failed', entry: null }), 'Tentokrát ne · odpověď zítra');
    assert.equal(M.homeText({ kind: 'reveal', name: 'Matterhorn', stats: { players: 50, solved_pct: 34 } }), 'Odpověď: Matterhorn · uhodlo 34 %');
    assert.equal(M.homeText({ kind: 'reveal', name: 'Matterhorn', stats: null }), 'Odpověď: Matterhorn');
    const h = { photoFrame: (attrs) => `<div ${attrs}></div>`, visualFrame: (spec, id) => `<div id="${id}"></div>`, avatarHtml: () => '<span></span>', xpLine: () => '' };
    const clues = M.buildClues(roundData(), { topicTitle: 'Zeměpis' });
    const screen = M.screenHtml({ day: '2026-11-12', shown: 5, next: { n: 6, label: '15:00' }, clues, entry: M.newEntry({}), name: 'Matterhorn', canGuess: true, pointsNow: 6 }, h);
    assert.match(screen, /id="mystery-form"/);
    assert.match(screen, /3 tipy na celý den · teď za 6 bodů/);
    assert.equal((screen.match(/data-mystery-clue="\d"(?! data-locked)/g) || []).length, 5, 'pět odkrytých');
    assert.match(screen, /data-mystery-clue="6" data-locked[\s\S]*v 15:00/);
    assert.ok(!screen.includes('Matterhorn'), 'před vyřešením bez odpovědi');
    assert.doesNotMatch(M.screenHtml({ day: '2026-11-12', shown: 5, clues, entry: M.newEntry({}), name: 'Matterhorn', info: { topic: 'zemepis', id: 'Q1374' }, canGuess: true, pointsNow: 6 }, h), /data-mystery-info/, 'popis z Wikipedie až po vyřešení');
    // Po vyřešení (a u minulého dne) odpověď a popis z Wikipedie v okně položky (item-info), jako po odpovědi v běžné hře
    const solvedEntry = M.addTip(M.newEntry({ name: 'Matterhorn' }), { text: 'Matterhorn', correct: true, clues: 5, at: 1 });
    const solvedScreen = M.screenHtml({ day: '2026-11-12', shown: 5, clues, entry: solvedEntry, name: 'Matterhorn', info: { topic: 'zemepis', id: 'Q1374' }, finished: true, pointsNow: 6 }, h);
    assert.match(solvedScreen, /data-mystery-answer[^>]*>Matterhorn<\/p><button type="button" data-action="item-info" data-mystery-info data-topic="zemepis" data-id="Q1374"[^>]*>[\s\S]*Popis z Wikipedie/);
    assert.match(M.screenHtml({ day: '2026-11-11', past: true, shown: 8, clues, entry: M.newEntry({}), name: 'Matterhorn', info: { topic: 'zemepis', id: 'Q1374' }, finished: true }, h), /data-mystery-info/);
    assert.doesNotMatch(screen, /data-action="mystery-choice"/, 'bez možností');
    const last = M.screenHtml({ day: '2026-11-12', shown: 8, next: null, clues, entry: M.newEntry({}), canGuess: true, pointsNow: 3 }, h);
    assert.equal((last.match(/data-action="mystery-choice"/g) || []).length, 0, 'ani v poslední nápovědě možnosti nejsou');
    assert.match(last, /data-mystery-photo="sharp"/);
    const stats = M.statsHtml({ stats: { players: 50, solved: 17, solved_pct: 34, fastest: '0:12', avg_clues: 3 }, friends: { friends: 2, rank: 2, rows: [{ id: 'a', rank: 1, display_name: 'Eva', solved: true, points: 10, clues: 1 }, { id: 'b', rank: 2, display_name: 'Já', me: true, solved: true, points: 7, clues: 4 }, { id: 'c', rank: 3, display_name: 'Petr', solved: false }] } }, h);
    assert.match(stats, /Uhodlo 34 % hráčů, nejrychlejší v 0:12, průměrně s 3 nápovědami/);
    assert.match(stats, /Mezi přáteli 2\. z 3/);
    assert.match(M.statsHtml({ stats: { players: 4, solved: 3, solved_pct: 75, fastest: '1:05', avg_clues: 3.4 } }, h), /průměrně s 3,4 nápovědami/);
    assert.match(M.statsHtml({ guest: true, canLogin: true }, h), /data-action="mystery-login"/);
    for (const html of [screen, last, stats]) assert.doesNotMatch(html, /style=|on[a-z]+=/i, 'CSP: bez inline stylů a skriptů');
});

test('napojení: modul v index.html, service workeru, nasazení a Tailwindu; schéma 20, odznaky Detektiv, tip a karta na úvodu', () => {
    const index = read('index.html');
    assert.match(index, /<script src="mystery\.js" defer><\/script>/);
    assert.ok(index.indexOf('mystery.js') < index.indexOf('app.js') && index.indexOf('quiz-core.js') < index.indexOf('mystery.js'));
    assert.match(read('sw.js'), /'mystery\.js'/);
    assert.match(read('.github/workflows/pages.yml'), /\bmystery\.js\b/);
    assert.match(read('tailwind.config.js'), /'\.\/mystery\.js'/);
    const sql = read('supabase/schema.sql');
    assert.match(sql, /create table if not exists public\.mystery_results/);
    assert.match(sql, /grant execute on function public\.mystery_state\(\), public\.mystery_guess\(date, integer, boolean, integer\), public\.mystery_stats\(date\), public\.mystery_friends\(date\),\s+public\.mystery_board\(date, integer\) to authenticated/);
    assert.match(sql, /array\[0, 7, 9, 11, 13, 15, 17, 20\]/, 'stejné hodiny nápověd jako mystery.js');
    assert.ok(Number(/language sql immutable as \$\$ select (\d+) \$\$/.exec(sql)[1]) >= 20 && /language sql immutable as \$\$ select (\d+) \$\$/.exec(sql)[1] === /const REQUIRED_SCHEMA = (\d+);/.exec(read('app.js'))[1], 'schéma aspoň 20 a stejná verze v app.js');
    assert.deepEqual(core.BADGE_GROUPS.find(group => group.id === 'detektiv').badges.map(badge => [badge.id, badge.goal]), [['detektiv', 1], ['detektiv-7', 7], ['detektiv-30', 30], ['detektiv-100', 100], ['detektiv-365', 365]]);
    assert.equal(core.EMPTY_COUNTERS.mysterySolved, 0);
    const Tips = require('../tips.js');
    assert.equal(Tips.BY_ID.get('tajemna').action.kind, 'mystery');
    // Řádek v Hlavních hrách na záložce Dnes (dnes-ui.js; za Kvízem dne a víkendem, před Bossem týdne); včerejší odpověď je zvlášť
    // mezi čekajícími odměnami (čip Záhada)
    assert.match(read('app.js'), /const DNES_SOUTEZ = \[\(\) => quizHomeCard\(\), (?:\(\) => [^\]]*?weekend[^\]]*?, )*\(\) => mysteryHomeCard\(\), \(\) => bossHomeTile\(\)(?:, \(\) => \(midnightCtl \? midnightCtl\.homeTile\(\) : ''\))?\];/);
    assert.match(read('app.js'), /const reveal = Mystery \? mysteryRevealView\(\) : null;/);
    assert.match(read('app.js'), /id: 'mystery-reveal'[\s\S]{0,400}Mystery\.homeText\(reveal\)/, 'řádek Včerejší záhada na záložce Dnes');
    assert.match(read('docs/SUPABASE.md'), /## Tajemná otázka dne \(schéma 19\)/);
});

test('nápovědy se řadí podle toho, jak moc prozrazují: popis s letopočty a jmény až po slepé mapě, obecná věta dřív', () => {
    const berlin = '[***] byla střežená betonová bariéra, která v letech 1961–1989 obklopovala Západní [***] a oddělovala jej od Východního [***] a Německé demokratické republiky.';
    assert.ok(M.textScore(berlin) > 0.9, 'věta s letopočty, vlastními jmény a třemi zakrytými výskyty prozrazuje hodně');
    assert.ok(M.textScore('Je to zřícenina hradu na skalnatém ostrohu nad řekou.') < 0.4, 'obecná věta prozrazuje málo');
    const data = { typeLabel: 'stavba', name: 'Berlínská zeď', questionText: `${berlin} Při pokusu o její překonání zemřelo nejméně 140 lidí.`,
        leadFacts: [{ label: 'Délka', value: '155 km' }], hints: [{ kind: 'facts', facts: [{ label: 'Výška', value: '4 m' }] }, { kind: 'visual', spec: { type: 'map' }, label: 'slepá mapa', icon: 'map' }], photoUrl: null };
    const clues = M.buildClues(data, { topicTitle: 'Zeměpis' });
    const at = (match) => clues.findIndex(clue => clue.parts.some(match));
    const map = at(part => part.type === 'visual');
    const revealing = at(part => part.type === 'text' && part.text.startsWith('[***] byla'));
    assert.ok(map > 0 && revealing > map, `prozrazující popis (${revealing + 1}.) až po slepé mapě (${map + 1}.)`);
    assert.equal(clues.find(clue => clue.parts.some(part => part.type === 'text')).title, 'Z popisu', 'první zobrazená věta je Z popisu');
    assert.equal(clues.length, 8);
});

test('přísné zakrytí textových nápověd: státy, národnosti, vlastní jména a letopočty zmizí, začátek věty zůstane; úryvek neopakuje popis', () => {
    const masked = M.strongMask('[***] byla střežená betonová bariéra, která v letech 1961–1989 obklopovala Západní [***] a oddělovala jej od Východního [***] a Německé demokratické republiky.');
    assert.equal(masked, '[***] byla střežená betonová bariéra, která v letech ****–**** obklopovala [***] a oddělovala jej od [***] a [***] demokratické republiky.');
    assert.equal(M.strongMask('Stala se symbolem studené války, rozdělení [***], Německa a Evropy. Součástí byly strážní věže.'), 'Stala se symbolem studené války, rozdělení [***], [***] a [***]. Součástí byly strážní věže.');
    assert.equal(M.strongMask('Leží na břehu řeky, místní mu říkají „Stará“ a německé turisty láká.'), 'Leží na břehu řeky, místní mu říkají „[***]“ a [***] turisty láká.');
    const data = { typeLabel: 'stavba', name: 'Berlínská zeď', questionText: 'Stala se symbolem studené války, rozdělení [***], Německa a Evropy. Byla dlouhá a střežená.',
        leadFacts: [], hints: [{ kind: 'excerpt', text: 'Stala se symbolem studené války, rozdělení [***], Německa a Evropy. Součástí byly strážní věže rozmístěné podél zdí.' }], photoUrl: null };
    const texts = M.buildClues(data).flatMap(clue => clue.parts.filter(part => part.type === 'text').map(part => part.text));
    assert.equal(texts.filter(text => text.includes('symbolem studené války')).length, 1, 'věta z popisu se v úryvku neopakuje');
    assert.ok(texts.every(text => !/Německ|německ/.test(text)));
});

test('přísné zakrytí: národnost i v množném čísle (Řečtí, Čeští, Nizozemští), obecná slova zůstanou', () => {
    assert.equal(M.strongMask('Je to jeden z bohů, které uctívali staří Řekové. Řečtí bohové sídlili na hoře.'), 'Je to jeden z bohů, které uctívali staří [***]. [***] bohové sídlili na hoře.');
    assert.equal(M.strongMask('Čeští panovníci a nizozemští malíři.'), '[***] panovníci a [***] malíři.');
    assert.equal(M.strongMask('Olympští bohové a vodní mlýny.'), 'Olympští bohové a vodní mlýny.');
});

// --- Krátké nápovědy: vzdálenost a směr od Prahy, ano/ne, doba, indicie, související jméno ---
const COUNTRIES = JSON.parse(read('data/countries.json')).countries;
const contexts = new Map();
// Kontext tématu jako v app.js (loadTopic) a otázka „Co je to?“ jako createRoundData s options.plain. Přezdívky z celého tématu
// (příjmení umělců a herců) se v Node počítají sekundy, v testu stačí přezdívky z dat položky (al)
const contextOf = (id) => {
    if (!contexts.has(id)) {
        core.setCountries(COUNTRIES);
        const topic = { ...require(`../topics/${id}.js`), nameAliases: (item) => [...(item.al || [])] };
        const data = JSON.parse(read(`data/${id}.json`));
        contexts.set(id, { topic, items: data.items, collections: data.collections || [], countries: COUNTRIES, byId: new Map(data.items.map(item => [item.q, item])) });
    }
    return contexts.get(id);
};
// withChoices = nesprávné možnosti jako ve hře (pomalé: podobnost se všemi položkami), jinak jen správná
const questionOf = (item, ctx, withChoices = false) => ({ type: 'name', title: ctx.topic.words.question, showName: false, answerLabel: item.n,
    accepted: core.nameAnswers(item, ctx.topic.nameAliases ? ctx.topic.nameAliases(item, ctx) : []),
    choices: withChoices ? core.buildItemChoices(item, ctx.items, core.createSeededRandom(`test-${item.q}`), other => (ctx.topic.similarity ? ctx.topic.similarity(item, other, ctx) : 0), core.cultureLandsFor(ctx.topic, ctx))
        : [{ label: item.n, correct: true, id: item.q }] });
const riddleFor = (topicId, name, { year = 2026, withChoices = false } = {}) => {
    const ctx = contextOf(topicId);
    const item = ctx.items.find(entry => entry.n === name);
    assert.ok(item, `${topicId}: ${name}`);
    const category = ctx.topic.categories.find(entry => entry.key === item.c) || {};
    return { item, ctx, riddle: M.riddleOf(item, { ctx, question: questionOf(item, ctx, withChoices), typeLabel: item.ty || category.one, facts: ctx.topic.facts(item, ctx, 'result'), year }) };
};
const fold = (text) => String(text).toLocaleLowerCase('cs').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Čísla mají nezlomitelnou mezeru („9 100 km“ se nezalomí); v testu obyčejná
const sp = (text) => String(text).replace(/\u00a0/g, ' ');

test('vzdálenost a směr od Prahy: haversine, zaokrouhlení podle velikosti, osm směrů jako na mapě; řeka, Česko a Praha v názvu bez ní', () => {
    assert.ok(Math.abs(M.haversineKm(M.PRAGUE, { lat: 52.52, lon: 13.405 }) - 280) < 5, 'Praha–Berlín asi 280 km');
    assert.deepEqual([4, 37, 95, 98, 280, 327, 975, 1040, 7342].map(M.roundKm), [0, 40, 100, 100, 300, 350, 1000, 1000, 7300], 'do 100 km na 10, do 1 000 na 50, dál na 100');
    const at = (lat, lon) => { const compass = M.compassOf({ lat, lon }); return compass && { ...compass, text: sp(compass.text) }; };
    assert.equal(at(52.52, 13.405).text, 'Asi 300 km na sever od Prahy');
    assert.equal(at(48.2082, 16.3738).text, 'Asi 250 km na jihovýchod od Prahy', 'Vídeň');
    assert.equal(at(49.1951, 16.6068).text, 'Asi 200 km na jihovýchod od Prahy', 'Brno');
    assert.equal(at(49.9394, 14.1883).text, 'Asi 20 km na jihozápad od Prahy', 'Karlštejn');
    assert.equal(at(41.9028, 12.4964).text, 'Asi 900 km na jih od Prahy', 'Řím');
    // Směr jako na mapě (loxodroma), ne po nejkratší cestě přes sever: Tokio na východ, New York na západ
    assert.equal(at(35.6762, 139.6503).text, 'Asi 9 100 km na východ od Prahy');
    assert.equal(at(40.7128, -74.006).text, 'Asi 6 600 km na západ od Prahy');
    assert.equal(at(-33.8688, 151.2093).dir, 'na jihovýchod', 'Sydney');
    assert.equal(at(21.3069, -157.8583).dir, 'na západ', 'Honolulu: kratší cestou, přes Atlantik');
    assert.equal(at(-33.9249, 18.4241).dir, 'na jih', 'Kapské Město');
    // Všech osm směrů po 45°
    const dirs = [[51, 14.42], [50.7, 15.4], [50.09, 16], [49.5, 15.3], [49, 14.42], [49.5, 13.5], [50.09, 12.8], [50.7, 13.4]].map(([lat, lon]) => at(lat, lon));
    assert.deepEqual(dirs.map(entry => entry.dir), ['na sever', 'na severovýchod', 'na východ', 'na jihovýchod', 'na jih', 'na jihozápad', 'na západ', 'na severozápad']);
    assert.deepEqual(dirs.map(entry => entry.deg), [0, 45, 90, 135, 180, 225, 270, 315]);
    assert.deepEqual(at(50.0875, 14.4213), { km: 0, deg: 0, dir: '', text: 'Méně než 10 km od středu Prahy' }, 'v Praze bez směru');
    for (const bad of [null, {}, { lat: 'x', lon: 1 }, { lat: 91, lon: 0 }, { lat: 10, lon: 200 }]) assert.equal(M.compassOf(bad), null);
    // Kdy ne: řeka (jeden bod dlouhého toku), Česko samo, odpověď s Prahou v názvu („od Prahy“ by ji prozradilo)
    const round = (over) => ({ topic: 'zemepis', category: 'hora', name: 'Sněžka', isCzech: true, coords: { lat: 50.736, lon: 15.74 }, ...over });
    assert.equal(sp(M.compassFor(round()).text), 'Asi 100 km na severovýchod od Prahy');
    assert.equal(M.compassFor(round({ category: 'reka', name: 'Vltava' })), null);
    assert.equal(M.compassFor(round({ category: 'stat', name: 'Česko' })), null);
    for (const name of ['Praha', 'Pražský hrad', 'Praha 5', 'Pražské jaro']) assert.equal(M.compassFor(round({ name, coords: { lat: 50.09, lon: 14.4 } })), null, name);
    assert.equal(M.compassFor(round({ coords: null })), null, 'starší otázka bez souřadnic');
});

test('doba: desetiletí od 1800, polovina století od 1000, století, tisíciletí př. n. l.; rozpětí působení a války', () => {
    const years = [[1961, '60. léta 20. století'], [1883, '80. léta 19. století'], [2015, '10. léta 21. století'], [1905, 'začátek 20. století'], [2005, 'začátek 21. století'],
        [1900, 'přelom 19. a 20. století'], [1800, 'přelom 18. a 19. století'], [1600, 'přelom 16. a 17. století'], [1550, '1. polovina 16. století'], [1551, '2. polovina 16. století'],
        [1348, '1. polovina 14. století'], [800, '8. století'], [100, '1. století'], [82, '1. století'], [-781, '8. století př. n. l.'], [-1000, '1. tisíciletí př. n. l.'], [-2560, '3. tisíciletí př. n. l.']];
    for (const [year, text] of years) assert.equal(M.eraOfYear(year), text, String(year));
    assert.equal(M.eraOfYear(0), '');
    assert.equal(M.eraOfYear(-20000), '', 'pravěk bez doby');
    const spans = [[[1939, 1945], '30. a 40. léta 20. století'], [[1960, 1969], '60. léta 20. století'], [[1903, 1924], '1. polovina 20. století'], [[2009, 2017], '1. polovina 21. století'],
        [[1346, 1378], '14. století'], [[1880, 1911], '19.–20. století'], [[-246, -220], '3. století př. n. l.'], [[-258, -150], '3.–2. století př. n. l.'], [[-27, 395], '1. století př. n. l. – 4. století n. l.']];
    for (const [[from, to], text] of spans) assert.equal(M.eraOfSpan(from, to), text, `${from}–${to}`);
    // Osobnost: od úřadu (vlády, kariéry), jinak od dvaceti let; do konce, smrti, nebo dodnes; dlouhé působení jen nakouknuté do dalšího století
    const era = (f, topic = 'hudba', c = 'skladatele') => M.eraOf({ c, f }, topic, 2026);
    assert.deepEqual(era({ born: 1813, died: 1901 }), { label: 'Doba působení', value: '19. století' }, 'Verdi 1833–1901 je 19. století');
    assert.deepEqual(era({ born: 1841, died: 1904 }), { label: 'Doba působení', value: '19.–20. století' }, 'Dvořák');
    assert.deepEqual(era({ born: 1984 }, 'film', 'herci'), { label: 'Doba působení', value: '1. polovina 21. století' }, 'žijící: dodnes');
    assert.deepEqual(era({ born: 1316, died: 1378, from: 1346, to: 1378 }, 'historie', 'panovnik'), { label: 'Doba vlády', value: '14. století' });
    assert.deepEqual(M.eraOf({ c: 'stavby', f: { y: 1961 } }, 'architektura', 2026), { label: 'Doba vzniku', value: '60. léta 20. století' });
    assert.deepEqual(M.eraOf({ c: 'bitva', f: { year: 1618, end: 1648 } }, 'historie', 2026), { label: 'Doba', value: '1. polovina 17. století' });
    assert.deepEqual(M.eraOf({ c: 'prvky', f: { year: 1868 } }, 'chemie', 2026), { label: 'Doba objevu', value: '60. léta 19. století' });
    assert.deepEqual(M.eraOf({ c: 'mise', f: { year: 1969 } }, 'fyzika', 2026), { label: 'Doba', value: '60. léta 20. století' }, 'mise je událost');
    // Kde rok neznamená vznik (hora, park), nebo téma doby nemá, doba není
    assert.equal(M.eraOf({ c: 'hora', f: { year: 1865 } }, 'zemepis', 2026), null);
    assert.equal(M.eraOf({ c: 'obdobi', f: { from: -541, to: -252 } }, 'geologie', 2026), null);
    assert.equal(M.eraOf({ c: 'stavby', f: { y: 2030 } }, 'architektura', 2026), null, 'budoucí rok ne');
});

test('ano/ne: jen jisté výroky z dat (kontinent, polokoule, žije, stáří, velikost, ocenění, vlastnosti), nanejvýš tři', () => {
    const yes = (item, more = {}) => M.yesNoOf({ g: [], f: {}, ...item }, { topicId: 'zemepis', year: 2026, ...more });
    const q = (list) => list.map(entry => sp(`${entry.q} ${entry.a ? 'Ano' : 'Ne'}`));
    // Kontinent jen daleko od Prahy, na pomezí Evropy a Asie vůbec; polokoule jen mimo Evropu a jen když je celé místo na jedné straně rovníku
    assert.deepEqual(q(yes({ c: 'mesto', co: ['Q142'] }, { coords: { lat: 48.86, lon: 2.35 }, continent: 'EU' })), ['Je to v Evropě? Ano']);
    assert.deepEqual(q(yes({ c: 'mesto', co: ['Q183'] }, { coords: { lat: 52.52, lon: 13.4 }, continent: 'EU' })), [], 'Berlín: Evropa je jasná ze vzdálenosti');
    assert.deepEqual(q(yes({ c: 'mesto', co: ['Q43'] }, { coords: { lat: 39.93, lon: 32.86 }, continent: 'AS' })), ['Je to na jižní polokouli? Ne'], 'Turecko: na pomezí se na Evropu neptá');
    assert.deepEqual(q(yes({ c: 'mesto', co: ['Q408'] }, { coords: { lat: -33.87, lon: 151.21 }, continent: 'OC' })), ['Je to v Evropě? Ne', 'Je to na jižní polokouli? Ano']);
    assert.deepEqual(q(yes({ c: 'stat', co: ['Q155'], f: { area: 8515767 } }, { coords: { lat: -10, lon: -53 }, continent: 'SA' })), ['Je to v Evropě? Ne', 'Je větší než Česko? Ano'], 'Brazílie přes rovník: na polokouli se neptá');
    assert.deepEqual(q(yes({ c: 'reka', co: ['Q79'], f: { len: 6650 } }, { coords: { lat: 31.5, lon: 30.4 }, continent: 'AF' })), ['Je to v Evropě? Ne', 'Je delší než 5 000 km? Ano'], 'řeka bez polokoule');
    // Osobnost: „Žije ještě? Ne“ jen se smrtí v datech nebo narozením před víc než 110 lety; žijící bez výroku (smrt může v datech chybět)
    assert.deepEqual(q(yes({ c: 'herci', f: { born: 1889, died: 1977 } }, { topicId: 'film' })), ['Žije ještě? Ne']);
    assert.deepEqual(q(yes({ c: 'herci', f: { born: 1890 } }, { topicId: 'film' })), ['Žije ještě? Ne']);
    assert.deepEqual(q(yes({ c: 'herci', f: { born: 1984 } }, { topicId: 'film' })), []);
    // Od 20. 12. 2026: kdo by dnes nemohl žít, má místo „Žije ještě?“ dobu (u faraona je jasné, že nežije); zemřelí v posledních
    // 110 letech a osobnosti z posledních 200 let s dobou těsně u hranice mají „Žije ještě?“ dál
    const day = '2026-12-20';
    assert.deepEqual(q(yes({ c: 'panovnik', f: { born: -1342, died: -1323 } }, { topicId: 'historie' })), ['Žije ještě? Ne'], 'dřívější dny beze změny');
    assert.deepEqual(q(yes({ c: 'panovnik', f: { born: -1342, died: -1323 } }, { topicId: 'historie', day })), ['Pochází z doby před víc než 3 000 lety? Ano'], 'Tutanchamon');
    assert.deepEqual(q(yes({ c: 'panovnik', f: { born: -68, died: -29 } }, { topicId: 'historie', day })), ['Pochází z doby před víc než 3 000 lety? Ne'], 'Kleopatra');
    assert.deepEqual(q(yes({ c: 'panovnik', f: { born: -2589 } }, { topicId: 'historie', day })), ['Pochází z doby před víc než 4 000 lety? Ano'], 'bez data smrti');
    assert.deepEqual(q(yes({ c: 'spisovatele', f: { born: 1809, died: 1849 } }, { topicId: 'literatura', day })), ['Pochází z doby před víc než 100 lety? Ano']);
    assert.deepEqual(q(yes({ c: 'herci', f: { born: 1889, died: 1977 } }, { topicId: 'film', day })), ['Žije ještě? Ne'], 'doba těsně u stovky');
    assert.deepEqual(q(yes({ c: 'herci', f: { born: 1940, died: 2020 } }, { topicId: 'film', day })), ['Žije ještě? Ne']);
    assert.deepEqual(q(yes({ c: 'herci', f: { born: 1984 } }, { topicId: 'film', day })), []);
    // Stáří: kulatá hranice nejblíž, ne těsně u hodnoty; událost a objev jinými slovy
    assert.deepEqual(q(yes({ c: 'stavby', f: { y: 1961 } }, { topicId: 'architektura' })), ['Je to starší než 50 let? Ano']);
    assert.deepEqual(q(yes({ c: 'stavby', f: { y: 1882 } }, { topicId: 'architektura' })), ['Je to starší než 200 let? Ne']);
    assert.deepEqual(q(yes({ c: 'stavby', f: { y: 1926 } }, { topicId: 'architektura' })), ['Je to starší než 50 let? Ano'], '100 let přesně: hranice 100 se nepoužije');
    assert.deepEqual(q(yes({ c: 'bitva', f: { year: 1620 } }, { topicId: 'historie' })), ['Stalo se to před víc než 500 lety? Ne']);
    assert.deepEqual(q(yes({ c: 'udalosti', f: { year: 1932, end: 1933 } }, { topicId: 'historie' })), [], 'těsně u stovky: nic');
    assert.deepEqual(q(yes({ c: 'prvky', f: { year: 1766, fam: 'nekovy' } }, { topicId: 'chemie' })), ['Je objev starší než 200 let? Ano', 'Je to kov? Ne']);
    assert.deepEqual(q(yes({ c: 'vynalezy', f: { year: 1876 } }, { topicId: 'fyzika' })), ['Je vynález starší než 200 let? Ne'], '150 let: bližší je 200');
    // Velikost: výška hory, počet obyvatel, rozloha proti Česku (ne Česko samo, ne skoro stejná), délka řeky
    assert.deepEqual(q(yes({ c: 'hora', f: { elev: 4478 } })), ['Je vyšší než 5 000 m? Ne'], 'Matterhorn: nejbližší kulatá hranice');
    assert.deepEqual(q(yes({ c: 'mesto', f: { pop: 120000 } })), ['Má víc než 100 000 obyvatel? Ano']);
    assert.deepEqual(q(yes({ c: 'mesto', f: { pop: 1400000 } })), ['Má víc než milion obyvatel? Ano']);
    assert.deepEqual(q(yes({ c: 'stat', f: { pop: 1.4e9 } })), ['Má víc než miliardu obyvatel? Ano']);
    assert.deepEqual(q(yes({ c: 'stat', q: 'Q213', f: { area: 78871 } })), []);
    assert.deepEqual(q(yes({ c: 'jezero', f: { area: 82350 } })), [], 'Hořejší jezero je skoro jako Česko');
    assert.deepEqual(q(yes({ c: 'stavba', f: { h: 46 } })), ['Je vyšší než 50 m? Ne']);
    // Ocenění a vlastnosti, které data uvádějí přesně
    assert.deepEqual(q(yes({ c: 'savci', f: { iucn: 'EN', mass: 180 }, g: ['nase-priroda'] }, { topicId: 'biologie' })), ['Je to ohrožený druh? Ano', 'Může vážit víc než 100 kg? Ano', 'Vyskytuje se v naší přírodě? Ano']);
    assert.deepEqual(q(yes({ c: 'savci', f: { iucn: 'NT' } }, { topicId: 'biologie' })), [], 'téměř ohrožený: ani ano, ani ne');
    assert.deepEqual(q(yes({ c: 'ptaci', f: { mass: 0.016 } }, { topicId: 'biologie' })), ['Může vážit víc než 10 g? Ano']);
    assert.deepEqual(q(yes({ c: 'prvky', f: { fam: 'vzacne-plyny' } }, { topicId: 'chemie' })), ['Je to kov? Ne', 'Je za pokojové teploty plyn? Ano']);
    assert.deepEqual(q(yes({ c: 'prvky', f: { fam: 'prechodne-kovy', melt: 1538 } }, { topicId: 'chemie' })), ['Je to kov? Ano', 'Je za pokojové teploty plyn? Ne']);
    assert.deepEqual(q(yes({ c: 'kameny', f: { h: [8, 8] } }, { topicId: 'geologie' })), ['Dá se poškrábat nehtem? Ne', 'Je tvrdší než sklo? Ano']);
    assert.deepEqual(q(yes({ c: 'nerosty', f: { h: [1, 1] } }, { topicId: 'geologie' })), ['Dá se poškrábat nehtem? Ano', 'Je tvrdší než sklo? Ne']);
    assert.deepEqual(q(yes({ c: 'nerosty', f: { h: [2.5, 3] } }, { topicId: 'geologie' })), ['Je tvrdší než sklo? Ne'], 'nehet 2,5: hraniční tvrdost bez výroku');
    assert.deepEqual(q(yes({ c: 'sportovci', f: { born: 1986, gold: 8 } }, { topicId: 'sport' })), ['Má olympijské zlato? Ano']);
    assert.deepEqual(q(yes({ c: 'spisovatele', f: { born: 1883, died: 1924, nobel: 1 } }, { topicId: 'literatura' })), ['Žije ještě? Ne', 'Má Nobelovu cenu? Ano']);
    assert.deepEqual(q(yes({ c: 'mesto', g: ['hlavni-mesta'] })), ['Je to hlavní město státu? Ano']);
    assert.deepEqual(q(yes({ c: 'mesto', g: ['hlavni-mesta'] }, { typeLabel: 'hlavní město' })), [], 'druh už to říká');
    // Nanejvýš tři, střídavě kde, kdy a co
    const many = yes({ c: 'mesto', co: ['Q408'], f: { year: 1788, pop: 5e6 }, g: ['unesco'] }, { coords: { lat: -33.87, lon: 151.21 }, continent: 'OC' });
    assert.deepEqual(q(many), ['Je to v Evropě? Ne', 'Je to starší než 200 let? Ano', 'Má víc než 10 milionů obyvatel? Ne'], '5 milionů: bližší je 10 milionů');
});

test('ano/ne na skutečných datech: výroky odpovídají datům (kontinent, polokoule, smrt, rok vzniku)', () => {
    for (const topicId of ['zemepis', 'architektura', 'historie', 'literatura', 'biologie']) {
        const ctx = contextOf(topicId);
        for (const item of M.candidatesOf(ctx.items, '2026-11-13').filter((entry, i) => i % 5 === 0)) {
            const coords = ctx.topic.coords ? ctx.topic.coords(item, ctx) : null;
            const continent = (item.co || []).length ? core.getContinent(item, COUNTRIES) : '';
            const list = M.yesNoOf(item, { topicId, coords: coords && Number.isFinite(coords.lat) ? coords : null, continent, year: 2026 });
            assert.ok(list.length <= 3, item.n);
            const f = item.f || {};
            for (const entry of list) {
                if (entry.q === 'Je to v Evropě?') assert.equal(entry.a, continent === 'EU', item.n);
                if (entry.q === 'Je to na jižní polokouli?') assert.equal(entry.a, coords.lat < 0, item.n);
                if (entry.q === 'Žije ještě?') assert.ok(!entry.a && (f.died !== undefined || f.born < 1916), item.n);
                const age = /(\d[\d\u00a0]*) let(?:y)?\?/.exec(entry.q);
                if (age) {
                    const limit = Number(age[1].replace(/\u00a0/g, ''));
                    const made = f.year ?? f.y ?? f.from ?? f.opened;
                    assert.equal(entry.a, 2026 - made > limit, `${item.n}: ${entry.q} (${made})`);
                }
            }
        }
    }
});

test('indicie a související jméno ze skutečných dat: krátká, bez odpovědi, státu a národnosti, bez opakování druhu', () => {
    const { riddle: zeus } = riddleFor('mytologie', 'Zeus');
    assert.deepEqual(zeus.keywords, ['blesk', 'mytický býk', 'Olympští bohové']);
    assert.deepEqual(zeus.related, { name: 'Kronos a Rheia', strong: false });
    const { riddle: poe } = riddleFor('literatura', 'Edgar Allan Poe');
    assert.deepEqual(poe.keywords, ['romantismus', 'detektivka', 'angličtina'].filter(word => poe.keywords.includes(word)));
    assert.ok(poe.keywords.length >= 2);
    assert.deepEqual(poe.related, { name: 'Havran', strong: true }, 'slavné dílo je silné');
    assert.deepEqual(poe.yesno, [{ q: 'Žije ještě?', a: false }]);
    assert.deepEqual(poe.era, { label: 'Doba působení', value: '1. polovina 19. století' });
    const { riddle: tiger } = riddleFor('biologie', 'Tygr', { withChoices: true });
    assert.deepEqual(tiger.keywords, ['šelmy', 'kočkovití'], 'jméno nesprávné možnosti (Kočka bažinná) indicii nevadí – možnosti se neukazují');
    const { riddle: gaudi } = riddleFor('architektura', 'Sagrada Família');
    assert.deepEqual(gaudi.related, { name: 'Antoni Gaudí', strong: false });
    assert.ok(gaudi.yesno.some(entry => entry.q === 'Je na seznamu UNESCO?' && entry.a));
    const { riddle: vietnam } = riddleFor('zemepis', 'Vietnam');
    assert.deepEqual(vietnam.related, { name: 'Hanoj', strong: true }, 'hlavní město');
    const { riddle: football } = riddleFor('sport', 'Fotbal');
    assert.deepEqual(football.keywords, ['kopačky', 'Míčové hry', 'branka']);
    // Kandidáti několika témat: nic z odpovědi, žádný stát, kontinent ani národnost, indicie aspoň dvě a nanejvýš tři
    const countryNames = Object.values(COUNTRIES).map(country => fold(country.name));
    for (const topicId of ['zemepis', 'historie', 'hudba', 'film', 'umeni', 'sport', 'mytologie']) {
        const ctx = contextOf(topicId);
        for (const item of M.candidatesOf(ctx.items, '2026-11-13').filter((entry, i) => i % 9 === 0)) {
            const { riddle } = riddleFor(topicId, item.n);
            assert.ok(riddle && Array.isArray(riddle.yesno) && Array.isArray(riddle.keywords), item.n);
            assert.ok(riddle.keywords.length === 0 || (riddle.keywords.length >= 2 && riddle.keywords.length <= 3), item.n);
            const stems = fold(item.n).split(/[^\p{L}]+/u).filter(word => word.length >= 5).map(word => word.slice(0, 5));
            for (const text of [...riddle.keywords, ...(riddle.related ? [riddle.related.name] : [])]) {
                const words = fold(text).split(/[^\p{L}]+/u);
                assert.ok(!words.some(word => word.length >= 5 && stems.includes(word.slice(0, 5))), `${item.n}: „${text}“ prozrazuje odpověď`);
                assert.ok(!countryNames.some(name => ` ${words.join(' ')} `.includes(` ${name} `)), `${item.n}: „${text}“ je stát`);
                assert.ok(!/(?<![\p{L}])(evrop|asi[ei]|afri|ameri)/u.test(fold(text)), `${item.n}: „${text}“ je kontinent`);
            }
            for (const word of riddle.keywords) {
                assert.equal(M.strongMask(word), word, `${item.n}: „${word}“ má národnost nebo vlastní jméno`);
                assert.ok(word.length <= 28 && !/\d/.test(word), word);
            }
        }
    }
    // Bez položky nebo jádra nic nespadne
    assert.equal(M.riddleOf(null, {}), null);
    assert.equal(M.answerGuard(null, null, {}, {})('cokoli'), true, 'bez jádra je podezřelé všechno');
});

// Otázka s krátkými nápovědami (jako createRoundData s options.plain)
const riddleRound = (over = {}) => roundData({
    topic: 'architektura', category: 'stavby', name: 'Karlův most', typeLabel: 'most', isCzech: true, coords: { lat: 50.0865, lon: 14.4114 },
    questionText: '[***] je kamenný most přes řeku. Stavba začala roku 1357 za vlády krále. Most zdobí třicet soch světců.',
    hints: [
        { key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' },
        { key: 'visual', kind: 'visual', spec: { type: 'map', lat: 50.0865, lon: 14.4114 }, label: 'slepá mapa', icon: 'map' },
        { key: 'facts', kind: 'facts', facts: [{ label: 'Sloh', value: 'Gotika' }, { label: 'Vznik', value: '1357' }, { label: 'Délka', value: '516 m' }, { label: 'Architekt', value: 'Petr Parléř' }, { label: 'Město', value: 'Praha' }] }
    ],
    riddle: { yesno: [{ q: 'Je to starší než 500 let?', a: true }], era: { label: 'Doba vzniku', value: '2. polovina 14. století' }, keywords: ['Gotika', 'Mosty a přehrady'], related: { name: 'Petr Parléř', strong: false } },
    ...over
});

test('pořadí: krátké nápovědy brzy, přesný fakt až po hrubé nápovědě, souvislost a text pozdě, fotky nakonec; nic dvakrát', () => {
    const clues = M.buildClues(riddleRound(), { topicTitle: 'Architektura' });
    assert.equal(clues.length, 8);
    assert.deepEqual(clues.map(clue => clue.hour), M.CLUE_HOURS);
    const at = (type) => clues.findIndex(clue => clue.parts.some(part => part.type === type));
    const atFact = (label) => clues.findIndex(clue => clue.parts.some(part => part.type === 'facts' && part.facts.some(fact => fact.label === label)));
    assert.equal(clues[0].title, 'Co hledáme');
    assert.deepEqual(clues[0].parts[1], { type: 'facts', facts: [{ label: 'Délka', value: '516 m' }] }, 'první nápověda: nejslabší fakt (ne rok, o kterém mluví doba, ani město)');
    for (const type of ['yesno', 'compass', 'era', 'keywords', 'related']) assert.ok(at(type) > 0 && at(type) < 6, `${type} ve středních nápovědách`);
    assert.ok(at('yesno') <= 2 && at('compass') <= 2, 'ano/ne a vzdálenost u místa v Česku brzy');
    assert.ok(atFact('Vznik') > at('era') && atFact('Vznik') > at('yesno'), 'rok až po době vzniku a stáří');
    assert.ok(at('related') >= at('keywords') && at('text') > at('keywords'), 'souvislost a text až po indiciích');
    for (const type of ['yesno', 'compass', 'era', 'keywords']) assert.ok(at(type) <= at('text'), `${type} před textem`);
    assert.ok(atFact('Město') === -1 || atFact('Město') > at('visual'), 'město až po mapě (nebo se nevejde)');
    assert.deepEqual(clues[6].parts, [{ type: 'photo', url: 'https://upload.wikimedia.org/foto.jpg', blur: true }]);
    assert.deepEqual(clues[7].parts, [{ type: 'photo', url: 'https://upload.wikimedia.org/foto.jpg', blur: false }]);
    // Indicie a související jméno se ve faktech neopakují; vzdálenost v Praze bez směru
    const factLabels = clues.flatMap(clue => clue.parts.filter(part => part.type === 'facts').flatMap(part => part.facts.map(fact => fact.label)));
    assert.ok(!factLabels.includes('Sloh') && !factLabels.includes('Architekt'), factLabels.join());
    assert.equal(clues[at('compass')].parts.find(part => part.type === 'compass').text, 'Méně než 10 km od středu Prahy');
    assert.ok(!JSON.stringify(clues).includes('Karlův'), 'odpověď nikde');
    // Přesný fakt nikdy ve stejné nápovědě jako hrubá nápověda o něm
    for (const clue of clues) assert.ok(!(clue.parts.some(part => part.type === 'era') && clue.parts.some(part => part.type === 'facts' && part.facts.some(fact => fact.label === 'Vznik'))), clue.title);
    // Kousků je víc než míst: nanejvýš dva v jedné nápovědě, spojené tituly s tečkou
    assert.ok(clues.slice(1, 6).every(clue => clue.parts.length <= 2), clues.map(clue => clue.parts.length).join());
    assert.ok(clues.some(clue => / · /.test(clue.title)));
    // Silné souvislosti (slavné dílo, hlavní město) přijdou až po textu
    const strong = M.buildClues(riddleRound({ riddle: { ...riddleRound().riddle, related: { name: 'Praha', strong: true } } }), { topicTitle: 'Architektura' });
    const strongAt = strong.findIndex(clue => clue.parts.some(part => part.type === 'related'));
    assert.ok(strongAt >= strong.findIndex(clue => clue.parts.some(part => part.type === 'text')), 'silná souvislost po první větě');
    assert.ok(strongAt <= 5);
    // Řazení podle síly: krátké nápovědy slabší než text, vzdálenost do světa uprostřed
    const score = (parts) => M.revealScore({ parts });
    assert.ok(score([{ type: 'yesno', items: [{ q: 'x', a: true }] }]) < score([{ type: 'text', text: 'Je to most přes řeku.' }]));
    assert.ok(score([{ type: 'compass', km: 20 }]) < score([{ type: 'compass', km: 6600 }]));
    assert.ok(score([{ type: 'compass', km: 6600 }]) < score([{ type: 'visual', spec: {} }]));
    assert.ok(score([{ type: 'era', value: 'x' }]) < score([{ type: 'keywords', words: ['a', 'b'] }]));
    assert.ok(score([{ type: 'related', strong: false }]) < score([{ type: 'related', strong: true }]));
});

test('starší uložená otázka bez krátkých nápověd i poškozená data: nic nespadne, zbytek jako dřív (vzdálenost ze souřadnic)', () => {
    const clues = M.buildClues(riddleRound({ riddle: undefined }), { topicTitle: 'Architektura' });
    assert.equal(clues.length, 8);
    const types = clues.flatMap(clue => clue.parts.map(part => part.type));
    assert.ok(types.includes('compass'), 'souřadnice měla otázka i dřív');
    assert.ok(!types.some(type => ['yesno', 'era', 'keywords', 'related'].includes(type)));
    for (const riddle of [null, 'x', 5, { yesno: 'x', era: 7, keywords: 'abc', related: [] }, { yesno: [{ q: 3, a: 'ano' }, null], keywords: [1, null], era: { label: '', value: 'x' } }]) {
        const broken = M.buildClues(riddleRound({ riddle }), { topicTitle: 'Architektura' });
        assert.equal(broken.length, 8);
        assert.ok(!broken.some(clue => clue.parts.some(part => ['yesno', 'era', 'keywords', 'related'].includes(part.type))), JSON.stringify(riddle));
    }
    // Jedna indicie nestačí; příliš dlouhý text z uložených dat se zkrátí
    assert.ok(!M.buildClues(riddleRound({ riddle: { keywords: ['Gotika'] } })).some(clue => clue.parts.some(part => part.type === 'keywords')));
    const long = M.buildClues(riddleRound({ riddle: { yesno: [{ q: 'x'.repeat(500), a: true }] } }));
    assert.ok(long.some(clue => clue.parts.some(part => part.type === 'yesno' && part.items[0].q.length === 80)));
});

// Průliv jako Tajemná otázka 21. 11. 2026 (kompas a státy byly v jedné nápovědě), s delším popisem z Wikipedie
const straitRound = (over = {}) => roundData({
    topic: 'zemepis', id: 'Q36124', name: 'Gibraltarský průliv', typeLabel: 'průliv', category: 'jezero', isCzech: false, coords: { lat: 35.974, lon: -5.516 },
    questionText: 'Mořská úžina mezi Evropou a Afrikou. Spojuje Atlantský oceán se Středozemním mořem. V nejužším místě je široká jen čtrnáct kilometrů.',
    leadFacts: [{ label: 'Státy', value: 'Španělsko, Spojené království, Maroko' }, { label: 'Délka', value: '59 km' }, { label: 'Největší hloubka', value: '1 000 m' }],
    hints: [
        { key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' },
        { key: 'visual', kind: 'visual', spec: { type: 'map', lat: 35.974, lon: -5.516 }, label: 'slepá mapa', icon: 'map' }
    ],
    riddle: { yesno: [{ q: 'Je to v Evropě?', a: true }], era: null, keywords: [], related: null },
    ...over
});

test('od PLACE_ORDER_FROM: nejdřív směr a vzdálenost od Prahy, státy až později a nikdy ve stejné nápovědě; dřívější dny beze změny', () => {
    assert.equal(M.PLACE_ORDER_FROM, '2026-11-28');
    const at = (clues, test) => clues.findIndex(clue => clue.parts.some(test));
    const compass = (part) => part.type === 'compass';
    const states = (part) => part.type === 'facts' && part.facts.some(fact => fact.label === 'Státy');
    const together = (clues) => clues.some(clue => clue.parts.some(compass) && clue.parts.some(states));
    // Dnešní a minulé dny (i volání bez dne – starší kód aplikace) zůstávají přesně jako dřív: tam byly spojené
    const legacy = M.buildClues(straitRound(), { topicTitle: 'Zeměpis' });
    assert.deepEqual(M.buildClues(straitRound(), { topicTitle: 'Zeměpis', day: '2026-11-27' }), legacy);
    assert.deepEqual(M.buildClues(straitRound(), { topicTitle: 'Zeměpis', day: '2026-11-21' }), legacy);
    assert.ok(together(legacy), 'dřív: kompas a státy v jedné nápovědě');
    for (const day of ['2026-11-28', '2027-03-01']) {
        const clues = M.buildClues(straitRound(), { topicTitle: 'Zeměpis', day });
        assert.equal(clues.length, 8);
        assert.ok(!together(clues), `${day}: kompas a státy zvlášť`);
        assert.ok(at(clues, states) > at(clues, compass), `${day}: státy až po kompasu`);
        assert.ok(at(clues, states) > 2, `${day}: státy ne ve 3. nápovědě`);
        // Od MAP_LATE_FROM je slepá mapa (přesnější než stát) až po státech
        if (day >= M.MAP_LATE_FROM) assert.ok(at(clues, states) < at(clues, part => part.type === 'visual'), `${day}: slepá mapa až po státech`);
        else assert.ok(at(clues, states) > at(clues, part => part.type === 'visual'), `${day}: státy až po slepé mapě`);
        assert.ok(at(clues, states) < 6, `${day}: státy pořád před fotkou`);
    }
    // Ani jiný fakt o poloze (pohoří, kontinent) se s kompasem nespojí; stát hory přijde po kompasu
    const mountain = M.buildClues(roundData({ coords: { lat: 45.976, lon: 7.658 } }), { topicTitle: 'Zeměpis', day: '2026-11-28' });
    const located = (part) => part.type === 'facts' && part.facts.some(fact => ['Stát', 'Pohoří', 'Kontinent'].includes(fact.label));
    assert.ok(!mountain.some(clue => clue.parts.some(compass) && clue.parts.some(located)), mountain.map(clue => clue.title).join(' / '));
    const mountainState = at(mountain, part => part.type === 'facts' && part.facts.some(fact => fact.label === 'Stát'));
    assert.ok(mountainState === -1 || mountainState > at(mountain, compass));
    // Fakt, který zúží odpověď (stát), nesmí být v první nápovědě ani u nového dne
    assert.ok(!mountain[0].parts.some(located));
});

test('vykreslení krátkých nápověd: ano/ne, růžice se šipkou, doba, indicie a souvislost bez inline stylů', () => {
    const h = { photoFrame: (attrs) => `<div ${attrs}></div>`, visualFrame: (spec, id) => `<div id="${id}"></div>`, avatarHtml: () => '<span></span>', xpLine: () => '' };
    const clues = M.buildClues(riddleRound({ coords: { lat: 50.736, lon: 15.74 } }), { topicTitle: 'Architektura' });
    const screen = M.screenHtml({ day: '2026-11-13', shown: 6, next: { n: 7, label: '17:00' }, clues, entry: M.newEntry({}), canGuess: true, pointsNow: 5 }, h);
    assert.match(screen, /data-mystery-yesno[\s\S]*Je to starší než 500 let\?[\s\S]*data-lucide="check"[\s\S]*Ano/);
    assert.match(sp(screen), /data-mystery-compass[\s\S]*<svg[\s\S]*transform="rotate\(45\)"[\s\S]*Asi 100 km[\s\S]*na severovýchod od Prahy/);
    assert.match(screen, /data-mystery-era[\s\S]*Doba vzniku[\s\S]*2\. polovina 14\. století/);
    assert.match(screen, /data-mystery-keywords[\s\S]*<li[^>]*>Gotika<\/li>[\s\S]*<li[^>]*>Mosty a přehrady<\/li>/);
    assert.match(screen, /data-mystery-related[\s\S]*Souvisí s:[\s\S]*Petr Parléř/);
    assert.doesNotMatch(screen, /style=|on[a-z]+=/i, 'CSP: bez inline stylů a skriptů');
    const prague = M.screenHtml({ day: '2026-11-13', shown: 8, next: null, clues: M.buildClues(riddleRound({ riddle: { yesno: [{ q: 'Je to v Evropě?', a: false }] }, coords: { lat: 50.09, lon: 14.42 } })), entry: M.newEntry({}), canGuess: true, pointsNow: 3 }, h);
    assert.match(prague, /data-lucide="x"[^>]*><\/i>Ne/);
    assert.match(prague, /Do 10 km[\s\S]*od středu Prahy/);
    assert.doesNotMatch(prague, /transform="rotate/, 'v Praze bez šipky');
    // Barvy růžice a odznaků jsou v sestaveném CSS (Tailwind je najde v mystery.js)
    const css = read('styles.css');
    for (const cls of ['fill-violet-50', 'stroke-violet-200', 'fill-violet-700', 'fill-gold-400', 'bg-emerald-100', 'text-emerald-800', 'bg-rose-100', 'text-rose-800']) assert.ok(css.includes(`.${cls}`), cls);
});

test('sdílení a pořadí: místo výzvy „rychleji“ čas uhodnutí; v pořadí přátel u každého, kdo uhodl, v kolik hodin', () => {
    const at = Date.UTC(2026, 10, 17, 13, 32);
    const entry = { solved: true, clues: 6, points: 5, at, tips: [{ correct: true, clues: 6, at }] };
    const card = M.cardInput({ day: '2026-11-17', entry, robe: 'vinova', url: 'x', appName: 'Mudrlant' });
    assert.equal(card.note, `Uhodnuto v ${M.formatClock(at)}`);
    assert.doesNotMatch(card.note, /rychleji/);
    assert.match(M.cardInput({ day: '2026-11-17', entry: { ...entry, clues: 2 }, robe: 'vinova' }).note, /^Uhodnuto v \d{1,2}:\d{2} · detektivní instinkt!$/);
    assert.equal(M.cardInput({ day: '2026-11-17', entry: { solved: false, clues: 8, points: 0, at: 0, tips: [] }, robe: 'vinova' }).note, 'Zvládneš to ty?');
    const html = M.statsHtml({ stats: { players: 3, solved: 2, solved_pct: 66, fastest: '0:12', avg_clues: 3 }, friends: { friends: 2, rank: 1, rows: [
        { rank: 1, id: 'a', display_name: 'Ana', solved: true, points: 9, clues: 2, solved_at: '7:05', me: true },
        { rank: 2, id: 'b', display_name: 'Bob', solved: false, points: 0, clues: 8, solved_at: '' }] } }, {});
    assert.match(html, /data-mystery-row="a"[\s\S]*9 bodů · 2\. nápověda<\/span><span data-mystery-time[^>]*>uhodnuto v 7:05<\/span>/);
    assert.match(html, /data-mystery-row="b"[\s\S]*nevyřešeno/);
    assert.doesNotMatch(html.split('data-mystery-row="b"')[1], /data-mystery-time/);
});

test('vzorec a značka: sílu určuje délka a známost, ne jen popisek (Ag u známého prvku skoro prozradí, dlouhý vzorec nebo neznámá věc ne)', () => {
    const facts = (label, value, extra = {}) => ({ n: 1, parts: [{ type: 'facts', facts: [{ label, value, ...extra }] }] });
    const related = { n: 1, parts: [{ type: 'related', name: 'Kutná Hora', strong: false }] };
    const sentence = { n: 1, parts: [{ type: 'text', text: 'Je to kov, který se používá na šperky a mince, objevený před staletími.' }] };
    assert.ok(M.revealScore(facts('Vzorec', 'Ag')) > M.revealScore(related), 'značka známého prvku až za souvislostí');
    assert.ok(M.revealScore(facts('Vzorec', 'Ag')) > M.revealScore(sentence), 'a za větami popisu');
    assert.ok(M.revealScore(facts('Vzorec', 'Al₂Si₂O₅(OH)₄')) < M.revealScore(related), 'dlouhý vzorec minerálu nikomu nic neřekne');
    assert.ok(M.revealScore(facts('Vzorec', 'Hf', { known: false })) < M.revealScore(facts('Vzorec', 'Ag')), 'značka neznámého prvku je slabší');
    assert.ok(M.revealScore(facts('Vzorec', 'NaCl')) > M.revealScore(facts('Vzorec', 'Ca₅(PO₄)₃F')));
});

test('tajemná otázka: od 24. 11. aspoň 12 kandidátů (vlajky bez fotek se nesmí točit na třech), dřívější dny beze změny', () => {
    const flags = Array.from({ length: 30 }, (_, i) => ({ q: `Q${i + 1}`, n: `Vlajka ${i}`, c: 'v', k: 1, im: `Flag_${i}.svg`, f: { x: i, y: i } }));
    flags[0] = { ...flags[0], im: 'Foto.jpg', ih: 'ab' };
    assert.equal(M.candidatesOf(flags, '2026-11-20').length, 1);
    assert.equal(M.candidatesOf(flags, '2026-11-24').length, 30);
    const picked = new Set(Array.from({ length: 30 }, (_, i) => M.pickItem(M.addDays('2026-11-24', i), 'vlajky', flags).q));
    assert.ok(picked.size >= 12, `různé vlajky ${picked.size}`);
});

test('vědecký název je u známé položky silný fakt (až za větou popisu), u méně známé slabší', () => {
    const facts = (label, value, extra = {}) => ({ n: 1, parts: [{ type: 'facts', facts: [{ label, value, ...extra }] }] });
    const sentence = { n: 1, parts: [{ type: 'text', text: 'Využívá se jako koření i jako léčivá bylina.' }] };
    assert.ok(M.revealScore(facts('Vědecký název', 'Origanum vulgare')) > M.revealScore(sentence));
    assert.ok(M.revealScore(facts('Vědecký název', 'Origanum vulgare', { known: false })) < M.revealScore(facts('Vědecký název', 'Origanum vulgare')));
});

// Hlášení 24. 11. 2026 (Agamemnón): „Byl synem krále [***] a jeho manželky [***], manžel [***]…“ – přísné zakrytí zakrylo všechna jména,
// i rodiče, které už ukazuje Souvislost. Od NAMES_FROM zůstanou vidět jména souvisejících osob z dat (riddle.names); dřívější dny beze změny.
test('jména souvisejících osob v popisu zůstanou vidět (od NAMES_FROM), odpověď, místa a neúplná jména ne', () => {
    const ctx = contextOf('mytologie');
    const item = ctx.items.find(entry => entry.n === 'Agamemnón');
    const question = questionOf(item, ctx);
    const description = '[***] je v řecké mytologii mykénský král. Byl synem krále Átrea a jeho manželky Áeropé, manžel Klytaimnéstry, se kterou měl syna Oresta a dcery Ífigeneiu, Élektru a Chrýsothemis.';
    const excerpt = 'Po návratu z Tróje byl zavražděn svou manželkou a jejím milencem Aigisthem.';
    const riddleOn = (day, texts = [description, excerpt]) => M.riddleOf(item, { ctx, question, typeLabel: item.ty, facts: ctx.topic.facts(item, ctx, 'result'), year: 2026, day, texts });
    const before = riddleOn('2026-11-24');
    assert.equal(before.names, undefined, 'dnešní (už rozehraný) den se nemění');
    const riddle = riddleOn(M.NAMES_FROM);
    // Chrýsothemis není položka tématu, je mezi sourozenci Oresta; Tróje (místo) zůstane zakrytá, i když se podobá Trojanovi
    assert.deepEqual([...riddle.names].sort(), ['Aigisthem', 'Áeropé', 'Átrea', 'Chrýsothemis', 'Élektru', 'Ífigeneiu', 'Klytaimnéstry', 'Oresta'].sort());
    const data = { typeLabel: 'hrdina', name: item.n, questionText: description, leadFacts: [], hints: [{ kind: 'excerpt', text: excerpt }], photoUrl: null, riddle };
    const texts = M.buildClues(data).flatMap(clue => clue.parts.filter(part => part.type === 'text').map(part => part.text));
    assert.ok(texts.includes('Byl synem krále Átrea a jeho manželky Áeropé, manžel Klytaimnéstry, se kterou měl syna Oresta a dcery Ífigeneiu, Élektru a Chrýsothemis.'), texts.join(' | '));
    assert.ok(texts.some(text => text.includes('Po návratu z [***] byl zavražděn')), 'Tróje zůstane zakrytá');
    assert.ok(texts.some(text => text.includes('[***] mytologii')), 'národnost zůstane zakrytá');
    // Stará uložená data (bez riddle.names) vypadají jako dřív
    const old = M.buildClues({ ...data, riddle: before }).flatMap(clue => clue.parts.filter(part => part.type === 'text').map(part => part.text));
    assert.ok(old.includes('Byl synem krále [***] a jeho manželky [***], manžel [***], se kterou měl syna [***] a dcery [***], [***] a [***].'), old.join(' | '));
    // Rozehraný den (otázka sestavená bez riddle.names, 24. 11.): jména spočítaná dodatečně (relatedNames, app.js) se jen ukážou –
    // stejné nápovědy ve stejném pořadí, jen věty se jmény
    const late = M.relatedNames(item, { ctx, question, facts: ctx.topic.facts(item, ctx, 'result'), texts: M.roundTexts(data) });
    assert.deepEqual([...late].sort(), [...riddle.names].sort());
    const oldData = { ...data, riddle: before };
    const plainClues = M.buildClues(oldData);
    const lateClues = M.buildClues({ ...oldData, shownNames: late });
    assert.deepEqual(lateClues.map(clue => [clue.title, clue.parts.map(part => part.type)]), plainClues.map(clue => [clue.title, clue.parts.map(part => part.type)]), 'pořadí nápověd se nezmění');
    const lateTexts = lateClues.flatMap(clue => clue.parts.filter(part => part.type === 'text').map(part => part.text));
    assert.ok(lateTexts.includes('Byl synem krále Átrea a jeho manželky Áeropé, manžel Klytaimnéstry, se kterou měl syna Oresta a dcery Ífigeneiu, Élektru a Chrýsothemis.'), lateTexts.join(' | '));
    assert.ok(lateTexts.some(text => text.includes('Po návratu z [***] byl zavražděn svou manželkou a jejím milencem Aigisthem.')), lateTexts.join(' | '));
    assert.ok(M.SHOWN_NAMES_FROM <= '2026-11-24');
    // Tvar jména odpovědi zůstane zakrytý, i když ho jiná položka má ve faktech (Orestés: otec Agamemnón)
    const leak = riddleOn(M.NAMES_FROM, ['Jeho otcem byl Agamemnóna a matkou Klytaimnéstra.']);
    assert.deepEqual(leak.names, ['Klytaimnéstra']);
    // Víceslovné jméno jen celé (Lee Ranaldo, New York × Thom Yorke) a samotné křestní jméno ne (Zlata Adamovská × Zlatý glóbus)
    const film = contextOf('film');
    const streep = film.items.find(entry => entry.n === 'Meryl Streepová');
    const filmNames = M.riddleOf(streep, { ctx: film, question: questionOf(streep, film), typeLabel: 'herečka', facts: [], year: 2026, day: M.NAMES_FROM,
        texts: ['Je držitelka Zlatého glóbu, hrála s Bradem Pittem a v New Yorku s Lee Ranaldem.'] }).names;
    assert.deepEqual([...filmNames].sort(), ['Bradem', 'Pittem']);
    // Uložená data z localStorage: jen slova velkým písmenem
    assert.deepEqual(M.cleanRiddle({ names: ['Átrea', '<b>', 'malé', 42, 'x'.repeat(50)] }).names, ['Átrea']);
    assert.equal(M.strongMask('Syn krále Átrea a Áeropé.', new Set(['Átrea'])), 'Syn krále Átrea a [***].');
});

// Christian Dior jako Tajemná otázka 28. 11. 2026: „[***] byl jedním z nejvlivnějších [***] i světových módních návrhářů.“ – zakrytá národnost
// z věty udělala nenápovědu. Od LAND_TEXT_FROM národnost (a stát, který je faktem otázky) zůstane vidět, věta přijde nejdřív s faktem
// o státu a bez kompasu; věta bez údaje se neukáže. Dnešní a dřívější dny beze změny.
const diorRound = (over = {}) => roundData({
    topic: 'umeni', id: 'Q159694', name: 'Christian Dior', typeLabel: 'módní návrhář', coords: { lat: 48.84, lon: -1.6 },
    question: { type: 'name', accepted: ['Christian Dior', 'Dior'], choices: [{ label: 'Christian Dior', correct: true }] },
    questionText: '[***] byl jedním z nejvlivnějších francouzských i světových módních návrhářů. Jeho vzorem byl [***]. Proslavil se kolekcí New Look z roku 1947, která po válce vrátila do módy ženské siluety.',
    leadFacts: [{ label: 'Narození', value: '1905' }],
    hints: [{ key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }, { key: 'facts', kind: 'facts', facts: [{ label: 'Úmrtí', value: '1957' }, { label: 'Země', value: 'Francie' }] }],
    riddle: { yesno: [{ q: 'Žije ještě?', a: false }], era: { label: 'Doba působení', value: '20. století' }, keywords: [], related: null },
    ...over
});
test('od LAND_TEXT_FROM: národnost v popisu vidět, věta až s faktem o státu a bez kompasu, věta bez údaje pryč; dřívější dny beze změny', () => {
    assert.equal(M.LAND_TEXT_FROM, '2026-11-29');
    const texts = (clues) => clues.flatMap(clue => clue.parts.filter(part => part.type === 'text').map(part => part.text));
    const at = (clues, match) => clues.findIndex(clue => clue.parts.some(match));
    // 28. 11. a dřív (i bez dne) přesně jako dřív: národnost zakrytá, věta bez údaje („Jeho vzorem byl [***].“) zůstane
    const legacy = M.buildClues(diorRound(), { topicTitle: 'Umění', day: '2026-11-28' });
    assert.deepEqual(M.buildClues(diorRound(), { topicTitle: 'Umění', day: '2026-11-25' }), legacy);
    assert.ok(texts(legacy).includes('[***] byl jedním z nejvlivnějších [***] i světových módních návrhářů.'), texts(legacy).join(' | '));
    assert.ok(texts(legacy).some(text => text.startsWith('Jeho vzorem byl')));
    assert.ok(texts(M.buildClues(diorRound(), { topicTitle: 'Umění' })).includes('[***] byl jedním z nejvlivnějších [***] i světových módních návrhářů.'));
    for (const day of ['2026-11-29', '2027-02-01']) {
        const clues = M.buildClues(diorRound(), { topicTitle: 'Umění', day });
        assert.equal(clues.length, 8);
        const shown = (part) => part.type === 'text' && part.text.includes('nejvlivnějších francouzských i světových');
        assert.ok(at(clues, shown) > 0, `${day}: ${texts(clues).join(' | ')}`);
        assert.ok(!texts(clues).some(text => text.startsWith('Jeho vzorem byl')), `${day}: věta bez údaje se neukáže`);
        const land = at(clues, part => part.type === 'facts' && part.facts.some(fact => fact.label === 'Země'));
        assert.ok(land >= 0 && at(clues, shown) >= land, `${day}: věta s národností (${at(clues, shown) + 1}.) ne před faktem Země (${land + 1}.)`);
        assert.ok(!clues.some(clue => clue.parts.some(shown) && clue.parts.some(part => part.type === 'compass')), `${day}: bez kompasu`);
        assert.ok(!JSON.stringify(clues).includes('Dior'), 'odpověď nikde');
    }
    // Odpověď a její části zůstanou zakryté: národnost, která sdílí začátek se jménem odpovědi (Francie, Francouzská revoluce)
    const france = M.landShown({ name: 'Francie', question: { accepted: ['Francie', 'Francouzská republika'] } }, [{ label: 'Země', value: 'Francie' }]);
    assert.equal(M.strongMask('Je to francouzská trikolóra, ve Francii jí říkají tricolore, německá je jiná.', null, france), 'Je to [***] trikolóra, ve [***] jí říkají tricolore, německá je jiná.');
    const revolution = M.landShown({ name: 'Francouzská revoluce', question: { accepted: ['Francouzská revoluce'] } }, []);
    assert.equal(M.strongMask('Změnila francouzské dějiny i ruskou politiku.', null, revolution), 'Změnila [***] dějiny i ruskou politiku.');
    // Stát v textu jen ten z faktů (i z kuchyně), národnost jako část vlastního jména uprostřed věty ani jiná místa ne
    const dior = M.landShown(diorRound(), [{ label: 'Země', value: 'Francie' }, { label: 'Kuchyně', value: 'japonská kuchyně' }]);
    assert.equal(M.strongMask('Narodil se ve Francii, žil v Německé demokratické republice, v Itálii i v Japonsku.', null, dior),
        'Narodil se ve Francii, žil v [***] demokratické republice, v [***] i v Japonsku.');
});

// Christian Dior jako Tajemná otázka 28. 11. 2026: 6. nápověda z 8 byla „Odpověď má 2 slova.“ – „Počet slov je slabší nápověda, takže by
// měla být někde ze začátku, navíc u jména to není žádná nápověda vlastně“. Od WORDS_FROM počet slov přijde brzy a jen když se liší od
// obvyklého počtu v kategorii (riddle.usualWords); chudou otázku doplní slabší fakta (riddle.spare), počet písmen zůstane poslední.
const wordsClues = (over = {}, day = '2026-11-29', topicTitle = 'Umění') => M.buildClues(diorRound({ questionText: '[***] byl jedním z nejvlivnějších francouzských i světových módních návrhářů.',
    coords: null, leadFacts: [], hints: [{ key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }], ...over }), { topicTitle, day });
const noteAt = (clues, pattern) => clues.findIndex(clue => clue.parts.some(part => part.type === 'note' && pattern.test(part.text)));
const textsOf = (clues) => JSON.stringify(clues.map(clue => clue.parts));
test('od WORDS_FROM: počet slov jen když něco říká a brzy, chudou otázku doplní slabší fakta, počet písmen poslední; dřívější dny beze změny', () => {
    assert.equal(M.WORDS_FROM, '2026-11-29');
    const riddle = { yesno: [{ q: 'Žije ještě?', a: false }], era: { label: 'Doba působení', value: '20. století' }, keywords: [], related: null,
        usualWords: [2], spare: [{ label: 'Země', value: 'Francie' }, { label: 'Název', value: '2 slova, začíná na C' }] };
    // 28. 11. a dřív (i bez dne) přesně jako dřív, nová data hádanky se nepoužijí: počet slov a písmen na konci
    const legacy = wordsClues({ riddle }, '2026-11-28');
    assert.deepEqual(wordsClues({ riddle }, '2026-11-20'), legacy);
    assert.deepEqual(wordsClues({ riddle: { ...riddle, usualWords: undefined, spare: undefined } }, '2026-11-28'), legacy);
    assert.equal(noteAt(legacy, /Odpověď má 2 slova\./), 4, '5. nápověda (jako 28. 11.)');
    assert.equal(noteAt(legacy, /Slova mají 9, 4 písmen\./), 5);
    assert.ok(!textsOf(legacy).includes('Francie'));
    // Od 29. 11.: dvě slova u osobnosti nic neřeknou – místo nich Země (fakt z plánu otázky na název), počet písmen až před fotkou
    for (const day of ['2026-11-29', '2027-03-01']) {
        const clues = wordsClues({ riddle }, day);
        assert.equal(clues.length, 8);
        assert.equal(noteAt(clues, /slov/), -1, `${day}: bez počtu slov`);
        assert.ok(clues.slice(1, 6).some(clue => clue.parts.some(part => part.type === 'facts' && part.facts.some(fact => fact.label === 'Země' && fact.value === 'Francie'))), day);
        assert.equal(noteAt(clues, /Slova mají 9, 4 písmen\./), 5, `${day}: počet písmen poslední před rozmazanou fotkou`);
        assert.doesNotMatch(textsOf(clues), /začíná na|Dior/, 'tvar názvu ani odpověď nikde');
        // Věta s národností až po faktu o státu
        const land = clues.findIndex(clue => clue.parts.some(part => part.type === 'facts' && part.facts.some(fact => fact.label === 'Země')));
        const sentence = clues.findIndex(clue => clue.parts.some(part => part.type === 'text'));
        assert.ok(land < sentence, `${day}: Země (${land + 1}.) před větou (${sentence + 1}.)`);
    }
    // Neobvyklý počet slov (tři slova u osobnosti) je slabá nápověda: brzy, hned po ano/ne
    const three = wordsClues({ name: 'Christian Ernest Dior', riddle });
    assert.equal(noteAt(three, /Odpověď má 3 slova\./), 2, '3. nápověda (po ano/ne)');
    assert.ok(M.revealScore(three[2]) < M.revealScore({ parts: [{ type: 'era', value: 'x' }] }), 'slabší než doba');
    // Bez typických počtů v datech (otázka sestavená dřív) jsou obvyklá jedno a dvě slova
    const old = { ...riddle, usualWords: undefined };
    assert.equal(noteAt(wordsClues({ riddle: old }), /slov/), -1);
    assert.ok(noteAt(wordsClues({ name: 'Christian Ernest Dior', riddle: old }), /Odpověď má 3 slova\./) > 0);
    // Jednoslovný druh mezi dvouslovnými (Lev mezi savci) počet slov ukáže, dvouslovný (Liška obecná) ne
    const animal = (name) => wordsClues({ topic: 'biologie', name, typeLabel: 'savec', question: { type: 'name', accepted: [name], choices: [{ label: name, correct: true }] }, questionText: '',
        riddle: { yesno: [{ q: 'Je to ohrožený druh?', a: true }], era: null, keywords: ['šelmy', 'kočkovití'], related: null, usualWords: [2], spare: [] } }, '2026-11-29', 'Biologie');
    assert.ok(noteAt(animal('Lev'), /Odpověď má 1 slovo\./) > 0 && noteAt(animal('Lev'), /Odpověď má 1 slovo\./) <= 2);
    assert.equal(noteAt(animal('Liška obecná'), /slov/), -1);
    // Název se závorkou počet slov nemá (C/2020 F3 (NEOWISE): není jasné, co hráč napíše), písmena bez závorky
    const comet = wordsClues({ name: 'C/2020 F3 (NEOWISE)', riddle: { ...riddle, usualWords: [1] } });
    assert.equal(noteAt(comet, /slov/), -1);
    assert.equal(noteAt(comet, /Slova mají 5, 2 písmen\./), 5);
});

test('od WORDS_FROM: počet slov se u bohaté otázky přidá k sousední slabé nápovědě (ne k textu), pozdější nápovědy se nemění', () => {
    // Materiálu víc, než se vejde, ale ne přes rozpočet: počet slov se spojí s dobou, další nápovědy zůstanou, jak byly
    const medium = (name, day) => M.buildClues(riddleRound({ name, coords: null, question: { type: 'name', accepted: [name], choices: [{ label: name, correct: true }] },
        questionText: '[***] je kamenný most přes řeku. Most zdobí třicet soch světců.',
        hints: [{ key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }, { key: 'facts', kind: 'facts', facts: [{ label: 'Vznik', value: '1357' }, { label: 'Délka', value: '516 m' }, { label: 'Šířka', value: '10 m' }] }],
        riddle: { ...riddleRound().riddle, keywords: [], usualWords: [2] } }), { topicTitle: 'Architektura', day });
    const legacy = medium('Most svatého Karla IV', '2026-11-28');
    assert.equal(noteAt(legacy, /slov/), -1, 'otázka s dost materiálem dřív počet slov neměla');
    const clues = medium('Most svatého Karla IV', '2026-11-29');
    assert.equal(clues.length, 8);
    const at = noteAt(clues, /Odpověď má 4 slova\./);
    assert.ok(at > 0 && at <= 2, `počet slov brzy (${at + 1}.)`);
    assert.ok(clues[at].parts.length === 2 && !clues[at].parts.some(part => part.type === 'text'), clues[at].title);
    assert.match(clues[at].title, /Délka odpovědi · Doba/);
    assert.deepEqual(clues.slice(3), legacy.slice(3), 'od 4. nápovědy beze změny');
    // Obvyklý počet (dvě slova) se neukáže; u velmi bohaté otázky počet slov vypadne první (nevejde se)
    assert.equal(noteAt(medium('Karlův most', '2026-11-29'), /slov/), -1);
    const rich = M.buildClues(riddleRound({ name: 'Most svatého Karla IV', riddle: { ...riddleRound().riddle, usualWords: [2] } }), { topicTitle: 'Architektura', day: '2026-11-29' });
    assert.deepEqual(rich, M.buildClues(riddleRound({ name: 'Most svatého Karla IV', riddle: { ...riddleRound().riddle, usualWords: [4] } }), { topicTitle: 'Architektura', day: '2026-11-29' }));
    // Tvar názvu z dat tématu (počet slov, první písmeno) mezi fakty od WORDS_FROM není
    const shaped = (day) => M.buildClues(roundData({ hints: [...roundData().hints, { key: 'facts-2', kind: 'facts', facts: [{ label: 'Název', value: '1 slovo, začíná na M' }, { label: 'Název má', value: '1 slovo' }] }] }), { topicTitle: 'Zeměpis', day });
    assert.match(textsOf(shaped('2026-11-28')), /začíná na M/);
    assert.doesNotMatch(textsOf(shaped('2026-11-29')), /začíná na|Název má/);
});

test('od WORDS_FROM: jídlo s málo podklady – země ani kuchyně nejsou 2. nápovědou, když je po ruce slabší; suroviny nejsou v první', () => {
    const food = (over, day = '2026-11-29') => M.buildClues(roundData({ topic: 'jidlo', category: 'pokrmy', name: 'Falafel', typeLabel: 'pokrm', coords: null, leadFacts: [],
        question: { type: 'name', accepted: ['Falafel'], choices: [{ label: 'Falafel', correct: true }] },
        questionText: '[***] je fritovaná kulička nebo placka z bobů, z cizrny nebo z obojího. Je tradičním pokrmem na [***] východě.',
        hints: [{ key: 'facts', kind: 'facts', facts: [{ label: 'Země původu', value: 'izraelská kuchyně' }] }, { key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }],
        riddle: { yesno: [], era: null, keywords: [], related: null, usualWords: [1], spare: [{ label: 'Chod', value: 'meze' }] }, ...over }), { topicTitle: 'Jídlo a pití', day });
    const place = (clue) => clue.parts.some(part => part.type === 'facts' && part.facts.some(fact => ['Země původu', 'Kuchyně'].includes(fact.label)));
    const before = food({}, '2026-11-28');
    assert.ok(place(before[1]), 'dřív země původu ve 2. nápovědě');
    assert.ok(noteAt(before, /Odpověď má 1 slovo\./) > 0);
    const after = food({});
    assert.equal(after.length, 8);
    assert.deepEqual(after[1].parts, [{ type: 'facts', facts: [{ label: 'Chod', value: 'meze' }] }], 'nejdřív chod (slabší než země původu)');
    assert.ok(place(after[2]));
    assert.equal(noteAt(after, /slov/), -1, 'jedno slovo je u pokrmů obvyklé');
    // Bez slabšího faktu přijde před kuchyni obecná věta popisu
    const pizza = food({ name: 'Pizza', question: { type: 'name', accepted: ['Pizza'], choices: [{ label: 'Pizza', correct: true }] }, questionText: 'Peče se v peci nebo troubě. Je to velký kruhový plát těsta s náplní.',
        hints: [{ key: 'facts', kind: 'facts', facts: [{ label: 'Kuchyně', value: 'italská kuchyně' }] }, { key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }], riddle: { usualWords: [1], spare: [] } });
    assert.equal(pizza[1].parts[0].type, 'text', pizza.map(clue => clue.title).join(' / '));
    assert.equal(pizza[1].title, 'Z popisu');
    assert.ok(place(pizza[2]));
    // Suroviny napoví jako kuchyně: od WORDS_FROM nejsou v první nápovědě (Guláš)
    const goulash = (day) => food({ name: 'Guláš', questionText: '', leadFacts: [{ label: 'Suroviny', value: 'bobkový list, olivový olej, chilli paprička' }, { label: 'Chod', value: 'hlavní chod' }],
        hints: [{ key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }], riddle: { usualWords: [1] } }, day);
    assert.equal(goulash('2026-11-28')[0].parts[1].facts[0].label, 'Suroviny');
    assert.equal(goulash('2026-11-29')[0].parts[1].facts[0].label, 'Chod');
    // Hodiny, které dřív zůstaly prázdné („Bez nové nápovědy“), mají i zpětně záložní nápovědu (bez dat a možností hodně rozmazanou
    // fotku a písmena); počet písmen před vzorem s písmeny, vše před rozmazanou fotkou
    for (const day of ['2026-11-29', M.FILL_FROM, M.FILL_ORDER_FROM]) {
        const bare = goulash(day);
        assert.equal(noteAt(bare, /nic nového/), -1, day);
        const count = noteAt(bare, /Odpověď má 5 písmen\./);
        const letters = bare.findIndex(clue => clue.parts.some(part => part.type === 'pattern'));
        assert.ok(count > 0 && letters > count && letters < 6, `${day}: ${bare.map(clue => clue.title).join(' / ')}`);
        assert.ok(bare.slice(1, 6).some(clue => clue.parts.some(part => part.type === 'photo' && part.heavy)), day);
        assert.equal(new Set(bare.map(clue => JSON.stringify(clue.parts))).size, 8, `${day}: žádná nápověda dvakrát`);
    }
});

test('riddleOf od WORDS_FROM: obvyklé počty slov z dat kategorie a fakta na doplnění (bez prozrazení, jmen a toho, co říká popis)', () => {
    // Osobnosti a druhy mají obvykle dvě slova, prvky jedno; u kapel jedno i dvě (obě jsou časté)
    assert.deepEqual(riddleFor('umeni', 'Christian Dior').riddle.usualWords, [2]);
    assert.deepEqual(riddleFor('biologie', 'Lev').riddle.usualWords, [2]);
    assert.deepEqual(riddleFor('chemie', 'Vodík').riddle.usualWords, [1]);
    assert.deepEqual(riddleFor('hudba', 'Pink Floyd').riddle.usualWords, [1, 2]);
    assert.deepEqual(M.usualWordsOf({ c: 'x' }, [{ c: 'x', n: 'A B' }, { c: 'x', n: 'C D' }, { c: 'x', n: 'E' }, { c: 'y', n: 'F' }, { c: 'x', n: 'G H (I)' }]), [2]);
    // Fakta z plánu otázky na název: Dior Země, Falafel chod; bez faktu, který odpověď prozradí (Surovina: kávová zrna), a bez tvaru názvu
    assert.deepEqual(riddleFor('umeni', 'Christian Dior').riddle.spare, [{ label: 'Země', value: 'Francie' }]);
    assert.ok(riddleFor('jidlo', 'Falafel').riddle.spare.some(fact => fact.label === 'Chod' && fact.value === 'meze'));
    assert.ok(!(riddleFor('jidlo', 'Káva').riddle.spare || []).some(fact => /káv/i.test(fact.value)));
    assert.ok(!(riddleFor('mytologie', 'Taoismus').riddle.spare || []).some(fact => fact.label === 'Název'));
    // Co říká popis a přísné zakrytí v něm schová (Tesla, SpaceX), chudou otázku nedoplní; čím je kdo známý, i malými písmeny ne
    const ctx = contextOf('technika');
    const musk = ctx.items.find(item => item.n === 'Elon Musk');
    const spare = (texts) => M.riddleOf(musk, { ctx, question: questionOf(musk, ctx), typeLabel: 'podnikatel', facts: ctx.topic.facts(musk, ctx, 'result'), year: 2026, day: '2026-11-29', texts }).spare || [];
    assert.ok(!spare(['Založil kosmickou společnost SpaceX a stál u vzniku automobilky Tesla.']).some(fact => fact.label === 'Známé dílo'));
    assert.ok(!spare([]).some(fact => fact.label === 'Známé dílo'));
    // Uložená data z localStorage: jen celá čísla a krátké texty
    const clean = M.cleanRiddle({ usualWords: [2, '3', 0, 2.5, 99], spare: [{ label: 'Země', value: 'Francie' }, { label: 'Název', value: '1 slovo' }, { label: 5, value: 'x' }, null, { label: 'Chod', value: 7 }] });
    assert.deepEqual(clean.usualWords, [2]);
    assert.deepEqual(clean.spare, [{ label: 'Země', value: 'Francie' }]);
    assert.deepEqual(M.cleanRiddle(null).spare, []);
});

// --- Od FILL_FROM: každá hodina má skutečnou novou nápovědu (žádná prázdná ani opakovaná) ---
// Tajemná otázka 30. 11. 2026: znak Pyšel (Vlajky a znaky, „Napiš kraj nebo město…“) – 3. slepá mapa, 4. Kraj: Středočeský kraj,
// 5. „Bez nové nápovědy“ (13:00). Hráč: „Tohle jsem říkal, že nechci, aby se dělo... Vždycky musí být nějaká nápověda.“ (už 18. 11.:
// „Chci nápovědy vždy, aspoň malé, cokoliv“). Data otázky jako createRoundData (otázka zamrzlá na serveru je bez riddle.extra)
const pyselyRound = (over = {}) => ({
    topic: 'vlajky', id: 'Q668247', name: 'Pyšely', typeLabel: 'město', category: 'cesko', isCzech: true, coords: { lat: 49.877, lon: 14.677 },
    question: { type: 'name', accepted: ['Pyšely'], placeholder: 'Napiš kraj nebo město…',
        choices: [{ id: 'Q668247', label: 'Pyšely', correct: true }, { id: 'Q1', label: 'Český Brod' }, { id: 'Q2', label: 'Sázava' }, { id: 'Q3', label: 'Hořovice' }] },
    questionText: '', photoUrl: 'https://upload.wikimedia.org/pysely.jpg', questionImage: { url: 'https://upload.wikimedia.org/pysely.jpg', label: 'Znak', icon: 'shield' },
    leadFacts: [],
    hints: [{ key: 'facts', kind: 'facts', facts: [{ label: 'Počet obyvatel', value: '2 301' }] }, { key: 'visual', kind: 'visual', spec: { type: 'map', lat: 49.877, lon: 14.677, span: 6 }, label: 'slepá mapa', icon: 'map' }],
    resultFacts: [{ label: 'Kraj', value: 'Středočeský kraj' }, { label: 'Počet obyvatel', value: '2 301' }],
    riddle: { yesno: [], era: null, keywords: [], related: null, usualWords: [1], spare: [{ label: 'Počet obyvatel', value: '2 301' }, { label: 'Kraj', value: 'Středočeský kraj' }] },
    ...over
});
const EMPTY_CLUE = /Bez nové nápovědy|nic nového|neprozradí/;
// Osm nápověd v hodinách dne, každá s obsahem, žádná prázdná ani stejná jako jiná, žádný fakt ani věta dvakrát
const assertFull = (clues, label) => {
    assert.equal(clues.length, 8, label);
    assert.deepEqual(clues.map(clue => clue.hour), M.CLUE_HOURS, label);
    for (const clue of clues) {
        assert.ok(clue.title && clue.icon && clue.parts.length && !clue.gap, `${label}: ${clue.n}. nápověda bez obsahu`);
        assert.ok(!EMPTY_CLUE.test(clue.title) && !clue.parts.some(part => part.type === 'note' && EMPTY_CLUE.test(part.text)), `${label}: ${clue.n}. ${clue.title}`);
    }
    const keys = clues.map(clue => JSON.stringify(clue.parts));
    assert.equal(new Set(keys).size, 8, `${label}: dvě stejné nápovědy (${clues.map(clue => clue.title).join(' / ')})`);
    const pieces = clues.flatMap(clue => clue.parts.filter(part => part.type !== 'photo' && part.type !== 'type')
        .flatMap(part => (part.type === 'facts' ? part.facts.map(fact => `fakt ${fact.label}|${fact.value}`) : part.type === 'yesno' ? part.items.map(entry => `ano/ne ${entry.q}`) : [JSON.stringify(part)])));
    assert.equal(new Set(pieces).size, pieces.length, `${label}: něco dvakrát (${pieces.filter((piece, i) => pieces.indexOf(piece) !== i).join(', ')})`);
};
const near = { name: 'Velké Popovice', km: 6 };

test('od FILL_FROM: Pyšely 30. 11. – odkryté nápovědy beze změny, 5. a 6. hodina z dat (co to není, nejbližší místo), žádná prázdná', () => {
    assert.equal(M.FILL_FROM, '2026-11-30');
    assert.equal(M.FILL_ORDER_FROM, '2026-12-01');
    const titles = (clues) => clues.map(clue => clue.title);
    // Den už rozehraný: 1.–4. nápověda jako dřív (slepá mapa v 9:00, kraj v 11:00); záložní nápovědy z dat otázky (nesprávné možnosti)
    // a z dat tématu (data.extra – app.js je spočítá při otevření, otázka zamrzlá na serveru je nemá)
    const before = M.buildClues(pyselyRound(), { topicTitle: 'Vlajky a znaky', day: '2026-11-29' });
    const today = M.buildClues(pyselyRound({ extra: { near } }), { topicTitle: 'Vlajky a znaky', day: M.FILL_FROM });
    assertFull(today, '30. 11.');
    assert.deepEqual(today.slice(0, 4), before.slice(0, 4));
    assert.deepEqual(titles(today).slice(1, 4), ['Od Prahy', 'Slepá mapa', 'Fakta']);
    assert.deepEqual(today[3].parts, [{ type: 'facts', facts: [{ label: 'Kraj', value: 'Středočeský kraj' }] }]);
    assert.deepEqual(today[4], { title: 'Co to není', icon: 'circle-x', parts: [{ type: 'others', names: ['Český Brod', 'Sázava', 'Hořovice'] }], n: 5, hour: 13 });
    assert.deepEqual(today[5].parts, [{ type: 'near', name: 'Velké Popovice', km: 6 }]);
    assert.equal(today[5].title, 'Nejbližší známé místo');
    assert.deepEqual(titles(today).slice(6), ['Rozmazaná fotka', 'Ostrá fotka']);
    assert.ok(!today.some(clue => clue.parts.some(part => part.type === 'pattern' || (part.type === 'note' && /písmen/.test(part.text)))), 'písmena nejsou potřeba');
    // Totéž s extra už v otázce (riddle.extra, otázka sestavená od FILL_FROM)
    assert.deepEqual(M.buildClues(pyselyRound({ riddle: { ...pyselyRound().riddle, extra: { near } } }), { topicTitle: 'Vlajky a znaky', day: M.FILL_FROM }), today);
    // Bez dat tématu (téma se nenačetlo) zbude po nesprávných možnostech počet písmen – pořád žádná prázdná hodina
    const offline = M.buildClues(pyselyRound(), { topicTitle: 'Vlajky a znaky', day: M.FILL_FROM });
    assertFull(offline, 'bez dat tématu');
    assert.deepEqual(titles(offline).slice(4, 6), ['Co to není', 'Počet písmen']);
    // Dřívější den (29. 11., v úvodu „Včerejší záhada“): místo prázdné hodiny záložní nápověda na stejném místě, počet písmen zůstane
    const yesterday = M.buildClues(pyselyRound({ extra: { near } }), { topicTitle: 'Vlajky a znaky', day: '2026-11-29' });
    assertFull(yesterday, '29. 11.');
    assert.deepEqual(titles(yesterday).slice(4, 6), ['Nejbližší známé místo', 'Počet písmen']);
    assert.deepEqual(yesterday.slice(0, 4), before.slice(0, 4));
    // Od FILL_ORDER_FROM se záložní nápovědy z dat řadí mezi ostatní podle síly; nejbližší místo (silné) až po kraji
    const next = M.buildClues(pyselyRound({ extra: { near } }), { topicTitle: 'Vlajky a znaky', day: M.FILL_ORDER_FROM });
    assertFull(next, '1. 12.');
    const at = (type) => next.findIndex(clue => clue.parts.some(part => part.type === type));
    // Od MAP_LATE_FROM (také 1. 12.) slepá mapa až po kraji
    assert.ok(at('visual') > at('facts') && at('near') > at('facts') && at('near') <= 5, titles(next).join(' / '));
    // Vykreslení: „Není to Český Brod, Sázava ani Hořovice.“, nejbližší místo se vzdáleností, bez inline stylů
    const h = { photoFrame: (attrs) => `<div ${attrs}></div>`, visualFrame: (spec, id) => `<div id="${id}"></div>`, avatarHtml: () => '<span></span>', xpLine: () => '' };
    const screen = M.screenHtml({ day: M.FILL_FROM, shown: 8, next: null, clues: today, entry: M.newEntry({}), canGuess: true, pointsNow: 3 }, h);
    assert.match(screen, /data-mystery-others[^>]*>Není to <b[^>]*>Český Brod<\/b>, <b[^>]*>Sázava<\/b> ani <b[^>]*>Hořovice<\/b>\.<\/p>/);
    assert.match(sp(screen), /data-mystery-near[\s\S]*Velké Popovice<\/b> <span[^>]*>asi 6 km odtud<\/span>/);
    assert.match(screen, /data-lucide="map-pin"[\s\S]*data-lucide="circle-x"/, 'nejnovější nápověda nahoře');
    assert.doesNotMatch(screen, / style=/);
    assert.doesNotMatch(screen, /Pyšely/, 'odpověď nikde');
});

test('záložní nápovědy: nic dvakrát, z dat dřív než písmena, nesprávné možnosti bez slov odpovědi, uložená data jen v očekávaném tvaru', () => {
    // Fakta z dat tématu, která už zazněla (i pod jiným popiskem), se neopakují; nový fakt má přednost před písmeny
    const round = pyselyRound({ extra: { facts: [{ label: 'Kraj', value: 'Středočeský kraj' }, { label: 'Obyvatel', value: '2 301' }, { label: 'Nadmořská výška', value: '372 m' }],
        words: ['Menší města'], yesno: [{ q: 'Je to v Evropě?', a: true }], near } });
    const clues = M.buildClues(round, { topicTitle: 'Vlajky a znaky', day: M.FILL_ORDER_FROM });
    assertFull(clues, 's fakty');
    const facts = clues.flatMap(clue => clue.parts.filter(part => part.type === 'facts').flatMap(part => part.facts.map(fact => fact.label)));
    assert.equal(facts.filter(label => label === 'Kraj').length, 1);
    assert.ok(!facts.includes('Obyvatel'), 'stejná hodnota jako Počet obyvatel');
    assert.ok(facts.includes('Nadmořská výška'), 'nový fakt z dat má přednost');
    assert.ok(!clues.some(clue => clue.parts.some(part => part.type === 'pattern' || part.letters)), 'z dat dost, písmena ne');
    // Nesprávná možnost se slovem odpovědi (Velké Pyšely, Pyšelský mlýn) by ji napověděla: vynechá se; jedna zbylá: „Není to Sázava.“
    const twins = M.buildClues(pyselyRound({ question: { ...pyselyRound().question, choices: [{ label: 'Pyšely', correct: true }, { label: 'Velké Pyšely' }, { label: 'Pyšelský mlýn' }, { label: 'Sázava' }] } }), { day: M.FILL_FROM });
    assert.deepEqual(twins.find(clue => clue.title === 'Co to není').parts[0].names, ['Sázava']);
    const h = { photoFrame: () => '', visualFrame: () => '', xpLine: () => '' };
    assert.match(M.screenHtml({ day: M.FILL_FROM, shown: 8, clues: twins, entry: M.newEntry({}), canGuess: false, pointsNow: 3 }, h), /Není to <b[^>]*>Sázava<\/b>\.<\/p>/);
    // Bez dat, fotky i možností: počet písmen, pak písmena po jednom (první, poslední…) – celá odpověď nikdy
    const bare = M.buildClues(roundData({ name: 'Guláš', typeLabel: 'pokrm', questionText: '', hints: [], photoUrl: null, question: { accepted: ['Guláš'], choices: [] } }), { topicTitle: 'Jídlo a pití', day: M.FILL_ORDER_FROM });
    assertFull(bare, 'bez dat');
    const patterns = bare.filter(clue => clue.parts.some(part => part.type === 'pattern')).map(clue => clue.parts[0].text);
    assert.deepEqual(patterns.slice(0, 2), ['G _ _ _ _', 'G _ _ _ š']);
    assert.ok(patterns.every(text => text.includes('_')));
    assert.ok(bare.findIndex(clue => clue.title === 'Počet písmen') < bare.findIndex(clue => clue.title === 'První písmeno'));
    // S fotkou: hodně rozmazaná fotka (jen barvy a obrys) před počtem písmen; rozmazaná víc než rozmazaná fotka před ostrou
    const haze = M.buildClues(roundData({ name: 'Guláš', typeLabel: 'pokrm', questionText: '', hints: [{ key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }], question: { accepted: ['Guláš'], choices: [] } }),
        { topicTitle: 'Jídlo a pití', day: M.FILL_ORDER_FROM });
    assertFull(haze, 's fotkou');
    const heavy = haze.findIndex(clue => clue.parts.some(part => part.type === 'photo' && part.heavy));
    assert.ok(heavy > 0 && heavy < haze.findIndex(clue => clue.title === 'Počet písmen'), haze.map(clue => clue.title).join(' / '));
    const html = M.screenHtml({ day: M.FILL_ORDER_FROM, shown: 8, clues: haze, entry: M.newEntry({}), canGuess: true, pointsNow: 3 }, h);
    assert.match(html, /data-mystery-photo="blur"[^>]*class="[^"]*blur-xl[^"]*"[^>]*><\/div><span[^>]*>Hodně rozmazaná fotka</);
    assert.match(html, /data-mystery-photo="blur"[^>]*class="[^"]*blur-lg[^"]*"[^>]*><\/div><span[^>]*>Rozmazaná fotka</);
    // Uložená data (localStorage, server): jen v očekávaném tvaru
    assert.deepEqual(M.cleanExtra({ yesno: [{ q: 'Je to v Evropě?', a: true }, { q: 7, a: true }, { q: 'x', a: 'ano' }], facts: [{ label: 'Výška', value: '372 m' }, { label: 'Název', value: '6 písmen' }, { label: 'X', value: 5 }],
        words: ['Hory', 3, ''], near: { name: 'Benešov', km: 2.5 } }), { yesno: [{ q: 'Je to v Evropě?', a: true }], facts: [{ label: 'Výška', value: '372 m' }], words: ['Hory'], near: null });
    assert.deepEqual(M.cleanExtra('x'), { yesno: [], facts: [], words: [], near: null });
    assert.deepEqual(M.cleanRiddle({ extra: { near: { name: 'Benešov', km: 12 } } }).extra.near, { name: 'Benešov', km: 12 });
});

test('riddleOf: záložní nápovědy z dat tématu – nejbližší známé místo téže kategorie, další výroky ano/ne a fakta bez prozrazení', () => {
    // Pyšely: nejbližší známé město aspoň stejně velké, do pár desítek kilometrů; app.js stejné spočítá pro otázku bez nich (extraOf)
    const { item, ctx, riddle } = riddleFor('vlajky', 'Pyšely');
    assert.ok(riddle.extra && riddle.extra.near, JSON.stringify(riddle.extra));
    const other = ctx.items.find(entry => entry.n === riddle.extra.near.name);
    assert.ok(other && other.c === 'cesko' && other.k === 1 && other.f.pop >= item.f.pop, riddle.extra.near.name);
    assert.ok(riddle.extra.near.km > 0 && riddle.extra.near.km <= 30);
    assert.deepEqual(M.extraOf(item, { ctx, question: questionOf(item, ctx), typeLabel: item.ty, facts: ctx.topic.facts(item, ctx, 'result'), year: 2026 }), riddle.extra);
    // Hora: nejbližší známá hora; stát ani řeka nejbližší místo nemají (nejsou bodové)
    const matterhorn = riddleFor('zemepis', 'Matterhorn').riddle.extra;
    assert.ok(matterhorn && matterhorn.near && contextOf('zemepis').items.find(entry => entry.n === matterhorn.near.name).c === 'hora', JSON.stringify(matterhorn));
    for (const name of ['Francie', 'Vltava']) {
        const extra = riddleFor('zemepis', name).riddle.extra;
        assert.ok(!extra || !extra.near, `${name}: ${JSON.stringify(extra)}`);
    }
    // Výroky ano/ne: první tři jako dřív, další jsou záložní
    const france = riddleFor('zemepis', 'Francie');
    const all = M.yesNoOf(france.item, { topicId: 'zemepis', coords: { lat: france.item.la, lon: france.item.lo }, continent: 'EU', year: 2026, all: true });
    assert.deepEqual(france.riddle.yesno, all.slice(0, 3));
    assert.deepEqual((france.riddle.extra || { yesno: [] }).yesno, all.slice(3, 7));
    // Fakta bez prozrazení: Banán bez čeledi banánovníkovitých
    const banana = riddleFor('jidlo', 'Banán').riddle.extra;
    assert.ok(!banana || !banana.facts.some(fact => /banán/i.test(fact.value)), JSON.stringify(banana));
});

// Tajemná otázka 1. 12. 2026 – Robin van Persie (sport): 4. a 5. nápověda „Naposledy hrál za klub [***].“ a „Nyní působí v klubu [***]
// jako asistent trenéra a hlavní trenér [***]16.“, přitom 3. nápověda říká Kluby: Feyenoord – „V tajemné otázce nemůžou být zakryté
// zásadní věci, které jsou kořenem nápovědy, ty týmy tam právě musí být vidět. Obecně to tak musí být.“ Od OPEN_TEXT_FROM (už 1. 12.)
// se zakrývá jen odpověď; nápovědy a jejich pořadí zůstanou (den je rozehraný), dřívější dny beze změny. Popis je úvod článku
// v podobě, jakou hráč viděl (odpověď zakrytá už quiz-core).
const persieRound = () => {
    const ctx = contextOf('sport');
    const item = ctx.items.find(entry => entry.q === 'Q2339');
    const question = questionOf(item, ctx);
    const facts = ctx.topic.facts(item, ctx, 'result');
    const questionText = '[***] je nizozemský fotbalový trenér a bývalý útočník, reprezentant Nizozemska. Naposledy hrál za klub Feyenoord. '
        + 'Nyní působí v klubu Feyenoord jako asistent trenéra a hlavní trenér Feyenoord U16.';
    const excerpt = 'S Manchesterem United získal v roce 2013 anglický titul.';
    return roundData({
        topic: 'sport', id: item.q, name: item.n, category: item.c, typeLabel: item.ty, coords: null, question, questionText, leadFacts: [],
        hints: [{ key: 'excerpt', kind: 'excerpt', text: excerpt }, { key: 'visual', kind: 'visual', spec: { type: 'timeline' }, label: 'časová osa', icon: 'calendar' },
            { key: 'facts', kind: 'facts', facts: [{ label: 'Kluby', value: 'Feyenoord' }] }, { key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' }],
        riddle: M.riddleOf(item, { ctx, question, typeLabel: item.ty, facts, year: 2026, day: '2026-12-01', texts: [questionText, excerpt] })
    });
};
test('od OPEN_TEXT_FROM (1. 12. 2026, Robin van Persie): kluby a místa v textových nápovědách vidět, zakrytá jen odpověď, žádné „[***]16“', () => {
    assert.equal(M.OPEN_TEXT_FROM, '2026-12-01');
    // Dnešní otázka: téma a položka dne 1. 12. 2026
    const topicIds = fs.readdirSync(path.join(ROOT, 'topics')).filter(file => file.endsWith('.js')).map(file => file.replace(/\.js$/, ''));
    assert.equal(M.topicForDay('2026-12-01', topicIds), 'sport');
    assert.equal(M.pickItem('2026-12-01', 'sport', core.itemsAsOf(contextOf('sport').items, '2026-12-01')).n, 'Robin van Persie');
    const texts = (clues) => clues.flatMap(clue => clue.parts.filter(part => part.type === 'text').map(part => part.text));
    const rest = (clues) => JSON.stringify(clues.map(clue => [clue.title, clue.parts.map(part => (part.type === 'text' ? 'text' : part))]));
    // Do 30. 11. přísné zakrytí jako dřív
    const legacy = texts(M.buildClues(persieRound(), { topicTitle: 'Sport', day: '2026-11-30' }));
    assert.ok(legacy.includes('Naposledy hrál za klub [***].'), legacy.join(' | '));
    for (const day of ['2026-12-01', '2026-12-02']) {
        const clues = M.buildClues(persieRound(), { topicTitle: 'Sport', day });
        const strict = M.buildClues(persieRound(), { topicTitle: 'Sport', day, strictText: true });
        assert.equal(rest(clues), rest(strict), `${day}: stejné nápovědy ve stejných hodinách, jen text odkrytý`);
        assert.ok(texts(strict).includes('Naposledy hrál za klub [***].'), texts(strict).join(' | '));
        const shown = texts(clues);
        assert.ok(shown.includes('Naposledy hrál za klub Feyenoord.'), shown.join(' | '));
        assert.ok(shown.some(text => text.includes('Nyní působí v klubu Feyenoord jako asistent trenéra a hlavní trenér Feyenoord U16.')), shown.join(' | '));
        assert.ok(shown.includes('[***] je nizozemský fotbalový trenér a bývalý útočník, reprezentant Nizozemska.'), 'stát vidět, odpověď zakrytá');
        assert.ok(shown.includes('S Manchesterem United získal v roce 2013 anglický titul.'), 'klub a letopočet vidět');
        assert.ok(!/Persie|Robin/.test(JSON.stringify(clues)), `${day}: odpověď nikde`);
        assert.ok(!shown.some(text => /\[\*\*\*\][\p{L}\p{N}]|\*{4}/u.test(text)), `${day}: žádné zbytky slov ani zakryté letopočty`);
    }
});

test('openText a openMask: z přísně zakrytého textu se ukáže text zakrytý jen kvůli odpovědi (tvary, odvozeniny), nic napůl', () => {
    const stems = (name, accepted = [name]) => M.answerStemsOf({ name, question: { accepted } });
    const open = (raw, name, accepted) => M.openText(M.strongMask(raw), [raw], stems(name, accepted));
    assert.equal(M.strongMask('Hlavní trenér Feyenoord U16.'), 'Hlavní trenér [***]16.', 'přísné zakrytí rozbilo slovo');
    assert.equal(open('Hlavní trenér Feyenoord U16.', 'Robin van Persie'), 'Hlavní trenér Feyenoord U16.');
    assert.equal(open('Hrál za Real Madrid a Juventus FC v letech 2001–2009.', 'Zinédine Zidane'), 'Hrál za Real Madrid a Juventus FC v letech 2001–2009.');
    // Pojistka: odvozenina a tvar odpovědi uprostřed věty zůstanou zakryté (francouzský u Francie), druh na začátku věty ne
    assert.equal(open('Je to francouzská trikolóra, ve Francii jí říkají tricolore, německá je jiná.', 'Francie', ['Francie', 'Francouzská republika']),
        'Je to [***] trikolóra, ve [***] jí říkají tricolore, německá je jiná.');
    assert.equal(open('Dalekohled na oběžné dráze Země.', 'Hubbleův vesmírný dalekohled'), 'Dalekohled na oběžné dráze Země.');
    // Závorka v názvu je jen rozlišení: Michelangelo u Piety (Michelangelo) zůstane
    assert.equal(open('Dílo od Michelangela Buonarrotiho z let 1498–1500.', 'Pieta', ['Pieta', 'Pieta (Michelangelo)']), 'Dílo od Michelangela Buonarrotiho z let 1498–1500.');
    // Text, který v textech otázky není, zůstane, jak byl
    assert.equal(M.openText('Hrál za [***].', ['Něco jiného.']), 'Hrál za [***].');
});

test('od GENERIC_PHOTO_FROM: obecná fotka (látka, pojem…) hned jako druhá nápověda a ostrá, konkrétní fotka dál až na konec', () => {
    const glukoza = roundData({ topic: 'chemie', category: 'latky', name: 'Glukóza', typeLabel: 'látka' });
    const before = M.buildClues(glukoza, { topicTitle: 'Chemie', day: '2026-12-06' });
    assert.equal(before[before.length - 1].title, 'Ostrá fotka');
    const clues = M.buildClues(glukoza, { topicTitle: 'Chemie', day: M.GENERIC_PHOTO_FROM });
    assert.equal(clues.length, before.length);
    assert.deepEqual(clues[1].parts, [{ type: 'photo', url: glukoza.photoUrl, blur: false }]);
    assert.equal(clues.filter(clue => clue.parts.some(part => part.type === 'photo')).length, 1, 'fotka jen jednou');
    assert.ok(clues.every((clue, index) => clue.n === index + 1));
    const hora = M.buildClues(roundData({ category: 'hora' }), { topicTitle: 'Zeměpis', day: M.GENERIC_PHOTO_FROM });
    assert.equal(hora[hora.length - 1].title, 'Ostrá fotka');
});

// Pohyb na obrazovce (src/input.css, blok „Tajemná otázka: pohyb“): jen u čerstvého tipu (tip.at), podle monotónních hodin od prvního
// vykreslení – překreslení během pohybu naváže (mys-skip-N), po doběhnutí je hned konečný stav; nápověda zazáří jednou; při „omezit pohyb“ nic
test('pohyb: čerstvý tip rozehraje obrazovku jednou, překreslení naváže, „omezit pohyb“ ukáže rovnou konečný stav', () => {
    const h = { photoFrame: (attrs) => `<div ${attrs}></div>`, visualFrame: (spec, id) => `<div id="${id}"></div>`, avatarHtml: () => '<span></span>', xpLine: () => '' };
    const clues = M.buildClues(roundData(), { topicTitle: 'Zeměpis' });
    const performance = globalThis.performance;
    let clock = 1e6;
    Object.defineProperty(performance, 'now', { value: () => clock, configurable: true, writable: true });
    try {
        const motionClasses = (html) => (html.match(/\bmys-[a-z-]+\d*|\bgold-rain\b/g) || []);
        // Špatný tip: zatřese hláškou, čip vyskočí, nejnovější nápověda poprvé zazáří
        const day = '2031-01-05';
        const tippedAt = Date.now();
        const wrong = M.addTip(M.newEntry({}), { text: 'Eiger', correct: false, clues: 3, at: tippedAt });
        const view = { day, shown: 3, clues, entry: wrong, canGuess: true, pointsNow: 6, notice: 'Tohle to není.' };
        const first = M.screenHtml(view, h);
        assert.match(first, /data-mystery-notice[^>]*class="mys-shake /);
        assert.match(first, /<li [^>]*mys-chip-pop[^>]*>.*Eiger<\/li>/);
        assert.match(first, /data-mystery-clue="3"[^>]*class="[^"]*mys-glow/, 'nejnovější nápověda zazáří');
        assert.equal((first.match(/mys-glow/g) || []).length, 1, 'jen jedna');
        assert.doesNotMatch(first, /mys-answer-pop|gold-rain|mys-owl/);
        assert.doesNotMatch(first, /id="mystery-screen"[^>]*fade-in/, 'čerstvý tip obrazovku znovu nevyfaduje');
        assert.doesNotMatch(first, /mys-skip-/);
        // Překreslení po 0,5 s pohyb dovede dál, po 1,6 s je konečný stav (text hlášky a tipy pořád v HTML)
        clock += 500;
        assert.match(M.screenHtml(view, h), /id="mystery-screen"[^>]*mys-skip-5/);
        clock += 1200;
        const settled = M.screenHtml(view, h);
        assert.deepEqual(motionClasses(settled), [], 'po doběhnutí bez pohybu');
        assert.match(settled, /Tohle to není\./);
        assert.match(settled, /Eiger<\/li>/);
        // Stejná nápověda už nezazáří, další ano
        assert.doesNotMatch(M.screenHtml({ ...view, entry: M.addTip(M.newEntry({}), { text: 'Eiger', correct: false, clues: 3, at: tippedAt - 60000 }), notice: '' }, h), /mys-glow/);
        assert.match(M.screenHtml({ ...view, shown: 4, entry: M.newEntry({}), notice: '' }, h), /data-mystery-clue="4"[^>]*mys-glow/);
        assert.match(M.screenHtml({ ...view, day: '2031-01-06', entry: M.newEntry({}), notice: '' }, h), /fade-in/, 'bez čerstvého tipu obrazovka vyjede jako dřív');

        // Vyřešení se 2 nápovědami: sova se vymění, jméno vyskočí, zaprší zlato; se 4 bez deště, rozmazaná fotka se zaostří
        const solvedAt = Date.now();
        const solvedView = (solvedDay, shown, clueCount) => ({ day: solvedDay, shown, clues, name: 'Matterhorn', finished: true,
            entry: M.addTip(M.newEntry({ name: 'Matterhorn' }), { text: 'Matterhorn', correct: true, clues: clueCount, at: solvedAt }) });
        const quick = M.screenHtml(solvedView('2031-01-07', 2, 2), h);
        assert.match(quick, /data-mystery-answer[^>]*mys-answer-pop[^>]*>Matterhorn<\/p>/, 'jméno je v HTML hned');
        assert.match(quick, /data-mystery-owl[\s\S]*sova-dalekohled\.webp[^>]*mys-owl-old[\s\S]*sova-oslava\.webp[^>]*mys-owl-new/);
        assert.equal((quick.match(/class="gold-rain-spark"/g) || []).length, 14);
        assert.match(quick, /<li [^>]*mys-chip-pop mys-chip-late/);
        const blurred = clues.find(clue => clue.parts.some(part => part.type === 'photo' && part.blur));
        const slow = M.screenHtml(solvedView('2031-01-08', blurred.n, blurred.n), h);
        assert.doesNotMatch(slow, /gold-rain/, 'za pozdější nápovědu bez deště');
        assert.match(slow, /data-mystery-focus class="mys-focus[^"]*"[\s\S]*data-mystery-photo="sharp"/, 'rozmazaná fotka se zaostří');
        clock += 1700;
        const later = M.screenHtml(solvedView('2031-01-07', 2, 2), h);
        assert.ok(!later.includes('mys-'), 'po doběhnutí bez pohybu');
        assert.ok(later.includes('sova-oslava.webp') && later.includes('>Matterhorn</p>'));

        // „Omezit pohyb“: žádné třídy pohybu, jen konečný stav
        globalThis.matchMedia = (query) => ({ matches: /reduce/.test(query) });
        const calm = M.screenHtml(solvedView('2031-01-09', 2, 2), h);
        assert.deepEqual(motionClasses(calm), []);
        assert.ok(calm.includes('sova-oslava.webp') && calm.includes('>Matterhorn</p>'));
        assert.deepEqual(motionClasses(M.screenHtml({ ...view, day: '2031-01-10', entry: M.addTip(M.newEntry({}), { text: 'Eiger', correct: false, clues: 3, at: Date.now() }) }, h)), []);
        for (const html of [first, quick, slow, calm]) assert.doesNotMatch(html, /style=/, 'CSP: bez inline stylů');
    } finally {
        delete globalThis.matchMedia;
        delete performance.now;
    }
});
