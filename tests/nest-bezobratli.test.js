// Hnízdo, oddíl 97 (docs/sovicka/97-bezobratli-vzacni.md): devět bezobratlých je od 24. 12. 2026 (BUG_FROM) vzácných místo super
// vzácných. Nic, co hráč má, se nesmí ztratit ani zhoršit: starší vejce, tvorové, karty i neotevřené balíčky zůstanou super vzácné,
// nové kusy jsou vzácné s přírodním vejcem, všemi barvami a párováním v lese. Šance skupin se nemění.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');

const BUGS = ['beruska', 'vazka', 'svetluska', 'tarantule', 'rohac', 'snek', 'rumenice', 'tesarik', 'golias'];
const OLD_EGG = { beruska: 'jantarove', vazka: 'vazci', svetluska: 'svetelkujici', tarantule: 'kokon', rohac: 'dubove', snek: 'sneci', rumenice: 'rumenicove', tesarik: 'bukove', golias: 'goliasovo' };
const FROM = Nest.BUG_FROM;
const NOW = 1766600000000;
const DAY = Nest.addDays(FROM, 20);
const before = (n) => Nest.addDays(FROM, -n);
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, at: 3 };
const PLAIN = { s: 'ovalne-krystalove', c: 'modra' };
const make = (c = {}, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'brouci', start: before(100), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: before(50), f: 500 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dbug', play: { d: '', n: 0 }, ...extra
});
const adult = (sp, extra = {}) => ({ ...base, eg: { ...PLAIN }, sp, got: Nest.addDays(FROM, 1), hatched: Nest.addDays(FROM, 2), gn: 70, adult: Nest.addDays(FROM, 12), col: 'puvodni', w: 'forest', ...extra });
// Tvor z doby před přesunem: ze svého super vejce, nebo překvapení z obyčejného vejce
const veteran = (sp, extra = {}) => adult(sp, { eg: { s: OLD_EGG[sp], c: 'kremova' }, got: before(40), hatched: before(33), adult: before(20), ...extra });
const surprise = (sp) => adult(sp, { got: before(40), hatched: before(33), adult: before(20) });

test('devět bezobratlých je vzácných: vlastní příznak, fáze a texty tvora, ne sovy', () => {
    assert.equal(FROM, '2026-12-24');
    assert.deepEqual(Nest.SPECIES_IDS.filter(Nest.isBugSp).sort(), [...BUGS].sort());
    for (const sp of BUGS) {
        const info = Nest.SPECIES[sp];
        assert.equal(info.tier, 'vzacne', sp);
        assert.ok(!Nest.isSuperSp(sp) && !Nest.isBirdSp(sp) && !Nest.isReptileSp(sp) && Nest.isCreatureSp(sp), sp);
        assert.deepEqual(Nest.phaseNames(sp).slice(0, 5), Nest.CREATURE_PHASES.slice(0, 5), sp);
        assert.notEqual(Nest.homeOf(sp), 'nest', `${sp} má dál svůj domov`);
        assert.ok(Nest.REAL_EGGS[sp], `${sp}: přírodní vejce`);
        for (const col of ['puvodni', 'mesicni']) assert.ok(Nest.formFact(sp, col).length > 30, `${sp}|${col}`);
    }
    // Anax imperator je česky šídlo královské, krátké jméno zůstalo
    assert.deepEqual([Nest.SPECIES.vazka.name, Nest.SPECIES.vazka.short], ['Šídlo královské', 'Vážka']);
});

test('barvy: pohádkové i Měsíční jako ostatní vzácní, beruška má dál Zlatotečku a Vitrážovou', () => {
    const vzacny = Nest.colorsFor('ara');
    assert.ok(vzacny.includes('mesicni'));
    for (const sp of BUGS) assert.deepEqual(Nest.colorsFor(sp).filter(id => Nest.COLORS[id].tier !== 'vzor'), vzacny, sp);
    assert.deepEqual(Nest.colorsFor('beruska').filter(id => Nest.COLORS[id].tier === 'vzor'), ['zlatotecka', 'vitrazova']);
    for (const sp of BUGS.filter(sp => sp !== 'beruska')) assert.ok(!Nest.colorsFor(sp).some(id => Nest.COLORS[id].tier === 'vzor'), sp);
    const seen = new Set(Array.from({ length: 6000 }, (_, i) => Nest.rollColor('semeno', `b${i}`, adult('beruska', { col: '' }))));
    for (const col of ['zlatotecka', 'vitrazova', 'mesicni']) assert.ok(seen.has(col), `${col} jde vylosovat i u nové berušky`);
});

