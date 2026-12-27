// Přehled dne (prehled-dne.js, prehled-dne-ui.js, share-card-den.js): řádky her, stupně vítězů, texty a rozvržení obrázku 9 : 16.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../prehled-dne.js');
const Ui = require('../prehled-dne-ui.js');
const Den = require('../share-card-den.js');
const DailyQuiz = require('../daily-quiz.js');

const NBSP = '\u00a0';
const all = {
    quiz: { correct: 8, score: 29, bits: [true, false] }, vikend: { correct: 1, score: 1, bits: [] }, mystery: { solved: true, clues: 3 }, boss: { defeated: false, percent: 35 }, midnight: { best: 9, of: 12 },
    daily: { bits: Array.from({ length: 16 }, (_, i) => i % 4 !== 3) }, chain: { links: 5, score: 15 }, sorting: { attempts: 2 }, vahy: { title: 'Trefa!', dev: 0.004 }, puzzle: { moves: 18, par: 16 },
    'hadej-co': { won: true, points: 9, limit: 28 }, 'hadej-kde': { won: true, points: 1 }
};

test('řádky: výsledek každé hry jednoznačnou větou, v pořadí záložky Dnes', () => {
    const rows = P.rows({ results: all });
    assert.deepEqual(rows.map(row => row.id), P.ORDER);
    assert.deepEqual(Object.fromEntries(rows.map(row => [row.id, row.text])), {
        quiz: '8 z 10 správně, 29 bodů', vikend: '1 z 10 správně, 1 bod', mystery: 'uhodnuto s 3. nápovědou', boss: `bossovi zbývá 35${NBSP}% životů`, midnight: 'nejlepší hra 9 z 12',
        daily: '12 z 16 správně', chain: '5 ze 7 článků, 15 bodů', sorting: 'seřazeno na 2 pokusy', vahy: `Trefa, odchylka 0,40${NBSP}%`, puzzle: '18 tahů, stačilo by 16',
        'hadej-co': 'uhodnuto za 9 bodů', 'hadej-kde': 'nalezeno napoprvé'
    });
    const other = P.rows({ results: { mystery: { solved: false, clues: 8 }, boss: { defeated: true }, sorting: { attempts: 1 }, puzzle: { moves: 15, par: 16 }, 'hadej-co': { won: false, points: 31 }, 'hadej-kde': { won: false, points: 6 } } });
    assert.deepEqual(other.map(row => row.text), ['neuhodnuto', 'poraženo', 'seřazeno napoprvé', '15 tahů, bez chyby', 'neuhodnuto', 'nenalezeno']);
    for (const row of [...rows, ...other]) assert.ok(!/undefined|NaN|\.\.\.|…/.test(JSON.stringify(row)), row.id);
    // Hra bez výsledku se vynechá
    assert.deepEqual(P.rows({ results: { sorting: { attempts: 0 }, puzzle: { moves: 0 } } }), []);
});

test('řetěz: články podle pokusu, bez pokusu v zařízení tolik zlatých, kolik jich hráč má', () => {
    const cells = (chain) => P.rows({ results: { chain } })[0].vis.cells;
    assert.deepEqual(cells({ links: 2, score: 3 }), ['done', 'done', 'todo', 'todo', 'todo', 'todo', 'todo']);
    const states = ['done', 'rescued', 'done', 'broken', 'todo', 'todo', 'todo'];
    assert.deepEqual(cells({ links: 3, score: 4, states }), states);
    assert.deepEqual(cells({ links: 1, score: 1, states: ['done', 'cizi', 'todo', 'todo', 'todo', 'todo', 'todo'] })[1], 'todo');
});

test('srovnání: místo z kolika, podíl hráčů, jediný výsledek; medaile nikdy za poslední místo', () => {
    const cmp = (board) => P.rows({ results: { quiz: all.quiz }, boards: { quiz: board } })[0];
    assert.equal(cmp({ rank: 2, total: 9 }).cmpText, '2. místo z 9');
    assert.equal(cmp({ rank: 2, total: 9 }).medal, 2);
    assert.equal(cmp({ rank: 2, total: 2 }).medal, 0, 'druhé místo ze dvou není na stupních');
    assert.equal(cmp({ rank: 4, total: 9 }).medal, 0);
    assert.equal(cmp({ rank: 1, total: 1 }).cmpText, 'zatím jediný výsledek');
    assert.equal(cmp({ got: 5, total: 7, word: 'uhodlo' }).cmpText, 'uhodlo 5 z 7 hráčů');
    assert.equal(cmp({ got: 5, total: 7, word: 'uhodlo' }).medal, 0);
    assert.equal(cmp(null).cmp, null);
    assert.equal(P.place(P.compare({ rank: 1, total: 5 })), 1);
    assert.equal(P.place(P.compare({ rank: 5, total: 5 })), 0);
});

