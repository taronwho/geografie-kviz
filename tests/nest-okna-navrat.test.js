// Hnízdo, oddíl 105 (docs/sovicka/105-okna-po-navratu.md): texty u dospělého v lese (kdo mu uvolní místo, o jakou roli hráč přijde
// vypuštěním) a okna událostí po návratu (nest-udalosti-ui.js): hráč se dozví o všem, nejvýš ve třech oknech.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Profile = require('../nest-profile.js');
const LesUi = require('../nest-les-ui.js');
const Udalosti = require('../nest-udalosti-ui.js');

const DAY = '2026-12-07';
const NOW = 1765100000000;
const ago = (n) => Nest.addDays(DAY, -n);
const EGG = { s: 'ovalne-hladke', c: 'kremova' };
const base = { grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, col: 'puvodni' };
const adult = (name, extra = {}) => ({ ...base, eg: EGG, sp: 'kalous', got: ago(90), hatched: ago(83), gn: 70, name, nameAt: 1, w: 'forest', at: 2, adult: ago(13), ...extra });
const young = (name, extra = {}) => ({ ...base, eg: EGG, sp: 'kalous', got: ago(20), hatched: ago(12), grown: Array.from({ length: 10 }, (_, i) => ago(11 - i)), name, nameAt: 1, w: 'nest', at: 1, ...extra });
const make = (c, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'oknaseed', start: ago(200), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 50 } }, dev: {}, sits: {},
    base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra
});
const itemOf = (s, id, item) => Profile.moreItems(s, id, DAY).find(it => it.id === item);

test('Vzít domů: text řekne pravdu, když v hnízdě bydlí dospělý', () => {
    const empty = make({ a: adult('Alfa') });
    assert.equal(Nest.bringSwap(empty, 'a'), '');
    assert.equal(itemOf(empty, 'a', 'bring').text, 'Vrátí se domů do prázdného hnízda.');
    const full = make({ a: adult('Alfa'), b: adult('Beta', { w: 'nest' }) });
    assert.equal(Nest.bringSwap(full, 'a'), 'b');
    const item = itemOf(full, 'a', 'bring');
    assert.deepEqual([item.off, item.text], [false, 'Vrátí se do hnízda. Beta odtud odejde do Sovího lesa.']);
    const r = Nest.bringHome(full, 'a', DAY, NOW);
    assert.deepEqual([r.swapped, r.state.c.b.w], ['b', 'forest'], 'text odpovídá tomu, co se stane');
    // Mládě v hnízdě: jít domů nejde
    const kid = make({ a: adult('Alfa'), b: young('Beta') });
    assert.equal(Nest.bringSwap(kid, 'a'), '');
    assert.equal(itemOf(kid, 'a', 'bring').off, true);
    // Bez jména druh
    assert.match(itemOf(make({ a: adult('Alfa'), b: adult('', { w: 'nest' }) }), 'a', 'bring').text, /^Vrátí se do hnízda\. [^ ]+.* odtud odejde do Sovího lesa\.$/);
});

test('Vzít domů: krmítko, domov a víc obsazených hnízd', () => {
    const krm = make({ a: adult('Alfa', { sp: 'hyl' }), b: adult('Beta', { sp: 'hyl', w: 'krmitko' }) });
    assert.equal(itemOf(krm, 'a', 'bring').text, 'Vrátí se do Vánočního krmítka. Beta odtud odejde do Sovího lesa.');
    const domov = make({ a: adult('Alfa', { sp: 'dracek' }), b: adult('Beta', { sp: 'dracek', w: Nest.placeOf({ sp: 'dracek' }) }) });
    assert.equal(itemOf(domov, 'a', 'bring').text, `Vrátí se ${Nest.SITE_INFO[Nest.placeOf({ sp: 'dracek' })].to}. Beta odtud odejde do Sovího lesa.`);
    // Postavená lípa, v obou hnízdech dospělí: hráč si místo vybere v okně; s jedním volným hnízdem prázdné hnízdo
    const bd = { 'lipa|1': ago(9), 'lipa|2': ago(8), 'lipa|3': ago(7) };
    const two = make({ a: adult('Alfa'), b: adult('Beta', { w: 'nest' }), c: adult('Gama', { w: 'lipa' }) }, { bd });
    assert.equal(itemOf(two, 'a', 'bring').text, 'Vybereš si, kam půjde. Kdo tam teď bydlí, odejde do Sovího lesa.');
    const free = make({ a: adult('Alfa'), b: adult('Beta', { w: 'nest' }) }, { bd });
    assert.equal(itemOf(free, 'a', 'bring').text, 'Vrátí se domů do prázdného hnízda.');
});

