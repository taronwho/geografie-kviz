// Čistý den (cisty-den.js, docs/sovicka/77-cisty-den.md): podmínky dne, místní záznam, série, kalendář a tvorové pro oslavu
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../cisty-den.js');
const Nest = require('../nest.js');

test('stav dne: čistý jen se všemi hrami, splněným Hnízdem a bez upozornění', () => {
    const nestDone = { done: true, care: { done: 5, total: 5 } };
    assert.deepEqual(C.status({ games: { done: 9, total: 9 }, nest: nestDone, alerts: 0 }),
        { games: { done: 9, total: 9 }, nest: { done: 5, total: 5 }, alerts: { left: 0 }, clean: true });
    assert.equal(C.status({ games: { done: 8, total: 9 }, nest: nestDone, alerts: 0 }).clean, false, 'chybí hra');
    assert.equal(C.status({ games: { done: 9, total: 9 }, nest: nestDone, alerts: 1 }).clean, false, 'upozornění');
    assert.equal(C.status({ games: { done: 0, total: 0 }, nest: null, alerts: 0 }).clean, false, 'bez her dne není čistý den');
    // Bez Hnízda (null) a bez tvora (nabídka, prázdné hnízdo) je Hnízdo splněné
    assert.equal(C.status({ games: { done: 3, total: 3 }, nest: null, alerts: 0 }).clean, true);
    assert.equal(C.status({ games: { done: 3, total: 3 }, nest: { offer: true, clean: true }, alerts: 0 }).clean, true);
    assert.equal(C.status({ games: { done: 3, total: 3 }, nest: { empty: true, clean: true }, alerts: 0 }).clean, true);
    // Péče nehotová
    const care = C.status({ games: { done: 3, total: 3 }, nest: { done: false, clean: false, care: { done: 2, total: 5 } }, alerts: 0 });
    assert.deepEqual(care.nest, { done: 2, total: 5 });
    assert.equal(care.clean, false);
    // Nemoc nebo líhnutí při hotové péči: o jeden úkon víc
    assert.deepEqual(C.status({ games: { done: 1, total: 1 }, nest: { clean: false, care: { done: 5, total: 5 } }, alerts: 0 }).nest, { done: 5, total: 6 });
    assert.deepEqual(C.status({ games: { done: 1, total: 1 }, nest: { hot: true, clean: false }, alerts: 0 }).nest, { done: 0, total: 1 });
    // Starší řádek bez clean: rozhoduje done
    assert.equal(C.nestStatus({ done: true }).met, true);
    assert.equal(C.nestStatus({ done: false }).met, false);
});

test('co chybí: text pro čtečku', () => {
    assert.equal(C.missingText(C.status({ games: { done: 7, total: 9 }, nest: { clean: false, care: { done: 1, total: 3 } }, alerts: 2 })), 'Zbývá: 2 hry dne, péče v Hnízdě, 2 upozornění');
    assert.equal(C.missingText(C.status({ games: { done: 4, total: 9 }, nest: null, alerts: 0 })), 'Zbývá: 5 her dne');
    assert.equal(C.missingText(C.status({ games: { done: 1, total: 1 }, nest: null, alerts: 1 })), 'Zbývá: 1 upozornění');
    assert.equal(C.missingText(C.status({ games: { done: 1, total: 1 }, nest: null, alerts: 0 })), '');
});

