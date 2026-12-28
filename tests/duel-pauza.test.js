// Karetní duel proti lidem: pauza, na které se shodnou oba (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.32).
// První část je rozhodčí na serveru (duel-server.js), druhá spojení dvou telefonů (duel-lide.js) nad databází v paměti.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Duel = require('../duel.js');
const K = require('../duel-katalog.js');
const Server = require('../duel-server.js');
const L = require('./duel-lide-db.js');
const Lide = require('../duel-lide.js');
const { world } = require('./duel-lide-telefony.js');

const { T } = Server;
const S = Server.create();
const T0 = 1_000_000;

// --- Rozhodčí ---
const deckOf = (side) => {
    let i = 0;
    const next = () => Duel.rndKey(`pauza|${side}`, String(i++));
    const ids = [...Duel.shuffleBy(Object.keys(K.SPECIES), next).slice(0, K.RULES.CREATURES), ...Duel.shuffleBy(Object.keys(K.OTHERS), next).slice(0, K.RULES.OTHERS)];
    return ids.map(id => ({ id }));
};
const start = () => S.newGame({ seed: 'pauza', now: T0, first: 0, sides: [0, 1].map(side => ({ name: ['Karel', 'Jana'][side], hero: { name: `Hrdina${side}`, hp: 21, m: 3, ob: [{ t: 'zemepis', s: 2 }] }, deck: deckOf(side), topics: ['film'] })) }).game;
const here = (now) => ({ heard: [now - 1000, now - 1000] }); // oba se pořád ptají
const act = (game, side, action, now, opts = here(now)) => S.act(game, side, action, now, opts);
const go = (game, side, action, now, opts) => { const r = act(game, side, action, now, opts); assert.equal(r.error, '', JSON.stringify(action)); return r.game; };
const tick = (game, now, opts = here(now)) => S.tick(game, now, opts);
const P = (co, more) => ({ type: 'pauza', co, ...more });
const pz = (game, side, now) => S.look(game, side, now).pz;
const toTopic = () => { const g = go(start(), 0, { type: 'mulligan', cards: [] }, T0 + 1000); return go(g, 1, { type: 'mulligan', cards: [] }, T0 + 1000); };
const question = (game) => { const o = game.st.q.opts[game.st.q.pick]; return { type: 'question', data: { topic: o.t, id: 'polozka', title: 'Otázka', text: '', facts: [], clue: [], choices: ['Alfa', 'Beta', 'Gama', 'Delta'] }, correct: 1 }; };
const toQuestion = (game, now) => { const side = game.st.cur; const g = go(game, side, { type: 'topic', i: 0 }, now); return go(g, side, question(g), now); };
const toMain = (game, now) => go(toQuestion(game, now), game.st.cur, { type: 'answer', i: 1 }, now + 1000);
const main = () => toMain(toTopic(), T0 + 2000); // hráč 0 hraje karty od T0 + 3000

test('návrh: jde až po výměně karet, kterémukoli hráči, a hodiny hry se jím nezmění', () => {
    const fresh = start();
    assert.equal(act(fresh, 0, P('navrh'), T0 + 500).error, 'Teď se vyměňují karty.');
    assert.deepEqual(pz(fresh, 0, T0).faze, '');
    const g = main();
    const now = T0 + 5000;
    for (const side of [0, 1]) {
        const r = act(g, side, P('navrh'), now);
        assert.equal(r.error, '');
        assert.deepEqual(r.game.cl, g.cl, 'hodiny tahu běží dál beze změny');
        assert.equal(r.game.acted, g.acted, 'návrh se nepočítá jako ozvání v tahu');
        assert.equal(r.game.hv, g.hv, 'telefon pozná, že se hra nezměnila');
        const [mine, his] = [pz(r.game, side, now), pz(r.game, 1 - side, now)];
        assert.deepEqual([mine.faze, mine.moje, his.faze, his.moje], ['navrh', true, 'navrh', false]);
        assert.ok(his.zbyva >= T.PAUSE_ASK, 'na odpověď je celých 15 sekund i s cestou návrhu');
        assert.equal(act(r.game, side, P('navrh'), now + 100).error, 'Návrh pauzy už čeká na odpověď.');
        assert.equal(act(r.game, side, P('ano'), now + 100).error, 'Návrh pauzy už neplatí.', 'vlastní návrh si nikdo nepotvrdí');
    }
    assert.equal(act(g, 0, P('neco'), now).error, 'Neznámá akce.');
    assert.equal(act(g, 0, P('dal'), now).error, 'Hra už běží.');
});

