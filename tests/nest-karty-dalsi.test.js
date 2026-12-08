// Hnízdo, oddíl 24 (docs/SOVICKA.md): rozšíření 7. 12. 2026 o 11 stylů kreslených kódem (nest-card-dalsi.js), Neobvyklá a Vzácná
// mají po 10 stylech. Nové styly jsou na konci tabulky (čísla 104–114), staré karty si styl nechají (los se ukládá při losování).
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
const OLD = { neobvykla: ['cokolada', 'pas', 'mapa', 'linoryt', 'vysivka'], vzacna: ['kronika', 'akvarel', 'akvarium', 'mraz'] };
const NEW = { neobvykla: ['intarzie', 'terakota', 'sgrafito', 'med', 'svetr'], vzacna: ['krajka', 'filigran', 'lak', 'tapiserie', 'hedvabi', 'malachit'] };
const NEW_IDS = [...NEW.neobvykla, ...NEW.vzacna];
const NAMES = {
    intarzie: 'Intarzie', terakota: 'Terakota', sgrafito: 'Sgrafito', med: 'Tepaná měď', svetr: 'Pletený svetr',
    krajka: 'Paličkovaná krajka', filigran: 'Filigrán', lak: 'Lakovaná skříňka', tapiserie: 'Tapiserie', hedvabi: 'Hedvábný šátek', malachit: 'Malachit'
};

// Registr kreslení jako v prohlížeči: styly se zapíšou do MudrlantNestCard přes self (Path2D jen jako atrapa)
const load = () => {
    class P { rect() {} arc() {} moveTo() {} lineTo() {} closePath() {} ellipse() {} bezierCurveTo() {} quadraticCurveTo() {} roundRect() {} }
    global.self = { MudrlantNestCard: Card, MudrlantNestCards: Cards, Path2D: P };
    for (const file of ['../nest-card-styles.js', '../nest-card-mega.js', '../nest-card-more.js', '../nest-card-luxus.js', '../nest-card-dalsi.js']) { delete require.cache[require.resolve(file)]; require(file); }
    delete global.self;
};
// Atrapa plátna: každá metoda projde, fillText se zapíše
const stubCtx = () => {
    const texts = [];
    const calls = {};
    const target = { letterSpacing: '0px' };
    const ctx = new Proxy(target, {
        get: (t, k) => {
            if (k in t) return t[k];
            if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
            if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient') return () => ({ addColorStop() {} });
            if (k === 'fillText') return (s) => { texts.push(String(s)); };
            return () => { calls[k] = (calls[k] || 0) + 1; };
        },
        set: (t, k, v) => { t[k] = v; return true; }
    });
    return { ctx, texts, calls };
};
const creature = (extra = {}) => ({ eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'sycek', got: ago(90), hatched: ago(83), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(13), end: '', endDay: '', endCare: '', pe: -1, peAt: 0, sb: { m: 4, o: 4, h: 4, p: 4 }, ...extra });
const base = (c, extra = {}) => ({ v: Nest.VERSION, seed: 'dalsiseed', start: ago(100), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 1000 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra });

test('Neobvyklá a Vzácná mají po 10 stylech: staré styly zůstanou na svých místech, nové jsou na konci (čísla 104–114)', () => {
    for (const tier of ['neobvykla', 'vzacna']) {
        assert.deepEqual(Cards.stylesIn(tier), [...OLD[tier], ...NEW[tier]], tier);
        for (const id of NEW[tier]) assert.equal(Cards.tierOf(id), tier, id);
    }
    assert.deepEqual(NEW_IDS.map(id => Cards.STYLE_NO[id]), Array.from({ length: 11 }, (_, k) => 104 + k));
    assert.deepEqual(Cards.STYLE_IDS.slice(-11), NEW_IDS, 'nové styly na konci seznamu stylů');
    for (const id of NEW_IDS) {
        assert.match(id, /^[a-z]{2,12}$/);
        assert.ok(Cards.isCardStyle(id) && !Cards.isEggStyle(id), id);
        assert.ok(!Object.keys(Cards.EGG_STYLE_TIER).includes(id), `${id}: nekoliduje s vaječným stylem`);
    }
    // Ostatní vzácnosti beze změny
    const want = { zakladni: 10, obycejna: 10, epicka: 8, legendarni: 8, extremni: 8, neuveritelna: 7, mega: 5, luxus: 10 };
    for (const [t, n] of Object.entries(want)) assert.equal(Cards.stylesIn(t).length, n, t);
    // Šance vzácností se nemění, jen výběr stylu uvnitř vzácnosti; v albu je dosažitelných 102 (bez Luxusních)
    assert.deepEqual(Cards.CLASSES.sova.chances, [54.98, 25, 12, 5, 2.3, 0.6, 0.075, 0.02, 0.015, 0.01]);
    assert.equal(Cards.ALBUM_REACHABLE, 102);
});

