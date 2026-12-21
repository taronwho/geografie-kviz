// Kvíz dne v Archivu denních her (přání hráče 21. 12. 2026: „Proč není v archivu kvíz dne?“), minulé dny od 23. 11. 2026 (dnes-archiv.js).
// Hraje se stejných 10 otázek jako ten den: otázky uložené na serveru (jen se čtou, nic se neukládá), jinak ze semínka dne a dat, jak
// vypadala ten den (app.js quizPick). Jako běžný Kvíz dne: výběr z možností, čas, nápovědy, parťák jednou za kvíz. Pokus je ale jen
// v paměti: nic na server (daily_quiz_*, uložení otázky), nic do mudrlant.dailyQuiz, do série, pořadí, Hnízda, odznaků, cílů ani statistik.
// XP jen přes archiv (dnes-archiv.js finish): půlka základu = XP za odpovědi + 30 za dokončení, bez série a bonusu za kvíz bez chyby,
// nejvýš 5 her s XP za den. Porovnání: pořadí toho dne ze serveru (daily_quiz_board a daily_quiz_friends jen čtou, přihlášený hráč
// a posledních 30 dní) s výsledkem z archivu na místě, kam by ten den patřil. Čistá logika a HTML bez DOMu, napojení je v app.js.
// Testy: tests/daily-quiz-archiv.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./daily-quiz.js') : root.MudrlantDailyQuiz);
    if (isNode) module.exports = api;
    else root.MudrlantDailyQuizArchiv = api;
})(typeof self !== 'undefined' ? self : this, (Q) => {
    'use strict';
    // Pořadí Kvízu dne server ukáže jen za posledních 30 dní (daily_quiz_board, daily_quiz_friends)
    const RANK_DAYS = 30;
    const OWNER = 'archiv';

    // Pokus z archivu: jako pokus z daily-quiz.js, s příznakem archive (app.js ho neukládá ani neposílá)
    const newAttempt = (day) => ({ ...Q.newAttempt(day, OWNER), archive: true });
    const isArchive = (attempt) => Boolean(attempt && attempt.archive === true);
    // Základ XP jako v běžném Kvízu dne ten den, bez série a bonusu: XP za odpovědi (u každé odpovědi uložené v xp) + za dokončení
    const baseXp = (attempt) => (attempt && Array.isArray(attempt.results) ? attempt.results : [])
        .reduce((sum, row) => sum + Math.max(0, Math.floor(Number(row && row.xp) || 0)), 0) + Q.COMPLETE_XP;
    // Krátký záznam do mudrlant.archiv („9/10 · 36 bodů“)
    const note = (summary) => `${summary.correct}/${Q.QUESTIONS} · ${Q.pointsWord(summary.score)}`;
    // Pořadí toho dne jde načíst (posledních 30 dní, dnešek do archivu nepatří)
    const rankOpen = (day, today) => Q.isDay(day) && Q.isDay(today) && day < today && day >= Q.addDays(today, -RANK_DAYS);

    // Řádek mého výsledku z archivu v pořadí (me = profil hráče jako meRow v app.js)
    const myRow = (summary, me = {}) => ({ ...me, me: true, score: summary.score, correct: summary.correct, time_ms: summary.time_ms });
    // Lepší výsledek: víc bodů, při shodě rychlejší čas (jako pořadí na serveru)
    const better = (a, b) => a.score > b.score || (a.score === b.score && a.time_ms < b.time_ms);
    // Místo jako rank() na serveru: 1 + počet lepších (stejné body i čas = stejné místo)
    const reRank = (rows) => rows.map(row => ({ ...row, rank: 1 + rows.filter(other => better(other, row)).length }));
    const sorted = (rows) => rows.slice().sort((a, b) => b.score - a.score || a.time_ms - b.time_ms);
    // Místo výsledku z archivu mezi hráči toho dne. Můj skutečný výsledek z toho dne (board.me) se nepočítá, archiv ho nahrazuje.
    // board.top je začátek pořadí: když jsou všichni v něm lepší a hráčů je víc, přesné místo neznáme (beyond = kolik jich je před ním).
    // null = pořadí není (načítá se, nepodařilo se)
    const placeOf = (board, summary) => {
        if (!board || !Array.isArray(board.top)) return null;
        const others = board.top.filter(row => !row.me);
        const mine = myRow(summary);
        const total = Math.max(others.length, (Number(board.total) || 0) - (board.me ? 1 : 0)) + 1;
        const ahead = others.filter(row => better(row, mine)).length;
        const beyond = ahead === others.length && total - 1 > others.length;
        return { rank: beyond ? null : ahead + 1, total, beyond: beyond ? others.length : 0, real: board.me ? board.me.rank : null };
    };
    // Pořadí dne s mým řádkem z archivu na jeho místě (bez mého skutečného řádku z toho dne); mimo začátek pořadí se řádek nepřidá
    const boardWith = (board, summary, me = {}) => {
        if (!board || !Array.isArray(board.top)) return board;
        const place = placeOf(board, summary);
        const others = board.top.filter(row => !row.me);
        const top = place.beyond ? others : reRank(sorted([...others, myRow(summary, me)]));
        return { ...board, top, me: null, total: place.total };
    };
    const friendsWith = (friends, summary, me = {}) => {
        if (!friends || !Array.isArray(friends.rows)) return friends;
        return { ...friends, rows: reRank(sorted([...friends.rows.filter(row => !row.me), myRow(summary, me)])) };
    };
    const playersWord = (n) => `${n} ${n === 1 ? 'hráče' : 'hráčů'}`;
    // Věta nad pořadím: kam by výsledek z archivu ten den patřil (a jaké místo hráč měl, když ten den opravdu hrál)
    const placeText = (place) => {
        if (!place) return '';
        const real = place.real ? ` V ten den: ${place.real}. místo.` : '';
        if (place.total <= 1) return 'Ten den Kvíz dne nikdo jiný nedohrál.';
        if (place.beyond) return `Tvůj výsledek by ten den byl až za ${place.beyond}. místem z ${playersWord(place.total)}.${real}`;
        return `Tvůj výsledek by ten den stačil na ${place.rank}. místo z ${playersWord(place.total)}.${real}`;
    };

    // --- Výsledek hry z archivu (HTML; h = pomocné funkce z app.js: avatarHtml, topicIcon, xpLine, meRow) ---
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const art = (name, cls) => `<img src="icons/topics/${name}.webp" alt="" class="${cls} shrink-0 object-contain drop-shadow-sm">`;
    const SECONDARY = 'flex min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-4 py-2.5 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100';
    const HOME = 'flex min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl btn-3d bg-brand-700 px-4 py-3 text-base font-black text-white';
    const NOTE = 'rounded-2xl bg-white px-3 py-3 text-center text-sm font-semibold text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300';
    // view = { day, summary, xp ({ total, parts, note } z archivu), guest (bez přihlášení), old (starší než 30 dní), ranking ({ tab, board, friends }), place }
    const resultHtml = ({ day, summary, xp = null, guest = false, old = false, ranking = null, place = null }, h) => {
        const bits = Q.bitsOf(summary.bitmap, summary.answered);
        const grid = bits.map((bit, index) => `<span class="h-5 w-5 rounded-md ${bit === true ? 'bg-emerald-400' : bit === false ? 'bg-rose-400' : 'bg-white/25'}" title="${index + 1}. otázka: ${bit === true ? 'správně' : bit === false ? 'špatně' : 'bez odpovědi'}"></span>`).join('');
        const right = bits.map((bit, index) => (bit ? index + 1 : null)).filter(Boolean);
        const gridLabel = `Správně: ${right.length ? `${right.join(', ')}. otázka` : 'žádná otázka'}`;
        const xpHtml = xp && xp.total ? h.xpLine(xp) : xp && xp.note ? `<p data-archiv-note class="mt-2 text-[12px] font-semibold text-white/90">${esc(xp.note)}</p>` : '';
        const others = guest ? `<p data-quiz-archiv-others class="${NOTE}">Po přihlášení uvidíš, jak ten den hráli ostatní.</p>`
            : old ? `<p data-quiz-archiv-others class="${NOTE}">Pořadí Kvízu dne je jen za posledních ${RANK_DAYS} dní.</p>`
                : `${place ? `<p data-quiz-place class="px-1 text-[13px] font-bold leading-snug text-slate-700 dark:text-slate-200">${esc(placeText(place))}</p>` : ''}${ranking ? Q.rankingHtml({ ...ranking, archive: true }, h) : ''}`;
        return `
            <div id="quiz-result" data-quiz-archiv="${esc(day)}" class="fade-in flex min-h-full w-full flex-col gap-3 bg-slate-50 p-4 pb-6 dark:bg-slate-900">
                <div data-quiz-card class="rounded-[1.5rem] bg-gradient-to-br from-brand-600 to-brand-900 p-4 text-center text-white shadow-lg">
                    ${art(`sova-${Q.poseFor(summary.correct)}`, 'mx-auto -mt-1 h-20 w-20')}
                    <p class="mt-1 text-xs font-black uppercase tracking-widest text-white/80">Archiv · Kvíz dne · ${esc(Q.formatDay(day, true))}</p>
                    <p data-quiz-score class="mt-0.5 text-4xl font-black tabular-nums">${esc(Q.pointsWord(summary.score))}</p>
                    <p data-quiz-correct class="mt-0.5 text-sm font-bold text-white/90">${summary.correct}/${Q.QUESTIONS} správně · čas ${esc(Q.formatTime(summary.time_ms))}</p>
                    <div data-quiz-grid role="img" aria-label="${esc(gridLabel)}" class="mt-2.5 flex justify-center gap-1">${grid}</div>
                    ${xpHtml}
                </div>
                ${others}
                <div class="sticky bottom-0 z-10 -mx-4 -mb-6 mt-auto flex gap-2 bg-slate-50/95 px-4 pb-6 pt-2 backdrop-blur dark:bg-slate-900/95">
                    <button type="button" data-action="archiv-back" data-archiv-day="${esc(day)}" class="${SECONDARY}"><i data-lucide="calendar-range" class="h-4 w-4 shrink-0"></i> Archiv</button>
                    <button type="button" data-action="quiz-home" class="${HOME}"><i data-lucide="house" class="h-5 w-5"></i> Zpět domů</button>
                </div>
            </div>`;
    };

    return { RANK_DAYS, OWNER, newAttempt, isArchive, baseXp, note, rankOpen, myRow, placeOf, boardWith, friendsWith, placeText, resultHtml };
});