test('Vypuštění parťáka nebo strážce řekne, o co hráč přijde', () => {
    const c = { a: adult('Alfa'), b: adult('Beta', { at: 3 }) };
    const lost = (s, id = 'a') => LesUi.rolesLost(Nest, s, id);
    assert.equal(lost(make(c)), '', 'bez role nic');
    assert.equal(lost(make(c, { pt: 'a', ptAt: 5 })), 'Přijdeš tím o parťáka, který radí v otázkách. Vybrat si pak můžeš jiného.');
    assert.equal(lost(make(c, { pt: 'a', ptAt: 5 }), 'b'), '', 'jiný tvor roli nemá');
    assert.equal(lost(make(c, { gd: 'a', gdAt: 5 })), 'Přijdeš tím o strážce hnízda. Vybrat si pak můžeš jiného.');
    assert.equal(lost(make({ a: c.a }, { pt: 'a', ptAt: 5, gd: 'a', gdAt: 5 })), 'Přijdeš tím o parťáka i strážce hnízda.', 'v lese nikdo další');
});

// ----- Okna událostí (nest-udalosti-ui.js) -----
const fem = (c, f, m) => (Nest.isMasc(c) ? m : f);
const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
const egg = (extra = {}) => ({ ...base, eg: EGG, sp: '', got: ago(3), hatched: '', st: ago(3), w: 'sklad', at: 1, ...extra });
const gone = (name, end = 'flown') => adult(name, { w: 'memory', end, endDay: DAY, adult: '', gn: 20 });
const rowsOf = (s, events) => Udalosti.rows(Nest, s, events, { fem, plural }).map(r => [r.kind, r.title]);
const kindsOf = (s, events) => Udalosti.plan(Nest, s, events).windows.map(w => [w.kind, ...w.events.map(e => e.kind)]);

test('po dlouhé pauze se hráč dozví o všem, co settle udělal', () => {
    // Dva tvorové a vejce v hnízdech, o které se nikdo 40 dní nestaral, a dvě stará vejce ve skladu
    const bd = {};
    for (const site of ['lipa', 'skala']) for (const n of [1, 2, 3]) bd[`${site}|${n}`] = ago(50);
    const kid = (name, w) => young(name, { got: ago(60), hatched: ago(52), grown: [ago(51), ago(50)], w });
    const s = make({
        a: kid('Alfa', 'nest'), b: kid('Beta', 'lipa'), v: egg({ got: ago(45), st: '', w: 'skala' }), x: egg({ got: ago(70), st: ago(70) }), y: egg({ got: ago(70), st: ago(70) })
    }, { bd });
    const r = Nest.settle(s, DAY, NOW);
    const todo = Udalosti.plan(Nest, r.state, r.events);
    assert.equal(todo.windows.length, 1, 'jedno okno');
    const text = Udalosti.rows(Nest, r.state, todo.windows[0].events, { fem, plural }).map(x => `${x.title} ${x.text}`).join('\n');
    for (const part of [/Alfa/, /Beta/, /Vejce zchladlo/, /Ve skladu vychladla 2 vejce/, /20 peříček/]) assert.match(text, part);
    assert.equal(todo.windows[0].events.filter(e => e.kind === 'new-egg').length, 3);
    assert.equal(Udalosti.newEggs(3), 'Mudrlant ti dal do skladu 3 nová vejce. Do hnízda je vložíš, až budeš chtít.');
});