test('návrh ukončí odmítnutí, uplynulá lhůta i konec hry, znovu jde za 60 sekund a nejvýš třikrát', () => {
    let g = go(main(), 1, P('navrh'), T0 + 5000);
    g = go(g, 0, P('ne'), T0 + 7000);
    assert.deepEqual([pz(g, 1, T0 + 7000).faze, pz(g, 1, T0 + 7000).odp, pz(g, 0, T0 + 7000).odp], ['', 'ne', '']);
    assert.equal(act(g, 1, P('navrh'), T0 + 8000).error, 'Pauzu můžeš znovu navrhnout za 59 s.');
    assert.equal(act(g, 0, P('navrh'), T0 + 8000).error, '', 'odmítnutí neomezuje toho druhého');
    // Soupeř návrh viděl a neodpověděl: telefon to pozná sám, stejně dopadne i telefon, který se vůbec neozve
    g = go(go(main(), 0, P('navrh'), T0 + 5000), 1, P('ne', { cas: true }), T0 + 21000);
    assert.equal(pz(g, 0, T0 + 21000).odp, 'cas');
    g = go(main(), 0, P('navrh'), T0 + 5000);
    const { end } = g.pz.stav;
    assert.equal(tick(g, end + T.NET).changed, false);
    const late = tick(g, end + T.NET + 1);
    assert.deepEqual([pz(late.game, 0, end + T.NET + 1).odp, late.game.st, late.game.cl], ['cas', g.st, g.cl]);
    assert.equal(late.game.hv, g.hv);
    assert.equal(act(g, 1, P('ano'), end + T.NET + 1).error, 'Návrh pauzy už neplatí.');
    // Tři návrhy za hru
    g = main();
    let now = T0 + 5000;
    for (let n = 0; n < Server.PAUSE_ASKS; n++) {
        g = go(go(g, 1, P('navrh'), now), 0, P('ne'), now + 500);
        g.cl.end = now + 10 * T.PAUSE_AGAIN; // hra kvůli testu stojí v jednom tahu
        now += T.PAUSE_AGAIN + 500;
    }
    assert.equal(pz(g, 1, now).navrhu, 0);
    assert.equal(act(g, 1, P('navrh'), now).error, 'Pauzu jde za hru navrhnout nejvýš 3×.');
    assert.equal(act(g, 0, P('navrh'), now).error, '');
    // Vzdání během návrhu
    const over = go(go(main(), 1, P('navrh'), T0 + 5000), 0, { type: 'concede' }, T0 + 6000);
    assert.deepEqual([over.over.why, over.pz.stav, S.look(over, 0, T0 + 6000).pz], ['concede', null, null]);
    assert.equal(act(over, 0, P('ano'), T0 + 6500).error, 'Hra už skončila.');
});

test('pauza: potvrzení hru zastaví na 5 minut, hrát nejde a hodiny ani zpráva o soupeřově tahu neběží', () => {
    const now = T0 + 23000; // hráč 0 má z 60 sekund ještě 40
    let g = go(main(), 1, P('navrh'), now - 1000);
    const r = act(g, 0, P('ano'), now);
    g = r.game;
    assert.deepEqual(g.cl, { phase: 'pauza', from: now, end: now + T.PAUSE }, 'termín pro databázi je konec pauzy');
    assert.equal(g.hv, g.ver, 'začátek pauzy jde běžnou cestou jako změna hry');
    for (const side of [0, 1]) {
        assert.deepEqual([r.out[side].clock, r.out[side].ceka], [null, false]);
        const p = r.out[side].pz;
        assert.deepEqual([p.faze, p.zbyva, p.celkem, p.chci, p.souper, p.pauz], ['pauza', T.PAUSE, T.PAUSE, false, false, 1]);
    }
    for (const action of [{ type: 'end' }, { type: 'attack', u: 1, target: 'hero' }, { type: 'play', u: g.st.p[0].hand[0].u }, { type: 'ready' }]) assert.equal(act(g, 0, action, now + 5000).error, 'Hra je pozastavená.');
    assert.equal(act(g, 1, { type: 'end' }, now + 5000).error, 'Hra je pozastavená.');
    assert.equal(act(g, 1, P('navrh'), now + 5000).error, 'Hra už je pozastavená.');
    assert.equal(tick(g, now + T.PAUSE).changed, false);
    // Vzdát se jde i v pauze
    const quit = act(g, 1, { type: 'concede' }, now + 9000).game;
    assert.deepEqual([quit.over.side, quit.over.why, quit.pz.stav], [0, 'concede', null]);
});

