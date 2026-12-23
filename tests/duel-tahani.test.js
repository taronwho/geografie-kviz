'use strict';
// Karetní duel, hraní přetažením (duel-tahani-ui.js, oddíl 85.30): rozlišení gest, kam karta patří a co se stane při puštění.
// Skutečné tažení prstem je v tests/e2e-duel.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const Duel = require('../duel.js');
const T = require('../duel-tahani-ui.js');
const P = require('./duel-prohlizec.js');

// Pozice v mém tahu: mine a their = tvorové na polích (umí hned zaútočit), hand = moje ruka, mana = lucerny
const position = ({ mine = [], their = [], hand = [], mana = 8 } = {}) => {
    let st = P.toMain(P.gameSave(P.nestOf(6)).game.st);
    st.p.forEach(p => { p.board = []; p.hand = []; p.secrets = []; });
    for (const id of mine) st = Duel.place(st, 0, { id }, { ready: true }).state;
    for (const id of their) st = Duel.place(st, 1, { id }, { ready: true }).state;
    for (const id of hand) st = Duel.giveCard(st, 0, { id }).state;
    st.p[0].mana = mana;
    return st;
};
const card = (st, id) => st.p[0].hand.find(c => c.id === id);
const unit = (st, side, id) => st.p[side].board.find(c => c.id === id).u;

test('gesto: nahoru zvedne, do strany listuje, dolů a od kraje displeje nic, z tvora vede šipka', () => {
    const go = (kind, dx, dy, x = 180) => T.decide({ kind, dx, dy, x, w: 360 });
    assert.equal(go('ruka', 2, -5), '', 'pod osm bodů se ještě čeká, může to být klepnutí nebo podržení');
    assert.equal(go('ruka', 1, -9), 'zvednout');
    assert.equal(go('ruka', 9, -9), 'zvednout', 'šikmo nahoru se bere jako zvednutí');
    assert.equal(go('ruka', 14, -3), 'vejir');
    assert.equal(go('ruka', -14, 2), 'vejir');
    assert.equal(go('ruka', 2, 14), 'nic');
    // Gesto Zpět v telefonu začíná u kraje a míří dovnitř
    assert.equal(go('ruka', 14, -3, 6), 'nic');
    assert.equal(go('ruka', -14, -3, 355), 'nic');
    assert.equal(go('tvor', 14, 0, 6), 'nic');
    assert.equal(go('ruka', 2, -14, 6), 'zvednout', 'karta u kraje jde nahoru normálně zvednout');
    for (const [dx, dy] of [[12, 0], [0, -12], [-9, 9]]) assert.equal(go('tvor', dx, dy), 'sipka');
});

test('kam karta patří: tvor na pole, Prostředí na pařez, Lest na své místo, Pomůcka na platné tvory', () => {
    const st = position({ mine: ['kachna', 'labut'], their: ['sykora', 'vrabec'], hand: ['vrabec', 'louka', 'ostruzini', 'vitaminy', 'sisky', 'mapa', 'kos', 'vyr'] });
    const plan = (id) => T.planFor(st, card(st, id));
    const mine = st.p[0].board.map(c => c.u);
    const their = st.p[1].board.map(c => c.u);
    assert.deepEqual(plan('vrabec'), { kind: 'tvor', zone: 'field', targets: [], direct: [] });
    assert.equal(plan('louka').zone, 'mid');
    assert.equal(plan('mapa').zone, 'mid', 'Pomůcka bez cíle se pokládá doprostřed');
    assert.equal(plan('ostruzini').zone, 'lest');
    assert.deepEqual(plan('vitaminy'), { kind: 'pomucka', zone: '', targets: mine, direct: mine });
    assert.deepEqual(plan('sisky').direct, their);
    // Tvor s účinkem na vlastního tvora se pokládá na pole a cíl se vybere potom, na soupeřova ho jde pustit rovnou
    assert.deepEqual({ zone: plan('kos').zone, targets: plan('kos').targets, direct: plan('kos').direct }, { zone: 'field', targets: mine, direct: [] });
    assert.deepEqual(plan('vyr').direct, their);
});

test('vejce: pokládá se na pole jako tvor, plné pole ho nepřijme, Pomůcka ani schopnost na něj nemíří', () => {
    const st = position({ mine: ['kachna', 'vejce-bezne'], their: ['sykora', 'vejce-super'], hand: ['vejce-vzacne', 'vitaminy', 'sisky', 'vyr'] });
    assert.deepEqual(T.planFor(st, card(st, 'vejce-vzacne')), { kind: 'vejce', zone: 'field', targets: [], direct: [] });
    assert.deepEqual(T.planFor(st, card(st, 'vitaminy')).targets, [unit(st, 0, 'kachna')]);
    assert.deepEqual(T.planFor(st, card(st, 'sisky')).targets, [unit(st, 1, 'sykora')]);
    assert.deepEqual(T.planFor(st, card(st, 'vyr')).direct, [unit(st, 1, 'sykora')]);
    assert.equal(T.WRONG_EGG, 'Na vejce žádná karta nepůsobí.');
});

