// Dobývání: paměť otázek (conquest-pamet.js). Zapisuje se až zodpovězená otázka, otázka zavřená tlačítkem Zpět na místě čeká (i po zavření
// aplikace a s možnostmi odebranými 50/50), poškozené úložiště nevadí. A malá území: než se odpověď zopakuje, přijde otázka ze sousedství.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Pamet = require('../conquest-pamet.js');
const C = require('../conquest.js');

const ROOT = path.join(__dirname, '..');
const question = (answer, extra = {}) => ({ kind: 'mudrlant', form: 'text', prompt: 'Co popis popisuje?', choices: [{ label: answer, correct: true }, { label: 'Něco jiného' }], ...extra });
const device = (start = {}) => {
    const data = { ...start };
    const storage = { getItem: (key) => (key in data ? data[key] : null), setItem: (key, value) => { data[key] = String(value); } };
    return { data, open: () => Pamet.create({ storage: () => storage, answerKey: C.answerKey }) };
};
const AT = Pamet.placeOf('Q214', 0, 'attack');
const HOME = Pamet.placeOf('Q213', 1, 'fortify');

test('otázka zavřená tlačítkem Zpět na místě čeká, i po novém otevření aplikace; zapíše se až odpovědí', () => {
    const phone = device();
    const first = phone.open();
    first.pin('g-1', AT, question('Bratislava'));
    assert.deepEqual(first.asked('g-1', AT), { answers: [], recent: [], forms: [], domains: [], kinds: [], count: 0 }, 'nezodpovězená se nepočítá a semínko se nemění');
    const again = phone.open();
    assert.equal(again.pinned('g-1', AT).question.choices[0].label, 'Bratislava');
    assert.equal(again.pinned('g-1', HOME), null, 'jinde nečeká nic');
    assert.equal(again.pinned('g-2', AT), null);
    assert.deepEqual(again.asked('g-1', HOME).answers, [C.answerKey(question('Bratislava'))], 'na jiném místě se stejná odpověď nenabídne');
    again.remember('g-1', question('Bratislava'), AT);
    assert.equal(again.pinned('g-1', AT), null, 'po odpovědi přijde nová');
    assert.deepEqual([again.asked('g-1', AT).count, again.asked('g-1', AT).forms], [1, ['text']]);
});

test('50/50 u zavřené otázky zůstane použitá; území s jinou hradbou nebo jiným druhem tahu je jiné místo, stavby mají jedno', () => {
    const memory = device().open();
    memory.pin('g-1', AT, question('Praha'), [1]);
    assert.deepEqual(memory.pinned('g-1', AT).removed, [1]);
    memory.pin('g-1', AT, question('Praha'));
    assert.equal(memory.pinned('g-1', AT).removed, null);
    assert.notEqual(Pamet.placeOf('Q214', 1, 'attack'), AT);
    assert.equal(Pamet.placeOf('Q214', 0, 'tower'), Pamet.placeOf('Q214', 0, 'mine'));
    assert.equal(Pamet.placeOf('Q214', 0, 'fortify'), Pamet.placeOf('Q214', 0, 'mine'), 'výběrem jiné stavby se otázka nezmění');
});

test('úložiště: starý zápis bez čekajících otázek, poškozená data, plné úložiště a soukromé okno; čekající otázky jen v posledních hrách', () => {
    const old = device({ [Pamet.KEY]: JSON.stringify({ 'g-1': { a: ['praha'], f: ['text'], t: 1 }, 'g-2': 'x', 'g-3': { a: 5, p: [1] } }) }).open();
    assert.deepEqual(old.asked('g-1'), { answers: ['praha'], recent: [], forms: ['text'], domains: [], kinds: [], count: 1 });
    assert.deepEqual([old.asked('g-2').count, old.asked('g-3').count, old.pinned('g-3', AT)], [0, 0, null]);
    assert.equal(device({ [Pamet.KEY]: '{rozbité' }).open().asked('g-1').count, 0);
    const none = Pamet.create({ storage: () => null, answerKey: C.answerKey });
    none.pin('g-1', AT, question('Praha'));
    assert.equal(none.pinned('g-1', AT), null);
    const full = Pamet.create({ storage: () => ({ getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } }), answerKey: C.answerKey });
    assert.doesNotThrow(() => full.pin('g-1', AT, question('Praha')));
    const phone = device();
    const memory = phone.open();
    const real = Date.now;
    let now = 1000;
    Date.now = () => (now += 1);
    try { for (let i = 0; i < 25; i++) for (let k = 0; k < 9; k++) memory.pin(`g-${i}`, `Q${k}|0|attack`, question(`Věc ${k}`)); } finally { Date.now = real; }
    const saved = JSON.parse(phone.data[Pamet.KEY]);
    assert.equal(Object.keys(saved).length, 20);
    assert.equal(Object.keys(saved['g-24'].p).length, Pamet.PINS);
    assert.ok(memory.pinned('g-24', 'Q8|0|attack') && !memory.pinned('g-24', 'Q0|0|attack'), 'zůstanou nejnovější');
    assert.equal(Object.values(saved).filter(row => row.p).length, 5);
});

test('malé území: než by se odpověď opakovala, přijde otázka ze sousedního území a záhlaví řekne kterého', async () => {
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'dobyvani-afrika.json'), 'utf8'));
    const topics = Object.fromEntries(['zemepis', 'vlajky', 'architektura', 'historie', 'literatura', 'hudba', 'umeni', 'film', 'sport', 'fyzika', 'chemie', 'biologie', 'mytologie']
        .map(id => { const file = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${id}.json`), 'utf8')); return [id, Array.isArray(file) ? file : file.items]; }));
    const gambie = data.t.find(item => item.n === 'Gambie');
    const avoid = { answers: [], forms: [] };
    let near = null;
    for (let k = 0; k < 15; k++) {
        const next = await C.prepareQuestion({ data, territory: gambie.id, level: k % 2, topics, seed: `z|${k}`, avoid });
        const key = C.answerKey(next);
        assert.ok(!avoid.answers.includes(key), `${k + 1}. otázka se opakuje: ${key}`);
        if (next.near && !near) near = next;
        if (next.near) assert.notEqual(key, 'gambie', 'odpověď neprozradí záhlaví');
        avoid.answers.push(key);
        avoid.forms.push(next.form);
    }
    assert.equal(near.near, 'Senegal');
    assert.match(C.questionHtml(near, { title: 'Útok na Gambii', item: gambie, data }), /Útok na Gambii · soused: Senegal/);
    // Bez historie (první otázka hry) se bere vždy samo území
    assert.equal((await C.prepareQuestion({ data, territory: gambie.id, topics, seed: 'a', avoid: { answers: [], forms: [] } })).near, undefined);
});