test('starší vejce už nikde nepadá, vzácné losy bezobratlé berou a šance skupin jsou stejné', () => {
    const old = Object.values(OLD_EGG);
    assert.deepEqual(Object.keys(Nest.EGG_SHAPES).filter(id => Nest.EGG_SHAPES[id].old).sort(), [...old].sort());
    assert.equal(Nest.LIVE_SUPER.length, Nest.SUPER_SHAPES.length - 9);
    const picks = new Set();
    for (let i = 0; i < 4000; i++) picks.add(Nest.superPick(make(), 'hrac', `k${i}`));
    for (const id of old) assert.ok(!picks.has(id), id);
    assert.equal(picks.size, Nest.LIVE_SUPER.filter(id => !Nest.EGG_SHAPES[id].season).length);
    for (const legend of [false, true]) assert.ok(!Nest.packPool('super', legend).some(Nest.isBugSp));
    for (const sp of BUGS) assert.ok(Nest.packPool('vzacne').includes(sp), sp);
    // Vzácné vejce: druh se losuje rovnoměrně mezi vzácnými, bezobratlý má podíl jako ostatní
    const n = 12000;
    const rare = Nest.READY_IDS.filter(sp => Nest.SPECIES[sp].tier === 'vzacne');
    const bugs = Array.from({ length: n }, (_, i) => Nest.speciesFor('semeno', `v${i}`, 'vzacne')).filter(Nest.isBugSp).length;
    assert.ok(Math.abs(bugs / n - 9 / rare.length) < 0.02, `${bugs / n} proti ${9 / rare.length}`);
    assert.equal(Nest.LEGEND_CHANCE, 0.06);
});

test('starší vejce hráče zůstane: super vzácné, stejné jméno i cena, bez nátěru, vylíhne svého tvora', () => {
    for (const sp of BUGS) {
        const eg = { s: OLD_EGG[sp], c: 'kremova' };
        const s = make({ e: { ...base, eg, sp, got: before(3), hatched: '', st: before(3), w: 'sklad' } });
        const c = s.c.e;
        assert.deepEqual([c.eg.s, c.sp, c.re], [OLD_EGG[sp], sp, undefined], sp);
        assert.equal(Nest.eggTier(c), 'super', sp);
        assert.equal(Nest.sellPrice(c), 150, sp);
        assert.equal(Nest.eggName(c.eg), Nest.EGG_SHAPES[OLD_EGG[sp]].name, sp);
        assert.equal(Nest.giftSpecial(c), 'super', sp);
        // Vylíhnutí po přesunu: tvor ze super vejce má dál výhody super vzácného
        const hatched = adult(sp, { eg });
        assert.equal(Nest.rankOf(hatched), 'super', sp);
        assert.equal(Nest.sellPrice(hatched), 170, sp);
    }
});

test('tvorové, které už hráč má, si nechají výhody super vzácných, i když se vylíhli překvapením z obyčejného vejce', () => {
    const superRef = adult('albatros', { eg: { s: Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === 'albatros'), c: 'kremova' } });
    for (const sp of BUGS) {
        for (const c of [veteran(sp), surprise(sp)]) {
            assert.equal(Nest.rankOf(c), 'super', sp);
            assert.equal(Nest.cardClass(c), Nest.cardClass(superRef), `${sp}: třída karet`);
            assert.deepEqual(Nest.colorChances(c), Nest.colorChances(superRef), `${sp}: šance na barvy`);
            assert.deepEqual(Nest.colorWeights(c).map(([id]) => id), Nest.colorWeights(superRef).map(([id]) => id), sp);
            assert.equal(Nest.giftSpecial(c), 'super', sp);
        }
        const fresh = adult(sp);
        assert.equal(Nest.rankOf(fresh), 'vzacne', sp);
        assert.equal(Nest.cardClass(fresh), 'sovaVzacna', sp);
        assert.equal(Nest.giftSpecial(fresh), '', sp);
        assert.deepEqual(Nest.colorChances(fresh), Nest.colorChances(adult('ara')), sp);
        // Karta tvora: starší ukáže super vzácného, nový vzácného tvora, žádný není sova
        const s = make({ stary: veteran(sp), novy: fresh });
        assert.deepEqual([Nest.cardData(s, 'stary', DAY).tier, Nest.cardData(s, 'novy', DAY).tier], ['super', 'vzacne'], sp);
        assert.ok(Nest.cardData(s, 'novy', DAY).tvor, `${sp}: karta ví, že to není sova`);
    }
    assert.equal(Nest.rankOf(null), 'bezne');
    assert.equal(Nest.rankOf(adult('albatros')), 'super');
    assert.equal(Nest.rankOf(adult('sycek')), 'bezne');
    assert.ok(!Nest.cardData(make({ a: adult('pustik') }), 'a', DAY).tvor);
});

