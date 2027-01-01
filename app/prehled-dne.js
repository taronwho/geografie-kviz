// Přehled dne (přání uživatele 27. 12. 2026, docs/sovicka/145-prehled-dne.md): po dohrání všech her dne jedno okno a obrázek 9 : 16,
// jak kterou hru hráč zahrál a jak si vedl proti ostatním. Čistá logika bez prohlížeče (tests/prehled-dne.test.js): z výsledků her
// (vlastní výsledek z telefonu, pořadí ze serveru) složí řádky, stupně vítězů a texty. Okno je v prehled-dne-ui.js, obrázek
// kreslí share-card-den.js. Odpovědi, jména ani výsledky jiných hráčů se sem nedostanou: jen moje místo a počet hráčů.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPrehledDne = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const count = (value, max = 1e7) => { const n = Math.floor(Number(value)); return Number.isFinite(n) && n > 0 ? Math.min(max, n) : 0; };
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const NBSP = '\u00a0';
    const percent = (part) => { const pct = Math.max(0, Number(part) || 0) * 100; return `${pct.toFixed(pct < 1 ? 2 : 1).replace('.', ',')}${NBSP}%`; };

    // Pořadí řádků (stejné v okně i na obrázku): nejdřív Hlavní hry, pak Další hry jako na záložce Dnes
    const ORDER = ['quiz', 'vikend', 'mystery', 'boss', 'midnight', 'daily', 'chain', 'sorting', 'vahy', 'puzzle', 'hadej-co', 'hadej-kde'];
    const TITLES = {
        quiz: 'Kvíz dne', vikend: 'Víkendový kvíz', mystery: 'Tajemná otázka', boss: 'Boss týdne', midnight: 'Půlnoční výzva', daily: 'Dnešní otázky',
        chain: 'Řetězovka', sorting: 'Řazení dne', vahy: 'Váhy dne', puzzle: 'Skládačka dne', 'hadej-co': 'Hádej, co jsem', 'hadej-kde': 'Hádej, kde jsem'
    };
    const CLUES = 8;
    const TRIES = 8; // víc pokusů (tipů) se kreslí jako 8 teček, číslo je v textu

    const bits = (list) => (Array.isArray(list) ? list.slice(0, 20).map(bit => (bit === true ? 'ok' : bit === false ? 'ko' : 'no')) : []);
    const tries = (n, won) => { const shown = Math.min(TRIES, Math.max(1, count(n))); return Array.from({ length: shown }, (_, i) => (i === shown - 1 && won ? 'ok' : 'ko')); };
    // Váhy: lišta čím plnější, tím blíž rovnováze. Zlomy jsou hranice hodnocení z vahy.js (Skoro trefa 2 %, Blízko 5 %, Slušný odhad 15 %)
    const CLOSE = [[0, 1], [0.02, 0.85], [0.05, 0.65], [0.15, 0.35], [1, 0.08]];
    const closeness = (dev) => { const d = Math.min(1, Math.max(0, Number(dev) || 0)); const i = CLOSE.findIndex(([edge]) => d <= edge); if (i <= 0) return 1;
        const [[a, pa], [b, pb]] = [CLOSE[i - 1], CLOSE[i]]; return pa + (pb - pa) * (d - a) / (b - a); };
    // Články řetězu jako v Řetězovce (chain-ui.js stripStates): done zlatý, rescued stříbrný ze Záchrany, broken prasklý, todo nehraný.
    // Bez stavů (výsledek jen ze serveru) tolik zlatých, kolik článků hráč má
    const LINK_STATES = new Set(['done', 'rescued', 'broken', 'todo']);
    const chainCells = (states, links) => (Array.isArray(states) && states.length === 7 ? states.map(state => (LINK_STATES.has(state) ? state : 'todo')) : Array.from({ length: 7 }, (_, i) => (i < links ? 'done' : 'todo')));
    // Vlastní výsledek hry → { result (hlavní text), sub (menší text pod ním), vis (kresba) }; null = hra bez výsledku se vynechá.
    // vis: { kind: 'cells', cells: ['ok' | 'ko' | 'no'] } čtverečky, { kind: 'links', … } články řetězu, { kind: 'clues', n, at } nápovědy,
    // { kind: 'bar', part, tone } lišta (podíl 0–1; tone 'good' čím plnější, tím lépe, 'boss' životy bosse, 'won' poražený boss)
    // text = výsledek celou větou pro okno (na obrázku je result a sub pod sebou)
    const OWN = {
        quiz: (r) => ({ result: `${count(r.correct, 10)} z 10`, sub: plural(count(r.score, 40), 'bod', 'body', 'bodů'), text: `${count(r.correct, 10)} z 10 správně, ${plural(count(r.score, 40), 'bod', 'body', 'bodů')}`,
            vis: { kind: 'cells', cells: bits(r.bits) } }),
        vikend: (r) => OWN.quiz(r),
        daily: (r) => { const list = Array.isArray(r.bits) ? r.bits : []; const ok = list.filter(Boolean).length; return list.length ? { result: `${ok} z ${list.length}`, sub: 'správně', text: `${ok} z ${list.length} správně`, vis: { kind: 'cells', cells: bits(list) } } : null; },
        chain: (r) => { const links = count(r.links, 7); const points = plural(count(r.score, 28), 'bod', 'body', 'bodů');
            return { result: `${links} ze 7`, sub: points, text: `${links} ze 7 článků, ${points}`, vis: { kind: 'links', cells: chainCells(r.states, links) } }; },
        sorting: (r) => { const n = count(r.attempts); const how = n === 1 ? 'napoprvé' : `na ${plural(n, 'pokus', 'pokusy', 'pokusů')}`; return n ? { result: 'seřazeno', sub: how, text: `seřazeno ${how}`, vis: { kind: 'cells', cells: tries(n, true) } } : null; },
        vahy: (r) => { const title = String(r.title || '').replace(/!$/, ''); return { result: title, sub: `odchylka ${percent(r.dev)}`, text: `${title}, odchylka ${percent(r.dev)}`, vis: { kind: 'bar', part: closeness(r.dev), tone: 'good' } }; },
        puzzle: (r) => { const moves = count(r.moves); const par = count(r.par); const how = par && moves <= par ? 'bez chyby' : par ? `stačilo by ${par}` : 'složeno';
            return moves ? { result: plural(moves, 'tah', 'tahy', 'tahů'), sub: how, text: `${plural(moves, 'tah', 'tahy', 'tahů')}, ${how}`, vis: { kind: 'bar', part: par ? Math.min(1, par / moves) : 1, tone: 'good' } } : null; },
        'hadej-co': (r) => (r.won ? { result: 'uhodnuto', sub: `za ${plural(count(r.points), 'bod', 'body', 'bodů')}`, text: `uhodnuto za ${plural(count(r.points), 'bod', 'body', 'bodů')}`,
            vis: { kind: 'bar', part: Math.max(0.08, 1 - count(r.points) / Math.max(1, count(r.limit) || 28)), tone: 'good' } }
            : { result: 'neuhodnuto', sub: '', text: 'neuhodnuto', vis: { kind: 'bar', part: 0, tone: 'good' } }),
        'hadej-kde': (r) => { const n = Math.max(1, count(r.points)); const how = n === 1 ? 'napoprvé' : `na ${plural(n, 'tip', 'tipy', 'tipů')}`;
            return r.won ? { result: 'nalezeno', sub: how, text: `nalezeno ${how}`, vis: { kind: 'cells', cells: tries(n, true) } } : { result: 'nenalezeno', sub: '', text: 'nenalezeno', vis: { kind: 'cells', cells: tries(r.points, false) } }; },
        mystery: (r) => { const at = Math.max(1, Math.min(CLUES, count(r.clues) || CLUES)); const word = r.solved ? 'uhodnuto' : 'neuhodnuto'; const sub = r.solved ? `s ${at}. nápovědou` : '';
            return { result: word, sub, text: sub ? `${word} ${sub}` : word, vis: { kind: 'clues', n: CLUES, at, won: Boolean(r.solved) } }; },
        boss: (r) => (r.defeated ? { result: 'poraženo', sub: 'tento týden', text: 'poraženo', vis: { kind: 'bar', part: 1, tone: 'won' } }
            : { result: `zbývá ${count(r.percent, 100)}${NBSP}%`, sub: 'životů bosse', text: `bossovi zbývá ${count(r.percent, 100)}${NBSP}% životů`, vis: { kind: 'bar', part: count(r.percent, 100) / 100, tone: 'boss' } }),
        midnight: (r) => (count(r.best) ? { result: `${count(r.best)} z ${count(r.of) || 12}`, sub: 'nejlepší hra', text: `nejlepší hra ${count(r.best)} z ${count(r.of) || 12}`, vis: null } : null)
    };
    // Srovnání: { rank, total } = moje místo ze všech, { got, total, word } = kolik hráčů to zvládlo. Jediný výsledek dne se nesrovnává
    // (solo). null = hra pořadí nemá, nebo ho teď neznáme (nepřihlášený hráč, bez internetu)
    const compare = (cmp) => {
        if (!cmp || typeof cmp !== 'object') return null;
        const total = count(cmp.total);
        const rank = count(cmp.rank);
        if (rank) return total <= 1 ? { kind: 'solo', total: 1 } : { kind: 'rank', rank: Math.min(rank, total), total };
        if (!total || !cmp.word) return null;
        return { kind: 'share', got: Math.min(total, count(cmp.got)), total, word: String(cmp.word) };
    };
    // Kde v poli hráčů stojím: 1 = první, 0 = poslední (kreslí se jako jezdec na liště)
    const place = (cmp) => (cmp && cmp.kind === 'rank' ? (cmp.total - cmp.rank) / Math.max(1, cmp.total - 1) : cmp && cmp.kind === 'share' ? cmp.got / cmp.total : null);
    const compareText = (cmp) => (!cmp ? '' : cmp.kind === 'rank' ? `${cmp.rank}. místo z ${cmp.total}` : cmp.kind === 'solo' ? 'zatím jediný výsledek' : `${cmp.word} ${cmp.got} z ${cmp.total} hráčů`);

    // Medaile je za první tři místa, ale nikdy za poslední (druhé místo ze dvou není úspěch)
    const medalOf = (cmp) => (cmp && cmp.kind === 'rank' && cmp.rank <= 3 && cmp.rank < cmp.total ? cmp.rank : 0);
    // results = { <id hry>: vlastní výsledek }, boards = { <id hry>: srovnání }, arts = { <id hry>: obrázek }
    const rows = ({ results = {}, boards = {}, arts = {} } = {}) => ORDER.map(id => {
        const own = results[id] && OWN[id] ? OWN[id](results[id]) : null;
        if (!own || !own.result) return null;
        const cmp = compare(boards[id]);
        return { id, title: TITLES[id], art: arts[id] || '', ...own, cmp, medal: medalOf(cmp), place: place(cmp), cmpText: compareText(cmp) };
    }).filter(Boolean);
    const medals = (list) => [1, 2, 3].map(rank => list.filter(row => row.medal === rank).length);
    // Nejlepší umístění: nejnižší místo, při shodě víc hráčů
    const best = (list) => list.filter(row => row.cmp && row.cmp.kind === 'rank').sort((a, b) => a.cmp.rank - b.cmp.rank || b.cmp.total - a.cmp.total)[0] || null;
    const headline = (list) => {
        const [gold, silver, bronze] = medals(list);
        if (gold >= 3) return 'Zlatý den';
        if (gold + silver + bronze > 0) return 'Den na stupních vítězů';
        return 'Všechno dohráno';
    };
    // Věta pod nadpisem: medaile, nebo nejlepší umístění; bez srovnání jen počet her
    const summary = (list) => {
        const all = medals(list);
        const total = all.reduce((sum, n) => sum + n, 0);
        const top = best(list);
        const games = plural(list.length, 'hra', 'hry', 'her');
        if (total) return `${games}, ${total === 1 ? 'jednou' : `${total}×`} mezi prvními třemi`;
        if (top) return `${games}, nejlépe ${top.cmp.rank}. místo z ${top.cmp.total}`;
        return `${games} za jeden den`;
    };
    const MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
    const WEEK = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
    const dayText = (day) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
        return m ? `${WEEK[new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay()]} ${Number(m[3])}. ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
    };
    const overview = (input) => {
        const list = rows(input);
        return { day: input.day || '', date: dayText(input.day), rows: list, medals: medals(list), best: best(list), headline: headline(list), summary: summary(list), compared: list.some(row => row.cmp) };
    };
    // Text ke sdílenému obrázku (bez odpovědí)
    const shareText = (view, { appName = 'Mudrlant', url = '' } = {}) => [`${appName} · ${view.date}`, `${view.headline}: ${view.summary}`, ...(url ? [url] : [])].join('\n');

    return { ORDER, TITLES, rows, medalOf, medals, best, headline, summary, compare, place, compareText, dayText, overview, shareText, percent };
});
