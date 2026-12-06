// Hnízdo: schopnosti tvorů (docs/SOVICKA.md oddíl 23). Jen skládání HTML bez stavu a bez DOMu, logiku má nest.js (traitsOf, oboryOf,
// talentOf, signOf, partnerId, guardianId, skillsView); nest-ui.js odsud bere okno Schopnosti, výběr parťáka a strážce, souhrn ve Víc
// a tlačítko nápovědy parťáka v tréninku (app.js). Pro děti: jen pírka a hvězdičky, u každé vlastnosti jedna věta, kdy roste.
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
    const fem = (c, f, m) => (c && Nest.isMasc(c) ? m : f);
    // Pírka 1–5 (obrázek pírka; vypnutá jsou šedá a průsvitná)
    const pips = (n, cls = 'h-4 w-4') => `<span class="flex shrink-0 items-center" role="img" aria-label="${esc(`${n} z ${Nest.TRAIT_MAX} pírek`)}">${Array.from({ length: Nest.TRAIT_MAX }, (_, i) => img(`${ART}/pericko.webp`, `${cls} object-contain${i < n ? '' : ' hn-pip-off'}`)).join('')}</span>`;
    const stars = (n, max = 3) => `<span class="hn-stars shrink-0 font-black tracking-tight" role="img" aria-label="${esc(`${n} ${n === 1 ? 'hvězdička' : n <= 4 ? 'hvězdičky' : 'hvězdiček'} ze ${max}`)}">${'★'.repeat(n)}<span class="hn-stars-off">${'★'.repeat(Math.max(0, max - n))}</span></span>`;
    const traitIcon = (t, cls = 'h-7 w-7') => `<span class="hn-trait hn-trait-${t} flex ${cls} shrink-0 items-center justify-center rounded-full" aria-hidden="true"><i data-lucide="${Nest.TRAIT_INFO[t].icon}" class="h-[58%] w-[58%]"></i></span>`;
    const topicArt = (topic, cls) => img(`icons/topics/${topic}.webp`, `${cls} shrink-0 object-contain`);

    // Souhrn v okně Víc (pod povahou): čtyři vlastnosti s čísly a nejlepší obor; klepnutí otevře okno Schopnosti
    const summaryHtml = (sk) => {
        if (!sk) return '';
        const best = [...sk.obory].sort((a, b) => b.stars - a.stars || b.drops - a.drops)[0];
        return `<button type="button" data-menu="skills" aria-label="Schopnosti" class="hn-soft mt-1 flex min-h-[2.75rem] w-full items-center gap-1.5 rounded-xl px-2 py-1 text-left">
            <span class="flex flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">${Nest.TRAITS.map(t => `<span class="flex items-center gap-0.5" title="${esc(Nest.TRAIT_INFO[t].name)}">${traitIcon(t, 'h-5 w-5')}<b class="hn-ink text-[13px] tabular-nums">${sk.traits[t]}</b></span>`).join('')}
            ${best ? `<span class="flex items-center gap-0.5">${topicArt(best.topic, 'h-5 w-5')}${stars(best.stars)}</span>` : ''}${sk.sign ? `<i data-lucide="${sk.sign.icon}" class="hn-accent h-4 w-4" aria-label="${esc(sk.sign.name)}"></i>` : ''}</span>
            <span class="hn-ink shrink-0 text-[12.5px] font-black">Schopnosti</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i>
        </button>`;
    };

    // Okno Schopnosti: vlastnosti (pírka a věta, kdy roste), dnešní jiskra, talent, obory, naučená věta, znamení a číslo.
    // opts: { thumb (HTML obrázku), roles (true = tlačítka Parťák a Strážce, jen dospělý v lese) }
    const skillsHtml = (v, sk, opts = {}) => {
        const c = v.c;
        const traitRows = Nest.TRAITS.map(t => `<div data-trait="${t}" class="flex items-center gap-2">
                ${traitIcon(t)}
                <span class="min-w-0 flex-1"><span class="flex items-center justify-between gap-1"><b class="hn-ink text-[13.5px] font-black leading-tight">${esc(Nest.TRAIT_INFO[t].name)}</b>${pips(sk.traits[t])}</span>
                <span class="hn-ink-2 block text-[11px] font-semibold leading-[1.2]">${esc(Nest.TRAIT_INFO[t].grows)}</span></span>
            </div>`).join('');
        const spark = sk.spark ? `<p data-spark="${sk.spark}" class="hn-ink-2 text-[11px] font-bold leading-snug">Za dnešní péči dostane jiskru, zatím pro vlastnost <b class="hn-ink">${esc(Nest.TRAIT_INFO[sk.spark].name)}</b>.</p>` : '';
        const talent = sk.talent ? `<div data-talent class="flex items-start gap-2"><span class="hn-disc flex h-7 w-7 shrink-0 items-center justify-center rounded-full" aria-hidden="true"><i data-lucide="paw-print" class="h-4 w-4"></i></span>
            <p class="hn-ink-2 min-w-0 flex-1 text-[11.5px] font-semibold leading-[1.25]"><b class="hn-ink text-[13px] font-black">${esc(sk.talent.name)}</b> ${stars(sk.talent.stars)} · talent druhu<br>${esc(sk.talent.text)} ${v.adult ? `Jako strážce hnízda jednou za ${plural(sk.talent.every, 'den', 'dny', 'dní')}.` : 'Pomáhá jako strážce hnízda, až dospěje.'}</p></div>` : '';
        const obory = sk.obory.length
            ? sk.obory.map(o => `<span data-obor="${o.topic}" class="hn-panel flex min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1">${topicArt(o.topic, 'h-7 w-7')}<span class="min-w-0"><span class="hn-ink block wrap-anywhere text-[12px] font-black leading-tight">${esc(o.name)} ${stars(o.stars)}</span><span class="hn-ink-2 block text-[10.5px] font-bold leading-tight">${esc(o.level)} · ${o.next ? `${o.drops}/${o.next} kapek` : `${o.drops} kapek`}</span></span></span>`).join('')
            : `<p class="hn-ink-2 col-span-2 text-[11.5px] font-semibold leading-snug">${v.phase >= 4 ? 'Obor se ukáže po první správné odpovědi, kterou spolu dáte.' : `První obor se ukáže v dospívání podle témat, ve kterých spolu správně odpovídáte. Teď sbírá kapky: ${sk.drops}.`}</p>`;
        const sentence = sk.sentence ? `<p data-sentence class="hn-ink-2 text-[11.5px] font-semibold italic leading-snug">${esc(fem(c, 'Naučila', 'Naučil'))} se v kvízu: „${esc(sk.sentence.text)}“</p>` : '';
        const sign = sk.sign ? `<span data-sign="${sk.sign.id}" class="hn-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-black"><i data-lucide="${sk.sign.icon}" class="hn-accent h-3.5 w-3.5"></i>${esc(sk.sign.name)}</span>` : '';
        const roles = opts.roles ? `<div class="grid grid-cols-2 gap-1.5">
                <button type="button" data-skills-role="pt" aria-pressed="${sk.partner}" class="${sk.partner ? 'hn-role-on' : 'hn-soft'} btn-3d-light flex min-h-[2.75rem] items-center justify-center gap-1 rounded-2xl px-2 text-[12.5px] font-black"><i data-lucide="${sk.partner ? 'circle-check' : 'graduation-cap'}" class="h-4 w-4"></i>${sk.partner ? 'Parťák' : 'Za parťáka'}</button>
                <button type="button" data-skills-role="gd" aria-pressed="${sk.guardian}" class="${sk.guardian ? 'hn-role-on' : 'hn-soft'} btn-3d-light flex min-h-[2.75rem] items-center justify-center gap-1 rounded-2xl px-2 text-[12.5px] font-black"><i data-lucide="${sk.guardian ? 'circle-check' : 'shield-check'}" class="h-4 w-4"></i>${sk.guardian ? 'Strážce' : 'Za strážce'}</button>
            </div>` : '';
        return `<div data-nest-skills="${esc(v.id)}" class="flex flex-col gap-2">
            <div class="flex items-center gap-2.5">${opts.thumb || ''}
                <div class="min-w-0 flex-1"><p class="hn-ink wrap-anywhere text-[15px] font-black leading-tight">${esc(v.name)}</p>
                <p class="hn-ink-2 text-[11.5px] font-bold leading-snug">${esc(v.species ? v.species.name : '')} · vylíhl${fem(c, 'a', '')} se ${esc(shortDate(c.hatched))}</p>
                <p class="flex flex-wrap items-center gap-1"><span data-serial class="hn-ink-2 text-[11px] font-black tabular-nums tracking-wider">č. ${esc(sk.serial)}</span>${sign}</p></div>
            </div>
            <div class="flex flex-col gap-1.5">${traitRows}</div>
            ${spark}
            ${talent}
            <div data-obory class="grid grid-cols-2 gap-1.5">${obory}</div>
            ${sentence}
            ${roles}
            <div class="grid grid-cols-2 gap-1.5">
                <button type="button" data-skills-card class="btn-3d flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl bg-brand-700 px-3 text-sm font-black text-white"><i data-lucide="layers" class="h-4 w-4"></i>Karta</button>
                <button type="button" data-close class="btn-3d-light hn-soft flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold">Zavřít</button>
            </div>
        </div>`;
    };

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
        const tabs = [['pt', 'Parťák v tréninku'], ['gd', 'Strážce hnízda']].map(([id, label]) => `<button type="button" role="tab" data-helper-tab="${id}" aria-selected="${role === id}" class="min-h-[2.5rem] rounded-xl px-1 text-[12.5px] font-black leading-tight ${role === id ? 'hn-tab-on' : 'hn-tab'}">${label}</button>`).join('');
        const note = role === 'pt'
            ? 'Parťák v tréninku a procvičování odebere v otázce ze svého oboru jednu špatnou možnost: s ★ jednou denně, s ★★ dvakrát, s ★★★ třikrát. V Kvízu dne, Dnešních otázkách, výzvách, turnaji ani v žádné soutěži nepomáhá.'
            : 'Strážce pomáhá mláděti v hnízdě: podle svého talentu mu občas něco přinese. Čím víc pírek Pouta, tím častěji. V kvízu nepomáhá a pravidla péče nemění.';
        return `<div data-nest-helpers="${role}" class="flex flex-col gap-2">
            <div role="tablist" class="hn-tabs grid shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${tabs}</div>
            <p class="hn-ink-2 px-0.5 text-[11.5px] font-semibold leading-snug">${note}</p>
            ${adults.length ? '' : '<p data-helpers-empty class="hn-panel hn-ink-2 rounded-2xl px-3 py-2 text-[12px] font-semibold leading-snug">V Sovím lese zatím nikdo dospělý není. Až tvor doroste a pošleš ho do lesa, může pomáhat.</p>'}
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

    // Tlačítko nápovědy parťáka v otázce tréninku (app.js, jen kde Nest.hintAllowed): obrázek parťáka, co udělá a kolikrát ještě dnes.
    // info = Nest.hintInfo; used = v této otázce už pomohl (tlačítko zůstane jako klidný štítek, ať se nic neposune)
    const hintButton = (info, art, used = false) => {
        if (!info) return '';
        const left = used ? `${info.name} pomohl${info.fem ? 'a' : ''}: jedna špatná možnost je pryč` : info.left ? `${info.name} odebere jednu špatnou možnost · dnes ještě ${info.left}×` : `${info.name} dnes v tématu už ${info.fem ? 'pomohla' : 'pomohl'}, zítra zase`;
        return `<button type="button" data-action="nest-hint" ${used || !info.left ? 'disabled' : ''} class="hn-hint-btn flex min-h-[2.75rem] w-full items-center gap-2 rounded-xl px-2 py-1 text-left text-[12px] font-bold leading-tight text-slate-700 ring-1 ring-slate-200 disabled:opacity-60 dark:text-slate-200 dark:ring-slate-600">
            ${art ? img(art, 'h-8 w-8 shrink-0 object-contain') : ''}<span class="min-w-0 flex-1 wrap-anywhere">${esc(left)}</span>${used ? '' : '<span class="shrink-0 text-[11px] font-black text-slate-500 dark:text-slate-400">o bod méně</span>'}
        </button>`;
    };

    // Úroveň moudrosti dospělého v lese (oddíl 26): hvězdičky 1–10, ukazatel k další úrovni (<progress>, bez inline stylů),
    // co dá další úroveň a tlačítko Učit se (jednou denně). w = Nest.wisdomOf(c), ready = Nest.wisdomReady(...)
    const rewardText = (r) => (!r ? '' : r.item ? `dárek z Tržnice${r.f ? ` a ${plural(r.f, 'peříčko', 'peříčka', 'peříček')}` : ''}` : plural(r.f, 'peříčko', 'peříčka', 'peříček'));
    const wisdomStars = (level, max) => `<span class="hn-stars hn-wis-stars shrink-0 font-black tracking-tight" role="img" aria-label="${esc(`Úroveň ${level} z ${max}`)}">${'★'.repeat(level)}<span class="hn-stars-off">${'★'.repeat(Math.max(0, max - level))}</span></span>`;
    const wisdomBadge = (w) => (w && w.xp > 0 ? `<span data-wisdom-badge="${w.level}" class="hn-wis-badge inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 align-middle text-[11px] font-black leading-[1.15rem] tabular-nums" title="${esc(`Úroveň moudrosti ${w.level}`)}" aria-label="${esc(`Úroveň moudrosti ${w.level}`)}">★${w.level}</span>` : '');
    const wisdomHtml = (c, w, ready) => {
        if (!w) return '';
        const name = (c && c.name) || 'Tvor';
        const learned = fem(c, 'se učila', 'se učil');
        const line = w.top ? `Nejvyšší úroveň! ${name} je ${fem(c, 'moudrá', 'moudrý')} jako stará sova.`
            : `Ještě ${plural(w.left, 'správná odpověď', 'správné odpovědi', 'správných odpovědí')} do úrovně ${w.level + 1}${w.reward ? `, ta přinese ${rewardText(w.reward)}` : ''}.`;
        return `<div data-owl-wisdom="${w.level}" class="hn-soft flex flex-col gap-1 rounded-xl px-2.5 py-1.5">
            <div class="flex items-center gap-2"><b class="hn-ink min-w-0 flex-1 text-[13px] font-black leading-tight">Úroveň moudrosti ${w.level}</b>${wisdomStars(w.level, w.max)}</div>
            ${w.top ? '' : `<progress class="hn-wis-bar h-1.5 w-full" max="${w.next - w.from}" value="${w.xp - w.from}" aria-label="${esc(`${w.xp - w.from} z ${w.next - w.from} k další úrovni`)}"></progress>`}
            <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">${esc(line)}</p>
            ${ready ? `<button type="button" data-owl-learn class="hn-learn-choice flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-[13.5px] font-black"><i data-lucide="graduation-cap" class="h-4 w-4"></i>Učit se: otázka z kvízu</button>`
                : `<p data-owl-learn-done class="hn-moss-text text-[11.5px] font-bold leading-snug">Dnes už ${esc(learned)}. Další otázka zítra.</p>`}
        </div>`;
    };
    return { wisdomHtml, wisdomBadge, wisdomStars, pips, stars, traitIcon, summaryHtml, skillsHtml, helpersHtml, helpersLine, hintButton, HELPERS_PER_PAGE, shortDate };
});
