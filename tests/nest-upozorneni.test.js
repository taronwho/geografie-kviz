// Hnízdo: data problémů pro upozornění ze serveru (nest-upozorneni.js, docs/sovicka/38-upozorneni.md). Upozornění jen při problému:
// kdy by mládě doma (hnízdo i Vánoční krmítko) bez další péče onemocnělo (vejce neonemocní, oddíl 51) a kdy by tvoru i vejci hrozil odlet
// nebo vychladnutí (den předem),
// spočítané skutečným enginem; dny hlídání se přeskočí, péče data posune, bez problému pole up chybí. Uložení do účtu přes bonus-sync.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');

const D0 = '2026-11-01';
const at = (n) => Nest.addDays(D0, n);
const fresh = () => Nest.acceptOffer(Nest.emptyState('dev1'), D0, 1).state;
const give = (state, items, key, day) => { const s = JSON.parse(JSON.stringify(state)); s.g[key] = { d: day, i: items }; return s; };
const warm = (state, from, n) => {
    let s = state;
    for (let i = 0; i < n; i++) {
        s = give(s, { decka: 1 }, `test|decka|${from + i}`, at(from + i));
        const r = Nest.care(s, at(from + i), 'teplo', 'decka', 10);
        assert.ok(r.ok, r.reason);
        s = r.state;
    }
    return s;
};
const careDay = (state, day, place = 'nest') => {
    let s = give(state, { brouci: 1, koupel: 1, lampicka: 1 }, `test|${place}|${day}`, day);
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) {
        const r = Nest.care(s, day, need, item, 10, place);
        assert.ok(r.ok, `${day} ${need}: ${r.reason}`);
        s = r.state;
    }
    return s;
};
// Pevný druh ze stromu: náhodný pták ze země by se po vylíhnutí přestěhoval do Tajemného hnízda (oddíl 164)
const hatched = () => { const s = warm(fresh(), 0, 7); s.c[Nest.nestId(s)].sp = 'sycek'; return Nest.hatch(s, at(7), 'Pírko', 20).state; };
const prevDay = (day) => Nest.addDays(day, -1);

// Kontrola proti celému enginu (celý stav, ne zúžená kopie v modulu): v den nemoci je tvor nemocný a den předtím ještě ne,
// v den „hrozí odlet“ je tvor ještě doma a další započítaný den už je vzpomínkou
const checkEngine = (state, id, list) => {
    for (const { d, k } of list) {
        if (k === 'sick') {
            assert.ok(Nest.sickList(Nest.settle(state, d).state.c[id]).length, `${d}: nemocný`);
            assert.equal(Nest.sickList(Nest.settle(state, prevDay(d)).state.c[id]).length, 0, `${prevDay(d)}: ještě zdravý`);
        } else {
            assert.ok(Nest.HOMES.includes(Nest.settle(state, d).state.c[id].w), `${d}: ještě doma`);
            const gone = Nest.settle(state, Nest.addEff(state, d, 1)).state.c[id];
            assert.equal(gone.w, 'memory', `${d}: další den odlet`);
        }
    }
};

test('vejce bez péče: neonemocní, jen vychladnutí den předem (13. den), jméno se neposílá', () => {
    const s = fresh();
    const list = Nest.alerts(s, D0);
    assert.deepEqual(list, [{ d: at(13), k: 'away', n: '', g: 'e' }]);
    checkEngine(s, 'e-prvni', list);
    assert.equal(Nest.sickList(Nest.settle(s, at(12)).state.c['e-prvni']).length, 0, 'vejce neonemocní');
    // Dnešek se nepočítá
    assert.deepEqual(Nest.alerts(s, at(5)), [{ d: at(13), k: 'away', n: '', g: 'e' }]);
    assert.deepEqual(Nest.alerts(s, at(13)), [], 'den upozornění: hráč má aplikaci otevřenou a problém vidí');
    assert.deepEqual(Nest.alerts(s, at(14)), [], 'vejce vychladlo, doma nikdo není');
});

test('mládě: jméno od hráče a rod pro text, nemoc i odlet podle enginu', () => {
    const s = hatched();
    const id = Nest.nestId(s);
    const g = Nest.isMasc(s.c[id]) ? 'm' : 'f';
    const list = Nest.alerts(s, at(7));
    assert.deepEqual(list, [{ d: at(12), k: 'sick', n: 'Pírko', g }, { d: at(20), k: 'away', n: 'Pírko', g }]);
    checkEngine(s, id, list);
});

