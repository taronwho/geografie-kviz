// Karetní duel: simulace rovnováhy (docs/sovicka/85-karetni-duel.md, oddíly 85.8, 85.19, 85.25, 85.27 a 85.43).
// Hraje skutečný engine (duel.js) s hladovým botem (SIM_BOT v duel-boti.js) na obou stranách, oba odpovídají správně v 70 %, začíná se
// střídavě. Velikost balíčku a nabídky čte z RULES v duel-katalog.js. Režimy (počet her N, jiné semínko LABEL):
//   node scripts/duel-sim.js          smíšené balíčky: 12 náhodných různých druhů ze všech 80 v základní síle a 6 dalších karet
//                                     náhodně z nabídky. Výhra balíčků s druhem (cíl 47 až 53 %) a s každou Pomůckou, Prostředím a Lstí,
//                                     začínající, délka hry, únava. N=60000 jsou asi 3 minuty, rychlá kontrola N=4000
//   node scripts/duel-sim.js hraci    totéž v balíčcích jako u skutečných hráčů (40 % nováčků s výběrem, 35 % pokročilých napůl,
//                                     25 % sběratelů)
//   node scripts/duel-sim.js uroven   body síly pro skrytou úroveň (85.19): vlastní tvorové, výchova, výdrž hrdiny, správnost
//   node scripts/duel-sim.js vychova  výchova z Hnízda (oddíl 136): balíček s jedním tělem nebo schopností proti náhodné výchově, proti
//                                     dřívějším ★★★ a proti půjčeným kartám. N=6000 her na řádek jsou asi 3 minuty
//   node scripts/duel-sim.js karty    jak silné jsou další karty proti tvorům a kolik vynese dobrý výběr z nabídky
//   node scripts/duel-sim.js vejce    vejce každé vzácnosti místo jedné náhodné další karty (85.34): výhra, kolik vajec se vylíhne a kolik
//                                     rozbije, délka hry, únava a začínající. N=8000 her na řádek jsou necelé 2 minuty
//   node scripts/duel-sim.js souperi  kolik her vyhraje hráč proti každému z devíti soupeřů (85.37): nováček, průměrný hráč a hráč
//                                     s dobrými tvory, 50, 60 a 75 % správných odpovědí. N=1000 her na políčko jsou asi 3 minuty
//   node scripts/duel-sim.js utok     stačí útočit jen na hrdinu? (85.43): průměrný hráč s 60 % správných odpovědí proti každému soupeři,
//                                     když útočí jen na hrdinu, když hlavně mění tvory a když kombinuje. N=1000 jsou asi 2 minuty
// S proměnnou SIM_BOT=mudrlant hraje simulaci druhů, karet a vajec dnešní střední bot místo hladového.
'use strict';
const Duel = require('../duel.js');
const K = require('../duel-katalog.js');
const Boti = require('../duel-boti.js');
const Balicek = require('../duel-balicek.js');
const R = K.RULES;

// Hladový robot s přesností 70 %, se kterým se ladila čísla katalogu. Boti ve hře se můžou zlepšovat, měřítko zůstává (85.43)
const SIM_BOT = process.env.SIM_BOT || Boti.SIM_BOT;
// Hra je dlouhá, když má některý hráč víc než tolik tahů
const LONG = 14;
const rowOf = (id) => ({ id, own: false, st: 1, src: 'pujcena' });
const dice = (seed, tag) => { let n = 0; return () => Duel.rndKey(seed, `${tag}|${n++}`); };
const randomOthers = (seed, tag, next) => Duel.shuffleBy(Balicek.otherOffer(`${seed}|${tag}`), next).slice(0, R.OTHERS).map(id => ({ id }));
const randomDeck = (seed, tag) => {
    const next = dice(seed, tag);
    const ids = Duel.shuffleBy(K.SPECIES_IDS, next).slice(0, R.CREATURES);
    return [...ids.map(rowOf), ...randomOthers(seed, tag, next)];
};

