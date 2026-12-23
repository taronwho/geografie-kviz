// Okno Rámeček profilu (Nastavení → Profil → Vybrat, docs/sovicka/100-ramecky-profilu.md): velký náhled s obrázkem hráče, za co rámeček je
// a kolik k němu chybí, skupiny, mřížka po čtyřech a tlačítko Použít. K tomu rámečky za cíle ve hře: po splnění je zapíše mezi dary a oslaví.
// Ovladač zakládá app.js (create), logika skupin a cílů je v look-ramecky.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root.MudrlantLook || (isNode ? require('./look.js') : null), root.MudrlantLookRamecky || (isNode ? require('./look-ramecky.js') : null),
        root.MudrlantLookFrames || (isNode ? require('./look-frames.js') : null));
    if (isNode) module.exports = api;
    else root.MudrlantLookRameckyOkno = api;
})(typeof self !== 'undefined' ? self : this, (Look, Ramecky, Frames) => {
    'use strict';
    const TITLE = 'Rámeček profilu';
    // Výhry a nejlepší liga Karetního duelu proti lidem (ze serveru), ať podmínky platí i bez připojení: { u: účet, wins, best }
    const DUEL_KEY = 'mudrlant.duelRamecky';
    // Odznaky, u kterých dává smysl ukázat postup číslem (ostatní jsou za jeden výkon)
    const COUNTED_BADGES = ['tyden', 'mesic', 'serie-100', 'serie-365', 'bleskovka-20', 'preziti-50', 'sberatel-100'];

    // Za co rámeček je: celá věta. badge = { title, text } odznaku
    const whyText = (item, { badge = null, level = 1, gift = false } = {}) => {
        if (item.id === Ramecky.PLAIN) return 'Obrázek bez ozdoby.';
        if (item.badge && badge) return `${badge.text} Odznak ${badge.title}.`;
        if (gift && item.level && level < item.level) return 'Dárek z truhly nebo ze Sezóny.';
        return `${Look.unlockText(item)}.`;
    };
    // Postup k nezískanému rámečku { have, need }, nebo null (nejde počítat). badge = { value, goal }, counts = Ramecky.countsOf
    const progressOf = (item, { badge = null, level = 1, counts = {} } = {}) => {
        const goal = Ramecky.goalProgress(item, counts);
        if (goal) return goal.need > 1 ? goal : null;
        if (item.prestige) return { have: Math.min(level, 100), need: 100 };
        if (item.badge) return badge && COUNTED_BADGES.includes(item.badge) ? { have: Math.min(badge.goal, Math.max(0, Math.floor(badge.value) || 0)), need: badge.goal } : null;
        return item.level ? { have: Math.min(level, item.level), need: item.level } : null;
    };

    // --- Vykreslení (čisté funkce) ---
    const TAB = 'min-h-[2.25rem] min-w-0 rounded-[0.6rem] px-1 text-[12px] font-black leading-tight';
    const tabsHtml = (tab, ctx) => `<div role="tablist" aria-label="Skupiny rámečků" class="grid grid-cols-3 gap-0.5 rounded-xl bg-slate-200/70 p-0.5 dark:bg-slate-800">${Ramecky.GROUPS.map(group => {
        const { have, all } = Ramecky.countOf(group.id, ctx);
        const on = group.id === tab;
        return `<button type="button" role="tab" data-frame-tab="${group.id}" aria-selected="${on}" class="${TAB} ${on ? 'bg-white text-brand-800 shadow-sm ring-1 ring-slate-200 dark:bg-slate-700 dark:text-white dark:ring-slate-600' : 'text-slate-600 dark:text-slate-300'}">${group.title} <span class="whitespace-nowrap text-[11px] font-bold tabular-nums">${group.ids ? `${have}/${all}` : have}</span></button>`;
    }).join('')}</div>`;
    const badgeMark = (icon, tone) => `<span class="absolute right-0.5 top-0.5 z-10 flex h-4 w-4 items-center justify-center rounded-full ${tone}"><i data-lucide="${icon}" class="h-2.5 w-2.5"></i></span>`;
    // Dlaždice: rámeček kolem prázdného kolečka (obrázek hráče je v náhledu), krátký název, zámek nebo fajfka nasazeného
    const tileHtml = (item, { picked, worn, open, esc }) => `<button type="button" data-frame="${item.id}" aria-pressed="${picked}" aria-label="${esc(`${item.title}${worn ? ' (nasazený)' : open ? '' : ' (zamčený)'}`)}" class="relative flex h-[4.25rem] min-w-0 flex-col items-center justify-end rounded-xl border-2 pb-0.5 active:scale-95 ${picked ? 'border-brand-600 bg-brand-50 dark:border-brand-400 dark:bg-brand-900/40' : 'border-transparent bg-white shadow-sm dark:bg-slate-800'}">
            <span class="flex w-full flex-1 items-center justify-center ${open ? '' : 'opacity-55 grayscale'}"><span class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-500 dark:bg-slate-600 dark:text-slate-300${Frames.frameClass(item.id)}">${item.id === Ramecky.PLAIN ? '<i data-lucide="ban" class="h-4 w-4"></i>' : ''}</span></span>
            <span class="wrap-anywhere block w-full px-0.5 text-center text-[10px] font-bold leading-[0.85rem] text-slate-700 dark:text-slate-200">${esc(Frames.shortName(item))}</span>
            ${worn ? badgeMark('check', 'bg-emerald-600 text-white') : open ? '' : badgeMark('lock', 'bg-slate-500 text-white dark:bg-slate-400 dark:text-slate-900')}
        </button>`;
    // Náhled: obrázek hráče ve vybraném rámečku, název, stav, za co je a postup
    const previewHtml = (item, { avatar, open, worn, why, progress, esc }) => {
        const chip = worn ? ['Nasazený', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'] : open ? ['Máš ho', 'bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-100']
            : ['Zamčený', 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'];
        return `<div data-frame-preview="${item.id}" class="flex h-[7.25rem] items-center gap-2 rounded-2xl bg-white pr-3 shadow-sm dark:bg-slate-800">
                <div class="flex h-full w-[7.5rem] shrink-0 items-center justify-center">${avatar}</div>
                <div class="min-w-0 flex-1" role="status">
                    <p class="wrap-anywhere text-base font-black leading-tight text-slate-800 dark:text-slate-100">${esc(item.title)}</p>
                    <span class="mt-0.5 inline-block rounded-full px-2 text-[11px] font-black leading-[1.15rem] ${chip[1]}">${chip[0]}</span>
                    <p class="mt-0.5 text-[12px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(why)}</p>
                    ${progress ? `<span class="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true"><span class="block h-full w-0 rounded-full bg-gold-500" data-progress="${Math.round(100 * progress.have / progress.need)}"></span></span>
                    <p data-frame-left class="mt-0.5 text-[11px] font-bold leading-tight tabular-nums text-slate-500 dark:text-slate-400">${progress.have} / ${progress.need}, zbývá ${progress.need - progress.have}</p>` : ''}
                </div>
            </div>`;
    };
    // Celé okno. view = { tab, page, picked }, look = lookContext, info = { avatar(item), badge(id), counts, esc, primary }
    const bodyHtml = (view, look, info) => {
        const { esc } = info;
        const items = Ramecky.itemsOf(view.tab, look);
        const pages = Ramecky.pagesOf(items);
        const page = Math.min(view.page, pages - 1);
        const item = Look.find('frames', view.picked) || Look.FRAMES[0];
        const open = Look.isUnlocked(item, look);
        const worn = look.prefs.frame === item.id;
        const badge = item.badge ? info.badge(item.badge) : null;
        const why = whyText(item, { badge, level: look.level, gift: Look.isGift(item) });
        const progress = open ? null : progressOf(item, { badge, level: look.level, counts: info.counts });
        const arrow = (step, icon, label, off) => `<button type="button" data-frame-page="${step}" aria-label="${label}" ${off ? 'disabled' : ''} class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-700 shadow-sm active:scale-95 disabled:opacity-35 dark:bg-slate-800 dark:text-slate-200"><i data-lucide="${icon}" class="h-5 w-5"></i></button>`;
        const action = worn ? ['disabled', 'check', 'Nasazený'] : open ? ['', 'check', 'Použít'] : ['disabled', 'lock', 'Zatím zamčený'];
        return `<div class="flex flex-col gap-2">
                ${previewHtml(item, { avatar: info.avatar(item), open, worn, why, progress, esc })}
                ${tabsHtml(view.tab, look)}
                <div role="group" aria-label="Rámečky" data-frame-grid class="grid h-[13.25rem] grid-cols-4 content-start gap-1">${items.slice(page * Ramecky.PAGE, (page + 1) * Ramecky.PAGE)
                    .map(entry => tileHtml(entry, { picked: entry.id === item.id, worn: look.prefs.frame === entry.id, open: Look.isUnlocked(entry, look), esc })).join('')}</div>
                <div class="flex items-center gap-1.5">
                    ${pages > 1 ? `${arrow(-1, 'chevron-left', 'Předchozí rámečky', page === 0)}<span class="w-8 text-center text-[12px] font-black tabular-nums text-slate-600 dark:text-slate-300" aria-label="Strana ${page + 1} z ${pages}">${page + 1}/${pages}</span>${arrow(1, 'chevron-right', 'Další rámečky', page === pages - 1)}` : ''}
                    <button type="button" data-frame-use ${action[0]} class="${info.primary} min-w-0 !py-2.5"><i data-lucide="${action[1]}" class="h-5 w-5"></i> ${action[2]}</button>
                </div>
            </div>`;
    };

    // --- Ovladač ---
    // ctx (app.js): escapeHtml, primary (třídy hlavního tlačítka), lookContext, avatar(rámeček, třídy), badge(id) → { title, text, value, goal },
    // showDialog, applyProgress, back (zpět do Nastavení), changed (po nasazení), Nest, readJson, writeJson, raw(klíč), userId, keys = { nest, duel, cisty, boss },
    // cleanDays(), bossIds(), badges(), loadRewards, saveRewards, syncRewards, celebrate(položky), off() = zkouška postupu (nic se nezapisuje)
    const create = (ctx) => {
        let view = { tab: 'moje', page: 0, picked: Ramecky.PLAIN };
        const duelPeople = () => {
            const saved = ctx.readJson(DUEL_KEY);
            return saved && typeof saved === 'object' && saved.u === ctx.userId() ? { wins: saved.wins, best: saved.best || null, known: true } : { wins: 0, best: null, known: false };
        };
        const counts = () => {
            const duel = ctx.readJson(ctx.keys.duel);
            return Ramecky.countsOf({
                nest: ctx.Nest ? ctx.Nest.parse(ctx.readJson(ctx.keys.nest)) : null, Nest: ctx.Nest, duelWins: duel && duel.wins, peopleWins: duelPeople().wins,
                cleanDays: ctx.cleanDays(), badges: ctx.badges(), bossIds: ctx.bossIds()
            });
        };
        // Splněné cíle → rámeček mezi dary (i zpětně tomu, kdo podmínku splnil dřív). Počítá se jen po změně uložených dat
        let seen = null;
        const check = () => {
            if (ctx.off() || !Look) return [];
            try {
                const key = [ctx.userId(), ...Object.values(ctx.keys).map(ctx.raw), ctx.raw(DUEL_KEY), Object.keys(ctx.badges()).length].join('|');
                if (key === seen) return [];
                const state = ctx.loadRewards();
                if (!state) return [];
                const due = Ramecky.dueGoals(state.gifts, counts());
                seen = key;
                if (!due.length) return [];
                ctx.saveRewards(Ramecky.withFrames(state, due));
                ctx.celebrate(due);
                ctx.syncRewards();
                return due;
            } catch (error) { console.error(error); return []; }
        };
        // Stav Karetního duelu proti lidem ze serveru (duel_home → liga: vyhry, nejlepsi): { wins: výhry nad lidmi celkem, best: nejlepší liga
        // skončené sezóny nebo null }. Nově odemčené rámečky ligy se oslaví; první zápis na novém zařízení je tichý (hráč je už zná)
        const noteDuel = ({ wins = 0, best = null } = {}) => {
            const before = duelPeople();
            const openAt = (league) => Look.DUEL_FRAMES.filter(item => Look.isUnlocked(item, { gifts: null, duelLeagueBest: league }));
            const had = openAt(before.best);
            ctx.writeJson(DUEL_KEY, { u: ctx.userId(), wins: Math.max(0, Math.floor(wins) || 0), best });
            Look.setDuelLeagueBest(best);
            const fresh = openAt(best).filter(item => !had.includes(item));
            if (before.known && fresh.length) ctx.celebrate(fresh.reverse());
            check();
        };
        const render = (focus = null) => {
            const look = ctx.lookContext();
            const overlay = ctx.showDialog(TITLE, bodyHtml(view, look, {
                esc: ctx.escapeHtml, primary: ctx.primary, badge: ctx.badge, counts: counts(), avatar: (item) => ctx.avatar(item.id, 'h-[4.75rem] w-[4.75rem] text-[2.75rem]')
            }), { onClick });
            ctx.applyProgress(overlay);
            const target = focus ? overlay.querySelector(focus) : null;
            if (target) target.focus({ preventScroll: true });
        };
        const onClick = (event) => {
            const tab = event.target.closest('[data-frame-tab]');
            if (tab) {
                const items = Ramecky.itemsOf(tab.dataset.frameTab, ctx.lookContext());
                view = { ...view, tab: tab.dataset.frameTab, page: Ramecky.pageOf(items, view.picked) };
                render(`[data-frame-tab="${view.tab}"]`);
                return;
            }
            const step = event.target.closest('[data-frame-page]');
            if (step) {
                const by = Number(step.dataset.framePage);
                view = { ...view, page: Math.max(0, view.page + by) };
                render(`[data-frame-page="${by}"]:not([disabled]), [data-frame-page]:not([disabled])`);
                return;
            }
            const tile = event.target.closest('[data-frame]');
            if (tile) { view = { ...view, picked: tile.dataset.frame }; render(`[data-frame="${view.picked}"]`); return; }
            if (event.target.closest('[data-frame-use]') && Look.setPref('frame', view.picked, ctx.lookContext())) { ctx.changed(); ctx.back(); }
        };
        const open = () => {
            check();
            const look = ctx.lookContext();
            const worn = look.prefs.frame;
            view = { tab: 'moje', page: Ramecky.pageOf(Ramecky.itemsOf('moje', look), worn), picked: worn };
            render();
        };
        return { open, check, noteDuel, duelBest: () => duelPeople().best, counts };
    };
    return { TITLE, DUEL_KEY, COUNTED_BADGES, whyText, progressOf, bodyHtml, create };
});
