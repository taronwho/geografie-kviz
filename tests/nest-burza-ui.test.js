// Okno Burza (nest-burza-ui.js, docs/SOVICKA.md oddíl 34): čisté části HTML a historie s kamarády ze stažených dat
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const B = require('../nest-burza-ui.js');
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const clean = (html, what) => {
    assert.doesNotMatch(html, /style=/, `${what}: bez inline stylů (CSP)`);
    assert.doesNotMatch(html, /…|\.\.\./, `${what}: bez tří teček`);
};

test('záložky: Nabídky, Moje, Kamarádi, Historie; neznámá záložka je Nabídky', () => {
    assert.deepEqual(B.TAB_IDS, ['buy', 'mine', 'friends', 'hist']);
    assert.deepEqual(B.TABS.map(t => t.label), ['Nabídky', 'Moje', 'Kamarádi', 'Historie']);
    assert.equal(B.tabOf('nic').id, 'buy');
    assert.equal(B.subOf('friends', 'gifts'), 'gifts');
    assert.equal(B.subOf('friends', 'x'), 'trades');
    assert.equal(B.subOf('hist', ''), 'market');
    for (const t of B.TABS) assert.ok(t.line.length <= 30 && !/[.…]$/.test(t.line), t.line);
});

test('okno: malovaný pruh, záložky s obrázky a počty, obsah, poznámka a tlačítka; bez inline stylů a tří teček', () => {
    const html = B.frameHtml({ tab: 'friends', row: '<div data-row></div>', body: '<p data-b>x</p>', foot: '<p data-f></p>', actions: '<button data-a></button>', counts: { mine: 2, friends: 120 } });
    clean(html, 'okno');
    assert.match(html, /data-burza="friends" data-burza-main/);
    assert.match(html, /data-burza-hero[^>]*>[^]*icons\/hnizdo\/burza-trziste\.webp/);
    assert.match(html, /data-burza-line[^>]*>Výměny a dárky s přáteli</);
    for (const id of B.TAB_IDS) assert.match(html, new RegExp(`data-burza-tab="${id}" aria-selected="${id === 'friends'}"`));
    assert.match(html, /data-burza-count="mine"[^>]*><span class="sr-only">čeká <\/span>2</);
    assert.match(html, /data-burza-count="friends"[^>]*><span class="sr-only">čeká <\/span>99\+</);
    assert.doesNotMatch(html, /data-burza-count="buy"/);
    const order = ['data-burza-hero', 'role="tablist"', 'data-row', 'data-burza-body', 'data-b>', 'data-f>', 'data-a>'].map(s => html.indexOf(s));
    assert.deepEqual([...order].sort((a, b) => a - b), order, 'pořadí částí');
    const sub = B.subHtml('friends', 'gifts', { gifts: 3 });
    clean(sub, 'přepínač');
    assert.match(sub, /data-burza-sub="trades" aria-selected="false"/);
    assert.match(sub, /data-burza-sub="gifts" aria-selected="true"[^>]*>Dárky<span/);
});