test('po péči se data posunou, bez tvora doma nebo u dospělého pole up chybí', () => {
    const s = hatched();
    const id = Nest.nestId(s);
    const cared = careDay(s, at(8));
    const list = Nest.alerts(cared, at(8));
    assert.deepEqual(list.map(item => [item.d, item.k]), [[at(13), 'sick'], [at(21), 'away']], 'původní den nemoci at(12) zmizel');
    checkEngine(cared, id, list);
    const up = Nest.withAlerts(cared, at(8));
    assert.deepEqual(up.up, list);
    assert.equal(cared.up, undefined, 'vstup se nemění');
    // Hnízdo bez tvora doma: žádná data, staré pole zmizí
    const empty = Nest.devEmpty(cared, at(8), 30).state;
    assert.deepEqual(Nest.alerts(empty, at(8)), []);
    assert.equal('up' in Nest.withAlerts({ ...empty, up: list }, at(8)), false);
    // Dospělý tvor se nezhoršuje
    const adult = Nest.devPhase(cared, at(8), 5, 31).state;
    assert.ok(Nest.isAdult(adult.c[id]));
    assert.deepEqual(Nest.alerts(adult, at(8)), []);
});

test('hlídání babičkou sovou: dny hlídání se přeskočí', () => {
    let s = careDay(hatched(), at(8));
    s = Nest.startSit(s, at(9)).state;
    const id = Nest.nestId(s);
    const list = Nest.alerts(s, at(9));
    assert.equal(list.length, 2);
    for (const { d } of list) assert.equal(Nest.inSit(s, d), false, `${d} není den hlídání`);
    assert.equal(list[0].d, Nest.addEff(s, at(8), 5), 'nemoc 5 započítaných dní po poslední péči');
    assert.equal(list[1].d, Nest.addEff(s, at(8), Nest.END_AFTER - 1), 'odlet hrozí 13. započítaný den');
    checkEngine(s, id, list);
});

test('Vánoční krmítko: hýlek má vlastní data, nejvýš jedno upozornění denně (odlet má přednost)', () => {
    const X0 = '2026-11-30';
    let s = Nest.devEgg(Nest.acceptOffer(Nest.emptyState('dev1'), X0, 1).state, X0, { s: 'vanocni' }, 100).state;
    s = Nest.hatch(Nest.devPhase(s, X0, 'ready', 102, 'krmitko').state, X0, 'Hýlek', 103, 'krmitko').state;
    const kid = Nest.krmitkoId(s);
    assert.equal(s.c[kid].w, 'krmitko');
    // Vejce v hnízdě i hýlek v krmítku: nemoc jen u hýlka (vejce neonemocní), vychladnutí i odlet týž den = jedno upozornění
    const both = Nest.alerts(s, X0);
    assert.deepEqual(both.map(item => [item.d, item.k, item.n]), [[Nest.addDays(X0, 5), 'sick', 'Hýlek'], [Nest.addDays(X0, 13), 'away', '']]);
    // Po péči o vejce v hnízdě zbudou dny hýlka
    let t = give(s, { decka: 1 }, 'test|decka|x', X0);
    t = Nest.care(t, Nest.addDays(X0, 2), 'teplo', 'decka', 104).state;
    const list = Nest.alerts(t, Nest.addDays(X0, 2));
    const g = Nest.isMasc(s.c[kid]) ? 'm' : 'f';
    assert.deepEqual(list.filter(item => item.n === 'Hýlek'), [{ d: Nest.addDays(X0, 5), k: 'sick', n: 'Hýlek', g }, { d: Nest.addDays(X0, 13), k: 'away', n: 'Hýlek', g }]);
    assert.deepEqual(list.filter(item => item.n === ''), [{ d: Nest.addDays(X0, 15), k: 'away', n: '', g: 'e' }]);
    checkEngine(t, kid, list.filter(item => item.n === 'Hýlek'));
    // Odlet má přednost před nemocí téhož dne: nové vejce v hnízdě by onemocnělo v den, kdy hýlkovi hrozí odlet
    let u = Nest.devEmpty(s, X0, 105).state;
    u = Nest.devEgg(u, Nest.addDays(X0, 8), {}, 106).state;
    assert.deepEqual(Nest.alerts(u, Nest.addDays(X0, 8)), [{ d: Nest.addDays(X0, 13), k: 'away', n: 'Hýlek', g }, { d: Nest.addDays(X0, 21), k: 'away', n: '', g: 'e' }]);
});

test('super vzácné vejce nevychladne (uklidí se do skladu) ani neonemocní: žádné upozornění', () => {
    let s = Nest.devEmpty(fresh(), D0, 5).state;
    s = Nest.devEgg(s, D0, { s: 'ohnive' }, 200).state;
    assert.deepEqual(Nest.alerts(s, D0), []);
});

