// Hnízdo (nest.js): dny a růst, potřeby a tolerance (odlet, zchladlé vejce), nemoci a léky, odměny ze semínka a pojistka,
// strop běžných věcí, sklad vajec a jeho vychladnutí, hlídání babičkou sovou, Tržnice, předání do dobrých rukou, Sovi les
// a sloučení dvou zařízení (sovička se nikdy neztratí, nic se nezapočítá dvakrát), i přes bonus-sync.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');

const D0 = '2026-11-01';
const at = (n) => Nest.addDays(D0, n);
const fresh = () => Nest.acceptOffer(Nest.emptyState('dev1'), D0, 1).state;
// Péče o vejce n dní po sobě (od dne „from“)
const warm = (state, from, n) => { let s = state; for (let i = 0; i < n; i++) { const r = Nest.care(s, at(from + i), 'teplo', null, 10); assert.ok(r.ok, r.reason); s = r.state; } return s; };
const give = (state, items, key = 'test|dar', day = D0) => { const s = JSON.parse(JSON.stringify(state)); s.g[key] = { d: day, i: items }; return s; };
// Celodenní péče o sovičku (krmení a koupel z předmětů, nálada a odpočinek zdarma)
const careDay = (state, day) => {
    let s = give(state, { brouci: 1, koupel: 1 }, `test|${day}`, day);
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', null]]) {
        const r = Nest.care(s, day, need, item, 10);
        assert.ok(r.ok, `${day} ${need}: ${r.reason}`);
        s = r.state;
    }
    return s;
};
const hatched = () => Nest.hatch(warm(fresh(), 0, 7), at(7), 'Pírko', 20).state;
const owl = (s) => s.c[Nest.nestId(s)];

