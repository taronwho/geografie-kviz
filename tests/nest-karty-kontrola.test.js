// Hnízdo, oddíl 109 (docs/sovicka/109-karty-a-ochrana-serie.md): nálezy z kontroly karet, alba a schopností z 24. 12. 2026. Ke každé chybě
// je tu scénář, který bez opravy padá, a u sloučení dvou zařízení se hlídá, že nezáleží na pořadí stran a že opakované sloučení nic
// nezmění. Ochranu série hlídá tests/ochrana-serie.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Album = require('../nest-album.js');
const { readSource } = require('./source-read.js');

const Cards = Nest.Cards;
const D0 = '2026-12-20';
const at = (n) => Nest.addDays(D0, n);
const ms = (n, hour = 12) => Date.parse(`${at(n)}T${String(hour).padStart(2, '0')}:00:00Z`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const LUX = Cards.stylesIn('luxus');
const KEY = Cards.LUX_ALBUM_KEY;
const plain = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', at: 1000, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const cared = (day) => Object.fromEntries(['hlad', 'cistota', 'nalada', 'odpocinek', 'voda'].map(need => [need, day]));
const young = (extra = {}) => ({ ...plain, done: cared(at(-1)), eg: { s: 'ovalne-hladke', c: 'modra' }, sp: 'sycek', got: at(-20), hatched: at(-13), w: 'nest', skd: at(-13), ...extra });
const adult = (sp, extra = {}) => ({ ...plain, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: at(-90), hatched: at(-83), gn: 70, w: 'forest', adult: at(-13), col: 'puvodni', ...extra });
const egg = (extra = {}) => ({ ...plain, eg: { s: 'ovalne-hladke', c: 'modra' }, sp: '', name: '', nameAt: 0, got: at(-2), hatched: '', w: 'nest', ...extra });
const player = (c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'kartykontrola', start: at(-100), offer: { n: 0, next: '' }, c, x: {},
    g: { 'admin|z': { d: at(-30), f: 900, i: Object.fromEntries(Nest.ITEM_IDS.filter(i => !Nest.ITEMS[i].keep).map(i => [i, 60])) } },
    dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'telefon', play: { d: '', n: 0 }, ...extra
});
const tablet = (state) => Nest.parse({ ...copy(state), me: 'tablet' });
// Sloučení v obou pořadích dá totéž a další sloučení (i s kteroukoli stranou) už nic nezmění
const stable = (a, b, n = 5) => {
    const pick = (s) => ({ c: s.c, lx: s.lx, bal: s.bal, sb: s.sb, ab: s.ab, pt: s.pt, ptd: s.ptd, gd: s.gd, gdd: s.gdd });
    const settled = (x, y) => Nest.settle(Nest.merge(x, y, at(n), ms(n)), at(n), ms(n)).state;
    const m = settled(a, b);
    assert.deepEqual(pick(settled(b, a)), pick(m), 'nezáleží na pořadí stran');
    for (const other of [m, a, b]) for (const pair of [[m, other], [other, m]]) assert.deepEqual(pick(settled(...pair)), pick(m), 'opakované sloučení nic nezmění');
    return m;
};
// Celá péče dne (co je potřeba, s prvním předmětem, který se hodí)
const careDay = (state, n, place = 'nest') => {
    let s = Nest.settle(state, at(n), ms(n)).state;
    const id = Object.keys(s.c).find(key => s.c[key].w === place);
    for (const need of Nest.needsOf(s.c[id])) for (const item of [null, ...Nest.ITEM_IDS.filter(i => Nest.ITEMS[i].need === need)]) {
        const r = Nest.care(s, at(n), need, item, ms(n), place);
        if (r.ok) { s = r.state; break; }
    }
    assert.ok(s.c[id].grown.includes(at(n)) || s.c[id].adult === at(n), `${at(n)}: den se počítá do růstu`);
    return Nest.parse(s);
};
const phases = (c) => Object.keys(c.ke || {}).filter(k => k !== 'e').sort();

