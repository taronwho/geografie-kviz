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
const { readSource } = require('./source-read.js');

const ROOT = path.join(__dirname, '..');
const DAY = '2026-11-20';
const ago = (n) => Nest.addDays(DAY, -n);
const adult = (sp, extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp, got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Tvor', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, sb: { m: 4, o: 4, h: 4, p: 4 }, ...extra });
const base = (c, extra = {}) => ({ v: Nest.VERSION, seed: 'kartyseed', start: ago(100), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 1000 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra });

test('jediná tabulka vzácností: 215 stylů, 10 vzácností, minimální počty stylů ve vzácnostech, šance každého sloupce dají 100 %', () => {
    assert.equal(Cards.TIERS.length, 10);
    assert.deepEqual(Cards.TIERS.map(t => t.name), ['Základní', 'Obyčejná', 'Neobvyklá', 'Vzácná', 'Epická', 'Legendární', 'Extrémně vzácná', 'Neuvěřitelně vzácná', 'Mega vzácná', 'Luxusní']);
    assert.equal(Object.keys(Cards.STYLE_TIER).length, 215);
    assert.deepEqual(Object.keys(Cards.STYLE_TIER).sort(), Object.keys(Cards.STYLE_NO).sort());
    assert.deepEqual(Object.values(Cards.STYLE_NO).sort((a, b) => a - b), [...Array.from({ length: 35 }, (_, k) => k + 1), ...Array.from({ length: 40 }, (_, k) => k + 46), ...Array.from({ length: 140 }, (_, k) => k + 104)]);
    // Čísla 36–45 a 86–103 mají vaječné styly, běžné styly se s nimi nikdy nepotkají
    for (const n of Object.values(Cards.EGG_STYLE_NO)) assert.ok((n >= 36 && n <= 45) || (n >= 86 && n <= 103), String(n));
    for (const n of Object.values(Cards.STYLE_NO)) assert.ok(!Object.values(Cards.EGG_STYLE_NO).includes(n), String(n));
    // Přání hráče 6. 12. 2026: víc stylů v každé vzácnosti
    const want = { zakladni: 30, obycejna: 30, neobvykla: 25, vzacna: 20, epicka: 20, legendarni: 20, extremni: 15, neuveritelna: 20, mega: 20, luxus: 15 };
    for (const [t, n] of Object.entries(want)) assert.ok(Cards.stylesIn(t).length >= n, `${t}: aspoň ${n} stylů (${Cards.stylesIn(t).length})`);
    // Styly z 25. 12. 2026 (čísla od 127) jsou v každé vzácnosti až za staršími
    const older = (t) => Cards.stylesIn(t).filter(id => Cards.STYLE_NO[id] < 127);
    for (const t of Cards.TIER_IDS) assert.deepEqual(Cards.stylesIn(t).slice(0, older(t).length), older(t), t);
    assert.deepEqual(older('luxus'), ['chrom', 'zlato', 'stribro', 'platina', 'obsidian', 'perlet', 'ruzovezlato', 'karbon', 'mramor', 'titan']);
    assert.deepEqual(older('mega'), ['mlhovina', 'zrcadla', 'bourka', 'vodopad', 'strom',
        'poklad', 'ostrovy', 'atlantida', 'hodinar', 'houby', 'knihovna', 'tresne', 'alchymie', 'chram', 'cukrarna', 'portal', 'karneval']);
    for (const t of Cards.TIER_IDS) assert.ok(Cards.stylesIn(t).length >= 2, `${t} má styly`);
    assert.deepEqual(older('neuveritelna'), ['klenot', 'koruna', 'cernadira', 'zatmeni', 'supernova', 'prstence', 'kometa']);
    assert.deepEqual(older('extremni'), ['polarni', 'jantar', 'geoda', 'lava', 'hlubina', 'ledovec', 'koraly', 'fatamorgana']);
    for (const [cls, def] of Object.entries(Cards.CLASSES)) {
        assert.equal(def.chances.length, 10, cls);
        assert.ok(Math.abs(def.chances.reduce((a, b) => a + b, 0) - 100) < 1e-9, `${cls}: součet 100 %`);
    }
    assert.deepEqual(Cards.CLASSES.sova.chances, [54.98, 25, 12, 5, 2.3, 0.6, 0.075, 0.02, 0.015, 0.01]);
    assert.equal(Cards.classOf('bezne'), 'sova');
    assert.equal(Cards.classOf('vzacne'), 'sovaVzacna');
    assert.equal(Cards.classOf('super', 'bezne'), 'super');
    assert.equal(Cards.classOf('super', 'vzacne'), 'barva');
    assert.equal(Cards.classOf('super', 'trpytiva'), 'trpyt');
    assert.equal(Cards.classOf('super', 'vzor'), 'trpyt');
    // Pojistka přičte nižší vzácnosti k zaručené, dvě nejvyšší nemění
    const floored = Cards.chancesFor('sova', 'vzacna');
    assert.deepEqual(floored.slice(0, 3), [0, 0, 0]);
    assert.equal(floored[3], 96.98);
    assert.deepEqual(floored.slice(6), [0.075, 0.02, 0.015, 0.01]);
    assert.ok(Math.abs(floored.reduce((a, b) => a + b, 0) - 100) < 1e-9);
});

test('všech 215 stylů v registru kreslení: kreslicí funkce, písma s licencí a soubory, obrázky ze stejného původu', () => {
    // nest-card-styles.js a nest-card-mega.js se v prohlížeči zapíšou do MudrlantNestCard; tady stejný registr přes self
    global.self = { MudrlantNestCard: Card, MudrlantNestCards: Cards };
    for (const file of ['../nest-card-styles.js', '../nest-card-mega.js', '../nest-card-mega-dalsi.js', '../nest-card-more.js', '../nest-card-luxus.js', '../nest-card-dalsi.js', '../nest-card-obrazy.js']) { delete require.cache[require.resolve(file)]; require(file); }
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
    // Animované jsou styly od Extrémně vzácné výš a malované Legendární (147–158), každý se svou vrstvou v okně (nest-cards-ui.js LIVE, src/input.css .hn-live-*)
    const animated = Object.values(Card.CARD_STYLES).filter(s => s.live).map(s => s.id).sort();
    const painted = (t) => Cards.stylesIn(t).filter(id => Cards.STYLE_NO[id] >= 127);
    assert.deepEqual(animated, [...painted('legendarni'), ...Cards.stylesIn('extremni'), ...Cards.stylesIn('neuveritelna'), ...Cards.stylesIn('mega'), ...Cards.stylesIn('luxus')].sort());
    for (const id of [...Cards.stylesIn('extremni'), ...Cards.stylesIn('neuveritelna')].filter(x => Cards.STYLE_NO[x] >= 46 && Cards.STYLE_NO[x] < 127)) assert.equal(Card.CARD_STYLES[id].live, 'glint', id);
    for (const id of painted('legendarni')) assert.equal(Card.CARD_STYLES[id].live, 'glint', id);
    for (const id of [...painted('extremni'), ...painted('neuveritelna'), ...painted('mega')]) assert.match(Card.CARD_STYLES[id].live, /^obr-[a-z]+$/, id);
    // Malované podklady 127–243: soubor existuje, má rozumnou velikost a není v předem ukládaných souborech
    for (const id of Cards.STYLE_IDS.filter(x => Cards.STYLE_NO[x] >= 127)) {
        const n = Cards.STYLE_NO[id];
        const file = `icons/karty/${n >= 241 ? 'mega' : n >= 236 ? 'luxus' : n >= 216 ? 'zaklad' : 'obraz'}-${id}.webp`;
        assert.ok(fs.statSync(path.join(ROOT, file)).size < 350 * 1024, `${file}: rozumná velikost`);
        assert.ok(!fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes(file), file);
    }
    for (const id of Cards.stylesIn('luxus')) assert.equal(Card.CARD_STYLES[id].live, 'lux', id);
    const Ui = require('../nest-cards-ui.js');
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (const s of Object.values(Card.CARD_STYLES).filter(x => x.live)) { assert.ok(Ui.LIVE[s.live] > 0, s.id); assert.match(css, new RegExp(`\\.hn-live-${s.live} i`), s.id); }
    for (const file of ['nest-card-styles.js', 'nest-card-mega.js', 'nest-card-mega-dalsi.js', 'nest-card-more.js', 'nest-card-luxus.js', 'nest-card-dalsi.js', 'nest-card-obrazy.js']) {
        const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
        for (const asset of new Set(src.match(/icons\/[a-z0-9/_.-]+\.webp/g))) assert.ok(fs.existsSync(path.join(ROOT, asset)), asset);
        assert.doesNotMatch(src, /https?:\/\//, 'žádné obrázky ani písma odjinud');
        assert.doesNotMatch(src, /…/);
        assert.doesNotMatch(src, /ctx\.filter|\.filter = /, 'ctx.filter Safari neumí');
    }
    // Mega vzácné styly kreslí přes malovaný podklad (líně načtený, rozumná velikost, ne v předem ukládaných souborech sw.js)
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const id of Cards.stylesIn('mega')) {
        const bg = `icons/karty/mega-${id}.webp`;
        assert.equal(Card.CARD_STYLES[id].rarity, 'mega');
        assert.ok(fs.statSync(path.join(ROOT, bg)).size < 350 * 1024, `${bg}: rozumná velikost`);
        assert.ok(!sw.includes(bg) && !sw.includes('icons/karty/mega'), 'podklad se načte líně');
    }
    // Luxusní: podklad materiálu líně, ne v sw.js; nové styly 51–75 jen kódem (žádný obrázek)
    for (const id of Cards.stylesIn('luxus')) {
        const bg = `icons/karty/luxus-${id}.webp`;
        assert.ok(fs.readFileSync(path.join(ROOT, 'nest-card-luxus.js'), 'utf8').includes('icons/karty/luxus-${id}.webp'), id);
        assert.ok(fs.statSync(path.join(ROOT, bg)).size < 350 * 1024, `${bg}: rozumná velikost`);
        assert.ok(!sw.includes(bg), 'podklad se načte líně');
    }
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'nest-card-more.js'), 'utf8').replace(/icons\/karty\/[^']*/g, ''), /icons\/karty\//);
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'nest-card-dalsi.js'), 'utf8'), /icons\//, 'styly 104–114 jen kódem');
    for (const file of ['nest-card-mega', 'nest-card-mega-dalsi', 'nest-card-more', 'nest-card-luxus', 'nest-card-dalsi', 'nest-card-obrazy']) {
        assert.match(sw, new RegExp(`'${file}\\.js'`));
        assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), new RegExp(`<script src="${file}\\.js" defer></script>`));
    }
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
    // Legendární je nejvyšší stupeň leštění, Extrémně, Neuvěřitelně a Mega vzácné se leštěním nezískají
    const top = (style) => Nest.parse({ ...st, c: { ...st.c, kal: { ...st.c.kal, kr: { ...st.c.kal.kr, s: { [style]: DAY } }, card: style } } });
    for (const style of ['folie', 'polarni', 'koruna', 'mlhovina', 'strom']) {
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
    assert.match(polish, /Úkol: 3 různé dny odpověz správně v kvízu v době, kdy je tvor v hnízdě nebo je tvůj parťák \(hotovo 0 z 3\)\./);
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
    // Dráček bydlí ve svém domově, Dračí sluji (docs/sovicka/72-specialni-domovy.md)
    let d = Nest.devFromForest(card.state, DAY, 42, 'sluj').state;
    const homeId = Nest.homeId(d, 'sluj');
    assert.equal(homeId, 'drak');
    {
        const gold = Nest.devColor(d, DAY, 'kostliva', 43, 'sluj');
        assert.ok(gold.ok, gold.reason);
        assert.equal(gold.state.c.drak.col, 'kostliva');
        assert.equal(gold.state.c.drak.card, 'koruna', 'styl karty zůstal');
        assert.ok(gold.state.ka.koruna, 'album zůstalo');
        assert.equal(Nest.devColor(d, DAY, 'duhova', 44, 'sluj').ok, false, 'vzor jiného druhu ne');
    }
    const egg = Nest.devPhase(Nest.devEgg(card.state, DAY, { s: 'ovalne-hladke', c: 'kremova', sp: 'dracek' }, 50, 'nest').state, DAY, 2, 51, 'sluj').state;
    const young = Nest.homeId(egg, 'sluj');
    assert.equal(Nest.devColor(egg, DAY, 'zlata', 52, 'sluj').ok, false, 'mladý jen s „dospělý v barvě“');
    const grown = Nest.devColor(egg, DAY, 'zlata', 53, 'sluj', true);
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

test('Mega vzácná: šance 1 : 6 667 u běžné sovy a víc u vzácnějších tvorů, vždy častější než Luxusní, součty sedí, pojistka ji nemění, leštěním nejde', () => {
    const at = Cards.tierIndex('mega');
    assert.equal(at, Cards.tierIndex('luxus') - 1, 'nejvyšší vzácnost pod Luxusní');
    assert.equal(Cards.tierName('mega'), 'Mega vzácná');
    const mega = Object.fromEntries(Object.entries(Cards.CLASSES).map(([cls, def]) => [cls, def.chances[at]]));
    assert.deepEqual(mega, { sova: 0.015, sovaVzacna: 0.02, super: 0.04, barva: 0.08, trpyt: 0.3 });
    assert.equal(Math.round(100 / mega.sova), 6667, 'běžná sova 1 : 6 667');
    const order = ['sova', 'sovaVzacna', 'super', 'barva', 'trpyt'];
    for (let k = 1; k < order.length; k++) assert.ok(mega[order[k]] > mega[order[k - 1]], `${order[k]} má větší šanci`);
    for (const [cls, def] of Object.entries(Cards.CLASSES)) {
        assert.ok(Math.abs(def.chances.reduce((a, b) => a + b, 0) - 100) < 1e-9, `${cls}: součet 100 %`);
        assert.ok(def.chances[at] < def.chances[at - 1], `${cls}: Mega vzácná je vzácnější než Neuvěřitelně`);
        // Luxusní je u každého tvora nejvzácnější (8. 12. 2026, přání hráče)
        assert.ok(def.chances[at + 1] < def.chances[at], `${cls}: Luxusní je vzácnější než Mega vzácná`);
        // Pojistka nemění tři nejvyšší vzácnosti, součet zůstane 100 %
        for (const floor of ['vzacna', 'epicka']) {
            const ch = Cards.chancesFor(cls, floor);
            assert.deepEqual(ch.slice(at - 2), def.chances.slice(at - 2), `${cls} s pojistkou ${floor}`);
            assert.ok(Math.abs(ch.reduce((a, b) => a + b, 0) - 100) < 1e-9);
        }
    }
    assert.ok(!Cards.PITY.some(p => Cards.tierIndex(p.tier) >= Cards.tierIndex('extremni')), 'pojistka nezaručuje nejvyšší tři');
    // Los ze semínka: zhruba 1 : 6 667 u sovy (2 miliony losů by trvaly; stačí, že vzácnější tvor má víc a nic nepadne bez důvodu)
    let hits = 0;
    for (let k = 0; k < 40000; k++) if (Cards.roll('mega', `t${k}`, 'd', 'trpyt', '', DAY).t === 'mega') hits++;
    assert.ok(hits > 60 && hits < 200, `třpytivý tvor asi 0,3 % (${hits} ze 40 000)`);
    let owl = 0;
    for (let k = 0; k < 40000; k++) if (Cards.roll('mega', `t${k}`, 'd', 'sova', '', DAY).t === 'mega') owl++;
    assert.ok(owl <= 8, `běžná sova skoro nikdy (${owl} ze 40 000)`);
    // Leštění: Mega vzácná nikdy není v nabídce ani cílem, z ní se už neleští
    assert.equal(Cards.POLISH_TOP, 'legendarni');
    assert.equal(Cards.POLISH_COST.mega, undefined);
    const kr = (style) => ({ r: [{ k: 'd', d: '2026-11-01', s: style, t: Cards.tierOf(style) }], s: { [style]: '2026-11-01' }, q: ['2026-11-02', '2026-11-03', '2026-11-04'] });
    for (const style of Cards.STYLE_IDS) {
        const p = Cards.polishInfo('seed', 'x', { kr: kr(style) }, '2026-11-20', 99999);
        assert.ok(!p.options.some(id => Cards.tierOf(id) === 'mega'), `${style}: Mega vzácná se leštěním nezíská`);
        if (p.to) assert.notEqual(p.to, 'mega');
    }
    const fromMega = Cards.polishInfo('seed', 'x', { kr: kr('strom') }, '2026-11-20', 99999);
    assert.equal(fromMega.can, false);
    assert.equal(fromMega.reason, 'Tahle karta je tak vzácná, že se už leštit nedá.');
    // Okno: štítek, šance s „1 : 20 000“, odhalení s tmou a duhovým výbuchem, živé vrstvy
    const Ui = require('../nest-cards-ui.js');
    assert.equal(Ui.pct(0.005), '0,005');
    assert.equal(Ui.odds(0.005), '1 : 20\u00a0000');
    assert.equal(Ui.odds(1.5), '');
    const odds = Ui.oddsHtml({ chances: Cards.chancesFor('sova') });
    assert.match(odds, /data-odds-tier="mega"/);
    assert.match(odds, /0,015 %/);
    assert.match(odds, /1 : 6\u00a0667/);
    assert.match(Ui.chip('mega'), /hn-tier-mega[^>]*>Mega vzácná</);
    const html = Ui.revealHtml({ name: 'Mlhovina', roll: { k: 'd', d: DAY, s: 'mlhovina', t: 'mega' }, styles: { mlhovina: { name: 'Kosmická mlhovina' } }, chance: 0.005, logo: 'icons/logo.webp' });
    for (const part of ['hn-reveal-mega', 'hn-reveal-high', 'hn-reveal-top', 'hn-reveal-dark', 'hn-reveal-boom', 'data-reveal-rain="rainbow"', 'hn-reveal-title-mega', 'Šance na tuto vzácnost byla 0,005 % (1 : 20\u00a0000).']) assert.ok(html.includes(part), part);
    assert.doesNotMatch(html, /style="/);
    // Fáze odhalení (nest-reveal.js) jako u nejvyšších vzácností: přílet, dlouhá záře, pomalé otočení, déšť
    const Reveal = require('../nest-reveal.js');
    assert.ok(Reveal.ORDER.includes('mega'));
    assert.deepEqual(Reveal.timing('mega'), Reveal.timing('neuveritelna'));
    for (const kind of ['nebula', 'mirror', 'storm', 'falls', 'tree']) assert.equal((Ui.liveHtml(kind).match(/<i><\/i>/g) || []).length, Ui.LIVE[kind]);
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (const part of ['.hn-tier-mega', '.hn-reveal-dark', '.hn-reveal-boom', '@keyframes hnMegaBoom', '@keyframes hnGalaxy', '@keyframes hnStormFlash']) assert.ok(css.includes(part), part);
    // Animace mega vrstev a odhalení jen v prefers-reduced-motion: no-preference (omezit pohyb = statické)
    const mega2 = css.slice(css.indexOf('/* ===== Mega vzácná'), css.indexOf('@keyframes hnGemPulse'));
    const outside = mega2.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, '');
    assert.doesNotMatch(outside, /animation:/, 'animace jen bez omezení pohybu');
    assert.doesNotMatch(mega2.replace(/@keyframes[^\n]*/g, ''), /transition: (?!opacity|transform)/);
});

test('Luxusní: 0,01 % u každého tvora, nejvyšší vzácnost, pojistka ani leštění ji nemění, vlastní rub, střídmé odhalení a kovový lesk', () => {
    const at = Cards.tierIndex('luxus');
    assert.equal(at, Cards.TIERS.length - 1, 'nejvyšší vzácnost');
    assert.equal(Cards.tierName('luxus'), 'Luxusní');
    for (const [cls, def] of Object.entries(Cards.CLASSES)) {
        assert.equal(def.chances[at], 0.01, `${cls}: 1 : 10 000`);
        for (const floor of ['', 'vzacna', 'epicka']) assert.equal(Cards.chancesFor(cls, floor)[at], 0.01, `${cls} ${floor}`);
        // Ostatní vzácnosti se skoro nezměnily: ubralo se jen 0,01 z nejběžnější vzácnosti sloupce (u běžné sovy od 8. 12. 2026
        // ještě 0,01 na Mega vzácnou 0,015 %)
        const first = def.chances.findIndex(v => v > 0);
        assert.ok([54.98, 34.99, 19.99, 9.99, 4.99].includes(def.chances[first]), cls);
    }
    let hits = 0;
    for (let k = 0; k < 40000; k++) if (Cards.roll('luxus', `l${k}`, 'd', 'trpyt', '', DAY).t === 'luxus') hits++;
    assert.ok(hits <= 15, `skoro nikdy (${hits} ze 40 000)`);
    assert.equal(Cards.POLISH_COST.luxus, undefined);
    const kr = { r: [{ k: 'd', d: '2026-11-01', s: 'zlato', t: 'luxus' }], s: { zlato: '2026-11-01' }, q: ['2026-11-02', '2026-11-03', '2026-11-04'] };
    assert.equal(Cards.polishInfo('seed', 'x', { kr }, '2026-11-20', 99999).can, false);
    // Rub: černý lak se zlatými vločkami, třpytí se
    const back = Cards.backOf('luxus');
    assert.equal(back.id, 'karta-rub-luxus');
    assert.ok(back.shine);
    assert.ok(fs.statSync(path.join(ROOT, 'icons/textury/karta-rub-luxus.webp')).size < 200 * 1024);
    // Odhalení: bez paprsků, deště a stoupajících jisker, s tichým ztmavnutím a kovovým odleskem, kovový nápis
    const Ui = require('../nest-cards-ui.js');
    assert.match(Ui.chip('luxus'), /hn-tier-luxus[^>]*>Luxusní</);
    const html = Ui.revealHtml({ name: 'Zlatka', roll: { k: 'd', d: DAY, s: 'zlato', t: 'luxus' }, styles: { zlato: { name: 'Zlato' } }, chance: 0.01, logo: 'icons/logo.webp' });
    for (const part of ['hn-reveal-luxus', 'hn-reveal-top', 'hn-reveal-hush', 'hn-reveal-sheen', 'hn-reveal-title-luxus', 'hn-card-back-luxus', '1 : 10\u00a0000']) assert.ok(html.includes(part), part);
    for (const part of ['hn-reveal-rays', 'hn-reveal-sparks', 'data-reveal-rain', 'hn-reveal-boom']) assert.ok(!html.includes(part), part);
    assert.doesNotMatch(html, /style="/);
    const Reveal = require('../nest-reveal.js');
    assert.equal(Reveal.ORDER[Reveal.ORDER.length - 1], 'luxus');
    for (const kind of ['glint', 'lux']) assert.equal((Ui.liveHtml(kind).match(/<i><\/i>/g) || []).length, Ui.LIVE[kind]);
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (const part of ['.hn-tier-luxus', '.hn-card-back-luxus', '.hn-reveal-sheen', '@keyframes hnLuxSheen', '@keyframes hnLuxLive', '.hn-live-glint i', '.hn-live-lux i']) assert.ok(css.includes(part), part);
    const lux = css.slice(css.indexOf('/* ===== Luxusní'), css.indexOf('/* Oddíl 24: sběratelské album'));
    const outside = lux.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, '');
    assert.doesNotMatch(outside, /animation:/, 'animace jen bez omezení pohybu');
    assert.doesNotMatch(lux.replace(/@keyframes[^\n]*/g, ''), /transition: (?!opacity|transform)/);
});

// ===== Oddíl 30: karty vzácných vajec a karty fází =====
const egg = (s, extra = {}) => ({ eg: { s, c: 'modra' }, sp: '', got: ago(3), hatched: '', grown: [], gn: 0, boost: [], done: { teplo: DAY }, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...extra });
// Karta tvora s odhaleným losem (album ukazuje jen odhalené karty)
const SEEN = { r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], s: { list: ago(13) }, v: 1 };
const young = (sp, gn, extra = {}) => ({ ...adult(sp), gn, adult: '', w: 'nest', done: { hlad: DAY, cistota: DAY, nalada: DAY, odpocinek: DAY, voda: DAY }, ...extra });