// --- Balíčky jako u skutečných hráčů: nováček jen z výběru půjčených, pokročilý napůl, sběratel celý ze svých druhů ---
// Vlastní druhy podle toho, jak často se líhnou (běžné nejčastěji, legendární výjimečně), v základní síle
const OWN_WEIGHT = { B: 5, V: 3, S: 2, L: 1 };
const playerDeck = (seed, tag) => {
    const next = dice(seed, `${tag}|hrac`);
    const x = next();
    const ownCount = x < 0.4 ? 0 : x < 0.75 ? Math.round(R.CREATURES / 2) : R.CREATURES;
    const own = [];
    while (own.length < ownCount) {
        const pool = K.SPECIES_IDS.filter(id => !own.includes(id));
        let y = next() * pool.reduce((s, id) => s + OWN_WEIGHT[K.SPECIES[id].t], 0);
        own.push(pool.find(id => (y -= OWN_WEIGHT[K.SPECIES[id].t]) < 0) || pool[pool.length - 1]);
    }
    const picked = [];
    const offered = [];
    Balicek.draftPlan(own).forEach((spec, round) => {
        const offer = Balicek.draftOffer({ seed: `${seed}|${tag}`, own, picked, offered }, round);
        offered.push(...offer);
        picked.push(...Duel.shuffleBy(offer, next).slice(0, spec.pick));
    });
    return [...[...own, ...picked].map(rowOf), ...randomOthers(seed, tag, next)];
};

// --- Hra dvou botů. acc = správnost obou stran, heroHp = výdrž hrdinů, edit(stav) smí upravit rozdanou hru, watch(události, stav)
// dostane události každé akce ---
const playOne = (seed, decks, first, { acc = null, heroHp = null, edit = null, watch = null } = {}) => {
    const sides = decks.map((deck, i) => ({ name: `S${i}`, deck, bs: `${seed}|b${i}`, hero: { hp: heroHp ? heroHp[i] : R.HERO_HP } }));
    const st = Duel.newGame({ seed, first, sides });
    if (edit) edit(st);
    if (!acc && !watch) return Boti.playBots(st, [SIM_BOT, SIM_BOT]);
    for (let step = 0; step < 4000 && st.phase !== 'over'; step++) {
        const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
        const action = acc && st.phase === 'question' ? { type: 'answer', correct: Boti.answerOf(st, side, acc[side]) } : Boti.botAction(st, side, SIM_BOT);
        const events = [];
        const error = Duel.applyMut(st, action, events);
        if (error) throw new Error(error);
        if (watch) watch(events, st);
    }
    return st;
};
// Únava rozhodla: poražený by bez zranění únavou (1, pak 2, pak 3 a tak dál) ještě žil
const fatigueLost = (st) => {
    if (!st.win || st.win.side === -1 || st.win.why !== 'hero') return false;
    const loser = st.p[1 - st.win.side];
    return loser.hp + loser.fat * (loser.fat + 1) / 2 > 0;
};
const pct = (a, b) => +(100 * a / Math.max(1, b)).toFixed(1);

