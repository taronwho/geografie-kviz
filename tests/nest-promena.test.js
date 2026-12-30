// Proměna do další fáze a nádechy barev od mláděte (docs/SOVICKA.md oddíl 26; nest.js growStep, markGrown, ps, fateOf, lookOf,
// colorInfo; nest-promena.js; nest-album.js sparkle): proměna se ukáže jednou (i po více fázích), viděnou fázi má stav a sloučení
// dvou zařízení ji nezdvojí ani neztratí; líhnutí a starší uložení proměnu nespustí; nádech běžné barvy od mláděte, jemný nádech
// vzácné, u třpytivé a vzorů jen tajemné zajiskření a věta; hlášky v rodě tvora; HTML bez inline stylů a bez „…“.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Promena = require('../nest-promena.js');
const Album = require('../nest-album.js');

const DAY = '2026-12-01';
const creature = (over = {}) => ({ eg: { s: 'supinate', c: 'kremova' }, sp: 'dracek', got: '2026-09-01', hatched: '2026-09-08', st: '', grown: [], gn: 0, boost: [], done: { hlad: '2026-11-30', cistota: '2026-11-30', nalada: '2026-11-30', odpocinek: '2026-11-30', voda: '2026-11-30' }, sick: {}, cured: {}, name: 'Ohníček', nameAt: 1, pet: '', w: 'nest', at: 1, adult: '', end: '', endDay: '', endCare: '', pe: -1, peAt: 0, ...over });
const stateWith = (c, seed = 'semeno1') => Nest.parse({ v: Nest.VERSION, seed, c: { t1: c } });
// Najde id tvora, jehož osud (rollColor) má danou vzácnost
const idWithTier = (c, tiers, seed = 'semeno1') => {
    for (let i = 0; i < 4000; i++) if (tiers.includes(Nest.COLORS[Nest.rollColor(seed, `t${i}`, c)].tier)) return `t${i}`;
    throw new Error('nenalezeno');
};

test('proměna: starší uložení ani líhnutí ji nespustí; po povyrostení se ukáže jednou, markGrown ji zapíše', () => {
    // Starší uložení bez ps: viděná je dnešní fáze (bez proměny)
    const legacy = stateWith(creature({ gn: 20 }));
    assert.equal(legacy.c.t1.ps, 2);
    assert.equal(Nest.growStep(legacy, 't1'), null);
    // Vejce ps nemá; vylíhnutí zapíše holátko
    const egg = stateWith(creature({ hatched: '', sp: 'dracek', gn: 7, done: { teplo: '2026-11-30' } }));
    assert.equal(egg.c.t1.ps, undefined);
    const hatched = Nest.hatch(egg, DAY, 'Plamínek', 5);
    assert.ok(hatched.ok);
    assert.equal(hatched.state.c.t1.ps, 1);
    assert.equal(Nest.growStep(hatched.state, 't1'), null);
    // Povyrostl (holátko → mládě): proměna jednou
    const grown = stateWith(creature({ gn: 14, ps: 1 }));
    assert.deepEqual(Nest.growStep(grown, 't1'), { id: 't1', from: 1, to: 2, steps: [1, 2] });
    const seen = Nest.markGrown(grown, 't1');
    assert.ok(seen.ok);
    assert.equal(seen.state.c.t1.ps, 2);
    assert.equal(Nest.growStep(Nest.parse(JSON.parse(JSON.stringify(seen.state))), 't1'), null, 'po uložení a načtení už ne');
    assert.equal(Nest.markGrown(grown, 'nikdo').ok, false);
});

test('proměna i po více fázích: kroky od viděné fáze po dnešní (mezikroky rychle), dospělost s barvou', () => {
    const state = stateWith(creature({ gn: 70, adult: '2026-11-30', col: 'kostliva', ps: 2 }));
    assert.deepEqual(Nest.growStep(state, 't1').steps, [2, 3, 4, 5]);
    const html = Promena.oldHtml(state.c.t1, [2, 3, 4, 5]);
    // Vrstvy staré podoby a mezikroků (nová je tvor sám), maska scény z původního obrázku, žádné inline styly
    assert.equal((html.match(/data-morph-layer=/g) || []).length, 3);
    assert.match(html, /data-cut="icons\/hnizdo\/hnizdo-dracek-2-scena\.webp"/);
    assert.doesNotMatch(html, /style=/);
    assert.doesNotMatch(html + Promena.fxHtml() + Promena.sayHtml(Promena.sayOf(state.c.t1, 5)), /style=|…/);
    // Ustálení barvy v dospělosti nic neposune: proměna dál čeká
    const settled = Nest.settle(state, DAY, 9).state;
    assert.equal(settled.c.t1.ps, 2);
    assert.ok(Nest.growStep(settled, 't1'));
});

