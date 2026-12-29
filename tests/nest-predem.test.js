// Obrázky Hnízda předem (nest-predem.js, docs/sovicka/52-obrazky-predem.md): skupiny adres v pořadí důležitosti, jen chybějící,
// šetrně na mobilních datech, stahování po několika naráz a kreslení malých karet alba v klidu
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Nest = require('../nest.js');
const Predem = require('../nest-predem.js');
const Album = require('../nest-album.js');
const DomovyUi = require('../nest-domovy-ui.js');
const NeporadekUi = require('../nest-neporadek-ui.js');
const Owl = require('../look-owl.js');

const ROOT = path.join(__dirname, '..');
const ART = Nest.ART;
const TODS = ['den', 'soumrak', 'noc'];
const D0 = '2026-11-01';
const at = (n) => Nest.addDays(D0, n);
const copy = (state) => JSON.parse(JSON.stringify(state));
// Vejce i vylíhnutý druh se losují: jeden stav pro celý soubor, testy pracují s kopiemi
const EGG = Nest.acceptOffer(Nest.emptyState('dev1'), D0, 1).state;
const fresh = () => copy(EGG);
const give = (state, items, key, day) => { const s = copy(state); s.g[key] = { d: day, i: items }; return s; };
const warmEgg = (state, n) => {
    let s = state;
    for (let i = 0; i < n; i++) {
        s = give(s, { decka: 1 }, `test|decka|${i}`, at(i));
        const r = Nest.care(s, at(i), 'teplo', 'decka', 10);
        assert.ok(r.ok, r.reason);
        s = r.state;
    }
    return s;
};
const file = (url) => url.replace(/\?.*$/, '');
const exists = (url) => fs.existsSync(path.join(ROOT, file(url)));
const lost = (list) => [...new Set(list)].filter(url => !exists(url));

// Styly karet: další soubory se zapíšou do MudrlantNestCard přes self jako v prohlížeči
const Card = require('../nest-card.js');
const cards = () => {
    const before = { self: globalThis.self, card: globalThis.MudrlantNestCard };
    globalThis.self = globalThis;
    globalThis.MudrlantNestCard = Card;
    for (const name of fs.readdirSync(ROOT).filter(f => /^nest-card-.*\.js$/.test(f))) { delete require.cache[require.resolve(`../${name}`)]; require(`../${name}`); }
    globalThis.self = before.self;
    globalThis.MudrlantNestCard = before.card;
    return Card;
};
cards();

// Obrázky, které v aplikaci dodá nest-ui.js (tam je hlídá e2e.test.js)
const art = {
    places: (state) => Nest.HOMES.filter(place => (place === 'krmitko' ? Nest.krmitkoShown(state) : Nest.isDomov(place) ? Nest.domovShown(state, place) : Nest.siteBuilt(state, place))),
    front: (place, tod) => (place === 'krmitko' ? [`${ART}/krmitko-${tod}-predek.webp?v=330-1029-776-1223`] : Nest.domovArtReady(place) ? [DomovyUi.frontSrc(place, tod)] : []),
    mess: (place, sp) => NeporadekUi.messArt(Nest, ART, place, sp),
    trip: (tod) => [`${ART}/hnizdo-strom-${tod}.webp`],
    forest: (tod) => [`${ART}/${tod === 'soumrak' ? 'sovi-les' : `sovi-les-${tod}`}.webp`],
    cards: (state) => [...new Set(['tvorove', 'sbirka'].flatMap(tab => Album.orderedCards(state, tab)).map(x => x.style))].flatMap(Card.styleFiles),
    owl: () => Owl.iconFiles()
};
const urls = (state, tod = 'den', core = false) => Predem.urls(Nest, state, tod, art, core);
const groupOf = (state, id, tod = 'den') => Predem.groups(Nest, state, tod, art).find(group => group.id === id).list;
// Vylíhnutý tvor v hnízdě a týž tvor v lese
const WARM = warmEgg(fresh(), 7);
WARM.c[Nest.nestId(WARM)].sp = 'sycek'; // druh ze stromu, pták ze země by se přestěhoval (oddíl 164)
const OWL = Nest.hatch(WARM, at(7), 'Pírko', 20).state;
const hatched = () => copy(OWL);
const inForest = () => { const s = hatched(); s.c[Nest.nestId(s)].w = 'forest'; return s; };