test('karta vejce: každé vejce včetně běžného ji dostane, hned jak leží v hnízdě; vejce ve skladu ne; po vylíhnutí zůstane', () => {
    const s = Nest.parse(base({
        vz: egg('ovalne-kropenate'), su: egg('supinate', { sp: 'dracek', w: 'lipa' }), le: egg('balvanove', { sp: 'noh', w: 'skala' }),
        sk: egg('velke-kropenate', { w: 'sklad', st: ago(1) })
    }, { bd: { 'lipa|1': ago(9), 'lipa|2': ago(9), 'lipa|3': ago(9), 'skala|1': ago(9), 'skala|2': ago(9), 'skala|3': ago(9) } }));
    const a = Nest.settle(s, DAY, 10).state;
    const b = Nest.settle(Nest.parse({ ...s, me: 'jine' }), DAY, 99).state;
    for (const id of ['vz', 'su', 'le']) {
        assert.ok(a.c[id].ke && a.c[id].ke.e, `${id}: karta vejce`);
        assert.deepEqual(a.c[id].ke.e, b.c[id].ke.e, `${id}: stejná na jiném zařízení`);
        assert.equal(a.c[id].ke.e.d, DAY);
        assert.ok(a.ka[a.c[id].ke.e.s], `${id}: styl je v albu stylů`);
        assert.equal(a.c[id].ke.e.v, undefined, 'zatím neodhalená');
    }
    assert.equal(a.c.sk.ke, undefined, 'vejce ve skladu (zatím) ne');
    assert.deepEqual(Nest.extraUnseen(a).map(x => `${x.id}|${x.kind}`), ['le|e', 'su|e', 'vz|e']);
    // Třída šancí: běžné vejce jako běžná sova, vzácné vejce jako vzácná sova, super jako super tvor, legendární jako vzácná barva
    assert.equal(Nest.eggCardClass(a.c.vz), 'sovaVzacna');
    const plain = Nest.settle(Nest.parse(base({ be: egg('ovalne-hladke') })), DAY, 10).state;
    assert.ok(plain.c.be.ke && plain.c.be.ke.e, 'běžné vejce má kartu taky');
    assert.deepEqual(Nest.extraUnseen(plain).map(x => `${x.id}|${x.kind}`), ['be|e']);
    assert.equal(Nest.eggCardClass(plain.c.be), 'sova');
    assert.equal(Nest.extraView(plain, 'be', 'e').className, 'Běžné vejce');
    const common = Nest.cardData(plain, 'be', DAY, 'e');
    assert.deepEqual([common.species, common.tier, common.born], ['Vejce', 'bezne', null]);
    assert.equal(Nest.eggCardClass(a.c.su), 'barva', 'Šupinaté vejce je legendární');
    assert.equal(Nest.eggCardClass({ ...a.c.su, eg: { s: 'vodni', c: 'kremova' }, sp: 'axolotl' }), 'super');
    assert.equal(Nest.eggCardClass(a.c.le), 'barva');
    // Data karty vejce: jméno vejce, bez spoileru druhu; vzácné vejce se přebarví jako ve hře
    const d = Nest.cardData(a, 'vz', DAY, 'e');
    assert.equal(d.name, 'Modré vzácné vejce');
    assert.deepEqual([d.species, d.tierWord], ['Vejce', 'Vzácné vejce'], 'vzácnost vejce je na kartě jen jednou');
    assert.equal(d.tints.length, 2);
    assert.match(d.serial, /^VEJ-26-[2-9A-Z]{4}$/);
    assert.equal(d.born, null);
    assert.equal(Nest.cardData(a, 'le', DAY, 'e').tierWord, 'Legendární vejce');
    assert.doesNotMatch(JSON.stringify(Nest.cardData(a, 'le', DAY, 'e')), /Noh|noh/, 'karta vejce neprozradí tvora');
    // Odhalení se zapíše; další usazení nic nepřelosuje
    const seen = Nest.seeExtra(a, 'vz', 'e').state;
    assert.equal(seen.c.vz.ke.e.v, 1);
    assert.deepEqual(Nest.settle(seen, Nest.addDays(DAY, 1)).state.c.vz.ke.e, seen.c.vz.ke.e);
    // Po vylíhnutí zůstane jako památka a řekne, kdo se vylíhl
    const hatched = Nest.parse({ ...seen, c: { ...seen.c, vz: { ...seen.c.vz, sp: 'bradaty', hatched: DAY, name: 'Mlha' } } });
    const after = Nest.settle(hatched, Nest.addDays(DAY, 1)).state;
    assert.deepEqual(after.c.vz.ke.e, seen.c.vz.ke.e);
    assert.deepEqual(Nest.cardData(after, 'vz', DAY, 'e').born, { name: 'Mlha', species: 'Puštík bradatý', day: DAY, fem: true });
});

