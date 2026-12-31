// Speciální domovy na obrazovce (nest-domovy-ui.js, docs/sovicka/72-specialni-domovy.md) bez prohlížeče: živé prostředí každého
// domova bez inline stylů, cedulky míst (s mnoha místy jen pár a Všechna místa), prázdný domov, karta oblíbené péče, přestěhování
// hosta a novinka o stěhování. Vzhled a lámání hlídá tests/e2e-nest-domovy.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const DomovyUi = require('../nest-domovy-ui.js');
const { readSource } = require('./source-read.js');

const D = '2027-01-10';
const fresh = (day = D) => Nest.acceptOffer(Nest.emptyState('dev1'), day, 1).state;
const at = (x, y, w = 0, h = 0) => `data-at="${x},${y},${w},${h}"`;
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
const shapeOf = (sp) => Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === sp && !Nest.EGG_SHAPES[id].season)
    || Nest.SUPER_SHAPES.find(id => Nest.EGG_SHAPES[id].sp === sp);
const ui = (over = {}) => {
    const shown = [];
    const deps = { showToast: (text) => shown.push(text), closeDialog: () => {} };
    let state = over.state || fresh();
    const api = DomovyUi.create({
        BTN: 'btn', BTN_SOFT: 'soft', ROW: 'row', Nest, deps, esc, plural,
        fem: (c, f, m) => (Nest.isMasc(c) ? m : f),
        img: (src, cls) => `<img src="${esc(src)}" alt="" class="${cls}">`,
        thumb: (c, cls) => `<span data-thumb class="${cls}"></span>`,
        dialog: (title, body, onClick) => { api.lastDialog = { title, body, onClick }; },
        load: () => state, save: (s) => { state = s; }, now: () => 5,
        go: (to) => { api.went = to; }
    });
    api.shown = shown;
    api.state = () => state;
    return api;
};
// Super vzácné vejce speciálního tvora se zahřívá v Tajemném hnízdě
const withEgg = (sp, day = D) => {
    const s = Nest.devEgg(Nest.devEmpty(fresh(day), day, 10).state, day, { s: shapeOf(sp) }, 11).state;
    return { s, id: Nest.homeId(s, 'tajne1') || Nest.homeId(s, 'tajne21') };
};
// Tvor v domově dospěje a odejde do Sovího lesa: domov zůstane hráči, ale je prázdný
const grownAway = (sp) => {
    const { s, id } = withEgg(sp);
    const grown = Nest.devPhase(s, D, 5, 12, s.c[id].w).state;
    return { s: Nest.sendToForest(grown, id, D, 13).state, id };
};

