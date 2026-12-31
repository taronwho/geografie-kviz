// Hnízdo, oddíl 82 (docs/sovicka/82-realisticka-vejce.md): realistická vejce. Nové běžné a vzácné vejce (od REAL_FROM) dostane re:
// vypadá jako skutečné vejce druhu, který se z něj vylíhne, hráč ho při převzetí nechá přírodní nebo nabarví (3 návrhy), později
// přemaluje za peříčka (umytí zdarma). Šance na vzácné, super vzácné a legendární tvory zůstávají přesně stejné (kukaččí vejce),
// druh se před vylíhnutím nikde nenapíše a vejce, která hráči už mají, zůstanou, jak jsou.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');

const DAY = '2026-12-23';
const OLD = '2026-12-20';
const NOW = 1766500000000;
const ago = (n) => Nest.addDays(DAY, -n);
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const egg = (extra = {}) => ({ ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: DAY, hatched: '', st: DAY, w: 'sklad', at: 3, ...extra });
const player = (seed, c = {}, f = 500, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed, start: ago(100), offer: { n: 0, next: '' }, c,
    x: {}, g: { 'test|start': { d: ago(2), f } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: `d${seed}`, play: { d: '', n: 0 }, ...extra
});
// Vejce s re přes stejnou cestu jako při vzniku (addCreature → realAttach)
const realEgg = (seed, id, extra = {}) => {
    const s = player(seed, { [id]: egg(extra) });
    delete s.c[id].re;
    Nest.realAttach(s, id, s.c[id]);
    return s;
};
// Krémový hladký nátěr na krémovém vejci se v návrzích zdarma vynechá (Nater.KREM)
const creamOnCream = (c) => c.eg.c === 'kremova' && Nest.Nater.patternOf(c.eg.s) === 'hladke' && Nest.Nater.isCream(c.re.s);
const feathers = (s) => Nest.balance(s).feathers;
const weight = (c, id) => (Nest.colorWeights(c).find(([col]) => col === id) || [id, 0])[1];

