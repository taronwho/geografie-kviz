// Ozdoby hnízda ve scéně (docs/sovicka/204-ozdoby-ve-scene.md): místa podle obrázků, vlastní podoba do scény, vánek a klepnutí
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Nest = require('../nest.js');
const Mista = require('../nest-ozdoby-mista.js');
const ROOT = path.join(__dirname, '..');
const at = (...b) => `data-at="${b}"`;

test('každá ozdoba má podobu do scény a pozadí s ní nepoužije obrázek z Tržnice', () => {
    for (const id of [...Nest.DECO_IDS, 'hul', 'pata', 'vetrnik-vrtulka']) assert.ok(fs.existsSync(path.join(ROOT, `icons/hnizdo/scena-${id}.webp`)), id);
    const html = Mista.html('nest', Nest.DECO_IDS.map(id => ({ id, slot: Nest.ITEMS[id].deco[0] })), { art: 'icons/hnizdo', at });
    for (const id of Nest.DECO_IDS) assert.match(html, new RegExp(`scena-${id}\\.webp`));
    assert.doesNotMatch(html, /predmet-|style=/);
});

test('každé místo má vlastní souřadnice, vše se vejde do obrázku a hůl stojí jen tam, kde věc nemá kde viset', () => {
    for (const id of ['nest', 'skala', 'krmitko', ...Nest.DOMOV_IDS]) {
        assert.ok(Mista.MISTA[id], id);
        for (const [slot, m] of Object.entries(Mista.mista(id))) {
            for (const [x, y, w, h] of [m.box, m.hul].filter(Boolean)) assert.ok(x >= -0.003 && y >= 0 && x + w <= 1.004 && y + h <= 1, `${id} ${slot} ${[x, y, w, h]}`);
            if (m.hul) assert.ok(['vlevo', 'vpravo'].includes(slot) && m.pata, `${id} ${slot}`);
        }
    }
    assert.ok(Mista.mista('louka').vlevo.hul, 'na louce není na co pověsit');
    assert.ok(!Mista.mista('nest').vlevo.hul, 'v dubu visí na kůře');
    assert.doesNotMatch(Mista.html('duny', [{ id: 'dyne', slot: 'mech-l' }], { art: 'a', at }), /scena-pata/, 'v písku neroste tráva');
});

test('každá ozdoba na klepnutí nějak odpoví, při omezeném pohybu zůstane stát', () => {
    for (const id of Nest.DECO_IDS) assert.ok(id === 'vetrnik' || Mista.KLEPNUTI[Mista.POHYB[id] || 'stoji'], id);
    assert.equal(Mista.klepni({ dataset: { slot: 'vlevo' }, closest: () => ({ querySelector: () => ({ dataset: { deco: 'venecek' } }) }) }, true), '');
    const css = fs.readFileSync(path.join(ROOT, 'src/input.css'), 'utf8');
    for (const kind of ['houpe', 'vlni', 'toci', 'klati-kvet']) assert.match(css, new RegExp(`no-preference\\) \\{[^@]*\\.hn-deco-${kind} \\{ animation`));
});

test('každý tvor, který není sova, má v nápovědě „Táhni na“ svoje jméno', () => {
    const ui = fs.readFileSync(path.join(ROOT, 'nest-ui.js'), 'utf8');
    const names = ui.match(/const ACC = \{([\s\S]*?)\};/)[1];
    for (const [id, sp] of Object.entries(Nest.SPECIES)) if (sp.paint && !/S[oý]v|sov[ay]|Kulíš|Pušt|Kalous|Výr |Výreč/.test(sp.name)) assert.match(names, new RegExp(`\\b${id}: '`), id);
});