// Výhra balíčků s jednotlivými kartami. Vrací { rows: [{ id, deck (%), n }] druhy, others: [{ id, k, deck, n, stuck (% balíčků,
// kde karta na konci zůstala v ruce) }], first (% výher začínajícího), turns, long (% her přes 14 tahů), fatigue (% her s únavou),
// fatigueWin (% her, které únava rozhodla), draws, tiers (podíl vzácností), groups (podíl skupin), ms }
const runSpecies = ({ n = 4000, label = 'druhy', deckFor = randomDeck } = {}) => {
    const t0 = Date.now();
    const win = {}; const cnt = {}; const stuck = {};
    let firstWins = 0; let decided = 0; let turns = 0; let fatigue = 0; let fatigueWin = 0; let long = 0; let draws = 0;
    for (let g = 0; g < n; g++) {
        const seed = `${label}|${g}`;
        const decks = [deckFor(seed, 'a'), deckFor(seed, 'b')];
        const st = playOne(seed, decks, g % 2);
        const w = st.win.side;
        if (w === -1) draws += 1; else { decided += 1; if (w === st.first) firstWins += 1; }
        const len = Math.max(st.n[0], st.n[1]);
        turns += len;
        if (len > LONG) long += 1;
        if (st.p[0].fat || st.p[1].fat) fatigue += 1;
        if (fatigueLost(st)) fatigueWin += 1;
        for (const side of [0, 1]) {
            const score = w === -1 ? 0.5 : w === side ? 1 : 0;
            for (const card of decks[side]) { cnt[card.id] = (cnt[card.id] || 0) + 1; win[card.id] = (win[card.id] || 0) + score; }
            for (const card of st.p[side].hand) if (K.OTHERS[card.id]) stuck[card.id] = (stuck[card.id] || 0) + 1;
        }
    }
    const share = (key) => {
        const out = {};
        let total = 0;
        for (const id of K.SPECIES_IDS) { const c = cnt[id] || 0; total += c; out[K.SPECIES[id][key]] = (out[K.SPECIES[id][key]] || 0) + c; }
        return Object.fromEntries(Object.entries(out).map(([k, c]) => [k, pct(c, total)]));
    };
    const tierWin = (t) => { const ids = K.SPECIES_IDS.filter(id => K.SPECIES[id].t === t); return pct(ids.reduce((s, id) => s + (win[id] || 0), 0), ids.reduce((s, id) => s + (cnt[id] || 0), 0)); };
    const row = (id) => ({ id, deck: pct(win[id] || 0, cnt[id]), n: cnt[id] || 0 });
    return {
        rows: K.SPECIES_IDS.map(id => ({ ...row(id), g: K.SPECIES[id].g })),
        others: K.OTHER_IDS.map(id => ({ ...row(id), k: K.OTHERS[id].k, stuck: pct(stuck[id] || 0, cnt[id]) })),
        first: pct(firstWins, decided), turns: +(turns / n).toFixed(1), long: pct(long, n), fatigue: pct(fatigue, n), fatigueWin: pct(fatigueWin, n),
        draws: pct(draws, n), groups: share('g'), tiers: share('t'), tierWin: Object.fromEntries(['B', 'V', 'S', 'L'].map(t => [t, tierWin(t)])), ms: Date.now() - t0
    };
};

// Výhra strany A (v %, remíza půl). make(semínko) vrátí { decks: [A, B], acc, heroHp, edit }
const runMatch = ({ n = 6000, label = 'zapas', make }) => {
    let score = 0;
    for (let g = 0; g < n; g++) {
        const seed = `${label}|${g}`;
        const { decks, ...opts } = make(seed);
        const st = playOne(seed, decks, g % 2, opts);
        score += st.win.side === -1 ? 0.5 : st.win.side === 0 ? 1 : 0;
    }
    return pct(score, n);
};
// Balíček s vlastními tvory: prvních `own` tvorů (náhodných) je vlastních s výchovou raise(karta, kostka) → { vy, sk }, nebo { st } postaru
const one = (list, next) => list[Math.floor(next() * list.length)];
const BODIES = Object.keys(R.BODY);
const SKILLS = Object.keys(R.SKILLS);
// Náhodná výchova dospělého, posílení i schopnost jdou napevno určit
const adult = (vy = '', sk = '') => (card, next) => { const x = [one(BODIES, next), one(SKILLS, next)]; return { vy: vy || x[0], sk: sk || x[1] }; };
const teen = (card, next) => ({ vy: one(BODIES, next) });
const bare = () => ({});
const old = (st) => () => ({ st });
const ownDeck = (seed, tag, own = 0, raise = bare) => { const next = dice(seed, `${tag}|vychova`); return randomDeck(seed, tag).map((card, i) => (i < own ? { ...card, own: true, src: 'tvor', ...raise(card, next) } : card)); };

const LEVEL_ROWS = [
    ['nic (kontrola)', {}],
    ...[1, 2, 3, 5].map(own => [`${own} dospělých proti 0`, { a: [own, adult()] }]),
    [`${R.CREATURES} vlastních bez výchovy proti 0`, { a: [R.CREATURES] }],
    [`${R.CREATURES} dospívajících proti ${R.CREATURES} vlastním bez výchovy`, { a: [R.CREATURES, teen], b: [R.CREATURES] }],
    [`${R.CREATURES} dospělých proti ${R.CREATURES} vlastním bez výchovy`, { a: [R.CREATURES, adult()], b: [R.CREATURES] }],
    [`${R.CREATURES} dospělých proti 0`, { a: [R.CREATURES, adult()] }],
    ['hrdina 22 proti 20', { heroHp: [22, 20] }],
    ['hrdina 24 proti 20', { heroHp: [24, 20] }],
    ['správně 90 % proti 50 %', { acc: [0.9, 0.5] }],
    ['správně 70 % proti 50 %', { acc: [0.7, 0.5] }],
    ['správně 60 % proti 50 %', { acc: [0.6, 0.5] }],
    ['správně 90 % a 0 vlastních proti 50 % a 2 vlastním', { b: [2], acc: [0.9, 0.5] }],
    ['správně 90 % a 0 vlastních proti 50 % a 3 vlastním', { b: [3], acc: [0.9, 0.5] }],
    ['správně 90 % a 0 vlastních proti 50 % a 5 vlastním', { b: [5], acc: [0.9, 0.5] }]
];
const runLevels = (n, label) => LEVEL_ROWS.map(([name, { a = [0], b = [0], heroHp, acc }]) => [name, runMatch({
    n, label: `${label}|uroven`, make: seed => ({ decks: [ownDeck(seed, 'a', ...a), ownDeck(seed, 'b', ...b)], heroHp, acc })
})]);

