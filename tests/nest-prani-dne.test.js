'use strict';
// Přání dne (docs/sovicka/137-prani-dne.md): kdo si přeje a co, stálost přes den, výchova, dvě zařízení, odměna a texty.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Texty = require('../nest-prani-dne-texty.js');
const { AUTORI, POHADKY, POLICE, PUVOD } = require('../nest-pohadky.js'); // texty pohádek hlídá tests/nest-pohadky.test.js
const { addDays, ITEMS } = Nest;

const D0 = '2027-01-10';
const EGG = { s: 'ovalne-hladke', c: 'kremova' };
// Tvor doma, vylíhnutý včera a postaraný: gn = dny růstu (20 mládě, 200 dospělý)
const being = (over = {}) => ({ eg: EGG, sp: 'sycek', got: '2027-01-02', hatched: addDays(D0, -1), gn: 20, name: 'Pírko', w: 'nest', at: 1, ...over });
const stateWith = (c, items = {}, over = {}) => Nest.parse({ v: 11, start: '2026-01-01', seed: 'semeno', g: { zasoba: { d: addDays(D0, -5), i: items, f: 100 } }, c, ...over });
const day = (state, today = D0) => Nest.settle(state, today).state;
const wish = (state, today = D0) => Nest.praniDne(state, today);
const FULL = { brouci: 9, zizalky: 9, 'mysi-susenka': 9, seminka: 9, klubicko: 9, siska: 9, bubliny: 9, zvonecek: 9, boruvky: 9, koupel: 9, lampicka: 9 };
// Stav s přáním, které test potřebuje (uložené, jako by ho vybralo ráno)
const wishing = (k, i = '', c = {}, items = FULL) => day(stateWith({ t1: being(c) }, items, { pd: { [D0]: { id: 't1', k, ...(i ? { i } : {}) } } }));
const feathers = (state) => Nest.balance(state).feathers;

// Rok hraní: růst stojí na místě, ať tvor zůstane mladý (nebo je dospělý celou dobu). each(den, přání) po vybrání
const year = (seed, { gn = 20, items = Object.fromEntries(Object.keys(FULL).map(id => [id, 900])), days = 365, each = () => {} } = {}) => {
    let state = stateWith({ t1: being({ gn }) }, items, { seed });
    const log = [];
    for (let n = 0, today = D0; n < days; n++, today = addDays(today, 1)) {
        const c = state.c.t1;
        if (gn < 30) Object.assign(c, { gn, grown: [], done: { ...c.done, uklid: today } });
        delete c.vc; delete c.vy;
        state = day(state, today);
        const view = wish(state, today);
        assert.ok(view, `${today} bez přání`);
        each(today, view);
        const result = view.need ? Nest.care(state, today, view.need, view.item) : Nest.splnPraniDne(state, today);
        assert.equal(result.ok, true, `${today} ${view.kind} ${result.reason || ''}`);
        assert.equal(result.prani.feathers, 2, today);
        state = result.state;
        log.push({ today, ...view, story: result.prani.story });
        for (const [need, item] of [['hlad', 'brouci'], ['nalada', 'klubicko'], ['cistota', 'koupel'], ['odpocinek', 'lampicka'], ['voda', null]]) {
            const done = Nest.care(state, today, need, item);
            if (done.ok && !done.repeat) state = done.state;
        }
    }
    return { state, log };
};

test('za rok se vystřídají všechny druhy přání, dva dny po sobě nejsou stejné a každé splněné dá 2 peříčka', () => {
    for (const [seed, days] of [['semeno', 365], ['jineseme', 120], ['tretisem', 120]]) {
        const { log, state } = year(seed, { days });
        const count = {};
        log.forEach((one, i) => {
            count[one.kind] = (count[one.kind] || 0) + 1;
            // Druh se neopakuje ani obden
            for (const back of [1, 2]) if (i >= back) assert.notEqual(one.kind, log[i - back].kind, one.today);
        });
        assert.deepEqual(Object.keys(count).sort(), [...Nest.PRANI_DNE_KINDS].sort());
        for (const [kind, n] of Object.entries(count)) assert.ok(n >= days * 0.06 && n <= days * 0.3, `${seed} ${kind} ${n}`);
        const care = count.jidlo + count.hracka;
        assert.ok(care > days * 0.35 && care < days * 0.55, `péče ${care}`);
        // Vystřídají se i předměty a věty
        assert.equal(new Set(log.filter(one => one.kind === 'hracka').map(one => one.item)).size, 4);
        assert.equal(new Set(log.filter(one => one.kind === 'jidlo').map(one => one.item)).size, 4);
        assert.ok(new Set(log.map(one => one.text)).size > 40);
        // Uložené zůstane malé (kdyby hráč přečetl všechny pohádky, hlídá test autorů níž)
        assert.ok(Object.keys(state.pd).length <= 21);
        assert.ok(JSON.stringify([state.pd, state.pdt]).length < 12000);
        // Staré denní odměny se po čase sečtou do base a den zůstane vyplacený
        if (days < 365) continue;
        const key = `prani-dne|${D0}`;
        assert.equal(state.g[key], undefined);
        assert.equal(Nest.inBase(state, key, D0), true);
        assert.equal(wish(day(state, D0)).feathers, 0);
    }
});

