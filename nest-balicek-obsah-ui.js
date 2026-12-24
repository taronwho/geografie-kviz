// Hnízdo: obsah balíčku od Mudrlanta na Burze (přání hráče 9. 12. 2026: „Když balíček není překvapení, musí být vidět, co přesně je
// vevnitř.“, docs/sovicka/34b-mudrlant.md), část ovladače nest-ui.js. Čisté funkce vracejí HTML bez stavu:
// - entries: seznam toho, co v balíčku je (peříčka; předměty s ikonou, názvem, skupinou a počtem; vejce s tvarem, barvou a vzácností,
//   druh tvora se neprozradí; karty s tvorem, stylem, vzácností a barvou; balíčky karet podle barvy obalu s počtem kusů),
// - stripHtml: řádek ikon s počty (tlačítko data-box-peek="<id>"), v kartě nabídky, v Koupit?, Přihodit, Moje, Historii a v Přehledu správce,
// - listHtml: úplný seznam po skupinách v okně Obsah balíčku (posouvá se uvnitř okna, data-burza-scroll).
// Balíček překvapení obsah nemá (server ho neposílá), proto ani řádek, ani okno. Obsluhu klepnutí mají nest-burza-ui.js a
// nest-mudrlant-ui.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBalicekObsahUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const node = typeof module === 'object' && module.exports;
    // Sousední moduly (v prohlížeči načtené dřív, v Node až při volání): skupiny předmětů a obal balíčku karet
    const BalicekUi = () => (node ? require('./nest-balicek-ui.js') : root.MudrlantNestBalicekUi);
    const PomuckyUi = () => (node ? require('./nest-pomucky-ui.js') : root.MudrlantNestPomuckyUi);
    const BalickyUi = () => (node ? require('./nest-balicky-ui.js') : root.MudrlantNestBalickyUi);
    const ART = 'icons/hnizdo/darek-od-sovy.webp';
    // Kolik ikon se vejde do řádku v kartě nabídky; zbytek jako +N (úplný seznam je v okně)
    const STRIP_MAX = 9;
    const SECTIONS = [['f', 'Peříčka a věci'], ['egg', 'Vejce'], ['being', 'Tvorové'], ['card', 'Karty'], ['pack', 'Balíčky karet'], ['tool', 'Pomůcky a ochrana série']];
    const RARITY = { bezne: 'Běžné', vzacne: 'Vzácné', super: 'Super vzácné', season: 'Sváteční', legend: 'Legendární' };
    const SHAPE_WORD = { ovalne: 'oválné', kulate: 'kulaté', velke: 'velké', protahle: 'protáhlé', hladke: 'hladké', kropenate: 'kropenaté', pruhovane: 'pruhované', mramorovane: 'mramorované' };
    const shapeText = (s) => String(s).split('-').map(w => SHAPE_WORD[w] || w).join(' ');
    // Barva vejce jako „barva modrá“ (EGG_COLORS jsou ve tvaru „Modré“)
    const colorText = (Nest, c) => String((Nest.EGG_COLORS && Nest.EGG_COLORS[c]) || '').replace(/é$/, 'á').toLowerCase();
    // Tvor z karty jako dospělý (náhled na malém místě, kde skutečná karta nejde)
    const cardPet = (card) => ({ sp: card.sp, hatched: '2000-01-01', adult: '2000-01-01', grown: [], boost: [], gn: 999, col: card.c || 'puvodni', w: 'forest', eg: { s: 'ovalne-hladke', c: 'kremova' }, done: {}, sick: {}, cured: {} });

    // Co v balíčku je: [{ kind: f | item | egg | being | card | pack | tool, key, n, name, sub, pic(cls, big) }]. box = Nest.boxOf (null = překvapení: nic).
    // h = { esc, img, feather, thumb (tvor či vejce), cardThumb(key, card, cls) | null (skutečná karta), styleName(s), Nest }; mid = id nabídky
    // či dárku (karta pod klíčem, pod kterým ji kupující dostane, Nest.boxCardKey)
    const entries = (h, box, mid = '') => {
        if (!box) return [];
        const { Nest } = h;
        const groups = BalicekUi() ? BalicekUi().GROUPS : [];
        const groupName = (item) => { const g = groups.find(([, , test]) => item && test(item)); return g ? g[1] : ''; };
        const list = [];
        if (box.f) list.push({ kind: 'f', key: 'f', n: box.f, name: 'Peříčka', sub: 'Do peněženky Hnízda', pic: (cls) => h.feather(cls) });
        for (const [id, n] of Object.entries(box.i || {})) {
            const item = Nest.ITEMS[id];
            if (!item || !(n > 0)) continue;
            list.push({ kind: 'item', key: id, n, name: item.name, sub: groupName(item), pic: (cls) => h.img(Nest.itemArt(id), `${cls} object-contain`) });
        }
        (box.e || []).forEach((c, n) => {
            if (!c || !c.eg) return;
            const shape = Nest.EGG_SHAPES[c.eg.s] || {};
            const cls = Nest.marketClass ? Nest.marketClass(c) : shape.tier;
            const rarity = RARITY[cls] || RARITY[shape.tier] || '';
            // Super vzácné vejce má vlastní obrázek bez barvy; realistické (oddíl 82) má tvar podle druhu, takže se o tvaru nepíše;
            // druh tvora se do vylíhnutí neprozradí
            const sub = shape.tier === 'super' ? [rarity, shape.hint].filter(Boolean).join('. ')
                : c.re ? [Nest.isNatural(c) ? 'Přírodní' : `Nabarvené, ${Nest.eggPatternName(c.eg.s)}, barva ${colorText(Nest, c.eg.c)}`, rarity.toLowerCase()].filter(Boolean).join(', ')
                    : `Tvar ${shapeText(c.eg.s)}, barva ${colorText(Nest, c.eg.c)}, ${rarity.toLowerCase()}`;
            list.push({ kind: 'egg', key: `egg-${n}`, n: 1, name: Nest.eggName(c), sub, pic: (pc) => h.thumb(c, pc) });
        });
        (box.t || []).forEach((raw, n) => {
            const c = BalickyUi() ? BalickyUi().beingLook(Nest, raw) : raw;
            const sp = Nest.SPECIES[c.sp];
            if (!sp) return;
            const adult = Nest.isAdult(c);
            const color = adult && c.col && c.col !== 'puvodni' && Nest.COLORS[c.col] ? `, barva ${Nest.COLORS[c.col].loc || Nest.COLORS[c.col].name}` : '';
            list.push({ kind: 'being', key: `being-${n}`, n: 1, name: c.name || sp.short, sub: `${c.name ? `${sp.short}, ` : ''}${adult ? 'dospělý' : 'mladý'} tvor${color}`, pic: (cls) => h.thumb(c, cls) });
        });
        (box.k || []).forEach((card, n) => {
            const sp = Nest.SPECIES[card.sp];
            if (!sp) return;
            const color = card.c && card.c !== 'puvodni' && Nest.COLORS && Nest.COLORS[card.c] ? `, barva ${Nest.COLORS[card.c].loc || Nest.COLORS[card.c].name}` : '';
            const tier = Nest.Cards && Nest.Cards.tierName ? Nest.Cards.tierName(Nest.Cards.tierOf(card.s)) : '';
            const style = h.styleName ? h.styleName(card.s) : card.s;
            const key = mid ? Nest.boxCardKey(mid, n) : `nahled|${card.sp}|${card.s}|${card.c || ''}`;
            list.push({
                kind: 'card', key: `card-${n}`, n: 1, name: `Karta: ${sp.short}`, sub: `Styl ${style}, ${tier.toLowerCase()}${color}`,
                // Velká (seznam): skutečná karta, klepnutím se zvětší; malá (řádek ikon): tvor z karty
                pic: (cls, big) => (big && h.cardThumb ? h.cardThumb(key, card, 'h-12 w-[2.15rem]') : h.thumb(cardPet(card), cls))
            });
        });
        const packs = {};
        for (const t of box.p || []) packs[t] = (packs[t] || 0) + 1;
        for (const [t, n] of Object.entries(packs)) {
            list.push({ kind: 'pack', key: `pack-${t}`, n, name: Nest.packTypeName(t), sub: Nest.packTypeText(t), pic: (cls, big) => (BalickyUi() ? BalickyUi().thumbHtml(t, big ? 'h-12 w-[2.15rem]' : 'h-6 w-[1.1rem]') : '') });
        }
        // Ochrana série a pomůcky (schéma 105, jen v dárku)
        if (box.u && PomuckyUi()) list.push(...PomuckyUi().entries(h, box.u));
        return list;
    };
    // Řádek ikon s počty (tlačítko data-box-peek="<peek>" otevře okno Obsah balíčku); mid = id nabídky pro klíče karet, max = kolik druhů
    // ukáže řádek (užší řádek v Přehledu od Mudrlanta jich má méně)
    const stripHtml = (h, box, peek, mid = peek, max = STRIP_MAX) => {
        const list = entries(h, box, mid);
        if (!list.length) return '';
        const { esc } = h;
        const shown = list.slice(0, max);
        const more = list.length - shown.length;
        const chip = (e) => `<span data-box-chip="${esc(e.kind === 'item' ? e.key : e.kind)}" class="hn-ink flex shrink-0 items-center gap-0.5 text-[12px] font-black tabular-nums"><span class="flex h-6 w-6 shrink-0 items-center justify-center">${e.pic('h-6 w-6')}</span>${e.n}<span class="sr-only"> ${esc(e.name)}</span></span>`;
        return `<button type="button" data-box-peek="${esc(peek)}" aria-label="Obsah balíčku: ${esc(h.Nest.boxText(box))}" class="hn-soft flex w-full min-w-0 items-center gap-1.5 rounded-xl py-1 pl-1.5 pr-1 text-left active:scale-[0.99]">
            <span data-box-strip class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">${shown.map(chip).join('')}${more ? `<span data-box-more class="hn-chip shrink-0 rounded-full px-1.5 text-[11px] font-black tabular-nums">+${more}</span>` : ''}</span>
            <span class="hn-ink-2 flex shrink-0 items-center text-[11px] font-black">Obsah<i data-lucide="chevron-right" class="h-4 w-4" aria-hidden="true"></i></span></button>`;
    };

    // Úplný seznam po skupinách (okno Obsah balíčku)
    const listHtml = (h, box, mid = '') => {
        const list = entries(h, box, mid);
        const { esc } = h;
        const row = (e) => `<li data-box-entry="${esc(e.kind)}" data-box-key="${esc(e.key)}" class="hn-panel flex items-center gap-2.5 rounded-2xl p-1.5">
                <span class="flex h-12 w-12 shrink-0 items-center justify-center">${e.pic('h-11 w-11', true)}</span>
                <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(e.name)}</span>${e.sub ? `<span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(e.sub)}</span>` : ''}</span>
                <span data-box-n class="hn-chip shrink-0 rounded-full px-2 py-0.5 text-[12px] font-black tabular-nums">${e.n}×</span></li>`;
        return SECTIONS.map(([kind, label]) => {
            const part = list.filter(e => (kind === 'f' ? e.kind === 'f' || e.kind === 'item' : e.kind === kind));
            if (!part.length) return '';
            const n = kind === 'f' ? part.filter(e => e.kind === 'item').reduce((s, e) => s + e.n, 0) : part.reduce((s, e) => s + e.n, 0);
            return `<section data-box-section="${kind}" class="flex flex-col gap-1"><p class="hn-ink-2 px-1 text-[11px] font-black uppercase tracking-wide">${esc(label)}${n ? ` <span class="tabular-nums">${n}</span>` : ''}</p><ul class="flex flex-col gap-1">${part.map(row).join('')}</ul></section>`;
        }).join('');
    };

    // Hlavička okna Obsah balíčku: obal dárku, název a souhrn slovy
    const headHtml = (h, box, title = 'Balíček od Mudrlanta') => `<div data-box-peek-head class="flex items-center gap-2.5">${h.img(ART, 'h-14 w-14 shrink-0 object-contain')}<span class="min-w-0 flex-1"><b class="hn-ink block wrap-anywhere text-[15px] font-black leading-tight">${h.esc(title)}</b><span class="hn-ink-2 block wrap-anywhere text-[12px] font-semibold leading-snug">${h.esc(`Uvnitř: ${h.Nest.boxText(box)}.`)}</span></span></div>`;

    return { ART, RARITY, SECTIONS, STRIP_MAX, entries, headHtml, listHtml, shapeText, stripHtml };
});
