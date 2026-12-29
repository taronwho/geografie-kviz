// Animace zážitku ze záložky Užít si (nest-zazitek-ui.js, docs/sovicka/172-animace-zazitku.md) bez prohlížeče: které zážitky ji mají,
// předpisy typů (časy, polohy, zvuky) a rozměry scény pro všechny druhy a fáze na malém i velkém telefonu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Z = require('../nest-zazitek-ui.js');
const Nest = require('../nest.js');

const ROOT = path.join(__dirname, '..');
const D = '2027-01-13';
const young = (sp, w) => ({ hatched: D, sp, w, gn: 0, grown: [], boost: [], done: {} });
// Všichni, kdo mají zážitek s animací: [druh, místo, zážitek]
const all = [];
for (const w of Nest.DOMOV_IDS) for (const sp of Object.keys(Nest.SPECIES)) {
    const care = Nest.careOf(young(sp, w));
    const z = care && Z.zazitekOf(care.art, sp);
    if (z) all.push([sp, w, z, care]);
}

test('Animaci má koupání a pobyt ve vodě, ostatní zážitky jsou beze změny', () => {
    const who = {};
    for (const [sp, w, , care] of all) (who[`${w}: ${care.label}`] = who[`${w}: ${care.label}`] || []).push(sp);
    for (const key of Object.keys(who)) who[key].sort();
    assert.deepEqual(who, {
        'jezirko: Zaplavat si': ['axolotl', 'kachna', 'labut', 'mlok', 'vazka'],
        'laguna: Zabrouzdat si v mělčině': ['chobotnice', 'kareta', 'konik', 'plamenak', 'zelvicka'],
        'potok: Zalovit v potoce': ['ptakopysk'],
        'utes: Ponořit se do vln': ['alkoun'],
        'tun: Prohledat oblázky': ['koi', 'krevetka']
    });
    assert.equal(Z.zazitekOf('zazitek-louka', 'beruska'), null);
    assert.equal(Z.zazitekOf('zazitek-prales', 'kakadu'), null);
    assert.equal(Z.zazitekOf('constructor', 'kachna'), null);
    assert.equal(Z.zazitekOf(undefined, 'kachna'), null);
});

test('Předpisy: časy jdou po sobě, vejdou se do délky, celá 3 až 4 s, krátká 1 až 1,5 s', () => {
    const DRUHY = ['strik', 'kruhy', 'kapky', 'bubliny', 'pisek'];
    for (const [sp, , z] of all) for (const podoba of ['cela', 'kratka', 'klid']) for (const peri of [true, false]) {
        const plan = Z.planOf(z, podoba, { peri, kridla: peri });
        const label = `${sp} ${podoba}`;
        if (podoba === 'cela') assert.ok(plan.ms >= 3000 && plan.ms <= 4000, label);
        if (podoba === 'kratka') assert.ok(plan.ms >= 1000 && plan.ms <= 1500, label);
        const times = plan.tvor.map(([t]) => t);
        assert.equal(times[0], 0, label);
        assert.equal(times[times.length - 1], plan.ms, label);
        times.forEach((t, i) => assert.ok(!i || t > times[i - 1], `${label}: ${times[i - 1]} → ${t}`));
        for (const [a, b] of [...plan.oci, ...plan.kridla]) assert.ok(a < b && b <= plan.ms, label);
        for (const list of [plan.oci, plan.kridla]) list.forEach(([a], i) => assert.ok(!i || a >= list[i - 1][1], `${label}: úseky se nepřekrývají`));
        for (const [t, kind, sila] of plan.castice) assert.ok(t >= 0 && t < plan.ms && DRUHY.includes(kind) && sila > 0, label);
        for (const [t, name] of plan.zvuky) assert.ok(t < plan.ms && /^(hnizdo|pohyb)-[a-z]+$/.test(name), label);
        // Konec je vždy spokojený výraz
        assert.equal(plan.oci[plan.oci.length - 1][2], 'stastne', label);
        assert.equal(plan.oci[plan.oci.length - 1][1], plan.ms, label);
        // Klidná podoba se nehýbe a nic nestříká
        if (podoba === 'klid') { assert.equal(new Set(plan.tvor.map(([, p]) => JSON.stringify(p))).size, 1); assert.equal(plan.castice.length, 0); assert.equal(plan.kamera, null); }
    }
});

test('Zvuky animace jsou vybrané nahrávky z oddílu 96', () => {
    const file = path.join(ROOT, 'nest-hlasy.js');
    const names = new Set(all.flatMap(([, , z]) => ['cela', 'kratka', 'klid'].flatMap(p => [true, false].flatMap(peri => Z.planOf(z, p, { peri }).zvuky.map(([, name]) => name)))));
    assert.deepEqual([...names].sort(), ['hnizdo-koupel', 'hnizdo-kridla', 'pohyb-bublinky', 'pohyb-splouch']);
    // Seznam nahrávek přijde s větví zvuků; jakmile v aplikaci je, musí v něm všechny být
    if (fs.existsSync(file)) for (const name of names) assert.ok(require(file).FILES[name], name);
});

