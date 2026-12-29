// Hlídání babičkou sovou, vejce ve skladu, čekající vejce za sérii a konečný prodej (docs/sovicka/107-hlidani-sklad-datum.md): každé
// pravidlo i jeho sloučení ze dvou zařízení v obou směrech.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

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
const start = () => Nest.acceptOffer(Nest.emptyState('telefon'), D0, ms(0)).state;
const hatched = () => {
    let s = start();
    for (let n = 0; n < 7; n++) s = warmDay(s, n);
    // Pevný druh ze stromu: náhodný pták ze země by se po vylíhnutí přestěhoval do Tajemného hnízda (oddíl 164)
    s.c[Nest.nestId(s)].sp = 'sycek';
    s = Nest.hatch(s, at(7), 'Pírko', ms(7)).state;
    s.c['e-prvni'].sp = 'sycek';
    s.c['e-prvni'].w = 'nest';
    return s;
};
const tablet = (state) => ({ ...copy(state), me: 'tablet' });
const owl = (state) => state.c['e-prvni'];
const ILL = (state) => Nest.sickList(owl(state)).map(ill => ill.id);
const settle = (state, n) => Nest.settle(state, at(n), ms(n));
const kinds = (r) => r.events.map(event => event.kind);
const merged = (a, b, n) => {
    const m = Nest.merge(a, b, at(n), ms(n));
    const r = Nest.merge(b, a, at(n), ms(n));
    for (const key of ['c', 'x', 'g', 'sits']) assert.deepEqual(r[key], m[key], `nezáleží na pořadí: ${key}`);
    return m;
};
const egg = (state, id, n, tier = 'vzacne') => {
    const s = copy(state);
    const shape = Object.keys(Nest.EGG_SHAPES).find(key => Nest.EGG_SHAPES[key].tier === tier);
    s.c[id] = { ...copy(start().c['e-prvni']), eg: { s: shape, c: 'kremova' }, got: at(n), w: 'sklad', st: at(n), at: ms(n), done: {}, grown: [], vl: '' };
    return Nest.parse(s);
};

// --- Konec hlídání ---
test('hlídání, které doběhne samo, dá stejně času jako dřívější ukončení hráčem', () => {
    // Péče v den 8, hlídání od 12 (před ním už 3 dny bez péče) do 25
    const on = Nest.startSit(settle(careDay(hatched(), 8), 12).state, at(12)).state;
    assert.equal(on.sits[at(12)].to, at(25));
    // Dřívější konec v den 25 = hlídání skončilo 24, první běžný den je 25; samo skončí 25, první běžný den je 26
    const early = Nest.endSit(on, at(25)).state;
    for (let k = 0; k < 20; k++) {
        const mine = settle(early, 25 + k);
        const auto = settle(on, 26 + k);
        assert.deepEqual(ILL(auto.state), ILL(mine.state), `nemoci ${k} dní po návratu`);
        assert.equal(owl(auto.state).w, owl(mine.state).w, `místo ${k} dní po návratu`);
        assert.equal(Nest.neglect(auto.state, owl(auto.state), at(26 + k)), Nest.neglect(mine.state, owl(mine.state), at(25 + k)));
        const days = (state, n) => Nest.needView(state, owl(state), at(n)).map(need => [need.id, need.days, need.level]);
        if (owl(auto.state).w === 'nest') assert.deepEqual(days(auto.state, 26 + k), days(mine.state, 25 + k));
    }
    // Odlet 14 dní po hlídání, ne 11
    assert.equal(owl(settle(on, 38).state).w, 'nest');
    const gone = owl(settle(on, 45).state);
    assert.equal(gone.end, 'flown');
    assert.equal(gone.endDay, at(39));
});

test('po hlídání má čas i vejce a tvor, který přišel během hlídání; pozdější příchod se nepočítá', () => {
    let s = Nest.startSit(settle(warmDay(start(), 0), 9).state, at(9)).state;
    assert.equal(s.sits[at(9)].to, at(22));
    assert.equal(Nest.neglect(s, owl(s), at(23)), 1);
    assert.equal(owl(settle(s, 35).state).w, 'nest');
    assert.equal(owl(settle(s, 36).state).end, 'cooled');
    // Vejce vložené do hnízda až po hlídání: rozhoduje den vložení (vl)
    s = egg(s, 'nove', 5);
    s.c['e-prvni'].w = 'sklad'; s.c['e-prvni'].st = at(22);
    const later = Nest.moveToNest(s, 'nove', at(30), ms(30));
    assert.ok(later.ok, later.reason);
    assert.equal(later.state.c.nove.vl, at(30));
    assert.equal(Nest.neglect(later.state, later.state.c.nove, at(34)), 4);
    assert.equal(settle(later.state, 43).state.c.nove.w, 'nest');
    assert.equal(settle(later.state, 44).state.c.nove.end, 'cooled');
});