test('oba chtějí pokračovat: po 3 sekundách jede hra dál se zbývajícím časem, nejmíň 20 sekund a nejvýš celá část tahu', () => {
    const resume = (left, first) => {
        const g0 = main();
        const now = g0.cl.end - left;
        let g = go(go(g0, 1, P('navrh'), now - 500), 0, P('ano'), now);
        g = go(g, first, P('dal'), now + 60000);
        const [mine, his] = [pz(g, first, now + 60000), pz(g, 1 - first, now + 60000)];
        assert.deepEqual([mine.chci, mine.souper, his.chci, his.souper, g.cl.phase], [true, false, false, true, 'pauza']);
        assert.equal(g.hv, g.ver - 1, 'klepnutí jednoho hráče hru nemění');
        const r = act(g, 1 - first, P('dal'), now + 70000);
        assert.deepEqual([r.out[0].pz.faze, r.out[0].pz.start, r.out[1].pz.start, r.game.idle, r.game.acted], ['', T.PAUSE_GO, T.PAUSE_GO, [0, 0], true]);
        assert.equal(r.game.hv, r.game.ver);
        assert.equal(r.game.cl.phase, 'main');
        return [r.game, r.game.cl.end - (now + 70000 + T.PAUSE_GO)];
    };
    assert.equal(resume(40000, 0)[1], 40000);
    assert.equal(resume(40000, 1)[1], 40000);
    const [low, left] = resume(4000, 0);
    assert.equal(left, T.PAUSE_MIN);
    assert.equal(act(low, 0, { type: 'end' }, low.cl.end).error, '', 'po pauze se hraje normálně');
    // Hráč, který se v tahu ještě neozval, má 30 sekund, po prvním zahrání 60. Pauza na tom nic nemění
    const topic = toTopic();
    let g = tick(topic, topic.cl.end + T.NET + 1).game; // okruh vybere server
    g = go(g, 0, question(g), topic.cl.end + T.NET + 500);
    g = tick(g, g.cl.end + T.NET + 1).game;
    assert.deepEqual([g.cl.phase, g.cl.end - g.cl.from, g.acted], ['main', T.MAIN_IDLE, false]);
    const now = g.cl.end - 10000;
    g = go(go(g, 1, P('navrh'), now - 500), 0, P('ano'), now);
    g = go(go(g, 0, P('dal'), now + 1000), 1, P('dal'), now + 2000);
    assert.deepEqual([g.cl.end - now - 5000, g.cl.end - g.cl.from], [T.PAUSE_MIN, T.MAIN_IDLE]);
    g.st.p[0].mana = 10;
    const play = Duel.legalActions(g.st, 0).find(a => a.type === 'play');
    const { from } = g.cl;
    g = go(g, 0, play, now + 9000);
    assert.equal(g.cl.end, from + T.MAIN);
});

test('otázka: kdo odpovídá, o návrhu neví, lhůta začne po odpovědi a domluvená pauza taky', () => {
    let g = toQuestion(toTopic(), T0 + 2000);
    g = go(g, 1, P('navrh'), T0 + 4000);
    assert.deepEqual([pz(g, 0, T0 + 4000).faze, pz(g, 1, T0 + 4000).faze, pz(g, 1, T0 + 4000).zbyva], ['', 'navrh', null], 'hráč na tahu o návrhu neví, ten druhý vidí, že se čeká');
    assert.equal(g.cl.phase, 'question');
    const r = act(g, 0, { type: 'answer', i: 1 }, T0 + 6000);
    assert.deepEqual([r.out[0].pz.faze, r.out[0].pz.zbyva >= T.PAUSE_ASK, r.game.cl.phase], ['navrh', true, 'main']);
    // Ten, kdo odpovídá, navrhne a soupeř souhlasí: hodiny otázky běží dál, pauza začne odpovědí
    g = go(toQuestion(toTopic(), T0 + 2000), 0, P('navrh'), T0 + 3000);
    const { cl } = g;
    g = go(g, 1, P('ano'), T0 + 4000);
    assert.deepEqual([g.cl, pz(g, 0, T0 + 4000).faze, pz(g, 1, T0 + 4000).faze], [cl, 'ano', 'ano']);
    assert.equal(act(g, 0, P('navrh'), T0 + 4500).error, 'Pauza začne hned po odpovědi na otázku.');
    const done = go(g, 0, { type: 'answer', i: 1 }, T0 + 5000);
    assert.deepEqual([done.cl.phase, done.cl.from, done.pz.stav.left, done.pz.stav.full], ['pauza', T0 + 5000, T.MAIN, T.MAIN]);
    // Stejně to dopadne, když otázka vyprší
    const late = tick(g, cl.end + T.NET + 1).game;
    assert.deepEqual([late.st.phase, late.cl.phase, late.cl.from], ['main', 'pauza', cl.end + T.NET]);
    // Navrhnou-li pauzu oba naráz, shodli se, a návrh toho druhého se nepočítá
    const both = go(go(main(), 0, P('navrh'), T0 + 5000), 1, P('navrh'), T0 + 5100);
    assert.deepEqual([both.cl.phase, both.pz.navrhy], ['pauza', [1, 0]]);
});