test('vejce doma: obrázek, vrstvy barvy, maska scény a pozadí místa první, pak společné obrázky a předměty; všechny soubory existují', () => {
    const s = fresh();
    const list = urls(s);
    const look = Nest.eggLook(s.c[Nest.nestId(s)]);
    const egg = Nest.lookArt(look);
    assert.equal(list[0], egg);
    for (const layer of Nest.eggLayers(look)) for (const src of [layer.mask, layer.shade].filter(Boolean)) assert.ok(list.includes(src), src);
    assert.ok(list.includes(Nest.maskArt(egg)));
    const order = [`${ART}/hnizdo-den.webp`, `${ART}/ikona-album.webp`, Nest.itemArt(Nest.ITEM_IDS[0]), 'icons/doplnky/monokl-ikona.webp', `${ART}/hnizdo-soumrak.webp`].map(url => list.indexOf(url));
    assert.ok(order.every((n, i) => n >= 0 && (!i || n > order[i - 1])), `domov, společné, předměty, okno Mudrlanta, další denní doba: ${order}`);
    for (const id of Nest.ITEM_IDS) assert.ok(list.includes(Nest.itemArt(id)), id);
    assert.equal(list.some(url => /sovi-les/.test(url)), false, 'prázdný les: bez pozadí lesa');
    assert.deepEqual(lost(list), []);
    assert.equal(new Set(list).size, list.length, 'bez opakování');
});

test('vylíhnutý tvor: tělo, výrazy, mrknutí, křídla, masky a nepořádek; v lese nejdřív těla, celý tvor později', () => {
    const s = hatched();
    const c = s.c[Nest.nestId(s)];
    const look = Nest.lookOf(c);
    const phase = Nest.phaseOf(c);
    const home = groupOf(s, 'doma', 'noc');
    for (const face of ['base', ...Predem.FACES]) assert.ok(home.includes(Nest.owlArt(look, phase, face)), face);
    for (const src of [Nest.maskArt(Nest.owlArt(look, phase)), `${ART}/hnizdo-noc.webp`, ...NeporadekUi.messArt(Nest, ART, 'nest', c.sp)]) assert.ok(home.includes(src), src);
    assert.deepEqual(lost(urls(s, 'noc')), []);
    const forest = inForest();
    const list = urls(forest, 'noc');
    assert.equal(groupOf(forest, 'doma').length, 0, 'nikdo doma');
    assert.deepEqual(groupOf(forest, 'les', 'noc'), [`${ART}/sovi-les-noc.webp`, Nest.owlArt(look, phase)], 'v lese pozadí a jen tělo');
    assert.ok(list.indexOf(Nest.owlArt(look, phase, 'velke')) > list.indexOf(Nest.itemArt(Nest.ITEM_IDS[0])), 'výrazy tvora v lese až po předmětech');
    assert.deepEqual(lost(list), []);
});

test('nově získané vejce: přírodní vzhled i tři návrhy nátěru z okna převzetí hned mezi prvními, po volbě už jen zvolený', () => {
    const id = Nest.nestId(EGG);
    const s = fresh();
    s.c[id].re = { s: 'vlastovka', t: 'bezne', k: 0, n: 0, v: 0, p: 0 };
    assert.deepEqual(Nest.realPending(s), [id]);
    const offers = Nest.realOffers(s, id);
    assert.equal(offers.length, 3);
    const home = groupOf(s, 'doma');
    assert.equal(home[0], `${ART}/vejce-prirodni-vlastovka.webp`);
    const layers = offers.flatMap(offer => Nest.eggLayers(Nest.eggLook(s.c[id], offer)).flatMap(layer => [layer.mask, layer.shade])).filter(Boolean);
    assert.ok(layers.length >= 3);
    assert.deepEqual(layers.filter(src => !home.includes(src)), []);
    assert.deepEqual(lost(home), []);
    s.c[id].re.v = 1;
    assert.deepEqual(groupOf(s, 'doma').filter(src => /nater-/.test(src)), [], 'po zavření okna návrhy v první skupině nejsou');
});

