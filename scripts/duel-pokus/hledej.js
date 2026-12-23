// Pokus pravidlo rozbít: hledá nejsilnější balíček pro daný způsob hry proti silnému hráči se čtyřmi balíčky (běžný, útočný,
// kombinační, obranný). node scripts/duel-pokus/hledej.js <minut>, proměnné RULE, HP, EDIT, NAME, STYL (hrdinaplus, hrdina, silny,
// kombinuje a další způsoby z arena.js), POOL (BV = běžné a vzácné, vse, hrac1, hrac2 … = 8 vlastních druhů a 12 půjčených), LABEL.
// V každém kole zkusí 12 změn na 120 hrách, tři nejlepší potvrdí na 480 nových a vezme jen skutečné zlepšení. Závěr měří na nových
// semínkách plnou silou.
'use strict';
const D = require('./dilna.js');
const { K, Sim, FAST, BV } = D;
const minutes = Number(process.argv[2]) || 10;
const how = process.env.STYL || 'hrdinaplus';
const poolName = process.env.POOL || 'BV';
const label = process.env.LABEL || 'hledej';
const cardGames = Number(process.env.KARET) || 12000;
let x = [...`${poolName}${how}${label}`].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
const rnd = () => { x = (x + 0x6D2B79F5) >>> 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const from = (list) => list[Math.floor(rnd() * list.length)];
(async () => {
    const [ph, ps] = await Promise.all(['hrdina', 'silny'].map(s => D.cards(s, cardGames, { label: `${label}|karty` })));
    const decks = { utok: D.best(ph), kombi: D.best(ps) };
    const others = [...Object.keys(K.OTHERS), ...Object.keys(K.EGGS).filter(id => poolName === 'vse' || K.RULES.EGG_BORROW.includes(K.EGGS[id].t))];
    let pool = K.SPECIES_IDS.filter(id => poolName === 'vse' || BV(id));
    if (poolName.startsWith('hrac')) {
        const all = K.SPECIES_IDS.filter(BV).sort(() => rnd() - 0.5);
        pool = [...new Set([...Sim.playerDeck(`typ|${poolName}`, 'a').filter(c => K.SPECIES[c.id]).map(c => c.id).slice(0, 8), ...all.slice(0, 12)])];
    }
    const power = how.startsWith('hrdina') ? ph : ps;
    const FIELD = ['bezne', 'utok', 'kombi', 'obrana'];
    const measure = async (d, n, tag, full) => {
        const opt = full ? undefined : FAST;
        const by = await Promise.all(FIELD.map(f => D.duel({ how, deck: { ids: d.ids, oth: d.oth }, opt }, { how: 'silny', deck: decks[f] || f, opt }, n / 4, { label: `${label}|${tag}|${f}` })));
        return { win: by.reduce((s, r) => s + r.win, 0) / 4, by: Object.fromEntries(FIELD.map((f, i) => [f, by[i].win])) };
    };
    const start = { ids: D.best(power, id => pool.includes(id)).ids, oth: Object.keys(K.OTHERS).sort((a, b) => (power[b] || 0) - (power[a] || 0)).slice(0, 6) };
    const key = (d) => `${[...d.ids].sort()}|${[...d.oth].sort()}`;
    const lawful = (d) => new Set(d.ids).size === 12 && new Set(d.oth).size === 6 && d.oth.filter(id => K.EGGS[id]).length <= 1;
    const known = new Set([key(start)]);
    let cur = start, round = 0, tried = 0, taken = 0;
    const end = Date.now() + minutes * 60000;
    while (Date.now() < end) {
        round++;
        const list = [];
        for (let guard = 0; list.length < 12 && guard < 500; guard++) {
            const d = { ids: [...cur.ids], oth: [...cur.oth] };
            const swaps = from([1, 1, 1, 2, 2, 3, 5]);
            for (let i = 0; i < swaps; i++) { if (rnd() < 0.68) d.ids[Math.floor(rnd() * 12)] = from(pool); else d.oth[Math.floor(rnd() * 6)] = from(others); }
            if (!lawful(d) || known.has(key(d))) continue;
            known.add(key(d)); list.push(d);
        }
        if (!list.length) break;
        tried += list.length;
        const quick = await Promise.all(list.map(d => measure(d, 120, `r${round}`)));
        const top = list.map((d, i) => ({ d, w: quick[i].win })).sort((a, b) => b.w - a.w).slice(0, 3);
        const [base, ...checked] = await Promise.all([cur, ...top.map(t => t.d)].map(d => measure(d, 480, `r${round}b`)));
        const bestI = checked.reduce((m, r, i) => (r.win > checked[m].win ? i : m), 0);
        if (checked[bestI].win > base.win + 1.5) { cur = top[bestI].d; taken++; }
    }
    const [f0, f1] = await Promise.all([start, cur].map(d => measure(d, 2000, 'overeni', true)));
    const control = how === 'silny' ? null : (await Promise.all(FIELD.map(f => D.duel({ how: 'silny', deck: cur }, { how: 'silny', deck: decks[f] || f }, 400, { label: `${label}|kontrola|${f}` })))).reduce((s, r) => s + r.win, 0) / 4;
    const mirror = how === 'silny' ? null : (await D.duel({ how, deck: cur }, { how: 'silny', deck: cur }, 1000, { label: `${label}|stejny` })).win;
    console.log(`${process.env.NAME || ''} | výdrž ${D.HP} | ${how}, ${poolName} | zkoušeno ${tried}, změn ${taken} | začátek ${f0.win.toFixed(1)} → nejlepší ${f1.win.toFixed(1)} (${FIELD.map(f => `${f} ${f1.by[f]}`).join(', ')})${mirror === null ? '' : ` | stejný balíček v ruce silného ${control.toFixed(1)}, proti sobě ${mirror}`} | ${cur.ids.join(' ')} + ${cur.oth.join(' ')}`);
    console.log(`HLEDANI ${JSON.stringify({ name: process.env.NAME || '', rule: process.env.RULE || null, hp: D.HP, how, pool: poolName, start: f0, best: f1, control, mirror, deck: cur })}`);
    D.stop();
})().catch(e => { console.error(e); process.exit(1); });
