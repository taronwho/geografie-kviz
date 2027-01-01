// Karty tvorů v Hnízdě (docs/SOVICKA.md oddíl 24): HTML oken bez stavu a bez DOMu. Odhalení karty (přílet rubem, záře, otočení,
// paprsky, jiskry a déšť jisker; fáze řídí nest-reveal.js), šance, styly karty (které styly karta má a který nosí), leštění (výběr ze tří stylů), album stylů karet
// a animované vrstvy nad náhledem nejvzácnějších stylů (jen transform a opacity, src/input.css .hn-live, .hn-reveal).
// Texty pro úplného nováčka (i dítě kolem 10 let): krátce, jednoznačně, bez interních mechanik (pojistka proti smůle se neukazuje).
// Logiku má nest.js (cardView, seeCards, wearCard, polishCard, cardAlbum) a nest-cards.js, kreslení nest-card.js a nest-card-styles.js.
(function (root, factory) {
    const api = factory(root);
    // create({ BTN, BTN_SOFT }): totéž API s tlačítky Hnízda; jediná kopie jejich tříd je v nest-ui.js (bez create tlačítka bez tříd)
    api.create = (ctx) => factory(root, ctx);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestCardsUi = api;
})(typeof self !== 'undefined' ? self : this, (root, ctx) => {
    'use strict';
    const Cards = typeof module === 'object' && module.exports ? require('./nest-cards.js') : root.MudrlantNestCards;
    const Binder = typeof module === 'object' && module.exports ? require('./nest-binder.js') : root.MudrlantNestBinder;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    // Hlavní a měkké tlačítko Hnízda dodá nest-ui.js přes create(ctx)
    const { BTN = '', BTN_SOFT = '' } = ctx || {};
    // Procenta: od 1 % na desetiny, pod 1 % na setiny, pod 0,1 % na tisíciny (Mega vzácná u sovy 0,015 %)
    const pct = (v) => String(v >= 1 ? Math.round(v * 10) / 10 : v >= 0.1 ? Math.round(v * 100) / 100 : Math.round(v * 1000) / 1000).replace('.', ',');
    // „1 : 20 000“ u šancí pod 0,1 % (čitelnější než malé procento); mezera po tisících je nezlomitelná
    const odds = (v) => (v > 0 && v < 0.1 ? `1 : ${String(Math.round(100 / v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}` : '');
    // Štítek vzácnosti stylu (barva vzácnosti, tmavé písmo: čitelné světle i tmavě)
    const chip = (tier, extra = '') => `<span data-tier="${esc(tier)}" class="hn-tier hn-tier-${esc(tier)} inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10.5px] font-black leading-none ${extra}">${esc(Cards.tierName(tier))}</span>`;
    const styleName = (styles, id) => (styles[id] ? styles[id].name : id);
    // Karta vejce a karty fází (oddíl 30): e = vejce v hnízdě, f1–f4 = uložená karta fáze (název fáze dodá nest-ui.js)
    const KIND_TEXT = { d: 'Karta za dospělost', g: 'První karta tvora', m: 'Karta navíc', x: 'Luxusní karta', e: 'Karta vejce', f1: 'Karta fáze', f2: 'Karta fáze', f3: 'Karta fáze', f4: 'Karta fáze' };
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;

    // ----- Odhalení karty (přání hráče 1. 12. 2026, nest-reveal.js řídí fáze): karta přiletí rubem své vzácnosti (Cards.backOf), třese se
    // a září v barvě vzácnosti čím dál víc, pak se sama otočí. Jiskry vždy, od Vzácné paprsky, od Legendární pomalejší dramatičtější
    // otočení a záblesk, u nejvyšších vzácností déšť jisker (Extrémně vzácná zlatý, Neuvěřitelně a Mega vzácná duhový). Mega vzácná
    // navíc: při otočení karta potemní, pak vybuchne duhové světlo (.hn-reveal-dark, .hn-reveal-boom) a nápis je duhový. Klepnutí
    // urychlí. Luxusní (6. 12. 2026) naopak střídmě: bez paprsků, deště a stoupajících jisker; karta při otočení potichu ztmavne
    // a přes ni pomalu přejede kovový odlesk (.hn-reveal-sheen), nápis má kovový přechod. Jen transform a opacity; při „omezit
    // pohyb“ se rub a líc jen prolnou (src/input.css .hn-reveal). -----
    const HIGH = ['legendarni', 'extremni', 'neuveritelna', 'mega', 'luxus'];
    const RAYS = ['vzacna', 'epicka', 'legendarni', 'extremni', 'neuveritelna', 'mega'];
    const RAIN = { extremni: 'gold', neuveritelna: 'rainbow', mega: 'rainbow' };
    // note = věta místo šance (luxusní karta za milník alba nebo z balíčku karet, oddíl 24)
    const revealHtml = ({ name, roll, styles, chance, logo, intro = '', kindText = '', note = '', grown = '' }) => {
        const tier = roll.t;
        const high = HIGH.includes(tier);
        // Věta o šanci až od Neobvyklé: Základní karta z legendárního vejce má šanci 1 % a věta by z ní dělala vzácnou
        const rare = Cards.tierIndex(tier) >= Cards.tierIndex('neobvykla');
        const lux = tier === 'luxus';
        const top = tier === 'extremni' || tier === 'neuveritelna' || tier === 'mega' || lux;
        const mega = tier === 'mega';
        const rays = RAYS.includes(tier);
        const rain = RAIN[tier] || '';
        // Rub podle vzácnosti (Cards.backOf): napoví vzácnost už při příletu, od Legendární se jemně třpytí
        const back = Cards.backOf(tier);
        // intro = text okna Dospělost (karta za dospělost se odhalí přímo v něm)
        return `<div data-card-reveal="${esc(tier)}" data-kind="${esc(roll.k)}" data-phase="fly" class="flex flex-col items-center gap-2">
            ${intro ? `<p class="w-full text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(intro)}</p>` : ''}
            <p class="hn-ink-2 text-center text-[12px] font-bold leading-snug">${esc(kindText || KIND_TEXT[roll.k] || 'Nová karta')}: ${esc(name)}</p>
            <div class="hn-card-clip flex w-full justify-center">
            <button type="button" data-reveal-flip aria-label="Otočit kartu" class="hn-reveal hn-reveal-${esc(tier)}${rays ? ' hn-reveal-rare' : ''}${high ? ' hn-reveal-high' : ''}${top ? ' hn-reveal-top' : ''} relative aspect-[5/7] ${intro ? 'h-[min(30vh,15rem)] short:h-[min(26vh,13rem)]' : 'h-[min(44vh,22rem)] short:h-[min(40vh,20rem)]'}">
                ${rays ? '<span class="hn-reveal-rays" aria-hidden="true"></span>' : ''}
                <span class="hn-reveal-flash" aria-hidden="true"></span>
                <span class="hn-reveal-fly">
                    <span class="hn-reveal-glow" aria-hidden="true"></span>
                    <span class="hn-reveal-inner">
                        <span class="hn-reveal-back ${esc(back.cls)}" data-card-back="${esc(back.id)}"><img src="${esc(back.logo)}" alt="" data-keep class="hn-card-back-logo" draggable="false"></span>
                        <span class="hn-reveal-front" data-card-box></span>
                    </span>
                </span>
                <span class="hn-reveal-hint pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-black text-white" aria-hidden="true"><span class="hn-reveal-hint-tap">Klepni a otoč</span><span class="hn-reveal-hint-hold">Karta se chystá</span></span>
                <span class="hn-reveal-burst" aria-hidden="true">${'<i></i>'.repeat(high && !lux ? 16 : 10)}</span>
                ${high && !lux ? `<span class="hn-reveal-sparks" aria-hidden="true">${'<i></i>'.repeat(8)}</span>` : ''}
                ${rain ? `<span data-reveal-rain="${rain}" class="hn-reveal-rain hn-rain-${rain}" aria-hidden="true">${'<i></i>'.repeat(18)}</span>` : ''}
                ${mega ? '<span class="hn-reveal-dark" aria-hidden="true"></span><span class="hn-reveal-boom" aria-hidden="true"></span>' : ''}
                ${lux ? '<span class="hn-reveal-hush" aria-hidden="true"></span><span class="hn-reveal-sheen" aria-hidden="true"><i></i><i></i></span>' : ''}
            </button>
            </div>
            <div data-reveal-info class="hn-reveal-info flex w-full flex-col items-center gap-1 text-center">
                ${top ? `<p class="hn-reveal-title${mega ? ' hn-reveal-title-mega' : ''}${lux ? ' hn-reveal-title-luxus' : ''} text-[15px] font-black uppercase tracking-[.2em]">${esc(Cards.tierName(tier))}</p>` : ''}
                <p class="hn-ink flex flex-wrap items-center justify-center gap-1.5 text-[14px] font-black">${chip(tier)}<span>${esc(styleName(styles, roll.s))}</span></p>
                ${note || rare ? `<p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">${note ? esc(note) : `Šance na tuto vzácnost byla ${pct(chance)} %${odds(chance) ? ` (${odds(chance)})` : ''}.`}</p>` : ''}
                ${grown ? `<p data-reveal-vychova class="hn-ink text-[12.5px] font-black leading-snug">${esc(grown)}</p>` : ''}
            </div>
            <div class="grid w-full grid-cols-2 gap-2">
                ${roll.k === 'm'
                    ? `<button type="button" data-reveal-do="keep" class="${BTN_SOFT}">Nechat starou</button><button type="button" data-reveal-do="wear" class="${BTN}"><i data-lucide="check" class="h-4 w-4"></i>Vzít novou</button>`
                    : `<button type="button" data-reveal-do="album" class="${BTN_SOFT}"><i data-lucide="layers" class="h-4 w-4"></i>Do alba</button><button type="button" data-reveal-do="card" class="${BTN}"><i data-lucide="share-2" class="h-4 w-4"></i>Karta</button>`}
            </div>
        </div>`;
    };

    // ----- Šance (otevřeně, žádné skryté): jedna věta a tabulka pro vzácnost tvora -----
    // say = věta nad tabulkou (karta vejce a fáze mají vlastní)
    const ODDS_SAY = {
        '': 'Když tvor dospěje, dostane kartu. Čím vzácnější tvor, tím větší šance na vzácnou kartu.',
        e: 'Vzácné vejce dostane kartu, hned jak je v hnízdě. Čím vzácnější vejce, tím větší šance na vzácnou kartu.',
        f: 'V každém věku si můžeš uložit jednu kartu. Čím vzácnější tvor, tím větší šance na vzácnou kartu.'
    };
    const oddsHtml = (view, kind = '') => {
        const rows = Cards.TIERS.map((t, k) => `<li data-odds-tier="${t.id}" class="flex min-h-[1.75rem] items-center justify-between gap-2 border-b border-black/5 py-0.5 last:border-0 dark:border-white/10">${chip(t.id)}<span class="hn-ink text-right text-[13px] font-black tabular-nums">${pct(view.chances[k])} %${odds(view.chances[k]) ? `<span class="hn-ink-2 block text-[10.5px] font-bold leading-none">${odds(view.chances[k])}</span>` : ''}</span></li>`).join('');
        return `<div data-card-odds class="flex flex-col gap-2">
            <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(ODDS_SAY[kind ? kind.charAt(0) : ''] || ODDS_SAY[''])}</p>
            <ul class="hn-panel flex flex-col rounded-2xl px-3 py-1">${rows}</ul>
        </div>`;
    };

    // ----- Styly karty: které styly karta má, klepnutím se nasadí. ro = karta vzpomínky (okno Vzpomínky): jen ke čtení, nic se nenasadí -----
    const stylesHtml = (view, styles, ro = false) => `<div data-card-styles${ro ? ' data-styles-ro' : ''} class="flex flex-col gap-1.5">
        <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${ro ? 'Styly, které karta má. Karta vzpomínky se už nemění.' : 'Vyber, jak má karta vypadat.'}</p>
        ${view.owned.map(id => `<${ro ? 'div' : `button type="button" data-wear-style="${esc(id)}" aria-pressed="${id === view.card}"`} class="hn-panel flex min-h-[2.75rem] w-full items-center gap-2 rounded-2xl px-3 py-1 text-left">
            ${chip(Cards.tierOf(id))}<span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[13.5px] font-black">${esc(styleName(styles, id))}</span>${id === view.card ? `<i data-lucide="check" class="hn-accent h-4 w-4 shrink-0"${ro ? ' aria-label="Nasazený styl"' : ''}></i>` : ''}
        </${ro ? 'div' : 'button'}>`).join('')}
    </div>`;

    // ----- Leštění o stupeň: co leštění udělá, co je potřeba, úkol, tři styly na výběr (náhledy dokreslí nest-ui.js) a proč zatím nejde.
    // Stejné okno pro kartu tvora i pro kartu vejce či fáze (view.polish.egg = vejce ještě leží v hnízdě: úkol mluví o vejci) -----
    const polishHtml = (view, styles, feathers, pick, featherImg, dev = false) => {
        const p = view.polish;
        if (p.top || !p.to) return `<div data-card-polish class="flex flex-col gap-2"><p class="hn-ink text-[13px] font-bold leading-snug">${esc(p.reason)}</p></div>`;
        const tiles = p.options.map(id => `<button type="button" data-polish-pick="${esc(id)}" aria-pressed="${id === pick}" ${p.can || dev ? '' : 'disabled'} class="hn-panel hn-polish-tile flex min-w-0 flex-col items-center gap-1 rounded-xl p-1 text-center">
            <span data-polish-thumb="${esc(id)}" class="flex aspect-[5/7] w-full items-center justify-center overflow-hidden rounded-lg"><i data-lucide="loader" class="h-4 w-4 motion-safe:animate-spin"></i></span>
            <span class="hn-ink block w-full text-[10.5px] font-black leading-tight">${esc(styleName(styles, id))}</span>
        </button>`).join('');
        const q = p.quest;
        const questDone = q.have >= q.need;
        // Proč tlačítko zatím nejde: všechno, co chybí, jednou větou
        const missing = [
            p.wait ? `další leštění půjde za ${plural(p.wait, 'den', 'dny', 'dní')}` : '',
            questDone ? '' : 'úkol ještě není hotový',
            p.short ? `chybí ${plural(p.short, 'peříčko', 'peříčka', 'peříček')}` : ''
        ].filter(Boolean);
        const why = p.can ? '' : missing.length ? `Zatím nejde: ${missing.length > 1 ? `${missing.slice(0, -1).join(', ')} a ${missing[missing.length - 1]}` : missing[0]}.` : p.reason;
        return `<div data-card-polish class="flex flex-col gap-2">
            <p class="hn-ink flex flex-wrap items-center gap-1.5 text-[13px] font-black">${chip(p.from)}<i data-lucide="arrow-right" class="h-4 w-4"></i>${chip(p.to)}</p>
            <p class="hn-ink-2 text-[12px] font-semibold leading-snug">Karta dostane vzácnější styl. Vyber si jeden ze tří.</p>
            <p data-polish-need class="hn-ink-2 text-[12px] font-semibold leading-snug">Potřebuješ ${plural(p.cost, 'peříčko', 'peříčka', 'peříček')} (máš ${feathers}) a splněný úkol.</p>
            <p data-polish-quest class="hn-ink text-[12px] font-bold leading-snug">${questDone ? `Úkol je hotový (${q.have} z ${q.need}).` : `Úkol: ${q.need} různé dny odpověz správně v kvízu v době, kdy ${p.egg ? 'vejce leží v hnízdě' : 'je tvor v hnízdě nebo je tvůj parťák'} (hotovo ${q.have} z ${q.need}).`}</p>
            <div class="grid grid-cols-3 gap-1.5">${tiles}</div>
            ${why ? `<p data-polish-why class="hn-ink text-[12px] font-bold leading-snug">${esc(why)}</p>` : ''}
            <button type="button" data-polish-do ${p.can && pick ? '' : 'disabled'} class="${BTN} w-full">Vyleštit za ${featherImg}<span class="tabular-nums">${p.cost}</span></button>
            ${dev ? `<button type="button" data-polish-dev ${pick ? '' : 'disabled'} class="min-h-[2.75rem] w-full rounded-2xl border-2 border-dashed border-amber-400/80 px-3 text-[12.5px] font-black text-amber-800 disabled:opacity-50 dark:text-amber-300">Vývojář: vyleštit hned (bez peříček a úkolu)</button>` : ''}
        </div>`;
    };

    // ----- Animace leštění: stará karta se zaleskne, přetočí se na nový styl, záblesk v barvě nové vzácnosti a jiskry
    // (u Legendární i paprsky). Jen transform a opacity; při „omezit pohyb“ se karty jen prolnou (src/input.css .hn-polish-fx). -----
    const polishFxHtml = ({ to, style, styles }) => {
        const high = HIGH.includes(to);
        return `<div data-card-polishing="${esc(to)}" class="flex flex-col items-center gap-2">
            <div class="hn-card-clip flex w-full justify-center">
            <div data-polish-stage class="hn-reveal hn-reveal-${esc(to)} hn-polish-fx${high ? ' hn-reveal-high' : ''} relative aspect-[5/7] h-[min(48vh,24rem)] short:h-[min(42vh,21rem)]">
                ${high ? '<span class="hn-reveal-rays" aria-hidden="true"></span>' : ''}
                <span class="hn-reveal-flash" aria-hidden="true"></span>
                <span class="hn-reveal-inner">
                    <span class="hn-reveal-back hn-polish-old" data-card-old><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></span>
                    <span class="hn-reveal-front" data-card-box><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></span>
                </span>
                <span class="hn-polish-gloss" aria-hidden="true"><i></i></span>
                <span class="hn-reveal-sparks" aria-hidden="true">${'<i></i>'.repeat(8)}</span>
            </div>
            </div>
            <div class="hn-reveal-info flex w-full flex-col items-center gap-1 text-center">
                <p class="hn-ink flex flex-wrap items-center justify-center gap-1.5 text-[14px] font-black">${chip(to)}<span>${esc(styleName(styles, style))}</span></p>
                <p class="hn-ink-2 text-[12px] font-semibold leading-snug">Karta je vyleštěná.</p>
            </div>
            <button type="button" data-polish-done class="${BTN} w-full"><i data-lucide="check" class="h-4 w-4"></i>Hotovo</button>
        </div>`;
    };

    // ----- Album stylů karet jako skutečné sběratelské album (nest-binder.js): jen objevené styly od nejvzácnějších (bez „X z 30“),
    // v kapse karta tvora, u kterého hráč styl poprvé měl, v tom stylu; styl jen ze Sbírky karet (oddíl 32) ukáže kartu ze sbírky (sb),
    // styl bez tvora i bez karty ve sbírce (tvor už není ve stavu) ukáže rub karty -----
    const albumStyles = (album, styles) => {
        const ids = Object.keys(album).filter(id => styles[id]);
        return Cards.TIERS.slice().reverse().flatMap(t => ids.filter(id => Cards.tierOf(id) === t.id).sort((a, b) => Cards.styleNo(a) - Cards.styleNo(b)))
            .map(id => ({ style: id, tier: Cards.tierOf(id), id: album[id].id || '', ck: album[id].ck || '', sb: album[id].sb || '' }));
    };
    // lux = milník alba (Nest.luxAlbum): do 50 objevených stylů řádek s postupem, pak tlačítko pro tvora, který luxusní kartu dostane
    const albumHtml = (album, styles, lux = null) => {
        const list = albumStyles(album, styles);
        const best = list.length ? list[0].tier : '';
        const head = `<p data-card-album class="hn-ink-2 flex flex-wrap items-center gap-x-1 px-1 text-[11.5px] font-semibold leading-snug"><span>Objevené styly: <b data-card-album-count class="hn-ink tabular-nums">${list.length}</b></span>${best ? `<span>· Nejvzácnější:</span>${chip(best)}` : ''}</p>${luxLineHtml(lux)}`;
        return Binder.shellHtml({ kind: 'styly', count: list.length, head, empty: 'Zatím žádná karta. Tvor ji dostane, až dospěje.' });
    };
    // Řádek milníku pod počtem: postup („Objeveno 37 z 50: pak luxusní karta“, tenký kovový ukazatel), nebo tlačítko, když karta čeká
    const luxLineHtml = (lux) => {
        if (!lux || lux.used) return '';
        if (lux.ready) return `<button type="button" data-card-album-lux="ready" class="hn-lux-row flex min-h-[2.75rem] w-full items-center gap-2 rounded-2xl px-3 text-left text-[12.5px] font-black"><i data-lucide="gem" class="h-4 w-4 shrink-0"></i><span class="min-w-0 flex-1">Luxusní karta čeká: vyber tvora</span><i data-lucide="chevron-right" class="h-4 w-4 shrink-0"></i></button>`;
        const n = Math.min(lux.count, lux.need);
        return `<div data-card-album-lux="${n}" class="flex items-center gap-2 px-1"><span class="hn-lux-bar relative h-1.5 w-12 shrink-0 overflow-hidden rounded-full" aria-hidden="true"><span data-progress="${Math.floor(n / lux.need * 100)}" class="hn-lux-fill absolute inset-y-0 left-0 rounded-full"></span></span><span class="hn-ink-2 min-w-0 text-[11.5px] font-semibold leading-snug">Objeveno <b class="hn-ink tabular-nums">${n}</b> z ${lux.need}, pak dostaneš luxusní kartu</span></div>`;
    };
    // ----- Luxusní karta za milník alba (oddíl 24): oslava a výběr tvora. Tvorové po 6 na stránce (bez posouvání okna); klepnutí na
    // tvora ho vybere, tlačítko kartu dá. Styl karty se vylosuje (přednostně luxusní styl, který hráč ještě nemá). -----
    const LUX_PER = 6;
    const luxGiftHtml = ({ need, logo }) => `<div data-lux-gift class="flex flex-col items-center gap-2 text-center">
        <div class="hn-card-clip flex w-full justify-center"><span class="hn-lux-gift relative aspect-[5/7] h-[min(36vh,16rem)] short:h-[min(30vh,13rem)]"><span class="hn-reveal-back ${esc(Cards.backOf('luxus').cls)} hn-lux-gift-back"><img src="${esc(Cards.backOf('luxus').logo)}" alt="" data-keep class="hn-card-back-logo" draggable="false"></span><span class="hn-reveal-sheen hn-lux-gift-sheen" aria-hidden="true"><i></i><i></i></span></span></div>
        <p class="hn-reveal-title hn-reveal-title-luxus text-[15px] font-black uppercase tracking-[.2em]">Luxusní</p>
        <p class="hn-ink text-[14px] font-black leading-snug">Objeveno ${need} stylů karet!</p>
        <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Za odměnu dostáváš luxusní kartu. Vyber dospělého tvora, který ji dostane.</p>
        <div class="grid w-full grid-cols-2 gap-2">
            <button type="button" data-lux-later class="${BTN_SOFT}">Později</button>
            <button type="button" data-lux-choose class="${BTN}"><i data-lucide="gem" class="h-4 w-4"></i>Vybrat tvora</button>
        </div>
    </div>`;
    // list = [{ id, name, art (HTML obrázku) }], pick = vybrané id
    const luxPickHtml = ({ list, page = 0, pick = '' }) => {
        if (!list.length) return `<div data-lux-pick class="flex flex-col gap-2"><p class="hn-ink-2 text-[13px] font-semibold leading-snug">Luxusní kartu dostane dospělý tvor. Zatím žádného nemáš: karta počká v Albu stylů.</p><button type="button" data-lux-later class="${BTN} w-full">Dobře</button></div>`;
        const pages = Math.max(1, Math.ceil(list.length / LUX_PER));
        const at = Math.max(0, Math.min(pages - 1, page));
        const chosen = list.find(x => x.id === pick);
        return `<div data-lux-pick data-lux-page="${at}" class="flex flex-col gap-2">
            <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Komu dáš luxusní kartu? Karta se tvorovi hned nasadí.</p>
            <div class="grid grid-cols-3 gap-1.5">${list.slice(at * LUX_PER, at * LUX_PER + LUX_PER).map(x => `<button type="button" data-lux-who="${esc(x.id)}" aria-pressed="${x.id === pick}" class="hn-panel flex min-h-[2.75rem] min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-center${x.id === pick ? ' hn-lux-on' : ''}">${x.art}<span class="hn-ink block w-full wrap-anywhere text-[11px] font-black leading-tight">${esc(x.name)}</span></button>`).join('')}</div>
            ${pages > 1 ? `<div class="flex items-center justify-center gap-2">
                <button type="button" data-lux-page-to="${at - 1}" ${at ? '' : 'disabled'} aria-label="Předchozí tvorové" class="${BTN_SOFT} !w-11 !px-0"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                <span class="hn-ink-2 text-[12px] font-bold tabular-nums">${at + 1} / ${pages}</span>
                <button type="button" data-lux-page-to="${at + 1}" ${at < pages - 1 ? '' : 'disabled'} aria-label="Další tvorové" class="${BTN_SOFT} !w-11 !px-0"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
            </div>` : ''}
            <button type="button" data-lux-give ${chosen ? '' : 'disabled'} class="${BTN} w-full"><i data-lucide="gem" class="h-4 w-4 shrink-0"></i><span class="wrap-anywhere">${chosen ? `Dát kartu: ${esc(chosen.name)}` : 'Nejdřív vyber tvora'}</span></button>
        </div>`;
    };

    // ----- Animované vrstvy nad náhledem nejvzácnějších stylů (v PNG pro sdílení jsou nehybně nakreslené) -----
    // Mega vzácné styly 31–35: nebula (otáčející se galaxie, blikající hvězdy), mirror (přejíždějící odlesk), storm (občasný blesk),
    // falls (tekoucí voda, třpytivá duha), tree (třpytivé listí, pulzující drahokamy)
    // glint = obecné jiskry v rozích a pomalý lesk (nové Extrémně a Neuvěřitelně vzácné styly z nest-card-more.js),
    // lux = pomalý kovový odlesk přes celou kartu (Luxusní, nest-card-luxus.js)
    // Další Mega vzácné 115–126 (nest-card-mega-dalsi.js) mají každý svou vrstvu: záře, jiskry, stoupající a padající drobky
    const OBR_LIVE = ['steam', 'dust', 'stars', 'motes', 'leaves', 'snow', 'petals', 'bubbles', 'gold', 'embers', 'elements'];
    const LIVE = { aurora: 4, amber: 9, geode: 7, cosmic: 12, sun: 12, nebula: 12, mirror: 5, storm: 8, falls: 9, tree: 14, glint: 7, lux: 2,
        dragon: 14, isles: 13, sunken: 14, clock: 12, shroom: 14, library: 11, sakura: 14, alchemy: 13, temple: 13, candy: 14, portal: 13, fair: 15,
        // Malované karty 127–146 a 241–243 (25. 12. 2026): společná stavba po dvanácti drobcích, druh určuje tvar, barvu a směr pohybu
        ...Object.fromEntries(OBR_LIVE.map(k => [`obr-${k}`, 12])) };
    const liveHtml = (kind) => (LIVE[kind] ? `<span data-card-live="${kind}" class="hn-live hn-live-${kind}${kind.startsWith('obr-') ? ' hn-live-obr' : ''}" aria-hidden="true">${'<i></i>'.repeat(LIVE[kind])}</span>` : '');
    return { chip, revealHtml, oddsHtml, ODDS_SAY, stylesHtml, polishHtml, polishFxHtml, albumHtml, albumStyles, luxLineHtml, luxGiftHtml, luxPickHtml, LUX_PER, liveHtml, pct, odds, KIND_TEXT, HIGH, RAYS, RAIN, LIVE };
});
