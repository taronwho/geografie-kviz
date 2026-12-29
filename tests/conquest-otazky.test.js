// Pestrost otázek Dobývání (conquest-otazky.js, data/dobyvani-otazky.json): kolik druhů a různých otázek území má, jak se střídají,
// že se ve hře ani v dalších hrách neopakují a že odpověď nejde poznat z otázky. Hra se skládá stejně jako v aplikaci: paměť
// (conquest-pamet.js) předává použité odpovědi, druhy a obory. Popis: docs/sovicka/168-dobyvani-otazky.md.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('node:child_process');
const C = require('../conquest.js');
const O = require('../conquest-otazky.js');
const core = require('../quiz-core.js');

const root = path.join(__dirname, '..');
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'data', `${name}.json`), 'utf8'));
const TOPICS = ['zemepis', 'vlajky', 'architektura', 'historie', 'literatura', 'hudba', 'umeni', 'film', 'sport', 'fyzika', 'chemie', 'biologie', 'mytologie'];
const extra = read('dobyvani-otazky');
const topics = { ...Object.fromEntries(TOPICS.map(id => [id, read(id).items])), dobyvani: extra };
const MAPS = ['evropa', 'afrika', 'asie', 'amerika', 'cesko'];
const maps = Object.fromEntries(MAPS.map(id => [id, read(`dobyvani-${id}`)]));
const ask = (data, territory, level, seed, avoid = {}, only = null) => C.buildQuestion({ data, territory, level, topics, seed, avoid: { answers: [], forms: [], ...avoid }, only });
const right = (question) => question.choices.find(choice => choice.correct);
const domainOf = (question) => question.domain;

test('data: soubor odpovídá skriptu a je malý', () => {
    execFileSync(process.execPath, ['scripts/build-dobyvani-otazky.mjs', '--overit'], { cwd: root });
    assert.ok(fs.statSync(path.join(root, 'data/dobyvani-otazky.json')).size < 80 * 1024);
});

test('data: fakta mají tři nesprávné možnosti a odpověď není v otázce', () => {
    for (const row of Object.values(extra.fakta).flat()) {
        assert.strictEqual(new Set([row.a, ...row.w]).size, 4, row.q);
        assert.ok(row.q.endsWith('?') && row.q.length <= 90, row.q);
        assert.ok(!core.normalizeText || !row.q.toLowerCase().includes(row.a.toLowerCase()), row.q);
        // Správná možnost není nápadně delší než ostatní
        assert.ok(row.a.length <= Math.max(...row.w.map(text => text.length)) + 13, `${row.q} ${row.a}`);
        assert.ok(TOPICS.concat('jidlo', 'technika', 'geologie').includes(row.t), row.t);
    }
});

test('druhy otázek navíc: čtyři různé možnosti, jedna správná, správná neprozrazuje území', () => {
    const seen = new Set();
    for (const id of MAPS) {
        for (const item of maps[id].t) {
            for (const form of O.FORM_IDS) {
                for (const level of [0, 2]) {
                    const question = ask(maps[id], item.id, level, `druh|${form}|${item.id}|${level}`, {}, form);
                    if (!question || question.form !== form) continue;
                    seen.add(form);
                    const labels = question.choices.map(choice => String(choice.label));
                    const where = `${item.n} ${form}: ${question.prompt} ${labels.join(' | ')}`;
                    assert.strictEqual(labels.length, 4, where);
                    assert.strictEqual(new Set(labels).size, 4, where);
                    assert.strictEqual(question.choices.filter(choice => choice.correct).length, 1, where);
                    assert.ok(/\?$/.test(question.prompt) && !/undefined|null|NaN|…|\.\.\./.test(where), where);
                    assert.ok(question.prompt.length <= 130, where);
                    const answer = String(right(question).label).toLocaleLowerCase('cs');
                    if (answer.length > 3) assert.ok(!question.prompt.toLocaleLowerCase('cs').includes(answer), where);
                }
            }
        }
    }
    assert.deepStrictEqual(O.FORM_IDS.filter(form => !seen.has(form)), []);
});

