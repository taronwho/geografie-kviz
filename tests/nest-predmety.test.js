// Druhá várka předmětů Hnízda (nest-predmety.js, docs/sovicka/138-nove-predmety.md): seznam, výchova, kdo co nejí, druhé oblíbené jídlo,
// hodnota odměn za hry, nabídka dne v Tržnici, Bylinka zapomnění a věci, které patří jen hráči (Zlatý glóbus)
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Predmety = require('../nest-predmety.js');
const ZasobaUi = require('../nest-zasoba-ui.js');

const DAY = '2026-12-28';
const NOW = Date.parse(`${DAY}T10:00:00Z`);
const NEW = Object.keys(Predmety.ITEMS);
const byNeed = (need) => NEW.filter(id => Predmety.ITEMS[id].need === need);
const ago = (n) => Nest.addDays(DAY, -n);
const being = (sp, over = {}) => ({
    eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(40), hatched: ago(33), grown: [], gn: 10, name: 'Zrnko', w: 'nest', at: 1, fv: {}, done: {}, pk: {}, sick: {}, cure: {}, ...over
});
const player = (c, items = {}, f = 500) => Nest.parse({ v: Nest.VERSION, seed: 'zkouska', start: ago(60), c: { t1: c }, x: {}, g: { 'test|start': { d: ago(5), f, i: items } }, dev: {}, st: {} });

test('seznam: 12 jídel, 12 hraček, 2 na koupání, 2 na spaní, 7 ozdob, Bylinka a Zlatý glóbus; ceny jako dnešní věci', () => {
    assert.deepEqual([byNeed('hlad').length, byNeed('nalada').length, byNeed('cistota').length, byNeed('odpocinek').length], [12, 12, 2, 2]);
    for (const id of NEW) {
        const item = Nest.ITEMS[id];
        assert.equal(item, Predmety.ITEMS[id], `${id} je v ITEMS`);
        assert.match(id, /^[a-z]+(-[a-z]+)*$/);
        assert.ok(item.name && /[.?!]$/.test(item.note), id);
        if (item.need) assert.ok(item.price >= 6 && item.price <= 9 && item.tier === 'basic', `${id}: cena ${item.price}`);
        if (item.need === 'hlad' || item.need === 'nalada') assert.ok(item.likes, `${id}: 4. pád pro „má nejradši“`);
        if (item.deco && !item.bound) assert.ok(item.price >= 20 && item.price <= 30 && item.keep, `${id}: výzdoba`);
        assert.doesNotMatch(`${item.name} ${item.note}`, /těl|\+1|;/i, id);
    }
    const herb = Nest.ITEMS['bylinka-zapomneni'];
    const others = Nest.ITEM_IDS.filter(id => id !== 'bylinka-zapomneni').map(id => Nest.ITEMS[id].price || 0);
    assert.ok(herb.price > Math.max(...others), 'Bylinka je nejdražší věc v Tržnici');
});

test('každé jídlo a každá hračka něco posílí: jídlo šest a šest, každou schopnost učí aspoň tři hračky', () => {
    const count = (map, ids) => ids.reduce((sum, id) => ({ ...sum, [map[id]]: (sum[map[id]] || 0) + 1 }), {});
    assert.deepEqual(count(Nest.FOOD_BODY, byNeed('hlad')), { a: 6, h: 6 });
    assert.deepEqual(count(Nest.TOY_SKILL, byNeed('nalada')), { r: 1, l: 2, s: 1, p: 2, b: 3, c: 3 });
    const all = count(Nest.TOY_SKILL, Object.keys(Nest.TOY_SKILL));
    assert.deepEqual(all, { r: 3, l: 4, s: 3, p: 3, b: 3, c: 3 });
    for (const id of Nest.ITEM_IDS) {
        const { need, tone } = Nest.ITEMS[id];
        assert.equal(Boolean(ZasobaUi.givesOf(Nest, id)), (need === 'hlad' && !tone) || need === 'nalada', id);
    }
    // Popis schopnosti jmenuje všechny hračky, které ji učí
    for (const [skill, info] of Object.entries(Nest.SKILL_INFO)) for (const [toy, s] of Object.entries(Nest.TOY_SKILL)) {
        if (s === skill) assert.ok(info.from.includes(Nest.ITEMS[toy].name), `${skill}: ${toy}`);
    }
    // Věta v okně věci má u starých i nových věcí stejný tvar (oddíl 135)
    for (const id of [...Object.keys(Nest.FOOD_BODY), ...Object.keys(Nest.TOY_SKILL)]) {
        assert.match(ZasobaUi.purpose(Nest, id), /(^|\. )(V Karetním duelu posílí (útok|výdrž)|Učí schopnost (Rychlost|Lov|Uspávání|Pomoc|Ochrana|Léčení) do Karetního duelu)\.( |$)/, id);
    }
});

