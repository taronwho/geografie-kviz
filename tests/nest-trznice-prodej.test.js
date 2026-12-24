// Hnízdo, oddíl 36 (docs/SOVICKA.md): prodej věcí ze zásoby v Tržnici. Cena 70 % nákupní (zaokrouhleně, aspoň 1 peříčko), věci,
// které se koupit nedají, podle SELL_VALUE, materiál 2 za kus. Koupit a hned prodat se nevyplatí. Odměna pod jedinečným klíčem
// trhp|<zařízení>|<čas>, sloučení dvou zařízení nic nezdvojí. Ozdoba, která visí, se prodá jen se sundáním.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');

const DAY = '2026-12-06';
const NOW = 1765000000000;
const ago = (n) => Nest.addDays(DAY, -n);
const player = (items, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'prodej', start: ago(100), offer: { n: 0, next: '' }, c: {},
    x: {}, g: { 'test|start': { d: ago(2), f: 100, i: items } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dprodej', play: { d: '', n: 0 }, ...extra
});
const feathers = (s) => Nest.balance(s).feathers;
const count = (s, id) => Nest.balance(s).items[id] || 0;

test('ceny: 70 % nákupní ceny, aspoň 1, nekupitelné podle hodnoty, materiál 2', () => {
    for (const id of Object.keys(Nest.ITEMS)) {
        const item = Nest.ITEMS[id];
        const price = Nest.itemSellPrice(id);
        if (item.mat) { assert.equal(price, Nest.MAT_SELL, id); continue; }
        if (item.price) {
            assert.equal(price, Math.max(1, Math.round((Nest.SELL_VALUE[id] || item.price) * Nest.SELL_RATE)), id);
            assert.ok(price < item.price, `${id}: koupit a prodat se nevyplatí`);
        }
        assert.ok(price >= 0, id);
    }
    assert.equal(Nest.itemSellPrice('lekarnicka'), 18);
    for (const id of ['zlaty-pamlsek', 'vitaminy', 'teply-kamen']) assert.equal(Nest.itemSellPrice(id), 14, id);
    assert.equal(Nest.itemSellPrice('pomocnik-babicka-sova'), 28);
    assert.equal(Nest.itemSellPrice('vetvicky'), 2);
    assert.equal(Nest.itemSellPrice('nesmysl'), 0);
});

test('prodej ubere kusy a přidá peříčka, víc než mám ani nula nejde', () => {
    const s = player({ vetvicky: 5, lekarnicka: 1 });
    const before = feathers(s);
    const r = Nest.sellItem(s, 'vetvicky', 3, DAY, NOW);
    assert.equal(r.ok, true);
    assert.equal(r.feathers, 6);
    assert.equal(count(r.state, 'vetvicky'), 2);
    assert.equal(feathers(r.state), before + 6);
    assert.match(r.key, /^trhp\|dprodej\|[a-z0-9]+$/);
    assert.equal(count(s, 'vetvicky'), 5, 'vstupní stav se nemění');
    for (const n of [0, -1, 6, 1.5, 'x']) assert.equal(Nest.sellItem(s, 'vetvicky', n, DAY, NOW).ok, n === 1.5, String(n));
    assert.equal(Nest.sellItem(s, 'boruvky', 1, DAY, NOW).ok, false, 'co nemám, neprodám');
    assert.equal(Nest.sellItem(s, 'nesmysl', 1, DAY, NOW).ok, false);
    // Seznam: co mám, s cenou za kus
    const list = Nest.sellList(r.state);
    assert.deepEqual(list.map(x => x.id).sort(), ['lekarnicka', 'vetvicky']);
    assert.ok(list.every(x => x.price > 0 && x.n > 0));
});

test('dva prodeje ve stejné milisekundě mají různé klíče', () => {
    const s = player({ vetvicky: 5 });
    const a = Nest.sellItem(s, 'vetvicky', 1, DAY, NOW);
    const b = Nest.sellItem(a.state, 'vetvicky', 1, DAY, NOW);
    assert.notEqual(a.key, b.key);
    assert.equal(feathers(b.state), feathers(s) + 4);
    assert.equal(count(b.state, 'vetvicky'), 3);
});

