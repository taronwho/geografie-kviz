// Karty tvorů v Hnízdě (docs/SOVICKA.md oddíl 24): HTML oken bez stavu a bez DOMu. Odhalení karty (otočení, u vysokých vzácností
// paprsky a jiskry), šance a pojistka, styly karty (které styly karta má a který nosí), leštění (výběr ze tří stylů), album stylů karet
// a animované vrstvy nad náhledem nejvzácnějších stylů (jen transform a opacity, src/input.css .hn-live, .hn-reveal).
// Logiku má nest.js (cardView, seeCards, wearCard, polishCard, cardAlbum) a nest-cards.js, kreslení nest-card.js a nest-card-styles.js.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestCardsUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Cards = typeof module === 'object' && module.exports ? require('./nest-cards.js') : root.MudrlantNestCards;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const BTN = 'btn-3d flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl bg-brand-700 px-3 text-sm font-black text-white disabled:opacity-50';
    const BTN_SOFT = 'btn-3d-light hn-soft flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold disabled:opacity-50';
    const pct = (v) => (v >= 1 ? String(Math.round(v * 10) / 10) : String(Math.round(v * 100) / 100)).replace('.', ',');
    // Štítek vzácnosti stylu (barva vzácnosti, tmavé písmo: čitelné světle i tmavě)
    const chip = (tier, extra = '') => `<span data-tier="${esc(tier)}" class="hn-tier hn-tier-${esc(tier)} inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10.5px] font-black leading-none ${extra}">${esc(Cards.tierName(tier))}</span>`;
    const styleName = (styles, id) => (styles[id] ? styles[id].name : id);
    const KIND_TEXT = { d: 'Karta za dospělost', g: 'První karta tvora', m: 'Druhý los za milník' };
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const shortDate = (day) => (day ? `${Number(day.slice(8, 10))}. ${Number(day.slice(5, 7))}.` : '');

    // ----- Odhalení karty: rub s logem se zatřese, klepnutí ho otočí (při „omezit pohyb“ prolnutí). Barva záblesku napoví vzácnost. -----
    const HIGH = ['legendarni', 'extremni', 'neuveritelna'];
    const revealHtml = ({ name, roll, styles, chance, pity, logo, intro = '' }) => {
        const tier = roll.t;
        const high = HIGH.includes(tier);
        const top = tier === 'extremni' || tier === 'neuveritelna';
        // intro = text okna Dospělost (karta za dospělost se odhalí přímo v něm)
        return `<div data-card-reveal="${esc(tier)}" data-kind="${esc(roll.k)}" class="flex flex-col items-center gap-2">
            ${intro ? `<p class="w-full text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(intro)}</p>` : ''}
            <p class="hn-ink-2 text-center text-[12px] font-bold leading-snug">${esc(KIND_TEXT[roll.k] || 'Nová karta')}: ${esc(name)}</p>
            <button type="button" data-reveal-flip aria-label="Otočit kartu" class="hn-reveal hn-reveal-${esc(tier)}${high ? ' hn-reveal-high' : ''}${top ? ' hn-reveal-top' : ''} relative aspect-[5/7] ${intro ? 'h-[min(30vh,15rem)] short:h-[min(26vh,13rem)]' : 'h-[min(44vh,22rem)] short:h-[min(40vh,20rem)]'}">
                ${high ? '<span class="hn-reveal-rays" aria-hidden="true"></span>' : ''}
                <span class="hn-reveal-flash" aria-hidden="true"></span>
                <span class="hn-reveal-inner">
                    <span class="hn-reveal-back"><img src="${esc(logo)}" alt="" class="h-1/3 w-1/3 object-contain" draggable="false"><span class="text-[12px] font-black">Klepni a otoč</span></span>
                    <span class="hn-reveal-front" data-card-box><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></span>
                </span>
                ${high ? `<span class="hn-reveal-sparks" aria-hidden="true">${'<i></i>'.repeat(8)}</span>` : ''}
            </button>
            <div data-reveal-info class="hn-reveal-info flex w-full flex-col items-center gap-1 text-center">
                ${top ? `<p class="hn-reveal-title text-[15px] font-black uppercase tracking-[.2em]">${esc(Cards.tierName(tier))}</p>` : ''}
                <p class="hn-ink flex flex-wrap items-center justify-center gap-1.5 text-[14px] font-black">${chip(tier)}<span>${esc(styleName(styles, roll.s))}</span></p>
                <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Šance na tuto vzácnost byla ${pct(chance)} %.${roll.p ? ` Pomohla pojistka proti smůle (${roll.p === 2 ? 'každá 25. karta aspoň Epická' : 'každá 8. karta aspoň Vzácná'}).` : ''}</p>
            </div>
            <div class="grid w-full grid-cols-2 gap-2">
                ${roll.k === 'm'
                    ? `<button type="button" data-reveal-do="keep" class="${BTN_SOFT}">Ponechat dosavadní</button><button type="button" data-reveal-do="wear" class="${BTN}"><i data-lucide="check" class="h-4 w-4"></i>Nasadit</button>`
                    : `<button type="button" data-reveal-do="album" class="${BTN_SOFT}"><i data-lucide="layers" class="h-4 w-4"></i>Do alba</button><button type="button" data-reveal-do="card" class="${BTN}"><i data-lucide="share-2" class="h-4 w-4"></i>Karta</button>`}
            </div>
            ${pity ? `<p class="hn-ink-2 text-center text-[10.5px] font-semibold leading-snug">${esc(pity)}</p>` : ''}
        </div>`;
    };

    // ----- Šance (otevřeně, žádné skryté): tabulka pro vzácnost tvora a pojistka -----
    const pityText = (pity) => `Pojistka: aspoň Vzácná nejpozději za ${plural(pity.left[0], 'kartu', 'karty', 'karet')}, aspoň Epická nejpozději za ${plural(pity.left[1], 'kartu', 'karty', 'karet')}.`;
    const oddsHtml = (view) => {
        const rows = Cards.TIERS.map((t, k) => `<li data-odds-tier="${t.id}" class="flex min-h-[1.75rem] items-center justify-between gap-2 border-b border-black/5 py-0.5 last:border-0 dark:border-white/10">${chip(t.id)}<span class="hn-ink text-[13px] font-black tabular-nums">${pct(view.chances[k])} %</span></li>`).join('');
        return `<div data-card-odds class="flex flex-col gap-2">
            <p class="hn-ink-2 text-[12px] font-semibold leading-snug">Karta padne jednou, když tvor dospěje. Druhý los přijde za milník: Pouto 5 nebo obor na stupni Mistr. Šance podle vzácnosti tvora: <b class="hn-ink">${esc(view.className)}</b>.</p>
            <ul class="hn-panel flex flex-col rounded-2xl px-3 py-1">${rows}</ul>
            <p data-card-pity class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Nejpozději každá 8. karta je aspoň Vzácná a každá 25. aspoň Epická. Na dvě nejvyšší vzácnosti pojistka není. ${esc(pityText(view.pity))}</p>
            <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Styl je jen vzhled, nic nepřidává a nedá se koupit. Každý styl, který karta kdy měla, jí zůstane.</p>
        </div>`;
    };

    // ----- Styly karty: které styly karta má, klepnutím se nasadí -----
    const stylesHtml = (view, styles) => `<div data-card-styles class="flex flex-col gap-1.5">
        <p class="hn-ink-2 text-[12px] font-semibold leading-snug">Karta nosí jeden styl. Ostatní jí zůstávají, kdykoli je můžeš vrátit.</p>
        ${view.owned.map(id => `<button type="button" data-wear-style="${esc(id)}" aria-pressed="${id === view.card}" class="hn-panel flex min-h-[2.75rem] w-full items-center gap-2 rounded-2xl px-3 py-1 text-left">
            ${chip(Cards.tierOf(id))}<span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[13.5px] font-black">${esc(styleName(styles, id))}</span>${id === view.card ? '<i data-lucide="check" class="hn-accent h-4 w-4 shrink-0"></i>' : ''}
        </button>`).join('')}
    </div>`;

    // ----- Leštění o stupeň: cena, úkol, kdy znovu, tři styly na výběr (náhledy dokreslí nest-ui.js) -----
    const polishHtml = (view, styles, feathers, pick, featherImg) => {
        const p = view.polish;
        if (p.top || !p.to) return `<div data-card-polish class="flex flex-col gap-2"><p class="hn-ink text-[13px] font-bold leading-snug">${esc(p.reason)}</p><p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Extrémně a Neuvěřitelně vzácné styly se leštěním nezískají, jen losem.</p></div>`;
        const tiles = p.options.map(id => `<button type="button" data-polish-pick="${esc(id)}" aria-pressed="${id === pick}" ${p.can ? '' : 'disabled'} class="hn-panel hn-polish-tile flex min-w-0 flex-col items-center gap-1 rounded-xl p-1 text-center">
            <span data-polish-thumb="${esc(id)}" class="flex aspect-[5/7] w-full items-center justify-center overflow-hidden rounded-lg"><i data-lucide="loader" class="h-4 w-4 motion-safe:animate-spin"></i></span>
            <span class="hn-ink block w-full wrap-anywhere text-[10.5px] font-black leading-tight">${esc(styleName(styles, id))}</span>
        </button>`).join('');
        return `<div data-card-polish class="flex flex-col gap-2">
            <p class="hn-ink flex flex-wrap items-center gap-1.5 text-[13px] font-black">${chip(p.from)}<i data-lucide="arrow-right" class="h-4 w-4"></i>${chip(p.to)}</p>
            <ul class="hn-ink-2 flex flex-col gap-0.5 text-[11.5px] font-semibold leading-snug">
                <li data-polish-quest>Úkol: ${p.quest.need} dny se správnou odpovědí v kvízu, kdy je tvor doma nebo tvůj parťák (${p.quest.have} z ${p.quest.need}).</li>
                <li>Nejvýš jednou za 7 dní${p.next ? `, další od ${esc(shortDate(p.next))}` : ''}. Peříčka se nevracejí, styly se neztrácejí.</li>
            </ul>
            <div class="grid grid-cols-3 gap-1.5">${tiles}</div>
            ${p.can ? '' : `<p data-polish-why class="hn-ink text-[12px] font-bold leading-snug">${esc(p.reason)}</p>`}
            <button type="button" data-polish-do ${p.can && pick ? '' : 'disabled'} class="${BTN} w-full">Vyleštit za ${featherImg}<span class="tabular-nums">${p.cost}</span></button>
            <p class="hn-ink-2 text-[10.5px] font-semibold leading-snug">Máš ${plural(feathers, 'peříčko', 'peříčka', 'peříček')}.</p>
        </div>`;
    };

    // ----- Album stylů karet: jen objevené styly podle vzácnosti (bez „X z 30“), klepnutí ukáže kartu tvora v tom stylu -----
    const albumHtml = (album, styles, thumbOf) => {
        const ids = Object.keys(album).filter(id => styles[id]);
        const groups = Cards.TIERS.slice().reverse().map(t => [t.id, ids.filter(id => Cards.tierOf(id) === t.id).sort((a, b) => Cards.STYLE_NO[a] - Cards.STYLE_NO[b])]).filter(([, list]) => list.length);
        return `<div data-card-album class="flex flex-col gap-2.5">
            <div class="hn-panel flex flex-col gap-0.5 rounded-2xl px-3 py-2">
                <p class="hn-ink flex items-baseline justify-between gap-2 text-[14px] font-black"><span>Objevené styly</span><span data-card-album-count class="tabular-nums">${ids.length}</span></p>
                <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Styly karet, které tvé karty mají nebo měly. Další padají v dospělosti tvorů a za milníky.</p>
            </div>
            ${groups.length ? groups.map(([tier, list]) => `<section class="flex flex-col gap-1"><h3 class="px-0.5">${chip(tier)}</h3><div class="grid grid-cols-2 gap-1">${list.map(id => `<button type="button" data-card-album-style="${esc(id)}" data-creature="${esc(album[id].id)}" ${album[id].id ? '' : 'disabled'} class="hn-panel flex min-h-[2.75rem] min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1 text-left">${album[id].id ? thumbOf(album[id].id) : ''}<span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[11.5px] font-black leading-tight">${esc(styleName(styles, id))}</span></button>`).join('')}</div></section>`).join('')
                : '<p class="hn-ink-2 px-1 text-[12.5px] font-semibold leading-snug">Zatím žádná karta. První padne, až tvor dospěje.</p>'}
        </div>`;
    };

    // ----- Animované vrstvy nad náhledem nejvzácnějších stylů (v PNG pro sdílení jsou nehybně nakreslené) -----
    const LIVE = { aurora: 4, amber: 9, geode: 7, cosmic: 12, sun: 12 };
    const liveHtml = (kind) => (LIVE[kind] ? `<span data-card-live="${kind}" class="hn-live hn-live-${kind}" aria-hidden="true">${'<i></i>'.repeat(LIVE[kind])}</span>` : '');
    return { chip, revealHtml, oddsHtml, stylesHtml, polishHtml, albumHtml, liveHtml, pityText, pct, KIND_TEXT, HIGH };
});
