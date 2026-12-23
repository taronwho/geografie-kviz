// Návod Jak se hraje (duel-navod-ui.js, docs/sovicka/85-karetni-duel.md oddíl 85.31): osm stránek, na každé nejvýš tři krátké věty,
// slova jako na kartách, čísla podle pravidel a katalogu a stejné chování, jaké má engine.
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Karta = require('../duel-karta-ui.js');
const Navod = require('../duel-navod-ui.js');

const R = K.RULES;
const info = { hero: { name: 'Hůhů', sp: 'kalous', st: 5 }, foe: 'lstivka', last: { act: 'start', text: 'Hrát' }, close: true };
const page = (id) => Navod.PAGES.find(p => p.id === id);
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const words = (p) => [p.title, p.alt, plain(p.art(info)), ...p.lines].join(' ');

test('Návod: osm stránek od cíle hry po ikony, na každé nejvýš tři věty', () => {
    assert.deepEqual(Navod.PAGES.map(p => p.id), ['cil', 'karta', 'tah', 'utok', 'hlidka', 'karty', 'skupiny', 'ikony']);
    for (const p of Navod.PAGES) {
        assert.ok(p.title && p.lines.length <= 3, p.id);
        for (const line of p.lines) assert.ok(/^\p{Lu}.*\.$/u.test(line) && line.length <= 115, line);
        assert.equal(Boolean(p.scroll), p.id === 'ikony', 'posouvat se smí jen seznam ikon');
    }
});

test('Návod: žádná zakázaná slova, trojtečky, středníky ani styly v HTML', () => {
    for (const p of Navod.PAGES) {
        const text = words(p);
        assert.doesNotMatch(text, /…|\.\.\.|;|undefined|zraněn|zásah|vyléč|při příchodu|vrací se domů|aura/i, p.id);
        assert.doesNotMatch(p.art(info), /\sstyle=/, p.id);
    }
    Navod.PAGES.forEach((p, i) => assert.doesNotMatch(Navod.boxHtml(info, i), /\sstyle=/));
});

// Hra v hlavní části tahu hráče 0, na poli jsou vyjmenovaní tvorové [strana, druh, smí hned útočit]
const position = (list) => {
    const deck = [...['sycek', 'pustik', 'palena', 'kalous', 'kulisek', 'sykora', 'kos', 'vrabec', 'cap', 'vlastovka', 'kachna', 'vyrecek'], ...['rybicka', 'decka', 'mapa', 'louka', 'ostruzini', 'lupa']].map(id => ({ id }));
    let st = Duel.newGame({ seed: 'navod', first: 0, sides: [{ name: 'A', deck, hero: {} }, { name: 'B', deck, hero: {} }] });
    for (const action of [{ type: 'mulligan', side: 0, cards: [] }, { type: 'mulligan', side: 1, cards: [] }, { type: 'topic', i: 0 }, { type: 'answer', correct: true }]) {
        const res = Duel.apply(st, action);
        assert.equal(res.error, '');
        st = res.state;
    }
    const units = list.map(([side, id, ready = true]) => { const res = Duel.place(st, side, { id }, { ready }); st = res.state; return res.u; });
    return { st, units };
};

