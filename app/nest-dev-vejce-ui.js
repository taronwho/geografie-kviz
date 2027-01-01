// Hnízdo: okno Vývojář, část pro vejce a mřížky obrázků (docs/sovicka/95-okno-vyvojar.md). nest-dev-ui.js volá create(ctx) a skládá
// z ní záložku Vejce (skutečná vejce druhů, nabarvená, super vzácná a sváteční) a mřížku druhů na záložce Tvor. Seznamy se berou
// z Nest (REAL_IDS, EGG_SHAPES, EGG_COLORS, READY_IDS), takže nový druh nebo vejce přibude samo. Klepnutí na dlaždici jen označí výběr
// na místě (okno se nekreslí znovu), přidání obstarají tlačítka Do hnízda a Do skladu v liště dole. Mřížku, hledání a skupiny má
// společné se skládačkou Od Mudrlanta v nest-mrizka-ui.js, barvy vajec doplní tint() z nest-ui.js. Druh se tu prozradit smí (jen
// vývojářský režim). Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./nest-mrizka-ui.js') : root.MudrlantNestMrizkaUi);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDevVejceUi = api;
})(typeof self !== 'undefined' ? self : this, (Mrizka) => {
    'use strict';
    const { plain, realGroups, paintGroups, superGroups, seasonGroups, speciesGroups } = Mrizka;
    // Co přidávám: [klíč, název, krátká věta pod přepínačem ('' = název stačí)]
    const KINDS = [
        ['real', 'Skutečná vejce druhů', ''],
        ['paint', 'Nabarvená vejce', 'Starší typ vejce, jen vzor a barva.'],
        ['super', 'Super vzácná vejce', 'Vejce jde rovnou do Tajemného hnízda nebo tůňky.'],
        ['season', 'Sváteční vejce', 'Vánoční vejce jde rovnou do krmítka.']
    ];
    // Jak skutečné vejce převzít (Nest.devEgg look)
    const LOOKS = [['okno', 'Okno převzetí'], ['prirodni', 'Přírodní'], ['nater', 'Náhodný nátěr']];
    const api = { KINDS, LOOKS, plain, realGroups, paintGroups, superGroups, seasonGroups, speciesGroups };
    api.create = (ctx) => {
        const { eggImg, esc, h, Nest, now, tint } = ctx;
        // Výběr vydrží po použití nástroje i po zavření okna (do konce relace)
        const form = { kind: 'real', real: Nest.REAL_IDS[0], look: 'okno', s: 'ovalne-kropenate', c: 'modra', sp: '', super: 'supinate', season: 'vanocni' };
        const first = (groups) => (groups.find(g => g.items.length) || { items: [{ id: '' }] }).items[0].id;
        const mrizka = Mrizka.create({ eggImg, esc, h, Nest });
        const { filter, find, grid, lazy, press, radio } = mrizka;
        const paintPic = (s) => mrizka.paintPic(s, form.c);

        // ----- Záložka Vejce -----
        const field = { real: 'real', paint: 's', super: 'super', season: 'season' };
        const attrs = (id) => `data-dev-egg="${esc(id)}"`;
        const GRIDS = {
            real: () => grid('real', realGroups(Nest), attrs, mrizka.realPic, { cls: 'hn-dev-egg', find: 'Hledat druh' }),
            paint: () => grid('paint', paintGroups(Nest), attrs, paintPic, { cols: 'grid-cols-6', cls: 'hn-dev-bare' }),
            super: () => grid('super', superGroups(Nest, true), attrs, mrizka.ownPic, { cls: 'hn-dev-egg', find: 'Hledat tvora nebo vejce' }),
            season: () => grid('season', seasonGroups(Nest), attrs, mrizka.ownPic, { cols: 'grid-cols-2', cls: 'hn-dev-egg' })
        };
        // Co je vybrané: obrázek, název a druhý řádek do lišty
        const chosen = () => {
            if (form.kind === 'real') return { pic: mrizka.realPic(form.real), name: Nest.SPECIES[form.real].name, sub: Nest.EGG_TIERS[Nest.SPECIES[form.real].tier] };
            if (form.kind === 'paint') return { pic: paintPic(form.s), name: `${Nest.EGG_COLORS[form.c]}, ${Nest.eggLookName(form.s).toLowerCase()}`, sub: Nest.EGG_TIERS[Nest.EGG_SHAPES[form.s].tier] };
            const s = form[form.kind];
            return { pic: mrizka.ownPic(s), name: Nest.EGG_SHAPES[s].name, sub: `Vylíhne se: ${Nest.SPECIES[Nest.EGG_SHAPES[s].sp].short}` };
        };
        const colorRow = () => mrizka.colorRow('data-dev-color', form.c);
        const eggHtml = () => {
            // Vejce, které mezitím z nabídky zmizelo, nahradí první
            for (const [key, groups] of [['real', realGroups], ['super', superGroups], ['season', seasonGroups]]) if (!groups(Nest, true).some(g => g.items.some(x => x.id === form[key]))) form[key] = first(groups(Nest, true));
            const kind = KINDS.find(([id]) => id === form.kind);
            const species = form.kind !== 'paint' ? '' : `<label class="flex items-center gap-2 text-[12px] font-bold text-slate-600 dark:text-slate-300"><span class="shrink-0">Vylíhne se</span><select data-dev-field="sp" class="${h.field} flex-1 px-2">${h.opt('', 'podle vejce', form.sp)}${speciesGroups(Nest, true).map(g => `<optgroup label="${esc(g.title)}">${g.items.map(x => h.opt(x.id, x.name, form.sp)).join('')}</optgroup>`).join('')}</select></label>`;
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
            if (search) { find[search.dataset.devSearch] = search.value; filter(scope, search.dataset.devSearch); return true; }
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
        const speciesHtml = () => grid('species', speciesGroups(Nest, true), sp => `data-nest-dev="species" data-value="${esc(sp)}"`, sp => lazy(Nest.owlArt(sp, 5)), { find: 'Hledat tvora' });
        const syncSpecies = (scope, sp) => { const box = scope.querySelector('[data-dev-keep="species"]'); if (box) { press(box, sp); filter(scope, 'species'); } };

        return { add, click, eggHtml, form, input, speciesHtml, sync, syncSpecies };
    };
    return api;
});