test('odznaky: dražba a pevná cena, pečeť jen u hotového obchodu, prázdná záložka', () => {
    assert.match(B.modeIconHtml('auction'), /data-burza-mode="auction" role="img" aria-label="Dražba"[^]*burza-drazba\.webp/);
    assert.match(B.modeIconHtml('fixed'), /data-burza-mode="fixed" role="img" aria-label="Pevná cena"[^]*burza-cena\.webp/);
    assert.match(B.stampHtml('<i></i>', true), /<i><\/i><span data-burza-seal[^]*burza-pecet\.webp/);
    assert.doesNotMatch(B.stampHtml('<i></i>', false), /data-burza-seal/);
    const empty = B.emptyHtml('hist', 'Zatím nic <b>', 'data-x');
    clean(empty, 'prázdná');
    assert.match(empty, /^<div data-x class="hn-panel hn-burza-empty/);
    assert.match(empty, /burza-historie\.webp[^]*Zatím nic &lt;b&gt;/);
    assert.equal(B.dayText('2026-11-05T10:00:00Z'), '5. 11.');
    assert.equal(B.dayText(''), '');
});

test('historie s kamarády: dárky přijaté a moje dary, moje nabídky výměn kromě čekajících a výměny, které jsem přijal; nejnovější nahoře', () => {
    const p = (n) => ({ v: 1, c: { n } });
    const gifts = {
        got: [{ id: 'g1', from: 'Petr', created_at: '2026-11-10T10:00:00Z', done_at: '2026-11-11T08:00:00Z', payload: p('got') }],
        out: [
            { id: 'g2', to: 'Eva', status: 'claimed', created_at: '2026-11-09T10:00:00Z', payload: p('dal') },
            { id: 'g3', to: 'Eva', status: 'sent', created_at: '2026-11-12T10:00:00Z', payload: p('cesta') },
            { id: 'g4', to: 'Lenka', status: 'expired', created_at: '2026-11-01T10:00:00Z', payload: p('zpet') },
            { id: 'g5', to: 'Lenka', status: 'divne', created_at: '2026-11-01T10:00:00Z' }
        ],
        in: [{ id: 'g6', from: 'Petr', status: 'sent', created_at: '2026-11-13T10:00:00Z' }]
    };
    const trades = {
        out: [
            { id: 't1', to: 'Petr', status: 'accepted', created_at: '2026-11-05T10:00:00Z', done_at: '2026-11-06T10:00:00Z', payload: p('moje'), back_payload: p('prislo') },
            { id: 't2', to: 'Eva', status: 'offered', created_at: '2026-11-08T10:00:00Z', payload: p('ceka') },
            { id: 't3', to: 'Eva', status: 'declined', created_at: '2026-11-04T10:00:00Z', payload: p('odmitnuto') }
        ],
        acc: [{ id: 't4', from: 'Petr', status: 'accepted', created_at: '2026-11-03T10:00:00Z', payload: p('vzal') }, { id: 't4', from: 'Petr', status: 'accepted', created_at: '2026-11-03T10:00:00Z' }]
    };
    const cards = { out: [{ id: 'k1', to: 'Eva', status: 'cancelled', created_at: '2026-11-07T10:00:00Z', payload: p('karta') }], acc: null };
    const h = B.friendHistory(gifts, trades, cards);
    assert.deepEqual(h.map(e => `${e.type}:${e.role}:${e.dir}:${e.who}`), [
        'dar:way:pro:Eva', 'dar:got:od:Petr', 'dar:given:pro:Eva', 'karta:cancelled:pro:Eva', 'tvor:swap:od:Petr', 'tvor:refused:pro:Eva', 'tvor:swap:od:Petr', 'dar:returned:pro:Lenka'
    ]);
    assert.deepEqual(h.filter(e => e.done).map(e => e.role), ['got', 'given', 'swap', 'swap']);
    assert.equal(h.find(e => e.id === 'tvor|t1|swap').payload.c.n, 'prislo', 'po výměně se ukáže, co přišlo');
    assert.deepEqual(B.friendHistory(null, undefined, { out: 'x' }), []);
    const row = B.friendRowHtml(h[1], '<img data-t>', 'Bělka <3');
    clean(row, 'řádek');
    assert.match(row, /data-friend-hist="got" data-friend-type="dar"/);
    assert.match(row, /Dárek od kamaráda: Bělka &lt;3/);
    assert.match(row, /Od: Petr · 11\. 11\./);
    assert.match(row, /data-burza-seal/);
    for (const title of Object.values(B.ROLE_TITLE)) assert.doesNotMatch(title, /…|\.\.\./);
});

test('modul je v index.html před nest-ui.js, v předběžné mezipaměti a v nasazení; Tailwind ho prochází', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const at = html.indexOf('<script src="nest-burza-ui.js" defer></script>');
    assert.ok(at > 0 && at < html.indexOf('<script src="nest-ui.js" defer></script>'));
    assert.match(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), /'nest-burza-ui\.js'/);
    assert.match(fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'pages.yml'), 'utf8'), /cp [^\n]*nest-burza-ui\.js/);
    assert.match(fs.readFileSync(path.join(ROOT, 'tailwind.config.js'), 'utf8'), /'\.\/nest-burza-ui\.js'/);
    // Ve Víc je jedna dlaždice Burza místo Dárků, Výměn a Burzy
    const ui = readSource('nest-ui.js');
    assert.match(ui, /data-menu="burza"/);
    for (const old of ['gifts', 'trades', 'market']) assert.doesNotMatch(ui, new RegExp(`data-menu="${old}"`));
});
