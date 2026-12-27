// Božská vejce (docs/sovicka/134-bozska-vejce.md, nest-bozske.js): připravená logika, v aplikaci zatím nezapojená
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('../nest-bozske.js');

const root = path.join(__dirname, '..');
const day = (n) => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
const keyFor = (id, i) => (['vedeni', 'pece'].includes(id) ? day(i) : id === 'den' ? `${day(i >> 1)}|hra${i % 2}` : id === 'obzor' ? B.SIDES.flatMap(s => B.STRANY[s].topics)[i] : `${id}-${i}`);
const sealed = (skip = '') => { let s = B.empty(); for (const id of B.SEALS) if (id !== skip) for (let i = 0; i < B.PECETI[id].goal; i++) s = B.add(s, id, keyFor(id, i), day(40)).state; return s; };
const lit = (sides, from = sealed()) => { let s = from; for (let i = 0; i < B.STARS; i++) s = B.star(s, day(40 + i), { [B.STRANY[sides[i % sides.length]].topics[0]]: 3 }).state; return s; };

test('vejce není zapojené: aplikace ho nenačítá ani nenasazuje, dokud nejsou obrázky', () => {
    for (const file of ['index.html', 'sw.js', '.github/workflows/pages.yml']) assert.doesNotMatch(fs.readFileSync(path.join(root, file), 'utf8'), /nest-bozske/, file);
});

test('každé téma kvízu patří právě jedné světové straně', () => {
    const topics = fs.readdirSync(path.join(root, 'topics')).filter(f => f.endsWith('.js')).map(f => f.replace('.js', '')).sort();
    assert.deepEqual(B.SIDES.flatMap(s => B.STRANY[s].topics).sort(), topics);
    assert.ok(B.PECETI.obzor.goal <= topics.length);
    assert.equal(new Set(B.GUARDIANS).size, 4);
});

test('sedm pečetí v libovolném pořadí probudí vejce, opakovaný klíč se nepočítá', () => {
    assert.equal(B.SEALS.length, 7);
    let s = B.empty();
    assert.equal(B.phase(s), 'spi');
    s = B.add(s, 'vedeni', day(0), day(0)).state;
    assert.equal(B.add(s, 'vedeni', day(0), day(0)).changed, false);
    const almost = sealed('uceni');
    assert.equal(B.phase(almost), 'spi');
    let last;
    let x = almost;
    for (let i = 0; i < B.PECETI.uceni.goal; i++) { last = B.add(x, 'uceni', keyFor('uceni', i), day(41)); x = last.state; }
    assert.deepEqual([last.seal, last.awake, B.phase(x), x.w], [true, true, 'sviti', day(41)]);
    assert.equal(B.add(x, 'uceni', 'jina', day(41)).changed, false);
});

test('události z her: jen to, co se počítá', () => {
    const e = (one) => B.event(B.empty(), one, day(0)).state.p;
    assert.deepEqual(e({ type: 'odpovedi', day: day(0), correct: 9 }), {});
    assert.deepEqual(e({ type: 'odpovedi', day: day(0), correct: 10 }), { vedeni: [day(0)] });
    assert.deepEqual(e({ type: 'tema', topic: 'vlajky' }), { obzor: ['vlajky'] });
    assert.deepEqual(e({ type: 'tema', topic: 'nezname' }), {});
    assert.deepEqual(e({ type: 'denni', day: day(0), game: 'vahy' }), { den: [`${day(0)}|vahy`] });
    assert.deepEqual(e({ type: 'souboj', id: '' }), {});
    assert.deepEqual(e({ type: 'cokoliv' }), {});
    assert.deepEqual(e(null), {});
});

test('hvězda: jedna za den, vynechaný den nic nebere, před probuzením a zpětně nic', () => {
    assert.equal(B.star(B.empty(), day(0), { film: 1 }).changed, false);
    const s = sealed();
    assert.equal(B.star(s, day(39), { film: 1 }).changed, false, 'den před probuzením');
    assert.equal(B.star(s, day(40), {}).changed, false, 'bez správné odpovědi');
    const one = B.star(s, day(40), { film: 1 });
    assert.deepEqual([one.fresh, B.view(one.state).stars, one.state.h[day(40)]], [true, 1, 'jih']);
    const more = B.star(one.state, day(40), { film: 1, sport: 4 });
    assert.deepEqual([more.fresh, B.view(more.state).stars, more.state.h[day(40)]], [false, 1, 'zapad'], 'během dne se barva smí změnit');
    const later = B.star(more.state, day(90), { chemie: 1 });
    assert.equal(B.view(later.state).stars, 2, 'po dlouhé pauze se pokračuje');
});

