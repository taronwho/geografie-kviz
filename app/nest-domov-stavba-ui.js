// Hnízdo: okno Stavba domova, část ovladače nest-ui.js (docs/sovicka/164-stavba-domova.md). Domov pro ptáka, který na strom nepatří:
// tři kroky, scéna je napřed jen náčrt a s každým krokem se kolem pelíšku vybarví o kus víc. Cedulka Domov ve scéně, řádek po
// vylíhnutí, záložky, když se staví víc věcí naráz, a oslava hotového domova. Logika je v nest-domov-stavba.js.
// Hnízdo ve větvích (oddíl 171) se staví už pro vejce: texty o vejci řeknou jen to, kam patří, nikdy kdo se vylíhne.
// Texty nikdy nejmenují tvory, které hráč nezná. Žádné inline styly (CSP), jen třídy z src/input.css (.hn-dom-*).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDomovStavbaUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Materiál malými písmeny do věty „Ještě chybí: 2× orobinec“
    const LACK = { hlina: 'hlína', oblazky: 'oblázky', 'sucha-trava': 'suchá tráva', 'spadane-listi': 'spadané listí', orobinec: 'orobinec', kapradi: 'kapradí', proutky: 'vrbové proutky' };
    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, dialog, esc, flyIn, go, img, load, Nest, now, openEggs, openTree, placeIcon, pragueHour, progressBar, render, save, sound, timeOfDay, today } = ctx;
        const nameOf = (id) => Nest.DOMOVY[id].name;
        const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);

        // ----- Cedulka ve scéně -----
        // Který domov se týká tohohle místa: mládě, které v něm bydlí, nebo (v dubu, když se žádné hnízdo nestaví) první rozestavěný
        const plaqueHome = (state, place) => {
            const id = Nest.homeId(state, place);
            const own = id ? Nest.homeWanted(state, state.c[id]) : '';
            return own || (place === 'nest' && !Nest.building(state) ? Nest.homesToBuild(state)[0] || '' : '');
        };
        const plaque = (state, place) => {
            const home = plaqueHome(state, place);
            if (!home) return '';
            const b = Nest.homeInfo(state, today(), home);
            if (!b || b.id !== home) return '';
            return `<button type="button" data-action="nest-build-home" data-home="${home}" data-kid="${esc(Nest.homeId(state, place) || '')}" aria-label="${esc(`Stavba domova: ${nameOf(home)}, hotovo ${b.pct} %${b.can ? ', další krok jde postavit' : ''}`)}" class="hn-plaque absolute bottom-2 left-1/2 z-10 flex min-h-[2.75rem] -translate-x-1/2 items-center gap-1.5 rounded-xl pl-1 pr-2 text-[12.5px] font-black">${placeIcon(home, 'h-9 w-9', timeOfDay(pragueHour()))}<span class="flex flex-col items-start leading-tight"><span class="text-[11px]">Domov</span><span class="tabular-nums">${b.pct} %</span></span>${b.can ? '<span aria-hidden="true" data-build-ready class="hn-due -ml-0.5 h-2 w-2 shrink-0 self-start rounded-full"></span>' : ''}</button>`;
        };

        // ----- Po vylíhnutí (okno se jménem, nest-jmeno-ui.js) -----
        // { place, title, text }, nebo null, když mládě domov nepotřebuje
        const hatchLine = (state, id) => {
            const c = state.c[id];
            const home = Nest.homeWanted(state, c);
            if (!home) return null;
            return {
                place: home, fresh: false, build: true, title: `Domov ke stavbě: ${nameOf(home)}`,
                text: `${Nest.whyHome(home, c.sp)} Postav mu domov z materiálu, který teď dostaneš za hry a péči. Zatím se má dobře ${Nest.whereOf(c.w)} a nic nespěchá.`
            };
        };

        // ----- Okno -----
        // Co všechno se teď staví: domovy a hnízdo na stromě. Jen jedna věc = žádné záložky
        const tabsHtml = (state, on) => {
            const homes = Nest.homesToBuild(state);
            const tree = Nest.building(state) ? Nest.buildInfo(state, today()).site : '';
            if (homes.length + (tree ? 1 : 0) < 2) return '';
            const tab = (id, label) => `<button type="button" role="tab" data-build-tab="${id}" aria-selected="${id === on}" class="min-h-[2.75rem] min-w-0 flex-1 rounded-xl px-1.5 text-[12.5px] font-black leading-tight ${id === on ? 'hn-tab-on' : 'hn-tab'}">${esc(label)}</button>`;
            return `<div role="tablist" aria-label="Co stavíš" class="hn-tabs flex w-full shrink-0 flex-wrap gap-1 rounded-2xl p-1">${homes.map(id => tab(id, Nest.DOMOVY[id].short)).join('')}${tree ? tab('strom', cap(Nest.SITE_INFO[tree].name)) : ''}</div>`;
        };
        const builtText = (b) => `Postaveno ${b.stage} ze ${b.stages.length}`;
        const art = (id, n) => `<img src="${esc(Nest.sceneArt(id, timeOfDay(pragueHour())))}" alt="" draggable="false" data-home-art="${n}" class="hn-dom-r${n} absolute inset-0 h-full w-full">`;
        const sceneHtml = (b) => `<div data-build-scene role="img" aria-label="${esc(`${nameOf(b.id)}: postavené kroky ${b.stage} z ${b.stages.length}`)}" class="hn-bld-scene hn-dom-scene relative w-full shrink-0 overflow-hidden rounded-2xl">
                <div data-build-frame class="hn-bld-frame absolute left-0 w-full">
                    ${img(Nest.sceneArt(b.id, timeOfDay(pragueHour())), 'hn-dom-sketch absolute inset-0 h-full w-full')}
                    <span data-build-target aria-hidden="true" class="hn-dom-bed pointer-events-none absolute"></span>
                    ${b.stage ? art(b.id, b.stage) : ''}
                </div>
                <span aria-hidden="true" class="hn-plaque absolute left-2 top-2 rounded-lg px-2 py-1 text-[11.5px] font-black">${builtText(b)}</span>
            </div>`;
        const who = (state, b, kid) => {
            const id = b.kids.includes(kid) ? kid : b.kids[0];
            const c = id ? state.c[id] : null;
            const crown = b.id === Nest.CROWN;
            if (c && !c.hatched) return `Tohle vejce sem patří. Až bude hotovo, samo se sem přestěhuje a péče mu zůstane. ${c.w === 'sklad' ? 'Zatím čeká ve skladu.' : `Zatím je mu dobře ${c.w === 'nest' ? 'v dubu' : Nest.whereOf(c.w)}.`} Když se vylíhne dřív, nic se neděje.`;
            const why = c ? Nest.whyHome(b.id, c.sp) : b.why[0] || '';
            return `${why ? `${why} ` : ''}${c ? `Až bude hotovo, bydlet tu bude ${c.name || 'tvoje mládě'}.` : crown ? 'Hnízdo ti zůstane a další vejce, které sem patří, položíš rovnou sem.' : 'Domov ti zůstane a další mládě, které sem patří, se sem po vylíhnutí nastěhuje.'}`;
        };
        const panelHtml = (state, b, kid) => {
            const next = b.stage + 1;
            const step = (st) => `<li data-build-step="${st.n}" class="hn-panel${st.done ? ' hn-step-done' : st.n === next ? ' hn-step-now' : ''} flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 pb-1 pt-1 text-center">
                    <span aria-hidden="true" class="flex h-7 items-center justify-center${st.done || st.n === next ? '' : ' hn-bld-later'}">${Object.keys(st.need).map(m => img(Nest.itemArt(m), 'h-7 w-7 object-contain')).join('')}</span>
                    <span aria-hidden="true" class="flex h-4 min-w-[1rem] items-center justify-center rounded-full px-0.5 ${st.done ? 'hn-step-ok' : 'hn-disc'} text-[10.5px] font-black tabular-nums">${st.done ? '<i data-lucide="check" class="h-3 w-3"></i>' : st.n}</span>
                    <span class="hn-ink block w-full wrap-anywhere text-[11px] font-black leading-tight">${esc(st.name)}<span class="sr-only">${st.done ? ', hotovo' : st.n === next ? ', teď na řadě' : ''}</span></span>
                </li>`;
            const mats = Object.entries(b.current.need).map(([m, need]) => {
                const have = Math.min(need, b.have[m]);
                return `<div data-build-mat="${m}" class="hn-panel flex min-w-0 items-center gap-2 rounded-xl px-2 py-1">
                    ${img(Nest.itemArt(m), 'h-8 w-8 shrink-0 object-contain')}
                    <span class="flex min-w-0 flex-1 flex-col gap-0.5"><span class="hn-ink flex items-baseline justify-between gap-1 text-[12px] font-black leading-tight"><span class="min-w-0 wrap-anywhere">${esc(Nest.ITEMS[m].name)}</span><span class="hn-ink-2 shrink-0 text-[11.5px] font-bold tabular-nums">${have}/${need}</span></span>
                    <span class="flex w-full">${progressBar(Math.round(have / need * 100), b.missing[m] ? 'hn-fill-honey' : 'hn-fill-moss')}</span></span>
                </div>`;
            });
            const lack = Object.entries(b.missing).filter(([, n]) => n).map(([m, n]) => `${n}× ${LACK[m]}`);
            const full = b.day && b.day.got >= b.day.cap;
            return `<p data-home-who class="hn-ink-2 px-0.5 text-[12px] font-semibold leading-snug"><b class="hn-ink">${esc(nameOf(b.id))}.</b> ${esc(who(state, b, kid))}</p>
                <ol aria-label="Kroky stavby" class="grid grid-cols-3 gap-1.5">${b.stages.map(step).join('')}</ol>
                <p data-build-text class="hn-ink-2 px-0.5 text-[12px] font-semibold leading-snug"><b class="hn-ink">${next}. krok:</b> ${esc(b.current.text)}</p>
                <div class="grid ${mats.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">${mats.join('')}</div>
                <p data-build-day class="hn-ink-2 px-0.5 text-[11.5px] font-semibold leading-snug">${esc(full ? `Z her už dnes máš všech ${b.day.cap} kusů, další přinesou zítra. Kus dá i hotová péče a dárek od dospělého tvora.`
                    : `Chybějící kus dá každá hra (Kvíz dne dva), hotová péče i dárek od dospělého tvora. Z her dnes ${b.day.got} z ${b.day.cap}.`)}</p>
                <button type="button" data-build-go ${b.can ? '' : 'disabled'} class="${BTN} w-full">${b.can ? `<i data-lucide="hammer" class="h-4 w-4"></i>Postavit: ${esc(b.current.name)}` : esc(`Ještě chybí: ${lack.join(', ')}`)}</button>`;
        };
        const bodyHtml = (state, b, kid) => `<div data-build data-build-home="${b.id}" data-build-stage="${b.stage}" class="relative flex flex-col gap-1.5">
                ${tabsHtml(state, b.id)}
                ${sceneHtml(b)}
                <div data-build-panel class="flex flex-col gap-1.5">${panelHtml(state, b, kid)}</div>
                <div data-build-fx aria-hidden="true" class="pointer-events-none absolute inset-0 z-10"></div>
            </div>`;
        const openHome = (want = '', kid = '') => {
            const state = load();
            const b = Nest.homeInfo(state, today(), want);
            if (!b) { openTree(); return; }
            const id = b.id;
            let busy = false;
            const overlay = dialog(id === Nest.CROWN ? 'Stavba hnízda' : 'Stavba domova', bodyHtml(state, b, kid), (event) => {
                const tab = event.target.closest('[data-build-tab]');
                if (tab) {
                    if (busy || tab.dataset.buildTab === id) return;
                    if (tab.dataset.buildTab === 'strom') openTree(); else openHome(tab.dataset.buildTab);
                    return;
                }
                const button = event.target.closest('[data-build-go]');
                if (!button || busy) return;
                const box = overlay && overlay.querySelector('[data-build]');
                const result = Nest.buildHome(load(), today(), id, kid, now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound('hnizdo-stavba');
                const end = () => celebrate(id, result);
                if (!box) { if (result.done) end(); return; }
                busy = true;
                button.disabled = true;
                button.setAttribute('aria-busy', 'true');
                box.dataset.buildBusy = '1';
                flyIn(box, { html: art(id, result.stage), old: '[data-home-art]', mats: Object.keys(Nest.STAVBY[id].kroky[result.stage - 1].need), still: true }).then(() => {
                    busy = false;
                    delete box.dataset.buildBusy;
                    // Oslava i tehdy, když hráč okno během animace zavřel
                    if (result.done) { end(); return; }
                    render();
                    if (!box.isConnected) return;
                    const next = Nest.homeInfo(load(), today(), id);
                    if (!next || next.id !== id) { deps.closeDialog(); return; }
                    box.dataset.buildStage = String(next.stage);
                    const scene = box.querySelector('[data-build-scene]');
                    scene.setAttribute('aria-label', `${nameOf(id)}: postavené kroky ${next.stage} z ${next.stages.length}`);
                    scene.querySelector('.hn-plaque').textContent = builtText(next);
                    const panel = box.querySelector('[data-build-panel]');
                    panel.innerHTML = panelHtml(load(), next, kid);
                    panel.querySelectorAll('[data-progress]').forEach(bar => { bar.style.setProperty('width', `${bar.dataset.progress}%`); });
                    deps.renderIcons(panel);
                });
            });
        };
        // Oslava hotového domova: obrázek v plných barvách, kdo se nastěhoval a že se na stromě uvolnilo místo
        const celebrate = (id, result) => {
            const state = load();
            const c = result.moved ? state.c[result.moved] : null;
            const free = Nest.NESTS.includes(result.from) ? result.from : '';
            const eggs = free ? openEggs.count(state) : 0;
            const crown = id === Nest.CROWN;
            const text = crown ? `${!c ? '' : c.hatched ? `${c.name || 'Mládě'} teď bydlí ${Nest.whereOf(id)}.` : `Vejce teď leží ${Nest.whereOf(id)}. Péče mu zůstala.`}${free ? ` ${cap(Nest.SITE_INFO[free].name)} je volné pro další vejce.` : ''} Hnízdo ti zůstane napořád a další vejce, které sem patří, položíš rovnou sem.`.trim()
                : `${c ? `${c.name || 'Mládě'} teď bydlí ${Nest.whereOf(id)}.` : ''}${free ? ` ${cap(Nest.SITE_INFO[free].name)} je volné pro další vejce.` : ''} Domov ti zůstane napořád a další mládě, které sem patří, se sem po vylíhnutí nastěhuje.`.trim();
            dialog(crown ? 'Hnízdo je hotové!' : 'Domov je hotový!', `
                <div data-home-celebrate="${id}" class="flex flex-col gap-2">
                    <div class="hn-bld-scene hn-bld-party hn-dom-party relative w-full shrink-0 overflow-hidden rounded-2xl">
                        ${img(Nest.sceneArt(id, timeOfDay(pragueHour())), 'absolute inset-0 h-full w-full object-cover object-[50%_62%]')}
                        <span aria-hidden="true" class="pointer-events-none absolute inset-0">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<span class="hn-sparkle hn-bld-spark hn-sp${i} absolute">✦</span>`).join('')}</span>
                        <span class="hn-plaque absolute left-2 top-2 rounded-lg px-2 py-1 text-[12px] font-black">${esc(nameOf(id))}</span>
                    </div>
                    <p class="hn-ink-2 text-[13px] font-semibold leading-snug">${esc(text)}</p>
                    <div class="grid ${free ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                        <button type="button" data-build-visit class="${BTN}"><i data-lucide="house" class="h-4 w-4"></i>Podívat se</button>
                        ${free ? `<button type="button" data-build-egg class="${BTN_SOFT}"><i data-lucide="archive" class="h-4 w-4"></i>${eggs ? `Vložit vejce (${eggs})` : 'Koupit vejce'}</button>` : ''}
                    </div>
                </div>`, (event) => {
                if (event.target.closest('[data-build-visit]')) { deps.closeDialog(); go(id); return; }
                if (event.target.closest('[data-build-egg]')) { deps.closeDialog(); go(free); openEggs(free, eggs); }
            });
            render();
            sound('hnizdo-rust');
        };
        return { hatchLine, openHome, plaque, tabsHtml };
    };
    return { create };
});
