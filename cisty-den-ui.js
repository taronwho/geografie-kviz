// Čistý den na záložce Dnes (docs/sovicka/77-cisty-den.md, SQL bloky 92 a 96), část app.js. Čistý den je překvapení: na Dnes není
// čip s podmínkami ani věta, co chybí (od 22. 12. 2026). Jednou za den oslava po dosažení čistého dne (CistyDenAnim z cisty-den-anim.js,
// bez ní obyčejná oslava aplikace), panel Čistý den s odměnou a odkazem na kalendář, zápis na server (claim_clean_day) s peříčky,
// předměty a balíčkem do Hnízda a okno Kalendář s razítky (clean_days_list, u hosta místní záznam) a tapetou za čistou neděli
// (CistyDenTapeta z cisty-den-tapeta.js). Logika je v cisty-den.js (CistyDen), app.js volá create(ctx) a načítá se v index.html před app.js.
// ctx: escapeHtml, uiArt(name, cls), renderIcons(el), readJson, writeJson, getDayKey(), showDialog(title, body, opts), closeDialog(),
//   dialogBackButton(extra), userId() (id přihlášeného hráče nebo ''), serverOn() (přihlášený hráč a databáze se schématem 92),
//   claim(day) → Promise<{ day, feathers, streak, pack, fresh, items, pk } | null>, list(from, to) → Promise<{ today, streak, days } | null>,
//   alerts() → počet čekajících upozornění, nestCleanDays(rows) (peříčka a předměty do Hnízda), grantPack(id) → nový balíček | null,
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
        // Po odhlášení patří dny dál poslednímu účtu (postup-ucty.js), host = na telefonu ještě nikdo přihlášený nebyl
        const owner = () => ctx.userId() || (ctx.lastUser && ctx.lastUser()) || 'host';
        // (den, který starší verze zapsala po odhlášení jako host, patří taky jemu, ať se dnešek neslaví podruhé)
        const load = () => { const raw = ctx.readJson(C.KEY); return C.forUser(!ctx.userId() && raw && raw.u === 'host' ? { ...raw, u: owner() } : raw, owner()); };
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

        // --- Odměna dne: co opravdu přibylo do Hnízda (odměna cisty|den po proměnách: materiál bez stavby a chybějící ozdoba jako
        // peříčka, ozdoba už konkrétní), jinak co poslal server ({ f, i }) ---
        const OZDOBA = { name: 'Ozdoba do Hnízda', art: 'icons/hnizdo/ozdoba-vetvicka.webp' };
        const gotOf = (day, e = {}) => {
            try {
                const st = ctx.nestState();
                const g = st && st.g && st.g[`cisty|${day}`];
                if (g && typeof g === 'object') return { f: Math.max(0, Math.round(Number(g.f) || 0)), i: g.i && typeof g.i === 'object' ? g.i : {} };
            } catch (err) { /* bez Hnízda podle serveru */ }
            return { f: e.f || 0, i: e.i || {} };
        };
        const itemOf = (id, n) => {
            const N = ctx.Nest;
            const known = N && N.ITEMS && N.ITEMS[id];
            if (!known && id !== 'ozdoba') return null;
            const name = known ? known.name : OZDOBA.name;
            let art = OZDOBA.art;
            try { if (known && N.itemArt) art = N.itemArt(id); } catch (err) { art = OZDOBA.art; }
            return { kind: 'item', id, n, name, art, label: known && known.tier === 'mat' ? 'Na stavbu hnízd' : 'Do Hnízda' };
        };
        const itemsOf = (items) => Object.entries(items || {}).map(([id, n]) => itemOf(id, Math.max(1, Math.round(Number(n) || 1)))).filter(Boolean);
        const itemText = (item) => `${item.name}${C.itemCount(item.n)}`;

        // --- Panel Čistý den (po oslavě, místo panelu „Dnes máš všechno hotové“ v dnes-ui.js doneHtml) ---
        // Věta s odměnou do náhradní oslavy bez animace
        const rewardLine = (state, day) => {
            const e = state.days[day] || {};
            if (!ctx.userId()) return 'Odměny se ukládají po přihlášení';
            if (!e.srv) return 'Odměna se uloží, až bude spojení';
            const got = gotOf(day, e);
            const parts = [];
            if (got.f) parts.push(`+${got.f} peříček`);
            parts.push(...itemsOf(got.i).map(itemText));
            parts.push(...C.packsOf(e).map(p => p.title));
            const streak = e.s || C.streakAt(state, day);
            const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} a ${parts[parts.length - 1]}` : parts.join('');
            return `${list}${streak > 1 ? ` · ${C.plural(streak, 'den', 'dny', 'dní')} v řadě` : ''}`;
        };
        // Panel nemá odměnu (hráč ji právě viděl v oslavě, přání hráče 27. 12. 2026), jen co se s ní děje, když se zatím nepřipsala.
        // Série dnů je tlačítko do kalendáře, pod názvem jsou tlačítka Přehledu dne (buttons, prehled-dne-ui.js pill)
        const panelHtml = (buttons = '') => {
            const day = today();
            const state = load();
            if (state.seen !== day || !C.isClean(state, day)) return '';
            const e = state.days[day] || {};
            const note = !ctx.userId() ? 'Odměny se ukládají po přihlášení' : e.srv ? '' : 'Odměna se uloží, až bude spojení';
            const streak = e.s || C.streakAt(state, day);
            const chip = streak > 1 ? `${C.plural(streak, 'den', 'dny', 'dní')} v řadě` : 'Kalendář';
            return `
                <div id="cisty-den-panel" class="prd-panel">
                    ${ctx.uiArt('sova-oslava', 'h-14 w-14')}
                    <span class="min-w-0 flex-1">
                        <span class="prd-panel-hlava"><span class="prd-panel-nazev">Čistý den</span><button type="button" data-action="cisty-kalendar" aria-haspopup="dialog"${streak > 1 ? ` aria-label="${esc(`${chip}, otevřít kalendář čistých dnů`)}"` : ''} class="prd-panel-cip"><i data-lucide="calendar-check" class="h-4 w-4 shrink-0"></i>${esc(chip)}</button></span>
                        ${note ? `<span data-cisty-note class="prd-panel-text">${esc(note)}</span>` : ''}${buttons}
                    </span>
                </div>`;
        };
        // Pro dnes-ui.js render: { status, panel }. Čistý den je překvapení (přání uživatele 22. 12. 2026): na Dnes není čip
        // s podmínkami ani věta, co do čistého dne chybí, panel s odměnou přijde až po oslavě
        const view = (input) => {
            const st = status(input);
            return { status: st, panel: panelHtml(input && input.buttons) };
        };

        // --- Zápis na server, peříčka, předměty a balíček do Hnízda ---
        // Balíčky dne: starší (p, Blankytný za 7 dnů v řadě) i nové (k: Pískový, milníky 60, 120 a 360); Hnízdo dá každý jen jednou
        const takeRows = (rows) => {
            try { ctx.nestCleanDays(rows); } catch (e) { /* Hnízdo počká */ }
            const packs = [];
            for (const row of rows) {
                const day = row.d || row.day;
                if (!C.isDay(day)) continue;
                const kinds = [...(row.p === true || row.pack === true ? [''] : []), ...[row.k, row.pk].filter(k => typeof k === 'string' && C.PACKS[k])];
                for (const k of kinds) {
                    try { const pack = ctx.grantPack(C.packId(day, k)); if (pack) packs.push(pack); } catch (e) { /* Hnízdo počká */ }
                }
            }
            return packs;
        };
        // Odpověď serveru patří hráči, který se ptal (me). Přihlásí-li se mezitím v druhé kartě prohlížeče jiný, zahodí se s chybou, ať se peříčka
        // nezapíšou do cizího Hnízda. Svému hráči ji server dá znovu, až se vrátí
        const ask = async (me, run) => {
            const same = () => { if (ctx.userId() !== me) throw new Error('Mezitím se přihlásil jiný účet.'); };
            same();
            const value = await run();
            same();
            return value;
        };
        const claimDay = async (day, me = ctx.userId()) => {
            const row = await ask(me, () => ctx.claim(day));
            if (!row || row.day !== day) return null;
            save(C.applyServer(load(), row));
            const packs = takeRows([row]);
            return { row, packs };
        };
        // Načte poslední dny (nebo měsíc kalendáře) ze serveru: razítka, peříčka a balíčky; zkusí znovu zapsat dnešní čistý den
        const fetchRange = async (from, to, me = ctx.userId()) => {
            const data = await ask(me, () => ctx.list(from, to));
            if (!data || !Array.isArray(data.days)) return null;
            save(C.applyServer(load(), data.days, { from, to }, today()));
            return data;
        };
        const refresh = (force = false) => {
            if (!serverOn()) return Promise.resolve(null);
            if (loading) return loading;
            if (!force && Date.now() - loadedAt < REFRESH_MS) return Promise.resolve(null);
            loadedAt = Date.now();
            const me = ctx.userId();
            loading = (async () => {
                const day = today();
                const st = load();
                if (st.seen === day && C.pending(st).includes(day)) { try { await claimDay(day, me); } catch (e) { /* zkusí se příště */ } }
                const from = C.addDays(day, -RECENT_DAYS);
                const data = await fetchRange(from, day, me);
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
        // Odměna pro animaci: peříčka, předměty do Hnízda a balíčky (CistyDenAnim, cisty-den-darky.js: každá věc ve svém dárku).
        // Podle toho, co opravdu přibylo do Hnízda; balíček s názvem z Hnízda, jinak podle druhu dne (už udělený balíček se neopakuje,
        // ale v oslavě dne zůstane)
        const rewardOf = (claimed) => {
            if (!claimed) return null;
            const { row } = claimed;
            const got = gotOf(row.day, { f: row.feathers, i: row.items });
            const list = [];
            if (got.f) list.push({ kind: 'feathers', amount: got.f });
            list.push(...itemsOf(got.i));
            const granted = claimed.packs || [];
            const packs = C.packsOf({ p: row.pack, k: row.pk });
            packs.forEach((p, n) => {
                const g = granted.find(x => x && x.key && x.key.endsWith(C.packId(row.day, p.k))) || granted[n] || null;
                list.push({ kind: 'pack', title: (g && g.title) || p.title, egg: g ? g.egg !== false : p.k !== 'karty', look: p.k ? { karty: 'cistyk', m60: 'cisty60', m120: 'cisty120', m360: 'cisty360' }[p.k] : 'cisty' });
            });
            return list.length > 1 ? list : list[0] || null;
        };
        // Přihlášený hráč, jehož zápis se nestihl (bez spojení): animace místo věty pro hosta napíše tuto (parametr note)
        const PENDING_NOTE = 'Odměna se uloží, až bude spojení.';
        const celebrate = async (day) => {
            const A = anim();
            if (ctx.sound) { ctx.sound.prepare('den'); ctx.sound.prepare('pulnoc'); }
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
                    const run = A.play({ kind, root: typeof document !== 'undefined' ? document.body : null, creatures, reward, reduced, day, note: pending ? PENDING_NOTE : undefined, sound: ctx.sound || null });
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
                const pack = e.p || e.k;
                const label = `${cap(C.longDay(day))}: čistý den${pack ? ', balíček karet' : ''}${sunday ? ', tapeta' : ''}`;
                return `<span data-cisty-day="${day}" data-clean="1" role="img" aria-label="${esc(label)}" class="relative flex h-10 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-emerald-50 text-[13px] font-black leading-none text-emerald-800 ring-1 short:h-8 dark:bg-emerald-900/40 dark:text-emerald-200 ${isToday ? 'ring-2 ring-gold-400' : 'ring-emerald-300 dark:ring-emerald-700'}">
                        <span>${n}</span><span aria-hidden="true" class="flex h-3.5 w-3.5 -rotate-12 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500"><i data-lucide="check" class="h-2.5 w-2.5 stroke-[4]"></i></span>
                        ${pack ? '<span aria-hidden="true" class="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-gold-400"></span>' : ''}
                        ${sunday ? '<i data-lucide="image" aria-hidden="true" class="absolute left-0.5 top-0.5 h-2.5 w-2.5 text-sky-600 dark:text-sky-300"></i>' : ''}
                    </span>`;
            }
            if (isToday) return `<span data-cisty-day="${day}" data-today aria-label="${esc(`Dnes, ${C.longDay(day)}: ještě není čistý`)}" role="img" class="flex h-10 items-center justify-center rounded-xl border border-dashed border-slate-400 text-[13px] font-black text-slate-600 short:h-8 dark:border-slate-500 dark:text-slate-300">${n}</span>`;
            return `<span aria-hidden="true" class="flex h-10 items-center justify-center rounded-xl text-[13px] font-bold short:h-8 ${day > now ? 'text-slate-300 dark:text-slate-600' : 'text-slate-400 dark:text-slate-500'}">${n}</span>`;
        };
        // Pod mřížkou jen „Dnes je čistý den“ (podmínky ani odměny dopředu neprozrazuje)
        const todayLine = () => (last && last.clean ? '<p data-cisty-today class="flex items-center justify-center gap-1 text-[12.5px] font-black text-emerald-700 dark:text-emerald-300"><i data-lucide="check" class="h-4 w-4"></i>Dnes je čistý den</p>' : '');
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
            const sun = C.sundays(state, calMonth)[0] || '';
            const T = tapeta();
            const stats = `
                <p data-cisty-streak="${streak}" class="flex items-baseline justify-center gap-1.5 rounded-xl bg-white px-2 py-1.5 text-center shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/70"><span class="text-[18px] font-black leading-tight text-slate-800 dark:text-slate-100">${streak}</span><span class="text-[12px] font-bold leading-tight text-slate-500 dark:text-slate-400">${streak === 1 ? 'čistý den v řadě' : streak >= 2 && streak <= 4 ? 'čisté dny v řadě' : 'čistých dnů v řadě'}</span></p>`;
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

        return { view, status, panelHtml, afterPaint, check, refresh, openCalendar, badgeContext, get last() { return last; }, get busy() { return busy; } };
    };
    return { create };
});
