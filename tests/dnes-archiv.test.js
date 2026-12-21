// Archiv denních her (dnes-archiv.js): rozsah dnů na hru, XP za archiv se stropem, stav mudrlant.archiv a značky kalendáře
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../dnes-archiv.js');

const TODAY = '2026-12-23';

test('rozsah dnů: od začátku hry do včerejška, dnešek a budoucnost ne', () => {
    assert.deepEqual(A.GAMES.map(g => [g.id, g.from]), [['daily', '2026-11-17'], ['quiz', '2026-11-23'], ['chain', '2026-11-13'], ['sorting', '2026-11-13'], ['vahy', '2026-11-13'], ['puzzle', '2026-11-13'], ['hadej-co', '2026-11-13'], ['hadej-kde', '2026-11-13'], ['mystery', '2026-11-17']]);
    assert.equal(A.open('chain', '2026-11-13', TODAY), true);
    assert.equal(A.open('chain', '2026-11-12', TODAY), false);
    assert.equal(A.open('daily', '2026-11-16', TODAY), false);
    assert.equal(A.open('daily', '2026-11-17', TODAY), true);
    // Řazení, Skládačka, Váhy a obě hádanky vznikly později, ale den jde sestavit ze semínka i zpětně (přání hráče 21. 12. 2026)
    assert.equal(A.open('sorting', '2026-11-12', TODAY), false);
    assert.equal(A.open('sorting', '2026-11-25', TODAY), true);
    assert.equal(A.open('vahy', '2026-12-19', TODAY), true);
    assert.equal(A.open('hadej-co', '2026-11-13', TODAY), true);
    assert.equal(A.open('hadej-kde', '2026-11-12', TODAY), false);
    assert.equal(A.open('vahy', '2026-12-22', TODAY), true);
    assert.equal(A.open('vahy', TODAY, TODAY), false, 'dnešek patří běžné hře');
    assert.equal(A.open('puzzle', '2026-12-24', TODAY), false);
    assert.equal(A.open('neznama', '2026-12-01', TODAY), false);
    assert.equal(A.open('sorting', '2026-13-01', TODAY), false);
    assert.equal(A.lastDay(TODAY), '2026-12-22');
    assert.deepEqual(A.gamesOn('2026-11-20', TODAY).map(g => g.id), ['daily', 'chain', 'sorting', 'vahy', 'puzzle', 'hadej-co', 'hadej-kde', 'mystery']);
    assert.deepEqual(A.gamesOn('2026-11-14', TODAY).map(g => g.id), ['chain', 'sorting', 'vahy', 'puzzle', 'hadej-co', 'hadej-kde']);
    assert.deepEqual(A.gamesOn('2026-12-21', TODAY).map(g => g.id), ['daily', 'quiz', 'chain', 'sorting', 'vahy', 'puzzle', 'hadej-co', 'hadej-kde', 'mystery']);
    // Kvíz dne: od 23. 11. 2026 (22. 11. večer přibyla dvě témata, dřívější dny by měly jiná témata dne), dnešek ne
    assert.equal(A.open('quiz', '2026-11-22', TODAY), false);
    assert.equal(A.open('quiz', '2026-11-23', TODAY), true);
    assert.equal(A.open('quiz', '2026-12-22', TODAY), true);
    assert.equal(A.open('quiz', TODAY, TODAY), false);
    assert.equal(A.game('quiz').label, 'Kvíz dne');
    assert.deepEqual(A.gamesOn('2026-11-23', TODAY).map(g => g.id).slice(0, 3), ['daily', 'quiz', 'chain']);
    // Tajemná otázka: kolo dne jde sestavit znovu od 17. 11. 2026 (stabilní možnosti jako Dnešní otázky), dnešek ne
    assert.equal(A.open('mystery', '2026-11-16', TODAY), false);
    assert.equal(A.open('mystery', '2026-11-17', TODAY), true);
    assert.equal(A.open('mystery', '2026-12-22', TODAY), true);
    assert.equal(A.open('mystery', TODAY, TODAY), false);
    assert.equal(A.game('mystery').short, 'Záhada');
    assert.deepEqual(A.monthRange(TODAY, ['mystery']), { from: '2026-11', to: '2026-12' });
    assert.equal(A.open('hadej-kde', '2026-12-19', TODAY), true);
    assert.equal(A.open('hadej-co', '2026-12-20', TODAY), true);
    assert.deepEqual(A.gamesOn('2026-12-21', TODAY, ['puzzle']).map(g => g.id), ['puzzle']);
    // Den, kdy archiv začíná, ještě archiv nemá (jen dnešní hra)
    assert.equal(A.monthRange('2026-11-13', ['vahy']), null);
    assert.deepEqual(A.monthRange('2026-12-20', ['vahy']), { from: '2026-11', to: '2026-12' });
    assert.deepEqual(A.monthRange(TODAY), { from: '2026-11', to: '2026-12' });
    assert.equal(A.defaultDay('2026-11-13', ['vahy']), '');
    assert.equal(A.defaultDay('2026-12-20', ['vahy']), '2026-12-19');
    assert.equal(A.defaultDay(TODAY), '2026-12-22');
});

