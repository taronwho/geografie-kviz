// Hnízdo, oddíl 24 (docs/SOVICKA.md): karty tvorů. Jediná tabulka vzácností stylů, šance podle vzácnosti tvora (každý sloupec 100 %),
// pojistka proti smůle, los ze semínka (stejný na všech zařízeních), karta při dospělosti a za milník, první karta po vydání
// (migrace dospělých), leštění (peříčka, úkol, 1× týdně, výběr ze tří, dvě nejvyšší vzácnosti ne), album stylů a sloučení zařízení.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');
const Card = require('../nest-card.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);
const adult = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, sb: { m: 4, o: 4, h: 4, p: 4 }, ...extra });
const base = (c, extra = {}) => ({ v: Nest.VERSION, seed: 'kartyseed', start: ago(100), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 1000 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra });

test('jediná tabulka vzácností: 30 stylů, 8 vzácností, styly 26–30 jen v nejvyšších dvou, šance každého sloupce dají 100 %', () => {
    assert.equal(Cards.TIERS.length, 8);
    assert.deepEqual(Cards.TIERS.map(t => t.name), ['Základní', 'Obyčejná', 'Neobvyklá', 'Vzácná', 'Epická', 'Legendární', 'Extrémně vzácná', 'Neuvěřitelně vzácná']);
    assert.equal(Object.keys(Cards.STYLE_TIER).length, 30);
    assert.deepEqual(Object.keys(Cards.STYLE_TIER).sort(), Object.keys(Cards.STYLE_NO).sort());
    assert.deepEqual(Object.values(Cards.STYLE_NO).sort((a, b) => a - b), Array.from({ length: 30 }, (_, k) => k + 1));
    for (const t of Cards.TIER_IDS) assert.ok(Cards.stylesIn(t).length >= 2, `${t} má styly`);
    assert.deepEqual(Cards.stylesIn('neuveritelna'), ['klenot', 'koruna']);
    assert.deepEqual(Cards.stylesIn('extremni'), ['polarni', 'jantar', 'geoda']);
    for (const [cls, def] of Object.entries(Cards.CLASSES)) {
        assert.equal(def.chances.length, 8, cls);
        assert.ok(Math.abs(def.chances.reduce((a, b) => a + b, 0) - 100) < 1e-9, `${cls}: součet 100 %`);
    }
    assert.deepEqual(Cards.CLASSES.sova.chances, [55, 25, 12, 5, 2.3, 0.6, 0.08, 0.02]);
    assert.equal(Cards.classOf('bezne'), 'sova');
    assert.equal(Cards.classOf('vzacne'), 'sovaVzacna');
    assert.equal(Cards.classOf('super', 'bezne'), 'super');
    assert.equal(Cards.classOf('super', 'vzacne'), 'barva');
    assert.equal(Cards.classOf('super', 'trpytiva'), 'trpyt');
    assert.equal(Cards.classOf('super', 'vzor'), 'trpyt');
    // Pojistka přičte nižší vzácnosti k zaručené, dvě nejvyšší nemění
    const floored = Cards.chancesFor('sova', 'vzacna');
    assert.deepEqual(floored.slice(0, 3), [0, 0, 0]);
    assert.equal(floored[3], 97);
    assert.deepEqual(floored.slice(6), [0.08, 0.02]);
    assert.ok(Math.abs(floored.reduce((a, b) => a + b, 0) - 100) < 1e-9);
});