test('živé prostředí podle obrázků: každý domov a každá denní doba má vrstvu, polohy přes data-at, bez inline stylů, za soumraku teplý třpyt', () => {
    // Tajemné hnízdo má jednu scénu pro všechna svá místa (klíč tajne, data-nest-scene nese místo)
    assert.deepEqual(Object.keys(DomovyUi.SCENE).sort(), [...Nest.DOMOV_IDS, 'tajne', 'tunka'].sort(), 'každý domov má scénu');
    assert.deepEqual(DomovyUi.layersOf('tajne3', 'den'), DomovyUi.layersOf('tajne1', 'den'));
    for (const [id, key] of [...Nest.DOMOV_IDS.map(d => [d, d]), ['tajne1', 'tajne'], ['tajne21', 'tunka']]) {
        for (const [type, list, tods] of DomovyUi.SCENE[key]) {
            assert.ok(DomovyUi.AMB_TYPES.includes(type), `${id}: ${type}`);
            if (tods) for (const tod of tods.split(' ')) assert.ok(DomovyUi.TODS.includes(tod), `${id}: ${tods}`);
            for (const p of list) {
                assert.equal(p.length, DomovyUi.AMB[type].box ? 4 : 2, `${id} ${type}: plocha nebo tečka`);
                assert.ok(p[0] >= -0.2 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1, `${id} ${type}: ${p}`);
            }
        }
        for (const tod of DomovyUi.TODS) {
            const html = DomovyUi.sceneHtml(id, tod, at);
            assert.match(html, new RegExp(`data-nest-scene="${id}-${tod}"`));
            assert.match(html, /class="hn-amb /);
            assert.doesNotMatch(html, /style=/, `${id}: CSP bez inline stylů`);
            const layers = DomovyUi.layersOf(id, tod);
            assert.ok(layers.length >= 1, `${id} ${tod}: aspoň jedna vrstva`);
            for (const [type] of layers) assert.ok(html.includes(DomovyUi.AMB[type].cls.split(' ')[0]), `${id} ${tod}: ${type}`);
            assert.ok((html.match(/data-at=/g) || []).length >= 3, `${id} ${tod}`);
        }
    }
    // Paprsky jen ve dne, světlušky jen za soumraku a v noci
    for (const id of [...Nest.DOMOV_IDS, 'tajne1']) {
        assert.ok(!DomovyUi.layersOf(id, 'noc').some(([type]) => type === 'ray'), `${id}: v noci bez slunce`);
        assert.ok(!DomovyUi.layersOf(id, 'den').some(([type]) => type === 'firefly'), `${id}: ve dne bez světlušek`);
    }
    assert.match(DomovyUi.sceneHtml('sluj', 'soumrak', at), /hn-star hn-star-warm/);
    assert.equal(DomovyUi.sceneHtml('nest', 'den', at), '');
    // Třídy pohybu jsou v CSS a stojí při „omezit pohyb“ (animace jen v bloku no-preference)
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'input.css'), 'utf8');
    // Blok animací domovů: jediný blok @media (prefers-reduced-motion: no-preference), který animuje .hn-dm-ember
    const start = css.lastIndexOf('@media (prefers-reduced-motion: no-preference) {', css.indexOf('.hn-dm-ember { animation:'));
    const block = css.slice(start, css.indexOf('\n}', start));
    for (const cls of ['hn-dm-ember', 'hn-dm-pollen', 'hn-dm-mist', 'hn-dm-drop', 'hn-dm-crystal']) {
        assert.ok(css.includes(`.${cls} {`), cls);
        assert.ok(block.includes(`.${cls} { animation:`), `${cls}: pohyb jen bez omezení`);
        assert.ok(!css.slice(0, start).includes(`.${cls} { animation:`) && !css.slice(start + block.length).includes(`.${cls} { animation:`), `${cls}: animace jen v bloku bez omezení`);
    }
    // Třídy převzaté z dubu (paprsky, měsíční svit, záře, světlušky, třpyt, prach) mají pohyb taky jen bez omezení
    for (const cls of ['hn-ray', 'hn-moonlight', 'hn-flicker', 'hn-firefly', 'hn-star', 'hn-mote']) {
        assert.match(css, new RegExp(`@media \\(prefers-reduced-motion: no-preference\\) \\{[^@]*\\.${cls}[ ,][^@]*animation`), cls);
    }
});