test('upozornění po hlídání: nemoc až 5 dní a odlet den předem podle konce hlídání', () => {
    const on = Nest.startSit(settle(careDay(hatched(), 8), 12).state, at(12)).state;
    const list = Nest.alerts(on, at(12), ms(12));
    assert.deepEqual(list.map(({ d, k }) => [d, k]), [[at(30), 'sick'], [at(38), 'away']]);
});

test('zrušené hlídání a hlídání ukončené na druhém zařízení čas nepřidají', () => {
    const base = settle(careDay(hatched(), 8), 12).state;
    const on = Nest.startSit(base, at(12)).state;
    const off = Nest.endSit(on, at(12)).state;
    assert.equal(Nest.neglect(off, owl(off), at(13)), 5);
    // Telefon o zrušení neví a po konci hlídání se otevře bez sítě; po sloučení platí zrušení
    const blind = settle(tablet(on), 27).state;
    assert.deepEqual(ILL(blind), []);
    const back = settle(merged(off, blind, 27), 27).state;
    assert.equal(owl(back).end, 'flown');
    assert.equal(owl(back).endDay, at(22));
    // Ukončené v den 15 na telefonu, tablet o tom neví
    const short = Nest.endSit(on, at(15)).state;
    const late = settle(tablet(on), 27).state;
    const m = settle(merged(short, late, 27), 27).state;
    assert.equal(Nest.neglect(m, owl(m), at(27)), 13);
    assert.ok(ILL(m).includes('bricho'), 'nemoc od dne 19 platí');
});

test('zařízení, které o hlídání neví, tvorovi nic neudělá: nemoc, paraziti, odlet i uklizené vejce', () => {
    // Péče v den 10, týž den hlídání (10 až 23); tablet má starou kopii a je bez sítě
    const base = careDay(careDay(hatched(), 8), 10);
    const phone = Nest.startSit(base, at(10)).state;
    for (const n of [15, 20, 24, 30, 36]) {
        const stale = settle(tablet(base), n);
        assert.ok(ILL(stale.state).length || owl(stale.state).w === 'memory');
        const m = merged(phone, stale.state, n);
        assert.equal(owl(m).w, 'nest', `den ${n}: tvor je doma`);
        assert.equal(owl(m).end, '');
        const now = settle(m, n).state;
        const only = settle(phone, n).state;
        assert.deepEqual(owl(now).sick, owl(only).sick, `den ${n}: jen skutečné nemoci`);
        // Další sloučení se starou kopií nic nevrátí
        assert.equal(owl(merged(now, stale.state, n)).w, 'nest');
        assert.deepEqual(ILL(merged(now, stale.state, n)), ILL(now));
    }
    // Skutečný odlet po hlídání platí, i když ho tablet spočítal dřív
    const gone = settle(merged(phone, settle(tablet(base), 50).state, 50), 50).state;
    assert.equal(owl(gone).endDay, at(37));
    // Nemoc z doby před hlídáním zůstane, i když přišla v den jeho začátku
    const ill = settle(careDay(hatched(), 8), 13).state;
    assert.ok(ILL(ill).length);
    const sit = Nest.startSit(ill, at(13)).state;
    assert.deepEqual(ILL(merged(sit, tablet(ill), 14)), ILL(ill));
    // ani když ji zařízení bez hlídání přepsalo pozdějším dnem
    const again = settle(tablet(careDay(ill, 13)), 20).state;
    assert.equal(owl(again).sick.bricho, at(18));
    assert.equal(owl(merged(Nest.startSit(careDay(ill, 13), at(14)).state, again, 20)).sick.bricho, at(13));
    // Super vzácné vejce, které tablet uklidil do skladu
    const nest = start();
    owl(nest).eg = { ...owl(nest).eg, s: Object.keys(Nest.EGG_SHAPES).find(s => Nest.isSuperEgg({ s }) && !Nest.EGG_SHAPES[s].season) };
    const superEgg = Nest.parse(warmDay(nest, 0));
    const place = owl(superEgg).w;
    const guarded = Nest.startSit(superEgg, at(1)).state;
    const stored = settle(tablet(superEgg), 15).state;
    assert.equal(owl(stored).w, 'sklad');
    assert.equal(owl(merged(guarded, stored, 15)).w, place);
    assert.equal(owl(merged(superEgg, stored, 15)).w, 'sklad', 'bez hlídání úklid platí');
});