test('návrh přes konec tahu: soupeř, který začne vybírat okruh, ho uvidí až po odpovědi', () => {
    let g = go(main(), 0, P('navrh'), T0 + 5000);
    const r = act(g, 0, { type: 'end' }, T0 + 6000);
    assert.deepEqual([r.out[0].pz.faze, r.out[0].pz.zbyva, r.out[1].pz.faze], ['navrh', null, '']);
    // Kdo ho stihl potvrdit ještě před koncem tahu, má dostat pauzu
    assert.equal(act(r.game, 1, P('ano'), T0 + 6100).game.cl.phase, 'pauza');
    g = toMain(r.game, T0 + 8000);
    assert.equal(pz(g, 1, T0 + 9000).faze, 'navrh');
    // Vlastní tah navrhovatele příjemce nevyruší, tam lhůta běží dál
    const mine = go(main(), 1, P('navrh'), T0 + 5000);
    const next = go(mine, 0, { type: 'end' }, T0 + 6000);
    assert.equal(next.pz.stav.end, mine.pz.stav.end);
});

test('pauza při výběru okruhu: po ní jsou v nabídce jiné okruhy a na výběr je celý čas', () => {
    const g0 = toTopic();
    const seen = g0.st.q.opts.map(o => o.key);
    let g = go(go(g0, 0, P('navrh'), T0 + 2000), 1, P('ano'), T0 + 3000);
    assert.equal(g.cl.phase, 'pauza');
    assert.equal(act(g, 0, { type: 'topic', i: 0 }, T0 + 4000).error, 'Hra je pozastavená.');
    g = go(go(g, 0, P('dal'), T0 + 5000), 1, P('dal'), T0 + 6000);
    assert.equal(g.st.q.opts.length, 3);
    assert.equal(g.st.q.opts.filter(o => seen.includes(o.key)).length, 0, 'k okruhům z doby před pauzou nejde nic dohledat');
    assert.deepEqual(g.cl, { phase: 'topic', from: T0 + 9000, end: T0 + 9000 + T.TOPIC, ms: T.TOPIC });
    assert.equal(act(g, 0, { type: 'topic', i: 1 }, T0 + 10000).error, '');
});

test('pauza doběhla: kdo na Chci pokračovat neklepl, má za sebou prázdný tah, i když se v něm předtím ozval', () => {
    const paused = (chce) => {
        let g = go(main(), 1, P('navrh'), T0 + 5000);
        g = go(g, 0, P('ano'), T0 + 6000);
        for (const side of chce) g = go(g, side, P('dal'), T0 + 8000);
        return g;
    };
    const end = T0 + 6000 + T.PAUSE;
    // Hráč na tahu se nevrátil: tah doběhne naprázdno, soupeř odehraje svůj a jeho další výběr okruhu má 15 sekund
    let g = tick(paused([1]), end + T.NET + 1).game;
    assert.deepEqual([g.idle, g.acted, g.cl.phase, g.cl.from <= end + T.NET, g.cl.end - (end + T.NET)], [[1, 0], false, 'main', true, 57000]);
    g = tick(g, g.cl.end + T.NET + 1).game;
    assert.deepEqual([g.st.cur, g.idle], [1, [2, 0]]);
    let now = g.cl.from + 1000;
    g = toMain(g, now);
    g = go(g, 1, { type: 'end' }, now + 2000);
    assert.deepEqual([g.st.cur, g.cl.ms], [0, T.BACK]);
    const lost = tick(g, g.cl.end + T.NET + 1);
    assert.deepEqual([lost.game.over.side, lost.game.over.why, lost.out[0].over.poPauze, lost.out[1].over.vysledek], [1, 'idle', true, 'win']);
    // Kdo se v tahu po pauze ozval, žádný postih nemá
    g = tick(paused([1]), end + T.NET + 1).game;
    g = go(g, 0, { type: 'end' }, end + 9000);
    assert.deepEqual([g.idle, g.pz.prazdny], [[0, 0], [false, false]]);
    // Čekající hráč, který se nevrátil, má 15 sekund hned ve svém prvním výběru okruhu
    g = tick(paused([0]), end + T.NET + 1).game;
    assert.deepEqual([g.idle, g.acted], [[0, 1], true]);
    g = go(g, 0, { type: 'end' }, end + 9000);
    assert.deepEqual([g.st.cur, g.cl.ms], [1, T.BACK]);
    assert.equal(tick(g, g.cl.end + T.NET + 1).game.over.side, 0);
    // Klepnutí těsně po konci pauzy už nic nezmění a hra běží
    assert.equal(act(paused([0]), 1, P('dal'), end + T.NET + 1).error, 'Hra už běží.');
    assert.equal(act(paused([0]), 1, P('dal'), end + T.NET).game.idle[1], 0);
    // Prohra bez pauzy se od prohry po pauze pozná
    g = toTopic();
    g.idle = [1, 0];
    g.cl.ms = T.BACK;
    assert.equal('poPauze' in tick(g, g.cl.end + T.NET + 1).out[0].over, false);
});

