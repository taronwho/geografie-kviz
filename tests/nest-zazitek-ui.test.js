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

test('Animaci má voda, vítr ve větvích, květy, déšť a vyhřívání, ostatní zážitky jsou beze změny', () => {
    const who = {};
    for (const [sp, w, , care] of all) (who[`${w}: ${care.label}`] = who[`${w}: ${care.label}`] || []).push(sp);
    for (const key of Object.keys(who)) who[key].sort();
    assert.deepEqual(who, {
        'jezirko: Zaplavat si': ['axolotl', 'kachna', 'labut', 'mandarinka', 'mlok', 'rosnicka', 'vazka'],
        'laguna: Zabrouzdat si v mělčině': ['chobotnice', 'kareta', 'konik', 'plamenak'],
        'potok: Zalovit v potoce': ['ptakopysk'],
        'utes: Ponořit se do vln': ['alkoun', 'tlustozoby'],
        'tun: Prohledat oblázky': ['koi', 'krevetka'],
        'koruna: Houpat se ve větru': ['brkoslav', 'cetie', 'cizek', 'dlask', 'drozd', 'havran', 'holub', 'kane', 'kolibrik', 'kos', 'kralicek', 'krivka', 'krkavec', 'mlynarik', 'orel', 'penkava', 'sojka', 'spacek', 'stehlik', 'straka', 'strizlik', 'zluva', 'zvonek'],
        'louka: Poletovat mezi květy': ['stehlik'],
        'louka: Prolézt se po květech': ['beruska', 'rumenice', 'snek', 'svetluska'],
        'prales: Osvěžit se v dešti': ['barvirska', 'chameleon', 'dvoubarva', 'golias', 'kakadu', 'kvesal', 'leguan', 'rohatka', 'strasna', 'tarantule', 'trojbarva'],
        'zidka: Vyhřát se na kameni': ['cervenka', 'jesterka', 'uzovka']
    });
    assert.equal(Z.zazitekOf('zazitek-savana', 'pstros'), null);
    assert.equal(Z.zazitekOf('zazitek-pravek', 'raptor'), null);
    assert.equal(Z.zazitekOf('constructor', 'kachna'), null);
    assert.equal(Z.zazitekOf(undefined, 'kachna'), null);
});

test('Předpisy: časy jdou po sobě, vejdou se do délky, celá 3 až 4 s, krátká 1 až 1,5 s', () => {
    const DRUHY = ['strik', 'kruhy', 'kapky', 'bubliny', 'pisek', 'listi', 'vanek', 'pyl', 'cakance', 'zar'];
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
        for (const [t, name] of plan.zvuky) assert.ok(t < plan.ms && /^(hnizdo|pohyb|hlas|zazitek)-[a-z]+$/.test(name), label);
        for (const usek of [plan.dest, plan.slunce].filter(Boolean)) assert.ok(usek[0] < usek[1] && usek[1] <= plan.ms, label);
        if (plan.vetev) { assert.equal(plan.vetev[0][0], 0, label); assert.equal(plan.vetev[plan.vetev.length - 1][0], plan.ms, label); plan.vetev.forEach(([t, v], i) => assert.ok(Math.abs(v) <= 1 && (!i || t > plan.vetev[i - 1][0]), label)); }
        // Konec je vždy spokojený výraz
        assert.equal(plan.oci[plan.oci.length - 1][2], 'stastne', label);
        assert.equal(plan.oci[plan.oci.length - 1][1], plan.ms, label);
        // Klidná podoba se nehýbe a nic nestříká
        if (podoba === 'klid') { assert.equal(new Set(plan.tvor.map(([, p]) => JSON.stringify(p))).size, 1); assert.equal(plan.castice.length, 0); assert.equal(plan.kamera, null); }
    }
});

test('Nový druh bez taktu mávání animaci nezasekne a každý obyvatel koruny takt má', () => {
    for (const podoba of ['cela', 'kratka']) assert.ok(Z.planOf({ typ: 'vitr', misto: 'koruna', leti: 0, hledi: 0 }, podoba, { peri: true, kridla: true }).ms > 0, podoba);
    for (const [sp, w, z] of all) if (w === 'koruna') assert.ok(z.leti > 0 && z.hledi, sp);
});

