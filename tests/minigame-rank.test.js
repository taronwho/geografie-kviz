// Pořadí dne v minihrách dne (minigame-rank.js): co se pošle na server, shrnutí, pruh ve výsledku, okno pořadí a napojení (odeslání jednou,
// starší databáze bez bloku 53, nepřihlášený hráč).
const test = require('node:test');
const assert = require('node:assert/strict');
const MR = require('../minigame-rank.js');

const board = (extra = {}) => ({ day: '2026-11-27', players: 12, other: 0, first: 5, first_pct: 42, best: 1, me: { value: 2, rank: 3, variant: 'rozloha' },
    top: [{ rank: 1, id: 'b', display_name: 'Bára', value: 1, me: false }, { rank: 3, id: 'a', display_name: 'Ája <b>', value: 2, me: true }], ...extra });

test('submission: meze jako na serveru, varianta podle hry', () => {
    assert.deepEqual(MR.submission('sorting', { value: 3, variant: 'zemepis-hora-vyska' }), { value: 3, variant: 'zemepis-hora-vyska' });
    assert.deepEqual(MR.submission('sorting', { value: 999, variant: 'x' }), { value: 200, variant: 'x' }, 'nad strop se ořízne');
    assert.equal(MR.submission('sorting', { value: 0, variant: 'x' }), null);
    assert.equal(MR.submission('sorting', { value: 2, variant: '' }), null, 'starý záznam bez vlastnosti');
    assert.equal(MR.submission('puzzle', { value: 15, variant: 'flag:Q213' }), null, 'méně tahů než dílků');
    assert.deepEqual(MR.submission('puzzle', { value: 17, variant: MR.puzzleVariant('outline', 'Q213') }), { value: 17, variant: 'outline:Q213' });
    for (const kind of require('../puzzle.js').VARIANT_IDS) assert.equal(MR.submission('puzzle', { value: 17, variant: MR.puzzleVariant(kind, 'Q213') }).variant, `${kind}:Q213`, kind);
    // Podoby Skládačky dne (schéma 112): 25 dílků nejmíň 25 tahů, prohazování i méně tahů, než je čtverců
    assert.equal(MR.puzzleVariant('food', 'Q1', { size: 16, mode: 'jigsaw' }), 'food:Q1');
    const big = MR.puzzleVariant('food', 'Q1', { size: 25, mode: 'jigsaw' }), swap = MR.puzzleVariant('food', 'Q1', { size: 16, mode: 'swap' });
    assert.deepEqual([big, swap, MR.puzzleVariant('food', 'Q1', { size: 25, mode: 'swap' })], ['food-d25:Q1', 'food-z16:Q1', 'food-z25:Q1']);
    assert.equal(MR.submission('puzzle', { value: 24, variant: big }), null);
    assert.equal(MR.submission('puzzle', { value: 25, variant: big }).value, 25);
    assert.equal(MR.submission('puzzle', { value: 9, variant: swap }).value, 9);
    assert.equal(MR.submission('puzzle', { value: 9, variant: 'food-x16:Q1' }), null);
    const best = (value, variant) => MR.GAMES.puzzle.isBest(value, variant);
    assert.deepEqual([best(16, 'food:Q1'), best(17, 'food:Q1'), best(25, big), best(26, big), best(15, swap), best(16, swap)], [true, false, true, false, true, false]);
    assert.ok(MR.summary('puzzle', { ...board({ best: 11 }), variant: swap }).some(text => /^do 15 tahů/.test(text)));
    assert.equal(MR.submission('puzzle', { value: 17, variant: 'Vlajka:Q1' }), null);
    assert.equal(MR.submission('snack', { value: 17, variant: 'x' }), null);
});

test('summary a poznámka o jiné variantě: správné tvary slov', () => {
    assert.deepEqual(MR.summary('sorting', board()), ['3. místo z 12', 'napoprvé 42 %', 'nejlepší 1 pokus']);
    assert.deepEqual(MR.summary('puzzle', board({ best: 16, me: null })), ['12 hráčů', 'bez chyby 42 %', 'nejlepší 16 tahů']);
    assert.equal(MR.otherNote('puzzle', 3), 'Mimo toto pořadí (jiný obrázek, třeba obrys místo fotky): 3 hráči.');
    assert.equal(MR.otherNote('sorting', 1), 'Mimo toto pořadí (jiná vlastnost): 1 hráč.');
    assert.equal(MR.otherNote('sorting', 0), '');
});