test('pestrost hry: druh ani obor dvakrát za sebou, žádný druh nepřevládá, nic se neopakuje', () => {
    for (const id of MAPS) {
        const data = maps[id];
        const forms = new Map();
        let total = 0;
        let sameForm = 0;
        let sameDomain = 0;
        let geo = 0;
        let repeats = 0;
        let pairs = 0;
        for (let player = 0; player < 3; player++) {
            const rng = core.createSeededRandom(`pestrost|${id}|${player}`);
            let recent = [];
            // Dvě hry po sobě, v každé 30 otázek na náhodná území
            for (let game = 0; game < 2; game++) {
                const answers = [];
                const used = [];
                const domains = [];
                const kinds = [];
                for (let i = 0; i < 30; i++) {
                    const item = data.t[Math.floor(rng() * data.t.length)];
                    const question = ask(data, item.id, 0, `${player}|${game}|${i}`, { answers: [...answers], forms: used.slice(-4), domains: domains.slice(-4), kinds: kinds.slice(-12), recent });
                    assert.ok(question, `${id} ${item.n}`);
                    const key = C.answerKey(question);
                    assert.ok(!answers.includes(key), `${id}: odpověď ${key} dvakrát v jedné hře`);
                    if (recent.includes(key)) repeats++;
                    if (used.length) {
                        pairs++;
                        if (used[used.length - 1] === question.form) sameForm++;
                        if (domains[domains.length - 1] === domainOf(question)) sameDomain++;
                    }
                    answers.push(key);
                    used.push(question.form);
                    domains.push(domainOf(question));
                    kinds.push(`${question.form}:${question.family}`);
                    forms.set(question.form, (forms.get(question.form) || 0) + 1);
                    if (domainOf(question) === 'geo') geo++;
                    total++;
                }
                recent = answers;
            }
        }
        const share = (count, all = total) => Math.round(1000 * count / all) / 10;
        const top = [...forms].sort((a, b) => b[1] - a[1])[0];
        assert.ok(top[1] / total <= 0.25, `${id}: druh ${top[0]} má ${share(top[1])} %`);
        assert.ok(forms.size >= 14, `${id}: jen ${forms.size} druhů`);
        assert.ok(geo / total <= 0.55, `${id}: zeměpis ${share(geo)} %`);
        assert.ok(sameForm / pairs <= 0.03, `${id}: stejný druh za sebou ${share(sameForm, pairs)} %`);
        assert.ok(sameDomain / pairs <= 0.12, `${id}: stejný obor za sebou ${share(sameDomain, pairs)} %`);
        assert.ok(repeats / total <= 0.12, `${id}: odpověď z minulé hry ${share(repeats)} %`);
    }
});

test('každé území má dost různých otázek', () => {
    for (const id of MAPS) {
        for (const item of maps[id].t) {
            const prompts = new Set();
            const forms = new Set();
            for (let i = 0; i < 60; i++) {
                const question = ask(maps[id], item.id, 0, `zasoba|${i}`);
                assert.ok(question, `${id} ${item.n}`);
                prompts.add(`${question.prompt}|${right(question).label}`);
                forms.add(question.form);
            }
            assert.ok(prompts.size >= 10, `${item.n}: jen ${prompts.size} různých otázek`);
            assert.ok(forms.size >= 5, `${item.n}: jen ${forms.size} druhů`);
        }
    }
});

test('stejné semínko dá stejnou otázku', () => {
    for (const id of MAPS) {
        const item = maps[id].t[3];
        for (let i = 0; i < 10; i++) assert.deepStrictEqual(ask(maps[id], item.id, 1, `s|${i}`), ask(maps[id], item.id, 1, `s|${i}`));
    }
});

test('moře v možnostech se nepřekrývají', () => {
    assert.ok(O.seaClash('Atlantský oceán', 'Severní moře') && O.seaClash('Černé moře', 'Azovské moře'));
    assert.ok(!O.seaClash('Severní moře', 'Karibské moře'));
    for (const [q, seas] of Object.entries(extra.more)) {
        assert.ok(Array.isArray(seas) && seas.length, q);
        const map = MAPS.find(id => maps[id].t.some(item => item.id === q));
        const question = ask(maps[map], q, 0, `more|${q}`, {}, 'more');
        if (!question || question.form !== 'more') continue;
        const wrong = question.choices.filter(choice => !choice.correct).map(choice => choice.label);
        assert.ok(wrong.every(sea => !seas.some(own => O.seaClash(own, sea))), `${question.prompt} ${wrong}`);
    }
});

test('kraj podle okresu v popisu: Pernštejn je v Jihomoravském kraji', () => {
    assert.strictEqual(O.krajFromText('hrad v okrese Brno-venkov'), 'Jihomoravský kraj');
    assert.strictEqual(O.krajFromText('hrad v okrese Karlovy Vary'), 'Karlovarský kraj');
    assert.strictEqual(O.krajFromText('zámek v Česku'), null);
});

test('zásoby otázek stavěné po kouscích (warmPools) jsou stejné jako naráz a přerušená stavba se dokončí', async () => {
    const data = read('dobyvani-cesko');
    const copy = read('dobyvani-cesko');
    let pauses = 0;
    await C.warmPools(copy, topics, { slice: 1, pause: async () => { pauses += 1; }, alive: () => pauses < 5 });
    assert.equal(pauses, 5, 'stavba se dělí na kousky a po zavření hry přestane');
    assert.deepEqual(C.poolsOf(copy, topics), C.poolsOf(data, topics));
});

test('domovský hrad má otázku aspoň úrovně 1 a zpráva nad mapou nemaže tu následující', () => {
    const ui = fs.readFileSync(path.join(root, 'conquest-ui.js'), 'utf8');
    assert.match(ui, /level: Math\.max\(info\.level \|\| 0, info\.home \? 1 : 0\)/);
    assert.match(ui, /if \(shown\) shown\.remove\(\)/);
});
