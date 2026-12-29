// Panel „všechno dohrané“ na záložce Dnes (dnes-ui.js doneHtml, docs/sovicka/77-cisty-den.md): s nepřečtenou zprávou v žárovce u sovy
// (zajímavost dne, pozvánka do turnaje, tip) řekne, že sova má ještě zprávu, a klepnutím ji otevře. Dárek ani Čistý den neprozradí.
const test = require('node:test');
const assert = require('node:assert/strict');
const DnesUi = require('../dnes-ui.js');
const { readSource } = require('./source-read.js');

const TEXT = 'Hry máš hotové, sova má pro tebe ještě zprávu.';
// Falešná stránka: appContent drží vykreslené HTML a najde v něm panel (stačí pro owlStale)
const setup = (over = {}) => {
    const page = { html: '' };
    const game = (id, done) => ({ id, key: id, action: id, art: 'dnes', title: id, text: '', done });
    const box = { hasAttribute: (name) => new RegExp(`id="dnes-hotovo"[^>]*\\b${name}\\b`).test(page.html) };
    const ctx = {
        escapeHtml: (text) => String(text), uiArt: (name, cls) => `<img src="icons/topics/${name}.webp" alt="" class="${cls}">`, renderIcons: () => {},
        readJson: () => null, writeJson: () => {}, getDayKey: () => '2026-12-23',
        appContent: { addEventListener: () => {}, querySelector: (sel) => (sel === '#dnes-hotovo' && page.html.includes('id="dnes-hotovo"') ? box : null) },
        soutez: () => [game('kviz', true)], hry: () => [game('vahy', true)], rewards: () => [], nest: () => null, cisty: () => ({ status: {}, panel: '' }), owl: () => false,
        SEC_LABEL: '', CTA_BRAND: '', CTA_SOFT: '', CTA_GOLD: '', ...over
    };
    const ui = DnesUi.create(ctx);
    return { ctx, ui, page, paint: () => { page.html = ui.render(); return page.html; }, game };
};

test('nepřečtená zpráva: panel je tlačítko, které ji otevře, a neříká, že je hotové všechno', () => {
    const { paint } = setup({ owl: () => true });
    const html = paint();
    assert.ok(html.includes(TEXT));
    assert.match(html, /<button type="button" id="dnes-hotovo" data-dnes-zprava data-action="sova-zprava"/);
    assert.ok(!html.includes('Dnes máš všechno hotové'), 'nadpis by nebyl pravda');
    const panel = html.slice(html.indexOf('id="dnes-hotovo"'), html.indexOf('</button>', html.indexOf('id="dnes-hotovo"')));
    assert.doesNotMatch(panel, /dár|odměn|čist|oslav[au]\b|peříč/i, 'překvapení se neprozradí');
    assert.doesNotMatch(panel, /style=|…|\.\.\./);
});

test('žádná zpráva, bez zdroje zpráv nebo s chybou: panel jako dosud', () => {
    for (const owl of [() => false, null, () => { throw new Error('x'); }]) {
        const html = setup({ owl }).paint();
        assert.match(html, /<div id="dnes-hotovo"/);
        assert.ok(html.includes('Dnes máš všechno hotové') && html.includes('Výsledky najdeš ve Všech hrách'));
        assert.ok(!html.includes('sova-zprava'));
    }
});

test('s nedohranou hrou panel není a po oslavě má přednost panel Čistý den', () => {
    const open = setup({ owl: () => true, hry: () => [{ id: 'vahy', key: 'vahy', action: 'vahy', art: 'dnes', title: 'Váhy', text: '', done: false }] });
    assert.ok(!open.paint().includes('dnes-hotovo'));
    assert.equal(open.ui.owlStale(), false, 'bez panelu není co překreslit');
    const clean = setup({ owl: () => true, cisty: () => ({ status: {}, panel: '<div id="cisty-den-panel"></div>' }) }).paint();
    assert.ok(clean.includes('cisty-den-panel') && !clean.includes('dnes-hotovo'));
});

test('pátek před 18:00: nepočítaný řádek tematického víkendu panel neschová a zůstane nad ním', () => {
    const weekend = { id: 'weekend-banner', key: 'tema-vikend', action: 'weekend-play', art: 'vikend', title: 'Víkend chemie', text: '', count: false };
    const game = (done) => ({ id: 'kviz', key: 'kviz', action: 'kviz', art: 'dnes', title: 'Kvíz dne', text: '', done });
    for (const [owl, text] of [[true, TEXT], [false, 'Dnes máš všechno hotové']]) {
        const html = setup({ owl: () => owl, soutez: () => [game(true), weekend] }).paint();
        assert.ok(html.includes(text));
        assert.ok(html.indexOf('id="weekend-banner"') > -1 && html.indexOf('id="weekend-banner"') < html.indexOf('id="dnes-hotovo"'), 'řádek víkendu je nad panelem');
    }
    assert.ok(!setup({ owl: () => true, soutez: () => [game(false), weekend] }).paint().includes('dnes-hotovo'), 'nedohraná počítaná hra panel schová');
    assert.ok(!setup({ owl: () => true, soutez: () => [weekend], hry: () => [] }).paint().includes('dnes-hotovo'), 'jen víkend bez jiných her není hotový den');
});

test('okno Dnešní otázky mluví jen o Dnešních otázkách', () => {
    const app = readSource('app.js');
    assert.ok(app.includes('Dnešní otázky máš hotové'));
    assert.ok(!app.includes('</i> Dnes máš všechno hotové</p>'));
});

test('panel pozná, že se žárovka mezitím změnila', () => {
    let waiting = false;
    const { ui, paint } = setup({ owl: () => waiting });
    paint();
    assert.equal(ui.owlStale(), false);
    waiting = true;
    assert.equal(ui.owlStale(), true, 'pozvánka došla po vykreslení');
    paint();
    assert.equal(ui.owlStale(), false);
    waiting = false;
    assert.equal(ui.owlStale(), true, 'zpráva je přečtená');
});

test('app.js: stejná zpráva pro žárovku, panel i podmínku Čistého dne', () => {
    const app = readSource('app.js');
    assert.match(app, /const factWaiting = \(\) => Boolean\(dailyFact\(\)\) && !factRead\(\);/);
    assert.match(app, /const owlWaiting = \(\) => factWaiting\(\) \|\| Boolean\(tournamentOffer && !promoBulbDone && promoBulbSession\) \|\| Boolean\(nextTip\(\)\);/);
    assert.match(app, /if \(owlWaiting\(\)\) n \+= 1;/, 'cleanAlerts');
    assert.match(app, /n \+= waitingRows\(\{ conquest: false \}\)\.length;/, 'Dobývání není mezi denními hrami, do Čistého dne se nepočítá');
    assert.match(app, /owl: \(\) => owlWaiting\(\)/, 'panel na Dnes');
    assert.match(app, /'sova-zprava': \(\) => \{ if \(!openOwlMessage\(\)\) renderHome\(\); \}/);
    assert.match(app, /getElementById\('fact-hint'\)\.addEventListener\('click', \(\) => \{ if \(!openOwlMessage\(\)\) openFact\(\); \}\)/);
    assert.match(app, /dnesCtl\.owlStale\(\)\) paintTab\('dnes'\)/);
});