test('migrace na verzi 9: vejce, které už v hnízdě leží, dostane kartu při příštím otevření; nic dalšího se nemění', () => {
    const old = base({ vz: egg('ovalne-mramorovane', { got: ago(30) }), d: adult('sycek', { kr: { r: [{ k: 'g', d: ago(9), s: 'list', t: 'obycejna' }], s: { list: ago(9) }, v: 1 }, card: 'list' }) }, { v: 8 });
    assert.equal(Nest.VERSION, 10);
    const s = Nest.parse(old);
    assert.equal(s.v, 8);
    const after = Nest.settle(s, DAY, 5).state;
    assert.equal(after.v, 10);
    assert.ok(after.c.vz.ke.e, 'karta vejce');
    assert.equal(after.c.vz.ke.e.d, DAY, 'den příštího otevření');
    assert.deepEqual([after.c.d.kr.r, after.c.d.kr.s, after.c.d.card], [s.c.d.kr.r, s.c.d.kr.s, s.c.d.card], 'karty dospělých beze změny');
    // Sloučení se starším stavem bez karty vejce kartu nikdy neztratí
    const merged = Nest.merge(after, s);
    assert.deepEqual(merged.c.vz.ke.e, after.c.vz.ke.e);
});

test('karta fáze: v každé fázi před dospělostí jednou, styl losem jako u ostatních karet, pak už ne; dospělý ne', () => {
    let s = Nest.settle(Nest.parse(base({ ml: young('dracek', 20) })), DAY, 1).state;
    assert.equal(Nest.phaseOf(s.c.ml), 2);
    const info = Nest.phaseCardInfo(s, 'ml');
    assert.deepEqual([info.can, info.kind, info.name, info.have], [true, 'f2', 'Dráče', false]);
    const r1 = Nest.savePhaseCard(s, 'ml', DAY);
    assert.ok(r1.ok);
    assert.equal(r1.kind, 'f2');
    const again = Nest.savePhaseCard(r1.state, 'ml', DAY);
    assert.equal(again.ok, false, 'jednou za fázi');
    assert.equal(again.reason, 'Kartu téhle fáze už máš.');
    // Stejný los na jiném zařízení (semínko hráče a id tvora)
    assert.deepEqual(Nest.savePhaseCard(Nest.parse({ ...s, me: 'jine' }), 'ml', DAY).state.c.ml.ke.f2, r1.state.c.ml.ke.f2);
    assert.ok(Cards.isCardStyle(r1.roll.s), 'karta fáze nosí běžný styl karet');
    assert.ok(r1.state.ka[r1.roll.s], 'styl je v albu stylů');
    // Data karty fáze: obrázek té fáze
    const d = Nest.cardData(r1.state, 'ml', DAY, 'f2');
    assert.match(d.art, /hnizdo-dracek-2/);
    assert.equal(d.phaseName, 'Dráče');
    assert.equal(d.card, r1.roll.s);
    // Další fáze: znovu jednou
    s = Nest.parse({ ...r1.state, c: { ...r1.state.c, ml: { ...r1.state.c.ml, gn: 30 } } });
    assert.equal(Nest.phaseOf(s.c.ml), 3);
    assert.equal(Nest.phaseCardInfo(s, 'ml').name, 'Odrostlé dráče');
    const r2 = Nest.savePhaseCard(s, 'ml', DAY);
    assert.ok(r2.ok);
    assert.deepEqual(Object.keys(r2.state.c.ml.ke), ['f2', 'f3']);
    // Sova má fázi Mladá sova
    const sova = Nest.settle(Nest.parse(base({ so: young('sycek', 30) })), DAY, 1).state;
    assert.equal(Nest.phaseCardInfo(sova, 'so').name, 'Mladá sova');
    // Dospělý kartu fáze nedostane
    const dosp = Nest.parse(base({ d: adult('sycek') }));
    assert.equal(Nest.savePhaseCard(dosp, 'd', DAY).ok, false);
    assert.equal(Nest.phaseCardInfo(dosp, 'd').kind, '');
});

