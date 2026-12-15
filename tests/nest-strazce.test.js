// Hnízdo, oddíl 47 (docs/sovicka/47-schopnosti-k-necemu.md): statečný a hravý strážce, hravé sovy v lese (nest-strazce.js).
// Odvaha strážce od 3 pírek zažene parazity a dny bez úklidu počítá napůl, s 5 pírky nemoc o den později; Hravost strážce splní
// Náladu (od 3 jednou za 7 dní, s 5 každý 3. den, výměna strážce rytmus nezrychlí); hravé sovy v lese najdou drobnost (šance
// 10/15/20 %, nejvýš jednou denně za celý les). Nic zpětně (jen od STRAZCE_FROM a od dne, kdy hnízdo dovednost poznalo), sloučení
// dvou zařízení, upozornění počítají se strážcem, zprávy nejvýš jednou denně a texty v rodu tvora.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const StrazceUi = require('../nest-strazce-ui.js');
const SkillUi = require('../nest-schopnost-ui.js');

const DAY = Nest.STRAZCE_FROM;
const NOW = 1765700000000;
const at = (n) => Nest.addDays(DAY, n);
const maxDay = (...days) => days.filter(Boolean).sort().pop() || '';
// Mládě doma (vylíhnuté před 20 dny, včera celá péče, dnes uklizeno) a dospělí v lese (pk = podlaha pírek, třeba { o: 5 })
const nest = ({ forest = {}, done = {}, seed = 'testseed', start = DAY } = {}) => {
    const d = Nest.addDays(start, -1);
    const c = { tvor: { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: Nest.addDays(start, -27), hatched: Nest.addDays(start, -20), grown: [], gn: 7, boost: [], done: { hlad: d, cistota: d, nalada: d, odpocinek: d, voda: d, uklid: start, ...done }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1 } };
    let n = 2;
    for (const [id, more] of Object.entries(forest)) c[id] = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: Nest.addDays(start, -120), hatched: Nest.addDays(start, -113), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: id, nameAt: 1, pet: '', w: 'forest', at: n++, adult: Nest.addDays(start, -40), ...more };
    return Nest.parse({ v: Nest.VERSION, seed, start: Nest.addDays(start, -150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: Nest.addDays(start, -2), f: 100 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } });
};
const guard = (s, id, day = DAY) => Nest.setHelper(s, 'gd', id, day, NOW).state;
// Každý den usadit a postarat se o základní potřeby (bez úklidu: nepořádek roste); events = všechny události
const careDays = (state, from, n, { skip = [] } = {}) => {
    let s = state;
    const events = [];
    for (let i = 0; i < n; i++) {
        const day = Nest.addDays(from, i);
        const r = Nest.settle(s, day, NOW);
        s = r.state;
        events.push(...r.events.map(e => ({ ...e, day })));
        if (!s.c.tvor || !Nest.inHome(s.c.tvor)) continue;
        s = Nest.devGive(s, day, { items: { brouci: 1, koupel: 1, lampicka: 1 } }, NOW).state;
        for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['nalada', null], ['odpocinek', 'lampicka'], ['voda', null]]) {
            if (skip.includes(need)) continue;
            const r2 = Nest.care(s, day, need, item, NOW);
            assert.ok(r2.ok, `${day} ${need}: ${r2.reason}`);
            s = r2.state;
            events.push(...(r2.events || []).map(e => ({ ...e, day })));
        }
    }
    return { state: s, events };
};
const sickDay = (events, ill) => (events.find(e => e.kind === 'sick' && e.ill === ill) || {}).day || '';