test('dny: pražské klíče, posun, efektivní dny bez hlídání', () => {
    assert.equal(Nest.addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(Nest.addDays('2026-03-29', 1), '2026-03-30', 'přechod na letní čas nevadí');
    const s = Nest.emptyState();
    s.sits = { [at(2)]: { to: at(4), i: 0 } };
    assert.equal(Nest.effDays(s, D0, at(6)), 3, 'tři dny hlídání se nepočítají');
    assert.equal(Nest.addEff(s, D0, 2), at(5));
    assert.ok(Nest.inSit(s, at(3)) && !Nest.inSit(s, at(5)));
});

test('nabídka prvního vejce: po 3 dnech hraní, Teď ne = za týden, nejvýš 3×', () => {
    let s = Nest.emptyState();
    assert.equal(Nest.offerDue(s, D0, 2), false);
    assert.equal(Nest.offerDue(s, D0, 3), true);
    for (let i = 0; i < 3; i++) {
        const r = Nest.declineOffer(s, at(i * 7));
        s = r.state;
        assert.equal(Nest.offerDue(s, at(i * 7 + 6), 10), false, 'do týdne ne');
        assert.equal(r.last, i === 2);
    }
    assert.equal(Nest.offerDue(s, at(30), 10), false, 'po třetím Teď ne už ne');
    const a = Nest.acceptOffer(Nest.emptyState(), D0, 1);
    assert.ok(a.ok && a.state.c['e-prvni'].w === 'nest');
    assert.equal(Nest.acceptOffer(a.state, D0).ok, false, 'dvakrát ne');
});

test('vejce: 7 dní tepla, růst jen ve dny péče, líhnutí a druh', () => {
    let s = fresh();
    assert.deepEqual(Nest.checklist(s, owl(s), D0).total, 1);
    s = warm(s, 0, 3);
    s = warm(s, 5, 3); // dva dny vynechané: neroste
    assert.equal(Nest.growth(owl(s)), 6);
    assert.equal(Nest.hatchReady(owl(s)), false);
    s = warm(s, 8, 1);
    assert.equal(Nest.hatchReady(owl(s)), true);
    assert.equal(Nest.care(s, at(9), 'teplo', null).ok, true, 'péče jde dál, ale vejce už neroste');
    const h = Nest.hatch(s, at(9), '  Pí<r>ko!!  ', 5);
    assert.ok(h.ok);
    const c = owl(h.state);
    assert.equal(c.name, 'Pírko');
    assert.ok(Nest.SPECIES_IDS.includes(c.sp));
    assert.equal(Nest.phaseOf(c), 1);
    assert.equal(Nest.scaleOf(c), 0.5);
    assert.deepEqual(Nest.needsOf(c), Nest.OWL_NEEDS);
    assert.equal(Nest.personality(c, 'e-prvni'), null, 'povaha až od mladé sovy');
    // Stejné vejce = stejný druh na každém zařízení
    assert.equal(Nest.hatch(s, at(9), '', 6).state.c['e-prvni'].sp, c.sp);
});

test('sovička: celý seznam = den růstu, fáze 7/14/21/21, měřítko a dospělá do Sovího lesa s novým vejcem', () => {
    let s = hatched();
    assert.equal(Nest.care(s, at(8), 'hlad', null).ok, false, 'krmení jen s předmětem');
    assert.equal(Nest.care(s, at(8), 'hlad', 'brouci').ok, false, 'předmět musí být v zásobě');
    s = careDay(s, at(8));
    assert.equal(Nest.growth(owl(s)), 8);
    assert.equal(Nest.care(s, at(8), 'hlad', 'brouci').ok, false, 'na dnes hotovo');
    assert.equal(Nest.balance(s).feathers, 7 * 3 + 2 + 2 + 1 + 1 + 2, 'peříčka: 7 dnů tepla (péče a hotový den), péče s předměty i bez a hotový den');
    for (let d = 9; d < 15; d++) s = careDay(s, at(d));
    assert.equal(Nest.phaseOf(owl(s)), 2, 'po 7 dnech holátka mládě');
    assert.equal(Nest.scaleOf(owl(s)), 0.62);
    for (let d = 15; d < 70; d++) s = careDay(s, at(d));
    assert.equal(Nest.growth(owl(s)), 69);
    assert.equal(Nest.phaseOf(owl(s)), 4);
    assert.equal(Nest.personality(owl(s), 'e-prvni').id.length > 0, true);
    const r = Nest.care(give(s, { brouci: 1, koupel: 1 }, 'x|1', at(70)), at(70), 'hlad', 'brouci');
    let t = r.state;
    for (const [need, item] of [['cistota', 'koupel'], ['nalada', null], ['odpocinek', null]]) t = Nest.care(t, at(70), need, item).state;
    assert.equal(t.c['e-prvni'].w, 'forest', 'dospělá se sama přestěhuje');
    assert.equal(t.c['e-prvni'].gn, 70);
    assert.ok(Nest.forest(t).includes('e-prvni'));
    assert.equal(Nest.nestId(t), 'e-prvni-v', 'v hnízdě je nové vejce');
    assert.equal(Nest.settle(t, at(200)).state.c['e-prvni'].w, 'forest', 'dospělá nikdy neodletí');
});

test('tolerance: 1–2 dny nic, 3+ smutná, 5 dní nemoc, 8+ poslední varování, 14 dní odlet s novým vejcem', () => {
    const s = careDay(hatched(), at(8));
    assert.equal(Nest.warning(s, owl(s), at(10)), null);
    assert.equal(Nest.mood(s, owl(s), at(11)).id, 'sad');
    assert.equal(Nest.warning(s, owl(s), at(11)).level, 1);
    const sick = Nest.settle(s, at(13));
    assert.deepEqual(Nest.sickList(owl(sick.state)).map(ill => ill.id).sort(), ['bricho', 'peri', 'ryma', 'stesk'], 'holátko bez všeho: nemoci podle potřeb (bez odpočinku rýma)');
    assert.ok(sick.events.some(event => event.kind === 'sick'));
    assert.equal(Nest.warning(s, owl(s), at(16)).level, 3);
    const gone = Nest.settle(s, at(22));
    const c = gone.state.c['e-prvni'];
    assert.equal(c.w, 'memory');
    assert.equal(c.end, 'flown');
    assert.equal(c.endDay, at(22));
    assert.ok(gone.events.some(event => event.kind === 'flown'));
    assert.equal(Nest.nestId(gone.state), 'e-prvni-n', 'nové běžné vejce hned');
    assert.equal(Nest.EGG_SHAPES[gone.state.c['e-prvni-n'].eg.s].tier, 'bezne');
    assert.deepEqual(Nest.memories(gone.state), ['e-prvni']);
    // Den před koncem se dá všechno napravit
    assert.equal(Nest.settle(s, at(21)).state.c['e-prvni'].w, 'nest');
    // Vejce: zchladne
    const egg = Nest.settle(warm(fresh(), 0, 2), at(15)).state;
    assert.equal(egg.c['e-prvni'].end, 'cooled');
});

test('nemoci: holátko bez odpočinku má rýmu, vejce bez tepla také; lék vyléčí jen svou nemoc, lékárnička vše', () => {
    let s = hatched();
    // Všechno kromě odpočinku 6 dní: rýma (holátko)
    for (let d = 8; d < 14; d++) {
        s = give(s, { brouci: 1, koupel: 1 }, `t|${d}`, at(d));
        for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null]]) s = Nest.care(s, at(d), need, item).state;
    }
    assert.deepEqual(Nest.sickList(owl(s)).map(ill => ill.id), ['ryma']);
    assert.equal(Nest.growth(owl(s)), 7, 'bez celého seznamu neroste');
    assert.equal(Nest.cure(s, at(13), 'bylinkovy-caj').ok, false, 'jiný lék nepomůže');
    assert.equal(Nest.cure(s, at(13), 'caj-s-medem').ok, false, 'lék musí být v zásobě');
    let cured = Nest.cure(give(s, { 'caj-s-medem': 1 }, 'lek'), at(13), 'caj-s-medem');
    assert.ok(cured.ok);
    assert.deepEqual(Nest.sickList(owl(cured.state)), []);
    // Nemocná neroste, ani když má hotový seznam
    let t = Nest.care(s, at(13), 'odpocinek', null).state;
    assert.equal(Nest.growth(owl(t)), 7);
    t = Nest.cure(give(t, { lekarnicka: 1 }, 'lek2'), at(13), 'lekarnicka').state;
    assert.equal(Nest.growth(owl(t)), 8, 'po vyléčení se den počítá');
    // Vejce bez tepla 5 dní: rýma
    const egg = Nest.settle(fresh(), at(5)).state;
    assert.deepEqual(Nest.sickList(owl(egg)).map(ill => ill.id), ['ryma']);
});