// Výchova (oddíl 136): všech 12 tvorů obou stran je vlastních. Každé rozdání se hraje dvakrát, podruhé s prohozenou výchovou, takže o
// výsledku rozhoduje jen ona a ne lepší karty
const hinted = (card, next) => ({ ...adult()(card, next), vy: K.bodyHint(card.id) || one(BODIES, next) });
const RAISE_ROWS = [
    ['náhodná výchova proti dřívějším ★★★', adult(), old(3)],
    ...BODIES.map(vy => [`posílen${{ h2: 'á výdrž', a2: 'ý útok', o2: 'ý útok i výdrž' }[vy]} u všech proti náhodné výchově`, adult(vy), adult()]),
    ['posílení podle rady druhu proti náhodné výchově', hinted, adult()],
    ...SKILLS.map(sk => [`${{ r: 'Rychlost', l: 'Lov', s: 'Uspávání', p: 'Pomoc', b: 'Ochrana', c: 'Léčení' }[sk]} u všech proti náhodné výchově`, adult('', sk), adult()]),
    ['náhodná výchova proti půjčeným kartám', adult(), null],
    ['dřívější ★★★ proti půjčeným kartám', old(3), null]
];
const runRaise = ({ n = 6000, label = 'vychova', rows = RAISE_ROWS, acc } = {}) => rows.map(([name, a, b]) => {
    let score = 0;
    for (let g = 0; g < n; g++) {
        const seed = `${label}|${g >> 1}`;
        const mine = g % 2;
        const decks = ['a', 'b'].map((tag, side) => { const raise = side === mine ? a : b; return raise ? ownDeck(seed, tag, R.CREATURES, raise) : randomDeck(seed, tag); });
        const w = playOne(seed, decks, (g >> 1) % 2, { acc }).win.side;
        score += w === -1 ? 0.5 : w === mine ? 1 : 0;
    }
    return [name, pct(score, n)];
});

// Další karty proti tvorům: strana A má místo svých dalších karet (všech, nebo jen druhu kind) náhodné jiné tvory. Karty se vymění
// v rozdané hře, protože pravidla balíčku tolik tvorů nedovolí
const swapOthers = (seed, kind) => (st) => {
    const side = st.p[1];
    const all = [...side.deck, ...side.hand];
    const spare = Duel.shuffleBy(K.SPECIES_IDS.filter(id => !all.some(card => card.id === id)), dice(seed, 'nahrada'));
    for (const card of all) if (K.OTHERS[card.id] && (!kind || K.OTHERS[card.id].k === kind)) card.id = spare.pop();
};
// Dobrý výběr: z nabídky zahodí karty s nejnižší výhrou v tabulce score ({ id: % })
const bestOthers = (offer, score) => [...offer].sort((x, y) => score[y] - score[x]).slice(0, R.OTHERS).map(id => ({ id }));
const runCards = (n, label) => {
    const base = runSpecies({ n, label: `${label}|vyber` });
    const score = Object.fromEntries(base.others.map(r => [r.id, r.deck]));
    const creatures = (deck) => deck.filter(card => K.SPECIES[card.id]);
    return [
        ...['', 'pomucka', 'prostredi', 'lest'].map(kind => [`${kind ? K.OTHER_KINDS[kind] : 'všechny další karty'} proti náhodným tvorům místo nich`,
            runMatch({ n, label: `${label}|nahrada`, make: seed => ({ decks: [randomDeck(seed, 'a'), randomDeck(seed, 'b')], edit: swapOthers(seed, kind) }) })]),
        ['nejlepší výběr z nabídky proti náhodnému', runMatch({ n, label: `${label}|volba`, make: seed => {
            const a = randomDeck(seed, 'a');
            return { decks: [[...creatures(a), ...bestOthers(Balicek.otherOffer(`${seed}|a`), score)], randomDeck(seed, 'b')] };
        } })]
    ];
};