test('nadpis a souhrn: Zlatý den, stupně vítězů, nejlepší místo, jen dohráno', () => {
    const view = (boards) => P.overview({ day: '2026-12-27', results: all, boards });
    const gold = view({ quiz: { rank: 1, total: 5 }, chain: { rank: 1, total: 5 }, vahy: { rank: 1, total: 5 }, sorting: { rank: 3, total: 9 } });
    assert.equal(gold.headline, 'Zlatý den');
    assert.deepEqual(gold.medals, [3, 0, 1]);
    assert.equal(gold.summary, '12 her, 4× mezi prvními třemi');
    assert.equal(gold.date, 'neděle 27. prosince 2026');
    assert.equal(view({ quiz: { rank: 2, total: 5 } }).headline, 'Den na stupních vítězů');
    assert.equal(view({ quiz: { rank: 2, total: 5 } }).summary, '12 her, jednou mezi prvními třemi');
    const calm = view({ quiz: { rank: 6, total: 9 }, chain: { rank: 4, total: 9 } });
    assert.deepEqual([calm.headline, calm.summary, calm.best.id], ['Všechno dohráno', '12 her, nejlépe 4. místo z 9', 'chain']);
    const alone = view({});
    assert.deepEqual([alone.headline, alone.summary, alone.compared], ['Všechno dohráno', '12 her za jeden den', false]);
    assert.equal(P.shareText(alone, { url: 'https://geo.test/' }), 'Mudrlant · neděle 27. prosince 2026\nVšechno dohráno: 12 her za jeden den\nhttps://geo.test/');
});

test('výsledky z pohledů her a odpovědí serveru', () => {
    const own = Ui.resultsOf({
        quiz: { status: 'done', summary: { correct: 9, score: 33, answered: 10, bitmap: 0b1111111101 } }, vikend: { status: 'progress', summary: { correct: 1 } },
        mystery: { status: 'failed', entry: { clues: 8 } }, boss: { used: 0, defeated: false, percent: 100 }, midnight: { best: 0, of: 12 }, daily: [{ correct: true }, null, { correct: false }],
        chain: { status: 'done', summary: { links: 7, score: 28 }, states: null }, sorting: { attempts: 1 }, hadejKde: { won: true, points: 4 }
    }, DailyQuiz.bitsOf);
    assert.deepEqual(Object.keys(own).sort(), ['chain', 'daily', 'hadej-kde', 'mystery', 'quiz', 'sorting']);
    assert.deepEqual(own.quiz.bits, [true, false, true, true, true, true, true, true, true, true]);
    assert.deepEqual(own.daily.bits, [true, null, false]);
    assert.deepEqual(own.mystery, { solved: false, clues: 8 });
    assert.deepEqual(Ui.resultsOf({ daily: [null, null] }), {});
    assert.deepEqual(Ui.boardOf.quiz({ total: 9, me: { rank: 2 } }), { rank: 2, total: 9 });
    assert.equal(Ui.boardOf.quiz({ total: 9, me: null }), null);
    assert.equal(Ui.boardOf.mystery({ hidden: true }), null);
    assert.deepEqual(Ui.boardOf.mystery({ hidden: false, players: 7, solved: 5 }), { got: 5, total: 7, word: 'uhodlo' });
    assert.deepEqual(Ui.boardOf.boss({ players: 8, defeated: 2 }), { got: 2, total: 8, word: 'porazilo' });
    assert.deepEqual(Ui.boardOf.mini({ players: 11, me: { rank: 3 } }), { rank: 3, total: 11 });
    assert.equal(Ui.boardOf.mini(null), null);
});

test('obrázek 9 : 16: jeden až dvanáct řádků se vejde mezi stupně vítězů a patu bez překryvu', () => {
    assert.deepEqual([Den.W, Den.H], [1080, 1920]);
    for (let n = 1; n <= 12; n++) for (const medals of [true, false]) {
        const box = Den.layout(n, medals);
        assert.equal(box.rows.length, n);
        assert.ok(box.rows[0] >= box.top && box.rows[n - 1] + box.h <= box.bottom, `${n} řádků se vejde`);
        for (let i = 1; i < n; i++) assert.ok(box.rows[i] >= box.rows[i - 1] + box.h, `${n}: řádky se nepřekrývají`);
    }
});

test('Váhy: lišta čím blíž rovnováze, tím plnější, a na obrázku má každá hra jen kresbu, kterou obrázek umí', () => {
    const part = (dev) => P.overview({ day: '2026-12-27', results: { vahy: { title: 'Blízko', dev } }, boards: {}, arts: {} }).rows[0].vis.part;
    const parts = [0, 0.004, 0.02, 0.049, 0.05, 0.15, 0.6, 3].map(part);
    assert.equal(parts[0], 1);
    for (let i = 1; i < parts.length; i++) assert.ok(parts[i] < parts[i - 1] && parts[i] > 0, `${i}: ${parts[i]}`);
    const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '../share-card-den.js'), 'utf8');
    const kinds = new Set([...source.matchAll(/vis\.kind === '(\w+)'/g)].map(match => match[1]));
    for (const row of P.overview({ day: '2026-12-27', results: all, boards: {}, arts: {} }).rows) if (row.vis) assert.ok(kinds.has(row.vis.kind), `${row.id}: ${row.vis.kind}`);
});
