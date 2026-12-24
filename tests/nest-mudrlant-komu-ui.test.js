// Komu dárek od Mudrlanta přijde (nest-mudrlant-komu-ui.js, docs/sovicka/34b-mudrlant.md): hledání podle přezdívky, seznam Komu.
const test = require('node:test');
const assert = require('node:assert/strict');
const Komu = require('../nest-mudrlant-komu-ui.js');

const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ENT[c]);
const h = { esc, ROW: 'r', INPUT: 'i', avatar: () => '<b></b>', opt: (v, l, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(l)}</option>` };
const values = (html) => [...html.matchAll(/value="([^"]+)"/g)].map(m => m[1]);
const ID = 'dddddddd-1111-4222-8333-444444444444';
const FRIENDS = [{ id: 'petr', display_name: 'Petr' }];

test('co se hledá: aspoň dva znaky, celé id účtu se nehledá', () => {
    assert.equal(Komu.term(''), '');
    assert.equal(Komu.term(' z '), '');
    assert.equal(Komu.term('  zel '), 'zel');
    assert.equal(Komu.term(ID), '');
    assert.equal(Komu.idIn(` ${ID.toUpperCase()} `), ID);
    assert.equal(Komu.idIn('dddddddd'), '');
});

test('seznam Komu: můj účet, hledání, nalezení a přátelé, nikdo dvakrát', () => {
    let found = Komu.remember([], { id: 'zelda', display_name: 'Zelda', avatar: 'x' });
    found = Komu.remember(found, { id: 'petr', display_name: 'Petr' });
    found = Komu.remember(found, { id: 'zelda', display_name: 'Zelda' });
    assert.deepEqual(found, [{ id: 'zelda', display_name: 'Zelda' }, { id: 'petr', display_name: 'Petr' }]);
    const html = Komu.optionsHtml(h, 'zelda', FRIENDS, found);
    assert.deepEqual(values(html), ['me', 'find', 'zelda', 'petr']);
    assert.match(html, /value="zelda" selected/);
    assert.deepEqual(values(Komu.optionsHtml(h, 'me', null, [])), ['me', 'find']);
    assert.equal(Komu.nameOf('zelda', FRIENDS, found), 'Zelda');
    assert.equal(Komu.nameOf('petr', FRIENDS, []), 'Petr');
    assert.equal(Komu.nameOf('nikdo', null, []), 'hráč');
});

test('výsledky: nápověda, hledání, nikdo, chyba, hráči, plný seznam i id účtu', () => {
    const show = (find) => Komu.resultsHtml(h, { ...Komu.empty(), ...find }, FRIENDS);
    assert.match(show({ q: 'z' }), /data-mudr-who-hint/);
    assert.match(show({ q: 'ze' }), /data-mudr-who-wait/);
    assert.match(show({ q: 'ze', rows: [] }), /data-mudr-who-none/);
    assert.match(show({ q: 'ze', rows: [], error: 'Hledání se nepodařilo.' }), /data-mudr-who-error/);
    const two = show({ q: 'pe', rows: [{ id: 'petr', display_name: 'Petr' }, { id: 'pepa', display_name: '<Pepa>' }] });
    assert.equal((two.match(/data-mudr-who="/g) || []).length, 2);
    assert.equal((two.match(/Přítel/g) || []).length, 1, 'přítel je označený');
    assert.ok(two.includes('&lt;Pepa&gt;'), 'přezdívka se ošetří');
    assert.doesNotMatch(two, /data-mudr-who-more/);
    const eight = Array.from({ length: Komu.LIMIT }, (v, i) => ({ id: `h${i}`, display_name: `Hráč ${i}` }));
    assert.match(show({ q: 'hr', rows: eight }), /data-mudr-who-more/);
    assert.match(show({ q: ID }), new RegExp(`data-mudr-who="${ID}"`));
    assert.doesNotMatch(Komu.findHtml(h, Komu.empty(), FRIENDS), /style=/);
});