// --- Sklad ---
test('60 dní ve skladu během hlídání stojí, zrušené hlídání nic nezmění', () => {
    const s = egg(careDay(hatched(), 8), 'vejce-1', 2);
    assert.equal(Nest.storeLeft(s, s.c['vejce-1'], at(9)), 53);
    const on = Nest.startSit(s, at(9)).state;
    assert.equal(Nest.storeLeft(on, on.c['vejce-1'], at(9)), 54, 'den začátku už hlídá babička');
    assert.equal(Nest.storeLeft(on, on.c['vejce-1'], at(22)), 54);
    assert.equal(Nest.storeLeft(on, on.c['vejce-1'], at(23)), 53);
    assert.equal(settle(on, 75).state.c['vejce-1'].w, 'sklad');
    const cold = settle(on, 76);
    assert.ok(!cold.state.c['vejce-1'] && kinds(cold).includes('stored-cooled'));
    // Zrušené v den začátku a dřív ukončené
    const off = Nest.endSit(on, at(9)).state;
    assert.equal(settle(off, 61).state.c['vejce-1'].w, 'sklad');
    assert.ok(!settle(off, 62).state.c['vejce-1']);
    const short = Nest.endSit(on, at(12)).state;
    assert.equal(settle(short, 64).state.c['vejce-1'].w, 'sklad');
    assert.ok(!settle(short, 65).state.c['vejce-1']);
    // Vejce, které přišlo do skladu během hlídání
    const mid = egg(on, 'vejce-2', 15);
    assert.equal(Nest.storeLeft(mid, mid.c['vejce-2'], at(22)), 60);
    assert.equal(Nest.storeLeft(mid, mid.c['vejce-2'], at(24)), 58);
});

test('vejce, které zařízení bez hlídání nechalo vychladnout, se sloučením vrátí; zrušené hlídání ho nevrátí', () => {
    const s = egg(careDay(hatched(), 8), 'vejce-1', 2);
    const on = Nest.startSit(s, at(9)).state;
    const blind = settle(tablet(s), 65).state;
    assert.ok(!blind.c['vejce-1'] && blind.x['vejce-1']);
    const m = merged(on, blind, 65);
    assert.equal(m.c['vejce-1'].w, 'sklad');
    assert.ok(!m.x['vejce-1']);
    assert.equal(Nest.storeLeft(m, m.c['vejce-1'], at(65)), 11);
    // Druhé vychladnutí už peříčka nepřidá
    const once = Nest.balance(m).feathers;
    const cold = settle(m, 76).state;
    assert.ok(!cold.c['vejce-1']);
    assert.equal(Nest.balance(cold).feathers, once);
    // Hlídání na tabletu zrušené: telefon, který o tom neví, má vejce ještě ve skladu
    const off = Nest.endSit(tablet(on), at(9)).state;
    const gone = settle(off, 65).state;
    assert.ok(!gone.c['vejce-1']);
    assert.ok(!merged(settle(on, 65).state, gone, 65).c['vejce-1']);
});

// --- Vejce za sérii 30 dní ---
const full = (n = 8) => { let s = careDay(hatched(), 8); for (let i = 0; i < Nest.STORE_MAX; i++) s = egg(s, `plno-${i}`, n); return s; };
const quiz = (s, n, streak, game = 'kviz') => Nest.reward(s, game, { today: at(n), seed: 'hrac', streak, count: 3, now: ms(n) });
const streakEggs = (s) => Object.keys(s.c).filter(id => /^[sd]-30-/.test(id));

test('vejce za sérii při plném skladu počká, i když se série mezitím přeruší, a přijde jen jednou', () => {
    const r = quiz(full(), 9, 30);
    assert.deepEqual(r.eggs.filter(e => e.why === 'serie'), []);
    assert.deepEqual(r.waits, ['serie|30'], 'hra to jednou řekne');
    assert.match(Nest.streakWaitText(r.waits[0]), /Sklad je plný.*za sérii Kvízu dne počká/);
    // Série se přerušila, sklad je pořád plný
    let s = Nest.parse(copy(settle(r.state, 12).state));
    assert.deepEqual(streakEggs(s), []);
    const broken = quiz(s, 13, 1);
    assert.deepEqual(broken.waits, []);
    s = settle(broken.state, 13).state;
    // Hráč uvolní místo: vejce přijde hned a hra to ohlásí
    const sold = Nest.sell(s, 'plno-0', at(14), ms(14)).state;
    const back = settle(sold, 14);
    const [id] = streakEggs(back.state);
    assert.equal(back.state.c[id].w, 'sklad');
    assert.equal(Nest.EGG_TIERS[Nest.eggTier(back.state.c[id])], Nest.EGG_TIERS.vzacne);
    assert.deepEqual(back.events.filter(e => e.kind === 'streak-egg'), [{ kind: 'streak-egg', id, prefix: 'serie' }]);
    assert.match(Nest.streakEggText('serie'), /Ve skladu je místo.*za sérii Kvízu dne/);
    // Totéž vejce podruhé nepřijde ani po prodeji, další až za novou sérii (tests/nest-serie.test.js)
    const gone = settle(Nest.sell(back.state, id, at(15), ms(15)).state, 15);
    assert.ok(!kinds(gone).includes('streak-egg'));
    assert.deepEqual(quiz(gone.state, 38, 26).eggs.filter(e => e.why === 'serie'), []);
    assert.deepEqual(quiz(gone.state, 60, 47).eggs.filter(e => e.why === 'serie').map(e => e.key), ['serie|30-2']);
    // Kvíz dne a Dnešní otázky čekají každý zvlášť
    const both = quiz(r.state, 9, 30, 'dnes');
    assert.deepEqual(both.waits, ['dnes-serie|30']);
    assert.deepEqual(Nest.streakWaits(both.state), ['serie|30', 'dnes-serie|30']);
});

