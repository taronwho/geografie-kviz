// Tajemná otázka v Archivu denních her (mystery.js, app.js openMysteryArchive, docs/sovicka/73-tajemna-otazka-archiv.md): kolo v archivu
// (nápovědy tlačítkem Další nápověda, 3 tipy a body jako v běžné hře, XP polovina základu), výsledky ostatních jen za posledních 30 dní,
// obrazovka v archivu (hlavička, tlačítko Archiv, bez sdílení a hodin nápověd), odkaz Minulé dny na dnešní i včerejší záhadě
// a v kódu aplikace: archiv nic neposílá na server a XP jde jen přes archiv.
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../mystery.js');
const A = require('../dnes-archiv.js');
const { readSource } = require('./source-read.js');

const DAY = '2026-11-18';
const round = () => ({
    topic: 'zemepis', id: 'Q1', name: 'Matterhorn', typeLabel: 'hora',
    question: { type: 'name', accepted: ['Matterhorn'], choices: [{ label: 'Matterhorn', correct: true }, { label: 'Eiger' }, { label: 'Mont Blanc' }, { label: 'Ortler' }], placeholder: 'Název hory' },
    questionText: '[***] je hora v Alpách na hranici dvou států. Je vysoká přes čtyři tisíce metrů a má tvar jehlanu. Poprvé byla zdolána roku 1865 po tragickém výstupu.',
    photoUrl: 'https://upload.wikimedia.org/foto.jpg', leadFacts: [],
    hints: [
        { key: 'excerpt', kind: 'excerpt', text: 'Patří k nejfotografovanějším horám světa a láká horolezce z celé Evropy.' },
        { key: 'photo', kind: 'photo', label: 'fotka', icon: 'image' },
        { key: 'facts', kind: 'facts', facts: [{ label: 'Výška', value: '4 478 m' }, { label: 'Stát', value: 'Švýcarsko, Itálie' }, { label: 'Pohoří', value: 'Alpy' }] }
    ]
});
const h = { photoFrame: (attrs) => `<div ${attrs}></div>`, visualFrame: (spec, id) => `<div id="${id}"></div>`, avatarHtml: () => '<span></span>', xpLine: (xp) => `<div data-xp>+${xp.total} XP</div>` };
const clues = M.buildClues(round(), { topicTitle: 'Zeměpis' });
const visible = (html) => (html.match(/data-mystery-clue="\d"(?! data-locked)/g) || []).length;

test('kolo v archivu: začíná 1. nápovědou, Další nápověda přidá jednu, body jako v běžné hře, XP polovina základu', () => {
    let play = M.archiveRound({ topic: 'zemepis', q: 'Q1', name: 'Matterhorn' });
    assert.equal(play.shown, 1);
    assert.equal(M.archiveDone(play), false);
    assert.equal(M.pointsFor(play.shown, M.wrongTips(play.entry)), M.MAX_POINTS, 's 1. nápovědou plný počet bodů');
    play = M.archiveTip(play, { text: 'Eiger', correct: false, at: 1 });
    assert.deepEqual([M.statusOf(play.entry), M.tipsLeft(play.entry), play.entry.tips[0].clues], ['open', 2, 1]);
    play = M.archiveClue(M.archiveClue(play));
    assert.equal(play.shown, 3);
    assert.equal(M.pointsFor(play.shown, M.wrongTips(play.entry)), 7, '3. nápověda a jeden špatný tip');
    play = M.archiveTip(play, { text: 'Matterhorn', correct: true, at: 2 });
    assert.deepEqual([M.archiveDone(play), play.entry.solved, play.entry.clues, play.entry.points], [true, true, 3, 7]);
    assert.equal(M.archiveClue(play), play, 'po vyřešení už další nápověda není');
    assert.equal(M.archiveBase(play.entry), M.xpFor(7));
    assert.equal(A.half(M.archiveBase(play.entry)), 12, 'z archivu polovina z 24 XP');
    assert.equal(M.archiveNote(play.entry), 'Vyřešeno s 3 nápovědami · 7 bodů');
    // Nápovědy nejvýš do osmé
    let all = M.archiveRound();
    for (let i = 0; i < 12; i++) all = M.archiveClue(all);
    assert.equal(all.shown, M.CLUES);
    // Tři špatné tipy: konec bez bodů a bez XP
    let failed = M.archiveRound();
    for (const text of ['A', 'B', 'C']) failed = M.archiveTip(failed, { text, correct: false, at: 1 });
    assert.deepEqual([M.archiveDone(failed), M.statusOf(failed.entry), M.archiveBase(failed.entry), M.archiveNote(failed.entry)], [true, 'failed', 0, 'Nevyřešeno']);
    assert.equal(M.archiveTip(failed, { text: 'D', correct: true, at: 2 }).entry, failed.entry, 'po třech tipech se nic nepřidá');
});

