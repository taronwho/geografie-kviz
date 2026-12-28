// Záložky péče v Hnízdě (docs/sovicka/131-zalozky-pece.md): nahoře povinné potřeby a Léky při nemoci, dole jen to, co má dnes smysl;
// ikonky, barvy, odměna slovy bez čísla na záložce, nápověda k přetažení jen nováčkovi
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Z = require('../nest-zalozky-ui.js');

const root = path.join(__dirname, '..');
const NEEDS = ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda'].map(id => ({ id, action: Nest.NEEDS[id].action, label: Nest.NEEDS[id].label, level: 60, today: false }));
const shelves = { leky: { id: 'leky', label: 'Léky' }, posily: { id: 'posily', label: 'Posilovače' } };
const v = (o = {}) => ({ list: { needs: o.needs || NEEDS }, sick: o.sick || [], extras: o.extras || [] });
const opts = (o = {}) => ({ sit: true, boosts: 0, joke: false, ...shelves, ...o });
const ids = (tabs, row) => tabs.filter(tab => !row || tab.row === row).map(tab => tab.id);
const extra = (id, o = {}) => ({ id, action: Nest.EXTRA_NEEDS[id] ? Nest.EXTRA_NEEDS[id].action : 'Užít si', feathers: 2, today: false, ...o });
const ui = Z.create({ Nest, ART: 'icons/hnizdo', esc: (x) => String(x), glue: (x) => x, plural: (n, a, b, c) => `${n} ${n === 1 ? a : n < 5 ? b : c}`, needBar: () => '<i class="hn-track"></i>', REPEAT_DONE: { nalada: 'pohráno', odpocinek: 'vyspáno' }, justDone: () => '' });

