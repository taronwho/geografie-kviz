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
// Hráč s domovem: super vzácné vejce speciálního tvora vložené rovnou do domova
const withDomov = (sp, day = D) => {
    const s = Nest.devEgg(Nest.devEmpty(fresh(day), day, 10).state, day, { s: shapeOf(sp) }, 11).state;
    return { s, id: Nest.homeId(s, Nest.homeOf(sp)) };
};
// Tvor v domově dospěje a odejde do Sovího lesa: domov zůstane hráči, ale je prázdný
const grownAway = (sp) => {
    const { s, id } = withDomov(sp);
    const grown = Nest.devPhase(s, D, 5, 12, Nest.homeOf(sp)).state;
    return { s: Nest.sendToForest(grown, id, D, 13).state, id };
};

test('živé prostředí: každý domov má vrstvu s typy z tabulky, polohy přes data-at, bez inline stylů a za soumraku teplý třpyt', () => {
    for (const id of Nest.DOMOV_IDS) {
        for (const tod of ['den', 'soumrak', 'noc']) {
            const html = DomovyUi.sceneHtml(id, tod, at);
            assert.match(html, new RegExp(`data-nest-scene="${id}-${tod}"`));
            assert.match(html, /class="hn-amb /);
            assert.doesNotMatch(html, /style=/, `${id}: CSP bez inline stylů`);
            for (const type of Nest.DOMOVY[id].amb) assert.ok(html.includes(DomovyUi.AMB[type].cls.split(' ')[0]), `${id}: ${type}`);
            assert.ok((html.match(/data-at=/g) || []).length >= 3, id);
        }
    }
    assert.match(DomovyUi.sceneHtml('sluj', 'soumrak', at), /hn-star hn-star-warm/);
    assert.equal(DomovyUi.sceneHtml('nest', 'den', at), '');
    // Třídy pohybu jsou v CSS a stojí při „omezit pohyb“ (animace jen v bloku no-preference)
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'input.css'), 'utf8');
    // Blok animací domovů: jediný blok @media (prefers-reduced-motion: no-preference), který animuje .hn-dm-ember
    const start = css.lastIndexOf('@media (prefers-reduced-motion: no-preference) {', css.indexOf('.hn-dm-ember { animation:'));
    const block = css.slice(start, css.indexOf('\n}', start));
    for (const cls of ['hn-dm-ember', 'hn-dm-ripple', 'hn-dm-pollen', 'hn-dm-snow', 'hn-dm-mist', 'hn-dm-drop']) {
        assert.ok(css.includes(`.${cls} {`), cls);
        assert.ok(block.includes(`.${cls} { animation:`), `${cls}: pohyb jen bez omezení`);
        assert.ok(!css.slice(0, start).includes(`.${cls} { animation:`) && !css.slice(start + block.length).includes(`.${cls} { animation:`), `${cls}: animace jen v bloku bez omezení`);
    }
});

test('přední okraj a výzdoba domova: vrstva -predek.webp přes celé pozadí, ozdoby kolem pelíšku na všech pozicích', () => {
    assert.deepEqual(DomovyUi.frontBox('kra'), [0, 0, 1, 1]);
    const front = DomovyUi.frontHtml('kra', 'noc', at);
    assert.match(front, /src="icons\/hnizdo\/domov-kra-noc-predek\.webp"/);
    assert.match(front, /data-nest-scene="front"/);
    assert.doesNotMatch(front, /style=/);
    const spots = DomovyUi.decoAt('pravek');
    assert.deepEqual(Object.keys(spots).sort(), [...Nest.DECO_SLOTS].sort());
    for (const [slot, [x, y, w, h]] of Object.entries(spots)) {
        assert.ok(x >= 0 && y >= 0 && x + w <= 1 && y + h <= 1, slot);
        // Ozdoby nejdou přes pelíšek uprostřed (asi 26–74 % šířky) pod horním okrajem: jen nahoře nad tvorem nebo po stranách
        if (slot !== 'nahore') assert.ok(x + w <= 0.27 || x >= 0.73, `${slot} vedle pelíšku`);
        if (slot.startsWith('mech')) assert.ok(y + h >= 0.55 && y <= 0.58, `${slot} na předním okraji`);
    }
    // Dokud obrázky domova nejsou hotové, scéna je skalní výklenek (Nest.sceneArt) a obrázky domovů nejsou v předběžné mezipaměti
    assert.equal(Nest.sceneArt('jezirko', 'den'), `${Nest.ART}/skala-den.webp`);
    const sw = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'sw.js'), 'utf8');
    assert.doesNotMatch(sw, /domov-[a-z]+-(den|soumrak|noc)/);
});