test('výsledky ostatních jen za posledních 30 dní (jako mystery_visible na serveru)', () => {
    const today = '2026-12-21';
    assert.equal(M.STATS_DAYS, 30);
    assert.equal(M.statsOpen('2026-11-21', today), true, 'přesně před 30 dny ještě ano');
    assert.equal(M.statsOpen('2026-11-20', today), false);
    assert.equal(M.statsOpen(today, today), true);
    assert.equal(M.statsOpen('2026-12-22', today), false, 'budoucnost ne');
    assert.equal(M.statsOpen('nic', today), false);
    assert.match(M.statsHtml({ statsOld: true, guest: true, canLogin: true }, h), /data-mystery-old[^>]*>Výsledky ostatních jsou jen za posledních 30 dní\.</);
    assert.doesNotMatch(M.statsHtml({ statsOld: true, guest: true, canLogin: true }, h), /mystery-login/, 'u starého dne přihlášení nepomůže');
    assert.match(M.statsHtml({ guest: true, canLogin: true }, h), /data-action="mystery-login"/, 'host v archivu: výzva k přihlášení');
    assert.match(M.statsHtml({ stats: { players: 0 }, past: true }, h), /Ten den nikdo z hráčů nehrál\./);
    assert.match(M.statsHtml({ stats: { players: 0 } }, h), /Budeš první/);
});

test('obrazovka v archivu: hraní (Další nápověda, bez hodin a sdílení) a konec (odpověď, všechny nápovědy, XP, statistiky)', () => {
    const base = { day: DAY, clues, name: 'Matterhorn', info: { topic: 'zemepis', id: 'Q1' }, archive: { play: true }, placeholder: 'Název hory' };
    const playing = M.screenHtml({ ...base, shown: 2, entry: M.newEntry({ name: 'Matterhorn' }), canGuess: true, pointsNow: 9 }, h);
    assert.match(playing, /data-mystery-archiv="play"/);
    assert.match(playing, /Archiv · Tajemná otázka · 18\. 11\./);
    assert.match(playing, /Tvůj tip · 3 tipy · teď za 9 bodů/, 'bez „na celý den“');
    assert.match(playing, /data-action="mystery-archiv-clue"[\s\S]*Další nápověda[\s\S]*3\/8/);
    assert.equal(visible(playing), 2);
    assert.doesNotMatch(playing, /data-locked/, 'zamčená nápověda s hodinou v archivu není');
    assert.doesNotMatch(playing, /\b(?:0|7|9):00\b/, 'nápovědy bez hodin dne');
    assert.doesNotMatch(playing, /mystery-share|id="mystery-stats"/, 'při hraní bez sdílení a statistik');
    assert.doesNotMatch(playing, /Matterhorn<\/p>|data-mystery-answer/, 'odpověď je tajná');
    assert.match(playing, /data-action="archiv-back" data-archiv-day="2026-11-18"[\s\S]*data-action="mystery-home"/);
    assert.doesNotMatch(playing, /data-action="archiv-open"/, 'v archivu místo Minulých dnů tlačítko Archiv');
    assert.match(playing, /Tajemná otázka z 18\. 11\., stejná jako ten den/);
    // Osmá nápověda: tlačítko Další nápověda zmizí
    assert.doesNotMatch(M.screenHtml({ ...base, shown: 8, entry: M.newEntry({}), canGuess: true, pointsNow: 3 }, h), /mystery-archiv-clue/);
    // Vyřešeno: odpověď, souhrn bez času, XP z archivu, statistiky, všechny nápovědy, bez formuláře a sdílení
    const solved = M.addTip(M.newEntry({ name: 'Matterhorn' }), { text: 'Matterhorn', correct: true, clues: 3, at: 1 });
    const done = M.screenHtml({ ...base, shown: 8, entry: solved, finished: true, stats: { players: 5, solved: 2, solved_pct: 40 }, xp: { total: 12, parts: [] }, xpNote: '' }, h);
    assert.match(done, /data-mystery-answer[^>]*>Matterhorn</);
    assert.match(done, /data-mystery-summary[^>]*>Vyřešeno s 3 nápovědami · 8 bodů</);
    assert.match(done, /data-xp>\+12 XP/);
    assert.match(done, /id="mystery-stats"[\s\S]*Uhodlo 40 % hráčů/);
    assert.equal(visible(done), 8);
    assert.doesNotMatch(done, /id="mystery-form"|mystery-archiv-clue|mystery-share/);
    // Nevyřešeno: odpověď i tak, věta archivu bez XP
    let failed = M.newEntry({ name: 'Matterhorn' });
    for (const text of ['A', 'B', 'C']) failed = M.addTip(failed, { text, correct: false, clues: 2, at: 1 });
    const lost = M.screenHtml({ ...base, shown: 8, entry: failed, finished: true, stats: { players: 0 }, xpNote: 'Bez bodů, takže bez XP' }, h);
    assert.match(lost, /data-mystery-answer[^>]*>Matterhorn</);
    assert.match(lost, /Tentokrát nevyřešeno/);
    assert.match(lost, /data-archiv-note[^>]*>Bez bodů, takže bez XP</);
    assert.match(lost, /Ten den nikdo z hráčů nehrál\./);
    // Den hraný v ten den: výsledek jako včerejší záhada (hodiny nápověd zůstanou), starší než 30 dní bez statistik
    const old = M.screenHtml({ day: DAY, past: true, shown: 8, clues, entry: solved, name: 'Matterhorn', finished: true, archive: { play: false }, statsOld: true }, h);
    assert.match(old, /data-mystery-archiv="day"/);
    assert.match(old, /Vyřešeno v \d+:\d\d s 3 nápovědami/);
    assert.match(old, /\b20:00\b/, 'hodiny nápověd jako ten den');
    assert.match(old, /Výsledky ostatních jsou jen za posledních 30 dní/);
    assert.doesNotMatch(old, /mystery-share|data-action="mystery-open"/);
    assert.match(old, /data-action="archiv-back"/);
    for (const html of [playing, done, lost, old]) assert.doesNotMatch(html, /style=|on[a-z]+=/i, 'CSP: bez inline stylů a skriptů');
});