test('dospělý si přeje jen to, co je zdarma, a zážitky ani pohádky se neopakují, dokud nedojdou', () => {
    const { log } = year('semeno', { gn: 200, days: 900 });
    assert.deepEqual([...new Set(log.map(one => one.kind))].sort(), ['fotka', 'mazleni', 'pohadka', 'prochazka']);
    const tales = log.filter(one => one.kind === 'pohadka').map(one => one.story.id);
    for (let i = 0; i < tales.length; i += POHADKY.length) assert.equal(new Set(tales.slice(i, i + POHADKY.length)).size, Math.min(tales.length - i, POHADKY.length), `pohádky od ${i}`);
    // Procházka: zopakovat se smí jen zážitek, který hráč viděl nejdéle ze všech, co se k měsíci hodí
    const seen = {};
    for (const one of log.filter(x => x.kind === 'prochazka')) {
        const month = Number(one.today.slice(5, 7));
        const fits = Texty.zazitky(false).filter(x => !x.m || x.m.includes(month));
        const mine = fits.find(x => x.id === one.story.id);
        assert.ok(mine, `${one.today} ${one.story.id} se do měsíce nehodí`);
        for (const x of fits) assert.ok((seen[mine.id] || '') <= (seen[x.id] || ''), `${one.today} ${mine.id} před ${x.id}`);
        seen[mine.id] = one.today;
    }
});

test('přání se za den nemění, ani když věc dojde nebo přibude nová', () => {
    const items = { brouci: 1, klubicko: 1 };
    for (let n = 0; n < 30; n++) {
        const today = addDays(D0, n);
        const hatched = addDays(today, -1);
        const start = stateWith({ t1: being({ hatched }) }, items, { seed: `seme${n}x` });
        const state = day(start, today);
        const first = wish(state, today);
        assert.equal(first.status, 'open');
        // Znovu usadit, uložit a načíst, přikoupit
        assert.deepEqual(wish(day(Nest.parse(JSON.parse(JSON.stringify(state))), today), today), first);
        const more = Nest.parse({ ...state, g: { ...state.g, koupeno: { d: today, i: { siska: 5, zizalky: 5 } } } });
        assert.deepEqual(wish(day(more, today), today), first);
        if (!first.item) continue;
        const gone = Nest.parse({ ...state, g: {} });
        const view = wish(day(gone, today), today);
        assert.equal(view.item, first.item);
        assert.equal(view.text, first.text);
        assert.equal(view.status, 'missing');
        assert.equal(view.note, Texty.CHYBI);
    }
});

test('péče správnou věcí přání splní, jinou věcí ne, a hrát si jde i podruhé', () => {
    const toy = wishing('hracka', 'siska');
    assert.equal(wish(toy).text, Texty.veta('hracka', 0, { item: 'siska', masc: Nest.isMasc(toy.c.t1) }));
    // Jiná hračka: péče platí, přání čeká dál
    const other = Nest.care(toy, D0, 'nalada', 'klubicko');
    assert.equal(other.prani, null);
    assert.equal(wish(other.state).status, 'open');
    // Znovu, teď se šiškou: předmět se nespotřebuje a růst se nezmění
    const again = Nest.care(other.state, D0, 'nalada', 'siska');
    assert.equal(again.repeat, true);
    assert.equal(again.prani.feathers, 2);
    assert.equal(again.prani.item, 'siska');
    assert.ok(again.prani.thanks);
    assert.equal(feathers(again.state) - feathers(other.state), 2);
    assert.equal(Nest.balance(again.state).items.siska, 9);
    assert.deepEqual(again.state.c, other.state.c);
    assert.equal(wish(again.state).status, 'done');
    // Podruhé už nic
    const third = Nest.care(again.state, D0, 'nalada', 'siska');
    assert.equal(third.prani, null);
    assert.equal(third.state, again.state);
    // Napoprvé: k peříčkům za péči 2 navíc
    const plain = Nest.care(wishing('hracka', 'bubliny'), D0, 'nalada', 'siska');
    const hit = Nest.care(toy, D0, 'nalada', 'siska');
    assert.equal(hit.prani.feathers, 2);
    assert.equal(feathers(hit.state) - feathers(plain.state), 2);
    assert.deepEqual(hit.state.c, plain.state.c);
    // Jídlo jde za den jen jednou: po jiném jídle už přání splnit nejde a nic se nestane
    const fed = Nest.care(wishing('jidlo', 'zizalky'), D0, 'hlad', 'brouci');
    assert.equal(fed.prani, null);
    assert.equal(wish(fed.state).status, 'over');
    assert.ok(Texty.ZITRA.includes(wish(fed.state).note));
    assert.equal(Nest.care(wishing('jidlo', 'zizalky'), D0, 'hlad', 'zizalky').prani.kind, 'jidlo');
});

