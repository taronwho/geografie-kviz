// Dobývání, rozcestník pro conquest.js (create(ctx)): Moje hry, Lobby, detail hry před začátkem a okno Pomůcky. Čisté HTML bez DOMu.
// Nic se neposouvá: seznamy se listují po stránkách (stránkuje je conquest-strany-ui.js podle volné výšky), v detailu hry jsou hráči od
// pěti míst ve dvou sloupcích a okno Pomůcky ukazuje vždy jednu pomůcku.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestMenu = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Seznam po stránkách: díl = jeden řádek hry (UNIT px), pozvánka a hra s tlačítkem Opustit mají dva díly; GAP = mezera mezi řádky
    const UNIT = 76, GAP = 6;
    const unitsFor = (room) => Math.max(2, Math.floor((room + GAP) / (UNIT + GAP)));
    // Rozdělí položky (units = kolik dílů která zabere) na stránky po per dílech; vrací seznam stránek jako [od, do)
    const pagesOf = (units, per) => {
        const pages = [];
        let from = 0, used = 0;
        units.forEach((size, i) => { if (used && used + size > per) { pages.push([from, i]); from = i; used = 0; } used += size; });
        if (units.length) pages.push([from, units.length]);
        return pages;
    };

    // ctx: funkce, třídy a obrázky z conquest.js
    const create = (ctx) => {
        const { esc, art, chip, CARD, LABEL, BRAND_BUTTON, GOLD_BUTTON, LIGHT_BUTTON, DANGER_BUTTON, ART, Odmena, ITEMS, openOrder, tempoOf, thumbSvg, pennantSvg, botFaceHtml, botBadgeHtml, avatarFn, itemSealHtml, itemIdsFor, stockText, stockLabel,
            mapTitle, timeLeft, parseTime, minutesLabel, gameMinutes, actionsLabel, pointsWord, movesLeft, gameOut, botXpShare, devBarHtml, inviteFacts, nameLine } = ctx;

        // --- Rozcestník: záložky Moje hry / Lobby / Založit hru a Jak hrát v jedné řadě ---
        const HUB_TABS = [['mine', 'Moje hry', 'flag'], ['lobby', 'Lobby', 'users'], ['create', 'Založit hru', 'plus']];
        // invites = počet čekajících pozvánek (zlatý odznak na záložce Moje hry, kde pozvánky jsou); detail = hra před začátkem bez záložek
        const hubHtml = ({ tab = 'mine', body = '', invites = 0, detail = false }) => `
        <div id="conquest-hub" class="cq-table flex min-h-full flex-col gap-2 p-3 short:gap-1.5 short:p-2">
            ${detail ? '' : `<div class="cq-sign flex shrink-0 items-center gap-2">
                <button type="button" data-cq="exit" class="cq-plate flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" aria-label="Zpět na Soupeře"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                <div class="flex min-w-0 flex-1 justify-center"><h1 class="cq-cartouche-art cq-cartouche-title flex aspect-[29/10] h-14 max-w-full items-center justify-center px-[13%] text-center">Dobývání</h1></div>
                <button type="button" data-zvuk-hry class="cq-plate flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"></button>
                <button type="button" data-cq="help" class="cq-plate flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" aria-label="Jak se Dobývání hraje" title="Jak se hraje"><i data-lucide="book-open" class="h-5 w-5"></i></button>
            </div>
            <div role="tablist" class="cq-rail flex shrink-0 gap-1 rounded-2xl p-1">${HUB_TABS.map(([id, label, icon]) => `
                <button type="button" role="tab" data-cq-tab="${id}" aria-selected="${tab === id}" class="cq-rail-tab relative flex min-h-[2.75rem] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-0.5 text-[13px] font-black leading-none"><i data-lucide="${icon}" class="h-4 w-4 shrink-0"></i>${label}${id === 'mine' && invites > 0 ? `<span data-cq-invite-count class="absolute -right-0.5 -top-1 flex h-[1.125rem] min-w-[1.125rem] shrink-0 items-center justify-center rounded-full bg-gold-400 px-1 text-[11px] font-black leading-none text-brand-950"><span class="sr-only">Pozvánky: </span>${invites}</span>` : ''}</button>`).join('')}
            </div>`}
            <div data-cq-body class="flex flex-1 flex-col gap-2 short:gap-1.5">${body}</div>
        </div>`;
        const note = (text, owl = '') => `<div class="flex items-center gap-3 ${CARD} p-2.5">${owl ? art(owl, 'h-12 w-12') : ''}<p class="min-w-0 text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(text)}</p></div>`;
        // Prázdný seznam: sova, co se dá dělat, a tlačítka uprostřed volného místa
        const emptyHtml = (owl, title, text, buttons = '') => `<div class="cq-tile m-auto flex flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 text-center">${art(owl, 'h-24 w-24')}
            <p class="text-[16px] font-black leading-tight text-slate-800 dark:text-slate-100">${esc(title)}</p><p class="max-w-[19rem] text-[13.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(text)}</p>${buttons}</div>`;

        // --- Seznamy her ---
        const seatsOf = (game) => ({ colors: Object.fromEntries((game.players || []).map(player => [player.seat, player.flag_color])),
            patterns: Object.fromEntries((game.players || []).filter(player => player.pattern).map(player => [player.seat, player.pattern])) });
        const thumbFrame = (game, maps, { owners = {}, cls = 'h-[3.75rem] w-[4.25rem]', extra = '' } = {}) => {
            const data = maps[game.map];
            const { colors, patterns } = seatsOf(game);
            return `<span class="cq-thumb-frame cq-thumb-board flex ${cls} shrink-0 items-center justify-center overflow-hidden rounded-lg ${extra}">${data ? thumbSvg(data, owners, colors, cls, owners === game.owners ? patterns : {}, game.status === 'finished' ? game.monument : null) : ''}</span>`;
        };
        // Praporce hráčů; víc než čtyři se víc překrývají, ať se vejdou i s popiskem
        const flagsHtml = (game) => {
            const players = game.players || [];
            if (!players.length) return '';
            return `<span class="flex shrink-0 ${players.length > 6 ? '-space-x-[0.7rem]' : players.length > 4 ? '-space-x-2' : 'gap-0.5'}">${players.map(player => `<span title="${esc(player.display_name)}" class="cq-flaglet flex shrink-0">${pennantSvg(player.flag_color, player.emblem, 'h-[1.15rem] w-[1.5rem]')}</span>`).join('')}</span>`;
        };
        const seatsText = (game) => `${(game.players || []).length} z ${game.max_players} hráčů`;
        // Řádek hry v seznamu (Moje hry, Lobby): náhled mapy, název, stav, praporce a jedno tlačítko
        // Tempo hry v Lobby a hry, kterou zakládá server (Blesk, Rychlovka, Odpoledne, Tažení): stejná jména jako v Založit hru
        const tempoChip = (game) => { const tempo = game.preset || !game.mine ? tempoOf(game.period, gameMinutes(game)) : null; return tempo ? chip(tempo.name, tempo.icon) : ''; };
        const gameRowHtml = (game, { maps = {}, now = Date.now(), mine = false } = {}) => {
            const me = (game.players || []).find(player => player.me);
            const quit = Boolean(mine && game.status === 'running' && game.can_quit);
            let line = '';
            let extra = '';
            let button = '';
            if (game.status === 'running') {
                const budget = game.budget || { left: 0, total: game.actions };
                const left = movesLeft(game);
                line = `Zbývá ${timeLeft((parseTime(game.ends_at) || now) - now)} · ${gameOut(game) ? 'nemáš žádné území' : `Tahy ${budget.left}/${budget.total}`}`;
                button = `<button type="button" data-cq-play="${esc(game.id)}" class="${left ? GOLD_BUTTON : LIGHT_BUTTON} shrink-0"><i data-lucide="${left ? 'play' : 'map'}" class="h-4 w-4"></i>${left ? 'Hrát' : 'Mapa'}</button>`;
            } else if (game.status === 'lobby') {
                line = mine ? `Čeká na hráče (${(game.players || []).length} z ${game.max_players})` : `${minutesLabel(gameMinutes(game))} · ${actionsLabel(game.actions, game.period)}`;
                extra = mine ? '' : seatsText(game);
                button = mine ? `<button type="button" data-cq-lobby="${esc(game.id)}" class="${LIGHT_BUTTON} shrink-0"><i data-lucide="users" class="h-4 w-4"></i>Otevřít</button>`
                    : `<button type="button" data-cq-join="${esc(game.id)}" class="${BRAND_BUTTON} shrink-0"><i data-lucide="user-plus" class="h-4 w-4"></i>Přidat se</button>`;
            } else {
                line = me && me.place ? `Konec · ${me.place}. místo · ${pointsWord(me.score)}` : 'Konec hry';
                button = `<button type="button" data-cq-play="${esc(game.id)}" class="${LIGHT_BUTTON} shrink-0"><i data-lucide="trophy" class="h-4 w-4"></i>Výsledky</button>`;
            }
            // Hra v Lobby, kde už někdo čeká: zlatý rám karty a výrazný počet hráčů
            const waits = !mine && game.status === 'lobby' && (game.players || []).length > 0;
            const row = `${thumbFrame(game, maps, { owners: game.owners || {} })}
                <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span class="flex min-w-0 items-center gap-1.5"><span class="cq-row-title wrap-anywhere">${esc(mapTitle(game.map))}</span>${tempoChip(game)}${game.visibility === 'private' ? '<i data-lucide="lock" class="h-3.5 w-3.5 shrink-0 text-slate-500" aria-label="Jen s kódem"></i>' : ''}</span>
                    <span class="wrap-anywhere text-[11.5px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${esc(line)}</span>
                    <span class="flex min-w-0 items-center gap-1.5">${flagsHtml(game)}${extra ? `<span data-cq-seats class="${waits ? 'cq-seats-wait inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-black leading-tight' : 'wrap-anywhere text-[11px] font-bold leading-tight text-slate-600 dark:text-slate-300'}">${waits ? '<i data-lucide="users" class="h-3.5 w-3.5 shrink-0"></i>' : ''}${esc(extra)}</span>` : ''}</span>
                </span>${button}`;
            // Vyřazený hráč může hru opustit a uvolnit si místo (schéma 109): druhý řádek karty
            if (quit) return `<li data-cq-game="${esc(game.id)}" class="cq-row-2 flex flex-col justify-between ${CARD} p-1.5"><div class="flex items-center gap-2">${row}</div>
                <button type="button" data-cq="quit" data-game="${esc(game.id)}" class="${DANGER_BUTTON} w-full" aria-label="Opustit hru ${esc(mapTitle(game.map))}"><i data-lucide="log-out" class="h-4 w-4"></i> Opustit hru a uvolnit si místo</button></li>`;
            return `<li data-cq-game="${esc(game.id)}" class="cq-row-1${(game.status === 'running' && movesLeft(game)) || waits ? ' cq-row-go' : ''} flex items-center gap-2 ${CARD} px-1.5">${row}</li>`;
        };
        // Pozvánka od přítele (Moje hry, nahoře): kdo zve, mapa, délka a obsazenost, náhled mapy; Odmítnout a vpravo hlavní Přidat se (barva a znak, pak do hry)
        const inviteCardHtml = (invite, { maps = {}, avatar = null } = {}) => `<li data-cq-invite="${esc(invite.id)}" class="cq-row-2 flex flex-col justify-between ${CARD} cq-row-go p-1.5">
            <div class="flex items-center gap-2">
                ${avatarFn(avatar)(invite.invited_by || {}, 'h-10 w-10 text-xl')}
                <span class="flex min-w-0 flex-1 flex-col gap-0.5">${nameLine(invite, { after: ' tě zve do hry', cls: 'text-[14px] font-black leading-tight text-slate-800 dark:text-slate-100' })}
                    <span class="flex min-w-0 items-center gap-1 text-[12px] font-bold text-slate-600 dark:text-slate-300"><span class="wrap-anywhere">${esc(inviteFacts(invite))}</span>${invite.visibility === 'private' ? '<i data-lucide="lock" class="h-3.5 w-3.5 shrink-0 text-slate-500"></i>' : ''}</span></span>
                ${thumbFrame(invite, maps, { cls: 'h-10 w-12' })}
            </div>
            <div class="flex gap-1.5">
                <button type="button" data-cq-decline="${esc(invite.id)}" class="${LIGHT_BUTTON} shrink-0"><i data-lucide="x" class="h-4 w-4"></i> Odmítnout</button>
                <button type="button" data-cq-accept="${esc(invite.id)}" class="${GOLD_BUTTON} min-w-0 flex-1"><i data-lucide="user-plus" class="h-4 w-4"></i> Přidat se</button>
            </div>
        </li>`;
        // Moje hry v pořadí: pozvánky, hry na tahu, ostatní běžící, čekající na hráče a dohrané od nejnovější (podle konce hry)
        const mineOrder = (games) => {
            const rank = (game) => (game.status === 'running' ? (movesLeft(game) > 0 ? 0 : 1) : game.status === 'lobby' ? 2 : 3);
            const ended = (game) => (game.status === 'finished' ? parseTime(game.ends_at) || 0 : 0);
            return games.map((game, i) => ({ game, i })).sort((a, b) => rank(a.game) - rank(b.game) || ended(b.game) - ended(a.game) || a.i - b.i).map(entry => entry.game);
        };
        // Stránka seznamu: entries = [{ units, html() }], per = kolik dílů se vejde (null = všechno), page = číslo stránky od nuly
        const pageHtml = (entries, { per = null, page = 0, left = '', label = 'Hry' } = {}) => {
            const pages = per ? pagesOf(entries.map(entry => entry.units), per) : [[0, entries.length]];
            const now = Math.min(Math.max(0, page), Math.max(0, pages.length - 1));
            const [from, to] = pages[now] || [0, 0];
            const arrow = (delta, icon, name, off) => `<button type="button" data-cq-page="${now + delta}" ${off ? 'disabled' : ''} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl btn-3d-light bg-white text-slate-800 active:scale-95 disabled:opacity-35 dark:bg-slate-800 dark:text-slate-100" aria-label="${name}"><i data-lucide="${icon}" class="h-5 w-5"></i></button>`;
            const pager = pages.length > 1 ? `<div data-cq-pager role="group" aria-label="Stránky seznamu" class="flex shrink-0 items-center gap-1.5">${arrow(-1, 'chevron-left', 'Předchozí stránka', now === 0)}<span class="min-w-[3.25rem] cq-plaque rounded-xl py-2 text-center text-[13px] font-black tabular-nums" aria-live="polite">${now + 1} z ${pages.length}</span>${arrow(1, 'chevron-right', 'Další stránka', now === pages.length - 1)}</div>` : '';
            return `<ul data-cq-list aria-label="${esc(label)}" class="flex min-h-0 flex-[1_1_0px] flex-col gap-1.5">${entries.slice(from, to).map(entry => entry.html()).join('')}</ul>
                <div class="flex shrink-0 items-center justify-between gap-2">${pager}${left}</div>`;
        };
        const codeButton = (cls = 'min-w-0 flex-1') => `<button type="button" data-cq="code" class="${LIGHT_BUTTON} ${cls}"><i data-lucide="hash" class="h-4 w-4"></i> Mám kód hry</button>`;
        const mineHtml = ({ games, invites = [], maps = {}, now = Date.now(), error = '', avatar = null, items = null, rewardsLeft = null, per = null, page = 0 }) => {
            // Nahoře pruh pomůcek (blok 30) a kolik her s odměnou dnes zbývá (schéma 109, jinak null); rada bez her jen tehdy, když nečeká ani pozvánka
            const top = itemsStripHtml(items) + Odmena.leftHtml(rewardsLeft);
            const cards = (invites || []).map(invite => ({ units: 2, html: () => inviteCardHtml(invite, { maps, avatar }) }));
            if (games === null && !cards.length) return `${top}${note(error || 'Načítám tvoje hry', 'sova-ceka')}`;
            if (!cards.length && !games.length) {
                return `${top}${emptyHtml('sova-dalekohled', 'Zatím nehraješ žádnou hru', 'Přidej se ke hře v Lobby, nebo založ vlastní a pozvi přátele.', `
                    <div class="mt-1 grid w-full max-w-[22rem] grid-cols-2 gap-2"><button type="button" data-cq-tab="lobby" class="${GOLD_BUTTON}"><i data-lucide="users" class="h-4 w-4"></i> Najít hru</button><button type="button" data-cq-tab="create" class="${LIGHT_BUTTON}"><i data-lucide="plus" class="h-4 w-4"></i> Založit hru</button>${codeButton('col-span-2')}</div>`)}`;
            }
            const rows = mineOrder(games || []).map(game => ({ units: game.status === 'running' && game.can_quit ? 2 : 1, html: () => gameRowHtml(game, { maps, now, mine: true }) }));
            return `${top}${pageHtml([...cards, ...rows], { per, page, left: codeButton(), label: cards.length ? 'Pozvánky od přátel a moje hry' : 'Moje hry' })}`;
        };
        const lobbyHtml = ({ games, maps = {}, now, error = '', per = null, page = 0 }) => {
            if (games === null) return note(error || 'Načítám hry', 'sova-ceka');
            const open = openOrder(games.filter(game => !game.mine));
            if (!open.length) return emptyHtml('sova-ceka', 'Teď na hráče nečeká žádná hra', 'Založ vlastní, ostatní ji tady uvidí a přidají se.', `<div class="mt-1 grid w-full max-w-[22rem] grid-cols-2 gap-2"><button type="button" data-cq-tab="create" class="${GOLD_BUTTON}"><i data-lucide="plus" class="h-4 w-4"></i> Založit hru</button>${codeButton('')}</div>`);
            return `<p class="cq-plaque rounded-xl px-2.5 py-1.5 text-[12.5px] font-semibold leading-tight">Tyhle hry čekají na další hráče. Vyber si a přidej se.</p>
                ${pageHtml(open.map(game => ({ units: 1, html: () => gameRowHtml(game, { maps, now }) })), { per, page, left: codeButton(), label: 'Hry čekající na hráče' })}`;
        };

        // --- Detail hry před začátkem (lobby) ---
        // Místa u stolu: hráči (obrázek profilu a v rohu praporec), pozvaní přátelé (čárkovaně, „Pozváno“) a volná místa. Do čtyř míst po
        // řádcích, víc ve dvou sloupcích, takže se i osm míst vejde na 360×640. Správce lobby (schéma 43, game.admin a player.admin): zakladatel,
        // v Rychlé hře kdo je v lobby nejdéle; přidává a odebírá boty (blok 42) a od schématu 109 smí odebrat i hráče, který ještě nechce
        // hrát (player.can_kick). Boti chtějí hrát hned. invitable = databáze pozvánky zná (blok 24): Pozvat přátele, dokud je volno.
        // Řádek pod hráči řekne, kdy hra odměnu nedá (Odmena.note: hra ve dvou, vyčerpané odměny dne; rewardsLeft = kolik jich dnes zbývá).
        const seatBox = (wide) => (wide ? 'min-h-[3.25rem] px-2' : 'min-h-[3.75rem] px-1.5 py-1');
        const playerSeatHtml = (player, { wide, owner, draw }) => {
            const name = player.display_name || 'Hráč';
            const face = `<span class="cq-seat-face relative shrink-0 ${wide ? 'h-11 w-14' : 'h-10 w-12'}"${player.bot ? '' : ' data-cq-player-face'}><span class="cq-medallion flex ${wide ? 'h-11 w-11' : 'h-10 w-10'} items-center justify-center rounded-full">${player.bot ? botFaceHtml(player, 'h-9 w-9') : draw(player, wide ? 'h-9 w-9 text-lg' : 'h-8 w-8 text-base')}</span>${pennantSvg(player.flag_color, player.emblem, 'cq-flaglet absolute -bottom-1 right-0 h-[1.15rem] w-[1.5rem]')}</span>`;
            const state = `<span class="flex shrink-0 items-center gap-1 text-[11.5px] font-black leading-tight ${player.ready ? 'cq-ready' : 'text-slate-600 dark:text-slate-300'}"><i data-lucide="${player.ready ? 'circle-check' : 'clock'}" class="h-3.5 w-3.5"></i>${player.ready ? 'Chce hrát' : 'Ještě ne'}</span>`;
            const admin = player.admin && !player.bot ? '<span class="cq-admin-badge inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-px text-[11px] font-black leading-tight" data-cq-admin title="Správce lobby: přidává a odebírá boty a může odebrat hráče, který nechce hrát"><i data-lucide="shield-check" class="h-3 w-3 shrink-0"></i>správce</span>' : '';
            const removeBot = player.bot && owner;
            const kick = player.can_kick && !player.bot && !player.me;
            const remove = removeBot || kick ? `<button type="button" ${removeBot ? `data-cq="bot-remove" data-bot="${esc(player.id)}" aria-label="Odebrat bota ${esc(name)}"` : `data-cq="player-kick" data-player="${esc(player.id)}" aria-label="Odebrat ze hry: ${esc(name)}"`} class="${wide ? '-mr-1.5 flex items-center' : 'absolute bottom-0 right-0 flex items-end pb-2'} h-11 w-11 shrink-0 justify-center rounded-xl active:scale-95 ${kick ? 'text-rose-700 dark:text-rose-300' : 'text-slate-600 dark:text-slate-300'}"><i data-lucide="${kick ? 'user-minus' : 'x'}" class="h-4 w-4"></i></button>` : '';
            // V úzkém sloupci je odebrání v pravém dolním rohu vedle stavu, ať má jméno celou šířku a neláme se uprostřed slova
            const under = `<span class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">${player.bot ? botBadgeHtml(player.bot) : ''}${admin}${player.bot ? '' : state}</span>`;
            return `<li class="relative flex min-w-0 items-center gap-1.5 ${CARD} ${seatBox(wide)} ${player.me ? 'cq-seat-me' : player.ready || player.bot ? 'cq-seat-ok' : ''}" ${player.bot ? `data-cq-bot-row="${esc(player.id)}"` : ''}>${face}
                <span class="flex min-w-0 flex-1 flex-col gap-0.5"><span class="min-w-0 wrap-anywhere text-[13px] font-black leading-[1.15] text-slate-800 dark:text-slate-100">${esc(name)}${player.me ? ' (ty)' : ''}</span>${under}</span>${remove}</li>`;
        };
        const invitedSeatHtml = (friend, { wide, draw }) => `<li data-cq-invited="${esc(friend.id)}" class="cq-seat-free flex min-w-0 items-center gap-1.5 rounded-2xl ${seatBox(wide)}">
                <span class="flex w-10 shrink-0 justify-center opacity-60 grayscale">${draw(friend, 'h-8 w-8 text-base')}</span><span class="flex min-w-0 flex-1 flex-col"><span class="min-w-0 wrap-anywhere text-[13px] font-bold leading-[1.15] text-slate-600 dark:text-slate-300">${esc(friend.display_name || 'Hráč')}</span>
                <span class="flex shrink-0 items-center gap-1 text-[11.5px] font-black text-slate-600 dark:text-slate-300"><i data-lucide="send" class="h-3.5 w-3.5"></i>Pozváno</span></span></li>`;
        const freeSeatHtml = ({ wide }) => `<li class="cq-seat-free flex items-center justify-center rounded-2xl ${seatBox(wide)} gap-1.5 text-[13px] font-bold"><i data-lucide="flag" class="h-4 w-4 opacity-70"></i>Volné místo</li>`;
        const lobbyDetailHtml = ({ game, maps = {}, busy = false, error = '', dev = false, invitable = false, avatar = null, botsOn = false, rewardsLeft = null }) => {
            const players = game.players || [];
            const me = players.find(player => player.me);
            const draw = avatarFn(avatar);
            const owner = Boolean(me && botsOn && (game.admin !== undefined ? game.admin : game.creator && !game.preset));
            const invited = me ? game.invited || [] : [];
            const empty = Math.max(0, game.max_players - players.length);
            const wide = game.max_players <= 4;
            const free = Math.max(0, empty - invited.length);
            // Pozvaných může být víc než volných míst (kdo přijde dřív); mřížka ukáže jen tolik, kolik se vejde
            const seats = [...players.map(player => playerSeatHtml(player, { wide, owner, draw })), ...invited.slice(0, Math.max(empty, 0)).map(friend => invitedSeatHtml(friend, { wide, draw })),
                ...Array.from({ length: free }, () => freeSeatHtml({ wide }))].join('');
            const canInvite = Boolean(me && invitable && empty > 0);
            const share = botXpShare(players.map(player => player.bot));
            const reward = Odmena.note({ players: players.length, max: game.max_players, minutes: gameMinutes(game), left: Number.isInteger(game.rewards_left) ? game.rewards_left : rewardsLeft, rule: game.reward_rule || null });
            const xpText = reward && reward.tone === 'warn' ? '' : `XP za hru: ${share} %`;
            const showXp = xpText && (share < 100 || (owner && empty));
            // Tlačítka po dvou v řadě (liché poslední přes celou šířku)
            const buttons = [
                canInvite ? `<button type="button" data-cq="invite-pick" class="${LIGHT_BUTTON}"><i data-lucide="user-plus" class="h-4 w-4"></i> Pozvat přátele</button>` : '',
                owner && empty ? `<button type="button" data-cq="bot-add" class="${LIGHT_BUTTON}"><i data-lucide="bot" class="h-4 w-4"></i> Přidat bota</button>` : '',
                me ? `<button type="button" data-cq="look" class="${LIGHT_BUTTON}"><i data-lucide="palette" class="h-4 w-4"></i> Barva a znak</button>` : '',
                me ? `<button type="button" data-cq="leave" class="${DANGER_BUTTON}"><i data-lucide="log-out" class="h-4 w-4"></i> Odejít</button>` : ''
            ].filter(Boolean).map((html, i, all) => (all.length % 2 && i === all.length - 1 ? html.replace('class="', 'class="col-span-2 ') : html));
            const facts = [minutesLabel(gameMinutes(game)), actionsLabel(game.actions, game.period), ...(game.visibility === 'private' ? ['jen\u00a0s\u00a0kódem'] : [])].join(' · ');
            const code = game.code ? `<button type="button" data-cq="share" class="cq-plate flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-xl px-2" aria-label="Poslat ostatním kód hry ${esc(game.code)}"><span class="flex flex-col items-center leading-none"><span class="text-[11px] font-bold">Poslat kód</span><b class="mt-0.5 font-mono text-[14px] tracking-[0.12em]">${esc(game.code)}</b></span><i data-lucide="share-2" class="h-4 w-4"></i></button>` : '';
            return `<div data-cq-lobby-detail="${esc(game.id)}" class="flex flex-1 flex-col gap-2 short:gap-1.5">
            <div class="flex items-center gap-2">
                <button type="button" data-cq="hub" class="cq-plate flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" aria-label="Zpět na Moje hry"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                <div class="flex min-w-0 flex-1 justify-center"><h1 class="cq-cartouche-art cq-cartouche-title flex aspect-[29/10] h-14 max-w-full items-center justify-center px-[13%] text-center">${esc(mapTitle(game.map))}</h1></div>
                ${code}
            </div>
            <div class="cq-tile cq-plan${wide ? '' : ' cq-plan-full'} flex items-center gap-2.5 rounded-2xl p-1.5">
                ${thumbFrame(game, maps, { cls: 'cq-plan-map', extra: '' })}
                <div class="cq-plan-text flex min-w-0 flex-1 flex-col gap-1"><h2 class="cq-row-title">Hráči ${players.length} z ${game.max_players}</h2><p class="wrap-anywhere text-[12px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${esc(facts)}</p>${showXp ? `<span class="cq-xp-share inline-flex shrink-0 items-center self-start rounded-full px-2 py-0.5 text-[11.5px] font-black" data-cq-lobby-xp>${xpText}</span>` : ''}</div>
            </div>
            <ul class="grid gap-1.5 short:gap-1 ${wide ? 'grid-cols-1' : 'grid-cols-2'}">${seats}</ul>
            <p class="cq-plaque rounded-xl px-2.5 py-1.5 text-[12.5px] font-semibold leading-snug">Hra začne, až bude plná, nebo až budou chtít hrát všichni, kdo tu jsou (aspoň dva).</p>
            ${me ? Odmena.noteHtml(reward) : ''}
            ${dev && me ? devBarHtml({ kind: 'lobby', free: empty }) : ''}
            ${error ? `<p class="px-1 text-[13px] font-semibold text-rose-700 dark:text-rose-400" role="status">${esc(error)}</p>` : ''}
            <div class="mt-auto grid grid-cols-2 gap-2 short:gap-1.5">${buttons.join('')}</div>
            ${me ? `<button type="button" role="switch" aria-checked="${Boolean(me.ready)}" data-cq="ready" ${busy ? 'disabled' : ''} class="${me.ready ? BRAND_BUTTON : GOLD_BUTTON} min-h-[3rem] w-full shrink-0 text-[15px]"><i data-lucide="${me.ready ? 'square-check-big' : 'square'}" class="h-5 w-5"></i> Chci hrát${me.ready ? ': ano' : ''}</button>` : ''}
        </div>`;
        };

        // --- Pomůcky (blok 30): pruh se zásobou v rozcestníku a okno Pomůcky ---
        // Pruh (Moje hry): pomůcky do Dobývání a kolik jich je; klepnutí otevře okno Pomůcky (co dělají a jak je získat).
        // S Ankhem vzkříšení (blok 39) tři, na úzkém displeji bez nadpisu
        const itemsStripHtml = (items) => {
            if (!items) return '';
            const kinds = itemIdsFor(items);
            const tile = (kind) => `<span class="flex min-w-0 items-center gap-1.5" data-cq-item="${kind}">${itemSealHtml(kind, 'h-7 w-7', { empty: !items[kind] })}<span class="flex min-w-0 flex-col leading-none"><span class="wrap-anywhere text-[11px] font-black">${esc(ITEMS[kind].name)}</span><span class="mt-0.5 text-[12.5px] font-black tabular-nums">${stockText(items, kind)}</span></span></span>`;
            const label = `Pomůcky: ${kinds.map(kind => `${ITEMS[kind].name} ${stockLabel(items, kind)}`).join(', ')}. Co dělají a jak je získat`;
            return `<button type="button" data-cq="items" data-cq-items class="cq-items flex min-h-[2.75rem] w-full shrink-0 items-center gap-2 rounded-2xl px-2.5 py-1 text-left" aria-label="${esc(label)}">
            <span class="cq-ledger-title shrink-0${kinds.length > 2 ? ' max-[400px]:hidden' : ''}">Pomůcky</span>
            <span class="flex min-w-0 flex-1 items-center justify-end ${kinds.length > 2 ? 'gap-2' : 'gap-3'}">${kinds.map(tile).join('')}</span>
            <i data-lucide="info" class="h-4 w-4 shrink-0 opacity-70"></i></button>`;
        };
        // Okno Pomůcky: nahoře přepínač pomůcek se zásobou, pod ním vybraná: co dělá, jak ji získat a ve hře (game) i co jde použít teď
        // (Tah navíc a Ankh s tlačítkem, nebo proč ne; 50/50 se použije u otázky). Všechny listy leží přes sebe ve stejné buňce mřížky, takže okno
        // při přepnutí nemění výšku. Mimo hru (rozcestník) i pomůcky do jiných módů, které databáze zná (Záchrana navíc do Řetězovky, blok 37).
        const itemsKinds = (items, game) => [...itemIdsFor(items || {}), ...(game ? [] : Object.keys(ITEMS).filter(kind => ITEMS[kind].place && typeof (items || {})[kind] === 'number'))];
        const itemsDialogHtml = (items, { game = false, tab = null } = {}) => {
            const have = items || { extra_move: 0, fifty: 0 };
            const kinds = itemsKinds(have, game);
            const now = kinds.includes(tab) ? tab : kinds[0];
            const statusOf = (kind) => {
                const item = ITEMS[kind];
                if (!game) return '';
                if (kind === 'extra_move') return have.extra_used ? '<p class="cq-item-note">V této hře už je použitý.</p>'
                    : have.can_extra ? `<button type="button" data-cq="extra-use" class="${GOLD_BUTTON} w-full"><i data-lucide="${item.icon}" class="h-4 w-4"></i> Použít Tah navíc</button>`
                        : have.extra_move && have.extra_block ? `<p class="cq-item-note">${esc(have.extra_block)}</p>` : '';
                if (kind === 'fifty') return have.fifty_used ? '<p class="cq-item-note">V této hře už je použitá.</p>' : have.fifty ? '<p class="cq-item-note">Použiješ ji u otázky: tlačítko ½ vedle hvězdiček.</p>' : '';
                if (kind === 'revive') return have.can_revive ? `<button type="button" data-cq="revive-use" class="${GOLD_BUTTON} w-full"><i data-lucide="${item.icon}" class="h-4 w-4"></i> Použít Ankh vzkříšení</button>`
                    : have.revive && have.revive_block && !/nezbylo žádné území/.test(have.revive_block) ? `<p class="cq-item-note">${esc(have.revive_block)}</p>`
                        : have.revive ? '<p class="cq-item-note">Nabídne se sám, když přijdeš o všechna území.</p>' : '';
                return '';
            };
            const limitOf = (kind) => {
                const once = kind === 'extra_move' || kind === 'fifty';
                return `Najednou můžeš mít nejvýš ${ITEMS[kind].max}.${once ? ' V jedné hře jde použít jen jednou.' : ''}`;
            };
            const row = (title, text) => `<div><b class="cq-form-label block">${title}</b><p class="mt-0.5 text-[13.5px] font-semibold leading-snug">${esc(text)}</p></div>`;
            // Pomůcky do Dobývání s názvem, pod nimi menší řada pomůcek do jiných módů (jen kresba, název ukáže list pod řadou)
            const here = kinds.filter(kind => !ITEMS[kind].place), away = kinds.filter(kind => ITEMS[kind].place);
            const awayRow = away.length ? `<div class="cq-form-label col-span-full -mb-1">Do jiných her</div><div class="col-span-full grid grid-cols-6 gap-1">${away.map(kind => `<button type="button" role="tab" data-cq-item-tab="${kind}" aria-selected="${kind === now}" aria-label="${esc(ITEMS[kind].name)}, máš ${stockLabel(have, kind)}" class="cq-opt flex h-11 min-w-0 items-center justify-center rounded-xl">${itemSealHtml(kind, 'h-8 w-8', { empty: !have[kind], mark: 'text-[10px]' })}</button>`).join('')}</div>` : '';
            const tabs = `<div role="tablist" aria-label="Pomůcky" class="grid gap-1.5" data-cq-item-tabs="${here.length}">${here.map(kind => `<button type="button" role="tab" data-cq-item-tab="${kind}" aria-selected="${kind === now}" aria-label="${esc(ITEMS[kind].name)}, máš ${stockLabel(have, kind)}" class="cq-opt flex min-h-[5.25rem] short:min-h-[4.75rem] min-w-0 flex-col items-center justify-start gap-1 rounded-xl px-0.5 pb-1 pt-1.5">
                ${itemSealHtml(kind, 'h-9 w-9', { empty: !have[kind], mark: 'text-[10px]' })}<span class="flex min-h-0 flex-1 items-center text-center text-[12px] font-black leading-[1.1]">${esc(ITEMS[kind].name)}</span></button>`).join('')}${awayRow}</div>`;
            const panel = (kind) => `<div role="tabpanel" data-cq-item-card="${kind}" ${kind === now ? '' : 'inert aria-hidden="true"'} class="cq-item-card flex flex-col gap-2 rounded-2xl p-3 short:gap-1.5 short:p-2.5 [grid-area:1/1] ${kind === now ? '' : 'invisible'}">
                <div class="flex items-center gap-2.5">${itemSealHtml(kind, 'h-12 w-12', { empty: !have[kind], mark: 'text-[12px]' })}<div class="min-w-0 flex-1"><b class="cq-ledger-title block text-[17px] leading-tight">${esc(ITEMS[kind].name)}</b><span class="text-[13px] font-bold">Máš <b class="tabular-nums" aria-label="${stockLabel(have, kind)}">${stockText(have, kind)}</b>${({ chain: ' · Do Řetězovky dne', boss: ' · Do souboje s Bossem týdne' })[ITEMS[kind].place] || ''}</span></div></div>
                ${row('Co dělá', ITEMS[kind].what)}${row('Jak získat', ITEMS[kind].how)}
                <p class="text-[12.5px] font-semibold leading-snug opacity-85">${esc(limitOf(kind))}</p>${statusOf(kind) ? `<div class="mt-auto">${statusOf(kind)}</div>` : ''}</div>`;
            return `<div class="cq-form flex flex-col gap-2 rounded-2xl p-2 short:gap-1.5" data-cq-items-dialog>${tabs}<div class="grid">${kinds.map(panel).join('')}</div></div>`;
        };

        return { HUB_TABS, hubHtml, gameRowHtml, inviteCardHtml, mineOrder, mineHtml, lobbyHtml, lobbyDetailHtml, itemsStripHtml, itemsDialogHtml, itemsKinds };
    };

    return { create, pagesOf, unitsFor, UNIT, GAP };
});
