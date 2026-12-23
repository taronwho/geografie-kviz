// Karetní duel: silný hráč pro měření pravidel (docs/sovicka/85-karetni-duel.md, oddíl 85.44). Ve hře není.
// Svůj tah prohledává skutečným enginem: zkouší různá pořadí karet a útoků (nechává si jen WIDTH nejlepších stavů), nejlepší konce tahu
// zkusí i s odpovědí soupeře (jeho tvorové na poli zaútočí tak, jak je to pro něj nejlepší) a vybere stav s nejlepším ohodnocením. Protože
// hraje engine, přizpůsobí se každému pravidlu sám.
// - Vidí jen to, co člověk: Duel.view (ruka, balíček a zavřené Lsti soupeře jsou skryté, vlastní balíček jen počet).
// - Líznutou kartu předem nezná: když ji dostane, nebo se stane něco jiného, než čekal (Lest), přemýšlí znovu.
// - Ohodnocení (WEIGHTS): útok a výdrž tvorů, výdrž hrdinů (čím blíž nule, tím cennější), karty v ruce, nastražené Lsti a závod o výdrž.
'use strict';
require('./nahrada.js');
const Duel = require('./duel.js');
const K = require('./duel-katalog.js');
const Boti = require('./duel-boti.js');
const { atkOf, isEgg, has, abOf, costOf, playTargets, playTargetKind, attackTargets, kindOf, hasSecret } = Duel.rules;
const R = K.RULES;

const WEIGHTS = { a: 1.1, h: 0.8, kw: 0.6, ab: 0.6, egg: 0.6, hero: 0.25, low: 0.09, safe: 12, card: 1.4, lest: 1.6, race: 0.5 };
const WIDTH = 12;
const REPLIES = 12;
const AHEAD = false;

// Rychlá kopie stavu: kopíruje jen to, co engine mění na místě
const copy = (st) => ({
    ...st, n: [...st.n], env: st.env ? { ...st.env } : null, q: st.q ? { ...st.q } : null, win: st.win ? { ...st.win } : null,
    p: st.p.map(p => ({ ...p, deck: [...p.deck], hand: [...p.hand], secrets: p.secrets.map(x => ({ ...x })), used: { ...p.used }, board: p.board.map(c => ({ ...c, au: [...c.au] })) }))
});
const step = (st, action) => { const next = copy(st); return Duel.applyMut(next, action) ? null : next; };
const signature = (st) => `${st.phase}|${st.env ? st.env.id : ''}|${st.p.map(p => `${p.hp}/${p.mana}/${p.clover ? 1 : 0}/${p.secrets.length}/${p.deck.length}/${p.manaNext}/${p.hand.map(c => c.u || '?')}/${p.board.map(c => `${c.u}:${c.a}:${c.h}:${c.tmp}:${c.at}:${c.frz}:${c.rt ? 1 : 0}:${c.op || 0}:${c.kw.length}`)}`).join('|')}`;

// Ohodnocení stavu pro stranu s
const creature = (st, c, w) => (isEgg(c) ? w.egg * Boti.value(c) : w.a * Math.max(0, atkOf(st, c) - (c.tmp || 0)) * (has(c, 'dvojity') ? 1.6 : 1) * (c.frz ? 0.7 : 1) + w.h * c.h + w.kw * Math.min(2, c.kw.length) + w.ab * Math.min(1, Object.keys(abOf(c)).length));
const heroValue = (hp, w) => w.hero * hp - w.low * Math.max(0, w.safe - hp) ** 2;
const score = (st, s, w) => {
    if (st.win) return st.win.side === s ? 1000 : st.win.side === -1 ? 0 : -1000;
    const sideValue = (k) => {
        const p = st.p[k];
        return heroValue(p.hp, w) + p.board.reduce((n, c) => n + creature(st, c, w), 0) + w.card * p.hand.length + w.lest * p.secrets.length;
    };
    return sideValue(s) - sideValue(1 - s) + (w.race ? w.race * Boti.raceOf(st, s).lead : 0);
};

// Možné akce tahu bez skrytých karet
const actionsOf = (st, s) => {
    const me = st.p[s];
    const out = [];
    for (const card of me.hand) {
        if (!card.id || costOf(card) > me.mana) continue;
        const kind = kindOf(card.id);
        if ((kind === 'tvor' || kind === 'vejce') && me.board.length >= R.BOARD_MAX) continue;
        if (kind === 'lest' && (me.secrets.length >= R.SECRETS_MAX || me.secrets.some(x => x.id === card.id))) continue;
        if (kind === 'prostredi' && st.env && st.env.id === card.id) continue;
        const targets = playTargets(st, s, card);
        if (targets.length) for (const t of targets) out.push({ type: 'play', u: card.u, target: t.u });
        else if (!(kind === 'pomucka' && K.OTHERS[card.id].target)) out.push({ type: 'play', u: card.u });
    }
    for (const c of me.board) for (const t of attackTargets(st, s, c)) out.push({ type: 'attack', u: c.u, target: t });
    if (me.clover && me.hand.some(card => card.id && costOf(card) === me.mana + 1)) out.push({ type: 'clover' });
    return out;
};