test('denní balíček: hlavně krmení, chybějící lék vždy, jen jednou za den; stejné semínko = stejný obsah', () => {
    const s = careDay(hatched(), at(8));
    const a = Nest.reward(s, 'kviz', { today: at(9), seed: 'hrac1' });
    const b = Nest.reward(s, 'kviz', { today: at(9), seed: 'hrac1' });
    assert.deepEqual(a.grant, b.grant, 'nedá se přehodit');
    const food = Object.entries(a.grant.i).filter(([id]) => Nest.ITEMS[id].need === 'hlad').reduce((sum, [, n]) => sum + n, 0);
    assert.equal(food, 2);
    assert.equal(Nest.reward(a.state, 'kviz', { today: at(9), seed: 'hrac1' }).grant, null, 'jen jednou za den');
    // Nemocná sovička bez léku: lék je v balíčku
    const sick = Nest.settle(s, at(14)).state;
    const pack = Nest.reward(sick, 'kviz', { today: at(14), seed: 'hrac1' }).grant;
    for (const ill of ['bricho', 'peri', 'stesk', 'ryma']) assert.equal(pack.i[Nest.ILLS[ill].cure], 1, ill);
    // Dnešní otázky až od 3 témat, hry jednou za den, trénink každá 5. odpověď nejvýš 3×
    assert.equal(Nest.reward(s, 'dnes', { today: at(9), count: 2 }).grant, null);
    assert.ok(Nest.reward(s, 'dnes', { today: at(9), count: 3 }).grant);
    const tajemna = Nest.reward(s, 'tajemna', { today: at(9), seed: 'x' }).grant;
    assert.ok(['lampicka', 'polstarek'].some(id => tajemna.i[id]));
    let t = s;
    let grants = 0;
    for (let i = 0; i < 20; i++) { const r = Nest.reward(t, 'trenink', { today: at(9), seed: 'x' }); t = r.state; if (r.grant) grants++; }
    assert.equal(grants, 3);
    assert.equal(Nest.reward(Nest.emptyState(), 'kviz', { today: at(9) }).grant, null, 'bez hnízda nic');
});