// ----- Bod 2: karta fáze -----
test('karta fáze: růst ze dvou zařízení přeskočí hranici fáze a karta se při usazení doplní', () => {
    const base = Nest.settle(player({ a: young({ gn: 12 }) }), at(0), ms(0)).state;
    const phone = careDay(base, 0);
    const other = careDay(tablet(base), 1);
    assert.deepEqual([phases(phone.c.a), phases(other.c.a)], [[], []], 'ani jedno zařízení hranici samo nedosáhlo');
    const m = stable(phone, other, 1);
    assert.equal(Nest.growth(m.c.a), 14);
    assert.equal(Nest.phaseOf(m.c.a), 2);
    assert.deepEqual(phases(m.c.a), ['f1'], 'karta první fáze nechybí');
    assert.equal(m.c.a.ke.f1.d, at(1), 'den, kdy tvor fázi dorostl');
    // Totéž jako na jednom zařízení: stejný los, stejná karta
    const one = careDay(careDay(base, 0), 1);
    assert.deepEqual(m.c.a.ke.f1, one.c.a.ke.f1);
    assert.deepEqual(Nest.extraUnseen(m), [{ id: 'a', kind: 'f1' }], 'karta čeká na odhalení jako každá nová');
});

test('karta fáze: péče na jednom zařízení a vitamíny na druhém, i při dospění', () => {
    const base = Nest.settle(player({ a: young({ gn: 12 }) }), at(0), ms(0)).state;
    const boosted = Nest.boost(tablet(base), at(0), 'vitaminy', ms(0));
    assert.ok(boosted.ok, boosted.reason);
    assert.deepEqual(phases(stable(careDay(base, 0), Nest.parse(boosted.state), 0).c.a), ['f1']);
    // Poslední fáze: tvor sloučením rovnou dospěje
    const teen = Nest.settle(player({ a: young({ hatched: at(-61), got: at(-68), gn: 68, ke: {} }) }), at(0), ms(0)).state;
    const grown = stable(careDay(teen, 0), careDay(tablet(teen), 1), 1);
    assert.equal(Nest.phaseOf(grown.c.a), 5);
    assert.ok(grown.c.a.adult);
    assert.deepEqual(phases(grown.c.a), ['f4'], 'karta dospívajícího nechybí');
});

test('karta fáze: dávno přeskočené karty se doplní potichu a řekne to jedna věta, žádná řada oken', () => {
    // Šest tvorů, kteří hranici fáze přeskočili sloučeným růstem před pár dny (dva i dvě hranice)
    const days = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => at(from + i));
    const nest = (count, last) => player(Object.fromEntries(Array.from({ length: count }, (_, i) => [`t${i}`, young({ w: i ? 'wait' : 'nest', gn: i > 3 ? 13 - 9 : 13, grown: i > 3 ? days(last - 24, last) : days(last, last), hatched: at(-70), skd: at(-70) })])));
    const many = Nest.settle(nest(6, 5), at(9), ms(9));
    const filled = Object.values(many.state.c).flatMap(phases);
    assert.ok(filled.length >= 6, `doplněných karet: ${filled.length}`);
    assert.deepEqual(Nest.extraUnseen(many.state), [], 'žádné okno odhalení');
    assert.deepEqual(many.events.filter(e => e.kind === 'phase-cards'), [{ kind: 'phase-cards', id: 't0', n: filled.length }]);
    assert.equal(Nest.phaseCardsText('Pírko', filled.length), `Doplnily se ti chybějící karty fází (${filled.length}). Najdeš je v Albu sbírky.`);
    // Podruhé už nic
    const again = Nest.settle(many.state, at(9), ms(9));
    assert.deepEqual([again.events.filter(e => e.kind === 'phase-cards'), Object.values(again.state.c).flatMap(phases).length], [[], filled.length]);
    // Jedna stará karta také potichu, jedna čerstvá se odhalí jako každá nová, víc čerstvých najednou zase jen větou
    const old = Nest.settle(nest(1, 5), at(9), ms(9));
    assert.deepEqual([Nest.extraUnseen(old.state), old.events.filter(e => e.kind === 'phase-cards').map(e => e.n)], [[], [1]]);
    assert.equal(Nest.phaseCardsText('Pírko', 1), 'Pírko má doplněnou kartu fáze, která chyběla. Najdeš ji v Albu sbírky.');
    const fresh = Nest.settle(nest(1, 8), at(9), ms(9));
    assert.deepEqual([Nest.extraUnseen(fresh.state), fresh.events.filter(e => e.kind === 'phase-cards')], [[{ id: 't0', kind: 'f1' }], []]);
    const both = Nest.settle(nest(3, 8), at(9), ms(9));
    assert.deepEqual([Nest.extraUnseen(both.state), both.events.filter(e => e.kind === 'phase-cards').map(e => e.n)], [[], [3]]);
    assert.match(readSource('nest-ui.js'), /phase-cards/, 'věta je mezi drobnostmi Hnízda');
});