// Odpověď soupeře po konci tahu: na jeho ruku nevidíme, takže jen zaútočí tvory na poli, pokaždé nejlepším útokem
const reply = (st, w) => {
    let now = st;
    if (now.phase !== 'topic' || !(now = step(now, { type: 'topic', i: 0 })) || !(now = step(now, { type: 'answer', correct: false }))) return st;
    for (let k = 0; k < 8 && now.phase === 'main'; k++) {
        let best = null;
        let bestV = score(now, now.cur, w);
        for (const c of now.p[now.cur].board) for (const target of attackTargets(now, now.cur, c)) {
            const next = step(now, { type: 'attack', u: c.u, target });
            const v = next ? score(next, now.cur, w) : -Infinity;
            if (v > bestV) { bestV = v; best = next; }
        }
        if (!best) break;
        now = best;
    }
    return now;
};

// Naplánuje celý tah: vrací [{ action, seen }], seen = podpis stavu, který hráč po akci čeká. only(st, akce) smí akce omezit
const plan = (view, s, { weights = WEIGHTS, width = WIDTH, replies = REPLIES, ahead = AHEAD, only = null } = {}) => {
    const w = weights;
    let beam = [{ st: view, path: [], v: score(view, s, w) }];
    const known = new Set([signature(view)]);
    const ends = [...beam];
    for (let depth = 0; depth < 14 && beam.length; depth++) {
        const next = [];
        for (const node of beam) for (const action of actionsOf(node.st, s)) {
            if (only && !only(node.st, action, s)) continue;
            const st = step(node.st, action);
            if (!st) continue;
            const seen = signature(st);
            if (known.has(seen)) continue;
            known.add(seen);
            const child = { st, path: [...node.path, { action, seen }], v: score(st, s, w) };
            if (st.win && st.win.side === s) return child.path;
            next.push(child);
        }
        next.sort((x, y) => y.v - x.v);
        beam = next.slice(0, width).filter(node => !node.st.win);
        ends.push(...beam);
    }
    ends.sort((x, y) => y.v - x.v);
    let best = null;
    for (const node of ends.slice(0, replies)) {
        let over = step(node.st, { type: 'end' });
        if (!over) continue;
        over = reply(over, w);
        // Ještě můj příští tah, zase jen útoky tvorů na poli
        if (ahead && over.phase === 'main' && (over = step(over, { type: 'end' }))) over = reply(over, w);
        const v = score(over, s, w);
        if (!best || v > best.v) best = { v, path: node.path };
    }
    return best ? best.path : [];
};

// Hráč s pamětí na jeden tah: create(options) vrací funkci (stav, strana) → akce ve fázi main
const create = (options = {}) => {
    let steps = [];
    let expect = '';
    return (state, s) => {
        const view = Duel.view(state, s);
        const now = signature(view);
        if (!steps.length || expect !== now) {
            steps = plan(view, s, options);
            if (!steps.length) { expect = ''; return { type: 'end' }; }
            steps = [...steps, { action: { type: 'end' }, seen: '' }];
        }
        const { action, seen } = steps.shift();
        expect = seen;
        return action;
    };
};