test('cedulky míst: do tří ostatních míst všechna, víc míst = dvě (kde dnes něco čeká, pak podle pořadí) a Všechna místa', () => {
    const places = ['nest', 'lipa', 'skala', 'krmitko'];
    assert.deepEqual(DomovyUi.pickPlaques(places, 'nest', () => false), { show: ['lipa', 'skala', 'krmitko'], more: 0 });
    const many = ['nest', 'lipa', 'pravek', 'jezirko', 'sluj'];
    assert.deepEqual(DomovyUi.pickPlaques(many, 'nest', () => false), { show: ['lipa', 'pravek'], more: 2 });
    assert.deepEqual(DomovyUi.pickPlaques(many, 'nest', (p) => p === 'sluj'), { show: ['lipa', 'sluj'], more: 2 });
    assert.deepEqual(DomovyUi.pickPlaques(many, 'sluj', (p) => p === 'jezirko'), { show: ['nest', 'jezirko'], more: 2 });
    // Ovladač: tečky nanejvýš pro 7 míst, jinak pořadí „3/9“; příprava kopií míst pro posun jen pro pár míst
    const src = readSource('nest-ui.js');
    assert.match(src, /data-place-count/);
    assert.match(src, /PRE_MAX = 4/);
    assert.match(src, /'nest-places':/);
});

test('prázdný domov: vejce ze skladu, která sem patří, dospělý z lesa, mladý host z hnízda, jinak kdo tu bydlí a kdo se sem hodí', () => {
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
    // Kachní vejce se známým druhem ve skladu: patří i sem (host), vloží se ze skladu
    s = Nest.devGive(s, D, { eggs: [{ s: 'ovalne-hladke', sp: 'kachna' }] }, 14).state;
    api = ui({ state: s });
    html = api.emptyHtml(s, 'jezirko', head, layers, 'root');
    assert.match(html, /Ze skladu \(1\)/);
    assert.match(html, /data-action="nest-pick-egg" data-place="jezirko"/);
    assert.deepEqual(api.eligible(s, 'jezirko').length, 1);
    // Domov bez ničeho: popis a kdo se sem hodí
    const { s: grown, id: id2 } = grownAway('albatros');
    const released = Nest.release(grown, id2, D, 14);
    assert.ok(released.ok, released.reason);
    // Albatros vypuštěný do divočiny: vzpomínka zůstává, domov taky
    assert.ok(Nest.domovShown(released.state, 'utes'));
    const html2 = ui({ state: released.state }).emptyHtml(released.state, 'utes', head, layers, 'root');
    assert.match(html2, /Bydlí tu albatros\. Hodí se sem i papuchalk: jeho vejce půjde rovnou sem\./);
    assert.doesNotMatch(html2, /data-action="nest-/);
});

test('karta oblíbené péče, přestěhování hosta a novinka o stěhování', () => {
    const api = ui();
    const card = api.careCard({ id: 'domov', label: 'Zaplavat si', icon: 'waves', today: false, feathers: 2 });
    assert.deepEqual([card.kind, card.need, card.name, card.icon, card.ready, card.free, card.effect], ['extra', 'domov', 'Zaplavat si', 'waves', true, true, 'Oblíbené']);
    assert.match(card.say, /2 peříčka/);
    assert.equal(api.careCard({ id: 'domov', label: 'Zaplavat si', icon: 'waves', today: true }).effect, 'Hotovo');
    // Host: kachna v hnízdě, hráč má volné jezírko (axolotl v lese) → Přestěhovat do jezírka a zpátky do hnízda
    let { s } = grownAway('axolotl');
    s = Nest.devGive(s, D, { eggs: [{ s: 'ovalne-hladke', sp: 'kachna' }] }, 14).state;
    const duck = Nest.stored(s).find(key => s.c[key].sp === 'kachna');
    const put = Nest.moveToNest(s, duck, D, 15);
    assert.ok(put.ok, put.reason);
    s = put.state;
    assert.equal(Nest.homeId(s, 'jezirko'), duck, 'vejce se známým druhem jde rovnou do získaného jezírka');
    const m = ui({ state: s });
    assert.deepEqual(m.moveOption(s, duck), { to: 'nest', title: 'Přestěhovat do hnízda', text: 'Hnízdo v dubu' });
    m.moveHome(duck, 'nest');
    assert.equal(m.state().c[duck].w, 'nest');
    assert.equal(m.went, 'nest');
    assert.equal(m.shown.at(-1), 'Vejce je v hnízdě.');
    assert.deepEqual(m.moveOption(m.state(), duck), { to: 'jezirko', title: 'Přestěhovat', text: 'Do jezírka' });
    // Speciální tvor se stěhuje sám (settle): novinka jednou větou
    const news = m.news(m.state(), [{ kind: 'domov-move', id: duck, from: 'nest', to: 'jezirko' }, { kind: 'adult', id: duck }]);
    assert.equal(news, 'Vejce se přestěhovalo do jezírka.');
    assert.equal(m.hatchMoved('prales'), 'Mládě se přestěhovalo do deštného pralesa.');
    assert.equal(m.homeAt('kra'), 'na ledové kře v Hnízdě');
    assert.equal(m.homeAt('sklad'), 've skladu v Hnízdě');
});