test('pohádka: hráč si vybírá autora, nic se neopakuje, dokud je od koho číst něco nového', () => {
    const byId = Object.fromEntries(POHADKY.map(one => [one.id, one]));
    const ids = (list) => list.map(one => one.id);
    const evening = (state, today) => ({ ...state, pd: { [today]: { id: 't1', k: 'pohadka' } } });
    const first = Nest.autoriPohadek(wishing('pohadka'), D0);
    assert.equal(first.nabidka.length, 6);
    assert.equal(new Set(ids(first.nabidka)).size, 6);
    assert.deepEqual(first, Nest.autoriPohadek(wishing('pohadka'), D0), 'nabídka se za den nemění');
    assert.notDeepEqual(ids(first.nabidka), ids(Nest.autoriPohadek(wishing('pohadka'), addDays(D0, 1)).nabidka), 'druhý den je jiná');
    // Police: každý autor právě jednou, napřed lidé podle příjmení, lidová vyprávění na konci
    const all = first.police.flatMap(one => one.autori);
    assert.deepEqual(ids(all).sort(), Object.keys(AUTORI).sort());
    assert.deepEqual(first.police.map(one => one.name), Object.values(POLICE));
    for (const { name, autori } of first.police) {
        const folk = autori.map(one => Boolean(AUTORI[one.id].l));
        assert.deepEqual(folk, [...folk].sort((a, b) => a - b), name);
    }
    // Tři autoři z nabídky jsou takoví, které zná skoro každý
    for (let n = 0; n < 40; n++) assert.ok(Nest.autoriPohadek(wishing('pohadka'), addDays(D0, n)).nabidka.filter(one => AUTORI[one.id].z).length >= 3);
    for (const one of first.police) assert.deepEqual([one.id in POLICE, one.read], [true, false]);
    for (const one of all) assert.deepEqual(one, { id: one.id, name: AUTORI[one.id].j, info: AUTORI[one.id].k, read: false });
    // Vybraný autor opravdu přijde na řadu, neznámý nebo žádný = vybere hra
    for (const id of Object.keys(AUTORI)) {
        const { ok, prani, state } = Nest.splnPraniDne(wishing('pohadka'), D0, id);
        assert.equal(ok, true);
        assert.equal(byId[prani.story.id].o, id);
        assert.equal(prani.story.origin, PUVOD[id]);
        assert.equal(Nest.praniDne(state, D0).story.id, prani.story.id);
        assert.equal(Nest.splnPraniDne(state, D0, 'ezop').prani.story.id, prani.story.id, 'podruhé tatáž, i s jiným autorem');
    }
    for (const id of ['', 'nikdo', 'constructor', '__proto__']) assert.ok(byId[Nest.splnPraniDne(wishing('pohadka'), D0, id).prani.story.id], id);
    assert.equal(byId[Nest.splnPraniDne(wishing('prochazka'), D0, 'ezop').prani.story.id], undefined, 'procházky se autor netýká');
    // Hráč vybírá pořád z dnešní šestice (první, nebo podle kostky): žádný příběh dvakrát, dokud nejsou přečtené všechny
    for (const pick of [() => 0, (n) => (n * 7) % 6]) {
        let state = wishing('pohadka');
        const read = new Set();
        const authors = [];
        for (let n = 0, today = D0; n < POHADKY.length; n++, today = addDays(today, 1)) {
            state = evening(state, today);
            const { nabidka } = Nest.autoriPohadek(state, today);
            const left = new Set(POHADKY.filter(one => !read.has(one.id)).map(one => one.o));
            for (const one of nabidka) assert.equal(one.read, !left.has(one.id), `${today} ${one.id}`);
            assert.equal(nabidka.filter(one => !one.read).length, Math.min(6, left.size), `${today}: nečtení autoři mají přednost`);
            if (n < 20) assert.ok(nabidka.filter(one => AUTORI[one.id].l).length <= 2, 'lidových vyprávění je v nabídce nejvýš po dvou');
            const autor = nabidka.filter(one => !one.read)[pick(n) % Math.min(6, left.size)].id;
            authors.push(autor);
            state = Nest.splnPraniDne(state, today, autor).state;
            const id = Nest.praniDne(state, today).story.id;
            assert.ok(!read.has(id), `${today} ${id} podruhé`);
            read.add(id);
        }
        assert.equal(read.size, POHADKY.length);
        assert.equal(new Set(authors.slice(0, 60)).size, 60, 'prvních šedesát večerů pokaždé jiný autor');
        assert.equal(new Set(authors).size, Object.keys(AUTORI).length, 'na všechny se dostane');
        // Všechno přečtené: nabídka zůstane a začíná se od nejdéle nečteného
        const after = addDays(D0, POHADKY.length);
        const { nabidka, police } = Nest.autoriPohadek(evening(state, after), after);
        assert.equal(nabidka.length, 6);
        assert.ok(police.every(one => one.read && one.autori.every(x => x.read)));
        const again = Nest.splnPraniDne(evening(state, after), after, nabidka[0].id).prani.story.id;
        const mine = POHADKY.filter(one => one.o === nabidka[0].id).map(one => state.pdt[`b-${one.id}`]).sort();
        assert.equal(state.pdt[`b-${again}`], mine[0]);
        // Uložené zůstane malé, i když hráč přečetl úplně všechno
        assert.ok(JSON.stringify(state.pdt).length < 32000, `${JSON.stringify(state.pdt).length} znaků`);
    }
});

test('procházka, pohádka, mazlení a fotka se splní vlastní akcí, podruhé jen ukážou totéž', () => {
    for (const kind of ['prochazka', 'pohadka', 'mazleni', 'fotka']) {
        const state = wishing(kind);
        const before = wish(state);
        assert.equal(before.feathers, 2);
        assert.equal(before.story, null);
        const done = Nest.splnPraniDne(state, D0);
        assert.equal(done.ok, true);
        assert.equal(done.prani.feathers, 2);
        assert.equal(feathers(done.state) - feathers(state), 2);
        assert.deepEqual(done.state.c, state.c, `${kind} mění tvora`);
        const view = wish(done.state);
        assert.equal(view.status, 'done');
        assert.equal(view.feathers, 0);
        assert.equal(view.thanks, done.prani.thanks);
        assert.deepEqual(view.story, done.prani.story);
        assert.equal(Boolean(view.story), kind === 'prochazka' || kind === 'pohadka');
        if (kind === 'pohadka') assert.ok(view.story.title && view.story.text && Object.values(PUVOD).includes(view.story.origin));
        if (kind === 'prochazka') assert.equal(view.story.origin, '');
        const twice = Nest.splnPraniDne(done.state, D0);
        assert.equal(twice.ok && twice.again, true);
        assert.equal(twice.state, done.state);
        assert.deepEqual(twice.prani, { ...done.prani, feathers: 0 });
    }
    // Mazlení splní i samo pohlazení (podržení prstu)
    const petted = Nest.pet(wishing('mazleni'), 't1', D0);
    assert.equal(petted.prani.feathers, 2);
    assert.equal(wish(petted.state).status, 'done');
    assert.equal(Nest.pet(wishing('fotka'), 't1', D0).prani, null);
    // Jídlo a hračku vlastní akce nesplní
    assert.equal(Nest.splnPraniDne(wishing('hracka', 'siska'), D0).ok, false);
    assert.equal(Nest.splnPraniDne(stateWith({}), D0).ok, false);
});