test('karta fáze: na jednom zařízení se nikdy nic nedoplňuje a karta, kterou hráč už viděl, se znovu neotevře', () => {
    let s = Nest.settle(player({ a: young({ hatched: at(0), got: at(-7), skd: at(0), done: {} }) }), at(0), ms(0)).state;
    const seen = [];
    for (let n = 0; n < 75 && Nest.phaseOf(s.c.a) < 5; n++) {
        const r = Nest.settle(s, at(n), ms(n));
        assert.deepEqual(r.events.filter(e => e.kind === 'phase-cards'), [], `den ${n}`);
        s = r.state;
        if (n % 9 === 4) { const b = Nest.boost(s, at(n), 'vitaminy', ms(n)); if (b.ok) s = Nest.parse(b.state); }
        s = careDay(s, n);
        const sweep = Nest.careExtra(s, at(n), 'uklid', null, ms(n)); // (bez úklidu by tvor onemocněl)
        if (sweep.ok) s = sweep.state;
        for (const x of Nest.extraUnseen(s)) { seen.push(x.kind); s = Nest.seeExtra(s, x.id, x.kind).state; }
    }
    assert.deepEqual(seen, ['f1', 'f2', 'f3', 'f4'], 'každá karta jednou');
    // Sloučení se zařízením, které stejnou kartu ještě nevidělo, ji znovu neukáže
    const behind = tablet(s);
    for (const x of Object.values(behind.c.a.ke)) delete x.v;
    const n = 80;
    for (const m of [Nest.merge(s, behind, at(n), ms(n)), Nest.merge(behind, s, at(n), ms(n))]) assert.deepEqual(Nest.extraUnseen(Nest.settle(m, at(n), ms(n)).state), []);
});

test('karta fáze: starší fáze, kterou hráč neuložil, a fáze u jiného hráče se nedoplní', () => {
    const old = (from) => Array.from({ length: 16 }, (_, k) => Nest.addDays(from, k));
    // Hranice (14. den růstu) před 7. 12. 2026: tehdy si hráč kartu ukládal sám
    const early = Nest.settle(player({ a: young({ hatched: '2026-11-17', got: '2026-11-10', grown: old('2026-11-10') }) }), at(0), ms(0)).state;
    assert.deepEqual(phases(early.c.a), []);
    // Tvor od jiného hráče má starší růst jen jako číslo
    const foreign = Nest.settle(player({ a: young({ gn: 30, dr: at(-1), od: 'Kamarád' }) }), at(0), ms(0)).state;
    assert.deepEqual(phases(foreign.c.a), []);
    const late = Nest.settle(player({ a: young({ hatched: '2026-12-04', got: '2026-11-27', grown: old('2026-11-27') }) }), at(0), ms(0)).state;
    assert.deepEqual(phases(late.c.a), ['f1'], 'hranice 10. 12. 2026 už se doplní');
    assert.equal(late.c.a.ke.f1.d, '2026-12-10');
});

// ----- Bod 3: luxusní karta za 50 stylů -----
const luxStyles = (c) => Object.keys((c.kr && c.kr.s) || {}).filter(s => Cards.tierOf(s) === 'luxus').sort();
const withLux = () => {
    let s = Nest.settle(player({ dar: adult('sycek', { dr: at(-60), od: 'Kamarád' }), muj: adult('pustik') }), at(0), ms(0)).state;
    s.c.dar.kr.x = [{ k: KEY, d: at(-19), s: LUX[0], v: 1 }];
    s.lx = { [KEY]: { d: at(0), n: 1 } };
    s = Nest.parse(s);
    return s;
};
test('luxusní karta za album: tvor od jiného hráče, který už takovou má, dostane i tuhle a žádná nezmizí', () => {
    const s = withLux();
    const used = Nest.useLux(s, 'dar', at(0), ms(0));
    assert.ok(used.ok, used.reason);
    const after = Nest.settle(Nest.parse(used.state), at(0), ms(0)).state;
    assert.deepEqual(luxStyles(after.c.dar), [LUX[0], used.style].sort(), 'obě luxusní karty');
    assert.equal(after.c.dar.card, used.style);
    assert.ok(Nest.luxUnseen(after).some(e => e.id === 'dar' && e.k === KEY), 'nová karta čeká na odhalení');
    // Druhé zařízení o použití neví a drží cizí kartu ještě pod starým klíčem
    const m = stable(after, tablet(s), 1);
    assert.deepEqual(luxStyles(m.c.dar), [LUX[0], used.style].sort());
    assert.equal(m.lx[KEY].id, 'dar');
});