test('místní záznam: majitel, den, oslava jednou a potvrzení serverem', () => {
    let s = C.forUser(null, 'host');
    assert.deepEqual(s, { v: 1, u: 'host', days: {}, seen: '', kind: '' });
    s = C.markLocal(s, '2026-12-21');
    s = C.markSeen(s, '2026-12-21', 'ohnostroj');
    assert.equal(C.isClean(s, '2026-12-21'), true);
    assert.equal(s.seen, '2026-12-21');
    assert.equal(s.kind, 'ohnostroj');
    assert.deepEqual(C.pending(s), ['2026-12-21']);
    // Jiný účet nezdědí dny hosta, jen poslední animaci
    const other = C.forUser(s, 'u1');
    assert.deepEqual(other.days, {});
    assert.equal(other.seen, '');
    assert.equal(other.kind, 'ohnostroj');
    // Odpověď claim_clean_day potvrdí den
    let u = C.markLocal(C.forUser(null, 'u1'), '2026-12-21');
    u = C.applyServer(u, { day: '2026-12-21', feathers: 30, streak: 7, pack: true, fresh: true });
    assert.deepEqual(u.days['2026-12-21'], { srv: 1, f: 30, s: 7, p: 1 });
    assert.deepEqual(C.pending(u), []);
    // Seznam ze serveru za měsíc: nepotvrzené místní dny v rozsahu zmizí, dnešek zůstane (čeká na zápis)
    u = C.markLocal(C.markLocal(u, '2026-12-10'), '2026-12-22');
    u = C.applyServer(u, [{ d: '2026-12-20', f: 20, s: 6, p: false }], { from: '2026-12-01', to: '2026-12-31' }, '2026-12-22');
    assert.deepEqual(Object.keys(u.days).sort(), ['2026-12-20', '2026-12-21', '2026-12-22']);
    assert.deepEqual(u.days['2026-12-20'], { srv: 1, f: 20, s: 6 });
    // Nesmysly se zahodí
    const bad = C.parse({ u: 'x', days: { '2026-02-30': {}, nope: {}, '2026-12-01': { srv: 1, f: 99, s: -1, p: 1 } }, seen: 'včera', kind: 'A b!' });
    assert.deepEqual(bad.days, { '2026-12-01': { srv: 1, p: 1 } });
    assert.equal(bad.seen, '');
    assert.equal(bad.kind, 'b');
});

test('série, balíček po 7 dnech a celé čisté měsíce', () => {
    let s = C.forUser(null, 'host');
    for (let d = '2026-11-01'; d <= '2026-11-30'; d = C.addDays(d, 1)) s = C.markLocal(s, d);
    for (const d of ['2026-12-18', '2026-12-19', '2026-12-20']) s = C.markLocal(s, d);
    assert.equal(C.streakAt(s, '2026-11-30'), 30);
    assert.equal(C.streakAt(s, '2026-12-20'), 3);
    assert.equal(C.streakAt(s, '2026-12-21'), 0);
    // Dnes ještě není čistý: série platí od včerejška, předevčírem už ne
    assert.equal(C.streakNow(s, '2026-12-21'), 3);
    assert.equal(C.streakNow(s, '2026-12-22'), 0);
    assert.equal(C.streakNow(C.markLocal(s, '2026-12-21'), '2026-12-21'), 4);
    assert.deepEqual([0, 1, 6, 7, 8, 14].map(C.untilPack), [7, 6, 1, 7, 6, 7]);
    assert.equal(C.fullMonths(s), 1, 'listopad celý');
    assert.equal(C.fullMonths(C.markLocal(C.forUser(null, 'host'), '2026-02-01')), 0);
    // Čisté neděle (tapeta): 1., 8., 15., 22. a 29. 11. a 20. 12. 2026
    assert.deepEqual(C.sundays(s, '2026-12'), ['2026-12-20']);
    assert.deepEqual(C.sundays(s, '2026-11'), ['2026-11-29', '2026-11-22', '2026-11-15', '2026-11-08', '2026-11-01']);
});

test('kalendář: mřížka od pondělí, názvy a rozsah měsíce', () => {
    const grid = C.monthGrid('2026-12');
    assert.equal(grid.length % 7, 0);
    assert.equal(grid[0], null, '1. 12. 2026 je úterý');
    assert.equal(grid[1], '2026-12-01');
    assert.equal(grid.filter(Boolean).length, 31);
    assert.equal(C.monthTitle('2026-12'), 'prosinec 2026');
    assert.equal(C.shiftMonth('2026-01', -1), '2025-12');
    assert.equal(C.longDay('2026-12-20'), 'neděle 20. prosince');
    assert.deepEqual(C.monthRange('2028-02'), { from: '2028-02-01', to: '2028-02-29' });
    assert.equal(C.daysIn('2026-02'), 28);
});

test('odměna: text do panelu a klíč balíčku', () => {
    assert.equal(C.rewardText({ kind: 'feathers', amount: 30 }), '+30 peříček');
    assert.equal(C.rewardText({ kind: 'pack', title: 'Blankytný balíček' }), 'Balíček karet: Blankytný balíček');
    assert.equal(C.rewardText(null), '');
    assert.equal(C.packId('2026-12-21'), 'cisty-2026-12-21');
});

