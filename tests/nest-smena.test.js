// Hnízdo, oddíl 44 (docs/sovicka/44-vymena-cehokoliv.md): výměna čehokoliv mezi přáteli. Balíček { f, i, c, k } (peříčka, předměty,
// tvorové a vejce, karty), kontrola nabídky, úschova po potvrzení serveru (swapOut, state.vb), přijetí (swapAccepted), návrat
// nevyřízené nabídky a srovnání se serverem (reconcileSwaps). Klíče jsou pevné, takže druhé zařízení ani ztracená odpověď nic nezdvojí.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-11';
const NOW = 1765400000000;
const ago = (n) => Nest.addDays(DAY, -n);
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const adult = (extra = {}) => ({
    ...base, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name: 'Hůhů', nameAt: 1, w: 'forest', at: 2,
    adult: ago(13), col: 'puvodni', card: 'list',
    kr: { s: { list: ago(13), akvarel: ago(8) }, r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], l: [{ d: ago(8), s: 'akvarel', t: 'vzacna' }], wa: 5 },
    ...extra
});
const player = (seed, c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed, start: ago(100), offer: { n: 0, next: '' }, c,
    x: {}, g: { 'test|start': { d: ago(2), f: 200, i: { mech: 5, vetvicky: 4 } } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' },
    me: `d${seed}`, play: { d: '', n: 0 }, ...extra
});
const SB = { 'liga|2026-10#0': { sp: 'sycek', s: 'kronika', d: ago(20) } };
const alice = () => player('alice', { kal: adult(), solo: adult({ name: 'Sólo', kr: { s: { list: ago(13) }, r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }] } }) }, { sb: SB });
const bob = () => player('bobik', { jeho: adult({ name: 'Sýkorka', sp: 'sycek' }) });
const SID = '5a1c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c10';
const SID2 = '6b1c2a0e-4b7a-4c1e-9d5e-2f1d7a3b9c11';
const items = (s) => Nest.balance(s).items;
const feathers = (s) => Nest.balance(s).feathers;

test('balíček: čištění cizího vstupu a úpravy výběru', () => {
    assert.deepEqual(Nest.cleanBundle(null), { f: 0, i: {}, c: [], k: [] });
    assert.deepEqual(Nest.cleanBundle({ f: 30, i: { mech: 2, vlna: 0 }, c: ['kal'], k: ['sb:liga|2026-10#0'] }), { f: 30, i: { mech: 2 }, c: ['kal'], k: ['sb:liga|2026-10#0'] });
    assert.equal(Nest.cleanBundle({ i: { nic: 1 } }), null, 'neznámý předmět');
    assert.equal(Nest.cleanBundle({ f: -1 }), null);
    assert.equal(Nest.cleanBundle({ c: ['kal', 'kal'] }), null, 'dvakrát týž tvor');
    assert.equal(Nest.cleanBundle({ c: Array.from({ length: Nest.SWAP_C_MAX + 1 }, (_, n) => `t${n}`) }), null);
    assert.equal(Nest.cleanBundle({ k: ['nesmysl'] }), null);
    assert.equal(Nest.bundleEmpty(Nest.emptyBundle()), true);
    let b = Nest.emptyBundle();
    b = Nest.swapItem(b, 'mech', 3).b;
    b = Nest.swapFeathers(b, 25.7).b;
    b = Nest.swapToggle(b, 'c', 'kal').b;
    assert.deepEqual(b, { f: 25, i: { mech: 3 }, c: ['kal'], k: [] });
    assert.equal(Nest.bundleSize(b), 3);
    assert.deepEqual(Nest.swapToggle(b, 'c', 'kal').b.c, [], 'druhé ťuknutí odebere');
    assert.deepEqual(Nest.swapItem(b, 'mech', 0).b.i, {});
    // Nejvýš 8 druhů předmětů
    let many = Nest.emptyBundle();
    for (const id of Nest.ITEM_IDS.slice(0, Nest.SWAP_KINDS_MAX)) many = Nest.swapItem(many, id, 1).b;
    const extra = Nest.swapItem(many, Nest.ITEM_IDS[Nest.SWAP_KINDS_MAX], 1);
    assert.match(extra.error, /nejvýš 8 druhů/);
    assert.equal(extra.b, many);
    for (const t of [extra.error]) assert.doesNotMatch(t, /…|\.\.\.$/);
});

