// Hnízdo oddíly 34b a 53 (docs/sovicka/34b-mudrlant.md, 53-karta-v-dospelosti.md): skládačka Od Mudrlanta z obrázků. Změna druhu či
// vejce nenechá neplatnou barvu ani pózu, každé vejce, druh, barva, styl karty, fáze a balíček karet je ve výběru právě jednou, výběr se
// propíše do obsahu dárku (Nest.mudrlantBuild), první volba je Náhodná (Podle vejce, Bez karty) a HTML je bez inline stylů a tří teček.
// Klikání v okně zkouší tests/e2e-nest-mudrlant.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Vyber = require('../nest-mudrlant-vyber-ui.js');
const Mrizka = require('../nest-mrizka-ui.js');
const BalickyUi = require('../nest-balicky-ui.js');

const DAY = '2026-12-23';
const REAL = Nest.REAL_IDS[0];
const form = (extra = {}) => ({ kind: 'egg', re: REAL, nt: 'hrac', nat: Nest.mudrlantPaint(REAL, () => 0.3), s: 'ovalne-kropenate', ec: 'kremova', esp: '', sp: '', col: 'puvodni', ac: '', dk: '', phase: 2, name: '', card: '', pose: '', pt: 'liga', ...extra });
const esc = (v) => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const KartaUi = { thumb: (spec, cls, o) => (o.open === false ? `<span data-karta="${spec.card.sp}|${spec.card.s}|${spec.card.c || ''}" data-mark="${spec.mark}"></span>` : `<button data-kn-open="${esc(spec.key)}" data-mark="${spec.mark}"></button>`) };
const make = (ctx = {}) => Vyber.create({
    BalickyUi, Card: null, eggImg: (e) => `<img src="${e.s}~${e.c}">`, esc, img: (src) => `<img src="${src}">`, INPUT: 'pole', KartaUi, Nest, thumb: (c, cls) => `<img src="${c.hatched ? `${c.sp}~${c.col || ''}~${Nest.phaseOf(c)}` : `vejce~${(c.eg || {}).s}`}" class="${cls}">`, today: () => DAY, ...ctx
});
const apply = (f, kind, what, id, rnd = () => 0.5) => Vyber.apply(Nest, f, kind, what, id, rnd);
const opts = (html) => [...html.matchAll(/data-mudr-opt="([^"]*)"/g)].map(m => m[1]);
const pressed = (html) => [...html.matchAll(/<button[^>]*data-mudr-opt="([^"]*)"[^>]*>/g)].filter(m => /aria-pressed="true"/.test(m[0])).map(m => m[1]);
const sorted = (list) => [...list].sort();

test('výběr vejce: skutečné, super, sváteční i nabarvené, nátěr drží zvlášť', () => {
    let f = apply(form(), 'egg', 'egg', 'real:plamenak');
    assert.equal(f.re, 'plamenak');
    assert.ok(f.nat.s && f.nat.ec, 'nový druh má hned vylosovaný nátěr');
    assert.deepEqual([f.s, f.ec], ['ovalne-kropenate', 'kremova'], 'nabarvené vejce si pamatuje tvar a barvu');
    const vyber = make();
    const wait = vyber.buildAs(f, 'egg');
    assert.deepEqual([wait.kind, wait.payload.c.re.s, wait.payload.c.re.v], ['egg', 'plamenak', 0], 'nátěr vybere hráč');
    assert.equal(vyber.buildAs(apply(f, 'egg', 'nt', 'prirodni'), 'egg').payload.c.re.v, 1);
    const one = apply(f, 'egg', 'nt', 'nater', () => 0.1);
    let n = 0;
    const two = apply(one, 'egg', 'nt', 'nater', () => (n++ ? 0.3 : 0.1));
    assert.notDeepEqual(one.nat, two.nat, 'další klepnutí na Náhodný nátěr vylosuje jiný');
    const painted = vyber.buildAs(two, 'egg').payload.c;
    assert.deepEqual([painted.eg.s, painted.eg.c], [two.nat.s, two.nat.ec], 'pošle se právě ten, co je na dlaždici');
    f = apply(f, 'egg', 'egg', 'perite');
    assert.deepEqual([f.re, f.s], ['', 'perite']);
    assert.equal(vyber.buildAs(f, 'egg').payload.c.sp, Nest.EGG_SHAPES.perite.sp);
    assert.equal(vyber.buildAs(apply(apply(f, 'egg', 'egg', 'ovalne-pruhovane'), 'egg', 'ec', 'modra'), 'egg').payload.c.eg.c, 'modra');
    assert.deepEqual([Vyber.eggTabOf(Nest, form()), Vyber.eggTabOf(Nest, form({ re: '' })), Vyber.eggTabOf(Nest, form({ re: '', s: 'perite' }))], ['real', 'paint', 'super']);
    for (const s of Mrizka.seasonGroups(Nest).flatMap(g => g.items)) assert.equal(Vyber.eggTabOf(Nest, form({ re: '', s: s.id })), 'season');
});

