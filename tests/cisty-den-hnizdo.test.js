// Čistý den v Hnízdě (nest-cisty.js, nest-karty.js, docs/sovicka/77-cisty-den.md): odměna za čisté dny ze serveru jednou za den
// (odměna cisty|RRRR-MM-DD, druhé zařízení nic nepřidá). Starší dny: peříčka a Blankytný balíček za 7 čistých dnů v řadě
// (liga|cisty-RRRR-MM-DD) se šancemi Stříbrného za Platinu. Od bloku 96 předměty (materiál, posilovače, babička sova, ozdoba mimo
// sezónu, proměny v peříčka), Pískový balíček jen s kartami bez vejce a milníkové balíčky 60, 120 a 360 dnů v řadě.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Pack = require('../nest-pack.js');
const C = require('../cisty-den.js');

const DAY = '2026-12-21';
const ago = (n) => Nest.addDays(DAY, -n);
const base = (extra) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: ago(2), hatched: '', st: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
const owl = (w, extra = {}) => base({ sp: 'sycek', got: ago(30), hatched: ago(23), grown: Array.from({ length: 10 }, (_, i) => ago(10 - i)), gn: 6, name: 'Pírko', nameAt: 1, w, ...extra });
const make = (c = { tvor: owl('nest') }, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'cisty', start: ago(60), offer: { n: 0, next: '' }, c, x: {}, g: {},
    dev: {}, sits: {}, base: { before: '', f: 50, i: {}, better: '' }, me: 'dcisty', play: { d: '', n: 0 }, ...extra
});
const feathers = (state) => Nest.balance(state).feathers;

test('peříčka za čisté dny: jednou za den, druhé zařízení nic nepřidá', () => {
    const state = make();
    assert.equal(feathers(state), 50);
    const rows = [{ d: '2026-12-19', f: 20, s: 1, p: false }, { d: '2026-12-20', f: 40, s: 2, p: false }];
    const a = Nest.reconcileCleanDays(state, rows);
    assert.equal(a.changed, true);
    assert.deepEqual(a.got, [{ day: '2026-12-19', f: 20 }, { day: '2026-12-20', f: 40 }]);
    assert.equal(feathers(a.state), 110);
    assert.deepEqual(a.state.g['cisty|2026-12-20'], { d: '2026-12-20', f: 40 });
    assert.equal(feathers(state), 50, 'vstup se nemění');
    // Znovu (druhé zařízení, další načtení kalendáře): nic navíc
    const b = Nest.reconcileCleanDays(a.state, rows);
    assert.equal(b.changed, false);
    assert.equal(b.state, a.state);
    // Odpověď claim_clean_day
    const c = Nest.reconcileCleanDays(a.state, { day: DAY, feathers: 30, streak: 3, pack: false, fresh: true });
    assert.deepEqual(c.got, [{ day: DAY, f: 30 }]);
    assert.equal(feathers(c.state), 140);
    // Nesmysly se přeskočí
    const bad = Nest.reconcileCleanDays(state, [null, { d: 'včera', f: 20 }, { d: DAY, f: 25 }, { d: DAY }, 'x']);
    assert.equal(bad.changed, false);
    // Den před sloučenými starými odměnami (base.before) už odměnu nedostane
    assert.equal(Nest.reconcileCleanDays(make(undefined, { base: { before: '2026-12-01', f: 0, i: {}, better: '' } }), [{ d: '2026-11-30', f: 20 }]).changed, false);
    // Klíč odměny prošel čištěním stavu
    assert.ok(Nest.parse(JSON.parse(JSON.stringify(c.state))).g[`cisty|${DAY}`]);
    assert.equal(Nest.cleanKey(DAY), `cisty|${DAY}`);
    assert.deepEqual(Nest.CLEAN_F, C.FEATHERS);
});