test('čekající vejce za sérii se sloučením nezdvojí ani neztratí', () => {
    const base = full();
    const wait = quiz(base, 9, 30).state;
    // Nárok zná jen jedno zařízení
    const m = merged(wait, tablet(base), 10);
    assert.deepEqual(Nest.streakWaits(m), ['serie|30']);
    // Vejce přineslo každé zařízení samo, na jednom ho hráč už vložil do hnízda
    const free = (s) => settle(Nest.sell(s, 'plno-0', at(11), ms(11)).state, 11).state;
    const phone = free(wait);
    const other = free(tablet(wait));
    const [id] = streakEggs(phone);
    assert.deepEqual(streakEggs(other), [id]);
    const nest = copy(phone);
    Object.assign(nest.c['e-prvni'], { w: 'forest', at: ms(12) });
    const placed = Nest.moveToNest(nest, id, at(12), ms(12));
    assert.ok(placed.ok, placed.reason);
    const all = merged(placed.state, other, 12);
    assert.deepEqual(streakEggs(all), [id]);
    assert.equal(all.c[id].w, placed.state.c[id].w);
    assert.deepEqual(Nest.streakWaits(all), []);
    // Zařízení, které o doručení neví, má sklad ještě plný; vejce dorazilo a hráč ho prodal
    const sold = Nest.sell(phone, id, at(12), ms(12)).state;
    const late = settle(merged(sold, tablet(wait), 13), 13);
    assert.equal(late.state.c[id].end, 'given');
    assert.ok(!kinds(late).includes('streak-egg'));
});

// --- Prodej v Tržnici ---
test('prodej v Tržnici je konečný i proti pozdějšímu přesunu na druhém zařízení', () => {
    const base = egg(careDay(hatched(), 8), 'vejce-1', 8, 'bezne');
    const wait = copy(base);
    wait.c['e-prvni'].w = 'wait';
    const moves = [
        ['mládě prodané z hnízda, jinde o něj hráč pečoval', base, 'e-prvni', (s) => careDay(s, 10)],
        ['mládě od babičky, jinde vzaté domů', wait, 'e-prvni', (s) => Nest.moveToNest(s, 'e-prvni', at(10), ms(10))],
        ['vejce ze skladu, jinde vložené do hnízda', wait, 'vejce-1', (s) => Nest.moveToNest(s, 'vejce-1', at(10), ms(10))],
        ['mládě, jinde dospělé a poslané do lesa', base, 'e-prvni', (s) => { const t = copy(s); t.c['e-prvni'].gn = 200; return Nest.sendToForest(settle(t, 10).state, 'e-prvni', ms(10)); }]
    ];
    for (const [text, from, id, move] of moves) {
        const sold = Nest.sell(from, id, at(9), ms(9));
        assert.ok(sold.ok, `${text}: ${sold.reason}`);
        const moved = move(tablet(from));
        const other = moved.state || moved;
        assert.ok(other.c[id].w !== 'memory' && (moved.ok === undefined || moved.ok), `${text}: ${moved.reason}`);
        assert.ok(other.c[id].at >= from.c[id].at, `${text}: ${other.c[id].at} ${from.c[id].at}`);
        const m = settle(merged(sold.state, other, 10), 10).state;
        assert.equal(m.c[id].w, 'memory', text);
        assert.equal(m.c[id].end, 'given', text);
        assert.equal(Object.keys(m.g).filter(key => key.startsWith('prodej|')).length, 1);
        // Ani další sloučení se starou kopií ho nevrátí
        assert.equal(merged(m, other, 11).c[id].end, 'given', text);
    }
});
