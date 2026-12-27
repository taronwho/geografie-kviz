// Půlnoční výzva: výběr otázek (pulnoc-vyber.js, docs/sovicka/149-pulnocni-vyzva-revize.md) a silvestrovské otázky (data/pulnoc.json).
// Plán hry (12 otázek, 2–3 silvestrovské, druhy se střídají, témata se neopakují, první čtyři lehké), jen věci z ručního seznamu známých,
// otázky se nevracejí, dokud jsou nové, znění nejvýš dvakrát, kulatá výročí jen ze seznamu a data otázek v pořádku.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Vyber = require('../pulnoc-vyber.js');
const Denni = require('../denni-vyber.js');
const core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const pack = JSON.parse(read('data/pulnoc.json'));
const TOPICS = ['architektura', 'biologie', 'chemie', 'film', 'fyzika', 'geologie', 'historie', 'hudba', 'jidlo', 'literatura', 'mytologie', 'sport', 'technika', 'umeni', 'vlajky', 'zemepis'];

test('plán: 12 otázek, 2–3 silvestrovské v různých třetinách, stejný druh nikdy po sobě, téma jednou, první čtyři lehké', () => {
    const rng = core.createSeededRandom('plan');
    for (let i = 0; i < 2000; i++) {
        const plan = Vyber.plan(TOPICS, rng);
        assert.equal(plan.length, 12);
        const festive = plan.map((entry, slot) => (entry.druh === 'svatecni' ? Math.floor(slot / 4) : -1)).filter(third => third >= 0);
        assert.ok(festive.length >= 2 && festive.length <= 3);
        assert.equal(new Set(festive).size, festive.length, 'každá v jiné třetině hry');
        const topics = plan.map(entry => entry.topic).filter(Boolean);
        assert.equal(new Set(topics).size, topics.length, 'téma jen jednou');
        assert.equal(topics.length, 12 - festive.length);
        plan.forEach((entry, slot) => {
            assert.ok(Vyber.DRUHY.includes(entry.druh));
            if (slot) assert.notEqual(entry.druh, plan[slot - 1].druh, 'stejný druh po sobě');
            if (slot < 4) assert.ok(['popis', 'obraz', 'svatecni'].includes(entry.druh), 'začátek jen lehké druhy');
            if (entry.topic) assert.ok(Vyber.TOPICS_OF[entry.druh].includes(entry.topic));
            assert.equal(entry.uroven, slot < 8 ? 1 : 2);
        });
        const count = (druh) => plan.filter(entry => entry.druh === druh).length;
        assert.ok(count('popis') <= 3 && count('obraz') <= 3 && count('udaj') === 3 && count('cas') >= 1 && count('cas') <= 2, JSON.stringify(plan.map(entry => entry.druh)));
    }
});

test('silvestrovské otázky: úplné, bez dvojí správné možnosti, krátké, různě položené a dost jich je', () => {
    assert.ok(pack.otazky.length >= 60);
    const icons = read('icons.js');
    const ids = new Set();
    for (const question of pack.otazky) {
        assert.ok(!ids.has(question.id), question.id); ids.add(question.id);
        const okruh = pack.okruhy[question.okruh];
        assert.ok(okruh && okruh.nazev, question.okruh);
        assert.match(icons, new RegExp(`['"]${okruh.ikona}['"]`), `ikona ${okruh.ikona}`);
        assert.ok([1, 2].includes(question.uroven));
        const choices = [question.spravne, ...question.spatne];
        assert.equal(new Set(choices.map(text => text.toLowerCase())).size, 4, question.id);
        for (const text of choices) assert.ok(text.length <= 26, `${question.id}: ${text}`);
        assert.ok(question.otazka.length <= 95 && question.otazka.endsWith('?'), question.id);
        assert.ok(question.vysvetleni && question.vysvetleni.length + question.zajimavost.length <= 230, question.id);
        for (const text of [question.otazka, ...choices, question.vysvetleni, question.zajimavost]) {
            assert.doesNotMatch(text, /…|\.\.\.|;|[<>]/, question.id);
            // Co se vylíhne z Novoročního vejce, zůstává překvapení
            assert.doesNotMatch(text, /želv|čtyřlíst|vejce|vejci/i, question.id);
        }
    }
    // Různě položené: žádné dvě otázky nezačínají stejnými čtyřmi slovy víckrát než dvakrát
    const starts = {};
    for (const question of pack.otazky) { const start = question.otazka.split(' ').slice(0, 4).join(' '); starts[start] = (starts[start] || 0) + 1; }
    for (const [start, count] of Object.entries(starts)) assert.ok(count <= 3, `${start}: ${count}×`);
});

