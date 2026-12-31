// Hnízdo, oddíl 37 (docs/sovicka/37-parovani.md): pohlaví tvorů, páry na sousedních větvích v Sovím lese, vejce od páru jednou za
// 90 dní, adopce u stejnopohlavního páru, dědičnost barvy, rodokmen a původ, návštěvy rodičů a uložená pole (parse, sloučení, dar).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-07';
const NOW = 1765100000000;
const ago = (n) => Nest.addDays(DAY, -n);
const after = (n) => Nest.addDays(DAY, n);
const adult = (extra = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {},
    name: '', nameAt: 0, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni', pk: { p: 3 }, ...extra
});
const young = (extra = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(20), hatched: ago(12), grown: Array.from({ length: 10 }, (_, i) => ago(11 - i)), gn: 0, boost: [],
    done: {}, sick: {}, cured: {}, name: 'Mládě', nameAt: 1, pet: '', w: 'nest', at: 1, ...extra
});
const make = (c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'parseed', start: ago(200), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra
});
const sexOfId = (id, sp = 'kalous') => Nest.sexOf(make({ [id]: adult({ sp }) }), id);
// Id s daným pohlavím (pohlaví je pevné podle sériového čísla, to podle semínka a id)
const idsOf = (sex, n, prefix = 'o', sp = 'kalous') => {
    const out = [];
    for (let k = 0; out.length < n && k < 500; k++) if (sexOfId(`${prefix}${k}`, sp) === sex) out.push(`${prefix}${k}`);
    return out;
};
const [F1, F2] = idsOf('f', 2);
const [M1, M2] = idsOf('m', 2);
// Dva tvorové na větvích 1 a 2 (sloty 0 a 1)
const couple = (a, b, extraA = {}, extraB = {}) => make({ [a]: adult({ pe: 0, peAt: 10, ...extraA }), [b]: adult({ pe: 1, peAt: 11, ...extraB }) });
const settle = (state, day) => Nest.settle(state, day, NOW).state;
const eggsOf = (state) => Object.keys(state.c).filter(id => state.c[id].rd);

test('pohlaví: pevné podle tvora, asi napůl, vejce žádné, slepice samička a hýl sameček', () => {
    const counts = { m: 0, f: 0 };
    for (let k = 0; k < 400; k++) counts[sexOfId(`t${k}`)]++;
    assert.ok(counts.m > 160 && counts.f > 160, JSON.stringify(counts));
    assert.equal(sexOfId('t1'), sexOfId('t1'), 'stejný tvor má vždy stejné pohlaví');
    assert.equal(Nest.sexOf(make({ e: { ...young(), hatched: '', gn: 0, grown: [] } }), 'e'), '');
    assert.equal(sexOfId('slep', 'slepice'), 'f');
    assert.equal(sexOfId('hylek', 'hyl'), 'm');
    assert.equal(Nest.sexSign('m'), '♂');
    assert.equal(Nest.sexSign('f'), '♀');
    // Sériové číslo (c.no) cestuje s tvorem: po změně id při daru zůstane pohlaví stejné
    const s = settle(make({ [M1]: adult() }), DAY);
    const moved = make({ jine: s.c[M1] });
    assert.equal(Nest.sexOf(moved, 'jine'), 'm');
});

