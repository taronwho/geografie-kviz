// Pokusná pravidla Karetního duelu (85.44): hry dvou způsobů hraní a jejich součty. Nastavení v proměnných prostředí:
// RULE = JSON pravidla (HERO_RULE v duel-katalog.js téhle složky), HP = výdrž hrdinů, EDIT = JSON úprav čísel
// {"rules":{…},"species":{"krtnik":{"h":5}},"others":{…}}
'use strict';
require('./nahrada.js');
const Duel = require('./duel.js');
const K = require('./duel-katalog.js');
const Boti = require('./duel-boti.js');
const B = require('./duel-balicek.js');
const Sim = require('../duel-sim.js');
const Silny = require('./silny.js');

const R = K.RULES;
if (process.env.RULE) R.HERO_RULE = JSON.parse(process.env.RULE);
const EDIT = process.env.EDIT ? JSON.parse(process.env.EDIT) : {};
Object.assign(R, EDIT.rules || {});
for (const [table, list] of [[K.SPECIES, EDIT.species], [K.OTHERS, EDIT.others]]) for (const [id, change] of Object.entries(list || {})) Object.assign(table[id], change);
const HP = Number(process.env.HP) || R.HERO_HP;
R.NO_TOPICS = true;
// LEVELY = JSON změn úrovní botů, například {"easy":{"rule":true}} (rule = bot pokusné pravidlo zná)
for (const [level, change] of Object.entries(process.env.LEVELY ? JSON.parse(process.env.LEVELY) : {})) Object.assign(Boti.LEVELS[level], change);

const { attackTargets, guardsOf, costOf, atkOf, isEgg } = Duel.rules;
const L = Boti.LEVELS.sim;
const card = (st, s) => {
    const c = Boti.chooseCard(st, s, L, {});
    if (!c) return null;
    if (costOf(c.card) > st.p[s].mana && st.p[s].clover) return { type: 'clover' };
    return c.target === undefined ? { type: 'play', u: c.card.u } : { type: 'play', u: c.card.u, target: c.target };
};
const power = (st, s) => st.p[s].board.filter(c => !isEgg(c)).reduce((n, c) => n + atkOf(st, c), 0);
const only = (rule) => (o) => Silny.create({ ...o, only: rule });
const isFace = (a) => a.type === 'attack' && a.target === 'hero';

// --- Způsoby hry: název → (volby, { deck, seed }) → (stav, strana) → akce ve fázi main ---
const STYLES = {
    // Zahraje karty jako jednoduchý hráč a všemi tvory útočí na hrdinu, na tvora jen kvůli Hlídce
    hrdina: () => (st, s) => {
        const c = card(st, s);
        if (c) return c;
        // Cestu k hrdinovi si čistí: Hlídka, nebo tvor, který hrdinu kryje podle pokusného pravidla
        const blocked = guardsOf(st, 1 - s).length || (R.HERO_RULE && (R.HERO_RULE.stand || R.HERO_RULE.empty));
        for (const a of [...st.p[s].board].sort((x, y) => atkOf(st, y) - atkOf(st, x) || x.u - y.u)) {
            const t = attackTargets(st, s, a);
            if (t.includes('hero')) return { type: 'attack', u: a.u, target: 'hero' };
            if (!t.length || !blocked) continue;
            return { type: 'attack', u: a.u, target: st.p[1 - s].board.filter(x => t.includes(x.u)).sort((x, y) => (x.at ? 1 : 0) - (y.at ? 1 : 0) || x.h - y.h || x.u - y.u)[0].u };
        }
        return { type: 'end' };
    },
    // Průměrný hráč: výhodné výměny, jinak na hrdinu
    kombinuje: () => (st, s) => card(st, s) || Boti.chooseAttack(st, s, { ...L, rule: false }, { face: 1.5 }) || { type: 'end' },
    // Totéž, ale pravidlo zná: čerstvým tvorem skočí na označeného, když se to vyplatí, a ví, kolik zásah hrdiny ubere
    kombinujeplus: () => (st, s) => card(st, s) || Boti.chooseAttack(st, s, { ...L, rule: true }, { face: 1.5 }) || { type: 'end' },
    // Jen mění tvory, hrdinu skoro ignoruje
    meni: () => (st, s) => card(st, s) || Boti.chooseAttack(st, s, { ...L, rule: false }, {}) || { type: 'end' },
    // Totéž se znalostí pravidla: výhodné výměny, na hrdinu jen když se žádná nevyplatí
    meniplus: () => (st, s) => card(st, s) || Boti.chooseAttack(st, s, { ...L, rule: true }, {}) || { type: 'end' },
    silny: (o) => Silny.create(o),
    // Karty hraje chytře jako silný, ale útočí jen na hrdinu (na tvora jen kvůli Hlídce, nebo když na hrdinu nesmí)
    hrdinaplus: only((st, a, s) => a.type !== 'attack' || a.target === 'hero' || !attackTargets(st, s, st.p[s].board.find(c => c.u === a.u)).includes('hero')),
    // Na hrdinu jen s prázdným polem soupeře
    ignoruje: only((st, a, s) => !isFace(a) || !st.p[1 - s].board.length),
    // Na hrdinu až v závěru, když ho jde dorazit ve dvou tazích
    zaver: only((st, a, s) => !isFace(a) || !st.p[1 - s].board.length || st.p[1 - s].hp <= 2 * power(st, s)),
    // Čeká s tvory v ruce, až bude na koho skočit
    ceka: only((st, a, s) => a.type !== 'play' || st.p[s].hand.length >= 6 || !st.p[s].board.length || st.p[1 - s].board.some(c => c.op) || !K.SPECIES[(st.p[s].hand.find(c => c.u === a.u) || {}).id]),
    // Návnada: dokud má soupeř tvory, na hrdinu jen nejlevnějším vlastním tvorem
    navnada: only((st, a, s) => !isFace(a) || !st.p[1 - s].board.length || costOf({ id: st.p[s].board.find(c => c.u === a.u).id }) <= Math.min(...st.p[s].board.map(c => costOf({ id: c.id })))),
    // Hráč bez ohodnocení stavu, každou akci si zkusmo dohraje (zkouseni.js, nezávislá kontrola)
    zkousi: (o, x) => require('./zkouseni.js').create({ seed: x.seed, ...o }),
    // Druhý nezávislý silný hráč (jen dohrávání, pomalý)
    dohravky: (o, x) => Silny.createPlayouts({ deck: x.deck, foeDeck: (k) => Sim.randomDeck(k, 'odhad'), seed: x.seed, ...o })
};
for (const id of K.BOT_IDS) STYLES[id] = () => (st, s) => Boti.botAction(st, s, id);

