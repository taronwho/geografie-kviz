// Hnízdo, oddíl 43 (docs/SOVICKA.md): posilovače a lékárnička v Tržnici za 80 peříček (prodej dál podle SELL_VALUE, posilovač
// jeden za den) a okno věci v Zásobě (nest-zasoba-ui.js): každá věc má popis, k čemu je, a akci, kde nějaká je.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const ZasobaUi = require('../nest-zasoba-ui.js');
const { readSource } = require('./source-read.js');

const D0 = '2026-11-01';
const at = (n) => Nest.addDays(D0, n);
const fresh = () => Nest.acceptOffer(Nest.emptyState('dev1'), D0, 1).state;
const give = (state, items, key = 'test|dar', day = D0, f = 0) => { const s = JSON.parse(JSON.stringify(state)); s.g[key] = { d: day, i: items, ...(f ? { f } : {}) }; return s; };
const BOOSTS = ['zlaty-pamlsek', 'vitaminy', 'teply-kamen'];

test('lékárnička a posilovače jsou v Tržnici za 80, babička sova ne', () => {
    for (const id of ['lekarnicka', ...BOOSTS]) {
        assert.equal(Nest.ITEMS[id].price, 80, id);
        assert.equal(Nest.ITEMS[id].tier, 'better', id);
        assert.ok(Nest.MARKET_ITEMS.includes(id) && Nest.marketItems('2026-12-11').includes(id), id);
    }
    assert.ok(!Nest.MARKET_ITEMS.includes('pomocnik-babicka-sova'));
    for (const id of ['vetvicky', 'mech', 'vlna']) assert.ok(!Nest.MARKET_ITEMS.includes(id), id);
});

test('prodej zůstává podle SELL_VALUE: lékárnička 18, posilovače 14, koupit a prodat se nevyplatí', () => {
    assert.equal(Nest.itemSellPrice('lekarnicka'), 18);
    for (const id of BOOSTS) assert.equal(Nest.itemSellPrice(id), 14, id);
    for (const id of Nest.MARKET_ITEMS) assert.ok(Nest.itemSellPrice(id) < Nest.ITEMS[id].price, id);
});

test('nákup posilovače za 80 peříček, dát jde dál jen jeden za den', () => {
    const egg = give(fresh(), {}, 'test|f', D0, 200);
    const before = Nest.balance(egg).feathers;
    const one = Nest.buyItem(egg, 'teply-kamen', D0);
    assert.ok(one.ok, one.reason);
    const two = Nest.buyItem(one.state, 'teply-kamen', D0);
    assert.ok(two.ok, two.reason);
    assert.equal(Nest.balance(two.state).feathers, before - 160);
    assert.equal(Nest.balance(two.state).items['teply-kamen'], 2);
    const three = Nest.buyItem(two.state, 'teply-kamen', D0);
    assert.equal(three.ok, before - 160 >= 80, 'na třetí stačí jen s dost peříčky');
    const used = Nest.boost(two.state, at(1), 'teply-kamen');
    assert.ok(used.ok, used.reason);
    assert.equal(Nest.boost(used.state, at(1), 'teply-kamen').ok, false, 'jeden posilovač za den');
    assert.ok(Nest.boost(used.state, at(2), 'teply-kamen').ok, 'zítra zase');
    // Málo peříček: nekoupí
    assert.equal(Nest.buyItem(fresh(), 'lekarnicka', D0).ok, Nest.balance(fresh()).feathers >= 80);
});

test('každá věc má popis, k čemu je, bez tří teček', () => {
    for (const id of Nest.ITEM_IDS) {
        const item = Nest.ITEMS[id];
        assert.ok(typeof item.note === 'string' && item.note.length >= 10, `${id} má note`);
        const text = ZasobaUi.purpose(Nest, id);
        assert.ok(text.startsWith(item.note), id);
        assert.doesNotMatch(text, /…|\.\.\./, id);
        const lines = text.split(/(?<=\.) /);
        assert.equal(new Set(lines).size, lines.length, `${id}: žádná věta dvakrát`);
    }
    assert.match(ZasobaUi.purpose(Nest, 'zizalky'), /Splní potřebu Hlad \(Nakrmit\)\./);
    assert.match(ZasobaUi.purpose(Nest, 'mysi-susenka'), /peříčko navíc/);
    assert.match(ZasobaUi.purpose(Nest, 'bylinkovy-caj'), /Bolení bříška poznáš takhle: Drží se za bříško/);
    assert.match(ZasobaUi.purpose(Nest, 'olejnicka'), /jen pro robota/);
    assert.match(ZasobaUi.purpose(Nest, 'venecek'), /Víc, Výzdoba/);
    assert.equal(ZasobaUi.purpose(Nest, 'nesmysl'), '');
});

