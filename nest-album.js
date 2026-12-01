// Hnízdo: barvy tvorů a Album sbírky (docs/SOVICKA.md oddíl 19). Jen skládání HTML bez stavu a bez DOMu, logiku má nest.js
// (COLORS, album, colorInfo, lookOf); nest-ui.js odsud bere okno Album, řádek s barvou v info o tvorovi, kartu Pamlsky v Tržnici
// a jemný třpyt třpytivých barev. Odděleně od nest-ui.js, ať se dá snadno slučovat se změnami obrazovek.
// Bez inline stylů (CSP style-src 'self'): barva vzorku přes data-fx-color (nest-ui.js tint), třpyt a siluety jsou třídy v src/input.css.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestAlbum = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const img = (src, cls, alt = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" draggable="false" loading="lazy" decoding="async">`;
    const SHINY = ['trpytiva', 'vzor'];
    const isShiny = (look) => { const { col } = Nest.parseLook(look); return Boolean(col) && SHINY.includes(Nest.COLORS[col].tier); };
    // Jemný třpyt (5 jiskřiček, src/input.css .hn-spark-0 až 4): jen transform a opacity, při „omezit pohyb“ stojí jako slabé tečky.
    // Jen dospělý (barva se ustálí v dospělosti); ve scéně leží v masce tvora (nest-ui.js liveOwlCut), takže jiskří jen na něm.
    // Mladší tvor, který míří k třpytivé barvě či vzoru (vzhled …~jiskra, Nest.omenOf, oddíl 26), jen občas tajemně zajiskří (dvě
    // jiskřičky, src/input.css .hn-omen-star); nic víc neprozradí
    const sparkle = (look, phase = 5) => (phase >= 5 && isShiny(look)
        ? `<span data-nest-sparkle class="hn-sparkle pointer-events-none absolute inset-0" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<span class="hn-spark hn-spark-${i} absolute"></span>`).join('')}</span>`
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
    // Řádek o barvě v info o tvorovi (Soví les, Hnízdo › Víc): dospělý ustálenou barvu, mladší tajemnou nápovědu, kam to směřuje
    const colorLine = (c) => {
        const info = Nest.colorInfo(c);
        if (!info) return '';
        if (info.col) {
            const extra = TIER_WORD[info.tier];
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
    // Okno Album: jen to, co hráč už objevil (i vypuštění a ve vzpomínkách). Neobjevené druhy ani barvy se neukazují ani nepočítají
    // (žádné siluety, žádné „X z Y“), aby každé líhnutí a každá dospělost zůstaly překvapením (přání hráče 30. 11. 2026).
    // owned (oddíl 23): klíč druh|barva → id tvorů, které hráč má (les, hnízdo, vzpomínky); jejich dlaždice je tlačítko na sběratelskou kartu
    const albumHtml = (state, owned = {}) => {
        const data = Nest.album(state);
        const tile = (sp, col) => {
            const look = col === 'puvodni' ? sp : `${sp}~${col}`;
            // Sova (oddíl 27): jméno druhu a pod ním forma (u původní nic); super tvor jen jméno barvy
            const owl = Nest.isOwlSp(sp);
            const name = owl ? (col === 'puvodni' ? Nest.SPECIES[sp].short : `${Nest.SPECIES[sp].short}: ${Nest.COLORS[col].name}`) : Nest.COLORS[col].name;
            const aria = owl ? name : `${Nest.SPECIES[sp].short}: ${name}`;
            const ids = owned[`${sp}|${col}`] || [];
            const label = owl && col !== 'puvodni'
                ? `${esc(Nest.SPECIES[sp].short)}<span data-album-form class="hn-ink-2 block font-bold">${esc(Nest.COLORS[col].name)}</span>`
                : esc(owl ? Nest.SPECIES[sp].short : name);
            const inner = `<span class="relative block h-11 w-11">${img(Nest.owlArt(look, 5), 'absolute inset-0 h-full w-full object-contain')}${sparkle(look)}${sparkler(look, 5, true)}</span>
                <span class="hn-ink block w-full wrap-anywhere hyphens-auto text-[9.5px] font-black leading-[1.1]" lang="cs">${label}</span>`;
            return ids.length
                ? `<button type="button" data-album-tile="${sp}|${col}" data-got data-album-card="${esc(ids.join(','))}" aria-label="${esc(`${aria}. Ukázat sběratelskou kartu`)}" class="hn-panel relative flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1 text-center"><i data-lucide="layers" class="hn-accent absolute right-0.5 top-0.5 h-3 w-3" aria-hidden="true"></i>${inner}</button>`
                : `<div data-album-tile="${sp}|${col}" data-got role="img" aria-label="${esc(aria)}" class="hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1 text-center">${inner}</div>`;
        };
        // Sovy a ptáci, kteří nejsou sovy (oddíl 28: ledňáček, tukan, plameňák), mají každý svou mřížku; barvy mají stejné (formy a Měsíční)
        const owls = data.list.filter(item => Nest.isOwlSp(item.sp) && !Nest.isBirdSp(item.sp) && item.colors.some(col => col.got));
        const birds = data.list.filter(item => Nest.isBirdSp(item.sp) && item.colors.some(col => col.got));
        const creatures = data.list.filter(item => Nest.isSuperSp(item.sp) && item.colors.some(col => col.got));
        const section = (title, inner) => `<section class="flex flex-col gap-1.5"><h3 class="hn-ink px-0.5 text-[13px] font-black">${esc(title)}</h3>${inner}</section>`;
        const grid = (list) => `<div class="grid grid-cols-4 gap-1">${list.flatMap(item => item.colors.filter(col => col.got).map(col => tile(item.sp, col.id))).join('')}</div>`;
        const owlGrid = grid(owls);
        const creatureRows = creatures.map(item => `<div data-album-species="${item.sp}" class="flex flex-col gap-1">
                <p class="hn-ink px-0.5 text-[12px] font-black">${esc(Nest.SPECIES[item.sp].name)}</p>
                <div class="grid grid-cols-4 gap-1">${item.colors.filter(col => col.got).map(col => tile(item.sp, col.id)).join('')}</div>
            </div>`).join('');
        return `<div data-nest-album class="flex flex-col gap-3">
            <div class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2">
                <p class="hn-ink flex items-baseline justify-between gap-2 text-[14px] font-black"><span>Objeveno</span><span data-album-count class="tabular-nums">${data.have}</span></p>
                <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Tvorové a barvy, které už u tebe vyrostly, i vypuštění a ti ve vzpomínkách. Co dalšího se může vylíhnout, je vždycky překvapení. Klepnutím na tvora, kterého máš, ukážeš jeho kartu.</p>
            </div>
            ${creatures.length ? section('Super vzácní tvorové', creatureRows) : ''}
            ${owls.length ? section('Sovy', owlGrid) : ''}
            ${birds.length ? section('Další ptáci', grid(birds)) : ''}
            ${creatures.length || owls.length || birds.length ? '' : '<p class="hn-ink-2 px-1 text-[12.5px] font-semibold leading-snug">Zatím tu nic není. Až tvor u tebe doroste, objeví se tady.</p>'}
        </div>`;
    };
    return { sparkle, sparkler, watchSparklers, isShiny, swatch, colorLine, treatsTab, albumHtml };
});