test('album: karty jednoho tvora u sebe jako řada vývoje (vejce, fáze, dospělý); vejce s kartou je v albu i před vylíhnutím', () => {
    const Album = require('../nest-album.js');
    const s = Nest.parse(base({
        aa: adult('dracek', { hatched: ago(83), card: 'list', kr: { r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], s: { list: ago(13) }, v: 1 }, ke: { e: { d: ago(90), s: 'mechove', t: 'obycejna', v: 1 }, f1: { d: ago(80), s: 'les', t: 'zakladni', v: 1 }, f3: { d: ago(40), s: 'mapa', t: 'neobvykla', v: 1 } } }),
        bb: adult('sycek', { hatched: ago(50), kr: SEEN }),
        vz: egg('ovalne-kropenate', { ke: { e: { d: ago(1), s: 'snezne', t: 'neobvykla', v: 1 } } }),
        // Přání hráče 13. 12. 2026: mladý tvor jen s odhalenými kartami (karta tvora až v dospělosti, ne náhled stylu); neodhalená
        // karta (fáze uložená sama, ještě neotočená) ani dospělý s neodhaleným losem v albu nejsou
        ml: young('kalous', 30, { ke: { f1: { d: ago(20), s: 'les', t: 'zakladni', v: 1 }, f2: { d: ago(1), s: 'mapa', t: 'neobvykla' } } }),
        nov: adult('kalous', { hatched: ago(40), kr: { r: [{ k: 'd', d: DAY, s: 'list', t: 'obycejna' }], s: { list: DAY } } })
    }));
    const cards = Album.albumCards(s);
    assert.deepEqual(cards.map(x => `${x.id}${x.ck ? `|${x.ck}` : ''}`), ['ml|f1', 'vz|e', 'aa|e', 'aa|f1', 'aa|f3', 'aa', 'bb']);
    assert.equal(Album.cardShown(s.c.nov), false);
    assert.equal(Album.cardShown(Nest.seeCards(s, 'nov').state.c.nov), true, 'po odhalení je karta v albu');
    assert.deepEqual(Album.albumCards(Nest.seeExtra(s, 'ml', 'f2').state).filter(x => x.id === 'ml').map(x => x.ck), ['f1', 'f2']);
    assert.deepEqual(cards.filter(x => x.id === 'aa').map(x => x.style), ['mechove', 'les', 'mapa', 'list']);
    assert.equal(cards[1].group, 0, 'vejce v hnízdě');
    assert.equal(cards[2].group, 1, 'řada dospělého v lese');
});

test('vzpomínka není v albu, otevře se ze Vzpomínek: karty jen u vypuštěných a odletěných, předané odešly s tvorem, vlastní alba je skryjí', () => {
    const Album = require('../nest-album.js');
    const ke = { e: { d: ago(90), s: 'mechove', t: 'obycejna', v: 1 } };
    const s = Nest.parse(base({
        zije: adult('sycek', { hatched: ago(50), ke, kr: SEEN }),
        divo: adult('kalous', { w: 'memory', end: 'wild', endDay: ago(2), ke }),
        odlet: adult('pustik', { w: 'memory', end: 'flown', endDay: ago(3) }),
        dar: adult('dracek', { w: 'memory', end: 'gift', endDay: ago(4), kd: 'Bobík' }),
        vymena: adult('raptor', { w: 'memory', end: 'trade', endDay: ago(4) }),
        prodej: adult('vyr', { w: 'memory', end: 'sold', endDay: ago(4) }),
        burza: adult('sycek', { w: 'memory', end: 'burza', endDay: ago(4) }),
        trh: { ...adult('sycek', { w: 'memory', end: 'given', endDay: ago(5) }), gn: 20, adult: '' },
        studene: egg('ovalne-kropenate', { w: 'memory', end: 'cooled', endDay: ago(6), ke: { e: { d: ago(9), s: 'snezne', t: 'neobvykla', v: 1 } } }),
        bezkarty: egg('ovalne-hladke', { w: 'memory', end: 'cooled', endDay: ago(6) })
    }));
    // Mí tvorové: jen živý tvor (karta vejce a karta tvora), žádná vzpomínka; řádek nad albem bez Vzpomínek
    assert.deepEqual(Album.albumCards(s).map(x => `${x.id}${x.ck ? `|${x.ck}` : ''}`), ['zije|e', 'zije']);
    assert.deepEqual(Album.orderedCards(s, 'tvorove').map(x => x.ak), ['t:zije:e', 't:zije']);
    assert.doesNotMatch(Album.albumHtml(s), /Vzpomínky/);
    assert.match(Album.albumHtml(s), /Venku v krajině 2/);
    // Ve Vzpomínkách se otevře karta jen vlastního vypuštěného či odletěného tvora a vychladlého vejce s kartou
    const kinds = Object.fromEntries(Object.keys(s.c).map(id => [id, Album.memoryCard(s.c[id])]));
    assert.deepEqual(kinds, { zije: '', divo: 'd', odlet: 'd', dar: '', vymena: '', prodej: '', burza: '', trh: '', studene: 'e', bezkarty: '' });
    assert.ok(Nest.cardData(s, 'divo', DAY), 'karta vypuštěného tvora jde nakreslit');
    assert.ok(Nest.cardData(s, 'studene', DAY, 'e'), 'karta vychladlého vejce jde nakreslit');
    // Vlastní album: karta tvora, který pak odejde do vzpomínek, se skryje, data zůstanou; karta vzpomínky se do alba přidat nedá
    let st = Nest.createAlbum(s, 'Moje', 'zelena', 10);
    const id = st.id;
    st = Nest.albumCard(st.state, id, 't:zije', true, 11).state;
    const away = Nest.parse({ ...st, c: { ...st.c, zije: { ...st.c.zije, w: 'memory', end: 'wild', endDay: DAY } } });
    assert.deepEqual(Album.orderedCards(away, id), [], 'karta vzpomínky se ve vlastním albu neukazuje');
    assert.deepEqual(away.ab.v[id].k, ['t:zije'], 'klíč karty v datech zůstává');
    assert.equal(Nest.albumCard(away, id, 't:divo', true, 12).ok, false);
    assert.match(Nest.albumCard(away, id, 't:divo', true, 12).reason, /Vzpomínkách/);
    // Přeskládání vlastního alba skrytý klíč nesmaže; když se tvor vrátí, karta je zpátky
    const re = Nest.setAlbumOrder(away, id, [], 13).state;
    assert.deepEqual(re.ab.v[id].k, ['t:zije']);
    const back = Nest.parse({ ...re, c: { ...re.c, zije: { ...re.c.zije, w: 'forest', end: '', endDay: '' } } });
    assert.deepEqual(Album.orderedCards(back, id).map(x => x.ak), ['t:zije']);
    // Karta vzpomínky se už nemění: nenasadí se jiný styl ani nevyleští
    const worn = Nest.parse(base({ m: adult('kalous', { w: 'memory', end: 'wild', endDay: ago(2), card: 'list', kr: { r: [{ k: 'd', d: ago(13), s: 'list', t: 'obycejna' }], s: { list: ago(13), les: ago(13) }, v: 1 } }) }));
    assert.equal(Nest.wearCard(worn, 'm', 'les').ok, false);
    assert.equal(Nest.polishCard(worn, 'm', 'les', DAY).ok, false);
});

test('vaječné styly: 28 stylů od Obyčejné po Luxusní, karta vejce losuje asi z 90 % z nich, šance a pojistka jako u ostatních karet', () => {
    // Rozšíření 6. 12. 2026: Obyčejná až Legendární po čtyřech, Extrémně, Neuvěřitelně, Mega vzácná a Luxusní po dvou (86–103)
    assert.equal(Cards.EGG_STYLE_IDS.length, 28);
    assert.deepEqual(Object.values(Cards.EGG_STYLE_NO).sort((a, b) => a - b), [...Array.from({ length: 10 }, (_, k) => 36 + k), ...Array.from({ length: 18 }, (_, k) => 86 + k)]);
    for (const t of ['obycejna', 'neobvykla', 'vzacna', 'epicka', 'legendarni']) assert.equal(Cards.eggStylesIn(t).length, 4, t);
    for (const t of ['extremni', 'neuveritelna', 'mega', 'luxus']) assert.equal(Cards.eggStylesIn(t).length, 2, t);
    assert.equal(Cards.eggStylesIn('zakladni').length, 0);
    for (const id of Cards.EGG_STYLE_IDS) assert.match(id, /^[a-z]{2,12}$/, `${id}: klíč alba stylů`);
    assert.deepEqual(Cards.eggStylesIn('extremni'), ['koralove', 'polarnizare']);
    assert.deepEqual(Cards.eggStylesIn('neuveritelna'), ['galakticke', 'mesicni']);
    assert.deepEqual(Cards.eggStylesIn('mega'), ['fenixi', 'duhove']);
    assert.deepEqual(Cards.eggStylesIn('luxus'), ['klenotnicke', 'sametove']);
    // Luxusní karta (milník alba, balíček) dostane jen luxusní styl karty, ne vaječný
    assert.ok(Cards.stylesIn('luxus').every(id => !Cards.isEggStyle(id)));
    assert.ok(!Cards.isEggStyle(Cards.luxStyle('s', 'lux|album50', [])));
    // Milník alba: dosažitelné jsou všechny neluxusní styly (běžné i vaječné)
    assert.equal(Cards.ALBUM_REACHABLE, 215 - 15 + 28 - 2);
    // Běžná karta tvora ani leštění vaječný styl nikdy nedostanou
    for (const t of Cards.TIER_IDS) assert.ok(Cards.stylesIn(t).every(id => !Cards.isEggStyle(id)), t);
    assert.ok(!Cards.STYLE_IDS.some(Cards.isEggStyle));
    assert.equal(Nest.devCard(Nest.parse(base({ d: adult('sycek') })), DAY, 'd', 'mechove').ok, false);
    // Karta tvora vaječný styl ani v uloženém stavu nemá (cizí vstup se vyčistí); karta fáze taky ne
    assert.equal(Cards.clean({ s: { mechove: DAY } }), null);
    assert.equal(Cards.cleanExtras({ f1: { d: DAY, s: 'mechove', t: 'obycejna' } }), null);
    assert.deepEqual(Cards.cleanExtras({ e: { d: DAY, s: 'mechove', t: 'obycejna', v: 1, x: 5 } }), { e: { d: DAY, s: 'mechove', t: 'obycejna', v: 1 } });
    // Šance každého sloupce dají 100 %; Mega vzácná je stejná jako u karty tvora
    for (const cls of ['sova', 'sovaVzacna', 'super', 'barva']) {
        const chances = Cards.eggChances(cls);
        assert.ok(Math.abs(chances.reduce((a, b) => a + b, 0) - 100) < 0.01, cls);
        assert.equal(chances[8], Cards.chancesFor(cls)[8], `${cls}: Mega vzácná`);
        assert.equal(Cards.eggPoolChances(cls)[0], 0, 'vaječné styly Základní nemají');
    }
    // Los z mnoha vajec: asi 90 % vaječné styly, zbytek běžné; Základní jen z běžných stylů
    let eggs = 0; let zakl = 0;
    const N = 4000;
    const tiers = new Set();
    for (let k = 0; k < N; k++) {
        const r = Cards.rollExtra('seminko', `v${k}`, 'e', 'sovaVzacna', '', DAY);
        if (Cards.isEggStyle(r.s)) { eggs++; tiers.add(r.t); }
        if (r.t === 'zakladni') zakl++;
        assert.equal(Cards.tierOf(r.s), r.t);
    }
    // Ve vaječném stylu padne karta vejce už i v Extrémně vzácné (vyšší jsou na 4000 losů moc vzácné)
    assert.ok(tiers.has('extremni') || tiers.has('neuveritelna'), [...tiers].join(','));
    // Vzácné vzácnosti: každá má vaječný styl, takže los vaječné sady tu vzácnost dá ve vaječném stylu
    for (const t of ['extremni', 'neuveritelna', 'mega', 'luxus']) {
        let hit = '';
        for (let k = 0; k < 400000 && !hit; k++) { const r = Cards.rollExtra('seminko', `t${t}${k}`, 'e', 'barva', '', DAY); if (r.t === t && Cards.isEggStyle(r.s)) hit = r.s; }
        assert.ok(Cards.eggStylesIn(t).includes(hit), `${t}: ${hit}`);
    }
    assert.ok(eggs / N > 0.87 && eggs / N < 0.93, `vaječné styly ${eggs / N}`);
    assert.ok(zakl / N > 0.02 && zakl / N < 0.05, `Základní jen z běžných stylů ${zakl / N}`);
    // Karty fází vaječné styly nikdy
    for (let k = 0; k < 500; k++) assert.ok(!Cards.isEggStyle(Cards.rollExtra('seminko', `f${k}`, 'f2', 'super', '', DAY).s));
    // Pojistka: karty vajec a fází se počítají do losů; zaručená vzácnost platí i pro ně
    const creatures = Object.fromEntries(Array.from({ length: 7 }, (_, k) => [`x${k}`, { ke: { e: { d: ago(20 - k), s: 'mechove', t: 'obycejna' } } }]));
    const pity = Cards.pityOf(creatures);
    assert.equal(pity.total, 7);
    assert.equal(pity.floor, 'vzacna');
    for (let k = 0; k < 200; k++) assert.ok(Cards.tierIndex(Cards.rollExtra('s', `p${k}`, 'e', 'sovaVzacna', pity.floor, DAY).t) >= Cards.tierIndex('vzacna'));
    // Album stylů: vaječný styl jen objevený; ví, na které kartě je
    const album = Cards.albumOf({ a: { ke: { e: { d: DAY, s: 'zlate', t: 'legendarni' } } } }, {});
    assert.deepEqual(album, { zlate: { day: DAY, id: 'a', ck: 'e' } });
});