test('co jde dát a kontrola nabídky', () => {
    const s = alice();
    const mine = Nest.swapMine(s, DAY);
    assert.equal(mine.f, 200);
    assert.deepEqual(mine.i, { mech: 5, vetvicky: 4 });
    assert.ok(mine.tvor.includes('kal') && mine.tvor.includes('solo'));
    assert.ok(mine.k.some(v => v.ref === 'sb:liga|2026-10#0'));
    assert.match(Nest.swapGiveCheck(s, {}, DAY), /aspoň jednu věc/);
    assert.match(Nest.swapGiveCheck(s, { f: 500 }, DAY), /nemáš všechno/);
    assert.match(Nest.swapGiveCheck(s, { i: { mech: 6 } }, DAY), /nemáš všechno/);
    assert.match(Nest.swapGiveCheck(s, { k: ['kr:solo:list'] }, DAY), /Poslední kartu/);
    assert.match(Nest.swapGiveCheck(s, { c: ['kal'], k: ['kr:kal:akvarel'] }, DAY), /i se všemi kartami/);
    assert.match(Nest.swapGiveCheck(s, { k: ['kr:kal:akvarel', 'kr:kal:list'] }, DAY), /aspoň jednu kartu/);
    assert.match(Nest.swapGiveCheck(s, { c: ['nikdo'] }, DAY), /vyměnit nedá/);
    assert.equal(Nest.swapGiveCheck(s, { f: 30, i: { mech: 2 }, c: ['kal'], k: ['sb:liga|2026-10#0'] }, DAY), '');
    // Přijetí: prázdné nevadí (dárek)
    assert.equal(Nest.swapGiveCheck(s, {}, DAY, 'accept'), '');
    assert.match(Nest.swapGiveCheck(s, { f: 900 }, DAY, 'accept'), /co kamarád chce/);
});

test('nabídka: klíč stejný na všech zařízeních, úschova po potvrzení a denní limit', () => {
    const s = alice();
    const give = { f: 30, i: { mech: 2 }, c: ['kal'], k: ['sb:liga|2026-10#0'] };
    const want = { f: 10, i: { vlna: 1 }, c: ['jeho'] };
    const p = Nest.prepareSwap(s, 'bob-id', give, want, DAY);
    assert.equal(p.ok, true);
    assert.match(p.key, /^s-[a-z0-9]+$/);
    assert.equal(p.key, Nest.prepareSwap(Nest.parse(JSON.parse(JSON.stringify(s))), 'bob-id', give, want, DAY).key);
    assert.notEqual(p.key, Nest.prepareSwap(s, 'bob-id', give, {}, DAY).key);
    assert.deepEqual(p.give.i, { mech: 2 });
    assert.equal(p.give.c[0].id, 'kal');
    assert.ok(p.give.c[0].key && p.give.k[0].key);
    assert.deepEqual(p.want, { f: 10, i: { vlna: 1 }, c: ['jeho'], k: [] });
    assert.equal(Nest.prepareSwap(s, 'bob-id', give, { i: { nic: 1 } }, DAY).ok, false);

    const row = { id: SID, to: 'Bobík', give: p.give, want: p.want, created_at: `${DAY}T10:00:00Z` };
    const out = Nest.swapOut(s, row, DAY, NOW);
    assert.equal(out.ok, true);
    const o = out.state;
    assert.equal(feathers(o), 170);
    assert.equal(items(o).mech, 3);
    assert.equal(o.c.kal.w, 'memory');
    assert.equal(o.c.kal.end, 'trade');
    assert.ok(Object.keys(o.kx || {}).length, 'karta v úschově');
    assert.equal(Nest.swapsToday(o, DAY), 1);
    // Podruhé (druhé zařízení) nic neubere
    const again = Nest.swapOut(o, row, DAY, NOW + 5);
    assert.equal(again.changed, false);
    assert.equal(feathers(again.state), 170);
    // Úschova přežije uložení
    const saved = Nest.parse(JSON.parse(JSON.stringify(o)));
    assert.equal(feathers(saved), 170);
    assert.deepEqual(saved.vb[SID], { d: DAY, o: 1, f: 30, i: { mech: 2 } });
    // Denní limit 3 nabídky
    const full = { ...saved, vb: { ...saved.vb, [SID2]: { d: DAY, o: 1 }, 'c0c0c0c0-1111-4222-8333-444455556666': { d: DAY, o: 1 } } };
    assert.match(Nest.prepareSwap(full, 'bob-id', { f: 1 }, {}, DAY).reason, /všechny 3 výměny/);
});

