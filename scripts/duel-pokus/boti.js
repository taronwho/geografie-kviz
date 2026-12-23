// Boti pod pravidlem: node scripts/duel-pokus/boti.js <her>, proměnné RULE, HP, EDIT, LEVELY (změny úrovní botů), NAME, LABEL, SPRAVNE
// (podíl správných odpovědí hráče). Průměrný hráč s rozmyslem (mění výhodně a pravidlo zná), na hrdinu jen bez výhodné výměny, bez pravidla, jen na hrdinu a silný.
'use strict';
const D = require('./dilna.js');
const n = Number(process.argv[2]) || 1000;
const acc = Number(process.env.SPRAVNE) || 0.6;
(async () => {
    const styles = ['kombinujeplus', 'meniplus', 'kombinuje', 'hrdina', 'silny'];
    const out = {};
    await Promise.all(D.K.BOT_IDS.flatMap(foe => styles.map(async (how) => { (out[foe] = out[foe] || {})[how] = await D.bot(foe, how, how === 'silny' ? n / 2 : n, { acc, label: process.env.LABEL || 'boti' }); })));
    console.log(`### boti: ${process.env.NAME || ''} | výdrž ${D.HP} | ${process.env.RULE || 'null'} | ${process.env.EDIT || ''} | ${process.env.LEVELY || ''} | hráč ${acc * 100} % správně, ${n} her\n${''.padEnd(26)}${['s rozmyslem', 'hlavně mění', 'bez pravidla', 'jen hrdina', 'silný'].map(t => t.padStart(13)).join('')}${'kol'.padStart(7)}`);
    for (const foe of D.K.BOT_IDS) console.log(`${D.K.BOTS[foe].name.padEnd(17)} ${D.K.BOTS[foe].level.padEnd(8)}${styles.map(s => String(out[foe][s].win).padStart(13)).join('')}${String(out[foe].kombinujeplus.turns).padStart(7)}`);
    for (const level of ['easy', 'medium', 'hard']) { const ids = D.K.BOT_IDS.filter(id => D.K.BOTS[id].level === level); console.log(`průměr ${level.padEnd(8)}          ${styles.map(s => (ids.reduce((x, id) => x + out[id][s].win, 0) / ids.length).toFixed(1).padStart(13)).join('')}`); }
    console.log(`BOTI ${JSON.stringify({ name: process.env.NAME || '', rule: process.env.RULE || null, hp: D.HP, levely: process.env.LEVELY || null, n, acc, out })}`);
    D.stop();
})().catch(e => { console.error(e); process.exit(1); });