test('pár: dospělí stejného druhu na větvích 1 a 2 s Poutem aspoň 3; jinak ne', () => {
    const s = settle(couple(F1, M1), DAY);
    assert.deepEqual(Nest.pairs(s, DAY).map(p => [p.a, p.b, p.same]), [[F1, M1, false]]);
    assert.equal(Nest.pairOf(s, F1, DAY), M1);
    assert.deepEqual(s.c[F1].pr, { i: M1, d: DAY });
    assert.deepEqual(s.c[M1].pr, { i: F1, d: DAY });
    // Větve 2 a 3 nejsou dvojice (sousedí jen 1+2, 3+4, 5+6)
    const apart = settle(make({ [F1]: adult({ pe: 1, peAt: 10 }), [M1]: adult({ pe: 2, peAt: 11 }) }), DAY);
    assert.equal(Nest.pairs(apart, DAY).length, 0);
    assert.equal(apart.c[F1].pr, undefined);
    // Jiný druh
    assert.equal(Nest.pairs(settle(couple(F1, M1, {}, { sp: 'sycek' }), DAY), DAY).length, 0);
    // Super vzácní tvorové pár netvoří
    assert.equal(Nest.pairSp('dracek'), false);
    assert.equal(Nest.pairSp('kalous'), true);
    assert.equal(Nest.pairSp('lednacek'), true);
    assert.equal(Nest.pairs(settle(couple(F1, M1, { sp: 'dracek', col: 'puvodni' }, { sp: 'dracek', col: 'puvodni' }), DAY), DAY).length, 0);
    // Málo Pouta: tvor bez pírek navíc (Pouto se počítá ze schopností)
    const low = couple(F1, M1, { pk: {} });
    const p = Nest.traitsOf(low, low.c[F1], F1, DAY).p;
    assert.equal(Nest.pairs(settle(low, DAY), DAY).length, p >= Nest.PAIR_POUTO ? 1 : 0);
    const why = Nest.pairInfo(settle(couple(F1, M1, { pk: {} }), DAY), F1, DAY);
    if (p < Nest.PAIR_POUTO) assert.match(why.why, /Pouto 3/);
    // Pár se rozpadne, když jeden odletí z větve (jiná větev, domů)
    const s2 = settle({ ...s, c: { ...s.c, [M1]: { ...s.c[M1], pe: 4, peAt: 20 } } }, after(1));
    assert.equal(s2.c[F1].pr, undefined);
});

// Oddíl 105: les bez vybraných větví (pe -1), dva pustici na větvích 1 a 2, pár až za nimi na větvích 3 a 4
const row = (extra = {}) => make({ x1: adult({ sp: 'pustik', at: 1 }), x2: adult({ sp: 'kos', at: 2 }), [F1]: adult({ at: 3, ...extra }), [M1]: adult({ at: 4, ...extra }) });

test('pár bez vybraných větví se nerozpadne, když z lesa odejde někdo před ním', () => {
    const s = settle(row(), DAY);
    assert.deepEqual([s.c[F1].pr, s.c[F1].pe, s.c[M1].pe], [{ i: M1, d: DAY }, 2, 3]);
    assert.deepEqual([s.c.x1.pe, s.c.x2.pe], [-1, -1], 'ostatním se větev nezapisuje');
    const gone = { domu: Nest.bringHome(s, 'x1', after(3), NOW + 5), divocina: Nest.release(s, 'x1', after(3), NOW + 5) };
    for (const [how, r] of Object.entries(gone)) {
        assert.equal(r.ok, true, how);
        const next = settle(r.state, after(3));
        assert.deepEqual(next.c[F1].pr, { i: M1, d: DAY }, `${how}: den vzniku páru zůstal`);
        assert.equal(Nest.forestSlots(next)[2], F1, how);
        assert.equal(Nest.forestSlots(next)[0], 'x2', `${how}: ostatní si sednou na první volnou jako dřív`);
    }
    // Ustálený stav se dalším otevřením nemění
    assert.deepEqual(settle(s, DAY).c, s.c);
});