test('přijetí: kamarád dá, co se chce, a dostane nabídku; obě strany se srovnají jen jednou', () => {
    const a = alice();
    const p = Nest.prepareSwap(a, 'bob-id', { f: 30, i: { mech: 2 }, c: ['kal'], k: ['sb:liga|2026-10#0'] }, { f: 10, i: { vetvicky: 1 }, c: ['jeho'] }, DAY);
    const aOut = Nest.swapOut(a, { id: SID, to: 'Bobík', give: p.give, created_at: `${DAY}T08:00:00Z` }, DAY, NOW).state;
    // Server přidá náhledy (payload) toho, co jde z ruky do ruky
    const give = { ...p.give, c: [{ ...p.give.c[0], payload: Nest.prepareGift(a, 'kal', DAY).payload }], k: [{ ...p.give.k[0], payload: { v: 1, sp: 'sycek', s: 'kronika' } }] };
    const b = bob();
    const prep = Nest.swapAcceptPrep(b, { want: { f: 10, i: { vetvicky: 1 }, c: [{ id: 'jeho' }] } }, DAY);
    assert.equal(prep.ok, true);
    assert.equal(prep.back.c[0].id, 'jeho');
    assert.match(Nest.swapAcceptPrep(b, { want: { c: [{ id: 'nikdo' }] } }, DAY).reason, /už u tebe není/);
    assert.match(Nest.swapAcceptPrep(b, { want: { f: 9000 } }, DAY).reason, /co kamarád chce/);
    const back = { f: 10, i: { vetvicky: 1 }, c: [{ ...prep.back.c[0], payload: Nest.prepareGift(b, 'jeho', DAY).payload }], k: [] };
    const row = { id: SID, from: 'Alice', to: 'Bobík', give, want: { f: 10, i: { vetvicky: 1 }, c: [{ id: 'jeho' }] }, back, status: 'accepted', created_at: `${DAY}T08:00:00Z`, done_at: `${DAY}T09:00:00Z` };
    const got = Nest.swapAccepted(b, row, DAY, NOW + 10);
    assert.equal(got.ok, true);
    const bs = got.state;
    assert.equal(feathers(bs), 200 - 10 + 30);
    assert.equal(items(bs).vetvicky, 3);
    assert.equal(items(bs).mech, 7);
    assert.equal(bs.c.jeho.w, 'memory', 'tvor Bobíka odešel');
    assert.equal(got.got.c.length, 1, 'tvor od Alice přišel');
    assert.equal(bs.c[got.got.c[0]].sp, 'kalous');
    assert.equal(got.got.k.length, 1);
    assert.equal(bs.sb[got.got.k[0]].sp, 'sycek');
    // Podruhé nic
    const twice = Nest.swapAccepted(bs, row, DAY, NOW + 20);
    assert.equal(twice.changed, false);
    assert.equal(Nest.reconcileSwaps(bs, { acc: [row] }, DAY, NOW + 30).changed, false);
    // Druhé zařízení Bobíka bez přijetí dožene srovnáním
    const other = Nest.reconcileSwaps(b, { acc: [row] }, DAY, NOW + 40);
    assert.equal(feathers(other.state), feathers(bs));
    assert.equal(Object.keys(other.state.c).length, Object.keys(bs.c).length);
    // Alice: srovnání přinese to, co Bobík dal; podruhé nic
    const aRow = { ...row, back: { ...back } };
    const ra = Nest.reconcileSwaps(aOut, { out: [aRow] }, DAY, NOW + 50);
    assert.equal(ra.changed, true);
    assert.equal(feathers(ra.state), 170 + 10);
    assert.equal(items(ra.state).vetvicky, 5);
    assert.equal(ra.got.c.length, 1);
    assert.equal(ra.state.c[ra.got.c[0]].sp, 'sycek', 'Sýkorka od Bobíka přišla');
    assert.equal(Nest.reconcileSwaps(ra.state, { out: [aRow] }, DAY, NOW + 60).changed, false);
    // Druhé zařízení Alice, které o nabídce nevědělo: úschova i příjem najednou
    const fresh = Nest.reconcileSwaps(a, { out: [aRow] }, DAY, NOW + 70);
    assert.equal(feathers(fresh.state), 180);
    assert.equal(fresh.state.c.kal.w, 'memory');
});