test('Zvuky animace jsou vybrané nahrávky z oddílu 96', () => {
    const file = path.join(ROOT, 'nest-hlasy.js');
    const names = new Set(all.flatMap(([, , z]) => ['cela', 'kratka', 'klid'].flatMap(p => [true, false].flatMap(peri => Z.planOf(z, p, { peri, kridla: peri }).zvuky.map(([, name]) => name)))));
    assert.deepEqual([...names].filter(name => !name.startsWith('hlas-')).sort(), ['hnizdo-koupel', 'hnizdo-kridla', 'pohyb-bublinky', 'pohyb-splouch', 'zazitek-dest', 'zazitek-louka', 'zazitek-slunce', 'zazitek-vitr']);
    // Ve větru se ozve jen ten, kdo se houpe, a svým hlasem
    const hlasyMod = fs.existsSync(file) ? require(file) : null;
    for (const [sp, , z] of all) { const hlasy = Z.planOf(z, 'cela', { peri: true, kridla: true }).zvuky.map(([, name]) => name).filter(name => name.startsWith('hlas-')); assert.deepEqual(hlasy, z.typ === 'vitr' ? [hlasyMod ? hlasyMod.nameOf(sp) : `hlas-${sp}`] : [], sp); }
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
        assert.ok(x > w * 0.25 && x < w * 0.75, `voda uprostřed: ${label}`);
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

test('Přesun k vodě a zpět: ptáci a vážka letí a mávají, mládě bez křídel skočí, ostatní jdou nízko při zemi', () => {
    const body = { l: 0.12, t: 0.1, r: 0.88, b: 0.9 };
    const LETI = ['alkoun', 'tlustozoby', 'kachna', 'labut', 'mandarinka', 'plamenak', 'vazka'];
    for (const [sp, , z] of all.filter(([, , x]) => Z.TYPY[x.typ].voda)) for (const kridla of [true, false]) {
        const leti = LETI.includes(sp), plan = Z.planOf(z, 'cela', { peri: leti, kridla: leti && kridla }), label = `${sp} ${kridla}`;
        assert.equal(Boolean(z.leti), leti, sp);
        assert.equal(plan.cesty[0].druh, !leti ? 'skluz' : kridla ? 'let' : 'skok', label);
        // Mládě alkouna z moře na útes nevyskočí, všichni ostatní se vrátí stejnou cestou
        assert.equal(plan.cesty.length, ['alkoun', 'tlustozoby'].includes(sp) && !kridla ? 1 : 2, label);
        for (const c of plan.cesty) {
            const times = plan.tvor.map(([t]) => t);
            assert.equal(times.indexOf(c.do), times.indexOf(c.od) + 1, `${label}: přesun je mezi dvěma sousedními polohami`);
            // Za letu aspoň dvakrát křídla nahoru a mezi tím dolů
            if (c.druh === 'let') assert.ok(plan.kridla.filter(([a, b]) => a < c.do && b > c.od).length >= 2, `${label}: mává`);
        }
        if (!leti) assert.deepEqual(plan.kridla, [], label);
        if (leti && kridla) assert.ok(Z.planOf(z, 'kratka', { peri: true, kridla: true }).kridla[0][0] < 100, `${label}: i krátká začíná máváním`);
        // Voda zakryje letce až nad hladinou
        if (leti) assert.ok(plan.tvor.find(([t]) => t === plan.voda[0])[1].nad > 0, label);
        // Chodec nestoupá nad spojnici pelíšku a vody o víc než desetinu těla
        const w = 366, h = 440, g = Z.layout({ w, h, misto: z.misto, ponor: z.ponor, phase: 3, body, voda: true, doma: { x: w * 0.25, y: h * 0.2, size: h * 0.4 } });
        const ys = Z.tvorFrames(g, plan, z.hledi).filter(f => f.offset <= plan.cesty[0].do / plan.ms).map(f => Number(/translate\([^,]+, (-?[\d.]+)px/.exec(f.transform)[1]));
        if (!leti) assert.ok(Math.min(...ys) > Math.min(ys[0], ys[ys.length - 1]) - g.th * g.start.s * 0.1, `${label}: ${ys}`);
        // Končí přesně tam, kde začal
        const frames = Z.tvorFrames(g, plan, z.hledi);
        if (plan.navrat) assert.equal(frames[frames.length - 1].transform, frames[0].transform, label);
        if (plan.navrat) assert.equal(Z.kameraFrames(g, plan).pop().transform, Z.kameraFrames(g, plan)[0].transform, label);
        frames.forEach((f, i) => assert.ok(!i || f.offset >= frames[i - 1].offset, label));
    }
});

test('Za letu i při chůzi zůstane tvor v záběru kamery', () => {
    const body = { l: 0.12, t: 0.1, r: 0.88, b: 0.9 };
    for (const [w, h] of [[336, 230], [366, 440], [600, 380]]) for (const [sp, , z] of all.filter(([, , x]) => Z.TYPY[x.typ].voda)) for (const kridla of [true, false]) {
        const plan = Z.planOf(z, 'cela', { peri: true, kridla: Boolean(z.leti) && kridla });
        const g = Z.layout({ w, h, misto: z.misto, ponor: z.ponor, phase: 5, body, voda: true, doma: { x: w * 0.25, y: h * 0.15, size: h * 0.55 } });
        const cam = Z.kameraFrames(g, plan).map(f => [f.offset, ...f.transform.match(/-?[\d.]+/g).map(Number)]);
        const at = (o) => { const i = Math.max(1, cam.findIndex(c => c[0] >= o)), [a, b] = [cam[i - 1], cam[i]], u = (o - a[0]) / (b[0] - a[0]); return a.map((v, k) => v + (b[k] - v) * u).slice(1); };
        for (const f of Z.tvorFrames(g, plan, z.hledi).filter(q => plan.cesty.some(c => q.offset * plan.ms > c.od && q.offset * plan.ms < c.do))) {
            const [x, y, , sx, sy] = f.transform.match(/-?[\d.]+/g).map(Number), [kx, ky, ks] = at(f.offset);
            const cy = g.top + ky + ks * (g.vy + (g.ponor - 0.5) * g.th + y), cx = g.left + kx + ks * (g.vx + x);
            assert.ok(cy - g.th * sy * ks * 0.5 > -3, `${sp} ${w}×${h}: hlava v záběru`);
            assert.ok(cx - g.tw * Math.abs(sx) * ks * 0.5 > -3 && cx + g.tw * Math.abs(sx) * ks * 0.5 < w + 3, `${sp} ${w}×${h}: boky v záběru ${cx}`);
        }
    }
});

// Poloha ze zápisu transform: { x, y, r, sx, sy }
const cti = (f) => { const [x, y, r, sx, sy] = f.transform.match(/-?[\d.]+/g).map(Number); return { x, y, r, sx, sy }; };

test('Vítr, květy, déšť a slunce: ptáci letí s máváním, konec je přesně tam, kde byl začátek, a tvor zase kouká jako předtím', () => {
    const body = { l: 0.12, t: 0.1, r: 0.88, b: 0.9 }, w = 336, h = 330, doma = { x: w * 0.27, y: h * 0.14, size: h * 0.5 };
    for (const [sp, , z] of all.filter(([, , x]) => ['vitr', 'kvety', 'dest', 'slunce'].includes(x.typ))) for (const kridla of [true, false]) {
        const letec = Boolean(z.leti) && kridla, plan = Z.planOf(z, 'cela', { peri: true, kridla: letec }), label = `${sp} ${kridla}`;
        const misto = (!letec && z.bezKridel) || z.misto;
        const g = Z.layout({ w, h, misto, ponor: z.ponor, phase: 3, body, voda: false, doma });
        const frames = Z.tvorFrames(g, plan, z.hledi);
        assert.deepEqual(cti(frames[frames.length - 1]), cti(frames[0]), label);
        assert.equal(Z.kameraFrames(g, plan).pop().transform, Z.kameraFrames(g, plan)[0].transform, label);
        // Otočený zpátky je dřív, než se scéna začne prolínat (200 ms před koncem)
        assert.ok(frames.filter(f => f.offset * plan.ms >= plan.ms - 200).every(f => cti(f).sx > 0), label);
        if (letec) for (const c of plan.cesty) { assert.equal(c.druh, 'let', label); assert.ok(plan.kridla.filter(([a, b]) => a < c.do && b > c.od).length >= 2, `${label}: mává`); }
        if (z.typ === 'vitr') {
            assert.equal(Boolean(plan.cesty), letec, `${label}: holátko zůstane v hnízdě`);
            assert.equal(g.houpe.cele, !letec, label);
            const uhly = Z.vetevFrames(g, plan).map(f => Number(f.transform.match(/-?[\d.]+/)[0]));
            assert.ok(Math.max(...uhly) > 1.5 && Math.min(...uhly) < -1.5 && Math.max(...uhly.map(Math.abs)) < 6, label);
        }
        if (z.typ === 'kvety') assert.equal(plan.cesty.length, 3, label);
        // Kdo se nikam nestěhuje, zůstane nohama na místě: největší posun je radostné poskočení
        if (!plan.cesty) for (const f of frames) { const p = cti(f); assert.ok(Math.abs(p.x) < g.tw * 0.2 && p.y > -g.th * 0.2 && p.y < g.th * 0.1, `${label} ${f.transform}`); }
        // Oba květy i s tvorem jsou v záběru
        if (z.typ === 'kvety') for (const [x, y] of [[0, 0], [g.dal.x, g.dal.y]]) {
            const cx = g.left + g.vx + x, dole = g.top + g.vy + y;
            assert.ok(cx - g.tw / 2 > -2 && cx + g.tw / 2 < w + 2 && dole - g.th > -2 && dole < h, `${label}: ${cx} ${dole}`);
        }
    }
});

test('Lehčí podoba: stejný pohyb i délka, méně kapek, slabý telefon podle paměti a jader', () => {
    for (const [sp, , z] of all) {
        const plan = Z.planOf(z, 'cela', { peri: true, kridla: true }), lehka = Z.lehkaOf(plan);
        assert.deepEqual([lehka.ms, lehka.tvor, lehka.kridla, lehka.zvuky], [plan.ms, plan.tvor, plan.kridla, plan.zvuky], sp);
        const sila = (p) => p.castice.reduce((sum, [, , s]) => sum + s, 0);
        assert.ok(sila(lehka) > 0 && sila(lehka) <= sila(plan) * 0.41, sp);
    }
    assert.equal(Z.slabyTelefon({ deviceMemory: 2, hardwareConcurrency: 8 }), true);
    assert.equal(Z.slabyTelefon({ hardwareConcurrency: 2 }), true);
    assert.equal(Z.slabyTelefon({ deviceMemory: 4, hardwareConcurrency: 8 }), false);
    assert.equal(Z.slabyTelefon({}), false);
    assert.equal(Z.slabyTelefon(undefined), false);
});

test('Úseky vrstvy: střih i prolnutí mají rostoucí časy a správný konec', () => {
    const frames = Z.spanFrames([[100, 300], [500, 1000]], 1000, 50);
    frames.forEach((f, i) => assert.ok(!i || f.offset >= frames[i - 1].offset));
    assert.equal(frames[0].opacity, 0);
    assert.equal(frames[frames.length - 1].opacity, 1);
    assert.equal(Z.spanFrames([[0, 400]], 1000)[0].opacity, 1);
    assert.equal(Z.spanFrames([], 1000).every(f => f.opacity === 0), true);
});

test('Druhý květ si pyl najde i v lehčí podobě', () => {
    const plan = Z.planOf(Z.zazitekOf('zazitek-louka', 'snek'), 'cela', {});
    assert.deepEqual(Z.lehkaOf(plan).castice.map(([, , , kde]) => kde), plan.castice.map(([, , , kde]) => kde));
    assert.ok(plan.castice.some(([, , , kde]) => kde === 1));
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