test('lepší věci: zhruba jednou týdně, nejvýš jedna denně, pojistka po 20 dnech', () => {
    let s = hatched();
    s.start = at(0);
    let better = 0;
    let longest = 0;
    let last = 0;
    for (let d = 1; d <= 200; d++) {
        for (const game of ['kviz', 'retezovka', 'tajemna', 'razeni', 'skladacka']) {
            const r = Nest.reward(s, game, { today: at(d), seed: 'semeno' });
            s = r.state;
            if (r.grant && r.grant.b) { better++; longest = Math.max(longest, d - last); last = d; }
        }
        const today = Object.values(s.g).filter(g => g.b && g.d === at(d)).length;
        assert.ok(today <= 1, 'nejvýš jedna denně');
        // Spotřeba, ať se nenaráží na strop
        s.dev.dev1 = s.dev.dev1 || { f: 0, b: {}, u: {} };
        for (const [id, n] of Object.entries(Nest.balance(s).items)) s.dev.dev1.u[id] = (s.dev.dev1.u[id] || 0) + n;
    }
    assert.ok(better >= 20 && better <= 45, `za 200 dní ${better} lepších věcí`);
    assert.ok(longest <= Nest.PITY_DAYS, `nejdelší mezera ${longest}`);
    // Jen Kvíz dne: pojistka dá lepší věc nejpozději 20. den
    let k = hatched();
    k.start = at(0);
    let first = 0;
    for (let d = 1; d <= 25 && !first; d++) { const r = Nest.reward(k, 'kviz', { today: at(d), seed: 'jen-kviz-' }); k = r.state; if (r.grant && r.grant.b) first = d; }
    assert.ok(first && first <= 20);
});

test('strop běžných věcí: nad 30 se mění v peříčka', () => {
    const s = give(hatched(), { brouci: 30 }, 'plno');
    const before = Nest.balance(s).feathers;
    const r = Nest.reward(s, 'retezovka', { today: at(9), seed: 'x' });
    assert.equal(Nest.commonCount(Nest.balance(r.state).items), 30);
    assert.ok(Nest.balance(r.state).feathers > before);
    assert.equal(Nest.buyItem(give(r.state, {}, 'x'), 'zizalky').ok, false);
});

test('Tržnice, sklad vajec (5 na 60 dní), předání do dobrých rukou', () => {
    let s = hatched();
    s.g.penize = { d: D0, f: 2000 };
    const start = Nest.balance(s).feathers;
    const offers = Nest.marketEggs(s, at(8));
    assert.deepEqual(offers.map(o => o.tier), ['bezne', 'bezne', 'vzacne']);
    assert.deepEqual(offers.map(o => o.price), [80, 80, 350]);
    assert.deepEqual(Nest.marketEggs(s, at(8)), offers, 'nabídka dne je stálá');
    const r = Nest.buyEgg(s, at(8), offers[2].id, 3);
    assert.ok(r.ok && !r.toNest);
    s = r.state;
    assert.equal(Nest.buyEgg(s, at(8), offers[2].id).ok, false, 'koupené vejce je pryč');
    assert.equal(Nest.stored(s).length, 1);
    assert.equal(Nest.balance(s).feathers, start - 350);
    // Sklad plný
    for (let i = 0; i < 4; i++) s = Nest.buyEgg(s, at(9 + i), Nest.marketEggs(s, at(9 + i))[0].id).state;
    assert.equal(Nest.stored(s).length, 5);
    assert.equal(Nest.buyEgg(s, at(20), Nest.marketEggs(s, at(20))[0].id).ok, false);
    // Vejce ve skladu vychladne po 60 dnech a promění se v peříčka
    const cooled = Nest.settle(s, at(68));
    assert.equal(Nest.stored(cooled.state).length, 4);
    assert.ok(cooled.events.some(e => e.kind === 'stored-cooled'));
    assert.equal(Nest.balance(cooled.state).feathers, Nest.balance(s).feathers + 10);
    // Předat sovičku (mládě) do dobrých rukou: peříčka a vzpomínka
    const sold = Nest.sell(s, 'e-prvni', at(8), 9);
    assert.ok(sold.ok);
    assert.equal(sold.state.c['e-prvni'].end, 'given');
    assert.equal(Nest.balance(sold.state).feathers, Nest.balance(s).feathers + sold.feathers);
    assert.equal(Nest.sell(sold.state, 'e-prvni', at(8)).ok, false);
    // Vejce ze skladu do prázdného hnízda
    const moved = Nest.moveToNest(sold.state, Nest.stored(sold.state)[0], at(8), 10);
    assert.ok(moved.ok);
    assert.ok(Nest.nestId(moved.state));
});

