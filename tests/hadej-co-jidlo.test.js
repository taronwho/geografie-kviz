// Hádej, co jsem: otázky o jídle a pití (hadej-co-jidlo.js, od hádanky 28. 12. 2026) a ohlášení toho, co z odpovědí vyplynulo vyloučením.
// Hlášení hráče 27. 12. 2026 u Svíčkové na smetaně: po Z Česka? Ano nabídka chtěla 3 body za Zemi původu, levné otázky došly a nikde
// nestálo, že jde o jídlo. Testy: každé jídlo má dost levných otázek, které ho odliší, závěry sedí s daty, odpovědi jsou celé věty, země se
// po Česku nenabízí, vyloučením zjištěný okruh a druh je na svitku i na nástěnce, starší hádanky dne beze změny.
// Popis: docs/sovicka/146-hadej-co-jidlo.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Co = require('../hadej-co.js');
const Jidlo = require('../hadej-co-jidlo.js');
const CoUi = require('../hadej-co-ui.js');

const ROOT = path.join(__dirname, '..');
const data = Co.prepare(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hadej-co.json'), 'utf8')));
const TODAY = '2026-12-27';
const FROM = '2026-12-28';
const FOODS = data.items.filter(item => Jidlo.BY_KIND[item.kind]);
const byName = (name) => data.items.find(item => item.n === name);
const valueOf = (item, id) => (Array.isArray(item.a[id]) ? item.a[id][0] : item.a[id]);
const withItem = (item, day = FROM, mode = 'daily') => ({ ...Co.dailyRound(data, day), item, mode, day });
const offerIds = (round) => Co.offerFor(round, data).map(q => q.id);
const askAll = (round, ids) => ids.reduce((r, id) => Co.ask(r, id), round);

test('otázky: každá patří aspoň k jednomu druhu, má krátký štítek a odpověď je celá věta bez tří teček', () => {
    assert.deepEqual(Object.keys(Jidlo.BY_KIND).sort(), ['alkohol', 'napoj', 'pokrm', 'sladkost', 'syr']);
    const used = new Set(Object.values(Jidlo.BY_KIND).flat());
    assert.deepEqual([...used].sort(), [...Jidlo.IDS].sort());
    for (const id of Jidlo.IDS) {
        const def = Co.QUESTIONS[id];
        assert.equal(def.tier, id in Jidlo.WORDS ? 2 : 1, id);
        assert.match(def.text, /\?$/, id);
        assert.ok(CoUi.SHORT[id] && CoUi.SHORT[id].length <= 24, `${id}: štítek`);
    }
    for (const item of FOODS) {
        for (const id of Jidlo.IDS) {
            const value = valueOf(item, id);
            if (value === undefined) continue;
            assert.ok(Jidlo.BY_KIND[item.kind].includes(id), `${item.n}: ${id} k druhu ${item.kind} nepatří`);
            const answer = Co.QUESTIONS[id].fmt(value);
            assert.match(answer, /^[A-ZÁ-Ž].*\.$/, `${item.n} ${id}: ${answer}`);
            assert.doesNotMatch(answer, /…|\.\.\.|;|undefined/, `${item.n} ${id}: ${answer}`);
            assert.ok(id in Jidlo.WORDS || [0, 1, Jidlo.BOTH].includes(value), `${item.n} ${id}: ${value}`);
            // Kde data znají i odpověď „někdy“, má otázka vlastní větu
            if (value === Jidlo.BOTH) assert.ok(Jidlo.YES_NO[id][2], `${id}: věta pro někdy ano, někdy ne`);
        }
    }
});

test('dost levných otázek: každé jídlo i pití odliší otázky za bod od skoro všech ostatních svého druhu', () => {
    for (const kind of Object.keys(Jidlo.BY_KIND)) {
        const items = FOODS.filter(item => item.kind === kind);
        const cheap = Jidlo.BY_KIND[kind].filter(id => Co.QUESTIONS[id].tier === 1);
        for (const id of cheap) assert.ok(new Set(items.map(item => valueOf(item, id))).size > 1, `${kind} ${id}: u všech stejná odpověď`);
        const key = (item) => cheap.map(id => valueOf(item, id)).join('|');
        const alike = new Map();
        for (const item of items) alike.set(key(item), (alike.get(key(item)) || 0) + 1);
        const rest = items.reduce((sum, item) => sum + alike.get(key(item)), 0) / items.length;
        assert.ok(rest <= 2, `${kind}: po levných otázkách zbývá v průměru ${rest.toFixed(2)} stejných`);
        for (const item of items) assert.ok(cheap.every(id => valueOf(item, id) !== undefined), `${item.n}: chybí odpověď ${cheap.filter(id => valueOf(item, id) === undefined)}`);
    }
});

test('závěry (FOLLOWS) sedí u všech jídel a pití', () => {
    let checked = 0;
    for (const item of FOODS) {
        for (const [id, value, out] of Jidlo.FOLLOWS) {
            if (valueOf(item, id) !== value) continue;
            for (const [other, answer] of Object.entries(out)) {
                const real = valueOf(item, other);
                if (real === undefined) continue;
                checked++;
                assert.equal(real, answer, `${item.n}: ${id} ${value} → ${other}`);
            }
        }
    }
    assert.ok(checked > 400, String(checked));
});

test('Svíčková na smetaně jako v hlášení: levné otázky nedojdou, po Z Česka? Ano se Země původu nenabízí', () => {
    let round = withItem(byName('Svíčková na smetaně'), FROM, 'practice');
    round = askAll(round, ['clovek', 'zvire', 'mapa', 'dilo', 'jePrvek', 'piti', 'jeSladkost', 'jeSyr', 'evropa', 'cesko']);
    assert.equal(round.revealed, true, 'druh je z odpovědí jasný');
    for (let n = 0; n < 6; n++) {
        const offer = Co.offerFor(round, data);
        assert.ok(!offer.some(q => q.id === 'zeme'), 'Země původu po Česku');
        const cheap = offer.filter(q => q.cost === 1);
        assert.ok(cheap.length, `${n + 1}. otázka na jídlo za bod (${offer.map(q => q.id)})`);
        round = Co.ask(round, cheap[0].id);
    }
    // Totéž u všech českých jídel a věcí z Československa
    for (const item of FOODS.filter(entry => [1, 'cs'].includes(valueOf(entry, 'cesko')))) {
        const made = askAll(withItem(item, FROM, 'practice'), ['jidlo', 'cesko']);
        assert.ok(!offerIds(made).includes('zeme') && !Co.questionsFor(made, data).some(q => q.id === 'zeme' && !q.settled && !q.dull), item.n);
    }
    // Kdo ví jen, že z Česka není, se na zemi zeptat může
    const pizza = askAll(withItem(byName('Pizza'), FROM, 'practice'), ['jidlo', 'cesko']);
    assert.ok(Co.questionsFor(pizza, data).some(q => q.id === 'zeme' && !q.settled));
});

test('od kdy: hádanka dne od 28. 12. 2026, volná hra a archiv hned, dnešní a starší hádanky beze změny', () => {
    assert.equal(Co.QUESTIONS_V6_FROM, FROM);
    const item = byName('Svíčková na smetaně');
    const known = ['jidlo', 'piti', 'jeSladkost', 'jeSyr'];
    const has = (round) => Co.questionsFor(askAll(round, known), data).some(q => Jidlo.IDS.includes(q.id));
    assert.equal(has(withItem(item, TODAY)), false);
    assert.equal(has(withItem(item, FROM)), true);
    assert.equal(has(withItem(item, TODAY, 'practice')), true);
    assert.equal(has({ ...withItem(item, TODAY), archive: true }), true);
    // Otázka, která v kole není, nejde položit ani přehrát
    const old = askAll(withItem(item, TODAY), known);
    assert.equal(Co.ask(old, 'maso').points, old.points);
});

test('ohlášení vyloučením: okruh i druh, který zbyl po samých Ne, je hned vidět, přímé Ano se neopakuje', () => {
    const food = withItem(byName('Svíčková na smetaně'), FROM, 'practice');
    // Jsi jídlo nebo pití? padlo až vyloučením
    const circle = askAll(food, ['clovek', 'zvire', 'mapa', 'dilo', 'jePrvek']);
    const list = CoUi.historyOf(circle, data);
    assert.deepEqual(list.map(entry => entry.news || ''), ['', '', '', '', 'Takže jsem jídlo nebo pití.']);
    assert.match(CoUi.lastCardHtml(circle, list), /data-hadej-news[^>]*>Takže jsem jídlo nebo pití\.</);
    assert.match(CoUi.cluesHtml(list), /Z odpovědí je jasné<\/small><b>Takže jsem jídlo nebo pití\./);
    // Přímé Ano nic neopakuje
    assert.ok(CoUi.historyOf(askAll(food, ['jidlo']), data).every(entry => !entry.news));
    // Druh vyloučením: po Sýr? Ne. zbude slané jídlo, po Sýr? Ano. nic
    const kind = askAll(food, ['jidlo', 'piti', 'jeSladkost', 'jeSyr']);
    assert.equal(CoUi.historyOf(kind, data).at(-1).news, 'Takže jsem slané jídlo.');
    const cheese = askAll(withItem(FOODS.find(item => item.kind === 'syr'), FROM, 'practice'), ['jidlo', 'jeSyr']);
    assert.equal(cheese.revealed, true);
    assert.ok(CoUi.historyOf(cheese, data).every(entry => !entry.news));
    assert.ok(CoUi.historyOf(askAll(food, ['zaco']), data).every(entry => !entry.news), 'Co jsi zač? řekne druh samo');
    // Ohlášení nestojí body, zápis ani přehrání se nemění
    assert.equal(kind.points, 4);
    assert.deepEqual(kind.log.map(entry => entry[0]), ['q', 'q', 'q', 'q']);
    // Hádanky před 22. 12. 2026 (bez stupňů) nic neohlašují
    assert.equal(Co.newsOf(askAll(withItem(byName('Svíčková na smetaně'), '2026-12-20'), ['clovek', 'zvire'])).size, 0);
});

test('ohlášení na všech druzích: věta je vždy pravdivá a celá (náhodně každá sedmá věc)', () => {
    const order = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'jePrvek', 'piti', 'jeSladkost', 'jeSyr', 'jeAlkohol', 'jeSavec', 'jePtak', 'jeRyba', 'jeHmyz', 'jePravek', 'jePlaz', 'jeFilm', 'jeKniha', 'jeObraz', 'jeSerial', 'jeAnimak'];
    const seen = new Set();
    data.items.filter((item, i) => i % 7 === 0).forEach(item => {
        const round = askAll(withItem(item, FROM, 'practice'), order);
        for (const [index, news] of Co.newsOf(round)) {
            const entry = CoUi.historyOf(round, data)[index];
            assert.match(entry.news, /^Takže jsem .+\.$/, item.n);
            if (news.kind) assert.equal(news.kind, item.kind, item.n);
            seen.add(entry.news);
        }
    });
    assert.ok(!seen.has('Takže jsem film.'), 'věta neopakuje, co hráč už slyšel');
    for (const text of ['Takže jsem slané jídlo.']) assert.ok(seen.has(text), `${text} (${[...seen].join(' ')})`);
});
