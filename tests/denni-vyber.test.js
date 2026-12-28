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

// Jména s + v ručním seznamu (známé věci, které data za známé nemají)
const LISTED = new Set([...fs.readFileSync(path.join(ROOT, 'scripts', 'denni-zname.txt'), 'utf8').matchAll(/(?:^\d:|\|)\s*\+([^|\n]+)/gm)].map(match => match[1].trim()));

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
            assert.ok(item && !item.nq, `${id} ${q}`);
            // Věc, kterou data nemají mezi známými (k), je v seznamu jen schválně (+ v denni-zname.txt) nebo jako vlajka státu
            if (item.k !== 1) assert.ok(id === 'vlajky' ? item.c === 'vlajka' : LISTED.has(item.n), `${id} ${item.n}: není mezi známými`);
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
            assert.ok(item && !item.nq, `${id} ${DAYS[index]}`);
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

test('samozřejmosti: od EASY_FROM se na ně neptá, některé věci jen na jiný údaj než na název, dny předtím beze změny', async () => {
    const { createHash } = require('node:crypto');
    assert.equal(V.EASY_FROM, '2026-12-30');
    const easyAt = DAYS.indexOf(V.EASY_FROM);
    const has = (groups, topic, q) => Boolean(groups[topic] && new Set(groups[topic]).has(q));
    const lib = await import('../scripts/lib/jednoznacnost.mjs');
    let special = 0;
    DAYS.slice(easyAt).forEach((day, offset) => {
        const index = easyAt + offset;
        const asked = [...PLANS[index].map(({ topic, q, slot }) => ({ topic, q, seed: Q.questionSeed(day, slot) })), ...TOPICS.map(topic => ({ topic, q: DAILY[topic][index].q, seed: null }))];
        for (const { topic, q, seed } of asked) {
            assert.ok(!has(Z.EASY, topic, q), `${day} ${topic} ${q}: samozřejmost`);
            if (!has(Z.ONLY_KINDS, topic, q)) continue;
            const ctx = lib.contextOf(topic);
            const { question } = lib.questionFromRng(ctx.byId.get(q), ctx, core.createSeededRandom(seed || (ctx.topic.dailySeed || `mudrlant-${topic}-`) + day), { day });
            assert.notEqual(question.type, 'name', `${day} ${topic} ${q}: ptá se jen na název`);
            special += 1;
        }
    });
    assert.ok(special >= 20, `otázek na jiný údaj ${special}`);
    // Rozehrané dny se nezměnily (otisk výběru Kvízu dne i Dnešních otázek z verze před 28. 12. 2026 odpoledne)
    const print = (index) => createHash('sha256').update(`${PLANS[index].map(entry => entry.topic + entry.q).join()}|${TOPICS.map(id => DAILY[id][index].q).join()}`).digest('hex').slice(0, 16);
    assert.deepEqual([print(0), print(1)], ['289418e96703cd1c', '758aa98ed722ad66']);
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

test('vlajky všech států světa a známá díla Shakespeara, Verna i Čapka jsou v seznamu', () => {
    const flags = DATA.vlajky.items.filter(item => item.c === 'vlajka' && !item.nq);
    assert.ok(flags.length >= 195);
    assert.deepEqual(flags.filter(item => !V.levelOf('vlajky', item.q)).map(item => item.n), []);
    const books = DATA.literatura.items;
    for (const name of ['William Shakespeare', 'Hamlet', 'Romeo a Julie', 'Macbeth', 'Othello', 'Sen noci svatojánské', 'Zkrocení zlé ženy', 'Kupec benátský', 'R.U.R.', 'Babička']) {
        assert.ok(books.some(item => item.n === name && V.levelOf('literatura', item.q)), name);
    }
});

const ctxOf = (id) => {
    const topic = require(`../topics/${id}.js`);
    const { items } = DATA[id];
    return { topic, items, byId: new Map(items.map(item => [item.q, item])) };
};

test('druhy, kde se dalo jen hádat, zůstávají od FROM jen u věcí z ručního seznamu, autor a poloha vždy', () => {
    const before = Q.addDays(V.FROM, -1);
    const special = (type) => ({ topic: { specialQuestion: () => ({ type, choices: [] }) } });
    for (const type of V.GUESS_KINDS) {
        assert.equal(V.specialQuestion({ q: 'Q0' }, special(type), Math.random, V.FROM), null, type);
        const known = [...(Z.KINDS[type] || [])];
        if (known.length) assert.equal(V.specialQuestion({ q: known[0] }, special(type), Math.random, V.FROM).type, type, `${type} u známé věci`);
        assert.equal(V.specialQuestion({ q: 'Q0' }, special(type), Math.random, before).type, type, `${type} dřív`);
        assert.equal(V.specialQuestion({ q: 'Q0' }, special(type), Math.random).type, type, `${type} v ostatních hrách`);
    }
    for (const type of ['location', 'author', 'symbol', 'director']) assert.equal(V.specialQuestion({ q: 'Q0' }, special(type), Math.random, V.FROM).type, type);
    assert.equal(V.specialQuestion({}, { topic: {} }, Math.random, V.FROM), null);
    // Druhy opravdu existují v tématech (přejmenovaný druh by se přestal vynechávat) a každá věc z ručního seznamu je i mezi známými
    const source = TOPICS.map(id => fs.readFileSync(path.join(ROOT, 'topics', `${id}.js`), 'utf8')).join('\n');
    for (const type of [...V.GUESS_KINDS, 'decade']) assert.match(source, new RegExp(`type: '${type}'`), type);
    for (const type of Object.keys(Z.KINDS)) {
        assert.ok(V.GUESS_KINDS.has(type), type);
        for (const q of Z.KINDS[type]) assert.ok(TOPICS.some(id => V.levelOf(id, q)), `${type} ${q}: není mezi známými`);
    }
});

test('řád jen u savců, ptáků, hmyzu a plazů, písmo jazyka odpovídá dnešku', () => {
    const bio = ctxOf('biologie');
    const asked = new Set();
    for (const item of V.knownItems('biologie', bio.items)) {
        for (let seed = 0; seed < 4; seed++) {
            const question = V.specialQuestion(item, bio, core.createSeededRandom(`${item.q}|${seed}`), V.FROM);
            if (question && question.type === 'taxon') asked.add(item.c);
        }
    }
    assert.deepEqual([...asked].sort(), ['hmyz', 'plazi', 'ptaci', 'savci']);
    const script = (name) => DATA.literatura.items.find(item => item.n === name && item.c === 'jazyky').f.scr[0];
    assert.deepEqual(['Kazaština', 'Tamilština', 'Romština', 'Kurdština', 'Mongolština'].map(script), ['cyrilice', 'tamilské písmo', 'latinka', 'latinka', 'cyrilice']);
});

test('desetiletí: možnosti jdou ob jedno, správné je mezi nimi, žádné v budoucnosti a stejně na všech zařízeních', () => {
    const places = [0, 0, 0, 0];
    let count = 0;
    for (const id of ['film', 'technika', 'fyzika']) {
        const ctx = ctxOf(id);
        for (const item of V.knownItems(id, ctx.items)) {
            for (let seed = 0; seed < 3; seed++) {
                const question = V.specialQuestion(item, ctx, core.createSeededRandom(`${item.q}|${seed}`), DAYS[seed * 50]);
                if (!question || question.type !== 'decade') continue;
                const decades = question.choices.map(choice => Number(choice.id.replace('desetileti-', '')));
                assert.equal(decades.length, 4, item.n);
                assert.deepEqual(decades.map((decade, index) => decade - decades[0]), [0, 20, 40, 60], `${item.n}: ${decades}`);
                assert.ok(decades[3] <= Number(DAYS[seed * 50].slice(0, 4)), `${item.n}: ${decades}`);
                assert.equal(question.choices.filter(choice => choice.correct).length, 1);
                assert.ok(!Z.NO_DECADE.has(item.q), item.n);
                assert.deepEqual(V.specialQuestion(item, ctx, core.createSeededRandom(`${item.q}|${seed}`), DAYS[seed * 50]), question);
                places[question.choices.findIndex(choice => choice.correct)] += 1;
                count += 1;
            }
        }
    }
    // Místo správné možnosti nic neprozradí (nové věci končí dnešním desetiletím, proto není rozdělení úplně rovné)
    assert.ok(count >= 200, `otázek ${count}`);
    for (const place of places) assert.ok(place >= count * 0.1, `místa ${places}`);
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