test('změna druhu či vejce nenechá barvu, kterou nový tvor nemá, karta zůstane', () => {
    const only = (a, b) => Nest.colorsFor(a).find(c => !Nest.colorsFor(b).includes(c));
    // Vejce: barva v dospělosti podle druhu, který se z něj vylíhne
    let f = apply(apply(apply(form({ re: '' }), 'egg', 'sp', 'kalous'), 'egg', 'ac', 'mesicni'), 'egg', 'dk', 'zlato');
    assert.deepEqual([f.esp, f.sp, f.ac, f.dk], ['kalous', '', 'mesicni', 'zlato'], 'druh nabarveného vejce je zvlášť od druhu tvora');
    const phoenix = only('fenix', 'kalous');
    f = apply(apply(f, 'egg', 'sp', 'fenix'), 'egg', 'ac', phoenix);
    assert.equal(f.ac, phoenix);
    f = apply(f, 'egg', 'sp', 'kalous');
    assert.deepEqual([f.ac, f.dk], ['', 'zlato']);
    f = apply(apply(f, 'egg', 'ac', 'mesicni'), 'egg', 'sp', '');
    assert.equal(f.ac, '', 'neznámý druh barvu předem mít nemůže');
    f = apply(f, 'egg', 'egg', 'perite');
    assert.equal(apply(apply(f, 'egg', 'ac', phoenix), 'egg', 'egg', `real:${REAL}`).ac, Nest.colorsFor(REAL).includes(phoenix) ? phoenix : '');
    // Mladý má barvu v dospělosti, dospělý a karta barvu hned; póza křídla jen u druhu s křídly
    assert.equal(apply(apply(form({ sp: 'fenix' }), 'tvor', 'col', phoenix), 'tvor', 'sp', 'kalous').col, 'puvodni');
    assert.equal(apply(apply(form({ sp: 'fenix' }), 'mlady', 'ac', phoenix), 'mlady', 'sp', 'kalous').ac, '');
    const noWings = Nest.READY_IDS.find(sp => !Nest.wingArt(sp, 5));
    const wings = Nest.READY_IDS.find(sp => Nest.wingArt(sp, 5));
    f = apply(form({ sp: wings, card: 'zlato' }), 'tvor', 'pose', 'k');
    assert.equal(f.pose, 'k');
    if (noWings) assert.equal(apply(f, 'tvor', 'sp', noWings).pose, '');
    assert.equal(apply(f, 'tvor', 'card', '').pose, '', 'bez karty není póza');
    assert.equal(apply(form(), 'mlady', 'phase', '4').phase, 4);
    assert.equal(apply(form(), 'mlady', 'phase', '9').phase, 4);
    // Každý druh, který jde naklikat, projde skládačkou obsahu, i když po předchozím zbyla cizí barva a póza
    const vyber = make();
    for (const sp of Nest.READY_IDS) for (const kind of ['tvor', 'mlady', 'karta']) assert.ok(vyber.buildAs(apply(form({ col: phoenix, ac: phoenix, card: 'zlato', pose: 'k', dk: 'list' }), kind, 'sp', sp), kind), `${kind} ${sp}`);
});

