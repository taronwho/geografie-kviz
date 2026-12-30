// Hnízdo ukazuje duel (docs/sovicka/85-karetni-duel.md, oddíl 85.33): duel-profil-ui.js skládá záložku Duel, duelovou stranu karty
// v albu a krátké řádky z čísel enginu a vět duelu, nest-duel-ui.js rozhoduje, kde se ukážou, a bez duelu všude vrací prázdno.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const K = require('../duel-katalog.js');
const Duel = require('../duel.js');
const Texty = require('../duel-texty.js');
const Balicek = require('../duel-balicek.js');
const Hnizdo = require('../duel-hnizdo.js');
const Profil = require('../duel-profil-ui.js');
const NestDuelUi = require('../nest-duel-ui.js');
const Profile = require('../nest-profile.js');

const DAY = '2026-12-22';
const ago = (n) => Nest.addDays(DAY, -n);
const EGG = { s: 'ovalne-hladke', c: 'kremova' };
const base = { eg: EGG, grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '' };
const adult = (sp, extra = {}) => ({ ...base, sp, got: ago(90), hatched: ago(83), gn: 70, name: 'Pírko', nameAt: 1, w: 'forest', at: 2, adult: ago(13), col: 'puvodni', ob: ['biologie'], ...extra });
const stateOf = (c) => Nest.settle(Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 100 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } }), DAY, 1766000000000).state;
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const text = (value) => value.replace(/\u00a0/g, ' ');
const S = stateOf({
    sova: adult('kalous'), slim: adult('snek'), ptak: adult('holub', { sb: { p: 80, m: 50, o: 20, h: 10 } }),
    mlade: { ...base, sp: 'kalous', got: ago(12), hatched: ago(5), gn: 3, name: 'Malá', nameAt: 1, w: 'nest', at: 1 },
    vejce: { ...base, sp: 'pustik', got: ago(3), w: 'sklad', st: ago(3), at: 3 }
});

test('karta tvora je stejná, jakou by měl v balíčku, vejce a neznámý tvor ji nemají', () => {
    for (const id of ['sova', 'slim', 'ptak', 'mlade']) {
        const card = Profil.ofCreature(S, id, DAY);
        const deck = Balicek.cardOf(Hnizdo.entryOf(S, id, DAY));
        assert.deepEqual([card.id, card.own, card.st, card.name], [deck.id, deck.own, deck.st, deck.name], id);
        assert.ok(card.data, `${id}: podklad karty z alba`);
    }
    assert.equal(Profil.ofCreature(S, 'vejce', DAY), null);
    assert.equal(Profil.ofCreature(S, 'nikdo', DAY), null);
});

// Síla karty = druh a k němu tělo z výchovy (oddíl 135). Tělo na útok zná engine, jakmile má RULES.BODY
test('odkud je síla: součet řádků druhu a těla dá čísla z enginu u všech druhů', () => {
    // Trvalá část věty („o 1 vyšší“), to za „když správně odpovíš“ v kartě není
    const add = (row, word) => Number((`${row.label} ${row.text}`.split(/[,;] a? ?když správně/)[0].match(new RegExp(`${word}(?: i výdrž)? o (\\d+) vyšší`)) || [])[1] || 0);
    for (const id of K.SPECIES_IDS) {
        const base = Profil.sources({ id, own: false, st: 1 });
        assert.deepEqual(base.map(row => row.key), ['druh'], `${id}: mládě a karta ze Sbírky mají sílu druhu`);
        for (const vy of ['h', 'V', 'a']) {
            const [kind, body, skill] = Profil.sources({ id, own: true, st: 1 }, { t: vy, s: 'l' });
            assert.deepEqual([kind.key, body.key, skill.key], ['druh', 'telo', 'schopnost'], id);
            const nums = kind.text.match(/^útok (\d+) a výdrž (\d+)$/);
            assert.ok(nums, `${id}: ${kind.text}`);
            const real = Duel.creatureStats({ id, own: true, st: 1, vy: K.RULES.BODY_FROM_NEST[vy] });
            assert.equal(Number(nums[1]) + add(body, 'útok'), real.a, `${id} ${vy}: útok`);
            assert.equal(Number(nums[2]) + add(body, 'výdrž'), real.h, `${id} ${vy}: výdrž`);
            assert.equal(body.label, { a: 'Posílený útok', h: 'Posílená výdrž', V: 'Posílený útok i výdrž' }[vy]);
            assert.equal(skill.label, 'Schopnost Lov');
        }
    }
});

