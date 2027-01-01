// Hnízdo (nest.js): dny a růst, potřeby a tolerance (odlet, zchladlé vejce), nemoci a léky, odměny ze semínka a pojistka,
// strop běžných věcí, sklad vajec a jeho vychladnutí, hlídání babičkou sovou, Tržnice, předání do dobrých rukou, Soví les
// a sloučení dvou zařízení (sovička se nikdy neztratí, nic se nezapočítá dvakrát), i přes bonus-sync.js.
// Od 29. 11.: dospělá zůstává v hnízdě (do lesa ji pošle hráč, z lesa jde vzít zpátky), hnízdo samo vejce nedostane (náhradní vejce
// do skladu), teplo vejce jen s dečkou (start 2, Kvíz dne vždy), migrace starých uložení a sloučení hnízdo/les.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Sync = require('../bonus-sync.js');
const { readSource } = require('./source-read.js');

const D0 = '2026-11-01';
const at = (n) => Nest.addDays(D0, n);
const fresh = () => Nest.acceptOffer(Nest.emptyState('dev1'), D0, 1).state;
const give = (state, items, key = 'test|dar', day = D0) => { const s = JSON.parse(JSON.stringify(state)); s.g[key] = { d: day, i: items }; return s; };
// Péče o vejce n dní po sobě (od dne „from“): každý den jedna dečka (dárek pod klíčem dne, ať se nesčítá se startovními)
const warm = (state, from, n) => { let s = state; for (let i = 0; i < n; i++) { s = give(s, { decka: 1 }, `test|decka|${from + i}`, at(from + i)); const r = Nest.care(s, at(from + i), 'teplo', 'decka', 10); assert.ok(r.ok, r.reason); s = r.state; } return s; };
// Celodenní péče o sovičku (krmení, koupel a uspání z předmětů, nálada a miska s vodou zdarma; od 30. 11. první uspání za den potřebuje lampičku,
// od verze 6 je voda pátá povinná potřeba)
const careDay = (state, day) => {
    let s = give(state, { brouci: 1, koupel: 1, lampicka: 1 }, `test|${day}`, day);
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) {
        const r = Nest.care(s, day, need, item, 10);
        assert.ok(r.ok, `${day} ${need}: ${r.reason}`);
        s = r.state;
    }
    // Úklid hnízda, když čeká (od 7. 12. 2026 je po 20 dnech bez úklidu nemoc Paraziti)
    const sweep = Nest.careExtra(s, day, 'uklid', null, 10);
    return sweep.ok ? sweep.state : s;
};
// Pevný druh ze stromu: náhodný pták ze země nebo od vody by se po vylíhnutí přestěhoval do Tajemného hnízda (oddíl 164)
const hatched = () => { const s = warm(fresh(), 0, 7); s.c[Nest.nestId(s)].sp = 'sycek'; return Nest.hatch(s, at(7), 'Pírko', 20).state; };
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

