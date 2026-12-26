// Kvíz dne v Archivu denních her (daily-quiz-archiv.js, app.js startQuizArchive, docs/sovicka/65-archiv-dennich-her.md): od kdy jde minulý den
// sestavit stejně jako ten den, pokus jen v paměti, XP polovina základu (XP za odpovědi + 30 za dokončení, bez série a bonusu), porovnání
// s pořadím toho dne (místo výsledku z archivu, můj skutečný řádek ven, jen posledních 30 dní), obrazovka výsledku (hlavička Archiv,
// tlačítko Archiv, bez sdílení a série), odkaz Minulé dny na úvodu a výsledku Kvízu dne a v kódu aplikace: archiv nic neposílá na server.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Q = require('../daily-quiz.js');
const AQ = require('../daily-quiz-archiv.js');
const A = require('../dnes-archiv.js');
const { readSource } = require('./source-read.js');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const h = { avatarHtml: () => '<span></span>', topicIcon: () => '<span></span>', xpLine: (xp) => `<div data-xp>+${xp.total} XP ${xp.parts[0].label}</div>`, meRow: { id: 'u-1', display_name: 'Jana' } };
const summaryOf = (score, correct, time) => ({ answered: 10, correct, score, time_ms: time, bitmap: (1 << correct) - 1 });
const row = (id, score, time, extra = {}) => ({ id, display_name: id, score, correct: Math.min(10, Math.ceil(score / 4)), time_ms: time, ...extra });