test('odměna je za den nejvýš jedna, i když se přání z uložení ztratí', () => {
    const done = Nest.splnPraniDne(wishing('pohadka'), D0).state;
    assert.deepEqual(done.g[`prani-dne|${D0}`], { d: D0, f: 2 });
    // Přání se z uložení ztratilo (starší verze na druhém zařízení): vybere se nové, peříčka už ne
    const lost = day(Nest.parse({ ...done, pd: undefined, pdt: undefined }));
    assert.equal(wish(lost).feathers, 0);
    const view = wish(lost);
    const again = view.need ? Nest.care(lost, D0, view.need, view.item) : Nest.splnPraniDne(lost, D0);
    assert.equal(again.prani.feathers, 0);
});

test('přání nikdy nejde proti výchově, kterou péče vede', () => {
    const pool = { ...Object.fromEntries(Object.keys(ITEMS).map(id => [id, 9])) };
    const ask = (vc, seed, over = {}) => wish(day(stateWith({ t1: being({ vc, ...over }) }, pool, { seed })));
    let food = 0;
    let toys = 0;
    const free = new Set();
    for (let n = 0; n < 160; n++) {
        const one = ask({ [addDays(D0, -2)]: 'hl', [addDays(D0, -1)]: 'hl' }, `vych${n}`);
        if (one.kind === 'jidlo') { food++; assert.equal(Nest.FOOD_BODY[one.item], 'h', one.item); }
        if (one.kind === 'hracka') { toys++; assert.equal(Nest.TOY_SKILL[one.item], 'l', one.item); }
        // Dokud nic nevede, smí cokoli
        const open = ask({}, `vych${n}`);
        if (open.item) free.add(Nest.FOOD_BODY[open.item] || Nest.TOY_SKILL[open.item]);
        // Co je ustálené, už se nehlídá: útok nebo výdrž dospívajícího je hotová, jíst může cokoli
        const fixed = ask({ [addDays(D0, -1)]: 'hl' }, `vych${n}`, { vy: { t: 'h', s: 'l' } });
        if (fixed.kind === 'jidlo' && Nest.FOOD_BODY[fixed.item] === 'a') free.add('ustalene');
    }
    assert.ok(food > 20 && toys > 20, `${food} ${toys}`);
    assert.deepEqual([...free].sort(), ['a', 'b', 'c', 'h', 'l', 'p', 'r', 's', 'ustalene']);
});

test('přeje si jen to, co hráč má, co druh smí a co je dnes ještě potřeba', () => {
    const kinds = (c, items, over) => new Set(Array.from({ length: 80 }, (_, n) => wish(day(stateWith({ t1: being(c) }, items, { seed: `sem${n}x`, ...over })))).map(one => one.item || one.kind));
    const free = ['fotka', 'mazleni', 'pohadka', 'prochazka'];
    // Prázdná zásoba, jen barevné kuličky, jídlo jiného druhu
    assert.deepEqual([...kinds({}, {})].sort(), free);
    assert.deepEqual([...kinds({}, { boruvky: 9, maliny: 9, olejnicka: 9 })].sort(), free);
    assert.ok(kinds({ sp: 'robot' }, { olejnicka: 9 }).has('olejnicka'));
    // Najedeno a pohráno
    assert.deepEqual([...kinds({ done: { hlad: D0, nalada: D0 } }, FULL)].sort(), free);
    assert.deepEqual([...kinds({ pet: D0 }, {})].sort(), ['fotka', 'pohadka', 'prochazka']);
    // Holátko ven ještě nechodí
    assert.deepEqual([...kinds({ gn: 7 }, {})].sort(), ['fotka', 'mazleni', 'pohadka']);
    // Nemocnému stačí klid
    assert.deepEqual([...kinds({ sick: { bricho: D0 } }, FULL)].sort(), ['mazleni', 'pohadka']);
    // Dospělý nejí a nehraje si z povinnosti
    assert.deepEqual([...kinds({ gn: 200 }, FULL)].sort(), free);
});

test('přeje si vylíhnutý tvor doma: mladí před dospělými, zdraví před nemocnými, a střídají se', () => {
    const who = (c, seed = 'semeno', over = {}) => { const one = wish(day(stateWith(c, FULL, { seed, ...over }))); return one ? one.id : ''; };
    const built = { bd: Object.fromEntries(['lipa', 'skala'].flatMap(site => [1, 2, 3, 4, 5, 6].map(n => [Nest.stepKey(site, n), '2026-06-01']))) };
    // Vejce, les a prázdné hnízdo nic nechtějí
    assert.equal(who({}), '');
    assert.equal(who({ e1: { eg: EGG, got: D0, w: 'nest', at: 1 } }), '');
    assert.equal(who({ t1: being({ gn: 200, w: 'forest' }) }), '');
    assert.equal(who({ t1: being({ w: 'wait' }) }), '');
    for (let n = 0; n < 20; n++) {
        const seed = `kdo${n}x`;
        assert.equal(who({ t1: being({ gn: 200 }), t2: being({ w: 'lipa' }) }, seed, built), 't2');
        assert.equal(who({ t1: being({ sick: { bricho: D0 } }), t2: being({ w: 'lipa' }) }, seed, built), 't2');
        assert.equal(who({ t1: being({ gn: 200 }), t2: being({ w: 'lipa', sick: { bricho: D0 } }) }, seed, built), 't2');
    }
    // Tři dospělí doma: za tři dny přijdou na řadu všichni, a pořád dokola
    let state = stateWith({ t1: being({ gn: 200 }), t2: being({ gn: 200, w: 'lipa' }), t3: being({ gn: 200, w: 'skala' }) }, {}, built);
    const order = [];
    for (let n = 0; n < 12; n++) { state = day(state, addDays(D0, n)); order.push(wish(state, addDays(D0, n)).id); }
    for (let i = 0; i + 3 <= order.length; i++) assert.equal(new Set(order.slice(i, i + 3)).size, 3, order.join(' '));
    // Mládě a dospělý: po dvou přáních mláděte promluví jednou dospělý
    state = stateWith({ t1: being(), t2: being({ gn: 200, w: 'lipa' }) }, FULL, built);
    const mixed = [];
    for (let n = 0; n < 9; n++) { state.c.t1.done.uklid = addDays(D0, n); state = day(state, addDays(D0, n)); mixed.push(wish(state, addDays(D0, n)).id); }
    assert.equal(mixed.join(' '), 't1 t1 t2 t1 t1 t2 t1 t1 t2');
});