test('rozdělení do oken: jedna věc jako dřív, víc věcí v přehledu, dospělí zvlášť, nejvýš tři okna', () => {
    const s = make({ a: gone('Alfa'), b: gone('Beta'), d1: adult('Dita', { w: 'nest' }), d2: adult('Dan'), d3: adult('Dora'), n: egg() });
    const ev = (kind, id, extra = {}) => ({ kind, id, ...extra });
    assert.deepEqual(kindsOf(s, [ev('flown', 'a'), ev('new-egg', 'n')]), [['one', 'flown', 'new-egg']]);
    assert.deepEqual(kindsOf(s, [ev('adult', 'd1'), ev('flown', 'a'), { kind: 'sleep-items' }]), [['one', 'flown', 'sleep-items'], ['one', 'adult']]);
    assert.deepEqual(kindsOf(s, [ev('adult', 'd1'), ev('flown', 'a'), ev('adult', 'd2'), ev('flown', 'b')]), [['list', 'flown', 'flown'], ['one', 'adult'], ['one', 'adult']]);
    assert.deepEqual(kindsOf(s, [ev('flown', 'a'), ev('adult', 'd1'), ev('adult', 'd2'), ev('adult', 'd3')]), [['one', 'flown'], ['adults', 'adult', 'adult', 'adult']]);
    assert.deepEqual(kindsOf(s, [{ kind: 'winter-scarf' }]), []);
    assert.equal(Udalosti.plan(Nest, s, [{ kind: 'winter-scarf' }]).small.length, 1, 'jen drobnost: krátká zpráva');
    // Totéž dvakrát jen jednou
    assert.deepEqual(kindsOf(s, [ev('flown', 'a'), ev('flown', 'a')]), [['one', 'flown']]);
});

test('okna ukazují jen to, co pořád platí (mezitím přišla data z účtu)', () => {
    const s = make({ a: young('Alfa'), v: egg(), k: egg({ w: 'nest', st: '' }) });
    const events = [{ kind: 'flown', id: 'a' }, { kind: 'cooled', id: 'v' }, { kind: 'super-stored', id: 'k' }, { kind: 'stored-cooled', id: 'v', feathers: 10 }, { kind: 'sick', id: 'a', ill: 'ryma' }, { kind: 'adult', id: 'a' }];
    assert.deepEqual(kindsOf(s, events), []);
});

test('řádky přehledu: shoda podle rodu, víc jmen, nemoci s lékem', () => {
    const s = make({
        a: gone('Alfa'), b: gone('Beta'), c: gone('Cyril'), d: gone('Dan'), e: gone('Ema'), v1: egg({ w: 'memory', end: 'cooled', st: '' }), v2: egg({ w: 'memory', end: 'cooled', st: '' }),
        m: young('Míša', { sick: { ryma: DAY, zizen: DAY } }), o: young('Olin', { w: 'lipa', sick: { ryma: DAY } })
    });
    const flown = (...ids) => ids.map(id => ({ kind: 'flown', id }));
    assert.match(rowsOf(s, flown('a'))[0][1], /^Alfa odletěla? do lesa$/);
    assert.match(rowsOf(s, flown('a', 'b', 'c'))[0][1], /^Do lesa odletěl[iy]: Alfa, Beta a Cyril$/);
    assert.match(rowsOf(s, flown('a', 'b', 'c', 'd', 'e'))[0][1], /: Alfa, Beta a 3 další$/);
    // Mezi nimi tvor bez křídel: „odešli“ platí pro všechny
    const mixed = make({ a: gone('Alfa'), k: { ...gone('Koj'), sp: 'koi' } });
    assert.match(rowsOf(mixed, flown('a', 'k'))[0][1], /^Do lesa odešl[iy]: Alfa a Koj$/);
    assert.deepEqual(rowsOf(s, [{ kind: 'cooled', id: 'v1' }, { kind: 'cooled', id: 'v2' }, ...flown('a')]).map(r => r[0]), ['flown', 'cooled'], 'pevné pořadí');
    assert.equal(rowsOf(s, [{ kind: 'cooled', id: 'v1' }, { kind: 'cooled', id: 'v2' }])[0][1], 'Zchladla 2 vejce');
    const [one] = Udalosti.rows(Nest, s, [{ kind: 'sick', id: 'm', ill: 'ryma' }, { kind: 'sick', id: 'm', ill: 'zizen' }], { fem, plural });
    assert.match(one.title, /^Míša onemocněla?: rýma a žízeň$/);
    assert.equal(one.text, 'Pomůže čaj s medem a čerstvá voda s minerály. Léky koupíš v Tržnici.');
    const [two] = Udalosti.rows(Nest, s, [{ kind: 'sick', id: 'm', ill: 'ryma' }, { kind: 'sick', id: 'o', ill: 'ryma' }], { fem, plural });
    assert.match(two.title, /^Onemocněl[iy]: Míša \(rýma\) a Olin \(rýma\)$/);
    assert.equal(two.text, 'Pomůže čaj s medem. Lék koupíš v Tržnici.');
    // Víc nemocí najednou: jen počet, ať okno zůstane krátké
    const many = make({ m: young('Míša', { sick: { ryma: DAY, zizen: DAY, stesk: DAY } }) });
    const [three] = Udalosti.rows(Nest, many, ['ryma', 'zizen', 'stesk'].map(ill => ({ kind: 'sick', id: 'm', ill })), { fem, plural });
    assert.match(three.title, /^Míša onemocněla?$/);
    assert.equal(three.text, 'Má 3 nemoci najednou. Co pomůže, uvidíš v hnízdě. Léky koupíš v Tržnici.');
});