test('hlídání: 2× ročně zdarma, pak babička sova; nic se nezhoršuje, předčasný konec', () => {
    let s = careDay(hatched(), at(8));
    let r = Nest.startSit(s, at(9));
    assert.ok(r.ok);
    s = r.state;
    assert.equal(Nest.sitInfo(s, at(9)).freeLeft, 1);
    assert.equal(Nest.care(s, at(10), 'nalada', null).ok, false, 'při hlídání se nepečuje');
    // 14 dní hlídání + 2 dny: nic se nezhoršilo
    const after = Nest.settle(s, at(24));
    assert.equal(owl(after.state).w, 'nest');
    assert.deepEqual(Nest.sickList(owl(after.state)), []);
    assert.equal(Nest.neglect(s, owl(s), at(24)), 2);
    // Druhé hlídání, předčasný konec, třetí jen s babičkou
    s = Nest.startSit(careDay(s, at(23)), at(24)).state;
    s = Nest.endSit(s, at(26)).state;
    assert.equal(s.sits[at(24)].to, at(25));
    assert.equal(Nest.startSit(s, at(27)).ok, false);
    s = give(s, { 'pomocnik-babicka-sova': 1 }, 'babicka', at(27));
    r = Nest.startSit(s, at(27));
    assert.ok(r.ok && r.item);
    assert.equal(Nest.balance(r.state).items['pomocnik-babicka-sova'], undefined);
    // Nový rok: zase dvakrát zdarma
    assert.equal(Nest.sitInfo(r.state, '2027-03-01').freeLeft, 2);
});

test('urychlovače: teplý kámen jen vejci, zlatý pamlsek sovičce, jeden denně', () => {
    let egg = give(warm(fresh(), 0, 2), { 'teply-kamen': 2, 'zlaty-pamlsek': 1 }, 'b');
    assert.equal(Nest.boost(egg, at(2), 'zlaty-pamlsek').ok, false);
    egg = Nest.boost(egg, at(2), 'teply-kamen').state;
    assert.equal(Nest.growth(owl(egg)), 3);
    assert.equal(Nest.boost(egg, at(2), 'teply-kamen').ok, false, 'jeden denně');
    const s = Nest.boost(give(hatched(), { vitaminy: 1 }, 'v'), at(8), 'vitaminy');
    assert.ok(s.ok);
    assert.equal(Nest.growth(owl(s.state)), 8);
});

test('Sovi les: dárek od dospělé sovy jen jednou za den, šance asi čtvrtina dní', () => {
    const s = hatched();
    s.c['e-prvni'] = { ...s.c['e-prvni'], w: 'forest', gn: 70 };
    let days = 0;
    let state = s;
    for (let d = 0; d < 200; d++) {
        if (!Nest.giftReady(state, 'e-prvni', at(d))) continue;
        days++;
        const r = Nest.claimGift(state, 'e-prvni', at(d));
        assert.ok(r.ok && (r.grant.f || r.grant.i));
        state = r.state;
        assert.equal(Nest.giftReady(state, 'e-prvni', at(d)), false);
    }
    assert.ok(days > 25 && days < 80, `${days} dárků`);
});