test('odkaz Minulé dny: na dnešní i včerejší záhadě, jen když archiv Tajemnou otázku má', () => {
    const today = M.screenHtml({ day: '2026-12-21', shown: 5, next: { n: 6, label: '15:00' }, clues, entry: M.newEntry({}), canGuess: true, pointsNow: 6, pastLink: true }, h);
    assert.match(today, /data-action="archiv-open" data-archiv-game="mystery"[\s\S]*Minulé dny[\s\S]*data-action="mystery-home"/);
    assert.doesNotMatch(M.screenHtml({ day: '2026-12-21', shown: 5, clues, entry: M.newEntry({}), canGuess: true, pointsNow: 6 }, h), /archiv-open/);
    const past = M.screenHtml({ day: '2026-12-20', past: true, shown: 8, clues, entry: M.newEntry({}), name: 'Matterhorn', finished: true, pastLink: true }, h);
    assert.match(past, /grid-cols-2 gap-2"><button type="button" data-action="archiv-open" data-archiv-game="mystery"[\s\S]*data-action="mystery-open"[\s\S]*Dnešní otázka/);
    assert.doesNotMatch(past, /mystery-dismiss/);
    assert.match(M.screenHtml({ day: '2026-12-20', past: true, shown: 8, clues, entry: M.newEntry({}), finished: true }, h), /grid-cols-1 gap-2"><button type="button" data-action="mystery-open"/);
});

test('aplikace: archiv Tajemné otázky nic neposílá na server, XP jen přes archiv, výsledek do mudrlant.archiv', () => {
    const app = readSource('app.js');
    const start = app.indexOf('// --- Tajemná otázka v Archivu denních her');
    const end = app.indexOf('const mysteryShareEntry', start);
    assert.ok(start > 0 && end > start, 'oddíl archivu Tajemné otázky v app.js');
    // Jen kód (komentáře oddílu ty názvy zmiňují)
    const part = app.slice(start, end).split('\n').filter(line => !line.trim().startsWith('//')).join('\n');
    for (const banned of ['syncMystery', 'mysteryGuess', 'mystery_guess', 'settleSnapshot', 'claimQuestion', 'nestGame', 'Nest.note', 'awardMysteryXp', 'grantBadges', 'settleGoals', 'saveMystery', 'saveProgress', 'chronicleLog']) {
        assert.ok(!part.includes(banned), `archiv nevolá ${banned}`);
    }
    assert.match(part, /composeMysteryRound\(day, \{ claim: false \}\)/, 'otázka pro archiv se na server neukládá');
    assert.match(part, /archiveFinish\('mystery', view\.day, \{ base: Mystery\.archiveBase\(play\.entry\)/, 'XP a záznam přes archiv');
    assert.match(app, /const composeMysteryRound = async \(day, \{ claim = true \} = \{\}\)[\s\S]*?claim \? \(await settleSnapshot\(seed, built\)\)\.data : built/);
    // Napojení: okno archivu spustí den, akce Další nápověda, šipka zpět do archivu, hlavička Archiv · den
    assert.match(app, /else if \(id === 'mystery'\) openMysteryArchive\(day\);/);
    assert.match(app, /'mystery-archiv-clue': \(\) => nextArchiveMysteryClue\(\)/);
    assert.match(app, /screen === 'mystery' && mysteryView && mysteryView\.archive\) \{[\s\S]*?archiveCtl\.back\(day\)/);
    assert.match(app, /text: mysteryView && mysteryView\.archive \? mysteryView\.archive\.label : 'Tajemná otázka'/);
    assert.match(app, /if \(id === 'mystery'\) return Boolean\(mysteryDays\[day\]\);/, 'den v mudrlant.mystery = hráno v ten den');
    // Dnešní tip v archivu nejde na server: submitMysteryTip předá tip archivu dřív, než cokoli uloží
    assert.match(app, /if \(view\.archive\) \{ submitArchiveMysteryTip\(\{ text, choice \}\); return; \}\n\s+const state = loadMystery\(\);/);
});
