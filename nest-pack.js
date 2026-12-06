// Hnízdo: Balíček karet (docs/SOVICKA.md oddíl 32). HTML bez stavu a bez DOMu: obal balíčku (SVG, žádné obrázky), roztržení,
// pět karet rubem nahoru vedle sebe (přejíždění do strany, další karta vpravo zešedlá), líc karty s tvorem a výsledek volby.
// Logiku má nest.js (packView, openPack), průběh okna nest-ui.js (openPack), odhalení karty nest-reveal.js (stejné fáze jako nová
// karta: rub čeká, klepnutí ho roztřese a otočí). Pohyb v src/input.css (.hn-pack*, .hn-reveal*), jen transform a opacity;
// při „omezit pohyb“ se balíček jen prolne a karty se jen prolnou (pravidla .hn-reveal).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPack = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Cards = typeof module === 'object' && module.exports ? require('./nest-cards.js') : root.MudrlantNestCards;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const BTN = 'btn-3d flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl bg-brand-700 px-3 text-sm font-black text-white disabled:opacity-50';
    const BTN_SOFT = 'btn-3d-light hn-soft flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold disabled:opacity-50';
    // Vzácnost tvora → vzácnost rubu karty (Cards.backOf: barva rubu napoví vzácnost) a délka napětí při otočení (nest-reveal.js)
    const BACK_TIER = { bezne: 'obycejna', vzacne: 'vzacna', super: 'legendarni' };
    const TIER_NAME = { bezne: 'Běžný tvor', vzacne: 'Vzácný tvor', super: 'Super vzácný tvor' };
    const backTier = (tier) => BACK_TIER[tier] || 'obycejna';
    // Barvy obalu podle toho, za co balíček je: [světlá, střední, tmavá]
    const PALETTE = {
        liga: ['#8fb8ff', '#3d5bd6', '#1c2a78'],
        mistr: ['#9ee6a6', '#2f9a5a', '#145236'],
        serie: ['#ffc58a', '#e0662c', '#7a2a12'],
        'dnes-serie': ['#9fe3f0', '#2a93b8', '#124a66'],
        zlata: ['#ffe9a3', '#e0a91f', '#7a5208']
    };
    let svgNo = 0;
    // Obal balíčku: fólie s přechodem, zvlněné zalepené okraje nahoře a dole, lesk, tři vějířem rozložené karty a nápis.
    // Celé SVG je v balíčku dvakrát: horní pruh a tělo (CSS clip-path podél stejné klikaté čáry), při roztržení se pruh utrhne.
    const packSvg = (kind = '') => {
        const [a, b, c] = PALETTE[kind] || PALETTE.liga;
        const id = `hnpk${++svgNo}`;
        const ridges = (y) => Array.from({ length: 17 }, (_, i) => `<rect x="${3 + i * 5.6}" y="${y}" width="2.4" height="9" rx="1" fill="#ffffff" opacity=".22"/>`).join('');
        return `<svg viewBox="0 0 100 140" class="h-full w-full" aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
                <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
            </defs>
            <rect x="1" y="1" width="98" height="138" rx="7" fill="url(#${id}f)"/>
            <rect x="1" y="1" width="98" height="12" rx="6" fill="${c}" opacity=".35"/>${ridges(2.5)}
            <rect x="1" y="127" width="98" height="12" rx="6" fill="${c}" opacity=".35"/>${ridges(128.5)}
            <path d="M1 20 l4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2 4 -2 4 2" fill="none" stroke="#ffffff" stroke-width=".8" stroke-dasharray="2 1.5" opacity=".7"/>
            <polygon points="-10,30 30,-6 52,-6 12,30" fill="url(#${id}s)" opacity=".5" transform="translate(30 40)"/>
            <g transform="translate(50 70)">
                <rect x="-15" y="-21" width="30" height="42" rx="3" fill="${c}" stroke="#fff" stroke-width="1.6" transform="rotate(-16) translate(-9 2)"/>
                <rect x="-15" y="-21" width="30" height="42" rx="3" fill="${c}" stroke="#fff" stroke-width="1.6" transform="rotate(16) translate(9 2)"/>
                <rect x="-15" y="-23" width="30" height="42" rx="3" fill="${b}" stroke="#fff" stroke-width="1.8"/>
                <path d="M0 -12 L3.2 -4.4 L11.4 -3.8 L5.2 1.6 L7.1 9.6 L0 5.3 L-7.1 9.6 L-5.2 1.6 L-11.4 -3.8 L-3.2 -4.4 Z" fill="#fff6c8"/>
            </g>
            <text x="50" y="112" text-anchor="middle" font-size="9.5" font-weight="900" letter-spacing="1.2" fill="#ffffff">BALÍČEK</text>
            <text x="50" y="121.5" text-anchor="middle" font-size="7" font-weight="800" letter-spacing="1" fill="#ffffff" opacity=".9">5 KARET</text>
        </svg>`;
    };
    // Malý obal (ikonka na cedulce v Hnízdě, v oslavě a v okně Mistrovství): jen tělo bez roztržení
    const packIcon = (kind = '', cls = 'h-8 w-6') => `<span class="hn-pack-icon inline-block ${cls}" aria-hidden="true">${packSvg(kind)}</span>`;

    // ----- 1. Balíček: klepnutí ho roztrhne (pruh nahoře odletí, tělo sjede dolů, karty vyletí) -----
    const packHtml = (view, sub = '') => `<div data-pack="${esc(view.key)}" data-pack-phase="closed" class="flex flex-col items-center gap-2 short:gap-1.5">
        <p class="hn-ink text-center text-[13px] font-black leading-snug">${esc(view.title)}${sub ? `: ${esc(sub)}` : ''}</p>
        <div class="hn-card-clip flex w-full justify-center">
            <button type="button" data-pack-tear aria-label="Roztrhnout balíček" class="hn-pack relative aspect-[5/7] h-[min(46vh,21rem)] short:h-[min(42vh,19rem)]">
                <span class="hn-pack-glow" aria-hidden="true"></span>
                <span class="hn-pack-part hn-pack-body">${packSvg(view.kind)}</span>
                <span class="hn-pack-part hn-pack-top">${packSvg(view.kind)}</span>
                <span class="hn-pack-hint pointer-events-none absolute top-[17%] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-black text-white" aria-hidden="true">Klepni a roztrhni</span>
            </button>
        </div>
        <p class="hn-ink-2 text-center text-[12.5px] font-semibold leading-snug">V balíčku je 5 karet tvorů. Otoč je a jednoho tvora si vyber: dostaneš jeho vejce.</p>
    </div>`;

    // ----- 2. Karty: rub podle vzácnosti, líc s tvorem; přejíždění do strany, další karta zešedlá -----
    // Výjimečná luxusní karta (card.lux = luxusní styl, oddíl 24): kovový rámeček a štítek Luxusní karta; tvor ji dostane v dospělosti
    const faceHtml = (card, art) => `<span class="hn-reveal-front hn-pack-face hn-pack-face-${esc(card.tier)}${card.lux ? ' hn-pack-face-lux' : ''}" data-card-box${card.lux ? ` data-pack-lux="${esc(card.lux)}"` : ''}>
        <span class="hn-pack-face-tier">${esc(card.legend ? 'Legendární tvor' : TIER_NAME[card.tier] || TIER_NAME.bezne)}</span>
        ${card.lux ? '<span class="hn-pack-face-luxus">Luxusní karta</span>' : ''}
        <span class="hn-pack-face-art"><img src="${esc(art)}" alt="" draggable="false"></span>
        <span class="hn-pack-face-name">${esc(card.name)}</span>
    </span>`;
    const cardHtml = (card, i, art, logo) => {
        const back = Cards.backOf(backTier(card.tier));
        const tier = backTier(card.tier);
        const rare = card.tier !== 'bezne';
        const high = card.tier === 'super';
        return `<div data-pack-slot="${i}" data-pack-tier="${esc(card.tier)}" class="hn-pack-slot"${i === 0 ? ' data-active' : ''}>
            <button type="button" data-reveal-flip aria-label="Karta ${i + 1} z 5: otočit" class="hn-reveal hn-reveal-${tier}${rare ? ' hn-reveal-rare' : ''}${high ? ' hn-reveal-high' : ''}${card.lux ? ' hn-pack-lux' : ''} relative aspect-[5/7] h-full">
                ${rare ? '<span class="hn-reveal-rays" aria-hidden="true"></span>' : ''}
                <span class="hn-reveal-flash" aria-hidden="true"></span>
                <span class="hn-reveal-fly">
                    <span class="hn-reveal-glow" aria-hidden="true"></span>
                    <span class="hn-reveal-inner">
                        <span class="hn-reveal-back ${esc(back.cls)}" data-card-back="${esc(back.id)}"><img src="${esc(logo)}" alt="" class="hn-card-back-logo" draggable="false"></span>
                        ${faceHtml(card, art)}
                    </span>
                </span>
                <span class="hn-reveal-hint pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-black text-white" aria-hidden="true">Klepni a otoč</span>
                <span class="hn-reveal-burst" aria-hidden="true">${'<i></i>'.repeat(high ? 16 : 10)}</span>
                ${high ? `<span class="hn-reveal-sparks" aria-hidden="true">${'<i></i>'.repeat(8)}</span>` : ''}
                ${card.lux ? '<span class="hn-reveal-sheen" aria-hidden="true"><i></i><i></i></span>' : ''}
            </button>
        </div>`;
    };
    // arts[i] = obrázek dospělého tvora na líci karty i (nest-ui.js Nest.owlArt)
    const cardsHtml = (view, arts, logo = 'icons/logo.webp') => `<div data-pack-cards="${esc(view.key)}" class="flex flex-col items-center gap-2 short:gap-1.5">
        <p data-pack-say class="hn-ink-2 text-center text-[12.5px] font-semibold leading-snug">Klepni na kartu a otoč ji. Přejeď prstem na další kartu.</p>
        <div data-pack-row class="hn-pack-row h-[min(42vh,19rem)] short:h-[min(38vh,17rem)]" tabindex="0" aria-label="Karty z balíčku">
            ${view.cards.map((card, i) => cardHtml(card, i, arts[i] || '', logo)).join('')}
        </div>
        <div class="flex items-center gap-2">
            <button type="button" data-pack-step="-1" aria-label="Předchozí karta" class="${BTN_SOFT} !min-h-[2.75rem] !w-11 !px-0"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
            <span data-pack-dots class="flex items-center gap-1.5" aria-hidden="true">${view.cards.map((card, i) => `<span data-pack-dot="${i}" class="hn-pack-dot${i === 0 ? ' hn-pack-dot-on' : ''}"></span>`).join('')}</span>
            <button type="button" data-pack-step="1" aria-label="Další karta" class="${BTN_SOFT} !min-h-[2.75rem] !w-11 !px-0"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
        </div>
        <div data-pack-choose class="flex w-full flex-col items-stretch gap-1.5">
            <button type="button" data-pack-pick disabled class="${BTN} w-full">Nejdřív kartu otoč</button>
        </div>
    </div>`;
    // Tlačítko pod kartami: podle aktivní karty (otočená = jde vybrat). Když ještě nejsou otočené všechny, volba se potvrdí.
    const chooseHtml = ({ card, flipped, all, confirm }) => {
        if (!flipped) return `<button type="button" data-pack-pick disabled class="${BTN} w-full">Nejdřív kartu otoč</button>`;
        if (confirm) {
            return `<p data-pack-confirm class="hn-ink text-center text-[12.5px] font-bold leading-snug">Ještě nejsou otočené všechny karty. Opravdu chceš tohoto tvora?</p>
            <div class="grid grid-cols-2 gap-2">
                <button type="button" data-pack-cancel class="${BTN_SOFT}">Ještě ne</button>
                <button type="button" data-pack-pick data-sure="1" class="${BTN}"><i data-lucide="check" class="h-4 w-4"></i>Ano, vybrat</button>
            </div>`;
        }
        return `<button type="button" data-pack-pick ${all ? 'data-sure="1"' : ''} class="${BTN} w-full"><i data-lucide="check" class="h-4 w-4 shrink-0"></i><span class="wrap-anywhere">Vybrat: ${esc(card.short)}</span></button>`;
    };

    // ----- 3. Výsledek: vejce vybraného tvora a kam šlo -----
    // place: 'nest' (hnízdo v dubu), další hnízdo (where = „u potoka“ apod.), nebo 'sklad'
    // cards = kolik karet balíček dal do Sbírky karet v Albu (oddíl 32, všech 5); tlačítko data-pack-album otevře album na té záložce
    const doneHtml = ({ card, place, where = '', egg = '', more = 0, lux = '', cards = 0 }) => {
        const text = place === 'sklad'
            ? 'Vejce čeká ve skladu v Hnízdě. Nevychladne a neroste, dokud mu neuvolníš místo v hnízdě.'
            : `Vejce už leží v hnízdě${where ? ` ${where}` : ''}. Mudrlant k němu přidal 2 dečky na zahřátí.`;
        return `<div data-pack-done="${esc(place)}" class="flex flex-col items-center gap-2 text-center">
            ${egg}
            <p class="hn-ink text-[15px] font-black leading-snug">Vybraný tvor: ${esc(card.name)}</p>
            <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(text)}</p>
            ${lux ? '<p data-pack-done-lux class="hn-ink text-[12.5px] font-black leading-snug">V dospělosti dostane luxusní kartu.</p>' : ''}
            ${cards ? `<p data-pack-done-cards class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Všech ${cards} karet z balíčku přibylo do Sbírky karet v Albu.</p>
            <button type="button" data-pack-album class="${BTN_SOFT} w-full"><i data-lucide="book-open" class="h-4 w-4"></i>Sbírka karet</button>` : ''}
            <div class="grid w-full ${more ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                ${more ? `<button type="button" data-pack-next class="${BTN_SOFT}">${packIcon('', 'h-6 w-[1.1rem] -my-1')}Další balíček</button>` : ''}
                <button type="button" data-pack-close class="${BTN}"><i data-lucide="check" class="h-4 w-4"></i>Hotovo</button>
            </div>
        </div>`;
    };
    return { packSvg, packIcon, packHtml, cardHtml, cardsHtml, chooseHtml, doneHtml, faceHtml, BACK_TIER, TIER_NAME, backTier, PALETTE };
});