test('pár a větev: sloučení se starým stavem z účtu v obou směrech, pozdější výběr hráče platí', () => {
    const old = row({ peAt: 50 });
    const s = settle(old, DAY);
    for (const m of [Nest.merge(s, old, DAY, NOW), Nest.merge(old, s, DAY, NOW)]) {
        assert.deepEqual([m.c[F1].pe, m.c[M1].pe], [2, 3]);
        const next = settle(Nest.release(m, 'x1', after(2), NOW + 5).state, after(2));
        assert.deepEqual(next.c[F1].pr, { i: M1, d: DAY });
    }
    // Dvě zařízení vidí pár na jiných větvích (na druhém už někdo odešel): po sloučení v obou směrech stejně a pohromadě
    const other = settle(Nest.release(old, 'x1', DAY, NOW).state, DAY);
    const both = [Nest.merge(s, other, DAY, NOW), Nest.merge(other, s, DAY, NOW)].map(m => settle(m, DAY));
    assert.deepEqual(both.map(m => [m.c[F1].pe, m.c[M1].pe, Nest.pairOf(m, F1, DAY)]), [[2, 3, M1], [2, 3, M1]]);
    // Hráč pak jednoho přesadí: platí jeho volba a pár zanikne jako dřív
    const moved = settle(Nest.merge(Nest.movePerch(s, M1, 5, NOW + 9).state, s, DAY, NOW), DAY);
    assert.deepEqual([moved.c[M1].pe, moved.c[M1].pr], [5, undefined]);
    // Vybraná větev zůstane beze změny (i čas výběru)
    const chosen = settle(couple(F1, M1), DAY);
    assert.deepEqual([chosen.c[F1].pe, chosen.c[F1].peAt, chosen.c[M1].pe, chosen.c[M1].peAt], [0, 10, 1, 11]);
});

test('stejnopohlavní pár: jen s pevnou šancí pro dvojici, mezi všemi páry asi 5 %', () => {
    let same = 0;
    let all = 0;
    for (let k = 0; k < 3000; k++) {
        const a = `a${k}`;
        const b = `b${k}`;
        const s = make({ [a]: adult({ pe: 0, peAt: 10 }), [b]: adult({ pe: 1, peAt: 11 }) });
        const list = Nest.pairs(s, DAY);
        if (!list.length) continue;
        all++;
        if (list[0].same) same++;
    }
    const share = same / all;
    assert.ok(share > 0.03 && share < 0.075, `podíl ${share}`);
    // Pevné pro dvojici: stejný výsledek i při jiném pořadí
    const ff = make({ [F1]: adult({ pe: 0, peAt: 10 }), [F2]: adult({ pe: 1, peAt: 11 }) });
    const swapped = make({ [F1]: adult({ pe: 1, peAt: 11 }), [F2]: adult({ pe: 0, peAt: 10 }) });
    assert.equal(Nest.pairs(ff, DAY).length, Nest.pairs(swapped, DAY).length);
});

test('vejce od páru: po námluvách 5 až 9 dní, ve skladu, druh rodičů, rodokmen, nejvýš jednou za 90 dní', () => {
    let s = settle(couple(F1, M1, { name: 'Máma', col: 'puvodni' }, { name: 'Táta' }), DAY);
    s = settle(s, after(4));
    assert.equal(eggsOf(s).length, 0, 'během námluv ještě ne');
    let day = after(4);
    while (!eggsOf(s).length && day < after(12)) { day = Nest.addDays(day, 1); s = settle(s, day); }
    assert.equal(eggsOf(s).length, 1);
    assert.ok(day >= after(5) && day <= after(9), day);
    const id = eggsOf(s)[0];
    const egg = s.c[id];
    assert.match(id, /^r-[a-z0-9]+$/);
    assert.equal(egg.w, 'sklad');
    assert.equal(egg.sp, 'kalous');
    assert.equal(egg.hatched, '');
    assert.equal(egg.rd.z, 'par');
    assert.equal(egg.rd.d, day);
    assert.equal(egg.rd.h, Nest.seedMark(s));
    assert.deepEqual(egg.rd.p.map(p => [p.i, p.n, p.s, p.x]), [[F1, 'Máma', 'kalous', 'f'], [M1, 'Táta', 'kalous', 'm']]);
    assert.equal(s.c[F1].vj, day);
    assert.equal(s.c[M1].vj, undefined, 'počítá se u samičky');
    assert.ok(JSON.stringify(egg.rd).length < 300, 'rodokmen je malý');
    // Druhé ustálení týž den ani další dny nic nepřidá, až po 90 dnech další vejce
    s = settle(s, day);
    s = settle(s, Nest.addDays(day, 60));
    assert.equal(eggsOf(s).length, 1);
    // Vejce z páru ve skladu nevychladne (Nest.STORE_DAYS)
    assert.ok(s.c[id], 'po 60 dnech ve skladu pořád je');
    s = settle(s, Nest.addDays(day, 89));
    assert.equal(eggsOf(s).length, 1);
    s = settle(s, Nest.addDays(day, 90));
    assert.equal(eggsOf(s).length, 2);
    assert.equal(s.c[F1].vj, Nest.addDays(day, 90));
    // Vylíhne se druh rodičů
    const h = Nest.hatch({ ...s, c: { ...s.c, [id]: { ...s.c[id], w: 'nest', st: '', gn: 7 } } }, Nest.addDays(day, 90), 'Mládě', NOW);
    assert.equal(h.ok, true);
    assert.equal(h.state.c[id].sp, 'kalous');
    assert.equal(h.state.c[id].rd.z, 'par');
});

