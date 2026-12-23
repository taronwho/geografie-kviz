// Nezávislý hráč pro kontrolu pravidel Karetního duelu (85.44): každou akci si zkusmo dohraje do konce hry a zahraje tu, která vyhrávala
// nejčastěji. Nemá žádné ohodnocení stavu, takže se nemůže mýlit stejně jako silny.js. Skryté karty si pro pokusy vylosuje (nepodvádí)
// a v pokusech hrají obě strany jako průměrný hráč.
'use strict';
const Duel = require('./duel.js');
const Boti = require('./duel-boti.js');
const { attackTargets, costOf } = Duel.rules;
const L = Boti.LEVELS.sim;
const copy = (st) => ({
    ...st, n: [...st.n], env: st.env ? { ...st.env } : null, q: st.q ? { ...st.q } : null, win: st.win ? { ...st.win } : null, ...(st.hu ? { hu: [...st.hu] } : {}),
    p: st.p.map(p => ({ ...p, deck: [...p.deck], hand: [...p.hand], secrets: p.secrets.map(x => ({ ...x })), used: { ...p.used }, board: p.board.map(c => ({ ...c, kw: [...c.kw], au: [...c.au] })) }))
});
const card = (st, s) => {
    const c = Boti.chooseCard(st, s, L, {});
    if (!c) return null;
    if (costOf(c.card) > st.p[s].mana && st.p[s].clover) return { type: 'clover' };
    return c.target === undefined ? { type: 'play', u: c.card.u } : { type: 'play', u: c.card.u, target: c.target };
};
// Průměrný hráč v pokusech (face = chuť na hrdinu)
const plain = (st, s, face) => card(st, s) || Boti.chooseAttack(st, s, L, { face }) || { type: 'end' };
const create = ({ first = 6, more = 14, best = 4, seed = 'x' } = {}) => {
    let n = 0;
    for (const ch of String(seed)) n = (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const world = (st, s) => {
        const x = copy(st), foe = x.p[1 - s], all = shuffle([...foe.hand, ...foe.deck]);
        shuffle(x.p[s].deck);
        foe.hand = all.slice(0, foe.hand.length);
        foe.deck = all.slice(foe.hand.length);
        x.rn = Math.floor(rnd() * 1e9);
        return x;
    };
    // Soupeře odhaduje podle toho, jak dosud útočil: kdo mohl na tvora a šel vždy na hrdinu, půjde na něj i dál
    const faceOf = (st, s) => { const [f, all] = st.p[1 - s].fs || [0, 0]; return all >= 3 && f / all > 0.85 ? 9 : 1.5; };
    const tryOut = (w, s, action, foeFace) => {
        const st = copy(w);
        if (Duel.applyMut(st, action)) return -1;
        for (let i = 0; i < 1500 && st.phase !== 'over'; i++) {
            const k = st.cur;
            const a = st.phase === 'topic' ? { type: 'topic', i: 0 } : st.phase === 'question' ? { type: 'answer', correct: rnd() < 0.6 } : plain(st, k, k === s ? 1.5 : foeFace);
            if (Duel.applyMut(st, a)) return 0;
        }
        return !st.win || st.win.side === -1 ? 0.5 : st.win.side === s ? 1 : 0;
    };
    return (st, s) => {
        const list = [];
        const play = card(st, s);
        if (play) list.push(play);
        for (const c of st.p[s].board) for (const t of attackTargets(st, s, c)) list.push({ type: 'attack', u: c.u, target: t });
        if (!list.length) return { type: 'end' };
        list.push({ type: 'end' });
        const foeFace = faceOf(st, s);
        const sum = list.map(() => 0);
        const round = (count, which) => { for (let k = 0; k < count; k++) { const w = world(st, s); for (const i of which) sum[i] += tryOut(w, s, list[i], foeFace); } };
        const all = list.map((x, i) => i);
        round(first, all);
        const top = [...all].sort((x, y) => sum[y] - sum[x] || x - y).slice(0, best);
        round(more, top);
        return list[top.sort((x, y) => sum[y] - sum[x] || x - y)[0]];
    };
};
module.exports = { create };
