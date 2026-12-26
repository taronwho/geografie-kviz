// Hnízdo: ochrana série a pomůcky v dárku od Mudrlanta (schéma 105, docs/sovicka/34b-mudrlant.md a 34c-rozbaleni-darku.md), část ovladače
// nest-ui.js. HTML bez stavu: dlaždice pomůcek v rozbaleném balíčku a v Obsahu balíčku, velký obrázek samotné pomůcky v okně rozbalení,
// věta místo Přijmout, když se z dárku teď nevejde nic, zbytek dárku v Dárcích a věta o tom, co se nevešlo a zůstalo tam. Druhy, názvy, stropy a texty má
// nest-pomucky.js (Nest.POMUCKY). Obsluhu klepnutí mají nest-burza-ui.js a nest-mudrlant-ui.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPomuckyUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const picHtml = (h, id, cls) => h.img(h.Nest.pomuckaArt(id), `${cls} object-contain`);
    // [[druh, počet]] v pevném pořadí
    const listOf = (Nest, u) => Nest.POMUCKA_IDS.filter(id => u && u[id] > 0).map(id => [id, u[id]]);
    // Dlaždice do rozbaleného balíčku (tile jako v nest-balicek-ui.js)
    const tiles = (h, u, tile) => listOf(h.Nest, u).map(([id, n]) => tile(picHtml(h, id, 'h-9 w-9'), n, h.Nest.POMUCKY[id].name, `data-box-tile="tool" data-box-tool="${id}"`));
    // Řádky do seznamu Obsah balíčku (tvar jako entries v nest-balicek-obsah-ui.js)
    const entries = (h, u) => listOf(h.Nest, u).map(([id, n]) => ({ kind: 'tool', key: id, n, name: h.Nest.POMUCKY[id].name, sub: h.Nest.POMUCKY[id].what, pic: (cls) => picHtml(h, id, cls) }));
    // Dárek teď nejde přijmout, protože se z něj nevejde nic: věta proč a že počká (jinak prázdné)
    const waitHtml = (h, row) => {
        const text = row && row.stuck === true ? h.Nest.pomuckyWait(row.full) : '';
        return text ? `<p data-gift-full class="hn-ink-2 flex items-center px-1 text-[11.5px] font-semibold leading-snug">${h.esc(text)}</p>` : '';
    };
    // Zbytek dřív rozbaleného dárku v Dárcích (rest): žádné překvapení, ale jméno, obrázek a co s ním. Odmítnout nemá, jen by o něj hráč
    // přišel, a dokud na něj není místo, nemá ani Přijmout (button = hotové tlačítko)
    const isRest = (row) => Boolean(row && row.system === true && row.rest === true);
    const restHtml = (h, row, button = '') => {
        const box = h.Nest.boxOf(row.payload);
        const v = box ? h.Nest.pomuckyRest(box.u, row.stuck === true) : null;
        if (!v) return '';
        return `<div data-gift-item="${h.esc(row.id)}" data-gift-kind="in" data-gift-system data-gift-rest class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    <div class="flex items-center gap-2.5">${picHtml(h, v.art, 'h-12 w-12 shrink-0')}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${h.esc(v.title)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">Zbytek rozbaleného dárku od Mudrlanta</span></span></div>
                    <p data-gift-rest-text class="hn-ink-2 wrap-anywhere px-1 text-[12px] font-semibold leading-snug">${h.esc(`${v.what ? `${v.what} ` : ''}${v.text}`)}</p>
                    ${row.stuck === true ? '' : button}
                </div>`;
    };
    // Co se z rozbaleného dárku nevešlo (u = obsah zbytku, který čeká v Dárcích)
    const leftHtml = (h, u) => {
        const text = h.Nest.pomuckyLeft(u);
        return text ? `<p data-box-left class="hn-unwrap-line hn-ink-2 flex items-center justify-center gap-1.5 px-1 text-[12px] font-bold leading-snug"><i data-lucide="clock" class="h-4 w-4 shrink-0"></i><span>${h.esc(text)}</span></p>` : '';
    };
    // Samotná pomůcka v okně rozbalení: velký obrázek (víc kusů se štítkem počtu), název a co dělá
    const soloHtml = (h, id, n) => {
        const t = h.Nest.POMUCKY[id];
        const count = n > 1 ? `<span class="hn-chip absolute right-0 top-1 rounded-full px-2.5 py-0.5 text-[16px] font-black tabular-nums">${n}×</span>` : '';
        return `<div data-box-tile="tool" data-box-tool="${id}" class="hn-unwrap-pop relative mx-auto flex h-36 w-36 items-center justify-center"><span class="hn-unwrap-eggglow absolute inset-0 rounded-full" aria-hidden="true"></span>${picHtml(h, id, 'relative h-32 w-32')}${count}</div>
                <p data-unwrap-what class="hn-unwrap-line hn-ink wrap-anywhere text-center text-[16px] font-black leading-tight">${h.esc(t.name)}</p>
                <p data-unwrap-sub class="hn-unwrap-line hn-ink-2 text-center text-[12.5px] font-semibold leading-snug">${h.esc(t.what)}</p>`;
    };
    return { entries, isRest, leftHtml, picHtml, restHtml, soloHtml, tiles, waitHtml };
});