test('stripHtml: načítání, chyba, výsledek, host s přihlášením, starší databáze', () => {
    assert.match(MR.stripHtml({ game: 'sorting', board: null }), /Načítám pořadí dne/);
    assert.match(MR.stripHtml({ game: 'sorting', board: false }), /není k dispozici/);
    const done = MR.stripHtml({ game: 'sorting', board: board() });
    assert.match(done, /data-mg-rank="sorting"/);
    assert.match(done, /<b[^>]*>3\. místo z 12<\/b> · napoprvé 42 % · nejlepší 1 pokus/);
    assert.match(done, /data-action="mg-rank-open" data-game="sorting"/);
    const guest = MR.stripHtml({ game: 'puzzle', guest: true, canLogin: true });
    assert.match(guest, /data-action="mg-rank-login"/);
    assert.match(guest, /bez chybného tahu/);
    assert.equal(MR.stripHtml({ game: 'puzzle', guest: true, canLogin: false }), '', 'bez účtů v aplikaci nic');
    assert.equal(MR.stripHtml({ game: 'puzzle', board: board(), missing: true }), '', 'starší databáze');
    assert.doesNotMatch(done, /style=/, 'bez inline stylů (CSP)');
});

test('dialogHtml: záložky, zvýrazněná moje řádka, moje místo mimo nejlepší, přátelé, jiná varianta', () => {
    const h = { avatarHtml: (row) => `<span data-avatar="${row.id}"></span>`, meRow: { display_name: 'Já' } };
    const all = MR.dialogHtml({ game: 'sorting', tab: 'all', board: board(), friends: null }, h);
    assert.match(all, /data-mg-tab="all" aria-selected="true"/);
    assert.match(all, /data-mg-row="a" class="[^"]*ring-gold-300/);
    assert.match(all, /Ája &lt;b&gt; \(ty\)/);
    assert.match(all, /1 pokus ✓/);
    assert.match(all, /Řazení dne · 12 hráčů · napoprvé 42 %/);
    // Moje místo mimo nejlepších 10: řádka pod tečkami
    const far = MR.dialogHtml({ game: 'puzzle', board: board({ best: 16, me: { value: 40, rank: 14 }, top: [{ rank: 1, id: 'b', display_name: 'Bára', value: 16 }], other: 2 }) }, h);
    assert.match(far, /⋯[\s\S]*14\.[\s\S]*Já \(ty\)[\s\S]*40 tahů/);
    assert.match(far, /data-mg-other[^>]*>Mimo toto pořadí \(jiný obrázek, třeba obrys místo fotky\): 2 hráči\./);
    assert.match(MR.dialogHtml({ game: 'puzzle', board: board({ top: [], me: null }) }, h), /Budeš první/);
    assert.match(MR.dialogHtml({ game: 'puzzle', tab: 'friends', board: board(), friends: { friends: 0, other: 0, rows: [] } }, h), /Zatím nemáš přátele/);
    assert.match(MR.dialogHtml({ game: 'puzzle', tab: 'friends', board: board(), friends: { friends: 2, other: 0, rows: [{ rank: 1, id: 'a', display_name: 'Ája', value: 20, me: true }] } }, h), /nikdo nehrál/);
    assert.match(MR.dialogHtml({ game: 'puzzle', tab: 'friends', board: board(), friends: false }, h), /nepodařilo načíst/);
});

test('createController: výsledek se pošle jednou, pořadí se načte, starší databáze srovnání skryje, host vidí přihlášení', async () => {
    const calls = [];
    let missing = false;
    let user = { id: 'u1' };
    const social = {
        minigameSubmit: async (...args) => { calls.push(['submit', ...args]); return missing ? null : { value: args[2], rank: 1, variant: args[3] }; },
        minigameBoard: async (game, day) => { calls.push(['board', game, day]); return missing ? null : board(); },
        minigameFriends: async () => (missing ? null : { friends: 1, other: 0, rows: [] })
    };
    const ctl = MR.createController({ social, auth: { isConfigured: () => true }, signedUser: () => user, renderIcons: () => {}, appContent: null });
    assert.match(ctl.strip('sorting', '2026-11-27'), /Načítám/);
    await ctl.sync('sorting', '2026-11-27', { value: 2, variant: 'rozloha' });
    assert.deepEqual(calls.filter(c => c[0] === 'submit'), [['submit', 'sorting', '2026-11-27', 2, 'rozloha']]);
    assert.match(ctl.strip('sorting', '2026-11-27'), /3\. místo z 12/);
    // Opětovné otevření hned potom: nic znovu
    await ctl.sync('sorting', '2026-11-27', { value: 2, variant: 'rozloha' });
    assert.equal(calls.filter(c => c[0] === 'submit').length, 1);
    assert.equal(calls.filter(c => c[0] === 'board').length, 1);
    // Starší databáze (404 → null): pruh zmizí a dál se nic neposílá
    missing = true;
    await ctl.sync('puzzle', '2026-11-27', { value: 20, variant: 'flag:Q213' });
    assert.equal(ctl.strip('puzzle', '2026-11-27'), '');
    await ctl.sync('puzzle', '2026-11-27', { value: 20, variant: 'flag:Q213' });
    assert.equal(calls.filter(c => c[0] === 'submit' && c[1] === 'puzzle').length, 1);
    // Nepřihlášený: výzva k přihlášení, nic se neposílá
    user = null;
    assert.match(ctl.strip('sorting', '2026-11-27'), /mg-rank-login/);
    await ctl.sync('sorting', '2026-11-28', { value: 1, variant: 'rozloha' });
    assert.equal(calls.filter(c => c[0] === 'submit').length, 2);
});