// --- Balíčky: jméno, nebo { ids, prio } = pevných 12 druhů a pořadí, podle kterého se bere 6 karet z nabídky 9, nebo { ids, oth } ---
const row = (id) => ({ id, own: false, st: 1, src: 'pujcena' });
const HEAL = ['lekarnicka', 'decka', 'vitaminy', 'skala', 'hejno', 'ukryt', 'mrtvy-brouk', 'vichrice', 'sisky', 'lampicka'];
const DECKS = {
    bezne: (seed, tag) => Sim.playerDeck(seed, tag),
    nahodne: Sim.randomDeck,
    // Obranný z běžných a vzácných (5 Hlídek, výdrž, léčení), zeď = všech 9 Hlídek, levné = tvorové do 2 luceren, skokani = kdo útočí hned
    obrana: { ids: ['pustik', 'cervenka', 'belavy', 'pav', 'labut', 'trpaslici', 'blakiston', 'strakapoud', 'husa', 'holub', 'kalous', 'palena'], prio: HEAL },
    zed: { ids: ['pustik', 'cervenka', 'belavy', 'pav', 'labut', 'zelvicka', 'rohac', 'kokatrice', 'naga', 'blakiston', 'husa', 'kalous'], prio: HEAL },
    levne: { ids: ['sycek', 'sykora', 'stehlik', 'pustovka', 'vyrecek', 'kulisek', 'americky', 'kos', 'vlastovka', 'brhlik', 'kolibrik', 'jesterka'], prio: ['rybicka', 'vitaminy', 'paprika', 'sisky', 'lampicka', 'mapa'] },
    skokani: { ids: ['pustovka', 'vlastovka', 'kolibrik', 'krahujova', 'vazka', 'virginsky', 'raptor', 'pstros', 'hipogryf', 'tukan', 'uzovka', 'postolka'], prio: ['rybicka', 'paprika', 'vitaminy', 'sisky', 'lampicka', 'mapa'] }
};
const deckOf = (spec, seed, tag) => {
    const d = typeof spec === 'string' ? DECKS[spec] : spec;
    if (typeof d === 'function') return d(seed, tag);
    const rank = (id) => { const i = (d.prio || []).indexOf(id); return i < 0 ? 99 : i; };
    const oth = d.oth || B.otherOffer(`${seed}|${tag}`).map((id, i) => [id, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map(([id]) => id).slice(0, R.OTHERS);
    return [...d.ids.map(row), ...oth.map(id => ({ id }))];
};

const playGame = (st, players, acc, watch) => {
    for (let i = 0; i < 4000 && st.phase !== 'over'; i++) {
        const s = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
        const a = st.phase === 'topic' ? { type: 'topic', i: 0 } : st.phase === 'question' ? { type: 'answer', correct: Boti.answerOf(st, s, acc[s]) } : st.phase === 'mulligan' ? Boti.botAction(st, s, Boti.SIM_BOT) : players[s](st, s);
        if (watch) watch(st, a, s);
        if (a.type === 'attack') { const t = attackTargets(st, s, st.p[s].board.find(c => c.u === a.u)); if (t.includes('hero') && t.length > 1) { const f = st.p[s].fs || [0, 0]; st.p[s].fs = [f[0] + (a.target === 'hero' ? 1 : 0), f[1] + 1]; } }
        const e = Duel.applyMut(st, a);
        if (e) throw new Error(`${e} ${JSON.stringify(a)}`);
    }
    return st;
};
const boardValue = (st, s) => st.p[s].board.reduce((n, c) => n + Boti.value(c), 0);
const newGame = (seed, first, decks) => Duel.newGame({ seed, first, sides: decks.map((deck, i) => ({ name: `S${i}`, deck, bs: `${seed}|b${i}`, hero: { hp: HP } })) });

// Hry from až to − 1 (každé rozdání dvakrát s prohozenými stranami). a, b = { how, deck, opt }. Vrací součty, které jde sečíst
const KEYS = ['games', 'win', 'first', 'fat', 'empty', 'flip', 'half', 'halfN', 'weak', 'weakN', 'turnsN', 'quiet', 'can', 'idle', 'earlyN', 'early', 'opt', 'face'];
const runDuel = ({ a, b, from, to, label = 'arena', acc = [0.6, 0.6] }) => {
    const T = Object.fromEntries(KEYS.map(k => [k, 0]));
    T.len = {};
    for (let g = from; g < to; g++) {
        const seed = `${label}|${g >> 1}`;
        const A = g % 2;
        const first = (g >> 1) % 2;
        const pair = A ? [b, a] : [a, b];
        const decks = pair.map((x, i) => deckOf(x.deck, seed, i === A ? 'a' : 'b'));
        const st = newGame(seed, first, decks);
        const players = pair.map((x, i) => STYLES[x.how](x.opt, { deck: decks[i], seed: `${seed}|p${i}` }));
        const line = [];
        let weak = -1, seen = false, did = false, could = false;
        playGame(st, players, A ? [acc[1], acc[0]] : acc, (now, act, s) => {
            if (now.phase === 'topic') {
                line.push([now.p[0].hp, now.p[1].hp, boardValue(now, 0), boardValue(now, 1)]);
                if (!seen && Math.min(...now.n) >= 4 && Math.max(...now.n) > 4) { seen = true; const [x, y] = [0, 1].map(k => boardValue(now, k)); if (Math.abs(x - y) >= 4) weak = x < y ? 0 : 1; }
            }
            if (now.phase !== 'main') return;
            if (!could) could = now.p[s].board.some(c => attackTargets(now, s, c).length);
            if (act.type === 'attack') {
                did = true;
                if (s === A) { const t = attackTargets(now, s, now.p[s].board.find(c => c.u === act.u)); if (t.includes('hero') && t.length > 1) { T.opt++; if (act.target === 'hero') T.face++; } }
            }
            if (act.type === 'end') {
                if (now.n[s] >= 2) { T.turnsN++; if (!did) T.quiet++; }
                if (could) { T.can++; if (!did) T.idle++; if (now.n[s] <= 4) { T.earlyN++; if (!did) T.early++; } }
                did = could = false;
            }
        });
        const who = st.win.side;
        const len = Math.max(...st.n);
        T.games++; T.win += who === -1 ? 0.5 : who === A ? 1 : 0; T.first += who === first ? 1 : 0; T.len[len] = (T.len[len] || 0) + 1;
        if (st.p.some(p => p.fat > 0)) T.empty++;
        if (Sim.fatigueLost(st)) T.fat++;
        if (weak >= 0) { T.weakN++; if (who === weak) T.weak++; }
        let lead = 0, flips = 0;
        for (const [x, y, vx, vy] of line) { const d = x - y + 0.5 * (vx - vy); const now = d >= 3 ? 1 : d <= -3 ? -1 : 0; if (now && lead && now !== lead) flips++; if (now) lead = now; }
        if (flips) T.flip++;
        const mid = line[Math.floor(line.length / 2)];
        if (mid && mid[0] !== mid[1]) { T.halfN++; if (who === (mid[0] < mid[1] ? 0 : 1)) T.half++; }
    }
    return T;
};
const merge = (list) => list.reduce((out, T) => { for (const k of KEYS) out[k] = (out[k] || 0) + T[k]; for (const [n, x] of Object.entries(T.len)) out.len[n] = (out.len[n] || 0) + x; return out; }, { len: {} });
const stats = (T) => {
    const p = (x, y) => +(100 * x / (y || 1)).toFixed(1);
    const lens = Object.entries(T.len).map(([n, x]) => [+n, x]).sort((x, y) => x[0] - y[0]);
    const q = (part) => { let sum = 0; for (const [n, x] of lens) { sum += x; if (sum > part * T.games) return n; } return lens[lens.length - 1][0]; };
    return { n: T.games, win: p(T.win, T.games), med: q(0.5), p10: q(0.1), p90: q(0.9), to13: p(lens.filter(([n]) => n <= 13).reduce((s, [, x]) => s + x, 0), T.games), fat: p(T.fat, T.games), empty: p(T.empty, T.games), first: p(T.first, T.games), weak: p(T.weak, T.weakN), flip: p(T.flip, T.games), half: p(T.half, T.halfN), quiet: p(T.quiet, T.turnsN), idle: p(T.idle, T.can), early: p(T.early, T.earlyN), face: p(T.face, T.opt) };
};

// Síla druhů a karet pro jeden způsob hry: náhodné balíčky proti rychlému silnému. Vrací { id: [výhry, balíčky] }
const FAST = { width: 3, replies: 3 };
const runCards = ({ how, foe = 'silny', from, to, label = 'karty', deck = 'nahodne' }) => {
    const acc = {};
    for (let g = from; g < to; g++) {
        const seed = `${label}|${g}`;
        const decks = ['a', 'b'].map(tag => deckOf(deck, seed, tag));
        const st = playGame(newGame(seed, g % 2, decks), [STYLES[how](FAST, { deck: decks[0], seed }), STYLES[foe](FAST, { deck: decks[1], seed })], [0.6, 0.6]);
        const won = st.win.side === -1 ? 0.5 : st.win.side === 0 ? 1 : 0;
        const count = (x, w) => { for (const id of decks[x].map(c => c.id)) { const t = acc[id] || (acc[id] = [0, 0]); t[0] += w; t[1]++; } };
        count(0, won);
        if (how === foe) count(1, 1 - won);
    }
    return acc;
};
const mergeCards = (list) => {
    const acc = {};
    for (const part of list) for (const [id, [w, n]] of Object.entries(part)) { const t = acc[id] || (acc[id] = [0, 0]); t[0] += w; t[1] += n; }
    return Object.fromEntries(Object.entries(acc).map(([id, [w, n]]) => [id, +(100 * w / n).toFixed(2)]));
};

// Hráč (styl how, balíček playerOf) proti botovi foe s jeho balíčkem jako ve hře. Vrací { games, win, len }
const runBot = ({ foe, how, player = 'prumer', acc = 0.6, from, to, label = 'boti' }) => {
    const T = { games: 0, win: 0, turns: 0, fat: 0 };
    for (let g = from; g < to; g++) {
        const seed = `${label}|${player}|${g}`;
        const me = Sim.playerOf(player, seed);
        const hp = me.hp - 20 + HP;
        const bot = Boti.botDeck(foe, { seed, points: me.points, heroHp: me.hp, tiers: me.tiers });
        bot.hero = { ...bot.hero, hp: bot.hero.hp - me.hp + hp };
        const st = Duel.newGame({ seed, first: g % 2, sides: [{ name: 'Hráč', deck: me.deck, bs: `${seed}|hrac`, hero: { hp } }, bot] });
        const move = STYLES[how](undefined, { deck: me.deck, seed });
        for (let i = 0; i < 4000 && st.phase !== 'over'; i++) {
            const s = st.phase === 'mulligan' ? (st.p[0].mul ? 1 : 0) : st.cur;
            const a = st.phase === 'topic' ? { type: 'topic', i: 0 } : s === 1 ? Boti.botAction(st, 1, foe) : st.phase === 'question' ? { type: 'answer', correct: Boti.answerOf(st, 0, acc) } : st.phase === 'mulligan' ? Boti.botAction(st, 0, Boti.SIM_BOT) : move(st, 0);
            const e = Duel.applyMut(st, a);
            if (e) throw new Error(`${e} ${JSON.stringify(a)}`);
        }
        T.games++; T.win += st.win.side === -1 ? 0.5 : st.win.side === 0 ? 1 : 0; T.turns += Math.max(...st.n); if (Sim.fatigueLost(st)) T.fat++;
    }
    return T;
};

module.exports = { runBot, Duel, K, Boti, B, Sim, Silny, HP, FAST, STYLES, DECKS, deckOf, playGame, newGame, runDuel, merge, stats, runCards, mergeCards };
