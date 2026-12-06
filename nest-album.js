// Hnízdo: barvy tvorů a Album sbírky (docs/SOVICKA.md oddíl 19, album karet oddíl 24). Jen skládání HTML bez stavu a bez DOMu, logiku
// má nest.js (COLORS, album, colorInfo, lookOf), listy alba nest-binder.js; nest-ui.js odsud bere okno Album (karty v kapsách), řádek s barvou v info o tvorovi, kartu Pamlsky v Tržnici
// a jemný třpyt třpytivých barev. Odděleně od nest-ui.js, ať se dá snadno slučovat se změnami obrazovek.
// Bez inline stylů (CSP style-src 'self'): barva vzorku přes data-fx-color (nest-ui.js tint), třpyt a siluety jsou třídy v src/input.css.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestAlbum = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const Binder = typeof module === 'object' && module.exports ? require('./nest-binder.js') : root.MudrlantNestBinder;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const img = (src, cls, alt = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" draggable="false" loading="lazy" decoding="async">`;
    const SHINY = ['trpytiva', 'vzor'];
    const isShiny = (look) => { const { col } = Nest.parseLook(look); return Boolean(col) && SHINY.includes(Nest.COLORS[col].tier); };
    // Jemný třpyt (5 jiskřiček, src/input.css .hn-spark-0 až 4): jen transform a opacity, při „omezit pohyb“ stojí jako slabé tečky.
    // Jen dospělý (barva se ustálí v dospělosti); ve scéně leží v masce tvora (nest-ui.js liveOwlCut), takže jiskří jen na něm.
    // Mladší tvor, který míří k třpytivé barvě či vzoru (vzhled …~jiskra, Nest.omenOf, oddíl 26), jen občas tajemně zajiskří (dvě
    // jiskřičky, src/input.css .hn-omen-star); nic víc neprozradí
    // Měsíční sova (oddíl 27) jiskří stříbřitě modrobíle (.hn-sparkle-moon), ostatní třpytivé barvy a vzory zlatavě
    const shineOf = (look) => (!isShiny(look) ? '' : Nest.parseLook(look).col === 'mesicni' ? 'moon' : 'gold');
    const sparkle = (look, phase = 5) => (phase >= 5 && isShiny(look)
        ? `<span data-nest-sparkle="${shineOf(look)}" class="hn-sparkle${shineOf(look) === 'moon' ? ' hn-sparkle-moon' : ''} pointer-events-none absolute inset-0" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<span class="hn-spark hn-spark-${i} absolute"></span>`).join('')}</span>`
        : phase >= 2 && phase < 5 && Nest.parseLook(look).omen
            ? '<span data-nest-omen class="pointer-events-none absolute inset-0" aria-hidden="true"><span class="hn-omen-star hn-om0 absolute"></span><span class="hn-omen-star hn-om1 absolute"></span></span>' : '');
    // Prskavka v tlapce dospělého tvora (Nest.SPARKLER, docs/SOVICKA.md oddíl 21): záře na hrotu a jiskřičky rozlétající do všech
    // stran (src/input.css .hn-prsk). Leží mimo masku scény (jiskry létají i mimo obrys), ve stejném boxu jako obrázek tvora, takže
    // se s ním hýbe (pohlazení, poskočení, dýchání). small = jen každá druhá jiskra (Album, řádek na Dnes, sklad). Pozice i vzhled
    // jsou třídy, žádné inline styly (CSP).
    const SPARKS = 20;
    const sparkler = (look, phase = 5, small = false) => {
        if (!Nest.sparklerOf || !Nest.sparklerOf(look, phase)) return '';
        const sp = Nest.parseLook(look).sp;
        const rays = Array.from({ length: SPARKS }, (_, i) => i).filter(i => !small || i % 2 === 0)
            .map(i => `<span class="hn-prsk-ray hn-pr${i} absolute"><span class="hn-prsk-dot absolute"></span></span>`).join('');
        return `<span data-nest-sparkler="${esc(sp)}" class="hn-prsk hn-prsk-${esc(sp)}${small ? ' hn-prsk-sm' : ''} pointer-events-none absolute" aria-hidden="true"><span class="hn-prsk-glow absolute"></span>${rays}</span>`;
    };
    // Jiskřičky mimo obrazovku stojí (třída hn-prsk-off pozastaví animace): nest-ui.js tint() po každém vykreslení předá nové prvky
    let watcher = null;
    const watched = new Set();
    const watchSparklers = (scope) => {
        if (!scope || !scope.querySelectorAll || !root.IntersectionObserver) return;
        if (!watcher) watcher = new root.IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle('hn-prsk-off', !entry.isIntersecting)));
        // Prvky, které z obrazovky zmizely (nové vykreslení), už se nehlídají
        watched.forEach(el => { if (!el.isConnected) { watcher.unobserve(el); watched.delete(el); } });
        scope.querySelectorAll('[data-nest-sparkler]').forEach(el => { if (!watched.has(el)) { watched.add(el); watcher.observe(el); } });
    };
    const swatch = (col, cls = 'h-3.5 w-3.5') => (col && Nest.COLORS[col].hex
        ? `<span class="hn-swatch inline-block shrink-0 rounded-full ${cls}" data-fx-color="${Nest.COLORS[col].hex}" aria-hidden="true"></span>`
        : `<span class="hn-swatch hn-swatch-orig inline-block shrink-0 rounded-full ${cls}" aria-hidden="true"></span>`);
    const TIER_WORD = { bezne: '', vzacne: 'vzácná barva', trpytiva: 'třpytivá, super vzácná', vzor: 'výjimečný vzor', forma: 'přirozená forma' };
    // Pták ze vzácného vejce (docs/SOVICKA.md oddíl 29): barvy jsou pohádkové, ne skutečné formy
    const FAIRY_WORD = { bezne: 'pohádková barva', vzacne: 'vzácná pohádková barva', trpytiva: 'třpytivá pohádková, super vzácná' };
    // Slovo k ustálené barvě (profil tvora, nest-profile.js): „přirozená forma“, „vzácná pohádková barva“…; běžná barva sovy nic
    const colorWord = (c, info = Nest.colorInfo(c)) => (!info || !info.col ? '' : Nest.isPaintSp(c.sp) && info.col !== 'puvodni' ? FAIRY_WORD[info.tier] || '' : TIER_WORD[info.tier] || '');
    const isShinyTier = (tier) => SHINY.includes(tier);
    // Řádek o barvě v info o tvorovi (Soví les, Hnízdo › Víc): dospělý ustálenou barvu, mladší tajemnou nápovědu, kam to směřuje
    const colorLine = (c) => {
        const info = Nest.colorInfo(c);
        if (!info) return '';
        if (info.col) {
            const extra = Nest.isPaintSp(c.sp) && info.col !== 'puvodni' ? FAIRY_WORD[info.tier] : TIER_WORD[info.tier];
            // Sova (oddíl 27): pod barvou pravdivá věta o její formě (nebo že druh formy nemá, Měsíční je vymyšlená)
            const fact = info.fact ? `<span data-nest-form-fact class="basis-full text-[11.5px] font-semibold leading-snug">${esc(info.fact)}</span>` : '';
            return `<p data-nest-color="${info.col}" class="flex flex-wrap items-center gap-x-1.5 text-[12.5px] font-bold leading-snug text-slate-600 dark:text-slate-300">${swatch(info.col)}<span>Barva: <b class="${SHINY.includes(info.tier) ? 'hn-super-text' : ''}">${esc(Nest.COLORS[info.col].name)}</b>${extra ? ` · ${esc(extra)}` : ''}</span>${fact}</p>`;
        }
        return `<p data-nest-color-hint="${info.lean || ''}" class="flex items-start gap-1.5 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300"><span class="hn-swatch hn-swatch-mystery mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[9px] font-black" aria-hidden="true">?</span><span>${esc(info.text)}</span></p>`;
    };
    // Karta Pamlsky v Tržnici: dva sloupce velkých karet (10 pamlsků od 30. 11. 2026), ať je na první pohled jasné, co pamlsek dělá
    // (cls = třídy tlačítek a nápovědy z nest-ui.js)
    const treatsTab = (bal, cls) => {
        const rows = Nest.TREAT_IDS.map(id => {
            const item = Nest.ITEMS[id];
            const afford = bal.feathers >= item.price;
            const tones = Object.keys(item.tone);
            return `<button type="button" data-action="nest-buy" data-item="${id}" data-treat="${id}" ${afford ? '' : 'aria-disabled="true"'} aria-label="${esc(`${item.name}, ${item.price} peříček. ${item.note} Máš ${bal.items[id] || 0}`)}" class="hn-panel relative flex min-h-0 min-w-0 items-center gap-1.5 rounded-2xl px-1.5 py-1 text-left ${afford ? '' : 'opacity-60'}">
                <span class="relative shrink-0">${img(Nest.itemArt(id), 'h-10 w-10 object-contain short:h-8 short:w-8')}${bal.items[id] ? `<span data-item-count class="hn-badge absolute -bottom-1 -right-1.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9px] font-black leading-[1.15rem] tabular-nums">${bal.items[id] > 99 ? '99+' : bal.items[id]}</span>` : ''}</span>
                <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere hyphens-auto text-[12px] font-black leading-[1.1]" lang="cs">${esc(item.name)}</span><span class="hn-ink-2 mt-0.5 flex flex-wrap items-center gap-x-1 text-[10.5px] font-semibold leading-tight">${tones.map(col => swatch(col, 'h-2.5 w-2.5')).join('')}<span>${esc(item.note.replace(/^Barevný pamlsek: /, ''))}</span></span><span class="mt-0.5 flex items-center gap-0.5 text-[11px] font-black tabular-nums text-gold-700 dark:text-gold-300">${cls.feather}${item.price}</span></span>
            </button>`;
        }).join('');
        return `<div data-treats class="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-1.5">${rows}</div>
            <p class="${cls.hint}">Pamlsek nakrmí jako jiné jídlo. Super vzácnému tvorovi od mláděte do dospívání postrčí barvu, která se ukáže v dospělosti (počítá se jeden za den). Sovám s barevnými formami (puštík, výreček, sova pálená, puštík bělavý) trochu postrčí formu Kaštanová, Maková a Oříšková.</p>`;
    };
    // Okno Album sbírky jako skutečné sběratelské album (oddíl 24, přání hráče 1. 12. 2026, nest-binder.js): v kapsách listů jsou
    // skutečné karty tvorů hráče v jejich stylu a póze. Jen to, co hráč má nebo měl (hnízda, pak Soví les, pak vzpomínky, i vypuštění);
    // neobjevené druhy ani barvy se neukazují ani nepočítají (žádné siluety, žádné „X z Y“), aby každé líhnutí a každá dospělost
    // zůstaly překvapením (přání hráče 30. 11. 2026). Počítadlo Objeveno = druhy a barvy, které už u hráče vyrostly.
    const Cards = Nest.Cards;
    const GROUP_NAMES = ['V hnízdě', 'V Sovím lese', 'Vzpomínky'];
    const groupOf = (c) => (!c || !c.hatched || !c.sp ? -1 : Nest.inHome(c) || c.w === 'wait' ? 0 : c.w === 'forest' ? 1 : c.w === 'memory' ? 2 : -1);
    // Styl, který karta tvora nosí (stejně jako nest-card.js styleOf bez přání): nasazený, u mláděte náhled, jinak výchozí podle vzácnosti
    const cardStyle = (c, id) => {
        if (Cards.isStyle(c.card)) return c.card;
        if (!Nest.isAdult(c)) return Cards.previewStyle(id);
        const col = Nest.hasColors(c.sp) && c.col && Nest.COLORS[c.col] ? Nest.COLORS[c.col].tier : 'bezne';
        return Cards.legacyStyle(Nest.SPECIES[c.sp].tier, col);
    };
    // Karty v albu v pořadí kapes: { id, ck, style, tier, group }. Karty jednoho tvora leží u sebe jako řada vývoje (oddíl 30): karta
    // vejce, karty fází (holátko až dospívající) a nakonec karta tvora. Vejce s kartou, které se ještě nevylíhlo, je ve skupině podle
    // místa (doma či ve skladu V hnízdě, vychladlé ve Vzpomínkách) za vylíhnutými tvory.
    const eggGroupOf = (c) => (!c || c.hatched || !c.ke || !c.ke.e ? -1 : c.w === 'memory' ? 2 : 0);
    const seriesOf = (state, id) => {
        const c = state.c[id];
        const out = Cards.extraList(c.ke).map(x => { const style = Cards.extraStyle(x); return { id, ck: x.k, style, tier: Cards.tierOf(style) }; });
        if (c.hatched && c.sp) { const style = cardStyle(c, id); out.push({ id, ck: '', style, tier: Cards.tierOf(style) }); }
        return out;
    };
    const albumCards = (state) => {
        const order = Nest.hatchOrder(state);
        const eggs = Object.keys(state.c).filter(id => eggGroupOf(state.c[id]) >= 0).sort((a, b) => (state.c[a].got < state.c[b].got ? -1 : state.c[a].got > state.c[b].got ? 1 : a < b ? -1 : 1));
        return [0, 1, 2].flatMap(g => [...order.filter(id => groupOf(state.c[id]) === g), ...eggs.filter(id => eggGroupOf(state.c[id]) === g)]
            .flatMap(id => seriesOf(state, id).map(x => ({ ...x, group: g }))));
    };
    // Dvě záložky alba (přání hráče 6. 12. 2026): Mí tvorové (karty vychovaných tvorů, dosavadní album) a Sbírka karet (karty z balíčků
    // karet bez živého tvora, oddíl 32). Ve sbírce jen nasbírané karty od nejvzácnějšího stylu (Nest.collectionList), žádné „X z Y“
    // ani prázdná místa za chybějící druhy (tvorové budou přibývat); nad albem jen počet nasbíraných karet.
    const ALBUM_TABS = [['tvorove', 'Mí tvorové'], ['sbirka', 'Sbírka karet']];
    const albumTabs = (on) => `<div role="tablist" aria-label="Album" class="hn-tabs grid w-full shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${ALBUM_TABS.map(([id, name]) => `<button type="button" role="tab" data-album-tab="${id}" aria-selected="${on === id}" class="min-h-[2.5rem] rounded-xl text-[13px] font-black ${on === id ? 'hn-tab-on' : 'hn-tab'}">${name}</button>`).join('')}</div>`;
    // Karty Sbírky karet v pořadí kapes: { sb klíč, sp, style, tier, col }
    const collectionCards = (state) => Nest.collectionList(state).map(x => ({ sb: x.key, sp: x.sp, style: x.s, tier: x.t, col: x.c }));
    const COLLECTION_EMPTY = 'Zatím tu žádná karta není. Karty přibývají z balíčků karet: z každého otevřeného balíčku sem přijde všech 5 karet.';
    const collectionHtml = (state) => {
        const cards = collectionCards(state);
        const head = cards.length ? `<p data-collection-head class="hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug">Nasbírané karty: <b data-collection-count class="hn-ink tabular-nums">${cards.length}</b> · z balíčků karet</p>` : '';
        return `<div data-nest-collection class="flex flex-col gap-2">${Binder.shellHtml({ kind: 'balicky', count: cards.length, head, empty: COLLECTION_EMPTY })}</div>`;
    };
    const albumHtml = (state, tab = 'tvorove') => {
        if (tab === 'sbirka') return collectionHtml(state);
        const data = Nest.album(state);
        const cards = albumCards(state);
        const groups = [0, 1, 2].map(g => cards.filter(x => x.group === g).length);
        // Jeden řádek nad albem (ať má album na telefonu co nejvíc místa): počet objevených druhů a barev, kolik karet je odkud
        const head = `<p data-album-groups class="hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug">Objeveno druhů a barev: <b data-album-count class="hn-ink tabular-nums">${data.have}</b>${cards.length ? ` · ${groups.map((n, g) => (n ? `${GROUP_NAMES[g]} ${n}` : '')).filter(Boolean).join(' · ')}` : ''}</p>`;
        return `<div data-nest-album class="flex flex-col gap-2">${Binder.shellHtml({ kind: 'sbirka', count: cards.length, head, empty: 'Zatím tu nic není. Až se ti vylíhne tvor, jeho karta bude tady.' })}</div>`;
    };
    return { sparkle, sparkler, watchSparklers, isShiny, isShinyTier, shineOf, swatch, colorLine, colorWord, treatsTab, albumHtml, albumCards, albumTabs, ALBUM_TABS, collectionCards, collectionHtml, COLLECTION_EMPTY, cardStyle, GROUP_NAMES };
});
