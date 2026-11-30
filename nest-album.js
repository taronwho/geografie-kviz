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
    const sparkle = (look, phase = 5) => (phase >= 5 && isShiny(look)
        ? `<span data-nest-sparkle class="hn-sparkle pointer-events-none absolute inset-0" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<span class="hn-spark hn-spark-${i} absolute"></span>`).join('')}</span>` : '');
    const swatch = (col, cls = 'h-3.5 w-3.5') => (col && Nest.COLORS[col].hex
        ? `<span class="hn-swatch inline-block shrink-0 rounded-full ${cls}" data-fx-color="${Nest.COLORS[col].hex}" aria-hidden="true"></span>`
        : `<span class="hn-swatch hn-swatch-orig inline-block shrink-0 rounded-full ${cls}" aria-hidden="true"></span>`);
    const TIER_WORD = { bezne: '', vzacne: 'vzácná barva', trpytiva: 'třpytivá, super vzácná', vzor: 'výjimečný vzor' };
    // Řádek o barvě v info o tvorovi (Soví les, Hnízdo › Víc): dospělý ustálenou barvu, mladší tajemnou nápovědu, kam to směřuje
    const colorLine = (c) => {
        const info = Nest.colorInfo(c);
        if (!info) return '';
        if (info.col) {
            const extra = TIER_WORD[info.tier];
            return `<p data-nest-color="${info.col}" class="flex flex-wrap items-center gap-x-1.5 text-[12.5px] font-bold leading-snug text-slate-600 dark:text-slate-300">${swatch(info.col)}<span>Barva: <b class="${SHINY.includes(info.tier) ? 'hn-super-text' : ''}">${esc(Nest.COLORS[info.col].name)}</b>${extra ? ` · ${esc(extra)}` : ''}</span></p>`;
        }
        return `<p data-nest-color-hint="${info.lean || ''}" class="flex items-start gap-1.5 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300"><span class="hn-swatch hn-swatch-mystery mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[9px] font-black" aria-hidden="true">?</span><span>${esc(info.text)}</span></p>`;
    };
    // Karta Pamlsky v Tržnici: velké řádky, ať je na první pohled jasné, co pamlsek dělá (cls = třídy tlačítek a nápovědy z nest-ui.js)
    const treatsTab = (bal, cls) => {
        const rows = Nest.TREAT_IDS.map(id => {
            const item = Nest.ITEMS[id];
            const afford = bal.feathers >= item.price;
            const tones = Object.keys(item.tone);
            return `<button type="button" data-action="nest-buy" data-item="${id}" data-treat="${id}" ${afford ? '' : 'aria-disabled="true"'} aria-label="${esc(`${item.name}, ${item.price} peříček. ${item.note} Máš ${bal.items[id] || 0}`)}" class="hn-panel relative flex min-h-0 flex-1 items-center gap-2 rounded-2xl px-2.5 py-1 text-left ${afford ? '' : 'opacity-60'}">
                <span class="relative shrink-0">${img(Nest.itemArt(id), 'h-11 w-11 object-contain short:h-9 short:w-9')}${bal.items[id] ? `<span data-item-count class="hn-badge absolute -bottom-1 -right-1.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9px] font-black leading-[1.15rem] tabular-nums">${bal.items[id] > 99 ? '99+' : bal.items[id]}</span>` : ''}</span>
                <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13.5px] font-black leading-tight">${esc(item.name)}</span><span class="hn-ink-2 flex flex-wrap items-center gap-1 text-[11px] font-semibold leading-tight">${tones.map(col => swatch(col, 'h-3 w-3')).join('')}<span>${esc(item.note.replace(/^Barevný pamlsek: /, ''))}</span></span></span>
                <span class="flex shrink-0 items-center gap-0.5 text-[12px] font-black tabular-nums text-gold-700 dark:text-gold-300">${cls.feather}${item.price}</span>
            </button>`;
        }).join('');
        return `<div data-treats class="flex min-h-0 flex-1 flex-col gap-1.5">${rows}</div>
            <p class="${cls.hint}">Pamlsek nakrmí jako jiné jídlo. Super vzácnému tvorovi od mláděte do dospívání postrčí barvu, která se ukáže v dospělosti (počítá se jeden za den). Sovám jen chutná.</p>`;
    };
    // Okno Album: počítadlo a mřížka druh × barva. Co hráč měl (i vypuštěné a ve vzpomínkách), je v barvě; zbytek jako silueta
    // s otazníkem. Neznámý druh nemá jméno, třpytivá a vzory bez jména („Tajemná“), ať zůstane překvapení.
    const albumHtml = (state) => {
        const data = Nest.album(state);
        const pct = data.total ? Math.round(data.have / data.total * 100) : 0;
        const tile = (sp, col, got, seen) => {
            const look = col === 'puvodni' ? sp : `${sp}~${col}`;
            const name = Nest.hasColors(sp) ? Nest.COLORS[col].name : 'Původní';
            const secret = !got && SHINY.includes(Nest.COLORS[col].tier);
            const label = got ? name : secret ? 'Tajemná' : name;
            const who = seen ? Nest.SPECIES[sp].short : 'Neznámý tvor';
            return `<div data-album-tile="${sp}|${col}"${got ? ' data-got' : ''} class="hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1 text-center" aria-label="${esc(`${who}: ${got ? name : `${label}, zatím chybí`}`)}" role="img">
                <span class="relative block h-11 w-11">${got ? img(Nest.owlArt(look, 5), 'absolute inset-0 h-full w-full object-contain') + sparkle(look) : `${img(Nest.owlArt(sp, 5), 'hn-silhouette absolute inset-0 h-full w-full object-contain')}<span class="hn-ink-2 absolute inset-0 flex items-center justify-center text-[17px] font-black">?</span>`}</span>
                <span class="${got ? 'hn-ink' : 'hn-ink-2'} block w-full wrap-anywhere hyphens-auto text-[9.5px] font-black leading-[1.1]" lang="cs">${esc(label)}</span>
            </div>`;
        };
        const owls = data.list.filter(item => !Nest.hasColors(item.sp));
        const creatures = data.list.filter(item => Nest.hasColors(item.sp));
        const owlHave = owls.filter(item => item.colors[0].got).length;
        const section = (title, count, inner) => `<section class="flex flex-col gap-1.5"><h3 class="hn-ink flex items-baseline justify-between gap-2 px-0.5 text-[13px] font-black"><span>${esc(title)}</span><span class="hn-ink-2 text-[11.5px] tabular-nums">${count}</span></h3>${inner}</section>`;
        const owlGrid = `<div class="grid grid-cols-4 gap-1">${owls.map(item => {
            const got = item.colors[0].got;
            return `<div data-album-tile="${item.sp}|puvodni"${got ? ' data-got' : ''} role="img" aria-label="${esc(got ? Nest.SPECIES[item.sp].name : 'Neznámá sova, zatím chybí')}" class="hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1 text-center">
                <span class="relative block h-11 w-11">${got ? img(Nest.owlArt(item.sp, 5), 'absolute inset-0 h-full w-full object-contain') : `${img(Nest.owlArt(item.sp, 5), 'hn-silhouette absolute inset-0 h-full w-full object-contain')}<span class="hn-ink-2 absolute inset-0 flex items-center justify-center text-[17px] font-black">?</span>`}</span>
                <span class="${got ? 'hn-ink' : 'hn-ink-2'} block w-full wrap-anywhere hyphens-auto text-[9.5px] font-black leading-[1.1]" lang="cs">${esc(got ? Nest.SPECIES[item.sp].short : '???')}</span>
            </div>`;
        }).join('')}</div>`;
        const creatureRows = creatures.map(item => {
            const have = item.colors.filter(col => col.got).length;
            return `<div data-album-species="${item.sp}" class="flex flex-col gap-1">
                <p class="flex items-baseline justify-between gap-2 px-0.5 text-[12px] font-black"><span class="${item.seen ? 'hn-ink' : 'hn-ink-2'}">${esc(item.seen ? Nest.SPECIES[item.sp].name : 'Neznámý tvor')}</span><span class="hn-ink-2 text-[11px] tabular-nums">${have}/${item.colors.length}</span></p>
                <div class="grid grid-cols-4 gap-1">${item.colors.map(col => tile(item.sp, col.id, col.got, item.seen)).join('')}</div>
            </div>`;
        }).join('');
        return `<div data-nest-album class="flex flex-col gap-3">
            <div class="hn-panel flex flex-col gap-1.5 rounded-2xl px-3 py-2">
                <p class="hn-ink flex items-baseline justify-between gap-2 text-[14px] font-black"><span>Sbírka</span><span data-album-count class="tabular-nums">${data.have}/${data.total}</span></p>
                <progress class="hn-progress block h-2 w-full" max="${data.total}" value="${data.have}" aria-label="${esc(`Sbírka: ${data.have} z ${data.total} (${pct} %)`)}"></progress>
                <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Tvorové a barvy, které už u tebe vyrostly, i vypuštění a ti ve vzpomínkách. Barva se ukáže v dospělosti, sovy mají jen jednu.</p>
            </div>
            ${section('Super vzácní tvorové', `${creatures.reduce((s, item) => s + item.colors.filter(col => col.got).length, 0)}/${creatures.reduce((s, item) => s + item.colors.length, 0)}`, creatureRows)}
            ${section('Sovy', `${owlHave}/${owls.length}`, owlGrid)}
        </div>`;
    };
    return { sparkle, isShiny, swatch, colorLine, treatsTab, albumHtml };
});
