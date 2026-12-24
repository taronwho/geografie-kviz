'use strict';
// Model hry Dobývání v paměti: stejná pravidla jako conquest_* v supabase/schema.sql (rozvrh a volby botů, bitvy, stavby, kola, body, pořadí).
// Zjednodušení: Ankh, Tah navíc a noc botů v něm nejsou. Slouží k hledání férových domovů (scripts/dobyvani-domovy.js), kde je potřeba
// odehrát statisíce her. Po změně pravidel nebo chování botů v databázi se musí upravit i tady.
const fs = require('node:fs');
const path = require('node:path');

// Mapy z data/dobyvani-<mapa>.json: ids = území, reg = region území, regs = území regionu, adj = sousedé (i přes moře)
const MAPS = {};
for (const id of ['evropa', 'afrika', 'asie', 'amerika', 'cesko']) {
    const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', `dobyvani-${id}.json`), 'utf8'));
    const M = MAPS[id] = { ids: d.t.map(t => t.id), reg: {}, regs: {}, adj: {}, treasures: d.treasures, maxPlayers: d.maxPlayers, names: {} };
    for (const t of d.t) { M.reg[t.id] = t.reg; (M.regs[t.reg] = M.regs[t.reg] || []).push(t.id); M.adj[t.id] = []; M.names[t.id] = t.n; }
    for (const t of d.t) for (const o of t.nb) { if (!M.adj[t.id].includes(o)) M.adj[t.id].push(o); if (!M.adj[o].includes(t.id)) M.adj[o].push(t.id); }
}