test('vejce od páru: plný sklad vajec (STORE_MAX) vejce odloží, po uvolnění místa přijde totéž vejce', () => {
    let s = settle(couple(F1, M1), DAY);
    const egg = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: DAY, hatched: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', st: DAY, at: 6, end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
    const fill = (state) => {
        const out = JSON.parse(JSON.stringify(state));
        for (let k = 0; k < Nest.STORE_MAX; k++) out.c[`plne${k}`] = { ...egg };
        return Nest.parse(out);
    };
    const free = settle(s, after(12));
    const [expected] = eggsOf(free);
    assert.ok(expected, 'bez plného skladu vejce přijde');
    s = settle(fill(s), after(12));
    assert.equal(eggsOf(s).length, 0, 'plný sklad');
    assert.equal(s.c[F1].vj, undefined, 'vejce se nepočítá');
    const info = Nest.pairInfo(s, F1, after(12));
    assert.equal(info.full, true);
    for (let k = 0; k < Nest.STORE_MAX; k++) delete s.c[`plne${k}`];
    s = settle(s, after(14));
    assert.deepEqual(eggsOf(s), [expected], 'totéž vejce');
    assert.equal(Nest.pairInfo(s, F1, after(14)).full, false);
});

test('vejce od páru: dvě zařízení snesou totéž vejce (pevné id), sloučení nic nezdvojí', () => {
    const start = settle(couple(F1, M1), DAY);
    const a = settle(start, after(12));
    const b = settle({ ...start, me: 'djine' }, after(11));
    assert.equal(eggsOf(a).length, 1);
    assert.deepEqual(eggsOf(a), eggsOf(b));
    const m = Nest.merge(a, b);
    assert.equal(eggsOf(m).length, 1);
    assert.equal(m.c[F1].vj, after(12));
    const again = settle(m, after(12));
    assert.equal(eggsOf(again).length, 1);
});

