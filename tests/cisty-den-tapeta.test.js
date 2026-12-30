// Čistý den: tapeta na telefon s hráčovými tvory (cisty-den-tapeta.js). Rozvržení je čistá funkce: počty tvorů (1 až 6, vejce
// a neplatné záznamy se přeskočí), nic mimo plátno, horní třetina volná (hodiny na zamčené obrazovce), nohy na zemi místa, sousedé
// se překryjí nejvýš trochu, větší vpředu, posun tvora s ocasem pod nohama (sink) a výběr místa podle prvního tvora.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Tapeta = require('../cisty-den-tapeta.js');

const SPECIES = ['sycek', 'fenix', 'kos', 'dracek', 'tukan', 'raptor', 'axolotl', 'pustik'];
const PHASES = [5, 5, 3, 4, 2, 5, 1, 4];
const crowd = (n, start = 0) => Array.from({ length: n }, (_, i) => ({ species: SPECIES[(start + i) % SPECIES.length], phase: PHASES[(start + i) % PHASES.length], color: '', name: `Tvor ${i + 1}` }));
const SIZES = [[1170, 2532], [1080, 2400], [1290, 2796], [750, 1334], [1440, 3200], [1920, 1080]];
const EPS = 0.5;

// Překryv dvou těl na šířku a na výšku (px)
const overlap = (a, b) => ({
    x: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
    y: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
});

test('tapeta: kolik tvorů přijde, tolik jich stojí (nejvýš šest), vejce a neplatné záznamy se přeskočí', () => {
    for (let n = 1; n <= 6; n++) {
        const L = Tapeta.layout(crowd(n), 1170, 2532, 'nest');
        assert.equal(L.creatures.length, n, `${n} tvorů`);
        assert.deepEqual(L.creatures.map(c => c.index).sort((a, b) => a - b), [...Array(n).keys()], `${n}: každý tvor právě jednou`);
    }
    assert.equal(Tapeta.layout(crowd(9)).creatures.length, Tapeta.MAX_CREATURES, 'víc než šest: jen prvních šest');
    const mixed = [{ species: 'sycek', phase: 0 }, null, { phase: 5 }, { species: 'kos', phase: 4 }, { species: 'fenix' }];
    const L = Tapeta.layout(mixed, 1170, 2532, 'nest');
    assert.deepEqual(L.creatures.map(c => c.index).sort(), [3, 4], 'vejce, prázdný záznam a záznam bez druhu se přeskočí');
    assert.equal(L.creatures.find(c => c.index === 4).phase, 5, 'bez fáze je tvor dospělý');
    assert.deepEqual(Tapeta.layout([], 1170, 2532).creatures, [], 'bez tvorů prázdná scéna');
    assert.equal(Tapeta.W, 1170);
    assert.equal(Tapeta.H, 2532);
});

test('tapeta: nic mimo plátno a horní třetina volná ve všech místech, s 1 až 6 tvory a v různých rozměrech', () => {
    for (const [w, h] of SIZES) {
        for (const home of Nest.HOMES) {
            for (let n = 1; n <= 6; n++) {
                const L = Tapeta.layout(crowd(n, n + home.length), w, h, home);
                assert.equal(L.w, w);
                assert.equal(L.h, h);
                assert.ok(L.bg.x <= EPS && L.bg.y <= EPS && L.bg.x + L.bg.w >= w - EPS && L.bg.y + L.bg.h >= h - EPS, `${home} ${w}×${h}: pozadí kryje celé plátno`);
                for (const c of L.creatures) {
                    const where = `${home} ${w}×${h}, ${n} tvorů, ${c.species}`;
                    assert.ok(c.body.x >= -EPS && c.body.x + c.body.w <= w + EPS, `${where}: na šířku na plátně`);
                    assert.ok(c.body.y >= h / 3 - EPS, `${where}: temeno pod horní třetinou (${c.body.y.toFixed(0)} < ${(h / 3).toFixed(0)})`);
                    assert.ok(c.feet <= h * 0.85, `${where}: nohy nad podpisem`);
                    assert.ok(c.size > 0 && c.size <= w * 0.72 + EPS, `${where}: velikost`);
                }
                const s = L.signature;
                assert.ok(s.y > h * 0.85 && s.y < h - s.size, `${home} ${w}×${h}: podpis dole na plátně`);
            }
        }
    }
});

