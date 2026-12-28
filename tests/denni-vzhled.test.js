// Společný vzhled Kvízu dne a Dnešních otázek (denni-vzhled.js): postup jako políčka, kompaktní verdikt a tlačítko na další hru dne.
// Čisté funkce data → HTML. V prohlížeči je hlídá tests/e2e-daily-quiz.test.js a tests/e2e-dnes.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { readSource } = require('./source-read.js');
const Denni = require('../denni-vzhled.js');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('postup: správně, špatně, právě teď a čeká, popisek pro čtečku', () => {
    const list = Denni.states({ total: 5, bits: [true, false, null], now: 2 });
    assert.deepEqual(list, ['ok', 'miss', 'now', '', '']);
    const html = Denni.postupHtml(list, 1);
    assert.equal((html.match(/<span class="den-dilek/g) || []).length, 5);
    assert.match(html, /den-dilek-miss den-dilek-novy/, 'jen právě zodpovězené políčko poskočí');
    assert.equal((html.match(/den-dilek-novy/g) || []).length, 1);
    assert.equal(Denni.postupLabel(list), 'Hotovo 2 z 5, správně 1');
    assert.deepEqual(Denni.states({ total: 0 }), []);
});

test('verdikt: nadpis, poznámka, správná a hráčova odpověď, texty se escapují, bez inline stylů a tří teček', () => {
    const html = Denni.verdictHtml({ ok: false, title: 'Bohužel, to není ono', note: 'Nápovědy 1 z 2', correct: { label: '<b>Wrocław</b>', ref: { topic: 'zemepis', id: 'Q1' } }, wrong: { label: 'Rzeszów' } });
    assert.match(html, /data-verdict tabindex="-1"/);
    assert.match(html, /mapa-verdikt-miss/);
    assert.match(html, /&lt;b&gt;Wrocław/);
    assert.match(html, /<button type="button" data-correct-answer data-action="item-info" data-topic="zemepis" data-id="Q1"/, 'správná odpověď otevře popis');
    assert.match(html, /<div data-wrong-answer[^>]*>[\s\S]*Tvoje odpověď: <s>Rzeszów<\/s>/, 'bez popisu není řádek tlačítko');
    assert.doesNotMatch(html, /verdict-miss /, 'překreslení nic nepřehrává');
    assert.match(Denni.verdictHtml({ ok: true, title: 'Správně! +4 body', fresh: true }), /verdict-hit mapa-verdikt mapa-verdikt-full/);
    assert.doesNotMatch(html, /style=|on[a-z]+="|…|\.\.\./);
});

test('XP: jedna část rovnou, víc částí po klepnutí', () => {
    const chips = '<span data-xp-chip>+30 XP</span>';
    assert.equal(Denni.xpHtml({ chips: '' }), '');
    assert.match(Denni.xpHtml({ chips, parts: [{ xp: 30, label: 'za správnou odpověď' }] }), /^<div class="den-xp">[\s\S]*za správnou odpověď/);
    const more = Denni.xpHtml({ chips, parts: [{ xp: 20, label: 'za správnou odpověď' }, { xp: 10, label: 'bez nápovědy' }] });
    assert.match(more, /^<details data-xp-detail/);
    assert.match(more, /<li>\+10 XP bez nápovědy<\/li>/);
});

test('další hra dne: první nehraná kromě té, která právě skončila', () => {
    const tiles = [{ id: 'quiz-card', action: 'quiz-open', title: 'Kvíz dne', done: false }, { id: 'daily-card', key: 'daily', action: 'daily-sheet', title: 'Dnešní otázky', done: true }, null,
        { id: 'chain-card', action: 'chain-open', title: 'Řetězovka', done: false }];
    assert.equal(Denni.nextGame(tiles, 'quiz').title, 'Řetězovka', 'vlastní hra se pozná i podle id dlaždice');
    assert.equal(Denni.nextGame(tiles, 'daily').title, 'Kvíz dne');
    assert.equal(Denni.nextGame(tiles.map(tile => tile && { ...tile, done: true }), 'quiz'), null, 'všechno dohrané');
    assert.match(Denni.nextHtml(tiles[3], 'btn'), /data-next-game="chain" data-action="chain-open" class="btn"[\s\S]*Dál: Řetězovka/);
    assert.equal(Denni.nextHtml(null, 'btn'), '');
});

test('zapojení: políčka jen v Kvízu dne, Dnešních otázkách a Víkendovém kvízu, barvy ve vstupním CSS, bez zápisu stylů do HTML', () => {
    const app = readSource('app.js');
    assert.match(app, /const denniVerdict = \(data, fresh = false\) => \(Denni && \(mode === 'quiz' \|\| mode === 'daily' \|\| mode === 'vikend'\)/);
    assert.match(app, /Denni\.paintPostup\(/);
    assert.match(app, /nextGameButton\('daily', PRIMARY_BUTTON\)/, 'hotové Dnešní otázky vedou na další hru');
    assert.match(app, /next: \(cls\) => nextGameButton\('quiz', cls\)/, 'výsledek Kvízu dne vede na další hru');
    const css = read('src/input.css');
    for (const name of ['.den-dilek-ok', '.den-dilek-miss', '.den-dilek-now', '.den-verdikt', '[data-vic]']) assert.ok(css.includes(name), name);
    assert.doesNotMatch(read('denni-vzhled.js'), /style="|setAttribute\(\s*['"]style/);
});