test('re dostane nové běžné i vzácné vejce od REAL_FROM, starší vejce, super vzácná a vejce s vlastním druhem ne', () => {
    assert.ok(DAY >= Nest.REAL_FROM && OLD < Nest.REAL_FROM);
    assert.equal(Nest.REAL_IDS.length, 102);
    const common = realEgg('a', 'e1').c.e1;
    assert.ok(common.re, 'běžné vejce');
    assert.equal(common.re.t, 'bezne');
    assert.deepEqual({ n: common.re.n, k: common.re.k, p: common.re.p, v: common.re.v }, { n: 0, k: 0, p: 0, v: 0 }, 'nové vejce je přírodní a čeká na okno převzetí');
    assert.equal(Nest.SPECIES[common.re.s].tier, 'bezne');
    const rare = realEgg('a', 'e2', { eg: { s: 'ovalne-krystalove', c: 'modra' } }).c.e2;
    assert.equal(rare.re.t, 'vzacne');
    assert.equal(Nest.SPECIES[rare.re.s].tier, 'vzacne');
    assert.equal(realEgg('a', 'e3', { got: OLD }).c.e3.re, undefined, 'vejce z doby před zapojením');
    assert.equal(realEgg('a', 'e4', { eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek' }).c.e4.re, undefined, 'super vzácné vejce');
    // Vejce s vlastním druhem ve tvaru (super vzácné, bezobratlí s kokony) ani druh bez přírodního obrázku re nedostanou
    for (const s of Object.keys(Nest.EGG_SHAPES).filter(id => Nest.EGG_SHAPES[id].sp)) assert.equal(realEgg('a', 'e5', { eg: { s, c: 'kremova' } }).c.e5.re, undefined, s);
    for (const sp of Nest.READY_IDS.filter(id => !Nest.REAL_EGGS[id])) assert.equal(realEgg('a', 'e6', { sp }).c.e6.re, undefined, `${sp}: bez přírodního obrázku vejce jako dřív`);
    // Vejce z páru a z balíčku: druh vzhledu = jejich druh
    const pair = realEgg('a', 'e7', { sp: 'kakadu', eg: { s: 'ovalne-kropenate', c: 'zlata' } }).c.e7;
    assert.deepEqual([pair.re.s, pair.re.t], ['kakadu', 'vzacne']);
    // Vylíhnuté nic
    assert.equal(realEgg('a', 'e8', { hatched: DAY, sp: 'sycek' }).c.e8.re, undefined);
});

test('vznik vejce ve hře: Tržnice a první vejce od Mudrlanta dostanou re, Tržnice nátěr z nabídky jako první návrh', () => {
    const s = player('trznice', {}, 1000);
    const offers = Nest.marketEggs(s, DAY);
    for (const offer of offers) {
        const r = Nest.buyEgg(s, DAY, offer.id, NOW);
        assert.equal(r.ok, true, r.reason);
        const c = r.state.c[offer.id];
        assert.ok(c.re, offer.id);
        assert.equal(c.re.t, offer.tier, 'vzácnost vejce jako v nabídce');
        assert.deepEqual(c.eg, offer.eg, 'nátěr z nabídky zůstává v eg');
        assert.deepEqual(Nest.eggLook(offer.look), Nest.eggLook(c), 'Tržnice ukazuje přesně to vejce, které si hráč odnese');
        assert.ok(Nest.eggLook(offer.look).r, 'skutečné vejce druhu, ne obecné barevné');
        const first = Nest.realOffers(r.state, offer.id)[0];
        assert.deepEqual({ s: first.s, c: first.c }, offer.eg, 'první návrh = to, co hráč viděl');
        assert.deepEqual(Nest.realPending(r.state), [offer.id], 'okno převzetí čeká');
    }
    const first = Nest.acceptOffer(Nest.emptyState('dprvni'), DAY, NOW);
    assert.equal(first.ok, true);
    assert.ok(first.state.c['e-prvni'].re);
    const before = Nest.acceptOffer(Nest.emptyState('dprvni'), OLD, NOW);
    assert.equal(before.state.c['e-prvni'].re, undefined, 'před REAL_FROM jako dřív');
});

test('druh podle vzhledu je základní los a líhnutí dá přesně totéž co dřív (kukaččí vejce místo překvapení)', () => {
    const s = player('shoda');
    const seed = s.seed;
    for (const t of ['bezne', 'vzacne']) {
        for (let i = 0; i < 3000; i++) {
            const id = `x${i}`;
            const sp = Nest.realBase(seed, id, t);
            const c = { eg: { s: t === 'bezne' ? 'ovalne-hladke' : 'ovalne-kropenate', c: 'kremova' }, sp: '', re: { s: sp, t, n: 0, k: 0, p: 0, v: 1 } };
            const old = Nest.speciesFor(seed, id, t);
            const born = Nest.hatchSpecies(s, id, c);
            if (!Nest.REAL_EGGS[sp]) continue;
            assert.equal(born.sp, old, `${t} ${id}: stejný tvor jako bez realistických vajec`);
            assert.equal(born.cuckoo, Nest.SPECIES[old].tier !== t, `${t} ${id}: kukaččí vejce právě při překvapení`);
            if (!born.cuckoo) assert.equal(born.sp, sp, 'bez překvapení se vylíhne druh podle vzhledu');
        }
    }
});

test('četnost kukaččích vajec na 200 000 vejcích odpovídá SURPRISE_SUPER a SURPRISE_RARE', () => {
    const s = player('cetnost');
    const n = 100000;
    const count = (t) => {
        const out = { super: 0, vzacne: 0 };
        for (let i = 0; i < n; i++) {
            const id = `c${i}`;
            const sp = Nest.realBase(s.seed, id, t);
            const born = Nest.hatchSpecies(s, id, { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', re: { s: sp, t, n: 0, k: 0, p: 0, v: 1 } });
            if (born.cuckoo) out[Nest.SPECIES[born.sp].tier === 'vzacne' ? 'vzacne' : 'super'] += 1;
        }
        return out;
    };
    const common = count('bezne');
    const rare = count('vzacne');
    const near = (got, p, label) => {
        const sd = Math.sqrt(n * p * (1 - p));
        assert.ok(Math.abs(got - n * p) < 5 * sd, `${label}: ${got} místo asi ${Math.round(n * p)}`);
    };
    near(common.super, Nest.SURPRISE_SUPER.bezne, 'běžné → super');
    near(common.vzacne, Nest.SURPRISE_RARE, 'běžné → vzácné');
    near(rare.super, Nest.SURPRISE_SUPER.vzacne, 'vzácné → super');
    assert.equal(rare.vzacne, 0, 'ze vzácného se vzácný druh jako kukaččí nepočítá');
});

test('návrhy nátěru: deterministické, tři různé, vzácnější asi v pětině kol', () => {
    // Ozdobná vejce oddílu 63
    const ORNATE = ['ovalne-krystalove', 'ovalne-mrazive', 'ovalne-perlove', 'ovalne-krajkove', 'ovalne-vitrazove', 'kulate-hvezdne', 'ovalne-pavi', 'velke-mandalove', 'ovalne-girlandove', 'ovalne-vejirove', 'protahle-plamenove', 'kulate-mesicni'];
    let rarer = 0;
    const N = 1500;
    for (let i = 0; i < N; i++) {
        const tier = i % 2 ? 'vzacne' : 'bezne';
        const s = realEgg(`n${i}`, 'e', { eg: { s: tier === 'bezne' ? 'kulate-hladke' : 'ovalne-pruhovane', c: 'zelena' } });
        const list = Nest.realOffers(s, 'e');
        assert.equal(list.length, 3);
        assert.equal(new Set(list.map(x => `${Nest.Nater.patternOf(x.s)}~${x.c}`)).size, 3, 'tři různé na pohled (tvar drží druh, liší se vzor nebo barva)');
        assert.deepEqual(Nest.realOffers(s, 'e'), list, 'stejné na všech zařízeních');
        if (!creamOnCream(s.c.e)) assert.deepEqual({ s: list[0].s, c: list[0].c }, s.c.e.eg, 'první návrh v kole 0 je nátěr vejce');
        for (const x of list) {
            assert.ok(Nest.EGG_SHAPES[x.s] && Nest.EGG_COLORS[x.c], `${x.s}~${x.c}`);
            assert.notEqual(Nest.EGG_SHAPES[x.s].tier, 'super');
            assert.ok(!Nest.EGG_SHAPES[x.s].vzor, 'vzory ze sbírky se zdarma nenabízejí');
            assert.equal(x.rare, tier === 'bezne' ? Nest.EGG_SHAPES[x.s].tier === 'vzacne' : ORNATE.includes(x.s), `${x.s}: hvězdička u vzácnějšího`);
        }
        if (list.some(x => x.rare)) rarer += 1;
    }
    assert.ok(rarer > N * 0.12 && rarer < N * 0.3, `vzácnější návrh v ${rarer} z ${N} kol`);
});

test('krémový hladký nátěr se na krémovém vejci zdarma nenabízí (není poznat), v placeném přemalování zůstává', () => {
    const { KREM } = Nest.Nater;
    for (const sp of ['pav', 'pustovka', 'mandarinka']) assert.ok(KREM.includes(sp), sp);
    assert.ok(KREM.every(sp => Nest.REAL_IDS.includes(sp)) && KREM.length < Nest.REAL_IDS.length / 2);
    let seen = 0;
    for (const sp of Nest.REAL_IDS) for (let i = 0; i < 60; i++) {
        const t = Nest.SPECIES[sp].tier;
        const s = realEgg(`krem${i}`, 'e', { eg: { s: 'ovalne-hladke', c: 'kremova' } });
        s.c.e.re = { s: sp, t, n: 0, k: i % 3, p: 0, v: 0 };
        const list = Nest.realOffers(s, 'e');
        assert.equal(list.length, 3, sp);
        const cream = list.filter(x => Nest.Nater.patternOf(x.s) === 'hladke' && x.c === 'kremova').length;
        if (KREM.includes(sp)) assert.equal(cream, 0, sp);
        else seen += cream;
    }
    assert.ok(seen > 0, 'u bílých a barevných vajec krémový nátěr v nabídce zůstává');
    // Vzhled, který hráč viděl předem (Tržnice, dárek, balíček), je první návrh vždycky, i krémový u krémového druhu; jinde ne podruhé
    for (const [id, extra] of [[`t-${DAY}-2`, {}], ['dar', { od: 'Kamarád' }], ['bal', { bal: 1 }]]) for (const sp of KREM) {
        const g = player('videl', { [id]: egg({ ...extra, eg: { s: 'velke-hladke', c: 'kremova' } }) });
        g.c[id].re = { s: sp, t: Nest.SPECIES[sp].tier, n: 0, k: 0, p: 0, v: 0 };
        const list = Nest.realOffers(g, id);
        assert.deepEqual([list[0].s, list[0].c, list.length], ['velke-hladke', 'kremova', 3], `${id} ${sp}`);
        assert.equal(list.filter(x => Nest.Nater.patternOf(x.s) === 'hladke' && x.c === 'kremova').length, 1, `${id} ${sp}`);
        assert.equal(Nest.realPick(g, id, 0).state.c[id].eg.c, 'kremova');
        // Další kola návrhů (po placeném přemalování) už krémový nátěr nemají
        g.c[id].re.k = 1;
        assert.ok(!Nest.realOffers(g, id).some(x => Nest.Nater.patternOf(x.s) === 'hladke' && x.c === 'kremova'), `${id} ${sp}`);
    }
    // Vejce za hru nebo z truhly se před převzetím ukazuje přírodní, takže tam krémový návrh není
    const won = player('videl', { 'g-1': egg({ eg: { s: 'velke-hladke', c: 'kremova' } }) });
    won.c['g-1'].re = { s: 'mandarinka', t: 'vzacne', n: 0, k: 0, p: 0, v: 0 };
    assert.ok(!Nest.realOffers(won, 'g-1').some(x => Nest.Nater.patternOf(x.s) === 'hladke' && x.c === 'kremova'));
    // Placené přemalování: krémová jde u mandarinky pořád vybrat
    const s = player('krem', { e: egg({ eg: { s: 'ovalne-hladke', c: 'modra' } }) }, 1000);
    s.c.e.re = { s: 'mandarinka', t: 'vzacne', n: 1, k: 0, p: 0, v: 1 };
    const r = Nest.realRepaint(s, 'e', { s: 'ovalne-hladke', c: 'kremova' });
    assert.equal(r.ok, true, r.reason);
    assert.deepEqual([r.state.c.e.eg.c, Nest.isNatural(r.state.c.e)], ['kremova', false]);
});

test('převzetí: přírodní nebo návrh zdarma, zavření okna = přírodní, po přemalování už zdarma ne', () => {
    const s = realEgg('prevzeti', 'e');
    const offers = Nest.realOffers(s, 'e');
    const nat = Nest.realPick(s, 'e', -1);
    assert.equal(nat.ok, true);
    assert.deepEqual([nat.state.c.e.re.n, nat.state.c.e.re.v], [0, 1]);
    assert.equal(Nest.isNatural(nat.state.c.e), true);
    assert.deepEqual(Nest.realPending(nat.state), []);
    const paint = Nest.realPick(s, 'e', 2);
    assert.equal(paint.ok, true);
    assert.deepEqual(paint.state.c.e.eg, { s: offers[2].s, c: offers[2].c });
    assert.deepEqual([paint.state.c.e.re.n, paint.state.c.e.re.v, paint.state.c.e.re.k, paint.state.c.e.re.p], [1, 1, 0, 0]);
    assert.equal(feathers(paint.state), feathers(s), 'volba při převzetí je zdarma');
    // Okno se zapíše jako viděné hned při ukázání: zavření bez volby = přírodní a okno se už neukáže
    const seen = Nest.realSeen(s, 'e');
    assert.deepEqual([seen.state.c.e.re.n, seen.state.c.e.re.v], [0, 1]);
    assert.deepEqual(Nest.realPending(seen.state), []);
    assert.equal(Nest.realSeen(seen.state, 'e').same, true);
    // Po placeném přemalování už volba zdarma nejde
    const paid = Nest.realRepaint(nat.state, 'e', { s: 'ovalne-hladke', c: 'seda' });
    assert.equal(paid.ok, true, paid.reason);
    assert.equal(Nest.realPick(paid.state, 'e', 0).ok, false, 'zdarma jen při převzetí');
    assert.equal(Nest.realPick(s, 'e', 7).ok, false);
    // Vzhled: přírodní má r (obrázek vejce-prirodni-<druh>), nátěr eg
    assert.equal(Nest.eggLook(nat.state.c.e).r, s.c.e.re.s);
    assert.match(Nest.lookArt(Nest.eggLook(nat.state.c.e)), /\/vejce-prirodni-[a-z]+\.webp$/);
    assert.match(Nest.shellArt(Nest.eggLook(nat.state.c.e), 'vicko'), /\/skorapka-prirodni-[a-z]+-vicko\.webp$/);
    // Nabarvené vejce je pořád vejce svého druhu: o = obrys druhu, stejný obrázek i skořápky, změní se jen barva a vzor
    const look = Nest.eggLook(paint.state.c.e);
    assert.deepEqual(look, { ...paint.state.c.e.eg, o: s.c.e.re.s });
    assert.equal(Nest.lookArt(look), Nest.lookArt(Nest.eggLook(nat.state.c.e)));
    assert.equal(Nest.shellArt(look, 'vicko'), Nest.shellArt(Nest.eggLook(nat.state.c.e), 'vicko'));
});

// Hráč se všemi vzory sbírky (oddíl 195)
const withPatterns = (state) => { for (const id of Nest.Vzory.PATTERN_IDS) if (Nest.Vzory.PATTERNS[id].from !== 'zaklad') state.g[Nest.Vzory.keyOf(id)] = { d: ago(1), f: 0, i: {} }; return state; };
test('přemalování za peříčka: barva 20 a 40, vzor ze sbírky a umytí zdarma, k + 1 a poloviční vliv', () => {
    for (const [tier, shape] of [['bezne', 'ovalne-hladke'], ['vzacne', 'ovalne-kropenate']]) {
        const s0 = withPatterns(Nest.realPick(realEgg(`p${tier}`, 'e', { eg: { s: shape, c: 'kremova' } }), 'e', -1).state);
        const color = Nest.REPAINT_PRICE[tier];
        assert.equal(color, tier === 'bezne' ? 20 : 40);
        // Z přírodního na nátěr se stejným tvarem: jen barva
        const a = Nest.realRepaint(s0, 'e', { s: shape, c: 'modra' });
        assert.equal(a.ok, true, a.reason);
        assert.equal(a.price, color);
        assert.equal(feathers(a.state), feathers(s0) - color);
        assert.deepEqual([a.state.c.e.re.n, a.state.c.e.re.k, a.state.c.e.re.p], [1, 1, 1]);
        // Jiná barva i vzor
        const other = tier === 'bezne' ? 'ovalne-pruhovane' : 'kulate-mesicni';
        const b = Nest.realRepaint(a.state, 'e', { s: other, c: 'zlata' });
        assert.equal(b.price, color);
        // Jen vzor
        const c = Nest.realRepaint(b.state, 'e', { s: shape, c: 'zlata' });
        assert.equal(c.price, 0);
        assert.equal(c.state.c.e.re.k, 3);
        // Stejný vzhled nejde, umytí zdarma
        assert.equal(Nest.realRepaint(c.state, 'e', { s: shape, c: 'zlata' }).ok, false);
        const w = Nest.realRepaint(c.state, 'e', { n: 0 });
        assert.equal(w.ok, true, w.reason);
        assert.equal(w.price, 0);
        assert.equal(feathers(w.state), feathers(c.state));
        assert.deepEqual([w.state.c.e.re.n, w.state.c.e.re.p], [0, 1]);
        assert.equal(Nest.realRepaint(w.state, 'e', { n: 0 }).ok, false, 'už je přírodní');
    }
    // Vzor, který hráč nemá, nejde; bez peříček nic; vylíhnuté nic
    const s = Nest.realPick(realEgg('pv', 'e'), 'e', -1).state;
    assert.equal(Nest.realRepaint(s, 'e', { s: 'kulate-mesicni', c: 'modra' }).ok, false);
    assert.equal(Nest.realRepaint(withPatterns(s), 'e', { s: 'kulate-mesicni', c: 'modra' }).ok, true, 'vlastní vzor jde i na běžné vejce');
    const poor = Nest.realPick(realEgg('chudy', 'e'), 'e', -1).state;
    poor.dev.dchudy = { f: Nest.balance(poor).feathers - 5, b: {}, u: {} };
    assert.match(Nest.realRepaint(poor, 'e', { s: 'ovalne-hladke', c: 'modra' }).reason, /peříček/);
    const hatched = player('vylihle', { e: { ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kos', got: ago(9), hatched: ago(3), w: 'nest', at: 1, re: { s: 'kos', t: 'bezne', n: 0, k: 0, p: 0, v: 1 } } });
    assert.equal(Nest.realRepaint(hatched, 'e', { s: 'ovalne-hladke', c: 'modra' }).ok, false, 'vylíhnuté vejce už nejde přemalovat');
});

// Přání uživatele 22. 12. 2026: „zůstane tvar a opravdu se jen přebarví?“ Tvar nátěru se proto nenabízí ani neplatí, jen vzor
test('přemalování: v nabídce je každý vzor jednou, stejný vzor na jiném tvaru je beze změny a zdarma, uložený tvar zůstane platný', () => {
    const { patternOf } = Nest.Nater;
    const shapes = Nest.repaintShapes();
    assert.equal(new Set(shapes.map(patternOf)).size, shapes.length, 'žádný vzor dvakrát');
    assert.deepEqual(shapes.filter(s => !Nest.EGG_SHAPES[s] || Nest.EGG_SHAPES[s].sp), []);
    // Nabídka vzorů je celá: každý vzor, který ve hře je
    const all = new Set(Object.keys(Nest.EGG_SHAPES).filter(s => !Nest.EGG_SHAPES[s].sp).map(patternOf));
    assert.deepEqual(new Set(Nest.repaintShapes().map(patternOf)), all);
    const start = Nest.realPick(realEgg('vzor', 'e', { eg: { s: 'kulate-kropenate', c: 'kremova' } }), 'e', -1).state;
    const color = Nest.REPAINT_PRICE.vzacne;
    // Umyté vejce s kropenatým nátěrem v záloze: stejný vzor na jiném tvaru = jen barva, uložený tvar se nemění
    const a = Nest.realRepaint(start, 'e', { s: 'ovalne-kropenate', c: 'modra' });
    assert.equal(a.price, color);
    assert.deepEqual(a.state.c.e.eg, { s: 'kulate-kropenate', c: 'modra' });
    // Stejný vzor i barva: na pohled totéž vejce, nic se neplatí
    const same = Nest.realRepaint(a.state, 'e', { s: 'velke-kropenate', c: 'modra' });
    assert.equal(same.ok, false);
    assert.equal(Nest.repaintPrice(a.state.c.e, { s: 'velke-kropenate', c: 'modra' }).price, 0);
    // Jiný vzor: zdarma, uloží se platné ID z EGG_SHAPES
    const b = Nest.realRepaint(a.state, 'e', { s: 'ovalne-pruhovane', c: 'modra' });
    assert.equal(b.price, 0);
    assert.equal(b.state.c.e.eg.s, 'ovalne-pruhovane');
    assert.ok(Nest.EGG_SHAPES[b.state.c.e.eg.s]);
    assert.equal(feathers(b.state), feathers(start) - color);
});

test('barva tvora: přírodní táhne k Původní, nátěr k barvě nátěru, pozdější změna polovinou síly, sovy beze změny', () => {
    const young = (re, eg = { s: 'ovalne-hladke', c: 'modra' }, sp = 'tukan') => ({ ...base, eg, sp, got: ago(10), hatched: ago(5), w: 'nest', re });
    const lean = (c) => Nest.leanOf(c);
    const natural = young({ s: 'tukan', t: 'vzacne', n: 0, k: 0, p: 0, v: 1 });
    const painted = young({ s: 'tukan', t: 'vzacne', n: 1, k: 0, p: 0, v: 1 });
    const later = young({ s: 'tukan', t: 'vzacne', n: 1, k: 1, p: 1, v: 1 });
    const old = young(undefined);
    delete old.re;
    // Bez re: modré vejce táhne k půlnoční silou EGG_PULL (jako dřív); přírodní k Původní stejnou silou
    assert.equal(weight(old, 'pulnocni') - weight(old, 'mechova'), 4);
    assert.equal(lean(natural), 'puvodni');
    assert.equal(weight(natural, 'pulnocni'), weight(natural, 'mechova'), 'přírodní modré vejce k půlnoční netáhne');
    assert.deepEqual(Nest.colorWeights(painted), Nest.colorWeights(old), 'nátěr při převzetí jako dřív');
    assert.equal(weight(later, 'pulnocni') - weight(later, 'mechova'), Nest.EGG_PULL_LATE);
    assert.equal(Nest.EGG_PULL_LATE, 2);
    // Sova bez pohádkových barev: vejce nic nemění
    const owl = young({ s: 'pustik', t: 'bezne', n: 0, k: 0, p: 0, v: 1 }, { s: 'ovalne-hladke', c: 'modra' }, 'pustik');
    const owlOld = { ...owl };
    delete owlOld.re;
    assert.deepEqual(Nest.colorWeights(owl), Nest.colorWeights(owlOld));
});

test('vzácnost vejce z re: nátěr se vzorem nezmění třídu na Burze ani kartu vejce', () => {
    const s = Nest.realPick(realEgg('trida', 'e'), 'e', -1).state;
    const painted = Nest.realRepaint(s, 'e', { s: 'ovalne-pruhovane', c: 'zlata' }).state;
    const c = painted.c.e;
    assert.equal(Nest.EGG_SHAPES[c.eg.s].tier, 'vzacne', 'vzor ze vzácných vajec');
    assert.equal(Nest.eggTier(c), 'bezne');
    assert.equal(Nest.marketClass(c), 'bezne', 'Burza: třída podle re, ne podle tvaru');
    assert.equal(Nest.creatureView(painted, 'e', DAY).egg.tier, 'bezne');
    assert.equal(Nest.eggName(c), 'Zlatavé běžné vejce');
    assert.equal(Nest.eggName(s.c.e), 'Přírodní běžné vejce');
});

test('dar a Burza: vejce přijde s nátěrem odesílatele a bez okna převzetí; staré vejce bez re zůstane bez re', () => {
    const from = Nest.realPick(realEgg('alice', 'e'), 'e', 1).state;
    const offer = Nest.prepareGift(from, 'e', DAY);
    assert.equal(offer.ok, true, offer.reason);
    assert.deepEqual(offer.payload.c.re, from.c.e.re, 're jde s vejcem');
    const to = player('bobik');
    const got = Nest.giftIn(to, { id: '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c11', key: offer.key, creature: offer.creature, from: 'Alice', payload: offer.payload }, DAY, NOW);
    assert.equal(got.ok, true, got.reason);
    const c = got.state.c[got.id];
    assert.deepEqual(c.eg, from.c.e.eg);
    assert.deepEqual({ ...c.re }, { ...from.c.e.re, v: 1 });
    assert.deepEqual(Nest.realPending(got.state), []);
    // Natural vejce zůstane přírodní i u příjemce, okno převzetí se neukáže ani u vejce, které odesílatel ještě nepřevzal
    const raw = realEgg('carol', 'e');
    const offer2 = Nest.prepareGift(raw, 'e', DAY);
    const got2 = Nest.giftIn(player('dave'), { id: '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c12', key: offer2.key, creature: offer2.creature, from: 'Carol', payload: offer2.payload }, DAY, NOW);
    assert.equal(Nest.isNatural(got2.state.c[got2.id]), true);
    assert.deepEqual(Nest.realPending(got2.state), []);
    // Staré vejce
    const oldFrom = player('erin', { e: egg({ got: OLD, st: OLD }) });
    const offer3 = Nest.prepareGift(oldFrom, 'e', DAY);
    const got3 = Nest.giftIn(player('fred'), { id: '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c13', key: offer3.key, creature: offer3.creature, from: 'Erin', payload: offer3.payload }, DAY, NOW);
    assert.equal(got3.state.c[got3.id].re, undefined);
});

test('úklid a spojení zařízení: neplatné re se zahodí, vyhraje vyšší kolo i s nátěrem', () => {
    const ok = { s: 'kos', t: 'bezne', n: 1, k: 2, p: 1, v: 1 };
    const parsed = (re, extra = {}) => player('uklid', { e: egg({ re, ...extra }) }).c.e.re;
    assert.deepEqual(parsed(ok), ok);
    assert.equal(parsed({ ...ok, s: 'dracek' }), undefined, 'super druh');
    assert.equal(parsed({ ...ok, s: 'zirafa' }), undefined, 'neznámý druh');
    assert.equal(parsed({ ...ok, t: 'vzacne' }), undefined, 'vzácnost nesedí k druhu');
    assert.equal(parsed(ok, { eg: { s: 'supinate', c: 'kremova' } }), undefined, 'super vejce re nemá');
    assert.deepEqual(parsed({ ...ok, n: 7, k: -1, p: 'x', v: 2 }), { s: 'kos', t: 'bezne', n: 0, k: 0, p: 0, v: 0 });
    // Spojení: druhé zařízení vejce přemalovalo (k 1), první ho jen převzalo
    const a = player('spoj', { e: egg({ re: { s: 'kos', t: 'bezne', n: 0, k: 0, p: 0, v: 1 }, at: 5 }) });
    const b = player('spoj', { e: egg({ eg: { s: 'kulate-hladke', c: 'ruzova' }, re: { s: 'kos', t: 'bezne', n: 1, k: 1, p: 1, v: 1 }, at: 4 }) });
    for (const m of [Nest.merge(a, b, DAY, NOW), Nest.merge(b, a, DAY, NOW)]) {
        assert.deepEqual(m.c.e.re, b.c.e.re);
        assert.deepEqual(m.c.e.eg, { s: 'kulate-hladke', c: 'ruzova' });
    }
    // Zařízení se starší verzí (vejce bez re) re neztratí
    const old = player('spoj', { e: egg({ at: 9 }) });
    assert.deepEqual(Nest.merge(old, b, DAY, NOW).c.e.re, b.c.e.re);
});

test('vejce, která hráči už mají, zůstanou, jak jsou', () => {
    const s = player('stare', { e: egg({ got: OLD, st: OLD, eg: { s: 'ovalne-kropenate', c: 'modra' } }) });
    const settled = Nest.settle(s, DAY, NOW).state || Nest.settle(s, DAY, NOW);
    const c = (settled.c || s.c).e;
    assert.equal(c.re, undefined);
    assert.deepEqual(Nest.eggLook(c), c.eg);
    assert.equal(Nest.eggTier(c), 'vzacne');
    assert.equal(Nest.eggName(c), 'Modré vzácné vejce');
    assert.deepEqual(Nest.realPending(s), []);
    assert.equal(Nest.hatchSpecies(s, 'e', c).sp, Nest.speciesFor(s.seed, 'e', 'vzacne'));
});

test('texty: druh se před vylíhnutím nikde nenapíše, každou zajímavost sdílí aspoň dva druhy, nic nekončí třemi tečkami', () => {
    const groups = {};
    for (const sp of Nest.REAL_IDS) {
        const e = Nest.REAL_EGGS[sp];
        assert.ok(Nest.REAL_GROUPS[e.g], `${sp}: skupina ${e.g}`);
        assert.ok(Nest.REAL_SIZE[e.z], `${sp}: velikost ${e.z}`);
        assert.ok(e.d && e.n && e.t, `${sp}: rozměr, snůška a popis`);
        // Doba líhnutí sklípkana a tesaříka je neověřená (docs/obrazky/106), v atlasu řádek chybí
        assert.equal(Boolean(e.i), !['tarantule', 'tesarik'].includes(sp), `${sp}: doba sezení`);
        (groups[e.g] = groups[e.g] || []).push(sp);
    }
    for (const [g, list] of Object.entries(groups)) assert.ok(list.length >= 2, `${g}: jen ${list.join(', ')}`);
    const words = Nest.SPECIES_IDS.flatMap(sp => [Nest.SPECIES[sp].name, Nest.SPECIES[sp].short, Nest.SPECIES[sp].say].filter(Boolean)).map(w => w.toLowerCase());
    const before = [...Object.values(Nest.REAL_GROUPS), Nest.REAL_TEXTS.natural, Nest.REAL_TEXTS.paint];
    for (const sp of Nest.REAL_IDS) {
        const s = Nest.realPick(realEgg('text', 'e', { sp }), 'e', -1).state;
        before.push(Nest.eggName(s.c.e), Nest.realFact(s.c.e), Nest.creatureView(s, 'e', DAY).name);
    }
    for (const text of before) {
        const low = text.toLowerCase();
        for (const w of words) assert.ok(!new RegExp(`(^|[^a-záčďéěíňóřšťúůýž])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-záčďéěíňóřšťúůýž]|$)`).test(low), `„${text}“ prozradí ${w}`);
    }
    for (const text of [...before, Nest.REAL_TEXTS.cuckoo, ...Nest.REAL_IDS.flatMap(sp => Object.values(Nest.REAL_EGGS[sp]))]) assert.doesNotMatch(String(text), /…|\.\.\./);
});

test('atlas vajec: vejce druhu se odkryje až po vylíhnutí', () => {
    const s = player('atlas', { a: { ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kos', got: ago(9), hatched: ago(3), w: 'nest', at: 1 } });
    const atlas = Nest.realAtlas(s);
    assert.equal(atlas.total, 102);
    assert.equal(atlas.have, 1);
    assert.equal(atlas.list.find(x => x.sp === 'kos').got, ago(3));
    assert.equal(atlas.list.filter(x => x.got).length, 1);
    assert.deepEqual(atlas.list.slice(0, 17).map(x => x.tier), Array(17).fill('bezne'), 'nejdřív běžné');
});

// Ovladač oken (nest-realvejce-ui.js) bez prohlížeče: okna se vykreslí do řetězce přes náhradní ctx. Druh se v textech ani
// v aria-label nesmí objevit (jen v cestě obrázku přírodního vejce, ta se tu nahrazuje značkou), okno se zapíše jako viděné hned.
const Ui = require('../nest-realvejce-ui.js');
const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const mockUi = (get, set) => {
    const shown = [];
    const ui = Ui.create({
        BTN: 'btn', BTN_SOFT: 'btn-soft', deps: { renderIcons() {}, showToast() {}, closeDialog() {} }, dialog: (title, html) => { shown.push({ title, html }); return null; },
        eggImg: (eg) => `<i data-egg="${eg.r ? 'prirodni' : esc(`${eg.s}~${eg.c}`)}"></i>`, esc, feather: () => '', here: () => 'nest',
        img: (src) => `<img src="${esc(src)}">`, isHome: () => true, load: get, Nest, plural: (n, a, b, c) => `${n} ${n === 1 ? a : n < 5 ? b : c}`,
        prepareSound() {}, pruvodce: { pending: () => false }, save: set, sound() {}, step() {}, tint() {}, today: () => DAY
    });
    return { ui, shown };
};
const speciesWords = (sp) => [sp, Nest.SPECIES[sp].name, Nest.SPECIES[sp].short].filter(Boolean).map(w => w.toLowerCase());
// Celé slovo (kos ≠ kostičky)
const hasWord = (text, w) => new RegExp(`(?<![\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(text);

// Hlášení hráče 22. 12. 2026: karta vejce skočila do výběru nátěru a okno už nešlo otevřít
test('první nátěr zdarma jde otevřít z profilu, dokud ho hráč nevyužije, a karta vejce čeká na okno převzetí', () => {
    const ProfileUi = fs.readFileSync(path.join(__dirname, '..', 'nest-profile.js'), 'utf8');
    assert.match(ProfileUi, /Nest\.realFree\(c\)[^\n]*id: 'paint'/);
    let s = null;
    for (let i = 0; i < 60 && !(s && s.c.e.re); i++) s = realEgg(`free${i}`, 'e', { eg: { s: 'ovalne-kropenate', c: 'modra' } });
    assert.ok(Nest.realFree(s.c.e), 'nové vejce');
    const closed = Nest.realSeen(s, 'e').state;
    assert.deepEqual(Nest.realPending(closed), [], 'zavřené okno se samo neukáže');
    assert.ok(Nest.realFree(closed.c.e), 'ale první nátěr zdarma zůstává');
    const { ui, shown } = mockUi(() => closed, (x) => { s = x; });
    assert.equal(ui.openTake('e'), true, 'okno jde otevřít i u viděného vejce');
    assert.match(shown[0].html, /data-real-take="e"/);
    const painted = Nest.realPick(closed, 'e', 0).state;
    assert.equal(Nest.realFree(painted.c.e), false, 'po nátěru už jen placené přemalování');
    const sbirka = fs.readFileSync(path.join(__dirname, '..', 'nest-sbirka-ui.js'), 'utf8');
    assert.match(sbirka, /Nest\.extraUnseen\(state\)\.filter\(e => !\(e\.kind === 'e' && unpainted\.has\(e\.id\)\)\)/, 'karta vejce počká, až si hráč vybere nátěr');
});

test('okno převzetí: druh se nikde nenapíše, zapíše se jako viděné, přemalování se vykreslí (atlas: tests/nest-atlas.test.js)', () => {
    assert.equal(Ui.blocked({ pending: 0 }), 'stav');
    assert.equal(Ui.blocked({ pending: 1, guide: true }), 'pruvodce');
    assert.equal(Ui.blocked({ pending: 1, layer: true }), 'okno');
    assert.equal(Ui.blocked({ pending: 2 }), '');
    let seen = 0;
    for (let i = 0; i < 160; i++) {
        let s = realEgg(`ui${i}`, 'e', i % 2 ? {} : { eg: { s: 'ovalne-kropenate', c: 'modra' } });
        if (!s.c.e.re) continue;
        seen++;
        const { ui, shown } = mockUi(() => s, (x) => { s = x; });
        assert.equal(ui.openTake(), true);
        const take = shown[0].html.toLowerCase();
        for (const w of speciesWords(s.c.e.re.s)) assert.ok(!hasWord(take, w), `okno převzetí prozradí druh (${w})`);
        assert.match(take, /data-real-pick="-1"/);
        assert.equal((take.match(/data-real-pick=/g) || []).length, 4, 'přírodní a 3 nátěry');
        assert.equal(s.c.e.re.v, 1, 'viděné hned při ukázání');
        assert.equal(ui.openTake(), false, 'podruhé se neukáže');
        ui.openRepaint('e');
        const paint = shown[1].html.toLowerCase();
        for (const w of speciesWords(s.c.e.re.s)) assert.ok(!hasWord(paint, w), `přemalování prozradí druh (${w})`);
        assert.equal((paint.match(/data-real-color=/g) || []).length, 1 + Object.keys(Nest.EGG_COLORS).length);
        assert.equal((paint.match(/data-real-shape=/g) || []).length, Nest.repaintShapes().filter(x => Nest.patternFree(s, s.c.e, x)).length);
        const words = (html) => html.replace(/<[^>]*?aria-label="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]*>/g, ' ');
        assert.match(words(paint), /kropenaté/);
        assert.doesNotMatch(words(take + paint), /kulat|ovál|protáhl|velké/, 'tvar vejce drží druh, okna ho nenabízejí');
        const patterns = [...paint.matchAll(/data-real-shape="[^"]*"[^>]*aria-label="([^"]*)"|aria-label="([^"]*)"[^>]*data-real-shape=/g)].map(m => m[1] || m[2]);
        assert.equal(new Set(patterns).size, Nest.repaintShapes().filter(x => Nest.patternFree(s, s.c.e, x)).length, 'každý vzor jednou');
        assert.ok(!/…|\.\.\./.test(shown[0].html + shown[1].html));
    }
    assert.ok(seen > 100, `vajec s re: ${seen}`);
});
