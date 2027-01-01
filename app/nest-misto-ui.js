// Hnízdo: Do hnízda (docs/sovicka/108-dva-ucty-a-do-hnizda.md). Kam půjde vejce ze skladu, mládě od babičky nebo dospělý z lesa
// a co když je tam obsazeno. Prázdné místo rovnou, víc míst okno s výběrem. Je-li obsazeno, nic se nevymění bez zeptání: okno ukáže, kdo je
// v hnízdě teď a kolik mu zbývá, a vymění se až po potvrzení. O vejci řekne jen to, co je vidět ve skladu (vzácnost, u super vzácného
// jméno vejce) a dny do líhnutí, nikdy druh ani barvu dospělého.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestMistoUi = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { BTN, BTN_SOFT, ROW, daysText, deps, dialog, domovy, esc, img, load, Nest, now, thumb, tod, today } = ctx;
    const special = (place) => Nest.isDomov(place) || Nest.isTajne(place);
    const nameOf = (c) => (c.hatched ? c.name || (Nest.SPECIES[c.sp] ? Nest.SPECIES[c.sp].short : 'Sova') : Nest.isSuperEgg(c.eg) ? Nest.eggName(c) : Nest.EGG_TIERS[Nest.eggTier(c)]);
    // Kolik zbývá: vejci do líhnutí, mláděti do další fáze, u dospělého fáze a druh
    const leftOf = (c) => {
        const info = Nest.phaseInfo(c);
        if (!c.hatched) return Nest.hatchReady(c) ? 'Už se líhne!' : `Líhnutí za ${daysText(info.left)}`;
        return info.phase >= 5 ? `${info.name} · ${Nest.SPECIES[c.sp].short}` : `${info.name} · ${info.next} za ${daysText(info.left)}`;
    };
    // Kdo z místa place ('' = kam by šel sám) odejde, když tam id přijde: id vejce, které se vrátí do skladu, nebo dospělého, který půjde do lesa
    const leaving = (id, from, place) => {
        if (from === 'forest') return Nest.bringSwap(load(), id, place);
        const result = Nest.moveToNest(load(), id, today(), now(), place);
        return result.ok ? result.swapped : '';
    };
    // Kam může: { list: místa, swap: všude je obsazeno a jde jen výměna s vejcem }. Dospělý z lesa i na místo, kde bydlí dospělý
    const places = (id, from) => {
        const state = load();
        const c = state.c[id];
        // Vánoční tvor má jen krmítko, speciální tvor jen svůj domov, vejce s předem daným druhem Tajemné hnízdo (oddíl 72): bez výběru
        const kind = c ? Nest.kindFor(c) : '';
        // Vejce do volného hnízda ve větvích jde rovnou (oddíl 171)
        if (c && !c.hatched && Nest.placeFor(state, c) === Nest.CROWN) return { list: [Nest.CROWN], swap: false };
        if (!c || kind === 'krmitko' || kind === 'tajne' || Nest.isDomov(kind)) return { list: [], swap: false };
        // Host (běžný či vzácný tvor, který se hodí do získaného domova) může i do domova; domov je v nabídce první
        // (vejce jen do hnízd na stromě a do Tajemného hnízda, domov by prozradil, kdo se vylíhne)
        const all = [...(c.hatched ? Nest.hostDomovy(c.sp) : [Nest.freeTajne(state, c)].filter(Boolean)), ...Nest.builtNests(state)];
        const list = all.filter(p => (from === 'forest' ? Nest.canBringHome(state, id, p) : Nest.canPlace(state, c, p) && !Nest.homeId(state, p)));
        if (list.length || from === 'forest') return { list, swap: false };
        return { list: all.filter(p => leaving(id, from, p)), swap: true };
    };
    // Proč tvor nemůže nikam ('' = může)
    const block = (id, from) => {
        if (places(id, from).list.length) return '';
        const result = Nest.moveToNest(load(), id, today(), now());
        return result.ok ? '' : result.reason;
    };
    // Co bude s tím, kdo místo uvolní
    const fate = (c) => (c.hatched ? `${nameOf(c)} odejde ${Nest.krajWord(c.sp, 'kam')}. Vyměnit zpátky je můžeš kdykoli.`
        : `Vejce se vrátí do skladu, zahřáté dny mu zůstanou. ${Nest.storeKeeps(c) ? 'Ve skladu nevychladne.' : `Ve skladu vydrží ${Nest.STORE_DAYS} dní.`}`);
    const card = (label, c, attr) => `<div ${attr} class="hn-panel flex items-center gap-3 rounded-2xl px-3 py-2">
            ${thumb(c, 'h-14 w-14 shrink-0')}
            <span class="min-w-0 flex-1"><span class="hn-ink-2 block text-[11.5px] font-bold leading-tight">${esc(label)}</span><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(nameOf(c))}</span><span class="hn-ink-2 block text-[12px] font-semibold leading-snug">${esc(leftOf(c))}</span></span>
        </div>`;
    // Na místě place někdo je: zeptat se. done(place) až po potvrzení, back = kam se vrátit při Nechat (profil)
    const ask = (id, from, place, done, back = null) => {
        const other = leaving(id, from, place);
        if (!other) { done(place); return; }
        const state = load();
        const c = state.c[id];
        const old = state.c[other];
        const where = old.w === 'krmitko' ? 'Krmítko je obsazené' : Nest.isDomov(old.w) ? `${Nest.SITE_INFO[old.w].name}: obsazeno` : 'Hnízdo je obsazené';
        dialog(where, `
            <div data-nest-swap="${esc(other)}" class="flex flex-col gap-2">
                ${card('Teď', old, 'data-swap-old')}
                ${card('Nově', c, 'data-swap-new')}
                <p class="px-0.5 text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(fate(old))}</p>
                <div class="grid grid-cols-2 gap-2 pt-1"><button type="button" ${back ? 'data-swap-no' : 'data-close'} class="${BTN_SOFT}">Nechat</button><button type="button" data-swap-yes data-autofocus class="${BTN}">Vyměnit</button></div>
            </div>`, (event) => {
            if (back && event.target.closest('[data-swap-no]')) { back(); return; }
            if (!event.target.closest('[data-swap-yes]')) return;
            deps.closeDialog();
            // Mezitím je v hnízdě někdo jiný (jiné zařízení, druhá karta): zeptat se znovu, vymění se jen to, co hráč viděl
            if (leaving(id, from, place) !== other) { ask(id, from, place, done, back); return; }
            done(place);
        });
    };
    // Do kterého hnízda (oddíl 25): s jedinou možností rovnou (obsazené po zeptání), jinak okno s obrázky míst. from: 'sklad' | 'forest'
    const choose = (id, from, done, back = null) => {
        const { list, swap } = places(id, from);
        if (list.length <= 1) { ask(id, from, list[0] || '', done, back); return; }
        const state = load();
        const c = state.c[id];
        // Domov hosta první (vejce jde přednostně do domova), pak hnízdo, odkud hráč přišel
        list.sort((a, b) => special(b) - special(a) || (b === ctx.lastHome) - (a === ctx.lastHome));
        const adults = !swap && list.some(p => Nest.homeId(state, p));
        const rows = list.map(p => {
            const other = state.c[Nest.homeId(state, p)];
            const pic = other ? thumb(other, 'h-12 w-12 shrink-0')
                : Nest.isDomov(p) && !Nest.domovArtReady(p) ? domovy.placeIcon(p, 'h-12 w-12', tod())
                    : `<span class="hn-place-thumb relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">${img(Nest.sceneArt(p, tod()), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}</span>`;
            const lines = !other ? ['Volné'] : swap ? [nameOf(other), leftOf(other)] : [`Vymění se s: ${nameOf(other)}`];
            return `<button type="button" data-place-pick="${p}" class="${ROW}">
                ${pic}
                <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(Nest.SITE_INFO[p].name)}</span>${lines.map(line => `<span class="hn-ink-2 block text-[11.5px] font-semibold leading-snug">${esc(line)}</span>`).join('')}</span>
                <span class="shrink-0 rounded-xl bg-brand-700 px-2.5 py-1.5 text-[12.5px] font-black text-white">${other ? 'Vyměnit' : from === 'forest' ? 'Sem' : 'Vložit'}</span>
            </button>`;
        }).join('');
        const note = swap ? 'Vejce z hnízda se vrátí do skladu, zahřáté dny mu zůstanou.' : adults ? 'Kdo v hnízdě bydlí, odejde do krajiny.' : '';
        const title = swap ? 'Všude je obsazeno' : from === 'forest' ? `Kam ${c.name ? `půjde ${c.name}` : 'půjde'}?` : c.hatched ? 'Kam mládě půjde?' : list.some(special) ? 'Kam vejce vložíš?' : 'Do kterého hnízda?';
        const shown = Object.fromEntries(list.map(p => [p, Nest.homeId(state, p) || '']));
        dialog(title, `<div data-place-choice class="flex flex-col gap-2">${rows}${note ? `<p data-place-note class="px-0.5 text-[12.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${note}</p>` : ''}</div>`, (event) => {
            const button = event.target.closest('[data-place-pick]');
            if (!button) return;
            const place = button.dataset.placePick;
            deps.closeDialog();
            // Obsazené místo ukázalo okno i s tím, kdo tam je. Změnilo-li se to mezitím, zeptá se znovu
            if ((Nest.homeId(load(), place) || '') === shown[place]) done(place); else ask(id, from, place, done);
        });
    };
    return { ask, block, choose };
});
