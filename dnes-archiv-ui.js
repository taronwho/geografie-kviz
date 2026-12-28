// Archiv denních her, okno s kalendářem (přání hráče 20. 12. 2026). Otevírá se z okna Všechny hry dne (dlaždice Archiv, všechny hry)
// a z každé denní hry (odkaz Minulé dny, jen ta hra). Měsíc po měsíci, u každého dne tečky her: zelená = odehráno v ten den,
// modrá = odehráno v archivu, šedá = nehráno. Klepnutí na den ukáže dole dlaždice her toho dne (jen hry, které ten den už byly),
// u Dnešních otázek okno s tématy jako Dnešní otázky. Logika (rozsah dnů, XP, značky) je v dnes-archiv.js, hru spouští app.js (ctx.start).
// Den s devíti a více hrami (od Kvízu dne v archivu, 21. 12. 2026) má dlaždice bez řádku stavu (stav je v tečce a v popisku pro čtečku)
// ve třech sloupcích, a věta o XP je po výběru dne krátce vedle data: okno se tak vejde i na 360×640 v měsíci se šesti týdny.
// app.js volá create(ctx): escapeHtml, showDialog, closeDialog, openChild(label, reopen, open), dialogBackButton(extra), getDayKey,
//   readJson, art(id, cls) → obrázek hry, played() → (id, day, topic) → odehráno v ten den (místní historie hry),
//   topics() → [{ id, title, short, icon(cls) }], dailyResult(topic, day) → { correct } | null, start(id, day, topic).
// Tlačítka archivu nemají data-game (oblíbenost Dalších her na záložce Dnes počítá jen dnešní hry). Žádné inline styly (CSP).
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./dnes-archiv.js'));
    else root.MudrlantDnesArchivUi = factory(root.DnesArchiv);
})(typeof self !== 'undefined' ? self : this, (A) => {
    'use strict';
    const TITLE = 'Archiv denních her';
    const WEEK = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
    const DOT = { day: 'bg-emerald-500', archiv: 'bg-sky-500', '': 'bg-slate-300 dark:bg-slate-600' };
    const DOT_COLS = { 5: 'grid-cols-3', 6: 'grid-cols-3', 7: 'grid-cols-4', 8: 'grid-cols-4', 9: 'grid-cols-5', 10: 'grid-cols-5' };
    // Od kolika her dne jsou dlaždice zhuštěné (bez řádku stavu, menší obrázek)
    const MANY = 9;
    const STATUS = { day: 'Hráno v ten den', archiv: 'V archivu', '': 'Hrát' };
    const TONE = { day: 'text-emerald-700 dark:text-emerald-300', archiv: 'text-sky-700 dark:text-sky-300', '': 'text-slate-500 dark:text-slate-400' };
    // Šipky měsíce i dny mají mít 44 px. V okně jedné hry se vejdou i na nízký displej, v okně všech her tam mají dny jen 36 px a mezeru,
    // jinak by se okno posouvalo
    const NAV = 'flex h-11 w-11 short:-my-0.5 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/70 disabled:opacity-30 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700/70';
    const TILE = 'relative flex min-h-[4.25rem] min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-white px-0.5 py-1.5 shadow-sm ring-1 ring-slate-200/70 transition-transform active:scale-95 short:min-h-[3.25rem] short:py-1 dark:bg-slate-800 dark:ring-slate-700/70';
    const TILE_MANY = 'relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-white px-0.5 py-1 shadow-sm ring-1 ring-slate-200/70 transition-transform active:scale-95 short:py-0.5 dark:bg-slate-800 dark:ring-slate-700/70';
    const cap = (text) => (text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : '');

    const create = (ctx) => {
        const esc = ctx.escapeHtml;
        let only = null; // id hry (okno z jedné hry) nebo null (všechny hry)
        let month = '';
        let pick = '';
        const ids = () => (only ? [only] : null);
        const titleOf = () => (only ? `Archiv · ${A.game(only).short}` : TITLE);
        const state = () => A.parse(ctx.readJson(A.KEY));

        // Dnešní otázky: kolik témat dne je hotových (v ten den nebo v archivu)
        const topicMark = (st, played, topic, day) => (played('daily', day, topic) ? 'day' : A.entry(st, 'daily', day, topic) ? 'archiv' : '');
        const dailyCount = (st, played, day) => ctx.topics().filter(topic => topicMark(st, played, topic.id, day)).length;

        const cellHtml = (day, today, st, played) => {
            if (!day) return '<span aria-hidden="true"></span>';
            const number = Number(day.slice(8, 10));
            const marks = A.marks(st, day, today, (id, d) => played(id, d), ids());
            if (!marks.length) {
                const isToday = day === today;
                return `<span ${isToday ? 'data-archiv-today ' : ''}class="flex ${only ? 'h-11' : 'h-11 short:h-9'} items-center justify-center rounded-xl text-[13px] font-bold ${isToday ? 'text-slate-500 border border-dashed border-slate-300 dark:text-slate-400 dark:border-slate-600' : 'text-slate-300 dark:text-slate-600'}" ${isToday ? 'title="Dnešní hry jsou na záložce Dnes"' : 'aria-hidden="true"'}>${number}</span>`;
            }
            const selected = day === pick;
            const done = marks.filter(entry => entry.mark).length;
            const size = only ? 'h-1.5 w-1.5' : 'h-1 w-1';
            const dots = marks.map(entry => `<span class="${size} rounded-full ${DOT[entry.mark]}"></span>`).join('');
            // Víc než čtyři hry: tečky ve dvou řádcích, aby se vešly do úzké dlaždice (osm her by na 360 px přetekly, devět po pěti)
            const dotRow = marks.length > 4 ? `grid ${DOT_COLS[marks.length] || 'grid-cols-4'} gap-0.5` : 'flex gap-0.5';
            const label = `${cap(A.longDay(day))}: ${only ? (done ? STATUS[marks[0].mark] : 'nehráno') : `hotovo ${done} z ${marks.length} her`}`;
            return `<button type="button" data-archiv-day="${day}" aria-pressed="${selected}" aria-label="${esc(label)}" class="flex ${only ? 'h-11' : 'h-11 short:h-9'} min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[13px] font-black leading-none transition-transform active:scale-95 short:gap-0.5 ${selected ? 'btn-3d bg-brand-700 text-white' : 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700/70'}"><span>${number}</span><span class="${dotRow}" aria-hidden="true">${dots}</span></button>`;
        };
        const tileHtml = (entry, day, st, played, many = false) => {
            const g = A.game(entry.id);
            let status = STATUS[entry.mark];
            let mark = entry.mark;
            if (entry.id === 'daily') {
                const count = dailyCount(st, played, day);
                const total = ctx.topics().length;
                status = count ? `${count}/${total} témat` : 'Vybrat téma';
                mark = count >= total ? (entry.mark || 'archiv') : count ? entry.mark : '';
            }
            return `<button type="button" data-archiv-play="${entry.id}" data-archiv-at="${day}" aria-label="${esc(`${g.label}, ${A.formatDay(day)}: ${status}`)}" class="${many ? TILE_MANY : TILE}">
                    ${ctx.art(entry.id, many ? 'h-7 w-7 short:h-6 short:w-6' : 'h-8 w-8 short:h-7 short:w-7')}
                    <span class="block max-w-full wrap-anywhere text-[11px] font-black leading-tight text-slate-800 dark:text-slate-100">${esc(g.short)}</span>
                    ${many ? '' : `<span class="block max-w-full wrap-anywhere text-[10px] font-bold leading-tight short:hidden ${TONE[mark]}">${esc(status)}</span>`}
                    <span aria-hidden="true" class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${mark ? DOT[mark] : 'bg-gold-500'}"></span>
                </button>`;
        };
        const bodyHtml = () => {
            const today = ctx.getDayKey();
            const range = A.monthRange(today, ids());
            const st = state();
            const left = A.xpLeft(st, today);
            const note = `<p data-archiv-xp class="text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Hra z archivu dá půlku XP, nejvýš ${A.XP_GAMES} her denně (dnes ještě ${left}). Do sérií a pořadí se nepočítá.</p>`;
            // Po výběru dne stačí krátce vedle data (místo pod dlaždicemi), celá věta je vidět před výběrem
            const shortNote = `<p data-archiv-xp class="shrink-0 text-[11px] font-bold text-slate-500 dark:text-slate-400">${left ? `Půlka XP, dnes ještě ${left} ${A.gamesWord(left)}` : 'Dnes už bez XP'}</p>`;
            if (!range) {
                const g = only ? A.game(only) : null;
                return `<div data-archiv-cal="${only || 'vse'}" class="flex flex-col gap-2"><p data-archiv-empty class="rounded-2xl bg-white px-3 py-4 text-center text-sm font-semibold text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300">${esc(g ? `${g.label} je novinka. Minulé dny tu budou od zítřka.` : 'Minulé dny tu budou od zítřka.')}</p>${ctx.dialogBackButton('!py-2')}</div>`;
            }
            if (!month || month < range.from || month > range.to) month = (pick || A.defaultDay(today, ids())).slice(0, 7);
            if (pick && (pick.slice(0, 7) !== month || !A.gamesOn(pick, today, ids()).length)) pick = '';
            const played = ctx.played();
            const prev = A.shiftMonth(month, -1);
            const next = A.shiftMonth(month, 1);
            const cells = A.monthGrid(month).map(day => cellHtml(day, today, st, played)).join('');
            const games = pick ? A.marks(st, pick, today, (id, d) => played(id, d), ids()) : [];
            const many = games.length >= MANY;
            const cols = games.length === 1 ? 'grid-cols-1' : games.length === 2 ? 'grid-cols-2' : many ? 'grid-cols-3' : games.length >= 7 ? 'grid-cols-4' : 'grid-cols-3';
            const panel = pick
                ? `<section data-archiv-pick="${pick}" class="flex flex-col gap-1.5" aria-label="${esc(cap(A.longDay(pick)))}">
                        <div class="flex items-baseline justify-between gap-2"><p class="min-w-0 text-[13px] font-black text-slate-700 dark:text-slate-200">${esc(cap(A.longDay(pick)))}</p>${shortNote}</div>
                        <div class="grid ${cols} gap-1.5">${games.map(entry => tileHtml(entry, pick, st, played, many)).join('')}</div>
                    </section>`
                : '<p data-archiv-hint class="py-2 text-center text-[13px] font-semibold text-slate-500 dark:text-slate-400">Klepni na den a vyber hru.</p>';
            return `
                <div data-archiv-cal="${only || 'vse'}" class="flex flex-col gap-2 short:gap-1.5">
                    <div class="flex items-center gap-2">
                        <button type="button" data-archiv-month="${prev}" aria-label="Předchozí měsíc" class="${NAV}" ${prev < range.from ? 'disabled' : ''}><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                        <p data-archiv-title class="flex-1 text-center text-[15px] font-black text-slate-800 dark:text-slate-100">${esc(cap(A.monthTitle(month)))}</p>
                        <button type="button" data-archiv-month="${next}" aria-label="Další měsíc" class="${NAV}" ${next > range.to ? 'disabled' : ''}><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
                    </div>
                    <div class="grid grid-cols-7 gap-1 text-center text-[10.5px] font-bold uppercase text-slate-500 dark:text-slate-400" aria-hidden="true">${WEEK.map(day => `<span>${day}</span>`).join('')}</div>
                    <div data-archiv-grid class="grid grid-cols-7 gap-1 short:gap-y-0.5">${cells}</div>
                    <p class="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400"><span class="flex items-center gap-1"><span class="h-1.5 w-1.5 rounded-full ${DOT.day}"></span>v ten den</span><span class="flex items-center gap-1"><span class="h-1.5 w-1.5 rounded-full ${DOT.archiv}"></span>v archivu</span><span class="flex items-center gap-1"><span class="h-1.5 w-1.5 rounded-full ${DOT['']}"></span>nehráno</span></p>
                    ${panel}
                    ${pick ? '' : note}
                    ${ctx.dialogBackButton('!py-2 short:hidden')}
                </div>`;
        };
        const paint = () => {
            ctx.showDialog(titleOf(), bodyHtml(), {
                onClick: (event) => {
                    const cell = event.target.closest('[data-archiv-day]');
                    const nav = event.target.closest('[data-archiv-month]');
                    const play = event.target.closest('[data-archiv-play]');
                    if (play) { choose(play.dataset.archivPlay, play.dataset.archivAt); return; }
                    if (!cell && !nav) return;
                    const focus = cell ? `[data-archiv-day="${cell.dataset.archivDay}"]` : `[aria-label="${nav.getAttribute('aria-label')}"]`;
                    if (cell) pick = cell.dataset.archivDay;
                    else { month = nav.dataset.archivMonth; pick = ''; }
                    paint();
                    const again = document.querySelector(`#dialog-overlay ${focus}`);
                    const target = again && again.disabled ? document.querySelector('#dialog-overlay [data-archiv-month]:not([disabled])') : again;
                    if (target) target.focus({ preventScroll: true });
                }
            });
        };
        // Okno s tématy Dnešních otázek vybraného dne (jako okno Dnešní otázky)
        const topicsHtml = (day) => {
            const st = state();
            const played = ctx.played();
            const tiles = ctx.topics().map(topic => {
                const mark = topicMark(st, played, topic.id, day);
                const result = mark === 'day' ? ctx.dailyResult(topic.id, day) : mark === 'archiv' ? A.entry(st, 'daily', day, topic.id) : null;
                const good = result ? Boolean(result.correct || result.ok) : false;
                const badge = !mark ? '<span aria-hidden="true" class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold-500"></span>'
                    : `<span aria-hidden="true" class="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full text-white ${good ? 'bg-emerald-600' : 'bg-rose-600'}"><i data-lucide="${good ? 'check' : 'x'}" class="h-3 w-3 stroke-[3]"></i></span>`;
                const status = mark === 'day' ? 'V ten den' : mark === 'archiv' ? 'V archivu' : 'Hrát';
                return `<button type="button" data-archiv-topic="${esc(topic.id)}" data-archiv-at="${day}" aria-label="${esc(`${topic.title}, ${A.formatDay(day)}: ${status}`)}" class="${TILE}">
                        ${topic.icon('h-8 w-8 short:h-7 short:w-7')}
                        <span class="block max-w-full wrap-anywhere text-[10.5px] font-black leading-tight text-slate-800 dark:text-slate-100">${esc(topic.short)}</span>
                        <span class="block max-w-full wrap-anywhere text-[10px] font-bold leading-tight short:hidden ${TONE[mark]}">${status}</span>
                        ${badge}
                    </button>`;
            }).join('');
            return `
                <div data-archiv-topics="${day}" class="flex flex-col gap-2.5 short:gap-2">
                    <p class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Otázky z ${esc(A.longDay(day))}, stejné jako ten den.</p>
                    <div class="grid grid-cols-3 gap-2 short:gap-1.5">${tiles}</div>
                    ${ctx.dialogBackButton('!py-2')}
                </div>`;
        };
        const paintTopics = (day) => {
            ctx.showDialog(`Otázky · ${A.formatDay(day)}`, topicsHtml(day), {
                onClick: (event) => {
                    const tile = event.target.closest('[data-archiv-topic]');
                    if (!tile) return;
                    ctx.closeDialog();
                    ctx.start('daily', tile.dataset.archivAt, tile.dataset.archivTopic);
                }
            });
        };
        const choose = (id, day) => {
            if (!A.open(id, day, ctx.getDayKey())) return;
            if (id === 'daily') { pick = day; ctx.openChild('Zpět do archivu', paint, () => paintTopics(day)); return; }
            ctx.closeDialog();
            ctx.start(id, day, '');
        };
        // Otevření: game = jen jedna hra (odkaz Minulé dny ve hře), day = vybraný den (návrat ze hry)
        const open = ({ game = null, day = '' } = {}) => {
            only = game && A.game(game) ? game : null;
            pick = A.isDay(day) ? day : '';
            month = pick ? pick.slice(0, 7) : '';
            paint();
        };
        // Návrat ze hry v archivu: stejné okno (všechny hry, nebo jen ta hra) s dnem, který se hrál
        const back = (day = '') => {
            pick = A.isDay(day) ? day : pick;
            month = pick ? pick.slice(0, 7) : month;
            paint();
        };
        // Návrat z Dnešní otázky v archivu: kalendář a nad ním témata toho dne
        const openTopics = (day) => {
            back(day);
            if (A.open('daily', day, ctx.getDayKey())) ctx.openChild('Zpět do archivu', paint, () => paintTopics(day));
        };
        return { open, back, openTopics, debug: () => ({ only, month, pick }) };
    };
    return { TITLE, create };
});
