// Hnízdo: páry v Sovím lese, rodokmen a návštěvy rodičů, část ovladače nest-ui.js (docs/sovicka/37-parovani.md). Srdíčko mezi
// párem v lese a ♂/♀ na kartičce vybrané sovy, okno Rodokmen (původ, rodiče, mláďata, pár; ve vývojářském režimu zkratky na
// vyzkoušení), novinka o vejci od páru a o adopci (s příběhem tučňáků Roye a Sila) a rodič na návštěvě v hnízdě (klepnutí pozdraví,
// někdy přinese dárek, po chvíli sám odletí). Logika je v nest-par.js (Nest.*).
// createController v nest-ui.js volá create(ctx): ctx dává pomocníky ovladače, sdílený stav se čte přes ctx. Žádné inline styly
// (CSP), polohu ve scéně dává data-at (placeScene v nest-ui.js), polohu srdíček třídy hn-pair-<n> v src/input.css.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestParUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Host v hnízdě: vlevo na mechu vedle tvora (souřadnice obrázku pozadí: x, y, šířka, výška)
    const VISIT_AT = [0.005, 0.425, 0.25, 0.18];
    const create = (ctx) => {
        const { BTN, BTN_SOFT, calm, cut, deps, dialog, eggImg, esc, img, load, Nest, now, save, sceneMask, thumb, toast, today, render } = ctx;
        const at = (x, y, w, h) => `data-at="${x},${y},${w},${h}"`;
        const fullDate = (day) => { const [y, m, d] = String(day).split('-').map(Number); return `${d}. ${m}. ${y}`; };
        const shortDate = (day) => { const [, m, d] = String(day).split('-').map(Number); return `${d}. ${m}.`; };
        const dialogOpen = () => typeof document !== 'undefined' && Boolean(document.getElementById('dialog-overlay'));
        const nameOf = (state, id) => {
            const c = state.c[id];
            if (!c) return '';
            return c.name || (c.hatched && Nest.SPECIES[c.sp] ? Nest.SPECIES[c.sp].short : Nest.eggName(c));
        };
        // Sloveso podle pohlaví (u rodičů a hostů), jinak podle rodu druhu
        const bySex = (sex, f, m) => (sex === 'm' ? m : f);
        const sexSpan = (sex, cls = '') => (sex ? `<span data-sex="${sex}" class="hn-accent font-black ${cls}" title="${Nest.sexWord(sex)}" aria-label="${Nest.sexWord(sex)}">${Nest.sexSign(sex)}</span>` : '');
        const lookOfEntry = (p) => (p.col && p.col !== 'puvodni' ? `${p.sp}~${p.col}` : p.sp);
        const roleOf = (sex) => (sex === 'm' ? 'táta' : 'máma');
        const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
        const say = (sp) => (Nest.SPECIES[sp] ? Nest.SPECIES[sp].say || Nest.SPECIES[sp].short.toLowerCase() : 'sova');

        // ----- Soví les: srdíčko mezi párem a značka na kartičce -----
        const hearts = (state, page, kraj = 'les') => Nest.pairs(state, today()).filter(p => p.page === page && p.kraj === kraj).map(p => {
            const n = Math.floor((p.slot % Nest.krajPerPage(kraj)) / 2);
            return `<span data-pair-heart="${n}" class="hn-pair-heart ${kraj === 'les' ? `hn-pair-${n}` : 'hn-pair-kraj'}${p.same ? ' hn-pair-same' : ''} pointer-events-none absolute" aria-hidden="true"><i data-lucide="heart" class="h-full w-full"></i></span>`;
        }).join('');
        const badge = (state, id) => {
            const sex = Nest.sexOf(state, id);
            const paired = Boolean(Nest.pairOf(state, id, today()));
            return `${sex ? ` ${sexSpan(sex)}` : ''}${paired ? ' <span data-forest-pair class="hn-pair-ico inline-flex align-[-2px]" title="V páru" aria-label="V páru"><i data-lucide="heart" class="h-3.5 w-3.5"></i></span>' : ''}`;
        };
        // Nový pár (vznikl dnes, třeba po stěhování): krátká zpráva jednou za spuštění
        const toasted = new Set();
        const forestNews = () => {
            const state = load();
            const t = today();
            for (const p of Nest.pairs(state, t)) {
                const key = [p.a, p.b].sort().join('|');
                if (toasted.has(key)) continue;
                toasted.add(key);
                if (state.c[p.a].pr && state.c[p.a].pr.d === t) toast(`${nameOf(state, p.a)} a ${nameOf(state, p.b)} jsou teď pár.`);
            }
        };

        // ----- Okno Rodokmen -----
        // Oddíl 41: u rodiče, který je ještě ve hře, současné jméno a pod ním rodné jméno, když se liší (born)
        const bornOf = (state, p) => (p.live && state.c[p.id] && Nest.nameInfo ? Nest.nameInfo(state.c[p.id], today()).born : '');
        const parentCard = (p, own, born = '') => `
            <div data-pedigree-parent="${esc(p.id)}" class="hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-2xl px-1.5 py-1.5 text-center">
                ${img(Nest.owlArt(lookOfEntry(p), 5), 'hn-ped-pic object-contain')}
                <p class="hn-ink wrap-anywhere text-[13px] font-black leading-tight">${esc(p.name)} ${sexSpan(p.sex)}</p>
                ${born ? `<p data-pedigree-born="${esc(born)}" class="hn-ink-2 wrap-anywhere text-[10.5px] font-semibold leading-tight">Rodné jméno: ${esc(born)}</p>` : ''}
                <p class="hn-ink-2 text-[11px] font-bold leading-tight">${esc(Nest.SPECIES[p.sp].short)}${p.col && p.col !== 'puvodni' && Nest.COLORS[p.col] ? ` · ${esc(Nest.COLORS[p.col].name)}` : ''}</p>
                <p class="hn-ink-2 text-[11px] font-semibold leading-tight">${esc(p.live ? cap(p.where) : own ? 'Už tu není' : 'U jiného hráče')}</p>
                ${p.grand.length ? `<p class="hn-ink-2 text-[10.5px] font-semibold leading-tight">Rodiče: ${esc(p.grand.join(' a '))}</p>` : ''}
            </div>`;
        const pairText = (state, id, info) => {
            if (!info) return '';
            if (!info.can) {
                const tip = Nest.pairSp(state.c[id].sp) ? ` Pár tvoří dva dospělí stejného druhu, kteří bydlí hned vedle sebe, oba s Poutem aspoň ${Nest.PAIR_POUTO}.` : '';
                return `${info.why}${tip}`;
            }
            const who = `${nameOf(state, info.partner)}`;
            const next = info.full ? ` ${info.same ? 'Adoptované vejce' : 'Vejce'} počká, až bude ve skladu vajec místo.`
                : info.due ? ` ${info.same ? 'Další adopce' : 'Další vejce'} nejdřív ${shortDate(info.due)}` : '';
            return `V páru s tvorem ${who} od ${shortDate(info.since)}${info.same ? ' Stejnopohlavní pár vejce adoptuje.' : ''}${next}`;
        };
        const devRow = (state, id) => {
            if (!(deps.dev && deps.dev())) return '';
            const c = state.c[id];
            const list = [];
            if (c.hatched && c.w === 'forest') list.push(['pair', 'Najít partnera'], ['same', 'Stejnopohlavní pár'], ['egg', 'Vejce hned']);
            if (c.rd && c.rd.h === Nest.seedMark(state) && Nest.inHome(c)) list.push(['visit', 'Návštěva teď']);
            if (!list.length) return '';
            return `<div data-ped-dev-row class="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-dashed border-amber-400/70 p-1">${list.map(([key, label]) => `<button type="button" data-ped-dev="${key}" class="${BTN_SOFT} !min-h-[2.5rem] !px-2 text-[12px]">${label}</button>`).join('')}</div>`;
        };
        const pedigreeHtml = (state, id, back) => {
            const t = today();
            const c = state.c[id];
            const ped = Nest.pedigree(state, id, t);
            const own = Boolean(c.rd) && c.rd.h === Nest.seedMark(state);
            const kids = ped.kids.filter(k => state.c[k]);
            const species = c.hatched && Nest.SPECIES[c.sp] ? Nest.SPECIES[c.sp].short : Nest.knownEgg(state, c) ? `Vylíhne se ${say(c.sp)}` : 'Vejce';
            const parents = ped.parents.length
                ? `<div class="grid grid-cols-2 gap-1.5">${ped.parents.map(p => parentCard(p, own, bornOf(state, p))).join('')}</div>${ped.z === 'adopce' ? '<p class="hn-ink-2 px-0.5 text-[11.5px] font-semibold leading-snug">Vejce adoptovali. Biologičtí rodiče nejsou známí.</p>' : ''}`
                : ped.secret ? '<p data-pedigree-secret class="hn-panel hn-ink-2 rounded-2xl px-3 py-2 text-[12px] font-semibold leading-snug">Vejce je od páru jiného hráče. Rodiče se ukážou, až se vejce vylíhne.</p>'
                : `<p data-pedigree-none class="hn-panel hn-ink-2 rounded-2xl px-3 py-2 text-[12px] font-semibold leading-snug">Rodiče nejsou známí. Zapisují se jen u vajec od páru.</p>`;
            const pair = pairText(state, id, ped.pair);
            return `<div data-pedigree="${esc(id)}" class="flex flex-col gap-2 short:gap-1.5">
                <div class="hn-panel flex items-center gap-2.5 rounded-2xl px-3 py-1.5">
                    <span class="relative block h-12 w-12 shrink-0">${thumb(c, 'absolute inset-0 h-full w-full')}</span>
                    <div class="min-w-0 flex-1">
                        <p class="hn-ink wrap-anywhere text-[14px] font-black leading-tight">${esc(nameOf(state, id))} ${sexSpan(ped.sex)} <span class="hn-ink-2 text-[12px] font-bold">· ${esc(species)}</span></p>
                        <p data-pedigree-origin="${esc(ped.origin.z)}" class="hn-ink-2 text-[12px] font-bold leading-tight">${esc(ped.origin.text)}${ped.day ? ` · ${esc(fullDate(ped.day))}` : ''}</p>
                    </div>
                </div>
                <p class="hn-ink-2 px-0.5 text-[11px] font-black uppercase tracking-wide">${ped.z === 'adopce' ? 'Adoptivní rodiče' : 'Rodiče'}</p>
                ${parents}
                ${kids.length ? `<div data-pedigree-kids="${kids.length}" class="hn-panel flex items-center gap-2 rounded-2xl px-3 py-1">
                    <p class="hn-ink shrink-0 text-[12.5px] font-black">Mláďata ${kids.length}</p>
                    <div class="flex min-w-0 flex-1 flex-wrap justify-end gap-1">${kids.slice(0, 6).map(k => `<span class="relative block h-9 w-9" title="${esc(nameOf(state, k))}">${thumb(state.c[k], 'absolute inset-0 h-full w-full')}</span>`).join('')}</div>
                </div>` : ''}
                ${pair ? `<div data-pedigree-pair="${ped.pair.can ? 'ano' : 'ne'}" class="hn-panel flex items-start gap-2 rounded-2xl px-3 py-1.5"><span class="hn-pair-ico mt-0.5 flex shrink-0"><i data-lucide="heart" class="h-4 w-4"></i></span><p class="hn-ink-2 min-w-0 flex-1 text-[12px] font-semibold leading-snug">${esc(pair)}</p></div>` : ''}
                ${devRow(state, id)}
                ${back ? `<button type="button" data-ped-back class="${BTN_SOFT} w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět do profilu</button>` : ''}
            </div>`;
        };
        const DEV_DONE = { pair: 'Partner sedí na vedlejší větvi.', same: 'Stejnopohlavní partner sedí na vedlejší větvi.', egg: 'Vejce je ve skladu.', visit: 'Rodič přiletí do hnízda.' };
        const openPedigree = (id, back = null) => {
            const state = load();
            if (!state.c[id]) return;
            dialog('Rodokmen', pedigreeHtml(state, id, back), (event) => {
                if (event.target.closest('[data-ped-back]')) { if (back) back(); return; }
                const dev = event.target.closest('[data-ped-dev]');
                if (!dev) return;
                const key = dev.dataset.pedDev;
                // Jako nástroje Vývojáře: první zkouška založí zálohu Hnízda (app.js devBegin), do účtu se nic nesynchronizuje
                if (deps.devBegin) deps.devBegin();
                const s = load();
                const result = key === 'egg' ? Nest.devPairEgg(s, id, today(), now()) : key === 'visit' ? Nest.devVisit(s, id, today(), now())
                    : Nest.devPair(s, id, today(), now(), key === 'same');
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                deps.showToast(DEV_DONE[key]);
                render();
                openPedigree(id, back);
            });
        };

        // ----- Novinka: vejce od páru a adopce (jednou, rd.v) -----
        const newsHtml = (state, id) => {
            const c = state.c[id];
            const names = c.rd.p.map(p => (state.c[p.i] && state.c[p.i].name) || p.n || Nest.SPECIES[p.s].short);
            const both = c.rd.p.every(p => p.x === 'f') ? 'f' : 'm';
            const story = c.rd.z === 'adopce'
                ? `${names[0]} a ${names[1]} spolu tvoří pár a ${bySex(both, 'adoptovaly', 'adoptovali')} vejce, o které se jiný pár nemohl postarat. Stejně to kdysi udělali tučňáci uzdičkoví Roy a Silo v zoo v Central Parku v New Yorku: dva samci spolu zkoušeli zahřívat kámen, a tak jim ošetřovatel dal druhé vejce od páru, který by obě vejce nezahřál. Vylíhlo se z něj mládě Tango a oba ho vychovali.`
                : `${names[0]} a ${names[1]} mají vejce. Vylíhne se z něj ${say(c.sp)}.`;
            return `<div data-pair-news="${esc(id)}" data-pair-kind="${c.rd.z}" class="flex flex-col items-center gap-2.5 text-center">
                <span class="relative block h-20 w-20 short:h-16 short:w-16">${eggImg(Nest.eggLook(c), 'absolute inset-0 h-full w-full')}</span>
                <p class="hn-ink text-[13.5px] font-semibold leading-snug">${esc(story)}</p>
                <p class="hn-ink-2 text-[12px] font-semibold leading-snug">Vejce leží ve skladu a nevychladne. Do hnízda ho vložíš, až budeš chtít.</p>
                <div class="grid w-full grid-cols-2 gap-2">
                    <button type="button" data-pair-news-open class="${BTN_SOFT}"><i data-lucide="network" class="h-4 w-4"></i>Rodokmen</button>
                    <button type="button" data-close class="${BTN}">Rozumím</button>
                </div>
            </div>`;
        };
        const news = () => {
            if (ctx.busy || dialogOpen()) return;
            const state = load();
            const ids = Nest.pairNews(state);
            if (!ids.length) return;
            const id = ids[0];
            const seen = Nest.seeNews(state, id);
            if (seen.ok) save(seen.state);
            const title = state.c[id].rd.z === 'adopce' ? 'Adoptované vejce' : 'Vejce od páru';
            dialog(title, newsHtml(state, id), (event) => {
                if (event.target.closest('[data-pair-news-open]')) openPedigree(id);
            });
        };

        // ----- Návštěva rodiče v hnízdě -----
        const shown = new Map(); // klíč návštěvy → kdy se host poprvé ukázal (ms), během spuštění
        const expired = [];
        let visitTimer = 0;
        const stayMs = () => Nest.VISIT_STAY * 1000;
        const visitLayer = (state, v, place) => {
            if (!v || !v.id) return '';
            const t = today();
            const visit = Nest.visitOf(state, v.id, t);
            if (!visit) return '';
            const key = `${v.id}|${t}`;
            if (shown.has(key) && now() - shown.get(key) >= stayMs()) { expired.push(v.id); return ''; }
            const p = state.c[visit.parent];
            const sex = Nest.sexOf(state, visit.parent);
            const name = nameOf(state, visit.parent);
            const look = Nest.lookOf(p);
            const art = Nest.owlArt(look, 5);
            const [x, y, w, h] = VISIT_AT;
            return `<div data-nest-layer="navsteva" class="pointer-events-none absolute left-0 top-0 h-full w-full">
                <button type="button" data-action="nest-visit" data-id="${esc(v.id)}" data-key="${esc(key)}" data-visit="${esc(visit.parent)}" data-place="${esc(place)}" ${at(x, y, w, h)} aria-label="${esc(`Na návštěvě je ${roleOf(sex)} ${name}. Klepni a pozdrav ${bySex(sex, 'ji', 'ho')}`)}" class="hn-visit pointer-events-auto absolute">
                    <span class="hn-visit-in relative block h-full w-full">
                        <span class="hn-visit-bob relative block h-full w-full">
                            ${cut(sceneMask(art), `${img(art, 'absolute inset-0 h-full w-full object-contain')}${img(Nest.owlArt(look, 5, 'zavrene'), 'hn-visit-blink absolute inset-0 h-full w-full object-contain')}`)}
                        </span>
                    </span>
                    ${visit.gift ? `<span class="hn-visit-gift pointer-events-none absolute" aria-hidden="true">${img(`${Nest.ART}/darek-od-sovy.webp`, 'h-full w-full object-contain drop-shadow')}</span>` : ''}
                </button>
            </div>`;
        };
        const giftWords = (out) => [
            ...Object.entries((out && out.i) || {}).map(([item, n]) => `${Nest.ITEMS[item].name.toLowerCase()}${n > 1 ? ` ×${n}` : ''}`),
            ...(out && out.f ? [`${out.f} ${out.f >= 2 && out.f <= 4 ? 'peříčka' : 'peříček'}`] : [])
        ].join(' a ');
        const flyAway = (button, after) => {
            button.classList.add('hn-visit-out');
            button.disabled = true;
            setTimeout(after, calm() ? 0 : 700);
        };
        const visitTap = (button) => {
            if (!button || button.disabled) return;
            const id = button.dataset.id;
            const state = load();
            const parent = button.dataset.visit;
            const sex = Nest.sexOf(state, parent);
            const name = `${cap(roleOf(sex))} ${nameOf(state, parent)}`;
            const result = Nest.greetVisit(state, id, today());
            if (!result.ok) { button.remove(); return; }
            save(result.state);
            const gift = giftWords(result.grant);
            toast(gift ? `${name} ${bySex(sex, 'přinesla', 'přinesl')} dárek: ${gift}.` : `${name} se ${bySex(sex, 'přišla', 'přišel')} podívat a zase ${bySex(sex, 'odletěla', 'odletěl')}.`);
            flyAway(button, () => render());
        };
        // Host po chvíli odletí sám (bez dárku); jen když je hnízdo pořád na obrazovce
        const leave = (button) => {
            if (!button || !button.isConnected || button.disabled) return;
            const state = load();
            const parent = button.dataset.visit;
            const sex = Nest.sexOf(state, parent);
            const result = Nest.greetVisit(state, button.dataset.id, today(), true);
            if (result.ok) save(result.state);
            toast(`${cap(roleOf(sex))} ${nameOf(state, parent)} ${bySex(sex, 'odletěla', 'odletěl')}.`);
            flyAway(button, () => { if (button.isConnected) button.remove(); });
        };
        const afterPaint = (name) => {
            clearTimeout(visitTimer);
            // Návštěvy, které vypršely mimo obrazovku hnízda: hotovo bez dárku
            while (expired.length) {
                const id = expired.pop();
                const result = Nest.greetVisit(load(), id, today(), true);
                if (result.ok) save(result.state);
            }
            const button = typeof document !== 'undefined' && deps.appContent.querySelector('[data-action="nest-visit"]');
            if (button) {
                const key = button.dataset.key;
                if (!shown.has(key)) shown.set(key, now());
                visitTimer = setTimeout(() => leave(button), Math.max(0, stayMs() - (now() - shown.get(key))));
            }
            if (name === 'forest') forestNews();
            news();
        };
        return { hearts, badge, openPedigree, pedigreeHtml, visitLayer, visitTap, afterPaint, news };
    };
    return { create, VISIT_AT };
});