// --- Vejce (85.34) ---
// Každé rozdání se hraje dvakrát se stejnými balíčky: jednou má vejce místo poslední další karty strana A, podruhé B. Bez vejce by tak
// vyšlo přesně 50 % a stačí míň her. id '' = bez vejce (srovnání délky hry a začínajícího). Vrací { id, win (% strany s vejcem), laid (%
// her, kde se vejce dostalo na pole), hatched, broken a late (% položených: vylíhlo se, rozbil ho soupeř, vylíhlo se až po špatné
// odpovědi), first, turns, fatigue }
const runEggs = ({ n = 8000, label = 'vejce', deckFor = randomDeck, acc = null, ids = ['', ...K.EGG_IDS] } = {}) => ids.map(id => {
    let win = 0; let laid = 0; let hatched = 0; let broken = 0; let late = 0; let first = 0; let decided = 0; let turns = 0; let fatigue = 0;
    for (let g = 0; g < n; g++) {
        const seed = `${label}|${g >> 1}`;
        const mine = g % 2;
        const decks = [deckFor(seed, 'a'), deckFor(seed, 'b')];
        if (id) decks[mine][decks[mine].length - 1] = { id };
        let since = 0;
        const watch = (events, st) => {
            for (const e of events) {
                if (e.type === 'play' && e.kind === 'vejce') { laid += 1; since = st.n[mine]; }
                else if (e.type === 'hatch') { hatched += 1; if (st.n[mine] - since > 1) late += 1; } else if (e.type === 'death' && K.EGGS[e.id]) broken += 1;
            }
        };
        const st = playOne(seed, decks, (g >> 1) % 2, { acc, watch });
        const w = st.win.side;
        win += w === -1 ? 0.5 : w === mine ? 1 : 0;
        if (w !== -1) { decided += 1; if (w === st.first) first += 1; }
        turns += Math.max(...st.n);
        if (st.p[0].fat || st.p[1].fat) fatigue += 1;
    }
    return { id, win: pct(win, n), laid: pct(laid, n), hatched: pct(hatched, laid), broken: pct(broken, laid), late: pct(late, laid), first: pct(first, decided), turns: +(turns / n).toFixed(1), fatigue: pct(fatigue, n) };
});