test('Odvaha strážce od 3 pírek: mládě nechytí parazity, nepořádek přibývá napůl, zpráva jednou; bez strážce paraziti 20. den', () => {
    const plain = careDays(nest({ forest: { sisa: { name: 'Šiška', pk: { o: 3 } } } }), DAY, 26);
    assert.equal(sickDay(plain.events, 'paraziti'), at(Nest.PARASITE_AFTER), 'bez strážce paraziti po 20 dnech bez úklidu');
    let s = guard(nest({ forest: { sisa: { name: 'Šiška', pk: { o: 3 } } } }), 'sisa');
    const run = careDays(s, DAY, 26);
    s = run.state;
    assert.equal(sickDay(run.events, 'paraziti'), '', 'se statečným strážcem paraziti nepřijdou');
    assert.deepEqual(s.c.sisa.sv, { o3: DAY }, 'dovednost Odvaha 3 od prvního dne');
    // Dny bez úklidu napůl: 25 dní, z toho 25 hlídaných → 25 − 13 = 12
    assert.equal(Nest.dirtDays(s, s.c.tvor, at(25)), 12);
    assert.equal(Nest.dirtDays(plain.state, plain.state.c.tvor, at(19)), 19);
    assert.equal(Nest.messInfo(s, s.c.tvor, at(25)).dirty, false, 'nepořádek je teprve na úrovni 12 dní');
    // Zpráva o parazitech v den, kdy by bez strážce přišli; nejvýš jedna zpráva denně
    const news = run.events.filter(e => e.kind === 'strazce');
    assert.deepEqual(news.filter(e => e.what === 'paraziti').map(e => e.day), [at(Nest.PARASITE_AFTER)]);
    const days = news.map(e => e.day);
    assert.equal(new Set(days).size, days.length, 'nejvýš jedna zpráva denně');
    // Nepořádek: zpráva jen v den, kdy by bez strážce přibyla vrstva (4, 7, 14 dní bez úklidu), a jen když díky němu nepřibyla
    assert.deepEqual(news.filter(e => e.what === 'neporadek').map(e => e.day), [at(4), at(7), at(14)]);
    // Odvolání strážce nic zpětně nemění: zapsané dny hlídání (state.sg) platí dál, nové dny se počítají celé
    const off = Nest.setHelper(s, 'gd', '', at(25), NOW).state;
    assert.deepEqual(off.sg, { [DAY]: [at(25), 3] });
    const after = careDays(off, at(26), 10);
    assert.equal(Nest.dirtDays(after.state, after.state.c.tvor, at(26)), 13, 'den bez strážce se počítá celý');
    // Paraziti až když dny bez úklidu (hlídané napůl) dosáhnou 20 v den bez strážce: 12,5 + 8 celých dní
    assert.equal(sickDay(after.events, 'paraziti'), at(33));
});