test('ustálená barva i odemčené vzory staršího tvora se načtením nezmění', () => {
    const s = make({ a: veteran('beruska', { col: 'vitrazova' }), b: veteran('vazka', { col: 'rubinova' }), c: surprise('golias') });
    assert.deepEqual([s.c.a.col, s.c.b.col, s.c.c.col], ['vitrazova', 'rubinova', 'puvodni']);
    const again = Nest.parse(JSON.parse(JSON.stringify(Nest.settle(s, DAY, NOW).state)));
    assert.deepEqual([again.c.a.col, again.c.b.col, again.c.c.col], ['vitrazova', 'rubinova', 'puvodni']);
    const merged = Nest.merge(again, s);
    assert.deepEqual([merged.c.a.col, merged.c.a.eg.s, merged.c.b.eg.s], ['vitrazova', 'jantarove', 'vazci']);
    assert.ok(Nest.album(s).have >= 3);
});

test('neotevřený balíček z doby před přesunem dá dál super vzácné vejce, nový vzácné', () => {
    const cards = ['beruska', 'sycek', 'pustik', 'palena', 'kalous'];
    const s = make({ x: adult('kalous') }, { bal: { 'mistr|zeme': { d: before(5), c: cards }, 'liga|2026-11': { d: Nest.addDays(FROM, 1), c: cards, b: 1 } } });
    assert.deepEqual([s.bal['mistr|zeme'].b, s.bal['liga|2026-11'].b], [undefined, 1], 'značka se uloží');
    assert.equal(Nest.packView(s, 'mistr|zeme').cards[0].tier, 'super');
    assert.equal(Nest.packView(s, 'liga|2026-11').cards[0].tier, 'vzacne');
    const old = Nest.openPack(s, 'mistr|zeme', 0, DAY, NOW);
    assert.ok(old.ok, old.reason);
    assert.deepEqual([old.state.c[old.id].eg.s, old.state.c[old.id].sp], ['jantarove', 'beruska']);
    const fresh = Nest.openPack(old.state, 'liga|2026-11', 0, DAY, NOW + 1);
    assert.ok(fresh.ok, fresh.reason);
    const egg = fresh.state.c[fresh.id];
    assert.deepEqual([egg.sp, Nest.eggTier(egg), egg.re.s, egg.re.t], ['beruska', 'vzacne', 'beruska', 'vzacne']);
    // Karty obou balíčků ve Sbírce karet: starší zůstane super vzácná
    assert.equal(Nest.sbCardData(fresh.state, 'mistr|zeme#0').tier, 'super');
    assert.equal(Nest.sbCardData(fresh.state, 'liga|2026-11#0').tier, 'vzacne');
    // Značku dostane jen balíček s bezobratlým; sloučení zařízení ji neztratí
    let seen = 0;
    for (let i = 0; i < 80; i++) {
        const key = `mistr|t${i}`;
        const p = Nest.packReward(make({ x: adult('kalous') }), { today: DAY, kind: 'mistr', id: `t${i}`, seed: `h${i}` }).state.bal[key];
        const bug = p.c.some(Nest.isBugSp);
        assert.equal(p.b, bug ? 1 : undefined, key);
        seen += bug;
    }
    assert.ok(seen > 5, `balíčky s bezobratlým: ${seen}`);
    const stripped = JSON.parse(JSON.stringify(s));
    delete stripped.bal['liga|2026-11'].b;
    for (const [a, b] of [[s, stripped], [stripped, s]]) assert.equal(Nest.merge(a, b).bal['liga|2026-11'].b, 1);
});

