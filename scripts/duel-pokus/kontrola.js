// Nezávislá kontrola pravidla: node scripts/duel-pokus/kontrola.js <her na číslo>, proměnné NAME, RULE, HP, EDIT jako kolo2.js.
// Proti útoku jen na hrdinu hraje hráč zkouseni.js a průměrný hráč. Útočný balíček se vybírá jednoduchým vzorcem, ne měřením sil.
'use strict';
const D = require('./dilna.js');
const { K } = D;
const n = Number(process.argv[2]) || 400, label = process.env.LABEL || 'kontrola', name = process.env.NAME || 'dnes', t0 = Date.now();
const kw = { rychly: 1.2, prelet: 0.8, dvojity: 1, skryty: 0.5 };
const worth = (id) => { const s = K.SPECIES[id]; return (2 * s.a + 0.3 * s.h) / (s.c + 1) + (s.kw || []).reduce((x, k) => x + (kw[k] || 0), 0) - (s.c > 4 ? 0.8 : 0); };
const eff = (id) => { const e = K.OTHERS[id].eff || {}; return (e.temp ? 3 : 0) + (e.rush ? 3 : 0) + (e.buff ? 2 : 0) + (e.dmg ? 1 : 0) + (e.draw ? 1 : 0); };
const vzorec = { ids: K.SPECIES_IDS.filter(D.BV).sort((x, y) => worth(y) - worth(x)).slice(0, 12), prio: Object.keys(K.OTHERS).sort((x, y) => eff(y) - eff(x)) };
(async () => {
    const list = {
        hb: ['hrdina/bezne', 'zkousi/bezne'], hu: ['hrdina/vzorec', 'zkousi/bezne'], hs: ['hrdina/vzorec', 'zkousi/vzorec'],
        su: ['zkousi/vzorec', 'zkousi/bezne'], ss: ['zkousi/bezne', 'zkousi/bezne'], zk: ['zkousi/bezne', 'silny/bezne'],
        pb: ['hrdina/bezne', 'kombinuje/bezne', 10 * n], pu: ['hrdina/vzorec', 'kombinuje/bezne', 10 * n], mb: ['hrdina/bezne', 'meni/bezne', 10 * n]
    };
    const r = Object.fromEntries(await Promise.all(Object.entries(list).map(async ([k, [a, b, games = n]]) => [k, await D.duel(a, b, games, { decks: { vzorec }, label, chunk: 10 })])));
    const e = (k) => (196 * Math.sqrt(r[k].win / 100 * (1 - r[k].win / 100) / r[k].n)).toFixed(1);
    console.log(`### kontrola: ${name} | výdrž ${D.HP} | ${process.env.RULE || 'null'} | ${n} her`);
    const row = (t, k) => console.log(`${t.padEnd(56)} ${String(r[k].win).padStart(5)} ± ${e(k)}`);
    row('jen hrdina, běžný × zkoušející běžný', 'hb'); row('jen hrdina, útočný × zkoušející běžný', 'hu'); row('jen hrdina × zkoušející, stejný útočný', 'hs');
    row('zkoušející s útočným × zkoušející běžný', 'su'); row('zkoušející × silný, běžné', 'zk');
    row('jen hrdina, běžný × průměrný běžný', 'pb'); row('jen hrdina, útočný × průměrný běžný', 'pu'); row('jen hrdina, běžný × jen mění běžný', 'mb');
    console.log(`dva zkoušející: medián ${r.ss.med}, 90 % do ${r.ss.p90}, únava ${r.ss.fat} %, prázdný balíček ${r.ss.empty} %, začínající ${r.ss.first} %, na hrdinu ${r.ss.face} % voleb`);
    console.log(`KONTROLA ${JSON.stringify({ name, rule: process.env.RULE || null, hp: D.HP, edit: process.env.EDIT || null, n, ...Object.fromEntries(Object.entries(r).map(([k, x]) => [k, x.win])), med: r.ss.med, p90: r.ss.p90, fat: r.ss.fat, empty: r.ss.empty, first: r.ss.first, face: r.ss.face })}`);
    console.error(`hotovo za ${Math.round((Date.now() - t0) / 1000)} s na ${D.CORES} vláknech`);
    D.stop();
})().catch(x => { console.error(x); process.exit(1); });