test('sloučení dvou zařízení: sovička se neztratí, péče a odměny se nesečtou dvakrát', () => {
    // Telefon A se staral, telefon B má starší stav
    const base = careDay(hatched(), at(8));
    let a = careDay(base, at(9));
    let b = JSON.parse(JSON.stringify(base));
    b.me = 'dev2';
    b = Nest.buyItem(give(b, {}, 'nic'), 'zizalky').state;
    const m = Nest.merge(a, b, at(9), 50);
    assert.equal(Nest.growth(m.c['e-prvni']), Nest.growth(a.c['e-prvni']));
    assert.equal(m.me, 'dev1');
    assert.equal(Nest.balance(m).feathers, Nest.balance(a).feathers - 6, 'útrata z B se odečte, odměny jen jednou');
    assert.equal(Nest.balance(m).items.zizalky, 1);
    assert.deepEqual(Nest.merge(m, m, at(9), 50).c, m.c, 'sloučení se sebou nic nemění');
    assert.deepEqual(Nest.merge(b, a, at(9), 50).c['e-prvni'].done, m.c['e-prvni'].done, 'nezáleží na pořadí');

    // Na B sovička „odletěla“ (dlouho neotevřené), na A se o ni někdo staral: vrátí se
    const flew = Nest.settle(base, at(30), 100).state;
    assert.equal(flew.c['e-prvni'].end, 'flown');
    const cared = (() => { let s = base; for (let d = 9; d < 30; d++) s = careDay(s, at(d)); return s; })();
    const back = Nest.merge(flew, cared, at(30), 200);
    assert.equal(back.c['e-prvni'].w, 'nest', 'sovička je zpátky v hnízdě');
    assert.equal(back.c['e-prvni'].end, '');
    assert.equal(back.c['e-prvni-n'].w, 'sklad', 'náhradní vejce šlo do skladu');
    assert.equal(Object.values(back.c).filter(c => c.w === 'nest').length, 1);

    // Dvě různé sovičky v hnízdě: ta dál zůstane, druhá čeká u babičky
    const other = Nest.parse(JSON.parse(JSON.stringify(hatched())));
    other.c.jina = { ...other.c['e-prvni'], grown: [at(1)] };
    delete other.c['e-prvni'];
    const both = Nest.merge(cared, other, at(30), 300);
    assert.equal(both.c['e-prvni'].w, 'nest');
    assert.equal(both.c.jina.w, 'wait');
    const swapped = Nest.moveToNest(both, 'jina', at(30), 400);
    assert.equal(swapped.ok, false, 'vylíhnutou sovičku nejde vyměnit');

    // Přes bonus-sync: účet a nové zařízení, nic se neztratí
    const meta = null;
    const first = Sync.sync({ local: { hnizdo: cared }, remote: null, meta, user: 'u1', now: 1, newDevice: () => 'deva1' });
    assert.ok(first.upload);
    assert.equal(first.doc.hnizdo.me, undefined, 'id zařízení do účtu nejde');
    const phone2 = Sync.sync({ local: { hnizdo: Nest.emptyState('dev9') }, remote: first.doc, meta: null, user: 'u1', now: 2, newDevice: () => 'devb2' });
    const restored = Nest.parse(phone2.local.hnizdo);
    assert.equal(restored.me, 'dev9');
    assert.equal(Nest.nestId(restored), 'e-prvni');
    assert.equal(Nest.growth(restored.c['e-prvni']), Nest.growth(cared.c['e-prvni']));
    assert.equal(Nest.balance(restored).feathers, Nest.balance(cared).feathers);
});

test('parse: cizí vstup se vyčistí, odměny se nad limitem sloučí do base beze ztráty', () => {
    const s = Nest.parse({ c: { 'e-1': { got: 'x' }, '__proto__': { got: D0 }, ok: { got: D0, w: 'hack', eg: { s: 'nic', c: 'x' } } }, g: { 'a|b': { d: D0, i: { brouci: 5, zlato: 9 }, f: -3 } }, sits: { [D0]: { to: '2026-10-01' } } });
    assert.deepEqual(Object.keys(s.c), ['ok']);
    assert.equal(s.c.ok.w, 'sklad');
    assert.equal(s.c.ok.eg.s, 'ovalne-hladke');
    assert.deepEqual(s.g['a|b'], { d: D0, i: { brouci: 5 } });
    assert.deepEqual(s.sits, {});
    let big = hatched();
    for (let i = 0; i < 700; i++) big.g[`x|${i}`] = { d: Nest.addDays('2025-01-01', i), f: 1 };
    const before = Nest.balance(big).feathers;
    const r = Nest.reward(big, 'kviz', { today: '2026-12-01', seed: 's' });
    assert.ok(Object.keys(r.state.g).length < 700);
    assert.ok(r.state.base.before);
    assert.ok(Nest.balance(r.state).feathers >= before);
});