test('každý druh, fáze a barva: všechny vrstvy tvora existují; scény, přední vrstvy a nepořádek všech míst také', () => {
    const list = [];
    const phases = new Set();
    const owl = OWL.c[Nest.nestId(OWL)];
    for (const sp of Nest.SPECIES_IDS) {
        const colors = Nest.hasColors(sp) ? ['', 'zlata', 'mesicni'] : [''];
        for (const col of colors) for (const gn of [0, 5, 12, 20, 60]) {
            const c = { ...owl, sp, gn, ...(col ? { col } : {}) };
            phases.add(Nest.phaseOf(c));
            list.push(...Predem.creatureArt(Nest, c, true));
        }
    }
    for (const place of Nest.HOMES) {
        for (const tod of TODS) list.push(Nest.sceneArt(place, tod), ...art.front(place, tod));
        for (const sp of Nest.SPECIES_IDS) list.push(...art.mess(place, sp));
    }
    assert.deepEqual([...phases].sort(), [1, 2, 3, 4, 5]);
    assert.ok(new Set(list).size > 1000, `${new Set(list).size} souborů`);
    assert.deepEqual(lost(list), []);
});

test('společné obrázky oken: každý soubor malých skupin je v seznamu a každá položka seznamu na disku', () => {
    const small = /^(?:ikona|textura|album|atlas|burza|ozdoba|balicek|denni|pericko|pericka|prechod|pomocnik|mudrlant)(?:-[a-z-]+)?\.webp$/;
    const files = fs.readdirSync(path.join(ROOT, ART)).filter(name => small.test(name) && !/-scena\.webp$/.test(name)).map(name => name.replace('.webp', ''));
    assert.ok(files.length > 35, `${files.length} souborů`);
    assert.deepEqual(files.filter(name => !Predem.COMMON.includes(name)), [], 'doplnit do COMMON v nest-predem.js');
    assert.deepEqual(Predem.COMMON.filter(name => !exists(`${ART}/${name}.webp`)), []);
    assert.equal(new Set(Predem.COMMON).size, Predem.COMMON.length);
});

test('karty: podklady a písma všech stylů existují, stahují se jen ty, které hráč v albu má; ikony okna Mudrlanta', () => {
    const styles = Object.keys(Card.CARD_STYLES);
    assert.ok(styles.length > 40, `${styles.length} stylů`);
    for (const id of styles) assert.ok(Card.styleFiles(id).some(url => /^fonts\/.+-latin\.woff2$/.test(url)), id);
    assert.deepEqual(lost(styles.flatMap(Card.styleFiles)), []);
    assert.deepEqual(Card.styleFiles('neznamy'), []);
    assert.deepEqual(groupOf(fresh(), 'karty'), [], 'bez karet nic');
    const s = inForest();
    const c = s.c[Object.keys(s.c)[0]];
    Object.assign(c, { card: 'noviny', kr: { r: [{ k: 'g', d: at(8), s: 'noviny', t: 'vzacna' }], s: { noviny: at(8) }, v: 1 } });
    assert.deepEqual(groupOf(s, 'karty'), Card.styleFiles('noviny'));
    assert.ok(Owl.iconFiles().length > 60);
    assert.deepEqual(lost(Owl.iconFiles()), []);
});

test('bez Hnízda nic; soubory základu aplikace (APP_SHELL) se předem nestahují; strop počtu', () => {
    for (const state of [null, {}, Nest.emptyState('dev1')]) assert.deepEqual(urls(state), []);
    const sandbox = { self: { addEventListener() {}, location: { origin: 'https://app.test', href: 'https://app.test/sw.js' } }, caches: {}, URL, fetch() {}, Request: class {}, Response: class {} };
    vm.runInNewContext(`${fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')}\n;globalThis.__shell = APP_SHELL;`, sandbox);
    const shell = new Set(sandbox.__shell);
    assert.deepEqual(urls(inForest()).filter(url => shell.has(file(url)) && !/^icons\/(?:textury|logo)/.test(url)), [], 'podklady karet ze základu poznají adresy uložené v telefonu (missing)');
    // Sto tvorů v lese: na mobilních datech nejvýš CORE_MAX, jinak nejvýš MAX
    const many = inForest();
    const [first] = Object.values(many.c);
    Nest.SPECIES_IDS.forEach((sp, i) => ['', 'zlata', 'rubinova', 'mesicni'].forEach(col => { many.c[`t${i}${col}`] = { ...copy(first), sp, gn: 90, ...(col && Nest.hasColors(sp) ? { col } : {}) }; }));
    assert.equal(urls(many).length, Predem.MAX);
    assert.equal(urls(many, 'den', true).length, Predem.CORE_MAX);
    assert.deepEqual(urls(fresh(), 'den', true).filter(url => !urls(fresh()).includes(url)), []);
    assert.equal(urls(fresh(), 'den', true).some(url => /doplnky|soumrak/.test(url)), false, 'na mobilních datech bez okna Mudrlanta a další denní doby');
});

