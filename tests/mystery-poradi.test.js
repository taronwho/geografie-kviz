// Pořadí dne v Tajemné otázce (mystery-poradi.js, docs/sovicka/153-poradi-tajemne.md): místo ve výsledku, okno Všichni / Přátelé,
// pravidlo pořadí, načtení až s oknem a zapojení do Přehledu dne. Server hlídá tests/sql-mystery.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../mystery-poradi.js');
const M = require('../mystery.js');
const Den = require('../prehled-dne-ui.js');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

const stats = (extra = {}) => ({ hidden: false, players: 12, solved: 5, solved_pct: 42, fastest: '0:12', avg_clues: 4, ranked: true, rank: 3, ...extra });
const friends = { friends: 2, rank: 2, rows: [{ id: 'b', rank: 1, display_name: 'Bára', solved: true, points: 10, clues: 1, solved_at: '0:12' }, { id: 'a', rank: 2, display_name: 'Ája <b>', solved: true, points: 7, clues: 4, solved_at: '11:40', me: true },
    { id: 'c', rank: 3, display_name: 'Cyril', solved: false, points: 0, clues: 3, solved_at: null }] };
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const h = { avatarHtml: () => '<i></i>', meRow: { display_name: 'Ája', avatar: '🦉' } };

test('místo ve výsledku: jen kdo uhodl a server pořadí umí', () => {
    assert.equal(P.placeText(stats()), '3. místo z 12 hráčů');
    assert.equal(P.placeText(stats({ rank: 1, players: 2 })), '1. místo z 2 hráčů');
    assert.equal(P.placeText(stats({ rank: 1, players: 1, solved: 1 })), 'Zatím jediný výsledek');
    assert.equal(P.placeText(stats({ rank: 1, players: 1, solved: 1 }), { past: true }), 'Jediný výsledek dne');
    assert.equal(P.placeText(stats({ rank: 0 })), '', 'neuhodnuto: bez místa');
    assert.equal(P.placeText(stats({ ranked: false })), '', 'starší databáze');
    assert.deepEqual([P.available(stats()), P.available(stats({ rank: 0 })), P.available(stats({ ranked: false })), P.available({ hidden: true }), P.available(stats({ players: 0 })), P.available(null), P.available(false)], [true, true, false, false, false, false, false]);
});

test('oddíl Jak si vedli ostatní: místo, přátelé a tlačítko; bez schématu 122 dřívější seznam přátel', () => {
    const helpers = { ...h, rankBand: (view) => (P.available(view.stats) ? P.bandHtml(view) : '') };
    const html = M.statsHtml({ stats: stats(), friends }, helpers);
    assert.equal(text(html), 'Jak si vedli ostatní 3. místo z 12 hráčů Mezi přáteli 2. z 3 Uhodlo 42 % hráčů, nejrychlejší v 0:12, průměrně s 4 nápovědami Pořadí');
    assert.match(html, /data-medaile="3"/);
    assert.match(html, /data-action="mystery-rank-open"/);
    assert.doesNotMatch(html, /data-mystery-friends/, 'seznam přátel je v okně');
    // Kdo neuhodl: jen kolik hráčů uhodlo a tlačítko, žádné místo ani mezi přáteli
    const lost = text(M.statsHtml({ stats: stats({ rank: 0 }), friends }, helpers));
    assert.equal(lost, 'Jak si vedli ostatní Uhodlo 42 % hráčů, nejrychlejší v 0:12, průměrně s 4 nápovědami Pořadí');
    const old = M.statsHtml({ stats: stats({ ranked: false, rank: 0 }), friends }, helpers);
    assert.match(old, /data-mystery-friends/);
    assert.doesNotMatch(old, /mystery-rank-open/);
    for (const part of [html, old]) assert.doesNotMatch(part, /style=/, 'CSP');
});