test('sloučení zařízení: karty vajec a fází nic neztratí, viděná na jednom zařízení je viděná', () => {
    const x = { e: { d: ago(2), s: 'mechove', t: 'obycejna' }, f1: { d: ago(1), s: 'les', t: 'zakladni', v: 1 } };
    const y = { e: { d: ago(2), s: 'mechove', t: 'obycejna', v: 1 }, f2: { d: DAY, s: 'mapa', t: 'neobvykla' } };
    assert.deepEqual(Cards.mergeExtras(x, y), { e: { d: ago(2), s: 'mechove', t: 'obycejna', v: 1 }, f1: { d: ago(1), s: 'les', t: 'zakladni', v: 1 }, f2: { d: DAY, s: 'mapa', t: 'neobvykla' } });
    assert.deepEqual(Cards.mergeExtras(x, y), Cards.mergeExtras(y, x));
    const a = Nest.parse(base({ t: young('dracek', 10, { ke: x }) }));
    const b = Nest.parse(base({ t: young('dracek', 10, { ke: y }) }));
    assert.deepEqual(Nest.merge(a, b).c.t.ke, Cards.mergeExtras(x, y));
});

test('vaječné styly v registru kreslení: 5 kreslených kódem, 5 s líně načteným podkladem (ne v sw.js), písma s licencí', () => {
    global.self = { MudrlantNestCard: Card, MudrlantNestCards: Cards };
    for (const file of ['../nest-card-styles.js', '../nest-card-mega.js', '../nest-card-mega-dalsi.js', '../nest-card-more.js', '../nest-card-luxus.js', '../nest-card-dalsi.js', '../nest-card-obrazy.js', '../nest-card-eggs.js']) { delete require.cache[require.resolve(file)]; require(file); }
    delete global.self;
    const Licence = require('../licence.js');
    const families = new Set(Licence.FONTS.map(f => f.family));
    const eggs = Object.values(Card.CARD_STYLES).filter(s => s.egg);
    assert.deepEqual(eggs.map(s => s.id).sort(), [...Cards.EGG_STYLE_IDS].sort());
    assert.deepEqual(Object.keys(Card.CARD_STYLES).sort(), [...Object.keys(Cards.STYLE_TIER), ...Object.keys(Cards.EGG_STYLE_TIER)].sort());
    for (const s of eggs) {
        assert.equal(s.rarity, Cards.EGG_STYLE_TIER[s.id]);
        assert.equal(s.no, Cards.EGG_STYLE_NO[s.id]);
        assert.equal(typeof s.draw, 'function');
        for (const key of s.fonts) assert.ok(families.has(Card.FONTS[key].family), `licence ${key}`);
        // Živá vrstva jen tam, kde ji mají i ostatní styly té vzácnosti: Extrémně, Neuvěřitelně a Mega vzácná glint, Luxusní lux
        const tier = Cards.EGG_STYLE_TIER[s.id];
        assert.equal(s.live, ['extremni', 'neuveritelna', 'mega'].includes(tier) ? 'glint' : tier === 'luxus' ? 'lux' : '', s.id);
    }
    const src = fs.readFileSync(path.join(ROOT, 'nest-card-eggs.js'), 'utf8');
    const bgs = [...new Set(src.match(/icons\/karty\/vejce-[a-z]+\.webp/g))].sort();
    assert.deepEqual(bgs, ['duhove', 'fenixi', 'galakticke', 'hvezdne', 'klenotnicke', 'krmitko', 'mesicni', 'orli', 'prales', 'sametove', 'zlate'].map(id => `icons/karty/vejce-${id}.webp`));
    for (const bg of bgs) assert.ok(fs.statSync(path.join(ROOT, bg)).size < 350 * 1024, `${bg}: podklad existuje a má rozumnou velikost`);
    // Vesmírné styly karet tvorů (docs/obrazky/119-karty-vesmir.md): malované pozadí, kreslené zůstává jako záloha
    const more = fs.readFileSync(path.join(ROOT, 'nest-card-more.js'), 'utf8');
    for (const id of ['cernadira', 'zatmeni', 'supernova', 'prstence', 'kometa']) {
        assert.ok(more.includes(`assets: { bg: 'icons/karty/obraz-${id}.webp' }`), id);
        assert.ok(fs.statSync(path.join(ROOT, `icons/karty/obraz-${id}.webp`)).size < 350 * 1024, id);
    }
    for (const id of ['mechove', 'slamene', 'snezne', 'poustni', 'rakosove']) assert.ok(!src.includes(`vejce-${id}.webp`), `${id}: jen kód`);
    assert.doesNotMatch(src, /https?:\/\/|…|ctx\.filter/);
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.ok(!sw.includes('icons/karty/vejce'), 'podklady se načtou líně');
    assert.match(sw, /'nest-card-eggs\.js'/);
    assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /<script src="nest-card-eggs\.js" defer><\/script>/);
    assert.match(fs.readFileSync(path.join(ROOT, 'tailwind.config.js'), 'utf8'), /'\.\/nest-card-eggs\.js'/);
    assert.match(fs.readFileSync(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8'), / nest-card-eggs\.js /);
});

test('vývojář: karta vejce i fáze komukoli (los nebo zvolený styl), neviděná, aby se hned odhalila', () => {
    const s = Nest.parse(base({ vz: egg('ovalne-hladke'), ml: young('dracek', 10) }));
    const a = Nest.devExtraCard(s, DAY, 'vz', 'e', 'zlate', 5);
    assert.ok(a.ok);
    assert.deepEqual([a.state.c.vz.ke.e.s, a.state.c.vz.ke.e.t, a.state.c.vz.ke.e.v], ['zlate', 'legendarni', undefined]);
    const b = Nest.devExtraCard(a.state, DAY, 'ml', 'f4', '', 6);
    assert.ok(b.ok && b.state.c.ml.ke.f4);
    assert.equal(Nest.devExtraCard(a.state, DAY, 'ml', 'f1', 'mechove', 6).ok, false, 'vaječný styl jen pro vejce');
    assert.equal(Nest.devExtraCard(a.state, DAY, 'vz', 'f1', '', 6).ok, false, 'vejce nemá fázi');
});

// ===== Leštění karet vajec a fází (přání hráče 6. 12. 2026): stejná pravidla jako u karty tvora, úkol a odpočet má každá karta svůj =====
test('leštění karty vejce: v hnízdě i po vylíhnutí, vaječné styly o stupeň výš, peříčka, úkol 3 dny, 1× za 7 dní, Legendární nejvýš', () => {
    let st = Nest.parse(base({ vz: egg('ovalne-kropenate', { ke: { e: { d: DAY, s: 'mechove', t: 'obycejna', v: 1 } } }) }));
    let ev = Nest.extraView(st, 'vz', 'e', DAY);
    assert.equal(ev.style, 'mechove');
    assert.deepEqual([ev.polish.from, ev.polish.to, ev.polish.cost, ev.polish.egg], ['obycejna', 'neobvykla', 40, true]);
    assert.equal(ev.polish.options.length, 3);
    assert.ok(ev.polish.options.every(id => Cards.isEggStyle(id) && Cards.tierOf(id) === 'neobvykla'), ev.polish.options.join(','));
    assert.equal(ev.polish.can, false);
    assert.equal(ev.polish.reason, 'Nejdřív splň úkol.');
    assert.equal(Nest.polishExtra(st, 'vz', 'e', ev.polish.options[0], DAY).ok, false);
    // Úkol: tři dny se správnou odpovědí, zatímco vejce leží v hnízdě (vejce se kvíz neučí, den se ale počítá)
    for (let k = 1; k <= 3; k++) st = Nest.note(st, 'answer', { today: Nest.addDays(DAY, k), correct: true, topic: 'zemepis' }).state;
    assert.deepEqual(st.c.vz.ke.e.q, [1, 2, 3].map(k => Nest.addDays(DAY, k)));
    assert.equal(Nest.note(st, 'answer', { today: Nest.addDays(DAY, 4), correct: false, topic: 'zemepis' }).changed, false, 'špatná odpověď se nepočítá');
    const day = Nest.addDays(DAY, 3);
    ev = Nest.extraView(st, 'vz', 'e', day);
    assert.ok(ev.polish.can, ev.polish.reason);
    const pick = ev.polish.options[2];
    const before = Nest.balance(st).feathers;
    const pityBefore = Cards.pityOf(st.c);
    // Stejné vejce jako vzpomínka (vychladlé): karta jen ke čtení, leštění logika odmítne
    const cold = JSON.parse(JSON.stringify(st));
    Object.assign(cold.c.vz, { w: 'memory', end: 'cooled', endDay: day });
    assert.equal(Nest.polishExtra(cold, 'vz', 'e', pick, day).reason, 'Karta vzpomínky se už nemění.');
    const done = Nest.polishExtra(st, 'vz', 'e', pick, day);
    assert.ok(done.ok, done.reason);
    assert.deepEqual([done.style, done.tier, done.cost], [pick, 'neobvykla', 40]);
    assert.equal(Nest.balance(done.state).feathers, before - 40);
    const x = done.state.c.vz.ke.e;
    assert.deepEqual([x.s, x.t], ['mechove', 'obycejna'], 'los zůstal (pojistka počítá jen los)');
    assert.deepEqual(x.l, [{ d: day, s: pick, t: 'neobvykla' }]);
    assert.equal(Cards.extraStyle(x), pick, 'karta nosí vyleštěný styl');
    assert.deepEqual(Cards.pityOf(done.state.c), pityBefore);
    assert.equal(Nest.cardData(done.state, 'vz', day, 'e').card, pick);
    assert.equal(Nest.extraView(done.state, 'vz', 'e', day).tier, 'neobvykla');
    // Album stylů: vyleštěný styl je objevený (i po usazení stavu), ví, na které kartě je; počítá se do milníku luxusní karty
    assert.ok(done.state.ka[pick]);
    const settled = Nest.settle(done.state, day, 5).state;
    assert.ok(settled.ka[pick]);
    assert.deepEqual(Nest.cardAlbum(settled)[pick], { day, id: 'vz', ck: 'e' });
    assert.equal(Cards.albumLuxCount(Nest.cardAlbum(settled)), Cards.albumLuxCount(Nest.cardAlbum(st)) + 1);
    // Do týdne znovu ne (i se splněným úkolem), pak ano
    let s2 = done.state;
    for (let k = 4; k <= 7; k++) s2 = Nest.note(s2, 'answer', { today: Nest.addDays(DAY, k), correct: true, topic: 'zemepis' }).state;
    const week = Nest.extraView(s2, 'vz', 'e', Nest.addDays(DAY, 7)).polish;
    assert.equal(week.can, false);
    assert.equal(week.reason, 'Další leštění půjde za 3 dny.');
    const later = Nest.extraView(s2, 'vz', 'e', Nest.addDays(DAY, 10)).polish;
    assert.ok(later.can, later.reason);
    assert.deepEqual([later.from, later.to, later.cost], ['neobvykla', 'vzacna', 80]);
    assert.ok(later.options.every(id => Cards.isEggStyle(id) && Cards.tierOf(id) === 'vzacna'));
    // Po vylíhnutí karta zůstává jako památka a leští se dál; úkol plní tvor doma nebo jako parťák
    const hatched = Nest.parse({ ...s2, c: { ...s2.c, vz: { ...adult('sycek', { w: 'nest', adult: ago(1) }), eg: s2.c.vz.eg, ke: s2.c.vz.ke } } });
    const h2 = Nest.note(hatched, 'answer', { today: Nest.addDays(DAY, 11), correct: true, topic: 'zemepis' }).state;
    assert.ok(h2.c.vz.ke.e.q.includes(Nest.addDays(DAY, 11)));
    assert.equal(Nest.extraView(h2, 'vz', 'e', Nest.addDays(DAY, 11)).polish.egg, false);
    // Karta vejce v běžném stylu (10 % losů) se leští vaječnými styly
    const plain = Nest.parse(base({ vz: egg('ovalne-kropenate', { ke: { e: { d: DAY, s: 'kronika', t: 'vzacna', v: 1 } } }) }));
    const pp = Nest.extraView(plain, 'vz', 'e', DAY).polish;
    assert.equal(pp.to, 'epicka');
    assert.ok(pp.options.every(id => Cards.isEggStyle(id) && Cards.tierOf(id) === 'epicka'));
    // Legendární je nejvýš; Extrémně, Neuvěřitelně, Mega vzácné a Luxusní se leštit nedají
    for (const [style, t] of [['zlate', 'legendarni'], ['krystalove', 'legendarni'], ['koralove', 'extremni'], ['mesicni', 'neuveritelna'], ['fenixi', 'mega'], ['sametove', 'luxus'], ['polarni', 'extremni']]) {
        const top = Nest.parse(base({ vz: egg('ovalne-kropenate', { ke: { e: { d: DAY, s: style, t, v: 1 } } }) }));
        const p = Nest.extraView(top, 'vz', 'e', DAY).polish;
        assert.equal(p.can, false, style);
        assert.equal(p.options.length, 0, style);
        assert.equal(p.reason, t === 'legendarni' ? 'Výš než na legendární už karta vyleštit nejde.' : 'Tahle karta je tak vzácná, že se už leštit nedá.');
    }
    // Bez peříček ne
    const poor = Nest.parse({ ...st, g: {} });
    assert.equal(Nest.extraView(poor, 'vz', 'e', day).polish.reason, 'Chybí ti 40 peříček.');
    // Vývojář: hned, bez peříček, úkolu a čekání
    const dev = Nest.polishExtra(Nest.parse(base({ vz: egg('ovalne-kropenate', { ke: { e: { d: DAY, s: 'mechove', t: 'obycejna', v: 1 } } }) })), 'vz', 'e', ev.polish.options[0], DAY, true);
    assert.ok(dev.ok, dev.reason);
    assert.equal(dev.cost, 0);
});

test('leštění karty fáze: běžné styly karet (nikdy vaječné), vlastní úkol a odpočet, nečeká na kartu tvora ani na jiné karty', () => {
    const ke = { f1: { d: ago(20), s: 'les', t: 'zakladni', v: 1 }, f2: { d: DAY, s: 'list', t: 'obycejna', v: 1 } };
    let st = Nest.parse(base({ ml: young('dracek', 10, { ke }) }));
    for (let k = 1; k <= 3; k++) st = Nest.note(st, 'answer', { today: Nest.addDays(DAY, k), correct: true, topic: 'zemepis' }).state;
    const day = Nest.addDays(DAY, 3);
    const f1 = Nest.extraView(st, 'ml', 'f1', day).polish;
    const f2 = Nest.extraView(st, 'ml', 'f2', day).polish;
    assert.deepEqual([f1.to, f1.cost, f2.to, f2.cost], ['obycejna', 20, 'neobvykla', 40]);
    assert.ok(f1.can && f2.can, `${f1.reason} ${f2.reason}`);
    assert.ok([...f1.options, ...f2.options].every(id => Cards.isCardStyle(id) && !Cards.isEggStyle(id)));
    assert.equal(Nest.polishExtra(st, 'ml', 'f2', 'snezne', day).ok, false, 'vaječný styl ne');
    const a = Nest.polishExtra(st, 'ml', 'f1', f1.options[0], day);
    assert.ok(a.ok, a.reason);
    // Druhá karta téhož tvora se dá vyleštit hned (vlastní odpočet), první čeká týden
    const b = Nest.polishExtra(a.state, 'ml', 'f2', f2.options[1], day);
    assert.ok(b.ok, b.reason);
    assert.equal(Nest.extraView(b.state, 'ml', 'f1', day).polish.wait, 7);
    assert.equal(Cards.extraStyle(b.state.c.ml.ke.f2), f2.options[1]);
    assert.equal(Nest.cardData(b.state, 'ml', day, 'f2').card, f2.options[1]);
    // Úkol se počítá od losu karty: nová karta fáze nemá splněno díky dnům před svým losem
    const fresh = Nest.parse({ ...b.state, c: { ...b.state.c, ml: { ...b.state.c.ml, ke: { ...b.state.c.ml.ke, f3: { d: day, s: 'les', t: 'zakladni', v: 1 } } } } });
    assert.equal(Nest.extraView(fresh, 'ml', 'f3', day).polish.quest.have, 0);
});

test('karty vajec a fází: čištění leštění (vaječný styl jen na kartě vejce), sloučení zařízení sjednotí leštění i dny úkolu', () => {
    const l = [{ d: DAY, s: 'snezne', t: 'neobvykla' }, { d: ago(1), s: 'mapa', t: 'neobvykla' }];
    assert.deepEqual(Cards.cleanExtras({ f1: { d: ago(3), s: 'les', t: 'zakladni', l, q: [DAY, 'vcera', DAY] } }), { f1: { d: ago(3), s: 'les', t: 'zakladni', l: [{ d: ago(1), s: 'mapa', t: 'neobvykla' }], q: [DAY] } });
    assert.deepEqual(Cards.cleanExtras({ e: { d: ago(3), s: 'mechove', t: 'obycejna', l: [...l, { d: DAY, s: 'neni', t: 'vzacna' }, { d: DAY, s: 'majak', t: 'mega' }, 5] } }).e.l, [{ d: ago(1), s: 'mapa', t: 'neobvykla' }, { d: DAY, s: 'majak', t: 'mega' }, { d: DAY, s: 'snezne', t: 'neobvykla' }]);
    const x = { e: { d: ago(9), s: 'mechove', t: 'obycejna', v: 1, l: [{ d: ago(2), s: 'snezne', t: 'neobvykla' }], q: [ago(5), ago(4)] } };
    const y = { e: { d: ago(9), s: 'mechove', t: 'obycejna', q: [ago(4), ago(3)] }, f1: { d: ago(1), s: 'les', t: 'zakladni', l: [{ d: DAY, s: 'list', t: 'obycejna' }] } };
    const m = Cards.mergeExtras(x, y);
    assert.deepEqual(m, { e: { d: ago(9), s: 'mechove', t: 'obycejna', v: 1, l: [{ d: ago(2), s: 'snezne', t: 'neobvykla' }], q: [ago(5), ago(4), ago(3)] }, f1: { d: ago(1), s: 'les', t: 'zakladni', l: [{ d: DAY, s: 'list', t: 'obycejna' }] } });
    assert.deepEqual(Cards.mergeExtras(y, x), m);
    const a = Nest.parse(base({ t: young('dracek', 10, { ke: x }) }));
    const b = Nest.parse(base({ t: young('dracek', 10, { ke: y }) }));
    assert.deepEqual(Nest.merge(a, b).c.t.ke, m);
    // Album: vyleštěné styly karet navíc jsou objevené
    assert.deepEqual(Cards.albumOf({ t: { ke: m } }, {}), { mechove: { day: ago(9), id: 't', ck: 'e' }, snezne: { day: ago(2), id: 't', ck: 'e' }, les: { day: ago(1), id: 't', ck: 'f1' }, list: { day: DAY, id: 't', ck: 'f1' } });
});

// Rub podle vzácnosti (přání hráče 1. 12. 2026, docs/OBRAZKY.md č. 1960–1968): každá vzácnost má vlastní rub, vybírá ho jediná
// funkce Cards.backOf, odhalení přiletí rubem své vzácnosti, obrázky jsou malé WebP 480 × 672 a načtou se líně (ne v sw.js)
const webpSize = (buf) => {
    const kind = buf.toString('ascii', 12, 16);
    if (kind === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
    if (kind === 'VP8X') return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
    return [0, 0];
};
test('rub karty: každá vzácnost má vlastní rub (soubor 480 × 672, rozumná velikost, třída v CSS), třpyt od Legendární', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    const built = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
    const ids = new Set();
    for (const tier of Cards.TIER_IDS) {
        const back = Cards.backOf(tier);
        assert.equal(back.id, `karta-rub-${tier}`);
        assert.equal(back.src, `icons/textury/karta-rub-${tier}.webp`);
        assert.ok(back.cls.split(' ').includes('hn-card-back') && back.cls.split(' ').includes(`hn-card-back-${tier}`), tier);
        ids.add(back.id);
        const file = path.join(ROOT, back.src);
        assert.ok(fs.existsSync(file), back.src);
        const buf = fs.readFileSync(file);
        assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
        assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
        assert.deepEqual(webpSize(buf), [480, 672], `${tier}: 480 × 672`);
        assert.ok(buf.length > 10000 && buf.length < 100000, `${tier}: ${buf.length} B`);
        assert.ok(css.includes(`.hn-card-back-${tier} { background-color:`) && css.includes(`url(${back.src})`), `${tier} v CSS`);
        assert.ok(built.includes(`.hn-card-back-${tier}{`), `${tier} ve styles.css (npm run build:css)`);
        const shine = Cards.tierIndex(tier) >= Cards.tierIndex('legendarni');
        assert.equal(back.shine, shine, tier);
        assert.equal(back.cls.includes('hn-card-back-shine'), shine, tier);
    }
    assert.equal(ids.size, 10, 'deset různých rubů');
    // Neznámá vzácnost: starý společný rub č. 1581 zůstává jako náhrada
    assert.deepEqual(Cards.backOf('nic'), { id: 'karta-rub', cls: 'hn-card-back', src: 'icons/textury/karta-rub.webp', shine: false, logo: 'icons/logo.webp' });
    assert.ok(fs.existsSync(path.join(ROOT, 'icons/textury/karta-rub.webp')));
    // Třpyt jen transform a opacity, pohyb jen bez „omezit pohyb“
    const part = css.slice(css.indexOf('.hn-card-back-shine {'), css.indexOf('@keyframes hnBackShine'));
    assert.doesNotMatch(part.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, ''), /animation:/);
    const at = css.indexOf('@keyframes hnBackShine');
    const frames = css.slice(at, css.indexOf('\n}', at));
    for (const prop of frames.match(/[a-z-]+(?=:)/g)) assert.ok(['transform', 'opacity'].includes(prop), prop);
    // Ruby se nenačítají předem (sw.js), jen když se ukážou
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), /karta-rub-/);
});