test('výběry ukazují všechno právě jednou, vybrané je označené a první je Náhodná', () => {
    const vyber = make();
    const pick = (f, kind, what) => vyber.pickHtml(f, kind, what);
    const tab = (id) => ({ target: { closest: (sel) => (sel === '[data-mudr-egg-tab]' ? { dataset: { mudrEggTab: id } } : null) } });
    vyber.opened();
    assert.deepEqual(sorted(opts(pick(form(), 'egg', 'egg'))), sorted(Nest.REAL_IDS.map(sp => `real:${sp}`)), 'skutečná vejce všech druhů');
    assert.deepEqual(pressed(pick(form(), 'egg', 'egg')), [`real:${REAL}`]);
    const seen = [];
    for (const id of ['super', 'season', 'paint']) { assert.equal(vyber.click(tab(id)), 'draw'); seen.push(...opts(pick(form(), 'egg', 'egg'))); }
    assert.equal(new Set(seen).size, seen.length, 'nic dvakrát');
    assert.deepEqual(sorted(seen), sorted(Object.keys(Nest.EGG_SHAPES).filter(s => Mrizka.superGroups(Nest).concat(Mrizka.seasonGroups(Nest), Mrizka.paintGroups(Nest)).some(g => g.items.some(i => i.id === s)))));
    vyber.opened();
    assert.deepEqual(pressed(pick(form({ re: '', s: 'perite' }), 'egg', 'egg')), ['perite'], 'otevře se záložka vybraného vejce');
    // Druhy: u vejce první Podle vejce, u tvora jen druhy
    assert.equal(opts(pick(form({ re: '' }), 'egg', 'sp'))[0], '');
    // Božské Mudrlant nedaruje (180)
    assert.deepEqual(sorted(opts(pick(form(), 'tvor', 'sp'))), sorted(Nest.READY_IDS.filter(sp => !Nest.isDivineSp(sp))));
    // Barvy: v dospělosti Náhodná a barvy druhu, dospělý jen barvy druhu
    for (const sp of ['kalous', 'fenix', 'plamenak']) {
        assert.deepEqual(sorted(opts(pick(form({ re: '', esp: sp }), 'egg', 'ac'))), sorted(['', ...Nest.colorsFor(sp)]), sp);
        assert.deepEqual(sorted(opts(pick(form({ sp }), 'tvor', 'col'))), sorted(Nest.colorsFor(sp)), sp);
    }
    // Karty: všechny styly po vzácnostech, v barvě dospělého
    const styles = Nest.Cards.TIERS.flatMap(tier => Nest.Cards.stylesIn(tier.id));
    const dk = pick(form({ re: '', esp: 'kalous', ac: 'mesicni', dk: 'zlato' }), 'egg', 'dk');
    assert.deepEqual(opts(dk), ['', ...styles]);
    assert.equal((dk.match(/data-karta="kalous\|[a-z0-9-]+\|mesicni" data-mark=""/g) || []).length, styles.length, 'karta v barvě, kterou bude mít');
    assert.match(dk, /data-mudr-now[^]*data-kn-open="[^"]*" data-mark="nahled"/, 'vybraná karta velká s klepnutím ke zvětšení');
    assert.match(pick(form({ re: '' }), 'egg', 'dk'), /data-mudr-guess/, 'u neznámého druhu věta, že druh určí líhnutí');
    assert.doesNotMatch(pick(form(), 'egg', 'dk'), /data-mudr-guess/);
    assert.deepEqual(opts(pick(form(), 'karta', 'card')), styles, 'karta sama styl mít musí');
    assert.equal(opts(pick(form(), 'tvor', 'card'))[0], '');
    assert.deepEqual(opts(pick(form({ sp: 'fenix' }), 'karta', 'pose')), Vyber.POSES.map(([id]) => id).filter(id => id !== 'k' || Nest.wingArt('fenix', 5)));
    assert.deepEqual(opts(pick(form(), 'mlady', 'phase')), ['1', '2', '3', '4']);
    assert.deepEqual(sorted(opts(pick(form(), 'pack', 'pt'))), sorted(Nest.PACK_TYPES), 'všech 12 balíčků karet');
    assert.match(pick(form({ pt: 'cistyk' }), 'pack', 'odds'), /data-pack-odds="cistyk"[^]*jen běžní tvorové/);
});