test('nové vejce s bezobratlým: přírodní podoba druhu a nátěr jako u ostatních vzácných, druh se neprozradí', () => {
    for (const sp of BUGS) {
        const s = make({ e: { ...base, eg: { ...PLAIN }, sp, got: FROM, hatched: '', st: FROM, w: 'sklad' } });
        delete s.c.e.re;
        Nest.realAttach(s, 'e', s.c.e);
        assert.deepEqual([s.c.e.re.s, s.c.e.re.t], [sp, 'vzacne'], sp);
        assert.equal(Nest.eggTier(s.c.e), 'vzacne', sp);
        const natural = Nest.realPick(s, 'e', -1).state;
        const view = Nest.creatureView(natural, 'e', DAY);
        for (const word of [Nest.SPECIES[sp].name, Nest.SPECIES[sp].short]) assert.ok(!`${view.name} ${Nest.realFact(natural.c.e)}`.toLowerCase().includes(word.toLowerCase()), `${sp}: ${word}`);
    }
});

test('Atlas vajec: přírodní vejce má každý, starší super vejce jen ten, kdo ho má nebo měl', () => {
    const ids = (s) => Nest.eggAtlas(s).parts[2].list.map(x => x.id);
    const none = Nest.eggAtlas(make());
    assert.equal(none.parts[1].list.filter(x => Nest.isBugSp(x.id)).length, 9);
    assert.ok(!ids(make()).some(id => Nest.EGG_SHAPES[id].old), 'nový hráč starší vejce v atlasu nemá');
    // Kdo ho vylíhl, má odkryté obojí; nový bezobratlý starší vejce neodkryje
    const s = make({ a: veteran('snek'), b: adult('golias') });
    const atlas = Nest.eggAtlas(s);
    assert.ok(atlas.parts[2].list.find(x => x.id === 'sneci').got);
    assert.ok(!ids(s).includes('goliasovo'));
    for (const sp of ['snek', 'golias']) assert.ok(atlas.parts[1].list.find(x => x.id === sp).got, sp);
});

test('dva bezobratlí stejného druhu jsou v Sovím lese pár a mají vzácné vejce svého druhu', () => {
    const sexed = (sex) => Array.from({ length: 200 }, (_, k) => `r${k}`).find(id => Nest.sexOf(make({ [id]: adult('rohac') }), id) === sex);
    const [f, m] = [sexed('f'), sexed('m')];
    const s = Nest.settle(make({ [f]: adult('rohac', { pe: 0, peAt: 10, pk: { p: 5 } }), [m]: adult('rohac', { pe: 1, peAt: 11, pk: { p: 5 } }) }), DAY, NOW).state;
    assert.equal(Nest.pairOf(s, f, DAY), m);
    const later = Nest.settle(s, Nest.addDays(DAY, 60), NOW + 1).state;
    const egg = Object.values(later.c).find(c => c.rd);
    assert.ok(egg, 'vejce od páru');
    assert.deepEqual([egg.sp, Nest.eggTier(egg)], ['rohac', 'vzacne']);
});

test('nápisy: karta nového bezobratlého je „Vzácný tvor“, ne sova', () => {
    const s = Nest.settle(make({ novy: adult('golias'), stary: veteran('golias'), pul: adult('pustovka'), snezna: adult('snezna') }), DAY, NOW).state;
    assert.equal(Nest.cardView(s, 'novy', DAY).className, 'Vzácný tvor');
    assert.equal(Nest.cardView(s, 'stary', DAY).className, Cards.CLASSES[Nest.cardClass(s.c.stary)].name);
    assert.equal(Nest.cardView(s, 'snezna', DAY).className, Cards.CLASSES.sovaVzacna.name);
    assert.deepEqual([Nest.rankMark('golias'), Nest.rankMark('noh'), Nest.rankMark('sycek')], [['bezob'], ['legend'], []]);
});