let S = 1;
const seed = (n) => { S = n >>> 0; };
const rnd = () => { S |= 0; S = S + 0x6D2B79F5 | 0; let t = Math.imul(S ^ S >>> 15, 1 | S); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickMax = (list, f) => { let best = null, bs = -Infinity; for (const x of list) { const s = f(x); if (s > bs) { bs = s; best = x; } } return best === null ? null : { x: best, s: bs }; };

// Délka kola v sekundách (den = bdělá doba botů) a formáty her: blesk = 20 minut po 5, hod = 12 hodin, den = 3 dny
const PER = { min5: 300, min10: 600, hour: 3600, day: 57420 };
const FORMATS = { blesk: { per: 'min5', rounds: 4, actions: 5 }, hod: { per: 'hour', rounds: 12, actions: 3 }, den: { per: 'day', rounds: 3, actions: 5 } };
const BOT = { easy: 1, medium: 1, hard: 1 };
// Hráči stejné síly. Jeden hraje jako člověk (čas odpovědi a chování člověka): kdyby hráli jen boti, server by kolo odehrál hned a popořadě,
// což ve skutečné hře s člověkem nenastane. Sedadlo člověka se střídá (k = pořadí hry)
const equals = (n, k, level = 'medium') => {
    const list = Array.from({ length: n }, () => ({ kind: level }));
    list[k % n] = level === 'hard' ? { kind: 'human', like: 'hard', skill: 0.885, lo: 6, hi: 20, penal: 0.05, join: 0.4 } : { kind: 'human', like: 'medium', skill: 0.7, lo: 12, hi: 35, penal: 0.08, join: 0.3 };
    return list;
};

// Jedna hra. cfg: { map, homes: [území podle hráčů], players (equals), per, rounds, actions }; vrací hráče s domovem, body a místem
const play = (cfg) => {
    const M = MAPS[cfg.map], T = {}, len = PER[cfg.per], sieges = [];
    const P = cfg.players.map((p, i) => ({ ...p, i, bot: !!BOT[p.kind], score: 0, scoreAt: 0, per: {}, idle: -1, next: 0, siege: null }));
    for (const id of M.ids) T[id] = { id, owner: null, level: 0, home: false, treasure: false, b: null, siege: null, reg: M.reg[id] };
    for (const p of P) if (p.bot) p.skill = p.kind === 'easy' ? 0.45 + 0.1 * rnd() : p.kind === 'hard' ? 0.85 + 0.07 * rnd() : 0.65 + 0.1 * rnd();
    let now = 0, period = 0, rstart = 0, over = false;
    for (const p of P) { p.home = cfg.homes[p.i]; T[p.home].owner = p.i; T[p.home].home = true; }
    const free = M.ids.filter(t => T[t].owner === null).map(t => [M.adj[t].some(o => T[o].home) ? 1 : 0, rnd(), t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    free.slice(0, M.treasures).forEach(x => { T[x[2]].treasure = true; });

    // --- Body, tahy a možnosti hráče ---
    const owned = (i) => M.ids.filter(t => T[t].owner === i);
    const alive = (i) => M.ids.some(t => T[t].owner === i);
    const regs = (i) => { let n = 0; for (const r in M.regs) if (M.regs[r].every(t => T[t].owner === i)) n++; return n; };
    const rescore = (i) => { if (i === null) return; let s = 2 * regs(i); for (const t of M.ids) if (T[t].owner === i) s += T[t].b === 'mine' ? 2 : 1; if (s !== P[i].score) { P[i].score = s; P[i].scoreAt = now; } };
    P.forEach(p => rescore(p.i));
    const round = (i, k) => (P[i].per[k] = P[i].per[k] || { used: 0, tre: 0, loot: 0, lost: 0 });
    const total = (i) => {
        const a = round(i, period), b = period ? round(i, period - 1) : { loot: 0, lost: 0 }, h = T[P[i].home];
        return Math.max(0, cfg.actions + regs(i) + a.tre + b.loot + (h.owner === i && h.home && h.level === 3 ? 1 : 0) - (b.lost ? 1 : 0));
    };
    const left = (i) => Math.max(0, total(i) - round(i, period).used);
    const attackable = (i) => { const s = new Set(); for (const t of M.ids) if (T[t].owner === i) for (const o of M.adj[t]) if (T[o].owner !== i) s.add(o); return [...s]; };
    const done = (i) => (P[i].bot && P[i].idle === period) || !alive(i) || left(i) <= 0 || (!attackable(i).length && !owned(i).some(t => T[t].level < (T[t].home ? 3 : 2)));

    // --- Účinek útoku a stavby ---
    const apply = (i, t, ok, k) => {
        const x = T[t]; if (!ok) return;
        if (x.level > 0) { x.level--; if (!x.level) x.b = null; return; }
        const v = x.owner; if (x.home && v !== null) { round(i, k).loot++; round(v, k).lost = 1; } if (x.treasure) round(i, k).tre++;
        x.owner = i; x.level = 0; x.home = false; x.treasure = false; x.b = x.b === 'mine' ? 'mine' : null; rescore(i); rescore(v);
    };
    const build = (i, t, kind, ok) => { round(i, period).used++; if (!ok) return; const x = T[t]; if (kind === 'fortify') { x.level++; x.b = x.home ? null : 'wall'; } else { x.b = kind; if (kind === 'mine') rescore(i); } };
    const correct = (p, fort) => rnd() < p.skill - (p.kind === 'hard' ? 0.05 : p.bot ? 0.08 : p.penal) * Math.max(0, fort);

    // --- Volba tahu jako conquest_bot_move: útok a stavba podle obtížnosti ---
    const attackPick = (i, lvl) => {
        const my = P[i].score;
        return pickMax(attackable(i).filter(t => T[t].siege === null), t => {
            const c = T[t], o = c.owner;
            if (lvl === 'easy') return 3 * rnd() + (o === null ? 0.7 : 0) - 0.6 * c.level;
            if (lvl === 'hard') {
                const R = M.regs[c.reg], others = R.length - 1, mine = R.filter(x => x !== t && T[x].owner === i).length, whole = o !== null && R.every(x => T[x].owner === o);
                return (c.treasure ? 5 : 0) + (o === null ? 2.5 : 0) + (others === mine ? 7 : 3 * mine / Math.max(1, others)) + (whole ? 3.5 : 0) + (c.home && o !== null && c.level === 0 ? 3 : 0)
                    - 3.5 * c.level - (c.b === 'tower' ? 1.5 : 0) + (o !== null && P[o].score < my ? 1 : 0) + rnd();
            }
            return (c.treasure ? 6 : 0) + (o === null ? 3 : 0) + (c.home && o !== null ? 1.5 : 0) - 2.5 * c.level + 3 * rnd();
        });
    };
    const enemies = (t, i) => M.adj[t].filter(o => T[o].owner !== null && T[o].owner !== i).length;
    const buildPick = (i, lvl) => {
        const list = owned(i).filter(t => T[t].siege === null && (T[t].b === null || T[t].b === 'wall') && T[t].level < (T[t].home ? 3 : 2));
        const r = pickMax(list, t => {
            const c = T[t], e = enemies(t, i);
            if (lvl === 'easy') return rnd();
            if (lvl === 'hard') return (c.home ? 3 + (e > 0 ? 2 : 0) : 0) + (!c.home && c.level === 0 && c.b === null ? (e >= 2 ? 2.5 : e === 0 ? 2 : 1.5) : !c.home ? (e > 0 ? 1 : 0) : 0) + 0.5 * rnd();
            return (c.home ? 2 : 0) + (e > 0 ? 2 : 0) + rnd();
        });
        if (!r) return null;
        const c = T[r.x], e = enemies(r.x, i); let kind = 'fortify';
        if (lvl === 'hard' && !c.home && c.level === 0 && c.b === null) kind = e >= 2 ? 'tower' : e === 0 ? 'mine' : 'fortify';
        if (lvl === 'medium' && !c.home && c.level === 0) { const b = rnd(); if (b < 0.25) kind = 'mine'; else if (b < 0.4) kind = 'tower'; }
        if (kind !== 'fortify' && c.b !== null) kind = 'fortify';
        return { t: r.x, kind };
    };

    // --- Bitvy (blok 25 a 42): plány botů, přidání, odpovědi, vyhodnocení ---
    const answerDelay = (l) => (l === 'easy' ? 25 + 25 * rnd() : l === 'hard' ? 6 + 14 * rnd() : 12 + 23 * rnd());
    const joinDelay = (l) => (l === 'easy' ? 5 + 4 * rnd() : l === 'hard' ? 1 + 5 * rnd() : 3 + 5 * rnd());
    const defendWait = len <= 600 ? 15 : 30;
    const react = (s) => {
        let joiners = 0; const t = T[s.t];
        for (const p of shuffle(P.filter(x => x.bot && !s.pl.some(y => y.i === x.i)))) {
            if (left(p.i) <= 0) continue; const l = p.kind;
            if (t.owner === p.i) {
                if (t.b !== 'tower' || rnd() >= (l === 'easy' ? 0.35 : l === 'hard' ? 0.95 : 0.65)) continue;
                s.plans.push({ i: p.i, at: s.at + Math.min(joinDelay(l), Math.max(1, (defendWait - 2) * (0.3 + 0.6 * rnd()))), def: true }); continue;
            }
            if (joiners >= 2 || !M.adj[s.t].some(o => T[o].owner === p.i)) continue;
            const completes = M.regs[t.reg].every(x => x === s.t || T[x].owner === p.i);
            if (rnd() >= (l === 'easy' ? 0.15 : l === 'hard' ? 0.3 + (completes ? 0.4 : 0) + (t.treasure ? 0.2 : 0) + (t.level === 0 ? 0.1 : 0) : 0.3)) continue;
            s.plans.push({ i: p.i, at: Math.min(s.at + joinDelay(l), s.at + 9), def: false }); joiners++;
        }
    };
    const enter = (s, i, at, def, delay, ok) => { s.pl.push({ i, at, def, ans: null, due: at + delay, ok, k: period }); round(i, period).used++; s.end = Math.max(s.end, at + 60); };
    const begin = (i, t, delay, ok) => { const s = { t, at: now, pl: [], plans: [], end: now + 60, open: true }; enter(s, i, now, false, delay, ok); T[t].siege = s; sieges.push(s); react(s); return s; };
    const resolve = (s, atEnd) => {
        if (!s.open) return; const x = T[s.t];
        for (const pl of s.plans.filter(y => y.at <= now).sort((a, b) => a.at - b.at)) {
            s.plans.splice(s.plans.indexOf(pl), 1); let ok = left(pl.i) > 0 && !s.pl.some(y => y.i === pl.i);
            if (ok && pl.def) ok = x.owner === pl.i && x.b === 'tower';
            else if (ok) ok = x.owner !== pl.i && s.pl.some(y => (y.ans !== null ? y.ans : P[y.i].bot ? y.due : Infinity) > pl.at) && M.adj[s.t].some(o => T[o].owner === pl.i);
            if (ok) enter(s, pl.i, pl.at, pl.def, answerDelay(P[pl.i].kind), correct(P[pl.i], pl.def ? 0 : x.level));
        }
        for (const y of s.pl) if (y.ans === null && y.due <= now) y.ans = y.due;
        if (!atEnd && now <= s.end + 3) {
            if (s.pl.some(y => y.ans === null) || s.plans.length) return;
            if (x.owner !== null && x.b === 'tower' && !P[x.owner].bot && now < s.at + defendWait && !s.pl.some(y => y.i === x.owner) && left(x.owner) > 0) return;
        }
        s.open = false; x.siege = null;
        const w = s.pl.filter(y => y.ans !== null && y.ok).sort((a, b) => (a.ans - a.at) - (b.ans - b.at) || a.at - b.at)[0];
        if (w && !w.def) apply(w.i, s.t, true, w.k);
        for (const y of s.pl) if (P[y.i].siege === s) P[y.i].siege = null;
    };

    // --- Boti: rozvrh kola (conquest_bot_slots) a tah ---
    const slotH = {}; const hash = (k) => (slotH[k] === undefined ? (slotH[k] = rnd()) : slotH[k]);
    const slot = (p, n, tot) => {
        const lead = len * 0.04, tail = Math.min(len * 0.15, Math.max(75, len * 0.1)), g = []; let sum = 0;
        for (let k = 0; k <= tot; k++) { let e = -Math.log(hash(`${p.i}:${period}:g${k}`) || 1e-9); if (k >= 1 && k <= tot - 1 && hash(`${p.i}:${period}:b${k}`) < 0.3) e *= 0.15; g.push(e); sum += e; }
        let acc = 0; for (let k = 0; k <= n; k++) acc += g[k];
        return rstart + lead + Math.max(0, len - lead - tail) * acc / sum;
    };
    const lastRound = () => period === cfg.rounds - 1;
    const gameEnd = () => rstart + len * (cfg.rounds - period);
    const botMove = (p, siege) => {
        const l = p.kind; if (!alive(p.i)) return false;
        let a = attackPick(p.i, l); if (siege && now > gameEnd() - 75) a = null;
        const homeThreat = () => { const h = T[p.home]; return h.owner === p.i && h.home && h.level < 3 && enemies(p.home, p.i) > 0; };
        const b = !a || rnd() < (l === 'easy' ? 0.08 : 0.2) || (l === 'hard' && (a.s < 1 || (rnd() < 0.5 && homeThreat()))) ? buildPick(p.i, l) : null;
        if (b) { build(p.i, b.t, b.kind, correct(p, 0)); return true; }
        if (!a) return false;
        const f = T[a.x].level;
        if (siege) { begin(p.i, a.x, answerDelay(l), correct(p, f)); return true; }
        round(p.i, period).used++; apply(p.i, a.x, correct(p, f), period); return true;
    };
    let botAt = -99;
    const bots = () => {
        if (now - botAt < 4) return; botAt = now;
        const hurry = P.every(p => p.bot || done(p.i));
        for (const p of P) {
            if (!p.bot || p.idle === period) continue;
            for (let step = 0; step < 15; step++) {
                const tot = total(p.i), used = round(p.i, period).used; if (tot - used <= 0) break;
                let instant = hurry;
                if (!hurry) { const at = slot(p, used, tot); if (at > now) break; instant = now - at > 120; if (!instant && sieges.some(s => s.open && s.pl.some(y => y.i === p.i && y.ans === null))) break; }
                if (!botMove(p, !instant)) { if (hurry || !sieges.some(s => s.open)) p.idle = period; break; }
                if (!instant) break;
            }
        }
    };

    // --- Člověk: přidá se k bitvě nebo zahraje tah, hned jak může ---
    const human = (p) => {
        const i = p.i; if (p.siege || (p.busy && now < p.busy)) return;
        const time = () => p.lo + (p.hi - p.lo) * rnd();
        if (alive(i)) for (const s of sieges) {
            if (!s.open || s.at > now - 3 || now > s.at + 59 || (s.seen && s.seen[i])) continue; s.seen = s.seen || {}; s.seen[i] = 1; const x = T[s.t];
            if (left(i) <= 0 || s.pl.some(y => y.i === i)) continue; const def = x.owner === i;
            if (def ? !(x.b === 'tower' && now < s.at + defendWait) : !(M.adj[s.t].some(o => T[o].owner === i) && s.pl.some(y => y.ans === null))) continue;
            if (rnd() >= p.join) continue;
            enter(s, i, now, def, time(), correct(p, def ? 0 : x.level)); p.siege = s; return;
        }
        if (now < p.next || left(i) <= 0 || !alive(i)) return;
        const b = p.like === 'medium' && rnd() < 0.2 ? buildPick(i, 'medium') : null, a = b ? null : attackPick(i, p.like), c = b || (a ? null : buildPick(i, 'medium'));
        if (a) { p.siege = begin(i, a.x, time(), correct(p, T[a.x].level)); p.next = now; }
        else if (c) { build(i, c.t, c.kind, correct(p, 0)); p.busy = now + time() + 3; }
        else p.next = now + Math.max(20, len / 20);
    };

    // --- Běh hry po krocích 3 s (nebo delších, když se nic neděje) ---
    P.forEach(p => { p.next = 3 + 4 * rnd(); });
    const newRound = () => { period++; rstart = now; P.forEach(p => { p.next = now + 2 + 4 * rnd(); }); };
    let guard = 0, countdown = null;
    while (!over && guard++ < 200000) {
        if (countdown !== null) { if (now >= countdown) { countdown = null; newRound(); } } else {
            bots(); for (const s of sieges) if (s.open) resolve(s, false);
            for (const p of P) if (!p.bot) human(p);
            if (!sieges.some(s => s.open) && P.every(p => done(p.i))) { if (lastRound()) over = true; else if (P.some(p => !p.bot && alive(p.i))) countdown = now + 10; }
            else if (now >= rstart + len) { if (lastRound()) { for (const s of sieges) if (s.open) resolve(s, true); over = true; } else newRound(); }
            if (countdown === null && !over && now >= rstart + len) { if (lastRound()) over = true; else newRound(); }
        }
        const idle = countdown === null && !sieges.some(s => s.open) && P.every(p => p.bot || done(p.i) || p.next > now + len / 400);
        now += idle ? Math.max(3, len / 400) : 3;
        if (sieges.length > 40) for (let k = sieges.length - 1; k >= 0; k--) if (!sieges[k].open) sieges.splice(k, 1);
    }
    const order = [...P].sort((a, b) => b.score - a.score || (a.score > 0 ? a.scoreAt - b.scoreAt : b.scoreAt - a.scoreAt));
    order.forEach((p, k) => { const q = order[k - 1]; p.place = q && q.score === p.score && q.scoreAt === p.scoreAt ? q.place : k + 1; });
    return P.map(p => ({ home: p.home, place: p.place, score: p.score }));
};

module.exports = { MAPS, FORMATS, play, equals, seed, rnd, shuffle };
