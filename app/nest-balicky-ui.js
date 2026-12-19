// Hnízdo: balíček karet od Mudrlanta v Burze a v okně Od Mudrlanta (docs/sovicka/34b-mudrlant.md, blok 67), část ovladače nest-ui.js.
// HTML bez stavu: obal balíčku zvoleného typu (nest-pack.js packIcon), štítek Balíček karet, výběr typu, náhled pro správce, rozbalovací
// „Šance v balíčku“ (čísla spočítá nest-balicky.js packOdds z pravidel hry, tady se jen ukážou) a dlaždice vajec, karet a balíčků karet
// v rozbaleném dárku Balíček od Mudrlanta. Obsluhu klepnutí mají nest-burza-ui.js a nest-mudrlant-ui.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBalickyUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Obal balíčku (nest-pack.js se načte dřív, v Node až při volání)
    const PackApi = () => (typeof module === 'object' && module.exports ? require('./nest-pack.js') : root.MudrlantNestPack);
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const TIER_WORD = { bezne: 'Běžný', vzacne: 'Vzácný', super: 'Super vzácný' };
    const thumbHtml = (type, cls = 'h-12 w-[2.15rem]') => {
        const Pack = PackApi();
        return Pack ? Pack.packIcon(type, `${cls} shrink-0`) : '';
    };
    const chipHtml = () => '<span data-market-cls="pack" class="hn-chip inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">Balíček karet</span>';
    // Co kupující dostane (Koupit, Přihodit)
    const ARRIVE = 'Balíček karet přijde do Hnízda. Všech 5 karet přibude do Sbírky karet, jednoho tvora si vybereš jako vejce.';
    // Výběr typu (okno Od Mudrlanta): select s atributy attrs
    const typeSelectHtml = (Nest, current, attrs, cls) => `<select ${attrs} aria-label="Typ balíčku karet" class="${cls}">${Nest.PACK_TYPES.map(t => `<option value="${esc(t)}"${t === current ? ' selected' : ''}>${esc(Nest.packTypeName(t))}</option>`).join('')}</select>`;
    // Rozbalovací šance: tvorové na kartu (a legendární), pojistka, super vzácný v balíčku, styly karet na kartu. open = rozbalené
    const oddsHtml = (Nest, type, open = false) => {
        const o = Nest.packOdds(type);
        const pct = Nest.pctText;
        const sure = o.min === 'super' ? 'V každém balíčku je aspoň jeden super vzácný tvor.'
            : `V každém balíčku je aspoň jeden vzácný tvor. Super vzácný v balíčku: ${pct(o.pack.super)}.`;
        const tiers = ['bezne', 'vzacne', 'super'].map(t => `<li data-odds-tier="${t}" class="hn-chip inline-flex rounded-full px-1.5 py-0.5 text-[10.5px] font-black tabular-nums">${TIER_WORD[t]} ${pct(o.card[t])}</li>`).join('')
            + (o.card.legend ? `<li data-odds-tier="legend" class="hn-chip inline-flex rounded-full px-1.5 py-0.5 text-[10.5px] font-black tabular-nums">z toho legendární ${pct(o.card.legend)}</li>` : '');
        const styles = o.styles.map(s => `<li data-odds-style="${esc(s.id)}" class="flex min-w-0 items-baseline justify-between gap-1"><span class="hn-ink-2 min-w-0 wrap-anywhere">${esc(s.name)}</span><span class="hn-ink shrink-0 font-black tabular-nums">${pct(s.card)}</span></li>`).join('');
        return `<details data-pack-odds="${esc(o.type)}" ${open ? 'open' : ''} class="hn-panel rounded-2xl px-2.5 py-1">
            <summary data-pack-odds-toggle class="hn-ink flex min-h-[1.75rem] cursor-pointer list-none items-center gap-1.5 text-[12px] font-black"><i data-lucide="dices" class="h-4 w-4 shrink-0"></i>Šance v balíčku<i data-lucide="chevron-down" class="hn-odds-chev ml-auto h-4 w-4 shrink-0"></i></summary>
            <div class="flex flex-col gap-1 pb-1">
                <p class="hn-ink-2 text-[10.5px] font-black leading-tight">Tvor na každé z ${o.size} karet</p>
                <ul class="flex flex-wrap gap-1">${tiers}</ul>
                <p data-odds-sure class="hn-ink-2 text-[10.5px] font-semibold leading-snug">${esc(sure)}</p>
                <p class="hn-ink-2 text-[10.5px] font-black leading-tight">Styl karty ve Sbírce karet</p>
                <ul data-odds-styles class="grid grid-cols-2 gap-x-3 gap-y-0 text-[10.5px] font-semibold leading-[1.3]">${styles}</ul>
            </div>
        </details>`;
    };
    // Náhled pro správce (okno Od Mudrlanta › Burza › Balíček): obal, název (nebo výběr typu pick místo něj, ať se okno s otevřenými
    // šancemi vejde i na 360×640), co v něm je, šance
    const previewHtml = (Nest, type, open = false, pick = '') => `<div data-mudr-preview="pack" class="flex flex-col gap-1">
            <div class="hn-panel flex items-center gap-2.5 rounded-2xl p-1.5">${thumbHtml(type, 'h-14 w-10')}<span class="flex min-w-0 flex-1 flex-col gap-0.5">${pick || `<span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(Nest.packTypeName(type))}</span>`}<span class="hn-ink-2 block wrap-anywhere px-0.5 text-[11.5px] font-semibold leading-snug">5 karet tvorů, jedno vejce na výběr</span></span></div>
            ${oddsHtml(Nest, type, open)}
        </div>`;

    // ----- Rozbalený dárek Balíček od Mudrlanta: dlaždice vajec (vejce ve skladu), karet (ve Sbírce karet) a balíčků karet -----
    // h = { esc, img, thumb (tvor či vejce), cardThumb(key, card, cls) | null, Nest }; got = { e: [{ id, c }], k: [{ key, card }], p: [{ key, t }] }
    const extraTiles = (h, got, tile) => [
        ...((got && got.e) || []).filter(e => e && e.c).map((e, n) => tile(h.thumb(e.c, 'h-9 w-9'), 1, h.Nest.eggName(e.c.eg), `data-box-tile="egg" data-box-egg="${n}"`)),
        ...((got && got.k) || []).map(k => tile(h.cardThumb ? h.cardThumb(k.key, k.card, 'h-9 w-[1.6rem]') : h.thumb({ sp: k.card.sp, hatched: '2000-01-01', adult: '2000-01-01', gn: 999, grown: [], boost: [], eg: { s: 'ovalne-hladke', c: 'kremova' }, col: k.card.c || 'puvodni', w: 'forest', done: {}, sick: {}, cured: {} }, 'h-9 w-9'),
            1, `Karta: ${h.Nest.SPECIES[k.card.sp] ? h.Nest.SPECIES[k.card.sp].short : ''}`, `data-box-tile="card" data-box-card="${esc(k.key)}"`)),
        ...((got && got.p) || []).map(p => tile(thumbHtml(p.t, 'h-9 w-[1.6rem]'), 1, h.Nest.packTypeName(p.t), `data-box-tile="pack" data-box-pack="${esc(p.key)}"`))
    ];
    // Kam co přišlo (jedna věta podle toho, co v balíčku bylo)
    const whereText = (got, items) => {
        const parts = [got && got.e && got.e.length ? `${got.e.length === 1 ? 'vejce je' : 'vejce jsou'} ve skladu` : '',
            got && got.k && got.k.length ? `${got.k.length === 1 ? 'karta je' : 'karty jsou'} ve Sbírce karet` : '',
            got && got.p && got.p.length ? `${got.p.length === 1 ? 'balíček karet čeká' : 'balíčky karet čekají'} v Hnízdě na otevření` : '',
            items ? 'ostatní je v zásobě Hnízda' : ''].filter(Boolean);
        if (!parts.length) return 'Všechno je v zásobě Hnízda.';
        const text = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} a ${parts[parts.length - 1]}` : parts[0];
        return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
    };

    return { ARRIVE, TIER_WORD, chipHtml, extraTiles, oddsHtml, previewHtml, thumbHtml, typeSelectHtml, whereText };
});