test('rub karty: odhalení přiletí rubem své vzácnosti, kapsa alba bez tvora ukáže rub vzácnosti stylu', () => {
    const Ui = require('../nest-cards-ui.js');
    const Binder = require('../nest-binder.js');
    for (const tier of Cards.TIER_IDS) {
        const style = Cards.stylesIn(tier)[0];
        const html = Ui.revealHtml({ name: 'Tvor', roll: { k: 'd', d: DAY, s: style, t: tier }, styles: { [style]: { name: 'Styl' } }, chance: 1, logo: 'icons/logo.webp' });
        assert.equal(html.includes('Šance na tuto vzácnost byla 1 %.'), !['zakladni', 'obycejna'].includes(tier), `věta o šanci až od Neobvyklé (${tier})`);
        const back = html.match(/<span class="hn-reveal-back ([^"]+)" data-card-back="([^"]+)">/);
        assert.ok(back, tier);
        assert.equal(back[1], Cards.backOf(tier).cls, tier);
        assert.equal(back[2], `karta-rub-${tier}`);
        assert.ok(html.includes('class="hn-card-back-logo"'), 'logo v medailonu');
        assert.doesNotMatch(html, /style="/);
        for (const other of Cards.TIER_IDS) if (other !== tier) assert.ok(!html.includes(`hn-card-back-${other}`), `${tier} nemá rub ${other}`);
    }
    const pocket = Binder.pocketHtml({ key: 'rub|koruna', label: 'Koruna', tier: 'neuveritelna', back: Cards.backOf('neuveritelna').cls }, 0);
    assert.ok(pocket.includes('<span class="hn-card-back hn-card-back-neuveritelna hn-card-back-shine"></span>'));
    assert.ok(Binder.pocketHtml({ key: 'rub|x', label: 'X', tier: '', back: true }, 0).includes('<span class="hn-card-back"></span>'));
    // Album stylů v nest-ui.js bere rub z Cards.backOf (jediné místo výběru)
    assert.match(readSource('nest-ui.js'), /back: has \? false : Nest\.Cards\.backOf\(x\.tier\)\.cls/);
});

test('karta vejce padne hned, jak hráč dá vzácné vejce ze skladu do hnízda (hlášení 2. 12. 2026)', () => {
    const s = Nest.parse(base({ sk: egg('velke-kropenate', { w: 'sklad', st: ago(1) }) }));
    assert.equal(s.c.sk.ke, undefined);
    const r = Nest.moveToNest(s, 'sk', DAY, 5);
    assert.ok(r.ok);
    assert.ok(r.state.c.sk.ke && r.state.c.sk.ke.e, 'karta vejce hned po vložení');
    assert.deepEqual(Nest.extraUnseen(r.state).map(x => `${x.id}|${x.kind}`), ['sk|e'], 'okno odhalení ji ukáže');
    // Další usazení ji nepřelosuje
    assert.deepEqual(Nest.settle(r.state, DAY, 6).state.c.sk.ke.e, r.state.c.sk.ke.e);
});

test('luxusní karta za 50 objevených stylů: jednou (lux|album50), tvor podle výběru hráče, odhalení; sloučení nic nezdvojí', () => {
    // Počítají se objevené neluxusní styly (i vaječné), Luxusní ne
    const plain = [...Cards.STYLE_IDS, ...Cards.EGG_STYLE_IDS].filter(id => Cards.tierOf(id) !== 'luxus');
    assert.ok(plain.length >= Cards.LUX_ALBUM);
    assert.equal(Cards.LUX_ALBUM, 50);
    assert.equal(Cards.LUX_ALBUM_KEY, 'lux|album50');
    const ka = (n) => Object.fromEntries(plain.slice(0, n).map(id => [id, ago(5)]));
    assert.equal(Cards.albumLuxCount({ ...ka(10), zlato: DAY, chrom: DAY }), 10);
    const creatures = { kal: adult('kalous', { w: 'nest' }), drak: adult('dracek', { col: 'puvodni' }), mla: { ...adult('pustik'), gn: 20, adult: '', w: 'forest' }, mem: adult('vyr', { w: 'memory', end: 'flown', endDay: ago(1) }) };
    // 40 stylů a k tomu karty tvorů (luxusní se nepočítá): nic; postup pro okno
    const few = Nest.settle(Nest.parse(base(creatures, { ka: { ...ka(40), zlato: ago(5) } })), DAY, 10).state;
    const before = Nest.luxAlbum(few);
    assert.ok(before.count >= 40 && before.count < 50 && !before.got, JSON.stringify(before));
    // Doplnit styly do 50: udělí se jednou, čeká na tvora
    const st = Nest.settle(Nest.parse(base(creatures, { ka: ka(50) })), DAY, 10).state;
    assert.deepEqual(st.lx, { 'lux|album50': { d: DAY } });
    assert.deepEqual(Nest.luxAlbum(st), { key: 'lux|album50', count: Nest.luxAlbum(st).count, need: 50, got: true, used: false, id: '', s: '', ready: true, told: false });
    assert.deepEqual(Nest.settle(st, Nest.addDays(DAY, 1), 11).state.lx, st.lx, 'další usazení nic nepřidá');
    // Oslava jen jednou
    const told = Nest.tellLux(st).state;
    assert.equal(told.lx['lux|album50'].n, 1);
    assert.ok(Nest.luxAlbum(told).told);
    // Komu: jen dospělí tvorové (ne mládě, ne vzpomínka)
    assert.deepEqual(Nest.luxTargets(told).sort(), ['drak', 'kal']);
    assert.equal(Nest.useLux(told, 'mla', DAY, 20).ok, false);
    assert.equal(Nest.useLux(told, 'mem', DAY, 20).ok, false);
    assert.equal(Nest.useLux(Nest.settle(Nest.parse(base(creatures)), DAY, 10).state, 'kal', DAY, 20).ok, false, 'bez milníku nic');
    const used = Nest.useLux(told, 'kal', DAY, 20);
    assert.ok(used.ok, used.reason);
    const style = used.style;
    assert.equal(Cards.tierOf(style), 'luxus');
    assert.equal(style, Nest.useLux(told, 'drak', DAY, 21).style, 'styl ze semínka a klíče (stejný na všech zařízeních)');
    const kal = used.state.c.kal;
    assert.equal(kal.card, style, 'nasadí se');
    assert.ok(kal.kr.s[style] && kal.kr.r.length, 've sbírce stylů vedle karty za dospělost');
    assert.deepEqual(kal.kr.x, [{ k: 'lux|album50', d: DAY, s: style }]);
    assert.ok(used.state.ka[style], 'v albu stylů');
    assert.deepEqual(used.state.lx['lux|album50'], { d: DAY, n: 1, u: DAY, id: 'kal', s: style });
    assert.equal(Nest.useLux(used.state, 'drak', DAY, 22).ok, false, 'jen jednou');
    assert.ok(!Nest.luxAlbum(used.state).ready && Nest.luxAlbum(used.state).used);
    // Odhalení: neviděná, pak viděná
    assert.deepEqual(Nest.luxUnseen(used.state).map(e => `${e.id}|${e.k}`), ['kal|lux|album50']);
    const seen = Nest.seeLux(used.state, 'kal', 'lux|album50').state;
    assert.deepEqual(Nest.luxUnseen(seen), []);
    // Přednostně styl, který hráč ještě nemá
    const own = Cards.luxStyle('kartyseed', 'lux|album50', [style]);
    assert.notEqual(own, style);
    // Sloučení: nepoužitá + použitá = použitá; dvě zařízení použila kartu u různých tvorů: platí dřívější, karta jen u jednoho
    for (const m of [Nest.merge(st, used.state, DAY, 30), Nest.merge(used.state, st, DAY, 30)]) {
        assert.deepEqual(m.lx['lux|album50'], used.state.lx['lux|album50']);
        assert.equal(m.c.kal.card, style);
    }
    const other = Nest.useLux(Nest.parse({ ...told, me: 'dev2' }), 'drak', Nest.addDays(DAY, 1), 40).state;
    for (const m of [Nest.merge(used.state, other, DAY, 50), Nest.merge(other, used.state, DAY, 50)]) {
        assert.equal(m.lx['lux|album50'].id, 'kal', 'dřívější použití');
        assert.deepEqual(Object.values(m.c).filter(c => c.kr && c.kr.x).map(c => c.sp), ['kalous'], 'luxusní karta jen u jednoho tvora');
        assert.ok(!m.c.drak.kr.s[style] || m.c.drak.kr.r.some(r => r.s === style), 'u druhého tvora zmizela');
        assert.ok(m.c.drak.kr.s[m.c.drak.card], 'druhý tvor nosí styl ze své sbírky');
        assert.equal(Object.keys(m.lx).length, 1);
    }
    // Cizí data se vyčistí; do účtu jde záznam celý
    assert.equal(Nest.parse(base(creatures, { lx: { 'lux|album50': { d: 'vcera' }, jine: { d: DAY } } })).lx, undefined);
    assert.deepEqual(Nest.parse(base(creatures, { lx: { 'lux|album50': { d: DAY, u: DAY, id: 'kal', s: 'les' } } })).lx, { 'lux|album50': { d: DAY } }, 'neluxusní styl neplatí');
    assert.deepEqual(Nest.forAccount(used.state).lx, used.state.lx);
    assert.deepEqual(Nest.parse(JSON.parse(JSON.stringify(used.state))).c.kal.kr.x, kal.kr.x);
});

test('HTML luxusní karty za milník: postup v Albu stylů, tlačítko když čeká, oslava a výběr tvora; odhalení s větou místo šance', () => {
    const Ui = require('../nest-cards-ui.js');
    const album = { les: { day: DAY, id: 'kal', ck: '' } };
    const styles = { les: { name: 'Les' } };
    const pending = Ui.albumHtml(album, styles, { count: 37, need: 50, ready: false, used: false });
    assert.match(pending, /Objeveno <b[^>]*>37<\/b> z 50, pak dostaneš luxusní kartu/);
    assert.match(pending, /data-progress="74"/);
    assert.match(Ui.albumHtml(album, styles, { count: 50, need: 50, ready: true, used: false }), /data-card-album-lux="ready"[\s\S]*Luxusní karta čeká: vyber tvora/);
    assert.doesNotMatch(Ui.albumHtml(album, styles, { count: 60, need: 50, ready: false, used: true }), /data-card-album-lux/);
    const gift = Ui.luxGiftHtml({ need: 50, logo: 'icons/logo.webp' });
    assert.match(gift, /Objeveno 50 stylů karet!/);
    assert.match(gift, /hn-card-back-luxus/);
    const list = Array.from({ length: 8 }, (_, i) => ({ id: `t${i}`, name: `Tvor ${i}`, art: '<img src="a.webp" alt="">' }));
    const first = Ui.luxPickHtml({ list, page: 0 });
    assert.equal((first.match(/data-lux-who=/g) || []).length, Ui.LUX_PER);
    assert.match(first, /data-lux-give disabled/);
    assert.match(first, /Nejdřív vyber tvora/);
    const picked = Ui.luxPickHtml({ list, page: 1, pick: 't7' });
    assert.equal((picked.match(/data-lux-who=/g) || []).length, 2);
    assert.match(picked, /Dát kartu: Tvor 7/);
    assert.match(Ui.luxPickHtml({ list: [] }), /Zatím žádného nemáš/);
    const reveal = Ui.revealHtml({ name: 'Ouško', roll: { k: 'x', d: DAY, s: 'zlato', t: 'luxus' }, styles: { zlato: { name: 'Zlato' } }, chance: 0, logo: 'icons/logo.webp', note: 'Odměna za 50 objevených stylů karet.' });
    assert.match(reveal, /Luxusní karta: Ouško/);
    assert.match(reveal, /Odměna za 50 objevených stylů karet\./);
    assert.doesNotMatch(reveal, /Šance na tuto vzácnost/);
    for (const html of [pending, gift, first, picked, reveal]) {
        assert.doesNotMatch(html, /style="/);
        assert.doesNotMatch(html, /…|\.\.\./);
        assert.doesNotMatch(html, /\(a\)/);
    }
});

// Sbírka karet (oddíl 32, přání hráče 6. 12. 2026): karty z balíčků bez živého tvora
test('Sbírka karet: los stylu ze semínka, klíče a pořadí podle šancí tvora; luxusní karta balíčku luxusní; pojistka se nemění', () => {
    // Stejný los na všech zařízeních, jiná karta v balíčku = jiný los
    const a = Cards.packCardRoll('hrac', 'liga|2026-11', 0, 'sova');
    assert.deepEqual(Cards.packCardRoll('hrac', 'liga|2026-11', 0, 'sova'), a);
    assert.equal(Cards.tierOf(a.s), a.t);
    const rolls = Array.from({ length: 4000 }, (_, i) => Cards.packCardRoll(`h${i}`, 'zlata|n1', i % 5, 'sova'));
    assert.ok(new Set(rolls.map(r => r.s)).size > 20, 'styly z celé tabulky');
    assert.ok(rolls.every(r => Cards.isCardStyle(r.s) && !Cards.isEggStyle(r.s)), 'žádné vaječné styly');
    // Šance jako u běžné karty: sova má asi 55 % Základních
    const basic = rolls.filter(r => r.t === 'zakladni').length / rolls.length;
    assert.ok(basic > 0.5 && basic < 0.6, String(basic));
    // Luxusní karta z balíčku (bal.x) je ve sbírce rovnou luxusní; neluxusní či neznámý styl se ignoruje
    assert.deepEqual(Cards.packCardRoll('hrac', 'liga|2026-11', 1, 'sova', 'zlato'), { s: 'zlato', t: 'luxus' });
    assert.deepEqual(Cards.packCardRoll('hrac', 'liga|2026-11', 1, 'sova', 'les'), Cards.packCardRoll('hrac', 'liga|2026-11', 1, 'sova'));
    // Karty ze sbírky se do pojistky nepočítají (pojistka počítá jen karty tvorů)
    const key = 'liga|2026-11';
    const st = Nest.settle(Nest.parse(base({ kal: adult('kalous') }, { bal: { [key]: { d: ago(2), c: ['sycek', 'pustik', 'dracek', 'vyrecek', 'snezna'], o: ago(1), p: 0 } } })), DAY, 10).state;
    assert.equal(Object.keys(st.sb).length, 5);
    assert.equal(Cards.pityOf(st.c).total, Cards.pityOf(Nest.settle(Nest.parse(base({ kal: adult('kalous') })), DAY, 10).state.c).total);
});

test('Sbírka karet: karta se nakreslí jako dospělý druh z balíčku (texty bez vylíhnutí), styly se počítají do Alba stylů a milníku', () => {
    const key = 'mistr|zeme';
    const st = Nest.settle(Nest.parse(base({}, { bal: { [key]: { d: ago(2), c: ['pustik', 'rousny', 'dracek', 'kulisek', 'tucnak'], o: ago(1), p: 2 } } })), DAY, 10).state;
    const keys = Object.keys(st.sb);
    assert.equal(keys.length, 5);
    for (const k of keys) {
        const d = Nest.sbCardData(st, k);
        assert.equal(d.ck, 'b');
        assert.equal(d.adult, true);
        assert.equal(d.phase, 5);
        assert.equal(d.name, Nest.SPECIES[st.sb[k].sp].short);
        assert.ok(d.ordinal >= 1 && d.ordinal <= 5);
        const t = Card.textsOf(d);
        assert.equal(t.hatchedWord, 'Z balíčku');
        assert.equal(t.note, 'Sběratelská karta z balíčku karet.');
        assert.doesNotMatch(JSON.stringify(t), /Vylíhl|…|\.\.\./);
        // Sova s formou má na kartě svou formu
        if (st.sb[k].c) assert.equal(d.color.id, st.sb[k].c);
    }
    // Póza ze semínka a klíče karty (stejná při každém kreslení)
    assert.deepEqual(Nest.sbCardData(st, keys[0]).pose, Nest.sbCardData(st, keys[0]).pose);
    // Album stylů: styly ze sbírky jsou objevené (ka i cardAlbum), kapsa nese kartu ze sbírky
    const album = Nest.cardAlbum(st);
    for (const e of Object.values(st.sb)) assert.ok(album[e.s] && album[e.s].sb, e.s);
    assert.equal(Nest.luxAlbum(st).count, Cards.albumLuxCount(album));
    // Milník 50 stylů počítá i styly ze sbírky: 49 ve sbírce stylů hráče + nový styl ze sbírky = udělení
    const plain = [...Cards.STYLE_IDS, ...Cards.EGG_STYLE_IDS].filter(id => Cards.tierOf(id) !== 'luxus');
    const fresh = Object.values(st.sb).map(e => e.s).filter(s => Cards.tierOf(s) !== 'luxus');
    const ka = Object.fromEntries(plain.filter(id => !fresh.includes(id)).slice(0, 50 - new Set(fresh).size).map(id => [id, ago(5)]));
    const before = Nest.settle(Nest.parse(base({}, { ka })), DAY, 10).state;
    assert.equal(before.lx, undefined);
    const after = Nest.settle(Nest.parse(base({}, { ka, bal: st.bal })), DAY, 10).state;
    assert.deepEqual(after.lx, { 'lux|album50': { d: DAY } });
    // Kapsa Alba stylů bez tvora ukáže kartu ze sbírky (sb), nikoli rub
    const CardsUi = require('../nest-cards-ui.js');
    const styles = CardsUi.albumStyles(album, Card.CARD_STYLES);
    assert.ok(styles.filter(x => x.sb).length >= 1);
});

// Mudrlant na rubu má barvu sladěnou s rubem (ne barvu z Nastavení): každá vzácnost má obrázek loga, který existuje
test('rub karty: Mudrlant v barvě podle rubu', () => {
    for (const id of Cards.TIER_IDS) {
        const back = Cards.backOf(id);
        assert.match(back.logo, /^icons\/logo(-[a-z]+)?\.webp$/, id);
        assert.ok(fs.existsSync(path.join(__dirname, '..', back.logo)), back.logo);
    }
    assert.equal(Cards.backOf('neobvykla').logo, 'icons/logo-zelena.webp');
    assert.equal(Cards.backOf('zakladni').logo, 'icons/logo.webp');
});

test('odhalení: karta se nikdy neotočí bez nakresleného líce, zápis počká na první snímky otočení', async () => {
    const Reveal = require('../nest-reveal.js');
    const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const make = () => { const flip = { dataset: {} }; return { box: { dataset: {}, isConnected: true, querySelector: () => flip }, flip }; };
    // Líc se nenačetl ani po záři: rub drží (data-hold), další klepnutí nic neotočí, po dokreslení se otočí sám
    const { box, flip } = make();
    let done = null;
    let flips = 0;
    const fx = Reveal.run(box, { tier: 'zakladni', calm: true, ready: new Promise(resolve => { done = resolve; }), onFlip: () => { flips++; } });
    fx.tap();
    fx.tap();
    assert.equal(fx.phase(), 'charge');
    assert.equal(box.dataset.hold, '1', 'klepnutí při záři bez líce rub podrží');
    assert.equal(flip.dataset.flipped, undefined);
    done();
    await wait(0);
    assert.equal(fx.phase(), 'flip');
    assert.equal(box.dataset.hold, undefined);
    assert.equal(flips, 0, 'zápis až po prvních snímcích');
    await wait(Reveal.AFTER_FLIP + 40);
    assert.equal(flips, 1);
    fx.stop();
    // Hotový líc: klepnutí při záři otočí hned
    const b = make();
    const fast = Reveal.run(b.box, { tier: 'zakladni', calm: true });
    await wait(0);
    fast.tap();
    fast.tap();
    assert.equal(fast.phase(), 'flip');
    fast.stop();
});

test('líc nakreslený předem: šířka podle displeje, nejvýš jak ji kreslí karta', () => {
    const { widthFor } = require('../nest-odhaleni-predem.js');
    assert.equal(widthFor(1), 540);
    assert.ok(widthFor(3) > 750 && widthFor(3) < 850);
    assert.equal(widthFor(5), 1080);
});
