// Pořadí dne v minihrách dne: Řazení dne (sorting.js, počet pokusů do správného pořadí), Skládačka dne (puzzle.js, počet tahů)
// a Váhy dne (vahy.js rankValue: odchylka, zkušební zvážení a čas v jednom čísle, varianta s nejlepší možnou odchylkou dne).
// Stejně jako u ostatních denních her: přihlášený hráč po dohrání (i při opětovném otevření hotové hry) pošle výsledek na server
// (blok 53 v supabase/schema.sql, social.js minigameSubmit; jeden výsledek na hráče a den, první platí, den počítá server) a ve výsledku
// uvidí pruh „3. místo z 12 · napoprvé 40 %“ (vzhled jako pruh Řetězovky) s tlačítkem Pořadí: okno s nejlepšími hráči a přáteli
// (záložky Všichni / Přátelé jako u Kvízu dne, moje řádka zvýrazněná). Pořadí je jen mezi hráči stejné varianty: u Skládačky stejný
// obrázek (bez internetu se místo fotky nebo vlajky skládá obrys, ten není stejně těžký), u Řazení stejná vlastnost; ostatní se jen spočítají.
// Nepřihlášený hráč vidí výzvu k přihlášení; databáze bez bloku 53 (starší schéma) srovnání neukáže vůbec.
// Hádanky dne Hádej, co jsem a Hádej, kde jsem (hadej.js rankValue): vyřešené před nevyřešeným, pak body (otázky a tipy), pak čas, varianta
// je věc nebo místo dne (Q…); „napoprvé“ je u nich vyřešeno.
// Archiv denních her (dnes-archiv.js): minulý den jen čte pořadí toho dne (sync s archive: true nic neposílá), pruh ukáže, jak hráli ostatní.
// Čistá logika a HTML nahoře (testy v Node: tests/minigame-rank.test.js), napojení na server a okno v createController.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./medaile.js') : root.MudrlantMedaile);
    if (isNode) module.exports = api;
    else root.MudrlantMinigameRank = api;
})(typeof self !== 'undefined' ? self : this, (Medaile) => {
    'use strict';
    const plural = (count, one, few, many) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const playersWord = (count) => plural(count, 'hráč', 'hráči', 'hráčů');
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    // Váhy dne: rozklad hodnoty pro pořadí (odchylka v procentech česky jako vahy.js, počet zvážení, sekundy)
    const VAHY_VARIANT = /^[a-z0-9-]{1,30}:[0-9]{1,5}$/;
    const percentOf = (n) => {
        const pct = Math.floor(Number(n) / 10000) / 100;
        return `${pct.toFixed(pct < 1 ? 2 : 1).replace('.', ',')}\u00a0%`;
    };
    const weighingsOf = (n) => Math.floor(Number(n) / 1000) % 10;
    const secondsOf = (n) => Number(n) % 1000;
    // Hádanky dne: value = (nevyřešeno ? 1 000 000 : 0) + body × 1000 + sekundy (hadej.js rankValue, blok 90). Nula sekund = čas se
    // nezměřil (chyba do 23. 12. 2026, hadej-co-ui.js pauseClock), v pořadí se neukazuje
    const HADEJ_UNSOLVED = 1000000;
    const hadejSolved = (n) => Number(n) < HADEJ_UNSOLVED;
    const hadejPoints = (n) => Math.floor((Number(n) % HADEJ_UNSOLVED) / 1000);
    const hadej = (id, title, word, firstLong, other, login) => ({
        id, title, min: 0, max: 1999999, best: null, variant: /^Q[0-9]{1,10}$/,
        word: (n) => (hadejSolved(n) ? word(hadejPoints(n)) : 'nevyřešeno'), cell: (n) => (hadejSolved(n) ? word(hadejPoints(n)) : 'nevyřešeno'),
        sub: (n) => (secondsOf(n) ? `${secondsOf(n)} s` : ''), isBest: (n) => hadejSolved(n), bestShown: (n) => hadejSolved(n), first: 'vyřešilo', firstLong, other, login
    });

    // Hry: meze hodnot stejné jako na serveru (minigame_results_values), nejlepší možný výsledek (best) a texty
    // Skládačka dne: podoba hry je ve variantě (puzzle.js DAILY_FORMATS). Bez chyby = z dílků tolik tahů, kolik je dílků; při prohazování
    // nejvýš o jeden méně, než je čtverců (jako minigame_is_best na serveru, schéma 112)
    const PUZZLE_VARIANT = /^[a-z]{1,12}(?:-d25|-z16|-z25)?:Q\d{1,12}$/;
    const puzzleForm = (variant) => { const [, kind, size] = /-([dz])(16|25):/.exec(String(variant || '')) || []; return { swap: kind === 'z', size: Number(size) || 16 }; };
    const puzzlePar = (variant) => { const { swap, size } = puzzleForm(variant); return swap ? size - 1 : size; };
    const GAMES = {
        sorting: {
            id: 'sorting', title: 'Řazení dne', min: 1, max: 200, best: 1, variant: /^[a-z0-9-]{1,40}$/,
            word: (n) => plural(n, 'pokus', 'pokusy', 'pokusů'), first: 'napoprvé', firstLong: 'Seřadilo napoprvé',
            other: 'jiná vlastnost', login: 'Po přihlášení uvidíš své pořadí dne a kolik hráčů seřadilo karty napoprvé.'
        },
        puzzle: {
            id: 'puzzle', title: 'Skládačka dne', min: 1, max: 2000, best: null, variant: PUZZLE_VARIANT,
            minOf: (variant) => (puzzleForm(variant).swap ? 1 : puzzleForm(variant).size), isBest: (n, variant) => n <= puzzlePar(variant),
            word: (n) => plural(n, 'tah', 'tahy', 'tahů'), first: (variant) => (puzzleForm(variant).swap ? `do ${puzzlePar(variant)} tahů` : 'bez chyby'), firstLong: 'Složilo bez chybného tahu',
            other: 'jiný obrázek, třeba obrys místo fotky', login: 'Po přihlášení uvidíš své pořadí dne a kolik hráčů složilo obrázek bez chybného tahu.'
        },
        // Váhy dne: value = (odchylka v setinách procenta × 10 + zvážení) × 1000 + sekundy (vahy.js rankValue, blok 87), varianta
        // 'vlastnost:nejlepší odchylka'; Trefa = nejvýš o 0,2 procentního bodu horší než nejlepší možná (jako minigame_is_best)
        vahy: {
            id: 'vahy', title: 'Váhy dne', min: 0, max: 100003999, best: null, variant: /^[a-z0-9-]{1,30}:[0-9]{1,5}$/,
            word: (n) => `odchylka ${percentOf(n)}`, cell: (n) => percentOf(n), sub: (n) => `${plural(weighingsOf(n), 'zvážení', 'zvážení', 'zvážení')} · ${secondsOf(n)} s`,
            isBest: (n, variant) => VAHY_VARIANT.test(String(variant || '')) && Math.floor(n / 10000) <= Number(String(variant).split(':')[1]) + 20,
            first: 'Trefa', firstLong: 'Trefilo', other: 'jiná sada karet',
            login: 'Po přihlášení uvidíš své pořadí dne a kolik hráčů váhu trefilo.'
        },
        'hadej-co': hadej('hadej-co', 'Hádej, co jsem', (n) => plural(n, 'bod', 'body', 'bodů'), 'Uhodlo', 'jiná věc dne',
            'Po přihlášení uvidíš své pořadí dne a kolik hráčů věc uhodlo.'),
        'hadej-kde': hadej('hadej-kde', 'Hádej, kde jsem', (n) => plural(n, 'tip', 'tipy', 'tipů'), 'Našlo', 'jiné místo dne',
            'Po přihlášení uvidíš své pořadí dne a kolik hráčů místo našlo.')
    };
    const DIALOG_TITLE = 'Pořadí dne';
    const SECONDARY = 'flex min-w-0 items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-2 py-2.5 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100';

    // Výsledek k odeslání: { value, variant } v mezích hry, jinak null (starý záznam bez vlastnosti, nesmyslné číslo)
    const submission = (game, result) => {
        const spec = GAMES[game];
        if (!spec || !result) return null;
        const value = Math.floor(Number(result.value));
        const variant = String(result.variant || '');
        if (!Number.isFinite(value) || value < spec.min || !spec.variant.test(variant) || (spec.minOf && value < spec.minOf(variant))) return null;
        return { value: Math.min(spec.max, value), variant };
    };
    // Varianta Skládačky dne: 'flag:Q…' (16 dílků), 'flag-d25:Q…' (25 dílků), 'flag-z16:Q…' a 'flag-z25:Q…' (prohazování)
    const puzzleVariant = (variant, id, { size = 16, mode = 'jigsaw' } = {}) => `${variant}${mode === 'swap' ? `-z${size}` : size === 16 ? '' : `-d${size}`}:${id}`;

    // Shrnutí pro pruh i okno: „3. místo z 12 · napoprvé 40 % · nejlepší 1 pokus“
    const summary = (game, board, { me = true } = {}) => {
        const spec = GAMES[game];
        const parts = [];
        if (me && board.me && board.me.rank) parts.push(`${board.me.rank}. místo z ${board.players}`);
        else parts.push(playersWord(board.players));
        parts.push(`${typeof spec.first === 'function' ? spec.first(board.variant || (board.me && board.me.variant) || '') : spec.first} ${board.first_pct} %`);
        if ((board.best || (board.best === 0 && spec.isBest)) && (!spec.bestShown || spec.bestShown(board.best))) parts.push(`nejlepší ${spec.word(board.best)}`);
        return parts;
    };
    const otherNote = (game, count) => (count ? `Mimo toto pořadí (${GAMES[game].other}): ${playersWord(count)}.` : '');

    // Pruh ve výsledku: state = { board } (null = načítá se, false = nedostupné), guest (nepřihlášený), canLogin; '' = nic (starší databáze)
    const ARCHIVE_LOGIN = 'Po přihlášení uvidíš, jak ten den hráli ostatní.';
    const stripHtml = ({ game, board, guest = false, canLogin = false, missing = false, archive = false }) => {
        const spec = GAMES[game];
        if (!spec || missing) return '';
        let body;
        if (guest) {
            if (!canLogin) return '';
            body = `<p class="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(archive ? ARCHIVE_LOGIN : spec.login)}</p><button type="button" data-action="mg-rank-login" class="${SECONDARY} shrink-0"><i data-lucide="log-in" class="h-4 w-4"></i> Přihlásit se</button>`;
        } else if (board === null || board === undefined) body = '<p class="min-w-0 flex-1 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Načítám pořadí dne…</p>';
        else if (board === false) body = '<p class="min-w-0 flex-1 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Pořadí dne teď není k dispozici.</p>';
        else if (archive && !board.players) body = '<p data-mg-summary class="min-w-0 flex-1 text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Ten den nikdo z hráčů nehrál.</p>';
        else {
            const [first, ...rest] = summary(game, board);
            const lead = board.me && board.me.rank ? `<b class="text-slate-900 dark:text-white">${esc(first)}</b>` : esc(first);
            body = `<p data-mg-summary class="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${lead}${rest.map(part => ` · ${esc(part)}`).join('')}</p>
                <button type="button" data-action="mg-rank-open" data-game="${game}" class="${SECONDARY} shrink-0"><i data-lucide="list-ordered" class="h-4 w-4"></i> Pořadí</button>`;
        }
        return `<section data-mg-rank="${game}" class="flex shrink-0 items-center gap-2 rounded-2xl bg-white px-3 py-1.5 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700/70">${body}</section>`;
    };

    // Řádek pořadí (jako v okně pořadí Řetězovky): místo (1. až 3. medaile z medaile.js), obrázek, přezdívka, výsledek; moje řádka zvýrazněná
    const isBest = (game, value, variant) => (GAMES[game].isBest ? GAMES[game].isBest(value, variant) : value === GAMES[game].best);
    const cellText = (game, value) => (GAMES[game].cell ? GAMES[game].cell(value) : GAMES[game].word(value));
    const rowHtml = (game, row, h, variant) => `
        <li data-mg-row="${esc(row.id)}" class="flex min-h-[2rem] items-center gap-2 rounded-xl px-1.5 py-0.5 ${row.me ? 'bg-gold-50 ring-1 ring-gold-300 dark:bg-gold-950/50 dark:ring-gold-700' : ''}">
            <span class="w-6 shrink-0 text-center text-[12px] font-black text-slate-500 dark:text-slate-400">${Medaile ? Medaile.html(row.rank, { me: row.me }) : `${row.rank}.`}</span>
            ${h && h.avatarHtml ? h.avatarHtml(row, 'h-6 w-6 text-xs', !row.me) : ''}
            <span data-player-name class="min-w-0 flex-1 wrap-anywhere text-[13px] font-bold leading-tight text-slate-800 dark:text-slate-100">${esc(row.display_name || 'Hráč')}${row.me ? ' (ty)' : ''}</span>
            <span class="shrink-0 text-right text-[13px] font-black leading-tight text-slate-700 dark:text-slate-200">${esc(isBest(game, row.value, variant) ? `${cellText(game, row.value)} ✓` : cellText(game, row.value))}${GAMES[game].sub && GAMES[game].sub(row.value) ? `<span class="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">${esc(GAMES[game].sub(row.value))}</span>` : ''}</span>
        </li>`;
    const note = (text) => `<p class="rounded-2xl bg-white px-3 py-3 text-center text-sm font-semibold text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-400">${esc(text)}</p>`;
    // Okno pořadí: záložky Všichni / Přátelé (jako Kvíz dne), shrnutí, seznam, poznámka o jiné variantě (zavírá se křížkem v nadpisu okna,
    // ať se deset řádek vejde i na 360×640)
    const dialogHtml = ({ game, tab = 'all', board, friends, archive = false }, h) => {
        const spec = GAMES[game];
        const toggle = (id, label) => `<button type="button" role="tab" data-mg-tab="${id}" aria-selected="${tab === id}" class="flex min-h-[2.5rem] flex-1 items-center justify-center rounded-xl px-2 text-[13px] font-black ${tab === id ? 'btn-3d bg-brand-700 text-white' : 'text-slate-600 dark:text-slate-300'}">${label}</button>`;
        let body;
        let other = 0;
        // Varianta, ve které se pořadí ukazuje (moje): podle ní Váhy poznají Trefu
        const variant = board && board.me ? board.me.variant : null;
        if (tab === 'friends') {
            if (friends === null || friends === undefined) body = note('Načítám přátele…');
            else if (!friends) body = note('Přátele se teď nepodařilo načíst.');
            else {
                other = friends.other;
                const list = friends.rows.length ? `<ol class="flex flex-col gap-0.5">${friends.rows.map(row => rowHtml(game, row, h, variant)).join('')}</ol>` : '';
                if (!friends.friends) body = note('Zatím nemáš přátele. Najdeš je na záložce Soupeři: u Přátel klepni na plus.');
                else if (!friends.rows.some(row => !row.me)) body = `${list}${note(archive ? 'Z přátel ten den nikdo nehrál.' : 'Z přátel dnes ještě nikdo nehrál.')}`;
                else body = list;
            }
        } else if (board === null || board === undefined) body = note('Načítám pořadí…');
        else if (!board) body = note('Pořadí se teď nepodařilo načíst.');
        else {
            other = board.other;
            const mine = board.me && board.me.rank && !board.top.some(row => row.me)
                ? `<li aria-hidden="true" class="text-center text-sm font-black leading-none text-slate-400">⋯</li>${rowHtml(game, { ...(h && h.meRow ? h.meRow : {}), id: 'me', rank: board.me.rank, value: board.me.value, me: true }, h, variant)}` : '';
            body = board.top.length ? `<ol class="flex flex-col gap-0.5">${board.top.map(row => rowHtml(game, row, h, variant)).join('')}${mine}</ol>` : note(archive ? 'Ten den nikdo z hráčů nehrál.' : 'Zatím nikdo nedohrál. Budeš první!');
        }
        const head = board ? `${summary(game, board, { me: false }).join(' · ')}` : '';
        return `
            <div data-mg-dialog="${game}" class="flex flex-col gap-2">
                <p class="text-[13px] font-semibold text-slate-600 dark:text-slate-300">${esc(spec.title)}${head ? ` · ${esc(head)}` : ''}</p>
                <div role="tablist" class="flex gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">${toggle('all', 'Všichni')}${toggle('friends', 'Přátelé')}</div>
                <div data-mg-list>${body}</div>
                ${other ? `<p data-mg-other class="text-[12px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${esc(otherNote(game, other))}</p>` : ''}
            </div>`;
    };

    // --- Napojení (prohlížeč) ---
    // deps: social (minigameSubmit/Board/Friends), auth, signedUser, startLogin, showDialog, renderIcons, avatarHtml, meRow, appContent,
    // touchTip (otevřené okno pořadí: tip Pořadí v Minihrách dne už není potřeba)
    const REFRESH_MS = 20000;
    const createController = (deps) => {
        const views = {}; // game → { day, board, friends, tab, sent, missing, at, busy }
        const ranked = () => Boolean(deps.social && deps.social.minigameBoard && deps.auth && deps.auth.isConfigured() && deps.signedUser());
        const canLogin = () => Boolean(deps.social && deps.auth && deps.auth.isConfigured()) && !deps.signedUser();
        const viewFor = (game, day) => {
            const user = deps.signedUser();
            const owner = user ? user.id : '';
            if (!views[game] || views[game].day !== day || views[game].owner !== owner) views[game] = { day, owner, board: null, friends: null, tab: 'all', sent: false, missing: false, at: 0, busy: null, archive: false };
            return views[game];
        };
        const helpers = () => ({ avatarHtml: deps.avatarHtml, meRow: deps.meRow ? deps.meRow() : {} });
        // archive = minulý den z archivu: jen čtení, výsledek se neposílá
        const strip = (game, day, { archive = false } = {}) => {
            if (!GAMES[game] || !DAY.test(String(day || ''))) return '';
            if (!ranked()) return stripHtml({ game, guest: true, canLogin: canLogin(), archive });
            const view = viewFor(game, day);
            if (archive) view.archive = true;
            return stripHtml({ game, board: view.board, missing: view.missing, archive: view.archive });
        };
        const dialogOpen = () => { const overlay = typeof document !== 'undefined' ? document.getElementById('dialog-overlay') : null; return Boolean(overlay && overlay.dataset.title === DIALOG_TITLE && overlay.querySelector('[data-mg-dialog]')); };
        const repaint = (game, day) => {
            const el = deps.appContent && deps.appContent.querySelector(`[data-mg-rank="${game}"]`);
            if (el) {
                const html = strip(game, day, { archive: Boolean(views[game] && views[game].archive) });
                if (html) { el.outerHTML = html; const fresh = deps.appContent.querySelector(`[data-mg-rank="${game}"]`); if (fresh) deps.renderIcons(fresh); } else el.remove();
            }
            const overlay = dialogOpen() ? document.querySelector(`#dialog-overlay [data-mg-dialog="${game}"]`) : null;
            if (overlay) showRanking(game);
        };
        // Odeslání (jednou za den a hru; server přijme jen první výsledek) a načtení pořadí; volá se při každém zobrazení výsledku
        const sync = (game, day, result, { archive = false } = {}) => {
            if (!GAMES[game] || !DAY.test(String(day || '')) || !ranked()) return Promise.resolve();
            const view = viewFor(game, day);
            // Archiv: nic se neposílá (do pořadí dne se počítá jen hra v ten den), jen se načte pořadí
            if (archive) { view.archive = true; view.sent = true; }
            if (view.missing) return Promise.resolve();
            if (view.busy) return view.busy;
            if (view.sent && view.board && Date.now() - view.at < REFRESH_MS) return Promise.resolve();
            view.busy = (async () => {
                const sending = !view.sent ? submission(game, result) : null;
                if (sending) {
                    try {
                        const saved = await deps.social.minigameSubmit(game, day, sending.value, sending.variant);
                        if (saved === null) { view.missing = true; return; }
                        view.sent = true;
                    } catch (error) { /* bez spojení: zkusí se při dalším otevření výsledku */ }
                }
                const [board, friends] = await Promise.all([
                    deps.social.minigameBoard(game, day).catch(() => false),
                    deps.social.minigameFriends(game, day).catch(() => false)
                ]);
                if (board === null || friends === null) { view.missing = true; return; }
                view.board = board || false;
                view.friends = friends || false;
                view.at = Date.now();
            })().finally(() => { view.busy = null; if (views[game] === view) repaint(game, day); });
            return view.busy;
        };
        const showRanking = (game) => {
            const view = views[game];
            if (!view || !deps.showDialog) return;
            deps.showDialog(DIALOG_TITLE, dialogHtml({ game, tab: view.tab, board: view.board, friends: view.friends, archive: view.archive }, helpers()), {
                onClick: (event) => {
                    const tab = event.target.closest('[data-mg-tab]');
                    if (!tab) return;
                    view.tab = tab.dataset.mgTab === 'friends' ? 'friends' : 'all';
                    showRanking(game);
                }
            });
            if (deps.renderIcons) deps.renderIcons(document.getElementById('dialog-overlay'));
            if (deps.touchTip) deps.touchTip('minigameRank');
        };
        const actions = {
            'mg-rank-open': (button) => { if (GAMES[button.dataset.game] && views[button.dataset.game]) showRanking(button.dataset.game); },
            'mg-rank-login': () => { if (deps.startLogin) deps.startLogin(); }
        };
        return { actions, strip, sync, debug: () => views };
    };

    return { GAMES, DIALOG_TITLE, submission, puzzleVariant, summary, otherNote, stripHtml, rowHtml, dialogHtml, createController };
});