test('od kdy: 23. 11. 2026, dřív by témata dne vyšla jinak (22. 11. večer přibyly Technika a Jídlo a pití)', () => {
    assert.equal(A.game('quiz').from, '2026-11-23');
    // Skupiny témat jako v app.js (TOPIC_GROUPS a pořadí témat): Kvíz dne z nich bere témata dne
    const source = read('app.js');
    const groups = [...source.match(/const TOPIC_GROUPS = \[([\s\S]*?)\n {4}\];/)[1].matchAll(/ids: \[([^\]]*)\]/g)].map(match => match[1].split(',').map(id => id.trim().replace(/'/g, '')));
    assert.deepEqual(groups.flat().filter(id => id === 'technika' || id === 'jidlo'), ['technika', 'jidlo']);
    const before = groups.map(list => list.filter(id => id !== 'technika' && id !== 'jidlo'));
    const topics = (day, list) => Q.slotsFor(day, list).map(slot => slot.topic).join(',');
    // Před 23. 11. se dny se 14 tématy od dnešních liší (proto tam archiv Kvízu dne není)
    const days = Array.from({ length: 14 }, (_, i) => Q.addDays('2026-11-09', i));
    assert.ok(days.some(day => topics(day, before) !== topics(day, groups)), 'se 14 tématy vyjdou jiná témata dne');
    // Výběr je ze semínka dne: stejný den = stejná témata i semínka otázek, kdykoli se počítá
    assert.equal(topics('2026-11-23', groups), topics('2026-11-23', groups.map(list => list.slice())));
    assert.equal(Q.questionSeed('2026-11-23', 4), 'mudrlant-kviz-dne-2026-11-23:otazka:4');
});

test('pokus z archivu: jen v paměti, XP polovina základu (XP za odpovědi + 30), bez série a bonusu bez chyby', () => {
    const attempt = AQ.newAttempt('2026-12-01');
    assert.equal(attempt.day, '2026-12-01');
    assert.equal(attempt.owner, 'archiv', 'pokus nepatří účtu, na server nejde');
    assert.equal(AQ.isArchive(attempt), true);
    assert.equal(AQ.isArchive(Q.newAttempt('2026-12-01', 'u-1')), false);
    assert.equal(Q.nextIndex(attempt), 0);
    // 9 správně za 4 body (30 XP) a jedna špatná (2 XP) = 272 + 30 za dokončení
    attempt.results = [...Array.from({ length: 9 }, () => ({ correct: true, points: 4, ms: 5000, xp: 30 })), { correct: false, points: 0, ms: 9000, xp: 2 }];
    assert.equal(AQ.baseXp(attempt), 302);
    assert.equal(A.half(AQ.baseXp(attempt)), 151);
    // Bez chyby: bonus 20 XP za kvíz bez chyby ani XP za sérii se nepřičítá
    const perfect = { results: Array.from({ length: 10 }, () => ({ correct: true, points: 4, xp: 30 })) };
    assert.equal(AQ.baseXp(perfect), 300 + Q.COMPLETE_XP);
    // Vzdané otázky (0 XP), rozbité hodnoty a žádné odpovědi: jen dokončení
    assert.equal(AQ.baseXp({ results: [{ xp: 0 }, { xp: -5 }, { xp: 'x' }, null] }), Q.COMPLETE_XP);
    assert.equal(AQ.baseXp(null), Q.COMPLETE_XP);
    assert.equal(AQ.note(Q.summarize(attempt.results)), '9/10 · 36 bodů');
    // Záznam v archivu a XP: půlka, den odehraný v ten den bez XP
    const out = A.finish(A.parse(null), { id: 'quiz', day: '2026-12-01', base: AQ.baseXp(attempt), today: '2026-12-23', note: AQ.note(Q.summarize(attempt.results)) });
    assert.deepEqual([out.reason, out.xp], ['xp', 151]);
    assert.equal(A.finish(A.parse(null), { id: 'quiz', day: '2026-12-01', base: 302, today: '2026-12-23', before: true }).xp, 0);
});

test('porovnání: místo výsledku z archivu v pořadí toho dne, můj skutečný řádek ven, posledních 30 dní', () => {
    assert.equal(AQ.rankOpen('2026-12-22', '2026-12-23'), true);
    assert.equal(AQ.rankOpen('2026-11-23', '2026-12-23'), true, 'právě 30 dní zpátky');
    assert.equal(AQ.rankOpen('2026-11-22', '2026-12-23'), false);
    assert.equal(AQ.rankOpen('2026-12-23', '2026-12-23'), false, 'dnešek do archivu nepatří');
    const board = { day: '2026-12-01', total: 4, top: [row('a', 36, 60000), row('b', 30, 50000), row('c', 30, 70000), row('d', 12, 90000)], me: null };
    // 30 bodů za 60 s: za a (víc bodů) a b (stejně bodů, rychlejší), před c a d
    const mine = summaryOf(30, 8, 60000);
    assert.deepEqual(AQ.placeOf(board, mine), { rank: 3, total: 5, beyond: 0, real: null });
    assert.equal(AQ.placeText(AQ.placeOf(board, mine)), 'Tvůj výsledek by ten den stačil na 3. místo z 5 hráčů.');
    const shown = AQ.boardWith(board, mine, h.meRow);
    assert.deepEqual(shown.top.map(entry => [entry.id, entry.rank, Boolean(entry.me)]), [['a', 1, false], ['b', 2, false], ['u-1', 3, true], ['c', 4, false], ['d', 5, false]]);
    assert.equal(shown.total, 5);
    assert.equal(shown.me, null);
    // Stejné body i čas = stejné místo (jako rank() na serveru)
    assert.deepEqual(AQ.placeOf(board, summaryOf(30, 8, 50000)).rank, 2);
    // Hráč ten den opravdu hrál: jeho řádek nahradí výsledek z archivu, skutečné místo zůstane ve větě
    const played = { ...board, total: 5, top: [row('a', 36, 60000), row('u-1', 34, 40000, { me: true, rank: 2 }), ...board.top.slice(1)], me: { rank: 2, score: 34, correct: 9, time_ms: 40000 } };
    const again = AQ.placeOf(played, summaryOf(40, 10, 30000));
    assert.deepEqual(again, { rank: 1, total: 5, beyond: 0, real: 2 });
    assert.equal(AQ.placeText(again), 'Tvůj výsledek by ten den stačil na 1. místo z 5 hráčů. V ten den: 2. místo.');
    assert.equal(AQ.boardWith(played, summaryOf(40, 10, 30000), h.meRow).top.filter(entry => entry.me).length, 1, 'jen jeden můj řádek');
    // Mimo začátek pořadí (na serveru víc hráčů, než přišlo): přesné místo nevíme, řádek se nepřidá
    const long = { ...board, total: 140 };
    const far = AQ.placeOf(long, summaryOf(4, 1, 99000));
    assert.deepEqual(far, { rank: null, total: 141, beyond: 4, real: null });
    assert.equal(AQ.placeText(far), 'Tvůj výsledek by ten den byl až za 4. místem z 141 hráčů.');
    assert.equal(AQ.boardWith(long, summaryOf(4, 1, 99000), h.meRow).top.some(entry => entry.me), false);
    // Ten den nikdo nedohrál
    const empty = AQ.placeOf({ day: '2026-12-01', total: 0, top: [], me: null }, mine);
    assert.equal(AQ.placeText(empty), 'Ten den Kvíz dne nikdo jiný nedohrál.');
    assert.equal(AQ.placeOf(null, mine), null);
    assert.equal(AQ.placeText(null), '');
    // Přátelé: můj řádek z archivu místo skutečného
    const friends = AQ.friendsWith({ day: '2026-12-01', friends: 2, rows: [row('b', 30, 50000), row('u-1', 12, 80000, { me: true })] }, mine, h.meRow);
    assert.deepEqual(friends.rows.map(entry => [entry.id, entry.rank, entry.score]), [['b', 1, 30], ['u-1', 2, 30]]);
});

test('výsledek z archivu: hlavička Archiv, XP z archivu, tlačítko Archiv, bez sdílení, série a přihlášení', () => {
    const summary = summaryOf(36, 9, 95000);
    const xp = { total: 151, parts: [{ label: 'z archivu, dnes ještě 4 hry s XP', xp: 151 }], note: '' };
    const board = AQ.boardWith({ day: '2026-12-01', total: 2, top: [row('a', 38, 60000), row('b', 20, 70000)], me: null }, summary, h.meRow);
    const html = AQ.resultHtml({ day: '2026-12-01', summary, xp, ranking: { tab: 'all', board, friends: null }, place: AQ.placeOf({ day: '2026-12-01', total: 2, top: [row('a', 38, 60000), row('b', 20, 70000)], me: null }, summary) }, h);
    assert.match(html, /id="quiz-result" data-quiz-archiv="2026-12-01"/);
    assert.match(html, /Archiv · Kvíz dne · 1\. 12\. 2026/);
    assert.match(html, /36 bodů/);
    assert.match(html, /9\/10 správně · čas 1:35/);
    assert.match(html, /\+151 XP z archivu, dnes ještě 4 hry s XP/);
    assert.match(html, /Tvůj výsledek by ten den stačil na 2\. místo z 3 hráčů\./);
    assert.match(html, /id="quiz-ranking"/);
    assert.match(html, /data-quiz-row="u-1"/);
    assert.match(html, /data-action="archiv-back" data-archiv-day="2026-12-01"[\s\S]*Archiv[\s\S]*data-action="quiz-home"/);
    for (const banned of ['quiz-share', 'quiz-share-image', 'quiz-streak-history', 'quiz-login', 'Moje série']) assert.ok(!html.includes(banned), `bez ${banned}`);
    // Bez XP: věta proč (den odehraný v ten den, strop)
    const noXp = AQ.resultHtml({ day: '2026-12-01', summary, xp: { total: 0, parts: [], note: 'Tenhle den už máš odehraný, teď jen pro radost' } }, h);
    assert.match(noXp, /data-archiv-note[^>]*>Tenhle den už máš odehraný, teď jen pro radost/);
    // Host a den starší než 30 dní: věta místo pořadí
    assert.match(AQ.resultHtml({ day: '2026-12-01', summary, guest: true }, h), /Po přihlášení uvidíš, jak ten den hráli ostatní\./);
    assert.match(AQ.resultHtml({ day: '2026-11-23', summary, old: true }, h), /Pořadí Kvízu dne je jen za posledních 30 dní\./);
    // Pořadí toho dne: texty o tom dni, ne o dnešku
    assert.match(Q.rankingHtml({ tab: 'all', board: { total: 0, top: [], me: null }, archive: true }, h), /Ten den Kvíz dne nikdo nedohrál\./);
    assert.match(Q.rankingHtml({ tab: 'friends', friends: { friends: 2, rows: [row('u-1', 30, 60000, { me: true, rank: 1 })] }, archive: true }, h), /Z přátel ten den nikdo nehrál\./);
    assert.match(Q.rankingHtml({ tab: 'all', board: { total: 0, top: [], me: null } }, h), /Budeš první!/);
    for (const text of [html, noXp]) {
        assert.doesNotMatch(text, /style=|on[a-z]+=/i, 'CSP: bez inline stylů a skriptů');
        assert.doesNotMatch(text, /…|\.\.\./, 'bez tří teček');
    }
});

test('odkaz Minulé dny: na úvodu i výsledku Kvízu dne, jen když archiv Kvíz dne má', () => {
    const intro = Q.introHtml({ day: '2026-12-21', topics: [], pastLink: true }, h);
    assert.match(intro, /data-action="quiz-skip-intro"[\s\S]*data-action="archiv-open" data-archiv-game="quiz"[\s\S]*Minulé dny[\s\S]*data-action="quiz-start"/);
    assert.doesNotMatch(Q.introHtml({ day: '2026-12-21', topics: [] }, h), /archiv-open/);
    const result = Q.resultHtml({ day: '2026-12-21', summary: summaryOf(36, 9, 95000), pastLink: true }, { ...h, xpLine: () => '' });
    // Vedle série, dole je Zpět domů (a další hra dne)
    assert.match(result, /data-quiz-streak[\s\S]*data-action="archiv-open" data-archiv-game="quiz"[\s\S]*Minulé dny<\/button>[\s\S]*data-action="quiz-home"/);
    assert.doesNotMatch(Q.resultHtml({ day: '2026-12-21', summary: summaryOf(36, 9, 95000) }, { ...h, xpLine: () => '' }), /archiv-open/);
    const app = readSource('app.js');
    assert.match(app, /const quizPastLink = \(\) => Boolean\(DailyQuizArchiv && archiveApi && archiveApi\.has\('quiz'\)\);/);
    assert.match(app, /skipIntro: quizSkipIntro\(\),\s+pastLink: quizPastLink\(\)/);
    assert.match(app, /pastLink: quizPastLink\(\)\n\s+\}, quizHelpers\(\)\);/);
});