test('napojení: moduly v index.html, sw.js, pages.yml a hooky v app.js; obrázky z icons/hnizdo', () => {
    const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    for (const file of ['nest.js', 'nest-ui.js']) {
        assert.ok(read('index.html').includes(`<script src="${file}" defer></script>`));
        assert.ok(read('sw.js').includes(`'${file}'`));
        assert.match(read(['.github', 'workflows', 'pages.yml'].join('/')), new RegExp(`\\s${file.replace('.', '\\.')}\\s`));
    }
    assert.ok(read('index.html').indexOf('nest.js') < read('index.html').indexOf('bonus-sync.js'), 'bonus-sync.js potřebuje nest.js');
    const app = read('app.js');
    for (const game of ['kviz', 'dnes', 'trenink', 'tajemna', 'retezovka', 'razeni', 'skladacka']) assert.ok(app.includes(`nestGame('${game}'`), game);
    assert.equal(Nest.owlArt('pustik', 3, 'stastne'), 'icons/hnizdo/hnizdo-pustik-3-stastne.webp');
    assert.equal(Nest.itemArt('pomocnik-babicka-sova'), 'icons/hnizdo/pomocnik-babicka-sova.webp');
    assert.equal(Nest.itemArt('brouci'), 'icons/hnizdo/predmet-brouci.webp');
    // Obrázky jsou ve větvi s obrázky; tady se ověří, jen pokud už jsou na místě
    const dir = path.join(__dirname, '..', 'icons', 'hnizdo');
    if (fs.existsSync(dir)) {
        const files = new Set(fs.readdirSync(dir));
        for (const id of Nest.ITEM_IDS) assert.ok(files.has(path.basename(Nest.itemArt(id))), id);
        for (const sp of Nest.SPECIES_IDS) for (let p = 1; p <= 5; p++) for (const e of Nest.EXPRESSIONS) assert.ok(files.has(path.basename(Nest.owlArt(sp, p, e))), `${sp} ${p} ${e}`);
        for (const shape of Object.keys(Nest.EGG_SHAPES)) {
            assert.ok(files.has(`vejce-${shape}.webp`) && files.has(`vejce-${shape}-skorapka.webp`), shape);
            if (Nest.EGG_SHAPES[shape].tier === 'vzacne') assert.ok(files.has(`vejce-${shape}-vzor.webp`), `${shape} vzor`);
        }
    }
});

test('vývojář: libovolné vejce a druh, fáze, nemoci, potřeby, zanedbání, +1 den, dorůst, předměty nad strop', () => {
    let s = Nest.devEgg(Nest.emptyState('dev1'), D0, { s: 'ovalne-mramorovane', c: 'zlata', sp: 'palena' }, 1000).state;
    const c = owl(s);
    assert.deepEqual([c.eg.s, c.eg.c, c.sp, c.hatched], ['ovalne-mramorovane', 'zlata', 'palena', '']);
    s = Nest.devPhase(s, D0, 'ready', 1001).state;
    assert.ok(Nest.hatchReady(owl(s)));
    assert.equal(Nest.hatch(s, D0, 'Test', 1002).state.c[Nest.nestId(s)].sp, 'palena', 'vylíhne se zvolený druh');
    for (const phase of [1, 2, 3, 4]) {
        s = Nest.devPhase(s, D0, phase, 1003).state;
        assert.equal(Nest.phaseOf(owl(s)), phase);
        assert.equal(Nest.checklist(s, owl(s), D0).done, 4, 'potřeby na dnes splněné');
    }
    s = Nest.devSpecies(s, D0, 'pustik').state;
    assert.equal(owl(s).sp, 'pustik');
    s = Nest.devSick(s, D0, 'stesk').state;
    assert.deepEqual(Nest.sickList(owl(s)).map(ill => ill.id), ['stesk']);
    s = Nest.devSick(s, D0, 'cure').state;
    assert.deepEqual(Nest.sickList(owl(s)), []);
    s = Nest.devNeed(s, D0, 'hlad', 50).state;
    assert.equal(Nest.needView(s, owl(s), D0).find(n => n.id === 'hlad').level, 50);
    s = Nest.devNeed(s, D0, 'hlad', 0).state;
    assert.equal(Nest.needView(s, owl(s), D0).find(n => n.id === 'hlad').level, 0);
    // Zanedbání: 13 dní hrozí odlet, 14 dní odletí
    const risky = Nest.devNeglect(s, D0, 13).state;
    assert.equal(owl(risky).w, 'nest');
    assert.equal(Nest.warning(risky, owl(risky), D0).level, 3);
    const gone = Nest.devNeglect(s, D0, 14).state;
    assert.ok(Object.keys(gone.c).some(key => gone.c[key].end === 'flown'), 'odletěla');
    // +1 den s péčí: roste; bez péče: potřeby klesnou
    const base = Nest.devPhase(s, D0, 3, 2000).state;
    const grown = Nest.devDay(base, D0, true).state;
    assert.equal(Nest.growth(owl(grown)), Nest.growth(owl(base)) + 1);
    assert.equal(Nest.checklist(grown, owl(grown), D0).done, 0, 'nový den, nový seznam');
    const lazy = Nest.devDay(Nest.devDay(base, D0, false).state, D0, false).state;
    assert.equal(Nest.growth(owl(lazy)), Nest.growth(owl(base)));
    assert.equal(Nest.needView(lazy, owl(lazy), D0)[0].level, 50);
    // Dorůst: další fáze, z dospívající dospělá do lesa a nové vejce
    const teen = Nest.devPhase(s, D0, 4, 3000).state;
    const adult = Nest.devGrow(teen, D0, 3001).state;
    assert.equal(adult.c[Nest.nestId(teen)].w, 'forest');
    assert.ok(Nest.nestId(adult), 'v hnízdě je nové vejce');
    // Předměty a vejce nad strop
    const rich = Nest.devGive(s, D0, { items: { brouci: 500, lekarnicka: 3 }, feathers: 9999, eggs: Array.from({ length: 7 }, () => ({ s: 'velke-kropenate', c: 'seda' })) }, 4000).state;
    assert.equal(Nest.balance(rich).items.brouci, 500);
    assert.equal(Nest.balance(rich).items.lekarnicka, 3);
    assert.ok(Nest.balance(rich).feathers >= 9999);
    assert.equal(Nest.stored(rich).length, 7);
});