test('přední okraj a výzdoba domova: výřez vrstvy -predek.webp podle obrázku, ozdoby kolem pelíšku jen na pozicích domova', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const ROOT = path.join(__dirname, '..');
    // Výřez v pixelech pozadí 1080 × 1912 = rozměr souboru vrstvy (hlídá i tests/hnizdo-art.test.js), na obrazovce ve zlomcích pozadí
    assert.deepEqual(Object.keys(DomovyUi.FRONT_PX).sort(), [...Nest.DOMOV_IDS, 'tajne', 'tunka'].sort());
    const [x0, y0, x1, y1] = DomovyUi.FRONT_PX.kra;
    assert.deepEqual(DomovyUi.frontBox('kra'), [x0 / 1080, y0 / 1912, (x1 - x0) / 1080, (y1 - y0) / 1912]);
    for (const id of [...Nest.DOMOV_IDS, 'tajne']) {
        const [fx, fy, fw, fh] = DomovyUi.frontBox(id === 'tajne' ? 'tajne1' : id);
        // Přední vrstva začíná kousek nad nohama tvora (okraj pelíšku, u zídky kraj horní desky; nohy v 1147 px pozadí, v pelíšku
        // o BED_PX níž, na zídce o BED_Y výš), u rovných ploch až pod nimi (hrana pod stínem), a sahá aspoň 100 px pod nohy
        const feet = 1147 + DomovyUi.BED_PX[id] + (DomovyUi.BED_Y[id] || 0);
        assert.ok(fx >= 0 && fx + fw <= 1 && fy * 1912 > feet - 130 && fy * 1912 < feet + 100 && (fy + fh) * 1912 >= feet + 100 && fy + fh < 0.71,
            `${id}: ${DomovyUi.FRONT_PX[id]}, nohy ${feet}`);
    }
    const front = DomovyUi.frontHtml('kra', 'noc', at);
    assert.match(front, new RegExp(`src="icons/hnizdo/domov-kra-noc-predek\\.webp\\?v=${x0}-${y0}-${x1}-${y1}"`));
    assert.match(front, /data-nest-scene="front"/);
    assert.doesNotMatch(front, /style=/);
    // Nový domov bez obrázků: vrstva přes celé pozadí a ozdoby jako v dubu
    assert.deepEqual(DomovyUi.frontBox('neznamy'), [0, 0, 1, 1]);
    assert.deepEqual(DomovyUi.decoSlots('neznamy').sort(), [...Nest.DECO_SLOTS].sort());
    // Tajemné hnízdo se nezdobí (vejce v něm jen čeká na vylíhnutí)
    assert.deepEqual(DomovyUi.decoSlots('tajne1'), []);
    for (const id of Nest.DOMOV_IDS) {
        const spots = DomovyUi.decoAt(id);
        assert.ok(!spots.nahore, `${id}: bez pozice nahoře`);
        assert.deepEqual(Object.keys(spots).sort(), (id === 'utes' ? ['mech-l', 'vlevo', 'vpravo'] : ['mech-l', 'mech-r', 'vlevo', 'vpravo']), id);
        for (const [slot, [x, y, w, h]] of Object.entries(spots)) {
            assert.ok(x >= 0 && y >= 0 && x + w <= 1 && y + h <= 1, `${id} ${slot}`);
            assert.ok(Nest.DECO_SLOTS.includes(slot), slot);
        }
    }
    // Obrázky jsou hotové: scéna domova místo skalního výklenku, všechny soubory existují a jsou v předběžné mezipaměti sw.js
    assert.equal(Nest.sceneArt('jezirko', 'den'), `${Nest.ART}/domov-jezirko-den.webp`);
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const id of [...Nest.DOMOV_IDS, 'tajne1', 'tajne24']) {
        assert.ok(Nest.domovArtReady(id), id);
        for (const tod of DomovyUi.TODS) {
            for (const file of [Nest.sceneArt(id, tod), Nest.domovFront(id, tod)]) assert.ok(fs.existsSync(path.join(ROOT, file.split('?')[0])), file);
        }
    }
    // Obrázky domovů se stáhnou až při použití jako ostatní obrázky Hnízda (v předběžné mezipaměti nejsou)
    assert.doesNotMatch(sw, /icons\/hnizdo\/domov-/);
    // Výzdoba nabídne v domově jen jeho pozice, ozdobu bez místa (vlaječky nahoře) nekreslí
    const src = readSource('nest-ui.js');
    assert.match(src, /DomovyUi\.decoSlots\(place\)/);
    assert.match(src, /list\.filter\(d => spots\[d\.slot\]\)/);
});