test('silvestrovské otázky ve hře: nejdřív nové, v jedné hře různé okruhy, otázky k jednomu roku jen ten Silvestr', () => {
    const rng = core.createSeededRandom('svatek');
    let videne = [];
    const seen = new Set();
    let games = 0;
    while (seen.size < pack.otazky.length && games < 200) {
        games++;
        const used = [];
        for (const slot of [1, 5, 9]) {
            const question = Vyber.festive(pack.otazky, { slot, season: 2026, videne, used, rng });
            const fresh = pack.otazky.some(entry => !seen.has(entry.id) && !used.includes(entry.id));
            if (seen.has(question.id)) assert.ok(!fresh || used.length > 0, 'opakování, až když nic nového není');
            used.push(question.id); seen.add(question.id);
            const key = Vyber.festiveKey(question.id);
            videne = [...videne.filter(entry => entry !== key), key];
        }
        assert.equal(new Set(used.map(id => pack.otazky.find(entry => entry.id === id).okruh)).size, 3, 'různé okruhy');
    }
    assert.ok(games >= Math.floor(pack.otazky.length / 3), `${games} her`);
    for (let i = 0; i < 400; i++) assert.ok(!Vyber.festive(pack.otazky, { slot: i % 12, season: 2027, rng }).rok, 'otázky k roku 2026 jen o Silvestru 2026');
    const round = Vyber.festiveRound(pack.otazky[0], pack.okruhy, rng);
    assert.equal(round.question.choices.filter(choice => choice.correct).length, 1);
    assert.deepEqual([round.topic, round.svatecni, round.name], ['', true, pack.otazky[0].spravne]);
});

test('známost: první dvě třetiny jen úroveň 1 a konec úroveň 2 z ručního seznamu, bez opakování', () => {
    const rng = core.createSeededRandom('znamost');
    const data = JSON.parse(read('data/film.json'));
    const ctx = { topic: { id: 'film', words: { question: 'Co to je?' }, categories: [], questionTitle: () => 'Který film to je?' }, items: data.items };
    const known = Denni.knownItems('film', data.items);
    let videne = [];
    for (let i = 0; i < 120; i++) {
        const uroven = i % 2 ? 2 : 1;
        const list = Vyber.candidates(ctx, { druh: 'popis', uroven }, { day: '2026-12-31', season: 2026, videne, rng });
        assert.ok(list.length > 0);
        for (const { item } of list) {
            assert.equal(Denni.levelOf('film', item.q), uroven, item.n);
            assert.ok(!videne.includes(Vyber.itemKey('film', item.q)));
        }
        videne.push(Vyber.itemKey('film', list[0].item.q));
    }
    // Vyčerpané téma: vrátí se to, co bylo nejdřív
    videne = known.map(item => Vyber.itemKey('film', item.q));
    const again = Vyber.candidates(ctx, { druh: 'popis', uroven: 1 }, { day: '2026-12-31', season: 2026, videne, rng });
    assert.ok(again.length && videne.indexOf(Vyber.itemKey('film', again[0].item.q)) < known.length / 4 + 12);
});

test('znění: „Kdo to je?“ a podobné nejvýš dvakrát za hru a nikdy hned po sobě', () => {
    const wording = (title, type = 'name') => Vyber.wordingOf({ type, title });
    assert.equal(wording('Kdo to je?'), wording('Kdo to je?'));
    assert.equal(wording('Co to je?'), wording('Co je to za sport?'));
    assert.equal(wording('Který film to je?'), wording('Která kapela to je?'));
    assert.notEqual(wording('Kdo to je?'), wording('Co to je?'));
    assert.ok(Vyber.fitsWording('kdo', ['kdo', 'co']));
    assert.ok(!Vyber.fitsWording('kdo', ['co', 'kdo']), 'po sobě');
    assert.ok(!Vyber.fitsWording('kdo', ['kdo', 'co', 'kdo', 'co']), 'potřetí');
});

test('kulatá výročí: jen věci z ručního seznamu, rok sedí s daty a nic ze starověku', () => {
    const list = Object.entries(Vyber.VYROCI[2026]);
    assert.ok(list.length >= 50);
    const files = {};
    for (const [key, text] of list) {
        const [topic, q] = key.split(':');
        files[topic] = files[topic] || JSON.parse(read(`data/${topic}.json`)).items;
        const item = files[topic].find(entry => entry.q === q);
        assert.ok(item, key);
        assert.ok(Denni.levelOf(topic, q) > 0, `${key} ${item.n}`);
        const [, years, what] = text.match(/^(\d+) let od (.+)$/);
        const year = 2026 - Number(years);
        assert.ok(Number(years) % 50 === 0 && year > 1000, text);
        const f = item.f || {};
        const own = what === 'narození' ? f.born : what === 'úmrtí' ? f.died : f.y;
        if (Number.isInteger(own)) assert.equal(own, year, `${item.n}: ${text}`);
    }
    assert.equal(Vyber.jubileeText('film', 'Q188652', 2026), 'V roce 2026 uplynulo 50 let od premiéry.');
    assert.equal(Vyber.jubileeText('film', 'Q188652', 2027), '', 'příští Silvestr má vlastní seznam');
});