test('adopce: stejnopohlavní pár adoptuje vejce jednou za 90 dní na pár', () => {
    // Najít dvojici samiček, které pár opravdu tvoří
    let pair = null;
    const fs = idsOf('f', 60, 'q');
    for (let i = 0; i < fs.length && !pair; i++) for (let j = i + 1; j < fs.length && !pair; j++) {
        if (Nest.pairs(make({ [fs[i]]: adult({ pe: 0, peAt: 10 }), [fs[j]]: adult({ pe: 1, peAt: 11 }) }), DAY).length) pair = [fs[i], fs[j]];
    }
    assert.ok(pair, 'aspoň jedna stejnopohlavní dvojice z mnoha');
    const [a, b] = pair;
    let s = settle(make({ [a]: adult({ pe: 0, peAt: 10 }), [b]: adult({ pe: 1, peAt: 11 }) }), DAY);
    assert.equal(Nest.pairs(s, DAY)[0].same, true);
    s = settle(s, after(10));
    const ids = eggsOf(s);
    assert.equal(ids.length, 1);
    assert.match(ids[0], /^a-[a-z0-9]+$/);
    assert.equal(s.c[ids[0]].rd.z, 'adopce');
    assert.equal(s.c[ids[0]].sp, 'kalous');
    assert.deepEqual(s.c[ids[0]].rd.p.map(p => p.i), [a, b].sort());
    assert.equal(s.c[a].vj, after(10));
    assert.equal(s.c[b].vj, after(10));
    assert.equal(Nest.originOf(s, ids[0]).text, 'Adoptované vejce');
    s = settle(s, after(99));
    assert.equal(eggsOf(s).length, 1);
    s = settle(s, after(100));
    assert.equal(eggsOf(s).length, 2);
    // Adoptované mládě barvu nedědí (běžné losování)
    assert.equal(Nest.parColor('semeno', ids[0], { sp: 'kalous', rd: s.c[ids[0]].rd }), '');
});

test('barva mláděte: asi 90 % po rodičích, třpytivá jen zřídka, jinak běžné losování', () => {
    const rd = (c1, c2) => ({ z: 'par', d: DAY, h: 'x', p: [{ i: 'a', n: '', s: 'pustik', c: c1, x: 'f' }, { i: 'b', n: '', s: 'pustik', c: c2, x: 'm' }] });
    let inherit = 0;
    let shiny = 0;
    const n = 4000;
    for (let k = 0; k < n; k++) {
        if (Nest.parColor('semeno', `m${k}`, { sp: 'pustik', rd: rd('seda', 'seda') }) === 'seda') inherit++;
        if (Nest.parColor('semeno', `m${k}`, { sp: 'pustik', rd: rd('mesicni', 'mesicni') }) === 'mesicni') shiny++;
    }
    assert.ok(inherit / n > 0.86 && inherit / n < 0.94, `dědičnost ${inherit / n}`);
    assert.ok(shiny / n > 0.18 && shiny / n < 0.27, `třpytivá ${shiny / n}`);
    // Dva různí rodiče: zhruba napůl
    let first = 0;
    for (let k = 0; k < n; k++) if (Nest.parColor('semeno', `m${k}`, { sp: 'pustik', rd: rd('seda', 'rezava') }) === 'seda') first++;
    assert.ok(first / n > 0.4 && first / n < 0.5, `po samičce ${first / n}`);
    // Barva, kterou druh nemá, se nedědí
    assert.equal(Nest.parColor('semeno', 'm1', { sp: 'kalous', rd: rd('seda', 'seda') }), '');
    // rollColor ji použije
    const c = { sp: 'pustik', rd: rd('rezava', 'rezava'), eg: { s: 'ovalne-hladke', c: 'kremova' }, hatched: DAY };
    const hits = Array.from({ length: 200 }, (_, k) => Nest.rollColor('semeno', `x${k}`, c)).filter(col => col === 'rezava').length;
    assert.ok(hits > 160, `rollColor ${hits}`);
});

