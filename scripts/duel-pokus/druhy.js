// Síla druhů a dalších karet pod pravidlem: node scripts/duel-pokus/druhy.js <her>, proměnné RULE, HP, EDIT, NAME, LABEL, STYL (oba
// hráči: silny = rychlé prohledávání, kombinujeplus = průměrný hráč, který pravidlo zná), BALICEK (nahodne, bezne). Cíl 47 až 53 %.
'use strict';
const D = require('./dilna.js');
const { K } = D;
const n = Number(process.argv[2]) || 40000;
const how = process.env.STYL || 'silny';
const deck = process.env.BALICEK || 'nahodne';
(async () => {
    const acc = await D.rawCards(how, n, { foe: how, deck, label: process.env.LABEL || 'druhy' });
    const rows = Object.entries(acc).map(([id, [w, k]]) => ({ id, win: +(100 * w / k).toFixed(1), n: k, e: +(98 / Math.sqrt(k)).toFixed(1) })).sort((a, b) => a.win - b.win);
    const species = rows.filter(r => K.SPECIES[r.id]);
    console.log(`### druhy: ${process.env.NAME || ''} | výdrž ${D.HP} | ${process.env.RULE || 'null'} | ${process.env.EDIT || ''} | ${how}, ${deck}, ${n} her, chyba ±${species[0].e}`);
    const show = (list) => list.map(r => `${r.id} ${r.win}`).join(', ') || 'nic';
    console.log(`rozsah ${species[0].win} až ${species[species.length - 1].win}\npod 47: ${show(species.filter(r => r.win < 47))}\nnad 53: ${show(species.filter(r => r.win > 53))}`);
    const tagged = (kw) => show(species.filter(r => (K.SPECIES[r.id].kw || []).includes(kw)));
    for (const kw of ['hlidka', 'prelet', 'rychly', 'dvojity', 'skryty', 'vypad']) console.log(`${kw}: ${tagged(kw)}`);
    console.log(`další karty: ${show(rows.filter(r => K.OTHERS[r.id]))}\nvejce: ${show(rows.filter(r => K.EGGS[r.id]))}`);
    console.log(`DRUHY ${JSON.stringify({ name: process.env.NAME || '', rule: process.env.RULE || null, hp: D.HP, edit: process.env.EDIT || null, how, deck, n, rows: Object.fromEntries(rows.map(r => [r.id, r.win])) })}`);
    D.stop();
})().catch(e => { console.error(e); process.exit(1); });