test('kalendář: mřížka od pondělí, názvy dnů a měsíců česky', () => {
    const grid = A.monthGrid('2026-12');
    assert.equal(grid.length % 7, 0);
    assert.equal(grid[1], '2026-12-01', '1. 12. 2026 je úterý');
    assert.equal(grid.filter(Boolean).length, 31);
    assert.equal(A.formatDay('2026-12-03'), '3. 12.');
    assert.equal(A.longDay('2026-12-20'), 'neděle 20. 12.');
    assert.equal(A.monthTitle('2026-11'), 'listopad 2026');
    assert.equal(A.shiftMonth('2026-12', 1), '2027-01');
    assert.equal(A.shiftMonth('2026-12', -1), '2026-11');
});

test('XP za archiv: půlka základu, nejvýš 5 her s XP za den, opakování a hraný den bez XP', () => {
    let state = A.parse(null);
    assert.equal(A.xpLeft(state, TODAY), 5);
    let out = A.finish(state, { id: 'sorting', day: '2026-12-01', base: 30, today: TODAY, note: '2 pokusy' });
    assert.equal(out.reason, 'xp');
    assert.equal(out.xp, 15);
    state = out.state;
    assert.equal(A.entry(state, 'sorting', '2026-12-01').note, '2 pokusy');
    // Stejný den znovu: jen pro radost
    out = A.finish(state, { id: 'sorting', day: '2026-12-01', base: 30, today: TODAY });
    assert.equal(out.reason, 'again');
    assert.equal(out.xp, 0);
    assert.equal(A.entry(out.state, 'sorting', '2026-12-01').xp, 15, 'XP z první hry zůstává v záznamu');
    state = out.state;
    // Den odehraný v ten den: bez XP, ale do archivu se zapíše
    out = A.finish(state, { id: 'vahy', day: '2026-12-21', base: 20, today: TODAY, before: true });
    assert.equal(out.reason, 'before');
    assert.equal(out.xp, 0);
    state = out.state;
    assert.equal(A.xpLeft(state, TODAY), 4);
    // Dnešní otázky: každé téma je jedna hra
    for (const topic of ['zeme', 'hlavni-mesta', 'reky', 'hory']) {
        out = A.finish(state, { id: 'daily', day: '2026-12-02', topic, base: 25, today: TODAY, ok: true });
        assert.equal(out.reason, 'xp');
        assert.equal(out.xp, 13);
        state = out.state;
    }
    assert.equal(A.xpLeft(state, TODAY), 0);
    out = A.finish(state, { id: 'puzzle', day: '2026-12-02', base: 15, today: TODAY });
    assert.equal(out.reason, 'cap');
    assert.equal(out.xp, 0);
    assert.match(A.xpNote(out), /jen pro radost/);
    assert.equal(A.xpNote({ xp: 7, reason: 'xp' }, 3), 'Archiv za půlku XP, dnes ještě 3 hry s XP');
    assert.equal(A.xpNote({ xp: 7, reason: 'xp' }, 1), 'Archiv za půlku XP, dnes ještě 1 hra s XP');
    assert.match(A.xpNote({ xp: 7, reason: 'xp' }, 0), /už jen pro radost/);
    assert.match(A.xpNote({ xp: 0, reason: 'before' }), /už máš odehraný/);
    // Další den se strop obnoví
    out = A.finish(out.state, { id: 'chain', day: '2026-12-02', base: 40, today: '2026-12-24' });
    assert.equal(out.reason, 'xp');
    assert.equal(out.xp, 20);
    assert.equal(A.xpLeft(out.state, '2026-12-24'), 4);
    // Mimo rozsah hry se nic nezapíše
    out = A.finish(state, { id: 'vahy', day: '2026-11-10', base: 20, today: TODAY });
    assert.equal(out.reason, 'none');
    assert.equal(out.state, state);
    assert.equal(A.half(1), 1);
    assert.equal(A.half(0), 0);
    // Hra bez bodů (Řetězovka přetržená hned): bez XP, ale den se zapíše a do stropu se nepočítá
    const fresh = A.parse(null);
    out = A.finish(fresh, { id: 'chain', day: '2026-12-03', base: 0, today: TODAY });
    assert.equal(out.reason, 'zero');
    assert.equal(out.xp, 0);
    assert.equal(out.state.days['2026-12-03'].chain.xp, 0);
    assert.equal(A.xpLeft(out.state, TODAY), 5);
    assert.equal(A.xpNote(out, 3), 'Bez bodů, takže bez XP');
});

