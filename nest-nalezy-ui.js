// Hnízdo: okno Vitrína nálezů, část ovladače nest-ui.js (docs/sovicka/138-nove-predmety.md). Vitrína s dvanácti místy (openVitrina, cesta
// Víc › Zásoba › Vitrína nálezů), okno jednoho nálezu s pravdivou zajímavostí a oznámení, že tvor právě něco přinesl (announce, volá
// péče v nest-pece-ui.js s výsledkem Nest.care nebo Nest.pet: nalez = { id, c, done }). Logika je v nest-nalezy.js.
// Prázdná místa jsou jen polštářky: vitrína neříká, co chybí ani kolik toho zbývá, ať nikoho nehoní.
// create(ctx): ctx dává pomocníky a kroky ovladače. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestNalezyUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const DELAY = 2200;     // až po animaci péče a přeletu peříček
    const TRIES = 600;      // jiné okno: počkat, až ho hráč zavře (asi 3 minuty)

    const ART = 'icons/hnizdo/predmet-vitrina.webp';
    // „3 nálezy“, prázdná vitrína ''
    const countText = (n, plural) => (n ? plural(n, 'nález', 'nálezy', 'nálezů') : '');
    // Věta pod vitrínou
    const underText = (view) => (view.done ? 'Vitrína je plná. Mudrlant ti za ni dal Zlatý glóbus, najdeš ho ve Výzdobě.'
        : view.have ? 'Klepni na nález a dozvíš se, co to je. Nálezy občas přinesou tvorové v den, kdy se o někoho doma postaráš.'
            : 'Zatím je prázdná. V den, kdy se o někoho doma postaráš, ti některý tvor občas přinese nález, který se nedá koupit.');

    const create = (ctx) => {
        const { BTN, BTN_SOFT, calm, deps, dialog, esc, fem, hlasy, img, load, Nest, plural, root, shortDate, thumb } = ctx;
        const step = (key, reopen) => { if (ctx.step) ctx.step(key, reopen); };
        const factHtml = (fact) => `<div data-nalez-fact class="hn-panel flex w-full items-start gap-2.5 rounded-2xl px-3 py-2.5 text-left">
            ${img('icons/topics/sova-radost.webp', 'h-10 w-10 shrink-0 object-contain')}
            <p class="hyphens-auto text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200" lang="cs"><span class="block text-[12px] font-black text-brand-700 dark:text-brand-300">Mudrlant</span>${esc(fact)}</p>
        </div>`;
        const openVitrina = () => {
            const view = Nest.nalezyView(load());
            const cell = (one) => (one.have
                ? `<button type="button" data-nalez="${one.id}" aria-label="${esc(`${one.name}: co to je`)}" class="hn-vitrina-cell flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1.5 text-center">
                    ${img(one.art, 'h-12 w-12 object-contain short:h-10 short:w-10')}
                    <span class="hn-ink block w-full hyphens-auto wrap-anywhere text-[10.5px] font-black leading-[1.1]" lang="cs">${esc(one.name)}</span></button>`
                : '<span data-nalez-empty aria-hidden="true" class="hn-vitrina-cell flex min-h-[4.6rem] items-center justify-center rounded-xl short:min-h-[4rem]"><span class="hn-vitrina-pad block h-4 w-9 rounded-full"></span></span>');
            dialog('Vitrína nálezů', `
                <div data-vitrina="${view.have}" class="flex flex-col gap-2.5">
                    <div role="group" aria-label="${esc(view.have ? `Ve vitríně: ${countText(view.have, plural)}` : 'Vitrína je prázdná')}" class="hn-vitrina grid grid-cols-4 gap-1.5 rounded-2xl p-2">${view.list.map(cell).join('')}</div>
                    <p data-vitrina-text class="px-1 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(underText(view))}</p>
                    <div class="grid ${view.done ? 'grid-cols-2' : 'grid-cols-1'} gap-2"><button type="button" data-vitrina-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zásoba</button>${view.done ? `<button type="button" data-vitrina-decor class="${BTN}">Výzdoba</button>` : ''}</div>
                </div>`, (event) => {
                const button = event.target.closest('[data-nalez]');
                if (button) openNalez(button.dataset.nalez);
                else if (event.target.closest('[data-vitrina-back]')) ctx.openItems();
                else if (event.target.closest('[data-vitrina-decor]')) ctx.openDecor();
            });
            step('vitrina', openVitrina);
        };
        // Jeden nález z vitríny: obrázek, co to je a kdo ho kdy přinesl
        const openNalez = (id) => {
            const state = load();
            const one = Nest.nalezyView(state).list.find(item => item.id === id && item.have);
            if (!one) return;
            const c = state.c[(state.nl.f[id] || {}).c];
            const from = c && one.who ? `${fem(c, 'Přinesla', 'Přinesl')} ${one.who}, ${shortDate(one.day)}` : `Ve vitríně od ${shortDate(one.day)}`;
            dialog(one.name, `
                <div data-nalez-detail="${id}" class="flex flex-col items-center gap-3 text-center">
                    ${img(one.art, 'h-28 w-28 shrink-0 object-contain short:h-24 short:w-24')}
                    ${factHtml(one.fact)}
                    <p data-nalez-from class="text-[12.5px] font-bold text-slate-500 dark:text-slate-400">${esc(from)}</p>
                    <button type="button" data-nalez-back data-autofocus class="${BTN_SOFT} w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Do vitríny</button>
                </div>`, (event) => { if (event.target.closest('[data-nalez-back]')) openVitrina(); });
            step(`nalez:${id}`, () => openNalez(id));
        };

        // Tvor právě něco přinesl: okno až po animaci péče a po jiných oknech. Kdo mezitím Hnízdo opustí, dostane krátkou zprávu
        const announce = (nalez) => {
            if (!nalez || !Nest.NALEZY[nalez.id]) return;
            const { name, fact } = Nest.NALEZY[nalez.id];
            const doc = typeof document !== 'undefined' ? document : null;
            const busy = () => Boolean(doc && doc.getElementById('dialog-overlay'));
            let tries = 0;
            const show = () => {
                if (busy() && ++tries < TRIES) { setTimeout(show, 300); return; }
                const state = load();
                const c = state.c[nalez.c];
                const who = c ? c.name || Nest.SPECIES[c.sp].short : 'Tvor';
                const screen = root();
                if (busy() || !c || !screen || !screen.dataset.nestScreen) {
                    deps.showToast(`${who} ti ${c ? fem(c, 'přinesla', 'přinesl') : 'přinesl'} nález: ${name}. Je ve vitríně v Zásobě.`);
                    return;
                }
                hlasy.voice(Nest.lookOf(c));
                dialog('Nález!', `
                    <div data-nalez-new="${nalez.id}" class="flex flex-col items-center gap-3 text-center">
                        <div class="flex items-end justify-center gap-2" aria-hidden="true">
                            ${thumb(c, 'h-24 w-24 short:h-20 short:w-20', 'stastne')}
                            ${img(Nest.nalezArt(nalez.id), 'h-24 w-24 shrink-0 object-contain short:h-20 short:w-20')}
                        </div>
                        <p data-nalez-title class="text-[18px] font-black leading-snug text-slate-800 dark:text-slate-100">${esc(`${who} ti přináší: ${name}`)}</p>
                        ${factHtml(fact)}
                        ${nalez.done ? `<div data-nalez-done class="hn-panel hn-rare flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left">${img(Nest.itemArt(Nest.NALEZY_REWARD), 'h-12 w-12 shrink-0 object-contain')}<p class="hn-ink text-[13px] font-bold leading-snug">Vitrína je plná! Mudrlant ti za ni dává Zlatý glóbus. Najdeš ho ve Výzdobě.</p></div>` : ''}
                        <div class="grid w-full grid-cols-2 gap-2"><button type="button" data-nalez-show class="${BTN_SOFT}">Do vitríny</button><button type="button" data-close data-autofocus class="${BTN}">Super</button></div>
                    </div>`, (event) => { if (event.target.closest('[data-nalez-show]')) openVitrina(); });
            };
            setTimeout(show, calm() ? 500 : DELAY);
        };
        return { announce, openNalez, openVitrina };
    };
    return { ART, countText, create, underText };
});