// --- Hráč proti soupeřům z nabídky (85.37) ---
// Hráč hraje jako střední bot (rozumné tahy bez chyb), jen odpovídá s danou přesností. species = kolik druhů má doma, grown = podíl
// dospělých (ostatní dospívají, výchova je náhodná), hp = výdrž hrdiny. Sestavu mu doporučí hra a zbytek si náhodně vybere z nabídky. Bot dostane balíček přesně jako ve hře
// (stejné body síly i vzácnosti).
const PLAYERS = {
    novacek: { name: 'nováček bez tvorů', species: 0, grown: 0, hp: 20 },
    prumer: { name: 'průměrný hráč', species: 8, grown: 0.5, hp: 20 },
    dobry: { name: 'hráč s dobrými tvory', species: 25, grown: 0.8, hp: 22 }
};
const playerOf = (kind, seed) => {
    const model = PLAYERS[kind];
    const next = dice(seed, 'hrac');
    const entries = [];
    while (entries.length < model.species) {
        const pool = K.SPECIES_IDS.filter(id => !entries.some(e => e.id === id));
        let x = next() * pool.reduce((s, id) => s + OWN_WEIGHT[K.SPECIES[id].t], 0);
        const id = pool.find(sp => (x -= OWN_WEIGHT[K.SPECIES[sp].t]) < 0) || pool[0];
        entries.push({ id, own: true, src: 'tvor', ref: id, ...(next() < model.grown ? adult() : teen)({ id }, next) });
    }
    const own = Balicek.suggestOwn(entries);
    const picked = [];
    const offered = [];
    Balicek.draftPlan(own.length).forEach((spec, round) => {
        const offer = Balicek.draftOffer({ seed, own: own.map(card => card.id), picked, offered }, round);
        offered.push(...offer);
        picked.push(...Duel.shuffleBy(offer, next).slice(0, spec.pick));
    });
    const others = Duel.shuffleBy(Balicek.otherOffer(seed), next).slice(0, R.OTHERS);
    const { deck, error } = Balicek.buildDeck({ own, borrowed: picked, others });
    if (error) throw new Error(error);
    return { deck, hp: model.hp, points: Balicek.deckPoints(deck, model.hp), tiers: Balicek.tiersOf(deck) };
};
// Jak hráč útočí (85.43): jen na hrdinu (na tvora jen když musí, kvůli Hlídce), nebo kombinuje (na hrdinu, ale dobrou výměnu si nenechá
// ujít). Bez plánu mění tvory jako SIM_BOT. Karty hraje vždy stejně
const PLANS = {
    vymeny: null,
    hrdina: (st) => {
        for (const a of st.p[0].board) {
            const targets = Duel.rules.attackTargets(st, 0, a);
            if (!targets.length) continue;
            if (targets.includes('hero')) return { type: 'attack', u: a.u, target: 'hero' };
            return { type: 'attack', u: a.u, target: st.p[1].board.filter(c => targets.includes(c.u)).sort((x, y) => x.h - y.h || x.u - y.u)[0].u };
        }
        return null;
    },
    kombinace: (st) => Boti.chooseAttack(st, 0, Boti.LEVELS.sim, { face: 1.5 })
};
// Vrací { win (% her, které vyhraje hráč), turns }. plan = způsob útoku z PLANS, watch(stav před akcí, akce) vidí každou akci soupeře
const runFoe = ({ foe, player = 'prumer', acc = 0.6, n = 1000, label = 'souperi', plan = 'vymeny', watch = null }) => {
    const playerMove = (st) => {
        const action = Boti.botAction(st, 0, SIM_BOT);
        return PLANS[plan] && (action.type === 'attack' || action.type === 'end') && st.phase === 'main' ? PLANS[plan](st) || { type: 'end' } : action;
    };
    let win = 0; let turns = 0;
    for (let g = 0; g < n; g++) {
        const seed = `${label}|${player}|${g}`;
        const me = playerOf(player, seed);
        const bot = Boti.botDeck(foe, { seed, points: me.points, heroHp: me.hp, tiers: me.tiers });
        const st = Duel.newGame({ seed, first: g % 2, sides: [{ name: 'Hráč', deck: me.deck, bs: `${seed}|hrac`, hero: { hp: me.hp } }, bot] });
        for (let step = 0; step < 4000 && st.phase !== 'over'; step++) {
            const side = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
            const action = side === 1 ? Boti.botAction(st, 1, foe)
                : st.phase === 'question' ? { type: 'answer', correct: Boti.answerOf(st, 0, acc) } : playerMove(st);
            if (watch && side === 1) watch(st, action);
            const error = Duel.applyMut(st, action);
            if (error) throw new Error(error);
        }
        win += st.win.side === -1 ? 0.5 : st.win.side === 0 ? 1 : 0;
        turns += Math.max(...st.n);
    }
    return { win: pct(win, n), turns: +(turns / n).toFixed(1) };
};

module.exports = { randomDeck, playerDeck, playerOf, playOne, fatigueLost, runSpecies, runMatch, runLevels, RAISE_ROWS, runRaise, runCards, runEggs, runFoe, PLAYERS, PLANS, SIM_BOT };