test('nové styly v registru kreslení: jména, vzácnost a číslo z tabulky, písma s licencí, bez živé vrstvy a bez obrázků', () => {
    load();
    const Licence = require('../licence.js');
    const families = new Set(Licence.FONTS.map(f => f.family));
    assert.deepEqual(Card.DALSI_STYLES, NEW_IDS);
    for (const id of NEW_IDS) {
        const s = Card.CARD_STYLES[id];
        assert.ok(s, id);
        assert.equal(s.name, NAMES[id]);
        assert.equal(s.rarity, Cards.tierOf(id));
        assert.equal(s.no, Cards.STYLE_NO[id]);
        assert.ok(!s.live, `${id}: Neobvyklá a Vzácná nejsou animované`);
        assert.ok(!s.assets || !Object.keys(s.assets).length, `${id}: jen kód`);
        assert.ok(s.fonts.length >= 2, id);
        for (const key of s.fonts) { assert.ok(Card.FONTS[key], `${id}: ${key}`); assert.ok(families.has(Card.FONTS[key].family), `licence ${key}`); }
    }
    // Každý nový styl má jiné písmo jména nebo jinou dvojici písem, ať se od sebe na první pohled liší
    const pairs = NEW_IDS.map(id => Card.CARD_STYLES[id].fonts.slice(0, 2).join('+'));
    assert.equal(new Set(pairs).size, pairs.length, pairs.join(', '));
    const src = fs.readFileSync(path.join(ROOT, 'nest-card-dalsi.js'), 'utf8');
    assert.doesNotMatch(src, /https?:\/\/|…|\.\.\.'|icons\/|ctx\.filter|style="/);
});

test('každý nový styl se nakreslí bez chyby (atrapa plátna) se jménem tvora a štítkem vzácnosti, sova i super tvor v barvě, i bez obrázku tvora', () => {
    load();
    const s = Nest.parse(base({ a: creature(), b: creature({ sp: 'dracek', col: 'rubinova', name: 'Uhlík', zn: 'uplnek' }) }));
    for (const who of ['a', 'b']) {
        const d = Nest.cardData(s, who, DAY);
        for (const id of NEW_IDS) {
            const { ctx, texts, calls } = stubCtx();
            assert.doesNotThrow(() => Card.CARD_STYLES[id].draw(ctx, d, { body: {} }, false), id);
            assert.ok(texts.includes(Cards.TIERS[Cards.tierIndex(Cards.tierOf(id))].name.toUpperCase()), `${id}: štítek vzácnosti (${texts.slice(0, 4)})`);
            assert.ok(texts.some(t => t.toLowerCase().includes(d.name.toLowerCase())), `${id}: jméno ${d.name}`);
            assert.ok((calls.fill || 0) > 20, `${id}: kreslí se kódem (${calls.fill})`);
            // Bez obrázku tvora (načítá se) se kreslí dál
            assert.doesNotThrow(() => Card.CARD_STYLES[id].draw(stubCtx().ctx, d, {}, false), `${id} bez obrázku`);
        }
    }
});

test('staré karty si styl nechají: los, sbírka stylů, karty vajec i Sbírka karet se po rozšíření tabulky nepřelosují', () => {
    const kr = { r: [{ k: 'g', d: ago(10), s: 'vysivka', t: 'neobvykla' }, { k: 'm', d: ago(4), s: 'mraz', t: 'vzacna' }], s: { vysivka: ago(10), mraz: ago(4), list: ago(10) }, v: 2 };
    const ke = { e: { d: ago(30), s: 'akvarium', t: 'vzacna', v: 1 }, f1: { d: ago(20), s: 'linoryt', t: 'neobvykla', v: 1 } };
    const sb = { 'mistr|zeme#0': { sp: 'pustik', s: 'kronika', d: ago(3) }, 'mistr|zeme#1': { sp: 'sycek', s: 'pas', d: ago(3) } };
    const bal = { 'mistr|zeme': { d: ago(5), c: ['pustik', 'sycek', 'kalous', 'palena', 'rousny'], o: ago(3), p: 0 } };
    const raw = base({ a: creature({ card: 'mraz', kr, ke }) }, { sb, bal });
    const settled = Nest.settle(Nest.parse(JSON.parse(JSON.stringify(raw))), DAY, 10).state;
    assert.equal(settled.c.a.card, 'mraz');
    assert.deepEqual(settled.c.a.kr.r.map(r => [r.k, r.s, r.t]), [['g', 'vysivka', 'neobvykla'], ['m', 'mraz', 'vzacna']]);
    for (const id of ['vysivka', 'mraz', 'list']) assert.ok(settled.c.a.kr.s[id], id);
    assert.deepEqual(Object.keys(settled.c.a.kr.s).filter(id => NEW_IDS.includes(id)), []);
    assert.equal(settled.c.a.ke.e.s, 'akvarium');
    assert.equal(settled.c.a.ke.f1.s, 'linoryt');
    assert.equal(settled.sb['mistr|zeme#0'].s, 'kronika');
    assert.equal(settled.sb['mistr|zeme#1'].s, 'pas');
    // Chybějící karty otevřeného balíčku se doplní, uložené se nepřepíšou
    assert.deepEqual(Object.keys(settled.sb).filter(k => k.startsWith('mistr|zeme#')).sort(), ['mistr|zeme#0', 'mistr|zeme#1', 'mistr|zeme#2', 'mistr|zeme#3', 'mistr|zeme#4']);
    // Sloučení se zařízením se starou verzí nic nepřelosuje
    const merged = Nest.merge(settled, Nest.parse(JSON.parse(JSON.stringify(raw))));
    assert.equal(merged.c.a.card, 'mraz');
    assert.equal(merged.sb['mistr|zeme#0'].s, 'kronika');
});

test('nový soubor se načte po stylech, na kterých staví, a je v sw.js, index.html, pages.yml i tailwind.config.js', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const at = (f) => html.indexOf(`<script src="${f}" defer></script>`);
    assert.ok(at('nest-card-dalsi.js') > at('nest-card-more.js') && at('nest-card-more.js') > 0, 'po nest-card-more.js (MORE_KIT)');
    assert.ok(at('nest-card-dalsi.js') > at('nest-card.js') && at('nest-card.js') > 0);
    assert.ok(at('nest-card-dalsi.js') < at('nest-cards-ui.js'), 'před ovladačem karet');
    assert.match(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), /'nest-card-dalsi\.js'/);
    assert.match(fs.readFileSync(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8'), / nest-card-dalsi\.js /);
    assert.match(fs.readFileSync(path.join(ROOT, 'tailwind.config.js'), 'utf8'), /'\.\/nest-card-dalsi\.js'/);
    // Bez nest-card-more.js (MORE_KIT) se nic nezapíše a nespadne
    global.self = { MudrlantNestCard: { ...Card, MORE_KIT: undefined, addStyles: () => assert.fail('bez kostry se nic nezapíše') }, MudrlantNestCards: Cards };
    delete require.cache[require.resolve('../nest-card-dalsi.js')];
    assert.doesNotThrow(() => require('../nest-card-dalsi.js'));
    delete global.self;
});