test('stav mudrlant.archiv: čtení přežije nesmysly a zachová platné záznamy', () => {
    const raw = { days: { '2026-12-01': { sorting: { at: TODAY, xp: 10, note: 'x'.repeat(200), ok: true }, 'daily:zeme': { at: 'nic', xp: -3 }, hack: { xp: 5 } }, nic: { sorting: {} } }, xp: { day: TODAY, games: 3 } };
    const state = A.parse(raw);
    assert.deepEqual(Object.keys(state.days), ['2026-12-01']);
    assert.deepEqual(Object.keys(state.days['2026-12-01']).sort(), ['daily:zeme', 'sorting']);
    assert.equal(state.days['2026-12-01'].sorting.note.length, 80);
    assert.equal(state.days['2026-12-01']['daily:zeme'].xp, 0);
    assert.equal(A.xpLeft(state, TODAY), 2);
    assert.deepEqual(A.parse('rozbité'), { v: 1, days: {}, xp: { day: '', games: 0 } });
    assert.deepEqual(JSON.parse(JSON.stringify(state)), state, 'stav jde uložit jako JSON');
});

test('značky kalendáře: odehráno v ten den má přednost před archivem', () => {
    let state = A.parse(null);
    state = A.finish(state, { id: 'sorting', day: '2026-12-21', base: 20, today: TODAY }).state;
    state = A.finish(state, { id: 'daily', day: '2026-12-21', topic: 'zeme', base: 20, today: TODAY }).state;
    const local = (id, day) => id === 'chain' && day === '2026-12-21';
    assert.deepEqual(A.marks(state, '2026-12-21', TODAY, local), [
        { id: 'daily', mark: 'archiv' }, { id: 'quiz', mark: '' }, { id: 'chain', mark: 'day' }, { id: 'sorting', mark: 'archiv' }, { id: 'vahy', mark: '' }, { id: 'puzzle', mark: '' },
        { id: 'hadej-co', mark: '' }, { id: 'hadej-kde', mark: '' }, { id: 'mystery', mark: '' }
    ]);
    assert.deepEqual(A.marks(state, '2026-12-21', TODAY, () => true, ['sorting']), [{ id: 'sorting', mark: 'day' }]);
    assert.deepEqual(A.marks(state, TODAY, TODAY, local), [], 'dnešek v archivu není');
});