test('když tvor odejde, dospěje nebo hlídá babička, přání tiše zmizí nebo počká', () => {
    // Odchod (les, dárek, výměna): dnes už žádné další přání, zítra si řekne jiný
    const state = wishing('hracka', 'siska');
    const left = Nest.parse(JSON.parse(JSON.stringify(state)));
    left.c.t1.w = 'forest';
    left.c.t2 = Nest.parse({ v: 11, c: { t2: being() } }).c.t2;
    assert.equal(wish(day(left)), null);
    assert.equal(Nest.care(day(left), D0, 'nalada', 'siska').prani, null);
    assert.equal(Nest.splnPraniDne(day(left), D0).ok, false);
    assert.equal(wish(day(left, addDays(D0, 1)), addDays(D0, 1)).id, 't2');
    delete left.c.t1;
    assert.equal(wish(day(left)), null);
    // Dospění během dne: přání o péči už nejde splnit, ale nic se neděje
    const adult = Nest.parse(JSON.parse(JSON.stringify(state)));
    adult.c.t1.gn = 200;
    assert.equal(wish(day(adult)).status, 'over');
    // Babička sova: přání není, po konci hlídání se zase vrátí
    const sat = Nest.parse({ ...state, sits: { [D0]: { to: addDays(D0, 3) } } });
    assert.equal(wish(day(sat)), null);
    assert.equal(Nest.splnPraniDne(day(sat), D0).ok, false);
    assert.equal(wish(day(stateWith({ t1: being() }, FULL, { sits: { [D0]: { to: addDays(D0, 3) } } }))), null);
    assert.equal(wish(day({ ...sat, sits: {} })).item, 'siska');
    // První tvor se vylíhl až odpoledne: přání má hned
    assert.equal(wish(day(stateWith({ t1: being({ hatched: D0 }) }, FULL))).id, 't1');
});

test('dvě zařízení se sloučí stejně z obou stran, splněné má přednost a odměna je jedna', () => {
    const base = stateWith({ t1: being() }, FULL);
    // Stejný stav ráno = stejné přání na obou zařízeních
    assert.deepEqual(day(base).pd, day(base).pd);
    const a = wishing('hracka', 'siska');
    const b = wishing('pohadka');
    const both = (x, y) => {
        const left = Nest.merge(x, y, D0);
        const right = Nest.merge(y, x, D0);
        assert.deepEqual(left.pd, right.pd);
        assert.deepEqual(left.pdt, right.pdt);
        assert.deepEqual(Nest.merge(left, right, D0).pd, left.pd);
        return left;
    };
    assert.ok(both(a, b).pd[D0]);
    const told = Nest.splnPraniDne(b, D0);
    const played = Nest.care(a, D0, 'nalada', 'siska');
    assert.deepEqual(both(a, told.state).pd[D0], told.state.pd[D0]);
    assert.deepEqual(both(played.state, b).pd[D0], played.state.pd[D0]);
    // Splněné na obou: jedna odměna, příběh zůstane zapamatovaný
    const merged = both(played.state, told.state);
    assert.equal(merged.pd[D0].s, 1);
    assert.equal(Object.keys(merged.g).filter(key => key.startsWith('prani-dne|')).length, 1);
    assert.deepEqual(merged.pdt, told.state.pdt);
    // Tři strany v libovolném pořadí
    const c = wishing('mazleni');
    assert.deepEqual(both(both(a, b), c).pd, both(a, both(b, c)).pd);
    // Pomazlení z druhého zařízení splní přání, které po sloučení platí
    const petted = Nest.parse(JSON.parse(JSON.stringify(c)));
    petted.c.t1.pet = D0;
    assert.equal(wish(day(petted)).status, 'done');
});

test('posunuté datum ani vývojářský režim nic nerozbijí', () => {
    const state = Nest.splnPraniDne(wishing('prochazka'), D0).state;
    // Hodiny napřed a zpátky: dnešní přání zůstane, budoucí se zapomene
    let ahead = state;
    for (let n = 30; n < 60; n++) ahead = Nest.parse({ ...ahead, pd: { ...ahead.pd, [addDays(D0, n)]: { id: 't1', k: 'pohadka', s: 1 } } });
    const merged = Nest.merge(state, ahead, D0);
    assert.deepEqual(merged.pd, state.pd);
    assert.equal(wish(day(merged)).status, 'done');
    // Hodiny zpátky: včerejší přání se počítá jen ze dnů před ním
    const back = addDays(D0, -1);
    const past = day(state, back);
    assert.ok(wish(past, back));
    assert.deepEqual(past.pd[D0], state.pd[D0]);
    // +1 den ve vývojářském režimu: nové přání, jiný druh
    const next = Nest.devDay(state, D0).state;
    assert.equal(next.pd[addDays(D0, -1)].k, 'prochazka');
    assert.equal(wish(next).status, 'open');
    assert.notEqual(wish(next).kind, 'prochazka');
    assert.deepEqual(Object.values(next.pdt), [addDays(D0, -1)]);
    // Do účtu nejde přání zkušebního tvora
    const trial = day(stateWith({ 'dev-1': being() }, FULL));
    assert.equal(wish(trial).id, 'dev-1');
    assert.equal(Nest.forAccount(trial).pd, undefined);
    assert.deepEqual(Nest.forAccount(state).pd, state.pd);
});

