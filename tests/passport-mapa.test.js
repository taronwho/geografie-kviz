// Mapa světa v cestovním pasu (passport-mapa.js): každý stát pasu má na mapě tvar nebo tečku, Antarktida chybí, Rusko zůstane vcelku
// a kreslení vybarví jen státy s razítkem.
const test = require('node:test');
const assert = require('node:assert/strict');
const Mapa = require('../passport-mapa.js');
const RAW = require('../data/mapa-vysledku.json');
const COUNTRIES = Object.values(require('../data/countries.json').countries);

const shapes = Mapa.buildShapes(RAW);
const byName = new Map(shapes.map(shape => [shape.name, shape]));

test('tvary: všech 197 států pasu, bez Antarktidy, uvnitř mapy a na správném místě', () => {
    assert.deepEqual(COUNTRIES.filter(country => !byName.has(country.name)).map(country => country.name), []);
    assert.equal(byName.has('Antarktida'), false);
    const [edge] = Mapa.forward(0, Mapa.CENTER + 180);
    for (const shape of shapes) for (const ring of shape.rings) for (let i = 0; i < ring.length; i += 2) assert.ok(Math.abs(ring[i]) <= edge + 1e-6 && Number.isFinite(ring[i + 1]), shape.name);
    const near = (name, lat, lon) => { const [x, y] = Mapa.forward(lat, lon), shape = byName.get(name); assert.ok(Math.hypot(shape.x - x, shape.y - y) < 0.12, `${name} na svém místě`); };
    near('Česko', 49.8, 15.5);
    near('Austrálie', -26, 134);
    near('Island', 65, -18.5);
    // Čukotka za 180. poledníkem patří na východní konec mapy, ne k Aljašce
    for (const ring of byName.get('Rusko').rings) assert.ok(Math.max(...ring.filter((_, i) => i % 2 === 0)) > 0, 'Rusko celé na východě');
    assert.ok(Mapa.ASPECT > 2 && Mapa.ASPECT < 2.6);
});

test('kreslení: inkoust jen u států s razítkem, malý stát je tečka, území mimo pas tečku nemá', () => {
    const draw = (inks) => {
        const log = { fills: [], dots: [] };
        let arc = false;
        const target = new Proxy({}, {
            get: (_, key) => (key === 'arc' ? () => { arc = true; } : key === 'fill' ? () => { (arc ? log.dots : log.fills).push(target.fillStyle); } : key === 'beginPath' ? () => { arc = false; } : key in _ ? _[key] : () => {}),
            set: (object, key, value) => { object[key] = value; return true; }
        });
        const names = new Set(COUNTRIES.map(country => country.name));
        const count = Mapa.draw(target, shapes, { width: 280, height: 280 / Mapa.ASPECT, colors: { land: 'zem', coast: 'břeh', line: 'síť', gap: 'mezera' }, inkOf: (name) => (names.has(name) ? inks[name] || '' : null) });
        return { ...log, count };
    };
    const result = draw({ Brazílie: 'tyrkys', Malta: 'modrá' });
    assert.equal(result.count, 2);
    assert.deepEqual(result.fills.filter(color => color !== 'zem'), ['modrá', 'tyrkys'].sort((a, b) => result.fills.indexOf(a) - result.fills.indexOf(b)));
    assert.deepEqual(result.dots.filter(color => color !== 'břeh'), ['modrá'], 'Malta má tečku, Brazílie ne');
    const empty = draw({});
    assert.equal(empty.count, 0);
    assert.ok(empty.dots.length > 40 && empty.dots.length < 100, `malé státy mají slabou tečku (${empty.dots.length})`);
    // Každý stát s razítkem má na mapě stopu: vybarvenou plochu, nebo tečku
    const all = draw(Object.fromEntries(COUNTRIES.map(country => [country.name, `barva ${country.name}`])));
    assert.equal(all.count, 197);
    assert.equal(new Set([...all.fills, ...all.dots].filter(color => String(color).startsWith('barva'))).size, 197);
});