test('proměna a sloučení dvou zařízení: viděná fáze z kteréhokoli zařízení, nic se nezdvojí ani neztratí', () => {
    const base = creature({ gn: 30, ps: 2 });
    const a = Nest.markGrown(stateWith(base), 't1').state;
    const b = stateWith(base);
    assert.equal(a.c.t1.ps, 3);
    assert.equal(b.c.t1.ps, 2);
    for (const merged of [Nest.merge(a, b, DAY, 10).state || Nest.merge(a, b, DAY, 10), Nest.merge(b, a, DAY, 10).state || Nest.merge(b, a, DAY, 10)]) {
        assert.equal(merged.c.t1.ps, 3);
        assert.equal(Nest.growStep(merged, 't1'), null, 'proměnu už hráč viděl na jiném zařízení');
    }
    // Ani jedno zařízení ji neviděla: po sloučení se ukáže (jednou)
    const both = Nest.merge(b, stateWith(base), DAY, 10);
    const st = both.state || both;
    assert.deepEqual(Nest.growStep(st, 't1').steps, [2, 3]);
});

test('vývojářská změna fáze: nahoru se proměna ukáže z viděné fáze, dolů nic', () => {
    let state = stateWith(creature({ gn: 14, ps: 2 }));
    state.me = 'dtest';
    const up = Nest.devPhase(state, DAY, 4, 5);
    assert.ok(up.ok);
    assert.deepEqual(Nest.growStep(up.state, 't1').steps, [2, 3, 4]);
    const down = Nest.devPhase(Nest.markGrown(up.state, 't1').state, DAY, 2, 6);
    assert.equal(down.state.c.t1.ps, 2);
    assert.equal(Nest.growStep(down.state, 't1'), null);
});

test('nádechy: běžná barva od mláděte (fáze 2–4), holátko původní; pamlsky nádech mění; jemný nádech vzácné; třpytivá jen zajiskří', () => {
    const plain = creature({ eg: { s: 'supinate', c: 'kremova' } });
    const kopr = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [Nest.addDays('2026-10-01', i), 'koprivy']));
    const kreve = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [Nest.addDays('2026-10-01', i), 'krevetky']));
    let common = '';
    for (let i = 0; i < 4000 && !common; i++) if ([kopr, kreve].every(tr => Nest.COLORS[Nest.rollColor('semeno1', `t${i}`, creature({ tr }))].tier === 'bezne')) common = `t${i}`;
    for (const [gn, phase] of [[3, 1], [14, 2], [28, 3], [49, 4]]) {
        const st = Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { [common]: creature({ gn, tr: kopr }) } });
        const c = st.c[common];
        assert.equal(Nest.phaseOf(c), phase);
        assert.equal(Nest.lookOf(c), phase === 1 ? 'dracek' : 'dracek~mechova', `fáze ${phase}`);
        if (phase > 1) assert.match(Nest.owlArt(Nest.lookOf(c), phase), new RegExp(`barvy/hnizdo-dracek-${phase}-mechova\\.webp$`));
    }
    // Pamlsky jiné barvy nádech převáží (barva se během růstu může ještě změnit)
    const switched = Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { [common]: creature({ gn: 20, tr: kreve }) } });
    assert.equal(Nest.lookOf(switched.c[common]), 'dracek~koralova');
    assert.match(Nest.colorInfo(switched.c[common]).text, /Už má jemný nádech, možná se zbarví do korálově růžové\./);
    // Vzácná: jemný nádech vzácné barvy, text nic přesně neprozradí
    const rareId = idWithTier(plain, ['vzacne']);
    const rare = Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { [rareId]: creature({ gn: 30 }) } }).c[rareId];
    const fate = Nest.fateOf(rare);
    assert.equal(Nest.COLORS[fate].tier, 'vzacne');
    assert.equal(Nest.lookOf(rare), `dracek~${fate}`);
    assert.match(Nest.owlArt(Nest.lookOf(rare), 3), new RegExp(`barvy/hnizdo-dracek-3-${fate}\\.webp$`));
    const rareText = Nest.colorInfo(rare).text;
    assert.match(rareText, /zvláštní jemný nádech/);
    assert.doesNotMatch(rareText, /rubín|ledov|vzácn/i);
    // Třpytivá nebo vzor: nádech jako běžný tvor, občasné zajiskření (~jiskra) a věta v rodě tvora
    const shinyId = idWithTier(plain, ['trpytiva', 'vzor']);
    const shinyState = Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { [shinyId]: creature({ gn: 30 }), s2: creature({ sp: 'slepice', eg: { s: 'supinate', c: 'kremova' }, gn: 30 }) } });
    const shiny = shinyState.c[shinyId];
    // (Šupinaté vejce je zelené, táhne k Mechové)
    assert.equal(Nest.lookOf(shiny), 'dracek~mechova~jiskra');
    assert.equal(Nest.owlArt(Nest.lookOf(shiny), 3), 'icons/hnizdo/barvy/hnizdo-dracek-3-mechova.webp');
    assert.match(Nest.colorInfo(shiny).text, /Něco se v něm chystá\.$/);
    assert.match(Album.sparkle(Nest.lookOf(shiny), 3), /data-nest-omen/);
    assert.equal(Album.sparkle('dracek~mechova', 3), '');
    assert.doesNotMatch(Album.sparkle(Nest.lookOf(shiny), 3), /style=/);
    // Holátko ani dospělý zajiskření nemají (dospělý třpytivý má vlastní třpyt)
    assert.equal(Album.sparkle('dracek~puvodni~jiskra', 1), '');
    // Bez zapsaného osudu (kopie stavu) jako dřív: nádech běžné barvy
    assert.equal(Nest.lookOf(JSON.parse(JSON.stringify(rare))), 'dracek~mechova');
    // Sovy nádech nemají
    const owl = stateWith(creature({ sp: 'sycek', eg: { s: 'ovalne-hladke', c: 'modra' }, gn: 30 })).c.t1;
    assert.equal(Nest.lookOf(owl), 'sycek');
});

