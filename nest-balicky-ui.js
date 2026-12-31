// Hnízdo: balíček karet od Mudrlanta v Burze a v okně Od Mudrlanta (docs/sovicka/34b-mudrlant.md, blok 67), část ovladače nest-ui.js.
// HTML bez stavu: obal balíčku zvoleného typu (nest-pack.js packIcon), štítek Balíček karet, náhled pro správce s výběrem typu, rozbalovací
// „Šance v balíčku“ (čísla spočítá nest-balicky.js packOdds z pravidel hry, tady se jen ukážou) a dlaždice vajec, tvorů, karet a balíčků karet
// v rozbaleném dárku Balíček od Mudrlanta. Obsluhu klepnutí mají nest-burza-ui.js a nest-mudrlant-ui.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBalickyUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Obal balíčku (nest-pack.js se načte dřív, v Node až při volání)
    const PackApi = () => (typeof module === 'object' && module.exports ? require('./nest-pack.js') : root.MudrlantNestPack);
    // Dlaždice ochrany série a pomůcek (nest-pomucky-ui.js, schéma 105)
    const PomuckyUi = () => (typeof module === 'object' && module.exports ? require('./nest-pomucky-ui.js') : root.MudrlantNestPomuckyUi);
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const TIER_WORD = { bezne: 'Běžný', vzacne: 'Vzácný', super: 'Super vzácný' };
    const thumbHtml = (type, cls = 'h-12 w-[2.15rem]') => {
        const Pack = PackApi();
        return Pack ? Pack.packIcon(type, `${cls} shrink-0`) : '';
    };
    const chipHtml = () => '<span data-market-cls="pack" class="hn-chip inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">Balíček karet</span>';
    // Co kupující dostane (Koupit, Přihodit)
    const ARRIVE = 'Balíček karet přijde do Hnízda. Všech 5 karet přibude do Sbírky karet, jednoho tvora si vybereš jako vejce.';
    const ARRIVE_NO_EGG = 'Balíček karet přijde do Hnízda. Všech 5 karet přibude do Sbírky karet, vejce v něm není.';
    const arriveText = (Nest, type) => (Nest.packTypeEggs(type) ? ARRIVE : ARRIVE_NO_EGG);
    // Šance: tvorové na kartu (a legendární), pojistka, super vzácný v balíčku, styly karet na kartu. oddsHtml = rozbalovací (Burza, open =
    // rozbalené), oddsBody = jen čísla (podokno Šance v balíčku v okně Od Mudrlanta)
    const oddsBody = (Nest, type) => {
        const o = Nest.packOdds(type);
        const pct = Nest.pctText;
        // Pojistka balíčku; bez ní (Stříbrný a Blankytný) aspoň jak často v něm vzácný tvor je, Pískový má jen běžné tvory
        const sure = o.min === 'super' ? 'V každém balíčku je aspoň jeden super vzácný tvor.'
            : o.min === 'vzacne' ? `V každém balíčku je aspoň jeden vzácný tvor. Super vzácný v balíčku: ${pct(o.pack.super)}.`
                : o.card.bezne >= 1 ? 'V balíčku jsou jen běžní tvorové.'
                    : `Aspoň jeden vzácný tvor v balíčku: ${pct(o.pack.vzacne)}. Super vzácný: ${pct(o.pack.super)}.`;
        const tiers = ['bezne', 'vzacne', 'super'].filter(t => o.card[t] > 0).map(t => `<li data-odds-tier="${t}" class="hn-chip inline-flex rounded-full px-1.5 py-0.5 text-[10.5px] font-black tabular-nums">${TIER_WORD[t]} ${pct(o.card[t])}</li>`).join('')
            + (o.card.legend ? `<li data-odds-tier="legend" class="hn-chip inline-flex rounded-full px-1.5 py-0.5 text-[10.5px] font-black tabular-nums">z toho legendární ${pct(o.card.legend)}</li>` : '');
        const styles = o.styles.map(s => `<li data-odds-style="${esc(s.id)}" class="flex min-w-0 items-baseline justify-between gap-1"><span class="hn-ink-2 min-w-0 wrap-anywhere">${esc(s.name)}</span><span class="hn-ink shrink-0 font-black tabular-nums">${pct(s.card)}</span></li>`).join('');
        return `<div class="flex flex-col gap-1 pb-1">
                <p class="hn-ink-2 text-[10.5px] font-black leading-tight">Tvor na každé z ${o.size} karet</p>
                <ul class="flex flex-wrap gap-1">${tiers}</ul>
                <p data-odds-sure class="hn-ink-2 text-[10.5px] font-semibold leading-snug">${esc(sure)}</p>
                <p class="hn-ink-2 text-[10.5px] font-black leading-tight">Styl karty ve Sbírce karet</p>
                <ul data-odds-styles class="grid grid-cols-2 gap-x-2.5 gap-y-0 text-[10.5px] font-semibold leading-[1.3] tracking-tight">${styles}</ul>
            </div>`;
    };
    const oddsHtml = (Nest, type, open = false) => `<details data-pack-odds="${esc(Nest.packOdds(type).type)}" ${open ? 'open' : ''} class="hn-panel rounded-2xl px-2.5 py-1">
            <summary data-pack-odds-toggle class="hn-ink flex min-h-[1.75rem] cursor-pointer list-none items-center gap-1.5 text-[12px] font-black"><i data-lucide="dices" class="h-4 w-4 shrink-0"></i>Šance v balíčku<i data-lucide="chevron-down" class="hn-odds-chev ml-auto h-4 w-4 shrink-0"></i></summary>
            ${oddsBody(Nest, type)}
        </details>`;
    // Náhled pro správce (okno Od Mudrlanta › Balíček karet): obal, název a co v něm je (attrs = klepnutím výběr ze všech obalů), pod ním
    // řádek Šance v balíčku (oddsAttrs = klepnutím podokno s čísly)
    const previewHtml = (Nest, type, attrs = '', oddsAttrs = '') => `<div data-mudr-preview="pack" class="flex flex-col gap-1">
            <button type="button" ${attrs} data-mudr-value="${esc(type)}" aria-label="Balíček karet: ${esc(Nest.packTypeName(type))}" class="hn-panel flex w-full items-center gap-2.5 rounded-2xl p-1.5 text-left">${thumbHtml(type, 'h-[4.5rem] w-[3.2rem]')}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(Nest.packTypeName(type))}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(Nest.packTypeText(type))}</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>
            <button type="button" ${oddsAttrs} class="hn-panel hn-ink flex min-h-[2.5rem] w-full items-center gap-1.5 rounded-2xl px-2.5 text-left text-[12.5px] font-black"><i data-lucide="dices" class="h-4 w-4 shrink-0"></i>Šance v balíčku<i data-lucide="chevron-right" class="hn-ink-2 ml-auto h-4 w-4 shrink-0"></i></button>
        </div>`;

    // ----- Rozbalený dárek Balíček od Mudrlanta: dlaždice vajec (vejce ve skladu), tvorů (dospělý v lese, mladý v hnízdě), karet (ve
    // Sbírce karet) a balíčků karet -----
    // h = { esc, img, thumb (tvor či vejce), cardThumb(key, card, cls) | null, Nest }; got = { e: [{ id, c }], t: [{ id, c }], k: [{ key, card }], p: [{ key, t }] }
    // Tvor k nakreslení: z obsahu balíčku (bez údajů o péči) i už přijatý
    const beingLook = (Nest, c) => { const v = Array.isArray(c.grown) ? null : Nest.marketView({ v: 1, c }, 'mlady'); return v ? v.c : c; };
    const extraTiles = (h, got, tile) => [
        ...((got && got.e) || []).filter(e => e && e.c).map((e, n) => tile(h.thumb(e.c, 'h-9 w-9'), 1, h.Nest.eggName(e.c), `data-box-tile="egg" data-box-egg="${n}"`)),
        ...((got && got.t) || []).filter(x => x && x.c).map((x, n) => tile(h.thumb(beingLook(h.Nest, x.c), 'h-9 w-9'), 1, x.c.name || (h.Nest.SPECIES[x.c.sp] || {}).short || '', `data-box-tile="being" data-box-being="${n}"`)),
        ...((got && got.k) || []).map(k => tile(h.cardThumb ? h.cardThumb(k.key, k.card, 'h-9 w-[1.6rem]') : h.thumb({ sp: k.card.sp, hatched: '2000-01-01', adult: '2000-01-01', gn: 999, grown: [], boost: [], eg: { s: 'ovalne-hladke', c: 'kremova' }, col: k.card.c || 'puvodni', w: 'forest', done: {}, sick: {}, cured: {} }, 'h-9 w-9'),
            1, `Karta: ${h.Nest.SPECIES[k.card.sp] ? h.Nest.SPECIES[k.card.sp].short : ''}`, `data-box-tile="card" data-box-card="${esc(k.key)}"`)),
        ...((got && got.p) || []).map(p => tile(thumbHtml(p.t, 'h-9 w-[1.6rem]'), 1, h.Nest.packTypeName(p.t), `data-box-tile="pack" data-box-pack="${esc(p.key)}"`)),
        ...(got && got.u && PomuckyUi() ? PomuckyUi().tiles(h, got.u, tile) : [])
    ];
    // Samotný balíček karet od Mudrlanta (balíček věcí s jedinou položkou): v okně rozbalení je velký obal jako u vejce či tvora
    const soloPack = (got) => {
        const g = got || {};
        const none = (list) => !(list && list.length);
        return g.p && g.p.length === 1 && !g.f && none(Object.keys(g.i || {})) && none(g.e) && none(g.t) && none(g.k) && !g.u ? g.p[0] : null;
    };
    // Kam co přišlo (jedna věta podle toho, co v balíčku bylo)
    const whereText = (Nest, got, items) => {
        const beings = ((got && got.t) || []).filter(x => x && x.c).map(x => beingLook(Nest, x.c));
        const adults = beings.filter(c => Nest.isAdult(c)).length;
        const waits = beings.filter(c => !Nest.isAdult(c) && c.w === 'wait').length;
        const young = beings.length - adults - waits;
        // Vejce přijdou do skladu. Balíček převzatý dřív (druhé zařízení) místo vajec nezná a mohou už ležet v hnízdech: jen „v Hnízdě“
        const eggs = ((got && got.e) || []).filter(e => e && e.c);
        const stored = eggs.every(e => e.id && (!e.c.w || e.c.w === 'sklad'));
        const parts = [eggs.length ? `${eggs.length === 1 ? 'vejce je' : 'vejce jsou'} ${stored ? 've skladu' : 'v Hnízdě'}` : '',
            adults ? `${adults === 1 ? 'dospělý tvor je' : 'dospělí tvorové jsou'} venku v krajině` : '',
            young ? `${young === 1 ? 'mladý tvor je' : 'mladí tvorové jsou'} v hnízdě` : '',
            waits ? `${waits === 1 ? 'mladý tvor čeká' : 'mladí tvorové čekají'} u babičky sovy na volné hnízdo` : '',
            got && got.k && got.k.length ? `${got.k.length === 1 ? 'karta je' : 'karty jsou'} ve Sbírce karet` : '',
            got && got.p && got.p.length ? `${got.p.length === 1 ? 'balíček karet čeká' : 'balíčky karet čekají'} v Hnízdě na otevření` : '',
            ...(got && got.u ? Nest.pomuckyWhere(got.u) : []),
            items ? 'ostatní je v zásobě Hnízda' : ''].filter(Boolean);
        if (!parts.length) return 'Všechno je v zásobě Hnízda.';
        const text = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} a ${parts[parts.length - 1]}` : parts[0];
        return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
    };

    return { ARRIVE, TIER_WORD, arriveText, beingLook, chipHtml, extraTiles, oddsBody, oddsHtml, previewHtml, soloPack, thumbHtml, whereText };
});