test('záložka Duel: čísla z enginu, věta z duelu, lov oběma směry a bez vloženého vzhledu', () => {
    for (const id of ['sova', 'slim', 'ptak', 'mlade']) {
        const card = Profil.ofCreature(S, id, DAY);
        const html = Profil.tabHtml(card);
        const s = Duel.creatureStats(card);
        const words = plain(html);
        assert.match(words, new RegExp(`${s.c} cena ${s.a} útok ${s.h} výdrž`), id);
        // Dospělý tu má jen to, co umí celý druh, posílení a schopnost z výchovy jsou popsané pod tím
        assert.ok(words.includes(`Co umí celý druh ${plain(Texty.short({ ...card, vy: undefined, sk: undefined }))}`), id);
        assert.doesNotMatch(html, / style=|…|\.\.\./, id);
        assert.doesNotMatch(words, /undefined|null|NaN/, id);
    }
    // Ptáci a bezobratlí se loví navzájem: řádky mají směr, jinak by si odporovaly
    const slim = plain(Profil.tabHtml(Profil.ofCreature(S, 'slim', DAY)));
    assert.match(slim, /Silnější útok na ptáky/);
    assert.match(slim, /Slabší obrana proti ptákům a savcům/);
});

test('záložka Duel s výchovou: mládě vidí, co se rozhoduje, dospělý co má, čekající volbu, cizí tvor jen stav', () => {
    const tab = (state, id, opts) => Profil.tabHtml(Profil.ofCreature(state, id, DAY), Nest.vychovaOf(state.c[id], id), opts);
    const young = plain(tab(S, 'mlade'));
    assert.match(young, /Útok, nebo výdrž rozhodne se za \d+ dní/);
    assert.match(young, /Schopnost do duelu rozhodne se za \d+ dní/);
    assert.match(young, /výdrž o 2 obojí o 1 útok o 2 Co posílíš aspoň ve dvou třetinách dnů/);
    assert.doesNotMatch(young, /hodí/);
    assert.doesNotMatch(young, /Talent|★|Pouto/);
    // Dospělý z doby před výchovou: síla druhu, co platí teď, a tlačítko volby. Na Burze bez tlačítka
    const waits = tab(S, 'sova');
    assert.match(plain(waits), /Co umí celý druh .*Co má z druhu a z výchovy Druh Kalous: útok \d+ a výdrž \d+ Posílená výdrž: o 2 vyšší.* Schopnost \S+: .*Vyrostl dřív, než byla ve hře výchova, proto mu posílení i schopnost jednou vybereš\. U ostatních rozhoduje jídlo a hraní\. Vybrat/);
    assert.match(plain(tab(S, 'sova', { masc: false })), /Vyrostla dřív, než byla ve hře výchova, proto jí posílení i schopnost jednou vybereš\./);
    assert.match(waits, /data-vychova-choose/);
    assert.doesNotMatch(tab(S, 'sova', { ro: true }), /data-vychova-choose/);
    const done = Nest.chooseVychova(S, 'sova', { t: 'a', s: 'r' }).state;
    assert.match(plain(tab(done, 'sova')), /Posílený útok: o 2 vyšší\. Schopnost Rychlost: /);
    assert.doesNotMatch(tab(done, 'sova'), /data-vychova-choose|data-vychova-body|data-vychova-skills/);
    for (const html of [tab(S, 'mlade'), waits, tab(done, 'sova'), Profil.backHtml(Profil.ofCreature(S, 'mlade', DAY), null)]) assert.doesNotMatch(html, / style=|…|\.\.\.|undefined|null|NaN|(?<!\p{L})těl(o|a|u|em|e)(?!\p{L})/iu);
});

