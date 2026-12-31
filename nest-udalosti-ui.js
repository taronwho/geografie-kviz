// Hnízdo: okna událostí po návratu, část ovladače nest-ui.js (docs/sovicka/105-okna-po-navratu.md). Když se mezi dvěma návštěvami stalo
// víc věcí, hráč se dozví o všech: odlety, zchladlá a vrácená vejce a nemoci jsou v jednom okně po řádcích, dospělost má vlastní okno
// (s odhalením karty). Nejvýš tři okna po sobě, drobnosti jako věty v prvním z nich. Jediná událost má okno jako dřív (one, nest-pece-ui.js).
// Události můžou přijít i později než první vykreslení (po synchronizaci s účtem): přes jiné otevřené okno se nic neotevře, okna počkají,
// až se zavře. Ukazuje se jen to, co v tu chvíli pořád platí.
// create(ctx): ctx dává pomocníky a kroky ovladače. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUdalostiUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Pořadí řádků v přehledu
    const KINDS = ['flown', 'cooled', 'egg-back', 'super-stored', 'stored-cooled', 'sick'];
    const BLOCKERS = ['dialog-overlay', 'settings-overlay', 'play-chooser', 'photo-zoom', 'photo-source', 'place-info', 'fact-overlay', 'celebration', 'tutorial', 'account-welcome', 'nest-pruvodce'];
    const ADULT_OWN = 2;    // nejvýš tolik dospělých má každý své okno, víc jich je v jednom
    const ADULT_ROWS = 5;
    const NAMES = 3;
    const COMPACT = 5;      // od tolika řádků přehled bez vysvětlivek
    // Kolik znaků drobností se vejde pod přehled podle počtu řádků (okno se nesmí posouvat na 360×640), zbytek řekne krátká zpráva
    const ROOM = [0, 420, 340, 250, 130, 230, 180];

    const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);
    const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} a ${list[list.length - 1]}` : list[0] || '');
    // Jména: nejvýš tři, jinak dvě a kolik je dalších
    const names = (list) => (list.length <= NAMES ? join(list) : `${list.slice(0, NAMES - 1).join(', ')} a ${list.length - NAMES + 1} ${list.length - NAMES + 1 < 5 ? 'další' : 'dalších'}`);
    const eggs = (n) => `${n} ${n < 5 ? 'vejce' : 'vajec'}`;
    // Nové vejce od Mudrlanta za odlet nebo zchladlé vejce
    const newEggs = (n) => (!n ? '' : n === 1 ? 'Mudrlant ti dal nové vejce do skladu. Do hnízda ho vložíš, až budeš chtít.'
        : `Mudrlant ti dal do skladu ${n} ${n < 5 ? 'nová vejce' : 'nových vajec'}. Do hnízda je vložíš, až budeš chtít.`);

    // Platí událost pořád? (mezitím mohla přijít data z jiného zařízení, nebo hráč tvora vyléčil)
    const live = (Nest, state, e) => {
        const c = state.c[e.id];
        switch (e.kind) {
            case 'flown': case 'cooled': return Boolean(c) && c.w === 'memory' && c.end === e.kind;
            case 'egg-back': return Boolean(c) && c.w !== 'memory';
            case 'super-stored': return Boolean(c) && c.w === 'sklad' && !c.hatched;
            case 'stored-cooled': return !c && Boolean(state.x && state.x[e.id]);
            case 'adult': return Boolean(c) && c.w !== 'memory' && Nest.isAdult(c);
            case 'sick': return Boolean(c) && c.w !== 'memory' && Nest.sickList(c).some(ill => ill.id === e.ill);
            case 'new-egg': return Boolean(c) && c.w === 'sklad';
            case 'divine': return Boolean(c) && c.w !== 'memory' && !Nest.hintSeen(state, e.id);
            default: return true;
        }
    };
    // Rozdělení událostí do oken: { windows: [{ kind: 'one' | 'list' | 'adults', events }], small: drobnosti bez vlastního okna }
    const plan = (Nest, state, events) => {
        const seen = new Set();
        const list = events.filter(e => {
            const key = `${e.kind}|${e.id || ''}|${e.ill || ''}`;
            const main = e.kind === 'adult' || e.kind === 'new-egg' || e.kind === 'divine' || KINDS.includes(e.kind);
            if (!live(Nest, state, e) || (main && seen.has(key))) return false;
            seen.add(key);
            return true;
        });
        const adults = list.filter(e => e.kind === 'adult');
        const rest = list.filter(e => KINDS.includes(e.kind));
        const small = list.filter(e => e.kind !== 'adult' && e.kind !== 'divine' && !KINDS.includes(e.kind));
        const windows = [];
        if (rest.length) windows.push({ kind: rest.length === 1 || rest.every(e => e.kind === 'egg-back') ? 'one' : 'list', events: rest });
        if (adults.length > ADULT_OWN) windows.push({ kind: 'adults', events: adults });
        else adults.forEach(e => windows.push({ kind: 'one', events: [e] }));
        if (windows.length) windows[0].events = [...windows[0].events, ...small];
        // Božské vejce za splněný cíl (oddíl 180): vlastní okno až po ostatních, ať je poslední a největší
        list.filter(e => e.kind === 'divine').forEach(e => windows.push({ kind: 'one', events: [e] }));
        return { windows, small };
    };
    // Řádky přehledu: { kind, ids, title, text }; fem = shoda podle rodu tvora (nest-ui.js)
    const rows = (Nest, state, events, { fem, plural }) => KINDS.map(kind => {
        const list = events.filter(e => e.kind === kind);
        const ids = [...new Set(list.map(e => e.id))];
        const n = ids.length;
        if (!n) return null;
        const c = state.c[ids[0]];
        const name = (id) => state.c[id].name || Nest.SPECIES[state.c[id].sp].short;
        const they = (f, m) => (ids.every(id => fem(state.c[id], true, false)) ? f : m);
        // Víc tvorů naráz: „odletěly“, jen když mají křídla všichni, jinak „odešly“ (nest-skupiny.js partWord)
        const spOf = (id) => (state.c[id] || {}).sp;
        const goneSp = spOf(ids.find(id => Nest.partWord(spOf(id), 'ted') === 'odejde') || ids[0]);
        const row = {
            flown: () => (n === 1 ? [`${name(ids[0])} ${fem(c, Nest.partWord(c && c.sp, 'ona'), Nest.partWord(c && c.sp, 'on'))} do lesa`, `Bylo ${fem(c, 'jí', 'mu')} smutno. Vzpomínka zůstává v Sovím lese.`]
                : [`Do lesa ${they(Nest.partWord(goneSp, 'ony'), Nest.partWord(goneSp, 'oni'))}: ${names(ids.map(name))}`, 'Bylo jim smutno. Vzpomínky zůstávají v Sovím lese.']),
            cooled: () => (n === 1 ? ['Vejce zchladlo', 'Dlouho ho nikdo nezahřál. Vzpomínka zůstává v Sovím lese.']
                : [`${n < 5 ? 'Zchladla' : 'Zchladlo'} ${eggs(n)}`, 'Dlouho je nikdo nezahřál. Vzpomínky zůstávají v Sovím lese.']),
            'egg-back': () => (n === 1 ? ['Vejce je zpátky', 'Zchladlo chybou aplikace. Mudrlant ho vrátil do skladu.']
                : [`${n < 5 ? 'Zpátky jsou' : 'Zpátky je'} ${eggs(n)}`, 'Zchladla chybou aplikace. Mudrlant je vrátil do skladu.']),
            'super-stored': () => (n === 1 ? [`${Nest.eggName(c)} je ve skladu`, 'Dlouho ho nikdo nezahřál, ale nevychladne. Vlož ho zpátky, až budeš mít čas.']
                : [`Do skladu ${n < 5 ? 'se přesunula' : 'se přesunulo'} ${eggs(n)}`, 'Dlouho je nikdo nezahřál, ale nevychladnou. Vlož je zpátky, až budeš mít čas.']),
            'stored-cooled': () => [n === 1 ? 'Vejce ve skladu vychladlo' : `Ve skladu ${n < 5 ? 'vychladla' : 'vychladlo'} ${eggs(n)}`,
                `${n === 1 ? 'Bylo' : 'Byla'} tam moc dlouho. Máš za ${n === 1 ? 'něj' : 'ně'} ${plural(list.reduce((sum, e) => sum + (e.feathers || 0), 0), 'peříčko', 'peříčka', 'peříček')}.`],
            // Jedna či dvě nemoci s lékem, víc jich jen počtem (co komu pomůže, je vidět v hnízdě)
            sick: () => {
                const spOf = (id) => (state.c[id] ? state.c[id].sp : '');
                const ills = (id) => join(list.filter(e => e.id === id).map(e => lower(Nest.illOf(e.ill, spOf(e.id)).name)));
                const cures = [...new Set(list.map(e => Nest.ITEMS[Nest.ILLS[e.ill].cure].name.toLowerCase()))];
                const few = list.length <= 2;
                const who = n === 1 ? `${name(ids[0])} ${fem(c, 'onemocněla', 'onemocněl')}` : `${they('Onemocněly', 'Onemocněli')}: ${names(ids.map(id => `${name(id)}${few ? ` (${ills(id)})` : ''}`))}`;
                return few ? [n === 1 ? `${who}: ${ills(ids[0])}` : who, `Pomůže ${join(cures)}. ${cures.length > 1 ? 'Léky koupíš' : 'Lék koupíš'} v Tržnici.`]
                    : [who, `${n === 1 ? `Má ${plural(list.length, 'nemoc', 'nemoci', 'nemocí')} najednou.` : ''} Co pomůže, uvidíš v hnízdě. Léky koupíš v Tržnici.`.trim()];
            }
        }[kind]();
        return { kind, ids, title: row[0], text: row[1] };
    }).filter(Boolean);
    // Které věty se vejdou pod přehled (v daném pořadí), ostatní až po zavření jako krátká zpráva
    const fitNews = (list, count) => {
        const room = ROOM[Math.min(count, ROOM.length - 1)];
        const inside = [];
        const later = [];
        let used = 0;
        list.filter(Boolean).forEach((text, i) => {
            if (!later.length && (i === 0 || used + text.length <= room)) { inside.push(text); used += text.length + 1; } else later.push(text);
        });
        return { inside, later };
    };

    // ctx.one(events, more) = okno jediné události (nest-pece-ui.js), ctx.newsOf(state, events) = věty o drobnostech
    const create = (ctx) => {
        const { adultWord, BTN, deps, dialog, esc, feather, fem, load, Nest, newsOf, one, plural, revealCards, screen, thumb, toast, vychova } = ctx;
        const doc = typeof document !== 'undefined' ? document : null;
        let queue = [];
        let later = [];
        let watcher = null;
        let timer = 0;
        const blocked = () => Boolean(doc) && (BLOCKERS.some(id => doc.getElementById(id)) || Boolean(doc.querySelector('body > [aria-modal="true"]')));
        const button = (label) => `<button type="button" data-event-next class="${BTN} w-full">${label}</button>`;
        // Tlačítko dole: další okno rovnou v tomtéž (bez bliknutí), jinak zavřít; po dospělých (cards) nejdřív odhalení jejich karet
        const onNext = (cards) => (event) => {
            if (!event.target.closest('[data-event-next]')) return;
            if (!next() && !(cards && revealCards())) deps.closeDialog();
        };
        const rowHtml = (kind, art, title, text) => `<div data-event-row="${kind}" class="hn-panel flex items-center gap-2.5 rounded-2xl px-2.5 py-1.5">${art}
            <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13.5px] font-black leading-tight">${esc(title)}</span>${text ? `<span class="hn-ink-2 block text-[12px] font-semibold leading-snug">${esc(text)}</span>` : ''}</span></div>`;
        const openList = (state, events, more) => {
            const list = rows(Nest, state, events, { fem, plural });
            const compact = list.length >= COMPACT;
            const size = compact ? 'h-8 w-8' : 'h-10 w-10';
            const fresh = events.some(e => KINDS.includes(e.kind) && e.kind !== 'egg-back') ? events.filter(e => e.kind === 'new-egg').length : 0;
            const news = fitNews([newEggs(fresh), ...newsOf(state, events)], list.length);
            later.push(...news.later);
            dialog('Co se v Hnízdě stalo', `
                <div data-events-list class="flex flex-col gap-3">
                    <div class="flex flex-col gap-1.5">${list.map(r => rowHtml(r.kind, state.c[r.ids[0]] ? thumb(state.c[r.ids[0]], `${size} shrink-0`) : feather(`${size} shrink-0`), r.title, compact && r.kind !== 'sick' ? '' : r.text)).join('')}</div>
                    ${news.inside.length ? `<p data-events-news class="text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(news.inside.join(' '))}</p>` : ''}
                    ${button(more ? 'Dál' : 'Rozumím')}
                </div>`, onNext(false));
        };
        // Výchova (oddíl 135): tělo a schopnost do duelu hned v řádku tvora, ukázané se odškrtne (kdo se nevešel, dozví se to jinde)
        const raised = (id) => (vychova ? vychova.short(id) : '');
        const openAdults = (state, events, more) => {
            const ids = events.filter(e => e.kind === 'adult').map(e => e.id);
            const news = fitNews(newsOf(state, events), 4);
            later.push(...news.later);
            const cards = ids.some(id => state.c[id].kr && Nest.Cards.unseen(state.c[id].kr).length);
            const over = ids.length - ADULT_ROWS;
            dialog('Noví dospělí tvorové', `
                <div data-events-adults class="flex flex-col gap-3">
                    <div class="flex flex-col gap-1.5">${ids.slice(0, ADULT_ROWS).map(id => rowHtml('adult', thumb(state.c[id], 'h-8 w-8 shrink-0', 'stastne'), state.c[id].name || adultWord(state.c[id]), [state.c[id].name ? adultWord(state.c[id]) : '', raised(id)].filter(Boolean).join(' · '))).join('')}</div>
                    <p data-events-news class="text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc([over > 0 ? `A ještě ${over} ${over < 5 ? 'další' : 'dalších'}.` : '', 'Nic nepotřebují a nikdy neodejdou. Můžou zůstat doma, nebo je pošli do krajiny, odkud ti budou nosit dárky.', ...news.inside].filter(Boolean).join(' '))}</p>
                    ${button(more ? 'Dál' : cards ? 'Ukázat karty' : 'Rozumím')}
                </div>`, onNext(true));
            if (vychova) ids.slice(0, ADULT_ROWS).forEach(id => vychova.seen(id));
        };
        // Další okno z fronty; false = žádné není. Co mezitím přestalo platit, se přeskočí.
        const next = () => {
            while (queue.length) {
                const item = queue.shift();
                const state = load();
                const events = item.events.filter(e => live(Nest, state, e));
                if (!events.some(e => e.kind === 'adult' || e.kind === 'divine' || KINDS.includes(e.kind))) { later.push(...newsOf(state, events)); continue; }
                const more = queue.length > 0;
                if (item.kind === 'one') one(events, more);
                else if (item.kind === 'adults') openAdults(state, events, more);
                else openList(state, events, more);
                if (more || later.length) watch();
                return true;
            }
            return false;
        };
        const stop = () => { if (watcher) watcher.disconnect(); watcher = null; };
        // Okno zmizelo (tlačítko, křížek, klepnutí vedle, Zpět v telefonu): pokračovat další událostí, ale jen v Hnízdě (jinak ho ukáže
        // až příští vykreslení Hnízda)
        const resume = () => {
            if (!screen() || !(queue.length || later.length || ctx.pendingEvents.length)) return;
            if (ctx.busy) { clearTimeout(timer); timer = setTimeout(() => { if (!blocked()) resume(); }, 400); return; }
            if (queue.length || ctx.pendingEvents.length) { show(); return; }
            const text = later.join(' ');
            later = [];
            toast(text);
        };
        const watch = () => {
            if (watcher || !doc || !doc.body || typeof root.MutationObserver !== 'function') return;
            watcher = new root.MutationObserver(() => { if (blocked()) return; stop(); resume(); });
            watcher.observe(doc.body, { childList: true, subtree: true });
        };
        // Po vykreslení Hnízda, po proměně tvora a po péči: co se stalo (ctx.pendingEvents) a co ještě nebylo ukázané
        const show = () => {
            if (ctx.busy) return;
            const state = load();
            // Božská vejce, o kterých hráč ještě neví, drží stav (Nest.divineNews), ne jen tahle relace
            const divine = Nest.divineNews(state).map(id => ({ kind: 'divine', id }));
            if (!(queue.length || ctx.pendingEvents.length || divine.length)) return;
            const todo = plan(Nest, state, [...queue.flatMap(item => item.events), ...ctx.pendingEvents, ...divine]);
            ctx.pendingEvents = [];
            queue = todo.windows;
            if (!queue.length) { const text = newsOf(state, todo.small).join(' '); if (text) toast(text); return; }
            if (blocked()) { watch(); return; }
            if (!next()) resume();
        };
        return { next, show };
    };
    return { ADULT_OWN, create, fitNews, KINDS, live, newEggs, plan, rows };
});
