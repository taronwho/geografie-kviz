// Hnízdo: obyvatelé Sovího lesa a krajiny na jednom místě, část ovladače nest-ui.js (docs/sovicka/203-sovi-les-ovladani.md).
// Řádek popsaných tlačítek pod obrazem (Dárky vezme všechny naráz, Obyvatelé, Vzpomínky) a okno Obyvatelé, ze kterého se jde
// rovnou k tvorovi. createController v nest-ui.js volá create(ctx). Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestObyvateleUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const create = (ctx) => {
        const { ART, BTN, BTN_SOFT, current, deps, dialog, esc, img, load, Nest, plural, save, sound, step, thumb, today } = ctx;
        const ready = (state) => Nest.forest(state).filter(id => Nest.giftReady(state, id, today()));
        const barHtml = (state) => {
            const gifts = ready(state).length;
            const small = `${BTN_SOFT} min-w-0 flex-1 !gap-1 !px-1.5 text-[12.5px]`;
            return `<div data-forest-bar class="flex shrink-0 gap-1.5">
                ${gifts ? `<button type="button" data-action="nest-gifts-all" data-gifts="${gifts}" aria-label="Vzít všechny dárky: ${gifts}" class="${BTN} min-w-0 flex-1 !gap-1 !px-1.5 text-[12.5px]">${img(`${ART}/darek-od-sovy.webp`, 'h-6 w-6 -my-1 object-contain')}Dárky ${gifts}</button>` : ''}
                <button type="button" data-action="nest-folk" class="${small}"><i data-lucide="users" class="h-4 w-4 shrink-0"></i>Obyvatelé</button>
                <button type="button" data-action="nest-memories" class="${small}"><i data-lucide="feather" class="h-4 w-4 shrink-0"></i>Vzpomínky</button>
            </div>`;
        };
        // Všechny dnešní dárky naráz, ať je tvor kdekoli v krajině
        const claimAll = () => {
            let state = load();
            const items = {};
            let feathers = 0;
            let count = 0;
            for (const id of ready(state)) {
                const result = Nest.claimGift(state, id, today());
                if (!result.ok) continue;
                state = result.state;
                count++;
                const g = result.grant || {};
                feathers += g.f || 0;
                for (const [item, n] of Object.entries(g.i || {})) items[item] = (items[item] || 0) + n;
            }
            if (!count) { deps.showToast('Dnešní dárky už máš.'); return; }
            save(state);
            const got = [feathers ? plural(feathers, 'peříčko', 'peříčka', 'peříček') : '', ...Object.entries(items).map(([id, n]) => `${Nest.ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`)].filter(Boolean);
            deps.showToast(`${plural(count, 'dárek', 'dárky', 'dárků')}: ${got.join(', ')}`);
            sound('pirka');
            ctx.render();
        };
        const row = (state, id, find) => {
            const c = state.c[id];
            const tags = [
                Nest.giftReady(state, id, today()) ? 'má dárek' : '',
                find && find.id === id ? 'něco našel' : '',
                Nest.wisdomReady(state, id, today()) ? 'může se učit' : ''
            ].filter(Boolean);
            return `<button type="button" data-folk-go="${esc(id)}" class="hn-panel flex min-h-[3rem] w-full min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left active:scale-[0.98]">
                ${thumb(c, 'h-10 w-10 shrink-0', 'stastne')}
                <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13.5px] font-black leading-tight">${esc(c.name || Nest.SPECIES[c.sp].short)} <span class="hn-ink-2 font-bold">· ${esc(Nest.SPECIES[c.sp].short)}</span></span>
                ${tags.length ? `<span data-folk-tags class="hn-accent block text-[11.5px] font-bold leading-tight">${esc(tags.join(', ').replace(/^./, x => x.toUpperCase()))}</span>` : ''}</span>
                <i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`;
        };
        // Seznam podle míst. Klepnutí okno zavře a kamera letí přímo k tvorovi
        const openFolk = () => {
            const state = current();
            const find = Nest.forestFind(state, today());
            const groups = Nest.krajList(state).filter(k => k.n);
            dialog('Obyvatelé', groups.length ? `<div data-folk class="flex flex-col gap-3">${groups.map(k => `
                <section class="flex flex-col gap-1.5"><h3 class="hn-ink-2 px-0.5 text-[12px] font-black">${esc(Nest.Kraje.KRAJE[k.id].name)} · ${k.n}</h3>
                ${Nest.forest(state, k.id).map(id => row(state, id, find)).join('')}</section>`).join('')}</div>`
                : '<p class="text-[13.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Zatím tu nikdo nebydlí. Dospělého tvora sem pošleš z hnízda.</p>', (event) => {
                const go = event.target.closest('[data-folk-go]');
                if (!go) return;
                deps.closeDialog();
                ctx.visit(go.dataset.folkGo);
            });
            step('obyvatele', openFolk);
        };
        return { barHtml, claimAll, openFolk, ready };
    };
    return { create };
});
