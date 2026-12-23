// Pokusy pravidlo rozbít hotovými nápady: node scripts/duel-pokus/pokusy.js <her>, proměnné RULE, HP, EDIT, NAME, LABEL, KARET.
// 1. Způsob hry × balíček proti silnému hráči (průměr přes jeho běžný, útočný, kombinační a obranný balíček). 2. Styly každý s každým.
'use strict';
const D = require('./dilna.js');
const n = Number(process.argv[2]) || 400;
const label = process.env.LABEL || 'pokusy';
const cardGames = Number(process.env.KARET) || 12000;
const NAMES = { hrdina: 'jen hrdina', hrdinaplus: 'hrdina+', zaver: 'hrdina až v závěru', ignoruje: 'ignoruje hrdinu', meni: 'jen mění', ceka: 'čeká s tvory', navnada: 'návnada', silny: 'silný' };
(async () => {
    const [ph, ps] = await Promise.all(['hrdina', 'silny'].map(s => D.cards(s, cardGames, { label: `${label}|karty` })));
    const decks = { utok: D.best(ph), kombi: D.best(ps) };
    const DECKS = { bezne: 'běžný', utok: 'útočný', kombi: 'kombinační', obrana: 'obranný', zed: 'zeď Hlídek', levne: 'jen levní', skokani: 'útočí hned' };
    const FIELD = ['bezne', 'utok', 'kombi', 'obrana'];
    const err = (games) => (98 / Math.sqrt(games)).toFixed(1);
    console.log(`### pokusy: ${process.env.NAME || ''} | výdrž ${D.HP} | ${process.env.RULE || 'null'} | ${process.env.EDIT || ''} | semínka ${label}\nZpůsob hry a balíček proti silnému hráči, průměr přes jeho čtyři balíčky, ${n} her na číslo, chyba ±${err(n)}`);
    console.log(''.padEnd(20) + Object.values(DECKS).map(t => t.padStart(12)).join(''));
    const rows = {};
    await Promise.all(Object.keys(NAMES).flatMap(how => Object.keys(DECKS).map(async (deck) => {
        const r = await Promise.all(FIELD.map(f => D.duel(`${how}/${deck}`, `silny/${f}`, n / 4, { decks, label: `${label}|${f}` })));
        (rows[how] = rows[how] || {})[deck] = +(r.reduce((s, x) => s + x.win, 0) / 4).toFixed(1);
    })));
    for (const how of Object.keys(NAMES)) console.log(NAMES[how].padEnd(20) + Object.keys(DECKS).map(d => String(rows[how][d]).padStart(12)).join(''));
    const all = ['bezne', 'utok', 'obrana', 'kombi'].flatMap(d => ['hrdina', 'meni', 'silny'].map(how => `${how}/${d}`));
    const M = {};
    const lens = {};
    await Promise.all(all.flatMap((a, i) => all.slice(i + 1).map(async (b) => { const r = await D.duel(a, b, n, { decks, label: `${label}|styly` }); (M[a] = M[a] || {})[b] = r.win; (M[b] = M[b] || {})[a] = 100 - r.win; lens[`${a} ${b}`] = r; })));
    const short = (k) => { const [how, d] = k.split('/'); return `${{ hrdina: 'hrd', meni: 'měn', silny: 'sil' }[how]}/${{ bezne: 'běž', utok: 'úto', obrana: 'obr', kombi: 'kom' }[d]}`; };
    console.log(`Styly každý s každým (% výher řádku), ${n} her na dvojici\n${''.padEnd(9)}${all.map(k => short(k).padStart(8)).join('')}   průměr`);
    for (const a of all) { const v = all.filter(b => b !== a).map(b => M[a][b]); console.log(short(a).padEnd(9) + all.map(b => (a === b ? '–' : String(Math.round(M[a][b]))).padStart(8)).join('') + `   ${(v.reduce((s, x) => s + x, 0) / v.length).toFixed(1)}`); }
    console.log(`POKUSY ${JSON.stringify({ name: process.env.NAME || '', rule: process.env.RULE || null, hp: D.HP, n, label, rows, matice: M, decks })}`);
    D.stop();
})().catch(e => { console.error(e); process.exit(1); });
