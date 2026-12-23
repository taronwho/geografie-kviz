// Hnízdo oddíl 34b (docs/sovicka/34b-mudrlant.md, schéma 104): kdy dárek od Mudrlanta přijde. Pražské „teď“ v létě i v zimě, text
// „24. 12. v 18:00“ se správnou předložkou, kontrola dne a času před odesláním a přepínač s poli bez inline stylů.
const test = require('node:test');
const assert = require('node:assert/strict');
const Kdy = require('../nest-mudrlant-kdy-ui.js');

test('teď v Praze: v zimě o hodinu, v létě o dvě víc než UTC, i přes půlnoc', () => {
    assert.equal(Kdy.pragueNow(Date.UTC(2026, 11, 23, 21, 5)), '2026-12-23T22:05');
    assert.equal(Kdy.pragueNow(Date.UTC(2026, 6, 1, 21, 5)), '2026-07-01T23:05');
    assert.equal(Kdy.pragueNow(Date.UTC(2026, 11, 31, 23, 30)), '2027-01-01T00:30');
    // Předvyplněno: celá hodina, do které zbývá aspoň půl hodiny
    assert.deepEqual(Kdy.suggest(Date.UTC(2026, 11, 24, 9, 10)), { d: '2026-12-24', t: '11:00' });
    assert.deepEqual(Kdy.suggest(Date.UTC(2026, 11, 24, 9, 40)), { d: '2026-12-24', t: '12:00' });
    assert.deepEqual(Kdy.suggest(Date.UTC(2026, 11, 24, 22, 45)), { d: '2026-12-25', t: '01:00' });
});

test('den a čas slovy: předložka podle hodiny, rok jen když není letošní, neúplné nic', () => {
    const now = '2026-12-23T22:05';
    for (const [when, text] of [
        ['2026-12-24T18:00', '24. 12. v 18:00'], ['2026-12-24T07:05', '24. 12. v 7:05'], ['2026-12-24T12:30', '24. 12. ve 12:30'], ['2026-12-24T14:00', '24. 12. ve 14:00'],
        ['2026-12-24T20:00', '24. 12. ve 20:00'], ['2026-12-24T03:00', '24. 12. ve 3:00'], ['2027-01-01T00:00', '1. 1. 2027 v 0:00'], ['', ''], ['2026-12-24', '']
    ]) assert.equal(Kdy.text(when, now), text, when);
    assert.equal(Kdy.join({ d: '2026-12-24', t: '18:00' }), '2026-12-24T18:00');
    for (const plan of [null, { d: '', t: '18:00' }, { d: '2026-12-24', t: '' }]) assert.equal(Kdy.join(plan), '');
});

test('kontrola před odesláním: neúplné, minulost a víc než rok dopředu', () => {
    const now = '2026-12-23T22:05';
    assert.equal(Kdy.problem('2026-12-23T22:06', now), '');
    assert.equal(Kdy.problem('2027-12-23T22:05', now), '');
    for (const bad of ['', '2026-12-24', '2026-02-30T10:00', '2026-12-24T24:00']) assert.match(Kdy.problem(bad, now), /Vyber den a čas/, bad);
    for (const past of [now, '2026-12-23T08:00']) assert.match(Kdy.problem(past, now), /už byl\. Vyber pozdější, nebo dárek pošli hned\./, past);
    assert.match(Kdy.problem('2027-12-23T22:06', now), /nejvýš rok dopředu/);
});

test('přepínač a pole: výchozí Hned bez polí, Den a čas s poli telefonu a mezemi', () => {
    const h = { esc: String, INPUT: 'pole' };
    const now = '2026-12-23T22:05';
    assert.match(Kdy.tabsHtml(null), /data-mudr-when="hned" aria-pressed="true"[^]*data-mudr-when="cas" aria-pressed="false"/);
    assert.equal(Kdy.fieldsHtml(h, null, now), '');
    const plan = { d: '2026-12-24', t: '18:00' };
    assert.match(Kdy.tabsHtml(plan), /data-mudr-when="hned" aria-pressed="false"[^]*data-mudr-when="cas" aria-pressed="true"/);
    const fields = Kdy.fieldsHtml(h, plan, now);
    assert.match(fields, /data-mudr-when-d type="date" min="2026-12-23" max="2027-12-23" value="2026-12-24" aria-label="Den, kdy dárek přijde"/);
    assert.match(fields, /data-mudr-when-t type="time" value="18:00" aria-label="Čas, kdy dárek přijde"/);
    for (const html of [Kdy.tabsHtml(plan), fields]) { assert.doesNotMatch(html, /\sstyle="/); assert.doesNotMatch(html, /…|\.\.\./); }
});
