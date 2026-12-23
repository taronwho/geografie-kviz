// Záložka Dnes, část app.js (návrh C1 s oknem Všechny hry, přání hráče 20. 12. 2026): Soutěž dne jako celé řádky, Hry dne jako
// dlaždice po dvou seřazené podle oblíbenosti, řádek Všechny hry s kroužkem hotových her a okno zespodu se všemi hrami dne a dole
// banner Hnízda s čipy čekajících odměn. Na stránce jsou jen nedohrané hry a jen tolik celých řad dlaždic, kolik se vejde: stránka
// se nikdy neposouvá (fit volá app.js fitHome). Dohrané hry a ty, které se nevešly, jsou v okně Všechny hry.
// app.js volá create(ctx) na místě, kde kód dřív byl (renderDnes): ctx dává pomocníky a zdroje her a odměn (viz níž). Načítá se
// v index.html před app.js. Žádné inline styly (CSP): rozměry měřené za běhu se nastaví přes style.setProperty.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create, ...create.statics };
    else root.MudrlantDnesUi = { create, ...create.statics };
})(typeof self !== 'undefined' ? self : this, (() => {
    // --- Oblíbenost Her dne: v kolika různých dnech za posledních 30 dní hráč hru hrál (jen v zařízení) ---
    // Stav { v: 1, days: { <klíč hry>: ['2026-12-20', …] } }; dny starší než 30 dní se zahodí při každém zápisu
    const KEY = 'mudrlant.dnesHry';
    const WINDOW_DAYS = 30;
    const dayMs = (day) => Date.parse(`${day}T12:00:00Z`);
    const parse = (raw) => {
        const days = {};
        const src = raw && typeof raw === 'object' && raw.days && typeof raw.days === 'object' ? raw.days : {};
        for (const [key, list] of Object.entries(src)) {
            if (!Array.isArray(list)) continue;
            const clean = [...new Set(list.filter(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))].sort();
            if (clean.length) days[key] = clean;
        }
        return { v: 1, days };
    };
    // Dny v okně 30 dní končícím dneškem (včetně)
    const recent = (list, today) => {
        const end = dayMs(today);
        return (list || []).filter(day => { const at = dayMs(day); return at <= end && end - at < WINDOW_DAYS * 86400000; });
    };
    const note = (state, key, today) => {
        const next = parse(state);
        const list = recent(next.days[key], today);
        if (!list.includes(today)) list.push(today);
        next.days[key] = list.sort();
        // Uklidit staré dny i u ostatních her
        for (const other of Object.keys(next.days)) {
            const kept = recent(next.days[other], today);
            if (kept.length) next.days[other] = kept; else delete next.days[other];
        }
        return next;
    };
    const countOf = (state, key, today) => recent(parse(state).days[key], today).length;
    // Pořadí her: víc dní hraní dřív, při shodě (i bez záznamu) výchozí pořadí; hry bez záznamu tak skončí na konci
    const order = (items, state, today) => items.map((item, index) => ({ item, index, count: countOf(state, item.key, today) }))
        .sort((a, b) => b.count - a.count || a.index - b.index).map(entry => entry.item);
    // Text stavu Hnízda na banneru: „Co dnes potřebuje 0/5 · Má hlad“ → „Má hlad · péče 0/5“ (celý text zůstává v popisku pro čtečku)
    const nestState = (text) => String(text || '').replace(/^Co dnes potřebuje (\d+\/\d+) · (.+)$/, (all, count, rest) => `${rest.charAt(0).toUpperCase()}${rest.slice(1)} · péče ${count}`);
    // Nadpis banneru: „Hnízdo · Ohníček“ → štítek Hnízdo a jméno Ohníček; bez tečky celý název (Mudrlant něco našel, Vánoční krmítko)
    const nestTitle = (title) => {
        const match = /^(Hnízdo|Hnízda|Krmítko) · (.+)$/.exec(String(title || ''));
        if (match) return { label: match[1], name: match[2] };
        return { label: title === 'Hnízdo' ? '' : 'Hnízdo', name: String(title || '') };
    };
    const statics = { KEY, WINDOW_DAYS, parse, note, countOf, order, nestState, nestTitle };

    // ctx: escapeHtml, uiArt(name, cls), renderIcons(el), readJson, writeJson, getDayKey(), appContent,
    //   showDialog(title, body, opts), closeDialog(), runAction(button) (akce aplikace podle data-action), actionRow({…}), afterBanner(el)
    //   (obarvení vejce a ikony po překreslení banneru), SEC_LABEL, CTA_BRAND, CTA_SOFT, CTA_GOLD,
    //   soutez(): popisy řádků Soutěže dne ve výchozím pořadí, hry(): popisy Her dne ve výchozím pořadí, rewards(): čekající odměny,
    //   nest(): řádek Hnízda (nest-ui.js home()) nebo null, archive: true = v okně Všechny hry je dlaždice Archiv (akce archiv-open),
    //   openChild(label, reopen, open): okno otevřené z okna Všechny hry (Zpět vede zpátky),
    //   cisty({ games, nest }) → { status, panel } nebo null: Čistý den (cisty-den-ui.js view), panel po oslavě,
    //   owl(): true, když v žárovce u sovy čeká nepřečtená zpráva (panel Všechno dohrané na ni pošle),
//   hrajDal: karta Hraj dál (dnes-hraj-dal.js, html()) do volného místa nad bannerem, nebo null.
    // Popis hry (z app.js specialTile a minihry): { id, key, action, art (název obrázku, nebo funkce cls → HTML), title, half (krátký
    //   název na dlaždici), text, short (krátký stav na dlaždici), label (celý stav pro čtečku), cta, done, attrs, dot, dotShown, extra,
    //   badge ('2× XP'), isNew (štítek Nové, dokud hráč hru nehrál), count (false = nepočítá se do hotových: tematický víkend), keepArt }
    // Odměna: { id, attrs, art, rowArt, chip (krátký název čipu), title, text, cta, gold, wrap, dismiss, pin (čip má přednost: je první
    //   a celý, nikdy se nesloží do +N ani do obrázku s počtem, Dárek pro tebe z gift-notice.js) }
    const factory = (ctx) => {
        const esc = ctx.escapeHtml;
        const today = () => ctx.getDayKey();
        const loadUse = () => parse(ctx.readJson(KEY));
        const noteGame = (key) => {
            if (!key) return;
            const day = today();
            const state = loadUse();
            if ((state.days[key] || []).includes(day)) return;
            ctx.writeJson(KEY, note(state, key, day));
        };
        const keyOf = (item) => item.key || String(item.id || '').replace(/-card$/, '');
        const norm = (item) => (item && typeof item === 'object' ? { ...item, key: keyOf(item), counted: item.count !== false } : null);
        const artOf = (item, cls) => {
            const art = item.art;
            const html = typeof art === 'function' ? art(cls) : art ? ctx.uiArt(art, cls) : (item.artHtml || '');
            // Portrét bosse se nepřebarví podle obleku Mudrlanta (data-keep, look-robes.js)
            return item.keepArt ? html.replace('<img src=', '<img data-keep src=') : html;
        };
        // Stav všech her dne: Soutěž (celé řádky) a Hry dne (dlaždice, podle oblíbenosti); dohraná hra se zapíše jako dnes hraná
        const collect = () => {
            const soutez = ctx.soutez().map(norm).filter(Boolean);
            const hryAll = ctx.hry().map(norm).filter(Boolean);
            const use = loadUse();
            const day = today();
            [...soutez, ...hryAll].filter(item => item.done).forEach(item => noteGame(item.key));
            const played = (key) => (use.days[key] || []).length > 0;
            const hry = order(hryAll, ctx.readJson(KEY), day).map(item => ({ ...item, badge: item.badge || (item.isNew && !played(item.key) ? 'Nové' : '') }));
            const counted = [...soutez, ...hry].filter(item => item.counted);
            return { soutez, hry, done: counted.filter(item => item.done), total: counted.length };
        };

        // --- Kroužek hotových her (SVG; délka oblouku atributem, ne stylem) ---
        const ringHtml = (done, total, cls) => {
            const pct = total ? Math.round(done / total * 100) : 0;
            return `<svg viewBox="0 0 36 36" aria-hidden="true" class="${cls} shrink-0 -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke-width="4.5" class="stroke-slate-200 dark:stroke-slate-700"></circle>${pct ? `<circle cx="18" cy="18" r="15" fill="none" stroke-width="4.5" stroke-linecap="round" pathLength="100" stroke-dasharray="${pct} 100" class="stroke-emerald-500 dark:stroke-emerald-400"></circle>` : ''}</svg>`;
        };

        // --- Soutěž dne: celý řádek s obrázkem, názvem, stavem a tlačítkem; první je zvýrazněný ---
        const ROW = 'relative flex h-12 w-full min-w-0 shrink-0 items-center gap-2.5 rounded-2xl pl-2 pr-3 text-left transition-transform active:scale-[0.985] short:h-[2.875rem] max-[379px]:gap-2 max-[379px]:pr-2';
        const ROW_CALM = 'bg-white shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800/80 dark:ring-slate-700/70';
        const ROW_HOT = 'bg-gradient-to-r from-brand-100 to-white shadow-sm ring-2 ring-brand-500 dark:from-brand-900/60 dark:to-slate-800/80 dark:ring-brand-400';
        const BADGE = 'pointer-events-none absolute -top-1.5 whitespace-nowrap rounded-md bg-gold-400 px-1.5 py-px text-[9.5px] font-black leading-tight text-brand-950 shadow-sm';
        // Tlačítko akce: všechna stejně široká i vysoká jako na ostatních záložkách (96 × 40 px, na nízkém displeji 36 px, app.js CTA_SLOT),
        // plný trojúhelníček vlevo, popisek na střed. Řádek je o 8 px vyšší než tlačítko (48 px, na nízkém displeji 46 px)
        const ctaHtml = (label, hot) => `<span data-cta class="${hot ? ctx.CTA_BRAND : ctx.CTA_SOFT}"><i data-lucide="play" class="h-4 w-4 shrink-0 fill-current"></i><span data-cta-label class="min-w-0 flex-1 text-center">${esc(label)}</span></span>`;
        const dotHtml = (item) => (item.dot ? `<span aria-hidden="true" ${item.dot} class="${item.dotShown ? 'absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-gold-500 ring-2 ring-white dark:ring-slate-800' : 'hidden'}"></span>` : '');
        const rowHtml = (item, hot) => {
            const dot = dotHtml(item);
            return `
                <button type="button" id="${item.id}" data-action="${item.action}" data-game="${esc(item.key)}" data-special-tile data-done="0"${hot ? ' data-hot' : ''} ${item.attrs || ''} aria-label="${esc(item.label || `${item.title}: ${item.text}`)}" class="${ROW} ${hot ? ROW_HOT : ROW_CALM}">
                    <span class="relative flex shrink-0">${artOf(item, 'h-9 w-9')}${dot}</span>
                    <span class="min-w-0 flex-1">
                        <span class="block wrap-anywhere text-[15px] font-black leading-tight text-slate-800 dark:text-slate-100">${esc(item.title)}</span>
                        <span data-special-text ${item.textAttr || ''} class="block wrap-anywhere text-[12px] font-semibold leading-tight text-slate-500 max-[379px]:text-[11.5px] max-[379px]:tracking-tight dark:text-slate-400">${esc(item.text)}</span>
                        ${item.extra || ''}
                    </span>
                    ${ctaHtml(item.cta || 'Hrát', hot)}
                    ${item.badge ? `<span data-badge class="${BADGE} left-7">${esc(item.badge)}</span>` : ''}
                </button>`;
        };

        // --- Dlaždice (Hry dne na stránce, všechny hry v okně): obrázek, název, krátký stav, šipka nebo fajfka, štítek v rohu ---
        // V okně má nedohraná dlaždice bez krátkého stavu (short) jen první část stavu („Nápověda 4/8 · další v 13:00“ → „Nápověda 4/8“), ať se vejde;
        // dohraná ukáže celý výsledek („3 body · 2.“). dot = značka „dnes ještě nehráno“ jako u řádku (zlatá tečka jen s dotShown)
        const TILE = 'relative flex min-w-0 items-center gap-2 rounded-[0.875rem] pl-1.5 pr-2 text-left transition-transform active:scale-[0.98] max-[379px]:gap-1.5';
        const tileHtml = (item, { sheet = false, hot = false } = {}) => {
            const done = Boolean(item.done);
            const label = `${item.label || `${item.title}: ${item.text}`}${done && sheet ? ' (hotovo)' : ''}`;
            const mark = done
                ? '<span data-cta-done class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500"><i data-lucide="check" class="h-3 w-3 stroke-[3.5]"></i></span>'
                : '<span aria-hidden="true" class="flex shrink-0 text-brand-700 dark:text-cream"><i data-lucide="chevron-right" class="h-4 w-4"></i></span>';
            return `
                <button type="button" ${sheet ? '' : `id="${item.id}" `}data-action="${item.action}" data-game="${esc(item.key)}" ${sheet ? 'data-all-tile' : 'data-special-tile data-hry-tile'} data-done="${done ? 1 : 0}"${hot ? ' data-hot' : ''} ${item.attrs || ''} aria-label="${esc(label)}" class="${TILE} ${sheet ? 'min-h-[2.5rem] py-1' : 'h-[2.625rem]'} ${hot ? ROW_HOT : ROW_CALM}">
                    <span class="relative flex shrink-0"><span class="flex${done ? ' opacity-45' : ''}">${artOf(item, 'h-8 w-8')}</span>${sheet ? '' : dotHtml(item)}</span>
                    <span class="min-w-0 flex-1${done ? ' opacity-70' : ''}">
                        <span class="block wrap-anywhere text-[13px] font-extrabold leading-tight text-slate-800 max-[379px]:text-[12.5px] dark:text-slate-100">${esc(item.half || item.title)}</span>
                        <span data-special-text class="block wrap-anywhere text-[11px] font-semibold leading-tight text-slate-500 dark:text-slate-400">${esc(sheet ? (done ? item.text : item.short || String(item.text || '').split(' · ')[0]) : item.short || item.text)}</span>
                    </span>
                    ${mark}
                    ${item.badge && !done ? `<span data-badge class="${BADGE} right-2">${esc(item.badge)}</span>` : ''}
                </button>`;
        };

        // --- Řádek Všechny hry: kroužek, hotovo, malé obrázky dohraných her, vpravo Všechny hry se šipkou nahoru ---
        const allRowHtml = (state) => {
            const names = state.done.map(item => item.title);
            const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} a ${names[names.length - 1]}` : names[0] || '';
            const label = `Všechny hry dne, hotovo ${state.done.length} z ${state.total}${list ? `: ${list}` : ''}. Zobrazit`;
            const icons = state.done.slice(0, 4).map((item, index) => `<span class="flex shrink-0${index ? ' -ml-1.5' : ''}">${artOf(item, 'h-6 w-6')}</span>`).join('');
            const row = `
                <button type="button" id="dnes-all" data-action="dnes-all" aria-haspopup="dialog" data-done-count="${state.done.length}" data-total="${state.total}" data-done-games="${esc(state.done.map(item => item.key).join(' '))}" aria-label="${esc(label)}" class="flex h-10 w-full shrink-0 items-center gap-2 rounded-[0.875rem] bg-white pl-2 pr-3 text-left shadow-sm ring-1 ring-slate-200/80 transition-transform active:scale-[0.985] dark:bg-slate-800/80 dark:ring-slate-700/70">
                    ${ringHtml(state.done.length, state.total, 'h-8 w-8')}
                    <span class="whitespace-nowrap text-[12.5px] font-black tabular-nums text-slate-500 dark:text-slate-400">${state.done.length}/${state.total}</span>
                    <span class="text-[13px] font-extrabold text-slate-500 dark:text-slate-400">hotovo</span>
                    ${icons ? `<span class="ml-0.5 flex min-w-0 items-center overflow-hidden max-[379px]:[&>:nth-child(n+4)]:hidden">${icons}</span>` : ''}
                    <span class="ml-auto flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[12.5px] font-black text-brand-700 dark:text-cream">Všechny hry<i data-lucide="chevron-up" class="h-4 w-4"></i></span>
                </button>`;
            return row;
        };

        // --- Čipy čekajících odměn (Truhla, Dárek, Zlatá truhla…) se žlutou tečkou; co se nevejde do řady, je v čipu +N ---
        // Čip s pin (Dárek pro tebe) je vždy první a celý a do +N ani do obrázku s počtem se nesloží. V tenkém pruhu je celý, jen když
        // vedle něj zůstane jménu tvora aspoň SLIM_TEXT_MIN, jinak samostatný čip s obrázkem dárku (pořád první a mimo počet).
        let lastRewards = [];
        const SLIM_TEXT_MIN = 110;
        const CHIP_FULL = 'flex h-[1.875rem] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white/95 pl-1 pr-2.5 text-[12.5px] font-black text-slate-800 shadow-md active:scale-95 dark:bg-slate-800/95 dark:text-slate-100';
        const CHIP_ICON = 'relative flex h-[1.875rem] w-[1.875rem] shrink-0 items-center justify-center rounded-full bg-white/95 shadow-md active:scale-95 dark:bg-slate-800/95';
        const DOT = '<span aria-hidden="true" class="h-2 w-2 shrink-0 rounded-full bg-gold-400"></span>';
        const chipHtml = (item, slim) => (slim
            ? `<button type="button" id="${item.id}" data-reward-chip ${item.attrs} aria-label="${esc(`${item.title}: ${item.text}`)}" title="${esc(item.title)}" class="${CHIP_ICON}">${artOf(item, 'h-6 w-6')}<span aria-hidden="true" class="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-gold-400 ring-2 ring-white dark:ring-slate-800"></span></button>`
            : `<button type="button" id="${item.id}" data-reward-chip ${item.attrs} aria-label="${esc(`${item.title}: ${item.text}`)}" class="${CHIP_FULL}">${artOf(item, 'h-6 w-6')}<span>${esc(item.chip)}</span>${DOT}</button>`);
        const moreChip = (count, slim) => `<button type="button" data-action="dnes-odmeny" data-reward-more aria-label="${esc(`Další čekající odměny: ${count}. Zobrazit všechny`)}" class="${slim ? CHIP_ICON : `${CHIP_FULL} !px-2.5`} text-[12.5px] font-black text-slate-800 dark:text-slate-100">+${count}</button>`;
        // Tenký pruh má místo jen na jeden čip: víc odměn = obrázek první s počtem v rohu, klepnutí ukáže seznam všech (more = vedle
        // je ještě čip s přednostní odměnou, počet jsou ty další)
        const stackChip = (items, more = false) => `<button type="button" data-action="dnes-odmeny" data-reward-more aria-label="${esc(`${more ? 'Další čekající odměny' : 'Čekající odměny'}: ${items.length}. Zobrazit všechny`)}" class="${CHIP_ICON}">${artOf(items[0], 'h-6 w-6')}<span aria-hidden="true" class="absolute right-0 top-0 flex h-3.5 min-w-[0.875rem] items-center justify-center rounded-full bg-gold-400 px-0.5 text-[9.5px] font-black leading-none text-brand-950 ring-2 ring-white dark:ring-slate-800">${items.length}</span></button>`;
        // Vykreslí čipy do řady a ubírá od konce, dokud se nevejdou (zbytek ukáže čip +N). Čipy s pin jdou první a celé a nikdy neubudou,
        // v tenkém pruhu jen s compact jako obrázek
        const fitChips = (row, slim, compact = false) => {
            if (!row) return;
            const pins = lastRewards.filter(item => item.pin);
            const rest = lastRewards.filter(item => !item.pin);
            const lead = pins.map(item => chipHtml(item, slim && compact)).join('');
            if (slim) {
                row.innerHTML = lead + (rest.length > 1 ? stackChip(rest, pins.length > 0) : rest.map(item => chipHtml(item, true)).join(''));
                if (ctx.afterBanner) ctx.afterBanner(row);
                return;
            }
            row.innerHTML = lead + rest.map(item => chipHtml(item, false)).join('');
            const over = () => row.scrollWidth > row.clientWidth + 0.5;
            if (over()) {
                let shown = rest.length;
                while (shown > 0) {
                    shown -= 1;
                    row.innerHTML = lead + rest.slice(0, shown).map(item => chipHtml(item, false)).join('') + moreChip(rest.length - shown, false);
                    if (!over()) break;
                }
            }
            if (ctx.afterBanner) ctx.afterBanner(row);
        };

        // --- Banner Hnízda: les na pozadí, tmavý přechod zleva, Hnízdo, jméno tvora, stav, Pečovat a obrázek tvora vpravo ---
        // Na nízkém displeji (když by se nevešla ani řada dlaždic) tenký pruh 52 px se stejnými údaji a čipy jen jako obrázky
        const BANNER_BG = 'icons/dnes/banner-les.webp';
        let lastNest = null;
        const bannerInner = (nest, mode) => {
            const slim = mode === 'slim';
            const head = nestTitle(nest.title);
            const label = `${nest.title}: ${nest.text}. ${nest.cta}`;
            const pill = `<span data-banner-cta class="flex ${slim ? 'h-8 pl-2.5 text-[12.5px]' : 'h-[2.125rem] pl-3 text-[13px]'} shrink-0 items-center gap-0.5 whitespace-nowrap rounded-xl pr-1.5 font-black shadow-[0_3px_0_rgba(0,0,0,0.25)] ${nest.offer ? 'bg-gradient-to-b from-gold-300 to-gold-500 text-brand-950' : 'bg-white text-brand-800'}">${esc(nest.cta)}<i data-lucide="chevron-right" class="h-4 w-4"></i></span>`;
            const text = `<span data-banner-text class="min-w-0 ${slim ? 'flex-1' : 'max-w-[11.5rem] shrink'}">
                    ${head.label && !slim ? `<span class="block text-[10.5px] font-black uppercase leading-tight tracking-[0.12em] text-cream">${esc(head.label)}</span>` : ''}
                    <span class="block wrap-anywhere ${slim ? 'text-[14px]' : 'text-[18px]'} font-black leading-tight text-white drop-shadow">${esc(head.name)}</span>
                    <span data-nest-state class="block wrap-anywhere ${slim ? 'text-[11.5px]' : 'text-[12.5px]'} font-bold leading-tight text-white/90 drop-shadow">${esc(nestState(nest.text))}</span>
                </span>`;
            const button = slim
                ? `<button type="button" id="nest-row" data-action="nest-open"${nest.offer ? ' data-nest-offer' : ''} data-nest-done="${nest.done ? 1 : 0}" aria-label="${esc(label)}" class="absolute inset-0 flex items-center gap-2 pl-1.5 pr-2 text-left">
                    <span data-banner-art class="flex h-11 w-11 shrink-0 items-center justify-center">${nest.art('h-11 w-11 object-contain drop-shadow-md')}</span>
                    ${text}<span data-chips-gap aria-hidden="true" class="w-[var(--dnes-chips,0px)] shrink-0"></span>${pill}</button>`
                : `<button type="button" id="nest-row" data-action="nest-open"${nest.offer ? ' data-nest-offer' : ''} data-nest-done="${nest.done ? 1 : 0}" aria-label="${esc(label)}" class="absolute inset-0 flex items-end gap-2 pb-2.5 pl-3 pr-[6.25rem] text-left">
                    <span data-banner-art class="pointer-events-none absolute bottom-0.5 right-1 flex aspect-square h-[94%] max-h-[8.5rem] items-end justify-center">${nest.art('h-full w-full object-contain drop-shadow-lg')}</span>
                    ${text}<span class="relative">${pill}</span></button>`;
            const chips = `<div id="dnes-extras" role="group" aria-label="Čekající odměny" class="${slim ? 'absolute right-[5.75rem] top-1/2 flex -translate-y-1/2 gap-1' : 'absolute left-2.5 right-[6.5rem] top-2 flex gap-1.5'} overflow-hidden"></div>`;
            return `<img src="${BANNER_BG}" alt="" draggable="false" class="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_80%]">
                <span aria-hidden="true" class="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#121608]/75 via-[#121608]/40 via-40% to-transparent to-75%"></span>
                ${button}${lastRewards.length ? chips : ''}`;
        };
        // Banner roste přednostně (grow 100): karta Hraj dál nad ním dostane jen místo, které zbude po plném banneru
        const BANNER_FULL = 'relative mt-auto min-h-[6.5rem] max-h-[11.5rem] w-full grow-[100] overflow-hidden rounded-[1.25rem] shadow-md ring-1 ring-slate-200/80 dark:ring-slate-700/70';
        const BANNER_SLIM = 'relative mt-auto h-[3.25rem] w-full shrink-0 overflow-hidden rounded-2xl shadow-md ring-1 ring-slate-200/80 dark:ring-slate-700/70';
        const bannerHtml = (nest, rewards) => {
            if (nest) return `<div id="dnes-banner" data-banner="full" data-ready="1" class="${BANNER_FULL}">${bannerInner(nest, 'full')}</div>`;
            // Bez Hnízda: čipy odměn v obyčejné řadě dole
            if (rewards.length) return `<div id="dnes-banner" data-banner="none" class="mt-auto w-full shrink-0 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800/80 dark:ring-slate-700/70"><div id="dnes-extras" role="group" aria-label="Čekající odměny" class="flex gap-1.5 overflow-hidden"></div></div>`;
            return '';
        };
        // Přepne podobu banneru (plný, tenký pruh) a znovu rozloží čipy
        const setBanner = (banner, mode) => {
            if (!banner || banner.dataset.banner === 'none') {
                if (banner) fitChips(banner.querySelector('#dnes-extras'), false);
                return;
            }
            if (banner.dataset.banner !== mode || !banner.dataset.ready) {
                banner.dataset.banner = mode;
                banner.dataset.ready = '1';
                banner.className = mode === 'slim' ? BANNER_SLIM : BANNER_FULL;
                banner.innerHTML = bannerInner(lastNest, mode);
                if (ctx.afterBanner) ctx.afterBanner(banner);
            }
            const row = banner.querySelector('#dnes-extras');
            fitChips(row, mode === 'slim');
            if (mode !== 'slim') { banner.style.removeProperty('--dnes-chips'); return; }
            const gap = () => banner.style.setProperty('--dnes-chips', `${row ? Math.ceil(row.getBoundingClientRect().width) + 4 : 0}px`);
            gap();
            // Celý čip s přednostní odměnou by v tenkém pruhu nenechal místo pro jméno tvora: zůstane samostatný čip, jen jako obrázek
            const text = banner.querySelector('[data-banner-text]');
            if (row && text && lastRewards.some(item => item.pin) && text.getBoundingClientRect().width < SLIM_TEXT_MIN) {
                fitChips(row, true, true);
                gap();
            }
        };

        // --- Všechno dohrané: radost Mudrlanta, nebo zpráva, která ještě čeká v žárovce u sovy (ctx.owl: zajímavost dne, pozvánka do turnaje
        // nebo tip). S nepřečtenou zprávou není hotové všechno, panel to řekne a klepnutím ji otevře (akce sova-zprava). Dárek ani Čistý
        // den se tu neprozradí, jsou překvapení (rozhodnutí uživatele 23. 12. 2026, docs/sovicka/77-cisty-den.md) ---
        const owlWaiting = () => { try { return Boolean(ctx.owl && ctx.owl()); } catch (error) { return false; } };
        const doneHtml = () => (owlWaiting() ? `
                <button type="button" id="dnes-hotovo" data-dnes-zprava data-action="sova-zprava" aria-haspopup="dialog" class="flex w-full min-w-0 shrink-0 items-center gap-3 rounded-2xl bg-gold-50 px-3 py-2.5 text-left ring-2 ring-gold-400 transition-transform active:scale-[0.985] dark:bg-gold-900/40 dark:ring-gold-600">
                    ${ctx.uiArt('sova-tip', 'h-12 w-12')}
                    <span data-dnes-hotovo-text class="min-w-0 flex-1 text-[15px] font-black leading-tight text-gold-900 dark:text-gold-100">Hry máš hotové, sova má pro tebe ještě zprávu.</span>
                    <span aria-hidden="true" class="flex shrink-0 text-gold-800 dark:text-gold-200"><i data-lucide="chevron-right" class="h-5 w-5"></i></span>
                </button>` : `
                <div id="dnes-hotovo" class="flex shrink-0 items-center gap-3 rounded-2xl bg-emerald-50 px-3 py-2.5 ring-1 ring-emerald-200 dark:bg-emerald-900/30 dark:ring-emerald-800/60">
                    ${ctx.uiArt('sova-oslava', 'h-12 w-12')}
                    <span class="min-w-0"><span class="block text-[15px] font-black leading-tight text-emerald-800 dark:text-emerald-200">Dnes máš všechno hotové</span><span data-dnes-hotovo-text class="block text-[12px] font-semibold leading-tight text-emerald-700 dark:text-emerald-300">Výsledky najdeš ve Všech hrách</span></span>
                </div>`);
        // Panel nesouhlasí se žárovkou (pozvánka došla po vykreslení, vypnuté tipy): app.js updateFactHint pak záložku překreslí
        const owlStale = () => { const box = ctx.appContent && ctx.appContent.querySelector('#dnes-hotovo'); return Boolean(box) && box.hasAttribute('data-dnes-zprava') !== owlWaiting(); };

        // --- Celá záložka ---
        const render = () => {
            const state = collect();
            lastNest = ctx.nest();
            const rewards = ctx.rewards().filter(Boolean);
            lastRewards = [...rewards.filter(item => item.pin), ...rewards.filter(item => !item.pin)];
            const open = state.soutez.filter(item => !item.done);
            const hry = state.hry.filter(item => !item.done);
            const doneSoutez = state.soutez.filter(item => item.done && item.counted).length;
            const soutez = open.length ? `
                <section id="home-specials" aria-label="Soutěž dne" data-specials-done="${doneSoutez}" class="flex shrink-0 flex-col gap-1.5">
                    <h2 class="${ctx.SEC_LABEL}">Soutěž dne</h2>
                    ${open.map((item, index) => rowHtml(item, index === 0)).join('')}
                </section>` : '';
            const games = hry.length ? `
                <section id="dnes-hry" aria-label="Hry dne" class="flex shrink-0 flex-col gap-1.5">
                    <div class="flex items-center justify-between gap-2"><h2 class="${ctx.SEC_LABEL}">Hry dne</h2><span class="pr-1 text-[11.5px] font-bold text-slate-500 dark:text-slate-400">podle oblíbenosti</span></div>
                    <div id="dnes-hry-grid" class="grid grid-cols-2 gap-1.5">${hry.map(item => tileHtml(item)).join('')}</div>
                </section>` : '';
            // Čistý den (cisty-den-ui.js, ctx.cisty): po oslavě panel Čistý den (jinak nic, čistý den je překvapení)
            let clean = null;
            try { clean = ctx.cisty && state.total ? ctx.cisty({ games: { done: state.done.length, total: state.total }, nest: lastNest }) : null; } catch (error) { clean = null; }
            // Všechno dohrané: místo prázdné stránky radost Mudrlanta (po oslavě panel Čistý den). Rozhodují jen počítané hry, řádek
            // tematického víkendu v pátek před 18:00 (count: false) zůstane nad panelem
            const allDone = clean && clean.panel ? clean.panel : state.total && state.done.length === state.total ? doneHtml() : '';
            // Karta Hraj dál (dnes-hraj-dal.js) přijde až po dohrání všech počítaných her dne (přání hráče 23. 12. 2026), do té doby volné
            // místo vyplní vyšší dlaždice a banner (fitRoom). Vykreslí se skrytá, ukáže ji až squeeze, když se vejde
            const more = state.total && state.done.length === state.total && ctx.hrajDal ? ctx.hrajDal.html() : '';
            return `${soutez}${games}${allDone}${state.total ? allRowHtml(state) : ''}${more}${bannerHtml(lastNest, lastRewards)}`;
        };

        // --- Aby se záložka vešla bez posouvání (app.js fitHome: relax ukáže vše, squeeze ubírá, over = přetéká) ---
        const tilesOf = (wrap) => [...wrap.querySelectorAll('#dnes-hry-grid > [data-hry-tile]')];
        const setRows = (wrap, rows) => {
            const tiles = tilesOf(wrap);
            tiles.forEach((tile, index) => tile.classList.toggle('hidden', index >= rows * 2));
            const section = wrap.querySelector('#dnes-hry');
            if (section) section.classList.toggle('hidden', rows <= 0 && tiles.length > 0);
        };
        const relax = (wrap) => {
            if (!wrap.querySelector('#dnes-all')) return;
            // Karta Hraj dál se měří až nakonec (squeeze), do volného místa, které zbude
            const card = wrap.querySelector('#dnes-hraj-dal');
            if (card) card.classList.add('hidden');
            clearRoom(wrap);
            setRows(wrap, Infinity);
            wrap.querySelectorAll('#home-specials > [data-special-tile]').forEach(row => row.classList.remove('hidden'));
            setBanner(wrap.querySelector('#dnes-banner'), 'full');
        };
        const squeeze = (wrap, over) => {
            if (!wrap.querySelector('#dnes-all')) return;
            const banner = wrap.querySelector('#dnes-banner');
            const rowsAll = Math.ceil(tilesOf(wrap).length / 2);
            // Nejvíc celých řad dlaždic, které se vejdou (-1 = nevejde se ani bez dlaždic)
            const most = () => {
                for (let rows = rowsAll; rows > 0; rows--) { setRows(wrap, rows); if (!over()) return rows; }
                setRows(wrap, 0);
                return over() ? -1 : 0;
            };
            let rows = most();
            // Plný banner, jen když vedle něj zbydou aspoň tři řady dlaždic (nebo všechny, je-li jich méně); jinak tenký pruh, má-li víc řad
            if (banner && banner.dataset.banner !== 'none' && rows < Math.min(rowsAll, 3)) {
                setBanner(banner, 'slim');
                const slimRows = most();
                if (slimRows > rows || (rows < 0 && slimRows >= rows)) rows = slimRows;
                else { setBanner(banner, 'full'); rows = most(); }
            }
            // Ani bez dlaždic se nevejde (velmi malý displej): řádky Soutěže od konce (aspoň jeden zůstane); vše je v okně Všechny hry
            const specials = [...wrap.querySelectorAll('#home-specials > [data-special-tile]')];
            for (let index = specials.length - 1; index > 0 && over(); index--) specials[index].classList.add('hidden');
            if (!wrap.querySelector('#dnes-hraj-dal')) fitRoom(wrap, banner);
            fitCta(banner);
            fitCard(wrap, banner, over);
        };
        // Dokud nejsou všechny hry dohrané, volné místo dostanou nejdřív dlaždice her (do ROOM_TILE px) a pak banner Hnízda (do ROOM_BANNER px).
        // Od ROOM_TALL px má banner tvory velké a uprostřed nad textem (data-tall, src/input.css)
        const ROOM_TILE = 58;
        const ROOM_TALL = 290;
        const ROOM_BANNER = 640;
        const clearRoom = (wrap) => {
            tilesOf(wrap).forEach(tile => tile.style.removeProperty('height'));
            const banner = wrap.querySelector('#dnes-banner');
            if (banner) { banner.style.removeProperty('max-height'); delete banner.dataset.tall; }
        };
        const fitRoom = (wrap, banner) => {
            const full = banner && banner.dataset.banner === 'full';
            const box = banner ? banner.getBoundingClientRect() : null;
            const gap = parseFloat(getComputedStyle(wrap).rowGap) || 0;
            let free = Math.floor((box ? box.top : wrap.getBoundingClientRect().bottom) - wrap.querySelector('#dnes-all').getBoundingClientRect().bottom - gap);
            if (free < 4) return;
            const tiles = tilesOf(wrap).filter(tile => !tile.classList.contains('hidden'));
            const lines = Math.ceil(tiles.length / 2);
            if (lines) {
                const now = Math.round(tiles[0].getBoundingClientRect().height);
                const add = Math.max(0, Math.min(ROOM_TILE - now, Math.floor(free / lines)));
                tiles.forEach(tile => tile.style.setProperty('height', `${now + add}px`));
                free -= add * lines;
            }
            if (!full || free < 1) return;
            const height = Math.min(ROOM_BANNER, Math.round(box.height) + free);
            banner.style.setProperty('max-height', `${height}px`);
            if (height >= ROOM_TALL) banner.dataset.tall = '1';
        };
        // Karta Hraj dál (dnes-hraj-dal.js) vyplní volné místo mezi řádkem Všechny hry a bannerem: ukáže se, jen když se vejde celá
        // (aspoň 9 rem) a banner Hnízda kvůli ní nezmenší. Má přednost všechno ostatní (hry, banner), proto se měří až nakonec.
        const fitCard = (wrap, banner, over) => {
            const card = wrap.querySelector('#dnes-hraj-dal');
            if (!card) return;
            const before = banner && banner.dataset.banner !== 'none' ? banner.getBoundingClientRect().height : 0;
            card.classList.remove('hidden');
            if (over() || (before && banner.getBoundingClientRect().height < before - 0.5)) card.classList.add('hidden');
        };
        // Tlačítko Pečovat nesmí zakrýt obrázek tvorů vpravo (s víc tvory je text širší a obrázek má malé tvory i v levém rohu,
        // přání hráče 21. 12. 2026): když by vedle textu zasáhlo do obrázku, přejde pod text; když by se pak text nevešel na výšku,
        // zůstane vedle textu a text se zúží
        const CTA_BELOW = ['flex-col', 'items-start', 'justify-end'];
        const fitCta = (banner) => {
            const btn = banner && banner.dataset.banner === 'full' ? banner.querySelector('#nest-row') : null;
            const art = btn && btn.querySelector('[data-banner-art]');
            const pill = btn && btn.querySelector('[data-banner-cta]');
            const text = btn && btn.querySelector('[data-banner-text]');
            if (!art || !pill || !text) return;
            const beside = () => { btn.classList.remove(...CTA_BELOW); btn.classList.add('items-end'); };
            beside();
            text.style.removeProperty('max-width');
            const edge = art.getBoundingClientRect().left - 6;
            if (pill.getBoundingClientRect().right <= edge) return;
            btn.classList.remove('items-end');
            btn.classList.add(...CTA_BELOW);
            if (text.getBoundingClientRect().top >= banner.getBoundingClientRect().top + 4) return;
            beside();
            const room = edge - text.getBoundingClientRect().left - pill.getBoundingClientRect().width - 8;
            text.style.setProperty('max-width', `${Math.max(96, Math.floor(room))}px`);
        };

        // --- Okno Všechny hry dne (zespodu): Soutěž dne a Hry dne po dvou, dohrané s fajfkou; klepnutí spustí hru ---
        // Dlaždice Archiv (dnes-archiv-ui.js, ctx.archive): minulé dny denních her; bez data-game (oblíbenost počítá jen dnešní hry)
        const archiveTileHtml = () => (ctx.archive ? `
                <button type="button" data-action="archiv-open" data-all-archiv aria-label="Archiv: minulé dny denních her" class="${TILE} min-h-[2.5rem] py-1 ${ROW_CALM}">
                    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200"><i data-lucide="calendar-range" class="h-5 w-5"></i></span>
                    <span class="min-w-0 flex-1">
                        <span class="block wrap-anywhere text-[13px] font-extrabold leading-tight text-slate-800 max-[379px]:text-[12.5px] dark:text-slate-100">Archiv</span>
                        <span class="block wrap-anywhere text-[11px] font-semibold leading-tight text-slate-500 dark:text-slate-400">Minulé dny</span>
                    </span>
                    <span aria-hidden="true" class="flex shrink-0 text-brand-700 dark:text-cream"><i data-lucide="chevron-right" class="h-4 w-4"></i></span>
                </button>` : '');
        const openAll = () => {
            const state = collect();
            const firstOpen = state.soutez.find(item => !item.done);
            const body = `
                <div id="dnes-all-sheet" class="flex flex-col gap-1.5">
                    ${state.soutez.length ? `<h3 class="${ctx.SEC_LABEL}">Soutěž dne</h3>
                    <div data-all-group="soutez" class="grid grid-cols-2 gap-1.5">${state.soutez.map(item => tileHtml(item, { sheet: true, hot: item === firstOpen })).join('')}</div>` : ''}
                    ${state.hry.length ? `<div class="mt-1 flex items-center justify-between gap-2"><h3 class="${ctx.SEC_LABEL}">Hry dne</h3><span class="pr-1 text-[11.5px] font-bold text-slate-500 dark:text-slate-400">podle oblíbenosti</span></div>
                    <div data-all-group="hry" class="grid grid-cols-2 gap-1.5">${state.hry.map(item => tileHtml(item, { sheet: true })).join('')}${archiveTileHtml()}</div>` : ''}
                </div>`;
            const aside = `<span data-all-ring class="flex items-center gap-1.5 text-[12px] font-extrabold tabular-nums text-slate-500 dark:text-slate-400">${ringHtml(state.done.length, state.total, 'h-[1.375rem] w-[1.375rem]')}${state.done.length}/${state.total} hotovo</span>`;
            ctx.showDialog('Všechny hry dne', body, {
                aside, sheet: true, onClick: (event) => {
                    const button = event.target.closest('[data-action]');
                    if (!button) return;
                    // Archiv jako další okno: Zpět vede sem
                    if (button.hasAttribute('data-all-archiv') && ctx.openChild) { ctx.openChild('Zpět na Všechny hry dne', openAll, () => ctx.runAction(button)); return; }
                    if (button.dataset.game) noteGame(button.dataset.game);
                    ctx.closeDialog();
                    ctx.runAction(button);
                }
            });
        };

        // --- Malé okno se všemi čekajícími odměnami (čip +N): celé řádky jako dřív, i se skrytím Kroniky a včerejší záhady ---
        const openRewards = () => {
            const items = ctx.rewards().filter(Boolean);
            if (!items.length) { ctx.closeDialog(); return; }
            const rows = items.map(item => `<div data-reward-row="${esc(item.id)}">${ctx.actionRow({
                attrs: item.attrs, art: artOf({ ...item, art: item.rowArt || item.art }, ctx.ROW_ART), title: esc(item.title), text: esc(item.text), cta: item.cta || 'Otevřít',
                icon: 'chevron-right', gold: Boolean(item.gold), wrap: Boolean(item.wrap), dismiss: item.dismiss || null
            })}</div>`).join('');
            ctx.showDialog('Co dnes čeká', `<div id="dnes-odmeny" class="flex flex-col gap-2">${rows}</div>`, {
                onClick: (event) => {
                    const button = event.target.closest('[data-action]');
                    if (!button) return;
                    const dismiss = /-dismiss$/.test(button.dataset.action);
                    ctx.closeDialog();
                    ctx.runAction(button);
                    if (dismiss && ctx.rewards().filter(Boolean).length) openRewards();
                }
            });
        };

        // Klepnutí na hru na záložce Dnes: hra se zapíše jako dnes hraná (oblíbenost)
        if (ctx.appContent) ctx.appContent.addEventListener('click', (event) => {
            const tile = event.target.closest('[data-tab-root="dnes"] [data-game]');
            if (tile) noteGame(tile.dataset.game);
        }, true);

        return { render, relax, squeeze, openAll, openRewards, noteGame, collect, ringHtml, owlStale };
    };
    factory.statics = statics;
    return factory;
})());