test('Tajemná otázka v archivu: půlka základu běžné hry (10 + 2 × body), nevyřešeno bez XP, záznam přežije čtení', () => {
    // Vyřešeno se 3. nápovědou bez špatného tipu: 8 bodů, v běžné hře 26 XP, z archivu 13
    let out = A.finish(A.parse(null), { id: 'mystery', day: '2026-12-01', base: 26, today: TODAY, note: 'Vyřešeno s 3 nápovědami · 8 bodů', ok: true });
    assert.deepEqual([out.reason, out.xp], ['xp', 13]);
    assert.deepEqual(A.entry(out.state, 'mystery', '2026-12-01'), { at: TODAY, xp: 13, note: 'Vyřešeno s 3 nápovědami · 8 bodů', ok: true });
    assert.deepEqual(A.parse(JSON.parse(JSON.stringify(out.state))), out.state, 'záznam Tajemné otázky se při čtení neztratí');
    // Den hraný v ten den (záznam v mudrlant.mystery): bez XP
    out = A.finish(out.state, { id: 'mystery', day: '2026-12-02', base: 30, today: TODAY, before: true });
    assert.equal(out.reason, 'before');
    // Nevyřešeno: zapíše se, bez XP, do stropu se nepočítá
    const failed = A.finish(A.parse(null), { id: 'mystery', day: '2026-12-03', base: 0, today: TODAY, note: 'Nevyřešeno' });
    assert.deepEqual([failed.reason, failed.xp, A.xpLeft(failed.state, TODAY)], ['zero', 0, 5]);
    assert.equal(A.finish(A.parse(null), { id: 'mystery', day: '2026-11-16', base: 30, today: TODAY }).reason, 'none', 'před 17. 11. archiv Tajemné otázky není');
    assert.deepEqual(A.marks(out.state, '2026-12-01', TODAY, () => false, ['mystery']), [{ id: 'mystery', mark: 'archiv' }]);
});

test('Kvíz dne v archivu: půlka základu (XP za odpovědi + 30 za dokončení), záznam se nezahodí při čtení', () => {
    // 9 správně za 4 body (9 × 30) a jedna špatně (2): odpovědi 272 + 30 za dokončení = 302, z archivu 151
    let out = A.finish(A.parse(null), { id: 'quiz', day: '2026-12-01', base: 302, today: TODAY, note: '9/10 · 36 bodů', ok: false });
    assert.deepEqual([out.reason, out.xp], ['xp', 151]);
    assert.deepEqual(A.entry(out.state, 'quiz', '2026-12-01'), { at: TODAY, xp: 151, note: '9/10 · 36 bodů', ok: false });
    assert.deepEqual(A.parse(JSON.parse(JSON.stringify(out.state))), out.state, 'záznam Kvízu dne se při čtení neztratí');
    assert.deepEqual(A.marks(out.state, '2026-12-01', TODAY, () => false, ['quiz']), [{ id: 'quiz', mark: 'archiv' }]);
    // Znovu stejný den, den hraný v ten den a den před 23. 11.
    assert.equal(A.finish(out.state, { id: 'quiz', day: '2026-12-01', base: 302, today: TODAY }).reason, 'again');
    assert.equal(A.finish(out.state, { id: 'quiz', day: '2026-12-02', base: 302, today: TODAY, before: true }).reason, 'before');
    assert.equal(A.finish(A.parse(null), { id: 'quiz', day: '2026-11-22', base: 302, today: TODAY }).reason, 'none');
});