test('kdo se vylíhne, určí světlo; každé další vejce dá nového strážce a po čtvrtém cesta končí', () => {
    assert.equal(B.phase(lit(['sever'])), 'lihne');
    assert.equal(B.guardianFor(lit(['sever'])), 'cerna-zelva');
    assert.equal(B.guardianFor(lit(['zapad', 'zapad', 'sever'])), 'bily-tygr');
    let s = B.empty();
    const seen = [];
    for (let n = 0; n < 4; n++) {
        const start = { ...sealed(), n: s.n, got: s.got };
        const done = B.hatch(lit(['jih'], start));
        assert.ok(done.ok && done.id === `bozske-${n}`);
        seen.push(done.sp);
        s = done.state;
    }
    assert.equal(seen[0], 'rudy-ptak');
    assert.equal(new Set(seen).size, 4);
    assert.equal(B.phase(s), 'konec');
    assert.equal(B.add(s, 'vedeni', day(0), day(0)).changed, false);
    assert.equal(B.hatch(s).ok, false);
});

test('dvě zařízení: nic se nepočítá dvakrát, nic nezmizí a pořadí spojení je jedno', () => {
    const part = (from, to) => { let s = B.empty(); for (let i = from; i < to; i++) s = B.add(s, 'vedeni', day(i), day(i)).state; return s; };
    const m = B.merge(part(0, 8), part(5, 12));
    assert.equal(m.p.vedeni.length, 12);
    assert.deepEqual(m, B.merge(part(5, 12), part(0, 8)));
    assert.deepEqual(B.merge(m, m), m);
    // Každé zařízení má část pečetí, spojením je hotovo: vejce se probudí při otevření
    const [a, b] = [sealed('pece'), sealed('uceni')];
    const both = B.merge(a, b);
    assert.equal(B.phase(both), 'spi');
    assert.deepEqual(B.wake(both, day(50)).state.w, day(50));
    // Hvězdy z obou zařízení, stejný den jednou
    const s = sealed();
    const x = B.star(B.star(s, day(40), { film: 1 }).state, day(41), { film: 1 }).state;
    const y = B.star(B.star(s, day(41), { sport: 1 }).state, day(42), { sport: 1 }).state;
    assert.equal(B.view(B.merge(x, y)).stars, 3);
    assert.deepEqual(B.merge(x, y), B.merge(y, x));
    // Jedno zařízení už vylíhlo, druhé ještě svítí: platí to dál došlé
    const hatched = B.hatch(lit(['sever'])).state;
    assert.deepEqual(B.merge(hatched, x), hatched);
    assert.deepEqual(B.merge(x, hatched), hatched);
    // Obě vylíhla stejné vejce s jiným světlem: jeden tvor
    const other = B.hatch(lit(['jih'])).state;
    assert.deepEqual(B.merge(hatched, other).got, { 0: 'rudy-ptak' });
    assert.deepEqual(B.merge(other, hatched), B.merge(hatched, other));
    // Různě dlouhá historie: platí celá ta delší, nikdo není dvakrát
    const two = B.hatch(lit(['jih'], { ...sealed(), n: 1, got: { 0: 'bily-tygr' } })).state;
    assert.deepEqual(B.merge(two, other).got, { 0: 'bily-tygr', 1: 'rudy-ptak' });
});

test('poškozená data nic neshodí a nic nepřidají', () => {
    for (const raw of [null, 5, [], 'x', { n: -1 }, { n: 9 }, { p: 3, h: [], got: 7 }, { p: { vedeni: [1, null, '<b>'] } }, { w: day(0) }, { h: { x: 'jih' }, w: day(1) }]) {
        const s = B.clean(raw);
        assert.ok(['spi', 'konec'].includes(B.phase(s)), JSON.stringify(raw));
        assert.deepEqual(B.clean(s), s);
    }
    const whole = lit(['sever']);
    assert.deepEqual(B.clean(JSON.parse(JSON.stringify(whole))), whole);
});

test('texty pečetí jsou krátké a neprozradí strážce', () => {
    const texts = Object.values(B.PECETI).flatMap(p => [p.name, p.text]).join(' ');
    assert.doesNotMatch(texts, /drak|pták|tygr|želv|…|\.\.\./i);
    for (const p of Object.values(B.PECETI)) assert.ok(p.text.length <= 80 && p.name.length <= 16, p.name);
});