test('uložená pole: parse je zachová a nesmysly zahodí, sloučení bere partnera, poslední vejce a rodokmen', () => {
    const rd = { z: 'par', d: DAY, h: 'abc123', p: [{ i: 'mama', n: 'Máma!!', s: 'kalous', c: 'puvodni', x: 'f' }, { i: 'BAD ID', s: 'kalous' }, { i: 'x', s: 'kalous' }], v: 1, cizi: 5 };
    const s = make({ k: adult({ pr: { i: 'druhy', d: DAY }, vj: ago(3), rd }) });
    assert.deepEqual(s.c.k.pr, { i: 'druhy', d: DAY });
    assert.equal(s.c.k.vj, ago(3));
    assert.deepEqual(s.c.k.rd, { z: 'par', d: DAY, h: 'abc123', p: [{ i: 'mama', n: 'Máma', s: 'kalous', c: 'puvodni', x: 'f' }], v: 1 });
    const bad = make({ k: adult({ pr: { i: 'x' }, vj: 'zitra', rd: { z: 'kradez', d: DAY } }) });
    assert.equal(bad.c.k.pr, undefined);
    assert.equal(bad.c.k.vj, undefined);
    assert.equal(bad.c.k.rd, undefined);
    // Sloučení: stejný partner = dřívější den, poslední vejce na maximum, ohlášení z kteréhokoli zařízení
    const x = make({ k: adult({ at: 5, pr: { i: 'p', d: ago(2) }, vj: ago(30), rd: { ...rd, v: 0 } }) });
    const y = make({ k: adult({ at: 6, pr: { i: 'p', d: ago(5) }, vj: ago(10), rd }) });
    const m = Nest.merge(x, y);
    assert.deepEqual(m.c.k.pr, { i: 'p', d: ago(5) });
    assert.equal(m.c.k.vj, ago(10));
    assert.equal(m.c.k.rd.v, 1);
});

test('dar: vejce z páru má rodokmen v obsahu daru, malý, a přijetí ho zachová', () => {
    let s = settle(couple(F1, M1, { name: 'Máma' }, { name: 'Táta' }), DAY);
    s = settle(s, after(12));
    const id = eggsOf(s)[0];
    const gift = Nest.prepareGift(s, id, after(12));
    assert.equal(gift.ok, true, gift.reason);
    assert.ok(gift.payload.c.rd, 'rodokmen jde s vejcem');
    assert.ok(JSON.stringify(gift.payload).length < 16384, 'pod limitem obsahu na serveru');
    const got = Nest.giftCreature(gift.payload);
    assert.deepEqual(got.rd.p.map(p => p.n), ['Máma', 'Táta']);
    // U jiného hráče (jiné semínko) se rodokmen jen čte: návštěvy ani novinka nejsou
    const other = make({ [id]: { ...got, w: 'nest', st: '' } }, { seed: 'jineseed' });
    assert.notEqual(Nest.seedMark(other), got.rd.h);
    assert.deepEqual(Nest.pairNews(other), []);
    for (let k = 0; k < 20; k++) assert.equal(Nest.visitOf(other, id, after(k)), null);
    // Rodiče by prozradili, kdo se vylíhne (přání hráče 23. 12. 2026): u vejce od jiného hráče se ukážou až po vylíhnutí
    const sealed = Nest.pedigree(other, id, DAY);
    assert.deepEqual([sealed.secret, sealed.parents], [true, []]);
    assert.equal(Nest.knownEgg(other, other.c[id]), false);
    assert.equal(Nest.knownEgg(s, s.c[id]), true, 'vlastní vejce od páru druh zná');
    const born = make({ [id]: { ...got, w: 'nest', st: '', hatched: DAY } }, { seed: 'jineseed' });
    const ped = Nest.pedigree(born, id, DAY);
    assert.equal(ped.secret, false);
    assert.deepEqual(ped.parents.map(p => [p.name, p.live]), [['Máma', false], ['Táta', false]]);
});