test('Návod: čísla podle pravidel a zkouška útoku, čekání a Hlídky v enginu', () => {
    assert.match(words(page('tah')), new RegExp(`do ${R.ANSWER_SECONDS} sekund`));
    assert.match(words(page('tah')), new RegExp(`nejvýš ${R.MANA_MAX}\\.`));
    assert.match(words(page('utok')), new RegExp(`−${K.SPECIES.kalous.a} výdrže.*Poražený.*−${K.SPECIES.kos.a} výdrže`));
    // Obrázek útoku: kos je poražený, kalous ztratí tolik výdrže, kolik má kos útok
    const a = position([[0, 'kalous'], [1, 'kos']]);
    const after = Duel.apply(a.st, { type: 'attack', u: a.units[0], target: a.units[1] });
    assert.equal(after.error, '');
    assert.ok(!after.state.p[1].board.some(c => c.u === a.units[1]), 'kos je poražený');
    assert.equal(after.state.p[0].board.find(c => c.u === a.units[0]).h, K.SPECIES.kalous.h - K.SPECIES.kos.a);
    assert.ok(Duel.apply(after.state, { type: 'attack', u: a.units[0], target: 'hero' }).error, 'podruhé v tahu zaútočit nejde');
    // Hrdina útok nevrací a ztratí tolik, kolik má tvor útok
    const hero = Duel.apply(a.st, { type: 'attack', u: a.units[0], target: 'hero' }).state;
    assert.deepEqual([a.st.p[1].hp - hero.p[1].hp, hero.p[0].board.find(c => c.u === a.units[0]).h], [K.SPECIES.kalous.a, K.SPECIES.kalous.h]);
    // Právě zahraný tvor čeká na další tah
    const fresh = position([[0, 'kalous', false], [1, 'kos']]);
    assert.ok(Duel.apply(fresh.st, { type: 'attack', u: fresh.units[0], target: fresh.units[1] }).error);
    // Obrázek Hlídky: na kosa ani na hrdinu to nejde, na labuť ano
    const g = position([[0, 'kalous'], [1, 'kos'], [1, 'labut']]);
    for (const [target, ok] of [[g.units[1], false], ['hero', false], [g.units[2], true]]) assert.equal(!Duel.apply(g.st, { type: 'attack', u: g.units[0], target }).error, ok, String(target));
});

test('Návod: stránka o skupinách ukazuje všechny skupiny a koho loví', () => {
    const rows = page('skupiny').art(info).split('<li>').slice(1).map(plain);
    const groups = Object.values(K.GROUPS);
    assert.equal(rows.length, groups.length);
    groups.forEach((g, i) => assert.equal(rows[i], [g.name, ...g.prey.map(p => K.GROUPS[p].name)].join(' ')));
});

test('Návod: slovníček vysvětlí každou ikonu ze hry a každá věta končí tečkou', () => {
    const rows = Navod.ICONS();
    const html = rows.join('');
    for (const art of [...Object.values(Karta.STATE_ART), 'stav-spanek', 'stav-lest', 'stat-utok', 'stat-vydrz', 'lucerna-sviti', 'lucerna-zhasnuta', 'lucerna-zlata', 'pericko-stesti']) assert.ok(html.includes(`/${art}.webp`), art);
    rows.forEach(row => assert.match(plain(row), /\.$/));
});

test('Návod: tlačítka podle místa, odkud se otevřel', () => {
    const end = Navod.PAGES.length - 1;
    assert.match(Navod.boxHtml(info, end), /data-duel-act="close">Zavřít<.*data-duel-act="start">Hrát</s);
    assert.match(Navod.boxHtml({ ...info, first: true }, 0), /Přeskočit/);
    assert.doesNotMatch(Navod.boxHtml(info, 0), /Přeskočit|Zpět/);
    assert.match(Navod.boxHtml({ ...info, clock: () => true }, 0), /Čas na otázku běží dál/);
    assert.doesNotMatch(Navod.boxHtml({ ...info, clock: () => false }, 0), /Čas na otázku běží dál/);
});

test('Návod: šipka začíná a končí u okrajů prvků, ne pod nimi', () => {
    assert.deepEqual(Navod.edge({ x: 50, y: 50, w: 40, h: 20 }, 150, 50, 3), [73, 50]);
    assert.deepEqual(Navod.edge({ x: 50, y: 50, w: 40, h: 20 }, 50, 0, 2), [50, 38]);
    const { line, head } = Navod.arrowPath([0, 0], [100, 0], 0);
    assert.match(line, /^M0\.0 0\.0Q50\.0 0\.0 100\.0 0\.0$/);
    assert.match(head, /L100\.0 0\.0L/);
});