test('okno: záložky, medaile, můj řádek i mimo nejlepší, neuhodnuté bez místa, prázdné a nenačtené stavy', () => {
    const board = { players: 12, solved: 5, top: friends.rows.slice(0, 2), me: { rank: 2, solved: true, points: 7, clues: 4, solved_at: '11:40' } };
    const all = P.dialogHtml({ board, friends }, h);
    assert.equal(text(all), `Tajemná otázka · uhodlo 5 z 12 hráčů Všichni Přátelé Bára 10 bodů 1. nápověda, v 0:12 Ája &lt;b&gt; (ty) 7 bodů 4. nápověda, v 11:40 ${P.RULE}`);
    assert.equal((all.match(/data-medaile=/g) || []).length, 2);
    const far = P.dialogHtml({ board: { ...board, top: board.top.slice(0, 1), me: { ...board.me, rank: 11 } } }, h);
    assert.match(text(far), /⋯ 11\. Ája \(ty\) 7 bodů 4\. nápověda, v 11:40/);
    const mates = text(P.dialogHtml({ tab: 'friends', board, friends }, h));
    assert.match(mates, /– Cyril neuhodnuto/);
    assert.match(P.dialogHtml({ tab: 'friends', board, friends }, h), /data-mystery-tab="friends" aria-selected="true"/);
    for (const [state, wanted] of [[{ board: null }, /Načítám pořadí/], [{ board: false }, /Pořadí se teď nepodařilo načíst/], [{ board: { hidden: true } }, /nepodařilo načíst/], [{ board: { ...board, solved: 0, top: [], me: null } }, /Zatím nikdo neuhodl/],
        [{ board: { ...board, solved: 0, top: [], me: null }, past: true }, /Ten den nikdo neuhodl/], [{ tab: 'friends', friends: null }, /Načítám přátele/], [{ tab: 'friends', friends: false }, /Přátele se teď nepodařilo načíst/],
        [{ tab: 'friends', friends: { friends: 0, rows: [] } }, /Zatím nemáš přátele/], [{ tab: 'friends', friends: { friends: 2, rows: [friends.rows[1]] } }, /Z přátel dnes ještě nikdo nehrál/]]) assert.match(text(P.dialogHtml(state, h)), wanted);
    assert.doesNotMatch(all, /style=/, 'CSP');
});

test('napojení: pořadí se načte až s oknem, nepovedené obnovení nechá dřívější, záložka se přepne bez dotazu', async () => {
    const shown = [];
    const overlay = { dataset: { title: P.TITLE }, querySelector: () => ({}) };
    global.document = { getElementById: () => overlay };
    try {
        const calls = [];
        let answer = async () => ({ players: 2, solved: 1, top: [friends.rows[0]], me: null });
        let view = { day: '2026-12-28', stats: stats(), friends };
        const ctl = P.createController({ social: { mysteryBoard: (...args) => { calls.push(args); return answer(); } }, getView: () => view, showDialog: (title, body, options) => shown.push({ title, body, options }), renderIcons() {}, avatarHtml: h.avatarHtml, meRow: () => h.meRow });
        await ctl.actions['mystery-rank-open']();
        assert.deepEqual(calls, [['2026-12-28', 10]]);
        assert.deepEqual(shown.map(item => item.title), [P.TITLE, P.TITLE]);
        assert.match(shown[0].body, /Načítám pořadí/);
        assert.match(shown[1].body, /Bára/);
        // Přepnutí na Přátele: jen překreslení
        shown[1].options.onClick({ target: { closest: () => ({ dataset: { mysteryTab: 'friends' } }) } });
        assert.match(shown[2].body, /data-mystery-tab="friends" aria-selected="true"/);
        // Znovu otevřené okno do 20 s nic nenačítá a začíná záložkou Všichni
        await ctl.actions['mystery-rank-open']();
        assert.equal(calls.length, 1);
        assert.match(shown[3].body, /data-mystery-tab="all" aria-selected="true"/);
        // Obnovení po čase, které spadne: dřívější pořadí zůstane
        view.boardAt = 0;
        answer = async () => { throw new Error('bez spojení'); };
        await ctl.actions['mystery-rank-open']();
        assert.equal(calls.length, 2);
        assert.match(shown[shown.length - 1].body, /Bára/);
        // Bez dřívějšího pořadí: hláška, a po dalším otevření se zkusí znovu
        view = { day: '2026-12-27', past: true, stats: stats(), friends };
        await ctl.actions['mystery-rank-open']();
        assert.match(shown[shown.length - 1].body, /nepodařilo načíst/);
        await ctl.actions['mystery-rank-open']();
        assert.equal(calls.length, 4);
        view = null;
        await ctl.actions['mystery-rank-open']();
        assert.equal(calls.length, 4);
    } finally { delete global.document; }
});

test('Přehled dne: kdo uhodl, má místo, jinak kolik hráčů uhodlo; server a texty pravidel', () => {
    assert.deepEqual(Den.boardOf.mystery(stats()), { rank: 3, total: 12 });
    assert.deepEqual(Den.boardOf.mystery(stats({ rank: 0 })), { got: 5, total: 12, word: 'uhodlo' });
    const sql = read('supabase/schema.sql');
    assert.match(sql, /create or replace function public\.mystery_board\(for_day date default null, top_n integer default 50\)/);
    assert.match(sql, /grant execute on function[^;]*public\.mystery_board\(date, integer\) to authenticated;/);
    assert.match(M.screenHtml({ day: '2026-12-28', shown: 1, clues: [], entry: M.newEntry({}), canGuess: true, pointsNow: 10 }, { ...h, xpLine: () => '' }), /V pořadí dne je výš ten, kdo má víc bodů, při shodě ten, kdo uhodl dřív\./);
    assert.match(read('soukromi.html'), /Tajemná otázka[^<]*\)[\s\S]{0,300}vidí v pořadí dne ostatní přihlášení hráči/, 'zásady soukromí: výsledek vidí ostatní');
});