test('odešli oba: po návratu prvního hra běží dál od té chvíle, pauza se nenatáhne a po 10 minutách se hra zruší', () => {
    const since = T0 + 6000;
    const g = go(go(main(), 1, P('navrh'), T0 + 5000), 0, P('ano'), since);
    const end = since + T.PAUSE;
    for (const heard of [[since, since], [end + 100000 - 50, since]]) { // telefon po návratu se mohl nejdřív zeptat databáze
        const back = end + 100000;
        const r = act(g, 0, [], back, { heard });
        assert.deepEqual([r.game.over, r.game.cl.phase, r.game.idle, r.game.st.cur], [null, 'main', [1, 1], 0], 'hra nepropadla');
        assert.equal(r.game.cl.end - back, 57000, 'hráč má zbytek svého času od návratu');
        assert.equal(pz(r.game, 0, back).faze, '');
    }
    // Oba pryč už před pauzou i během ní: pauza kratší než AWAY nic nenatáhne
    assert.equal(act(g, 0, [], end - 1000, { heard: [since, since] }).changed, false);
    const gone = act(g, 0, [], since + T.DEAD + 1, { heard: [since, since] });
    assert.deepEqual([gone.game.over.why, gone.game.over.side, gone.game.pz.stav], ['zrusena', null, null]);
    const pulsed = act(g, 0, [], end + T.DEAD + 1, { heard: [end + T.DEAD, since] });
    assert.equal(pulsed.game.over.why, 'zrusena', 'pauzu, kterou 10 minut nikdo neukončil, nezachrání čerstvý dotaz do databáze');
});

test('nejvýš dvě pauzy za hru dohromady', () => {
    let g = main();
    let now = T0 + 5000;
    for (const side of [0, 1]) {
        g = go(go(g, side, P('navrh'), now), 1 - side, P('ano'), now + 1000);
        assert.equal(g.cl.phase, 'pauza');
        g = go(go(g, 0, P('dal'), now + 2000), 1, P('dal'), now + 3000);
        now += 8000;
    }
    assert.equal(pz(g, 0, now).pauz, 0);
    for (const side of [0, 1]) assert.equal(act(g, side, P('navrh'), now).error, 'Obě pauzy už v téhle hře byly.');
});

test('hra ze staršího enginu bez pauzy: rozhodčí ji dohraje a zpráva o pauze nic neříká', () => {
    const old = JSON.parse(JSON.stringify(main()));
    delete old.pz;
    delete old.hv;
    assert.equal(act(old, 0, P('navrh'), T0 + 5000).error, 'Neznámá akce.');
    const r = act(old, 0, { type: 'end' }, T0 + 5000);
    assert.equal(r.error, '');
    assert.equal('pz' in r.out[0] || 'hv' in r.out[0], false);
    assert.equal(tick(r.game, r.game.cl.end + T.NET + 1).changed, true);
});

