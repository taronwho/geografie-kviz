#!/usr/bin/env node
'use strict';
// Férové domovy v Dobývání (conquest_home_sets v supabase/schema.sql, docs/DOBYVANI-KONTROLA.md). Měří hrami hráčů stejné síly na modelu
// scripts/dobyvani-model.js. Šance = podíl výher × počet hráčů, takže 1 je přesně férové.
//   node scripts/dobyvani-domovy.js hledej <mapa> <hráčů> [sad=12] [sekund=300]   najde sady a vypíše řádek do conquest_home_sets
//   node scripts/dobyvani-domovy.js over [mapa] [hráčů] [her=2000] [formát=blesk] [síla=medium]   změří sady, které jsou ve schema.sql
//   node scripts/dobyvani-domovy.js stare [mapa] [hráčů] [her=2000] [formát=blesk] [síla=medium]  změří pravidlo do schématu 107
// Formát: blesk (20 minut), hod (12 hodin), den (3 dny). Síla: easy, medium, hard. Mapa nebo počet hráčů „-“ = všechny (2 až 6 hráčů).
const fs = require('node:fs');
const path = require('node:path');
const { MAPS, FORMATS, play, equals, seed, rnd, shuffle } = require('./dobyvani-model.js');

// Vzdálenosti mezi územími (počet kroků po sousedech)
const distances = (M) => {
    const all = {};
    for (const from of M.ids) { const d = all[from] = { [from]: 0 }; let q = [from]; while (q.length) { const next = []; for (const t of q) for (const o of M.adj[t]) if (d[o] === undefined) { d[o] = d[t] + 1; next.push(o); } q = next; } }
    return all;
};
const count = (map, form, level, homes, k, wins, games) => {
    const n = homes.length, res = play({ map, ...FORMATS[form], homes, players: equals(n, k, level) }), best = res.filter(p => p.place === 1);
    if (games) for (const h of homes) games[h] = (games[h] || 0) + 1;
    for (const p of best) wins[p.home] = (wins[p.home] || 0) + 1 / best.length;
    return best.map(p => p.home);
};

// --- Hledání: předpověď (síla území a blízkost soupeřů) sady navrhne, hry rozhodnou a předpověď opraví ---
const search = (map, n, want, seconds) => {
    const M = MAPS[map], d = distances(M), s = Object.fromEntries(M.ids.map(t => [t, 0])), CLOSE = -1.2, MIX = ['blesk', 'hod', 'blesk', 'den'];
    const each = n <= 4 ? [0.47, 1.62] : [0.42, 1.68], mean = n <= 4 ? [0.6, 1.42] : [0.54, 1.47];
    seed(990000 + n * 31 + map.length); const end = Date.now() + seconds * 1000;
    const apart = (need) => { for (;; need--) { const set = []; for (const t of shuffle(M.ids)) if (set.every(o => d[t][o] >= need)) { set.push(t); if (set.length === n) return set; } } };
    const guess = (set, fix = {}) => {
        const u = set.map(h => s[h] + (fix[h] || 0) + CLOSE * set.reduce((x, o) => (o === h ? x : x + 1 / d[h][o]), 0)), top = Math.max(...u), e = u.map(x => Math.exp(x - top)), sum = e.reduce((a, b) => a + b, 0);
        return e.map(x => x / sum * n);
    };
    const learn = (set, real, rate) => { const p = guess(set); set.forEach((h, i) => { s[h] += rate * (real[i] - p[i]); }); };
    // Hrubá síla území z her s náhodnými domovy, pak opravy při hledání
    for (let k = 0; k < 4000 && Date.now() < end - seconds * 700; k++) { const set = apart(2), w = {}; count(map, 'blesk', 'medium', set, k, w); learn(set, set.map(h => (w[h] || 0) * n), 0.12 / Math.sqrt(1 + k / 400)); }
    const good = [], near = [], used = {}, seen = new Set(), key = (set) => [...set].sort().join(' '), tooFar = (v, [lo, hi]) => Math.min(...v) < lo || Math.max(...v) > hi;
    while (good.length < want && Date.now() < end) {
        const base = [...good.map(x => ({ ...x, dev: 1.2 })), ...near].filter(x => x.dev < 2.6 && !(x.tried > 6)).sort((a, b) => a.dev + 0.15 * (a.tried || 0) - b.dev - 0.15 * (b.tried || 0)).slice(0, 6);
        let best = null;
        for (let k = 0; k < 400; k++) {
            let set, fix, from = null;
            if (k % 2 && base.length) {
                from = base[Math.floor(rnd() * base.length)]; const p = guess(from.set); fix = {}; from.set.forEach((h, i) => { fix[h] = 0.8 * Math.log((from.v[i] + 0.1) / (p[i] + 0.1)); });
                set = [...from.set]; const i = Math.floor(rnd() * n); set[i] = M.ids[Math.floor(rnd() * M.ids.length)];
                if (new Set(set).size < n || set.some((h, j) => j !== i && d[set[i]][h] < 2)) continue;
            } else set = apart(n <= 6 ? 3 : 2);
            const p = guess(set, fix), score = Math.max(...p) - Math.min(...p) - (from ? 0.25 : 0) + set.reduce((a, h) => a + (used[h] || 0) ** 2, 0) * 0.25 / n + (seen.has(key(set)) ? 9 : 0);
            if (!best || score < best.score) best = { score, set, from };
        }
        const set = best.set, w = {}, wf = {}, kf = {}; let K = 0, ok = true, v = null; seen.add(key(set)); if (best.from) best.from.tried = (best.from.tried || 0) + 1;
        for (const [games, limits] of [[120, [0.3, 1.85]], [280, [0.47, 1.6]], [800, mean]]) {
            for (let k = 0; k < games; k++) { const f = MIX[k % 4]; kf[f] = (kf[f] || 0) + 1; wf[f] = wf[f] || {}; const tops = count(map, f, 'medium', shuffle(set), Math.floor(k / 4), w); for (const h of tops) wf[f][h] = (wf[f][h] || 0) + 1 / tops.length; }
            K += games; v = set.map(h => (w[h] || 0) / K * n); if (tooFar(v, limits)) { ok = false; break; }
        }
        const forms = Object.keys(kf).map(f => set.map(h => (wf[f][h] || 0) / kf[f] * n)); if (ok && forms.some(x => tooFar(x, each))) ok = false;
        learn(set, v, 0.25 * K / (K + 200));
        const row = { set, v, K, dev: Math.max(...v, 1 / Math.max(0.05, Math.min(...v))) };
        if (ok) { good.push(row); set.forEach(h => { used[h] = (used[h] || 0) + 1; }); } else near.push(row);
    }
    return { good, tried: good.length + near.length };
};

