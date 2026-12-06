// Hnízdo: Balíček karet (docs/SOVICKA.md oddíl 32). HTML bez stavu a bez DOMu: obal balíčku (obrázek přebarvený podle důvodu), roztržení,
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
    // Roztržení tahem (nest-ui.js openPack): klikatá čára trhliny ve výšce TEAR_LINE obalu (stejná jako clip-path v src/input.css),
    // tah začíná v horním pásu do TEAR_ZONE výšky, balíček se utrhne po TEAR_DONE šířky
    const TEAR_LINE = 0.1;
    const TEAR_ZONE = 0.3;
    const TEAR_DONE = 0.65;
    // Obal balíčku: obrázek fólie se sovou Mudrlantem (icons/hnizdo/balicek-obal.webp, od hráče, docs/OBRAZKY.md oddíl 65).
    // Barva podle toho, za co balíček je: celý obrázek se přebarví CSS filtrem (třída hn-pack-tint-<důvod> v src/input.css):
    // liga vínová (původní), mistrovství tématu smaragdové, série Kvízu dne ohnivá, série Dnešních otázek modrá, Zlatá truhla zlatá
    const PACK_ART = 'icons/hnizdo/balicek-obal.webp';
    const TINTS = ['liga', 'mistr', 'serie', 'dnes-serie', 'zlata'];
    const tint = (kind) => `hn-pack-tint-${TINTS.includes(kind) ? kind : 'liga'}`;
    const packArt = () => `<img src="${PACK_ART}" alt="" draggable="false" decoding="async">`;
    // Malý obal (ikonka na cedulce v Hnízdě, v oslavě, v okně Mistrovství a Ligových sezón): jen obrázek bez roztržení
    const packIcon = (kind = '', cls = 'h-8 w-6') => `<span class="hn-pack-icon ${tint(kind)} inline-block ${cls}" aria-hidden="true">${packArt()}</span>`;

    // ----- 1. Balíček: tah prstem přes vršek ho roztrhne (klepnutí, Enter a mezerník taky); průběh nest-ui.js (openPack) -----
    // Obrázek je v obalu dvakrát: horní pruh a tělo (CSS clip-path podél stejné klikaté čáry pod horním svárem). Pruh se při tahu
    // odchlipuje podle pozice prstu (proměnné --hn-rip, data-pack-rip), trhlina [data-pack-crack] roste za prstem, cáry fólie
    // [data-pack-bits] odletují. Po dotržení pruh odletí, balíček se zatřese a tělo sjede dolů.
    const packHtml = (view, sub = '') => `<div data-pack="${esc(view.key)}" data-pack-phase="closed" class="flex flex-col items-center gap-2 short:gap-1.5">
        <p class="hn-ink text-center text-[13px] font-black leading-snug">${esc(view.title)}${sub ? `: ${esc(sub)}` : ''}</p>
        <div class="hn-card-clip flex w-full justify-center">
            <button type="button" data-pack-tear aria-label="Roztrhnout balíček" class="hn-pack ${tint(view.kind)} relative aspect-[40/63] h-[min(46vh,21rem)] short:h-[min(42vh,19rem)]">
                <span class="hn-pack-glow" aria-hidden="true"></span>
                <span class="hn-pack-sway" aria-hidden="true">
                    <span class="hn-pack-part hn-pack-body">${packArt()}</span>
                    <span class="hn-pack-part hn-pack-top">${packArt()}</span>
                    <span class="hn-pack-crack" data-pack-crack></span>
                    <span class="hn-pack-guide"><i></i></span>
                </span>
                <span class="hn-pack-bits" data-pack-bits aria-hidden="true"></span>
                <span data-pack-hint class="hn-pack-hint pointer-events-none absolute top-[17%] left-1/2 z-10 w-max max-w-[11rem] -translate-x-1/2 rounded-2xl bg-black/65 px-2.5 py-1 text-center text-[11px] font-black leading-tight text-white" aria-hidden="true">Táhni prstem přes vršek balíčku</span>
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
                        <span class="hn-reveal-back ${esc(back.cls)}" data-card-back="${esc(back.id)}"><img src="${esc(back.logo)}" alt="" data-keep class="hn-card-back-logo" draggable="false"></span>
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
    return { packIcon, packHtml, cardHtml, cardsHtml, chooseHtml, doneHtml, faceHtml, BACK_TIER, TIER_NAME, backTier, PACK_ART, TINTS, TEAR_LINE, TEAR_ZONE, TEAR_DONE };
});