test('zúžená kopie stavu dá stejné dny jako celý stav (les, sklad a sbírka nevadí)', () => {
    const s = careDay(hatched(), at(8));
    const big = JSON.parse(JSON.stringify(s));
    const id = Nest.nestId(s);
    for (let i = 0; i < 20; i++) big.c[`f-${i}`] = { ...JSON.parse(JSON.stringify(s.c[id])), w: 'forest', gn: 200, adult: at(7) };
    for (let i = 0; i < 200; i++) big.g[`x|${i}`] = { d: at(i % 9), f: 2, i: { brouci: 1 } };
    const parsed = Nest.parse(big);
    const list = Nest.alerts(parsed, at(8));
    assert.deepEqual(list, Nest.alerts(s, at(8)));
    checkEngine(parsed, id, list);
});

test('čištění: jen platné položky, jeden den jednou, nejvýš 8, jméno přes cleanName; parse i forAccount je drží, merge ne', () => {
    const raw = [
        { d: at(3), k: 'sick', n: 'Pírko', g: 'f' }, { d: at(3), k: 'away', n: 'Jiný', g: 'f' }, { d: at(1), k: 'away', n: '<b>Ťuk</b>', g: 'm' },
        { d: at(2), k: 'sick', n: 'tajné', g: 'e' }, { d: at(4), k: 'jiny', n: 'X', g: 'f' }, { d: 'zitra', k: 'sick', n: 'X', g: 'f' },
        { d: at(5), k: 'sick', n: '', g: 'f' }, { d: at(6), k: 'sick', n: 'X', g: 'x' }, 'text', null
    ];
    assert.deepEqual(Nest.cleanAlerts(raw), [
        { d: at(1), k: 'away', n: 'bŤukb', g: 'm' }, { d: at(2), k: 'sick', n: '', g: 'e' }, { d: at(3), k: 'sick', n: 'Pírko', g: 'f' }
    ], 'značky a znaky mimo jméno pryč, u vejce jméno nikdy');
    assert.equal(Nest.cleanAlerts([{ d: at(1), k: 'sick', n: 'ABCDEFGHIJKLMNOPQRSTUV', g: 'f' }])[0].n, 'ABCDEFGHIJKLMNOP', 'nejvýš 16 znaků');
    assert.equal(Nest.cleanAlerts(Array.from({ length: 12 }, (_, i) => ({ d: at(i), k: 'sick', n: 'A', g: 'f' }))).length, Nest.ALERT_MAX);
    assert.deepEqual(Nest.cleanAlerts('x'), []);
    const s = Nest.withAlerts(hatched(), at(7));
    assert.deepEqual(Nest.parse(s).up, s.up);
    assert.deepEqual(Nest.forAccount(s).up, s.up);
    assert.equal('up' in Nest.parse({ ...hatched(), up: [] }), false, 'prázdné pole se neukládá');
    assert.equal('up' in Nest.merge(s, s), false, 'sloučení data nebere, přepočítají se');
});

test('bonus-sync: sloučené Hnízdo dostane data k dnešku, změna dat se nahraje, beze změny ne', () => {
    const local = { hnizdo: hatched() };
    const first = Sync.sync({ local, remote: null, meta: null, user: 'u1', now: 1000, today: at(7), newDevice: () => 'devaaaa1' });
    assert.ok(first.upload);
    assert.deepEqual(first.doc.hnizdo.up, Nest.alerts(local.hnizdo, at(7)));
    assert.deepEqual(first.local.hnizdo.up, first.doc.hnizdo.up, 'zařízení si data nechá');
    const again = Sync.sync({ local: first.local, remote: first.doc, meta: first.meta, user: 'u1', now: 2000, today: at(7) });
    assert.equal(again.upload, false, 'stejný den, stejná data');
    // Další den (bez péče): dnešní položka odpadne, data se změní a nahrají
    const later = Sync.sync({ local: first.local, remote: first.doc, meta: first.meta, user: 'u1', now: 3000, today: at(12) });
    assert.ok(later.upload);
    assert.deepEqual(later.doc.hnizdo.up, [{ d: at(20), k: 'away', n: 'Pírko', g: first.doc.hnizdo.up[0].g }]);
    // Bez today se den vezme z now (pražský den)
    const noon = Date.parse(`${at(7)}T11:00:00Z`);
    const byNow = Sync.sync({ local, remote: null, meta: null, user: 'u1', now: noon, newDevice: () => 'devaaaa1' });
    assert.deepEqual(byNow.doc.hnizdo.up, first.doc.hnizdo.up);
});