test('luxusní karta za album: použitá na dvou zařízeních zůstane jednou, cizí karta tvora zůstane vždycky', () => {
    const s = withLux();
    const a = Nest.settle(Nest.useLux(s, 'dar', at(1), ms(1)).state, at(1), ms(1)).state;
    const b = Nest.settle(Nest.useLux(tablet(s), 'muj', at(0), ms(0)).state, at(0), ms(0)).state;
    const m = stable(Nest.parse(a), Nest.parse(b), 1);
    assert.equal(m.lx[KEY].id, 'muj', 'dřívější použití');
    assert.equal(luxStyles(m.c.muj).length, 1);
    assert.deepEqual(luxStyles(m.c.dar), [LUX[0]], 'jen karta od původního hráče');
});

test('luxusní karta za album: tvor předaný dál nese karty obou hráčů a u třetího se s jeho nepotkají', () => {
    const used = Nest.useLux(withLux(), 'dar', at(0), ms(0));
    const mine = Nest.settle(Nest.parse(used.state), at(0), ms(0)).state;
    const offer = Nest.prepareGift(mine, 'dar', at(1));
    assert.ok(offer.ok, offer.reason);
    let third = player({ x: adult('pustik') }, { seed: 'tretihrac' });
    const got = Nest.giftIn(third, { id: '00000000-0000-4000-8000-000000000001', creature: 'dar', payload: offer.payload, from: 'Alena', made: new Date(ms(1)).toISOString() }, at(1), ms(1));
    assert.ok(got.ok, got.reason);
    third = Nest.settle(Nest.parse(got.state), at(1), ms(1)).state;
    third.lx = { [KEY]: { d: at(1), n: 1 } };
    const own = Nest.useLux(third, got.id, at(1), ms(1));
    assert.ok(own.ok, own.reason);
    const end = Nest.settle(Nest.parse(own.state), at(1), ms(1)).state;
    assert.deepEqual(luxStyles(end.c[got.id]), [...new Set([LUX[0], used.style, own.style])].sort());
});

// ----- Bod 4: obory -----
test('obory: dvě zařízení si otevřou jiné obory a po sloučení jsou všude stejné, podle kapek', () => {
    const kp = { vlajky: 5, zemepis: 400, historie: 300 };
    const a = player({ p: adult('sycek', { ob: ['vlajky', 'zemepis', 'historie'], kp }) });
    const b = tablet(player({ p: adult('sycek', { ob: ['vlajky', 'sport', 'film'], kp: { vlajky: 5, sport: 500, film: 100 } }) }));
    const m = stable(a, b, 0);
    assert.deepEqual(m.c.p.ob, ['vlajky', 'sport', 'zemepis'], 'společný obor zůstane první, další podle kapek');
    assert.deepEqual(Nest.TOPIC_IDS.filter(t => Nest.hintInfo(Nest.setHelper(m, 'pt', 'p', at(0), ms(0)).state, t, at(0))).sort(), ['sport', 'vlajky', 'zemepis']);
    // Jedno zařízení má jen míň otevřených oborů: pořadí zůstane, jak vzniklo
    const less = tablet(player({ p: adult('sycek', { ob: ['vlajky'], kp: { vlajky: 5 } }) }));
    assert.deepEqual(stable(a, less, 0).c.p.ob, ['vlajky', 'zemepis', 'historie']);
    // Stejně kapek: pořadí témat
    const even = (ob) => player({ p: adult('sycek', { ob, kp: { film: 20, sport: 20, zemepis: 20 } }) });
    assert.deepEqual(stable(even(['sport', 'film']), tablet(even(['zemepis', 'sport'])), 0).c.p.ob, ['zemepis', 'film', 'sport']);
});

