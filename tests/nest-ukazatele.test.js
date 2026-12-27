// Ukazatele potřeb v Hnízdě (docs/sovicka/132-ukazatele-potreb.md, nest-ukazatele-ui.js): hladina klesá podle hodin od péče, po návratu
// začne na naposledy ukázané hodnotě; pravidla péče se nemění
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const U = require('../nest-ukazatele-ui.js');

const HOUR = 3600000;
const DAY = '2026-12-27';
const NOON = Date.parse(`${DAY}T12:00:00Z`);
const need = (id, days, o = {}) => ({ id, days, today: days === 0, ...o });
const make = (o = {}) => {
    const box = { text: o.text || null, now: o.now || NOON, today: o.today || DAY, levels: {}, writes: 0 };
    const start = () => U.create({
        today: () => box.today, nowMs: () => box.now, hour: () => new Date(box.now).getUTCHours(), levels: box.levels,
        store: { get: () => box.text, set: (text) => { box.text = text; box.writes++; } }
    });
    return { box, start, ui: start() };
};

test('každá potřeba má svůj spád: po péči plno, den ubere znatelný kus, po pěti dnech prázdno', () => {
    for (const id of Object.keys(Nest.NEEDS)) {
        const steps = [0, 24, 48, 72, 96, 120, 400].map(h => U.leftAfter(id, h));
        assert.equal(steps[0], 100);
        assert.ok(steps[1] >= 40 && steps[1] <= 70, `${id} po dni ${steps[1]}`);
        for (let i = 1; i < 6; i++) assert.ok(steps[i] < steps[i - 1], `${id}: ${steps}`);
        assert.equal(steps[Nest.SICK_AFTER], 0, `${id}: prázdno, když přichází nemoc`);
        assert.equal(steps[6], 0);
        // Úbytek je vidět už za pár hodin
        assert.ok(100 - U.leftAfter(id, 8) >= 10, `${id} za 8 hodin`);
    }
    const day = (id) => U.leftAfter(id, 24);
    assert.ok(day('voda') < day('hlad') && day('hlad') < day('nalada') && day('nalada') < day('cistota'), 'voda ubývá nejrychleji, čistota nejpomaleji');
    assert.equal(U.leftAfter('hlad', -5), 100);
});

test('barvy: dost, méně, málo, skoro nic', () => {
    assert.deepEqual([100, 60, 59, 36, 35, 16, 15, 0].map(U.toneOf), ['moss', 'moss', 'honey', 'honey', 'amber', 'amber', 'berry', 'berry']);
});

test('hodiny od péče: podle uloženého času, jinak od poledne toho dne; dny s babičkou sovou se nepočítají', () => {
    const o = { now: NOON, today: DAY, hour: 12 };
    assert.equal(U.hoursSince(need('hlad', 1), { ...o, done: '2026-12-26', rec: { d: '2026-12-26', t: NOON - 18 * HOUR } }), 18);
    assert.equal(U.hoursSince(need('hlad', 1), { ...o, done: '2026-12-26', rec: null }), 24);
    assert.equal(U.hoursSince(need('hlad', 1), { ...o, hour: 7, done: '2026-12-26', rec: null }), 19);
    // Uložený čas je z jiného dne, než kdy se pečovalo naposledy (péče na jiném zařízení)
    assert.equal(U.hoursSince(need('hlad', 1), { ...o, done: '2026-12-26', rec: { d: '2026-12-20', t: NOON - 168 * HOUR } }), 24);
    // Šest dní od péče, z toho pět hlídala babička sova (days 1)
    assert.equal(U.hoursSince(need('hlad', 1), { ...o, done: '2026-12-21', rec: { d: '2026-12-21', t: NOON - 144 * HOUR } }), 24);
    // Hodiny v telefonu přetočené zpátky: čas péče v budoucnu se nebere
    assert.equal(U.hoursSince(need('hlad', 0), { ...o, done: DAY, rec: { d: DAY, t: NOON + HOUR } }), 0);
});

