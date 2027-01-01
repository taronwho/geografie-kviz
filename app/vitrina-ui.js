// Okno Vitrína, část app.js (tvar položek a uložení má showcase.js): skříň se třemi výklenky a pod ní všechny trofeje, které hráč má.
// Klepnutí na trofej ji postaví na volné místo. Klepnutí na výklenek ho vybere: další trofej přijde do něj, vystavenou jde vyndat.
// Dřív se trofej přidávala tlačítkem Vystavit až v okně odznaku, diplomu nebo sezóny (to dál funguje). app.js volá create(ctx).
// Popis je v docs/sovicka/161-postup-novy-vzhled.md. Žádné inline styly (CSP).
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantVitrinaUi = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { Showcase, escapeHtml, plural, showDialog, showToast, renderIcons, dialogBackButton } = ctx;
    const TITLE = 'Vitrína';
    // Pořadí odznaků ve výběru: nejcennější kov první
    const TONES = ['diamond', 'brand', 'gold', 'silver', 'bronze'];
    const KINDS = [
        { id: 'badges', title: 'Odznaky', kinds: ['badge'] },
        { id: 'diplomas', title: 'Diplomy', kinds: ['diploma'] },
        { id: 'seasons', title: 'Ligy', kinds: ['season'] },
        { id: 'season', title: 'Sezóna', kinds: ['title', 'seasonItem'] }
    ];

    // Všechny trofeje hráče: [{ entry, kind (skupina KINDS), title, caption, label, art }]; badges = nejvyšší získané stupně
    const trophies = () => {
        const h = ctx.helpers();
        const sorted = ctx.badges().slice().sort((a, b) => TONES.indexOf(a.tone) - TONES.indexOf(b.tone));
        const entries = [...sorted.map(badge => Showcase.badge(badge.id)), ...ctx.diplomas().map(Showcase.diploma),
            ...ctx.seasons().map(row => Showcase.season(row.month, row.league)), ...ctx.seasonItems()];
        return entries.map(entry => ({ entry, ...(Showcase.describe(entry, h, 'h-12 w-12 short:h-10 short:w-10') || {}) }))
            .filter(item => item.kind).map(item => ({ ...item, group: KINDS.find(group => group.kinds.includes(item.kind)).id }));
    };

    // slot = vybraný výklenek (null = žádný), fresh = právě postavená trofej (dosedne na podstavec), group = zvolená skupina výběru
    let slot = null;
    let fresh = '';
    let group = '';

    const caseHtml = (items) => `
        <ul data-showcase class="vit-skrin" aria-label="Moje vitrína">${Array.from({ length: Showcase.MAX }, (_, index) => {
            const item = items[index];
            const picked = slot === index;
            return item ? `
            <li data-showcase-item="${escapeHtml(item.entry)}" class="vit-misto vit-misto-${index}">
                <button type="button" data-showcase-slot="${index}" aria-pressed="${picked}" aria-label="${escapeHtml(item.label)}, vybrat místo ${index + 1}" class="vit-vyklenek${picked ? ' vit-vybrane' : ''}">
                    <span class="vit-trofej${fresh === item.entry ? ' vit-dosedla' : ''}" aria-hidden="true">${item.art}</span>
                </button>
                <span class="vit-stitek"><b>${escapeHtml(item.title)}</b>${item.caption ? `<span>${escapeHtml(item.caption)}</span>` : ''}</span>
            </li>` : `
            <li data-showcase-empty class="vit-misto vit-misto-${index}">
                <button type="button" data-showcase-slot="${index}" aria-pressed="${picked}" aria-label="Volné místo ${index + 1}" class="vit-vyklenek vit-prazdne${picked ? ' vit-vybrane' : ''}">
                    <span class="vit-plus" aria-hidden="true"><i data-lucide="plus" class="h-5 w-5"></i></span>
                </button>
                <span class="vit-stitek vit-stitek-prazdny">Volné místo</span>
            </li>`;
        }).join('')}</ul>`;

    // Jedna věta, co teď klepnutí udělá; u vystavené trofeje i tlačítko Vyndat
    const lineHtml = (items, all) => {
        const picked = slot !== null ? items[slot] : null;
        const text = picked ? `Vybráno: <b>${escapeHtml(picked.title)}</b>. Klepni dole na jinou trofej a vyměníš ji.`
            : !all.length ? 'Zatím nemáš co vystavit. Trofej je každý získaný odznak nebo diplom.'
                : items.length >= Showcase.MAX ? 'Vitrína je plná. Klepni na trofej ve skříni, kterou chceš vyměnit nebo vyndat.'
                    : 'Klepni dole na trofej a postaví se do vitríny. Uvidí ji každý, kdo si otevře tvůj profil.';
        return `<div class="flex min-h-[2.75rem] items-center gap-2" role="status">
            <p class="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${text}</p>
            ${picked ? `<button type="button" data-showcase-remove="${escapeHtml(picked.entry)}" aria-label="Vyndat z vitríny: ${escapeHtml(picked.label)}" class="btn-3d-light flex min-h-[2.5rem] shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-black text-slate-800 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="x" class="h-4 w-4"></i>Vyndat</button>` : ''}
        </div>`;
    };

    const pickerHtml = (all, list) => {
        const groups = KINDS.map(entry => ({ ...entry, count: all.filter(item => item.group === entry.id).length })).filter(entry => entry.count);
        if (!groups.length) return '';
        if (!groups.some(entry => entry.id === group)) group = groups[0].id;
        const tabs = groups.length > 1 ? `<div role="tablist" aria-label="Druh trofejí" class="flex gap-1.5">${groups.map(entry => `
                <button type="button" role="tab" data-showcase-group="${entry.id}" aria-selected="${entry.id === group}" class="flex min-h-[2.5rem] min-w-0 flex-1 items-center justify-center gap-1 rounded-xl px-1 text-[12px] font-black ${entry.id === group ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700'}">${entry.title}<span class="text-[11px] font-bold opacity-80">${entry.count}</span></button>`).join('')}</div>` : '';
        const items = all.filter(item => item.group === group);
        return `${tabs}
            <ul data-showcase-picker class="vit-vyber${groups.some(entry => entry.count > 4) ? ' vit-vyber-plny' : ''}" aria-label="${escapeHtml(groups.find(entry => entry.id === group).title)}, které můžeš vystavit">${items.map(item => {
                const on = list.includes(item.entry);
                return `<li><button type="button" data-showcase-pick="${escapeHtml(item.entry)}" aria-pressed="${on}" aria-label="${escapeHtml(item.label)}${on ? ', je ve vitríně' : ', postavit do vitríny'}" class="vit-volba${on ? ' vit-volba-ve' : ''}">
                    <span class="relative flex h-12 w-12 items-center justify-center short:h-10 short:w-10" aria-hidden="true">${item.art}${on ? '<span class="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white dark:ring-slate-800"><i data-lucide="check" class="h-3 w-3"></i></span>' : ''}</span>
                    <span class="block w-full wrap-anywhere text-[10.5px] font-bold leading-tight text-slate-700 dark:text-slate-200">${escapeHtml(item.title)}</span>
                </button></li>`;
            }).join('')}</ul>`;
    };

    const open = async () => {
        const user = ctx.user();
        if (!user || !Showcase) return;
        ctx.touchTip('showcase');
        slot = null; fresh = ''; group = '';
        let opened = false;
        let loading = ctx.list() === null;
        const isOpen = () => { const overlay = document.getElementById('dialog-overlay'); return Boolean(overlay && overlay.dataset.title === TITLE); };
        const render = () => {
            if (opened && !isOpen()) return;
            opened = true;
            const list = ctx.list();
            const scrolled = document.querySelector('#dialog-overlay [data-showcase-picker]');
            const top = scrolled ? scrolled.scrollTop : 0;
            let body;
            if (list === null) body = `<p class="py-4 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">${loading ? 'Načítám' : 'Vitrína zatím není k dispozici (databáze potřebuje nejnovější schema.sql).'}</p>`;
            else {
                const h = ctx.helpers();
                const items = list.map(entry => ({ entry, ...(Showcase.describe(entry, h, 'h-full w-full') || {}) })).filter(item => item.kind);
                if (slot !== null && slot > items.length) slot = items.length < Showcase.MAX ? items.length : null;
                const all = trophies();
                body = `<div class="flex flex-col gap-2" data-showcase-dialog>
                    ${caseHtml(items)}
                    ${lineHtml(items, all)}
                    ${pickerHtml(all, list)}
                </div>`;
            }
            const overlay = showDialog(TITLE, body, { onClick });
            renderIcons(overlay);
            const picker = overlay.querySelector('[data-showcase-picker]');
            if (picker) picker.scrollTop = top;
            fresh = '';
        };
        const put = async (next, added) => {
            const pending = ctx.save(next, added);
            slot = null;
            fresh = added;
            render();
            const message = await pending;
            if (message) showToast(message);
            if (isOpen()) render();
        };
        const onClick = (event) => {
            const list = ctx.list();
            if (list === null) return;
            const tab = event.target.closest('[data-showcase-group]');
            if (tab) { group = tab.dataset.showcaseGroup; render(); const picker = document.querySelector('#dialog-overlay [data-showcase-picker]'); if (picker) picker.scrollTop = 0; return; }
            const remove = event.target.closest('[data-showcase-remove]');
            if (remove) { put(list.filter(entry => entry !== remove.dataset.showcaseRemove), ''); return; }
            const place = event.target.closest('[data-showcase-slot]');
            if (place) {
                // Prázdná místa se plní zleva: klepnutí na kterékoli prázdné vybere první volné
                const index = Math.min(Number(place.dataset.showcaseSlot), list.length);
                slot = slot === index ? null : index;
                render();
                return;
            }
            const pick = event.target.closest('[data-showcase-pick]');
            if (!pick || ctx.busy()) return;
            const entry = pick.dataset.showcasePick;
            // Vystavená trofej: klepnutí ji ve skříni vybere (odtud jde vyměnit nebo vyndat)
            if (list.includes(entry)) { slot = slot === list.indexOf(entry) ? null : list.indexOf(entry); render(); return; }
            const result = Showcase.place(list, entry, slot);
            if (result.full) { showToast(`Ve vitríně jsou ${plural(Showcase.MAX, 'trofej', 'trofeje', 'trofejí')}. Klepni nejdřív na tu, kterou chceš vyměnit.`); return; }
            if (result.changed) put(result.list, entry);
        };
        render();
        // Trofeje sezón se můžou načíst až teď (dřív je znalo jen okno Ligové sezóny)
        await Promise.all([ctx.load(user, loading), ctx.loadSeasons(user)]);
        loading = false;
        if (isOpen()) render();
    };

    return { open, trophies };
});
