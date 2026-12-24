// Hnízdo: okno Nabídnout výměnu a nabídky výměny čehokoliv v Burze › Kamarádi › Výměny (docs/sovicka/44-vymena-cehokoliv.md, blok 69).
// Čtyři kroky v okně Burza: 1 Komu (přátelé), 2 Dávám a 3 Chci (záložky Předměty, Karty, Tvorové, Vejce, Peříčka; předměty a peříčka
// tlačítky − a +, tvory a karty ťuknutím, pod záložkami slovy, co je vybrané), 4 Shrnutí (bloky Dáváš a Dostaneš s obrázky, u vzácné
// věci zaškrtnutí) a Odeslat. Nabídka pro mě má stejné shrnutí s Přijmout a Odmítnout, moje nabídka Zrušit. Věci jdou do úschovy až
// po potvrzení serveru (Nest.swapOut), přijetí a návrat řeší Nest.swapAccepted a Nest.reconcileSwaps. Část nest-burza-ui.js
// (createFlows volá create(ctx)); žádné inline styly (CSP), okna se vejdou bez posouvání, posouvá se jen seznam uvnitř.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestSmenaUi = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { BTN, BTN_SOFT, deps, esc, feather, img, Nest, load, save, today, now, thumb, cardThumb, styleNameOf, burzaDialog, render, giftNote, loading, SPECIAL_NOTE, TRADE_CARD_NOTE } = ctx;
    const api = () => { const t = ctx.tradeApi(); return t && t.swap && t.swap.on && t.swap.on() ? t.swap : null; };
    const STEPS = [['to', 'Komu'], ['give', 'Dávám'], ['want', 'Chci'], ['sum', 'Shrnutí']];
    const TABS = [['i', 'Předměty', 'archive'], ['k', 'Karty', 'layers'], ['tvor', 'Tvorové', 'bird'], ['egg', 'Vejce', 'egg'], ['f', 'Peříčka', 'feather']];
    const ITEM_NAME = (id) => (Nest.ITEMS[id] ? Nest.ITEMS[id].name : id);
    const shortOf = (c) => (c.hatched ? (c.name || (Nest.SPECIES[c.sp] ? Nest.SPECIES[c.sp].short : 'Tvor')) : Nest.eggName(c));
    const back = (label = 'Zpět') => `<button type="button" data-swap-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>${label}</button>`;
    let flow = null; // { step, friends, to, tab, give, want, items (kamarádovi tvorové), cards (kamarádovy karty), ferr, sure, busy, error }
    let view = null; // { row, kind: in | out, sure, busy, error }

    // ----- Obrázky věcí: peříčka, předmět, tvor, karta (dlaždice ve shrnutí a malé obrázky v řádku seznamu) -----
    const tile = (pic, label, n = '') => `<li class="hn-swap-tile flex min-w-0 flex-col items-center gap-0.5 rounded-xl p-1 text-center"><span class="relative flex h-11 items-center justify-center">${pic}${n ? `<span class="hn-chip absolute -bottom-1 -right-2 rounded-full px-1 text-[10px] font-black leading-4 tabular-nums">${esc(n)}</span>` : ''}</span><span class="hn-ink block w-full wrap-anywhere text-[10.5px] font-black leading-tight">${esc(label)}</span></li>`;
    const tilesOf = (v) => [
        ...(v.f ? [tile(feather('h-9 w-9'), 'Peříčka', String(v.f))] : []),
        ...v.i.map(x => tile(img(Nest.itemArt(x.id), 'h-10 w-10 object-contain'), ITEM_NAME(x.id), `${x.n}×`)),
        ...v.c.map(x => tile(x.c ? thumb(x.c, 'h-10 w-10 shrink-0') : '<i data-lucide="bird" class="hn-accent h-8 w-8"></i>', x.title)),
        ...v.k.map(x => tile(x.card ? cardThumb(x.card, 'h-11 w-8', { open: false }) : '<i data-lucide="layers" class="hn-accent h-8 w-8"></i>', x.card ? styleNameOf(x.card.s) : x.title))
    ];
    const minis = (v, max = 3) => {
        const out = [
            ...(v.f ? [`<span class="flex h-8 w-8 items-center justify-center">${feather('h-7 w-7')}</span>`] : []),
            ...v.i.map(x => img(Nest.itemArt(x.id), 'h-8 w-8 object-contain')),
            ...v.c.map(x => (x.c ? thumb(x.c, 'h-8 w-8 shrink-0') : '')),
            ...v.k.map(x => (x.card ? cardThumb(x.card, 'h-8 w-6', { open: false }) : ''))
        ].filter(Boolean);
        const more = out.length - max;
        return `<span class="flex min-w-0 items-center gap-0.5">${out.slice(0, max).join('')}${more > 0 ? `<span class="hn-ink-2 text-[11px] font-black">+${more}</span>` : ''}${out.length ? '' : '<i data-lucide="sparkles" class="hn-accent h-6 w-6"></i>'}</span>`;
    };
    // Blok shrnutí: nadpis (Dáváš, Dostaneš) a dlaždice, prázdný blok s větou
    const block = (attr, title, v, empty) => {
        const tiles = tilesOf(v);
        return `<section ${attr} class="hn-panel flex flex-col gap-1 rounded-2xl p-2"><h3 class="hn-ink text-[12.5px] font-black leading-tight">${esc(title)}</h3>${tiles.length ? `<ul class="grid grid-cols-4 gap-1">${tiles.join('')}</ul>` : `<p class="hn-ink-2 text-[12px] font-semibold leading-snug">${esc(empty)}</p>`}</section>`;
    };
    const text = (v) => Nest.sideText(v);

    // ----- Řádky v Burze › Kamarádi › Výměny: nabídky pro mě (Přijmout po shrnutí, Odmítnout) a moje čekající (Zrušit) -----
    const items = (data) => !data ? [] : [
        ...data.in.filter(row => row.status === 'offered').map(row => ({ row, kind: 'in', type: 'swap' })),
        ...data.out.filter(row => row.status === 'offered').map(row => ({ row, kind: 'out', type: 'swap' }))
    ];
    const rowHtml = ({ row, kind }, busyId) => {
        const state = load();
        const give = Nest.sideView(state, row.give, kind === 'out', row.created_at);
        const want = Nest.sideView(state, row.want, kind === 'in', row.created_at);
        const get = kind === 'in' ? give : want;
        const pay = kind === 'in' ? want : give;
        const busy = busyId === row.id;
        const line = kind === 'in' ? `Od: ${row.from}` : `Pro: ${row.to} · čeká na odpověď`;
        const getText = text(get) || (kind === 'in' ? 'nic' : 'nic, je to dárek');
        const payText = text(pay) || (kind === 'in' ? 'nic, je to dárek' : 'nic');
        const buttons = kind === 'in'
            ? `<button type="button" data-swap-close="${esc(row.id)}" ${busyId ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]">Odmítnout</button><button type="button" data-swap-open="${esc(row.id)}" ${busyId ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="eye" class="h-4 w-4"></i>Prohlédnout</button>`
            : `<button type="button" data-swap-open="${esc(row.id)}" ${busyId ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]">Prohlédnout</button><button type="button" data-swap-close="${esc(row.id)}" ${busyId ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Zrušit</button>`;
        return `<div data-swap-item="${esc(row.id)}" data-swap-kind="${kind}" data-trade-type="swap" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
            <div class="flex items-center gap-1.5">${minis(pay)}<span class="hn-disc flex h-7 w-7 shrink-0 items-center justify-center rounded-full"><i data-lucide="repeat" class="hn-accent h-3.5 w-3.5"></i></span>${minis(get)}<span class="hn-ink-2 ml-auto shrink-0 text-[11px] font-black">${esc(line)}</span></div>
            <p class="hn-ink-2 wrap-anywhere text-[11.5px] font-semibold leading-snug"><b class="hn-ink">Dostaneš:</b> ${esc(getText)}</p>
            <p class="hn-ink-2 wrap-anywhere text-[11.5px] font-semibold leading-snug"><b class="hn-ink">${kind === 'in' ? 'Dáš' : 'Dáváš'}:</b> ${esc(payText)}</p>
            <div class="grid grid-cols-2 gap-1.5">${buttons}</div>
        </div>`;
    };

    // ----- Nabídnout výměnu: kroky Komu, Dávám, Chci, Shrnutí -----
    const start = async () => {
        const a = api();
        if (!a) return;
        flow = { step: 'to', friends: null, to: null, tab: 'i', give: Nest.emptyBundle(), want: Nest.emptyBundle(), items: null, cards: null, ferr: '', sure: false, busy: false, error: '', note: '' };
        draw();
        let rows = [];
        let error = '';
        try { rows = (await ctx.tradeApi().friends()) || []; } catch (e) { error = (e && e.message) || 'Přátele se nepodařilo načíst.'; }
        if (!flow || !shown()) return;
        flow.friends = rows.filter(row => row && row.status === 'accepted');
        flow.error = error;
        draw();
    };
    const shown = () => typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay [data-swap-flow], #dialog-overlay [data-swap-view]'));
    const loadFriend = async () => {
        const f = flow;
        const t = ctx.tradeApi();
        if (!f || !f.to || !t) return;
        f.items = null; f.cards = null; f.ferr = '';
        const [items, cards] = await Promise.all([
            t.items ? t.items(f.to.id).catch((e) => { f.ferr = (e && e.message) || 'Věci kamaráda se nepodařilo načíst.'; return []; }) : [],
            t.cardItems ? t.cardItems(f.to.id).catch((e) => { f.ferr = f.ferr || (e && e.message) || 'Věci kamaráda se nepodařilo načíst.'; return []; }) : []
        ]);
        if (flow !== f) return;
        f.items = (items || []).map(row => ({ id: row.id, kind: row.kind, payload: row.payload, view: Nest.giftView(row.payload) })).filter(row => row.view);
        f.cards = (cards || []).map(row => ({ ref: row.card, payload: row.payload, view: Nest.cardTradeView(row.payload) })).filter(row => row.view);
        if (f.step === 'want' && shown()) draw();
    };
    const stepsHtml = (on) => `<ol data-swap-steps class="grid shrink-0 grid-cols-4 gap-1">${STEPS.map(([id, label], n) => {
        const at = STEPS.findIndex(s => s[0] === on);
        return `<li data-swap-step="${id}" ${id === on ? 'aria-current="step"' : ''} class="${id === on ? 'hn-tab-on' : n < at ? 'hn-swap-done' : 'hn-swap-next'} flex min-w-0 items-center justify-center gap-1 rounded-xl px-1 py-1 text-[11px] font-black leading-tight"><span class="hn-swap-num flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] tabular-nums">${n + 1}</span><span>${label}</span></li>`;
    }).join('')}</ol>`;
    const counts = (b, side) => ({ i: Object.keys(b.i).length, k: b.k.length, tvor: b.c.filter(id => (side === 'give' ? load().c[id] && load().c[id].hatched : (flow.items || []).some(x => x.id === id && x.kind === 'tvor'))).length, egg: b.c.filter(id => (side === 'give' ? load().c[id] && !load().c[id].hatched : (flow.items || []).some(x => x.id === id && x.kind === 'egg'))).length, f: b.f ? 1 : 0 });
    const tabsHtml = (tab, n) => `<div role="tablist" aria-label="Druh věcí" class="hn-tabs grid shrink-0 grid-cols-5 gap-0.5 rounded-2xl p-0.5">${TABS.map(([id, label, icon]) => `<button type="button" role="tab" data-swap-tab="${id}" aria-selected="${tab === id}" class="${tab === id ? 'hn-tab-on' : 'hn-tab'} relative flex min-h-[2.5rem] min-w-0 flex-col items-center justify-center rounded-xl px-0.5 text-[10.5px] font-black leading-none"><i data-lucide="${icon}" class="hn-accent h-4 w-4"></i><span class="mt-0.5 block w-full text-center">${label}</span>${n[id] ? `<span class="hn-burza-badge absolute right-0 top-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-0.5 text-[9.5px] font-black tabular-nums">${n[id]}</span>` : ''}</button>`).join('')}</div>`;
    const stepper = (attr, n, max, label) => `<span class="flex shrink-0 items-center gap-1"><button type="button" ${attr}="-1" ${n > 0 ? '' : 'disabled'} aria-label="Ubrat: ${esc(label)}" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="minus" class="h-4 w-4"></i></button><span data-swap-n class="hn-ink min-w-[1.75rem] text-center text-[14px] font-black tabular-nums">${n}</span><button type="button" ${attr}="1" ${n < max ? '' : 'disabled'} aria-label="Přidat: ${esc(label)}" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="plus" class="h-4 w-4"></i></button></span>`;
    // Obsah záložky: give = moje věci, want = co jde chtít (předměty z katalogu, věci kamaráda)
    const listHtml = (side) => {
        const f = flow;
        const b = f[side];
        const state = load();
        const mine = side === 'give' ? Nest.swapMine(state, today()) : null;
        if (f.tab === 'f') {
            const max = side === 'give' ? mine.f : Nest.SWAP_F_MAX;
            const btn = (d, label) => `<button type="button" data-swap-f="${d}" ${(d < 0 ? b.f > 0 : b.f < max) ? '' : 'disabled'} class="${BTN_SOFT} !min-h-[2.5rem] !px-1 tabular-nums">${label}</button>`;
            return `<div data-swap-feathers class="hn-panel flex flex-col items-center gap-2 rounded-2xl p-3">
                <p class="hn-ink flex items-center gap-1.5 text-[22px] font-black tabular-nums">${feather('h-8 w-8')}<span data-swap-fval>${b.f}</span></p>
                <div class="grid w-full grid-cols-4 gap-1.5">${btn(-10, '−10')}${btn(-1, '−1')}${btn(1, '+1')}${btn(10, '+10')}</div>
                <p class="hn-ink-2 text-center text-[12px] font-semibold leading-snug">${side === 'give' ? `Máš ${mine.f} peříček.` : 'Kolik peříček chceš dostat.'}</p>
            </div>`;
        }
        if (f.tab === 'i') {
            const ids = side === 'give' ? Object.keys(mine.i) : Nest.ITEM_IDS;
            if (!ids.length) return giftNote('V zásobě teď nemáš žádné předměty.', 'data-swap-empty');
            return `<ul data-swap-items class="flex flex-col gap-1">${ids.map((id) => {
                const n = b.i[id] || 0;
                const max = side === 'give' ? mine.i[id] : Nest.SWAP_N_MAX;
                return `<li data-swap-item-row="${esc(id)}" class="hn-panel flex min-h-[3rem] items-center gap-2 rounded-2xl py-1 pl-1.5 pr-1${n ? ' hn-swap-on' : ''}">${img(Nest.itemArt(id), 'h-9 w-9 shrink-0 object-contain')}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(ITEM_NAME(id))}</span>${side === 'give' ? `<span class="hn-ink-2 block text-[11px] font-semibold leading-tight">Máš ${mine.i[id]}</span>` : ''}</span>${stepper(`data-swap-i="${esc(id)}" data-swap-d`, n, max, ITEM_NAME(id))}</li>`;
            }).join('')}</ul>`;
        }
        if (f.tab === 'k') {
            const list = side === 'give' ? mine.k.map(v => ({ ref: v.ref, card: v, who: v.who || v.title })) : (f.cards || []).map(x => ({ ref: x.ref, card: x.view, who: x.view.who || x.view.title }));
            if (side === 'want' && f.cards === null) return loading('Načítám karty kamaráda');
            if (!list.length) return giftNote(side === 'give' ? 'Teď nemáš kartu, kterou jde vyměnit. Tvor si musí nechat aspoň jednu kartu.' : 'Kamarád teď nemá kartu, kterou jde vyměnit.', 'data-swap-empty');
            return `<div data-swap-grid class="grid grid-cols-2 gap-1.5">${list.map(x => { const on = b.k.includes(x.ref); return `<button type="button" data-swap-k="${esc(x.ref)}" aria-pressed="${on}" class="hn-panel hn-swap-pick relative flex min-h-[3.5rem] min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left${on ? ' hn-swap-on' : ''}">${cardThumb(x.card, 'h-12 w-[2.15rem]', { open: false })}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[12px] font-black leading-tight">${esc(x.who)}</span><span class="hn-ink-2 block wrap-anywhere text-[10.5px] font-bold leading-tight">${esc(styleNameOf(x.card.s))}</span></span>${on ? '<i data-lucide="check" class="hn-accent absolute right-1 top-1 h-4 w-4"></i>' : ''}</button>`; }).join('')}</div>`;
        }
        const egg = f.tab === 'egg';
        const list = side === 'give' ? (egg ? mine.egg : mine.tvor).map(id => ({ id, c: state.c[id], title: shortOf(state.c[id]) }))
            : (f.items || []).filter(x => (egg ? x.kind === 'egg' : x.kind !== 'egg')).map(x => ({ id: x.id, c: x.view.c, title: x.view.title }));
        if (side === 'want' && f.items === null) return loading('Načítám tvory kamaráda');
        if (!list.length) return giftNote(side === 'give' ? (egg ? 'Ve skladu teď nemáš vejce, které jde vyměnit.' : 'V Sovím lese teď nemáš dospělého tvora, kterého jde vyměnit.') : (egg ? 'Kamarád teď nemá vejce, které jde vyměnit.' : 'Kamarád teď nemá tvora, kterého jde vyměnit.'), 'data-swap-empty');
        return `<div data-swap-grid class="grid grid-cols-2 gap-1.5">${list.map(x => { const on = b.c.includes(x.id); return `<button type="button" data-swap-c="${esc(x.id)}" aria-pressed="${on}" class="hn-panel hn-swap-pick relative flex min-h-[3.5rem] min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left${on ? ' hn-swap-on' : ''}">${thumb(x.c, 'h-11 w-11 shrink-0')}<span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[12.5px] font-black leading-tight">${esc(x.title)}</span>${on ? '<i data-lucide="check" class="hn-accent absolute right-1 top-1 h-4 w-4"></i>' : ''}</button>`; }).join('')}</div>`;
    };
    // Náhled vlastního výběru (give) a přání (want) jako strana výměny pro shrnutí a řádek pod záložkami
    const giveView = () => Nest.sideView(load(), { f: flow.give.f, i: flow.give.i, c: flow.give.c.map(id => ({ id })), k: flow.give.k.map(ref => ({ ref })) }, true);
    const wantView = () => Nest.sideView(load(), {
        f: flow.want.f, i: flow.want.i,
        c: flow.want.c.map(id => { const x = (flow.items || []).find(it => it.id === id); return x ? { id, payload: x.payload } : { id }; }),
        k: flow.want.k.map(ref => { const x = (flow.cards || []).find(it => it.ref === ref); return x ? { ref, payload: x.payload } : { ref }; })
    });
    const draw = () => {
        const f = flow;
        if (!f) return;
        if (f.step === 'to') {
            const list = f.friends || [];
            const rows = list.map(p => `<button type="button" data-swap-to="${esc(p.id)}" class="hn-panel flex min-h-[3rem] w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left"><span class="relative shrink-0">${deps.trade.avatar ? deps.trade.avatar(p) : ''}</span><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[14px] font-black leading-tight">${esc(p.display_name)}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`).join('');
            const body = f.friends === null ? loading('Načítám přátele')
                : f.error ? giftNote(f.error, 'data-swap-error')
                    : !list.length ? giftNote('Zatím nemáš žádné přátele. Přidáš je na záložce Soupeři.', 'data-swap-empty')
                        : `<div data-burza-scroll class="hn-burza-scroll flex min-h-0 flex-1 flex-col gap-1.5"><div data-swap-friends class="flex flex-col gap-1.5">${rows}</div></div>`;
            burzaDialog('Nabídnout výměnu', `<div data-swap-flow="to" class="flex min-h-0 flex-1 flex-col gap-2">
                ${stepsHtml('to')}
                <p class="hn-ink-2 shrink-0 text-[12.5px] font-semibold leading-snug">S kým chceš měnit? Pak vybereš, co dáš a co chceš.</p>
                ${body}${back()}
            </div>`, onFlow, 'swap-to');
            return;
        }
        if (f.step === 'give' || f.step === 'want') {
            const side = f.step;
            const b = f[side];
            const v = side === 'give' ? giveView() : wantView();
            const chosen = text(v);
            // Co je vybrané: obrázky v jednom řádku (+N), celé slovy pro čtečku; bez výběru věta
            const head = side === 'give' ? 'Dáváš' : 'Chceš';
            const line = chosen ? `<span class="hn-ink shrink-0 text-[12px] font-black">${head}</span>${minis(v, 7)}<span class="sr-only">: ${esc(chosen)}</span>`
                : `<span class="hn-ink-2 text-[12px] font-semibold leading-snug">${side === 'give' ? 'Zatím nic. Vyber aspoň jednu věc.' : 'Nic nevybráno: bude to dárek.'}</span>`;
            const ready = side === 'want' || !Nest.bundleEmpty(b);
            burzaDialog(side === 'give' ? 'Co dáš?' : 'Co chceš?', `<div data-swap-flow="${side}" class="flex min-h-0 flex-1 flex-col gap-1.5">
                ${stepsHtml(side)}
                ${side === 'want' ? `<p class="hn-ink-2 shrink-0 text-[12px] font-semibold leading-snug">Od: <b class="hn-ink">${esc(f.to.display_name)}</b>. Předměty a peříčka z jeho zásoby, tvorové a karty z jeho Hnízda.</p>` : ''}
                ${tabsHtml(f.tab, counts(b, side))}
                <div data-burza-scroll class="hn-burza-scroll flex min-h-0 flex-1 flex-col gap-1.5">${side === 'want' && f.ferr && f.tab !== 'i' && f.tab !== 'f' ? giftNote(f.ferr, 'data-swap-error') : listHtml(side)}</div>
                <div data-swap-chosen class="flex min-h-[2rem] shrink-0 items-center gap-1.5 px-1">${line}</div>
                ${f.note ? `<p data-swap-note role="alert" class="shrink-0 px-1 text-[12px] font-black leading-snug text-rose-700 dark:text-rose-300">${esc(f.note)}</p>` : ''}
                <div class="grid shrink-0 grid-cols-2 gap-2">${back()}<button type="button" data-swap-next ${ready ? '' : 'disabled'} class="${BTN}">Dál<i data-lucide="chevron-right" class="h-4 w-4"></i></button></div>
            </div>`, onFlow, `swap-${side}|${f.tab}`);
            return;
        }
        const state = load();
        const p = Nest.prepareSwap(state, f.to.id, f.give, f.want, today());
        const special = p.ok && p.special ? 'rare' : '';
        const ready = p.ok && (!special || f.sure) && !f.busy;
        burzaDialog('Shrnutí výměny', `<div data-swap-flow="sum" data-swap-special="${special}" class="flex min-h-0 flex-1 flex-col gap-1.5">
            ${stepsHtml('sum')}
            <div data-burza-scroll class="hn-burza-scroll flex min-h-0 flex-1 flex-col gap-1.5">
                ${block('data-swap-give', 'Dáváš', giveView(), '')}
                <div class="flex justify-center"><span class="hn-disc flex h-8 w-8 items-center justify-center rounded-full"><i data-lucide="repeat" class="hn-accent h-4 w-4"></i></span></div>
                ${block('data-swap-get', `Dostaneš od: ${f.to.display_name}`, wantView(), 'Nic. Je to dárek.')}
            </div>
            <p class="hn-ink-2 shrink-0 text-[12px] font-semibold leading-snug">Než kamarád odpoví, nejdéle ${Nest.SWAP_EXPIRE_DAYS} dní, bude to, co dáváš, v úschově. Nabídku jde zrušit.</p>
            ${special ? `<label data-swap-warn class="hn-panel hn-ink flex min-h-[2.75rem] shrink-0 items-center gap-2 rounded-2xl px-3 text-[12.5px] font-black"><input type="checkbox" data-swap-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Dávám i vzácnou věc. Opravdu.</label>` : ''}
            ${!p.ok ? giftNote(p.reason, 'data-swap-error role="alert"') : f.error ? giftNote(f.error, 'data-swap-error role="alert"') : ''}
            <div class="grid shrink-0 grid-cols-2 gap-2">${back()}<button type="button" data-swap-send ${ready ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'send'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Odeslat'}</button></div>
        </div>`, onFlow, 'swap-sum');
    };
    const send = async () => {
        const f = flow;
        const a = api();
        if (!f || f.busy || !a) return;
        const p = Nest.prepareSwap(load(), f.to.id, f.give, f.want, today());
        if (!p.ok) { f.error = p.reason; draw(); return; }
        f.busy = true; f.error = '';
        draw();
        try {
            // Věci odejdou, jen když nabídku server opravdu drží (Nest.sendOnce, nest-presuny.js)
            const { offer: sent, row } = await Nest.sendOnce({
                prepare: () => Nest.prepareSwap(load(), f.to.id, f.give, f.want, today()), send: (o) => a.offer({ to: f.to.id, key: o.key, give: o.give, want: o.want }), away: Nest.tradeAway,
                back: (old) => { const r = Nest.reconcileSwaps(load(), { out: [old] }, today(), now()); if (r.changed) save(r.state); }, fail: 'Nabídka se neodeslala, všechno zůstává u tebe. Zkus to znovu.'
            });
            // Server nabídku zapsal: teprve teď jde, co dávám, do úschovy
            const out = Nest.swapOut(load(), { ...row, give: row.give && row.give.c ? row.give : sent.give, to: row.to || f.to.display_name }, today(), now());
            if (out.ok && out.changed) save(out.state);
            flow = null;
            ctx.openBurza('friends', { friends: 'trades' });
            deps.showToast(`Nabídka je odeslaná: ${row.dup ? row.to : f.to.display_name}`);
            render();
        } catch (e) {
            if (flow !== f) return;
            f.busy = false;
            f.error = (e && e.message) || 'Výměnu se nepodařilo nabídnout. Zkus to znovu.';
            if (shown()) draw();
        }
    };
    const onFlow = (event) => {
        const f = flow;
        if (!f) return;
        const target = event.target;
        if (target.closest('[data-swap-back]')) {
            if (f.busy) return;
            f.error = ''; f.note = ''; f.sure = false;
            if (f.step === 'sum') { f.step = 'want'; draw(); return; }
            if (f.step === 'want') { f.step = 'give'; f.tab = 'i'; draw(); return; }
            if (f.step === 'give') { f.step = 'to'; f.to = null; draw(); return; }
            flow = null; ctx.backToBurza();
            return;
        }
        const to = target.closest('[data-swap-to]');
        if (to) {
            const p = (f.friends || []).find(x => x.id === to.dataset.swapTo);
            if (!p) return;
            if (!f.to || f.to.id !== p.id) { f.want = Nest.emptyBundle(); f.items = null; f.cards = null; }
            f.to = p; f.step = 'give'; f.tab = 'i';
            draw();
            if (f.items === null) loadFriend();
            return;
        }
        const tab = target.closest('[data-swap-tab]');
        if (tab) { f.tab = tab.dataset.swapTab; f.note = ''; draw(); return; }
        if (f.step === 'give' || f.step === 'want') {
            const side = f.step;
            const edit = (r) => { if (r.error) f.note = r.error; else { f[side] = r.b; f.note = ''; } draw(); };
            const item = target.closest('[data-swap-i]');
            if (item && !item.disabled) { const id = item.dataset.swapI; edit(Nest.swapItem(f[side], id, (f[side].i[id] || 0) + Number(item.dataset.swapD))); return; }
            const fe = target.closest('[data-swap-f]');
            if (fe && !fe.disabled) {
                const max = side === 'give' ? Nest.balance(load()).feathers : Nest.SWAP_F_MAX;
                edit(Nest.swapFeathers(f[side], Math.max(0, Math.min(max, f[side].f + Number(fe.dataset.swapF)))));
                return;
            }
            const c = target.closest('[data-swap-c]');
            if (c) { edit(Nest.swapToggle(f[side], 'c', c.dataset.swapC)); return; }
            const k = target.closest('[data-swap-k]');
            if (k) { edit(Nest.swapToggle(f[side], 'k', k.dataset.swapK)); return; }
            const next = target.closest('[data-swap-next]');
            if (next && !next.disabled) {
                if (side === 'give') {
                    const why = Nest.swapGiveCheck(load(), f.give, today(), 'offer');
                    if (why) { f.note = why; draw(); return; }
                    f.step = 'want'; f.tab = 'i'; f.note = '';
                } else { f.step = 'sum'; f.sure = false; f.error = ''; }
                draw();
            }
            return;
        }
        const sure = target.closest('[data-swap-sure]');
        if (sure) { f.sure = sure.checked; const yes = document.querySelector('#dialog-overlay [data-swap-send]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
        if (target.closest('[data-swap-send]')) send();
    };

    // ----- Nabídka pro mě či moje nabídka: shrnutí s Přijmout a Odmítnout, nebo Zrušit -----
    const open = (item) => { view = { row: item.row, kind: item.kind, sure: false, busy: false, error: '' }; drawView(); };
    const drawView = () => {
        const v = view;
        if (!v) return;
        const state = load();
        const inc = v.kind === 'in';
        const prep = inc ? Nest.swapAcceptPrep(state, v.row, today()) : null;
        const special = prep && prep.ok && prep.special ? 'rare' : '';
        const ready = (!inc || (prep.ok && (!special || v.sure))) && !v.busy;
        const give = Nest.sideView(state, v.row.give, !inc, v.row.created_at);
        const want = Nest.sideView(state, v.row.want, inc, v.row.created_at);
        burzaDialog(inc ? 'Nabídka výměny' : 'Moje nabídka', `<div data-swap-view="${esc(v.row.id)}" data-swap-kind="${v.kind}" data-swap-special="${special}" class="flex min-h-0 flex-1 flex-col gap-1.5">
            <p class="hn-ink-2 shrink-0 text-[12.5px] font-semibold leading-snug">${inc ? `Od: <b class="hn-ink">${esc(v.row.from)}</b>` : `Pro: <b class="hn-ink">${esc(v.row.to)}</b> · čeká na odpověď`}</p>
            <div data-burza-scroll class="hn-burza-scroll flex min-h-0 flex-1 flex-col gap-1.5">
                ${block('data-swap-get', 'Dostaneš', inc ? give : want, inc ? 'Nic.' : 'Nic. Je to dárek.')}
                <div class="flex justify-center"><span class="hn-disc flex h-8 w-8 items-center justify-center rounded-full"><i data-lucide="repeat" class="hn-accent h-4 w-4"></i></span></div>
                ${block('data-swap-give', inc ? 'Dáš' : 'Dáváš', inc ? want : give, inc ? 'Nic. Je to dárek pro tebe.' : 'Nic.')}
            </div>
            ${inc && prep.ok ? '<p class="hn-ink-2 shrink-0 text-[12px] font-semibold leading-snug">Tvorové, kteří odejdou, zůstanou ve Vzpomínkách jako „Výměna“. Vrátit to nejde.</p>' : ''}
            ${special ? `<label data-swap-warn class="hn-panel hn-ink flex min-h-[2.75rem] shrink-0 items-center gap-2 rounded-2xl px-3 text-[12.5px] font-black"><input type="checkbox" data-swap-sure ${v.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Dávám i vzácnou věc. Opravdu.</label>` : ''}
            ${inc && !prep.ok ? giftNote(prep.reason, 'data-swap-error role="alert"') : v.error ? giftNote(v.error, 'data-swap-error role="alert"') : ''}
            ${inc ? `<div class="grid shrink-0 grid-cols-2 gap-2"><button type="button" data-swap-no ${v.busy ? 'disabled' : ''} class="${BTN_SOFT}">Odmítnout</button><button type="button" data-swap-yes ${ready ? '' : 'disabled'} class="${BTN}"><i data-lucide="${v.busy ? 'loader' : 'repeat'}" class="h-4 w-4${v.busy ? ' motion-safe:animate-spin' : ''}"></i>${v.busy ? 'Měním' : 'Přijmout'}</button></div>`
        : `<button type="button" data-swap-no ${v.busy ? 'disabled' : ''} class="${BTN_SOFT} shrink-0"><i data-lucide="undo-2" class="h-4 w-4"></i>Zrušit nabídku</button>`}
            ${back()}
        </div>`, onView, `swap-view|${v.row.id}`);
    };
    const accept = async () => {
        const v = view;
        const a = api();
        if (!v || v.busy || !a) return;
        const prep = Nest.swapAcceptPrep(load(), v.row, today());
        if (!prep.ok) { v.error = prep.reason; drawView(); return; }
        v.busy = true; v.error = '';
        drawView();
        try {
            const res = await a.accept({ id: v.row.id, back: prep.back });
            // Server výměnu zapsal: moje věci odejdou, kamarádovy přijdou (pevné klíče, podruhé nic nepřidají)
            const row = { ...v.row, ...res, give: res.give && res.give.c ? res.give : v.row.give, back: res.back || prep.back, status: 'accepted' };
            const got = Nest.swapAccepted(load(), row, today(), now());
            if (!got.ok) throw new Error(got.reason);
            if (got.changed) save(got.state);
            ctx.dropRow(v.row.id);
            view = null;
            deps.showToast('Vyměněno! Nové věci jsou v Hnízdě');
            render();
            ctx.backToBurza();
        } catch (e) {
            if (view !== v) return;
            v.busy = false;
            v.error = (e && e.message) || 'Výměnu se nepodařilo přijmout. Zkus to znovu.';
            if (shown()) drawView();
        }
    };
    // Odmítnout (nabídka pro mě) či zrušit (moje nabídka: věci se vrátí z úschovy)
    const close = async (row, kind) => {
        const a = api();
        if (!a) return false;
        try {
            const res = await a.close(row.id);
            if (kind === 'out') {
                const r = Nest.reconcileSwaps(load(), { out: [{ ...row, status: (res && res.status) || 'cancelled' }] }, today(), now());
                if (r.changed) save(r.state);
                deps.showToast('Nabídka je zrušená. Věci jsou zpátky.');
                render();
            } else deps.showToast('Nabídka je odmítnutá');
            ctx.dropRow(row.id);
            return true;
        } catch (e) {
            deps.showToast((e && e.message) || 'Zkus to znovu.');
            return false;
        }
    };
    const onView = async (event) => {
        const v = view;
        if (!v) return;
        const target = event.target;
        if (target.closest('[data-swap-back]')) { if (v.busy) return; view = null; ctx.backToBurza(); return; }
        const sure = target.closest('[data-swap-sure]');
        if (sure) { v.sure = sure.checked; const yes = document.querySelector('#dialog-overlay [data-swap-yes]'); if (yes) yes.disabled = !v.sure || v.busy; return; }
        if (target.closest('[data-swap-yes]')) { accept(); return; }
        const no = target.closest('[data-swap-no]');
        if (no && !no.disabled && !v.busy) {
            v.busy = true;
            drawView();
            const ok = await close(v.row, v.kind);
            if (view !== v) return;
            if (ok) { view = null; ctx.backToBurza(); } else { v.busy = false; drawView(); }
        }
    };
    // Klepnutí v seznamu Výměn: Prohlédnout, Odmítnout či Zrušit. Vrací true, když šlo o výměnu čehokoliv
    const onList = async (event, data, setBusy) => {
        const target = event.target;
        const openBtn = target.closest('[data-swap-open]');
        const closeBtn = target.closest('[data-swap-close]');
        const btn = openBtn || closeBtn;
        if (!btn) return false;
        if (btn.disabled || !data) return true;
        const item = items(data).find(it => it.row.id === (openBtn ? openBtn.dataset.swapOpen : closeBtn.dataset.swapClose));
        if (!item) return true;
        if (openBtn) { open(item); return true; }
        setBusy(item.row.id);
        await close(item.row, item.kind);
        setBusy('');
        return true;
    };
    return { items, rowHtml, start, onList, open, on: () => Boolean(api()), active: () => Boolean((flow || view) && shown()) };
});