test('kdo co nejí: přísní býložravci bez masa, dravci bez rostlin, robot bez všeho, ostatní ochutnají', () => {
    for (const sp of [...Predmety.BYLOZRAVCI, ...Predmety.MASOZRAVCI]) assert.ok(Nest.SPECIES[sp], sp);
    assert.equal(Nest.fitsSpecies('losos', 'zelvicka'), false);
    assert.equal(Nest.fitsSpecies('jahody', 'zelvicka'), true);
    assert.equal(Nest.fitsSpecies('hrozny', 'tarantule'), false);
    assert.equal(Nest.fitsSpecies('kobylky', 'tarantule'), true);
    assert.ok(byNeed('hlad').every(id => !Nest.fitsSpecies(id, 'robot')), 'robot jí jen olej');
    assert.ok(byNeed('hlad').every(id => Nest.fitsSpecies(id, 'sycek')));
    const s = player(being('zelvicka'), { losos: 1 });
    const no = Nest.care(s, DAY, 'hlad', 'losos', NOW);
    assert.deepEqual([no.ok, no.reason], [false, Nest.onlyText('losos', 'zelvicka')]);
    assert.match(no.reason, /nejí/);
    // Každý druh má dost jídla na obojí, ať jde vychovat, jak hráč chce (robot jí jen olejíček, u něj rozhoduje volba)
    for (const sp of Nest.SPECIES_IDS) if (sp !== 'robot') for (const kind of ['a', 'h']) {
        assert.ok(Object.keys(Nest.FOOD_BODY).some(id => Nest.FOOD_BODY[id] === kind && Nest.fitsSpecies(id, sp)), `${sp}: jídlo na ${kind}`);
    }
});

test('druhé oblíbené jídlo: stará zůstala, tvor ho opravdu jí, objev se pamatuje zvlášť a bonus je nejvýš jednou za den', () => {
    assert.ok(Object.keys(Nest.FAVS2).length >= 30);
    for (const [sp, { id, fact }] of Object.entries(Nest.FAVS2)) {
        assert.ok(Nest.SPECIES[sp] && Predmety.ITEMS[id] && Predmety.ITEMS[id].need === 'hlad', sp);
        assert.ok(Nest.fitsSpecies(id, sp), `${sp} jí ${id}`);
        assert.notEqual(Nest.favOf(sp, 'hlad'), id, sp);
        assert.ok(fact.length > 40 && fact.length <= 170 && /[.!]$/.test(fact), `${sp}: ${fact.length} znaků`);
        assert.equal(Nest.favFact(sp, id), fact);
    }
    assert.equal(Nest.favOf('tucnak', 'hlad'), 'rybicka', 'první oblíbené se nemění');
    const s = player(being('tucnak'), { sardinky: 2, rybicka: 2 });
    const first = Nest.care(s, DAY, 'hlad', 'sardinky', NOW);
    assert.ok(first.ok, first.reason);
    assert.deepEqual([first.fav, first.found], [true, true]);
    assert.deepEqual(Nest.favsKnown(first.state.c.t1), { hlad2: 'sardinky' });
    const second = Nest.care(first.state, DAY, 'hlad', 'rybicka', NOW + 1);
    const bonus = (state) => Object.values(state.g).filter(g => g.f === Nest.FAV_BONUS).length;
    if (second.ok) assert.ok(bonus(second.state) <= bonus(first.state), 'bonus nejvýš jednou za den');
    assert.deepEqual(Object.keys(Nest.parse(JSON.parse(JSON.stringify(first.state))).c.t1.fv), ['hlad2'], 'objev přežije uložení');
    assert.equal(Nest.favTotal('tucnak'), Nest.FAV_NEEDS.filter(need => Nest.favOf('tucnak', need)).length + 1);
});