test('všech 30 stylů v registru kreslení: kreslicí funkce, písma s licencí a soubory, obrázky ze stejného původu', () => {
    // nest-card-styles.js se v prohlížeči zapíše do MudrlantNestCard; tady stejný registr přes self
    global.self = { MudrlantNestCard: Card, MudrlantNestCards: Cards };
    delete require.cache[require.resolve('../nest-card-styles.js')];
    require('../nest-card-styles.js');
    delete global.self;
    const Licence = require('../licence.js');
    const families = new Set(Licence.FONTS.map(f => f.family));
    assert.deepEqual(Object.keys(Card.CARD_STYLES).sort(), Object.keys(Cards.STYLE_TIER).sort());
    for (const style of Object.values(Card.CARD_STYLES)) {
        assert.equal(typeof style.draw, 'function', style.id);
        assert.equal(style.rarity, Cards.STYLE_TIER[style.id], `${style.id}: vzácnost z jediné tabulky`);
        assert.ok(style.name && !/…/.test(style.name), style.id);
        for (const key of style.fonts) { assert.ok(Card.FONTS[key], `${style.id}: ${key}`); assert.ok(families.has(Card.FONTS[key].family), `licence ${key}`); }
    }
    // Animované jsou jen nejvzácnější styly 26–30
    assert.deepEqual(Object.values(Card.CARD_STYLES).filter(s => s.live).map(s => s.id).sort(), ['geoda', 'jantar', 'klenot', 'koruna', 'polarni']);
    const src = fs.readFileSync(path.join(ROOT, 'nest-card-styles.js'), 'utf8');
    for (const asset of new Set(src.match(/icons\/[a-z0-9/_.-]+\.webp/g))) assert.ok(fs.existsSync(path.join(ROOT, asset)), asset);
    assert.doesNotMatch(src, /https?:\/\//, 'žádné obrázky ani písma odjinud');
    assert.doesNotMatch(src, /…/);
    assert.doesNotMatch(src, /ctx\.filter|\.filter = /, 'ctx.filter Safari neumí');
});

test('los ze semínka: stejný na všech zařízeních, karta při dospělosti, nasadí se; vzpomínky a mláďata kartu nedostanou', () => {
    const s = Nest.parse(base({
        dra: adult('dracek', { col: 'rubinova', adult: DAY }),
        sov: adult('sycek', { adult: DAY }),
        mem: adult('kalous', { w: 'memory', end: 'flown', endDay: ago(1) }),
        mla: { ...adult('pustik'), gn: 20, adult: '', w: 'nest' }
    }));
    const a = Nest.settle(s, DAY, 10).state;
    const b = Nest.settle(Nest.parse({ ...s, me: 'jine' }), DAY, 99).state;
    for (const id of ['dra', 'sov']) {
        assert.equal(a.c[id].kr.r.length, 1);
        assert.equal(a.c[id].kr.r[0].k, 'd', 'karta za dospělost');
        assert.deepEqual(a.c[id].kr.r, b.c[id].kr.r, 'stejný los na jiném zařízení');
        assert.equal(a.c[id].card, a.c[id].kr.r[0].s, 'nový styl se nasadí');
        assert.equal(Cards.tierOf(a.c[id].card), a.c[id].kr.r[0].t);
        assert.ok(a.ka[a.c[id].card], 'styl je v albu stylů');
    }
    assert.equal(a.c.mem.kr, undefined, 'vzpomínka se nelosuje');
    assert.equal(a.c.mla.kr, undefined, 'mládě kartu ještě nemá');
    // Další usazení nic nepřelosuje
    assert.deepEqual(Nest.settle(a, Nest.addDays(DAY, 1)).state.c.dra.kr.r, a.c.dra.kr.r);
    // Náhled mláděte: jeden ze Základních stylů podle id
    const data = Nest.cardData(a, 'mla', DAY);
    assert.equal(Cards.tierOf(Card.styleOf(data)), 'zakladni');
});

test('migrace: dospělý, který kartu ještě nemá, dostane jeden los a dosavadní výchozí styl mu zůstane; nasadí se vyšší z obou', () => {
    const s = Nest.parse(base({ raptor: adult('raptor', { col: 'rubinova' }), kal: adult('kalous'), fen: adult('fenix', { col: 'duhova', card: 'kronika' }) }));
    const r = Nest.settle(s, DAY, 10);
    assert.deepEqual(r.events.filter(e => e.kind === 'card'), [], 'bez okna události, odhalí se jako neviděná');
    const st = r.state;
    for (const [id, legacy] of [['raptor', 'souhvezdi'], ['kal', 'list'], ['fen', 'folie']]) {
        const kr = st.c[id].kr;
        assert.equal(kr.r.length, 1);
        assert.equal(kr.r[0].k, 'g', `${id}: první karta po vydání`);
        assert.ok(kr.s[legacy], `${id}: dosavadní výchozí styl zůstal`);
        assert.ok(kr.s[kr.r[0].s], `${id}: vylosovaný styl je ve sbírce`);
        const keep = id === 'fen' ? 'folie' : legacy;
        const expected = Cards.tierIndex(kr.r[0].t) > Cards.tierIndex(Cards.tierOf(keep)) ? kr.r[0].s : keep;
        assert.equal(st.c[id].card, expected, `${id}: nosí vyšší z obou`);
        assert.equal(Cards.unseen(kr).length, 1);
    }
    // Odhalení: viděné losy se zapíšou a sloučení je nesníží
    const seen = Nest.seeCards(st, 'kal');
    assert.ok(seen.ok);
    assert.equal(Cards.unseen(seen.state.c.kal.kr).length, 0);
    assert.equal(Cards.unseen(Nest.merge(seen.state, st, DAY, 11).c.kal.kr).length, 0);
});

test('druhý los za milník (Pouto 5 nebo obor Mistr) nejvýš jednou; nový styl se přidá, dřívější nezmizí', () => {
    const s = Nest.parse(base({ axo: adult('axolotl', { col: 'zlata', sb: { p: 60, m: 4 }, adult: DAY }), old: adult('vyr', { sb: { p: 60 } }) }));
    const st = Nest.settle(s, DAY, 10).state;
    const kr = st.c.axo.kr;
    assert.deepEqual(kr.r.map(r => r.k), ['d']);
    assert.deepEqual(st.c.old.kr.r.map(r => r.k), ['g', 'm'], 'dospělý z doby před kartami s milníkem: oba losy hned');
    const next = Nest.settle(st, Nest.addDays(DAY, 1)).state;
    assert.deepEqual(next.c.axo.kr.r.map(r => r.k), ['d', 'm'], 'Pouto 5 → druhý los');
    for (const style of Object.keys(kr.s)) assert.ok(next.c.axo.kr.s[style], 'dřívější styl zůstal');
    assert.equal(next.c.axo.card, st.c.axo.card, 'milník styl sám nenasadí, hráč vybere');
    assert.equal(Cards.unseen(next.c.axo.kr).length, 2, 'oba losy čekají na odhalení');
    assert.equal(Nest.settle(next, Nest.addDays(DAY, 2)).state.c.axo.kr.r.length, 2, 'jen jednou');
    // Nasadit lze jen styl ze sbírky
    const m = next.c.axo.kr.r[1].s;
    const worn = Nest.wearCard(next, 'axo', m, 500);
    assert.ok(worn.ok);
    assert.equal(worn.state.c.axo.card, m);
    assert.equal(Nest.wearCard(next, 'axo', Object.keys(Cards.STYLE_NO).find(id => !next.c.axo.kr.s[id]), 501).ok, false);
});

test('pojistka proti smůle: nejpozději každá 8. karta aspoň Vzácná, každá 25. aspoň Epická; na nejvyšší dvě ne', () => {
    let creatures = {};
    const tiers = [];
    for (let k = 0; k < 600; k++) {
        const id = `t${String(k).padStart(4, '0')}`;
        const pity = Cards.pityOf(creatures);
        const roll = Cards.roll('pojistka', id, 'd', 'sova', pity.floor, DAY);
        creatures = { ...creatures, [id]: { kr: { r: [roll] } } };
        tiers.push(Cards.tierIndex(roll.t));
        if (roll.p) assert.ok(pity.floor, 'p jen s pojistkou');
    }
    const maxGap = (min) => { let gap = 0; let best = 0; for (const t of tiers) { gap = t >= min ? 0 : gap + 1; best = Math.max(best, gap); } return best; };
    assert.ok(maxGap(3) <= 7, `aspoň Vzácná nejpozději každá 8. (${maxGap(3)})`);
    assert.ok(maxGap(4) <= 24, `aspoň Epická nejpozději každá 25. (${maxGap(4)})`);
    assert.ok(tiers.filter(t => t >= 6).length < 15, 'nejvyšší dvě zůstávají výjimečné');
    const pity = Cards.pityOf(creatures);
    assert.ok(pity.left[0] >= 1 && pity.left[0] <= 8 && pity.left[1] >= 1 && pity.left[1] <= 25);
    // Pojistka počítá losy všech tvorů ve stavu (ve hře z cardView)
    const st = Nest.settle(Nest.parse(base({ a: adult('sycek', { adult: DAY }) })), DAY, 1).state;
    const view = Nest.cardView(st, 'a', DAY);
    assert.equal(view.pity.total, 1);
    assert.equal(view.className, 'Sova běžná');
    assert.deepEqual(view.chances, Cards.CLASSES.sova.chances);
});

test('leštění: o stupeň, za peříčka a úkol (3 dny v kvízu), nejvýš 1× za 7 dní, výběr ze tří, dvě nejvyšší vzácnosti ne', () => {
    let st = Nest.settle(Nest.parse(base({ kal: adult('kalous', { w: 'nest', adult: DAY }) })), DAY, 10).state;
    st = Nest.parse({ ...st, c: { ...st.c, kal: { ...st.c.kal, kr: { ...st.c.kal.kr, r: [{ ...st.c.kal.kr.r[0], s: 'les', t: 'zakladni' }], s: { les: DAY } }, card: 'les' } } });
    let info = Nest.cardView(st, 'kal', DAY).polish;
    assert.equal(info.from, 'zakladni');
    assert.equal(info.to, 'obycejna');
    assert.equal(info.cost, 20);
    assert.equal(info.options.length, 3);
    assert.ok(info.options.every(id => Cards.tierOf(id) === 'obycejna'));
    assert.equal(info.can, false);
    assert.equal(info.reason, 'Nejdřív splň úkol.');
    assert.equal(Nest.polishCard(st, 'kal', info.options[0], DAY, 1).ok, false);
    // Úkol: tři dny se správnou odpovědí v kvízu s tvorem doma
    for (let k = 1; k <= 3; k++) st = Nest.note(st, 'answer', { today: Nest.addDays(DAY, k), correct: true, topic: 'zemepis', calm: true }).state;
    const day = Nest.addDays(DAY, 3);
    info = Nest.cardView(st, 'kal', day).polish;
    assert.equal(info.quest.have, 3);
    assert.ok(info.can, info.reason);
    const before = Nest.balance(st).feathers;
    const done = Nest.polishCard(st, 'kal', info.options[1], day, 2);
    assert.ok(done.ok, done.reason);
    assert.equal(done.state.c.kal.card, info.options[1], 'jistý výsledek: vybraný styl');
    assert.equal(Nest.balance(done.state).feathers, before - 20);
    assert.ok(done.state.c.kal.kr.s.les, 'dřívější styl zůstal');
    assert.ok(done.state.ka[info.options[1]]);
    // Do týdne znovu ne (i se splněným úkolem)
    let s2 = done.state;
    for (let k = 4; k <= 7; k++) s2 = Nest.note(s2, 'answer', { today: Nest.addDays(DAY, k), correct: true, topic: 'zemepis', calm: true }).state;
    const week = Nest.cardView(s2, 'kal', Nest.addDays(DAY, 7)).polish;
    assert.equal(week.can, false);
    assert.equal(week.reason, 'Další leštění půjde za 3 dny.');
    assert.equal(week.wait, 3);
    assert.ok(Nest.cardView(s2, 'kal', Nest.addDays(DAY, 10)).polish.can, 'po 7 dnech s novým úkolem znovu');
    // Legendární je nejvyšší stupeň leštění, Extrémně a Neuvěřitelně vzácné se leštěním nezískají
    const top = (style) => Nest.parse({ ...st, c: { ...st.c, kal: { ...st.c.kal, kr: { ...st.c.kal.kr, s: { [style]: DAY } }, card: style } } });
    for (const style of ['folie', 'polarni', 'koruna']) {
        const p = Nest.cardView(top(style), 'kal', Nest.addDays(DAY, 3)).polish;
        assert.equal(p.can, false, style);
        assert.equal(p.options.length, 0);
    }
    // Bez dost peříček ne
    const poor = Nest.parse({ ...st, g: {} });
    assert.match(Nest.cardView(poor, 'kal', day).polish.reason, /^Chybí ti \d+ peříč/);
    assert.ok(Nest.cardView(poor, 'kal', day).polish.short > 0);
});

test('texty oken karty pro nováčka: Šance jen věta a tabulka, Vyleštit jednou úkol a jasně proč nejde, bez pojistky a interních pojmů', () => {
    const CardsUi = require('../nest-cards-ui.js');
    let st = Nest.settle(Nest.parse(base({ kal: adult('kalous', { w: 'nest', adult: DAY }) })), DAY, 10).state;
    st = Nest.parse({ ...st, c: { ...st.c, kal: { ...st.c.kal, kr: { ...st.c.kal.kr, r: [{ ...st.c.kal.kr.r[0], s: 'les', t: 'zakladni' }], s: { les: DAY } }, card: 'les' } } });
    const view = Nest.cardView(st, 'kal', DAY);
    const odds = CardsUi.oddsHtml(view);
    assert.match(odds, /Když tvor dospěje, dostane kartu\. Čím vzácnější tvor, tím větší šance na vzácnou kartu\./);
    assert.equal((odds.match(/<p /g) || []).length, 1, 'jen jedna věta nad tabulkou');
    const poor = { ...view, polish: { ...view.polish, short: 15 } };
    const polish = CardsUi.polishHtml(poor, Card.CARD_STYLES, 5, '', '');
    assert.match(polish, /Karta dostane vzácnější styl\. Vyber si jeden ze tří\./);
    assert.match(polish, /Úkol: 3 různé dny správně odpověz v kvízu, zatímco je tvor v hnízdě nebo je tvůj parťák \(hotovo 0 z 3\)\./);
    assert.equal((polish.match(/Úkol/g) || []).length, 1, 'úkol jen jednou');
    assert.match(polish, /Zatím nejde: úkol ještě není hotový a chybí 15 peříček\./);
    for (const text of [odds, polish, CardsUi.stylesHtml(view, Card.CARD_STYLES), CardsUi.albumHtml({}, Card.CARD_STYLES, () => '')]) {
        assert.doesNotMatch(text, /pojistk|los\b|milník|nevracej|neztrácej|jen vzhled|\sstyle=|…/i);
    }
});

test('sloučení zařízení nic neztratí: styly, losy, leštění a dny úkolu sjednocené, nasazený styl z novější volby, album', () => {
    const st = Nest.settle(Nest.parse(base({ kal: adult('kalous', { adult: DAY }) })), DAY, 10).state;
    const roll = st.c.kal.kr.r[0];
    const a = Nest.parse({ ...st, c: { ...st.c, kal: { ...st.c.kal, card: 'les', kr: { ...st.c.kal.kr, s: { ...st.c.kal.kr.s, les: ago(1) }, q: [ago(2)], wa: 100 } } } });
    const b = Nest.parse({ ...st, me: 'dev2', c: { ...st.c, kal: { ...st.c.kal, card: 'mapa', kr: { ...st.c.kal.kr, s: { ...st.c.kal.kr.s, mapa: ago(3) }, l: [{ d: ago(3), s: 'mapa', t: 'neobvykla' }], q: [ago(1)], v: 1, wa: 200 } } }, ka: { mapa: ago(3) } });
    for (const m of [Nest.merge(a, b, DAY, 5), Nest.merge(b, a, DAY, 5)]) {
        const kr = m.c.kal.kr;
        assert.ok(kr.s.les && kr.s.mapa && kr.s[roll.s], 'všechny styly');
        assert.deepEqual(kr.r, [roll]);
        assert.equal(kr.l.length, 1);
        assert.deepEqual(kr.q, [ago(2), ago(1)]);
        assert.equal(kr.v, 1);
        assert.equal(m.c.kal.card, 'mapa', 'novější volba stylu');
        assert.equal(m.ka.mapa, ago(3));
        const album = Nest.cardAlbum(Nest.settle(m, DAY).state);
        assert.ok(album.mapa && album.les && album[roll.s]);
        assert.equal(album.mapa.id, 'kal');
    }
    // Cizí data se vyčistí (neznámý styl, špatný den, příliš mnoho losů)
    const dirty = Nest.parse(base({ kal: { ...adult('kalous'), kr: { s: { neznamy: DAY, les: 'vcera' }, r: [{ k: 'x', d: DAY, s: 'les', t: 'zakladni' }], v: 99 } } }));
    assert.equal(dirty.c.kal.kr, undefined);
    // Do účtu jde karta celá (data pro budoucí výměnu s tvorem)
    assert.deepEqual(Nest.forAccount(st).c.kal.kr, st.c.kal.kr);
    assert.deepEqual(Nest.forAccount(st).ka, st.ka);
});

test('vývojář: styl karty komukoli, vyleštit hned bez peříček a úkolu, barva tvora (i dospělý v barvě); karta ani album se nerozbijí', () => {
    let st = Nest.settle(Nest.parse(base({ kal: adult('kalous', { w: 'nest', adult: DAY }), drak: adult('dracek', { w: 'forest', col: 'puvodni' }) })), DAY, 10).state;
    // Styl karty: jakýkoli z 30, i tvorovi v lese; nasadí se a přibude do alba
    const card = Nest.devCard(st, DAY, 'drak', 'koruna', 20);
    assert.ok(card.ok, card.reason);
    assert.equal(card.state.c.drak.card, 'koruna');
    assert.ok(card.state.c.drak.kr.s.koruna && card.state.ka.koruna);
    assert.equal(Nest.cardView(card.state, 'drak', DAY).unseen.length, Nest.cardView(st, 'drak', DAY).unseen.length, 'žádné nové okno odhalení');
    assert.equal(Nest.devCard(st, DAY, 'drak', 'neexistuje', 20).ok, false);
    // Vyleštit hned: bez peříček, úkolu i čekání, peříčka se neodečtou
    st = Nest.parse({ ...st, g: {}, c: { ...st.c, kal: { ...st.c.kal, kr: { r: [{ k: 'd', d: DAY, s: 'les', t: 'zakladni' }], s: { les: DAY }, v: 1 }, card: 'les' } } });
    const info = Nest.cardView(st, 'kal', DAY).polish;
    assert.equal(info.can, false);
    const pol = Nest.devPolish(st, DAY, 'kal', info.options[0], 30);
    assert.ok(pol.ok, pol.reason);
    assert.equal(pol.state.c.kal.card, info.options[0]);
    assert.equal(Nest.balance(pol.state).feathers, Nest.balance(st).feathers);
    const again = Nest.cardView(pol.state, 'kal', DAY).polish;
    assert.ok(Nest.devPolish(pol.state, DAY, 'kal', again.options[0], 31).ok, 'hned znovu');
    // Barva: dospělému hned, mladý s „dospělý v barvě“ dospěje; nedostupná barva ne; karta zůstane
    const home = Nest.devColor(card.state, DAY, 'zlata', 40, 'nest', true);
    assert.equal(home.ok, false, 'kalous (sova) barvy nemá');
    let d = Nest.devFromForest(Nest.devEmpty(card.state, DAY, 41, 'nest').state, DAY, 42, 'nest').state;
    const homeId = Nest.homeId(d, 'nest');
    assert.equal(homeId, 'drak');
    {
        const gold = Nest.devColor(d, DAY, 'kostliva', 43, 'nest');
        assert.ok(gold.ok, gold.reason);
        assert.equal(gold.state.c.drak.col, 'kostliva');
        assert.equal(gold.state.c.drak.card, 'koruna', 'styl karty zůstal');
        assert.ok(gold.state.ka.koruna, 'album zůstalo');
        assert.equal(Nest.devColor(d, DAY, 'duhova', 44, 'nest').ok, false, 'vzor jiného druhu ne');
    }
    const egg = Nest.devPhase(Nest.devEgg(card.state, DAY, { s: 'ovalne-hladke', c: 'kremova', sp: 'dracek' }, 50, 'nest').state, DAY, 2, 51, 'nest').state;
    const young = Nest.homeId(egg, 'nest');
    assert.equal(Nest.devColor(egg, DAY, 'zlata', 52, 'nest').ok, false, 'mladý jen s „dospělý v barvě“');
    const grown = Nest.devColor(egg, DAY, 'zlata', 53, 'nest', true);
    assert.ok(grown.ok, grown.reason);
    assert.ok(grown.state.c[young].adult, 'dospěl');
    assert.equal(grown.state.c[young].col, 'zlata');
});

test('póza tvora na kartě: ze semínka (88/10/2 % oči, 5 % moment, 15 % zrcadlo), uložená u karty, leštění ani sloučení ji nemění', () => {
    // Rozložení přes mnoho tvorů
    const n = { z: 0, m: 0, a: 0, k: 0, f: 0 };
    const N = 20000;
    for (let i = 0; i < N; i++) {
        const p = Cards.poseOf('seme', `t${i}`, i % 2 === 0);
        if (p.e === 'z') n.z++; if (p.e === 'm') n.m++; if (p.a) n.a++; if (p.a === 'k') n.k++; if (p.f) n.f++;
        if (i % 2) assert.notEqual(p.a, 'k', 'bez křídel nikdy křídla');
    }
    assert.ok(Math.abs(n.z / N - 0.10) < 0.01 && Math.abs(n.m / N - 0.02) < 0.005 && Math.abs(n.a / N - 0.05) < 0.007 && Math.abs(n.f / N - 0.15) < 0.01, JSON.stringify(n));
    assert.deepEqual(Cards.poseOf('seme', 'x', true), Cards.poseOf('seme', 'x', true), 'stejná na všech zařízeních');
    // Uloží se u karty (i u dřívějších karet zpětně) a cardData ji kreslí: výraz přes tělo, křídla jen s momentem k
    let st = Nest.settle(Nest.parse(base({ kal: adult('kalous', { w: 'nest', adult: DAY }) })), DAY, 10).state;
    const pose = st.c.kal.kr.o;
    assert.ok(pose && typeof pose === 'object');
    assert.deepEqual(pose, Cards.poseOf(st.seed, 'kal', true));
    const old = Nest.parse({ ...st, c: { ...st.c, kal: { ...st.c.kal, kr: { ...st.c.kal.kr, o: undefined } } } });
    assert.deepEqual(Nest.settle(old, DAY, 11).state.c.kal.kr.o, pose, 'zpětně ze semínka');
    const forced = Nest.devPose(st, DAY, 'kal', { e: 'm', a: 'k', f: 1 }, 12).state;
    const d = Nest.cardData(forced, 'kal', DAY);
    assert.deepEqual(d.pose, { e: 'm', a: 'k', f: 1 });
    // Mrknutí = zavřené oči a přes ně jedno pootevřené oko (vrstva -mrk se klade přes zavřené oči, hlášení 1. 12. 2026)
    assert.match(d.eyes, /hnizdo-kalous-5-zavrene\.webp$/);
    assert.match(d.wink, /hnizdo-kalous-5-mrk\.webp$/);
    assert.match(d.wings, /hnizdo-kalous-5-kridla\.webp$/);
    assert.equal(Cards.poseNote(d.pose), 'Mrká na tebe! Taková karta je vzácná.');
    assert.equal(Nest.cardData(Nest.devPose(st, DAY, 'kal', {}, 13).state, 'kal', DAY).eyes, '', 'otevřené oči: jen tělo');
    assert.equal(Cards.poseNote({ e: 'z' }), '', 'zavřené oči nejsou vzácné, bez věty');
    // Leštění pózu nemění, sloučení ji zachová
    const info = Nest.cardView(forced, 'kal', DAY).polish;
    if (info.to) assert.deepEqual(Nest.devPolish(forced, DAY, 'kal', info.options[0], 14).state.c.kal.kr.o, { e: 'm', a: 'k', f: 1 });
    assert.deepEqual(Cards.merge(forced.c.kal.kr, { ...forced.c.kal.kr, o: undefined }).o, { e: 'm', a: 'k', f: 1 });
    // Bez křídel moment k nejde
    st = Nest.settle(Nest.parse(base({ zel: adult('zelvicka', { w: 'forest' }) })), DAY, 10).state;
    assert.equal(Nest.devPose(st, DAY, 'zel', { a: 'k' }, 15).ok, false);
});