test('duelová strana karty v albu: jen prvky, které smí být v kartě, karta ze Sbírky má základní sílu druhu', () => {
    const own = Profil.backHtml(Profil.ofCreature(S, 'ptak', DAY));
    assert.doesNotMatch(own, /<(p|div)\b| style=/, 'karta je v prvku span');
    assert.equal((own.match(/<span/g) || []).length, (own.match(/<\/span>/g) || []).length, 'prvky jsou uzavřené');
    assert.match(plain(own), /^Pírko, Holub/);
    assert.match(plain(Profil.backHtml(Profil.ofCreature(S, 'ptak', DAY), Profil.raisedOf(S, 'ptak'))), / Z výchovy má v duelu o 2 vyšší výdrž a schopnost \S+\.$/);
    assert.match(plain(Profil.backHtml(Profil.ofCreature(S, 'mlade', DAY), Profil.raisedOf(S, 'mlade'))), /Podle jídla bude mít vyšší útok, výdrž, nebo obojí, až začne dospívat\. Podle hraní získá v dospělosti schopnost\.$/, 'mládě do duelu ještě výchovu nemá');
    const state = { ...S, sb: { 'kr:abc:list': { sp: 'kalous', s: 'list', d: ago(3) } } };
    const card = Profil.ofCollection(state, 'kr:abc:list', DAY);
    assert.deepEqual(Duel.creatureStats(card), Duel.creatureStats({ id: 'kalous', own: false, st: 1 }));
    assert.match(plain(Profil.backHtml(card)), /Karta ze Sbírky má v duelu základní sílu svého druhu\.$/);
    assert.equal(Profil.ofCollection(state, 'kr:nic', DAY), null);
});

test('krátké řádky: Burza a okno Moudrost', () => {
    const s = Duel.creatureStats({ id: 'kalous', own: false, st: 1 });
    assert.equal(plain(Profil.lineHtml('kalous')), `V duelu: cena ${s.c}, útok ${s.a}, výdrž ${s.h}`);
    assert.equal(Profil.lineHtml('nic'), '');
    const words = { 1: 'jednou', 2: 'dvakrát', 3: 'třikrát' };
    for (const id of ['sova', 'ptak']) {
        const m = Nest.traitsOf(S, S.c[id], id, DAY).m;
        assert.equal(text(Profil.adviceRow(S, id, DAY)), `Jako hrdina ti poradí ${words[Duel.adviceOf(m)]} za hru.`);
    }
    assert.equal(Profil.adviceRow(S, 'vejce', DAY), '');
});

const ui = (duel) => NestDuelUi.create({ deps: { duel }, calm: () => true, BTN_SOFT: 'soft', ROW: 'row' });
test('komu duel není, tomu Hnízdo z duelu neukáže nic', () => {
    for (const duel of [null, { start() {}, lib: () => null, play() {} }]) {
        const d = ui(duel);
        d.start();
        assert.equal(d.tab(S, 'sova', DAY), null);
        assert.deepEqual(d.skillRows(S, 'sova', DAY, 'talent'), []);
        assert.deepEqual(d.skillRows(S, 'sova', DAY, 'm'), []);
        assert.equal(d.zoomHtml({ id: 'sova' }, S, DAY), '');
        assert.equal(d.cardLine('kalous'), '');
        assert.equal(d.menuHtml(), '');
    }
});