test('Blankytný balíček za 7 čistých dnů v řadě: druh liga, vlastní vzhled a šance Stříbrného', () => {
    const state = make();
    const r = Nest.packReward(state, { today: DAY, kind: 'liga', id: C.packId(DAY) });
    assert.equal(r.pack, `liga|cisty-${DAY}`);
    const view = Nest.packView(r.state, r.pack);
    assert.equal(view.kind, 'liga');
    assert.equal(view.look, 'cisty');
    assert.equal(view.title, 'Blankytný balíček');
    assert.equal(view.from, 'Za 7 čistých dnů v řadě');
    assert.equal(view.cards.length, Nest.PACK_SIZE);
    assert.deepEqual(Nest.LEAGUE_PACKS.cisty.odds, Nest.LEAGUE_PACKS.platina.odds);
    assert.ok(Pack.TINTS.includes('cisty'));
    // Jen jednou
    assert.equal(Nest.packReward(r.state, { today: DAY, kind: 'liga', id: C.packId(DAY) }).pack, '');
    // Ligový balíček s podobným id zůstává ligový
    const liga = Nest.packReward(state, { today: DAY, kind: 'liga', id: '2026-11-platina' });
    assert.equal(Nest.packView(liga.state, liga.pack).look, 'platina');
});

// Stavba: lípa hotová (tři etapy), skála ještě ne = materiál se hodí
const LIPA = { 'lipa|1': ago(9), 'lipa|2': ago(8), 'lipa|3': ago(7) };
const ALL_BUILT = { ...LIPA, 'skala|1': ago(3), 'skala|2': ago(2), 'skala|3': ago(1) };

test('předměty za čisté dny (blok 96): materiál na stavbu, posilovač, babička sova a ozdoba mimo sezónu jednou za den', () => {
    // Dost materiálu v základu (postavená lípa ho spotřebovala), ať jde porovnat zůstatek před a po
    const state = make(undefined, { bd: LIPA, base: { before: '', f: 50, i: { mech: 200, vlna: 200, vetvicky: 200 }, better: '' } });
    assert.equal(Nest.building(state), true);
    const before = Nest.balance(state).items;
    const rows = [{ d: '2026-12-19', f: 10, s: 1, p: false, i: { mech: 2, vlna: 2 } }, { d: '2026-12-20', f: 15, s: 2, p: false, i: { vetvicky: 3, vitaminy: 1 }, k: 'karty' },
        { d: DAY, f: 20, s: 3, p: false, i: { mech: 3, 'pomocnik-babicka-sova': 1 } }];
    const a = Nest.reconcileCleanDays(state, rows);
    assert.deepEqual(a.got, [{ day: '2026-12-19', f: 10, i: { mech: 2, vlna: 2 } }, { day: '2026-12-20', f: 15, i: { vetvicky: 3, vitaminy: 1 } },
        { day: DAY, f: 20, i: { mech: 3, 'pomocnik-babicka-sova': 1 } }]);
    const b = Nest.balance(a.state);
    assert.equal(b.feathers, 95);
    assert.equal(b.items.mech - before.mech, 5);
    assert.equal(b.items.vlna - before.vlna, 2);
    assert.equal(b.items.vetvicky - before.vetvicky, 3);
    assert.equal(b.items.vitaminy, 1);
    assert.equal(b.items['pomocnik-babicka-sova'], 1);
    assert.deepEqual(a.state.g[`cisty|${DAY}`], { d: DAY, f: 20, i: { mech: 3, 'pomocnik-babicka-sova': 1 } });
    // Žádný vlastní příznak lepší odměny (b) ani strop zásoby: věci z Čistého dne nejsou z her
    assert.equal(a.state.g[`cisty|${DAY}`].b, undefined);
    // Druhé zařízení se stejnými řádky nic nepřidá, odpověď claim_clean_day se stejným dnem taky ne
    assert.equal(Nest.reconcileCleanDays(a.state, rows).changed, false);
    assert.equal(Nest.reconcileCleanDays(a.state, { day: DAY, feathers: 20, streak: 3, pack: false, items: { mech: 3 }, pk: null }).changed, false);
    // Přežije čištění stavu
    assert.deepEqual(Nest.parse(JSON.parse(JSON.stringify(a.state))).g[`cisty|${DAY}`].i, { mech: 3, 'pomocnik-babicka-sova': 1 });
    // Neznámé předměty a nesmyslné počty se přeskočí, peříčka zůstanou
    const odd = Nest.reconcileCleanDays(state, { day: DAY, feathers: 10, items: { brouci: 2, mech: 0, vlna: 12, vetvicky: 2.5, lekarnicka: 1 } });
    assert.deepEqual(odd.got, [{ day: DAY, f: 10, i: { lekarnicka: 1 } }]);
});

