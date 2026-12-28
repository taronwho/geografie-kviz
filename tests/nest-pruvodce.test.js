// Hnízdo oddíl 42: průvodce při první návštěvě a karta K čemu jsou jednou za život (nest-napovedy.js, nest-pruvodce-ui.js).
// Podmínka spuštění (Nest.guideFor + vypnuté tipy, tutoriál, zkušební stav, jiné okno), kroky a texty, zápis „viděno“
// do stavu Hnízda a jeho sloučení mezi zařízeními (dřívější den vyhrává, nic se neztratí).
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Pruvodce = require('../nest-pruvodce-ui.js');

const DAY = '2026-12-11';

test('Nest.guideFor: jen nový hráč s vejcem či mládětem, který se nikdy nemazlil a nemá dospělého', () => {
    const base = Nest.parse({ c: { a: { sp: 'sycek', got: '2026-12-10', w: 'nest' } } });
    const id = Nest.homeId(base, 'nest');
    assert.ok(id, 'vejce v hnízdě');
    assert.deepEqual(Nest.guideFor(base, 'nest', DAY), { id, egg: true });
    // Prázdné místo: není co ukazovat
    assert.equal(Nest.guideFor(base, 'krmitko', DAY), null);
    assert.equal(Nest.guideFor(Nest.emptyState(), 'nest', DAY), null);
    // Vylíhnuté mládě: egg false
    const young = Nest.parse(base);
    young.c[id].hatched = '2026-12-10';
    assert.deepEqual(Nest.guideFor(young, 'nest', DAY), { id, egg: false });
    // Už se mazlil (c.pet): ne
    const petted = Nest.parse(young);
    petted.c[id].pet = '2026-12-10';
    assert.equal(Nest.guideFor(petted, 'nest', DAY), null);
    // Má dospělého tvora (v lese i jinde): ne
    const adult = Nest.parse(base);
    adult.c.dosp = { ...adult.c[id], w: '', hatched: '2026-10-01', adult: '2026-11-01' };
    assert.equal(Nest.guideFor(adult, 'nest', DAY), null);
    // Hlídá babička sova: ne
    const sit = Nest.parse(base);
    sit.sits[DAY] = { to: '2026-12-20', i: 0 };
    assert.equal(Nest.guideFor(sit, 'nest', DAY), null);
    // Už ho viděl: ne
    const seen = Nest.seeHint(base, 'pruvodce', DAY);
    assert.ok(seen.ok);
    assert.equal(Nest.guideFor(seen.state, 'nest', DAY), null);
    // Kdo ho viděl u vejce, dostane po vylíhnutí ještě druhou část o péči, i když se už mazlil; nejvýš tři dny a jen jednou
    const hatched = Nest.parse(seen.state);
    hatched.c[id].hatched = DAY;
    hatched.c[id].pet = DAY;
    assert.deepEqual(Nest.guideFor(hatched, 'nest', DAY), { id, egg: false, young: true });
    assert.ok(Nest.guideFor(hatched, 'nest', Nest.addDays(DAY, 3)));
    assert.equal(Nest.guideFor(hatched, 'nest', Nest.addDays(DAY, 4)), null);
    assert.equal(Nest.guideFor(Nest.seeHint(hatched, 'pruvodceMlade', DAY).state, 'nest', DAY), null);
});

test('Nest.seeHint: zápis jen poprvé, přežije parse a forAccount, sloučení dvou zařízení bere dřívější den', () => {
    const s = Nest.emptyState('dev1');
    assert.equal(Nest.hintSeen(s, 'pruvodce'), '');
    const first = Nest.seeHint(s, 'pruvodce', DAY);
    assert.equal(first.ok, true);
    assert.equal(s.nap, undefined, 'původní stav se nemění');
    assert.equal(Nest.hintSeen(first.state, 'pruvodce'), DAY);
    const again = Nest.seeHint(first.state, 'pruvodce', '2026-12-12');
    assert.equal(again.ok, false);
    assert.equal(Nest.hintSeen(again.state, 'pruvodce'), DAY, 'druhý zápis nic nemění');
    assert.equal(Nest.seeHint(s, 'neco', DAY).ok, false, 'neznámá nápověda');
    assert.deepEqual(Nest.forAccount(first.state).nap, { pruvodce: DAY }, 'jde do účtu');
    assert.deepEqual(Nest.parse({ nap: { pruvodce: 'včera', posilovace: DAY, cizi: DAY } }).nap, { posilovace: DAY }, 'čištění');
    // Druhé zařízení viděl kartu K čemu jsou dřív, průvodce jen první
    const other = Nest.seeHint(Nest.seeHint(Nest.emptyState('dev2'), 'posilovace', '2026-12-09').state, 'pruvodce', '2026-12-12').state;
    assert.deepEqual(Nest.merge(first.state, other, DAY).nap, { pruvodce: DAY, posilovace: '2026-12-09' });
    assert.deepEqual(Nest.merge(other, first.state, DAY).nap, { pruvodce: DAY, posilovace: '2026-12-09' });
    assert.equal(Nest.merge(Nest.emptyState(), Nest.emptyState(), DAY).nap, undefined, 'bez nápověd pole chybí');
});