test('přání splněné pohádkou, která už ve hře není: okno není prázdné, celý den ukáže tutéž a počítadlo se nerozbije', () => {
    const { STARA_ID } = require('../nest-pohadky.js');
    const pdt = Object.fromEntries(STARA_ID.map((id, i) => [`b-${id}`, addDays(D0, -i)]));
    const opened = new Set();
    for (const x of STARA_ID) {
        // Uložení ze starší verze aplikace: dnes splněná stará pohádka a v pdt všechny viděné
        const old = { ...stateWith({ t1: being() }, FULL, { seed: `s${x}` }), pd: { [D0]: { id: 't1', k: 'pohadka', s: 1, x } }, pdt };
        const state = day(Nest.parse(JSON.parse(JSON.stringify(old))));
        assert.equal(state.pdt, undefined, 'stará id se z uložení uklidí');
        const view = wish(state);
        assert.equal(view.status, 'done');
        assert.ok(view.story.title && view.story.text && view.story.origin, x);
        assert.ok(POHADKY.some(one => one.id === view.story.id));
        const again = Nest.splnPraniDne(state, D0);
        assert.deepEqual([again.ok, again.again, again.prani.feathers], [true, true, 0]);
        assert.deepEqual(again.prani.story, view.story);
        assert.deepEqual(wish(day(Nest.parse(JSON.parse(JSON.stringify(state))))).story, view.story, 'po znovunačtení tatáž');
        // Další den se vypráví dál jen nové
        const next = day({ ...state, pd: { ...state.pd, [addDays(D0, 1)]: { id: 't1', k: 'pohadka' } } }, addDays(D0, 1));
        assert.ok(POHADKY.some(one => one.id === Nest.splnPraniDne(next, addDays(D0, 1)).prani.story.id));
        opened.add(view.story.id);
    }
    assert.ok(opened.size > 10, 'náhradní pohádka není pořád jedna');
    // I kdyby zařízení se starou verzí poslalo staré id až při sloučení
    const fresh = Nest.splnPraniDne(wishing('pohadka'), D0).state;
    const foreign = { ...wishing('pohadka'), pd: { [D0]: { id: 't1', k: 'pohadka', s: 1, x: 'ponozka' } }, pdt: { 'b-ponozka': D0 } };
    for (const [a, b] of [[fresh, foreign], [foreign, fresh]]) assert.ok(wish(day(Nest.merge(a, b, D0))).story.text);
});

test('cizí a poškozené uložení se vyčistí', () => {
    const pd = {
        [D0]: { id: 't1', k: 'hracka', i: 'siska', v: 2, x: 'neco', navic: 1 }, '2027-01-09': { id: 't1', k: 'jidlo', i: 'siska' }, '2027-01-08': { id: 't1', k: 'hracka' },
        '2027-01-07': { id: 'T 1', k: 'pohadka' }, '2027-01-06': { id: 't1', k: 'neznamy' }, '2027-01-05': null, vcera: { id: 't1', k: 'fotka' },
        '2027-01-04': { id: 't1', k: 'pohadka', s: 1, x: 'neni' }, '2027-01-03': { id: 't1', k: 'pohadka', s: 1, x: 'lev-mys', v: 'a' }
    };
    const state = Nest.parse({ v: 11, pd, pdt: { 'b-lev-mys': D0, 'b-ponozka': D0, 'b-neni': D0, 'p-jezek': 'vcera', x: 1 } });
    assert.deepEqual(state.pd, { '2027-01-03': { id: 't1', k: 'pohadka', s: 1, x: 'lev-mys' }, '2027-01-04': { id: 't1', k: 'pohadka', s: 1 }, [D0]: { id: 't1', k: 'hracka', i: 'siska', v: 2 } });
    assert.deepEqual(state.pdt, { 'b-lev-mys': D0 });
    for (const bad of [null, 5, 'x', [], { pd: [], pdt: [] }]) assert.equal(Nest.parse(bad).pd, undefined);
    // Číslo věty, která už v textech není: řekne se jiná
    assert.ok(wish(Nest.parse({ ...stateWith({ t1: being() }, FULL), pd: { [D0]: { id: 't1', k: 'hracka', i: 'siska', v: 99 } } })).text);
});

