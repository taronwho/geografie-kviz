// Kontrola Hnízda před Vánoci 2026 (docs/sovicka/103-kontrola-hnizda.md): usazení staré kopie na druhém zařízení nic nepokazí, dny a následky
// péče, odměny a jejich srážení, sloučení dvou zařízení. Ke každé opravené chybě je tu scénář, který bez opravy padá.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Usazeni = require('../nest-usazeni.js');

const D0 = '2026-12-01';
const at = (n) => Nest.addDays(D0, n);
const ms = (n, hour = 12) => Date.parse(`${at(n)}T${String(hour).padStart(2, '0')}:00:00Z`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const give = (state, items, key, day) => { const s = copy(state); s.g[key] = { d: day, i: items }; return s; };
const warmDay = (state, n) => { const r = Nest.care(give(state, { decka: 1 }, `test|decka|${n}`, at(n)), at(n), 'teplo', 'decka', ms(n)); assert.ok(r.ok, `teplo ${n}: ${r.reason}`); return r.state; };
const careDay = (state, n) => {
    let s = give(state, { brouci: 1, koupel: 1, lampicka: 1 }, `test|${n}`, at(n));
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) {
        const r = Nest.care(s, at(n), need, item, ms(n));
        assert.ok(r.ok, `${at(n)} ${need}: ${r.reason}`);
        s = r.state;
    }
    const sweep = Nest.careExtra(s, at(n), 'uklid', null, ms(n));
    return sweep.ok ? sweep.state : s;
};
// Vejce od dne 0, vylíhnuté v den 7 (druh pevně: náhodný by mohl odejít do svého domova)
const start = () => Nest.acceptOffer(Nest.emptyState('telefon'), D0, ms(0)).state;
const hatched = () => {
    let s = start();
    for (let n = 0; n < 7; n++) s = warmDay(s, n);
    s = Nest.hatch(s, at(7), 'Pírko', ms(7)).state;
    s.c['e-prvni'].sp = 'sycek';
    return s;
};
const tablet = (state) => ({ ...copy(state), me: 'tablet' });
const ILL = (c) => Nest.sickList(c).map(ill => ill.id);
// Obě pořadí sloučení musí dát totéž
const merged = (a, b, day, now) => {
    const m = Nest.merge(a, b, day, now);
    const n = Nest.merge(b, a, day, now);
    assert.deepEqual(n.c, m.c, 'nezáleží na pořadí');
    return m;
};

test('druhé zařízení otevřené po dnech nezaloží nemoc tvorovi, o kterého se hráč staral jinde', () => {
    const base = careDay(hatched(), 8);
    for (const gap of [4, 5, 8, 12]) {
        let phone = base;
        for (let n = 9; n < 8 + gap; n++) phone = careDay(phone, n);
        const today = 8 + gap;
        const old = Nest.settle(tablet(base), at(today), ms(today));
        if (gap >= 5) assert.ok(ILL(old.state.c['e-prvni']).length, `po ${gap} dnech stará kopie onemocní`);
        const m = merged(phone, old.state, at(today), ms(today, 13));
        assert.deepEqual(ILL(m.c['e-prvni']), [], `po ${gap} dnech bez péče na druhém zařízení je tvor zdravý`);
        assert.equal(m.c['e-prvni'].w, 'nest');
        assert.equal(Nest.growth(careDay(m, today).c['e-prvni']), Nest.growth(phone.c['e-prvni']) + 1, 'dnešní péče se počítá');
        // I když hráč na druhém zařízení stihne dát péči dřív, než se stav sloučí
        const cared = Nest.care(old.state, at(today), 'voda', null, ms(today)).state;
        assert.deepEqual(ILL(merged(phone, cared, at(today), ms(today, 13)).c['e-prvni']), []);
    }
});

test('skutečná nemoc sloučením nezmizí', () => {
    const base = careDay(hatched(), 8);
    const ill = Nest.settle(base, at(14), ms(14)).state;
    assert.ok(ILL(ill.c['e-prvni']).length >= 4);
    assert.deepEqual(ILL(merged(ill, tablet(base), at(14), ms(14)).c['e-prvni']), ILL(ill.c['e-prvni']), 'druhé zařízení o péči taky neví');
    // Hlad zahnala péče jinde, ostatní potřeby ne
    const fed = Nest.care(give(tablet(base), { brouci: 1 }, 'test|x', at(11)), at(11), 'hlad', 'brouci', ms(11)).state;
    const left = ILL(merged(ill, fed, at(14), ms(14)).c['e-prvni']);
    assert.ok(!left.includes('bricho') && left.includes('peri') && left.includes('zizen'), left.join());
});

test('samočinná změna při usazení nepřebije to, co hráč udělal na druhém zařízení', () => {
    // Odlet podle staré kopie: at jen o 1 víc než předtím, ne teď
    const base = careDay(hatched(), 8);
    const gone = Nest.settle(base, at(40), ms(40)).state;
    assert.equal(gone.c['e-prvni'].end, 'flown');
    assert.equal(gone.c['e-prvni'].at, base.c['e-prvni'].at + 1);
    // Náhradní vejce, které hráč na jednom zařízení vložil do hnízda a zahřál, druhé zařízení nevrátí do skladu
    const moved = Nest.moveToNest(gone, 'e-prvni-n', at(40), ms(40, 13));
    assert.ok(moved.ok, moved.reason);
    const late = Nest.settle(tablet(base), at(42), ms(42)).state;
    assert.equal(late.c['e-prvni-n'].w, 'sklad');
    assert.equal(merged(moved.state, late, at(42), ms(42)).c['e-prvni-n'].w, 'nest');
});