test('vzhled před proměnou: stará fáze se starým nádechem (lookOf s fází)', () => {
    const plain = creature();
    const common = idWithTier(plain, ['bezne']);
    const st = Nest.parse({ v: Nest.VERSION, seed: 'semeno1', c: { [common]: creature({ gn: 70, adult: '2026-11-30', col: 'ruzova', eg: { s: 'supinate', c: 'kremova' }, ps: 4, tr: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [Nest.addDays('2026-10-01', i), 'koprivy'])) }) } });
    const c = st.c[common];
    assert.equal(Nest.lookOf(c, 4), 'dracek~mechova', 'dospívající s nádechem, ke kterému se klonil');
    assert.equal(Nest.lookOf(c), 'dracek~ruzova', 'dospělý v ustálené barvě');
    assert.equal(Nest.lookOf(c, 1), 'dracek');
});

test('hlášky: v rodě tvora, v dospělosti s barvou', () => {
    const say = (over, to) => Promena.sayOf(creature(over), to);
    assert.equal(say({}, 3).title, 'Povyrostl!');
    assert.equal(say({}, 3).sub, 'Odrostlé dráče');
    assert.deepEqual([say({ sp: 'motyl' }, 3).title, say({ sp: 'motyl' }, 3).sub, say({ sp: 'beruska' }, 3).title], ['Zakuklil se!', 'Kukla', 'Zakuklila se!']);
    assert.equal(say({ sp: 'slepice' }, 2).title, 'Povyrostla!');
    assert.equal(say({ sp: 'sycek' }, 2).title, 'Povyrostla!');
    assert.equal(say({ col: 'kostliva' }, 5).title, 'Je z něj Kostlivý dráček!');
    assert.equal(say({ sp: 'slepice', col: 'ruzova' }, 5).title, 'Je z ní Růžová slepice!');
    assert.equal(say({ sp: 'robot', col: 'zlata' }, 5).title, 'Je z něj Zlatý třpytivý robot Šroubek!');
    assert.equal(say({ sp: 'robot', col: 'zlata' }, 5).sub, 'Super vzácné');
    assert.equal(say({ sp: 'fenix', col: 'rubinova' }, 5).sub, 'Vzácná barva');
    assert.equal(say({ col: 'puvodni' }, 5).title, 'Je z něj dospělý dráček!');
    assert.equal(say({ sp: 'sycek' }, 5).title, 'Je z ní dospělá sova!');
    assert.equal(say({ sp: 'zelvicka', col: 'pulnocni' }, 5).title, 'Je z ní Půlnoční želvička!');
    for (const id of Object.keys(Nest.COLORS)) assert.doesNotMatch(Promena.colorAdj(id, true), /á(\s|$)/, id);
});