// --- Dva telefony ---
const drain = (p) => { for (let m = p.game.take(); m; m = p.game.take()) p.jumps = (p.jumps || 0) + (m.jump ? 1 : 0); };
const turnOf = (w) => w.phones.findIndex(p => p.game.view.cur === 0 && p.game.view.phase !== 'mulligan');
// Hráč na tahu vybere okruh a dostane otázku, answer = i odpoví
const topic = (p) => { const r = p.game.act({ type: 'topic', i: 0 }); assert.ok(!r.error, r.error); p.game.question(L.question(p.game.view.q.opts[p.game.view.q.pick].t, 7), 1); };
const begin = async (upto = 'main') => {
    const w = await world();
    const hra = await w.start();
    for (const p of w.phones) { const r = p.game.act({ type: 'mulligan', cards: [] }); await w.wait(r.wait); }
    await w.run(4000);
    w.phones.forEach(drain);
    const p = w.phones[turnOf(w)];
    const q = w.phones[1 - turnOf(w)];
    if (upto !== 'topic') { topic(p); await w.run(4000); drain(q); }
    if (upto === 'main') { const r = p.game.act({ type: 'answer', i: 1, correct: true }); assert.ok(!r.error, r.error); await w.run(4000); drain(q); }
    return { w, hra, p, q };
};
// Odehraje tahy naprázdno, dokud hráč na tahu nemá kartu, kterou telefon umí zahrát sám. Vrací hráče na tahu a toho druhého
const untilPlayable = async (w) => {
    for (let n = 0; n < 12; n++) {
        const p = w.phones[turnOf(w)];
        const q = w.phones[1 - turnOf(w)];
        if (p.game.view.phase === 'topic') { topic(p); await w.run(500); await w.wait(p.game.act({ type: 'answer', i: 1, correct: true }).wait); await w.run(4000); drain(q); }
        if (playable(p)) return [p, q];
        await w.wait(p.game.act({ type: 'end' }).wait);
        await w.run(4000);
        drain(q);
    }
    throw new Error('nikdo nemá kartu k zahrání');
};
const sees = (p) => (p.game.pz ? p.game.pz.faze : null);
const playable = (p) => Duel.legalActions(p.game.view, 0).find(a => a.type === 'play' && Lide.predict(p.game.view, a).sure);

test('telefony: návrh, souhlas, pauza a pokračování, zpráva o návrhu nic nepřehrává', async () => {
    const { w, hra, p, q } = await begin();
    const news = p.news;
    const asked = w.wait(q.game.pause('navrh'));
    assert.deepEqual(await asked, { error: '' });
    assert.deepEqual([sees(q), q.game.pz.moje], ['navrh', true]);
    await w.run(15500); // hráč na tahu se ptá po 15 sekundách
    assert.deepEqual([sees(p), p.game.pz.moje, p.news, p.game.waiting()], ['navrh', false, news, false]);
    assert.ok(p.game.pz.until - w.db.clock.t > 0);
    assert.deepEqual(await w.wait(p.game.pause('ano')), { error: '' });
    assert.deepEqual([sees(p), p.game.paused()], ['pauza', true]);
    drain(p);
    assert.equal(p.game.clock, null);
    assert.equal(p.game.act({ type: 'end' }).error, 'Hra je pozastavená.');
    await w.run(3500);
    assert.equal(sees(q), 'pauza');
    drain(q);
    // V pauze se oba ptají řídčeji
    const before = [p, q].map(x => x.sent.length);
    await w.run(60000);
    for (const [i, x] of [p, q].entries()) { const n = x.sent.length - before[i]; assert.ok(n >= 10 && n <= 13, `dotazů za minutu pauzy: ${n}`); assert.ok(x.sent.slice(before[i]).every(s => s.co === 'duel_pulse')); }
    await w.wait(p.game.pause('dal'));
    await w.run(5500);
    assert.deepEqual([p.game.pz.chci, q.game.pz.souper, sees(q)], [true, true, 'pauza']);
    await w.wait(q.game.pause('dal'));
    await w.run(3200);
    for (const x of [p, q]) { drain(x); assert.deepEqual([sees(x), x.game.clock.faze], ['', 'main']); }
    const r = p.game.act({ type: 'end' });
    await w.wait(r.wait);
    await w.run(4000);
    drain(q);
    assert.equal(q.game.view.cur, 0, 'hra pokračuje');
    assert.deepEqual([p.fixes, q.fixes, p.gone, q.gone], [[], [], null, null]);
    assert.equal(w.db.games.get(hra).state.pz.n, 1);
});