// ----- Bod 5: balíček otevřený na dvou zařízeních s jinou volbou -----
const packState = (i) => {
    const pr = Nest.packReward(player({ x: adult('sycek') }, { seed: `balicek${i}` }), { today: at(0), kind: 'mistr', id: `t${i}` });
    return { state: Nest.parse(pr.state), key: pr.pack };
};
test('balíček otevřený na dvou zařízeních různě: druh i vzhled vejce podle vítězné volby, i po vylíhnutí', () => {
    let kinds = 0;
    let tiers = 0;
    for (let i = 0; i < 24; i++) {
        const { state, key } = packState(i);
        const cards = state.bal[key].c;
        const id = Nest.packId(state.seed, key);
        const open = (s, pick) => Nest.parse(Nest.openPack(s, key, pick, at(0), ms(0)).state);
        const grow = (s, hatch) => {
            const c = s.c[id];
            if (!hatch) return s;
            c.w = 'nest'; c.gn = 7;
            const h = Nest.hatch(Nest.parse(s), at(1), '', ms(1));
            assert.ok(h.ok, h.reason);
            return Nest.parse(h.state);
        };
        for (const [hatchA, hatchB] of [[false, false], [true, false], [false, true], [true, true]]) {
            const a = grow(open(state, 0), hatchA);
            const b = grow(open(tablet(state), 1), hatchB);
            const m = stable(a, b, 1);
            const c = m.c[id];
            assert.equal(m.bal[key].p, 0, 'platí menší volba téhož dne');
            assert.equal(c.sp, cards[0], `druh podle volby (${i})`);
            assert.equal(Boolean(c.hatched), hatchA || hatchB);
            if (c.re) assert.equal(c.re.s, cards[0], 'přírodní vejce je téhož druhu');
            assert.equal(Nest.eggTier(c), Nest.SPECIES[cards[0]].tier === 'super' ? 'super' : Nest.SPECIES[cards[0]].tier);
            if (!c.hatched) assert.equal(Nest.hatchSpecies(m, id, c).sp, cards[0]);
            kinds++;
            if (Nest.packTier(cards[0]) !== Nest.packTier(cards[1])) tiers++;
        }
    }
    assert.ok(kinds === 96 && tiers > 10, `i různé vzácnosti (${tiers})`);
});

test('balíček otevřený různě: dospělý z poražené volby zůstane dospělý a jeho jméno od hráče taky', () => {
    const { state, key } = packState(3);
    const id = Nest.packId(state.seed, key);
    const a = Nest.parse(Nest.openPack(state, key, 0, at(0), ms(0)).state);
    const b = Nest.parse(Nest.openPack(tablet(state), key, 1, at(0), ms(0)).state);
    Object.assign(b.c[id], { hatched: at(1), gn: 70, adult: at(2), w: 'forest', name: 'Bublina', nameAt: 5, at: ms(2) });
    const m = stable(a, Nest.parse(b), 3);
    assert.equal(m.c[id].sp, state.bal[key].c[0]);
    assert.equal(m.c[id].name, 'Bublina');
    assert.equal(Nest.phaseOf(m.c[id]), 5);
});

// ----- Bod 6: vejce neprozradí, co se z něj vylíhne -----
test('vejce před vylíhnutím má jednu obecnou větu, zajímavost o vejci druhu přijde až po vylíhnutí', () => {
    const texts = new Set();
    const Ui = readSource('nest-ui.js');
    for (const sp of Nest.REAL_IDS) {
        const tier = Nest.SPECIES[sp].tier;
        const c = egg({ eg: { s: tier === 'vzacne' ? 'ovalne-kropenate' : 'ovalne-hladke', c: 'modra' }, re: { s: sp, t: tier, n: 0, k: 0, p: 0, v: 1 }, ke: { e: { d: at(-1), s: Cards.STYLE_IDS ? Cards.STYLE_IDS[0] : 'zakladni', t: 'zakladni' } } });
        texts.add(Nest.realFact(c));
        const s = Nest.settle(player({ e: c }), at(0), ms(0)).state;
        const card = Nest.cardData(s, 'e', at(0), 'e');
        if (tier === 'vzacne') {
            assert.ok(card, sp);
            texts.add(card.fact.replace('Přírodní vejce. ', ''));
        }
        const hatched = { ...s.c.e, hatched: at(0), sp };
        assert.equal(Nest.realFact(hatched), Nest.REAL_GROUPS[Nest.REAL_EGGS[sp].g], `${sp}: po vylíhnutí zajímavost skupiny`);
        if (card) {
            s.c.e = hatched;
            assert.ok(Nest.cardData(s, 'e', at(0), 'e').fact.includes(Nest.REAL_GROUPS[Nest.REAL_EGGS[sp].g]), `${sp}: karta vejce po vylíhnutí`);
        }
    }
    assert.equal(texts.size, 1, `jedna věta pro každé vejce: ${[...texts].join(' | ')}`);
    const [only] = [...texts];
    assert.equal(only, Nest.REAL_TEXTS.before);
    assert.ok(!Object.values(Nest.REAL_GROUPS).includes(only));
    assert.doesNotMatch(only, /ptá|plaz|hmyz|skořáp|hnízd|bílé|modr|…|\.\.\./i, 'nic o skupině, vzhledu ani místě');
    assert.match(Ui, /Nest\.realFact\(c\)/);
});