test('nahoře potřeby, dole jen to, co má dnes smysl, ve stálém pořadí', () => {
    const all = Z.tabsOf(v({ extras: [extra('domov'), extra('zima'), extra('uceni'), extra('uklid')] }), opts({ boosts: 2 }));
    assert.deepEqual(ids(all, 'top'), ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda']);
    assert.deepEqual(ids(all, 'bottom'), ['uklid', 'uceni', 'zima', 'domov', 'hlidani', 'posily']);
    assert.deepEqual(ids(Z.tabsOf(v(), opts()), 'bottom'), ['hlidani'], 'bez posilovače není Posílit, bez zimy není Zahřát');
    assert.deepEqual(ids(Z.tabsOf(v(), opts({ joke: true, sit: false })), 'bottom'), ['zima'], 'tučňák v zimě: hláška');
    assert.deepEqual(ids(Z.tabsOf(v({ needs: [] }), opts({ sit: false }))), ['posily'], 'tvor bez potřeb: police není nikdy prázdná');
});

test('Léky jen při nemoci, první a výchozí; jinak první nesplněná potřeba, pak čekající záložka navíc', () => {
    const sick = Z.tabsOf(v({ sick: [{ id: 'brisko' }] }), opts());
    assert.deepEqual(ids(sick, 'top')[0], 'leky');
    assert.equal(Z.defaultTab(sick), 'leky');
    assert.ok(!ids(Z.tabsOf(v(), opts())).includes('leky'));
    const part = NEEDS.map((n, i) => ({ ...n, today: i < 2 }));
    assert.equal(Z.defaultTab(Z.tabsOf(v({ needs: part, extras: [extra('uklid')] }), opts())), 'nalada');
    const done = NEEDS.map(n => ({ ...n, today: true }));
    assert.equal(Z.defaultTab(Z.tabsOf(v({ needs: done, extras: [extra('uklid', { today: true }), extra('uceni')] }), opts())), 'uceni');
    assert.equal(Z.defaultTab(Z.tabsOf(v({ needs: done, extras: [extra('uklid', { today: true })] }), opts())), 'hlad', 'vše hotovo: první potřeba');
});

test('každá záložka má malovanou ikonku, stahuje se předem a má barvu ve světlém i tmavém režimu', () => {
    const predem = fs.readFileSync(path.join(root, 'nest-predem.js'), 'utf8');
    const css = fs.readFileSync(path.join(root, 'src/input.css'), 'utf8');
    for (const id of Z.ICONS) {
        const file = path.join(root, 'icons/hnizdo', `zalozka-${id}.webp`);
        assert.ok(fs.existsSync(file) && fs.statSync(file).size < 12000, `zalozka-${id}.webp`);
        assert.ok(predem.includes(`'zalozka-${id}'`), `předem zalozka-${id}`);
        if (id !== 'olej') assert.equal(css.split(`.hn-cat-${id} { --hn-tc:`).length - 1, 2, `barva hn-cat-${id} světlá i tmavá`);
    }
    for (const id of [...Object.keys(Nest.EXTRA_NEEDS), 'domov']) assert.ok(Z.ORDER.includes(id), `potřeba navíc ${id} má místo v ORDER`);
    assert.equal(Z.iconOf({ id: 'voda' }, 'robot'), 'olej', 'robot se maže');
    assert.equal(Z.iconOf({ id: 'voda' }, 'sycek'), 'voda');
    // Zima pod vodou: na záložce lopatka na sníh místo rukavice (nest-skupiny.js), obrázek existuje a stahuje se předem
    const snow = Nest.needOf('zima', 'koi');
    assert.equal(Z.artOf({ id: 'zima', extras: [{ id: 'zima', ...snow }] }, 'koi'), 'predmet-lopatka');
    assert.equal(Z.artOf({ id: 'zima', extras: [{ id: 'zima' }] }, 'sycek'), 'zalozka-zima');
    assert.ok(fs.existsSync(path.join(root, 'icons/hnizdo', `${snow.art}.webp`)));
});

test('na záložkách není žádné číslo, odměna je slovy vedle karty', () => {
    const tabs = Z.tabsOf(v({ extras: [extra('uklid', { mess: 1 }), extra('uceni'), extra('zima', { feathers: 1 }), extra('domov')] }), opts({ boosts: 1 }));
    const text = (html) => html.replace(/<[^>]*>/g, ' ');
    assert.doesNotMatch(text(ui.topHtml(tabs, 'hlad', 'sycek') + ui.bottomHtml(tabs, 'hlad', 'sycek')), /\d|\+/);
    const note = (id, card = {}) => ui.noteText(tabs.find(tab => tab.id === id), card, 'sycek');
    assert.equal(note('uklid'), 'Dostaneš 2 peříčka. Nepořádek po čase přiláká parazity.');
    assert.equal(note('uceni'), 'Za správnou odpověď dostaneš 2 peříčka.');
    assert.equal(note('zima', { kind: 'extra' }), 'Dostaneš 1 peříčko.');
    assert.equal(note('zima', { kind: 'buy' }), 'Dostaneš 1 peříčko. Šála se nespotřebuje.');
    const snow = Z.tabsOf(v({ extras: [extra('zima', { feathers: 1, ...Nest.needOf('zima', 'koi') })] }), opts({ sit: false })).find(tab => tab.id === 'zima');
    assert.equal(ui.noteText(snow, { kind: 'extra' }, 'koi'), 'Dostaneš 1 peříčko. Pod sněhem je ve vodě tma a ubývá kyslík.');
    assert.equal(note('voda'), 'Voda je vždy zdarma.');
    // Víc karet vyplní celou polici, věta by se nevešla
    assert.equal(ui.noteHtml(tabs.find(tab => tab.id === 'uklid'), [{}, {}], 'sycek'), '');
});

test('spěchající úklid má červený lem, hotová záložka navíc pečeť', () => {
    const html = (o) => ui.bottomHtml(Z.tabsOf(v({ extras: [extra('uklid', o)] }), opts({ sit: false })), 'hlad', 'sycek');
    assert.match(html({ mess: 3 }), /hn-dtab-alert/);
    assert.doesNotMatch(html({ mess: 2 }), /hn-dtab-alert/);
    assert.match(html({ mess: 0, today: true }), /hn-dtab-done[\s\S]*hn-seal/);
});

test('co dnes poroste: jen vlastnosti, které ještě rostou', () => {
    const grow = (spark, progress) => Z.growsText({ spark, progress }, Nest.TRAIT_INFO);
    const one = { m: 1, o: 1, h: 1, p: 1 };
    assert.equal(grow('m', one), 'Dnes poroste Moudrost');
    assert.equal(grow('mp', one), 'Poroste Moudrost a Pouto');
    assert.equal(grow('m', { ...one, m: null }), '');
    assert.equal(grow('', one), '');
    assert.equal(Z.growsText(null, Nest.TRAIT_INFO), '');
});

test('nápověda Táhni na mládě: do prvního přetažení a jen bez dospělého tvora', () => {
    assert.ok(Nest.HINT_IDS.includes('tazeni'));
    const state = { c: { a: { hatched: '2026-12-20', gn: 3, grown: [], boost: [], sp: 'sycek' } } };
    assert.equal(Nest.dragHintFor(state), true);
    const seen = Nest.seeHint(state, 'tazeni', '2026-12-27');
    assert.equal(seen.ok, true);
    assert.equal(Nest.dragHintFor(seen.state), false);
    assert.equal(Nest.dragHintFor(null), false);
    assert.equal(Nest.dragHintFor({ c: { a: { hatched: '2026-11-01', gn: 99, grown: [], boost: [], sp: 'sycek', adult: '2026-12-01' } } }), false);
});