test('tapeta: tvorové stojí nohama na zemi místa (v pelíšku, na jeho předním okraji nebo vedle něj)', () => {
    for (const home of Nest.HOMES) {
        for (let n = 1; n <= 6; n++) {
            const L = Tapeta.layout(crowd(n), 1170, 2532, home);
            const low = Math.min(L.ground, L.lip, L.floor);
            const high = Math.max(L.ground + 110 * L.k, L.lip, L.floor);
            for (const c of L.creatures) {
                assert.ok(c.feet >= low - EPS && c.feet <= high + EPS, `${home}, ${n} tvorů, ${c.species}: nohy ${c.feet.toFixed(0)} mimo zem ${low.toFixed(0)}–${high.toFixed(0)}`);
                // Nohy v 88 % obrázku, tvor s ocasem pod nohama o sink níž
                assert.ok(Math.abs(c.y + 0.88 * c.size - c.sink * c.size - c.feet) < EPS, `${home}: ${c.species} stojí nohama na zemi`);
            }
        }
    }
    // Jeden tvor v hnízdě: uprostřed v mechu v 60 % výšky pozadí jako ve scéně
    const one = Tapeta.layout([{ species: 'sycek', phase: 5 }], 1170, 2532, 'nest');
    assert.ok(Math.abs(one.creatures[0].feet - (one.bg.y + one.bg.h * 0.6)) < EPS, 'nohy v 60 % pozadí');
    assert.ok(Math.abs(one.creatures[0].cx - 1170 / 2) < 1, 'na středu');
    assert.equal(one.creatures[0].front, false, 'sedí v mechu za předním okrajem');
    // Fénix od fáze 3 sedí níž (Nest.SPECIES.fenix.sink)
    const fenix = Tapeta.layout([{ species: 'fenix', phase: 5 }], 1170, 2532, 'ohen').creatures[0];
    assert.equal(fenix.sink, Nest.SPECIES.fenix.sink[5]);
    assert.ok(fenix.sink > 0);
    // Speciální domov s hlubším pelíškem: dospělý sedí níž než v dubu
    const svatyne = Tapeta.layout([{ species: 'yatagarasu', phase: 5 }], 1170, 2532, 'svatyne').creatures[0];
    assert.ok(svatyne.feet > one.creatures[0].feet + 50, 've svatyni sedí tvor hlouběji v pelíšku');
});

test('tapeta: sousedé se překryjí nejvýš trochu a větší stojí vpředu', () => {
    for (const home of ['nest', 'krmitko', 'jezirko', 'savana', 'ohen']) {
        for (let n = 2; n <= 6; n++) {
            for (const start of [0, 3]) {
                const L = Tapeta.layout(crowd(n, start), 1170, 2532, home);
                L.creatures.forEach((a, i) => L.creatures.slice(i + 1).forEach(b => {
                    const o = overlap(a.body, b.body);
                    if (o.x <= 0 || o.y <= 0) return;
                    const narrow = Math.min(a.body.w, b.body.w);
                    assert.ok(o.x <= Tapeta.OVERLAP * narrow + EPS, `${home}, ${n} tvorů: ${a.species} a ${b.species} se překrývají o ${(o.x / narrow * 100).toFixed(0)} % šířky`);
                    // b se kreslí po a: stojí blíž (nohy níž), nebo ve stejné hloubce a není menší
                    assert.ok(b.feet > a.feet + EPS || (Math.abs(b.feet - a.feet) <= EPS && b.size >= a.size - EPS), `${home}, ${n} tvorů: ${b.species} vpředu před ${a.species}`);
                }));
            }
        }
    }
    // Od tří tvorů stojí největší uprostřed vpředu a kreslí se poslední
    for (let n = 3; n <= 6; n += 2) {
        const L = Tapeta.layout(crowd(n), 1170, 2532, 'nest');
        const last = L.creatures[L.creatures.length - 1];
        assert.equal(last.size, Math.max(...L.creatures.map(c => c.size)), `${n} tvorů: poslední je největší`);
        assert.ok(Math.abs(last.cx - 1170 / 2) < 1170 * 0.15, `${n} tvorů: největší uprostřed`);
    }
});