test('drobnosti pod přehledem: co se nevejde, řekne krátká zpráva po zavření', () => {
    const long = Array.from({ length: 6 }, (_, i) => `${i} ${'a'.repeat(98)}`);
    const many = Udalosti.fitNews(long, 4);
    assert.deepEqual([many.inside.length, many.later.length], [1, 5]);
    assert.deepEqual(Udalosti.fitNews(['krátká', '', 'věta'], 6), { inside: ['krátká', 'věta'], later: [] });
});

// Fronta oken bez prohlížeče: dialog jen zapisuje, co se otevřelo
const flow = (state, events, extra = {}) => {
    const log = [];
    let handler = null;
    let pending = events;
    const ctx = {
        adultWord: () => 'Dospělá sova', BTN: '', deps: { closeDialog: () => log.push('zavřít') }, dialog: (title, body, onClick) => { log.push(title); handler = onClick; return null; },
        esc: String, feather: () => '', fem, load: () => state, Nest, newsOf: (s, list) => list.filter(e => e.kind === 'winter-scarf').map(() => 'Šála.'),
        one: (list, more) => { log.push(`${list[0].kind}${more ? ' >' : ''}`); }, plural, revealCards: () => false, screen: () => true, thumb: () => '', toast: (text) => log.push(`zpráva ${text}`),
        busy: false, get pendingEvents() { return pending; }, set pendingEvents(value) { pending = value; }, ...extra
    };
    const ui = Udalosti.create(ctx);
    return { log, ui, ctx, click: () => handler({ target: { closest: () => true } }) };
};

test('fronta: Dál otevře další okno, nakonec se okno zavře; při proměně tvora se čeká', () => {
    const s = make({ a: gone('Alfa'), b: gone('Beta'), d: adult('Dita', { w: 'nest' }) });
    const events = [{ kind: 'flown', id: 'a' }, { kind: 'flown', id: 'b' }, { kind: 'adult', id: 'd' }];
    const f = flow(s, events);
    f.ctx.busy = true;
    f.ui.show();
    assert.deepEqual(f.log, [], 'proměna běží');
    f.ctx.busy = false;
    f.ui.show();
    assert.deepEqual(f.log, ['Co se v Hnízdě stalo']);
    f.click();
    assert.deepEqual(f.log.slice(1), ['adult']);
    assert.equal(f.ui.next(), false);
    // Jen drobnost je krátká zpráva bez okna
    const small = flow(s, [{ kind: 'winter-scarf' }]);
    small.ui.show();
    assert.deepEqual(small.log, ['zpráva Šála.']);
    // Událost, která přijde až později (po synchronizaci), se ukáže taky
    const late = flow(s, []);
    late.ui.show();
    late.ctx.pendingEvents = [{ kind: 'flown', id: 'a' }];
    late.ui.show();
    assert.deepEqual(late.log, ['flown']);
});