test('aplikace: Kvíz dne z archivu nic neposílá na server, nic neukládá do Kvízu dne, XP jen přes archiv', () => {
    const app = readSource('app.js');
    const start = app.indexOf('// --- Kvíz dne z Archivu denních her');
    const end = app.indexOf('// Víkendový kvíz (weekend-quiz-ui.js)', start);
    assert.ok(start > 0 && end > start, 'oddíl Kvízu dne z archivu v app.js');
    const part = app.slice(start, end).split('\n').filter(line => !line.trim().startsWith('//')).join('\n');
    for (const banned of ['syncQuiz', 'pushQuiz', 'dailyQuizStart', 'dailyQuizAnswer', 'settleSnapshot', 'claimQuestion', 'storeQuiz', 'writeJson', 'awardQuizXp', 'nestGame', 'Nest.note',
        'grantBadges', 'settleGoals', 'saveProgress', 'chronicleLog', 'earnStreakFreeze', 'ShareCard']) {
        assert.ok(!part.includes(banned), `archiv nevolá ${banned}`);
    }
    assert.match(part, /archiveFinish\('quiz', attempt\.day, \{ base: DailyQuizArchiv\.baseXp\(attempt\), note: DailyQuizArchiv\.note\(summary\)/, 'XP a záznam přes archiv');
    assert.match(part, /Social\.dailyQuizBoard\(attempt\.day, 100\)[\s\S]*Social\.dailyQuizFriends\(attempt\.day\)/, 'pořadí toho dne se jen čte');
    // Pokus z archivu se neukládá a neposílá: storeQuiz ho vynechá, odpověď se nesynchronizuje, dnešní dopsání ho nepřepíše
    assert.match(app, /const storeQuiz = \(attempt = quiz\) => \{ const state = quizState\(\); if \(attempt && attempt\.archive\) return state;/);
    assert.match(app, /if \(mode === 'quiz' && quiz && !quiz\.archive\) syncQuiz\(quiz\);/);
    assert.match(app, /let attempt = quiz && !quiz\.archive && quiz\.day === today \? quiz : null;[\s\S]*?if \(!quiz \|\| !quiz\.archive\) quiz = stored;/);
    // Otázky toho dne: uložené na serveru se jen čtou (bez snapshotSeed), jinak plán dne podle dat toho dne a pravidel podle dne otázky
    assert.match(app, /const past = \{ roundDay: attempt\.day, \.\.\.\(attempt\.archive \? \{ archive: true \} : \{ snapshotSeed: seed \}\) \};\n[\s\S]*?const frozen = \(await timed\('zamrzle', frozenQuestions\(\[seed\]\)\)\)\[seed\];\n\s+if \(frozen\) \{ [^\n]*return \{ frozen, \.\.\.past \}; \}/);
    assert.match(app, /return \{ \.\.\.picked, \.\.\.past, stable: attempt\.day >= DAILY_STABLE_FROM, map \};/);
    assert.match(app, /await quizDayPlan\(attempt\.day, index\)/);
    assert.match(app, /const quizDayPlan = async \(day, upTo\) => \{[\s\S]*?ctxAsOf\(ctx, day\)/);
    assert.match(app, /quizSpecial\(attempt\.day, index, saved\)/, 'i zaručená mapa a Seřaď podle hraného dne');
    assert.match(app, /return picked\.snapshotSeed \? \(await settleSnapshot\(picked\.snapshotSeed, built\)\)\.data : built;/, 'připravená otázka archivu se neukládá');
    assert.match(app, /if \(prepared\) return attempt\.archive \? \{ prepared, archive: true \}/);
    assert.match(app, /day: picked\.dailyDate \|\| picked\.roundDay \}/, 'otázka se sestaví podle dne otázky');
    assert.match(app, /: picked\.archive \? \{ \.\.\.data, archive: true \} : data;/, 'kolo z archivu: bez statistik a Hnízda');
    // Odpověď: jen do pokusu v paměti s XP za odpověď (základ archivu), ne do statistik ani XP hned
    assert.match(app, /if \(mode === 'quiz' && current\.archive\) \{\n\s+quizRecord\(\);\n\s+round\.xp = null;\n\s+return;\n\s+\}\n\s+const stats = loadStats\(\);/);
    assert.match(app, /\.\.\.\(quiz\.archive \? \{ xp: answerXp\(round\) \} : \{\}\)/);
    assert.match(app, /if \(attempt\.archive\) \{ finishQuizArchive\(attempt\); return; \}/);
    assert.match(app, /if \(quiz\.archive\) \{ renderQuizResult\(\); loadQuizBoard\(\); return; \}/, 'den z archivu se do dnů Kvízu dne nezapíše');
    // Napojení: okno archivu, obrázek dlaždice, šipka zpět, hlavička, den hraný v ten den (zařízení i účet)
    assert.match(app, /else if \(id === 'quiz'\) startQuizArchive\(day\);/);
    assert.match(app, /id === 'quiz' \? uiArt\('stopky', cls\)/);
    assert.match(app, /screen === 'quiz-done' && quiz && quiz\.archive\) \{[\s\S]*?archiveCtl\.back\(day\)/);
    assert.match(app, /else if \(archivedQuiz && archiveCtl\) archiveCtl\.back\(archivedQuiz\);/);
    assert.match(app, /`Archiv · \$\{shortDay\(quiz\.day\)\} · \$\{quizIndex \+ 1\}\/\$\{DailyQuiz\.QUESTIONS\}`/);
    assert.match(app, /if \(id === 'quiz'\) return quizDays\.has\(day\);/);
    assert.match(app, /new Set\(\[\.\.\.DailyQuiz\.playedDays\(quizState\(\), quizToday\), \.\.\.quizAccountDays\(quizToday\)\]\)/);
});