test('průvodce: kroky a texty podle vejce či mláděte a zapnutých výměn', () => {
    assert.deepEqual(Pruvodce.stepsFor(null, true), []);
    const NEST = ['trznice', 'stavba', 'les', 'vic', 'hlidani', 'zpet'];
    const egg = Pruvodce.stepsFor({ id: 'a', egg: true }, false);
    const young = Pruvodce.stepsFor({ id: 'a', egg: false, young: true }, true);
    const both = Pruvodce.stepsFor({ id: 'a', egg: false }, true);
    assert.deepEqual(egg.map(s => s.id), ['lihnuti', ...NEST, 'pece'], 'poslední je to, co má hráč udělat');
    assert.deepEqual(young.map(s => s.id), ['rust', 'mazleni', 'pece'], 'po vylíhnutí jen péče o tvora');
    assert.deepEqual(both.map(s => s.id), ['rust', 'mazleni', ...NEST, 'pece'], 'kdo začal rovnou s tvorem, dostane obojí');
    const textOf = (list, id) => list.find(s => s.id === id).text;
    assert.equal(textOf(egg, 'lihnuti'), 'Tady vidíš, za kolik dní se z vejce vylíhne tvor. Počítají se jen dny, kdy vejce zahřeješ.');
    assert.equal(textOf(egg, 'pece'), 'Klepni na věc v rámečku, nebo ji přetáhni na vejce. Stačí jednou za den.');
    assert.equal(textOf(young, 'mazleni'), 'Podrž na tvorovi prst a pohladíš ho. Když ho hladíš každý den, sílí vaše Pouto.');
    // Bez výměn se Burza nezmíní
    assert.doesNotMatch(egg.map(s => s.text + s.title).join(' '), /Burz/);
    assert.match(textOf(both, 'trznice'), /Na Burze obchoduješ s ostatními hráči/);
    assert.deepEqual(both.find(s => s.id === 'trznice').targets, [['[data-nest-feathers]', '[data-action="nest-market"][aria-label="Tržnice"]', '[data-nest-burza-chip]']]);
    // Cesta zpátky ke hrám: záložka Dnes ve spodní liště; klepnutí na věc v posledním kroku ji rovnou použije
    assert.deepEqual(egg.find(s => s.id === 'zpet').targets, [['[data-nav="dnes"]']]);
    assert.match(textOf(egg, 'zpet'), /dole na Dnes/);
    for (const list of [egg, young, both]) {
        assert.deepEqual(list.filter(s => s.pass).map(s => s.id), ['pece']);
        for (const s of list) {
            assert.ok(s.text.length <= 115, `${s.id}: ${s.text.length} znaků`);
            assert.ok(s.text.split(/[.!?](?:\s|$)/).filter(part => part.trim()).length <= 2, `${s.id}: nejvýš dvě věty`);
            assert.doesNotMatch(s.text, /;|…|\.\.\./, s.id);
        }
    }
});

test('průvodce: kdy se nespustí (stav, vypnuté tipy, tutoriál, zkušební stav, jiné okno)', () => {
    const guide = { id: 'a', egg: false };
    assert.equal(Pruvodce.blocked({ guide }), '');
    assert.equal(Pruvodce.blocked({ guide: null }), 'stav');
    assert.equal(Pruvodce.blocked({ guide, tipsOff: true }), 'tipy');
    assert.equal(Pruvodce.blocked({ guide, tutorial: true }), 'tutorial');
    assert.equal(Pruvodce.blocked({ guide, trial: true }), 'zkouska');
    assert.equal(Pruvodce.blocked({ guide, layer: true }), 'okno');
    assert.ok(Pruvodce.BLOCKERS.includes('dialog-overlay') && Pruvodce.BLOCKERS.includes('tutorial'));
});
