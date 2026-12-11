// Hnízdo: schopnosti tvorů (docs/SOVICKA.md oddíl 23). Jen skládání HTML bez stavu a bez DOMu, logiku má nest.js (traitsOf, oboryOf,
// talentOf, signOf, partnerId, guardianId, skillsView); pírka, hvězdičky a ikony vlastností bere záložka Schopnosti v profilu tvora
// (nest-profile.js), nest-ui.js odsud bere výběr parťáka a strážce a app.js tlačítko nápovědy parťáka v tréninku. Pro děti: jen pírka a hvězdičky, u každé vlastnosti jedna věta, kdy roste.
// Texty pro úplného nováčka: krátce, jednoznačně, bez interních pojmů (jiskry, sloty, los); kapky okno jednou větou vysvětlí.
// Bez inline stylů (CSP style-src 'self'); vypnutá pírka a ikony vlastností jsou třídy v src/input.css (.hn-pip-off, .hn-trait-*).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestSkills = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const img = (src, cls, alt = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" draggable="false" loading="lazy" decoding="async">`;
    const ART = Nest.ART;
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const shortDate = (day) => { const [y, m, d] = day.split('-').map(Number); return `${d}. ${m}. ${y}`; };
    // Pírka 1–5 (obrázek pírka; vypnutá jsou šedá a průsvitná). prog = postup k dalšímu pírku v šestinách (Nest.traitProgress,
    // null = neroste): první nezískané pírko se zespodu vybarví (třída .hn-pip-fill-1 až -5 v src/input.css, bez inline stylů),
    // name = název vlastnosti do popisu pro čtečku („Moudrost: 2 pírka, další pírko z poloviny“)
    const SIXTHS = ['', 'z šestiny', 'z třetiny', 'z poloviny', 'ze dvou třetin', 'z pěti šestin'];
    const pipLabel = (n, prog, name) => {
        const count = name ? plural(n, 'pírko', 'pírka', 'pírek') : `${n} z ${Nest.TRAIT_MAX} pírek`;
        return `${name ? `${name}: ` : ''}${count}${prog ? `, další pírko ${SIXTHS[prog]}` : ''}`;
    };
    const pips = (n, cls = 'h-4 w-4', prog = null, name = '') => {
        const part = prog > 0 && prog < 6 && n < Nest.TRAIT_MAX ? prog : 0;
        const pip = (i) => {
            const art = (extra) => img(`${ART}/pericko.webp`, `${cls} object-contain${extra}`);
            if (i < n) return art('');
            if (i === n && part) return `<span data-pip-part="${part}" class="hn-pip-part hn-pip-fill-${part} relative shrink-0">${art(' hn-pip-off')}${art(' hn-pip-top')}</span>`;
            return art(' hn-pip-off');
        };
        return `<span class="flex shrink-0 items-center" role="img" aria-label="${esc(pipLabel(n, part, name))}">${Array.from({ length: Nest.TRAIT_MAX }, (_, i) => pip(i)).join('')}</span>`;
    };
    const stars = (n, max = 3) => `<span class="hn-stars shrink-0 font-black tracking-tight" role="img" aria-label="${esc(`${n} ${n === 1 ? 'hvězdička' : n <= 4 ? 'hvězdičky' : 'hvězdiček'} ze ${max}`)}">${'★'.repeat(n)}<span class="hn-stars-off">${'★'.repeat(Math.max(0, max - n))}</span></span>`;
    const traitIcon = (t, cls = 'h-7 w-7') => `<span class="hn-trait hn-trait-${t} flex ${cls} shrink-0 items-center justify-center rounded-full" aria-hidden="true"><i data-lucide="${Nest.TRAIT_INFO[t].icon}" class="h-[58%] w-[58%]"></i></span>`;
    const topicArt = (topic, cls) => img(`icons/topics/${topic}.webp`, `${cls} shrink-0 object-contain`);

    // Výběr parťáka (nápověda v tréninku) a strážce hnízda (talent): záložky, mřížka dospělých z lesa po stránkách (6 na stránku,
    // ať se okno vejde bez posouvání na 360 × 640), u parťáka i volba „tvor v hnízdě“, u strážce „nikdo“
    const HELPERS_PER_PAGE = 6;
    const EMPTY_ICON = { pt: 'house', gd: 'x' };
    const helpersHtml = (state, today, role, page, thumbOf) => {
        const adults = Nest.forest(state).filter(id => Nest.validHelper(state, id));
        const pages = Math.max(1, Math.ceil((adults.length + 1) / HELPERS_PER_PAGE));
        const at = Math.max(0, Math.min(pages - 1, page));
        const current = role === 'pt' ? (Nest.validHelper(state, state.pt) ? state.pt : '') : Nest.guardianId(state);
        // Tvor doma: první vylíhnutý v pořadí míst (dub, lípa, skála, krmítko; docs/SOVICKA.md oddíl 25), jako Nest.partnerId
        const homeId = Nest.HOMES.map(place => Nest.homeId(state, place)).find(id => id && state.c[id].hatched) || '';
        const home = homeId ? state.c[homeId] : null;
        const tiles = [{ id: '' }, ...adults.map(id => ({ id }))].slice(at * HELPERS_PER_PAGE, (at + 1) * HELPERS_PER_PAGE).map(({ id }) => {
            const on = id === current;
            if (!id) {
                const label = role === 'pt' ? (home ? `${home.name || 'Tvor'} z hnízda` : 'Tvor v hnízdě') : 'Nikdo';
                return `<button type="button" data-helper-pick="" aria-pressed="${on}" class="${on ? 'hn-role-on' : 'hn-panel'} flex min-h-[6.5rem] min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-center">
                    ${role === 'pt' && home ? thumbOf(home, 'h-12 w-12') : `<span class="hn-disc flex h-12 w-12 items-center justify-center rounded-full"><i data-lucide="${EMPTY_ICON[role]}" class="h-6 w-6"></i></span>`}
                    <span class="hn-ink block w-full wrap-anywhere text-[11.5px] font-black leading-tight">${esc(label)}</span>
                    <span class="hn-ink-2 block text-[10px] font-bold leading-tight">${role === 'pt' ? 'samo od sebe' : 'bez talentu'}</span>
                </button>`;
            }
            const c = state.c[id];
            const sk = Nest.skillsView(state, id, today);
            const best = [...sk.obory].sort((a, b) => b.stars - a.stars || b.drops - a.drops)[0];
            const what = role === 'pt'
                ? (best ? `${topicArt(best.topic, 'h-4 w-4')}<span class="wrap-anywhere">${esc(best.name)}</span>${stars(best.stars)}` : '<span>bez oboru</span>')
                : `<span class="wrap-anywhere">${esc(sk.talent ? sk.talent.name : '')}</span>${sk.talent ? stars(sk.talent.stars) : ''}`;
            return `<button type="button" data-helper-pick="${esc(id)}" aria-pressed="${on}" class="${on ? 'hn-role-on' : 'hn-panel'} relative flex min-h-[6.5rem] min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-center">
                ${on ? '<i data-lucide="circle-check" class="hn-accent absolute right-1 top-1 h-4 w-4"></i>' : ''}
                ${thumbOf(c, 'h-12 w-12')}
                <span class="hn-ink block w-full wrap-anywhere text-[11.5px] font-black leading-tight">${esc(c.name || Nest.SPECIES[c.sp].short)}</span>
                <span class="hn-ink-2 flex flex-wrap items-center justify-center gap-0.5 text-[10px] font-bold leading-tight">${what}</span>
            </button>`;
        }).join('');
        const tabs = [['pt', 'Parťák'], ['gd', 'Strážce hnízda']].map(([id, label]) => `<button type="button" role="tab" data-helper-tab="${id}" aria-selected="${role === id}" class="min-h-[2.5rem] rounded-xl px-1 text-[12.5px] font-black leading-tight ${role === id ? 'hn-tab-on' : 'hn-tab'}">${label}</button>`).join('');
        const note = role === 'pt'
            ? 'Parťák v otázce ze svého oboru škrtne jednu špatnou odpověď. V tréninku denně tolikrát, kolik má hvězdiček, v Kvízu dne jednou za kvíz. Otázka je pak za bod méně. V soutěžích nepomáhá.'
            : 'Strážce hlídá mládě v hnízdě a občas mu přinese dárek. Čím víc má Pouta, tím častěji.';
        return `<div data-nest-helpers="${role}" class="flex flex-col gap-2">
            <div role="tablist" class="hn-tabs grid shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${tabs}</div>
            <p class="hn-ink-2 px-0.5 text-[11.5px] font-semibold leading-snug">${note}</p>
            ${adults.length ? '' : '<p data-helpers-empty class="hn-panel hn-ink-2 rounded-2xl px-3 py-2 text-[12px] font-semibold leading-snug">V Sovím lese zatím nikdo dospělý není. Až tvor dospěje a pošleš ho do lesa, může pomáhat.</p>'}
            <div class="grid grid-cols-3 gap-1.5">${tiles}</div>
            ${pages > 1 ? `<div class="flex items-center justify-center gap-2"><button type="button" data-helper-page="${at - 1}" ${at ? '' : 'disabled'} aria-label="Předchozí stránka" class="hn-soft btn-3d-light flex h-10 w-10 items-center justify-center rounded-xl disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button><span class="hn-ink-2 text-[12px] font-black tabular-nums">${at + 1} / ${pages}</span><button type="button" data-helper-page="${at + 1}" ${at < pages - 1 ? '' : 'disabled'} aria-label="Další stránka" class="hn-soft btn-3d-light flex h-10 w-10 items-center justify-center rounded-xl disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button></div>` : ''}
        </div>`;
    };
    // Řádek ve Víc: kdo je parťák a strážce
    const helpersLine = (state) => {
        const pt = Nest.partnerId(state);
        const gd = Nest.guardianId(state);
        const name = (id) => (id && state.c[id] ? state.c[id].name || Nest.SPECIES[state.c[id].sp].short : '');
        return `Parťák: ${pt ? name(pt) : 'nikdo'} · strážce: ${gd ? name(gd) : 'nikdo'}`;
    };

    // Tlačítko nápovědy parťáka v otázce (app.js, jen kde Nest.hintAllowed): obrázek parťáka, co udělá a kolikrát ještě dnes.
    // info = Nest.hintInfo; used = v této otázce už pomohl (tlačítko zůstane jako klidný štítek, ať se nic neposune).
    // info.quiz = Kvíz dne: „Šiška pomůže · −1 bod“ a pod tím jednou větou, co se stane (jen jednou za kvíz)
    const hintButton = (info, art, used = false) => {
        if (!info) return '';
        const helped = `${info.name} ${info.fem ? 'pomohla' : 'pomohl'}: jedna špatná odpověď je škrtnutá`;
        if (info.quiz) {
            const title = used ? helped : info.left ? `${info.name} pomůže · −1 bod` : `${info.name} teď nepomůže`;
            const note = used ? 'Otázka je za bod méně.' : info.left ? 'Škrtne jednu špatnou odpověď. V Kvízu dne jen jednou.' : 'Pomáhá jen za bod méně a odpověď už je za 1 bod.';
            return `<button type="button" data-action="nest-hint" data-nest-hint-quiz ${used || !info.left ? 'disabled' : ''} class="hn-hint-btn flex min-h-[2.75rem] w-full items-center gap-2 rounded-xl px-2 py-1 text-left leading-tight text-slate-700 ring-1 ring-slate-200 disabled:opacity-60 dark:text-slate-200 dark:ring-slate-600">
            ${art ? img(art, 'h-8 w-8 shrink-0 object-contain') : ''}<span class="min-w-0 flex-1"><span class="block wrap-anywhere text-[12.5px] font-black">${esc(title)}</span><span class="block wrap-anywhere text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(note)}</span></span>
        </button>`;
        }
        const left = used ? helped : info.left ? `${info.name} odebere jednu špatnou možnost · dnes ještě ${info.left}×` : `${info.name} dnes v tématu už ${info.fem ? 'pomohla' : 'pomohl'}, zítra zase`;
        return `<button type="button" data-action="nest-hint" ${used || !info.left ? 'disabled' : ''} class="hn-hint-btn flex min-h-[2.75rem] w-full items-center gap-2 rounded-xl px-2 py-1 text-left text-[12px] font-bold leading-tight text-slate-700 ring-1 ring-slate-200 disabled:opacity-60 dark:text-slate-200 dark:ring-slate-600">
            ${art ? img(art, 'h-8 w-8 shrink-0 object-contain') : ''}<span class="min-w-0 flex-1 wrap-anywhere">${esc(left)}</span>${used ? '' : '<span class="shrink-0 text-[11px] font-black text-slate-500 dark:text-slate-400">o bod méně</span>'}
        </button>`;
    };

    // Úroveň moudrosti dospělého v lese (oddíl 26): hvězdičky 1–10, ukazatel k další úrovni (<progress>, bez inline stylů),
    // co dá další úroveň a tlačítko Učit se (jednou denně). w = Nest.wisdomOf(c), ready = Nest.wisdomReady(...)
    const rewardText = (r) => (!r ? '' : r.item ? `dárek z Tržnice${r.f ? ` a ${plural(r.f, 'peříčko', 'peříčka', 'peříček')}` : ''}` : plural(r.f, 'peříčko', 'peříčka', 'peříček'));
    const wisdomStars = (level, max) => `<span class="hn-stars hn-wis-stars shrink-0 font-black tracking-tight" role="img" aria-label="${esc(`Úroveň ${level} z ${max}`)}">${'★'.repeat(level)}<span class="hn-stars-off">${'★'.repeat(Math.max(0, max - level))}</span></span>`;
    const wisdomBadge = (w) => (w && w.xp > 0 ? `<span data-wisdom-badge="${w.level}" class="hn-wis-badge inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 align-middle text-[11px] font-black leading-[1.15rem] tabular-nums" title="${esc(`Úroveň moudrosti ${w.level}`)}" aria-label="${esc(`Úroveň moudrosti ${w.level}`)}">★${w.level}</span>` : '');
    // Věta pod úrovní: kolik správných odpovědí zbývá do další úrovně a co přinese
    const wisdomLine = (c, w) => {
        const fem = (x, f, m) => (Nest.isMasc(x) ? m : f);
        const name = (c && c.name) || 'Tvor';
        return w.top ? `Nejvyšší úroveň! ${name} je ${fem(c, 'moudrá', 'moudrý')} jako stará sova.`
            : `Ještě ${plural(w.left, 'správná odpověď', 'správné odpovědi', 'správných odpovědí')} do úrovně ${w.level + 1}${w.reward ? `, ta přinese ${rewardText(w.reward)}` : ''}.`;
    };
    const wisdomHtml = (c, w, ready) => {
        const fem = (x, f, m) => (Nest.isMasc(x) ? m : f);
        if (!w) return '';
        const name = (c && c.name) || 'Tvor';
        const learned = fem(c, 'se učila', 'se učil');
        const line = wisdomLine(c, w);
        const bar = w.top ? '' : `<progress class="hn-wis-bar h-1.5 w-full" max="${w.next - w.from}" value="${w.xp - w.from}" aria-label="${esc(`${w.xp - w.from} z ${w.next - w.from} k další úrovni`)}"></progress>`;
        // Úroveň, hvězdičky a ukazatel vlevo, Učit se vpravo; vysvětlující věta se na nízkém displeji schová
        return `<div data-owl-wisdom="${w.level}" class="hn-soft flex flex-col gap-1 rounded-xl px-2.5 py-1.5">
            <div class="flex items-center gap-2">
                <div class="flex min-w-0 flex-1 flex-col gap-1"><span class="flex items-center gap-1.5"><b class="hn-ink min-w-0 flex-1 text-[13px] font-black leading-tight">Úroveň moudrosti ${w.level}</b>${wisdomStars(w.level, w.max)}</span>${bar}</div>
                ${ready ? `<button type="button" data-owl-learn aria-label="Učit se: otázka z kvízu" class="hn-learn-choice flex min-h-[2.75rem] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-black"><i data-lucide="graduation-cap" class="h-4 w-4"></i>Učit se</button>` : ''}
            </div>
            <p class="${ready ? 'hn-pf-hide-short ' : ''}hn-ink-2 text-[11.5px] font-semibold leading-snug">${esc(line)}</p>
            ${ready ? '' : `<p data-owl-learn-done class="hn-moss-text text-[11.5px] font-bold leading-snug">Dnes už ${esc(learned)}. Další otázka zítra.</p>`}
        </div>`;
    };
    return { wisdomHtml, wisdomLine, wisdomBadge, wisdomStars, pips, stars, traitIcon, helpersHtml, helpersLine, hintButton, HELPERS_PER_PAGE, shortDate };
});