test('tvorové pro oslavu a tapetu: domovy první, pak les, nejvýš 6', () => {
    const egg = { sp: 'sova', hatched: false, w: 'nest' };
    const tvor = (sp, w, at, name, extra = {}) => ({ sp, w, at, name, hatched: true, gn: 99, grown: [], boost: [], ...extra });
    const state = {
        c: {
            a: tvor('sova', 'forest', 5, 'Les1'), b: tvor('sova', 'lipa', 1, 'Lipka'), e: egg, d: tvor('sova', 'nest', 2, 'Dub'),
            f: tvor('sova', 'forest', 9, 'Les2'), g: tvor('sova', 'sklad', 3, 'Sklad'), h: tvor('sova', 'forest', 1, 'Les3'),
            i: tvor('sova', 'forest', 2, 'Les4'), j: tvor('sova', 'forest', 3, 'Les5')
        }
    };
    const { creatures, home } = C.creaturesOf(Nest, state);
    assert.equal(creatures.length, 6);
    assert.deepEqual(creatures.map(c => c.name), ['Dub', 'Lipka', 'Les2', 'Les1', 'Les5', 'Les4']);
    assert.equal(home, 'nest');
    for (const c of creatures) {
        assert.deepEqual(Object.keys(c).sort(), ['color', 'name', 'phase', 'species']);
        assert.equal(c.species, 'sova');
        assert.ok(Number.isInteger(c.phase) && c.phase >= 1 && c.phase <= 5);
        assert.equal(typeof c.color, 'string');
    }
    // Jen les: domov hnízdo; bez tvorů nic
    assert.equal(C.creaturesOf(Nest, { c: { a: tvor('sova', 'forest', 1, 'A') } }).home, 'nest');
    assert.equal(C.creaturesOf(Nest, { c: { a: tvor('sova', 'skala', 1, 'A') } }).home, 'skala');
    assert.deepEqual(C.creaturesOf(Nest, { c: { e: egg } }), { creatures: [], home: null });
    assert.deepEqual(C.creaturesOf(null, null), { creatures: [], home: null });
});

test('od schématu 96: předměty a balíček dne v záznamu, id balíčku, milníky', () => {
    const st = C.applyServer({}, [
        { d: '2026-12-21', f: 15, s: 60, p: false, i: { mech: 2, ozdoba: 1, brouci: 3, vlna: 0 }, k: 'm60' },
        { day: '2026-12-14', feathers: 30, streak: 7, pack: true, items: {}, pk: null },
        { d: '2026-12-15', f: 10, s: 8, p: false, k: 'zlata' }
    ]);
    assert.deepEqual(st.days['2026-12-21'], { srv: 1, f: 15, s: 60, i: { mech: 2, ozdoba: 1 }, k: 'm60' });
    assert.deepEqual(st.days['2026-12-14'], { srv: 1, f: 30, s: 7, p: 1 });
    assert.deepEqual(st.days['2026-12-15'], { srv: 1, f: 10, s: 8 });
    // Přežije uložení
    assert.deepEqual(C.parse(JSON.parse(JSON.stringify(st))).days['2026-12-21'].i, { mech: 2, ozdoba: 1 });
    assert.deepEqual(C.packsOf(st.days['2026-12-21']), [{ k: 'm60', title: 'Bronzový balíček' }]);
    assert.deepEqual(C.packsOf(st.days['2026-12-14']), [{ k: '', title: 'Blankytný balíček' }]);
    assert.deepEqual(C.packsOf(st.days['2026-12-15']), []);
    assert.equal(C.packId('2026-12-21', 'karty'), 'cisty-2026-12-21-karty');
    assert.equal(C.packId('2026-12-21', 'x'), 'cisty-2026-12-21');
    assert.deepEqual(C.nextMilestone(0), { at: 60, left: 60 });
    assert.deepEqual(C.nextMilestone(60), { at: 120, left: 60 });
    assert.deepEqual(C.nextMilestone(359), { at: 360, left: 1 });
    assert.deepEqual(C.nextMilestone(360), { at: 0, left: 0 });
    assert.deepEqual(C.FEATHERS, [10, 15, 20, 30, 40]);
});