test('proměny: materiál bez stavby jako peříčka, ozdoba mimo sezónu jen chybějící, jinak peříčka', () => {
    // Všechno postavené: materiál po 3 peříčkách za kus
    const built = make(undefined, { bd: ALL_BUILT });
    assert.equal(Nest.building(built), false);
    const a = Nest.reconcileCleanDays(built, { day: DAY, feathers: 15, items: { mech: 2, vlna: 2, vitaminy: 1 } });
    assert.deepEqual(a.got, [{ day: DAY, f: 15 + 4 * Nest.CLEAN_MAT_F, i: { vitaminy: 1 } }]);
    // Ozdoba 21. 12.: ze sezónních ozdob mimo sezónu (dýně, listí, kraslice, mušle), kterou hráč nemá; stejná na každém zařízení
    const OUT = ['dyne', 'listi', 'kraslice', 'musle'];
    const state = make(undefined, { bd: LIPA });
    const one = Nest.reconcileCleanDays(state, { day: DAY, feathers: 10, items: { vetvicky: 2, ozdoba: 1 } });
    const deco = Object.keys(one.got[0].i).find(id => id !== 'vetvicky');
    assert.ok(OUT.includes(deco), deco);
    assert.equal(Nest.reconcileCleanDays(make(undefined, { bd: LIPA }), { day: DAY, feathers: 10, items: { vetvicky: 2, ozdoba: 1 } }).got[0].i[deco], 1);
    // Má všechny čtyři: 10 peříček místo ozdoby
    const full = make(undefined, { bd: LIPA, base: { before: '', f: 50, i: Object.fromEntries(OUT.map(id => [id, 1])), better: '' } });
    const none = Nest.reconcileCleanDays(full, { day: DAY, feathers: 10, items: { vetvicky: 2, ozdoba: 1 } });
    assert.deepEqual(none.got, [{ day: DAY, f: 10 + Nest.CLEAN_DECO_F, i: { vetvicky: 2 } }]);
    // V sezóně se sezónní ozdoba v Tržnici prodává: v prosinci nikdy perníkové srdce, šišky, hvězdičky ani zlatý zvonek
    for (let k = 0; k < 20; k++) {
        const s = make(undefined, { seed: `cisty${k}`, bd: LIPA });
        const got = Nest.reconcileCleanDays(s, { day: DAY, feathers: 10, items: { ozdoba: 1 } }).got[0];
        assert.ok(got.i && Object.keys(got.i).every(id => OUT.includes(id)), JSON.stringify(got));
    }
});