// ----- Bod 7: kvočna -----
test('kvočna přinese teplý kámen za každé hlídané vejce, za každé jednou', () => {
    let s = player({ kv: adult('slepice'), e1: egg({ got: at(-1) }), e2: egg({ got: at(-1), w: 'skala' }), e3: egg({ got: at(-1), w: 'sklad', st: at(-1) }) }, { bd: { 'skala|1': at(-9), 'skala|2': at(-9), 'skala|3': at(-9) } });
    s = Nest.setHelper(s, 'gd', 'kv', at(-1), ms(-1)).state;
    assert.deepEqual([s.c.e1.w, s.c.e2.w], ['nest', 'skala']);
    const stones = (x) => Nest.balance(x).items['teply-kamen'] || 0;
    const before = stones(s);
    const first = Nest.settle(s, at(0), ms(0));
    const gifts = first.events.filter(e => e.kind === 'talent');
    assert.equal(stones(first.state), before + 2, 'dvě vejce, dva kameny');
    assert.equal(gifts.length, 1, 'jedna zpráva');
    assert.equal(gifts[0].items['teply-kamen'], 2);
    assert.deepEqual(Object.keys(first.state.g).filter(k => k.startsWith('talent|')).sort(), ['talent|e1', 'talent|e2']);
    const again = Nest.settle(first.state, at(1), ms(1));
    assert.equal(stones(again.state), before + 2, 'za totéž vejce jen jednou');
    // Další vejce hned druhý den: žádný odstup mezi dárky
    const next = copy(again.state);
    next.c.e1 = { ...next.c.e1, w: 'sklad', st: at(1) };
    next.c.e3 = { ...next.c.e3, w: 'nest', st: '' };
    assert.equal(stones(Nest.settle(Nest.parse(next), at(1), ms(1)).state), before + 3);
    // Dvě zařízení: klíč podle vejce, dárek se nezdvojí
    assert.equal(stones(stable(first.state, Nest.settle(tablet(s), at(0), ms(0) + 5000).state, 1)), before + 2);
});

test('ostatní strážci nosí dárky dál jedním společným rytmem', () => {
    let s = player({ st: adult('sycek'), a: young({ gn: 12 }) });
    s = Nest.setHelper(s, 'gd', 'st', at(-1), ms(-1)).state;
    const one = Nest.settle(s, at(0), ms(0)).state;
    const days = (x) => Object.keys(x.g).filter(k => k.startsWith('talent|')).sort();
    assert.deepEqual(days(one), [`talent|${at(0)}`]);
    assert.deepEqual(days(Nest.settle(one, at(3), ms(3)).state), [`talent|${at(0)}`]);
});

// ----- Bod 8: stropy -----
const FIVE = ['sycek', 'pustik', 'kalous', 'kulisek', 'vyr'];
const packKey = (i) => `liga|dar-${i.toString(16).padStart(32, '0')}-0k`;
const uuid = (i) => i.toString(16).padStart(32, '0').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
test('strop 200 balíčků: balíčky jednou za život zůstanou, takže nepřijdou znovu', () => {
    const bal = Object.fromEntries(Array.from({ length: 230 }, (_, i) => [packKey(i), { d: Nest.addDays('2026-02-01', i), c: FIVE, o: Nest.addDays('2026-02-02', i), p: 0 }]));
    for (const key of ['serie|365', 'dnes-serie|365', 'mistr|zemepis']) bal[key] = { d: '2026-01-01', c: FIVE, o: '2026-01-02', p: 0 };
    const s = player({ x: adult('sycek') }, { bal });
    assert.equal(Object.keys(s.bal).length, 200);
    for (const key of ['serie|365', 'dnes-serie|365', 'mistr|zemepis']) assert.ok(s.bal[key], key);
    const m = stable(s, tablet(s), 0);
    for (const key of ['serie|365', 'dnes-serie|365']) assert.ok(m.bal[key], key);
});

