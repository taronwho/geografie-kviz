// Hnízdo: Balíček karet (docs/SOVICKA.md oddíl 32). HTML bez stavu a bez DOMu: obal balíčku (obrázek přebarvený podle důvodu), roztržení,
// pět karet rubem nahoru vedle sebe (přejíždění do strany, další karta vpravo zešedlá), líc karty a výsledek volby. Líc je hotová
// sběratelská karta ze Sbírky karet (previewCards: stejná data jako nest.js sbCardData po otevření, kreslí ji nest-card.js v jejím
// stylu); do nakreslení zástupce s tvorem na barevném přechodu.
// Logiku má nest.js (packView, openPack), průběh okna nest-ui.js (openPack), odhalení karty nest-reveal.js (stejné fáze jako nová
// karta: rub čeká, klepnutí ho roztřese a otočí). Pohyb v src/input.css (.hn-pack*, .hn-reveal*), jen transform a opacity;
// při „omezit pohyb“ se balíček jen prolne a karty se jen prolnou (pravidla .hn-reveal).
(function (root, factory) {
    const api = factory(root);
    // create({ BTN, BTN_SOFT }): totéž API s tlačítky Hnízda; jediná kopie jejich tříd je v nest-ui.js (bez create tlačítka bez tříd)
    api.create = (ctx) => factory(root, ctx);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPack = api;
})(typeof self !== 'undefined' ? self : this, (root, ctx) => {
    'use strict';
    const Cards = typeof module === 'object' && module.exports ? require('./nest-cards.js') : root.MudrlantNestCards;
    // nest.js se načte dřív (index.html); v Node až při volání
    const NestApi = () => (typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest);
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    // Hlavní a měkké tlačítko Hnízda dodá nest-ui.js přes create(ctx)
    const { BTN = '', BTN_SOFT = '' } = ctx || {};
    // Vzácnost tvora → vzácnost rubu karty (Cards.backOf: barva rubu napoví vzácnost) a délka napětí při otočení (nest-reveal.js)
    const BACK_TIER = { bezne: 'obycejna', vzacne: 'vzacna', super: 'legendarni' };
    const TIER_NAME = { bezne: 'Běžný tvor', vzacne: 'Vzácný tvor', super: 'Super vzácný tvor', legend: 'Legendární tvor' };
    const tierName = (card) => TIER_NAME[card.legend ? 'legend' : card.tier] || TIER_NAME.bezne;
    const backTier = (tier) => BACK_TIER[tier] || 'obycejna';
    // Roztržení tahem (nest-ui.js openPack): klikatá čára trhliny ve výšce TEAR_LINE obalu (stejná jako clip-path v src/input.css),
    // tah začíná v horním pásu do TEAR_ZONE výšky, balíček se utrhne po TEAR_DONE šířky
    const TEAR_LINE = 0.1;
    const TEAR_ZONE = 0.3;
    const TEAR_DONE = 0.65;
    // Obal balíčku: obrázek fólie se sovou Mudrlantem (icons/hnizdo/balicek-obal.webp, od hráče, docs/OBRAZKY.md oddíl 65).
    // Barva podle toho, za co balíček je (třída hn-pack-tint-<důvod> v src/input.css): nad obrázkem vrstva .hn-pack-paint, týž
    // obrázek s CSS filtrem oříznutý maskou talára a pruhů (icons/hnizdo/balicek-obal-maska.webp), obličej a ruce sovy se nepřebarví.
    // Liga vínová (původní), mistrovství tématu smaragdové, série Kvízu dne ohnivá, série Dnešních otázek modrá, Zlatá truhla zlatá;
    // nižší ligové balíčky (Nest.packView look): za Platinu stříbrný, za Diamant tyrkysový; Čistý den (docs/sovicka/77-cisty-den.md):
    // blankytný (starší, za 7 dnů v řadě), pískový (občas, jen karty), bronzový, ametystový a duhový za 60, 120 a 360 dnů v řadě;
    // výhry v Karetním duelu (docs/sovicka/114-odmeny-za-duel.md): olivový za týden (jen karty) a korálový za čtvrtletí
    const PACK_ART = 'icons/hnizdo/balicek-obal.webp';
    const TINTS = ['liga', 'mistr', 'serie', 'dnes-serie', 'zlata', 'platina', 'diamant', 'cisty', 'cistyk', 'cisty60', 'cisty120', 'cisty360', 'duel', 'duelq'];
    const tint = (kind) => `hn-pack-tint-${TINTS.includes(kind) ? kind : 'liga'}`;
    const packArt = () => `<img src="${PACK_ART}" alt="" draggable="false" decoding="async"><span class="hn-pack-paint"></span>`;
    // Malý obal (ikonka na cedulce v Hnízdě, v oslavě, v okně Mistrovství a Ligových sezón): jen obrázek bez roztržení
    const packIcon = (kind = '', cls = 'h-8 w-6') => `<span class="hn-pack-icon ${tint(kind)} inline-block ${cls}" aria-hidden="true">${packArt()}</span>`;

    // ----- 1. Balíček: tah prstem přes vršek ho roztrhne (klepnutí, Enter a mezerník taky); průběh nest-ui.js (openPack) -----
    // Obrázek je v obalu dvakrát: horní pruh a tělo (CSS clip-path podél stejné klikaté čáry pod horním svárem). Pruh se při tahu
    // odchlipuje podle pozice prstu (proměnné --hn-rip, data-pack-rip), trhlina [data-pack-crack] roste za prstem, cáry fólie
    // [data-pack-bits] odletují. Po dotržení pruh odletí, balíček se zatřese a tělo sjede dolů.
    // Název podle barvy (view.title, Vínový balíček…) je nadpis okna; tady podtitul, odkud balíček je (view.from), a sub (měsíc, téma)
    const packHtml = (view, sub = '') => `<div data-pack="${esc(view.key)}" data-pack-phase="closed" class="flex flex-col items-center gap-2 short:gap-1.5">
        <p data-pack-from class="hn-ink text-center text-[13px] font-black leading-snug">${esc(view.from || view.title)}${sub ? `: ${esc(sub)}` : ''}</p>
        <div class="hn-card-clip flex w-full justify-center">
            <button type="button" data-pack-tear aria-label="Roztrhnout balíček" class="hn-pack ${tint(view.look || view.kind)} relative aspect-[40/63] h-[min(46vh,21rem)] short:h-[min(42vh,19rem)]">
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
        <p class="hn-ink-2 text-center text-[12.5px] font-semibold leading-snug">${view.egg === false ? 'Všech 5 karet přibude do Sbírky karet. Vejce z tohoto balíčku není.' : 'Všech 5 karet přibude do Sbírky karet. Jednoho tvora si vybereš jako vejce.'}</p>
    </div>`;

    // ----- 2. Karty: rub podle vzácnosti, líc = hotová karta ze Sbírky karet; přejíždění do strany, další karta zešedlá -----
    // Hotové karty balíčku: data karet ze Sbírky karet přesně tak, jak přibudou po otevření dnes (nest.js fillCollection na kopii stavu
    // s dnešním dnem otevření, pak sbCardData: stejný styl, forma, póza, sériové číslo i pořadí jako v albu). [data | null] po kartách.
    const previewCards = (state, key, today) => {
        const Nest = NestApi();
        const p = state && state.bal && state.bal[key];
        if (!Nest || !p || !Array.isArray(p.c)) return [];
        try {
            const sim = JSON.parse(JSON.stringify(state));
            if (!sim.bal[key].o) sim.bal[key] = { ...sim.bal[key], o: today, p: 0 };
            Nest.fillCollection(sim);
            return p.c.map((sp, k) => Nest.sbCardData(sim, `${key}#${k}`));
        } catch (error) { return p.c.map(() => null); }
    };
    // Styl karty v balíčku (card.style ze sbírky) je luxusní: kovový odlesk po otočení
    const isLux = (card) => Boolean(card.lux) || Boolean(card.style && Cards.tierOf(card.style) === 'luxus');
    // Nakreslená karta (obrázek z plátna) přes zástupce; data-card-style a sériové číslo pro kontrolu, že je stejná jako ve sbírce
    const faceCardHtml = (url, card) => `<img src="${esc(url)}" alt="" data-pack-face-card data-card-style="${esc(card.style || '')}" data-serial="${esc(card.serial || '')}" class="hn-pack-face-card" draggable="false" decoding="async">`;
    // Zástupce do nakreslení (a záloha bez kreslení): tvor na pozadí v barvě vzácnosti, jméno. Výjimečná luxusní karta (card.lux =
    // luxusní styl, oddíl 24): kovový rámeček a štítek Luxusní karta; tvor ji dostane v dospělosti
    const faceHtml = (card, art, url = '') => `<span class="hn-reveal-front hn-pack-face hn-pack-face-${esc(card.tier)}${card.lux ? ' hn-pack-face-lux' : ''}" data-card-box${card.lux ? ` data-pack-lux="${esc(card.lux)}"` : ''}${url ? ' data-ready' : ''}>
        <span class="hn-pack-face-tier">${esc(tierName(card))}</span>
        ${card.lux ? '<span class="hn-pack-face-luxus">Luxusní karta</span>' : ''}
        <span class="hn-pack-face-art"><img src="${esc(art)}" alt="" draggable="false"></span>
        <span class="hn-pack-face-name">${esc(card.name)}</span>
        ${url ? faceCardHtml(url, card) : ''}
    </span>`;
    // Štítky pod kartami (aktivní karta): vzácnost stylu karty (až po otočení) a vzácnost tvora (rub ji napoví i před otočením)
    const tagsHtml = (card, flipped) => {
        const t = flipped && card.style ? Cards.tierOf(card.style) : '';
        const sp = tierName(card);
        return `${t ? `<span data-pack-tag-style="${esc(t)}" class="hn-tier hn-tier-${esc(t)} inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-black leading-none">${esc(Cards.tierName(t))} karta</span>` : ''}<span data-pack-tag-sp="${esc(card.tier)}" class="hn-pack-tag hn-pack-tag-${esc(card.tier)} inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-black leading-none">${esc(sp)}</span>`;
    };
    const cardHtml = (card, i, art, logo, url = '') => {
        const back = Cards.backOf(backTier(card.tier));
        const tier = backTier(card.tier);
        const rare = card.tier !== 'bezne';
        const high = card.tier === 'super';
        const lux = isLux(card);
        return `<div data-pack-slot="${i}" data-pack-tier="${esc(card.tier)}" class="hn-pack-slot"${i === 0 ? ' data-active' : ''}>
            <button type="button" data-reveal-flip aria-label="Karta ${i + 1} z 5: otočit" class="hn-reveal hn-reveal-${tier}${rare ? ' hn-reveal-rare' : ''}${high ? ' hn-reveal-high' : ''}${lux ? ' hn-pack-lux' : ''} relative aspect-[5/7] h-full">
                ${rare ? '<span class="hn-reveal-rays" aria-hidden="true"></span>' : ''}
                <span class="hn-reveal-flash" aria-hidden="true"></span>
                <span class="hn-reveal-fly">
                    <span class="hn-reveal-glow" aria-hidden="true"></span>
                    <span class="hn-reveal-inner">
                        <span class="hn-reveal-back ${esc(back.cls)}" data-card-back="${esc(back.id)}"><img src="${esc(back.logo)}" alt="" data-keep class="hn-card-back-logo" draggable="false"></span>
                        ${faceHtml(card, art, url)}
                    </span>
                </span>
                <span class="hn-reveal-hint pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-black text-white" aria-hidden="true">Klepni a otoč</span>
                <span class="hn-reveal-burst" aria-hidden="true">${'<i></i>'.repeat(high ? 16 : 10)}</span>
                ${high ? `<span class="hn-reveal-sparks" aria-hidden="true">${'<i></i>'.repeat(8)}</span>` : ''}
                ${lux ? '<span class="hn-reveal-sheen" aria-hidden="true"><i></i><i></i></span>' : ''}
            </button>
        </div>`;
    };
    // arts[i] = obrázek dospělého tvora na zástupci líce karty i (nest-ui.js Nest.owlArt), urls[i] = nakreslená karta (je-li hotová).
    // Nahoře stále pravidlo (data-pack-rule, přání 7. 12. 2026): vejce jen jedno ze všech karet. Úvodní věta (nejvýš 2 řádky na 360 px):
    // karty jsou všechny hráče, vybírá se jen vejce. Výšku řady dorovná nest-ui.js (--hn-pack-h). Balíček bez vejce (view.egg false,
    // Pískový za Čistý den): pravidlo „Jen karty do Sbírky“, tlačítko až po otočení všech karet.
    const SAY_START = 'Všech 5 karet přibude do Sbírky karet.';
    const RULE_EGG = '<i data-lucide="egg" class="h-3.5 w-3.5 shrink-0"></i>Z balíčku si vybereš jen jedno vejce';
    const RULE_CARDS = '<i data-lucide="book-open" class="h-3.5 w-3.5 shrink-0"></i>Jen karty do Sbírky, vejce z nich není';
    const cardsHtml = (view, arts, logo = 'icons/logo.webp', urls = []) => `<div data-pack-cards="${esc(view.key)}" class="flex flex-col items-center gap-2 short:gap-1.5">
        <div class="flex flex-col items-center gap-0.5">
            <p data-pack-rule class="flex items-center justify-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-center text-[12.5px] font-black leading-tight text-amber-800 dark:text-amber-200">${view.egg === false ? RULE_CARDS : RULE_EGG}</p>
            <p data-pack-say class="hn-ink-2 hn-pack-say text-center text-[12.5px] font-semibold leading-snug">${SAY_START}</p>
        </div>
        <div data-pack-row class="hn-pack-row" tabindex="0" aria-label="Karty z balíčku">
            ${view.cards.map((card, i) => cardHtml(card, i, arts[i] || '', logo, urls[i] || '')).join('')}
        </div>
        <div data-pack-tags class="hn-pack-tags flex w-full items-center justify-center gap-1.5" aria-live="polite">${view.cards.length ? tagsHtml(view.cards[0], false) : ''}</div>
        <div class="flex items-center gap-2">
            <button type="button" data-pack-step="-1" aria-label="Předchozí karta" class="${BTN_SOFT} !min-h-[2.75rem] !w-11 !px-0"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
            <span data-pack-dots class="flex items-center gap-1.5" aria-hidden="true">${view.cards.map((card, i) => `<span data-pack-dot="${i}" class="hn-pack-dot${i === 0 ? ' hn-pack-dot-on' : ''}"></span>`).join('')}</span>
            <button type="button" data-pack-step="1" aria-label="Další karta" class="${BTN_SOFT} !min-h-[2.75rem] !w-11 !px-0"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
        </div>
        <div data-pack-choose class="flex w-full flex-col items-stretch gap-1.5">
            <button type="button" data-pack-pick disabled class="${BTN} w-full">Nejdřív kartu otoč</button>
        </div>
    </div>`;
    // Věta nad kartami podle stavu (nest-ui.js paintChoose); egg false = balíček bez vejce
    const sayText = ({ card, flipped, all, confirm, egg = true }) => (!egg ? (all ? 'Všechny karty jsou otočené. Klepnutím kartu zvětšíš.'
        : flipped ? 'Klepnutím kartu zvětšíš. Přejeď prstem na další kartu.' : SAY_START)
        : confirm ? 'Ještě nejsou otočené všechny karty. Opravdu chceš vejce tohoto tvora?'
        : flipped && card.lux ? 'Luxusní karta! Když si tohoto tvora vybereš, dostane ji v dospělosti.'
            : all ? 'Všechny karty jsou otočené. Klepnutím kartu zvětšíš, vejce vyber dole.'
                : flipped ? 'Klepnutím kartu zvětšíš. Přejeď prstem na další kartu.' : SAY_START);
    // Tlačítko pod kartami: podle aktivní karty (otočená = jde vybrat). Když ještě nejsou otočené všechny, volba se potvrdí.
    // Balíček bez vejce: uložení karet, až jsou otočené všechny
    const chooseHtml = ({ card, flipped, all, confirm, egg = true }) => {
        if (!egg) return all ? `<button type="button" data-pack-pick data-sure="1" class="${BTN} w-full"><i data-lucide="book-open" class="h-4 w-4 shrink-0"></i>Uložit karty do Sbírky</button>`
            : `<button type="button" data-pack-pick disabled class="${BTN} w-full">Nejdřív otoč všechny karty</button>`;
        if (!flipped) return `<button type="button" data-pack-pick disabled class="${BTN} w-full">Nejdřív kartu otoč</button>`;
        if (confirm) {
            // Otázku ukáže věta nad kartami (sayText), tady jen tlačítka: okno se nezvětší
            return `<div data-pack-confirm class="grid w-full grid-cols-2 gap-2">
                <button type="button" data-pack-cancel class="${BTN_SOFT}">Ještě ne</button>
                <button type="button" data-pack-pick data-sure="1" class="${BTN}"><i data-lucide="check" class="h-4 w-4"></i>Ano, toto vejce</button>
            </div>`;
        }
        return `<button type="button" data-pack-pick ${all ? 'data-sure="1"' : ''} class="${BTN} w-full"><i data-lucide="egg" class="h-4 w-4 shrink-0"></i><span class="wrap-anywhere">Vejce tohoto tvora: ${esc(card.short)}</span></button>`;
    };

    // ----- 3. Výsledek: vejce vybraného tvora a kam šlo -----
    // place: 'nest' (hnízdo v dubu), další hnízdo (where = „u potoka“ apod.), nebo 'sklad'
    // cards = kolik karet balíček dal do Sbírky karet v Albu (oddíl 32, všech 5); tlačítko data-pack-album otevře album na té záložce.
    // Balíček bez vejce (noEgg): jen karty do Sbírky, bez vejce a místa
    const doneHtml = ({ card, place, where = '', at = '', egg = '', more = 0, lux = '', cards = 0, noEgg = false, look = 'cistyk' }) => {
        if (noEgg) return `<div data-pack-done="sbirka" class="flex flex-col items-center gap-2 text-center">
            ${packIcon(look, 'h-24 w-[4.3rem] shrink-0 drop-shadow-lg')}
            <p class="hn-ink text-[15px] font-black leading-snug">Karty jsou ve Sbírce</p>
            <p data-pack-done-cards class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Všech ${cards || 5} karet z balíčku přibylo do Sbírky karet v Albu.</p>
            <button type="button" data-pack-album class="${BTN_SOFT} w-full"><i data-lucide="book-open" class="h-4 w-4"></i>Sbírka karet</button>
            <div class="grid w-full ${more ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                ${more ? `<button type="button" data-pack-next class="${BTN_SOFT}">${packIcon('', 'h-6 w-[1.1rem] -my-1')}Další balíček</button>` : ''}
                <button type="button" data-pack-close class="${BTN}"><i data-lucide="check" class="h-4 w-4"></i>Hotovo</button>
            </div>
        </div>`;
        const text = place === 'sklad'
            ? 'Vejce čeká ve skladu v Hnízdě. Nevychladne a neroste, dokud mu neuvolníš místo v hnízdě.'
            : `Vejce už leží ${at || `v hnízdě${where ? ` ${where}` : ''}`}. Mudrlant k němu přidal 2 dečky na zahřátí.`;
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
    return { packIcon, packHtml, cardHtml, cardsHtml, chooseHtml, doneHtml, faceHtml, faceCardHtml, tagsHtml, sayText, previewCards, isLux, SAY_START, BACK_TIER, TIER_NAME, backTier, PACK_ART, TINTS, TEAR_LINE, TEAR_ZONE, TEAR_DONE };
});
