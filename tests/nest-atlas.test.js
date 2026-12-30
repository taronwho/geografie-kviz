// Hnízdo, Atlas vajec (docs/sovicka/94-atlas-vajec.md): sbírka všech vajec hry po vzácnosti (Nest.eggAtlas, nest-atlas-ui.js).
// Objevení se počítá ze stavu bez nového ukládání: přírodní vejce vylíhnutím druhu, super vzácné i tím, že ho hráč má nebo měl.
// Neobjevené vejce ani vejce, ze kterého se ještě nikdo nevylíhl, neprozradí druh jménem.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Ui = require('../nest-atlas-ui.js');
const Lihnuti = require('../nest-lihnuti-ui.js');
const Binder = require('../nest-binder.js');

const DAY = '2026-12-22';
const ago = (n) => Nest.addDays(DAY, -n);
const base = { eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: '', got: ago(40), hatched: '', grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', at: 1, end: '', endDay: '', endCare: '', pe: -1, peAt: 0 };
const hatched = (sp, extra = {}) => ({ ...base, sp, hatched: ago(30), w: 'forest', gn: 90, adult: ago(10), ...extra });
const superEgg = (s, extra = {}) => ({ ...base, eg: { s, c: 'kremova' }, sp: Nest.EGG_SHAPES[s].sp, ...extra });
const player = (c = {}, extra = {}) => Nest.parse({
    v: Nest.VERSION, seed: 'atlas', start: ago(100), offer: { n: 0, next: '' }, c, x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'datlas', play: { d: '', n: 0 }, ...extra
});
// Bez starších vajec bezobratlých (old, tests/nest-bezobratli.test.js): atlas je ukáže jen tomu, kdo je má
const SUPER = Object.keys(Nest.EGG_SHAPES).filter(s => Nest.EGG_SHAPES[s].tier === 'super' && !Nest.EGG_SHAPES[s].old && !Nest.EGG_SHAPES[s].divine);
const DIVINE = Nest.DIVINE_IDS; // vlastní oddíl atlasu (180)
const part = (state, id) => Nest.eggAtlas(state).parts.find(p => p.id === id);
const one = (state, id) => Nest.eggAtlas(state).parts.flatMap(p => p.list).find(x => x.id === id);
const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const BinderUi = Binder.titleHtml ? Binder : Binder.create({ BTN: '', BTN_SOFT: '' });
const ui = Ui.create({ Binder: BinderUi, boxOf: Lihnuti.boxOf, bozske: require('../nest-bozske-ui.js').create({ Nest, esc }), calm: () => true, deps: {}, dialog() {}, esc, img: (src) => `<img src="${esc(src)}" alt="">`, load: () => ({}), Nest, openAlbum() {}, step() {}, tint() {} });
// Celý atlas jako HTML: všechny listy a všechna velká vejce
const render = (state, per = 6) => {
    const atlas = Nest.eggAtlas(state);
    const all = atlas.parts.flatMap(p => p.list);
    const list = Ui.sheets(atlas, per);
    const lay = { per };
    return { atlas, all, list, pages: list.map((_, i) => ui.sheetHtml(atlas, all, list, i, lay)), title: ui.sheetHtml(atlas, all, list, -1, lay), eggs: all.map((x, i) => ui.detailHtml(x, i)) };
};
// Text a popisky pro čtečku, bez adres obrázků (druh smí být jen v cestě obrázku)
const words = (html) => html.replace(/ (?:src|data-cut)="[^"]*"/g, '').toLowerCase();
const hasWord = (text, w) => new RegExp(`(?<![\\p{L}])${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(text);

test('atlas má čtyři oddíly podle dat: všechna přírodní vejce a všechna super vzácná, i sváteční a legendární', () => {
    const atlas = Nest.eggAtlas(player());
    assert.deepEqual(atlas.parts.map(p => p.id), ['bezne', 'vzacne', 'super', 'bozske']);
    assert.deepEqual(Object.keys(Ui.PARTS), ['bezne', 'vzacne', 'super', 'bozske']);
    assert.equal(atlas.parts[0].total + atlas.parts[1].total, Nest.REAL_IDS.length);
    assert.deepEqual(atlas.parts[2].list.map(x => x.id).sort(), [...SUPER].sort());
    assert.equal(atlas.have, 0);
    assert.equal(atlas.total, Nest.REAL_IDS.length + SUPER.length + DIVINE.length);
    assert.deepEqual(atlas.parts[3].list.map(x => x.id), DIVINE);
    // Sváteční za ostatními, legendární na konci
    const rank = atlas.parts[2].list.map(x => (x.legend ? 2 : x.season ? 1 : 0));
    assert.deepEqual(rank, [...rank].sort((a, b) => a - b));
    for (const season of new Set(SUPER.map(s => Nest.EGG_SHAPES[s].season).filter(Boolean))) assert.ok(Ui.SEASONS[season], `věta k období ${season}`);
    // Každé vejce má svůj obrázek, masku a změřený obrys
    for (const x of atlas.parts.flatMap(p => p.list)) {
        for (const end of ['', '-scena']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'icons', 'hnizdo', `vejce-${x.art}${end}.webp`)), `vejce-${x.art}${end}.webp`);
        assert.ok(Lihnuti.OBRYS[x.art], `obrys ${x.art}`);
    }
    for (const { lining } of Object.values(Ui.PARTS)) assert.ok(fs.existsSync(path.join(__dirname, '..', 'icons', 'hnizdo', `atlas-${lining}.webp`)), lining);
});

test('přírodní vejce objeví vylíhnutí druhu, i u tvora, který už odešel', () => {
    const s = player({ a: hatched('sycek'), b: { ...base, sp: 'kos' }, m: hatched('sykora', { w: 'memory', end: 'gift', endDay: ago(5) }) });
    assert.equal(one(s, 'sycek').got, ago(30));
    assert.equal(one(s, 'sycek').who, 'sycek');
    assert.equal(one(s, 'sykora').got, ago(30));
    assert.equal(one(s, 'kos').got, '', 'nevylíhnuté vejce druh neobjeví');
    assert.equal(part(s, 'bezne').have, 2);
    // Jen záznam v albu (state.al), bez tvora
    assert.equal(one(player({}, { al: { cap: ago(50) } }), 'cap').got, ago(50));
});

test('super vzácné vejce objeví i to, že ho hráč má nebo měl; druh je známý až po vylíhnutí', () => {
    const s = player({ a: superEgg('ledove'), b: superEgg('supinate', { w: 'memory', end: 'sold', endDay: ago(3) }), c: superEgg('ohnive', { hatched: ago(20), w: 'forest' }) });
    assert.deepEqual([one(s, 'ledove').got, one(s, 'ledove').who], [ago(40), '']);
    assert.deepEqual([one(s, 'supinate').got, one(s, 'supinate').who], [ago(40), ''], 'prodané vejce zůstane objevené');
    assert.deepEqual([one(s, 'ohnive').got, one(s, 'ohnive').who], [ago(40), 'fenix']);
    assert.equal(part(s, 'super').have, 3);
});

test('druh se dvěma vejci: každé zvlášť; tvor z jiného vejce objeví hlavní vejce svého druhu', () => {
    const easter = player({ a: superEgg('velikonocni', { hatched: ago(20), w: 'forest' }) });
    assert.equal(one(easter, 'velikonocni').who, 'slepice');
    assert.equal(one(easter, 'zlate').got, '', 'slepice z velikonočního vejce zlaté neobjeví');
    // Překvapení z obyčejného vejce a zápis jen v albu
    assert.equal(one(player({ a: hatched('slepice') }), 'zlate').who, 'slepice');
    assert.equal(one(player({ a: hatched('slepice') }), 'velikonocni').got, '');
    assert.equal(one(player({}, { al: { dracek: ago(60) } }), 'supinate').got, ago(60));
    // Druh, který má jen sváteční vejce
    assert.equal(one(player({}, { al: { hyl: ago(60) } }), 'vanocni').who, 'hyl');
    // Starší vánoční vejce, ze kterého se vylíhl tučňák
    const old = player({ a: superEgg('vanocni', { sp: 'tucnak', hatched: ago(20), w: 'forest' }) });
    assert.equal(one(old, 'vanocni').who, 'tucnak');
    assert.equal(one(old, 'ledove').got, ago(20));
    const both = player({ a: superEgg('vanocni', { sp: 'tucnak', hatched: ago(20), w: 'forest' }), b: superEgg('vanocni', { hatched: ago(10), w: 'forest' }) });
    assert.equal(one(both, 'vanocni').who, 'hyl');
});

test('neobjevené vejce neprozradí druh ani jméno vejce, čekající super vzácné vejce neprozradí druh', () => {
    const empty = render(player());
    const text = words([...empty.pages, ...empty.eggs].join(''));
    for (const x of empty.all) {
        const sp = Nest.SPECIES[x.id] ? x.id : Nest.EGG_SHAPES[x.id].sp;
        for (const w of [Nest.SPECIES[sp].name, Nest.SPECIES[sp].short, Nest.LATIN[sp]].filter(Boolean)) assert.ok(!hasWord(text, w), `atlas prozradí ${w}`);
        if (x.name) assert.ok(!hasWord(text, x.name), `atlas prozradí ${x.name}`);
    }
    // (klíč božského vejce je jen pořadí, tvora ani jméno neříká)
    for (const x of empty.all.filter(y => !y.divine)) assert.ok(!text.includes(`"${x.id}"`), `v atributu je klíč ${x.id}`);
    assert.ok(!hasWord(text, 'sov'), 'nápověda neprozradí ani skupinu');
    assert.equal((empty.pages.join('').match(/hn-at-print/g) || []).length, empty.all.length, 'každé neobjevené vejce je otisk');
    assert.ok(empty.pages.every(p => !/data-atlas-got="1"/.test(p)));
    // Všechna super vzácná vejce v zásobě, nic vylíhnuté
    const waiting = render(player(Object.fromEntries(SUPER.map((s, i) => [`e${i}`, superEgg(s)]))));
    assert.equal(waiting.atlas.parts[2].have, SUPER.length);
    waiting.all.forEach((x, i) => {
        if (!SUPER.includes(x.id)) return;
        const detail = words(waiting.eggs[i]);
        assert.ok(hasWord(detail, x.name));
        const { sp } = Nest.EGG_SHAPES[x.id];
        for (const w of [Nest.SPECIES[sp].name, Nest.LATIN[sp], Nest.SPECIES[sp].fact].filter(Boolean)) assert.ok(!hasWord(detail, w), `${x.id} prozradí ${w}`);
        assert.ok(!detail.includes('hn-at-portrait'));
    });
});

test('objevené vejce: údaje ze zdrojových tabulek, datum, podobizna a pravítko jen u přírodních', () => {
    const c = {};
    Nest.REAL_IDS.forEach((sp, i) => { c[`r${i}`] = hatched(sp); });
    [...SUPER, ...DIVINE].forEach((s, i) => { c[`s${i}`] = superEgg(s, { hatched: ago(30), w: 'forest' }); });
    const full = render(player(c));
    assert.equal(full.atlas.have, full.atlas.total);
    full.all.forEach((x, i) => {
        const html = full.eggs[i];
        assert.ok(html.includes(esc(Nest.SPECIES[x.who].name)), x.id);
        assert.match(html, /hn-at-portrait/);
        assert.ok(html.includes(Ui.longDay(x.got)));
        if (x.tier === 'super' || x.divine) {
            for (const value of [x.name, Nest.EGG_SHAPES[x.id].hint, Nest.SPECIES[x.who].fact]) assert.ok(html.includes(esc(value)), `${x.id}: ${value}`);
            assert.ok(!html.includes('data-at-ruler'), 'super vzácné vejce nemá vymyšlenou velikost');
            assert.equal(/Legendární vejce/.test(html), Boolean(Nest.EGG_SHAPES[x.id].legend));
        } else {
            const real = Nest.REAL_EGGS[x.id];
            for (const value of [real.d, real.n, real.i, real.t, Nest.REAL_GROUPS[real.g]].filter(Boolean)) assert.ok(html.includes(esc(value)), `${x.id}: ${value}`);
            // Doba líhnutí jen tam, kde je ověřená (sklípkan a tesařík ji nemají)
            assert.equal(/Líhnutí<|Sezení</.test(html), Boolean(real.i), x.id);
            assert.equal(/Líhnutí</.test(html), Boolean(real.i) && (Nest.isBugSp(x.id) || Nest.isReptileSp(x.id) || Nest.isFishSp(x.id)), x.id);
            assert.match(html, /data-at-ruler/);
            assert.ok(Ui.cmOf(real.d) >= 1 && Ui.cmOf(real.d) < 15, `${x.id}: ${real.d}`);
        }
    });
    assert.ok(full.pages.every(p => /data-atlas-full/.test(p) && /hn-at-seal/.test(p)), 'celý objevený list má pečeť');
    const some = render(player({ a: hatched('sycek') }));
    assert.ok(some.pages.every(p => !/data-atlas-full/.test(p)));
    // Texty bez tří teček a bez inline stylů (CSP)
    for (const html of [...full.pages, ...full.eggs, ...some.pages, ...some.eggs, full.title]) {
        assert.ok(!/…|\.\.\./.test(html));
        assert.ok(!/ style=/.test(html));
    }
    assert.match(full.title, /Atlas vajec/);
});

test('listy: oddíl začíná na novém listu, nejvýš 6 okének, nic se neztratí ani s novými druhy', () => {
    for (const per of [3, 6]) {
        const atlas = Nest.eggAtlas(player());
        const list = Ui.sheets(atlas, per);
        assert.deepEqual(list.flatMap(s => s.items), Array.from({ length: atlas.total }, (_, i) => i));
        const all = atlas.parts.flatMap(p => p.list);
        for (const s of list) { assert.ok(s.items.length >= 1 && s.items.length <= per); assert.ok(s.items.every(i => all[i].tier === s.part)); }
        assert.equal(list.length, atlas.parts.reduce((n, p) => n + Math.ceil(p.total / per), 0));
    }
    const pad = Binder.PAD || BinderUi.PAD;
    for (const [w, h, want] of [[300, 440, '2x3'], [330, 580, '2x3'], [350, 700, '2x3'], [430, 330, '3x2'], [430, 180, '3x1'], [430, 960, '2x3']]) {
        const lay = Ui.layout(w, h, pad);
        assert.equal(`${lay.cols}x${lay.rows}`, want, `${w} × ${h}`);
        assert.ok(lay.per <= 6 && lay.pageW <= w && lay.pageH <= h);
        assert.ok(lay.cellW * lay.cols + Ui.GAP * (lay.cols - 1) + pad.l + pad.r <= lay.pageW);
        assert.ok(lay.cellH * lay.rows + Ui.GAP * (lay.rows - 1) + pad.t + pad.b <= lay.pageH);
        assert.ok(lay.cellH >= 44);
    }
});

test('velikost podle skutečnosti, délka z tabulky a krátká nápověda na štítek', () => {
    assert.equal(Ui.cmOf('asi 3,4 cm'), 3.4);
    assert.equal(Ui.cmOf('7,3 × 5,2 cm'), 7.3);
    assert.ok(Math.abs(Ui.cmOf('3,9 až 4,4 cm') - 4.15) < 1e-9);
    assert.equal(Ui.cmOf(''), 0);
    const box = [114, 83, 398, 446];
    const size = (sp) => Ui.sizeOf(Ui.cmOf(Nest.REAL_EGGS[sp].d), box);
    assert.ok(size('kolibrik') < size('sycek') && size('sycek') < size('cap') && size('cap') < size('labut') && size('labut') < size('kivi'));
    assert.ok(size('kolibrik') > 0.6 && size('kivi') <= 1);
    assert.equal(Ui.shortHint('Bílé, skoro kulaté.'), 'Bílé, skoro kulaté');
    assert.equal(Ui.shortHint('Matně krémově bílé se slabými fialovými a hnědými skvrnkami.'), 'Matně krémově bílé');
    assert.equal(Ui.shortHint('Protáhlé, hladké a lesklé jako kapka medu.'), 'Protáhlé, hladké a lesklé');
    assert.equal(Ui.shortHint('Matně bílé, bez kresby, tvarem jako fazolka.'), 'Matně bílé, bez kresby');
    // Přídavné jméno nezůstane na konci bez podstatného („bílé s hnědými“)
    assert.equal(Ui.shortHint('Krémově až narůžověle bílé s hnědými, levandulovými a šedými skvrnkami.'), 'Krémově až narůžověle bílé');
    for (const x of Nest.eggAtlas(player()).parts.flatMap(p => p.list)) {
        const hint = Ui.shortHint(x.hint);
        assert.ok(hint.length >= 4 && hint.length <= 48, `${x.id}: ${hint}`);
        assert.ok(x.hint.startsWith(hint), x.id);
        assert.ok(!/ (?:a|s|se|v|od|bez|jako|tvarem)$/.test(hint), hint);
        assert.ok(!/ (?:s|se) [^ ]+(?:ými|ím|ým)$/.test(hint), hint);
    }
});
