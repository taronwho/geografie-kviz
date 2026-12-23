// Všechny cíle pravidla najednou: node scripts/duel-pokus/kolo2.js <her na číslo>, proměnné NAME, RULE (JSON), HP, EDIT (JSON), LABEL
// (semínka), KARET (her na sílu druhů), JADRA. Vypíše tabulku, splnění cílů a řádek VYSLEDEK s čísly v JSON.
'use strict';
const D = require('./dilna.js');
const n = Number(process.argv[2]) || 1000;
const label = process.env.LABEL || 'kolo2';
const cardGames = Number(process.env.KARET) || 12000;
const name = process.env.NAME || (process.env.RULE ? 'pravidlo' : 'dnes');
const t0 = Date.now();
// Dnešní pravidla: jen hrdina s nejlepším útočným balíčkem proti průměrnému s běžným (12 000 her)
const TODAY = { hp: 42.9, hup: 72.8 };
(async () => {
    const [ph, ps] = await Promise.all([D.cards('hrdina', cardGames, { label: `${label}|karty` }), D.cards('silny', cardGames, { label: `${label}|karty` })]);
    const decks = { utok: D.best(ph), kombi: D.best(ps) };
    const list = {
        hb: ['hrdina/bezne', 'silny/bezne'], pb: ['hrdinaplus/bezne', 'silny/bezne'],
        hu: ['hrdina/utok', 'silny/bezne'], pu: ['hrdinaplus/utok', 'silny/bezne'],
        hs: ['hrdina/utok', 'silny/utok'], ps: ['hrdinaplus/utok', 'silny/utok'],
        hk: ['hrdina/utok', 'silny/kombi'], pk: ['hrdinaplus/utok', 'silny/kombi'],
        su: ['silny/utok', 'silny/bezne'], sk: ['silny/kombi', 'silny/bezne'],
        hp: ['hrdina/bezne', 'kombinuje/bezne', 3 * n], hup: ['hrdina/utok', 'kombinuje/bezne', 3 * n], hpp: ['hrdina/bezne', 'kombinujeplus/bezne', 3 * n], hupp: ['hrdina/utok', 'kombinujeplus/bezne', 3 * n],
        ig: ['ignoruje/bezne', 'silny/bezne'], me: ['meni/bezne', 'silny/bezne'], ob: ['silny/obrana', 'silny/bezne'],
        ss: ['silny/bezne', 'silny/bezne', 2 * n], oo: ['silny/obrana', 'silny/obrana'], zz: ['silny/zed', 'silny/zed', n / 2], kk: ['kombinuje/bezne', 'kombinuje/bezne', 2 * n],
        v1: ['silny/bezne', 'silny/bezne', n, [0.85, 0.5]], v2: ['silny/bezne', 'silny/bezne', n, [0.85, 0.65]], v3: ['silny/bezne', 'silny/bezne', n, [0.65, 0.5]]
    };
    const r = Object.fromEntries(await Promise.all(Object.entries(list).map(async ([k, [a, b, games = n, acc]]) => [k, await D.duel(a, b, games, { decks, label, ...(acc ? { acc } : {}) })])));
    const w = (k) => String(r[k].win).padStart(5);
    const len = (k) => `medián ${r[k].med}, 10 % do ${r[k].p10}, 90 % do ${r[k].p90} kol, do 13 kol ${r[k].to13} %, únava rozhodla ${r[k].fat} %, prázdný balíček ${r[k].empty} %, začínající ${r[k].first}, bez útoku ${r[k].quiet} (mohl a neútočil ${r[k].idle}, do 4. kola ${r[k].early})`;
    console.log(`### ${name} | výdrž ${D.HP} | ${process.env.RULE || 'null'} | ${process.env.EDIT || ''} | ${n} her na číslo, semínka ${label}`);
    console.log(`útočný balíček: ${decks.utok.ids.join(' ')} + ${decks.utok.prio.slice(0, 6).join(' ')}\nkombinační balíček: ${decks.kombi.ids.join(' ')} + ${decks.kombi.prio.slice(0, 6).join(' ')}`);
    console.log(`výhry v %                  jen hrdina   hrdina+   silný\nběžný × silný běžný            ${w('hb')}     ${w('pb')}      50\nútočný × silný běžný           ${w('hu')}     ${w('pu')}   ${w('su')}\nútočný × silný útočný          ${w('hs')}     ${w('ps')}      50\nútočný × silný kombinační      ${w('hk')}     ${w('pk')}\nběžný × průměrný běžný         ${w('hp')}\nútočný × průměrný běžný        ${w('hup')}\nběžný × průměrný, který pravidlo zná   ${w('hpp')}, útočný ${w('hupp')}`);
    console.log(`silný kombinační × silný běžný ${w('sk')} | obranný ${w('ob')} | ignoruje hrdinu ${w('ig')} | jen mění ${w('me')}`);
    console.log(`dva silní, běžné: ${len('ss')}, na hrdinu ${r.ss.face} % voleb\n  slabší pole po 4. kole vyhraje ${r.ss.weak} %, vedení se otočí v ${r.ss.flip} %, v půlce slabší hrdina vyhraje ${r.ss.half} %\ndva průměrní, běžné: ${len('kk')}\ndva obranné: ${len('oo')}\ndvě zdi z Hlídek: ${len('zz')}\nvědomosti 85×50: ${w('v1')}, 85×65: ${w('v2')}, 65×50: ${w('v3')}`);
    const err = (p, games) => 196 * Math.sqrt(Math.max(p, 1) / 100 * (1 - Math.min(p, 99) / 100) / games);
    const goal = (text, value, max, games, min = false) => { const e = err(value, games); const gap = min ? value - max : max - value; console.log(`  ${gap >= e ? 'SPLNĚNO   ' : gap >= 0 ? 'NATĚSNO   ' : 'NESPLNĚNO '} ${text}: ${value} (cíl ${min ? 'aspoň' : 'nejvýš'} ${max}, chyba ±${e.toFixed(1)})`); return gap >= e ? 2 : gap >= 0 ? 1 : 0; };
    const g = [
        goal('jen hrdina, běžný × silný běžný', r.hb.win, 25, n), goal('hrdina+, běžný × silný běžný', r.pb.win, 25, n),
        goal('jen hrdina, útočný × silný běžný', r.hu.win, 35, n), goal('hrdina+, útočný × silný běžný', r.pu.win, 35, n),
        goal('jen hrdina, stejný útočný', r.hs.win, 25, n), goal('hrdina+, stejný útočný', r.ps.win, 25, n),
        goal('jen hrdina, běžný × průměrný bez pravidla', r.hp.win, 40, 3 * n), goal('jen hrdina, útočný × průměrný bez pravidla (dnes − 10)', r.hup.win, TODAY.hup - 10, 3 * n), goal('jen hrdina, běžný × průměrný, který pravidlo zná', r.hpp.win, 30, 3 * n),
        goal('dva silní, medián kol', r.ss.med, 10, 1e9), goal('dva silní, do 13 kol', r.ss.to13, 90, 2 * n, true), goal('dva silní, únava', r.ss.fat, 5, 2 * n), goal('dva silní, prázdný balíček', r.ss.empty, 15, 2 * n),
        goal('dva obranné, únava', r.oo.fat, 10, n), goal('slabší pole vyhraje', r.ss.weak, 25, n, true), goal('začínající aspoň', r.ss.first, 48, 2 * n, true), goal('začínající nejvýš', r.ss.first, 52, 2 * n), goal('ignoruje hrdinu', r.ig.win, 55, n), goal('vědomosti 85×50', r.v1.win, 60, n, true)
    ];
    console.log(`VYSLEDEK ${JSON.stringify({ name, rule: process.env.RULE || null, hp: D.HP, edit: process.env.EDIT || null, n, label, splneno: g.filter(x => x === 2).length, natesno: g.filter(x => x === 1).length, nesplneno: g.filter(x => !x).length, cisla: r, decks })}`);
    console.error(`hotovo za ${Math.round((Date.now() - t0) / 1000)} s na ${D.CORES} vláknech`);
    D.stop();
})().catch(e => { console.error(e); process.exit(1); });
