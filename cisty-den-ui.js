// Čistý den na záložce Dnes (docs/sovicka/77-cisty-den.md, SQL blok 92), část app.js: čip se třemi ikonkami (hry dne, Hnízdo,
// zvoneček upozornění) vedle řádku Všechny hry, jednou za den oslava po dosažení čistého dne (CistyDenAnim z cisty-den-anim.js,
// bez ní obyčejná oslava aplikace), panel Čistý den s odměnou a odkazem na kalendář, zápis na server (claim_clean_day) s peříčky
// a balíčkem do Hnízda a okno Kalendář s razítky (clean_days_list, u hosta místní záznam) a tapetou za čistou neděli
// (CistyDenTapeta z cisty-den-tapeta.js). Logika je v cisty-den.js (CistyDen), app.js volá create(ctx) a načítá se v index.html před app.js.
// ctx: escapeHtml, uiArt(name, cls), renderIcons(el), readJson, writeJson, getDayKey(), showDialog(title, body, opts), closeDialog(),
//   dialogBackButton(extra), userId() (id přihlášeného hráče nebo ''), serverOn() (přihlášený hráč a databáze se schématem 92),
//   claim(day) → Promise<{ day, feathers, streak, pack, fresh } | null>, list(from, to) → Promise<{ today, streak, days } | null>,
//   alerts() → počet čekajících upozornění, nestCleanDays(rows) (peříčka do Hnízda), grantPack(id) → nový balíček | null,
//   celebratePack(pack), nestState() → stav Hnízda | null, Nest, calm() → můžeme slavit (záložka Dnes, žádné okno ani jiná oslava),
//   showCelebration(owl, title, text), repaint() (překreslí záložku Dnes), badges() (odznaky Čistý měsíc), reduced() → méně pohybu.
// Žádné inline styly (CSP).
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./cisty-den.js'));
    else root.CistyDenUi = factory(root.CistyDen);
})(typeof self !== 'undefined' ? self : this, (C) => {
    'use strict';
    const WEEK = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
    const NAV = 'flex h-9 w-9 short:h-8 short:w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/70 disabled:opacity-30 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700/70';
    // Kalendář sahá rok zpět (server vrátí nejvýš 401 dnů najednou)
    const MONTHS_BACK = 12;
    // Ze serveru se při načtení berou poslední dva měsíce (série, peříčka a balíčky, celý minulý měsíc pro odznak)
    const RECENT_DAYS = 62;
    const REFRESH_MS = 5 * 60 * 1000;
    const CLAIM_WAIT_MS = 5000;
    const NEST_ICON = 'icons/hnizdo/ikona-hnizdo.webp';
    const cap = (text) => (text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : '');
    const anim = () => (typeof CistyDenAnim !== 'undefined' && CistyDenAnim ? CistyDenAnim : null);
    const tapeta = () => (typeof CistyDenTapeta !== 'undefined' && CistyDenTapeta ? CistyDenTapeta : null);
    const wait = (promise, ms) => Promise.race([promise, new Promise(resolve => setTimeout(() => resolve(null), ms))]);

    const create = (ctx) => {
        const esc = ctx.escapeHtml;
        const today = () => ctx.getDayKey();
        const owner = () => ctx.userId() || 'host';
        const load = () => C.forUser(ctx.readJson(C.KEY), owner());
        const save = (state) => { ctx.writeJson(C.KEY, state); return state; };
        const serverOn = () => Boolean(ctx.userId()) && Boolean(ctx.serverOn());
        let last = null;
        let busy = false;
        let retry = null;
        let loadedAt = 0;
        let loading = null;
        const loadedMonths = new Set();

        // --- Stav dne (dnes-ui.js render: hry dne a řádek Hnízda, upozornění dopočítá app.js) ---
        const status = (input = {}) => {
            let alerts = 0;
            try { alerts = ctx.alerts(); } catch (e) { alerts = 0; }
            last = C.status({ games: input.games, nest: input.nest, alerts });
            return last;
        };

        // --- Čip se třemi ikonkami: hry dne, Hnízdo, upozornění; splněné zeleně s fajfkou, nesplněné šedě s počtem ---
        const PART = 'relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full';
        const PART_ON = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300';
        const PART_OFF = 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300';
        const tick = '<span aria-hidden="true" class="absolute -bottom-0.5 -right-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-emerald-600 text-white ring-1 ring-white dark:bg-emerald-500 dark:ring-slate-800"><i data-lucide="check" class="h-2 w-2 stroke-[4]"></i></span>';
        const count = (n) => `<span aria-hidden="true" class="absolute -right-1 -top-1 flex h-3.5 min-w-[0.875rem] items-center justify-center rounded-full bg-gold-400 px-0.5 text-[9px] font-black leading-none text-brand-950 ring-1 ring-white dark:ring-slate-800">${n > 9 ? '9+' : n}</span>`;
        const part = (key, inner, met, left) => `<span data-cisty-part="${key}" data-met="${met ? 1 : 0}" class="${PART} ${met ? PART_ON : PART_OFF}">${inner}${met ? tick : left > 0 ? count(left) : ''}</span>`;
        const chipHtml = (st) => {
            if (!st) return '';
            const games = st.games.total - st.games.done;
            const nest = st.nest.total - st.nest.done;
            const gamesMet = st.games.total > 0 && games <= 0;
            const label = st.clean ? 'Čistý den: všechno hotové. Otevřít kalendář' : `Čistý den. ${C.missingText(st)}. Otevřít kalendář`;
            return `<button type="button" id="cisty-den" data-action="cisty-kalendar" aria-haspopup="dialog" data-clean="${st.clean ? 1 : 0}" aria-label="${esc(label)}" title="Čistý den" class="flex h-10 shrink-0 items-center gap-1 rounded-[0.875rem] px-1.5 shadow-sm ring-1 transition-transform active:scale-[0.97] ${st.clean ? 'bg-emerald-50 ring-emerald-300 dark:bg-emerald-900/30 dark:ring-emerald-700/70' : 'bg-white ring-slate-200/80 dark:bg-slate-800/80 dark:ring-slate-700/70'}">
                    ${part('hry', '<i data-lucide="gamepad-2" class="h-3.5 w-3.5"></i>', gamesMet, games)}
                    ${part('hnizdo', `<img src="${NEST_ICON}" alt="" draggable="false" class="h-[1.125rem] w-[1.125rem] object-contain${nest > 0 ? ' opacity-70' : ''}">`, nest <= 0, nest)}
                    ${part('upozorneni', '<i data-lucide="bell" class="h-3.5 w-3.5"></i>', st.alerts.left === 0, st.alerts.left)}
                </button>`;
        };

        // --- Panel Čistý den (po oslavě, místo „Dnes máš všechno hotové“) a věta pod tím panelem, dokud čistý den chybí ---
        const rewardLine = (state, day) => {
            const e = state.days[day] || {};
            if (!ctx.userId()) return 'Odměny se ukládají po přihlášení';
            if (!e.srv) return 'Odměna se uloží, až bude spojení';
            const parts = [];
            if (e.f) parts.push(`+${e.f} peříček`);
            if (e.p) parts.push('Blankytný balíček');
            const streak = e.s || C.streakAt(state, day);
            return `${parts.join(' a ')}${streak > 1 ? ` · ${C.plural(streak, 'den', 'dny', 'dní')} v řadě` : ''}`;
        };
        const panelHtml = () => {
            const day = today();
            const state = load();
            if (state.seen !== day || !C.isClean(state, day)) return '';
            return `
                <div id="cisty-den-panel" class="flex shrink-0 items-center gap-2.5 rounded-2xl bg-sky-50 py-2 pl-2.5 pr-2 ring-1 ring-sky-200 dark:bg-sky-900/30 dark:ring-sky-800/60">
                    ${ctx.uiArt('sova-oslava', 'h-11 w-11')}
                    <span class="min-w-0 flex-1"><span class="block text-[15px] font-black leading-tight text-sky-900 dark:text-sky-100">Čistý den</span><span data-cisty-reward class="block wrap-anywhere text-[12px] font-semibold leading-tight text-sky-800 dark:text-sky-200">${esc(rewardLine(state, day))}</span></span>
                    <button type="button" data-action="cisty-kalendar" aria-haspopup="dialog" class="flex min-h-[2.5rem] shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 text-[12.5px] font-black text-sky-800 shadow-sm ring-1 ring-sky-200 active:scale-95 dark:bg-slate-800 dark:text-sky-200 dark:ring-sky-800/60"><i data-lucide="calendar-check" class="h-4 w-4"></i>Kalendář</button>
                </div>`;
        };
        // Věta pod „Dnes máš všechno hotové“: co ještě chybí do čistého dne (prázdná = nic, nebo už je čistý den)
        const hintText = (st) => {
            if (!st || st.clean) return '';
            const parts = [];
            if (st.nest.done < st.nest.total) parts.push('péče v Hnízdě');
            if (st.alerts.left) parts.push(C.plural(st.alerts.left, 'upozornění', 'upozornění', 'upozornění'));
            return parts.length ? `Do čistého dne zbývá ${parts.join(' a ')}` : '';
        };
        // Pro dnes-ui.js render: { status, chip, panel, hint }
        const view = (input) => {
            const st = status(input);
            return { status: st, chip: chipHtml(st), panel: panelHtml(), hint: hintText(st) };
        };

        // --- Zápis na server, peříčka a balíček do Hnízda ---
        const packTitle = () => 'Blankytný balíček';
        const takeRows = (rows) => {
            try { ctx.nestCleanDays(rows); } catch (e) { /* Hnízdo počká */ }
            const packs = [];
            for (const row of rows) {
                const day = row.d || row.day;
                if (!(row.p === true || row.pack === true) || !C.isDay(day)) continue;
                try { const pack = ctx.grantPack(C.packId(day)); if (pack) packs.push(pack); } catch (e) { /* Hnízdo počká */ }
            }
            return packs;
        };
        const claimDay = async (day) => {
            const row = await ctx.claim(day);
            if (!row || row.day !== day) return null;
            save(C.applyServer(load(), row));
            const packs = takeRows([row]);
            return { row, pack: packs[0] || null };
        };
        // Načte poslední dny (nebo měsíc kalendáře) ze serveru: razítka, peříčka a balíčky; zkusí znovu zapsat dnešní čistý den
        const fetchRange = async (from, to) => {
            const data = await ctx.list(from, to);
            if (!data || !Array.isArray(data.days)) return null;
            save(C.applyServer(load(), data.days, { from, to }, today()));
            return data;
        };
        const refresh = (force = false) => {
            if (!serverOn()) return Promise.resolve(null);
            if (loading) return loading;
            if (!force && Date.now() - loadedAt < REFRESH_MS) return Promise.resolve(null);
            loadedAt = Date.now();
            loading = (async () => {
                const day = today();
                const st = load();
                if (st.seen === day && C.pending(st).includes(day)) { try { await claimDay(day); } catch (e) { /* zkusí se příště */ } }
                const from = C.addDays(day, -RECENT_DAYS);
                const data = await fetchRange(from, day);
                // Bez odpovědi (síť, starší databáze) to zkusí znovu nejdřív za minutu
                if (!data) { loadedAt = Date.now() - REFRESH_MS + 60000; return null; }
                const packs = takeRows(data.days);
                if (packs.length && ctx.celebratePack) ctx.celebratePack(packs[0]);
                try { ctx.badges(); } catch (e) { /* odznaky příště */ }
                return data;
            })().catch(() => { loadedAt = Date.now() - REFRESH_MS + 60000; return null; }).finally(() => { loading = null; });
            return loading;
        };

        // --- Oslava jednou za den ---
        const rewardOf = (got) => {
            if (!got) return null;
            if (got.pack || got.row.pack) return { kind: 'pack', title: (got.pack && got.pack.title) || packTitle() };
            return got.row.feathers ? { kind: 'feathers', amount: got.row.feathers } : null;
        };
        // Přihlášený hráč, jehož zápis se nestihl (bez spojení): karta animace by s reward null napsala větu pro hosta
        const PENDING_NOTE = 'Odměna se uloží, až bude spojení.';
        const notePending = () => {
            if (typeof document === 'undefined') return;
            const guest = document.querySelector('[data-cdn-reward="guest"]');
            if (guest) guest.textContent = PENDING_NOTE;
        };
        const celebrate = async (day) => {
            const A = anim();
            let creatures = [];
            try { creatures = C.creaturesOf(ctx.Nest, ctx.nestState()).creatures; } catch (e) { creatures = []; }
            // Druh oslavy (průvod jen s vylíhnutým tvorem, nikdy dvakrát za sebou stejný) a obrázky dopředu, než doběhne zápis
            let kind = '';
            try { kind = A && A.pick ? String(A.pick(day, load().kind, { creatures }) || '') : ''; } catch (e) { kind = ''; }
            if (kind) save(C.markSeen(load(), day, kind));
            try { if (kind && A.preload) A.preload(kind, creatures); } catch (e) { /* obrázky se načtou až při oslavě */ }
            let reward = null;
            let pending = false;
            if (serverOn()) {
                try { reward = rewardOf(await wait(claimDay(day), CLAIM_WAIT_MS)); } catch (e) { reward = null; }
                pending = !reward;
            }
            let reduced = false;
            try { reduced = Boolean(ctx.reduced()); } catch (e) { reduced = false; }
            if (A && A.play) {
                try {
                    const run = A.play({ kind, root: typeof document !== 'undefined' ? document.body : null, creatures, reward, reduced, day });
                    if (pending) notePending();
                    // Hraný druh (průvod bez tvorů nahradí dopis) je příští prevKind
                    const played = await run;
                    if (typeof played === 'string' && played && played !== kind) save(C.markSeen(load(), day, played));
                } catch (e) { /* animace selhala, panel zůstane */ }
            } else if (ctx.showCelebration) {
                const state = load();
                ctx.showCelebration('vitez', 'Čistý den', `Všechny hry dne, péče v Hnízdě i upozornění. ${rewardLine(state, day)}.`);
            }
            try { ctx.badges(); } catch (e) { /* odznaky příště */ }
            ctx.repaint();
        };
        // Po vykreslení záložky Dnes: čistý den a ještě bez oslavy → oslava (jen v klidu, jinak za chvíli znovu)
        const check = (tries = 0) => {
            if (retry) { clearTimeout(retry); retry = null; }
            if (busy || !last || !last.clean) return;
            const day = today();
            if (load().seen === day) return;
            if (!ctx.calm()) {
                if (tries < 40) retry = setTimeout(() => check(tries + 1), 1500);
                return;
            }
            busy = true;
            save(C.markSeen(C.markLocal(load(), day), day));
            celebrate(day).catch(() => null).finally(() => { busy = false; });
        };
        const afterPaint = () => {
            check();
            refresh().then(data => { if (data) ctx.repaint(); });
        };

        // --- Kalendář s razítky ---
        let calMonth = '';
        const cellHtml = (day, now, state) => {
            if (!day) return '<span aria-hidden="true"></span>';
            const n = Number(day.slice(8, 10));
            const e = state.days[day];
            const isToday = day === now;
            if (e) {
                const sunday = C.weekday(day) === 0;
                const label = `${cap(C.longDay(day))}: čistý den${e.p ? ', balíček karet' : ''}${sunday ? ', tapeta' : ''}`;
                return `<span data-cisty-day="${day}" data-clean="1" role="img" aria-label="${esc(label)}" class="relative flex h-10 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-emerald-50 text-[13px] font-black leading-none text-emerald-800 ring-1 short:h-8 dark:bg-emerald-900/40 dark:text-emerald-200 ${isToday ? 'ring-2 ring-gold-400' : 'ring-emerald-300 dark:ring-emerald-700'}">
                        <span>${n}</span><span aria-hidden="true" class="flex h-3.5 w-3.5 -rotate-12 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500"><i data-lucide="check" class="h-2.5 w-2.5 stroke-[4]"></i></span>
                        ${e.p ? '<span aria-hidden="true" class="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-gold-400"></span>' : ''}
                        ${sunday ? '<i data-lucide="image" aria-hidden="true" class="absolute left-0.5 top-0.5 h-2.5 w-2.5 text-sky-600 dark:text-sky-300"></i>' : ''}
                    </span>`;
            }
            if (isToday) return `<span data-cisty-day="${day}" data-today aria-label="${esc(`Dnes, ${C.longDay(day)}: ještě není čistý`)}" role="img" class="flex h-10 items-center justify-center rounded-xl border border-dashed border-slate-400 text-[13px] font-black text-slate-600 short:h-8 dark:border-slate-500 dark:text-slate-300">${n}</span>`;
            return `<span aria-hidden="true" class="flex h-10 items-center justify-center rounded-xl text-[13px] font-bold short:h-8 ${day > now ? 'text-slate-300 dark:text-slate-600' : 'text-slate-400 dark:text-slate-500'}">${n}</span>`;
        };
        const todayLine = () => {
            const st = last;
            if (!st) return '';
            if (st.clean) return '<p data-cisty-today class="flex items-center justify-center gap-1 text-[12.5px] font-black text-emerald-700 dark:text-emerald-300"><i data-lucide="check" class="h-4 w-4"></i>Dnes je čistý den</p>';
            const games = `Hry ${st.games.done}/${st.games.total}`;
            const nest = st.nest.total ? `péče ${st.nest.done}/${st.nest.total}` : 'Hnízdo hotové';
            const alerts = st.alerts.left ? C.plural(st.alerts.left, 'upozornění', 'upozornění', 'upozornění') : 'bez upozornění';
            return `<p data-cisty-today class="text-center text-[12px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Dnes: ${esc(`${games} · ${nest} · ${alerts}`)}</p>`;
        };
        // Tapeta za čistou neděli: PNG se připraví předem (make), tlačítko ji jen uloží (download přímo z kliknutí, na iOS sdílení
        // potřebuje gesto). Drží se jen poslední připravená tapeta, klíč je den a tvorové (po vylíhnutí se připraví znovu).
        const WALL_LABEL = { busy: 'Připravuji tapetu', ready: 'Stáhnout tapetu', failed: 'Zkusit tapetu znovu' };
        let wall = null;
        const wallInput = (day) => {
            let made = { creatures: [], home: null };
            try { made = C.creaturesOf(ctx.Nest, ctx.nestState()); } catch (e) { made = { creatures: [], home: null }; }
            return { creatures: made.creatures, home: made.home, day };
        };
        const wallKey = (input) => JSON.stringify(input);
        const wallState = (day) => {
            const key = wallKey(wallInput(day));
            return wall && wall.key === key ? wall.state : 'busy';
        };
        const paintWallButton = () => {
            if (typeof document === 'undefined' || !wall) return;
            const button = document.querySelector(`#dialog-overlay [data-cisty-tapeta="${wall.day}"]`);
            if (!button) return;
            button.dataset.state = wall.state;
            button.disabled = wall.state === 'busy';
            const label = button.querySelector('[data-cisty-tapeta-label]');
            if (label) label.textContent = WALL_LABEL[wall.state];
        };
        // Nepovedená tapeta se znovu kreslí jen po klepnutí (again)
        const prepareWall = (day, again = false) => {
            const T = tapeta();
            if (!T || !T.make || !C.isDay(day)) return;
            const input = wallInput(day);
            const key = wallKey(input);
            if (wall && wall.key === key && !(again && wall.state === 'failed')) return;
            const job = { key, day, state: 'busy', blob: null };
            wall = job;
            paintWallButton();
            let made = null;
            try { made = Promise.resolve(T.make(input)); } catch (e) { made = Promise.reject(e); }
            made.then((blob) => {
                if (wall !== job) return;
                job.blob = blob || null;
                job.state = blob ? 'ready' : 'failed';
                paintWallButton();
            }).catch(() => {
                if (wall !== job) return;
                job.state = 'failed';
                paintWallButton();
            });
        };
        const calendarBody = () => {
            const now = today();
            const cur = now.slice(0, 7);
            const first = C.shiftMonth(cur, -MONTHS_BACK);
            if (!calMonth || calMonth > cur) calMonth = cur;
            if (calMonth < first) calMonth = first;
            const state = load();
            const prev = C.shiftMonth(calMonth, -1);
            const next = C.shiftMonth(calMonth, 1);
            const streak = C.streakNow(state, now);
            const signed = Boolean(ctx.userId());
            const until = C.untilPack(streak);
            const sun = C.sundays(state, calMonth)[0] || '';
            const T = tapeta();
            const stats = `
                <div class="grid grid-cols-2 gap-1.5">
                    <p data-cisty-streak="${streak}" class="flex flex-col items-center rounded-xl bg-white px-2 py-1.5 text-center shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/70"><span class="text-[18px] font-black leading-tight text-slate-800 dark:text-slate-100">${streak}</span><span class="text-[11px] font-bold leading-tight text-slate-500 dark:text-slate-400">${streak === 1 ? 'čistý den v řadě' : streak >= 2 && streak <= 4 ? 'čisté dny v řadě' : 'čistých dnů v řadě'}</span></p>
                    <p data-cisty-pack="${until}" class="flex flex-col items-center rounded-xl bg-white px-2 py-1.5 text-center shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/70"><span class="text-[18px] font-black leading-tight text-slate-800 dark:text-slate-100">${until}</span><span class="text-[11px] font-bold leading-tight text-slate-500 dark:text-slate-400">${until === 1 ? 'den do balíčku' : until <= 4 ? 'dny do balíčku' : 'dnů do balíčku'}</span></p>
                </div>`;
            const note = signed ? '' : '<p data-cisty-host class="text-center text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Odměny se ukládají po přihlášení. Kalendář je jen v tomhle zařízení.</p>';
            const ws = sun && T ? wallState(sun) : '';
            const wall = sun && T ? `<button type="button" data-cisty-tapeta="${sun}" data-state="${ws}" ${ws === 'ready' || ws === 'failed' ? '' : 'disabled'} class="flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 text-[14px] font-black text-white shadow-sm active:scale-[0.98] disabled:opacity-60 dark:bg-sky-500"><i data-lucide="download" class="h-4 w-4"></i><span data-cisty-tapeta-label>${WALL_LABEL[ws] || WALL_LABEL.ready}</span><span class="text-[11.5px] font-bold opacity-90">za ${esc(C.formatDay(sun))}</span></button>` : '';
            return `
                <div data-cisty-cal="${calMonth}" class="flex flex-col gap-2 short:gap-1.5">
                    <div class="flex items-center gap-2">
                        <button type="button" data-cisty-month="${prev}" aria-label="Předchozí měsíc" class="${NAV}" ${prev < first ? 'disabled' : ''}><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                        <p data-cisty-title class="flex-1 text-center text-[15px] font-black text-slate-800 dark:text-slate-100">${esc(cap(C.monthTitle(calMonth)))}</p>
                        <button type="button" data-cisty-month="${next}" aria-label="Další měsíc" class="${NAV}" ${next > cur ? 'disabled' : ''}><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
                    </div>
                    <div class="grid grid-cols-7 gap-1 text-center text-[10.5px] font-bold uppercase text-slate-500 dark:text-slate-400" aria-hidden="true">${WEEK.map(day => `<span>${day}</span>`).join('')}</div>
                    <div data-cisty-grid class="grid grid-cols-7 gap-1">${C.monthGrid(calMonth).map(day => cellHtml(day, now, state)).join('')}</div>
                    ${todayLine()}
                    ${stats}
                    <p class="text-center text-[11px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Za 7 čistých dnů v řadě Blankytný balíček karet, za čistou neděli tapeta.</p>
                    ${note}
                    ${wall}
                    ${ctx.dialogBackButton('!py-2 short:hidden')}
                </div>`;
        };
        // Klepnutí: hotová tapeta se uloží hned (bez čekání, kvůli gestu), nepovedená se připraví znovu
        const downloadWallpaper = (button) => {
            const T = tapeta();
            const day = button.dataset.cistyTapeta;
            if (!T || !C.isDay(day)) return;
            if (!wall || wall.day !== day || wall.state !== 'ready' || !wall.blob) { prepareWall(day, true); return; }
            let saved = null;
            try { saved = T.download(wall.blob, `mudrlant-tapeta-${day}.png`); } catch (e) { saved = null; }
            Promise.resolve(saved).then((how) => {
                if (how !== 'failed' || typeof document === 'undefined') return;
                const label = document.querySelector(`#dialog-overlay [data-cisty-tapeta="${day}"] [data-cisty-tapeta-label]`);
                if (label) label.textContent = 'Nepovedlo se, zkus znovu';
            }).catch(() => null);
        };
        const paintCalendar = (focus = '') => {
            ctx.showDialog('Čistý den', calendarBody(), {
                onClick: (event) => {
                    const nav = event.target.closest('[data-cisty-month]');
                    const wall = event.target.closest('[data-cisty-tapeta]');
                    if (wall) { downloadWallpaper(wall); return; }
                    if (!nav || nav.disabled) return;
                    calMonth = nav.dataset.cistyMonth;
                    paintCalendar(nav.getAttribute('aria-label'));
                    loadMonth(calMonth);
                }
            });
            if (focus && typeof document !== 'undefined') {
                const again = document.querySelector(`#dialog-overlay [aria-label="${focus}"]`);
                const target = again && again.disabled ? document.querySelector('#dialog-overlay [data-cisty-month]:not([disabled])') : again;
                if (target) target.focus({ preventScroll: true });
            }
            const sun = tapeta() ? C.sundays(load(), calMonth)[0] : '';
            if (sun) prepareWall(sun);
        };
        // Starší měsíc ze serveru (jednou za otevření aplikace); po načtení se okno překreslí, je-li pořád na tom měsíci
        const loadMonth = (month) => {
            if (!serverOn() || loadedMonths.has(month)) return;
            loadedMonths.add(month);
            const range = C.monthRange(month);
            const to = range.to > today() ? today() : range.to;
            if (to < range.from) return;
            fetchRange(range.from, to).then(data => {
                if (!data) { loadedMonths.delete(month); return; }
                const open = typeof document !== 'undefined' && document.querySelector(`#dialog-overlay [data-cisty-cal="${month}"]`);
                if (open) paintCalendar();
            }).catch(() => loadedMonths.delete(month));
        };
        const openCalendar = (month = '') => {
            calMonth = month || today().slice(0, 7);
            paintCalendar();
            if (calMonth !== today().slice(0, 7) || Date.now() - loadedAt > REFRESH_MS) loadMonth(calMonth);
        };

        // Odznaky Čistý měsíc (quiz-core.js skupina cisty-mesic): x.clean = { months }
        const badgeContext = () => ({ months: C.fullMonths(load()) });

        return { view, status, chipHtml, panelHtml, hintText, afterPaint, check, refresh, openCalendar, badgeContext, get last() { return last; }, get busy() { return busy; } };
    };
    return { create };
});