test('nabídka prvního vejce: po 15 odpovědích nebo třetí den hraní, Teď ne = za týden, nejvýš 3×', () => {
    let s = Nest.emptyState();
    const answered = (answers, days = 1) => ({ answers, days });
    assert.equal(Nest.offerDue(s, D0, undefined), false);
    assert.equal(Nest.offerDue(s, D0, answered(0, 0)), false, 'kdo ještě nehrál, vejce nedostane');
    assert.equal(Nest.offerDue(s, D0, answered(14)), false, 'ze začátku jen kvíz');
    assert.equal(Nest.offerDue(s, D0, answered(15)), true, 'klidně hned první den');
    assert.equal(Nest.offerDue(s, D0, answered(2, 2)), false);
    assert.equal(Nest.offerDue(s, D0, answered(2, 3)), true, 'kdo hraje hlavně hry bez otázek, třetí den hraní');
    for (let i = 0; i < 3; i++) {
        const r = Nest.declineOffer(s, at(i * 7));
        s = r.state;
        assert.equal(Nest.offerDue(s, at(i * 7 + 6), answered(100, 10)), false, 'do týdne ne');
        assert.equal(r.last, i === 2);
    }
    assert.equal(Nest.offerDue(s, at(30), answered(100, 10)), false, 'po třetím Teď ne už ne');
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
    assert.equal(Nest.care(s, at(9), 'teplo', 'decka').ok, true, 'péče jde dál (startovní dečka), ale vejce už neroste');
    const h = Nest.hatch(s, at(9), '  Pí<r>ko!!  ', 5);
    assert.ok(h.ok);
    const c = h.state.c['e-prvni']; // tvor s vlastním domovem (z kukaččího vejce) už v hnízdě ve stromě není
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
    // Pevný druh: z kukaččího vejce se může vylíhnout i tvor s vlastním domovem a ten by se z lesa nevrátil do hnízda
    s.c['e-prvni'] = { ...s.c['e-prvni'], sp: 'sycek' };
    assert.equal(Nest.care(s, at(8), 'hlad', null).ok, false, 'krmení jen s předmětem');
    assert.equal(Nest.care(s, at(8), 'hlad', 'brouci').ok, false, 'předmět musí být v zásobě');
    s = careDay(s, at(8));
    assert.equal(Nest.growth(owl(s)), 8);
    assert.equal(Nest.care(s, at(8), 'hlad', 'brouci').ok, false, 'na dnes hotovo');
    // (sýček a výreček mají brouky jako oblíbené jídlo: peříčko navíc, docs/SOVICKA.md oddíl 22)
    assert.equal(Nest.balance(s).feathers, 7 * 4 + 2 + 2 + 1 + 2 + 1 + 2 + (Nest.favOf(owl(s).sp, 'hlad') === 'brouci' ? Nest.FAV_BONUS : 0), 'peříčka: 7 dnů tepla s dečkou (péče a hotový den), péče s předměty i bez (i miska s vodou) a hotový den');
    for (let d = 9; d < 15; d++) s = careDay(s, at(d));
    assert.equal(Nest.phaseOf(owl(s)), 2, 'po 7 dnech holátka mládě');
    assert.equal(Nest.scaleOf(owl(s)), 0.62);
    for (let d = 15; d < 70; d++) s = careDay(s, at(d));
    assert.equal(Nest.growth(owl(s)), 69);
    assert.equal(Nest.phaseOf(owl(s)), 4);
    assert.equal(Nest.personality(owl(s), 'e-prvni').id.length > 0, true);
    const r = Nest.care(give(s, { brouci: 1, koupel: 1, lampicka: 1 }, 'x|1', at(70)), at(70), 'hlad', 'brouci');
    let t = r.state;
    for (const [need, item] of [['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) t = Nest.care(t, at(70), need, item).state;
    const adult = t.c['e-prvni'];
    assert.equal(adult.w, 'nest', 'dospělá zůstane v hnízdě, dokud ji hráč nepošle do lesa');
    assert.equal(adult.gn, 70);
    assert.equal(adult.adult, at(70));
    assert.equal(Object.keys(t.c).length, 1, 'žádné vejce samo nepřibude');
    assert.deepEqual(Nest.needsOf(adult), [], 'dospělá nic nepotřebuje');
    assert.equal(Nest.mood(t, adult, at(70)).id, 'adult');
    // Dlouho bez péče: dospělá v hnízdě nikdy neodletí, nic jí nechybí a událost „dospělá“ přijde jen jednou
    const later = Nest.settle(t, at(200));
    assert.equal(later.state.c['e-prvni'].w, 'nest', 'dospělá nikdy neodletí');
    assert.deepEqual(Nest.sickList(later.state.c['e-prvni']), []);
    assert.equal(Nest.warning(later.state, later.state.c['e-prvni'], at(200)), null);
    assert.ok(!later.events.some(e => e.kind === 'adult'));
    // Poslat do Sovího lesa: hnízdo je prázdné (bez nového vejce)
    assert.equal(Nest.sendToForest(s, 'e-prvni').ok, false, 'dospívající do lesa nesmí');
    const sent = Nest.sendToForest(t, 'e-prvni', 500);
    assert.ok(sent.ok);
    assert.equal(sent.state.c['e-prvni'].w, 'forest');
    assert.equal(Nest.nestId(sent.state), '');
    assert.deepEqual(Nest.homeView(sent.state, at(70), 10), { kind: 'empty', stored: 0, forest: 1, krmitko: null, sit: null, homes: [{ place: 'nest', id: '', view: null }], others: [], empty: ['nest'] });
    assert.equal(Nest.settle(sent.state, at(80)).state.c['e-prvni'].w, 'forest');
    // Vzít zpátky do prázdného hnízda; s vejcem v hnízdě to nejde, s jinou dospělou se vymění
    const home = Nest.bringHome(sent.state, 'e-prvni', at(71), 600);
    assert.ok(home.ok);
    assert.equal(Nest.nestId(home.state), 'e-prvni');
    assert.equal(Nest.settle(home.state, at(72)).events.length, 0, 'po návratu žádná nová událost');
    const egg = Nest.moveToNest(Nest.devGive(sent.state, at(70), { eggs: [{}] }, 700).state, 'dev-jg-0', at(70), 701);
    assert.ok(egg.ok);
    assert.equal(Nest.bringHome(egg.state, 'e-prvni', at(70)).ok, false, 'vejce v hnízdě: sova zůstane v lese');
    assert.equal(Nest.moveToNest(Nest.devGive(t, at(70), { eggs: [{}] }, 700).state, 'dev-jg-0', at(70)).ok, false, 'dospělá v hnízdě: vejce nejde vložit');
    const two = JSON.parse(JSON.stringify(home.state));
    two.c.druha = { ...two.c['e-prvni'], w: 'forest', at: 1 };
    const swap = Nest.bringHome(two, 'druha', at(72), 800);
    assert.ok(swap.ok && swap.swapped === 'e-prvni');
    assert.equal(swap.state.c['e-prvni'].w, 'forest');
    assert.equal(Nest.nestId(swap.state), 'druha');
});

test('teplo vejce: jen s dečkou, Mudrlant dá 2 dečky na začátek, Kvíz dne dá dečku vždy, jiné hry občas', () => {
    const s = fresh();
    assert.equal(Nest.balance(s).items.decka, Nest.WARM_START, 'startovní zásoba 2 dečky');
    assert.equal(Nest.care(s, D0, 'teplo', null).ok, false, 'zdarma to nejde');
    assert.equal(Nest.care(s, D0, 'teplo', null).reason, 'Vejce zahřeje pletená dečka.');
    assert.equal(Nest.care(s, D0, 'teplo', 'brouci').ok, false, 'jiný předmět nezahřeje');
    let t = Nest.care(s, D0, 'teplo', 'decka').state;
    t = Nest.care(t, at(1), 'teplo', 'decka').state;
    assert.equal(Nest.balance(t).items.decka, undefined, 'dvě dečky na dva dny');
    assert.equal(Nest.care(t, at(2), 'teplo', 'decka').ok, false, 'bez dečky nejde');
    // Kvíz dne s vejcem v hnízdě: dečka vždy (každý den, jakékoli semínko)
    for (let d = 2; d < 30; d++) {
        const pack = Nest.reward(t, 'kviz', { today: at(d), seed: `hrac${d}` }).grant;
        assert.equal(pack.i.decka, 1, at(d));
    }
    const r = Nest.reward(t, 'kviz', { today: at(2), seed: 'hrac' });
    assert.ok(Nest.care(r.state, at(2), 'teplo', 'decka').ok, 'stačí hrát jen Kvíz dne');
    // Jiné hry: dečka občas (jen s vejcem v hnízdě)
    let drops = 0;
    for (let d = 0; d < 100; d++) if ((Nest.reward(t, 'retezovka', { today: at(d), seed: 'x' }).grant.i || {}).decka) drops++;
    assert.ok(drops > 15 && drops < 60, `${drops} deček ze 100 her`);
    const owlState = careDay(hatched(), at(8));
    for (let d = 9; d < 40; d++) assert.equal((Nest.reward(owlState, 'kviz', { today: at(d), seed: 'y' }).grant.i || {}).decka, undefined, 'sovička dečku do balíčku nedostává');
    // Dečka je i lék na vyčerpání; v Tržnici za 12
    assert.equal(Nest.ITEMS.decka.cure, 'vycerpani');
    assert.ok(Nest.MARKET_ITEMS.includes('decka'));
    assert.deepEqual(Nest.FREE_NEEDS, ['nalada', 'voda'], 'zdarma jen pomazlení a miska s vodou (uspání od 30. 11. s předmětem)');
    assert.deepEqual(Nest.REPEAT_NEEDS, ['nalada', 'odpocinek']);
});

test('migrace starých uložení: vejce v hnízdě dostane jednou 2 dečky, nic se neztratí, dospělé zůstanou v lese', () => {
    // Uložení verze 1: vejce v hnízdě (dřív samo přidané po dospělé), dospělá v lese, sovička ve skladu nic
    const old = {
        v: 1, seed: 'stare', start: D0, offer: { n: 0, next: '' }, x: {}, g: { 'x|y': { d: D0, f: 10 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' },
        c: {
            'e-prvni': { eg: { s: 'ovalne-hladke', c: 'modra' }, sp: 'sycek', got: D0, hatched: at(7), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'forest', at: 5, end: '', endDay: '', endCare: '' },
            'e-prvni-v': { eg: { s: 'kulate-hladke', c: 'zelena' }, sp: '', got: at(80), hatched: '', grown: [at(80)], gn: 0, boost: [], done: { teplo: at(80) }, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'nest', at: 6, end: '', endDay: '', endCare: '' }
        }
    };
    const s = Nest.parse(old);
    assert.equal(s.v, 1);
    const r = Nest.settle(s, at(81), 10);
    assert.equal(r.state.v, Nest.VERSION);
    assert.equal(Nest.balance(r.state).items.decka, 2);
    assert.equal(r.state.c['e-prvni-v'].w, 'nest', 'samo přidané vejce v hnízdě zůstane');
    assert.equal(r.state.c['e-prvni'].w, 'forest', 'dospělá zůstane v lese');
    assert.deepEqual(r.events, [], 'dospělá v lese nedostane novou událost');
    assert.equal(Nest.balance(Nest.settle(r.state, at(82)).state).items.decka, 2, 'jen jednou');
    assert.ok(Nest.care(r.state, at(81), 'teplo', 'decka').ok);
    // Dvě zařízení se starým stavem: po sloučení se dečky nesečtou
    const a = Nest.settle(Nest.parse(old), at(81), 10).state;
    const b = Nest.settle(Nest.parse({ ...old, me: 'dev2' }), at(81), 11).state;
    assert.equal(Nest.balance(Nest.merge(a, b, at(81), 12)).items.decka, 2);
    // Nové zařízení (prázdné, verze 2) a starý účet: migrace se udělá po sloučení
    const m = Nest.merge(Nest.emptyState('dev9'), old, at(81), 13);
    assert.equal(m.v, 1);
    assert.equal(Nest.balance(Nest.settle(m, at(81)).state).items.decka, 2);
    // Nový hráč (start|decky) migraci nedostane
    assert.equal(Nest.balance(Nest.settle(Nest.parse({ ...fresh(), v: 1 }), D0).state).items.decka, 2);
});

test('tolerance: 1–2 dny nic, 3+ smutná, 5 dní nemoc, 8+ poslední varování, 14 dní odlet s novým vejcem', () => {
    const s = careDay(hatched(), at(8));
    assert.equal(Nest.warning(s, owl(s), at(10)), null);
    assert.equal(Nest.mood(s, owl(s), at(11)).id, 'sad');
    assert.equal(Nest.warning(s, owl(s), at(11)).level, 1);
    const sick = Nest.settle(s, at(13));
    assert.deepEqual(Nest.sickList(owl(sick.state)).map(ill => ill.id).sort(), ['bricho', 'peri', 'ryma', 'stesk', 'zizen'], 'holátko bez všeho: nemoci podle potřeb (bez odpočinku rýma, bez vody žízeň)');
    assert.ok(sick.events.some(event => event.kind === 'sick'));
    assert.equal(Nest.warning(s, owl(s), at(16)).level, 3);
    const gone = Nest.settle(s, at(22));
    const c = gone.state.c['e-prvni'];
    assert.equal(c.w, 'memory');
    assert.equal(c.end, 'flown');
    assert.equal(c.endDay, at(22));
    assert.ok(gone.events.some(event => event.kind === 'flown'));
    assert.equal(Nest.nestId(gone.state), '', 'hnízdo zůstane prázdné, vejce do něj vloží hráč');
    assert.equal(gone.state.c['e-prvni-n'].w, 'sklad', 'nové běžné vejce do skladu');
    assert.ok(gone.events.some(event => event.kind === 'new-egg' && event.where === 'sklad'));
    assert.equal(Nest.EGG_SHAPES[gone.state.c['e-prvni-n'].eg.s].tier, 'bezne');
    assert.equal(Nest.homeView(gone.state, at(22), 10).kind, 'empty');
    // Plný sklad: náhradní vejce se neztratí (sklad ho vezme i nad limit, nákup pak počká)
    const full = JSON.parse(JSON.stringify(s));
    for (let i = 0; i < Nest.STORE_MAX; i++) full.c[`s${i}`] = { ...full.c['e-prvni'], hatched: '', sp: '', w: 'sklad', st: at(20), grown: [] };
    const over = Nest.settle(full, at(22)).state;
    assert.equal(Nest.stored(over).length, Nest.STORE_MAX + 1);
    over.g.penize = { d: at(22), f: 500 };
    assert.equal(Nest.buyEgg(over, at(22), Nest.marketEggs(over, at(22))[0].id).ok, true, 'do prázdného hnízda jde koupit');
    assert.deepEqual(Nest.memories(gone.state), ['e-prvni']);
    // Den před koncem se dá všechno napravit
    assert.equal(Nest.settle(s, at(21)).state.c['e-prvni'].w, 'nest');
    // Vejce: zchladne
    const egg = Nest.settle(warm(fresh(), 0, 2), at(15)).state;
    assert.equal(egg.c['e-prvni'].end, 'cooled');
    assert.equal(Nest.nestId(egg), '');
    assert.equal(egg.c['e-prvni-n'].w, 'sklad');
});

test('nemoci: holátko bez odpočinku má rýmu, vejce bez tepla také; lék vyléčí jen svou nemoc, lékárnička vše', () => {
    let s = hatched();
    // Všechno kromě odpočinku 6 dní: rýma (holátko)
    for (let d = 8; d < 14; d++) {
        s = give(s, { brouci: 1, koupel: 1 }, `t|${d}`, at(d));
        for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['voda', null]]) s = Nest.care(s, at(d), need, item).state;
    }
    assert.deepEqual(Nest.sickList(owl(s)).map(ill => ill.id), ['ryma']);
    assert.equal(Nest.growth(owl(s)), 7, 'bez celého seznamu neroste');
    assert.equal(Nest.cure(s, at(13), 'bylinkovy-caj').ok, false, 'jiný lék nepomůže');
    assert.equal(Nest.cure(s, at(13), 'caj-s-medem').ok, false, 'lék musí být v zásobě');
    let cured = Nest.cure(give(s, { 'caj-s-medem': 1 }, 'lek'), at(13), 'caj-s-medem');
    assert.ok(cured.ok);
    assert.deepEqual(Nest.sickList(owl(cured.state)), []);
    // Nemocná neroste, ani když má hotový seznam
    let t = Nest.care(s, at(13), 'odpocinek', 'lampicka').state;
    assert.equal(Nest.growth(owl(t)), 7);
    t = Nest.cure(give(t, { lekarnicka: 1 }, 'lek2'), at(13), 'lekarnicka').state;
    assert.equal(Nest.growth(owl(t)), 8, 'po vyléčení se den počítá');
    // Vejce neonemocní (oddíl 51): bez tepla jen chladne a nakonec vychladne
    const eggRun = Nest.settle(fresh(), at(5));
    assert.deepEqual(Nest.sickList(owl(eggRun.state)), []);
    assert.equal(eggRun.events.some(e => e.kind === 'sick'), false);
    assert.equal(Nest.mood(eggRun.state, owl(eggRun.state), at(5)).text, 'Vejce chladne');
    assert.match(Nest.warning(eggRun.state, owl(eggRun.state), at(5)).text, /^Vejce dlouho nikdo nezahřál/);
    // Rýma, kterou vejce dostalo dřív (i z jiného zařízení), se při usazení sama vyléčí; po vylíhnutí nemoc nezůstane
    const old = fresh();
    const id = Nest.nestId(old);
    old.c[id] = { ...old.c[id], sick: { ryma: at(1) } };
    const healed = Nest.settle(Nest.parse(old), at(2)).state;
    assert.deepEqual(Nest.sickList(owl(healed)), []);
    assert.equal(owl(healed).cured.ryma, at(1));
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
    assert.ok(Object.keys(tajemna.i).some(id => Nest.ITEMS[id].need === 'odpocinek'), 'něco na spaní');
    let t = s;
    let grants = 0;
    for (let i = 0; i < 20; i++) { const r = Nest.reward(t, 'trenink', { today: at(9), seed: 'x' }); t = r.state; if (r.grant) grants++; }
    assert.equal(grants, 3);
    // Výzvy, liga a turnaje: peříčka a materiál za každou dohranou, nejvýš 3× denně
    let v = s;
    const vyzvy = [];
    for (let i = 0; i < 5; i++) { const r = Nest.reward(v, 'vyzva', { today: at(9), seed: 'x' }); v = r.state; if (r.grant) vyzvy.push(r.grant); }
    assert.equal(vyzvy.length, Nest.VYZVA_MAX);
    for (const g of vyzvy) assert.equal(g.f, Nest.VYZVA_FEATHERS);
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

test('strop běžných věcí: nad 90 se mění v peříčka, plná zásoba nekoupí běžnou věc, ostatní ano', () => {
    assert.equal(Nest.COMMON_CAP, 90);
    const s = give(hatched(), { brouci: 90 - 2 }, 'plno'); // + lampička a polštářek k vylíhnutí
    const before = Nest.balance(s).feathers;
    const r = Nest.reward(s, 'retezovka', { today: at(9), seed: 'x' });
    assert.equal(Nest.commonCount(Nest.balance(r.state).items), 90);
    assert.ok(Nest.balance(r.state).feathers > before);
    // Nákup v Tržnici: běžná věc (jídlo, kulička, péče, hračka) při plné zásobě ne, s počtem pro okno Zásoba je plná (oddíl 40),
    // i bez peříček; lék, výbava a výzdoba dál ano
    const rich = give(r.state, {}, 'x');
    rich.g.penize = { d: D0, f: 500 };
    for (const id of ['zizalky', 'krevetky', 'koupel', 'klubicko', 'lampicka']) {
        const full = Nest.buyItem(rich, id, at(9));
        assert.deepEqual([full.ok, full.full, full.common, full.reason], [false, true, 90, 'Zásoba je plná (90 z 90).'], id);
        assert.equal(full.state, rich, `${id}: stav beze změny`);
    }
    const broke = JSON.parse(JSON.stringify(r.state));
    broke.dev.broke = { f: Nest.balance(r.state).feathers, b: {}, u: {} };
    assert.equal(Nest.balance(broke).feathers, 0);
    const poor = Nest.buyItem(broke, 'zizalky', at(9));
    assert.deepEqual([poor.ok, poor.full, poor.reason], [false, true, 'Zásoba je plná (90 z 90).'], 'plná zásoba má přednost před peříčky');
    for (const id of ['decka', 'bylinkovy-caj', 'sala', 'venecek']) assert.equal(Nest.buyItem(rich, id, at(9)).ok, true, id);
    // Jedna spotřebovaná nebo prodaná věc uvolní místo
    const sold = Nest.sellItem(rich, 'brouci', 1, at(9), Date.parse(`${at(9)}T10:00:00Z`));
    assert.equal(sold.ok, true, sold.reason);
    assert.equal(Nest.buyItem(sold.state, 'zizalky', at(9)).ok, true);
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
    assert.equal(Nest.stored(cooled.state).length, 5, 'jedno vychladlo, náhradní vejce za odlétlou sovičku přibylo do skladu');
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

test('Soví les: dárek od dospělé sovy jen jednou za den, šance asi čtvrtina dní', () => {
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

test('větve v lese: sova jde přestěhovat na libovolnou větev i stránku, obsazená se vymění, ostatní zůstanou, sloučení drží novější', () => {
    const s = hatched();
    for (let i = 0; i < 8; i++) s.c[`les-${i}`] = { ...s.c['e-prvni'], w: 'forest', gn: 70, at: 10 + i, pe: -1, peAt: 0 };
    const slots = Nest.forestSlots(s);
    assert.deepEqual(Object.keys(slots).map(Number), [0, 1, 2, 3, 4, 5, 6, 7], 'bez výběru v pořadí příletu');
    assert.equal(slots[0], 'les-0');
    assert.equal(Nest.forestPages(s), 2);
    // Na volnou větev na 3. stránce
    const a = Nest.movePerch(s, 'les-0', 14, 100);
    assert.ok(a.ok && a.moved && !a.swapped);
    let after = Nest.forestSlots(a.state);
    assert.equal(after[14], 'les-0');
    assert.equal(after[0], undefined, 'uvolněná větev zůstane volná, nikdo se nepřesune');
    assert.equal(after[1], 'les-1');
    assert.equal(Nest.forestPages(a.state), 3);
    // Na obsazenou větev: výměna
    const b = Nest.movePerch(a.state, 'les-3', 14, 200);
    assert.equal(b.swapped, 'les-0');
    after = Nest.forestSlots(b.state);
    assert.deepEqual([after[14], after[3]], ['les-3', 'les-0']);
    assert.equal(Nest.movePerch(b.state, 'e-prvni', 2).ok, false, 'sova v hnízdě se nestěhuje');
    assert.equal(Nest.movePerch(b.state, 'les-1', Nest.MAX_PERCH).ok, false);
    // Nová sova v lese sedne na první volnou větev (0)
    const sent = JSON.parse(JSON.stringify(b.state));
    sent.c.nova = { ...sent.c['les-1'], at: 999, pe: -1, peAt: 0 };
    assert.equal(Nest.forestSlots(sent)[0], 'nova');
    // Uložení přežije čištění; sloučení s jiným zařízením vezme novější stěhování
    const parsed = Nest.parse(JSON.parse(JSON.stringify(b.state)));
    assert.equal(parsed.c['les-3'].pe, 14);
    const other = Nest.movePerch(s, 'les-3', 20, 300).state;
    const merged = Nest.merge(b.state, other);
    assert.equal(Nest.forestSlots(merged)[20], 'les-3', 'novější stěhování vyhraje');
    assert.equal(new Set(Object.values(Nest.forestSlots(merged))).size, 8, 'žádná sova se neztratí ani nezdvojí');
    // Návrat do hnízda a zpět: sova sedne na první volnou větev
    const empty = JSON.parse(JSON.stringify(merged));
    delete empty.c['e-prvni'];
    const home = Nest.bringHome(empty, 'les-3', at(80), 400);
    assert.ok(home.ok);
    assert.equal(home.state.c['les-3'].pe, -1);
    assert.equal(Nest.forestSlots(Nest.sendToForest(home.state, 'les-3', 500).state)[0], 'les-3', 'zpátky v lese na první volné větvi');
});

test('vypuštění do divočiny: jen sova z lesa, natrvalo do vzpomínek, peříčka na rozloučenou jen jednou, sloučení ji nevrátí', () => {
    const s = hatched();
    s.c['e-prvni'] = { ...s.c['e-prvni'], w: 'forest', gn: 70, adult: at(70) };
    const before = Nest.balance(s).feathers;
    assert.equal(Nest.release(hatched(), 'e-prvni', at(80)).ok, false, 'sovička v hnízdě se vypustit nedá');
    const r = Nest.release(s, 'e-prvni', at(80), 900);
    assert.ok(r.ok);
    assert.equal(r.feathers, Nest.RELEASE_FEATHERS.bezne);
    const c = r.state.c['e-prvni'];
    assert.deepEqual([c.w, c.end, c.endDay], ['memory', 'wild', at(80)]);
    assert.deepEqual(Nest.forest(r.state), []);
    assert.deepEqual(Nest.memories(r.state), ['e-prvni']);
    assert.equal(Nest.balance(r.state).feathers, before + Nest.RELEASE_FEATHERS.bezne);
    assert.equal(Nest.release(r.state, 'e-prvni', at(81)).ok, false, 'podruhé to nejde');
    // Uložení přežije čištění a sloučení se starším zařízením (sova tam ještě v lese) ji nevrátí ani nezdvojí peříčka
    const parsed = Nest.parse(JSON.parse(JSON.stringify(r.state)));
    assert.equal(parsed.c['e-prvni'].end, 'wild');
    const merged = Nest.merge(s, r.state);
    assert.equal(merged.c['e-prvni'].w, 'memory');
    assert.equal(Nest.balance(merged).feathers, before + Nest.RELEASE_FEATHERS.bezne);
    assert.equal(Nest.settle(merged, at(120)).state.c['e-prvni'].w, 'memory');
});

test('turnaj: 1.–3. místo dá vzácné vejce do skladu (vítěz často), jinak peříčka; za turnaj jen jednou, i na dvou zařízeních', () => {
    const s = fresh();
    let eggs = 0;
    for (let i = 0; i < 200; i++) {
        const r = Nest.tournamentReward(s, { today: at(3), id: `t${i}`, place: 1, seed: 'hrac', eggs: true, now: 5 });
        assert.ok(r.grant);
        if (r.grant.e) {
            eggs++;
            const egg = r.state.c[r.grant.e];
            // Vítěz dostane někdy super vzácné vejce (TOURNAMENT_SUPER), jinak vzácné
            assert.deepEqual([egg.w, Nest.EGG_SHAPES[egg.eg.s].tier], ['sklad', r.grant.super ? 'super' : 'vzacne']);
        } else assert.equal(r.grant.f, 30);
    }
    assert.ok(eggs > 140 && eggs < 185, `${eggs} vajec z 200 výher`);
    let third = 0;
    for (let i = 0; i < 200; i++) if (Nest.tournamentReward(s, { today: at(3), id: `t${i}`, place: 3, seed: 'hrac', eggs: true }).grant.e) third++;
    assert.ok(third > 20 && third < 65, `${third} vajec z 200 třetích míst`);
    // Bez umístění, bez id, před prvním vejcem nic
    assert.equal(Nest.tournamentReward(s, { today: at(3), id: 't1', place: 4 }).grant, null);
    assert.equal(Nest.tournamentReward(s, { today: at(3), id: '', place: 1 }).grant, null);
    assert.equal(Nest.tournamentReward(Nest.emptyState('dev1'), { today: at(3), id: 't1', place: 1 }).grant, null);
    // Jen jednou za turnaj; druhé zařízení se stejným semínkem dá stejné vejce a sloučení ho nezdvojí
    const id = [...Array(200).keys()].map(i => `t${i}`).find(t => { const g = Nest.tournamentReward(s, { today: at(3), id: t, place: 1, seed: 'hrac', eggs: true }).grant; return g.e && !g.super; });
    const a = Nest.tournamentReward(s, { today: at(3), id, place: 1, seed: 'hrac', eggs: true, now: 5 });
    assert.equal(Nest.tournamentReward(a.state, { today: at(4), id, place: 1, seed: 'hrac', eggs: true }).grant, null);
    const b = Nest.tournamentReward(s, { today: at(3), id, place: 1, seed: 'hrac', eggs: true, now: 9 });
    assert.equal(a.grant.e, b.grant.e);
    const merged = Nest.merge(a.state, b.state);
    assert.equal(Nest.stored(merged).length, 1);
    // Plný sklad: místo vejce 40 peříček
    let full = s;
    for (let i = 0; i < Nest.STORE_MAX; i++) full = Nest.devGive(full, at(3), { eggs: [{ store: true }] }, 10 + i).state;
    if (Nest.stored(full).length >= Nest.STORE_MAX) assert.equal(Nest.tournamentReward(full, { today: at(3), id, place: 1, seed: 'hrac', eggs: true }).grant.f, 40);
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
    // Druh pevně: líhne se náhodný a speciální tvor nebo host by právem odešel do svého volného domova (docs/sovicka/72-specialni-domovy.md)
    other.c.jina = { ...other.c['e-prvni'], sp: 'sycek', grown: [at(1)] };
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
    for (let i = 0; i < 700; i++) big.g[`p|x|${Nest.addDays('2025-01-01', i)}|hlad`] = { d: Nest.addDays('2025-01-01', i), f: 1 };
    const before = Nest.balance(big).feathers;
    // Sčítá se při usazení podle dneška (nest-odmeny.js, tests/nest-kontrola.test.js)
    const r = Nest.settle(big, '2026-12-01', 1);
    assert.ok(Object.keys(r.state.g).length < 200);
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
        // Druh s ready: false by obrázky neměl a nevylíhl by se (od 20. 12. 2026 mají obrázky všechny druhy, i tukan a plameňák)
        for (const sp of Nest.READY_IDS) for (let p = 1; p <= 5; p++) for (const e of Nest.EXPRESSIONS) assert.ok(files.has(path.basename(Nest.owlArt(sp, p, e))), `${sp} ${p} ${e}`);
        for (const shape of Object.keys(Nest.EGG_SHAPES)) {
            // Super vzácná vejce se nepřebarvují: vlastní obrázek, maska scény a vlastní skořápky na líhnutí
            if (Nest.EGG_SHAPES[shape].tier === 'super') {
                // (vejce bez vlastního obrázku má zástupné, SUPER_EGGS[…].stand: Nest.eggArt a shellArt vedou na ně)
                const art = Nest.artEgg(shape);
                for (const file of [`vejce-${art}`, `vejce-${art}-scena`, `skorapka-${art}-spodni`, `skorapka-${art}-vicko`, `skorapka-${art}-spodni-scena`, `skorapka-${art}-vicko-scena`]) assert.ok(files.has(`${file}.webp`), file);
                assert.equal(Nest.eggArt(shape), `icons/hnizdo/vejce-${art}.webp`);
                continue;
            }
            // Vzory v plných barvách (nest-vzory.js) se jen natírají na skutečné vejce, vlastní vejce nemají
            if (Nest.EGG_SHAPES[shape].vzor) { assert.ok(files.has(`nater-${shape.split('-')[1]}.webp`), shape); continue; }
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
        assert.equal(Nest.checklist(s, owl(s), D0).done, 5, 'potřeby na dnes splněné (i miska s vodou)');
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
    // Dorůst: další fáze, z dospívající dospělá (zůstane v hnízdě), pak do lesa, zpátky a prázdné hnízdo
    const teen = Nest.devPhase(s, D0, 4, 3000).state;
    const grownUp = Nest.devGrow(teen, D0, 3001);
    const adult = grownUp.state;
    const adultId = Nest.nestId(teen);
    assert.equal(Nest.nestId(adult), adultId, 'dospělá zůstane v hnízdě');
    assert.ok(grownUp.events.some(e => e.kind === 'adult'));
    assert.equal(Object.keys(adult.c).length, Object.keys(teen.c).length, 'žádné nové vejce');
    const inForest = Nest.devToForest(adult, D0, 3002).state;
    assert.equal(inForest.c[adultId].w, 'forest');
    assert.equal(Nest.nestId(inForest), '');
    assert.equal(Nest.devToForest(inForest, D0).ok, false);
    const back = Nest.devFromForest(inForest, D0, 3003).state;
    assert.equal(Nest.nestId(back), Nest.forest(inForest)[0]);
    assert.equal(Nest.nestId(Nest.devEmpty(back, D0, 3004).state), '');
    assert.equal(Nest.devEmpty(Nest.devEmpty(back, D0, 3004).state, D0).ok, false);
    const eggEmpty = Nest.devEmpty(Nest.devEgg(back, D0, {}, 3005).state, D0, 3006).state;
    assert.equal(Nest.stored(eggEmpty).length, Nest.stored(back).length + 1, 'vejce z hnízda do skladu, nic nezmizí');
    // Bez dečky: vejce nejde zahřát
    const noWarm = Nest.devTake(Nest.devGive(Nest.devEgg(back, D0, {}, 3007).state, D0, { items: { decka: 3 } }, 3008).state, D0, 'decka');
    assert.ok(noWarm.ok);
    assert.equal(Nest.balance(noWarm.state).items.decka, undefined);
    assert.equal(Nest.care(noWarm.state, Nest.addDays(D0, 1), 'teplo', 'decka').ok, false);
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
    // app.js: záloha při každém vývojářském nástroji, obnova při Vrátit, Ukončit zkoušku i Uložit zkoušku (pause), synchronizace stojí při zkoušce
    const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
    assert.match(app, /if \(kind === 'restore' \|\| kind === 'keep' \|\| kind === 'pause'\) \{\n[^\n]*\n[^\n]*\n\s*if \(Nest\) Nest\.devRestore\(localStorage\);/);
    assert.match(app, /if \(Nest\) Nest\.devBackup\(localStorage\);/);
    assert.match(app, /if \(!BonusSync \|\| !Social \|\| !Social\.getBonusProgress \|\| !user \|\| devActive\(\)\) return same;/);
    assert.match(app, /devBegin: \(\) => devApply\('nest'\)/);
});

test('druhy: 19 sov (11 běžných), 40 dalších ptáků (18 běžných), 9 plazů (ještěrka běžná), kapr koi, 11 bezobratlých (šnek a ruměnice běžní) a 41 super vzácných tvorů (i 24 legendárních), z běžného vejce běžný druh, ze vzácného vzácný', () => {
    // Oddíl 29: výr Blakistonův a kulíšek trpasličí (sovy), ledňáček, tukan a plameňák (ptáci, tukan a plameňák s obrázky od 20. 12. 2026)
    // Oddíl 56: vzácný chameleon pardálí; oddíl 57: vzácná ještěrka obecná; oddíl 59: super vzácná beruška; oddíl 60: legendární Nága
    // Oddíl 61: běžní ptáci sýkora, kos, vrabec, čáp, vlaštovka a kachna z běžných vajec (schéma 83)
    // Schéma 86: 9 vzácných ptáků (papuchalk, kivi, páv, kolibřík, husa, labuť, pelikán, kakadu, ara)
    // Schéma 93: 8 super vzácných bezobratlých (vážka, světluška, tarantule, roháč, šnek, ruměnice, tesařík, goliáš)
    // Schéma 97: vzácná užovka stromová a varan krajkový, super vzácná ježura
    // Schéma 99: čtyři běžné sovy ze světa (sýček králičí, výr virginský, puštík brýlatý, výreček americký, oddíl 91)
    // Schéma 100: osm běžných ptáků (červenka, stehlík, sojka, straka, strakapoud, hřivnáč, brhlík, poštolka, oddíl 92)
    // Schéma 101: devět bezobratlých ze super vzácných mezi vzácné (oddíl 97, tests/nest-bezobratli.test.js)
    // Schéma 108: havran polní (běžný), krkavec velký, kareta obrovská a chobotnice karibská (vzácní, oddíl 111)
    // Schéma 115: legendární Garuda, Aruna a cikavac (oddíl 113)
    // Schéma 118: legendární Lochneska a jednorožec (oddíl 115)
    // Schéma 119: osm vzácných ptáků s pestrými vejci (alkoun, drozd, cetie, emu, tinama, sokol, kulík, vlhovec, oddíl 117)
    // Schéma 121: mořský koník, mlok skvrnitý, 5 jedovatých/rohatých žab a legendární Yatagarasu (oddíl 147)
    // 28. 12. 2026: super vzácní triceratops, stegosaurus, brachiosaurus, archaeopteryx a krevetka, vzácný kapr koi (ryba) (oddíl 150)
    // 29. 12. 2026: dudek chocholatý (ptáci z ČR, schéma 128, oddíl 174), vlha pestrá (schéma 130, oddíl 175)
    // 29. 12. 2026: legendární Hydra a bazilišek (schéma 131, oddíl 177)
    // 29. 12. 2026: legendární Ohnivák, čínský drak, Bennu, dodo a origami ptáček (schéma 132, oddíl 178)
    // 30. 12. 2026: sýkora modřinka (ptáci z ČR, schéma 133, oddíl 179), pěnkava obecná a sýkora parukářka (schéma 135, oddíl 183), mlynařík dlouhoocasý (schéma 138, oddíl 187)
    // 30. 12. 2026: legendární Obsidiánový motýl (schéma 139, oddíl 188)
    // 30. 12. 2026: gekon leopardí, agama vousatá, alkoun tlustozobý, kvesal, mandelík a mandarinka (schéma 140, oddíl 193)
    // 30. 12. 2026: zvonek zelený, čížek lesní a dlask tlustozobý (ptáci z ČR, schéma 141, oddíl 196)
    // 30. 12. 2026: křivka obecná, brkoslav severní a králíček obecný (ptáci z ČR, schéma 142, oddíl 197)
    // 31. 12. 2026: žluva hajní, špaček obecný a střízlík obecný (ptáci z ČR, schéma 145, oddíl 211)
    // 1. 1. 2027: rosnička zelená (vzácná, schéma 146, oddíl 212)
    assert.equal(Nest.SPECIES_IDS.length, 147);
    assert.equal(Nest.SPECIES_IDS.filter(sp => !Nest.isSuperSp(sp)).length, 103);
    assert.deepEqual(Nest.SPECIES_IDS.filter(Nest.isFishSp), ['koi']);
    assert.deepEqual(Nest.SPECIES_IDS.filter(Nest.isBugSp), ['beruska', 'vazka', 'svetluska', 'tarantule', 'rohac', 'snek', 'rumenice', 'tesarik', 'golias', 'chobotnice', 'krevetka', 'motyl']);
    assert.deepEqual(Nest.SPECIES_IDS.filter(Nest.isBirdSp), ['sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'cervenka', 'stehlik', 'sojka', 'straka', 'strakapoud', 'holub', 'brhlik', 'postolka', 'havran', 'lednacek', 'tukan', 'plamenak', 'papuchalk', 'kivi', 'pav', 'kolibrik', 'husa', 'labut', 'pelikan', 'kakadu', 'ara', 'krkavec', 'alkoun', 'tlustozoby', 'kvesal', 'mandelik', 'mandarinka', 'drozd', 'cetie', 'emu', 'tinama', 'sokol', 'kulik', 'vlhovec', 'dudek', 'vlha', 'modrinka', 'penkava', 'parukarka', 'mlynarik', 'zvonek', 'cizek', 'dlask', 'krivka', 'brkoslav', 'kralicek', 'kane', 'orel', 'zluva', 'spacek', 'strizlik']);
    assert.deepEqual(Nest.SPECIES_IDS.filter(Nest.isReptileSp), ['leguan', 'rosnicka', 'chameleon', 'jesterka', 'uzovka', 'varan', 'kareta', 'gekon', 'agama', 'konik', 'mlok', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka']);
    assert.deepEqual(Nest.SPECIES_IDS.filter(sp => !Nest.isReadySp(sp)), []);
    assert.equal(Nest.SPECIES_IDS.filter(sp => Nest.isSuperSp(sp) && !Nest.isDivineSp(sp)).length, 41);
    // 30. 12. 2026: tři božští tvorové za splněný cíl (oddíl 180, tests/nest-bozske.test.js)
    assert.deepEqual(Nest.SPECIES_IDS.filter(Nest.isDivineSp).sort(), ['cheprer', 'kejhal', 'pchanku']);
    for (const tier of ['bezne', 'vzacne']) {
        const seen = new Set();
        for (let i = 0; i < (tier === 'vzacne' ? 600 : 400); i++) {
            const sp = Nest.speciesFor('semeno', `vejce-${i}`, tier);
            if (Nest.SPECIES[sp].tier !== tier) continue;
            seen.add(sp);
        }
        assert.equal(seen.size, Nest.READY_IDS.filter(sp => Nest.SPECIES[sp].tier === tier).length, `${tier}: padnou všechny hotové druhy`);
        assert.ok(![...seen].some(sp => !Nest.isReadySp(sp)), `${tier}: druh bez obrázků nepadá`);
    }
});

test('sloučení: dospělá v hnízdě a v lese, prázdné hnízdo a vejce, dvě sovy v hnízdě (žádná se neztratí)', () => {
    // Dospělá v hnízdě na A; na B ji hráč později poslal do lesa: platí novější přesun
    let base = hatched();
    // Pevný druh: náhodně vylíhnutý raptor nebo jiný tvor s vlastním domovem by se z lesa vrátil tam, ne do hnízda
    base.c['e-prvni'] = { ...base.c['e-prvni'], sp: 'sycek', gn: 70, grown: [] };
    base = Nest.settle(base, at(80), 100).state;
    assert.equal(Nest.nestId(base), 'e-prvni');
    const a = JSON.parse(JSON.stringify(base));
    const b = Nest.sendToForest(base, 'e-prvni', 200).state;
    assert.equal(Nest.merge(a, b, at(80), 300).c['e-prvni'].w, 'forest');
    assert.equal(Nest.merge(b, a, at(80), 300).c['e-prvni'].w, 'forest', 'nezáleží na pořadí');
    // ... a pak ji na A vzal hráč zpátky do hnízda (ještě novější): je v hnízdě
    const back = Nest.bringHome(b, 'e-prvni', at(81), 400).state;
    assert.equal(Nest.merge(back, b, at(81), 500).c['e-prvni'].w, 'nest');
    // Starší zařízení s dospívající a dny růstu: dospělá zůstane dospělá a růst se nezdvojí
    const teen = JSON.parse(JSON.stringify(base));
    teen.c['e-prvni'] = { ...teen.c['e-prvni'], gn: 0, adult: '', grown: Array.from({ length: 60 }, (_, i) => at(i + 8)) };
    const mixed = Nest.merge(teen, b, at(81), 600).c['e-prvni'];
    assert.equal(Nest.phaseOf(mixed), 5);
    assert.deepEqual(mixed.grown, []);
    assert.equal(mixed.w, 'forest');
    // Prázdné hnízdo na A (dospělá v lese), na B vložené vejce: vejce zůstane v hnízdě, sova v lese
    const withEgg = Nest.moveToNest(Nest.devGive(b, at(81), { eggs: [{}] }, 700).state, 'dev-jg-0', at(81), 701).state;
    const m = Nest.merge(b, withEgg, at(81), 800);
    assert.equal(Nest.nestId(m), 'dev-jg-0');
    assert.equal(m.c['e-prvni'].w, 'forest');
    // Na A dospělá zpátky v hnízdě, na B v hnízdě vejce: vejce zůstane, dospělá jde do lesa (nic nepotřebuje)
    const clash = Nest.merge(back, withEgg, at(81), 900);
    assert.equal(Nest.nestId(clash), 'dev-jg-0');
    assert.equal(clash.c['e-prvni'].w, 'forest');
    assert.equal(Object.values(clash.c).filter(c => c.w === 'nest').length, 1);
    // Přes bonus-sync: dospělá v hnízdě přežije cestu do účtu a na nové zařízení
    const up = Sync.sync({ local: { hnizdo: base }, remote: null, meta: null, user: 'u1', now: 1, newDevice: () => 'deva1' });
    const phone = Nest.parse(Sync.sync({ local: { hnizdo: Nest.emptyState('dev7') }, remote: up.doc, meta: null, user: 'u1', now: 2, newDevice: () => 'devb2' }).local.hnizdo);
    assert.equal(Nest.nestId(phone), 'e-prvni');
    assert.equal(phone.c['e-prvni'].adult, base.c['e-prvni'].adult);
});

// Pohlazení (nest-ui.js petOwl): počítadlo klepnutí za sebou se po PET_DECAY zapomene, reakce se stupňuje (srdíčka → radost →
// rozjařená → otrávená), podržení = mazlení, spící sova jen pootevře oko; povaha mění váhy, stejná reakce se hned neopakuje
test('pohlazení: počítadlo klepnutí a stupňování reakcí podle počtu, podržení, spánku a povahy', () => {
    assert.deepEqual(Nest.petCombo(null, 1000), { n: 1, at: 1000 });
    assert.deepEqual(Nest.petCombo({ n: 1, at: 1000 }, 1000 + Nest.PET_DECAY), { n: 2, at: 1000 + Nest.PET_DECAY });
    assert.deepEqual(Nest.petCombo({ n: 5, at: 1000 }, 1001 + Nest.PET_DECAY), { n: 1, at: 1001 + Nest.PET_DECAY }, 'po pauze znovu od 1');
    assert.deepEqual(Nest.petCombo({ n: 5, at: 9000 }, 1000), { n: 1, at: 1000 }, 'čas pozpátku (jiná obrazovka) = znovu od 1');
    // Řada náhodných čísel (opakuje se dokola)
    const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };
    const tier = (n, extra = {}) => Nest.petReaction({ n, rnd: seq(0.5), ...extra });
    // 1. klepnutí jsou vždy srdíčka (i zvídavá sova, i s „překvapením“ v náhodě)
    assert.deepEqual(Nest.petReaction({ n: 1, rnd: seq(0) }), { id: 'srdicka', tier: 1, bubble: '' });
    assert.equal(Nest.petReaction({ n: 1, pers: 'zvidava', phase: 4, rnd: seq(0) }).id, 'srdicka');
    for (const n of [2, 3]) { const r = tier(n); assert.equal(r.tier, 2, `${n}: ${r.id}`); assert.ok(['radost', 'kridla', 'rozhled'].includes(r.id), r.id); }
    for (const n of [4, 5, 6, 7]) { const r = tier(n); assert.equal(r.tier, 3, `${n}: ${r.id}`); assert.ok(['noty', 'piruet', 'hu', 'kridla', 'tanec', 'rozhled'].includes(r.id), r.id); }
    assert.deepEqual(tier(Nest.PET_GRUMPY), { id: 'otravena', tier: 4, bubble: 'Hmpf!' });
    assert.equal(tier(20).id, 'otravena');
    // Mazlivá a klidná snesou víc klepnutí, než se otráví (povaha až od fáze PERSONALITY_FROM)
    assert.equal(tier(Nest.PET_GRUMPY, { pers: 'mazliva', phase: 5 }).tier, 3);
    assert.equal(tier(Nest.PET_GRUMPY + 3, { pers: 'mazliva', phase: 5 }).id, 'otravena');
    assert.equal(tier(Nest.PET_GRUMPY, { pers: 'mazliva', phase: 2 }).id, 'otravena', 'mládě ještě povahu nemá');
    // Podržení = mazlení (i ve spánku), spící sova při klepnutí pootevře oko a zabručí
    assert.equal(Nest.petReaction({ n: 9, hold: true }).id, 'mazleni');
    assert.equal(Nest.petReaction({ n: 1, hold: true, asleep: true }).id, 'mazleni');
    assert.deepEqual(Nest.petReaction({ n: 6, asleep: true, rnd: seq(0.2) }), { id: 'rozespala', tier: 0, bubble: 'Mhm.' });
    assert.equal(Nest.petReaction({ n: 2, asleep: true, rnd: seq(0.8) }).bubble, 'Chrr.');
    // Vzácné překvapení (pírko, kýchnutí, tanec) až od 2. klepnutí, ne u otrávené
    const surprise = Nest.petReaction({ n: 3, rnd: seq(0.01, 0.1) });
    assert.equal(surprise.tier, 0);
    assert.ok(['pirko', 'kychnuti', 'tanec'].includes(surprise.id), surprise.id);
    assert.deepEqual(Nest.petReaction({ n: 3, rnd: seq(0.01, 0.5) }), { id: 'kychnuti', tier: 0, bubble: 'Hepčí!' });
    assert.equal(Nest.petReaction({ n: 9, rnd: seq(0.01) }).id, 'otravena');
    // Stejná reakce se hned po sobě neopakuje
    for (const last of ['radost', 'kridla', 'rozhled']) assert.notEqual(Nest.petReaction({ n: 2, last, rnd: seq(0.5) }).id, last);
    for (const last of ['noty', 'piruet', 'hu', 'kridla', 'tanec']) for (const x of [0.1, 0.3, 0.5, 0.7, 0.95]) assert.notEqual(Nest.petReaction({ n: 5, last, rnd: seq(0.5, x) }).id, last);
    // Povaha mění, co se objevuje: veselá víc tančí, zvídavá se víc rozhlíží, hravá víc točí piruetky (pevná řada čísel)
    const count = (pers, id, n = 5) => Array.from({ length: 400 }, (_, i) => Nest.petReaction({ n, pers, phase: 5, rnd: seq(0.5, ((i * 37) % 400) / 400) }).id).filter(x => x === id).length;
    assert.ok(count('vesela', 'tanec') > count('klidna', 'tanec') * 2, `veselá tančí víc: ${count('vesela', 'tanec')} / ${count('klidna', 'tanec')}`);
    assert.ok(count('zvidava', 'rozhled') > count('', 'rozhled') * 3, `zvídavá se rozhlíží víc: ${count('zvidava', 'rozhled')} / ${count('', 'rozhled')}`);
    assert.ok(count('hrava', 'piruet') > count('klidna', 'piruet') * 3, 'hravá točí piruetky');
    assert.ok(count('statecna', 'kridla') > count('', 'kridla'), 'statečná se víc čepýří');
    assert.ok(count('zvidava', 'rozhled', 2) > count('', 'rozhled', 2) * 3, 'i na 2. stupni');
    // Texty bublin jen z pevné sady: „Hú!“ (mlsná občas „Mňam?“), „?“, „Hmpf!“, „Hepčí!“, spánek „Mhm.“ / „Chrr.“
    const bubbles = new Set();
    for (let i = 0; i < 400; i++) for (const pers of ['', 'mlsna', 'zvidava']) for (const n of [1, 2, 5, 9]) bubbles.add(Nest.petReaction({ n, pers, phase: 5, asleep: i % 7 === 0, rnd: seq(((i * 53) % 400) / 400, ((i * 17) % 400) / 400) }).bubble);
    assert.deepEqual([...bubbles].sort(), ['', '?', 'Chrr.', 'Hepčí!', 'Hmpf!', 'Hú!', 'Hú-hú!', 'Mhm.', 'Mňam?'].sort());
    // Každá reakce je ze seznamu a nest-ui.js ji umí zahrát
    for (let i = 0; i < 300; i++) assert.ok(Nest.PET_REACTIONS.includes(Nest.petReaction({ n: 1 + (i % 12), hold: i % 23 === 0, asleep: i % 19 === 0, pers: Nest.PERSONALITIES[i % 8].id, phase: 1 + (i % 5) }).id));
    const ui = readSource('nest-ui.js');
    for (const id of Nest.PET_REACTIONS) assert.match(ui, new RegExp(`\\n {12}${id}: \\(o, a\\) =>`), `nest-ui.js umí reakci ${id}`);
    // Snímek křídel jen od mláděte (holátko se načepýří kódem)
    assert.equal(Nest.wingArt('vyr', 1), '');
    assert.equal(Nest.wingArt('vyr', 2), 'icons/hnizdo/hnizdo-vyr-2-kridla.webp');
    assert.equal(Nest.wingArt('vyr', 5), 'icons/hnizdo/hnizdo-vyr-5-kridla.webp');
});

// --- Super vzácní tvorové (blok 46): 11 tvorů z vlastních vajec, zdroje a šance, sváteční vejce, sloučení a čištění ---
const SUPER_SP = ['albatros', 'amfisbaena', 'archaeopteryx', 'aruna', 'axolotl', 'bazilisek', 'bennu', 'brachiosaurus', 'cikavac', 'cinskydrak', 'dodo', 'dracek', 'fenix', 'garuda', 'hipogryf', 'hydra', 'hyl', 'jednorozec', 'jezura', 'kokatrice', 'krevetka', 'krtnik', 'lochneska', 'motyl', 'naga', 'noh', 'ohnivak', 'origami', 'pstros', 'ptakopysk', 'pterodaktyl', 'raptor', 'robot', 'salamandra', 'slepice', 'stegosaurus', 'triceratops', 'tucnak', 'wyverna', 'yatagarasu', 'zelvicka'];
const superOf = (state, id) => Nest.EGG_SHAPES[state.c[id].eg.s];
// Hráč s jedním vejcem a s danými super vzácnými tvory (vylíhnutými v lese)
const withSuper = (sps) => {
    const s = fresh();
    sps.forEach((sp, i) => {
        const shape = Nest.SUPER_SHAPES.find(id => Nest.eggSps(id).includes(sp));
        s.c[`x-${sp}`] = { ...JSON.parse(JSON.stringify(s.c['e-prvni'])), eg: { s: shape, c: 'kremova' }, sp, hatched: D0, gn: 70, w: 'forest', at: 10 + i };
    });
    return Nest.parse(s);
};

// Tvor v místě, kde bydlí (sova a tvorové v hnízdě, Vánoční hýlek ve Vánočním krmítku)
// Vejce v Tajemném hnízdě (Vánoční v krmítku), vylíhnutý tvor ve svém domově
const home = (s, sp) => s.c[Nest.homeId(s, Nest.homeOf(sp)) || Nest.homeId(s, 'tajne1') || Nest.homeId(s, 'tajne21')];
test('super vzácní tvorové: 41 tvorů s českým jménem a faktem, každé super vejce vylíhne vždy svého tvora', () => {
    assert.deepEqual(Nest.SPECIES_IDS.filter(sp => Nest.isSuperSp(sp) && !Nest.isDivineSp(sp)).sort(), SUPER_SP);
    for (const sp of SUPER_SP) {
        const info = Nest.SPECIES[sp];
        assert.ok(info.name && info.short && info.fact.length > 40, sp);
        assert.ok(['m', 'f'].includes(info.g), sp);
        // Pohádkoví tvorové to mají ve faktu napsané
        if (info.kind === 'pohadka') assert.match(info.fact, /pohádk|báj(n|í|i)|nikdy nežil/i, sp);
        // Každý tvor má celoroční vejce (sváteční vejce jsou navíc jen v období svátku); Vánoční tvor (hýlek) jen to sváteční
        if (info.season) assert.deepEqual(Nest.SUPER_SHAPES.filter(id => Nest.EGG_SHAPES[id].sp === sp).map(id => Nest.EGG_SHAPES[id].season), [info.season], sp);
        else assert.ok(Nest.SUPER_SHAPES.some(id => Nest.eggSps(id).includes(sp) && !Nest.EGG_SHAPES[id].season), sp);
    }
    assert.deepEqual(Nest.SUPER_SHAPES.filter(id => Nest.EGG_SHAPES[id].season).map(id => [id, Nest.EGG_SHAPES[id].season]),
        [['vanocni', 'vanoce'], ['velikonocni', 'velikonoce'], ['halloweenske', 'halloween'], ['novorocni', 'novyrok']]);
    for (const shape of Nest.SUPER_SHAPES) {
        const egg = Nest.EGG_SHAPES[shape];
        // Popis vejce nikdy neprozradí, co se vylíhne (hráč nechce spoilery): žádné „Že by…“, jméno ani název druhu
        assert.ok(/vejce|vajíčko|kokon/i.test(egg.name) && egg.hint.length > 5, shape);
        const sp = Nest.SPECIES[egg.sp];
        assert.doesNotMatch(egg.hint, /Že by|\?/, shape);
        for (const word of [sp.short, sp.name, sp.say || '', 'dinosaur', 'ptá', 'pták', 'slepič', 'letec', 'plachtař', 'želv'].filter(Boolean)) assert.ok(!egg.hint.toLowerCase().includes(word.toLowerCase()), `${shape}: ${egg.hint} (${word})`);
        let s = Nest.devEgg(fresh(), D0, { s: shape }, 100).state;
        assert.equal(home(s, egg.sp).sp, egg.sp, 'druh je daný už ve vejci');
        assert.equal(Nest.eggName(home(s, egg.sp).eg), egg.name);
        // Vejce v Tajemném hnízdě (Vánoční v krmítku, Novoroční na louce), mládě po vylíhnutí ve svém domově (docs/sovicka/72-specialni-domovy.md)
        const place = shape === 'vanocni' ? 'krmitko' : shape === 'novorocni' || egg.divine ? Nest.homeOf(egg.sp) : Nest.tajneSlots({ eg: { s: shape } })[0];
        s = Nest.devPhase(s, D0, 'ready', 101, place).state;
        const h = Nest.hatch(s, D0, 'Jiskra', 102, place);
        assert.ok(h.ok, shape);
        assert.equal(h.state.c[h.id].w, Nest.homeOf(egg.sp), shape);
        // Vejce věků má dva tvory: vylíhnuté hned, bez dozrání, dá toho druhého (tests/nest-zrani.test.js)
        assert.equal(h.state.c[h.id].sp, egg.alt || egg.sp, shape);
    }
    // Názvy fází (tvorové nejsou sovy), rod a křídla: bezkřídlí tvorové nemají snímek křídel (nest-ui.js je načepýří kódem)
    assert.deepEqual(Nest.phaseNames('dracek'), ['Vejce', 'Dráčátko', 'Dráče', 'Odrostlé dráče', 'Dospívající', 'Dospělý']);
    assert.equal(Nest.phaseNames('slepice')[5], 'Dospělá');
    assert.deepEqual(Nest.phaseNames('vyr'), Nest.PHASES);
    for (const sp of ['axolotl', 'beruska', 'naga', 'robot', 'raptor', 'ptakopysk', 'krtnik', 'uzovka', 'varan', 'gekon', 'agama', 'jezura']) assert.equal(Nest.wingArt(sp, 3), '', sp);
    for (const sp of ['dracek', 'fenix', 'tucnak', 'albatros', 'pterodaktyl', 'slepice', 'pstros', 'noh', 'hipogryf']) assert.equal(Nest.wingArt(sp, 3), `icons/hnizdo/hnizdo-${sp}-3-kridla.webp`);
    assert.equal(Nest.shellArt({ s: 'supinate', c: 'kremova' }, 'vicko'), 'icons/hnizdo/skorapka-supinate-vicko.webp');
    assert.equal(Nest.shellArt({ s: 'ovalne-hladke', c: 'kremova' }, 'vicko'), 'icons/hnizdo/skorapka-vicko.webp');
    // Vývojář: libovolný super vzácný druh i u sovičky
    assert.equal(owl(Nest.devSpecies(Nest.devPhase(fresh(), D0, 2, 300).state, D0, 'ptakopysk').state).sp, 'ptakopysk');
});

test('super vzácná vejce: zdroje a šance (vzácné vejce 1 : 6, Kvíz dne 1 : 200, turnaj), nikdy v Tržnici', () => {
    const s = fresh();
    // Kvíz dne mimo svátky: šance SUPER_DAILY (různá semínka = různí hráči)
    let lucky = 0;
    for (let i = 0; i < 6000; i++) {
        const r = Nest.reward(s, 'kviz', { today: Nest.addDays('2027-06-01', i % 60), seed: `h${i}`, now: 5 });
        for (const egg of r.eggs) {
            // Od DOMOVY_FROM jde super vzácné vejce rovnou do Tajemného hnízda (docs/sovicka/72-specialni-domovy.md), Vánoční do krmítka
            assert.ok(Nest.isTajne(r.state.c[egg.id].w) || r.state.c[egg.id].w === 'krmitko' && r.state.c[egg.id].eg.s === 'vanocni', r.state.c[egg.id].w);
            if (egg.place) assert.equal(egg.place, r.state.c[egg.id].w);
            assert.equal(superOf(r.state, egg.id).tier, 'super');
            if (egg.why === 'stesti') lucky++;
        }
    }
    assert.ok(lucky > 12 && lucky < 52, `${lucky} šťastných super vajec z 6000 Kvízů dne (čeká se 30)`);
    // Vzácné vejce (lepší věc) je asi v 1 ze 6 případů super vzácné; jiné hry než Kvíz dne super vejce za štěstí nedávají
    let rare = 0;
    let sup = 0;
    for (let i = 0; i < 40000; i++) {
        const r = Nest.reward(s, 'retezovka', { today: Nest.addDays('2027-06-01', i % 60), seed: `r${i}`, now: 5 });
        if (!r.grant || !r.grant.e) continue;
        if (superOf(r.state, r.grant.e).tier === 'super') { sup++; assert.deepEqual(r.eggs.map(e => e.why), ['lepsi']); } else rare++;
    }
    assert.ok(sup + rare > 60, `${sup + rare} vajec`);
    assert.ok(sup / (sup + rare) > 0.06 && sup / (sup + rare) < 0.3, `${sup} super z ${sup + rare} vzácných vajec`);
    // Turnaj: super vzácné vejce nejčastěji vítěz
    const count = (place) => { let n = 0; for (let i = 0; i < 400; i++) if (Nest.tournamentReward(s, { today: at(3), id: `s${i}`, place, seed: 'hrac', eggs: true }).grant.super) n++; return n; };
    const first = count(1);
    const third = count(3);
    assert.ok(first > 45 && first < 120, `${first} super vajec ze 400 výher (čeká se 80)`);
    assert.ok(third < first, `třetí místo méně (${third})`);
    // Tržnice super vzácná vejce nikdy nenabízí
    for (let i = 0; i < 400; i++) for (const offer of Nest.marketEggs(s, Nest.addDays(D0, i))) {
        assert.notEqual(offer.tier, 'super');
        assert.ok(!Nest.isSuperEgg(offer.eg), offer.eg.s);
    }
    // Stejné semínko a den = stejné vejce na všech zařízeních (deterministické) a sloučení ho nezdvojí
    const day = [...Array(1500).keys()].map(i => Nest.addDays('2027-06-01', i)).find(d => !Nest.seasonOf(d) && Nest.reward(s, 'kviz', { today: d, seed: 'hrac' }).eggs.length);
    const a = Nest.reward(s, 'kviz', { today: day, seed: 'hrac', now: 1 });
    const b = Nest.reward(s, 'kviz', { today: day, seed: 'hrac', now: 2 });
    assert.deepEqual(a.eggs.map(e => [e.id, a.state.c[e.id].eg.s]), b.eggs.map(e => [e.id, b.state.c[e.id].eg.s]));
    assert.equal(Nest.stored(Nest.merge(a.state, b.state)).length, Nest.stored(a.state).length, 'sloučení vejce nezdvojí');
});

test('super vzácná vejce: série Kvízu dne 100 a 365 dní, jednou za život; přednost mají chybějící tvorové', () => {
    let s = fresh();
    const r99 = Nest.reward(s, 'kviz', { today: '2027-06-01', seed: 'hrac', streak: 99 });
    assert.ok(!r99.eggs.some(e => e.key === 'serie|100'));
    const r = Nest.reward(s, 'kviz', { today: '2027-06-01', seed: 'hrac', streak: 100 });
    // (vzácné vejce za 30 dní přijde se 100 dny taky, když ho hráč ještě nemá)
    assert.deepEqual(r.eggs.filter(e => e.why === 'serie').map(e => e.key), ['serie|30', 'serie|100']);
    s = r.state;
    const again = Nest.reward(s, 'kviz', { today: '2027-06-02', seed: 'hrac', streak: 101 });
    assert.ok(!again.eggs.some(e => e.why === 'serie'), 'série 100 jen jednou');
    const year = Nest.reward(again.state, 'kviz', { today: '2028-06-01', seed: 'hrac', streak: 400 });
    // (a vzácné vejce za dalších 30 dní série, tests/nest-serie.test.js)
    assert.deepEqual(year.eggs.filter(e => e.why === 'serie').map(e => e.key), ['serie|30-2', 'serie|365']);
    // Kdo sérii dohání pozdě (už má 400 dní), dostane obě najednou
    assert.deepEqual(Nest.reward(fresh(), 'kviz', { today: '2027-06-01', seed: 'hrac', streak: 400 }).eggs.filter(e => e.why === 'serie').map(e => e.key), ['serie|30', 'serie|100', 'serie|365']);
    // Super vejce je tvor, který hráči ještě chybí; když má všechny, kterýkoli (sváteční ne)
    const missing = withSuper(SUPER_SP.filter(sp => sp !== 'robot'));
    // (legendární vejce má vlastní los, LEGEND_CHANCE: když padne, je to legendární tvor, i když chybí robot)
    for (let i = 0; i < 40; i++) { const egg = Nest.EGG_SHAPES[Nest.superPick(missing, 'hrac', `k${i}`)]; assert.ok(egg.sp === 'robot' || egg.legend, egg.sp); }
    const all = withSuper(SUPER_SP);
    const picks = new Set(Array.from({ length: 2500 }, (_, i) => Nest.superPick(all, 'hrac', `k${i}`)));
    assert.equal(picks.size, Nest.LIVE_SUPER.length - 4);
    for (const shape of picks) assert.ok(!Nest.EGG_SHAPES[shape].old, `${shape}: starší vejce už nepadá`);
    for (const shape of picks) assert.ok(!Nest.EGG_SHAPES[shape].season, shape);
});

// Legendární vejce (docs/SOVICKA.md oddíl 28): pták Noh, hipogryf, krtník a Nága jsou super vejce jako ostatní,
// ale padají dohromady jen v LEGEND_CHANCE (6 % celkem, bez ohledu na počet legendárních vajec; se čtyřmi každé asi 1,5 %)
test('legendární vejce: všech 24 legendárních vajec padá dohromady v 6 % super vajec, každý mnohem vzácněji než ostatní super vejce', () => {
    assert.deepEqual(Nest.SUPER_SHAPES.filter(id => Nest.EGG_SHAPES[id].legend).map(id => [id, Nest.EGG_SHAPES[id].sp]),
        [['supinate', 'dracek'], ['ohnive', 'fenix'], ['halloweenske', 'dracek'], ['balvanove', 'noh'], ['perite', 'hipogryf'], ['hrbolate', 'krtnik'], ['nefritove', 'naga'],
         ['magmaticke', 'salamandra'], ['erbovni', 'kokatrice'], ['safirove', 'wyverna'], ['dvojhlave', 'amfisbaena'],
         ['veku', 'garuda'], ['uhlove', 'cikavac'], ['hlubinne', 'lochneska'], ['opalove', 'jednorozec'], ['slunecni', 'yatagarasu'], ['bismutove', 'hydra'], ['rozetove', 'bazilisek'],
         ['filigranove', 'ohnivak'], ['celadonove', 'cinskydrak'], ['fajansove', 'bennu'], ['ebenove', 'dodo'], ['lakove', 'origami'], ['obsidianove', 'motyl']]);
    assert.equal(Nest.LEGEND_CHANCE, 0.06);
    for (const sp of ['noh', 'hipogryf', 'krtnik', 'naga', 'salamandra', 'kokatrice', 'wyverna', 'amfisbaena', 'garuda', 'aruna', 'cikavac', 'lochneska', 'jednorozec', 'yatagarasu', 'hydra', 'bazilisek', 'ohnivak', 'cinskydrak', 'bennu', 'dodo', 'origami', 'motyl']) {
        assert.equal(Nest.SPECIES[sp].kind, sp === 'dodo' ? undefined : 'pohadka', sp); // dodo skutečně žil
        assert.equal(Boolean(Nest.SPECIES[sp].wings), !['krtnik', 'naga', 'salamandra', 'lochneska', 'jednorozec', 'hydra', 'bazilisek', 'cinskydrak', 'dodo', 'origami'].includes(sp), sp);
        assert.ok(Nest.PET_CALLS[sp].length >= 3 && Nest.PET_CALLS[sp].every(line => !/h[úu]/i.test(line)), sp);
    }
    assert.match(Nest.SPECIES.noh.fact, /Tisíce a jedné noci/);
    assert.match(Nest.SPECIES.hipogryf.fact, /Ariosto/);
    assert.match(Nest.SPECIES.krtnik.fact, /Borise Viana Červená tráva/);
    assert.equal(Nest.COLORS.voskova.only[0], 'krtnik');
    assert.equal(Nest.COLORS.chramova.only[0], 'naga');
    assert.equal(Nest.COLORS.solarna.only[0], 'salamandra');
    assert.equal(Nest.COLORS.kralovska.only[0], 'kokatrice');
    assert.equal(Nest.COLORS.astralni.only[0], 'wyverna');
    assert.equal(Nest.COLORS.porcelanova.only[0], 'amfisbaena');
    assert.equal(Nest.COLORS.kintsugi.only[0], 'yatagarasu');
    assert.equal(Nest.COLORS.anticka.only[0], 'hydra');
    assert.equal(Nest.COLORS.iluminovana.only[0], 'bazilisek');
    for (const [id, sp] of [['chochloma', 'ohnivak'], ['brokatova', 'cinskydrak'], ['papyrusova', 'bennu'], ['sedmibarevna', 'dodo'], ['cijogami', 'origami'], ['alebrije', 'motyl']]) assert.deepEqual(Nest.colorsFor(sp).filter(c => Nest.COLORS[c].tier === 'vzor'), [id], sp);
    // Vzory super vzácných tvorů, kteří vzor neměli (22. 12. 2026, docs/obrazky/93-vzory-super-tvoru.md): každý druh právě jeden vlastní
    const vzory = { sopecna: 'pterodaktyl', polarni: 'tucnak', plechova: 'robot', bazanti: 'raptor', pribojova: 'albatros',
        kraslicova: 'slepice', zirafi: 'pstros', svitiva: 'ptakopysk', pernikova: 'hyl', paprscita: 'zelvicka',
        // Ježura (schéma 98, docs/obrazky/100-blahovicnikovy-haj.md): bodliny jako pastelky
        pastelkova: 'jezura' };
    for (const [id, sp] of Object.entries(vzory)) {
        assert.deepEqual([Nest.COLORS[id].tier, Nest.COLORS[id].only], ['vzor', [sp]], id);
        assert.deepEqual(Nest.colorsFor(sp).filter(c => Nest.COLORS[c].tier === 'vzor'), [id], sp);
    }
    // Lochneska a jednorožec mají vzory tři: stejná celková šance na vzor, jen se dělí (docs/sovicka/121-lochneska-jednorozec.md)
    for (const [sp, tri] of [['lochneska', ['severska', 'tartanova', 'keltska']], ['jednorozec', ['opalova', 'hvezdnata', 'kvetova']]]) assert.deepEqual(Nest.colorsFor(sp).filter(c => Nest.COLORS[c].tier === 'vzor'), tri, sp);
    // Nový hráč (nemá nikoho): legendární dohromady asi v 6 % super vajec, každé zhruba stejně často (asi 0,3 %)
    const counts = {};
    const N = 20000;
    for (let i = 0; i < N; i++) { const shape = Nest.superPick(fresh(), `h${i}`, 'k'); counts[shape] = (counts[shape] || 0) + 1; }
    const legendIds = ['balvanove', 'perite', 'hrbolate', 'nefritove', 'magmaticke', 'erbovni', 'safirove', 'dvojhlave', 'veku', 'uhlove', 'hlubinne', 'opalove', 'slunecni', 'bismutove', 'rozetove', 'filigranove', 'celadonove', 'fajansove', 'ebenove', 'lakove', 'obsidianove'];
    const legend = legendIds.reduce((sum, id) => sum + (counts[id] || 0), 0);
    assert.ok(legend / N > 0.05 && legend / N < 0.07, `${legend} legendárních z ${N}`);
    for (const id of legendIds) assert.ok(counts[id] > N * 0.0015 && counts[id] < N * 0.012, JSON.stringify(counts));
    const regular = Object.keys(counts).filter(id => !Nest.EGG_SHAPES[id].legend);
    for (const id of regular) assert.ok(counts[id] > 3.0 * Math.max(...legendIds.map(l => counts[l])), `${id} ${counts[id]} proti legendárním`);
    // Hráč, kterému chybí jen legendární tvorové: běžné super vejce dál dostává (kteréhokoli tvora), legendární jen vzácně
    const almost = withSuper(SUPER_SP.filter(sp => !['noh', 'hipogryf', 'krtnik', 'naga', 'salamandra', 'kokatrice', 'wyverna', 'amfisbaena', 'garuda', 'aruna', 'cikavac', 'lochneska', 'jednorozec', 'yatagarasu', 'hydra', 'bazilisek', 'ohnivak', 'cinskydrak', 'bennu', 'dodo', 'origami', 'motyl'].includes(sp)));
    let rare = 0;
    for (let i = 0; i < 2000; i++) if (Nest.EGG_SHAPES[Nest.superPick(almost, 'hrac', `k${i}`)].legend) rare++;
    assert.ok(rare > 75 && rare < 165, `${rare} legendárních z 2000`);
    // Hráč, kterému chybí jen pták Noh: legendární vejce je pak vždy Balvanové; chybí jen krtník: vždy Hrbolaté
    const noNoh = withSuper(SUPER_SP.filter(sp => sp !== 'noh'));
    for (let i = 0; i < 400; i++) { const shape = Nest.superPick(noNoh, 'hrac', `k${i}`); if (Nest.EGG_SHAPES[shape].legend) assert.equal(shape, 'balvanove'); }
    const noKrtnik = withSuper(SUPER_SP.filter(sp => sp !== 'krtnik'));
    for (let i = 0; i < 400; i++) { const shape = Nest.superPick(noKrtnik, 'hrac', `k${i}`); if (Nest.EGG_SHAPES[shape].legend) assert.equal(shape, 'hrbolate'); }
});

test('sváteční vejce: jen v období svátku přes Kvíz dne, nejvýš jednou za sezónu, nejpozději 7. Kvíz dne', () => {
    assert.equal(Nest.easter(2026), '2026-04-05');
    assert.equal(Nest.easter(2027), '2027-03-28');
    assert.equal(Nest.easter(2028), '2028-04-16');
    const season = (d) => { const x = Nest.seasonOf(d); return x ? x.key : ''; };
    assert.deepEqual(['2026-11-30', '2026-12-01', '2026-12-24', '2027-01-06', '2027-01-07'].map(season), ['', 'vanoce-2026', 'vanoce-2026', 'vanoce-2026', '']);
    assert.deepEqual(['2026-10-19', '2026-10-20', '2026-10-31', '2026-11-02', '2026-11-03'].map(season), ['', 'halloween-2026', 'halloween-2026', 'halloween-2026', '']);
    assert.deepEqual(['2026-03-22', '2026-03-23', '2026-04-05', '2026-04-06', '2026-04-07'].map(season), ['', 'velikonoce-2026', 'velikonoce-2026', 'velikonoce-2026', '']);
    assert.equal(Nest.seasonOf('2026-12-24').egg, 'vanocni');
    // Hraje každý den Vánoc: vejce přijde nejpozději 7. den, je vánoční (hýlek, od Vánoc 2026) a do konce sezóny už žádné další; další Vánoce zase
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
        let s = fresh();
        const got = [];
        for (let i = 0; i < 37; i++) {
            const r = Nest.reward(s, 'kviz', { today: Nest.addDays('2026-12-01', i), seed, streak: 1 });
            s = r.state;
            for (const egg of r.eggs.filter(e => e.why === 'svatek')) got.push([i, s.c[egg.id].eg.s, s.c[egg.id].sp]);
        }
        assert.equal(got.length, 1, `${seed}: ${JSON.stringify(got)}`);
        assert.ok(got[0][0] <= 6, `${seed}: ${got[0][0] + 1}. den`);
        assert.deepEqual(got[0].slice(1), ['vanocni', 'hyl']);
        let nextYear = 0;
        for (let i = 0; i < 37; i++) {
            const r = Nest.reward(s, 'kviz', { today: Nest.addDays('2027-12-01', i), seed, streak: 1 });
            s = r.state;
            nextYear += r.eggs.filter(e => e.why === 'svatek').length;
        }
        assert.equal(nextYear, 1, 'další Vánoce zase jedno');
    }
    // Mimo svátky sváteční vejce nikdy; jiné hry než Kvíz dne ho nedávají ani ve svátek
    let s = fresh();
    for (let i = 0; i < 300; i++) {
        const d = Nest.addDays('2027-03-01', i);
        const r = Nest.reward(s, Nest.seasonOf(d) ? 'retezovka' : 'kviz', { today: d, seed: 'x', streak: 1 });
        s = r.state;
        assert.ok(!r.eggs.some(e => e.why === 'svatek'), d);
    }
    // Velikonoce a Halloween: správné vejce a tvor
    const first = (from, days) => {
        let st = fresh();
        for (let i = 0; i < days; i++) {
            const r = Nest.reward(st, 'kviz', { today: Nest.addDays(from, i), seed: 'y' });
            st = r.state;
            const e = r.eggs.find(x => x.why === 'svatek');
            if (e) return [st.c[e.id].eg.s, st.c[e.id].sp];
        }
        return null;
    };
    assert.deepEqual(first('2027-03-15', 15), ['velikonocni', 'slepice']);
    assert.deepEqual(first('2027-10-20', 14), ['halloweenske', 'dracek']);
});

test('super vzácná vejce: nevychladnou (ve skladu ani v hnízdě), sklad je přijme i plný, cena a peříčka, čištění a sloučení', () => {
    // Ve skladu ani po roce nevychladne
    const s = Nest.devGive(fresh(), D0, { eggs: [{ s: 'zlate' }, { s: 'ovalne-hladke' }] }, 10).state;
    const after = Nest.settle(s, at(400), 20).state;
    assert.equal(after.c['dev-a-0'].w, 'sklad', 'zlaté vejce ve skladu zůstane');
    assert.ok(!after.c['dev-a-1'], 'obyčejné vejce ve skladu vychladne');
    // V hnízdě bez péče: nevychladne, Mudrlant ho uklidí do skladu (žádné náhradní vejce)
    // (hnízdo se vyprázdní, ať v něm nechladne Mudrlantovo vejce: super vzácné vejce leží v Tajemném hnízdě)
    const n = Nest.devEgg(Nest.devEmpty(fresh(), D0, 29).state, D0, { s: 'otisky' }, 30).state;
    const id = Nest.homeId(n, 'tajne1');
    const left = Nest.settle(n, at(20), 40);
    assert.equal(left.state.c[id].w, 'sklad');
    assert.ok(left.events.some(e => e.kind === 'super-stored'));
    assert.ok(!left.events.some(e => e.kind === 'cooled' || e.kind === 'new-egg'), 'nezchladne, žádné náhradní vejce');
    const back = Nest.moveToNest(left.state, id, at(20), 50);
    assert.ok(back.ok, 'jde vrátit do Tajemného hnízda');
    assert.equal(back.place, 'tajne1');
    // Plný sklad: super vejce z turnaje i tak přijde
    let full = fresh();
    for (let i = 0; i < Nest.STORE_MAX; i++) full = Nest.devGive(full, at(3), { eggs: [{ store: true }] }, 100 + i).state;
    const tid = [...Array(400).keys()].map(i => `u${i}`).find(t => Nest.tournamentReward(full, { today: at(3), id: t, place: 1, seed: 'hrac', eggs: true }).grant.super);
    const won = Nest.tournamentReward(full, { today: at(3), id: tid, place: 1, seed: 'hrac', eggs: true });
    assert.equal(Nest.stored(won.state).length, Nest.STORE_MAX + 1);
    // Cena při předání a peříčka na rozloučenou
    const egg = won.state.c[won.grant.e];
    assert.equal(Nest.sellPrice(egg), 150);
    assert.equal(Nest.RELEASE_FEATHERS.super, 60);
    // Čištění uložení zachová vejce, druh i tvar; neznámý druh neprojde
    const parsed = Nest.parse(JSON.parse(JSON.stringify(won.state)));
    assert.deepEqual([parsed.c[won.grant.e].eg.s, parsed.c[won.grant.e].sp], [egg.eg.s, egg.sp]);
    const bad = JSON.parse(JSON.stringify(won.state));
    bad.c[won.grant.e].sp = 'neznamy';
    const cleaned = Nest.parse(bad).c[won.grant.e];
    assert.ok(!cleaned || cleaned.sp !== 'neznamy');
    // Sloučení se zařízením bez vejce: super vejce se neztratí
    const merged = Nest.merge(won.state, full);
    assert.equal(merged.c[won.grant.e].eg.s, egg.eg.s);
    assert.equal(Nest.stored(merged).length, Nest.STORE_MAX + 1);
    // Vylíhnutý tvor: vyroste, jde do lesa jako sova; vypuštění dá 60 peříček
    // (albatros vyrůstá ve svém domově, na mořském útesu)
    let h = Nest.devPhase(Nest.devEgg(fresh(), D0, { s: 'nebeske' }, 500).state, D0, 5, 501, 'utes').state;
    const hid = Nest.homeId(h, 'utes');
    assert.equal(h.c[hid].sp, 'albatros');
    h = Nest.sendToForest(h, hid, 502).state;
    assert.ok(Nest.forest(h).includes(hid));
    const before = Nest.balance(h).feathers;
    const rel = Nest.release(h, hid, D0, 503);
    assert.ok(rel.ok, rel.reason);
    assert.equal(Nest.balance(rel.state).feathers, before + 60);
});

// --- Vánoční hýlek a Vánoční krmítko (docs/SOVICKA.md oddíl 16): hnízdo navíc jen pro Vánočního tvora ---
// Hráč s vejcem v hnízdě a s Vánočním vejcem z Kvízu dne (první den Vánoc, kdy padne; nejpozději 7. Kvíz dne)
// Vánoce 2026: hráč začal den před nimi (ať vejce v hnízdě do testovaných dní nevychladne)
const X0 = '2026-11-30';
const freshX = () => Nest.acceptOffer(Nest.emptyState('dev1'), X0, 1).state;
const withXmasEgg = (state = freshX(), seed = 'a') => {
    let s = state;
    for (let i = 0; i < 7; i++) {
        const day = Nest.addDays('2026-12-01', i);
        const r = Nest.reward(s, 'kviz', { today: day, seed, now: 50 });
        s = r.state;
        const egg = r.eggs.find(e => e.why === 'svatek');
        if (egg) return { s, egg, day };
    }
    throw new Error('Vánoční vejce nepřišlo');
};
const kid = (s) => s.c[Nest.krmitkoId(s)];

test('Vánoční vejce: vylíhne hýlka, jde rovnou do krmítka s dvěma dečkami; dřívější vejce s tučňákem zůstanou tučňákem', () => {
    assert.equal(Nest.SUPER_EGGS.vanocni.sp, 'hyl');
    assert.equal(Nest.homeOf('hyl'), 'krmitko');
    // Tučňák bydlí na ledové kře (docs/sovicka/72-specialni-domovy.md)
    assert.equal(Nest.homeOf('tucnak'), 'kra');
    const { s, egg, day } = withXmasEgg();
    assert.equal(egg.place, 'krmitko');
    assert.equal(s.c[egg.id].w, 'krmitko');
    assert.equal(s.c[egg.id].sp, 'hyl');
    assert.equal(Nest.nestId(s), 'e-prvni', 'hnízdo zůstalo, jak bylo');
    assert.deepEqual(s.g[egg.key].i, { decka: 2 }, 'k vejci 2 dečky');
    assert.ok(Nest.krmitkoShown(s));
    // Péče o vejce v krmítku (teplo) nezávisle na hnízdě
    const before = owl(s).done.teplo;
    const warmK = Nest.care(s, day, 'teplo', 'decka', 60, 'krmitko');
    assert.ok(warmK.ok, warmK.reason);
    assert.equal(kid(warmK.state).done.teplo, day);
    assert.equal(owl(warmK.state).done.teplo, before, 'hnízdo se nezahřálo');
    // Dřívější Vánoční vejce (uložené s tučňákem) se líhne dál jako tučňák (na ledové kře) a napovídá tučňáka
    const old = JSON.parse(JSON.stringify(fresh()));
    old.c['v-stare'] = { ...JSON.parse(JSON.stringify(old.c['e-prvni'])), eg: { s: 'vanocni', c: 'kremova' }, sp: 'tucnak', w: 'sklad', st: D0 };
    const parsed = Nest.parse(old);
    assert.equal(parsed.c['v-stare'].sp, 'tucnak');
    assert.equal(Nest.placeOf(parsed.c['v-stare']), 'kra');
    assert.equal(Nest.eggHint(parsed.c['v-stare']), Nest.SUPER_EGGS.vanocni.hint, 'popisuje vejce, ne tvora');
    assert.equal(Nest.eggHint(s.c[egg.id]), Nest.SUPER_EGGS.vanocni.hint);
    let t = Nest.devEmpty(parsed, D0, 70).state;
    t = Nest.moveToNest(t, 'v-stare', D0, 71).state;
    assert.equal(t.c['v-stare'].w, 'tajne1');
    t = Nest.devPhase(t, D0, 'ready', 72, 'tajne1').state;
    const h = Nest.hatch(t, D0, 'Ledňák', 73, 'tajne1');
    assert.ok(h.ok, h.reason);
    assert.equal(h.state.c['v-stare'].sp, 'tucnak');
    assert.equal(h.state.c['v-stare'].w, 'kra');
});

test('Vánoční krmítko: kam jde nové vejce (dospělý do lesa, mládě zůstane a vejce do skladu), přesuny a z lesa zpátky', () => {
    // V krmítku dospělý hýlek: přestěhuje se do lesa, vejce jde do krmítka
    let s = Nest.devEgg(freshX(), X0, { s: 'vanocni' }, 100).state;
    const first = Nest.krmitkoId(s);
    assert.ok(first);
    s = Nest.devPhase(s, X0, 5, 101, 'krmitko').state;
    assert.ok(Nest.isAdult(kid(s)));
    let r = withXmasEgg(s);
    assert.equal(r.egg.place, 'krmitko');
    assert.equal(r.egg.moved, first);
    assert.equal(r.s.c[first].w, 'forest');
    assert.equal(Nest.krmitkoId(r.s), r.egg.id);
    // V krmítku mládě: nové vejce počká ve skladu (nikdy nevychladne), mládě zůstane
    s = Nest.devPhase(Nest.devEgg(freshX(), X0, { s: 'vanocni' }, 200).state, X0, 2, 201, 'krmitko').state;
    const young = Nest.krmitkoId(s);
    r = withXmasEgg(s);
    assert.equal(r.egg.place, 'sklad');
    assert.equal(r.s.c[r.egg.id].w, 'sklad');
    assert.equal(Nest.krmitkoId(r.s), young);
    assert.equal(Nest.settle(r.s, Nest.addDays(r.day, 300), 300).state.c[r.egg.id].w, 'sklad', 've skladu nevychladne');
    // Vejce ze skladu jde do krmítka (ne do hnízda); s mládětem v krmítku nejde, s dospělým taky ne (nejdřív do lesa)
    assert.equal(Nest.moveToNest(r.s, r.egg.id, r.day, 301).ok, false);
    let adult = Nest.devPhase(r.s, r.day, 5, 302, 'krmitko').state;
    assert.match(Nest.moveToNest(adult, r.egg.id, r.day, 303).reason, /krmítku/);
    adult = Nest.sendToForest(adult, young, 304).state;
    assert.equal(adult.c[young].w, 'forest');
    const moved = Nest.moveToNest(adult, r.egg.id, r.day, 305);
    assert.ok(moved.ok, moved.reason);
    assert.equal(moved.place, 'krmitko');
    assert.equal(moved.state.c[r.egg.id].w, 'krmitko');
    assert.equal(Nest.nestId(moved.state), 'e-prvni', 'hnízdo beze změny');
    // Z lesa zpátky: hýlek do krmítka (ne do hnízda); s vejcem v krmítku nejde, s prázdným ano
    assert.equal(Nest.canBringHome(moved.state, young), false);
    assert.equal(Nest.bringHome(moved.state, young, r.day, 306).ok, false);
    const empty = Nest.devEmpty(moved.state, r.day, 307, 'krmitko').state;
    assert.equal(empty.c[r.egg.id].w, 'sklad');
    assert.ok(Nest.canBringHome(empty, young));
    const back = Nest.bringHome(empty, young, r.day, 308);
    assert.ok(back.ok, back.reason);
    assert.equal(back.place, 'krmitko');
    assert.equal(back.state.c[young].w, 'krmitko');
    assert.equal(Nest.nestId(back.state), 'e-prvni');
    // Sova z lesa jde do hnízda, i když je krmítko obsazené
    // (pevný druh: tvor s vlastním domovem by se vrátil tam, ne do hnízda)
    let owls = Nest.devPhase(back.state, r.day, 5, 309).state;
    owls.c['e-prvni'] = { ...owls.c['e-prvni'], sp: 'sycek' };
    owls = Nest.sendToForest(owls, 'e-prvni', 310).state;
    assert.ok(Nest.canBringHome(owls, 'e-prvni'));
    const home2 = Nest.bringHome(owls, 'e-prvni', r.day, 311);
    assert.equal(home2.place, 'nest');
    assert.equal(home2.state.c['e-prvni'].w, 'nest');
});

test('Vánoční krmítko: péče, růst, léky, urychlovače, líhnutí a tolerance jako v hnízdě; denní balíček myslí na obě', () => {
    let s = Nest.devEgg(fresh(), D0, { s: 'vanocni' }, 100).state;
    const id = Nest.krmitkoId(s);
    // Kvíz dne: dečka za každé vejce (hnízdo i krmítko)
    const pack = Nest.reward(s, 'kviz', { today: at(1), seed: 'x' });
    assert.equal(pack.grant.i.decka, 2, JSON.stringify(pack.grant.i));
    assert.equal(Nest.eggsInHomes(s), 2);
    // Vejce v krmítku: teplo jen tam (hnízdo se ho netýká), každý den péče = den růstu
    s = give(s, { decka: 7 }, 'test|decky-k');
    for (let d = 1; d <= 7; d++) {
        const r = Nest.care(s, at(d), 'teplo', 'decka', 110 + d, 'krmitko');
        assert.ok(r.ok, `${d}: ${r.reason}`);
        s = r.state;
    }
    assert.ok(Nest.hatchReady(s.c[id]));
    assert.equal(Nest.hatch(s, at(7), 'X', 120).ok, false, 'v hnízdě se nic nelíhne');
    const h = Nest.hatch(s, at(7), 'Červánek', 121, 'krmitko');
    assert.ok(h.ok, h.reason);
    s = h.state;
    assert.deepEqual([s.c[id].sp, s.c[id].name, s.c[id].w], ['hyl', 'Červánek', 'krmitko']);
    assert.deepEqual(Nest.phaseNames('hyl').slice(1), ['Mláďátko', 'Mládě', 'Odrostlé mládě', 'Dospívající', 'Dospělý']);
    // Potřeby mláďátka v krmítku a seznam na dnešek
    const view = Nest.creatureView(s, id, at(8));
    assert.equal(view.list.total, 5);
    assert.equal(view.place, 'krmitko');
    // Bez péče: po 5 dnech nemoc (v krmítku), lék z denního balíčku, vyléčení lékem v krmítku
    const ill = Nest.settle(s, at(13), 130);
    assert.ok(ill.events.some(e => e.kind === 'sick' && e.id === id));
    assert.ok(Nest.sickList(ill.state.c[id]).length);
    assert.match(Nest.mood(ill.state, ill.state.c[id], at(13)).text, /Nemocný/, 'hýlek je on');
    const kit = Nest.reward(ill.state, 'kviz', { today: at(13), seed: 'x' });
    const cureId = Nest.sickList(ill.state.c[id])[0].cure;
    assert.ok(kit.grant.i[cureId] >= 1, `lék v balíčku: ${JSON.stringify(kit.grant.i)}`);
    const cured = Nest.cure(kit.state, at(13), cureId, 131, 'krmitko');
    assert.ok(cured.ok, cured.reason);
    // Varování po 8 dnech bez péče je v rodu hýlka
    const weak = Nest.settle(s, at(16), 140).state;
    assert.match(Nest.warning(weak, weak.c[id], at(16)).text, /hýlek je velmi slabý/);
    // 14 dní bez péče: odletí jako sovička (vzpomínka) a Mudrlant dá běžné vejce do skladu
    const gone = Nest.settle(s, at(22), 150);
    assert.equal(gone.state.c[id].w, 'memory');
    assert.equal(gone.state.c[id].end, 'flown');
    assert.ok(gone.events.some(e => e.kind === 'new-egg'));
    assert.ok(!Nest.krmitkoId(gone.state));
    // Urychlovač v krmítku
    const boosted = Nest.boost(give(s, { vitaminy: 1 }, 'test|vit'), at(8), 'vitaminy', 160, 'krmitko');
    assert.ok(boosted.ok, boosted.reason);
    assert.equal(boosted.state.c[id].boost.length, 1);
    // Dospělý v krmítku nic nepotřebuje, jde do lesa
    const grown = Nest.devPhase(s, at(8), 5, 170, 'krmitko').state;
    assert.ok(Nest.isAdult(grown.c[id]));
    assert.equal(Nest.needsOf(grown.c[id]).length, 0);
    assert.ok(Nest.sendToForest(grown, id, 171).ok);
    // Hlídání babičkou: v krmítku se nepečuje a konec hlídání posune potřeby v hnízdě i v krmítku
    const sit = Nest.startSit(s, at(8)).state;
    assert.equal(Nest.care(sit, at(9), 'nalada', null, 180, 'krmitko').ok, false);
    const back = Nest.endSit(sit, at(11)).state;
    assert.equal(back.c[id].done.nalada, at(10));
});

test('Vánoční krmítko: uložení a sloučení zařízení (nic se neztratí ani nezdvojí), starší verze, vývojář a Vánoce', () => {
    const { s, egg } = withXmasEgg();
    // parse a forAccount krmítko zachovají
    const again = Nest.parse(JSON.parse(JSON.stringify(Nest.forAccount(s))));
    assert.equal(again.c[egg.id].w, 'krmitko');
    // Stejný stav ze dvou zařízení: jedno vejce v krmítku
    const twice = Nest.merge(s, JSON.parse(JSON.stringify(s)), '2026-12-10', 500);
    assert.equal(Object.values(twice.c).filter(c => c.w === 'krmitko').length, 1);
    // Starší verze aplikace (bez krmítka) ho uložila jako vejce ve skladu bez druhu: sloučení vrátí krmítko i hýlka
    const old = JSON.parse(JSON.stringify(s));
    old.c[egg.id].w = 'sklad';
    old.c[egg.id].sp = '';
    for (const [x, y] of [[s, old], [old, s]]) {
        const m = Nest.merge(x, y, '2026-12-10', 500);
        assert.deepEqual([m.c[egg.id].w, m.c[egg.id].sp], ['krmitko', 'hyl']);
    }
    // Dvě různá vejce v krmítku po sloučení: zůstane to dál vyvinuté, druhé jde do skladu
    const a = Nest.devPhase(s, '2026-12-10', 2, 600, 'krmitko').state;
    const b = JSON.parse(JSON.stringify(s));
    b.c['v-jine'] = { ...JSON.parse(JSON.stringify(b.c[egg.id])), at: 601 };
    delete b.c[egg.id];
    const m = Nest.merge(a, b, '2026-12-10', 602);
    assert.equal(Nest.krmitkoId(m), egg.id);
    assert.equal(m.c['v-jine'].w, 'sklad');
    // Kdo do krmítka nepatří (sova), uhne; hýlek v hnízdě taky (poškozený stav, běžná hra ho nevytvoří)
    const bad = JSON.parse(JSON.stringify(s));
    // (oba v čase Vánoc, ať vejce v hnízdě mezitím nevychladne)
    bad.c['e-prvni'].w = 'krmitko';
    bad.c[egg.id].w = 'nest';
    const fixed = Nest.settle(Nest.parse(bad), '2026-12-10', 700).state;
    assert.equal(fixed.c['e-prvni'].w, 'sklad');
    assert.equal(fixed.c[egg.id].w, 'sklad');
    // Vývojář: Vánoční vejce jde do krmítka, hýlek do hnízda nejde, sova do krmítka taky ne, +1 den s péčí v hnízdě i v krmítku
    let d = Nest.devEgg(fresh(), D0, { s: 'vanocni' }, 800).state;
    assert.ok(Nest.krmitkoId(d) && Nest.nestId(d) === 'e-prvni');
    assert.equal(Nest.devSpecies(d, D0, 'hyl', 801).ok, false);
    assert.equal(Nest.devSpecies(d, D0, 'sycek', 802, 'krmitko').ok, false);
    d = Nest.devDay(d, D0, true, 803).state;
    assert.equal(kid(d).done.teplo, at(-1));
    assert.equal(owl(d).done.teplo, at(-1));
    // Přehled na Dnes: hnízdo i krmítko
    const hv = Nest.homeView(d, D0, 10);
    assert.equal(hv.kind, 'nest');
    assert.equal(hv.krmitko.c.sp, 'hyl');
    // Vánoce (ozdoby) 1. 12.–6. 1. podle pražského dne
    assert.deepEqual(['2026-11-30', '2026-12-01', '2026-12-24', '2027-01-06', '2027-01-07', '2027-07-01'].map(Nest.isChristmas), [false, true, true, true, false, false]);
    // Hýlek v lese: prázdné krmítko se v přepínání neukáže, po návratu (Do krmítka) zase ano; po vypuštění do divočiny už ne
    let f = Nest.devPhase(Nest.devEgg(fresh(), D0, { s: 'vanocni' }, 900).state, D0, 5, 901, 'krmitko').state;
    const hid = Nest.krmitkoId(f);
    assert.ok(Nest.krmitkoShown(f));
    f = Nest.sendToForest(f, hid, 902).state;
    assert.ok(!Nest.krmitkoShown(f), 'prázdné krmítko není v přepínání');
    const back = Nest.bringHome(f, hid, D0, 903, 'krmitko');
    assert.ok(back.ok && back.place === 'krmitko');
    assert.ok(Nest.krmitkoShown(back.state), 'hýlek zpátky v krmítku');
    f = Nest.release(f, hid, D0, 904).state;
    assert.ok(!Nest.krmitkoShown(f));
});

// Vánoční hýlek roste rychleji (docs/SOVICKA.md oddíl 17): vejce 3 dny, fáze 4/5/5/5, dospělý za 22 dní péče; ostatní druhy beze změny
test('hýlek: vejce se vylíhne za 3 dny, každá fáze 4–5 dní (dospělý za 22 dní); ostatní druhy beze změny', () => {
    assert.deepEqual(Nest.growOf('hyl'), [0, 3, 7, 12, 17, 22]);
    for (const sp of Nest.SPECIES_IDS.filter(id => !['hyl', 'zelvicka'].includes(id) && !Nest.isDivineSp(id))) assert.deepEqual(Nest.growOf(sp), Nest.GROW, sp);
    assert.deepEqual(Nest.growOf('zelvicka'), Nest.growOf('hyl'), 'želvička z Novoročního vejce stejně');
    assert.deepEqual(Nest.growOf(''), Nest.GROW, 'běžné vejce (druh je překvapení) podle GROW');
    const spans = Nest.growOf('hyl').slice(2).map((g, i) => g - Nest.growOf('hyl')[i + 1]);
    assert.deepEqual(spans, [4, 5, 5, 5], 'fáze po 4–5 dnech');
    // Vánoční vejce v krmítku: 3 dny tepla = líhne se, nadpis „líhnutí za X dní“ podle hýlka
    let s = Nest.devEgg(fresh(), D0, { s: 'vanocni' }, 100).state;
    const id = Nest.krmitkoId(s);
    assert.equal(Nest.phaseInfo(s.c[id]).left, 3);
    s = give(s, { decka: 5 }, 'test|decky-h');
    for (let d = 1; d <= 2; d++) s = Nest.care(s, at(d), 'teplo', 'decka', 110 + d, 'krmitko').state;
    assert.equal(Nest.phaseInfo(s.c[id]).left, 1);
    assert.equal(Nest.hatchReady(s.c[id]), false);
    s = Nest.care(s, at(3), 'teplo', 'decka', 113, 'krmitko').state;
    assert.ok(Nest.hatchReady(s.c[id]), 'po 3 dnech tepla');
    const before = Nest.balance(s).items;
    const h = Nest.hatch(s, at(3), 'Červánek', 120, 'krmitko');
    assert.ok(h.ok && h.sleep, 'k vylíhnutí lampička a polštářek');
    s = h.state;
    assert.equal((Nest.balance(s).items.lampicka || 0) - (before.lampicka || 0), 1);
    // Mláďátko: 4 dny do Mláděte, pak 5, 5, 5 (péče každý den, uspání lampičkou)
    const phases = [];
    for (let d = 4; d <= 26; d++) {
        let t = give(s, { brouci: 1, koupel: 1, lampicka: 1 }, `test|h${d}`, at(d));
        for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) {
            const r = Nest.care(t, at(d), need, item, 200 + d, 'krmitko');
            if (!r.ok) break;
            t = r.state;
        }
        s = t;
        phases.push(Nest.phaseOf(s.c[id]));
    }
    // Růst po dni d je d: 3 dny tepla vejce a pak každý den péče
    assert.deepEqual(phases.slice(0, 4), [1, 1, 1, 2], 'Mládě po 4 dnech péče');
    assert.equal(phases.indexOf(3), 3 + 5, 'Odrostlé mládě po dalších 5');
    assert.equal(phases.indexOf(4), 3 + 5 + 5);
    assert.equal(phases.indexOf(5), 3 + 5 + 5 + 5, 'dospělý za 22 dní péče');
    assert.ok(Nest.isAdult(s.c[id]));
    assert.equal(s.c[id].adult, at(22));
    // „ještě X dní“ v záhlaví podle hýlka
    const young = Nest.devPhase(s, at(30), 2, 300, 'krmitko').state;
    assert.equal(Nest.growth(young.c[id]), 7);
    assert.deepEqual([Nest.phaseInfo(young.c[id]).left, Nest.phaseInfo(young.c[id]).name], [5, 'Mládě']);
    // Vývojář: fáze podle hýlka, vejce k líhnutí = 3 dny
    const ready = Nest.devPhase(Nest.devEgg(fresh(), D0, { s: 'vanocni' }, 400).state, D0, 'ready', 401, 'krmitko').state;
    assert.equal(Nest.growth(kid(ready)), 3);
    assert.ok(Nest.hatchReady(kid(ready)));
    const adult = Nest.devPhase(ready, D0, 5, 402, 'krmitko').state;
    assert.equal(Nest.growth(kid(adult)), 22);
    assert.ok(Nest.isAdult(kid(adult)));
    // Sova ve stejném stavu růstu je pořád mládě (GROW beze změny)
    const owlish = hatched();
    owl(owlish).gn = 22 - Nest.growth(owl(owlish));
    assert.equal(Nest.phaseOf(owl(owlish)), 2);
    // Sloučení: dospělý hýlek zůstane dospělý (prahy podle druhu)
    const m = Nest.merge(Nest.parse(JSON.parse(JSON.stringify(adult))), JSON.parse(JSON.stringify(ready)), D0, 500);
    assert.ok(Nest.isAdult(kid(m)));
});

// Pohrát si a uspat jde kolikrát za den hráč chce: poprvé růst a peříčka, pak už jen pro radost (stav se nezmění)
test('pohrát si a uspat znovu: zdarma a bez odměn, předmět se nespotřebuje; ostatní potřeby jen jednou', () => {
    let s = careDay(hatched(), at(8));
    const before = JSON.stringify(s);
    const feathers = Nest.balance(s).feathers;
    for (let i = 0; i < 5; i++) {
        const play = Nest.care(s, at(8), 'nalada', null, 50 + i);
        assert.ok(play.ok && play.repeat, play.reason);
        assert.equal(play.grew, false);
        assert.equal(JSON.stringify(play.state), before, 'stav beze změny: žádný růst, peříčka ani útrata');
    }
    const sleep = Nest.care(s, at(8), 'odpocinek', null, 60);
    assert.ok(sleep.ok && sleep.repeat, 'další uspání ten den zdarma');
    assert.equal(Nest.balance(sleep.state).feathers, feathers);
    // S hračkou či lampičkou, kterou hráč má: nespotřebuje se; kterou nemá, nejde
    s = give(s, { klubicko: 1, lampicka: 1 }, 'test|hracky', at(8));
    const toy = Nest.care(s, at(8), 'nalada', 'klubicko', 61);
    assert.ok(toy.ok && toy.repeat);
    assert.equal(Nest.balance(toy.state).items.klubicko, 1, 'hračka zůstala');
    assert.equal(Nest.balance(Nest.care(s, at(8), 'odpocinek', 'lampicka', 62).state).items.lampicka, Nest.balance(s).items.lampicka);
    assert.equal(Nest.care(s, at(8), 'nalada', 'zvonecek').ok, false, 'hračku, kterou nemá, nejde');
    assert.equal(Nest.care(s, at(8), 'nalada', 'brouci').ok, false, 'krmení není hračka');
    // Krmení a koupel dál jen jednou za den
    assert.equal(Nest.care(s, at(8), 'hlad', 'brouci').reason, 'Na dnes už hotovo.');
    assert.equal(Nest.care(s, at(8), 'cistota', 'koupel').reason, 'Na dnes už hotovo.');
    // Druhý den: první pohrání zase s peříčkem a do růstu
    const next = Nest.care(s, at(9), 'nalada', null, 70);
    assert.ok(next.ok && !next.repeat);
    assert.equal(Nest.balance(next.state).feathers, Nest.balance(s).feathers + 1);
    // Při hlídání a u dospělé se nepečuje
    assert.equal(Nest.care(Nest.startSit(s, at(8)).state, at(8), 'nalada', null).ok, false);
    const grown = Nest.devPhase(s, at(8), 5, 80).state;
    assert.equal(Nest.care(grown, at(8), 'nalada', null).ok, false);
});

// Uspání (docs/SOVICKA.md oddíl 17): poprvé za den lampička nebo polštářek, pak zdarma; zásoba: k vylíhnutí, Kvíz dne, Tržnice, migrace
test('uspání: poprvé za den jen s lampičkou či polštářkem, potom zdarma; Mudrlant a Kvíz dne hlídají zásobu', () => {
    const s = hatched();
    assert.deepEqual([Nest.balance(s).items.lampicka, Nest.balance(s).items.polstarek], [1, 1], 'k vylíhnutí lampička a polštářek');
    assert.equal(Nest.care(s, at(8), 'odpocinek', null).reason, 'Na uspání potřebuješ věc na spaní, třeba lampičku.');
    assert.equal(Nest.care(s, at(8), 'odpocinek', 'klubicko').ok, false, 'hračka neuspí');
    const first = Nest.care(s, at(8), 'odpocinek', 'polstarek', 10);
    assert.ok(first.ok && !first.repeat);
    assert.equal(Nest.balance(first.state).items.polstarek, undefined, 'polštářek se spotřeboval');
    assert.equal(Nest.balance(first.state).feathers - Nest.balance(s).feathers, 2, 'peříčko za péči a za předmět');
    const again = Nest.care(first.state, at(8), 'odpocinek', null, 11);
    assert.ok(again.ok && again.repeat, 'podruhé ten den zdarma');
    assert.equal(Nest.balance(again.state).items.lampicka, 1);
    // Dárek k vylíhnutí jen jednou za tvora (pevný klíč)
    assert.ok(s.g['spanek|e-prvni']);
    assert.equal(Object.keys(s.g).filter(k => k.startsWith('spanek|')).length, 1);
    // Kvíz dne: lampička či polštářek jen tomu, kdo žádný nemá a má mladého tvora
    const empty = Nest.devTake(Nest.devTake(s, at(8), 'lampicka', 20).state, at(8), 'polstarek', 21).state;
    for (let d = 9; d < 20; d++) {
        const pack = Nest.reward(empty, 'kviz', { today: at(d), seed: `h${d}` }).grant.i;
        assert.equal(Nest.SLEEP_ITEMS.reduce((sum, id) => sum + (pack[id] || 0), 0), 1, `${at(d)}: ${JSON.stringify(pack)}`);
    }
    const stocked = Nest.reward(s, 'kviz', { today: at(9), seed: 'h9' }).grant.i;
    assert.ok(!stocked.lampicka && !stocked.polstarek, 'kdo má, nedostane');
    const eggPack = Nest.reward(fresh(), 'kviz', { today: at(1), seed: 'h1' }).grant.i;
    assert.ok(!eggPack.lampicka && !eggPack.polstarek, 'vejce se neuspává');
    // Hnízdo i krmítko s mladým tvorem: dva
    let both = Nest.devPhase(Nest.devEgg(empty, at(8), { s: 'vanocni' }, 30).state, at(8), 2, 31, 'krmitko').state;
    const two = Nest.reward(both, 'kviz', { today: at(9), seed: 'x' }).grant.i;
    assert.equal(Nest.SLEEP_ITEMS.reduce((sum, id) => sum + (two[id] || 0), 0), 2, JSON.stringify(two));
    // Tržnice: obojí za 6 peříček; jen Kvíz dne stačí (balíček dá uspání i krmení, pomazlení je zdarma)
    for (const id of Nest.SLEEP_ITEMS) { assert.equal(Nest.ITEMS[id].need, 'odpocinek'); assert.equal(Nest.ITEMS[id].price, 6); assert.ok(Nest.MARKET_ITEMS.includes(id)); }
    both = Nest.reward(both, 'kviz', { today: at(9), seed: 'x' }).state;
    const sleepy = Nest.SLEEP_ITEMS.find(id => Nest.balance(both).items[id] > 0);
    assert.ok(Nest.care(both, at(9), 'odpocinek', sleepy, 40).ok);
});

test('migrace na verzi 3: mladý tvor dostane jednou lampičku a polštářek, nic se nesečte ani neztratí', () => {
    const v2 = Nest.parse({ ...JSON.parse(JSON.stringify(hatched())), v: 2 });
    delete v2.g['spanek|e-prvni'];
    const r = Nest.settle(v2, at(9), 10);
    assert.equal(r.state.v, Nest.VERSION);
    assert.deepEqual(r.state.g['mig3|spanek'].i, Nest.SLEEP_START);
    assert.ok(r.events.some(e => e.kind === 'sleep-items'));
    assert.ok(Nest.care(r.state, at(9), 'odpocinek', 'lampicka').ok, 'den změny jde uspat hned');
    assert.equal(Nest.settle(r.state, at(10)).events.filter(e => e.kind === 'sleep-items').length, 0, 'jen jednou');
    // Dvě zařízení se starým stavem: sloučení dárek nesečte
    const a = Nest.settle(Nest.parse(JSON.parse(JSON.stringify(v2))), at(9), 11).state;
    const b = Nest.settle(Nest.parse({ ...JSON.parse(JSON.stringify(v2)), me: 'dev2' }), at(9), 12).state;
    assert.equal(Nest.balance(Nest.merge(a, b, at(9), 13)).items.lampicka, 1);
    // Starý stav v účtu a převedené zařízení: verze z novějšího, dárek zůstane jednou. Nové prázdné zařízení: verze z účtu
    const m = Nest.merge(a, JSON.parse(JSON.stringify(v2)), at(9), 14);
    assert.equal(m.v, Nest.VERSION);
    assert.equal(Nest.merge(Nest.emptyState('dev3'), JSON.parse(JSON.stringify(v2)), at(9), 14).v, 2);
    assert.equal(Nest.balance(Nest.settle(m, at(9)).state).items.lampicka, 1);
    // Jen vejce, dospělá nebo prázdné hnízdo: nic (lampičku dá Mudrlant k vylíhnutí)
    const egg = Nest.settle(Nest.parse({ ...JSON.parse(JSON.stringify(fresh())), v: 2 }), D0);
    assert.ok(!egg.state.g['mig3|spanek'] && !egg.events.length);
    // parse a forAccount dárky zachovají (žádná nová pole stavu)
    const again = Nest.parse(JSON.parse(JSON.stringify(Nest.forAccount(r.state))));
    assert.deepEqual(again.g['mig3|spanek'], r.state.g['mig3|spanek']);
});

// Texty o tvorovi v jeho rodě (oprava 30. 11.): sovy a slepice ženský, ostatní super vzácní tvorové (ptakopysk, dráček…) mužský
test('rod: povaha, nálada a varování samečka jsou v mužském rodě, samičky v ženském (rod podle pohlaví, ne podle druhu)', () => {
    // Tvor daného druhu a pohlaví: pohlaví určuje sériové číslo c.no (Nest.creatureSex), slepice je vždy samička
    const grown = (sp, sex) => {
        const s = Nest.devSpecies(Nest.devPhase(fresh(), D0, 3, 700).state, D0, sp).state;
        const id = Nest.nestId(s);
        for (let k = 0; sex && Nest.sexOf(s, id) !== sex; k++) s.c[id].no = `${s.c[id].no.slice(0, 7)}${'ABCDEFGH'[k % 8]}${'ABCDEFGH'[(k >> 3) % 8]}AA`;
        return { s, id, c: s.c[id] };
    };
    const male = grown('ptakopysk', 'm');
    assert.ok(Nest.isMasc(male.c) && !Nest.isMasc(grown('pustik', 'f').c) && Nest.isMasc(grown('pustik', 'm').c) && !Nest.isMasc(grown('slepice').c));
    assert.ok(!Nest.isMasc(grown('ptakopysk', 'f').c), 'samička ptakopyska je ona');
    // Každá povaha má mužský tvar (jméno na -ý, text bez ženských tvarů) a personality() ho vrátí podle pohlaví
    // Ženské tvary z povah, nálad a varování (\b v JS nezná česká písmena)
    const FEMININE = /(?<!\p{L})(zvídavá|mazlivá|hravá|klidná|statečná|mlsná|ospalá|veselá|hrála|ráda|spokojená|nemocná|slabá|smutná|schoulená|ji|jí|ni)(?!\p{L})/iu;
    for (const p of Nest.PERSONALITIES) {
        assert.match(p.nameM, /ý$/, p.id);
        assert.doesNotMatch(p.textM, FEMININE, `${p.id}: ${p.textM}`);
    }
    for (let i = 0; i < 40; i++) {
        const id = `les-${i}`;
        const m = Nest.personality(male.c, id);
        const f = Nest.personality(grown('pustik', 'f').c, id);
        assert.equal(m.id, f.id, 'rod nemění povahu');
        assert.match(m.name, /ý$/);
        assert.match(f.name, /á$/);
        assert.doesNotMatch(`${m.name}: ${m.text}`, FEMININE);
    }
    // Ukázka z hlášení: „Veselý: pořád má dobrou náladu.“
    const vesela = Nest.PERSONALITIES.find(p => p.id === 'vesela');
    assert.equal(`${vesela.nameM}: ${vesela.textM.toLowerCase()}`, 'Veselý: pořád má dobrou náladu.');
    // Nálada a varování po dnech bez péče
    const view = Nest.creatureView(male.s, male.id, at(0));
    assert.equal(view.personality.name, Nest.personality(male.c, male.id).name);
    for (const n of [0, 3, 8]) {
        const mood = Nest.mood(male.s, male.c, at(n));
        const warn = Nest.warning(male.s, male.c, at(n));
        assert.doesNotMatch(mood.text, FEMININE, mood.text);
        if (warn) assert.doesNotMatch(warn.text, FEMININE, warn.text);
    }
    assert.match(Nest.mood(male.s, male.c, at(3)).text, /smutný/);
    assert.match(Nest.warning(male.s, male.c, at(9)).text, /slabý a sedí schoulený.*o něj/);
    const female = grown('pustik', 'f');
    assert.match(Nest.mood(female.s, female.c, at(3)).text, /smutná/);
    // Hlášky akcí
    const sick = JSON.parse(JSON.stringify(male.s));
    sick.c[male.id].sick = { bricho: at(0) };
    assert.equal(Nest.boost(give(sick, { vitaminy: 1 }), at(0), 'vitaminy').reason, 'Nejdřív ho vyléč.');
    assert.doesNotMatch(Nest.ILLS.ryma.sign, FEMININE);
});

// Hlášky při rozjaření (hráč: „jiná zvířata než sovy by neměla dělat hú“): sovy houkají, každý jiný tvor má 3–5 vlastních krátkých hlášek
test('pohlazení: jen sovy houkají, ostatní tvorové a ptáci mají vlastní hlášky', () => {
    const owls = Nest.SPECIES_IDS.filter(sp => !Nest.isCreatureSp(sp));
    for (const sp of Nest.SPECIES_IDS.filter(Nest.isCreatureSp)) {
        const list = Nest.PET_CALLS[sp];
        assert.ok(Array.isArray(list) && list.length >= 3 && list.length <= 5, sp);
        assert.equal(new Set(list).size, list.length, `${sp}: bez opakování`);
        for (const line of list) {
            assert.doesNotMatch(line, /h[úu]/i, `${sp}: ${line}`);
            assert.ok(line.length <= 16, `${sp}: krátká hláška ${line}`);
        }
        // Všechny reakce a náhody: z tvora nikdy nevyjde „Hú“
        for (let i = 0; i < 400; i++) {
            const r = Nest.petReaction({ n: 1 + (i % 12), phase: 1 + (i % 5), pers: Nest.PERSONALITIES[i % 8].id, sp, rnd: (() => { let k = i; return () => ((k = (k * 9301 + 49297) % 233280) / 233280); })() });
            assert.doesNotMatch(r.bubble, /h[úu]/i, `${sp}: ${r.id} ${r.bubble}`);
        }
        for (let k = 0; k < list.length; k++) assert.equal(Nest.petCall(sp, () => (k + 0.5) / list.length), list[k]);
    }
    for (const sp of owls) assert.match(Nest.petCall(sp, () => 0), /^Hú/);
    assert.match(Nest.petCall('', () => 0), /^Hú/, 'bez druhu jako sova');
});

// Tvor s ocasem pod nohama nesedí na ocasu (docs/sovicka/18-opravy-a-prani.md): ve scéně se posune dolů o (460 − spodek nižší nohy) / 512
// obrázku (nest-ui.js hn-sink-*, src/input.css), nohy pak stojí na mechu či pelíšku a nevznáší se; ostatní druhy beze změny
test('usazení: tvorové s ocasem pod nohama sedí níž (nohy na mechu), ostatní druhy bez posunu', () => {
    const SINK = {
        fenix: [0, 0, 17, 19, 20], tukan: [0, 10, 10, 10, 13], kolibrik: [6, 6, 11, 14, 11], ara: [0, 0, 6, 7, 7],
        lednacek: [0, 5, 3, 4, 2], vlastovka: [0, 0, 0, 4, 0], belavy: [0, 0, 0, 3, 0], sykora: [3, 0, 0, 2, 3],
        kos: [0, 4, 0, 5, 3], vrabec: [0, 4, 0, 5, 3], strakapoud: [0, 0, 0, 4, 0], vlha: [0, 0, 3, 3, 6], modrinka: [0, 0, 4, 3, 4], penkava: [0, 0, 4, 4, 4]
    };
    for (const [sp, list] of Object.entries(SINK)) assert.deepEqual([1, 2, 3, 4, 5].map(p => Nest.sinkOf(sp, p)), list, sp);
    for (const sp of Object.keys(SINK)) assert.equal(Nest.sinkOf(sp, 0), 0, `${sp}: vejce bez posunu`);
    for (const sp of Nest.SPECIES_IDS.filter(sp => !SINK[sp])) for (const p of [0, 1, 2, 3, 4, 5]) assert.equal(Nest.sinkOf(sp, p), 0, `${sp} ${p}`);
    // Každá použitá hodnota má třídu v CSS (jinak by tvor zůstal viset)
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'input.css'), 'utf8');
    for (const n of new Set(Object.values(SINK).flat().filter(Boolean))) assert.match(css, new RegExp(`\\.hn-sink-${n} \\{ --hn-sink: ${n}%; translate: var\\(--hn-dx, 0\\) var\\(--hn-sink\\); \\}`), `hn-sink-${n}`);
});

// Tvor mimo střed obrázku stojí uprostřed pelíšku (přání hráče 21. 12. 2026, docs/sovicka/18-opravy-a-prani.md): ve scéně se posune
// do strany o (256 − (střed nohou + střed trupu) / 2) / 512 obrázku, jen od 3,5 % (nest-ui.js hn-dx-*, src/input.css); s posunem dolů
// (hn-sink-*) se skládá, ostatní druhy beze změny
test('usazení: tvorové mimo střed obrázku se posunou do strany, s posunem dolů se to skládá', () => {
    const DX = {
        vlastovka: [4, 0, 0, 0, -7], ara: [0, -4, 0, 0, 0], kivi: [0, 4, 6, 4, 6], kolibrik: [0, -4, 0, 0, 0], jesterka: [0, 0, -4, -4, -4],
        raptor: [5, 4, 5, 6, 5], pterodaktyl: [0, 0, 0, 0, 4], salamandra: [0, -4, 0, 0, -4], kokatrice: [0, 0, 0, 0, 5], kos: [0, 0, 0, 0, 5],
        pstros: [0, 0, 0, 0, 5], hipogryf: [0, 0, 4, 0, 0], varan: [0, 0, 0, 0, -4], stehlik: [0, 0, -4, 0, 0], straka: [0, 0, 0, 0, -7], ohnivak: [0, 0, -10, -14, -14]
    };
    for (const [sp, list] of Object.entries(DX)) assert.deepEqual([1, 2, 3, 4, 5].map(p => Nest.dxOf(sp, p)), list, sp);
    for (const sp of Nest.SPECIES_IDS.filter(sp => !DX[sp])) for (const p of [0, 1, 2, 3, 4, 5]) assert.equal(Nest.dxOf(sp, p), 0, `${sp} ${p}`);
    for (const sp of Object.keys(DX)) assert.equal(Nest.dxOf(sp, 0), 0, `${sp}: vejce bez posunu`);
    // Posun je malý (do 8 % boxu, Ohnivák s dlouhým ocasem 14 %), barvy mají stejný rámec jako původní obrázek
    for (const [sp, list] of Object.entries(DX)) for (const n of list) assert.ok(Math.abs(n) <= (sp === 'ohnivak' ? 14 : 8), sp);
    assert.equal(Nest.dxOf('raptor~zlata', 4), Nest.dxOf('raptor', 4));
    // Třídy: posun dolů a do strany zároveň (kos dospělý), jen do strany doleva (vlaštovka), bez posunu nic (robot)
    assert.equal(Nest.placeCls('kos', 5), ' hn-sink-3 hn-dx-5');
    assert.equal(Nest.placeCls('vlastovka', 5), ' hn-dx-m7');
    assert.equal(Nest.placeCls('vlastovka', 4), ' hn-sink-4');
    assert.equal(Nest.placeCls('robot', 5), '');
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'input.css'), 'utf8');
    for (const n of new Set(Object.values(DX).flat().filter(Boolean))) {
        const cls = `hn-dx-${n < 0 ? 'm' : ''}${Math.abs(n)}`;
        assert.match(css, new RegExp(`\\.${cls} \\{ --hn-dx: ${n}%; translate: var\\(--hn-dx\\) var\\(--hn-sink, 0\\); \\}`), cls);
    }
});

// Prskavka dospělé želvičky (docs/SOVICKA.md oddíl 21): hrot v obrázku je jen v nest.js SPARKLER, CSS ho má stejně, HTML bez inline stylů
test('prskavka: jen dospělá želvička, poloha hrotu v CSS jako v nest.js, jiskry jako třídy', () => {
    const Album = require('../nest-album.js');
    assert.deepEqual(Object.keys(Nest.SPARKLER), ['zelvicka']);
    assert.deepEqual(Nest.sparklerOf('zelvicka', 5), Nest.SPARKLER.zelvicka);
    assert.deepEqual(Nest.sparklerOf('zelvicka~zlata', 5), Nest.SPARKLER.zelvicka, 'i v barvě');
    for (const p of [1, 2, 3, 4]) assert.equal(Nest.sparklerOf('zelvicka', p), null, `fáze ${p}`);
    for (const sp of Nest.SPECIES_IDS.filter(sp => sp !== 'zelvicka')) assert.equal(Nest.sparklerOf(sp, 5), null, sp);
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'input.css'), 'utf8');
    for (const [sp, [x, y]] of Object.entries(Nest.SPARKLER)) {
        const rule = css.match(new RegExp(`\\.hn-prsk-${sp} \\{ left: ([\\d.]+)%; top: ([\\d.]+)%; \\}`));
        assert.ok(rule, `${sp}: .hn-prsk-${sp} v CSS`);
        assert.deepEqual([Number(rule[1]), Number(rule[2])], [x * 100, y * 100].map(v => Math.round(v * 10) / 10));
    }
    const html = Album.sparkler('zelvicka~mechova', 5);
    assert.equal((html.match(/hn-prsk-dot/g) || []).length, 20);
    assert.equal((Album.sparkler('zelvicka', 5, true).match(/hn-prsk-dot/g) || []).length, 10, 'malá velikost: polovina jisker');
    assert.match(html, /class="hn-prsk hn-prsk-zelvicka /);
    assert.match(html, /hn-prsk-glow/);
    assert.doesNotMatch(html, /style=/);
    assert.equal(Album.sparkler('zelvicka', 4), '');
    assert.equal(Album.sparkler('dracek', 5), '');
    // Každá jiskra má v CSS úhel a animaci, animuje se jen transform a opacity
    for (let i = 0; i < 20; i++) assert.match(css, new RegExp(`\\.hn-pr${i} > \\.hn-prsk-dot \\{ --hn-pd: \\d+%; animation: hnPrsk(Pop)? `), `jiskra ${i}`);
    for (const name of ['hnPrsk', 'hnPrskPop', 'hnPrskGlow']) {
        const body = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n?\\}\\n`))[1];
        const props = [...body.matchAll(/([a-z-]+):/g)].map(m => m[1]);
        assert.ok(props.length && props.every(p => p === 'opacity' || p === 'transform'), `${name}: ${props}`);
    }
});

// Hlášení „listy v dubu prosvítají“: animace karet měla stejný název @keyframes hnSway jako houpání listů ve scéně a pozdější
// definice tu dřívější přepsala (posun, zkosení, průhlednost). Názvy animací Hnízda (hn*) se nesmí opakovat. Stejně tak jiskry líhnutí
// (dřív .hn-spark a hnSpark): třpyt Alba sbírky má stejnou třídu i název animace a jiskry líhnutí rozbil (hvězdička 9 % na místě
// místo paprsků), proto mají jiskry líhnutí vlastní .hn-hatch-spark a hnHatchSpark (docs/sovicka/76-praskani-a-lihnuti.md).
test('Hnízdo: názvy animací hn* v src/input.css i styles.css jsou jedinečné, houpání listů se jen otáčí', () => {
    for (const file of [path.join('src', 'input.css'), 'styles.css']) {
        const css = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
        const names = [...css.matchAll(/@keyframes\s+(hn[\w-]*)/g)].map(m => m[1]);
        const dup = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
        assert.deepEqual(dup, [], `${file}: opakované @keyframes`);
        assert.ok(names.includes('hnHatchSpark'), `${file}: jiskry líhnutí`);
        const sway = css.match(/@keyframes\s+hnSway\s*\{(.*?\})\s*\}/);
        assert.ok(sway, `${file}: houpání listů`);
        assert.doesNotMatch(sway[1], /opacity|filter|transform|translate|skew/, `${file}: list se při houpání jen otáčí, nemění průhlednost ani polohu`);
    }
});

test('překvapení při líhnutí: z běžného vejce vzácně vzácný či super vzácný tvor, ze vzácného super vzácný', () => {
    const tierOf = (sp) => Nest.SPECIES[sp].tier;
    const count = (tier) => { const out = {}; for (let i = 0; i < 200000; i++) { const t = tierOf(Nest.speciesFor('s', `v${i}`, tier)); out[t] = (out[t] || 0) + 1; } return out; };
    const bezne = count('bezne');
    const vzacne = count('vzacne');
    assert.ok(bezne.super > 40 && bezne.super < 180, `běžné → super ${bezne.super}`);
    assert.ok(bezne.vzacne > 400 && bezne.vzacne < 800, `běžné → vzácné ${bezne.vzacne}`);
    assert.ok(vzacne.super > 400 && vzacne.super < 800, `vzácné → super ${vzacne.super}`);
    assert.equal(Object.keys(vzacne).length, 2);
});

test('truhly: tu a tam vejce do skladu, každá truhla jen jednou', () => {
    const s = hatched();
    let eggs = 0;
    for (let w = 0; w < 400; w++) {
        const r = Nest.chestReward(s, { today: at(9), id: `2026-w${w}`, seed: 'x' });
        if (r.grant && r.grant.e) { eggs++; assert.equal(r.state.c[r.grant.e].w, 'sklad'); assert.equal(Nest.chestReward(r.state, { today: at(9), id: `2026-w${w}`, seed: 'x' }).grant, null); }
    }
    assert.ok(eggs > 60 && eggs < 140, `vajec ${eggs}`);
    assert.equal(Nest.chestReward(Nest.emptyState(), { today: at(9), id: 'a', seed: 'x' }).grant, null, 'bez hnízda nic');
});

test('vejce za sérii: 30 dní vzácné, 100 a 365 super vzácné; Kvíz dne a Dnešní otázky každý zvlášť a jen jednou', () => {
    const s = hatched();
    const kviz = Nest.reward(s, 'kviz', { today: at(9), seed: 'x', streak: 30 });
    assert.ok(kviz.eggs.some(egg => egg.key === 'serie|30'));
    const dnes = Nest.reward(kviz.state, 'dnes', { today: at(9), seed: 'x', count: 3, streak: 365 });
    assert.deepEqual(dnes.eggs.map(egg => egg.key), ['dnes-serie|30', 'dnes-serie|100', 'dnes-serie|365']);
    for (const egg of dnes.eggs.slice(1)) assert.ok(Nest.isSuperEgg(dnes.state.c[egg.id].eg));
    const again = Nest.reward(dnes.state, 'dnes', { today: at(10), seed: 'x', count: 3, streak: 366 });
    assert.deepEqual(again.eggs, [], 'každé vejce jen jednou');
    assert.deepEqual(Nest.reward(s, 'dnes', { today: at(9), seed: 'x', count: 3, streak: 29 }).eggs, []);
});

test('karta fáze se od AUTO_PHASE_FROM uloží sama těsně před dorostením do další fáze', () => {
    const day = Nest.AUTO_PHASE_FROM;
    const prep = (gap) => {
        const s = give(hatched(), { vitaminy: 1 }, 'test|vit', day);
        const id = Object.keys(s.c).find(k => s.c[k].hatched);
        const c = s.c[id];
        c.gn = Nest.growOf(c.sp)[2] - gap - c.grown.length - c.boost.length;
        return { s, id };
    };
    // Poslední den fáze: urychlovač ji posune dál, karta fáze 1 je uložená a čeká na odhalení
    const last = prep(1);
    assert.equal(Nest.phaseOf(last.s.c[last.id]), 1);
    const r = Nest.boost(last.s, day, 'vitaminy', 1);
    assert.ok(r.ok, r.reason);
    assert.equal(Nest.phaseOf(r.state.c[last.id]), 2);
    assert.ok(r.state.c[last.id].ke && r.state.c[last.id].ke.f1, 'karta holátka uložená');
    assert.deepEqual(Nest.extraUnseen(r.state).filter(x => x.id === last.id).map(x => x.kind), ['e', 'f1']);
    // Uprostřed fáze se nic neukládá; před AUTO_PHASE_FROM taky ne
    const mid = prep(3);
    assert.ok(!(Nest.boost(mid.s, day, 'vitaminy', 1).state.c[mid.id].ke || {}).f1);
    const early = prep(1);
    assert.ok(!(Nest.boost(early.s, '2026-12-06', 'vitaminy', 1).state.c[early.id].ke || {}).f1);
});

test('turnaj: vejce za umístění je pozastavené, za 1.–3. místo jen peříčka', () => {
    const s = fresh();
    assert.equal(Nest.TOURNAMENT_EGG_PAUSED, true);
    for (const place of [1, 2, 3]) for (let i = 0; i < 100; i++) {
        const r = Nest.tournamentReward(s, { today: at(3), id: `p${place}-${i}`, place, seed: 'hrac', now: 5 });
        assert.ok(r.grant);
        assert.equal(r.grant.e, undefined);
        assert.equal(r.grant.f, { 1: 30, 2: 20, 3: 15 }[place]);
    }
});