test('odmítnutá, zrušená a propadlá nabídka se vrátí jednou, i po sloučení zařízení', () => {
    const a = alice();
    const p = Nest.prepareSwap(a, 'bob-id', { f: 30, i: { mech: 2 }, c: ['kal'], k: ['sb:liga|2026-10#0'] }, {}, DAY);
    const row = { id: SID, to: 'Bobík', give: p.give, want: {}, created_at: `${DAY}T08:00:00Z` };
    const o = Nest.swapOut(a, row, DAY, NOW).state;
    for (const status of ['declined', 'cancelled', 'expired']) {
        const r = Nest.reconcileSwaps(o, { out: [{ ...row, status }] }, DAY, NOW + 5);
        assert.equal(r.back, 1, status);
        assert.equal(feathers(r.state), 200);
        assert.equal(items(r.state).mech, 5);
        assert.notEqual(r.state.c.kal.w, 'memory', 'tvor je zpět');
        assert.ok(Nest.collectionList(r.state).some(x => x.key === 'liga|2026-10#0'), 'karta je zpět');
        const again = Nest.reconcileSwaps(r.state, { out: [{ ...row, status }] }, DAY, NOW + 9);
        assert.equal(again.changed, false);
        assert.equal(again.back, 0);
    }
    const r = Nest.reconcileSwaps(o, { out: [{ ...row, status: 'declined' }] }, DAY, NOW + 5).state;
    // Sloučení: zařízení s úschovou a zařízení s návratem
    const merged = Nest.merge(o, r);
    assert.equal(feathers(merged), 200);
    assert.equal(Nest.merge(r, o).vb[SID].z, DAY);
    // Nabídka, o které zařízení nevědělo a která se už vrátila: nic se neubere ani nepřidá
    const lost = Nest.reconcileSwaps(a, { out: [{ ...row, status: 'cancelled' }] }, DAY, NOW + 5);
    assert.equal(feathers(lost.state), 200);
    assert.equal(lost.state.c.kal.w, 'forest');
});

test('úschova vb: čištění, sloučení a zásoba', () => {
    const vb = Nest.cleanVb({ [SID]: { d: DAY, o: 1, f: 5, i: { mech: 1, nic: 3 } }, zly: { d: DAY }, [SID2]: { d: 'x' } });
    assert.deepEqual(vb, { [SID]: { d: DAY, o: 1, f: 5, i: { mech: 1 } } });
    const m = Nest.mergeVb({ [SID]: { d: DAY, f: 5, z: DAY } }, { [SID]: { d: DAY, f: 5 }, [SID2]: { d: DAY, i: { mech: 2 } } });
    assert.equal(m[SID].z, DAY);
    assert.deepEqual(Object.keys(m).sort(), [SID, SID2].sort());
    assert.deepEqual(Nest.vbHeld({ vb: m }), { f: 0, i: { mech: 2 } });
});

test('náhled strany a slovní popis', () => {
    const a = alice();
    const view = Nest.sideView(a, { f: 30, i: { mech: 2 }, c: [{ id: 'kal' }], k: [{ ref: 'sb:liga|2026-10#0' }] }, true);
    assert.equal(view.c[0].title, 'Hůhů');
    assert.equal(view.k.length, 1);
    const text = Nest.sideText(view);
    assert.match(text, /^30 peříček, 2× /);
    assert.match(text, /Hůhů, karta /);
    const foreign = Nest.sideView(a, { c: [{ id: 'cizi', payload: Nest.prepareGift(a, 'kal', DAY).payload }], k: [{ ref: 'kr:x:list', payload: { v: 1, sp: 'sycek', s: 'list' } }] });
    assert.equal(foreign.c[0].title, 'Hůhů');
    assert.equal(foreign.k.length, 1);
    assert.deepEqual(Nest.sideView(a, 'nesmysl'), { f: 0, i: [], c: [], k: [] });
    assert.doesNotMatch(text, /…|\.\.\.$/);
});