// --- Měření ---
const setsFromSchema = () => {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8'), out = {};
    const body = sql.slice(sql.indexOf('create or replace function public.conquest_home_sets('));
    for (const m of body.slice(0, body.indexOf('$$;')).matchAll(/\('(\w+)', (\d+), '([^']+)'\)/g)) (out[m[1]] = out[m[1]] || {})[m[2]] = m[3].split('|').map(x => x.split(' '));
    return out;
};
// Pravidlo do schématu 107: první hráč náhodně, každý další co nejdál od dosavadních, pořadí podle sedadla
const oldRule = (map, n) => { const M = MAPS[map], d = distances(M); return () => { const out = []; while (out.length < n) { let pick = null, top = -1; for (const t of M.ids) { if (out.includes(t)) continue; const x = Math.min(99, ...out.map(o => d[t][o])) + rnd() * 0.9; if (x > top) { top = x; pick = t; } } out.push(pick); } return out; }; };
const measure = (map, n, K, form, level, homes) => {
    seed(7000 + n); const wins = {}, games = {}, seat = Array(n).fill(0);
    for (let k = 0; k < K; k++) { const list = homes(k), tops = count(map, form, level, list, k, wins, games); for (const h of tops) seat[list.indexOf(h)] += 1 / tops.length; }
    // Domovy s aspoň 60 hrami, ať nerozhoduje náhoda
    const rows = Object.keys(games).filter(h => games[h] >= Math.min(60, K / 20)).map(h => ({ h, v: (wins[h] || 0) / games[h] * n, g: games[h] })).sort((a, b) => b.v - a.v), all = rows.reduce((a, x) => a + x.g, 0), share = (f) => Math.round(rows.filter(f).reduce((a, x) => a + x.g, 0) / all * 100);
    const name = (x) => `${MAPS[map].names[x.h]} ${x.v.toFixed(2).replace('.', ',')}`, num = (x) => x.toFixed(2).replace('.', ',');
    return { seats: `${num(Math.min(...seat) / K * n)} až ${num(Math.max(...seat) / K * n)}`, best: name(rows[0]), worst: name(rows[rows.length - 1]), over: share(x => x.v > 1.5), under: share(x => x.v < 0.5), homes: rows.length };
};

if (require.main === module) {
    const [mode, map = '-', n = '-', a, b, c] = process.argv.slice(2);
    if (mode === 'hledej' && MAPS[map] && Number(n) >= 2) {
        const { good, tried } = search(map, Number(n), Number(a) || 12, Number(b) || 300);
        for (const x of good) console.error(x.set.map((h, i) => `${MAPS[map].names[h]} ${x.v[i].toFixed(2)}`).join(', '));
        console.error(`${good.length} sad z ${tried} zkoušených`);
        console.log(`        ('${map}', ${n}, '${good.map(x => x.set.join(' ')).join('|')}')`);
    } else if (mode === 'over' || mode === 'stare') {
        const sets = setsFromSchema(), K = Number(a) || 2000, form = FORMATS[b] ? b : 'blesk', level = c || 'medium';
        console.log(`| Mapa | Hráčů | Pořadí v lobby | Nejlepší domov | Nejhorší domov | Her z domova nad 1,5 | Pod 0,5 |\n|---|---|---|---|---|---|---|`);
        for (const m of map === '-' ? Object.keys(MAPS) : [map]) for (const k of n === '-' ? [2, 3, 4, 5, 6] : [Number(n)]) {
            const list = sets[m] && sets[m][k]; if (mode === 'over' && !list) { console.log(`| ${m} | ${k} | bez sady | | | | |`); continue; }
            const r = measure(m, k, K, form, level, mode === 'stare' ? oldRule(m, k) : () => shuffle(list[Math.floor(rnd() * list.length)]));
            console.log(`| ${m} | ${k} | ${r.seats} | ${r.best} | ${r.worst} | ${r.over} % | ${r.under} % |`);
        }
    } else { console.error('Použití: viz začátek souboru scripts/dobyvani-domovy.js'); process.exitCode = 1; }
}
module.exports = { search, measure, setsFromSchema, distances };