test('péče naplní nádobu a večer je vidět, že od rána ubylo; návrat klesá od naposledy viděné hladiny', () => {
    const { box, start, ui } = make({ now: Date.parse(`${DAY}T07:00:00Z`) });
    const [first] = ui.fill('a', [need('hlad', 1)], { hlad: '2026-12-26' });
    assert.ok(first.show < U.OPEN_MAX && first.from === 100, 'první návštěva: klesne z plné');
    const [fed] = ui.fill('a', [need('hlad', 0)], { hlad: DAY });
    assert.deepEqual([fed.show, fed.from], [100, first.show], 'po nakrmení stoupne z předchozí hladiny');
    ui.keep();
    // Večer, aplikace spuštěná znovu
    box.now += 12 * HOUR;
    box.levels = {};
    const evening = start().fill('a', [need('hlad', 0)], { hlad: DAY })[0];
    assert.equal(evening.from, 100);
    assert.equal(evening.show, 75);
    // Druhé kreslení ve stejné chvíli už neklesá znovu
    const ui2 = start();
    ui2.fill('a', [need('hlad', 0)], { hlad: DAY });
    const again = ui2.fill('a', [need('hlad', 0)], { hlad: DAY })[0];
    assert.equal(again.from, again.show);
});

test('dokud dnes není hotovo, není nádoba plná ani po pozdní péči; znovu pohrát ji doplní', () => {
    const { ui, box } = make({ now: Date.parse(`${DAY}T00:10:00Z`), text: JSON.stringify({ a: { nalada: { d: '2026-12-26', t: Date.parse('2026-12-26T23:50:00Z') } } }) });
    assert.equal(ui.fill('a', [need('nalada', 1)], { nalada: '2026-12-26' })[0].show, U.OPEN_MAX);
    ui.fill('a', [need('nalada', 0)], { nalada: DAY });
    box.now += 10 * HOUR;
    assert.ok(ui.fill('a', [need('nalada', 0)], { nalada: DAY })[0].show < 90);
    ui.refill('a', 'nalada');
    assert.equal(ui.fill('a', [need('nalada', 0)], { nalada: DAY })[0].show, 100);
});

test('dva tvorové se nepletou, ukládá se jen při změně a paměť neroste', () => {
    const { ui, box } = make();
    ui.fill('a', [need('hlad', 1)], { hlad: '2026-12-26' });
    const other = ui.fill('b', [need('hlad', 3)], { hlad: '2026-12-24' })[0];
    assert.equal(other.from, 100, 'druhý tvor neklesá od hladiny prvního');
    ui.keep();
    ui.keep();
    assert.equal(box.writes, 1);
    for (let i = 0; i < 40; i++) ui.fill(`t${i}`, [need('hlad', 1)], { hlad: '2026-12-26' });
    ui.keep();
    const kept = Object.keys(JSON.parse(box.text));
    assert.ok(kept.length <= 16 && kept.includes('t39'), String(kept.length));
});

test('poškozená paměť ani zakázané úložiště nic neshodí', () => {
    for (const text of ['{', '[]', 'null', '"x"', '{"a":5}', '{"a":{"hlad":7}}', '{"a":{"hlad":{"d":"2026-12-26","t":"x","l":"y"}}}']) {
        const { ui } = make({ text });
        const one = ui.fill('a', [need('hlad', 1)], { hlad: '2026-12-26' })[0];
        assert.ok(one.show > 0 && one.from === 100, text);
        ui.keep();
    }
    const broken = U.create({ today: () => DAY, nowMs: () => NOON, hour: () => 12, levels: {}, store: { get: () => { throw new Error('x'); }, set: () => { throw new Error('x'); } } });
    assert.equal(broken.fill('a', [need('hlad', 1)], { hlad: '2026-12-26' })[0].show, 50);
    broken.keep();
});

test('pravidla péče zůstala: ukazatel nemá vliv na dny, nemoc ani seznam', () => {
    const { ui } = make();
    const list = [need('hlad', 2, { level: 50, label: 'Hlad' })];
    const shown = ui.fill('a', list, { hlad: '2026-12-25' });
    assert.deepEqual(list, [need('hlad', 2, { level: 50, label: 'Hlad' })], 'vstup se nemění');
    assert.equal(shown[0].days, 2);
    assert.match(ui.tank(shown[0]), /^<span class="hn-tank hn-tank-\w+ hn-tank-down" data-fill="32" data-fill-from="100" aria-hidden="true">/);
    assert.doesNotMatch(ui.tank(shown[0]), /style=/);
});
