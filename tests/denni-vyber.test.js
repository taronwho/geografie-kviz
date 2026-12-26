// Známé věci Kvízu dne a Dnešních otázek (denni-vyber.js, denni-zname.js, docs/sovicka/127-kviz-dne-zname-veci.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const V = require('../denni-vyber.js');
const Z = require('../denni-zname.js');
const Q = require('../daily-quiz.js');
const Mystery = require('../mystery-zname.js');
const core = require('../quiz-core.js');

const GROUPS = [['zemepis', 'vlajky', 'historie', 'mytologie'], ['biologie', 'geologie', 'chemie', 'fyzika', 'technika'], ['umeni', 'architektura', 'hudba', 'literatura', 'film', 'sport', 'jidlo']];
const TOPICS = GROUPS.flat();
const DATA = Object.fromEntries(TOPICS.map(id => [id, { items: JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${id}.json`), 'utf8')).items, categories: require(`../topics/${id}.js`).categories.map(entry => entry.key) }]));
// Data tak, jak je zařízení dostane pokaždé znovu (nová pole, takže se nic nebere z mezipaměti rozvrhů)
const fresh = () => { const copies = {}; return (id) => copies[id] || (copies[id] = { items: DATA[id].items.slice(), categories: DATA[id].categories }); };
const DAYS = Array.from({ length: 400 }, (_, index) => Q.addDays(V.FROM, index));
const dataOf = fresh();
const PLANS = DAYS.map(day => Q.planDay(day, GROUPS, dataOf));
const DAILY = Object.fromEntries(TOPICS.map(id => [id, DAYS.map(day => V.dailyPick(id, day, dataOf(id).items))]));

test('seznam známých věcí: vygenerovaný soubor sedí, každé téma má zásobu, jen známé položky a každá jen jednou', () => {
    execFileSync('node', [path.join(ROOT, 'scripts', 'build-denni-zname.js'), '--kontrola'], { stdio: 'pipe' });
    const seen = new Set();
    for (const id of TOPICS) {
        const { 1: easy, 2: rest } = Z.KNOWN[id];
        const byId = new Map(DATA[id].items.map(item => [item.q, item]));
        assert.ok(easy.size >= 60 && easy.size + rest.size >= 190, `${id}: ${easy.size} + ${rest.size}`);
        for (const q of [...easy, ...rest]) {
            const item = byId.get(q);
            assert.ok(item && item.k === 1 && !item.nq, `${id} ${q}`);
            assert.ok(!(easy.has(q) && rest.has(q)), `${id} ${item.n}: ve dvou úrovních`);
            if (id !== 'vlajky') { assert.ok(!seen.has(q), `${id} ${item.n}: ve dvou tématech`); seen.add(q); }
            assert.equal(V.levelOf(id, q), easy.has(q) ? 1 : 2);
        }
        // Věci z Tajemné otázky (hráč je tam píše sám, bez možností) jsou skoro všechny i tady, jen v jednom z témat
        const known = [...Mystery.KNOWN[id]].filter(q => byId.has(q));
        const missing = known.filter(q => !TOPICS.some(other => V.levelOf(other, q)));
        assert.ok(missing.length <= known.length * 0.05, `${id}: chybí ${missing.map(q => byId.get(q).n).join(', ')}`);
    }
});

test('Kvíz dne: čtyři otázky z věcí, které zná skoro každý, zbytek ze známých, a víc než rok bez brzkého opakování', () => {
    const last = new Map();
    PLANS.forEach((plan, index) => {
        assert.deepEqual(plan.map(entry => V.levelOf(entry.topic, entry.q)), V.QUIZ_TIERS.map(tier => tier + 1), DAYS[index]);
        assert.equal(new Set(plan.map(entry => entry.topic)).size, 10);
        for (const { topic, q } of plan) {
            const key = `${topic}:${q}`;
            if (last.has(key)) assert.ok(index - last.get(key) >= 60, `${DAYS[index]} ${key} po ${index - last.get(key)} dnech`);
            last.set(key, index);
        }
    });
    // Skoro vše jen jednou: za 400 dní se vrátí nejvýš osmina otázek
    assert.ok(last.size >= 3500, `různých věcí ${last.size}`);
});

test('Dnešní otázky: jen ze seznamu známých věcí, bez opakování aspoň 90 dní a všechny kategorie', () => {
    for (const id of TOPICS) {
        const last = new Map();
        DAILY[id].forEach((item, index) => {
            assert.ok(item && item.k === 1 && !item.nq, `${id} ${DAYS[index]}`);
            assert.ok(V.levelOf(id, item.q), `${id} ${item.n} není v seznamu`);
            if (last.has(item.q)) assert.ok(index - last.get(item.q) >= 90, `${id} ${item.n} po ${index - last.get(item.q)} dnech`);
            last.set(item.q, index);
        });
        const known = V.knownItems(id, DATA[id].items);
        const big = [...new Set(known.map(item => item.c))].filter(key => known.filter(item => item.c === key).length >= 6);
        const used = new Set(DAILY[id].map(item => item.c));
        assert.deepEqual(big.filter(key => !used.has(key)), [], `${id}: kategorie, které se neobjevily`);
        // Žádná kategorie nejde víc než třikrát za sebou
        DAILY[id].forEach((item, index) => assert.ok(index < 3 || ![1, 2, 3].every(back => DAILY[id][index - back].c === item.c), `${id} ${DAYS[index]}: ${item.c} čtyřikrát za sebou`));
    }
});

test('stejná věc není v Kvízu dne a v Dnešních otázkách blíž než APART dní', () => {
    PLANS.forEach((plan, index) => plan.forEach(({ topic, q }) => {
        for (let shift = -V.APART; shift <= V.APART; shift++) {
            const item = DAILY[topic][index + shift];
            assert.ok(!item || item.q !== q, `${DAYS[index]} ${topic} ${q}: Dnešní otázka ${shift} dní`);
        }
    }));
});

test('výběr závisí jen na dni a datech: jiné zařízení, jiný den začátku a jiné pořadí témat dají totéž', () => {
    for (const index of [0, 37, 211]) {
        const other = fresh();
        assert.deepEqual(Q.planDay(DAYS[index], GROUPS, other), PLANS[index]);
        for (const id of ['vlajky', 'geologie', 'biologie']) assert.equal(V.dailyPick(id, DAYS[index], other(id).items).q, DAILY[id][index].q);
    }
    // Jen část dne (hra načítá témata postupně)
    assert.deepEqual(Q.planDay(DAYS[37], GROUPS, fresh(), 4), PLANS[37].slice(0, 5));
});

test('dny před FROM a data bez seznamu vybírá dosavadní pravidlo', () => {
    const before = Q.addDays(V.FROM, -1);
    assert.equal(V.applies(before), false);
    assert.equal(V.dailyPick('biologie', before, DATA.biologie.items), null);
    assert.deepEqual(Q.slotsFor(before, GROUPS).map(slot => slot.tier), Q.DIFFICULTY);
    assert.deepEqual(Q.slotsFor(V.FROM, GROUPS).map(slot => slot.tier), V.QUIZ_TIERS);
    const tiny = { items: Array.from({ length: 40 }, (_, i) => ({ q: `Q9${i}`, n: `Věc ${i}`, c: 'a', k: 1 })), categories: ['a'] };
    assert.equal(V.dailyPick('biologie', V.FROM, tiny.items), null);
    assert.equal(V.tiersOf('biologie', tiny.items), null);
    assert.ok(Q.planDay(V.FROM, [['biologie']], () => tiny)[0].q, 'vymyšlená data hrají dál');
});

test('hádací druhy otázek (desetiletí, studio, vzorec) od FROM nahradí otázka na název', () => {
    const special = (type) => ({ topic: { specialQuestion: () => ({ type }) } });
    const before = Q.addDays(V.FROM, -1);
    for (const type of V.GUESS_KINDS) {
        assert.equal(V.specialQuestion({}, special(type), Math.random, V.FROM), null, type);
        assert.deepEqual(V.specialQuestion({}, special(type), Math.random, before), { type }, `${type} dřív`);
        assert.deepEqual(V.specialQuestion({}, special(type), Math.random), { type }, `${type} v ostatních hrách`);
    }
    for (const type of ['location', 'author', 'symbol']) assert.deepEqual(V.specialQuestion({}, special(type), Math.random, V.FROM), { type });
    assert.equal(V.specialQuestion({}, { topic: {} }, Math.random, V.FROM), null);
    // Druhy opravdu existují v tématech (přejmenovaný druh by se přestal vynechávat)
    const source = TOPICS.map(id => fs.readFileSync(path.join(ROOT, 'topics', `${id}.js`), 'utf8')).join('\n');
    for (const type of V.GUESS_KINDS) assert.match(source, new RegExp(`type: '${type}'`), type);
});

test('Časové souvislosti v Kvízu dne od FROM: jen narození, setkání a pořadí, jen známé věci a zřetelné odstupy', () => {
    const Time = require('../time-questions.js');
    Time.setIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'souvislosti.json'), 'utf8')));
    let count = 0;
    for (let index = 0; index < 120; index++) {
        const plan = PLANS[index];
        for (const slot of Time.quizSlots(DAYS[index], plan.map(entry => entry.topic))) {
            const { topic, q } = plan[slot];
            const { items } = DATA[topic];
            const ctx = { topic: require(`../topics/${topic}.js`), items, byId: new Map(items.map(item => [item.q, item])) };
            const planned = Time.quizPlan(Q.questionSeed(DAYS[index], slot), ctx, ctx.byId.get(q));
            if (!planned) continue;
            count += 1;
            assert.ok(V.TIME_TYPES.includes(planned.type), planned.type);
            for (const id of [planned.subject, ...planned.ids].filter(Boolean)) assert.ok(TOPICS.some(other => V.levelOf(other, id)), `${DAYS[index]} ${id}: není mezi známými`);
        }
    }
    assert.ok(count >= 100, `otázek ${count}`);
});

test('modul nesahá na zařízení ani na síť', () => {
    const source = fs.readFileSync(path.join(ROOT, 'denni-vyber.js'), 'utf8');
    assert.doesNotMatch(source, /document|localStorage|fetch\(|Math\.random|Date\.now/);
    assert.equal(typeof core.hashText, 'function');
});
