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

// --- Hledání: předpověď (síla území a blízkost soupeřů) sady navrhne, hry rozhodnou (postupně 60 až 1 200 na sadu, polovina Blesk, čtvrtina hra na
// 12 hodin, čtvrtina na 3 dny) a předpověď opraví. Každý druhý návrh vychází z dosud nejlepších sad a mění hlavně domov, který v nich vyčnívá ---
const MIX = ['blesk', 'hod', 'blesk', 'den'];
const search = (map, n, want, seconds, log = () => {}) => {
    const M = MAPS[map], d = distances(M), s = Object.fromEntries(M.ids.map(t => [t, 0])), CLOSE = -1.5, start = Date.now(), end = start + seconds * 1000;
    // Meze šance pro každý formát zvlášť a pro celek
    const each = n <= 4 ? [0.47, 1.62] : [0.42, 1.68], mean = n <= 4 ? [0.6, 1.42] : [0.54, 1.47];
    seed(990000 + n * 31 + map.length);
    const apart = (need) => { for (let tries = 0; ; tries++) { if (tries > 50) need--; const set = []; for (const t of shuffle(M.ids)) if (set.every(o => d[t][o] >= need)) { set.push(t); if (set.length === n) return set; } } };
    const guess = (set, fix = {}) => {
        const u = set.map(h => s[h] + (fix[h] || 0) + CLOSE * set.reduce((x, o) => (o === h ? x : x + 1 / d[h][o]), 0)), top = Math.max(...u), e = u.map(x => Math.exp(x - top)), sum = e.reduce((a, b) => a + b, 0);
        return e.map(x => x / sum * n);
    };
    // Hrubá síla území z her s náhodnými domovy (čtvrtina času)
    let first = 0;
    for (; Date.now() < start + seconds * 250; first++) { const set = apart(2), w = {}; count(map, MIX[first % 4], 'medium', set, Math.floor(first / 4), w); const p = guess(set); set.forEach((h, i) => { s[h] += 0.1 / Math.sqrt(1 + first / 1000) * ((w[h] || 0) * n - p[i]); }); }
    log(`${first} her s náhodnými domovy`);

    // Do čtyř hráčů radši domovy aspoň tři kroky od sebe (Česko je na to malé); vedle sebe jen v nouzi (Česko pro 6)
    const beside = (set) => set.reduce((a, h, i) => a + set.slice(i + 1).filter(o => d[h][o] < 2).length, 0);
    const close = (set) => (beside(set) > 1 ? 9 : 2 * beside(set)) + (n <= 4 && M.ids.length > 20 ? 0.12 * set.reduce((a, h, i) => a + set.slice(i + 1).filter(o => d[h][o] < 3).length, 0) : 0);
    const good = [], near = [], used = {}, tried = {}, seen = new Set(); let total = 0;
    const key = (set) => [...set].sort().join(' '), tooFar = (v, [lo, hi]) => Math.min(...v) < lo || Math.max(...v) > hi;
    while (good.length < want && Date.now() < end) {
        const base = [...good.map(x => ({ ...x, dev: 1.2 })), ...near].filter(x => x.dev < 2.6 && !(x.tried > 4)).sort((a, b) => a.dev + 0.15 * (a.tried || 0) - b.dev - 0.15 * (b.tried || 0)).slice(0, 6);
        let best = null;
        for (let k = 0; k < 400; k++) {
            let set, fix, from = null;
            if (k % 2 && base.length) {
                from = base[Math.floor(rnd() * base.length)]; const p = guess(from.set), off = from.v.map(x => Math.log(Math.max(0.05, x)) ** 2 + 0.01);
                fix = {}; from.set.forEach((h, i) => { fix[h] = 0.8 * Math.log((from.v[i] + 0.1) / (p[i] + 0.1)); });
                let r = rnd() * off.reduce((a, b) => a + b, 0), i = 0; while (i < n - 1 && (r -= off[i]) > 0) i++;
                const change = [i]; if (rnd() < 0.35) { const j = Math.floor(rnd() * n); if (j !== i) change.push(j); }
                set = [...from.set]; for (const c of change) set[c] = M.ids[Math.floor(rnd() * M.ids.length)];
                if (new Set(set).size < n || change.some(c => set.some((h, j) => j !== c && d[set[c]][h] < 2))) continue;
            } else set = apart(n <= 6 && k % 4 === 0 ? 3 : 2);
            // Navíc trest za domovy, které už jsou v hotových sadách nebo se zkoušejí pořád dokola
            const p = guess(set, fix), score = Math.max(...p) - Math.min(...p) - (from ? 0.25 : 0) + set.reduce((a, h) => a + (used[h] || 0) ** 2, 0) * 0.25 / n
                + 0.9 * set.reduce((a, h) => a + Math.max(0, (tried[h] || 0) / Math.max(20, total) - 0.15), 0) + (seen.has(key(set)) ? 9 : 0) + close(set);
            if (!best || score < best.score) best = { score, set, from };
        }
        const { set, from } = best, all = {}, part = {}, games = {}; let K = 0, ok = true, v = null; seen.add(key(set)); if (from) from.tried = (from.tried || 0) + 1;
        total = total * 0.98 + 1; for (const h of M.ids) tried[h] = (tried[h] || 0) * 0.98 + (set.includes(h) ? 1 : 0);
        for (const [more, limits] of [[60, [0.12, 2.3]], [80, [0.3, 1.85]], [280, [0.47, 1.6]], [780, mean]]) {
            for (const to = K + more; K < to; K++) { const f = MIX[K % 4]; games[f] = (games[f] || 0) + 1; part[f] = part[f] || {}; const tops = count(map, f, 'medium', shuffle(set), Math.floor(K / 4), all); for (const h of tops) part[f][h] = (part[f][h] || 0) + 1 / tops.length; }
            v = set.map(h => (all[h] || 0) / K * n); if (tooFar(v, limits)) { ok = false; break; }
        }
        const forms = Object.fromEntries(Object.keys(games).map(f => [f, set.map(h => (part[f][h] || 0) / games[f] * n)])); if (ok && Object.values(forms).some(x => tooFar(x, each))) ok = false;
        const p = guess(set); set.forEach((h, i) => { s[h] += 0.25 * K / (K + 200) * Math.log((v[i] + 0.1) / (p[i] + 0.1)); });
        const row = { set, v, K, forms, dev: Math.max(...v, 1 / Math.max(0.05, Math.min(...v))) };
        log(row); if (ok) { good.push(row); set.forEach(h => { used[h] = (used[h] || 0) + 1; }); } else near.push(row);
    }
    // Když se férových sad nenajde dost, doplní se nejlepší z ostatních, které prošly aspoň 400 hrami
    return { good, near: near.filter(x => x.K >= 400 && !tooFar(x.v, [0.42, 1.68])).sort((a, b) => a.dev - b.dev), tried: good.length + near.length };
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
        const { good, near, tried } = search(map, Number(n), Number(a) || 12, Number(b) || 300, (x) => { if (process.env.LOG) console.error(typeof x === 'string' ? x : `${x.K} ${x.set.map((h, i) => `${MAPS[map].names[h]} ${x.v[i].toFixed(2)}`).join(', ')}`); });
        const all = [...good, ...near.slice(0, Math.max(0, 6 - good.length))];
        for (const x of all) console.error(`${x.set.map((h, i) => `${MAPS[map].names[h]} ${x.v[i].toFixed(2)}`).join(', ')} | ${Object.entries(x.forms).map(([f, v]) => `${f} ${Math.min(...v).toFixed(2)}–${Math.max(...v).toFixed(2)}`).join(', ')} | her ${x.K}`);
        console.error(`${map} ${n}: ${good.length} sad z ${tried} zkoušených, doplněno ${all.length - good.length}`);
        console.log(`        ('${map}', ${n}, '${all.map(x => x.set.join(' ')).join('|')}')`);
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
module.exports = { search, measure, setsFromSchema, oldRule };