test('tapeta: velikost podle fáze, obrys z obrázku zpřesní rozestup', () => {
    const L = Tapeta.layout([{ species: 'sycek', phase: 5 }, { species: 'sycek', phase: 1 }], 1170, 2532, 'nest');
    const adult = L.creatures.find(c => c.phase === 5);
    const chick = L.creatures.find(c => c.phase === 1);
    assert.ok(Math.abs(chick.size / adult.size - Nest.SCALES[1]) < 0.01, 'holátko má velikost podle Nest.SCALES');
    // Užší obrys těla = tvorové se vejdou větší
    const wide = Tapeta.layout(crowd(6), 1170, 2532, 'savana');
    const narrow = Tapeta.layout(crowd(6).map(c => ({ ...c, bbox: [0.3, 0.12, 0.7, 0.9] })), 1170, 2532, 'savana');
    assert.ok(narrow.creatures[0].size > wide.creatures[0].size * 1.3, 's úzkým obrysem větší');
    for (const c of narrow.creatures) assert.ok(Math.abs(c.body.w - 0.4 * c.size) < EPS, 'tělo podle obrysu');
});

test('tapeta: místo podle prvního tvora, název souboru a podpis s datem', () => {
    assert.equal(Tapeta.homeFor(null, [{ species: 'fenix', phase: 5 }, { species: 'sycek', phase: 5 }]), 'ohen');
    assert.equal(Tapeta.homeFor(null, [{ species: 'sycek', phase: 5 }]), 'nest');
    assert.equal(Tapeta.homeFor(null, [{ species: 'hyl', phase: 5 }]), 'krmitko');
    assert.equal(Tapeta.homeFor('dub', [{ species: 'fenix' }]), 'nest');
    assert.equal(Tapeta.homeFor('jezirko', [{ species: 'fenix' }]), 'jezirko');
    assert.equal(Tapeta.homeFor('neexistuje', [{ species: 'axolotl' }]), 'jezirko', 'neznámé místo: domov prvního tvora');
    assert.equal(Tapeta.homeFor(null, []), 'nest');
    for (const home of Nest.HOMES.filter(place => !Nest.isTajne(place))) assert.equal(Tapeta.homeFor(home, []), home);
    // Tajemné hnízdo (oddíl 72) místem tapety není: mládě, které v něm čeká, stojí ve svém domově
    assert.equal(Tapeta.homeFor('tajne1', [{ species: 'fenix', phase: 1 }]), 'ohen');
    assert.equal(Tapeta.homeFor('tajne1', []), 'nest');
    assert.equal(Tapeta.layout([{ species: 'axolotl', phase: 5 }], 1170, 2532, null).place, 'jezirko');
    assert.equal(Tapeta.fileName('2026-12-21'), 'mudrlant-tapeta-2026-12-21.png');
    assert.equal(Tapeta.signatureText('2026-12-21'), 'Mudrlant · Čistý den 21. 12. 2026');
    assert.equal(Tapeta.signatureText('2027-01-03'), 'Mudrlant · Čistý den 3. 1. 2027');
    assert.equal(Tapeta.signatureText(''), 'Mudrlant · Čistý den');
});