test('kdo dýchá pod vodou: místo procházky výlet pod hladinou, žádné zvíře ze souše a žádná hračka, která do vody nepatří', () => {
    const FISH = ['koi', 'krevetka', 'konik', 'axolotl', 'chobotnice'];
    assert.deepEqual(Nest.SPECIES_IDS.filter(Nest.isWaterSp).sort(), [...FISH].sort());
    const voda = new Set(Texty.zazitky(true).map(one => one.id));
    const sous = new Set(Texty.zazitky(false).map(one => one.id));
    assert.ok(voda.has('skeble') && voda.has('kaminky') && !voda.has('jezek') && !voda.has('stopy-zajice'));
    assert.ok(sous.has('jezek') && sous.has('kaminky') && !sous.has('skeble'));
    const trips = Texty.PRANI_VODA.prochazka.flatMap(text => [Texty.rod(text, false), Texty.rod(text, true)]);
    for (const text of trips) assert.doesNotMatch(text, /procház|ven\b|venku|kolem domu/i, text);
    for (const sp of FISH) {
        const base = { t1: being({ sp }) };
        const seen = new Set();
        for (let n = 0; n < 40; n++) {
            // Přání je celý rok stejné až na den a semínko: projdou se všechny měsíce
            const today = addDays(D0, n * 9);
            const start = stateWith({ t1: being({ sp, hatched: addDays(today, -1) }) }, FULL, { seed: `voda${n}x`, pd: { [today]: { id: 't1', k: 'prochazka', v: n % 8 } } });
            const view = wish(day(start, today), today);
            assert.deepEqual([view.kind, view.voda, trips.includes(view.text)], ['prochazka', true, true], `${sp} ${view.text}`);
            const { prani } = Nest.splnPraniDne(day(start, today), today);
            assert.ok(prani.voda && voda.has(prani.story.id), `${sp} ${prani.story.id}`);
            assert.ok([...Texty.diky('prochazka', false, true), ...Texty.diky('prochazka', true, true)].includes(prani.thanks), prani.thanks);
            seen.add(prani.story.id);
        }
        assert.ok(seen.size >= 12, `${sp}: ${seen.size}`);
        // Hračky pod vodou: papírový drak, knížka ani houpačka ne, ostatní ano
        const toys = Object.fromEntries(Object.keys(ITEMS).filter(id => ITEMS[id].need === 'nalada').map(id => [id, 9]));
        const wished = new Set();
        for (let n = 0; n < 120; n++) {
            const view = wish(day(stateWith(base, toys, { seed: `hrac${n}x` })));
            if (view.kind === 'hracka') wished.add(view.item);
        }
        assert.ok(wished.size >= 5, `${sp}: ${[...wished]}`);
        for (const id of ['papirovy-drak', 'pohadkova-knizka', 'houpacka']) assert.ok(!wished.has(id), `${sp} ${id}`);
    }
    // Na souši se nic nezměnilo
    const land = wishing('prochazka');
    assert.deepEqual([wish(land).voda, Texty.PRANI.prochazka.map(text => Texty.rod(text, Nest.isMasc(land.c.t1))).includes(wish(land).text)], [false, true]);
    assert.ok(sous.has(Nest.splnPraniDne(land, D0).prani.story.id));
});

// --- Texty ---
const FOOD = Object.keys(ITEMS).filter(id => ITEMS[id].need === 'hlad' && !ITEMS[id].tone);
const TOYS = Object.keys(ITEMS).filter(id => ITEMS[id].need === 'nalada');

test('každé jídlo bez barvy a každá hračka má tvary do přání', () => {
    for (const id of [...FOOD, ...TOYS]) assert.ok(Texty.TVARY[id], `„${ITEMS[id].name}“ (${id}) nemá tvary v TVARY (nest-prani-dne-texty.js)`);
    const food = new Set(FOOD);
    for (const [id, t] of Object.entries(Texty.TVARY)) {
        assert.ok(ITEMS[id], `TVARY znají předmět ${id}, který ve hře není`);
        assert.ok(t.c4 && /^se? /.test(t.c7), id);
        if (food.has(id)) assert.match(t.c6 || '', /^o /, `${id} nemá 6. pád`);
        if (t.hra) assert.ok(t.hra.length === 3 && ['', 'si', 'se'].includes(t.hra[1]) && /[tc]$/.test(t.hra[0]), id);
        // Do bubliny se vejde aspoň pět různých vět v obou rodech
        for (const masc of [false, true]) {
            const kind = food.has(id) ? 'jidlo' : 'hracka';
            assert.ok(Texty.vety(kind, { item: id, masc }).length >= 5, `${id}: málo vět se vejde do bubliny`);
        }
    }
    assert.equal(Texty.veta('hracka', 0, { item: 'papirovy-drak', masc: false }), 'Dnes bych si chtěla hrát s papírovým drakem.');
    assert.equal(Texty.veta('hracka', 0, { item: 'houpacka', masc: true }), 'Dnes bych se chtěl houpat na houpačce.');
    assert.equal(Texty.veta('jidlo', 4, { item: 'jahody', masc: false }), 'Nejradši bych dnes měla jahody.');
    assert.equal(Texty.veta('hracka', 0, { item: 'nic', masc: false }), '');
});

// Všechny texty tak, jak je hráč uvidí: [kde, text, zdroj]
const allTexts = () => {
    const out = [];
    for (const masc of [false, true]) {
        for (const [voda, all] of [[false, Texty.PRANI], [true, Texty.PRANI_VODA]]) for (const [kind, list] of Object.entries(all)) {
            const items = kind === 'jidlo' ? FOOD : kind === 'hracka' ? TOYS : [''];
            for (const item of items) for (const v of Texty.vety(kind, { item, masc, voda })) out.push([`prani ${kind} ${item}`, Texty.veta(kind, v, { item, masc, voda }), list[v]]);
        }
        for (const [kind, list] of [...Object.entries(Texty.DIKY), ...Object.entries(Texty.DIKY_VODA)]) for (const text of list) out.push([`diky ${kind}`, Texty.rod(text, masc), text]);
        for (const one of Texty.PROCHAZKY) out.push([`prochazka ${one.id}`, Texty.rod(one.t, masc), one.t]);
    }
    for (const text of [...Texty.ZITRA, Texty.CHYBI]) out.push(['jinak', text, text]);
    return out;
};
// Věty zážitku: konec po tečce, otazníku, vykřičníku (i s uvozovkou), za kterým začíná nová věta
const sentences = (text) => text.split(/(?<=[.!?]“?)\s+(?=[„\p{Lu}])/u);