test('zkušební režim: snímek obsahuje Hnízdo, vrácení ho obnoví, ve zkoušce žádná synchronizace do účtu', () => {
    const store = new Map();
    const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    const original = JSON.stringify(careDay(hatched(), at(8)));
    storage.setItem(Nest.KEY, original);
    Nest.devBackup(storage);
    assert.equal(storage.getItem(Nest.DEV_BACKUP_KEY), original);
    storage.setItem(Nest.KEY, JSON.stringify(Nest.devEgg(Nest.parse(JSON.parse(original)), at(8), { sp: 'sycek' }, 5).state));
    Nest.devBackup(storage);
    assert.equal(storage.getItem(Nest.DEV_BACKUP_KEY), original, 'druhý nástroj zálohu nepřepíše');
    assert.ok(Nest.devRestore(storage));
    assert.equal(storage.getItem(Nest.KEY), original);
    assert.equal(storage.getItem(Nest.DEV_BACKUP_KEY), null);
    // Hráč bez Hnízda: po zkoušce zase žádné
    storage.removeItem(Nest.KEY);
    Nest.devBackup(storage);
    storage.setItem(Nest.KEY, '{"c":{}}');
    Nest.devRestore(storage);
    assert.equal(storage.getItem(Nest.KEY), null);
    assert.equal(Nest.devRestore(storage), false, 'bez zálohy nic');
    // app.js: záloha při každém vývojářském nástroji, obnova při Vrátit i Ukončit zkoušku, synchronizace stojí při zkoušce
    const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
    assert.match(app, /if \(kind === 'restore' \|\| kind === 'keep'\) \{\n[^\n]*\n[^\n]*\n\s*if \(Nest\) Nest\.devRestore\(localStorage\);/);
    assert.match(app, /if \(Nest\) Nest\.devBackup\(localStorage\);/);
    assert.match(app, /if \(!BonusSync \|\| !Social \|\| !Social\.getBonusProgress \|\| !user \|\| devActive\(\)\) return;/);
    assert.match(app, /devBegin: \(\) => devApply\('nest'\)/);
});

test('druhy: 13 druhů, z běžného vejce běžný druh, ze vzácného vzácný', () => {
    assert.equal(Nest.SPECIES_IDS.length, 13);
    for (const tier of ['bezne', 'vzacne']) {
        const seen = new Set();
        for (let i = 0; i < 200; i++) {
            const sp = Nest.speciesFor('semeno', `vejce-${i}`, tier);
            assert.equal(Nest.SPECIES[sp].tier, tier, sp);
            seen.add(sp);
        }
        assert.equal(seen.size, Nest.SPECIES_IDS.filter(sp => Nest.SPECIES[sp].tier === tier).length, `${tier}: padnou všechny druhy`);
    }
});