test('cedulky míst: kolik se vejde do výšky scény, jinak přednost mají místa, kde dnes něco čeká, a dole Všechna místa', () => {
    const places = ['nest', 'lipa', 'skala', 'krmitko'];
    assert.deepEqual(DomovyUi.pickPlaques(places, 'nest', () => false), { show: ['lipa', 'skala', 'krmitko'], more: 0 });
    const many = ['nest', 'lipa', 'pravek', 'jezirko', 'sluj'];
    assert.deepEqual(DomovyUi.pickPlaques(many, 'nest', () => false), { show: ['lipa', 'pravek'], more: 2 });
    assert.deepEqual(DomovyUi.pickPlaques(many, 'nest', (p) => p === 'sluj'), { show: ['lipa', 'sluj'], more: 2 });
    assert.deepEqual(DomovyUi.pickPlaques(many, 'sluj', (p) => p === 'jezirko'), { show: ['nest', 'jezirko'], more: 2 });
    // Vyšší scéna = víc cedulek (44 px a mezera 6 px, dole zůstane místo pro Foťák a Víc), nejméně tři; balíček karet jednu ubere
    assert.deepEqual(DomovyUi.pickPlaques(many, 'nest', () => false, 4), { show: ['lipa', 'pravek', 'jezirko', 'sluj'], more: 0 });
    assert.equal(DomovyUi.plaqueRoom(150), 3);
    assert.equal(DomovyUi.plaqueRoom(480), 8);
    assert.equal(DomovyUi.plaqueRoom(480, 1), 7);
    for (let height = 270; height < 900; height += 7) {
        const room = DomovyUi.plaqueRoom(height);
        assert.ok(8 + room * 44 + (room - 1) * 6 <= height - 8 - 44 - 6, `výška ${height}: ${room} cedulek končí nad tlačítky dole`);
    }
    // Ovladač: tečky nanejvýš pro 7 míst, jinak pořadí „3/9“; příprava kopií míst pro posun jen pro pár míst
    const src = readSource('nest-ui.js');
    assert.match(src, /data-place-count/);
    assert.match(src, /PRE_MAX = 4/);
    assert.match(src, /'nest-places':/);
});