test('napojení: moduly a data v index.html, service workeru a nasazení, načtení až při otevření výzvy', () => {
    const html = read('index.html');
    assert.ok(html.indexOf('denni-vyber.js') < html.indexOf('pulnoc-vyber.js') && html.indexOf('pulnoc-vyber.js') < html.indexOf('src="app.js"'));
    for (const file of ['pulnoc-vyber.js', 'pulnoc-ui.js', 'data/pulnoc.json']) assert.ok(read('sw.js').includes(`'${file}'`), file);
    assert.doesNotMatch(html, /data\/pulnoc\.json/);
    assert.match(read('pulnoc-ui.js'), /const open = \(\) => \{[\s\S]{0,300}loadData\(\);\n\s+openModeIntro/);
    // Seznam známých věcí ani výběr jiných her se kvůli výzvě nemění, stejná pravidla otázek jako Kvíz dne
    assert.match(read('app.js'), /\['daily', 'quiz', 'midnight'\]\.includes\(options\.mode \|\| mode\)/);
});

test('údaje: tragédie, sporné údaje, neznámí autoři a názvy prozrazující odpověď se neptají', () => {
    const fair = (topic, q, n, title, answer) => Vyber.fairFact(topic, { q, n }, title, answer);
    assert.equal(fair('historie', 'Q2763', 'Holokaust', 'Ve kterém století se to stalo?', '20. století'), false);
    assert.equal(fair('zemepis', 'Q41150', 'Svatojakubská cesta', 'Ve kterém státě to je?', 'Španělsko'), false);
    assert.equal(fair('architektura', 'Q942102', 'Jeruzalémská synagoga', 'Kdo ji navrhl?', 'Wilhelm Stiassny'), false);
    assert.equal(fair('architektura', 'Q942102', 'Jeruzalémská synagoga', 'Jaký je to sloh?', 'Secese'), true, 'jiný údaj téže věci ano');
    assert.equal(fair('architektura', 'Q48435', 'Sagrada Família', 'Kdo ji navrhl?', 'Antoni Gaudí'), true);
    assert.equal(fair('historie', 'Q1', 'Někdo', 'Ve kterém století nastoupil do úřadu?', '19. století'), false);
    assert.equal(fair('umeni', 'Q1', 'Maroldovo panorama Bitvy u Lipan', 'Kdo to namaloval?', 'Luděk Marold'), false, 'odpověď je v názvu');
    assert.equal(fair('historie', 'Q8479', 'Petr I. Veliký', 'Ve kterém století začal vládnout?', '18. století'), false, 'carem byl už od 17. století');
    assert.equal(fair('biologie', 'Q1', 'Ledňáček říční', 'Do kterého řádu patří?', 'srostloprstí'), false, 'řád, který zná málokdo');
    assert.equal(fair('biologie', 'Q1', 'Kos černý', 'Do kterého řádu patří?', 'pěvci'), true);
    assert.equal(fair('literatura', 'Q1', 'Babička', 'Kdo to napsal?', 'Božena Němcová'), true);
});

test('časové otázky: potkání jen u osobností od roku 1400, tragédie nikde', () => {
    const people = [{ q: 'Q1', b: -624 }, { q: 'Q2', b: 1756 }];
    assert.equal(Vyber.fairTime('literatura', { type: 'meet', subject: 'Q1', ids: ['Q3'] }, people), false);
    assert.equal(Vyber.fairTime('hudba', { type: 'meet', subject: 'Q2', ids: ['Q3'] }, people), true);
    assert.equal(Vyber.fairTime('literatura', { type: 'nomeet', subject: 'Q1', ids: [] }, people), false);
    assert.equal(Vyber.fairTime('literatura', { type: 'born', subject: null, ids: ['Q1', 'Q2'] }, people), true, 'pořadí narození ve starověku jde');
    assert.equal(Vyber.fairTime('historie', { type: 'order', subject: null, ids: ['Q5', 'Q2763'] }, people), false);
    assert.equal(Vyber.fairTime('umeni', { type: 'born', subject: null, ids: ['Q5', 'Q133600'] }, people), false, 'rok narození se jen odhaduje');
    assert.equal(Vyber.fairTime('historie', null, people), false);
});