test('Rozměry: voda uprostřed záběru, pozadí kryje scénu, tvor celý v záběru, skok začíná na jeho místě', () => {
    const body = { l: 0.12, t: 0.1, r: 0.88, b: 0.9 };
    for (const [w, h] of [[336, 230], [336, 330], [366, 440], [600, 380], [900, 420]]) for (const [sp, , z] of all) for (let phase = 1; phase <= 5; phase++) for (const shape of [body, { l: 0.36, t: 0.44, r: 0.66, b: 0.9 }, { l: 0.05, t: 0.5, r: 0.95, b: 0.9 }]) {
        const voda = Z.TYPY[z.typ].voda;
        const doma = { x: w * 0.3, y: h * 0.1, size: h * 0.5 };
        const g = Z.layout({ w, h, misto: z.misto, ponor: z.ponor, phase, body: shape, voda, doma });
        const label = `${sp} ${phase} ${w}×${h} ${JSON.stringify(g)}`;
        assert.ok(g.left <= 0.01 && g.top <= 0.01 && g.left + g.Wz >= w - 0.01 && g.top + g.Hz >= h - 0.01, `pozadí kryje: ${label}`);
        const x = g.left + g.vx, y = g.top + g.vy;
        assert.ok(x > w * 0.3 && x < w * 0.7, `voda uprostřed: ${label}`);
        assert.ok(y > h * 0.4 && y < h * 0.95, `hladina: ${label}`);
        const l = g.left + g.box.left + shape.l * g.box.size, r = l + g.tw, t = g.top + g.box.top + shape.t * g.box.size;
        assert.ok(l > 0 && r < w && t > 0, `tvor v záběru: ${label}`);
        assert.ok(Math.abs((l + r) / 2 - x) < 0.5, `tvor uprostřed vody: ${label}`);
        // Začátek celé animace: stejné místo i velikost jako tvor ve scéně
        const cx = (g.box.left + g.origin[0] * g.box.size + g.start.x) * g.wide.s + g.wide.x + g.left;
        assert.ok(Math.abs(cx - (doma.x + g.origin[0] * doma.size)) < 0.5, `začátek: ${label}`);
        assert.ok(Math.abs(g.start.s * g.box.size * g.wide.s - doma.size) < 0.5, `velikost na začátku: ${label}`);
        for (const podoba of ['cela', 'kratka', 'klid']) {
            const frames = Z.tvorFrames(g, Z.planOf(z, podoba, {}));
            assert.ok(frames.every(f => f.offset >= 0 && f.offset <= 1 && !/NaN|Infinity/.test(f.transform)), label);
        }
    }
});

test('Voda zakryje tvora až ve skoku, když je celý nad hladinou', () => {
    for (const [sp, , z] of all.filter(([, , x]) => Z.TYPY[x.typ].voda)) {
        const plan = Z.planOf(z, 'cela', {});
        const top = plan.tvor.find(([t]) => t === plan.hladina);
        assert.ok(top && top[1].nad > 0, sp);
    }
});

test('Úseky vrstvy: střih i prolnutí mají rostoucí časy a správný konec', () => {
    const frames = Z.spanFrames([[100, 300], [500, 1000]], 1000, 50);
    frames.forEach((f, i) => assert.ok(!i || f.offset >= frames[i - 1].offset));
    assert.equal(frames[0].opacity, 0);
    assert.equal(frames[frames.length - 1].opacity, 1);
    assert.equal(Z.spanFrames([[0, 400]], 1000)[0].opacity, 1);
    assert.equal(Z.spanFrames([], 1000).every(f => f.opacity === 0), true);
});

test('Bez scény, bez zážitku i při chybě play jen vrátí false a nic nevyhodí', () => {
    const writes = [];
    const base = { Nest, calm: () => false, cut: () => '', deps: { readJson: () => '', writeJson: (...a) => writes.push(a) }, img: () => '', sceneMask: (x) => x, sound: () => {}, tint: () => {}, today: () => D };
    const c = { ...young('axolotl', 'jezirko'), id: 'a' };
    assert.equal(Z.create({ ...base, root: () => null }).play(c, 'jezirko'), false);
    assert.equal(Z.create({ ...base, root: () => ({ querySelector: () => ({ animate() {}, querySelector() { throw new Error('x'); } }) }) }).play(c, 'jezirko'), false);
    assert.equal(Z.create({ ...base, root: () => { throw new Error('x'); } }).play({ ...young('beruska', 'louka') }, 'louka'), false);
    assert.equal(writes.length, 0, 'nespuštěná animace nespotřebuje dnešní celou podobu');
    const ui = Z.create({ ...base, root: () => null });
    ui.keep('jezirko'); ui.skip(); ui.stop();
    assert.equal(ui.running(), false);
});