// --- Druhý, nezávislý silný hráč: žádné ohodnocení, jen dohrávání ---
// Kontrola, že výsledky nejsou jen vlastnost ohodnocení výš. Zkusí náhodná pořadí akcí a pár jednoduchých způsobů tahu, neznámé karty
// (ruku, Lsti a balíček soupeře, pořadí svého balíčku) si vylosuje a každý konec tahu mnohokrát dohraje do konce hry rychlými hráči
// s náhodnou chutí útočit na hrdinu. Slabší konce po každém kole vyřazuje. deck = vlastní balíček (hráč ho zná), foeDeck(n) = možný
// balíček soupeře. Je asi stokrát pomalejší než create, takže jen pro stovky her.
const FACES = [0, 0.6, 1.2, 2.5, 6];
const quick = (st, s, face) => {
    const pick = Boti.chooseCard(st, s, Boti.LEVELS.sim, {});
    if (pick) {
        if (costOf(pick.card) > st.p[s].mana && st.p[s].clover) return { type: 'clover' };
        return pick.target === undefined ? { type: 'play', u: pick.card.u } : { type: 'play', u: pick.card.u, target: pick.target };
    }
    return Boti.chooseAttack(st, s, Boti.LEVELS.sim, { face }) || { type: 'end' };
};
const createPlayouts = ({ deck, foeDeck, seed = 'dohravky', acc = 0.6, tries = 24, rounds = [[4, 8], [12, 3], [24, 1]] }) => {
    let x = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
    const rnd = () => {
        x = (x + 0x6D2B79F5) >>> 0;
        let t = Math.imul(x ^ (x >>> 15), 1 | x);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const from = (list) => list[Math.floor(rnd() * list.length)];
    const mix = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let games = 0;
    // Doplní skryté karty: vlastní balíček podle toho, co z něj ještě nepřišlo, soupeři náhodný
    const deal = (st, s, seen) => {
        const now = copy(st);
        now.seed = `${seed}|${++games}`;
        const mine = mix(deck.filter(card => !seen.has(card.id)));
        now.p[s].deck = now.p[s].deck.map((card, i) => ({ ...(mine[i] || deck[i]), u: 9000 + i }));
        const his = mix(foeDeck(`${seed}|${games}`));
        const foe = now.p[1 - s];
        let k = 0;
        foe.secrets = foe.secrets.filter(x => x.id).concat(foe.secrets.filter(x => !x.id).map(() => { const i = his.findIndex((card, j) => j >= k && kindOf(card.id) === 'lest'); return i < 0 ? null : { ...his.splice(i, 1)[0], u: 8000 + k }; }).filter(Boolean));
        foe.hand = foe.hand.map(() => ({ ...his[k++ % his.length], u: 9100 + k }));
        foe.deck = foe.deck.map(() => ({ ...his[k++ % his.length], u: 9100 + k }));
        return now;
    };
    const playout = (st, s) => {
        const face = [from(FACES), from(FACES)];
        for (let i = 0; i < 900 && st.phase !== 'over'; i++) {
            const c = st.cur;
            const a = st.phase === 'topic' ? { type: 'topic', i: 0 } : st.phase === 'question' ? { type: 'answer', correct: rnd() < acc } : quick(st, c, face[c]);
            if (Duel.applyMut(st, a)) Duel.applyMut(st, { type: 'end' });
        }
        return st.win ? (st.win.side === s ? 1 : st.win.side === -1 ? 0.5 : 0) : 0.5;
    };
    const planTurn = (view, s, seen) => {
        const ends = new Map();
        const walk = (choose) => {
            let now = view;
            const path = [];
            for (let i = 0; i < 16; i++) {
                const action = choose(now);
                if (!action || action.type === 'end') break;
                const next = step(now, action);
                if (!next) break;
                now = next;
                path.push({ action, seen: signature(now) });
                if (now.win) break;
            }
            const key = signature(now);
            if (!ends.has(key)) ends.set(key, { st: now, path, w: 0, n: 0 });
        };
        for (const face of FACES) walk(now => quick(now, s, face));
        walk(() => null);
        for (let i = 0; i < tries; i++) walk(now => { const list = actionsOf(now, s); return list.length && rnd() > 0.04 ? from(list) : null; });
        let left = [...ends.values()];
        const won = left.find(e => e.st.win && e.st.win.side === s);
        if (won) return won.path;
        left = left.filter(e => !e.st.win);
        for (const [n, keep] of rounds) {
            if (left.length < 2) break;
            for (let i = 0; i < n; i++) for (const e of left) {
                const now = deal(e.st, s, seen);
                Duel.applyMut(now, { type: 'end' });
                e.w += playout(now, s); e.n++;
            }
            left.sort((x, y) => y.w / y.n - x.w / x.n);
            left = left.slice(0, keep);
        }
        return left.length ? left[0].path : [];
    };
    let steps = [];
    let expect = '';
    const seen = new Set();
    return (state, s) => {
        const view = Duel.view(state, s);
        view.p[s].hand.forEach(card => seen.add(card.id));
        view.p[s].board.forEach(c => seen.add(c.id));
        view.p[s].secrets.forEach(card => seen.add(card.id));
        if (!steps.length || expect !== signature(view)) {
            steps = [...planTurn(view, s, seen), { action: { type: 'end' }, seen: '' }];
        }
        const next = steps.shift();
        expect = next.seen;
        return next.action;
    };
};

module.exports = { WEIGHTS, WIDTH, REPLIES, create, plan, score, signature, createPlayouts };