test('dlaždice skládačky: co je hned a co až v dospělosti, vypnuté dlaždice říkají proč', () => {
    const vyber = make();
    const slots = (html) => Object.fromEntries([...html.matchAll(/data-mudr-slot="(\w+)" data-mudr-value="([^"]*)" (disabled )?/g)].map(m => [m[1], m[3] ? null : m[2]]));
    const real = vyber.composerHtml(form(), 'egg');
    assert.deepEqual(slots(real), { egg: `real:${REAL}`, sp: null, ac: '', dk: '', dp: '' });
    assert.match(real, /data-mudr-group="hned"[^]*data-mudr-group="pozdeji"[^]*Až tvor dospěje/);
    assert.match(real, /data-mudr-paint="hrac"[^]*data-mudr-paint="prirodni"[^]*data-mudr-paint="nater"/);
    const plain = vyber.composerHtml(form({ re: '' }), 'egg');
    assert.deepEqual(slots(plain), { egg: 'ovalne-kropenate', sp: '', ac: null, dk: '', dp: '' }, 'bez druhu barva vybrat nejde, karta a póza ano');
    assert.match(plain, /nejdřív vyber druh/);
    assert.doesNotMatch(plain, /data-mudr-paint/);
    assert.deepEqual(slots(vyber.composerHtml(form({ re: '', s: 'perite' }), 'egg')), { egg: 'perite', sp: null, ac: '', dk: '', dp: '' });
    assert.deepEqual(slots(vyber.composerHtml(form({ sp: 'fenix' }), 'mlady')), { sp: 'fenix', phase: '2', card: '', ac: '', dk: '', dp: '' });
    const adult = vyber.composerHtml(form({ sp: 'fenix' }), 'tvor');
    assert.deepEqual(slots(adult), { sp: 'fenix', col: 'puvodni', card: '', pose: null });
    assert.doesNotMatch(adult, /pozdeji/, 'dospělý už barvu a kartu má');
    assert.deepEqual(slots(vyber.composerHtml(form({ sp: 'fenix', card: 'zlato', pose: 'm' }), 'karta')), { sp: 'fenix', col: 'puvodni', card: 'zlato', pose: 'm' });
    const all = ['egg', 'tvor', 'mlady', 'karta'].flatMap(kind => [form(), form({ re: '', esp: 'kalous', sp: 'fenix', ac: 'mesicni', dk: 'zlato', card: 'zlato', pose: 'm' })].map(f => vyber.composerHtml(f, kind)));
    const picks = [['egg', 'egg'], ['egg', 'sp'], ['egg', 'ac'], ['egg', 'dk'], ['egg', 'dp'], ['mlady', 'dp'], ['mlady', 'card'], ['mlady', 'phase'], ['karta', 'pose'], ['pack', 'pt'], ['pack', 'odds']].map(([kind, what]) => vyber.pickHtml(form(), kind, what));
    for (const html of [...all, ...picks]) {
        assert.doesNotMatch(html, /\sstyle="/, 'bez inline stylů (CSP)');
        assert.doesNotMatch(html, /…|\.\.\./, 'bez tří teček');
        assert.doesNotMatch(html, /undefined|\bnull\b|NaN/);
    }
    for (const what of Object.keys(Vyber.TITLES)) for (const kind of ['egg', 'tvor', 'mlady', 'karta', 'pack']) assert.ok(vyber.title(kind, what));
});

// Póza karty v dospělosti (schéma 120, oddíl 143): skládá se z očí, křídel (jednorožec noha) a tří přepínačů, nebo je náhodná
test('póza karty v dospělosti: části, náhled na kartě, druhy bez křídel a text', () => {
    const vyber = make();
    const set = (dp, ...ids) => ids.reduce((o, id) => Vyber.poseSet(o, id), dp);
    assert.deepEqual(set(null, 'o:'), {}, 'otevřené oči z náhodné udělají obyčejnou pózu');
    assert.deepEqual(set(null, 'k:1', 'o:m', 'f'), { a: 'k', e: 'm', f: 1 });
    assert.deepEqual(set({ a: 'k', e: 'm', f: 1 }, 'o:s'), { a: 's', f: 1 }, 'šťastné oči křídla složí');
    assert.deepEqual(set({ a: 's', f: 1 }, 'k:1'), { a: 'k', f: 1 }, 'a roztažená křídla šťastné oči zruší');
    assert.deepEqual(set({ a: 'v' }, 'k:0'), { a: 'v' }, 'složená křídla oči nechají');
    assert.deepEqual(set({ a: 'v' }, 'o:z'), { e: 'z' });
    assert.deepEqual(set({ e: 'z', t: 1 }, 'z', 't', 'o:'), { z: 1 });
    assert.equal(set({ e: 'z' }, ''), null);
    // Všechno, co jde naklikat, je platná póza karty (server i aplikace ji vezmou beze změny)
    const steps = ['o:', 'o:m', 'o:z', 'o:s', 'o:v', 'k:0', 'k:1', 'f', 'z', 't'];
    for (const a of steps) for (const b of steps) for (const c of steps) { const dp = set(null, a, b, c); assert.deepEqual(Nest.Cards.cleanPose(dp), dp, `${a} ${b} ${c}`); }
    const words = (dp, sp = 'kalous') => Vyber.poseWords(Nest, dp, sp);
    assert.deepEqual([words(null), words({}), words({ e: 'm', a: 'k', f: 1 }), words({ a: 'v', z: 1, t: 1 }), words({ a: 'k' }, 'jednorozec')],
        ['Náhodná', 'Obyčejná', 'Mrknutí, roztažená křídla, zrcadlově', 'Velké oči, větší, náklon', 'Zvednutá noha']);
    // Výběr: nic není zaškrtnuté, dokud je náhodná; pak jsou vidět zvolené části a karta v pravé podobě
    const checked = (html) => [...html.matchAll(/data-mudr-poza="([^"]*)" aria-checked="true"/g)].map(m => m[1]);
    assert.deepEqual(checked(vyber.pickHtml(form(), 'egg', 'dp')), ['']);
    const f = apply(apply(form({ re: '', esp: 'kalous', dk: 'zlato' }), 'egg', 'dp', 'k:1'), 'egg', 'dp', 'o:m');
    const html = vyber.pickHtml(f, 'egg', 'dp');
    assert.deepEqual(checked(html), ['o:m', 'k:1']);
    assert.match(html, /data-mudr-poza-now[^>]*>Mrknutí, roztažená křídla</);
    assert.match(vyber.composerHtml(f, 'egg'), /data-mudr-slot="dp" data-mudr-value="a:k,e:m"/);
    // Druh bez křídel je nenabízí a po změně druhu z formuláře zmizí jen ona; jednorožec má místo nich nohu
    assert.equal(Nest.wingArt('krtnik', 5), '');
    const mole = apply({ ...f }, 'egg', 'sp', 'krtnik');
    assert.deepEqual(mole.dp, { e: 'm' });
    assert.doesNotMatch(vyber.pickHtml(mole, 'egg', 'dp'), /data-mudr-poza="k:|křídl/i);
    const uni = vyber.pickHtml(form({ sp: 'jednorozec' }), 'mlady', 'dp');
    assert.match(uni, /Přední noha/);
    assert.doesNotMatch(uni, /křídl/i);
    // Neznámý druh: křídla jdou, věta řekne, že je roztáhne jen tvor, který je má
    assert.match(vyber.pickHtml(form({ re: '' }), 'egg', 'dp'), /Druh určí až líhnutí[^]*jen tvor, který je má/);
    // Mladý s kartou hned i s pózou si ji bez výběru nechá
    assert.match(vyber.composerHtml(form({ sp: 'kalous', card: 'les', pose: 'm' }), 'mlady'), /aria-label="Póza karty: Stejná jako na kartě hned"/);
});

test('úprava vystavené nabídky: obsah se do dlaždic vrátí stejný', () => {
    const vyber = make();
    for (const f of [form({ nt: 'nater', dk: 'zlato', dp: { e: 'z', t: 1 } }), form({ nt: 'prirodni', dp: {} }), form(), form({ re: '', esp: 'kalous', ac: 'mesicni', dk: 'list' }), form({ re: '', s: 'perite' })]) {
        const built = vyber.buildAs(f, 'egg');
        const back = Vyber.fromOffer(form({ re: 'kos', nt: 'prirodni', ac: 'mesicni', dk: 'mapa', dp: { a: 'v' } }), Nest.mudrlantForm('egg', built.payload).form);
        assert.deepEqual(vyber.buildAs(back, 'egg'), built);
    }
    const adult = vyber.buildAs(form({ sp: 'fenix', name: 'Plamínek', card: 'zlato', pose: 'm' }), 'tvor');
    assert.deepEqual(vyber.buildAs(Vyber.fromOffer(form(), Nest.mudrlantForm('tvor', adult.payload).form), 'tvor'), adult);
});