test('odměny za hry: pestřejší, ne větší (průměrná hodnota věci i podíl skupin jako dřív)', () => {
    // Stav před 27. 12. 2026
    const OLD = {
        retezovka: 6, tajemna: 6, razeni: 7, vahy: 6.375, 'hadej-co': 6, 'hadej-kde': 6.125, skladacka: 6.5, basic: 6.214, food: 6.5
    };
    const sum = (pool, fn = () => 1) => pool.reduce((n, [id, w]) => n + w * fn(id), 0);
    for (const [key, pool] of Object.entries(Predmety.GAME_ITEMS)) {
        for (const [id] of pool) assert.ok(Nest.ITEMS[id] && Nest.ITEMS[id].tier === 'basic' && !Nest.ITEMS[id].only, `${key}: ${id}`);
        const mean = sum(pool, id => Nest.ITEMS[id].price) / sum(pool);
        assert.ok(OLD[key] && Math.abs(mean - OLD[key]) / OLD[key] < 0.08, `${key}: průměr ${mean.toFixed(2)}, dřív ${OLD[key]}`);
    }
    const share = (need) => sum(Predmety.GAME_ITEMS.basic.filter(([id]) => Nest.ITEMS[id].need === need)) / sum(Predmety.GAME_ITEMS.basic);
    for (const [need, part] of [['hlad', 6], ['cistota', 3], ['nalada', 3], ['odpocinek', 2]]) assert.ok(Math.abs(share(need) - part / 14) < 0.001, need);
    for (const id of Predmety.SPECIES_ITEMS) assert.ok(Nest.ITEMS[id], id);
    const all = [...Object.values(Predmety.GAME_ITEMS).flat().map(([id]) => id), ...Predmety.SPECIES_ITEMS];
    assert.ok(!all.includes('bylinka-zapomneni') && !all.includes('zlaty-globus'), 'vzácné věci do odměn nepřibyly');
});

test('nabídka dne: tři různé věci, pro všechny stejné, celá skupina se vystřídá a nic se neopakuje dva dny po sobě', () => {
    const seen = [new Set(), new Set(), new Set()];
    let last = [];
    for (let i = 0; i < 120; i++) {
        const day = Nest.addDays(DAY, i);
        const offer = Nest.dayOffer(day);
        assert.deepEqual(offer, Nest.dayOffer(day), 'stejný den, stejná nabídka');
        assert.equal(new Set(offer).size, 3, day);
        offer.forEach((id, k) => {
            const item = Nest.ITEMS[id];
            assert.ok(item.price && !item.only && !item.season && !item.tone && !item.cure && !item.boost && !item.forget, id);
            assert.notEqual(id, last[k], `${day}: dvakrát po sobě`);
            seen[k].add(id);
        });
        assert.deepEqual([Nest.ITEMS[offer[0]].need, Nest.ITEMS[offer[1]].need], ['hlad', 'nalada']);
        last = offer;
    }
    assert.ok(byNeed('hlad').every(id => seen[0].has(id)), 'každé nové jídlo se vystřídá');
    assert.ok(byNeed('nalada').every(id => seen[1].has(id)), 'každá nová hračka se vystřídá');
    assert.deepEqual(Nest.dayOffer('nesmysl'), []);
    // Asi o desetinu levnější, vždy aspoň o 1 peříčko, a hned prodat se to nikdy nevyplatí. Mimo nabídku běžná cena
    for (const one of Nest.MARKET_ITEMS.filter(x => seen.some(set => set.has(x)))) {
        let d = DAY;
        while (!Nest.dayOffer(d).includes(one)) d = Nest.addDays(d, 1);
        const price = Nest.priceOf(one, d);
        assert.ok(price <= Nest.ITEMS[one].price - 1 && price >= Nest.ITEMS[one].price * 0.8, `${one}: ${price}`);
        assert.ok(Nest.itemSellPrice(one) < price, `${one}: prodej ${Nest.itemSellPrice(one)}, nákup ${price}`);
        assert.equal(Nest.priceOf(one, Nest.addDays(d, 1)), Nest.ITEMS[one].price);
    }
    const id = Nest.dayOffer(DAY)[0];
    const s = player(being('sycek'));
    const r = Nest.buyItem(s, id, DAY);
    assert.equal(Nest.balance(s).feathers - Nest.balance(r.state).feathers, Nest.priceOf(id, DAY));
});

test('Zlatý glóbus patří jen hráči: nekoupí se, neprodá, nedaruje, nevymění ani nedá do ceny', () => {
    const id = Nest.NALEZY_REWARD;
    assert.ok(Nest.ITEMS[id].bound && Nest.DECO_IDS.includes(id));
    assert.ok(!Nest.ITEM_IDS.includes(id) && !Nest.MARKET_ITEMS.includes(id));
    const s = Nest.parse({ ...player(being('sycek', { gn: 80 })), nl: { f: Object.fromEntries(Nest.NALEZY_IDS.map(one => [one, { d: ago(3), c: 't1' }])), d: [] } });
    assert.equal(Nest.balance(s).items[id], 1, 'plná vitrína');
    assert.equal(Nest.buyItem(s, id, DAY).ok, false);
    assert.equal(Nest.sellItem(s, id, 1, DAY, NOW).ok, false);
    assert.ok(!Nest.sellList(s).some(one => one.id === id));
    assert.deepEqual(Nest.cleanBox({ f: 5, i: { [id]: 1, brouci: 1 } }).i, { brouci: 1 });
    assert.equal(Nest.cleanPrice({ f: 5, i: { [id]: 1 } }), null);
    // Bylinka se obchoduje jako jiná věc
    assert.ok(Nest.cleanPrice({ f: 5, i: { 'bylinka-zapomneni': 1 } }));
    assert.deepEqual(Nest.cleanBox({ i: { 'bylinka-zapomneni': 1 } }).i, { 'bylinka-zapomneni': 1 });
    assert.ok(Nest.sellItem(player(being('sycek'), { 'bylinka-zapomneni': 1 }), 'bylinka-zapomneni', 1, DAY, NOW).ok);
    assert.ok(Nest.itemSellPrice('bylinka-zapomneni') < Nest.ITEMS['bylinka-zapomneni'].price);
});