test('telefony: rozehrané karty kvůli návrhu nepropadnou, dávka se pošle znovu se stejným klíčem', async () => {
    const { w, hra } = await begin();
    const [p, q] = await untilPlayable(w);
    const card = playable(p);
    await w.wait(q.game.pause('navrh')); // hráč na tahu o něm ještě neví
    const r = p.game.act(card);
    assert.ok(!r.error && !r.wait);
    const ver = w.db.games.get(hra).ver;
    await w.run(9000); // karta odejde sama po 8 sekundách
    const sent = p.tahy().filter(x => x.body.akce.some(a => a.type === 'play'));
    assert.deepEqual([sent.length, sent[0].body.klic === sent[1].body.klic, sent[1].body.ver], [2, true, ver]);
    assert.deepEqual([p.fixes, p.game.pending()], [[], false]);
    assert.ok(Lide.same(p.game.view, w.truth(hra, w.phones.indexOf(p))), 'karta leží na poli i na serveru');
    assert.equal(sees(p), 'navrh');
    // Souhlas s neodeslanou kartou: nejdřív karta, potom pauza
    const next = playable(p);
    if (next) assert.ok(!p.game.act(next).error);
    await w.wait(p.game.pause('ano'));
    assert.equal(sees(p), 'pauza');
    drain(p);
    assert.ok(Lide.same(p.game.view, w.truth(hra, w.phones.indexOf(p))));
    assert.deepEqual(p.fixes, []);
});

test('telefony: akce pauzy, která narazí na mezitím zahranou kartu, se pošle znovu a animace nezmizí', async () => {
    const { w } = await begin();
    const [p, q] = await untilPlayable(w);
    const card = playable(p);
    p.game.act(card);
    p.game.flush();
    await w.run(200); // karta je na serveru, soupeř o ní ještě neví
    assert.deepEqual(await w.wait(q.game.pause('navrh')), { error: '' });
    assert.ok(q.tahy().filter(x => x.body.akce[0].type === 'pauza').length >= 2, 'první pokus narazil na posun');
    assert.equal(q.game.waiting(), true);
    const msg = q.game.take();
    assert.ok(msg.steps.length && !msg.jump, 'zahraná karta se přehraje jako vždycky');
    assert.deepEqual([sees(q), q.fixes, q.gone], ['navrh', [], null]);
    // Karty se během vlastního návrhu posílají hned, ať je pauza nezastihne v telefonu
    await w.run(16000);
    await w.wait(p.game.pause('ne'));
    await w.run(3500);
    assert.deepEqual([sees(q), q.game.pz.odp], ['', 'ne']);
});

test('telefony: vlastní návrh na tahu posílá karty hned a propadlý návrh dořeší telefon toho, kdo navrhl', async () => {
    const { w, p, q } = await begin();
    q.net = () => ({ ztrata: 'tam' }); // soupeř vypadl
    await w.wait(p.game.pause('navrh'));
    const card = playable(p);
    if (card) { const n = p.tahy().length; p.game.act(card); await w.run(200); assert.equal(p.tahy().length, n + 1); }
    await w.run(24000);
    assert.deepEqual([sees(p), p.game.pz.odp, p.game.waiting(), p.fixes], ['', 'cas', false, []]);
    assert.ok(p.game.pz.znovu > w.db.clock.t);
    assert.match((await w.wait(p.game.pause('navrh'))).error, /^Pauzu můžeš znovu navrhnout za \d+ s\.$/);
});

test('telefony: pauza začne po odpovědi a karty se do ní nestihnou zahrát', async () => {
    const { w, p, q } = await begin('question');
    await w.wait(p.game.pause('navrh'));
    await w.run(3500);
    assert.equal(sees(q), 'navrh');
    await w.wait(q.game.pause('ano'));
    await w.run(3500);
    assert.deepEqual([sees(p), p.game.waiting(), p.game.clock.faze], ['ano', false, 'question'], 'otázka běží dál');
    const r = await w.wait(p.game.act({ type: 'answer', i: 1, correct: true }).wait);
    assert.ok(!r.error && r.steps.length, 'odpověď se vyhodnotí jako vždycky');
    assert.deepEqual([sees(p), p.game.clock, p.fixes], ['pauza', null, []]);
    await w.run(3500);
    drain(q);
    assert.deepEqual([sees(q), q.game.view.phase], ['pauza', 'main']);
});