test('texty: délky, úplné věty, žádné tři tečky, středníky ani zbytky zápisu', () => {
    for (const [where, text] of allTexts()) {
        assert.match(text, /[.!?“]$/, `${where}: ${text}`);
        assert.doesNotMatch(text, /[{}[\]|;]|…|\.\.|\s\s|\s[.,?!]|undefined/, `${where}: ${text}`);
        assert.match(text, /^[„\p{Lu}]/u, `${where}: ${text}`);
        if (where.startsWith('prani')) assert.ok(text.length <= 60, `${where} (${text.length}): ${text}`);
        if (where.startsWith('diky')) assert.ok(text.length <= 60, `${where} (${text.length}): ${text}`);
        if (where.startsWith('prochazka')) assert.ok(text.length <= 160 && sentences(text).length <= 2, `${where} (${text.length}): ${text}`);
    }
    assert.ok(Texty.PROCHAZKY.length >= 40);
    // Stálá a jedinečná id, žádný text dvakrát
    assert.equal(new Set(Texty.PROCHAZKY.map(one => one.id)).size, Texty.PROCHAZKY.length);
    assert.equal(new Set(Texty.PROCHAZKY.map(one => one.t)).size, Texty.PROCHAZKY.length);
    for (const one of Texty.PROCHAZKY) assert.match(one.id, /^[a-z0-9-]{1,40}$/);
    // Zážitky k ročnímu období: každý měsíc je z čeho vybírat a něco je jen teď
    for (let month = 1; month <= 12; month++) {
        const fitsOf = (voda) => Texty.zazitky(voda).filter(one => !one.m || one.m.includes(month));
        const fits = fitsOf(false);
        assert.ok(fits.length >= 20 && fits.some(one => one.m), `měsíc ${month}: ${fits.length}`);
        assert.ok(fitsOf(true).length >= 12, `pod vodou, měsíc ${month}: ${fitsOf(true).length}`);
    }
    for (const one of Texty.PROCHAZKY) for (const sp of one.ne || []) assert.ok(Nest.SPECIES[sp], `${one.id}: ${sp}`);
});

test('texty: hráč nemá rod a tvor má svůj', () => {
    for (const [where, , source] of allTexts()) {
        // Množné číslo „my“ by hráči rod přisoudilo (šli jsme / šly jsme), stejně jako druhá osoba v minulém čase
        assert.doesNotMatch(source, /\p{L}l[iy] jsme|jsme (se |si |to )?\p{L}+l[iy](?!\p{L})|\p{L}+l[ai]? jsi(?!\p{L})|(?<!\p{L})jste(?!\p{L})/u, `${where}: ${source}`);
        // Tvor o sobě: minulý čas jen ve dvojici {ženský|mužský}
        if (/^(prani|diky|prochazka)/.test(where)) assert.doesNotMatch(source.replace(/\{[^}]*\}/g, '#'), /\p{L}+la? (jsem|bych)(?!\p{L})|(jsem|bych) (se |si |dnes )*\p{L}+la?(?!\p{L})/u, `${where}: ${source}`);
    }
    for (const list of [Texty.PRANI, Texty.PRANI_VODA, Texty.DIKY, Texty.DIKY_VODA].flatMap(all => Object.values(all)).concat([Texty.PROCHAZKY.map(one => one.t)])) {
        for (const text of list) for (const [, fem, masc] of text.matchAll(/\{([^|}]*)\|([^}]*)\}/g)) assert.ok(fem && masc && fem !== masc, text);
    }
});

test('přání, poděkování a procházky nejmenují žádného tvora ze hry (pohádky smějí)', () => {
    // Jméno druhu bez přívlastků („Puštík obecný“ → puštík) ve všech pádech. Pták Noh by se pletl s nohama, motýl je na procházce obyčejný (Obsidiánového neprozradí)
    const words = new Set(Object.values(Nest.SPECIES).flatMap(s => `${s.name} ${s.short}`.toLowerCase().split(/[\s,]+/)).filter(w => w.length > 2 && !/[ýáíé]$/.test(w) && !['pták', 'noh', 'pro', 'štěstí', 'rodu', 'úsvitu', 'motýl'].includes(w)));
    assert.ok(words.has('puštík') && words.has('beruška') && words.has('sova') && words.size > 60);
    const END = '(a|u|e|ě|i|í|y|o|ou|em|ím|ovi|ové|ám|ům|ů|ách|ech|ích|ami|emi)?';
    const rules = [...words].flatMap(w => {
        const stem = w.replace(/[aeiouyěá]$/, '').replace(/ť$/, '[ťt]');
        // sýček → sýčka, vrabec → vrabce
        const short = /e[kc]$/.test(stem) ? [stem.replace(/e([kc])$/, '$1')] : [];
        return [stem, ...short].map(x => new RegExp(`(?<!\\p{L})${x}${x.length < 3 ? '[aeouy]' : END}(?!\\p{L})`, 'u'));
    });
    const bad = allTexts().filter(([where]) => where !== 'prani hracka papirovy-drak').flatMap(([where, text]) => rules.filter(rule => rule.test(text.toLowerCase())).map(rule => `${where}: ${text.match(new RegExp(rule.source, 'iu'))}`));
    assert.deepEqual([...new Set(bad)], []);
    // (pojistka, že kontrola opravdu chytá i skloňované jméno)
    for (const text of ['od sýčka', 'k labutím', 'dvě berušky', 'pod vrabcem']) assert.ok(rules.some(rule => rule.test(text)), text);
});