test('původ: z rodokmenu, nebo podle id vejce a příznaků', () => {
    const egg = (extra = {}) => ({ ...young(), hatched: '', grown: [], w: 'sklad', st: DAY, ...extra });
    const s = make({
        'e-prvni': egg(), 'kal-n': egg(), 't-2026-12-01-2': egg(), 't-abc': egg(), 'g-abc': egg(), 's-30-abc': egg(), 'd-100-abc': egg(), 'h-abc': egg(),
        'p-2026-abc': egg(), 'u-abc': egg(), 'dev-abc': egg(), bal: egg({ bal: 1 }), dar: egg({ dr: DAY, od: 'Mudrlant' }), dar2: egg({ dr: DAY, od: 'Kamarád' }), stary: egg()
    });
    const text = (id) => Nest.originOf(s, id).text;
    assert.equal(text('e-prvni'), 'První vejce od Mudrlanta');
    assert.equal(text('kal-n'), 'Náhradní vejce od Mudrlanta');
    assert.equal(text('t-2026-12-01-2'), 'Z Tržnice');
    assert.equal(text('t-abc'), 'Odměna z turnaje');
    assert.equal(text('g-abc'), 'Vzácné vejce za hru');
    assert.equal(text('s-30-abc'), 'Za sérii v Kvízu dne');
    assert.equal(text('d-100-abc'), 'Za sérii v Dnešních otázkách');
    assert.equal(text('h-abc'), 'Z truhly');
    assert.equal(text('p-2026-abc'), 'Za Půlnoční výzvu');
    assert.equal(text('u-abc'), 'Šťastné vejce z Kvízu dne');
    assert.equal(text('dev-abc'), 'Z vývojářských nástrojů');
    assert.equal(text('bal'), 'Z balíčku karet');
    assert.equal(text('dar'), 'Dárek od Mudrlanta');
    assert.equal(text('dar2'), 'Od jiného hráče: Kamarád');
    assert.equal(text('stary'), 'Původ se nezapsal');
});

test('rodokmen: rodiče živě ze hry, mláďata rodičů, stav páru a důvod, proč pár není', () => {
    let s = settle(couple(F1, M1, { name: 'Máma' }, { name: 'Táta' }), DAY);
    s = settle(s, after(12));
    const id = eggsOf(s)[0];
    const ped = Nest.pedigree(s, id, after(12));
    assert.equal(ped.origin.text, 'Z páru v Sovím lese');
    assert.deepEqual(ped.parents.map(p => [p.id, p.name, p.sex, p.live, p.where]), [[F1, 'Máma', 'f', true, 'v Sovím lese'], [M1, 'Táta', 'm', true, 'v Sovím lese']]);
    assert.deepEqual(Nest.pedigree(s, F1, after(12)).kids, [id]);
    assert.deepEqual(Nest.pedigree(s, M1, after(12)).kids, [id]);
    const info = Nest.pairInfo(s, F1, after(12));
    assert.equal(info.can, true);
    assert.equal(info.partner, M1);
    assert.equal(info.due, Nest.addDays(s.c[F1].vj, Nest.EGG_EVERY));
    // Bez souseda a mladý tvor
    const lone = settle(make({ [F1]: adult({ pe: 0, peAt: 10 }), y: young() }), DAY);
    assert.equal(Nest.pairInfo(lone, F1, DAY).why, 'Místo hned vedle je volné.');
    assert.equal(Nest.pairInfo(lone, 'y', DAY).why, 'Pár si najde až v dospělosti.');
    assert.equal(Nest.pairInfo(settle(make({ d: adult({ sp: 'dracek', pe: 0, peAt: 1 }) }), DAY), 'd', DAY).why, 'Super vzácní tvorové pár netvoří.');
    // Novinka o vejci se ohlásí jednou
    assert.deepEqual(Nest.pairNews(s), [id]);
    const seen = Nest.seeNews(s, id);
    assert.equal(seen.ok, true);
    assert.deepEqual(Nest.pairNews(seen.state), []);
});