test('kdo duel má: záložka, tlačítko Karta v duelu, řádky a Víc', () => {
    const d = ui({ start() {}, lib: () => Profil, play() {} });
    assert.match(d.tab(S, 'sova', DAY), /data-profile-panel="d"/);
    assert.equal(d.tab(S, 'vejce', DAY), null, 'vejce záložku nemá');
    assert.match(d.zoomHtml({ id: 'sova' }, S, DAY), /data-zoom-act="duel"[^>]*>.*Karta v duelu/);
    assert.equal(d.zoomHtml({ id: 'vejce' }, S, DAY), '', 'karta vejce');
    assert.deepEqual(d.skillRows(S, 'sova', DAY, 'talent'), [], 'hvězdičky talentu v duelu od oddílu 135 nic nedělají');
    assert.deepEqual(d.skillRows(S, 'sova', DAY, 'm').map(r => r.label), ['V duelu']);
    assert.deepEqual(d.skillRows(S, 'sova', DAY, 'o'), [], 'bez odměn se o Odvaze z duelu nepíše');
    // Duel otevřený všem dává odměny (85.35): řádek má jen tvor, kterému Odvaha ještě může růst
    const paid = ui({ start() {}, lib: () => Profil, play() {}, rewards: () => true });
    assert.deepEqual(paid.skillRows(S, 'mlade', DAY, 'o').map(r => `${r.label}: ${r.text}`), ['V duelu: Dohraný duel posílí Odvahu jako dvě Bleskovky.']);
    assert.deepEqual(paid.skillRows(S, 'slim', DAY, 'o'), [], 'dospělému v lese bez role Odvaha neroste');
    assert.deepEqual(paid.skillRows(S, 'vejce', DAY, 'o'), []);
    assert.match(d.menuHtml(), /data-menu="duel"[^]*Karetní duel/);
    for (const html of [d.tab(S, 'sova', DAY), d.zoomHtml({ id: 'sova' }, S, DAY), d.menuHtml(), d.cardLine('kalous')]) assert.doesNotMatch(html, / style="|…|\.\.\./);
});

test('Za hrdinu: volba jde do uložení duelu, Hnízda se netýká, druhé klepnutí ji zruší a parťáka vypnout nejde', () => {
    const s = Nest.setHelper(S, 'pt', 'sova', DAY, 1764000000000).state;
    const before = JSON.stringify(s);
    let pick = '';
    const d = ui({ start() {}, lib: () => Profil, play() {}, hero: () => pick, setHero: (id) => { pick = id; } });
    assert.deepEqual([d.isHero(s, 'sova'), d.isHero(s, 'mlade')], [true, false], 'bez volby je hrdina parťák');
    assert.equal(d.tapHero(s, 'mlade'), 'V duelu je teď tvůj hrdina Malá.');
    assert.equal(pick, 'mlade');
    assert.deepEqual([d.isHero(s, 'sova'), d.isHero(s, 'mlade')], [false, true], 'hrdinou smí být i mládě doma');
    assert.equal(d.tapHero(s, 'mlade'), 'V duelu je zase tvůj hrdina Pírko.');
    assert.equal(pick, '');
    d.tapHero(s, 'ptak');
    assert.equal(d.tapHero(s, 'sova'), 'V duelu je teď tvůj hrdina Pírko.');
    assert.equal(pick, '', 'zvolený parťák není vlastní volba');
    assert.equal(d.tapHero(s, 'sova'), 'Hrdinou je tvůj parťák Pírko. Změníš ho u jiného tvora.');
    assert.equal(JSON.stringify(s), before);
    const none = ui({ start() {}, lib: () => null, play() {}, hero: () => '', setHero: () => assert.fail('bez duelu se nic neukládá') });
    assert.deepEqual([none.isHero(s, 'sova'), none.tapHero(s, 'sova')], [false, '']);
});

test('profil: čtvrtá záložka jen s duelem, na ní Za hrdinu a Hrát karetní duel', () => {
    const html = (id, opts) => Profile.profileHtml(S, id, DAY, opts);
    const tabs = (h) => [...h.matchAll(/data-profile-tab="(.)"/g)].map(m => m[1]).join('');
    const acts = (h) => [...h.matchAll(/data-profile-act="(\w+)"|data-(duel-play)/g)].map(m => m[1] || m[2]);
    const duel = Profil.tabHtml(Profil.ofCreature(S, 'sova', DAY));
    assert.equal(tabs(html('sova', { tab: 'o' })), 'osk');
    assert.equal(tabs(html('sova', { tab: 'o', duel })), 'oskd');
    assert.match(html('sova', { tab: 'd' }), /data-tab="o"/, 'bez duelu se záložka d neotevře');
    assert.match(html('sova', { tab: 'd', duel }), /data-tab="d"[^]*data-duel-tab="kalous"/);
    // Za hrdinu má na záložce každý vylíhlý tvor, i mládě doma. Kdo hrdinou je, má tlačítko zapnuté. Parťák se volí na ostatních záložkách
    assert.deepEqual(acts(html('sova', { tab: 'd', duel })), ['hrdina', 'duel-play']);
    assert.deepEqual(acts(html('mlade', { tab: 'd', duel })), ['hrdina', 'duel-play']);
    assert.match(html('mlade', { tab: 'd', duel }), /data-profile-act="hrdina"[^]*Za hrdinu/);
    assert.match(html('mlade', { tab: 'd', duel, hero: true }), /data-profile-act="hrdina" aria-pressed="true"[^]*>Hrdina</);
    assert.ok(acts(html('sova', { tab: 'o', duel })).includes('pt'));
    assert.deepEqual(acts(html('sova', { tab: 'o', duel })), acts(html('sova', { tab: 'o' })), 'na ostatních záložkách jsou akce jako dřív');
    // Jen ke čtení (Burza): záložka ano, dole jen Zpět
    const ro = html('sova', { tab: 'd', duel, readOnly: true });
    assert.deepEqual(acts(ro), []);
    assert.match(ro, /data-profile-back/);
});
