// Pořadí dne v Tajemné otázce (docs/sovicka/153-poradi-tajemne.md): ve výsledku je „3. místo z 12 hráčů“, kolik hráčů uhodlo a tlačítko
// Pořadí, které otevře okno se záložkami Všichni / Přátelé jako u ostatních her dne. V pořadí jsou hráči, kteří uhodli: víc bodů je výš,
// při stejném počtu bodů rozhoduje dřívější čas (server mystery_board, místo je i v mystery_stats, schéma 122). Bez schématu 122 zůstává
// dřívější seznam přátel přímo ve výsledku (mystery.js statsHtml).
// Čisté HTML nahoře (testy v Node: tests/mystery-poradi.test.js), napojení na server a okno v createController.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./medaile.js') : root.MudrlantMedaile);
    if (isNode) module.exports = api;
    else root.MudrlantMysteryPoradi = api;
})(typeof self !== 'undefined' ? self : this, (Medaile) => {
    'use strict';
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const pointsWord = (n) => `${n} ${n === 1 ? 'bod' : n >= 2 && n <= 4 ? 'body' : 'bodů'}`;
    const TITLE = 'Pořadí dne';
    const TOP = 10;
    const REFRESH_MS = 20000;
    const RULE = 'Výš je víc bodů, při shodě dřívější čas uhodnutí.';
    const ofPlayers = (n) => (n === 1 ? 'z 1 hráče' : `z ${n} hráčů`);

    // Umí server pořadí (schéma 122)? Jen pak se ukáže místo a tlačítko
    const available = (stats) => Boolean(stats && !stats.hidden && stats.ranked && stats.players);
    // Moje místo slovy; '' = neuhodl jsem nebo ten den nehrál. Jediný hráč dne nemá s kým soutěžit
    const placeText = (stats, { past = false } = {}) => {
        if (!available(stats) || !stats.rank) return '';
        if (stats.players === 1) return past ? 'Jediný výsledek dne' : 'Zatím jediný výsledek';
        return `${stats.rank}. místo ${ofPlayers(stats.players)}`;
    };

    // Obsah oddílu Jak si vedli ostatní: line = „Uhodlo 34 % hráčů, nejrychlejší v 0:12, …“ (skládá mystery.js)
    // Medaile je ve span, protože .medaile se sama vystředí a v řádku by odskočila od levého kraje
    const bandHtml = ({ stats, friends, line, past = false }) => {
        const place = placeText(stats, { past });
        const medal = place && stats.players > 1 && stats.rank <= 3 && Medaile ? `<span class="shrink-0">${Medaile.html(stats.rank, { cls: 'h-7 w-7' })}</span> ` : '';
        const mates = place && friends && friends.rank && Array.isArray(friends.rows) && friends.rows.length > 1
            ? `<p data-mystery-friend-rank class="text-[13px] font-bold leading-snug text-violet-800 dark:text-violet-200">Mezi přáteli ${friends.rank}. z ${friends.rows.length}</p>` : '';
        return `
            <div data-mystery-rank class="flex items-center gap-3">
                <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                    ${place ? `<p data-mystery-place class="flex items-center gap-1.5 text-[17px] font-black leading-snug text-slate-900 dark:text-white">${medal}<span>${esc(place)}</span></p>${mates}` : ''}
                    <p data-mystery-community class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(line)}</p>
                </div>
                <button type="button" data-action="mystery-rank-open" class="flex min-h-[2.75rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-3 py-2.5 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="list-ordered" class="h-4 w-4"></i> Pořadí</button>
            </div>`;
    };

    // Řádek: místo (1. až 3. medaile), obrázek, přezdívka, body a pod nimi s kolikátou nápovědou a kdy hráč uhodl
    const rowHtml = (row, h) => `
        <li data-mystery-row="${esc(row.id)}" class="flex min-h-[2rem] items-center gap-2 rounded-xl px-1.5 py-0.5 short:min-h-0 short:py-0 ${row.me ? 'bg-gold-50 ring-1 ring-gold-300 dark:bg-gold-950/50 dark:ring-gold-700' : ''}">
            <span class="w-6 shrink-0 text-center text-[12px] font-black text-slate-500 dark:text-slate-400">${!row.solved ? '–' : Medaile ? Medaile.html(row.rank, { me: row.me }) : `${row.rank}.`}</span>
            ${h && h.avatarHtml ? h.avatarHtml(row, 'h-6 w-6 text-xs', !row.me) : ''}
            <span data-player-name class="min-w-0 flex-1 wrap-anywhere text-[13px] font-bold leading-tight text-slate-800 dark:text-slate-100">${esc(row.display_name || 'Hráč')}${row.me ? ' (ty)' : ''}</span>
            <span class="shrink-0 text-right text-[13px] font-black leading-tight text-slate-700 dark:text-slate-200">${row.solved
                ? `${esc(pointsWord(row.points))}<span class="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">${row.clues}. nápověda${row.solved_at ? `, v ${esc(row.solved_at)}` : ''}</span>`
                : '<span class="text-[12px] font-semibold text-slate-500 dark:text-slate-400">neuhodnuto</span>'}</span>
        </li>`;
    const note = (text) => `<p class="rounded-2xl bg-white px-3 py-3 text-center text-sm font-semibold text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-400">${esc(text)}</p>`;
    // board / friends: null = načítá se, false = nedostupné
    const dialogHtml = ({ tab = 'all', board, friends, past = false }, h) => {
        const toggle = (id, label) => `<button type="button" role="tab" data-mystery-tab="${id}" aria-selected="${tab === id}" class="flex min-h-[2.5rem] flex-1 items-center justify-center rounded-xl px-2 text-[13px] font-black ${tab === id ? 'btn-3d bg-brand-700 text-white' : 'text-slate-600 dark:text-slate-300'}">${label}</button>`;
        const list = (rows, tail = '') => `<ol class="flex flex-col gap-0.5 short:gap-px">${rows.map(row => rowHtml(row, h)).join('')}${tail}</ol>`;
        let body;
        if (tab === 'friends') {
            if (friends === null || friends === undefined) body = note('Načítám přátele');
            else if (!friends || friends.hidden) body = note('Přátele se teď nepodařilo načíst.');
            else if (!friends.friends) body = note('Zatím nemáš přátele. Najdeš je na záložce Soupeři: u Přátel klepni na plus.');
            else if (!friends.rows.some(row => !row.me)) body = `${friends.rows.length ? list(friends.rows) : ''}${note(past ? 'Z přátel ten den nikdo nehrál.' : 'Z přátel dnes ještě nikdo nehrál.')}`;
            else body = list(friends.rows);
        } else if (board === null || board === undefined) body = note('Načítám pořadí');
        else if (!board || board.hidden) body = note('Pořadí se teď nepodařilo načíst.');
        else if (!board.top.length) body = note(past ? 'Ten den nikdo neuhodl.' : 'Zatím nikdo neuhodl.');
        else {
            const mine = board.me && !board.top.some(row => row.me)
                ? `<li aria-hidden="true" class="text-center text-sm font-black leading-none text-slate-400">⋯</li>${rowHtml({ ...(h && h.meRow ? h.meRow : {}), id: 'me', ...board.me, me: true }, h)}` : '';
            body = list(board.top, mine);
        }
        const head = board && !board.hidden && board.players ? ` · uhodlo ${board.solved} ${ofPlayers(board.players)}` : '';
        return `
            <div data-mystery-dialog class="flex flex-col gap-2">
                <p data-mystery-dialog-head class="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Tajemná otázka${esc(head)}</p>
                <div role="tablist" class="flex gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">${toggle('all', 'Všichni')}${toggle('friends', 'Přátelé')}</div>
                <div data-mystery-list>${body}</div>
                <p class="text-[12px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${RULE}</p>
            </div>`;
    };

    // --- Napojení (prohlížeč) ---
    // deps: social (mysteryBoard), getView (otevřená otázka { day, past, archive, stats, friends }), showDialog, renderIcons, avatarHtml, meRow
    const createController = (deps) => {
        const isOpen = () => { const overlay = document.getElementById('dialog-overlay'); return Boolean(overlay && overlay.dataset.title === TITLE && overlay.querySelector('[data-mystery-dialog]')); };
        const show = (view) => {
            deps.showDialog(TITLE, dialogHtml({ tab: view.rankTab || 'all', board: view.board, friends: view.friends, past: Boolean(view.past || view.archive) }, { avatarHtml: deps.avatarHtml, meRow: deps.meRow() }), {
                onClick: (event) => {
                    const tab = event.target.closest('[data-mystery-tab]');
                    if (!tab || tab.dataset.mysteryTab === (view.rankTab || 'all')) return;
                    view.rankTab = tab.dataset.mysteryTab === 'friends' ? 'friends' : 'all';
                    show(view);
                }
            });
            deps.renderIcons(document.getElementById('dialog-overlay'));
        };
        // Pořadí se načte až s otevřením okna (výsledek sám potřebuje jen místo z mystery_stats)
        const open = async () => {
            const view = deps.getView();
            if (!view) return;
            view.rankTab = 'all';
            if (view.board === false) view.board = null;
            show(view);
            if (view.boardBusy || (view.board && Date.now() - view.boardAt < REFRESH_MS)) return;
            view.boardBusy = true;
            const board = await deps.social.mysteryBoard(view.day, TOP).catch(() => false);
            view.boardBusy = false;
            view.boardAt = Date.now();
            // Obnovení, které se nepovedlo, nechá dříve načtené pořadí
            view.board = board || view.board || false;
            if (deps.getView() === view && isOpen()) show(view);
        };
        return { actions: { 'mystery-rank-open': open } };
    };

    return { TITLE, TOP, RULE, available, placeText, bandHtml, rowHtml, dialogHtml, createController };
});
