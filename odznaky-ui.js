// Okno Odznaky, část app.js: přehled (nejcennější medaile, co je na dosah, šest skupin), skupina s kartami řad odznaků a podrobnosti
// jedné řady se všemi stupni. Dřív byly všechny medaile (přes 400) v jednom dlouhém seznamu. app.js volá create(ctx).
// Popis je v docs/sovicka/161-postup-novy-vzhled.md. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantOdznakyUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const TITLE = 'Odznaky';
    // Kovy medailí od nejcennějšího a jejich jména
    const TONES = [['diamond', 'diamantové'], ['brand', 'rubínové'], ['gold', 'zlaté'], ['silver', 'stříbrné'], ['bronze', 'bronzové']];
    // „1 zlatý, 3 zlaté, 16 zlatých“
    const toneCount = (name, count) => `${count} ${count === 1 ? name.replace(/é$/, 'ý') : count < 5 ? name : name.replace(/é$/, 'ých')}`;
    const rank = (tone) => TONES.findIndex(([id]) => id === tone);
    // Skupiny okna: každá řada odznaků (BADGE_GROUPS) patří právě do jedné; neznámá (nová) řada spadne do první
    const SECTIONS = [
        { id: 'otazky', title: 'Otázky', art: 'odznak-odpovedi', groups: ['odpovedi', 'rada', 'bez-napovedy', 'tezke', 'chyby', 'poznane', 'uroven', 'mapa', 'odhad', 'serad', 'zlatokop', 'bleskovka', 'preziti'] },
        { id: 'temata', title: 'Témata', art: 'odznak-vsechna-temata', groups: ['vsestrannost', 'hvezdy', 'vsechna-temata'], starts: ['tema-', 'zbehly-'] },
        { id: 'denne', title: 'Každý den', art: 'odznak-kviz-dne', groups: ['serie', 'dny', 'dokonale', 'dnes', 'kviz-dne', 'kviz-serie', 'kviz-perfekt', 'vikend-kviz', 'vikend-perfekt', 'detektiv', 'retezovka', 'retezovka-cela', 'tydenni-cile', 'cisty-mesic'] },
        { id: 'souperi', title: 'Soupeři', art: 'odznak-vyhry', groups: ['vyzvy', 'vyhry', 'vyhry-v-rade', 'zalozene', 'perfektni-vyzvy', 'turnaje', 'turnaj-postupy', 'sazky', 'sazky-v-rade', 'dobyvatel'] },
        { id: 'bosse', title: 'Bossové', art: 'boss-kapitan', groups: [], starts: ['boss-'] },
        { id: 'sbirka', title: 'Album', art: 'odznak-sberatel', groups: ['sberatel'], starts: ['album-'] }
    ];
    const sectionOf = (groupId) => SECTIONS.find(section => section.groups.includes(groupId) || (section.starts || []).some(start => groupId.startsWith(start))) || SECTIONS[0];

    const create = (ctx) => {
        const { BADGE_GROUPS, BADGES, BADGE_BY_ID, escapeHtml, showDialog, applyProgress, medalHtml, badgeArtOf, goalBar, uiArt, badgeReward } = ctx;
        // Pohled okna: section a group (null = přehled), selected = odznak s podrobnostmi
        let view = { section: null, group: null, selected: null };
        const shortTitle = (group) => group.title.replace(/^Boss týdne: |^Album: /, '');
        const pageTitle = () => (view.group ? shortTitle(BADGE_GROUPS.find(group => group.id === view.group)) : view.section ? SECTIONS.find(section => section.id === view.section).title : TITLE);

        // Stav jedné řady: získané stupně, nejvyšší získaný, další v pořadí a kolik k němu chybí
        const stateOf = (group, data) => {
            const owned = group.badges.filter(badge => data.have[badge.id]);
            const next = group.badges.find(badge => !data.have[badge.id]) || null;
            const value = next ? Math.min(next.value(data.c, data.x), next.goal) : 0;
            return { group, owned, top: owned[owned.length - 1] || null, next, value, ratio: next ? value / next.goal : 1 };
        };
        // Stupně řady jako malé tečky v barvě kovu
        const pips = (group, have) => `<span class="odz-pips" aria-hidden="true">${group.badges.map(badge => `<span class="odz-pip${have[badge.id] ? ` odz-pip-${badge.tone}` : ''}"></span>`).join('')}</span>`;

        const goalRow = ({ next, value, ratio }, index) => `
            <li${index > 1 ? ' class="short:hidden"' : ''}><button type="button" data-badge-group="${next.group}" data-badge-pick="${next.id}" class="btn-3d-light flex w-full items-center gap-2.5 rounded-2xl bg-white px-2.5 py-1.5 text-left dark:bg-slate-800">
                ${medalHtml(next, false, 'h-11 w-11', 'h-5 w-5')}
                <span class="min-w-0 flex-1"><span class="flex items-baseline justify-between gap-2"><span class="wrap-anywhere text-[13px] font-black leading-tight text-slate-800 dark:text-slate-100">${escapeHtml(next.title)}</span><span class="shrink-0 text-[12px] font-bold tabular-nums text-slate-600 dark:text-slate-300">${value} / ${next.goal}</span></span>
                <span class="block wrap-anywhere text-[11px] font-semibold leading-tight text-slate-500 dark:text-slate-400">${escapeHtml(next.text)}</span>${goalBar(ratio)}</span>
            </button></li>`;

        const overviewHtml = (data) => {
            const states = BADGE_GROUPS.map(group => stateOf(group, data));
            // Nejcennější nahoře, pokud možno každý s jiným obrázkem (řady Alba mají všechny stejný)
            const byRank = states.filter(row => row.top).map(row => row.top).sort((a, b) => rank(a.tone) - rank(b.tone));
            const artOf = (badge) => badgeArtOf(badge.group) || badge.group;
            const fresh = byRank.filter((badge, index) => byRank.findIndex(one => artOf(one) === artOf(badge)) === index);
            const best = [...fresh, ...byRank.filter(badge => !fresh.includes(badge))].slice(0, 5).sort((a, b) => rank(a.tone) - rank(b.tone));
            const total = BADGES.filter(badge => data.have[badge.id]).length;
            const metals = TONES.map(([tone, name]) => ({ tone, name, count: BADGES.filter(badge => badge.tone === tone && data.have[badge.id]).length })).filter(metal => metal.count);
            // Co je splněné a na připsání teprve čeká, mezi cíle nepatří
            const near = states.filter(row => row.next && row.ratio < 1).sort((a, b) => b.ratio - a.ratio).slice(0, 3);
            return `
                <section class="odz-sin" aria-label="Nejcennější odznaky">
                    ${best.length ? `<ul class="flex items-end justify-center gap-1">${best.map((badge, index) => `<li class="${index === 0 ? 'order-3' : index === 1 ? 'order-2' : index === 2 ? 'order-4' : index === 3 ? 'order-1' : 'order-5'}"><button type="button" data-badge-group="${badge.group}" data-badge-pick="${badge.id}" aria-label="${escapeHtml(`${badge.title}: ${badge.text}`)}" class="block rounded-full active:scale-95">${medalHtml(badge, true, index === 0 ? 'h-[4.75rem] w-[4.75rem] short:h-16 short:w-16' : index < 3 ? 'h-14 w-14 short:h-12 short:w-12' : 'h-11 w-11 short:h-10 short:w-10', 'h-6 w-6')}</button></li>`).join('')}</ul>` : '<p class="py-3 text-center text-[13px] font-semibold text-cream">Tady budou tvoje nejcennější medaile. První je hned za jednu správnou odpověď.</p>'}
                    <p class="mt-1.5 text-center text-[13px] font-black text-cream" data-badge-total>${total} z ${BADGES.length} odznaků</p>
                    <ul class="mt-1 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5" aria-label="Počty podle kovu">${metals.map(metal => `<li class="flex items-center gap-1 whitespace-nowrap text-[12px] font-bold tabular-nums text-cream"><span class="medaile-kov medaile-kov-${metal.tone} h-4 w-4" aria-hidden="true"></span>${toneCount(metal.name, metal.count)}</li>`).join('')}</ul>
                </section>
                ${near.length ? `<section aria-label="Na dosah" class="flex flex-col gap-1.5"><h3 class="text-[12px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">Na dosah</h3><ul class="flex flex-col gap-1.5" data-badge-near>${near.map(goalRow).join('')}</ul></section>` : ''}
                <ul class="grid grid-cols-3 gap-2 short:gap-1.5" aria-label="Všechny odznaky podle druhu">${SECTIONS.map(section => {
                    const badges = BADGE_GROUPS.filter(group => sectionOf(group.id) === section).flatMap(group => group.badges);
                    const owned = badges.filter(badge => data.have[badge.id]).length;
                    return `<li><button type="button" data-badge-section="${section.id}" class="btn-3d-light flex w-full flex-col items-center gap-0.5 rounded-2xl bg-white px-1 py-1.5 text-center dark:bg-slate-800">
                        ${uiArt(section.art, 'h-9 w-9 short:h-7 short:w-7')}<span class="text-[12px] font-black leading-tight text-slate-800 dark:text-slate-100">${section.title}</span><span class="text-[11px] font-bold tabular-nums leading-tight text-slate-500 dark:text-slate-400">${owned} / ${badges.length}</span></button></li>`;
                }).join('')}</ul>`;
        };

        const sectionHtml = (section, data) => {
            const states = BADGE_GROUPS.filter(group => sectionOf(group.id) === section).map(group => stateOf(group, data));
            return `<ul class="grid grid-cols-3 gap-2 short:gap-1.5" data-badge-section-list="${section.id}">${states.map(row => {
                const badge = row.top || row.next;
                return `<li class="min-w-0"><button type="button" data-badge-group="${row.group.id}" class="btn-3d-light flex h-full w-full flex-col items-center gap-1 rounded-2xl bg-white px-1 py-2 text-center dark:bg-slate-800" aria-label="${escapeHtml(`${row.group.title}: ${row.owned.length} z ${row.group.badges.length} stupňů`)}">
                    ${medalHtml(badge, Boolean(row.top), 'h-14 w-14', 'h-6 w-6')}
                    <span class="flex min-h-[1.65rem] items-center wrap-anywhere text-[11.5px] font-black leading-tight text-slate-800 dark:text-slate-100">${escapeHtml(shortTitle(row.group))}</span>
                    ${row.group.badges.length > 1 ? pips(row.group, data.have) : ''}
                    <span class="mt-auto text-[10.5px] font-bold tabular-nums leading-tight ${row.next ? 'text-slate-500 dark:text-slate-400' : 'text-emerald-700 dark:text-emerald-400'}">${row.next ? `${row.value} / ${row.next.goal}` : 'Hotovo'}</span>
                </button></li>`;
            }).join('')}</ul>`;
        };

        const groupHtml = (group, data) => {
            const row = stateOf(group, data);
            const picked = group.badges.find(badge => badge.id === view.selected) || row.next || row.top;
            const earned = data.have[picked.id];
            const value = Math.min(picked.value(data.c, data.x), picked.goal);
            const reward = badgeReward(picked);
            const inAccount = ctx.compact().includes(picked.id);
            return `
                <section class="odz-sin flex flex-col items-center text-center" data-badge-detail="${picked.id}">
                    ${medalHtml(picked, Boolean(earned), 'h-28 w-28 short:h-24 short:w-24', 'h-10 w-10')}
                    <h3 class="mt-1.5 text-lg font-black leading-tight text-white">${escapeHtml(picked.title)}</h3>
                    <p class="text-[13px] font-semibold leading-snug text-cream">${escapeHtml(picked.text)}</p>
                    ${reward ? `<p class="mt-1 text-[12px] font-bold leading-snug text-gold-300" data-badge-reward>${escapeHtml(reward)}</p>` : ''}
                    ${earned ? `<p class="mt-1 flex items-center gap-1 text-[12px] font-black text-emerald-300"><i data-lucide="check" class="h-4 w-4"></i>Získáno</p>`
                        : `<p class="mt-1.5 text-[13px] font-black tabular-nums text-white">${value} / ${picked.goal}</p><div class="w-40">${goalBar(value / picked.goal)}</div>`}
                </section>
                ${group.badges.length > 1 ? `<ul class="flex flex-wrap items-start justify-center gap-x-1.5 gap-y-2" aria-label="Stupně řady ${escapeHtml(group.title)}">${group.badges.map((badge, index) => `
                    <li><button type="button" data-badge="${badge.id}" aria-pressed="${badge.id === picked.id}" aria-label="${escapeHtml(`${index + 1}. stupeň: ${badge.title}, ${data.have[badge.id] ? 'získaný' : 'zatím nezískaný'}`)}" class="odz-stupen${badge.id === picked.id ? ' odz-stupen-vybrany' : ''}">${medalHtml(badge, Boolean(data.have[badge.id]), 'h-11 w-11', 'h-5 w-5')}<span class="text-[11px] font-black tabular-nums leading-none">${badge.goal}</span></button></li>`).join('')}</ul>`
                    // Řada s jediným stupněm (bossové, části alba): medaile je už nahoře, tady jen značka pro čtečky a testy
                    : `<span data-badge="${picked.id}" class="hidden"></span>`}
                ${earned && inAccount ? `<p class="text-center text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Můžeš ho mít jako titul u svého jména (Nastavení → Profil).</p>` : ''}
                ${ctx.showcaseBadge(picked) ? `<div class="flex justify-center">${ctx.showcaseBadge(picked)}</div>` : ''}`;
        };

        const back = (label) => `<button type="button" data-badge-back data-x-back class="flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-2xl text-[13px] font-black text-slate-600 dark:text-slate-300"><i data-lucide="chevron-left" class="h-4 w-4"></i>${label}</button>`;
        const render = (toTop = false) => {
            const data = ctx.data();
            const group = view.group ? BADGE_GROUPS.find(entry => entry.id === view.group) : null;
            const section = view.section ? SECTIONS.find(entry => entry.id === view.section) : null;
            const parent = group ? section ? section.title : 'Všechny odznaky' : 'Všechny odznaky';
            const body = `<div class="flex flex-col gap-3 short:gap-2" data-badges-view="${group ? 'group' : section ? 'section' : 'overview'}">
                ${group ? groupHtml(group, data) : section ? sectionHtml(section, data) : overviewHtml(data)}
                ${group || section ? `<div class="sticky -bottom-5 z-10 -mx-5 -mb-5 bg-slate-50 px-5 pb-3 pt-1 dark:bg-slate-900">${back(parent)}</div>` : ctx.stickyBack()}
            </div>`;
            const overlay = showDialog(pageTitle(), body, { onClick });
            overlay.dataset.badges = '1';
            applyProgress(overlay);
            if (toTop && overlay.firstElementChild) overlay.firstElementChild.scrollTop = 0;
        };
        const onClick = (event) => {
            const toggle = event.target.closest('[data-showcase-toggle]');
            if (toggle) { ctx.onShowcaseToggle(toggle, render); return; }
            if (event.target.closest('[data-badge-back]')) {
                view = view.group && view.section ? { section: view.section, group: null, selected: null } : { section: null, group: null, selected: null };
                render(true);
                return;
            }
            const section = event.target.closest('[data-badge-section]');
            if (section) { view = { section: section.dataset.badgeSection, group: null, selected: null }; render(true); return; }
            const group = event.target.closest('[data-badge-group]');
            if (group) { view = { ...view, group: group.dataset.badgeGroup, selected: group.dataset.badgePick || null }; render(true); return; }
            const medal = event.target.closest('button[data-badge]');
            if (medal) { view.selected = medal.dataset.badge; render(); }
        };
        // Otevření: přehled, nebo rovnou řada s vybraným odznakem
        const open = (badgeId = '') => {
            const badge = badgeId ? BADGE_BY_ID[badgeId] : null;
            view = { section: null, group: badge ? badge.group : null, selected: badge ? badge.id : null };
            ctx.loadShowcase(() => { const overlay = document.getElementById('dialog-overlay'); if (view.group && overlay && overlay.querySelector('[data-badge-detail]')) render(); });
            render(true);
        };
        return { open };
    };
    return { create, SECTIONS, sectionOf, toneCount, TONES };
});
