// Víkendový kvíz od 1. 1. 2027 (docs/sovicka/148-vikendovy-kviz-zname-veci.md): okruhy, ručně psané otázky (scripts/vikend →
// data/vikend) a výběr deseti otázek. Hlídá přání hráče z 27. 12. 2026 u všech víkendů let 2027 a 2028: aspoň pět druhů otázek,
// stejné znění nejvýš třikrát, stejný druh nikdy dvakrát po sobě, známé věci a nic, co má ve stejném týdnu Kvíz dne nebo Dnešní otázky.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const Weekend = require('../weekend.js');
const Vyber = require('../vikend-vyber.js');
const Otazka = require('../vikend-otazka.js');
const W = require('../weekend-quiz.js');
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const bankOf = (topic) => JSON.parse(read(`data/vikend/${topic}.json`));
const TOPICS = Object.keys(Vyber.OKRUHY);
const LAST = '2028-12-29';
const lib = import('../scripts/lib/vikend.mjs');
// Všechny víkendy let 2027 a 2028 sestavené stejně jako ve hře (jednou pro všechny testy)
let all = null;
const weekends = async () => { const { fridays, roundsOn } = await lib; return all || (all = fridays(Vyber.FROM, LAST).map(friday => roundsOn(friday))); };
const plain = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

test('okruhy: každé téma víkendu jich má šest nebo sedm, názvy se neopakují a okruh se vrátí až po projití všech', async () => {
    const { fridays } = await lib;
    const labels = new Set();
    for (const topic of TOPICS) {
        assert.ok(W.ORDER[topic], topic);
        assert.ok(Vyber.OKRUHY[topic].length >= 6, topic);
        for (const { key, label } of Vyber.OKRUHY[topic]) {
            assert.ok(label && label.length <= 40, `${topic}/${key}: ${label}`);
            assert.ok(!labels.has(label), `${label} jen jednou`);
            labels.add(label);
            assert.equal(Vyber.labelOf(topic, key), label);
        }
    }
    assert.equal(labels.size, 105);
    const seen = new Map();
    for (const friday of fridays(Vyber.FROM, '2030-12-27')) {
        const topic = Weekend.topicOf(friday);
        const okruh = Vyber.okruhOf(friday, topic);
        const id = `${topic}/${okruh.key}`;
        if (seen.has(id)) assert.ok((Date.parse(friday) - Date.parse(seen.get(id))) / 864e5 >= 90 * 7, `${id} se vrátil dřív než za 90 týdnů`);
        seen.set(id, friday);
    }
    assert.equal(seen.size, 105, 'do konce roku 2030 se vystřídají všechny okruhy');
    assert.equal(Vyber.okruhOf('2026-12-25', 'fyzika'), null, 'starší víkendy vybírá weekend-quiz.js');
    assert.equal(Vyber.applies('2026-12-25'), false);
    assert.equal(Vyber.applies('2027-01-01'), true);
});