test('připojení: úspora dat a 2G nic, mobilní data a 3G jen jádro po 3, Wi-Fi a neznámé vše po 6', () => {
    assert.equal(Predem.plan({ saveData: true, type: 'wifi' }), null);
    assert.equal(Predem.plan({ effectiveType: 'slow-2g' }), null);
    assert.equal(Predem.plan({ effectiveType: '2g', type: 'cellular' }), null);
    const core = { core: true, parallel: 3 };
    const all = { core: false, parallel: 6 };
    assert.deepEqual(Predem.plan({ type: 'cellular', effectiveType: '4g' }), core);
    assert.deepEqual(Predem.plan({ effectiveType: '3g' }), core);
    assert.deepEqual(Predem.plan({ type: 'wifi', effectiveType: '4g' }), all);
    assert.deepEqual(Predem.plan(undefined), all);
});

test('jen chybějící: adresy uložené v telefonu se vynechají, nový výřez (?v=) je nová adresa', () => {
    const base = 'https://app.test/geografie-kviz/app/';
    const stored = [`${base}icons/hnizdo/a.webp`, `${base}icons/hnizdo/b.webp?v=1-2`];
    assert.deepEqual(Predem.missing(['icons/hnizdo/a.webp', 'icons/hnizdo/b.webp?v=1-2', 'icons/hnizdo/b.webp?v=1-3', 'icons/hnizdo/c.webp'], stored, base), ['icons/hnizdo/b.webp?v=1-3', 'icons/hnizdo/c.webp']);
});

test('stahování: všechny adresy, nejvýš zadaný počet naráz, s nízkou prioritou, chyby nevadí, po klepnutí počká', async () => {
    const list = Array.from({ length: 14 }, (_, i) => `a${i}.webp`);
    for (const parallel of [3, 6]) {
        let running = 0;
        let peak = 0;
        const seen = [];
        await Predem.warm(list, (url, init) => {
            seen.push([url, init.priority]);
            running++;
            peak = Math.max(peak, running);
            return new Promise(resolve => setTimeout(resolve, 5)).then(() => {
                running--;
                if (url === 'a3.webp') throw new Error('síť');
                return { ok: url !== 'a4.webp', blob: async () => null };
            });
        }, parallel);
        assert.deepEqual(seen.map(([url]) => url).sort(), [...list].sort());
        assert.ok(seen.every(([, priority]) => priority === 'low'));
        assert.equal(peak, parallel);
    }
    let open;
    const asked = [];
    const gate = new Promise(resolve => { open = resolve; });
    const job = Predem.warm(['x.webp', 'y.webp'], async (url) => { asked.push(url); return { ok: true, blob: async () => null }; }, 3, () => gate);
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepEqual(asked, [], 'hráč právě klepl: čeká');
    open();
    await job;
    assert.deepEqual(asked, ['x.webp', 'y.webp']);
});

test('práce v klidu: jedna po druhé, čeká na klid, chyba nevadí, bez klidu po čase skončí', async () => {
    const fast = { step: 1, rest: 0 };
    const log = [];
    let waits = 3;
    const jobs = [async () => { log.push('a'); }, async () => { throw new Error('karta'); }, async () => { log.push('c'); }];
    assert.equal(await Predem.quietly(jobs, () => waits-- <= 0, fast), 2);
    assert.deepEqual(log, ['a', 'c']);
    assert.equal(await Predem.quietly(jobs, () => false, { ...fast, tries: 5 }), 0);
    assert.deepEqual(log, ['a', 'c'], 'bez klidu se nic nekreslí');
});

test('otisk seznamu: stejný seznam stejný otisk, jiný jiný', () => {
    assert.equal(Predem.sign(['a', 'b']), Predem.sign(['a', 'b']));
    assert.notEqual(Predem.sign(['a', 'b']), Predem.sign(['a', 'c']));
    assert.match(Predem.sign(['a']), /^1:[0-9a-z]+$/);
});