test('super vzácné vejce uklizené do skladu na druhém zařízení: vylíhnutý tvor zůstane doma', () => {
    const base = start();
    base.c['e-prvni'].eg = { ...base.c['e-prvni'].eg, s: Object.keys(Nest.EGG_SHAPES).find(s => Nest.isSuperEgg({ s })) };
    const egg = Nest.parse(warmDay(base, 0));
    assert.ok(Nest.isSuperEgg(egg.c['e-prvni'].eg));
    const old = Nest.settle(tablet(egg), at(20), ms(20)).state;
    assert.equal(old.c['e-prvni'].w, 'sklad', 'stará kopie ho uklidila do skladu');
    let phone = egg;
    for (let n = 1; n < 12; n++) phone = warmDay(phone, n);
    const home = phone.c['e-prvni'].w;
    const m = merged(phone, old, at(20), ms(20));
    assert.equal(m.c['e-prvni'].w, home, 'zahřívané vejce zůstane, kde je');
    assert.equal(m.c['e-prvni'].st, '');
    const live = copy(phone);
    Object.assign(live.c['e-prvni'], { hatched: at(12), w: 'nest', at: ms(12) });
    const later = copy(old);
    later.c['e-prvni'].at = ms(20);
    assert.notEqual(merged(live, later, at(20), ms(20)).c['e-prvni'].w, 'sklad', 'vylíhnutý tvor do skladu nepatří');
});

test('vrácené vejce (oprava zchladlých): vejce, které je jinde v hnízdě nebo vylíhnuté, se do skladu nevrátí', () => {
    // Vejce zchladlo starou chybou (bez vl), telefon ho vrátil do skladu, hráč ho vložil do hnízda a dál zahřívá
    const cooled = start();
    Object.assign(cooled.c['e-prvni'], { w: 'memory', end: 'cooled', endDay: at(14), endCare: D0, at: ms(14) });
    delete cooled.c['e-prvni'].vl;
    const phone1 = Nest.settle(cooled, at(20), ms(20)).state;
    assert.equal(phone1.c['e-prvni'].w, 'sklad');
    let phone = Nest.moveToNest(phone1, 'e-prvni', at(20), ms(20, 13)).state;
    for (let n = 20; n < 24; n++) phone = warmDay(phone, n);
    const late = Nest.settle(tablet(cooled), at(24), ms(24)).state;
    assert.equal(late.c['e-prvni'].w, 'sklad');
    assert.equal(merged(phone, late, at(24), ms(24)).c['e-prvni'].w, 'nest');
    for (let n = 24; n < 27; n++) phone = warmDay(phone, n);
    const chick = Nest.hatch(phone, at(27), 'Pírko', ms(27)).state;
    assert.ok(chick.c['e-prvni'].hatched);
    assert.notEqual(merged(chick, Nest.settle(tablet(cooled), at(28), ms(28)).state, at(28), ms(28)).c['e-prvni'].w, 'sklad');
});

test('vejce, které na druhém zařízení po 60 dnech ve skladu zchladlo, zůstane tam, kde ho hráč zahřívá', () => {
    const base = start();
    base.c.sklad1 = { ...copy(base.c['e-prvni']), w: 'sklad', st: D0, at: ms(0), got: D0 };
    base.c['e-prvni'].w = 'memory'; base.c['e-prvni'].end = 'given';
    const inNest = Nest.moveToNest(base, 'sklad1', at(50), ms(50));
    assert.ok(inNest.ok, inNest.reason);
    const old = Nest.settle(tablet(base), at(61), ms(61)).state;
    assert.ok(old.x.sklad1, 'na starém zařízení je pryč');
    const m = merged(inNest.state, old, at(61), ms(61));
    assert.equal(m.c.sklad1.w, 'nest');
    assert.equal(m.x.sklad1, undefined);
});

test('nest-usazeni.js: s účtem počká první usazení dne na synchronizaci, bez účtu a bez sítě ne', () => {
    let clock = 0; let day = D0; let user = 'u1'; let online = true;
    const timers = []; const calls = { sync: 0, redraw: 0 };
    const gate = Usazeni.create({ account: () => user, day: () => day, online: () => online, sync: () => { calls.sync += 1; }, redraw: () => { calls.redraw += 1; }, now: () => clock, later: (fn, wait) => timers.push({ fn, at: clock + wait }) });
    const pass = (by) => { clock += by; for (const timer of timers.splice(0)) { if (timer.at <= clock) timer.fn(); else timers.push(timer); } };
    assert.equal(gate.waiting(), true);
    assert.equal(gate.waiting(), true);
    assert.equal(gate.pending(), true);
    pass(0);
    assert.equal(calls.sync, 1, 'synchronizaci spustí jednou');
    gate.done('u1');
    assert.equal(gate.waiting(), false);
    pass(0);
    assert.equal(calls.redraw, 1, 'po sloučení se překreslí');
    pass(Usazeni.WAIT_MS);
    assert.equal(calls.redraw, 1, 'a dál už ne');
    // Nový den v aplikaci otevřené přes noc: znovu nejdřív synchronizace. Neodpoví: po WAIT_MS se usadí i tak
    day = at(1);
    assert.equal(gate.waiting(), true);
    pass(Usazeni.WAIT_MS);
    assert.equal(gate.waiting(), false);
    pass(0);
    assert.deepEqual(calls, { sync: 2, redraw: 2 });
    day = at(2); online = false;
    assert.equal(gate.waiting(), false, 'bez sítě se nečeká');
    online = true; user = '';
    assert.equal(gate.waiting(), false, 'bez účtu se nečeká');
    user = 'u2';
    gate.done('u2');
    assert.equal(gate.waiting(), false, 'sloučeno dřív, než se Hnízdo zeptalo');
});