if (require.main === module) {
    const mode = process.argv[2] || 'druhy';
    const label = process.env.LABEL || 'druhy';
    // Prostředí: strana A má v balíčku vždy danou kartu, strana B náhodný balíček (i karty za božské tvory, oddíl 180)
    if (mode === 'prostredi') {
        const n = Number(process.env.N) || 6000;
        const only = process.env.KARTA ? process.env.KARTA.split(',') : Object.keys(K.OTHERS).filter(id => K.OTHERS[id].k === 'prostredi');
        for (const acc of [null, [0.8, 0.8], [0.8, 0.5]]) for (const id of only) {
            const res = runMatch({ n, label: 'prostredi', make: seed => {
                const [a, b] = [randomDeck(seed, 'a'), randomDeck(seed, 'b')];
                const at = a.findIndex(card => K.OTHERS[card.id] && K.OTHERS[card.id].k === 'prostredi');
                a[at < 0 ? a.length - 1 : at] = { id };
                return { decks: [a, b], ...(acc ? { acc } : {}) };
            } });
            console.log(acc ? `odpovědi ${acc.join(' proti ')}` : 'běžné odpovědi', id, JSON.stringify(res));
        }
        return;
    }
    if (mode === 'souperi') {
        const n = Number(process.env.N) || 1000;
        for (const [player, { name }] of Object.entries(PLAYERS)) {
            console.log(`--- ${name}: výhra při 50, 60 a 75 % správných odpovědí (tahů) ---`);
            for (const foe of K.BOT_IDS) {
                const cells = [0.5, 0.6, 0.75].map(acc => runFoe({ foe, player, acc, n, label })).map(r => `${r.win} % (${r.turns})`);
                console.log(`${K.BOTS[foe].name.padEnd(17)} ${K.BOTS[foe].level.padEnd(7)} ${cells.join('   ')}`);
            }
        }
    } else if (mode === 'utok') {
        const n = Number(process.env.N) || 1000;
        console.log(''.padEnd(26) + Object.keys(PLANS).map(plan => plan.padStart(11)).join(''));
        for (const foe of K.BOT_IDS) console.log(`${K.BOTS[foe].name.padEnd(17)} ${K.BOTS[foe].level.padEnd(8)}${Object.keys(PLANS).map(plan => `${runFoe({ foe, plan, n }).win} %`.padStart(11)).join('')}`);
    } else if (mode === 'vejce') {
        for (const [name, options] of [['smíšené balíčky', {}], ['balíčky hráčů', { deckFor: playerDeck }]]) {
            console.log(`--- ${name} ---`);
            for (const r of runEggs({ n: +(process.env.N || 8000), label, ...options })) console.log(`${(r.id || 'bez vejce').padEnd(17)} ${r.id ? `výhra ${r.win} %, na pole se dostane v ${r.laid} % her, vylíhne se ${r.hatched} % (po špatné odpovědi ${r.late} %), rozbije ${r.broken} % | ` : ''}${r.turns} tahů, únava ${r.fatigue} %, začínající ${r.first} %`);
        }
    } else if (mode === 'vychova') {
        for (const [name, win] of runRaise({ n: +(process.env.N || 6000), label })) console.log(`${String(win).padStart(5)} %  ${name}`);
    } else if (mode === 'uroven' || mode === 'karty') {
        for (const [name, win] of (mode === 'uroven' ? runLevels : runCards)(+(process.env.N || 20000), label)) console.log(`${String(win).padStart(5)} %  ${name}`);
    } else {
        const N = +(process.env.N || 60000);
        const res = runSpecies({ n: N, label, deckFor: mode === 'hraci' ? playerDeck : randomDeck });
        const rows = [...res.rows].sort((a, b) => a.deck - b.deck);
        for (const r of rows) console.log(`${r.id.padEnd(12)} ${r.g.padEnd(6)} ${String(r.deck).padStart(5)} %  (${r.n} balíčků)`);
        console.log('--- další karty (jen k informaci: výhra balíčků s kartou, v závorce kolikrát na konci zůstala v ruce) ---');
        for (const r of [...res.others].sort((a, b) => a.deck - b.deck)) console.log(`${r.id.padEnd(14)} ${r.k.padEnd(9)} ${String(r.deck).padStart(5)} %  (v ruce ${r.stuck} %, ${r.n} balíčků)`);
        const out = rows.filter(r => r.deck < 47 || r.deck > 53).map(r => `${r.id} ${r.deck}`);
        console.log(`mimo 47 až 53: ${out.join(', ') || 'nikdo'} | rozsah ${rows[0].deck} až ${rows[rows.length - 1].deck}`);
        console.log(`výhra podle vzácnosti ${JSON.stringify(res.tierWin)} | podíl vzácností ${JSON.stringify(res.tiers)} | skupin ${JSON.stringify(res.groups)}`);
        console.log(`začínající vyhrává ${res.first} %, průměrně ${res.turns} tahů, přes ${LONG} tahů ${res.long} % her, únava v ${res.fatigue} % her, rozhodla ${res.fatigueWin} %, remízy ${res.draws} %, ${(res.ms / 1000).toFixed(1)} s na ${N} her`);
    }
}