test('Bylinka zapomnění: jen dospělému s hotovou výchovou, spotřebuje se až s volbou, zavřené okno nic nebere', () => {
    const adult = (over = {}) => being('sycek', { gn: 80, adult: ago(4), vy: { t: 'a', s: 'r' }, ...over });
    const s = player(adult(), { 'bylinka-zapomneni': 2 });
    assert.deepEqual(Nest.forgetInfo(s, 't1'), { t: 'a', s: 'r', n: 0, have: 2 });
    const same = Nest.forgetVychova(s, 't1', { t: 'a', s: 'r' });
    assert.deepEqual([same.ok, same.state], [false, s], 'totéž se nevybírá a nic se nezapíše');
    for (const bad of [null, {}, { t: 'h' }, { t: 'x', s: 'l' }]) assert.equal(Nest.forgetVychova(s, 't1', bad).state, s);
    const done = Nest.forgetVychova(s, 't1', { t: 'h', s: 'l' });
    assert.ok(done.ok, done.reason);
    const vy = (state) => { const { t, s, n } = state.c.t1.vy; return { t, s, n }; };
    assert.deepEqual(vy(done.state), { t: 'h', s: 'l', n: 1 });
    assert.equal(Nest.balance(done.state).items['bylinka-zapomneni'], 1);
    assert.deepEqual(Nest.duelVychova(done.state.c.t1, 't1'), { t: 'h', s: 'l' });
    assert.deepEqual(vy(Nest.parse(JSON.parse(JSON.stringify(done.state)))), { t: 'h', s: 'l', n: 1 }, 'přežije uložení');
    const again = Nest.forgetVychova(done.state, 't1', { t: 'h', s: 's' });
    assert.deepEqual(vy(again.state), { t: 'h', s: 's', n: 2 });
    const out = Nest.forgetVychova(again.state, 't1', { t: 'a', s: 's' });
    assert.deepEqual([out.ok, out.state], [false, again.state], 'bez Bylinky nic');
    assert.match(out.reason, /Bylinku zapomnění nemáš/);
    // Kdo ji nepotřebuje
    assert.equal(Nest.forgetInfo(player(being('sycek', { gn: 30 }), { 'bylinka-zapomneni': 1 }), 't1'), null, 'mládě');
    assert.equal(Nest.forgetInfo(player(adult({ vy: undefined }), { 'bylinka-zapomneni': 1 }), 't1'), null, 'dospělý ze starší verze ještě nevybral');
    assert.equal(Nest.forgetInfo(s, 'nikdo'), null);
    assert.equal(Nest.forgetVychova(s, 'nikdo', { t: 'h', s: 'l' }).ok, false);
});

test('Bylinka na dvou zařízeních: novější volba vyhraje, dvě různé volby dají na obou stejný výsledek a nesmíchají se', () => {
    const base = player(being('sycek', { gn: 80, adult: ago(4), vy: { t: 'a', s: 'r' } }), { 'bylinka-zapomneni': 2 });
    const merge = (a, b) => [Nest.merge(a, b, DAY), Nest.merge(b, a, DAY)].map(state => { const { t, s, n } = state.c.t1.vy; return { t, s, n }; });
    const pick = (t, s) => Nest.forgetVychova(base, 't1', { t, s }).state;
    const [p, q] = merge(pick('h', 'l'), base);
    assert.deepEqual([p, q], [{ t: 'h', s: 'l', n: 1 }, { t: 'h', s: 'l', n: 1 }]);
    const [u, v] = merge(pick('h', 'l'), pick('a', 's'));
    assert.deepEqual(u, v);
    assert.ok(['hl', 'as'].includes(u.t + u.s), 'jedna ze dvou voleb, ne směs');
});