test('návštěva rodiče: asi jednou za 3 dny, jen doma, pozdrav jednou denně, někdy dárek', () => {
    let s = settle(couple(F1, M1, { name: 'Máma' }, { name: 'Táta' }), DAY);
    s = settle(s, after(12));
    const id = eggsOf(s)[0];
    assert.equal(Nest.visitOf(s, id, after(12)), null, 've skladu ne');
    s = { ...s, c: { ...s.c, [id]: { ...s.c[id], w: 'nest', st: '' } } };
    let visits = 0;
    let gifts = 0;
    for (let k = 0; k < 600; k++) {
        const v = Nest.visitOf(s, id, Nest.addDays(DAY, k));
        if (!v) continue;
        visits++;
        if (v.gift) gifts++;
        assert.ok([F1, M1].includes(v.parent));
    }
    assert.ok(visits / 600 > 0.24 && visits / 600 < 0.36, `návštěvy ${visits / 600}`);
    assert.ok(gifts / visits > 0.25 && gifts / visits < 0.45, `dárky ${gifts / visits}`);
    // Pozdrav: jednou, dárek pod pevným klíčem
    let day = after(12);
    while (!Nest.visitOf(s, id, day)) day = Nest.addDays(day, 1);
    const g = Nest.greetVisit(s, id, day);
    assert.equal(g.ok, true);
    assert.ok(g.state.g[`navsteva|${id}|${day}`]);
    assert.equal(Nest.visitOf(g.state, id, day), null);
    assert.equal(Nest.greetVisit(g.state, id, day).ok, false);
    // Odlet bez pozdravu: hotovo, bez dárku
    const left = Nest.greetVisit(s, id, day, true);
    assert.deepEqual(left.state.g[`navsteva|${id}|${day}`], { d: day });
    // Při hlídání ne; rodič od jiného hráče ne
    const sit = { ...s, sits: { [ago(1)]: { to: after(400) } } };
    assert.equal(Nest.visitOf(Nest.parse(sit), id, day), null);
    const gone = { ...s, c: { ...s.c, [F1]: { ...s.c[F1], w: 'memory', end: 'gift' }, [M1]: { ...s.c[M1], w: 'memory', end: 'sold' } } };
    assert.equal(Nest.visitOf(gone, id, day), null);
    // Rodič vypuštěný do divočiny přiletět může
    const wild = { ...s, c: { ...s.c, [F1]: { ...s.c[F1], w: 'memory', end: 'wild' }, [M1]: { ...s.c[M1], w: 'memory', end: 'wild' } } };
    assert.ok(Nest.visitOf(wild, id, day));
});

test('vývojář: partner na vedlejší větev, vejce hned, návštěva teď', () => {
    const s = settle(make({ [F1]: adult({ pe: 2, peAt: 10, name: 'Sólo' }) }), DAY);
    const p = Nest.devPair(s, F1, DAY, NOW);
    assert.equal(p.ok, true, p.reason);
    const partner = Nest.pairOf(p.state, F1, DAY);
    assert.ok(partner);
    assert.equal(Nest.sexOf(p.state, partner), 'm');
    const same = Nest.devPair(s, F1, DAY, NOW, true);
    assert.equal(same.ok, true, same.reason);
    const sp = Nest.pairOf(same.state, F1, DAY);
    assert.equal(Nest.sexOf(same.state, sp), 'f');
    const e = Nest.devPairEgg(p.state, F1, DAY, NOW);
    assert.equal(e.ok, true, e.reason);
    const ids = eggsOf(e.state);
    assert.equal(ids.length, 1);
    assert.equal(Nest.devPairEgg(s, F1, DAY, NOW).ok, false, 'bez partnera ne');
    const home = { ...e.state, c: { ...e.state.c, [ids[0]]: { ...e.state.c[ids[0]], w: 'nest', st: '' } } };
    const v = Nest.devVisit(home, ids[0], DAY, NOW);
    assert.equal(v.ok, true, v.reason);
    const visit = Nest.visitOf(v.state, ids[0], DAY);
    assert.ok(visit);
    assert.equal(visit.gift, true);
    assert.equal(Nest.devVisit(e.state, ids[0], DAY, NOW).ok, false, 've skladu ne');
});
