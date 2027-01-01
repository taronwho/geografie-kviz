// Dobývání, část obrazovek pro conquest-ui.js (create(ctx)): místa pro boty a pozvané, odebrání hráče správcem lobby, zpráva odebranému
// a opuštění hry, ve které hráči nezbylo žádné území (schéma 109). Okna staví jako HTML, server volá přes ctx.Social.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestLobbyUI = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KICKED_KEY = 'mudrlant.conquestKicked';
    const TITLES = { kick: 'Odebrat hráče', kicked: 'Odebrání ze hry', quit: 'Opustit hru', leave: 'Odejít ze hry' };
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
    const BUTTON = 'flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl px-3 text-[14px] font-black';
    const LIGHT = `${BUTTON} btn-3d-light bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100`;
    const DANGER = `${BUTTON} bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900`;
    const BRAND = `${BUTTON} btn-3d bg-brand-700 text-white`;
    const paragraph = (html) => `<p class="text-[14px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${html}</p>`;
    // Okno s otázkou: text a dvě tlačítka (vlevo Zpět, vpravo akce)
    const askHtml = (texts, yes, icon, { tone = DANGER, busy = false, no = 'Zpět' } = {}) => `<div class="flex flex-col gap-3" data-cq-ask>${texts.map(paragraph).join('')}
        <div class="grid grid-cols-2 gap-2"><button type="button" data-cq-ask-no class="${LIGHT}">${no}</button><button type="button" data-cq-ask-yes ${busy ? 'disabled' : ''} class="${tone}"><i data-lucide="${icon}" class="h-4 w-4"></i> ${yes}</button></div></div>`;
    const kickHtml = (player, options) => askHtml([`<b class="wrap-anywhere">${esc(player.display_name || 'Hráč')}</b> ještě nechce hrát a ostatní čekají. Odebrat ze hry?`, 'Místo se uvolní. Zpátky do téhle hry to půjde jen na pozvání.'], 'Odebrat', 'user-minus', options);
    const quitHtml = ({ map, revive = false }, options) => askHtml([`Nezbylo ti žádné území. Když hru ${esc(map)} opustíš, uvolní se ti místo pro jinou hru.`,
        `${revive ? 'Vrátit se Ankhem vzkříšení už pak nepůjde. ' : ''}Pokud máš na odměnu nárok, dostaneš ji, až hra skončí.`], 'Opustit hru', 'log-out', options);
    // Odejít před začátkem: místo se uvolní; vlastní hra bez dalších lidí zmizí celá (conquest_leave)
    const leaveHtml = (game, map, options) => {
        const alone = !(game.players || []).some(player => !player.me && !player.bot);
        return askHtml([`Opravdu chceš odejít ze hry ${esc(map)}? Ještě nezačala.`, alone && !game.preset ? 'Nikdo další v ní není, takže se tím zruší.' : 'Tvoje místo se uvolní pro někoho dalšího. Dokud bude volné, můžeš se vrátit.'], 'Odejít', 'log-out', options);
    };
    const kickedHtml = (map) => askHtml([`Správce lobby uvolnil tvoje místo ve hře ${esc(map)}, protože hra čekala na Chci hrát.`, 'Do téhle hry se vrátíš jen na pozvání. Jiné hry najdeš v Lobby.'], 'Najít hru', 'users', { tone: BRAND, no: 'Rozumím' });

    // Místa: boti a pozvaní přátelé se dělí o stejná místa bez zakladatele. Kdyby se nevešli všichni, ustoupí boti
    const seatsOf = (players, maxPlayers) => Math.max(0, Math.min(players, maxPlayers) - 1);
    const LEVELS = ['hard', 'medium', 'easy'];
    const fitSeats = ({ seats, bots, invites }) => {
        const friends = invites.slice(0, seats);
        let room = seats - friends.length;
        const next = { easy: 0, medium: 0, hard: 0 };
        for (const level of LEVELS) { next[level] = Math.min(bots[level] || 0, room); room -= next[level]; }
        return { bots: next, invites: friends };
    };

    // ctx: { C, Social, deps, storage(), lobby() = data lobby, findGame, upsertMine, renderHub, openHub, paintCard, loadLobby, errorText, quiet() =
    // teď smí přijít okno }
    const create = (ctx) => {
        const { C, Social, deps } = ctx;
        // Otázka v okně; work() = volání serveru, done() po úspěchu. Chyba se ukáže jako zpráva a okno se zavře
        const ask = (title, html, work, done, fallback) => {
            let busy = false;
            deps.showDialog(title, html({}), {
                onClick: async (event) => {
                    if (event.target.closest('[data-cq-ask-no]')) { deps.closeDialog(); return; }
                    const yes = event.target.closest('[data-cq-ask-yes]');
                    if (!yes || busy) return;
                    busy = true;
                    yes.disabled = true;
                    try { const result = await work(); deps.closeDialog(); done(result); } catch (error) { deps.closeDialog(); deps.showToast(ctx.errorText(error, fallback)); ctx.loadLobby().then(() => { ctx.renderHub(); ctx.paintCard(); }); }
                }
            });
        };
        const kick = (gameId, playerId) => {
            const game = ctx.findGame(gameId);
            const player = game && (game.players || []).find(row => row.id === playerId);
            if (!player || !player.can_kick || !Social.conquestKick) return;
            ask(TITLES.kick, (options) => kickHtml(player, options), () => Social.conquestKick(gameId, playerId), (updated) => {
                if (updated) ctx.upsertMine(updated);
                deps.showToast('Místo ve hře je zase volné.');
                ctx.renderHub();
                ctx.paintCard();
            }, 'Hráče se nepodařilo odebrat.');
        };
        const quit = (game) => {
            if (!game || !game.can_quit || !Social.conquestQuit) return;
            const items = (ctx.lobby() || {}).items || game.items || {};
            ask(TITLES.quit, (options) => quitHtml({ map: C.mapTitle(game.map), revive: Number(items.revive) > 0 }, options), () => Social.conquestQuit(game.id), () => {
                const lobby = ctx.lobby();
                if (lobby) lobby.mine = lobby.mine.filter(row => row.id !== game.id);
                deps.showToast('Hra je opuštěná, místo máš volné.');
                ctx.openHub('mine');
                ctx.paintCard();
            }, 'Hru se nepodařilo opustit.');
        };
        const leave = (game) => {
            if (!game || !Social.conquestLeave) return;
            ask(TITLES.leave, (options) => leaveHtml(game, C.mapTitle(game.map), options), () => Social.conquestLeave(game.id), () => {
                const lobby = ctx.lobby();
                if (lobby) lobby.mine = lobby.mine.filter(row => row.id !== game.id);
                deps.showToast('Už nejsi ve hře.');
                ctx.openHub('mine');
                ctx.paintCard();
            }, 'Odejít se nepodařilo.');
        };
        // Zpráva odebranému hráči: jednou za odebrání (id hry a čas), pamatuje si ji zařízení
        const seen = () => { try { const value = JSON.parse(ctx.storage().getItem(KICKED_KEY) || '[]'); return Array.isArray(value) ? value : []; } catch (error) { return []; } };
        const shown = new Set();
        const tellKicked = (row) => {
            const key = `${row.id}|${row.at || ''}`;
            if (shown.has(key) || seen().includes(key) || !ctx.quiet()) return false;
            shown.add(key);
            try { ctx.storage().setItem(KICKED_KEY, JSON.stringify([...seen(), key].slice(-30))); } catch (error) { /* bez úložiště se okno může ukázat znovu */ }
            deps.showDialog(TITLES.kicked, kickedHtml(C.mapTitle(row.map)), {
                onClick: (event) => {
                    if (event.target.closest('[data-cq-ask-yes]')) { deps.closeDialog(); ctx.openHub('lobby'); } else if (event.target.closest('[data-cq-ask-no]')) deps.closeDialog();
                }
            });
            return true;
        };
        const kicked = () => ((ctx.lobby() || {}).kicked || []).some(tellKicked);
        // Otevřené lobby, ze kterého mě správce mezitím odebral: state = souhrn hry ze serveru, nebo null, když ho server nevydal
        const left = (state) => !state || (state.status === 'lobby' && !(state.players || []).some(player => player.me));
        return { kick, quit, leave, kicked, left };
    };

    return { KICKED_KEY, TITLES, kickHtml, quitHtml, leaveHtml, kickedHtml, seatsOf, fitSeats, create };
});