test('Váhy dne: hodnota s odchylkou, zvážením a časem, Trefa podle varianty, řádek s rozkladem (schéma 87)', () => {
    const v = (dev, weighings, seconds) => (dev * 10 + weighings) * 1000 + seconds;
    const variant = 'zemepis-stat-obyvatele:35';
    assert.deepEqual(MR.submission('vahy', { value: v(37, 2, 45), variant }), { value: 372045, variant });
    assert.deepEqual(MR.submission('vahy', { value: 0, variant: 'chemie-prvky-hmotnost:0' }), { value: 0, variant: 'chemie-prvky-hmotnost:0' }, 'nula je přesná trefa');
    assert.equal(MR.submission('vahy', { value: 5, variant: 'zemepis-stat-obyvatele' }), null, 'varianta bez nejlepší odchylky');
    assert.equal(MR.submission('vahy', { value: 999999999, variant }).value, 100003999, 'nad strop se ořízne');
    const vahy = board({ best: v(12, 1, 40), first_pct: 67, me: { value: v(37, 2, 45), rank: 2, variant },
        top: [{ rank: 1, id: 'b', display_name: 'Bára', value: v(12, 1, 40) }, { rank: 2, id: 'a', display_name: 'Ája', value: v(37, 2, 45), me: true }, { rank: 3, id: 'c', display_name: 'Cyril', value: v(120, 0, 30) }] });
    assert.deepEqual(MR.summary('vahy', vahy), ['2. místo z 12', 'Trefa 67 %', 'nejlepší odchylka 0,12\u00a0%']);
    const html = MR.dialogHtml({ game: 'vahy', board: vahy }, {});
    // Trefa: nejlepší 0,35 % + 0,2 bodu → 0,12 % i 0,37 % ano, 1,2 % ne
    assert.equal((html.match(/✓/g) || []).length, 2);
    assert.match(html, /1,2\u00a0%/);
    assert.match(html, /2 zvážení · 45 s/);
    assert.match(html, /0 zvážení · 30 s/);
});

test('Hádanky dne: vyřešené před nevyřešeným, body a čas, varianta je tajná věc nebo místo (schéma 90)', () => {
    const v = (points, seconds, solved = true) => (solved ? 0 : 1000000) + points * 1000 + seconds;
    for (const game of ['hadej-co', 'hadej-kde']) {
        assert.deepEqual(MR.submission(game, { value: v(4, 75), variant: 'Q90' }), { value: 4075, variant: 'Q90' });
        assert.deepEqual(MR.submission(game, { value: v(3, 20, false), variant: 'Q1085' }), { value: 1003020, variant: 'Q1085' }, 'vzdaná hádanka se počítá');
        assert.equal(MR.submission(game, { value: 5, variant: 'mapa' }), null, 'varianta je QID');
        assert.equal(MR.submission(game, { value: -1, variant: 'Q90' }), null);
        assert.equal(MR.submission(game, { value: 5000000, variant: 'Q90' }).value, 1999999, 'nad strop se ořízne');
        assert.equal(MR.GAMES[game].isBest(v(9, 999)), true);
        assert.equal(MR.GAMES[game].isBest(v(0, 1, false)), false);
    }
    const co = board({ best: v(3, 41), first_pct: 80, me: { value: v(5, 62), rank: 2, variant: 'Q90' },
        top: [{ rank: 1, id: 'b', display_name: 'Bára', value: v(3, 41) }, { rank: 2, id: 'a', display_name: 'Ája', value: v(5, 62), me: true }, { rank: 3, id: 'c', display_name: 'Cyril', value: v(7, 30, false) }] });
    assert.deepEqual(MR.summary('hadej-co', co), ['2. místo z 12', 'vyřešilo 80 %', 'nejlepší 3 body']);
    assert.deepEqual(MR.summary('hadej-kde', board({ best: v(2, 50, false), first_pct: 0, me: null })), ['12 hráčů', 'vyřešilo 0 %'], 'nikdo nevyřešil: bez nejlepšího');
    const html = MR.dialogHtml({ game: 'hadej-co', board: co }, {});
    assert.match(html, /5 bodů/);
    assert.match(html, /nevyřešeno/);
    assert.match(html, /62 s/);
    // Nezměřený čas (nula, chyba do 23. 12. 2026) se v pořadí neukazuje
    const old = MR.dialogHtml({ game: 'hadej-co', board: board({ best: v(3, 0), first_pct: 100, me: null, top: [{ rank: 1, id: 'b', display_name: 'Bára', value: v(3, 0) }] }) }, {});
    assert.match(old, /3 body/);
    assert.doesNotMatch(old, /\b0 s\b/);
    assert.equal(MR.otherNote('hadej-kde', 2), 'Mimo toto pořadí (jiné místo dne): 2 hráči.');
});