test('okno věci: druh, cena v Tržnici a akce podle toho, co je v hnízdě', () => {
    const egg = { hatched: false, tabs: ['teplo', 'leky', 'posily'] };
    const young = { hatched: true, tabs: ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda', 'leky', 'posily'] };
    let d = ZasobaUi.detail(Nest, 'teply-kamen', 2, egg, '2026-12-11');
    assert.deepEqual([d.name, d.n, d.tier, d.price, d.action && d.action.kind], ['Teplý kámen', 2, 'Vzácná věc', 80, 'boost']);
    assert.equal(ZasobaUi.detail(Nest, 'teply-kamen', 2, young).action, null, 'mláděti teplý kámen nepomůže');
    assert.equal(ZasobaUi.detail(Nest, 'vitaminy', 1, young).action.kind, 'boost');
    assert.equal(ZasobaUi.detail(Nest, 'vitaminy', 1, null).action, null, 'prázdné hnízdo');
    d = ZasobaUi.detail(Nest, 'zizalky', 3, young);
    assert.deepEqual(d.action, { kind: 'tab', tab: 'hlad', label: 'Použít' });
    assert.equal(ZasobaUi.detail(Nest, 'zizalky', 3, egg).action, null, 'vejce se nekrmí');
    assert.deepEqual(ZasobaUi.detail(Nest, 'lekarnicka', 1, egg).action, { kind: 'tab', tab: 'leky', label: 'Použít' });
    assert.equal(ZasobaUi.detail(Nest, 'decka', 1, egg).action.tab, 'teplo');
    assert.equal(ZasobaUi.detail(Nest, 'pomocnik-babicka-sova', 1, null).action.kind, 'sit');
    assert.equal(ZasobaUi.detail(Nest, 'venecek', 1, null).action.kind, 'decor');
    d = ZasobaUi.detail(Nest, 'vetvicky', 4, young);
    assert.deepEqual([d.tier, d.price, d.action], ['Materiál na stavbu', 0, null]);
    assert.equal(ZasobaUi.detail(Nest, 'pomocnik-babicka-sova', 1, null).price, 0);
    // Sezónní ozdoba mimo sezónu: v Tržnici teď není, cena se neukáže
    assert.equal(ZasobaUi.detail(Nest, 'hvezdicky', 1, null, '2026-07-01').price, 0);
    assert.equal(ZasobaUi.detail(Nest, 'hvezdicky', 1, null, '2026-12-24').price, Nest.ITEMS.hvezdicky.price);
    assert.equal(ZasobaUi.detail(Nest, 'nesmysl', 1, null), null);
    for (const id of Nest.ITEM_IDS) assert.ok(ZasobaUi.TIER_LABEL[Nest.ITEMS[id].tier], `${id}: druh`);
});

test('Zásoba: tlačítka věcí a okno věci v nest-zasoba-ui.js, Tržnice má Lékárnu s posilovači', () => {
    const ui = readSource('nest-ui.js');
    assert.match(ui, /data-zasoba-item="\$\{id\}"/);
    assert.match(ui, /data-zasoba-detail=/);
    assert.match(ui, /ZasobaUi\.create\(/);
    assert.match(ui, /\{ id: 'leky', label: 'Lékárna', art: 'zalozka-leky', has: \(item\) => Boolean\(item\.cure \|\| item\.boost \|\| item\.forget\) \}/);
    assert.match(ui, /item\.tier === 'better' \? ' hn-rare' : item\.cure \? ' hn-cure-ring'/);
    assert.doesNotMatch(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'nest-zasoba-ui.js'), 'utf8'), /style="/, 'CSP');
});

test('oddíl 138: posouvaný seznam se vrátí na místo, jiná kategorie začíná nahoře, prolnutí na konci zmizí', () => {
    const fake = (room) => {
        const el = { scrollHeight: 200 + room, clientHeight: 200, scrollTop: 0, isConnected: true, vars: {}, on: {} };
        el.style = { setProperty: (name, value) => { el.vars[name] = value; } };
        el.addEventListener = (name, run) => { el.on[name] = run; };
        el.to = (top) => { el.scrollTop = top; el.on.scroll(); };
        return el;
    };
    const memo = { key: '', top: 0 };
    const food = fake(300);
    ZasobaUi.watchList(food, memo, 'jidlo');
    assert.deepEqual([food.scrollTop, food.vars['--hn-fade']], [0, '28px']);
    food.to(290);
    assert.equal(food.vars['--hn-fade'], '10px', 'ke konci se prolnutí ztrácí');
    food.to(300);
    assert.equal(food.vars['--hn-fade'], '0px');
    // Překreslení po koupi: stejné místo. Dobíhající posun vyměněného seznamu místo nepřepíše
    const again = fake(300);
    ZasobaUi.watchList(again, memo, 'jidlo');
    food.isConnected = false;
    food.to(0);
    assert.deepEqual([again.scrollTop, memo.top], [300, 300]);
    // Kratší seznam (prodaná věc zmizela) dojede jen na svůj konec a dál platí ten
    const shorter = fake(40);
    let y = 0;
    Object.defineProperty(shorter, 'scrollTop', { get: () => y, set: (value) => { y = Math.min(40, value); } });
    ZasobaUi.watchList(shorter, memo, 'jidlo');
    assert.deepEqual([shorter.scrollTop, memo.top], [40, 40]);
    const toys = fake(0);
    ZasobaUi.watchList(toys, memo, 'hracky');
    assert.deepEqual([toys.scrollTop, memo.top, toys.vars['--hn-fade']], [0, 0, '0px'], 'jiná kategorie nahoře, krátký seznam bez prolnutí');
});
