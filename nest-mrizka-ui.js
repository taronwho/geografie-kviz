// Hnízdo: mřížka obrázků k výběru (docs/sovicka/95-okno-vyvojar.md a 34b-mudrlant.md), společná pro okno Vývojář (nest-dev-vejce-ui.js)
// a skládačku Od Mudrlanta (nest-mudrlant-vyber-ui.js). Skupiny vajec a druhů se berou z Nest (REAL_IDS, EGG_SHAPES, READY_IDS), takže
// nový druh nebo vejce přibude samo. Dlaždice má obrázek a název, obrázky se načítají líně (mimo obrazovku se dlaždice ani nekreslí),
// hledání nevnímá háčky, čárky ani velká písmena a dlaždice schovává na místě. Obsluhu klepnutí má okno, které mřížku ukazuje.
// Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestMrizkaUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Hledání bez ohledu na háčky, čárky a velká písmena
    const plain = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

    // Skupiny pro mřížky: [{ title, items: [{ id, name, label }] }] (čistá data, hlídá tests/nest-dev-ui.test.js)
    const realGroups = (Nest) => [['bezne', 'Běžné druhy'], ['vzacne', 'Vzácné druhy']].map(([tier, title]) => ({
        title, items: Nest.REAL_IDS.filter(sp => Nest.READY_IDS.includes(sp) && Nest.SPECIES[sp].tier === tier).map(sp => ({ id: sp, name: Nest.SPECIES[sp].name, label: Nest.SPECIES[sp].short }))
    }));
    const paintGroups = (Nest) => [['bezne', 'Běžná, hladká'], ['vzacne', 'Vzácná, se vzorem']].map(([tier, title]) => ({
        title, items: Object.keys(Nest.EGG_SHAPES).filter(s => Nest.EGG_SHAPES[s].tier === tier && !Nest.EGG_SHAPES[s].sp).map(s => ({ id: s, name: Nest.eggLookName(s), label: '' }))
    }));
    const eggItem = (Nest, s, label) => ({ id: s, name: `${Nest.EGG_SHAPES[s].name}, ${Nest.SPECIES[Nest.EGG_SHAPES[s].sp].name}`, label });
    // Starší vejce bezobratlých (old) už nepadají, proto tu nejsou
    const superIds = (Nest) => Object.keys(Nest.EGG_SHAPES).filter(s => Nest.EGG_SHAPES[s].tier === 'super' && !Nest.EGG_SHAPES[s].old);
    // divine = i božská vejce (jen okno Vývojář, Mudrlant je nedaruje)
    const superGroups = (Nest, divine = false) => [[false, 'Super vzácní tvorové'], [true, 'Legendární tvorové'], ...(divine ? [['bozske', 'Božští tvorové']] : [])].map(([legend, title]) => ({
        title, items: superIds(Nest).filter(s => !Nest.EGG_SHAPES[s].season && (Nest.EGG_SHAPES[s].divine ? 'bozske' : Boolean(Nest.EGG_SHAPES[s].legend)) === legend).map(s => eggItem(Nest, s, Nest.SPECIES[Nest.EGG_SHAPES[s].sp].short))
    }));
    const seasonGroups = (Nest) => [{ title: '', items: superIds(Nest).filter(s => Nest.EGG_SHAPES[s].season).map(s => eggItem(Nest, s, Nest.EGG_SHAPES[s].name)) }];
    // Všechny druhy tvorů
    const speciesGroups = (Nest, divine = false) => {
        const legends = new Set(superIds(Nest).filter(s => Nest.EGG_SHAPES[s].legend).flatMap(s => Nest.eggSps(s)));
        return [['Běžní', sp => Nest.SPECIES[sp].tier === 'bezne'], ['Vzácní', sp => Nest.SPECIES[sp].tier === 'vzacne'],
            ['Super vzácní', sp => Nest.SPECIES[sp].tier === 'super' && !legends.has(sp) && !Nest.isDivineSp(sp)], ['Legendární', sp => legends.has(sp)], ...(divine ? [['Božští', sp => Nest.isDivineSp(sp)]] : [])].map(([title, fits]) => ({
            title, items: Nest.READY_IDS.filter(fits).map(sp => ({ id: sp, name: Nest.SPECIES[sp].name, label: Nest.SPECIES[sp].short }))
        }));
    };

    // ctx = { esc, h: { field, title, hint } (třídy pole, nadpisu skupiny a drobného textu), Nest, eggImg }; find = { klíč mřížky: hledané slovo }
    const create = (ctx) => {
        const { eggImg, esc, h, Nest } = ctx;
        const find = {};
        const lazy = (src) => `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" draggable="false" class="absolute inset-0 h-full w-full object-contain">`;
        // Obrázky k výběru: skutečné vejce druhu, vejce s vlastním obrázkem (super vzácná a sváteční) a nabarvené vejce v barvě c
        const realPic = (sp) => lazy(`${Nest.ART}/vejce-prirodni-${sp}.webp`);
        const ownPic = (s) => lazy(Nest.eggArt(s));
        const paintPic = (s, c) => eggImg({ s, c }, 'absolute inset-0 h-full w-full').replace(/<img /g, '<img loading="lazy" ');

        // Mřížka: skupiny s nadpisem, hledání (find = popis pole) schová dlaždice, které neodpovídají. attrs(id) = atributy dlaždice,
        // pic(id) = obrázek, current = vybraná dlaždice, scroll = atributy a třídy obalu (mřížka se posouvá sama uvnitř okna)
        const tile = (item, attrs, pic, cls, current) => `<button type="button" ${attrs(item.id)} data-dev-tile="${esc(item.id)}" data-dev-find="${esc(plain(`${item.name} ${item.label}`))}" aria-pressed="${item.id === current}" aria-label="${esc(item.name)}" class="hn-dev-tile ${cls}"><span data-dev-pic class="hn-dev-pic">${pic(item.id)}</span>${item.label ? `<span class="hn-dev-name">${esc(item.label)}</span>` : ''}</button>`;
        const searchHtml = (key, label) => `<input type="search" id="mrizka-${key}" data-dev-search="${key}" value="${esc(find[key] || '')}" placeholder="${esc(label)}" aria-label="${esc(label)}" autocomplete="off" enterkeyhint="search" class="${h.field} w-full px-3">`;
        const grid = (key, groups, attrs, pic, { cols = 'grid-cols-4', cls = '', find: search = '', current = null, box = '', boxCls = '' } = {}) => `
            ${search ? searchHtml(key, search) : ''}
            <div data-dev-keep="${key}" ${box} class="flex flex-col gap-1.5 ${boxCls}">${groups.filter(g => g.items.length).map(g => `<div data-dev-group>
                ${g.title ? `<h3 class="${h.title}">${esc(g.title)} <span data-dev-count class="tabular-nums">${g.items.length}</span></h3>` : ''}
                <div class="grid ${g.cols || cols} gap-1.5">${g.items.map(item => tile(item, attrs, g.pic || pic, g.cls === undefined ? cls : g.cls, current)).join('')}</div></div>`).join('')}
                <p data-dev-none hidden class="${h.hint} py-3 text-center">Nic takového tu není. Zkus jiné slovo.</p></div>`;
        const filter = (scope, key) => {
            const box = scope.querySelector(`[data-dev-keep="${key}"]`);
            if (!box) return;
            const words = plain(find[key] || '').split(/\s+/).filter(Boolean);
            let all = 0;
            box.querySelectorAll('[data-dev-group]').forEach(group => {
                let n = 0;
                group.querySelectorAll('[data-dev-tile]').forEach(el => { const on = words.every(word => el.dataset.devFind.includes(word)); el.hidden = !on; if (on) n++; });
                group.hidden = !n;
                const count = group.querySelector('[data-dev-count]');
                if (count) count.textContent = String(n);
                all += n;
            });
            box.querySelector('[data-dev-none]').hidden = all > 0;
        };
        const press = (box, id) => box.querySelectorAll('[data-dev-tile]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.devTile === id)));
        const radio = (attr, list, value, label, cls) => `<div role="radiogroup" aria-label="${esc(label)}" class="grid gap-1 ${cls}">${list.map(([id, text]) => `<button type="button" role="radio" ${attr}="${id}" aria-checked="${id === value}" class="hn-dev-radio">${esc(text)}</button>`).join('')}</div>`;
        // Barvy vejce jako kolečka v jednom řádku
        const colorRow = (attr, value) => `<div role="radiogroup" aria-label="Barva vejce" class="grid grid-cols-8 gap-0.5">${Object.entries(Nest.EGG_COLORS).map(([c, name]) => `<button type="button" role="radio" ${attr}="${c}" aria-checked="${c === value}" aria-label="${esc(name)}" class="hn-dev-dot"><span data-fx-color="${esc(Nest.EGG_TINTS[c][0])}"></span></button>`).join('')}</div>`;
        return { colorRow, filter, find, grid, lazy, ownPic, paintPic, press, radio, realPic, searchHtml, tile };
    };
    return { create, paintGroups, plain, realGroups, seasonGroups, speciesGroups, superGroups };
});