test('telefony: konec pauzy bez klepnutí, návrat na jiný telefon uprostřed pauzy a prohra toho, kdo se nevrátil', async () => {
    const { w, hra, p, q } = await begin();
    await w.wait(q.game.pause('navrh'));
    await w.run(15500);
    await w.wait(p.game.pause('ano'));
    await w.run(3500);
    drain(p); drain(q);
    await w.run(100000);
    // Obnovení stránky: nové spojení dostane pauzu i se zbývajícím časem
    q.game.close();
    const { msg } = await w.wait(q.play(hra).enter());
    assert.equal(msg.pz.faze, 'pauza');
    const left = q.game.pz.until - w.db.clock.t;
    assert.ok(left > 190000 && left < 200000, `zbývá ${left}`);
    await w.wait(q.game.pause('dal'));
    p.game.close(); // hráč na tahu aplikaci zavřel
    await w.run(left + T.NET + 2000);
    drain(q);
    assert.deepEqual([sees(q), q.game.clock.faze, q.game.clock.moje], ['', 'main', false]);
    // Jeho tah doběhne naprázdno, soupeř odehraje svůj a pak vyhrává
    await w.run(T.MAIN + 10000, () => { drain(q); return q.game.view.cur === 0; });
    assert.equal(q.game.view.phase, 'topic');
    topic(q);
    await w.run(500);
    q.game.act({ type: 'answer', i: 1, correct: true });
    await w.run(500);
    await w.wait(q.game.act({ type: 'end' }).wait);
    await w.run(T.BACK + T.WATCH + 10000);
    drain(q);
    assert.deepEqual([q.game.over.vysledek, q.game.over.proc, q.game.over.poPauze, q.gone], ['win', 'idle', true, null]);
    assert.equal(w.db.games.get(hra).status, 'konec');
});

test('telefony: vzdání v pauze, konec hry při nepotvrzeném návrhu a hra ze staršího enginu', async () => {
    const { w, p, q } = await begin();
    await w.wait(q.game.pause('navrh'));
    await w.run(15500);
    await w.wait(p.game.pause('ano'));
    drain(p);
    await w.wait(p.game.concede());
    assert.equal(p.game.over.vysledek, 'loss');
    assert.deepEqual(await p.game.pause('dal'), { error: '' });
    await w.run(5500);
    drain(q);
    assert.deepEqual([q.game.over.vysledek, q.game.pz, p.gone, q.gone], ['win', null, null, null]);
    // Zpráva bez pz: telefon pauzu nezná a nic nenabízí
    const { msg } = { msg: Lide.openMessage({ view: {}, steps: [], q: null, clock: null, over: null }, 3, 0) };
    assert.equal(msg.pz, null);
});

// --- Texty a nabídka ---
const Pauza = require('../duel-pauza-ui.js');
const plainText = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const slipState = (more) => ({ faze: '', pauz: 2, navrhu: 3, znovu: 0, odp: '', start: 0, until: 0, ...more });

test('nabídka hry: tlačítko říká, proč pauzu teď navrhnout nejde, a na návrh soupeře jde odpovědět i odtud', () => {
    const menu = (more) => Pauza.menuHtml(slipState(more), 1000);
    assert.equal(plainText(menu()), 'Navrhnout pauzu 5 minut, soupeř musí souhlasit');
    assert.doesNotMatch(menu(), /disabled/);
    for (const [more, why] of [
        [{ faze: 'navrh', moje: true }, 'Čeká se na odpověď soupeře'], [{ faze: 'ano', moje: true }, 'Začne hned po odpovědi na otázku'],
        [{ pauz: 0 }, 'Obě pauzy už v téhle hře byly'], [{ navrhu: 0 }, 'Všechny 3 návrhy už máš za sebou'], [{ znovu: 42500 }, 'Znovu to půjde za 42 s']
    ]) { assert.equal(plainText(menu(more)), `Navrhnout pauzu ${why}`); assert.match(menu(more), /disabled/); }
    assert.match(menu({ faze: 'navrh', moje: false }), /data-duel-act="net-pauza-ano"/);
    assert.deepEqual([Pauza.outcomeText('ne', 'Jana'), Pauza.outcomeText('cas', 'Jana')], ['Jana teď pauzu nechce.', 'Jana na návrh pauzy neodpovídá.']);
    assert.match(Pauza.slipHtml('ptam', { name: '<b>x' }), /&lt;b/, 'jméno soupeře se vkládá bezpečně');
});

test('hra ze staršího enginu: nabídka pauzu nemá a obrazovka na ni nesáhne', () => {
    const calls = [];
    const root = { querySelector: () => null };
    const game = { pz: null, over: null, pause: () => { calls.push('pauza'); return Promise.resolve({ error: '' }); } };
    const ui = Pauza.create({ game, name: 'Jana', avatar: '', now: () => 5000 });
    ui.attach({ root: () => root, state: () => ({ phase: 'main' }), busy: () => false, setHtml: () => calls.push('html'), live: () => calls.push('live'), modal: () => calls.push('modal'), calm: () => calls.push('calm') });
    ui.tick();
    ui.act('navrh');
    assert.deepEqual([ui.menuHtml(), ui.paused(), calls], ['', false, []]);
    game.pz = slipState();
    assert.match(ui.menuHtml(), /data-dpz-menu/);
});