test('strop 1000 karet: koupené a vyměněné karty se nepočítají a nezmizí', () => {
    const bal = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [packKey(i), { d: Nest.addDays('2026-02-01', i), c: FIVE, o: Nest.addDays('2026-02-02', i), p: 0 }]));
    const sb = {};
    for (let i = 0; i < 40; i++) sb[`burza|${uuid(i)}`] = { sp: 'sycek', s: 'zlato', d: '2026-01-10' };
    for (let i = 0; i < 20; i++) sb[`vymk|${uuid(100 + i)}#0`] = { sp: 'pustik', s: 'chrom', d: '2026-01-11', z: 1, od: 'Alena' };
    const s = Nest.settle(player({ x: adult('sycek') }, { bal, sb }), at(0), ms(0)).state;
    const count = (x, re) => Object.keys(x.sb).filter(k => re.test(k)).length;
    assert.equal(count(s, /^burza\|/), 40, 'koupené karty zůstaly');
    assert.equal(count(s, /^vymk\|/), 20, 'karty z výměny zůstaly');
    assert.equal(count(s, /^liga\|/), 1000, 'z balíčků nejvýš 1000');
    const m = stable(s, tablet(s), 0);
    assert.equal(Object.keys(m.sb).length, 1060);
});

// ----- Drobnosti: vlastní album -----
const albumOf = () => {
    let s = Nest.settle(player(Object.fromEntries(['sycek', 'pustik', 'kalous', 'kulisek'].map((sp, i) => [`a${i}`, adult(sp)]))), at(0), ms(0)).state;
    const made = Nest.createAlbum(s, 'Moje', 'medova', ms(0));
    s = made.state;
    for (let i = 0; i < 4; i++) { const r = Nest.albumCard(s, made.id, `t:a${i}`, true, ms(0) + 1 + i); assert.ok(r.ok, r.reason); s = r.state; }
    return { s, id: made.id };
};
const move = (s, id, w, end = '') => { const x = copy(s); Object.assign(x.c[id], { w, end, endDay: end ? at(0) : '' }); return Nest.parse(x); };
const seen = (s, id) => Nest.albumOrder(s, id).filter(k => s.c[k.split(':')[1]].w !== 'memory');
test('vlastní album: karta tvora, který se vrátil, je zase na svém místě, i když hráč album mezitím přeskládal', () => {
    const { s, id } = albumOf();
    const away = move(s, 'a1', 'memory', 'gift');
    assert.deepEqual(seen(away, id), ['t:a0', 't:a2', 't:a3']);
    const moved = Nest.setAlbumOrder(away, id, ['t:a3', 't:a0', 't:a2'], ms(0) + 50).state;
    assert.deepEqual(seen(move(moved, 'a1', 'forest'), id), ['t:a3', 't:a0', 't:a1', 't:a2'], 'za svou sousední kartou');
    // První karta alba drží místo na začátku
    const first = Nest.setAlbumOrder(move(s, 'a0', 'memory', 'gift'), id, ['t:a2', 't:a1', 't:a3'], ms(0) + 50).state;
    assert.deepEqual(seen(move(first, 'a0', 'forest'), id), ['t:a0', 't:a2', 't:a1', 't:a3']);
    // Seřadit automaticky
    const auto = Nest.autoAlbumOrder(away, id, ['t:a3', 't:a2', 't:a1', 't:a0'], ms(0) + 60).state;
    assert.deepEqual(seen(move(auto, 'a1', 'forest'), id), ['t:a3', 't:a2', 't:a0', 't:a1']);
});