test('sloučení dvou zařízení: peříčka i úbytek věcí jen jednou', () => {
    const s = player({ vetvicky: 5 });
    const sold = Nest.sellItem(s, 'vetvicky', 2, DAY, NOW).state;
    const merged = Nest.merge(sold, JSON.parse(JSON.stringify(sold)));
    assert.equal(feathers(merged), feathers(sold));
    assert.equal(count(merged, 'vetvicky'), 3);
    // Stejný stav z druhého zařízení (jiné me) prodá svůj kus: obě odměny i oba úbytky platí
    const other = Nest.parse({ ...JSON.parse(JSON.stringify(s)), me: 'djine' });
    const sold2 = Nest.sellItem(other, 'vetvicky', 1, DAY, NOW).state;
    const both = Nest.merge(sold, sold2);
    assert.equal(count(both, 'vetvicky'), 2);
    assert.equal(feathers(both), feathers(s) + 6);
    assert.equal(feathers(Nest.merge(both, sold)), feathers(both), 'opakované sloučení nic nepřidá');
});

test('ozdoba, která visí: bez sundání se neprodá, se sundáním zmizí z hnízda', () => {
    const s = player({ venecek: 1 }, { dz: { 'nest|vlevo': 'venecek' } });
    assert.equal(Nest.sellList(s)[0].placed, true);
    const no = Nest.sellItem(s, 'venecek', 1, DAY, NOW);
    assert.equal(no.ok, false);
    assert.match(no.reason, /je v hnízdě/);
    const yes = Nest.sellItem(s, 'venecek', 1, DAY, NOW, { takeDown: true });
    assert.equal(yes.ok, true);
    assert.equal(yes.feathers, Math.round(Nest.ITEMS.venecek.price * 0.7));
    assert.ok(!yes.state.dz || !Object.values(yes.state.dz).includes('venecek'));
    assert.equal(count(yes.state, 'venecek'), 0);
});

test('koupit a hned prodat se nevyplatí', () => {
    const s = player({});
    const id = Object.keys(Nest.ITEMS).find(k => Nest.ITEMS[k].price >= 10 && !Nest.ITEMS[k].season && !Nest.ITEMS[k].deco);
    const buy = Nest.buyItem(s, id, DAY);
    assert.equal(buy.ok, true, buy.reason);
    const sell = Nest.sellItem(buy.state, id, 1, DAY, NOW);
    assert.equal(sell.ok, true);
    assert.ok(feathers(sell.state) < feathers(s));
});

test('tentýž poslední kus prodaný na dvou zařízeních: zásoba po sloučení není pod nulou a dluh nesežere další odměny', () => {
    const s = player({ lekarnicka: 1, vetvicky: 2 });
    const one = Nest.sellItem(s, 'lekarnicka', 1, DAY, NOW).state;
    const other = Nest.parse({ ...JSON.parse(JSON.stringify(s)), me: 'djine' });
    const two = Nest.sellItem(other, 'lekarnicka', 1, DAY, NOW + 5).state;
    const merged = Nest.merge(one, two);
    assert.equal(count(merged, 'lekarnicka'), 0);
    assert.equal(Nest.stockOf(merged).items.lekarnicka, 0, 'nepočítá se pod nulou');
    assert.equal(feathers(merged), feathers(s) + 2 * Nest.itemSellPrice('lekarnicka'), 'peříčka za oba prodeje zůstanou');
    assert.deepEqual(merged.sf, { lekarnicka: 1 });
    assert.equal(count(merged, 'vetvicky'), 2, 'jiné věci se nemění');
    // Další lékárnička je hned celá k dispozici (žádný dluh)
    const more = Nest.parse({ ...JSON.parse(JSON.stringify(merged)), g: { ...merged.g, 'test|dalsi': { d: DAY, f: 0, i: { lekarnicka: 1 } } } });
    assert.equal(count(more, 'lekarnicka'), 1);
    // Obě zařízení sloučila samostatně (každé si vyrovnání spočítalo samo): po dalším sloučení se nevyrovná dvakrát
    const mergedB = Nest.merge(two, one);
    const again = Nest.merge(merged, mergedB);
    assert.deepEqual(again.sf, { lekarnicka: 1 });
    assert.equal(count(again, 'lekarnicka'), 0);
    assert.equal(count(Nest.merge(more, mergedB), 'lekarnicka'), 1);
    assert.deepEqual(Nest.parse(JSON.parse(JSON.stringify(again))).sf, { lekarnicka: 1 }, 'vyrovnání projde uložením');
    // Bez souběhu se nic nevyrovnává
    assert.equal(Nest.merge(one, JSON.parse(JSON.stringify(one))).sf, undefined);
});