test('prázdný domov: mládě od babičky, dospělý z lesa, mladý host z hnízda, jinak kdo tu bydlí; o vejcích nemluví nikdy', () => {
    // Axolotl vyrostl a odešel do lesa: jezírko je prázdné, ale hráč ho má
    let { s } = grownAway('axolotl');
    assert.equal(Nest.homeId(s, 'jezirko'), '');
    assert.ok(Nest.domovShown(s, 'jezirko'));
    const head = (title, sub) => `<h1>${title}</h1><p>${sub}</p>`;
    const layers = { tod: 'den', under: '<img data-under>', over: '<span data-over></span>' };
    let api = ui({ state: s });
    let html = api.emptyHtml(s, 'jezirko', head, layers, 'root');
    assert.match(html, /data-nest-domov="jezirko"/);
    assert.match(html, /Nikdo tu teď nebydlí/);
    assert.match(html, /data-action="nest-bring"/, 'dospělý axolotl jde vzít ze Sovího lesa');
    assert.doesNotMatch(html, /style=|…|\.\.\./);
    // Vejce axolotla a kachny (host) ve skladu: domov vypadá stejně jako bez nich, jinak by prozradil, kdo se vylíhne
    s = Nest.devGive(s, D, { eggs: [{ s: 'ovalne-hladke', sp: 'kachna' }, { s: shapeOf('axolotl') }] }, 14).state;
    assert.equal(Nest.stored(s).filter(key => ['kachna', 'axolotl'].includes(s.c[key].sp)).length, 2);
    api = ui({ state: s });
    assert.equal(api.emptyHtml(s, 'jezirko', head, layers, 'root'), html);
    assert.deepEqual(api.eligible(s, 'jezirko'), []);
    // Mladá kachna čeká u babičky: jde vzít sem
    const duck = Nest.stored(s).find(key => s.c[key].sp === 'kachna');
    const kid = Nest.parse({ ...s, c: { ...s.c, [duck]: { ...s.c[duck], w: 'wait', st: '', hatched: D } } });
    assert.deepEqual(Nest.waiting(kid), [duck]);
    html = ui({ state: kid }).emptyHtml(kid, 'jezirko', head, layers, 'root');
    assert.match(html, /U babičky sovy čeká 1 mládě, které sem patří\./);
    assert.match(html, /Vzít od babičky \(1\)/);
    assert.match(html, /data-action="nest-pick-egg" data-place="jezirko"/);
    // Domov bez ničeho: popis a kdo se sem hodí
    const { s: grown, id: id2 } = grownAway('albatros');
    const released = Nest.release(grown, id2, D, 14);
    assert.ok(released.ok, released.reason);
    // Albatros vypuštěný do divočiny: vzpomínka zůstává, domov taky
    assert.ok(Nest.domovShown(released.state, 'utes'));
    const html2 = ui({ state: released.state }).emptyHtml(released.state, 'utes', head, layers, 'root');
    assert.match(html2, /Z tvorů, které znáš, sem patří albatros\. Až se ti vylíhne mládě, které sem patří, nastěhuje se rovnou sem\./);
    // Tvory, které hráč ještě nepotkal, prázdný domov neprozradí (oddíl 164)
    assert.doesNotMatch(html2, /papuchalk|alkoun/i);
    // Domov jen pro jeden druh (přání hráče 23. 12. 2026: dřív „Až přijde další vejce, půjde rovnou sem.“)
    const dragon = grownAway('dracek');
    const gone = Nest.release(dragon.s, dragon.id, D, 14).state;
    assert.match(ui({ state: gone }).emptyHtml(gone, 'sluj', head, layers, 'root'), /Z tvorů, které znáš, sem patří dráček\. Až se ti vylíhne mládě/);
    assert.doesNotMatch(html2, /data-action="nest-/);
});

test('karta oblíbené péče, přestěhování hosta a novinka o stěhování', () => {
    const api = ui();
    const card = api.careCard({ id: 'domov', label: 'Zaplavat si', icon: 'waves', today: false, feathers: 2 });
    assert.deepEqual([card.kind, card.need, card.name, card.icon, card.ready, card.free, card.effect], ['extra', 'domov', 'Zaplavat si', 'waves', true, true, 'Oblíbené']);
    assert.match(card.say, /2 peříčka/);
    assert.equal(api.careCard({ id: 'domov', label: 'Zaplavat si', icon: 'waves', today: true }).effect, 'Znovu pro radost');
    assert.equal(api.careCard({ id: 'domov', label: 'Zaplavat si', icon: 'waves', today: true }).ready, true);
    // Host: kachna v hnízdě, hráč má volné jezírko (axolotl v lese) → Přestěhovat do jezírka a zpátky do hnízda
    let { s } = grownAway('axolotl');
    s = Nest.devGive(s, D, { eggs: [{ s: 'ovalne-hladke', sp: 'kachna' }] }, 14).state;
    const duck = Nest.stored(s).find(key => s.c[key].sp === 'kachna');
    const put = Nest.moveToNest(s, duck, D, 15);
    assert.ok(put.ok, put.reason);
    assert.equal(put.place, 'tajne1', 'vejce se známým druhem se zahřívá v Tajemném hnízdě');
    const egg = ui({ state: put.state });
    assert.equal(egg.moveOption(put.state, duck), null, 'vejce se nestěhuje, nabídka by domov prozradila');
    const born = Nest.hatch(Nest.devPhase(put.state, D, 'ready', 16, 'tajne1').state, D, 'Kačka', 17, 'tajne1');
    s = born.state;
    assert.equal(Nest.homeId(s, 'jezirko'), duck, 'mládě jde rovnou do získaného jezírka');
    const m = ui({ state: s });
    // Mladá kachna na strom nepatří: do hnízda se nenabídne ani nepřestěhuje (oddíl 164)
    assert.equal(m.moveOption(s, duck), null);
    m.moveHome(duck, 'nest');
    assert.equal(m.state().c[duck].w, 'jezirko');
    // Speciální tvor se stěhuje sám (settle): novinka jednou větou
    const news = m.news(m.state(), [{ kind: 'domov-move', id: duck, from: 'nest', to: 'jezirko' }, { kind: 'adult', id: duck }]);
    assert.match(news, /^Kačka teď bydlí v lesním jezírku\.$/);
    // Vejce ze starší verze se do Tajemného hnízda přesune potichu
    assert.equal(egg.news(put.state, [{ kind: 'domov-move', id: duck, from: 'jezirko', to: 'tajne1' }]), '');
    assert.equal(m.homeAt('kra'), 'na ledové kře v Hnízdě');
    assert.equal(m.homeAt('tajne2'), 'v Tajemném hnízdě');
    assert.equal(m.homeAt('sklad'), 've skladu v Hnízdě');
});


// Hlášení hráče 22. 12. 2026 (louka, šev přes list pod vejcem i pod dospělou ruměnicí): po novém výřezu přední vrstvy (FRONT_PX louka
// 1153–1260 → 1242–1300, přegenerovaný soubor 800 × 107 → 800 × 58) dal service worker starý soubor z mezipaměti obrázků a hra ho
// vtěsnala do nového výřezu. Adresa vrstvy proto nese výřez (?v=x0-y0-x1-y1) a service worker ji hledá přesně (tests/sw.test.js);
// stejnou adresu má scéna, fotka i tapeta Čistého dne, a krmítko podle svého KRM_FRONT.
test('přední vrstva: adresa nese výřez, nový výřez = nová adresa (scéna, fotka, tapeta i krmítko)', () => {
    for (const id of Nest.DOMOV_IDS) {
        for (const tod of DomovyUi.TODS) {
            const src = DomovyUi.frontSrc(id, tod);
            assert.equal(src, `${Nest.domovFront(id, tod)}?v=${DomovyUi.FRONT_PX[id].join('-')}`, `${id} ${tod}`);
            assert.ok(DomovyUi.frontHtml(id, tod, at).includes(`src="${src}"`), `${id} ${tod}: scéna`);
        }
    }
    assert.equal(DomovyUi.frontSrc('neznamy', 'den'), Nest.domovFront('neznamy', 'den'), 'domov bez výřezu: soubor bez otisku');
    const ui = readSource('nest-ui.js');
    assert.match(ui, /krmitko-\$\{tod\}-predek\.webp\?v=\$\{KRM_FRONT\.join\('-'\)\}/, 'krmítko ve scéně');
    const stavba = readSource('nest-stavba-ui.js');
    assert.match(stavba, /krmitko-\$\{tod\}-predek\.webp\?v=\$\{Photo\.KRM_FRONT\.join\('-'\)\}/, 'krmítko na fotce');
    assert.match(stavba, /DomovyUi\.frontSrc\(place, tod\)/, 'domov na fotce');
    const tapeta = readSource('cisty-den-tapeta.js');
    assert.match(tapeta, /krmitko-\$\{tod\}-predek\.webp\?v=\$\{KRM_FRONT\.join\('-'\)\}/, 'krmítko na tapetě');
    assert.match(tapeta, /D\.frontSrc\(place, tod\)/, 'domov na tapetě');
    // Krmítko: scéna, fotka i tapeta mají stejný výřez (jinak by každá chtěla jiný soubor)
    const box = (text) => text.match(/const KRM_FRONT = \[(\d+), (\d+), (\d+), (\d+)\];/).slice(1).map(Number);
    assert.deepEqual(box(tapeta), box(ui));
    assert.deepEqual(box(readSource('nest-photo.js')), box(ui));
});

// Zážitky v záložce Užít si (docs/obrazky/131-ikony-zazitku.md): každé mládě v každém domově, kde může bydlet, má svůj obrázek
test('zážitky: každý domov i host má existující obrázek', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const file = (name) => path.join(__dirname, '..', 'icons', 'hnizdo', `${name}.webp`);
    const used = new Set(['zazitek-pomazlit', 'zazitek-pohladit']);
    for (const sp of Object.keys(Nest.SPECIES)) {
        for (const w of Nest.DOMOV_IDS) {
            const care = Nest.careOf({ hatched: D, sp, w, gn: 0, grown: [], boost: [], done: {} });
            if (!care || !care.art) continue;
            used.add(care.art);
            assert.ok(fs.existsSync(file(care.art)), `${sp} v ${w}: ${care.art}`);
        }
    }
    const all = fs.readdirSync(path.dirname(file('x'))).filter(name => /^zazitek-.+\.webp$/.test(name)).map(name => name.slice(0, -5));
    assert.deepEqual(all.filter(name => !used.has(name)), [], 'žádný obrázek není navíc');
});