// Plocha jako na telefonu 390 × 780: soupeřovi tvorové nahoře, pařez, moje pole, ruka
const zones = { field: { top: 300, bottom: 505 }, mid: { top: 235, bottom: 505 }, lest: { top: 235, bottom: 590 }, hand: 610 };
const places = [{ key: 11, side: 1, x: 100, y: 175, w: 90, h: 126 }, { key: 12, side: 1, x: 200, y: 175, w: 90, h: 126 }, { key: 21, side: 0, x: 150, y: 425, w: 90, h: 126 }];
const drop = (plan, x, y, up = 90) => { const { free, ...rest } = T.dropOf({ plan, finger: { x, y }, card: { x, y: y - up }, places, zones }); return rest; };

test('puštění karty: pole hraje, ruka a cizí místa vracejí', () => {
    const unitPlan = { zone: 'field', targets: [], direct: [] };
    assert.deepEqual(drop(unitPlan, 200, 430), { act: 'play' });
    assert.deepEqual(drop(unitPlan, 200, 560), { act: 'play' }, 'stačí, když je nad polem karta, prst může být níž');
    assert.deepEqual(drop(unitPlan, 200, 700), { act: 'back' }, 'nad rukou se karta vždy vrátí');
    assert.deepEqual(drop(unitPlan, 200, 150), { act: 'back' }, 'na soupeřovo pole tvor nepatří');
    assert.deepEqual(drop({ zone: 'mid', targets: [], direct: [] }, 200, 270), { act: 'play' });
    assert.deepEqual(drop({ zone: 'lest', targets: [], direct: [] }, 60, 560), { act: 'play' });
});

test('puštění na cíl: jen platný tvor, jediný cíl se vybere sám, více cílů počká na výběr', () => {
    const tool = { zone: '', targets: [11, 12], direct: [11, 12] };
    assert.deepEqual(drop(tool, 100, 180), { act: 'play', target: 11 });
    assert.deepEqual(drop(tool, 200, 265), { act: 'play', target: 12 }, 'míří i karta, kterou prst nese nad sebou');
    assert.deepEqual(drop(tool, 150, 425), { act: 'back', wrong: 21 }, 'na vlastního tvora útočná Pomůcka nepůsobí');
    assert.deepEqual(drop(tool, 370, 330), { act: 'back' });
    const hunter = { zone: 'field', targets: [11, 12], direct: [11, 12] };
    assert.deepEqual(drop(hunter, 100, 175), { act: 'play', target: 11 }, 'tvora jde pustit rovnou na oběť');
    assert.deepEqual(drop(hunter, 300, 430), { act: 'wait' });
    assert.deepEqual(drop({ zone: 'field', targets: [12], direct: [12] }, 300, 430), { act: 'play', target: 12 });
    // Mezi dvěma kartami rozhodne bližší střed
    assert.equal(T.nearest({ x: 148, y: 175 }, places), 11);
    assert.equal(T.nearest({ x: 153, y: 175 }, places), 12);
    assert.equal(T.nearest({ x: 350, y: 175 }, places), null);
});

test('každá karta, kterou jde zahrát, jde zahrát i přetažením a engine puštění přijme', () => {
    const all = [...require('../duel-katalog.js').SPECIES_IDS, ...require('../duel-katalog.js').OTHER_IDS, ...require('../duel-katalog.js').EGG_IDS];
    for (const id of all) {
        const st = position({ mine: ['kachna'], their: ['sykora'], hand: [id] });
        const c = card(st, id);
        const plays = Duel.legalActions(st, 0).filter(a => a.type === 'play' && a.u === c.u);
        if (!plays.length) continue;
        const plan = T.planFor(st, c);
        const spots = [{ key: unit(st, 1, 'sykora'), x: 100, y: 175, w: 90, h: 126 }, { key: unit(st, 0, 'kachna'), x: 150, y: 425, w: 90, h: 126 }];
        // Pole vpravo dole, nebo cíl
        const goal = plan.zone ? { x: 330, y: plan.zone === 'lest' ? 540 : 400 } : spots.find(p => plan.direct.includes(p.key));
        const out = T.dropOf({ plan, finger: goal, card: { x: goal.x, y: goal.y - 60 }, places: spots, zones });
        assert.equal(out.act, 'play', id);
        const result = Duel.apply(st, { type: 'play', u: c.u, ...(out.target === undefined ? {} : { target: out.target }) });
        assert.ok(!result.error, `${id}: ${result.error}`);
        // Stejná karta podruhé: engine ji odmítne, dvojí zahrání není možné
        assert.ok(Duel.apply(result.state, { type: 'play', u: c.u }).error, id);
    }
});