test('data/vikend odpovídají zdrojům ve scripts/vikend (node scripts/build-vikend.js)', () => {
    assert.doesNotThrow(() => execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-vikend.js'), '--kontrola'], { cwd: ROOT, stdio: 'pipe' }));
});

test('ručně psané otázky: čtyři různé možnosti, vysvětlení a nápověda, které odpověď neprozradí', () => {
    for (const topic of TOPICS) {
        const bank = bankOf(topic);
        assert.deepEqual(Object.keys(bank.okruhy).sort(), Vyber.OKRUHY[topic].map(okruh => okruh.key).sort(), topic);
        const titles = new Set();
        for (const [key, okruh] of Object.entries(bank.okruhy)) {
            const own = okruh.otazky.filter(row => row.k !== 'rada');
            assert.ok(own.length >= 8, `${topic}/${key}: ${own.length} ručně psaných otázek`);
            assert.ok(new Set(own.map(row => row.k)).size >= 5, `${topic}/${key}: aspoň pět druhů`);
            assert.ok(okruh.otazky.some(row => row.k === 'rada'), `${topic}/${key}: má Seřaď`);
            for (const row of okruh.otazky) {
                const where = `${topic}/${key}: ${row.t}`;
                assert.ok([1, 2].includes(row.l), where);
                if (row.k === 'rada') {
                    assert.equal(new Set(row.r.map(one => one[0])).size, 4, where);
                    assert.equal(new Set(row.r.map(one => one[1])).size, 4, `${where}: různé popisky`);
                    assert.ok(row.d, where);
                    continue;
                }
                assert.ok(Vyber.KINDS[row.k], `${where}: druh ${row.k}`);
                assert.ok(!titles.has(row.t), `${where} je v tématu dvakrát`);
                titles.add(row.t);
                assert.equal(row.o.length, 4, where);
                assert.equal(new Set(row.o.map(plain)).size, 4, `${where}: různé možnosti`);
                assert.ok(row.v && row.n, where);
                assert.match(row.t, /\?$/, where);
                assert.ok(!plain(row.n).includes(plain(row.o[0])) || plain(row.o[0]).length < 3, `${where}: nápověda prozrazuje odpověď`);
                for (const text of [row.t, row.v, row.n, ...row.o]) assert.doesNotMatch(text, /…|\.\.\.|;/, where);
            }
        }
    }
});

test('víkendy 2027 a 2028: deset otázek, aspoň pět druhů, znění nejvýš třikrát, druh nikdy dvakrát po sobě, od snadnějších', async () => {
    const list = await weekends();
    assert.equal(list.length, 105);
    for (const { friday, topic, okruh, rounds } of list) {
        const where = `${friday} ${topic}/${okruh.key}`;
        assert.equal(rounds.length, W.QUESTIONS, where);
        assert.ok(new Set(rounds.map(round => round.kind)).size >= 5, `${where}: druhy ${rounds.map(round => round.kind)}`);
        const titles = {};
        for (const { title } of rounds) titles[title] = (titles[title] || 0) + 1;
        assert.ok(Math.max(...Object.values(titles)) <= 3, `${where}: ${JSON.stringify(titles)}`);
        for (let i = 1; i < rounds.length; i++) assert.notEqual(rounds[i].kind, rounds[i - 1].kind, `${where}: otázky ${i} a ${i + 1} mají stejný druh`);
        // Od snadnějších po těžší. Kvůli střídání druhů smí jedna těžší otázka předběhnout, začíná se ale vždy snadnou
        const levels = rounds.map(round => round.entry.level);
        assert.equal(levels[0], 1, `${where}: první otázka je snadná`);
        assert.ok(levels.filter((level, i) => i && level < levels[i - 1]).length <= 1, `${where}: obtížnost ${levels}`);
        assert.ok(levels.filter(level => level === 1).length >= 3 && levels.filter(level => level === 2).length >= 3, `${where}: obtížnost ${levels}`);
        assert.ok(rounds.filter(round => round.kind === 'mapa').length <= 3, `${where}: mapy`);
        assert.ok(rounds.filter(round => round.kind === 'rada').length <= 1, `${where}: Seřaď`);
        assert.ok(rounds.filter(round => round.entry.own).length >= 6, `${where}: ručně psaných aspoň šest`);
    }
});

test('víkendy 2027 a 2028: známé věci, jediná správná odpověď, žádná odpověď dvakrát a nic z Kvízu dne ani Dnešních otázek', async () => {
    const { bannedOn } = await lib;
    for (const { friday, topic, okruh, rounds } of await weekends()) {
        const where = `${friday} ${topic}/${okruh.key}`;
        const banned = bannedOn(friday, topic);
        const answers = rounds.filter(round => round.kind !== 'rada').map(round => plain(round.answer));
        // Stejná odpověď dvakrát jen u čísel a letopočtů (kolik ≠ kdy)
        assert.equal(new Set(answers).size, answers.length, `${where}: ${answers}`);
        const used = rounds.filter(round => !round.entry.own).map(round => round.entry.q);
        assert.equal(new Set(used).size, used.length, where);
        for (const round of rounds) {
            const at = `${where}: ${round.title} (${round.entry.q || round.entry.key})`;
            for (const q of round.entry.ids || [round.entry.q].filter(Boolean)) assert.ok(!banned.has(q), `${at} je v okolních dnech v denních otázkách`);
            if (round.entry.own || round.kind === 'mapa') continue;
            assert.equal(round.kind, round.entry.kind, `${at}: naplánovaný druh nejde u položky sestavit`);
            assert.equal(round.wrong.length, 3, at);
            assert.equal(new Set([round.answer, ...round.wrong]).size, 4, at);
            assert.ok(!round.ambiguous, `${at}: nejednoznačná`);
            assert.ok(round.text || round.image || round.showName, `${at}: bez popisu i obrázku`);
        }
    }
});

test('výběr: stejný pro všechny, bez dat okruhu nic, zakázané věci se nahradí a podruhé okruh začne jinými otázkami', () => {
    const bank = bankOf('geologie');
    const first = Vyber.planFor('2027-01-01', 'geologie', bank);
    assert.deepEqual(Vyber.planFor('2027-01-01', 'geologie', bank), first);
    assert.equal(first.plan.length, 10);
    assert.equal(Vyber.planFor('2027-01-01', 'geologie', { okruhy: {} }), null);
    assert.equal(Vyber.planFor('2026-12-18', 'architektura', bankOf('architektura')), null);
    const used = first.plan.filter(entry => !entry.own).map(entry => entry.q);
    assert.ok(used.length >= 2);
    const other = Vyber.planFor('2027-01-01', 'geologie', bank, new Set(used));
    assert.equal(other.plan.length, 10);
    for (const entry of other.plan) if (!entry.own) assert.ok(!used.includes(entry.q));
    // Druhé kolo okruhu (asi za dva roky)
    let again = '2027-01-08';
    while (Weekend.topicOf(again) !== 'geologie' || Vyber.okruhOf(again).key !== first.okruh.key) again = new Date(Date.parse(again) + 7 * 864e5).toISOString().slice(0, 10);
    assert.equal(Vyber.okruhOf(again).round, 1);
    const second = Vyber.planFor(again, 'geologie', bank);
    const same = second.plan.filter(entry => first.plan.some(one => one.key === entry.key)).length;
    assert.ok(same <= 6, `druhé kolo opakuje ${same} otázek z deseti`);
});

test('uložená otázka: značku má jen nová podoba, ručně psaná otázka jde zobrazit a vyhodnotit jako ostatní', async () => {
    assert.equal(Otazka.marked(null), false);
    assert.equal(Otazka.marked({ topic: 'geologie', id: 'Q1' }), false, 'otázka starší verze aplikace');
    assert.equal(Otazka.marked(Otazka.mark({ id: 'Q1' })), true);
    assert.equal(Otazka.isOwn(Otazka.mark({ id: 'Q1' })), false);
    const { rounds } = (await weekends())[0];
    const own = rounds.find(round => round.entry.own && round.kind !== 'rada').data;
    assert.equal(Otazka.isOwn(own), true);
    assert.equal(own.question.choices.length, 4);
    assert.equal(own.question.choices.filter(choice => choice.correct).length, 1);
    assert.equal(own.question.answerLabel, own.question.choices.find(choice => choice.correct).label);
    assert.ok(own.question.type.length <= 24);
    assert.ok(JSON.stringify(own).length < 20000);
    const rada = rounds.find(round => round.kind === 'rada').data;
    assert.equal(Otazka.isOwn(rada), false, 'Seřaď kreslí numeric-questions.js');
    assert.equal(rada.numeric.kind, 'order');
    const sorted = rada.numeric.order.map(index => rada.numeric.items[index].value);
    assert.deepEqual(sorted, [0, 1, 2, 3]);
    assert.notDeepEqual(rada.numeric.order, [0, 1, 2, 3], 'nikdy rovnou správně');
    const h = { esc: String, art: () => '', card: 'karta', cardTitle: '', style: { text: '' }, known: () => true };
    for (const html of [Otazka.panelHtml(own, h, false), Otazka.panelHtml(own, h, true), Otazka.resultHtml(own, h)]) assert.doesNotMatch(html, /style=|<script|…|\.\.\./);
    assert.match(Otazka.panelHtml(own, h, true), /data-vikend-hint/);
    assert.doesNotMatch(Otazka.panelHtml(own, h, false), /data-vikend-hint/);
    assert.ok(Otazka.resultHtml(own, h).includes(own.question.title));
});

test('zapojení: moduly jsou v index.html, sw.js, pages.yml a Tailwindu před ovladačem, data se stahují až při hraní', () => {
    const html = read('index.html');
    for (const file of ['vikend-vyber.js', 'vikend-otazka.js']) {
        const name = file.replace(/\./g, '\\.');
        assert.match(html, new RegExp(`<script src="${name}" defer></script>`));
        assert.match(read('sw.js'), new RegExp(`'${name}'`));
        assert.match(read('.github/workflows/pages.yml'), new RegExp(`\\b${name}\\b`));
        assert.match(read('tailwind.config.js'), new RegExp(`\\./${name}`));
        assert.ok(html.indexOf(`src="${file}"`) < html.indexOf('src="weekend-quiz-ui.js"'), file);
        assert.doesNotMatch(read(file), /setAttribute\(\s*['"]style|<script|style="/, file);
    }
    assert.ok(html.indexOf('src="denni-vyber.js"') < html.indexOf('src="vikend-otazka.js"'));
    assert.doesNotMatch(read('sw.js'), /data\/vikend/, 'otázky okruhů se do první instalace nestahují');
    assert.match(readSource('app.js'), /data\/vikend\/\$\{/);
});
