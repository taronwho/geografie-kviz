// Hnízdo: okno Vývojář, část pro vejce a mřížky obrázků (docs/sovicka/95-okno-vyvojar.md). nest-dev-ui.js volá create(ctx) a skládá
// z ní záložku Vejce (skutečná vejce druhů, nabarvená, super vzácná a sváteční) a mřížku druhů na záložce Tvor. Seznamy se berou
// z Nest (REAL_IDS, EGG_SHAPES, EGG_COLORS, READY_IDS), takže nový druh nebo vejce přibude samo. Klepnutí na dlaždici jen označí výběr
// na místě (okno se nekreslí znovu), přidání obstarají tlačítka Do hnízda a Do skladu v liště dole. Obrázky se načítají líně, barvy
// vajec doplní tint() z nest-ui.js. Druh se tu prozradit smí (jen vývojářský režim). Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDevVejceUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Co přidávám: [klíč, název, krátká věta pod přepínačem ('' = název stačí)]
    const KINDS = [
        ['real', 'Skutečná vejce druhů', ''],
        ['paint', 'Nabarvená vejce', 'Starší typ vejce, jen vzor a barva.'],
        ['super', 'Super vzácná vejce', 'Vejce jde rovnou do domova svého tvora.'],
        ['season', 'Sváteční vejce', 'Vánoční vejce jde rovnou do krmítka.']
    ];
    // Jak skutečné vejce převzít (Nest.devEgg look)
    const LOOKS = [['okno', 'Okno převzetí'], ['prirodni', 'Přírodní'], ['nater', 'Náhodný nátěr']];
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
    const superGroups = (Nest) => [[false, 'Super vzácní tvorové'], [true, 'Legendární tvorové']].map(([legend, title]) => ({
        title, items: superIds(Nest).filter(s => !Nest.EGG_SHAPES[s].season && Boolean(Nest.EGG_SHAPES[s].legend) === legend).map(s => eggItem(Nest, s, Nest.SPECIES[Nest.EGG_SHAPES[s].sp].short))
    }));
    const seasonGroups = (Nest) => [{ title: '', items: superIds(Nest).filter(s => Nest.EGG_SHAPES[s].season).map(s => eggItem(Nest, s, Nest.EGG_SHAPES[s].name)) }];
    // Všechny druhy na záložku Tvor
    const speciesGroups = (Nest) => {
        const legends = new Set(superIds(Nest).filter(s => Nest.EGG_SHAPES[s].legend).map(s => Nest.EGG_SHAPES[s].sp));
        return [['Běžní', sp => Nest.SPECIES[sp].tier === 'bezne'], ['Vzácní', sp => Nest.SPECIES[sp].tier === 'vzacne'],
            ['Super vzácní', sp => Nest.SPECIES[sp].tier === 'super' && !legends.has(sp)], ['Legendární', sp => legends.has(sp)]].map(([title, fits]) => ({
            title, items: Nest.READY_IDS.filter(fits).map(sp => ({ id: sp, name: Nest.SPECIES[sp].name, label: Nest.SPECIES[sp].short }))
        }));
    };

    const api = { KINDS, LOOKS, plain, realGroups, paintGroups, superGroups, seasonGroups, speciesGroups };
    api.create = (ctx) => {
        const { eggImg, esc, h, Nest, now, tint } = ctx;
        // Výběr vydrží po použití nástroje i po zavření okna (do konce relace)
        const form = { kind: 'real', real: Nest.REAL_IDS[0], look: 'okno', s: 'ovalne-kropenate', c: 'modra', sp: '', super: 'supinate', season: 'vanocni', find: {} };
        const first = (groups) => (groups.find(g => g.items.length) || { items: [{ id: '' }] }).items[0].id;
        const lazy = (src) => `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" draggable="false" class="absolute inset-0 h-full w-full object-contain">`;
        const paintPic = (s) => eggImg({ s, c: form.c }, 'absolute inset-0 h-full w-full').replace(/<img /g, '<img loading="lazy" ');

        // ----- Mřížka obrázků: skupiny s nadpisem, hledání (find = klíč) schová dlaždice, které neodpovídají. attrs(id) = atributy
        // dlaždice, pic(id) = obrázek. Uzel s data-dev-keep nest-dev-ui.js při překreslení okna zachová, takže obrázky neblikají. -----
        const tile = (item, attrs, pic, cls) => `<button type="button" ${attrs(item.id)} data-dev-tile="${esc(item.id)}" data-dev-find="${esc(plain(`${item.name} ${item.label}`))}" aria-pressed="false" aria-label="${esc(item.name)}" class="hn-dev-tile ${cls}"><span data-dev-pic class="hn-dev-pic">${pic(item.id)}</span>${item.label ? `<span class="hn-dev-name">${esc(item.label)}</span>` : ''}</button>`;
        const grid = (key, groups, attrs, pic, { cols = 'grid-cols-4', cls = '', find = '' } = {}) => `
            ${find ? `<input type="search" data-dev-search="${key}" value="${esc(form.find[key] || '')}" placeholder="${esc(find)}" aria-label="${esc(find)}" autocomplete="off" enterkeyhint="search" class="${h.field} w-full px-3">` : ''}
            <div data-dev-keep="${key}" class="flex flex-col gap-1.5">${groups.filter(g => g.items.length).map(g => `<div data-dev-group>
                ${g.title ? `<h3 class="${h.title}">${esc(g.title)} <span data-dev-count class="tabular-nums">${g.items.length}</span></h3>` : ''}
                <div class="grid ${cols} gap-1.5">${g.items.map(item => tile(item, attrs, pic, cls)).join('')}</div></div>`).join('')}
                <p data-dev-none hidden class="${h.hint} py-3 text-center">Nic takového tu není. Zkus jiné slovo.</p></div>`;
        const filter = (scope, key) => {
            const box = scope.querySelector(`[data-dev-keep="${key}"]`);
            if (!box) return;
            const words = plain(form.find[key] || '').split(/\s+/).filter(Boolean);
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

        // ----- Záložka Vejce -----
        const field = { real: 'real', paint: 's', super: 'super', season: 'season' };
        const attrs = (id) => `data-dev-egg="${esc(id)}"`;
        const GRIDS = {
            real: () => grid('real', realGroups(Nest), attrs, sp => lazy(`${Nest.ART}/vejce-prirodni-${sp}.webp`), { cls: 'hn-dev-egg', find: 'Hledat druh' }),
            paint: () => grid('paint', paintGroups(Nest), attrs, paintPic, { cols: 'grid-cols-6', cls: 'hn-dev-bare' }),
            super: () => grid('super', superGroups(Nest), attrs, s => lazy(Nest.eggArt(s)), { cls: 'hn-dev-egg', find: 'Hledat tvora nebo vejce' }),
            season: () => grid('season', seasonGroups(Nest), attrs, s => lazy(Nest.eggArt(s)), { cols: 'grid-cols-2', cls: 'hn-dev-egg' })
        };
        // Co je vybrané: obrázek, název a druhý řádek do lišty
        const chosen = () => {
            if (form.kind === 'real') return { pic: lazy(`${Nest.ART}/vejce-prirodni-${form.real}.webp`), name: Nest.SPECIES[form.real].name, sub: Nest.EGG_TIERS[Nest.SPECIES[form.real].tier] };
            if (form.kind === 'paint') return { pic: paintPic(form.s), name: `${Nest.EGG_COLORS[form.c]}, ${Nest.eggLookName(form.s).toLowerCase()}`, sub: Nest.EGG_TIERS[Nest.EGG_SHAPES[form.s].tier] };
            const s = form[form.kind];
            return { pic: lazy(Nest.eggArt(s)), name: Nest.EGG_SHAPES[s].name, sub: `Vylíhne se: ${Nest.SPECIES[Nest.EGG_SHAPES[s].sp].short}` };
        };
        const radio = (attr, list, value, label, cls) => `<div role="radiogroup" aria-label="${esc(label)}" class="grid gap-1 ${cls}">${list.map(([id, text]) => `<button type="button" role="radio" ${attr}="${id}" aria-checked="${id === value}" class="hn-dev-radio">${esc(text)}</button>`).join('')}</div>`;
        const colorRow = () => `<div role="radiogroup" aria-label="Barva vejce" class="grid grid-cols-8 gap-0.5">${Object.entries(Nest.EGG_COLORS).map(([c, name]) => `<button type="button" role="radio" data-dev-color="${c}" aria-checked="${c === form.c}" aria-label="${esc(name)}" class="hn-dev-dot"><span data-fx-color="${esc(Nest.EGG_TINTS[c][0])}"></span></button>`).join('')}</div>`;
        const eggHtml = () => {
            // Vejce, které mezitím z nabídky zmizelo, nahradí první
            for (const [key, groups] of [['real', realGroups], ['super', superGroups], ['season', seasonGroups]]) if (!groups(Nest).some(g => g.items.some(x => x.id === form[key]))) form[key] = first(groups(Nest));
            const kind = KINDS.find(([id]) => id === form.kind);
            const species = form.kind !== 'paint' ? '' : `<label class="flex items-center gap-2 text-[12px] font-bold text-slate-600 dark:text-slate-300"><span class="shrink-0">Vylíhne se</span><select data-dev-field="sp" class="${h.field} flex-1 px-2">${h.opt('', 'podle vejce', form.sp)}${speciesGroups(Nest).map(g => `<optgroup label="${esc(g.title)}">${g.items.map(x => h.opt(x.id, x.name, form.sp)).join('')}</optgroup>`).join('')}</select></label>`;
            return `${radio('data-dev-kind', KINDS, form.kind, 'Jaké vejce přidat', 'grid-cols-2')}
                ${kind[2] ? `<p class="${h.hint}">${esc(kind[2])}</p>` : ''}
                ${species}
                ${GRIDS[form.kind]()}
                <div data-dev-bar class="hn-dev-bar">
                    <div class="flex h-9 items-center gap-2"><span data-dev-chosen-pic class="relative block h-9 w-9 shrink-0 scale-125"></span><p data-dev-chosen class="min-w-0 text-left leading-tight"></p></div>
                    ${form.kind === 'real' ? radio('data-dev-look', LOOKS, form.look, 'Jak vejce převzít', 'grid-cols-3') : form.kind === 'paint' ? colorRow() : ''}
                    <div class="grid grid-cols-2 gap-1.5">${h.button('data-nest-dev="egg"', 'Do hnízda', h.main)}${h.button('data-nest-dev="egg-store"', 'Do skladu')}</div>
                </div>`;
        };
        const syncBar = (scope) => {
            const text = scope.querySelector('[data-dev-chosen]');
            if (!text) return;
            const { pic, name, sub } = chosen();
            text.innerHTML = `<b class="block text-[13px] font-black text-slate-800 dark:text-slate-100">${esc(name)}</b><span class="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(sub)}</span>`;
            const box = scope.querySelector('[data-dev-chosen-pic]');
            box.innerHTML = pic;
            tint(box);
        };
        // Barva se změnila: mřížka vzorů v nové barvě (bez nového okna)
        const syncColor = (scope) => {
            const box = scope.querySelector('[data-dev-keep="paint"]');
            if (!box || box.dataset.color === form.c) return;
            if (box.dataset.color) box.querySelectorAll('[data-dev-tile]').forEach(el => { el.querySelector('[data-dev-pic]').innerHTML = paintPic(el.dataset.devTile); });
            box.dataset.color = form.c;
            tint(box);
        };
        // Po vykreslení okna: výběr, hledání, barva a lišta (scope = okno)
        const sync = (scope) => {
            for (const key of Object.keys(GRIDS)) {
                const box = scope.querySelector(`[data-dev-keep="${key}"]`);
                if (box) { press(box, form[field[key]]); filter(scope, key); }
            }
            syncColor(scope);
            syncBar(scope);
            tint(scope);
        };
        // Klepnutí: 'draw' = okno se má nakreslit znovu (jiný druh vajec), true = vyřízeno na místě, false = není moje
        const click = (event, scope) => {
            const at = (name) => event.target.closest(`[${name}]`);
            const check = (el) => el.parentElement.querySelectorAll('[role="radio"]').forEach(x => x.setAttribute('aria-checked', String(x === el)));
            const kind = at('data-dev-kind');
            if (kind) { if (form.kind === kind.dataset.devKind) return true; form.kind = kind.dataset.devKind; return 'draw'; }
            const egg = at('data-dev-egg');
            if (egg) { form[field[form.kind]] = egg.dataset.devEgg; press(egg.closest('[data-dev-keep]'), egg.dataset.devEgg); syncBar(scope); return true; }
            const look = at('data-dev-look');
            if (look) { form.look = look.dataset.devLook; check(look); return true; }
            const color = at('data-dev-color');
            if (color) { form.c = color.dataset.devColor; check(color); syncColor(scope); syncBar(scope); return true; }
            return false;
        };
        const input = (event, scope) => {
            const search = event.target.closest('[data-dev-search]');
            if (search) { form.find[search.dataset.devSearch] = search.value; filter(scope, search.dataset.devSearch); return true; }
            const sp = event.target.closest('[data-dev-field="sp"]');
            if (sp) { form.sp = sp.value; return true; }
            return false;
        };
        // Přidat vybrané vejce: { result, id, note, take } (take = vejce čeká na okno převzetí)
        const spec = () => (form.kind === 'real' ? { sp: form.real, re: 1, look: form.look } : form.kind === 'paint' ? { s: form.s, c: form.c, sp: form.sp } : { s: form[form.kind] });
        const add = (state, day, place, store) => {
            const result = store ? Nest.devGive(state, day, { eggs: [spec()] }, now()) : Nest.devEgg(state, day, spec(), now(), place);
            const id = result.ok ? Object.keys(result.state.c).find(key => key.startsWith('dev-') && !state.c[key]) || '' : '';
            const c = id ? result.state.c[id] : null;
            const where = !c ? '' : c.w === 'sklad' ? `ve skladu (${Nest.stored(result.state).length} z ${Nest.STORE_MAX})` : (Nest.SITE_INFO[c.w] || {}).where || 'v hnízdě';
            return { result, id, note: `${chosen().name}: vejce je ${where}`, take: Boolean(c && c.re && !c.re.v) };
        };
        // Záložka Tvor: mřížka všech druhů, klepnutí je hned nástroj (data-nest-dev="species")
        const speciesHtml = () => grid('species', speciesGroups(Nest), sp => `data-nest-dev="species" data-value="${esc(sp)}"`, sp => lazy(Nest.owlArt(sp, 5)), { find: 'Hledat tvora' });
        const syncSpecies = (scope, sp) => { const box = scope.querySelector('[data-dev-keep="species"]'); if (box) { press(box, sp); filter(scope, 'species'); } };

        return { add, click, eggHtml, form, input, speciesHtml, sync, syncSpecies };
    };
    return api;
});