test('Odvaha: méně než 3 pírka nic nemění, s 5 pírky nemoc o den později (3 a 4 ne), zpráva o nemoci jednou', () => {
    const ill = (pk) => {
        let s = nest({ forest: { sisa: { name: 'Šiška', pk } } });
        s = guard(s, 'sisa');
        // Hlad se neplní: bez strážce nemoc 5. den bez jídla
        return careDays(s, DAY, 8, { skip: ['hlad'] });
    };
    assert.equal(sickDay(ill({ o: 2 }).events, 'bricho'), at(4), 'bez Odvahy 3 nic: nemoc za 5 dní od včerejší péče');
    assert.equal(sickDay(ill({ o: 2 }).events, 'paraziti'), '');
    assert.equal(sickDay(ill({ o: 4 }).events, 'bricho'), at(4), 'Odvaha 4: nemoc stejně');
    const five = ill({ o: 5 });
    assert.equal(sickDay(five.events, 'bricho'), at(5), 'Odvaha 5: o den později');
    assert.deepEqual(five.events.filter(e => e.kind === 'strazce' && e.what === 'nemoc').map(e => e.day), [at(4)]);
    assert.deepEqual(Object.keys(five.state.c.sisa.sv).sort(), ['o3', 'o5']);
    // Vejce doma se strážcem s Odvahou 5: vejce neonemocní (oddíl 51), takže ani strážce nemá co hlásit
    let egg = nest({ forest: { sisa: { name: 'Šiška', pk: { o: 5 } } } });
    egg.c.tvor = { ...egg.c.tvor, hatched: '', grown: [], gn: 0, done: { teplo: at(-1) } };
    egg = Nest.parse(egg);
    egg = guard(egg, 'sisa');
    const eggRun = careDays(egg, DAY, 7, { skip: ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda'] });
    assert.equal(sickDay(eggRun.events, 'ryma'), '');
    assert.equal(eggRun.events.some(e => e.kind === 'strazce'), false);
});

test('jen od STRAZCE_FROM a nikdy zpětně: před ním nic, dovednost platí od dne, kdy ji hnízdo poznalo', () => {
    const before = Nest.addDays(DAY, -30);
    let s = nest({ forest: { sisa: { name: 'Šiška', pk: { o: 5, h: 5 } } }, start: before });
    s = guard(s, 'sisa', before);
    const early = careDays(s, before, 28, { skip: ['hlad'] });
    assert.equal(sickDay(early.events, 'bricho'), Nest.addDays(before, 4), 'před startem nemoc beze změny');
    assert.equal(early.events.filter(e => /^strazce/.test(e.kind)).length, 0, 'před startem žádné zprávy ani dovednosti');
    assert.equal(early.state.sg, undefined);
    assert.equal(early.state.c.sisa.sv, undefined);
    assert.equal(Nest.forestFind(early.state, Nest.addDays(DAY, -1)), null, 'nález v lese až od startu');
    // Dny před startem se nepočítají napůl ani po startu
    const s2 = Nest.settle(nest({ forest: { sisa: { name: 'Šiška', pk: { o: 5 } } }, start: Nest.addDays(DAY, -6) }), Nest.addDays(DAY, -6), NOW).state;
    const g2 = guard(s2, 'sisa', Nest.addDays(DAY, -6));
    const later = Nest.settle(Nest.settle(g2, DAY, NOW).state, at(4), NOW).state;
    assert.equal(Nest.guardDays(later, at(4)).size, 5, 'hlídané dny jen od startu (dnešek včetně)');
    assert.equal(Nest.dirtDays(later, later.c.tvor, at(4)), 10 - 3, '6 dní před startem celé, 4 po něm napůl (zaokrouhleno nahoru)');
    // Strážce, který Odvahu 3 získá až později, pomáhá až od toho dne
    let grow = guard(nest({ forest: { sisa: { name: 'Šiška' } } }), 'sisa');
    grow = careDays(grow, DAY, 3).state;
    assert.equal(Nest.guardDays(grow, at(2)).size, 0);
    grow.c.sisa.pk = { o: 3 };
    grow = Nest.settle(grow, at(3), NOW).state;
    assert.deepEqual(grow.c.sisa.sv, { o3: at(3) });
    assert.deepEqual([...Nest.guardDays(grow, at(3)).keys()], [at(3)]);
    assert.equal(Nest.levelOn(grow.c.sisa, 'o', at(2)), 0);
    assert.equal(Nest.levelOn(grow.c.sisa, 'o', at(3)), 3);
});

test('Hravost strážce: Nálada za hráče od 3 jednou za 7 dní, s 5 každý 3. den, pevné dny ze semínka, výměna strážce nezrychlí', () => {
    assert.deepEqual(Nest.PLAY_EVERY, { 3: 7, 5: 3 });
    const plays = (pk, n = 21, seed = 'testseed') => {
        let s = guard(nest({ forest: { sisa: { name: 'Šiška', pk } }, seed }), 'sisa');
        const run = careDays(s, DAY, n);
        return run.events.filter(e => e.kind === 'strazce-hra').map(e => e.day);
    };
    for (const [pk, every] of [[{ h: 3 }, 7], [{ h: 4 }, 7], [{ h: 5 }, 3]]) {
        const days = plays(pk);
        assert.ok(days.length >= Math.floor(21 / every) && days.length <= Math.ceil(21 / every), `${JSON.stringify(pk)}: ${days}`);
        for (let i = 1; i < days.length; i++) assert.equal(Nest.dayNum(days[i]) - Nest.dayNum(days[i - 1]), every);
        assert.ok(days.every(d => Nest.playDay('testseed', every, d)), 'dny rytmu pevné ze semínka');
    }
    assert.deepEqual(plays({ h: 2 }), [], 'Hravost 2: nic');
    assert.notDeepEqual(plays({ h: 3 }, 21, 'testseed'), plays({ h: 3 }, 21, 'jineseminko'), 'jiný hráč, jiné dny');
    // Hraní splní Náladu (Co dnes potřebuje, růst), nespočítá se do péče hráče (odlet), hráč může Náladu splnit i sám s peříčky
    let s = guard(nest({ forest: { sisa: { name: 'Šiška', pk: { h: 5 } } } }), 'sisa');
    let day = DAY;
    while (!Nest.playDay(s.seed, 3, day)) day = Nest.addDays(day, 1);
    s = careDays(s, DAY, Nest.dayNum(day) - Nest.dayNum(DAY)).state;
    const r = Nest.settle(s, day, NOW);
    assert.deepEqual(r.events.filter(e => e.kind === 'strazce-hra'), [{ kind: 'strazce-hra', id: 'sisa', kids: ['tvor'] }]);
    s = r.state;
    assert.equal(s.c.tvor.hs, day);
    assert.equal(s.sh, day);
    const v = Nest.creatureView(s, 'tvor', day);
    const nalada = v.list.needs.find(n => n.id === 'nalada');
    assert.equal(nalada.today, true);
    assert.equal(nalada.guard, true);
    assert.equal(nalada.level, 100);
    assert.equal(s.c.tvor.done.nalada, Nest.addDays(day, -1), 'péče hráče (odlet, Pouto) se nemění');
    const own = Nest.care(s, day, 'nalada', null, NOW);
    assert.ok(own.ok && !own.repeat, 'hráč splní Náladu sám jako obvykle');
    assert.ok(Nest.balance(own.state).feathers > Nest.balance(s).feathers, 'a dostane peříčko');
    assert.equal(Nest.creatureView(own.state, 'tvor', day).list.needs.find(n => n.id === 'nalada').guard, undefined);
    assert.ok(Nest.care(own.state, day, 'nalada', null, NOW).repeat, 'pak už jen znovu pro radost');
    // Celý den hotový jen s hraním strážce: den růstu se zapíše
    let full = s;
    for (const [need, item] of [['hlad', 'brouci'], ['cistota', 'koupel'], ['odpocinek', 'lampicka'], ['voda', null]]) {
        full = Nest.devGive(full, day, { items: { [item || 'brouci']: 1 } }, NOW).state;
        full = Nest.care(full, day, need, item, NOW).state;
    }
    assert.ok(full.c.tvor.grown.includes(day), 'Co dnes potřebuje hotové díky strážci: den růstu');
    // Výměna strážce rytmus nezrychlí: jiný hravý strážce další den nehraje (state.sh)
    let swap = nest({ forest: { sisa: { name: 'Šiška', pk: { h: 5 } }, bob: { name: 'Bob', pk: { h: 5 } } } });
    swap = guard(swap, 'sisa');
    const swapRun = careDays(swap, DAY, 12);
    let st = swapRun.state;
    const first = swapRun.events.filter(e => e.kind === 'strazce-hra').map(e => e.day);
    const last = first[first.length - 1];
    st = Nest.setHelper(st, 'gd', 'bob', at(12), NOW).state;
    const more = careDays(st, at(12), 6).events.filter(e => e.kind === 'strazce-hra').map(e => e.day);
    assert.ok(more.every(d => Nest.dayNum(d) - Nest.dayNum(last) >= 3), `${last} → ${more}`);
    // Hraní splní jen Náladu
    assert.equal(Nest.guardPlayDay({ hs: day }, 'hlad'), '');
    assert.equal(Nest.guardPlayDay({ hs: day }, 'nalada'), day);
});

test('nová dovednost: oznámení jednou za tvora a úroveň (mládě i strážce), po sloučení se neopakuje', () => {
    let s = nest({ forest: { sisa: { name: 'Šiška', pk: { o: 5, h: 3 } }, les: { name: 'Les', pk: { o: 5 } } } });
    s.c.tvor.pk = { h: 3 };
    s = Nest.parse(s);
    s = guard(s, 'sisa');
    const r = Nest.settle(s, DAY, NOW);
    const ups = r.events.filter(e => e.kind === 'strazce-up');
    assert.deepEqual(ups.map(e => [e.id, e.keys, e.guard]).sort(), [['sisa', ['o3', 'o5', 'h3'], true], ['tvor', ['h3'], false]]);
    assert.equal(r.state.c.les.sv, undefined, 'dospělý v lese bez role se neoznamuje');
    const again = Nest.settle(r.state, at(1), NOW);
    assert.equal(again.events.filter(e => e.kind === 'strazce-up').length, 0, 'podruhé ne');
    // Sloučení: dovednost od dřívějšího dne, oznámení se neopakuje
    const other = Nest.settle(s, at(1), NOW).state;
    const merged = Nest.merge(r.state, other);
    assert.equal(merged.c.sisa.sv.o3, DAY);
    assert.equal(Nest.settle(merged, at(2), NOW).events.filter(e => e.kind === 'strazce-up').length, 0);
    // Texty v rodu tvora, k hráči bez rodu; nic nekončí třemi tečkami
    const texts = StrazceUi.news(r.state, r.events);
    assert.ok(texts.includes('Šiška teď umí zahnat parazity, oddálit nemoc o den a hrát si s mládětem!'), texts.join(' | '));
    assert.ok(texts.includes('Pírko si teď umí hrát s mládětem! Pomůže, až bude strážcem hnízda.'), texts.join(' | '));
});

test('sloučení dvou zařízení: dny hlídání sjednocené, hraní a zpráva pozdější den, nic se nezdvojí', () => {
    let a = guard(nest({ forest: { sisa: { name: 'Šiška', pk: { o: 3, h: 5 } } } }), 'sisa');
    const runA = careDays(a, DAY, 10).state;
    // Druhé zařízení: strážce s Odvahou 5 jen prvních 5 dní
    let b = nest({ forest: { sisa: { name: 'Šiška', pk: { o: 5, h: 5 } } } });
    b = guard(b, 'sisa');
    const runB = Nest.setHelper(careDays(b, DAY, 5).state, 'gd', '', at(4), NOW).state;
    const merged = Nest.merge(runA, runB);
    assert.deepEqual(merged.sg, { [DAY]: [at(4), 5], [at(5)]: [at(9), 3] }, 'den s vyšší úrovní vyhraje');
    assert.equal(merged.sh, maxDay(runA.sh, runB.sh));
    assert.equal(merged.sz, maxDay(runA.sz, runB.sz));
    assert.equal(merged.c.tvor.hs, maxDay(runA.c.tvor.hs, runB.c.tvor.hs));
    assert.deepEqual(Nest.merge(runB, runA).sg, merged.sg, 'sloučení nezáleží na pořadí');
    // Uložení a načtení: neplatné úseky se zahodí
    const raw = JSON.parse(JSON.stringify(merged));
    raw.sg['2026-12-01'] = ['2026-11-01', 3];
    raw.sg['2026-12-02'] = ['2026-12-03', 4];
    raw.c.tvor.sv = { o3: DAY, x9: DAY };
    raw.c.tvor.hs = 'nesmysl';
    const back = Nest.parse(raw);
    assert.deepEqual(back.sg, merged.sg);
    assert.deepEqual(back.c.tvor.sv, { o3: DAY });
    assert.equal(back.c.tvor.hs, undefined);
});

test('hravé sovy v lese: šance 10/15/20 % podle nejhravějšího, aspoň dva v lese, vyzvednutí jednou denně i po sloučení', () => {
    assert.deepEqual(Nest.FIND_CHANCE, { 3: 0.1, 4: 0.15, 5: 0.2 });
    const forestOf = (h, extra = {}) => Nest.parse({ ...nest({ forest: { sisa: { name: 'Šiška', pk: { h } }, druha: { name: 'Druhá', pk: { h: 2 } }, ...extra } }), seed: 'les-test' });
    for (const [h, p] of [[3, 0.1], [4, 0.15], [5, 0.2]]) {
        const s = forestOf(h);
        let n = 0;
        const N = 2000;
        for (let i = 0; i < N; i++) {
            const f = Nest.forestFind(s, at(i));
            if (f) { n++; assert.equal(f.id, 'sisa'); assert.equal(f.hravost, h); assert.ok(Nest.FIND_ITEMS.some(([id]) => id === f.item)); assert.equal(f.owl, true); }
        }
        assert.ok(Math.abs(n / N - p) < 0.03, `Hravost ${h}: ${n / N}`);
    }
    // Hravost 2: nic; jen jeden v lese: nic
    const low = forestOf(2);
    assert.ok(Array.from({ length: 200 }, (_, i) => Nest.forestFind(low, at(i))).every(f => !f));
    const alone = nest({ forest: { sisa: { name: 'Šiška', pk: { h: 5 } } } });
    assert.ok(Array.from({ length: 200 }, (_, i) => Nest.forestFind(alone, at(i))).every(f => !f));
    // Den s nálezem: vyzvednout jednou, podruhé ne; stejný den na dvou zařízeních se po sloučení nezdvojí
    const s = forestOf(5);
    let day = DAY;
    while (!Nest.forestFind(s, day)) day = Nest.addDays(day, 1);
    const find = Nest.forestFind(s, day);
    assert.deepEqual(Nest.forestFind(s, day), find, 'nález je stálý celý den');
    const one = Nest.claimFind(s, day);
    assert.ok(one.ok);
    assert.deepEqual(one.grant.i, { [find.item]: 1 });
    assert.equal(Nest.forestFind(one.state, day), null);
    assert.equal(Nest.claimFind(one.state, day).ok, false);
    const two = Nest.claimFind(s, day).state;
    const merged = Nest.merge(one.state, two);
    assert.equal(Object.keys(merged.g).filter(k => k.startsWith('nalez|')).length, 1);
    assert.equal(Nest.balance(merged).items[find.item], (Nest.balance(s).items[find.item] || 0) + 1);
    // Nejhravější najde (při shodě ten, kdo je v lese déle)
    const best = Nest.parse({ ...nest({ forest: { a: { name: 'A', pk: { h: 3 } }, b: { name: 'B', pk: { h: 4 } }, c: { name: 'C', pk: { h: 4 } } } }), seed: 'les-test' });
    let d2 = DAY;
    while (!Nest.forestFind(best, d2)) d2 = Nest.addDays(d2, 1);
    assert.equal(Nest.forestFind(best, d2).id, 'b');
    // Text po vyzvednutí, v lese jen sovy
    assert.equal(StrazceUi.findText(s, one), `Hravé sovy si hrály a našly: ${Nest.ITEMS[find.item].name.toLowerCase()}.`);
});

test('upozornění počítají se strážcem: dny nemocí stejné jako z celého stavu', () => {
    let s = guard(nest({ forest: { sisa: { name: 'Šiška', pk: { o: 5 } } } }), 'sisa');
    s = Nest.settle(s, DAY, NOW).state;
    const alerts = Nest.alerts(s, DAY, NOW);
    const sick = alerts.filter(a => a.k === 'sick').map(a => a.d);
    // Bez další péče: včerejší péče + 5 dní, se strážcem s Odvahou 5 o den později
    assert.equal(sick[0], at(5));
    const plain = Nest.alerts(Nest.settle(nest({ forest: { sisa: { name: 'Šiška', pk: { o: 5 } } } }), DAY, NOW).state, DAY, NOW);
    assert.equal(plain.filter(a => a.k === 'sick')[0].d, at(4));
});

test('texty: zprávy v rodu strážce, karta Nálady, K čemu podle pírek, bez trojteček', () => {
    const s = nest({ forest: { sisa: { name: 'Šiška', pk: { o: 3 } } } });
    const g = s.c.sisa;
    const he = Nest.isMasc(g);
    const f = (fe, ma) => (he ? ma : fe);
    assert.equal(StrazceUi.guardText(g, 'paraziti'), `Šiška ${f('zahnala', 'zahnal')} parazity.`);
    assert.equal(StrazceUi.guardText(g, 'neporadek'), `Šiška ${f('hlídala', 'hlídal')}, nepořádku přibylo méně.`);
    assert.equal(StrazceUi.playText(g), `Šiška si s mládětem ${f('pohrála', 'pohrál')}.`);
    const card = StrazceUi.playCard(guard(s, 'sisa'));
    assert.equal(card.kind, 'info');
    assert.equal(card.ready, false);
    assert.equal(card.why, `Šiška si s mládětem ${f('pohrála', 'pohrál')}. Pohrát si můžeš i ty.`);
    for (const text of ['paraziti', 'nemoc', 'neporadek'].map(w => StrazceUi.guardText(g, w))) assert.doesNotMatch(text, /…|\.\.\./);
    // K čemu v okně schopnosti: jedna pravdivá věta podle pírek (nest-schopnost-ui.js, MEANS.o a MEANS.h)
    const means = (t, n) => {
        const st = Nest.parse({ ...s, c: { ...s.c, sisa: { ...g, pk: { [t]: n } } } });
        return SkillUi.info(st, 'sisa', DAY, t).rows.find(r => r.k === 'means').text;
    };
    assert.equal(means('o', 2), 'Od 3 pírek jako strážce zažene parazity a hlídá nepořádek.');
    assert.equal(means('o', 3), 'Jako strážce zažene parazity a hlídá nepořádek, s 5 pírky oddálí i nemoc.');
    assert.equal(means('o', 5), 'Jako strážce zažene parazity, hlídá nepořádek a oddálí nemoc o den.');
    assert.equal(means('h', 2), 'Od 3 pírek si jako strážce hraje s mládětem a v lese občas něco najde.');
    assert.equal(means('h', 4), 'Jako strážce si jednou za týden hraje s mládětem a v lese občas něco najde.');
    assert.equal(means('h', 5), 'Jako strážce si každý třetí den hraje s mládětem a v lese občas něco najde.');
    for (const t of ['o', 'h']) for (const n of [1, 3, 5]) assert.match(means(t, n), /^[^.]+\.$/, 'jedna věta');
});