test('Pískový balíček za čistý den: jen běžní tvorové, karty jen do Sbírky karet, vejce z něj není', () => {
    const id = C.packId(DAY, 'karty');
    assert.equal(id, `cisty-${DAY}-karty`);
    const state = make();
    const r = Nest.packReward(state, { today: DAY, kind: 'liga', id });
    assert.equal(r.pack, `liga|${id}`);
    const view = Nest.packView(r.state, r.pack);
    assert.equal(view.look, 'cistyk');
    assert.equal(view.title, 'Pískový balíček');
    assert.equal(view.title, C.PACKS.karty);
    assert.equal(view.from, 'Za čistý den');
    assert.equal(view.egg, false);
    assert.equal(Nest.packEggs(r.pack), false);
    assert.ok(view.cards.every(card => Nest.SPECIES[card.sp].tier === 'bezne'), JSON.stringify(view.cards));
    assert.ok(Pack.TINTS.includes('cistyk'));
    // Otevření: žádný nový tvor ani vejce, balíček otevřený, všech 5 karet ve Sbírce karet
    const creatures = Object.keys(r.state.c).length;
    const o = Nest.openPack(r.state, r.pack, 3, DAY);
    assert.equal(o.ok, true);
    assert.equal(o.egg, false);
    assert.equal(o.id, '');
    assert.equal(o.cards, Nest.PACK_SIZE);
    assert.equal(Object.keys(o.state.c).length, creatures);
    assert.equal(o.state.bal[r.pack].o, DAY);
    assert.deepEqual(Nest.pendingPacks(o.state), []);
    assert.equal(Nest.collectionList(o.state).filter(card => String(card.key).startsWith(`${r.pack}#`)).length, Nest.PACK_SIZE);
    assert.equal(Nest.openPack(o.state, r.pack, 0, DAY).ok, false, 'podruhé nic');
    // Pravděpodobnosti: jen běžní tvorové i na mnoha balíčcích
    for (let k = 0; k < 30; k++) {
        const p = Nest.packReward(make(undefined, { seed: `pisek${k}` }), { today: DAY, kind: 'liga', id: C.packId(C.addDays(DAY, -k), 'karty') });
        assert.ok(Nest.packView(p.state, p.pack).cards.every(card => Nest.SPECIES[card.sp].tier === 'bezne'));
    }
});

test('milníkové balíčky za 60, 120 a 360 čistých dnů v řadě: stupňují se, vejce jde vybrat', () => {
    const L = Nest.LEAGUE_PACKS;
    const expect = { m60: ['cisty60', 'Bronzový balíček', 'Za 60 čistých dnů v řadě', 'vzacne'], m120: ['cisty120', 'Ametystový balíček', 'Za 120 čistých dnů v řadě', 'vzacne'], m360: ['cisty360', 'Duhový balíček', 'Za 360 čistých dnů v řadě', 'super'] };
    for (const [k, [look, title, from, min]] of Object.entries(expect)) {
        const r = Nest.packReward(make(), { today: DAY, kind: 'liga', id: C.packId(DAY, k) });
        const view = Nest.packView(r.state, r.pack);
        assert.deepEqual([view.look, view.title, view.from, view.egg], [look, title, from, true]);
        assert.equal(view.title, C.PACKS[k]);
        assert.equal(L[look].min, min);
        assert.ok(Pack.TINTS.includes(look));
        const rank = { bezne: 0, vzacne: 1, super: 2 };
        assert.ok(view.cards.some(card => rank[card.tier] >= rank[min]), `${k}: ${JSON.stringify(view.cards)}`);
        // Vejce z vybrané karty jako u ostatních balíčků
        const o = Nest.openPack(r.state, r.pack, 0, DAY);
        assert.equal(o.ok, true);
        assert.equal(o.egg, true);
        assert.ok(o.state.c[o.id]);
    }
    // Stupňování: Bronzový = Tyrkysový za Diamant, Ametystový = Vínový (víc super vzácných), Duhový jistý super vzácný
    assert.deepEqual(L.cisty60.odds, L.diamant.odds);
    assert.deepEqual(L.cisty120.odds, Nest.PACK_ODDS);
    assert.ok(L.cisty120.odds.find(([t]) => t === 'super')[1] > L.cisty60.odds.find(([t]) => t === 'super')[1]);
    assert.equal(L.cisty360.min, 'super');
    // Starší Blankytný (bez přípony) zůstává
    assert.equal(Nest.packLook(`liga|${C.packId(DAY)}`), 'cisty');
    assert.equal(Nest.packLook('liga|cisty-2026-12-21-zlata'), 'liga');
});
