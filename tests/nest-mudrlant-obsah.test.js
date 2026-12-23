// Hnízdo, oddíl 34b (docs/sovicka/34b-mudrlant.md), schéma 104: Mudrlant může darovat v podstatě cokoliv ze hry. Všech 12 balíčků karet
// (i ty za Platinu, Diamant a Čistý den, Pískový bez vejce), samotný balíček karet jako dárek, skutečná vejce druhů s nátěrem podle
// volby, tvorové v balíčku věcí a celá cesta vejce s předem vybranou barvou a kartou: dárek, přijetí, vylíhnutí, dospělost.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-23';
const NOW = 1766500000000;
const ago = (n) => Nest.addDays(DAY, -n);
const GID = '0f6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10';
const MID = '7a6c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c22';
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const player = (c = {}, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'obsah', start: ago(100), offer: { n: 0, next: '' }, c,
    x: {}, g: { 'test|start': { d: ago(2), f: 5000 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dobsah', play: { d: '', n: 0 }, ...extra
});
const reload = (state) => Nest.parse(JSON.parse(JSON.stringify(state)));
const system = (kind, payload, extra = {}) => ({ id: GID, key: '', creature: 'mudrlant-0123456789ab', from: 'Mudrlant', system: true, kind, payload, status: 'sent', created_at: `${DAY}T10:00:00Z`, ...extra });
const NEW = ['platina', 'diamant', 'cisty', 'cistyk', 'cisty60', 'cisty120', 'cisty360'];

test('každý z 12 balíčků karet: klíč, vzhled, název, původ, uložení, sloučení a otevření', () => {
    const packs = Object.fromEntries(Nest.PACK_TYPES.map(t => [t, { dar: Nest.packGiftKey(t, GID, 2), burza: Nest.packMarketKey(t, MID), box: Nest.packGiftKey(t, MID, 1, 'burza') }]));
    const all = Object.values(packs).flatMap(p => Object.values(p));
    assert.equal(new Set(all).size, all.length, 'žádné dva stejné klíče');
    for (const t of Nest.PACK_TYPES) {
        for (const [where, key] of Object.entries(packs[t])) {
            assert.ok(key.split('|')[1].length <= 40, key);
            assert.equal(Nest.packLook(key), t, key);
            assert.equal(Nest.packOrigin(key), where === 'dar' ? 'dar' : 'burza', key);
            assert.match(`${key}#4`, Nest.SB_KEY, 'karta z balíčku ve Sbírce');
        }
        const r = Nest.giftRowIn(player(), system('balicek', Nest.boxBuild({ p: [t] }).payload), DAY, NOW);
        assert.ok(r.ok && r.fresh, t);
        const key = Nest.packGiftKey(t, GID, 0);
        const state = reload(r.state);
        assert.deepEqual(Nest.pendingPacks(state), [key], `${t}: po uložení zůstane`);
        const view = Nest.packView(state, key);
        assert.deepEqual([view.look, view.title, view.from, view.egg, view.cards.length], [t, Nest.packTypeName(t), 'Dárek od Mudrlanta', t !== 'cistyk', 5]);
        // Sloučení se zařízením, které o dárku neví, balíček ani jeho karty neztratí
        for (const both of [Nest.merge(state, player()), Nest.merge(player(), state)]) assert.deepEqual(both.bal[key].c, state.bal[key].c, t);
        const open = Nest.openPack(state, key, 0, DAY, NOW);
        assert.ok(open.ok, open.reason);
        assert.equal(Object.keys(open.state.sb).length, 5, 'všech 5 karet ve Sbírce');
        assert.equal(Boolean(open.id), t !== 'cistyk', 'vejce jen z balíčků, které ho dávají');
        assert.deepEqual(Object.keys(reload(open.state).sb), Object.keys(open.state.sb));
    }
    // Koupený na Burze
    for (const t of NEW) {
        const r = Nest.marketBuy(player(), { id: MID, kind: 'pack', mode: 'fixed', payload: Nest.packBuild(t).payload, price: { f: 40 }, seller: 'Mudrlant', system: true }, DAY, NOW);
        assert.ok(r.ok, r.reason);
        assert.deepEqual([r.pack, Nest.packView(r.state, r.pack).from, Nest.packView(r.state, r.pack).look], [Nest.packMarketKey(t, MID), 'Z Burzy', t]);
    }
    // Dosavadní klíče odměn a dárků se nemění
    assert.equal(Nest.packGiftKey('serie', GID, 1), `serie|dar-${GID.replace(/-/g, '')}-1`);
    assert.equal(Nest.packMarketKey('zlata', MID), `zlata|burza-${MID.replace(/-/g, '')}`);
    assert.deepEqual(['liga|2026-11', 'liga|2026-11-platina', 'liga|cisty-2026-12-22-karty', 'liga|cisty-2026-12-22', 'mistr|stredovek'].map(Nest.packLook), ['liga', 'platina', 'cistyk', 'cisty', 'mistr']);
});

test('Pískový balíček dává jen běžné tvory a šance nižších balíčků sedí s losem', () => {
    const N = 3000;
    for (const t of NEW) {
        const o = Nest.packOdds(t);
        const card = { bezne: 0, vzacne: 0, super: 0 };
        let rare = 0;
        for (let n = 0; n < N; n++) {
            const gid = `${String(n).padStart(8, '0')}-4b7a-4c1e-9d5e-2f1d7a3b9c10`;
            const tiers = Nest.packCards({ c: {} }, `sim${n % 97}`, Nest.packGiftKey(t, gid, 0)).map(sp => Nest.packTier(sp));
            for (const tier of tiers) card[tier]++;
            if (tiers.some(x => x !== 'bezne')) rare++;
        }
        const near = (got, p, n, what) => assert.ok(Math.abs(got / n - p) < 5 * Math.sqrt(Math.max(p * (1 - p), 1e-6) / n) + 0.002, `${t} ${what}: ${got / n} a ${p}`);
        for (const tier of Object.keys(card)) near(card[tier], o.card[tier], N * 5, tier);
        near(rare, o.pack.vzacne, N, 'balíček se vzácným');
    }
    assert.deepEqual(Nest.packOdds('cistyk').card, { bezne: 1, vzacne: 0, super: 0, legend: 0 });
});

test('dárek Balíček karet: do schránky jako Balíček s jediným balíčkem karet, náhled s názvem obalu', () => {
    for (const t of Nest.PACK_TYPES) {
        const gift = Nest.mudrlantGift({ kind: 'pack', pt: t }, DAY);
        assert.deepEqual(gift, { kind: 'balicek', payload: { v: 2, b: { p: [t] } } });
        const view = Nest.giftRowView(system(gift.kind, gift.payload));
        assert.deepEqual([view.kind, view.pack, view.title], ['balicek', t, Nest.packTypeName(t)]);
        assert.equal(view.text, t === 'cistyk' ? '5 karet tvorů, bez vejce' : '5 karet tvorů, jedno vejce na výběr');
    }
    // Ostatní druhy jako mudrlantBuild, balíček s víc věcmi dál jako Balíček od Mudrlanta
    const egg = { kind: 'egg', s: 'supinate' };
    assert.deepEqual(Nest.mudrlantGift(egg, DAY), Nest.mudrlantBuild(egg, DAY));
    assert.equal(Nest.giftRowView(system('balicek', Nest.boxBuild({ p: ['liga', 'liga'] }).payload)).title, 'Balíček od Mudrlanta');
    assert.equal(Nest.giftRowView(system('balicek', Nest.boxBuild({ f: 5, p: ['liga'] }).payload)).pack, undefined);
});

test('skutečné vejce: hráč dostane přesně to, co správce vidí, nátěr podle volby a druh se neprozradí', () => {
    for (const sp of Nest.REAL_IDS) {
        const paint = Nest.mudrlantPaint(sp, () => 0.37);
        assert.equal(Nest.EGG_SHAPES[paint.s].tier, Nest.SPECIES[sp].tier, sp);
        for (const nt of Nest.MUDRLANT_PAINTS) {
            const built = Nest.mudrlantBuild({ kind: 'egg', re: sp, nt, ...paint }, DAY);
            const seen = Nest.giftRowView(system('egg', built.payload)).c;
            const r = Nest.giftRowIn(player(), system('egg', built.payload), DAY, NOW);
            assert.ok(r.ok, r.reason);
            const c = reload(r.state).c[r.id];
            assert.deepEqual(Nest.eggLook(c), Nest.eggLook(seen), `${sp} ${nt}: stejný obrázek`);
            assert.deepEqual([c.sp, c.w, c.re.s, c.re.n, c.re.v, c.re.f], ['', 'sklad', sp, nt === 'nater' ? 1 : 0, nt === 'hrac' ? 0 : 1, 1]);
            assert.deepEqual([c.eg.s, c.eg.c], [paint.s, paint.ec], 'nátěr, který správce viděl');
            // Okno převzetí jen tam, kde nátěr zůstal na hráči; první návrh je nátěr z dárku
            assert.deepEqual(Nest.realPending(r.state), nt === 'hrac' ? [r.id] : []);
            if (nt === 'hrac') assert.deepEqual([Nest.realOffers(r.state, r.id).length, Nest.realOffers(r.state, r.id)[0].s], [3, paint.s]);
            for (const text of [Nest.eggName(c), Nest.realFact(c)]) assert.ok(!text.includes(Nest.SPECIES[sp].short), `${sp}: ${text}`);
            // Úprava nabídky: skládačka se předvyplní a složí znovu stejně
            assert.deepEqual(Nest.mudrlantBuild(Nest.mudrlantForm('egg', built.payload).form, DAY), built);
        }
    }
    // Tvar nátěru jiné vzácnosti (po změně druhu) se nahradí, neznámý druh a super vejce nejsou skutečná vejce
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', re: 'kos', s: 'ovalne-krajkove' }, DAY).payload.c.eg.s, 'ovalne-hladke');
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', re: 'tukan', s: 'supinate' }, DAY).payload.c.eg.s, 'ovalne-kropenate');
    assert.equal(Nest.mudrlantBuild({ kind: 'egg', re: 'dracek', s: 'supinate' }, DAY).payload.c.re, undefined);
    // Nabarvené vejce starého typu (bez re) přijde také tak, jak ho správce vidí
    const old = Nest.mudrlantBuild({ kind: 'egg', s: 'kulate-puntikate', ec: 'fialova' }, DAY);
    const got = Nest.giftRowIn(player(), system('egg', old.payload), DAY, NOW);
    assert.deepEqual(Nest.eggLook(got.state.c[got.id]), { s: 'kulate-puntikate', c: 'fialova' });
    // Od přítele beze změny: vejce přijde s nátěrem odesílatele a okno převzetí se neukáže
    const friend = Nest.giftRowIn(player(), { ...system('egg', Nest.mudrlantBuild({ kind: 'egg', re: 'kos', nt: 'hrac' }, DAY).payload), system: false, from: 'Kamarád' }, DAY, NOW);
    assert.equal(friend.state.c[friend.id].re.v, 1);
});

// Vejce ze skladu do hnízda, líhnutí Nest.hatch, dospělost Nest.settle: tak, jak to hráč opravdu projde
const raise = (state, id) => {
    let s = state;
    const spent = Object.keys(s.c).find(x => s.c[x].w === 'nest');
    assert.ok(!spent, 'hnízdo je volné');
    const moved = Nest.moveToNest(s, id, DAY, NOW + 1);
    assert.ok(moved.ok, moved.reason);
    s = JSON.parse(JSON.stringify(moved.state));
    s.c[id].gn = 10;
    const born = Nest.hatch(Nest.parse(s), DAY, 'Poklad', NOW + 2, s.c[id].w);
    assert.ok(born.ok, born.reason);
    const baby = born.state;
    s = JSON.parse(JSON.stringify(baby));
    s.c[id].gn = 70;
    return { baby, born, grown: Nest.settle(Nest.parse(s), DAY, NOW + 3).state };
};

test('celá cesta: dárek s vejcem, barvou a kartou, přijetí, vylíhnutí a dospělost přesně podle volby', () => {
    const cases = [
        { re: 'kos', nt: 'hrac', ac: 'mesicni', dk: 'zlato' }, { re: 'tukan', nt: 'nater', s: 'ovalne-pavi', ec: 'zlata', ac: 'rubinova', dk: 'mraz' },
        { re: 'pustik', nt: 'prirodni', ac: 'rezava', dk: 'supernova' }, { s: 'supinate', ac: 'kostliva', dk: 'krajka' }, { s: 'ovalne-hladke', ec: 'modra', sp: 'kalous', ac: 'mesicni', dk: 'neon' }
    ];
    for (const spec of cases) {
        const form = { kind: 'egg', ...spec };
        const sp = Nest.mudrlantAdultSp(form);
        const c = Nest.mudrlantBuild(form, DAY).payload.c;
        assert.deepEqual([c.col, c.dk], [spec.ac, spec.dk], JSON.stringify(spec));
        // Samotné vejce, vejce v balíčku a vejce v balíčku koupeném na Burze
        const box = Nest.boxBuild({ f: 5, e: [c] }).payload;
        const ways = {
            darek: () => { const r = Nest.giftRowIn(player(), system('egg', { v: 1, c }), DAY, NOW); return { r, id: r.id }; },
            balicek: () => { const r = Nest.giftRowIn(player(), system('balicek', box), DAY, NOW); return { r, id: r.got.e[0].id }; },
            burza: () => { const r = Nest.marketBuy(player(), { id: MID, kind: 'balicek', mode: 'fixed', creature: 'mudrlant-x', payload: box, price: { f: 40 }, seller: 'Mudrlant', system: true }, DAY, NOW); return { r, id: r.got.e[0].id }; }
        };
        for (const [way, take] of Object.entries(ways)) {
            const { r, id } = take();
            assert.ok(r.ok, r.reason);
            const state = reload(r.state);
            assert.deepEqual([state.c[id].col, state.c[id].dk, state.c[id].kr], [spec.ac, spec.dk, undefined], way);
            const { baby, born, grown } = raise(state, id);
            assert.deepEqual([baby.c[id].sp, born.cuckoo], [sp, false], `${way}: vylíhne se vybraný druh`);
            assert.equal(Nest.colorOf(baby.c[id]), 'puvodni', 'holátko barvu neprozradí');
            const adult = grown.c[id];
            assert.ok(Nest.isAdult(adult));
            assert.deepEqual([adult.col, adult.card, adult.dk, adult.kr.r.map(x => [x.k, x.s, x.u])], [spec.ac, spec.dk, undefined, [['d', spec.dk, 1]]], `${way}: přesně ta barva a karta`);
        }
    }
});

test('vejce od Mudrlanta se nikdy nevylíhne jako kukaččí', () => {
    // Najde id, u kterého by skutečné vejce bez f dalo kukaččí líhnutí (0,35 % vajec)
    let cuckoo = 0;
    for (let n = 0; n < 4000 && cuckoo < 3; n++) {
        const id = `d-${n}`;
        const plain = { eg: { s: 'ovalne-hladke', c: 'modra' }, re: { s: 'kos', t: 'bezne', n: 0, k: 0, p: 0, v: 1 }, sp: '' };
        const s = player();
        if (!Nest.hatchSpecies(s, id, plain).cuckoo) continue;
        cuckoo++;
        assert.deepEqual(Nest.hatchSpecies(s, id, { ...plain, re: { ...plain.re, f: 1 } }), { sp: 'kos', cuckoo: false });
    }
    assert.ok(cuckoo, 'test má smysl');
    // Sloučení dvou zařízení příznak neztratí (i když ho jedno zařízení se starší verzí zahodilo)
    const r = Nest.giftRowIn(player(), system('egg', Nest.mudrlantBuild({ kind: 'egg', re: 'kos' }, DAY).payload), DAY, NOW);
    const old = JSON.parse(JSON.stringify(r.state));
    delete old.c[r.id].re.f;
    assert.equal(Nest.merge(r.state, Nest.parse(old)).c[r.id].re.f, 1);
    assert.equal(Nest.merge(Nest.parse(old), r.state).c[r.id].re.f, 1);
});

test('tvorové v balíčku věcí: verze 3, přijetí do lesa a hnízda, podruhé nic, druhé zařízení', () => {
    const adult = Nest.mudrlantBuild({ kind: 'tvor', sp: 'fenix', col: 'duhova', name: 'Žár', card: 'zlato' }, DAY).payload.c;
    const young = Nest.mudrlantBuild({ kind: 'mlady', sp: 'kalous', phase: 3, name: 'Ťuk', ac: 'mesicni', dk: 'nebe' }, DAY).payload.c;
    const built = Nest.boxBuild({ f: 20, i: { vitaminy: 1 }, t: [adult, young], p: ['cisty360'] });
    assert.equal(built.payload.v, 3, 'starší aplikace nechá dárek ve schránce');
    assert.equal(Nest.boxText(Nest.boxOf(built.payload)), '1 věc, 2 tvorové, 1 balíček karet a 20 peříček');
    assert.equal(Nest.boxBuild({ f: 5 }).payload.v, 1);
    assert.equal(Nest.boxBuild({ t: [adult, adult, adult, adult] }), null, 'nejvýš 3');
    assert.equal(Nest.boxOf({ v: 2, b: { f: 5, t: [adult] } }).t.length, 0, 've verzi 2 tvorové nejsou');
    assert.equal(Nest.boxOf({ v: 3, b: { t: [{ ...adult, sp: 'nikdo' }] } }), null, 'neplatný tvor = nic napůl');
    assert.equal(Nest.boxOf({ v: 3, b: { t: [Nest.mudrlantBuild({ kind: 'egg' }, DAY).payload.c] } }), null, 'vejce patří mezi vejce');
    const row = system('balicek', built.payload);
    const r = Nest.giftRowIn(player(), row, DAY, NOW);
    assert.ok(r.ok, r.reason);
    const [a, y] = r.got.t.map(x => reload(r.state).c[x.id]);
    assert.deepEqual([a.w, a.sp, a.col, a.name, a.card, a.od], ['forest', 'fenix', 'duhova', 'Žár', 'zlato', 'Mudrlant']);
    assert.deepEqual([y.w === 'forest', y.sp, y.name, y.col, y.dk, Nest.phaseOf(y)], [false, 'kalous', 'Ťuk', 'mesicni', 'nebe', 3]);
    assert.ok(r.state.g[`vym|${GID}-t0`] && r.state.g[`vym|${GID}-t1`]);
    const again = Nest.giftRowIn(r.state, row, DAY, NOW);
    assert.deepEqual([again.fresh, again.state === r.state, again.got.t.length], [false, true, 2]);
    const synced = Nest.reconcileGifts(player(), { in: [], back: [], out: [], got: [{ ...row, status: 'claimed' }] }, DAY, NOW);
    assert.deepEqual(Object.values(synced.state.c).map(c => c.name).sort(), ['Žár', 'Ťuk'].sort());
    // Na Burze stejně
    const bought = Nest.marketBuy(player(), { id: MID, kind: 'balicek', mode: 'fixed', creature: 'mudrlant-x', payload: { ...built.payload, s: 1 }, price: { f: 40 }, seller: 'Mudrlant', system: true }, DAY, NOW);
    assert.deepEqual(bought.got.t.map(x => x.c.name), ['Žár', 'Ťuk']);
    assert.equal(Nest.mudrlantForm('balicek', built.payload).box.t.length, 2, 'úprava nabídky tvory nese');
});

test('Poslat do mého účtu: pošlou se jen vlastnosti, které server zná', () => {
    const tukan = { ...base, eg: { s: 'ovalne-kropenate', c: 'modra' }, sp: 'tukan', got: ago(90), hatched: ago(85), adult: ago(5), gn: 70, w: 'forest', at: 1, col: 'zlata', name: 'Zob', rn: 'Zob', tn: 2, sv: 1, hs: 1, pp: { x: 1 }, vj: 1, pz: 'k', mn: 1, re: { s: 'tukan', t: 'vzacne', n: 1, k: 3, p: 1, v: 1 } };
    const item = Nest.mudrlantItem(player({ t1: tukan }), 'c:t1');
    assert.ok(item.ok, item.reason);
    assert.deepEqual([item.payload.c.sp, item.payload.c.col, item.payload.c.re.k], ['tukan', 'zlata', 3]);
    const raw = Nest.mudrlantItem({ ...player(), c: { t1: tukan } }, 'c:t1').payload.c;
    for (const key of ['tn', 'sv', 'hs', 'pp', 'vj', 'pz', 'mn', 'rn', 'w', 'at']) assert.ok(!(key in raw), key);
    // Vejce od Mudrlanta s barvou a kartou jde poslat dál beze ztráty
    const r = Nest.giftRowIn(player(), system('egg', Nest.mudrlantBuild({ kind: 'egg', re: 'kos', ac: 'ledova', dk: 'mraz' }, DAY).payload), DAY, NOW);
    const sent = Nest.mudrlantItem(r.state, `c:${r.id}`).payload.c;
    assert.deepEqual([sent.re.s, sent.re.f, sent.col, sent.dk], ['kos', 1, 'ledova', 'mraz']);
});