test('vlastní album: skryté karty (Vzpomínky) nezabírají místo v limitu 300 karet', () => {
    const { s, id } = albumOf();
    const full = copy(s);
    for (let i = 0; i < 299; i++) full.c[`m${i}`] = adult('sycek', { w: 'memory', end: 'gift', endDay: at(-5) });
    full.ab.v[id].k = ['t:a0', ...Array.from({ length: 299 }, (_, i) => `t:m${i}`)];
    const state = Nest.parse(full);
    const added = Nest.albumCard(state, id, 't:a1', true, ms(0) + 99);
    assert.ok(added.ok, added.reason);
    assert.deepEqual(seen(added.state, id), ['t:a0', 't:a1']);
    assert.deepEqual(seen(Nest.parse(added.state), id), ['t:a0', 't:a1'], 'i po uložení');
    // Vidět jich ale jde nejvýš 300
    const many = copy(s);
    for (let i = 0; i < 300; i++) many.c[`v${i}`] = adult('sycek');
    many.ab.v[id].k = Array.from({ length: 300 }, (_, i) => `t:v${i}`);
    assert.equal(Nest.albumCard(Nest.parse(many), id, 't:a1', true, ms(0) + 99).ok, false);
});

// ----- Drobnosti: jiskry parťáka jen za dobu v lese -----
test('parťák mimo les: jiskry dostane jen za dny, kdy v lese byl', () => {
    const play = (awayFrom, awayTo) => {
        let s = Nest.setHelper(player({ p: adult('sycek') }), 'pt', 'p', at(-23), ms(-23)).state;
        for (let n = -23; n <= 0; n++) {
            if (n === awayFrom) s.c.p.w = 'nest';
            if (n === awayTo) s.c.p.w = 'forest';
            s = Nest.note(Nest.parse(s), 'answer', { today: at(n), topic: 'zemepis', correct: true, calm: true }).state;
            s = Nest.settle(s, at(n), ms(n)).state;
        }
        return s;
    };
    const days = (s) => Object.keys(s.c.p.sk || {}).filter(d => d >= at(-23));
    assert.deepEqual(days(play()), [at(-23), at(-16), at(-9), at(-2)], 'celou dobu v lese');
    const away = play(-20, -3);
    assert.deepEqual(days(away), [at(-23), at(-3)], 'za dny mimo les nic, po návratu dál');
    assert.equal(away.pt, 'p', 'parťákem zůstal');
    // Druhé zařízení, které o cestě neví, začátek nevrátí zpátky
    const old = Nest.setHelper(player({ p: adult('sycek') }), 'pt', 'p', at(-23), ms(-23)).state;
    assert.equal(stable({ ...away }, tablet({ ...old, ptAt: away.ptAt }), 0).ptd, away.ptd);
});

test('parťák mimo les: telefon s datem v budoucnosti mu jiskry nevypne', () => {
    const s = Nest.setHelper(player({ p: adult('sycek') }), 'pt', 'p', at(-3), ms(-3)).state;
    const wrong = tablet({ ...copy(s), ptd: Nest.addDays(D0, 900) });
    const m = stable(s, wrong, 0);
    assert.equal(m.ptd, at(0), 'začátek v daleké budoucnosti se srovná');
    // Zítřek (parťák, který se dnes vrátil) zůstane
    assert.equal(Nest.settle(Nest.parse({ ...copy(s), ptd: at(1) }), at(0), ms(0)).state.ptd, at(1));
});

// ----- Drobnosti: texty -----
test('texty: odkud jsou nasbírané karty a kolik rad dá parťák', () => {
    const src = readSource('nest-album.js');
    assert.doesNotMatch(src, /· z balíčků karet</);
    assert.match(src, /z balíčků, Burzy a výměn/);
    assert.match(src, /koupíš na Burze nebo vyměníš/);
    assert.ok(Album);
    assert.match(readSource('nest-skills.js'), /každý obor se počítá zvlášť/);
});

// ----- Naučená věta: téma patří k větě, která po sloučení zůstala -----
test('naučená věta z téhož dne na dvou zařízeních: zůstane jedna věta a její téma, ať se slučuje v jakémkoli pořadí', () => {
    const day = at(-1);
    const a = player({ p: adult('sycek', { ln: { [day]: 'Brno leží na soutoku Svratky a Svitavy.' }, lt: { [day]: 'zemepis' } }) });
    const b = tablet(player({ p: adult('sycek', { ln: { [day]: 'Vlajka Nepálu nemá tvar obdélníku.' }, lt: { [day]: 'vlajky' } }) }));
    const m = stable(a, b, 0);
    assert.equal(m.c.p.lt[day], m.c.p.ln[day].startsWith('Brno') ? 'zemepis' : 'vlajky');
});
