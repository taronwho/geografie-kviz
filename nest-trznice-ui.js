// Hnízdo: Tržnice, část ovladače nest-ui.js (docs/SOVICKA.md oddíly 17, 20, 36, 40 a 49). Obrazovka Tržnice (zásoba ve Víc je
// v nest-zasoba-ui.js), posilovače, hlídání babičkou sovou, předání tvora, potvrzení nákupu s tím, k čemu věc je (i víc kusů
// naráz), prodej věcí ze zásoby, nákup vejce, rychlý nákup dečky či lampičky z Hnízda a okno Zásoba je plná (oddíl 40). Logika je
// v nest.js.
// createController v nest-ui.js volá create(ctx) na místě, kde kód dřív byl: ctx dává pomocníky a kroky ovladače, sdílený
// stav ovladače se čte i zapisuje přes ctx. Žádné inline styly (CSP), rozměry přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestTrzniceUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const create = (ctx) => {
        const {
            Album, ART, BTN, BTN_SOFT, burzaChip, cap, CHIP, current, daysText, deps, eggImg, esc, feather, fem, H1, here, hereId, HINT, homeChip, img,
            kindWord, load, MARKET_CATS, Nest, now, plural, ROOT, save, SELL_PAGE, shortDate, sound, SUB, thumb, today, dialog, react, render
        } = ctx;
        const ZasobaUi = typeof module === 'object' && module.exports ? require('./nest-zasoba-ui.js') : root.MudrlantNestZasobaUi;
        // ----- Tržnice -----
        // Dlaždice věci na kartě Zboží: obrázek s počtem v zásobě, název, cena a u jídla a hraček, co posílí (oddíly 135 a 138)
        const itemTile = (bal, id) => {
            const item = Nest.ITEMS[id];
            const afford = bal.feathers >= item.price;
            const gives = ZasobaUi.givesOf(Nest, id);
            return `<button type="button" data-action="nest-buy" data-item="${id}" ${afford ? '' : 'aria-disabled="true"'} aria-label="${esc(`${item.name}, ${item.price} peříček${item.cure === '*' ? ', lék na každou nemoc' : item.cure ? `, lék: ${Nest.ILLS[item.cure].name}` : ''}${item.boost ? ', posilovač' : ''}${gives ? `. ${gives.gives}` : ''}. Máš ${bal.items[id] || 0}`)}" class="hn-panel${item.tier === 'better' ? ' hn-rare' : item.cure ? ' hn-cure-ring' : ''} relative flex min-h-[3.3rem] min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1 text-left ${afford ? '' : 'opacity-60'} short:min-h-[2.9rem]">
                <span class="relative shrink-0">${img(Nest.itemArt(id), 'h-8 w-8 object-contain short:h-7 short:w-7')}${bal.items[id] ? `<span data-item-count class="hn-badge absolute -bottom-1 -right-0.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9px] font-black leading-[1.15rem] tabular-nums">${bal.items[id] > 99 ? '99+' : bal.items[id]}</span>` : ''}</span>
                <span class="min-w-0 flex-1"><span class="hn-ink block hyphens-auto wrap-anywhere text-[10.5px] font-black leading-[1.1]" lang="cs">${esc(item.name)}</span><span class="flex flex-wrap items-center gap-x-1 text-[11px] font-black tabular-nums leading-tight text-gold-700 dark:text-gold-300"><span class="flex items-center gap-0.5">${feather('h-3.5 w-3.5')}${item.price}</span>${gives ? `<span data-item-gives class="hn-ink-2 text-[9.5px] font-bold">${esc(gives.name)}</span>` : ''}</span></span>
            </button>`;
        };
        // Kolik řádků zboží se vejde pod nabídku dne (3 sloupce): nízký displej 3, běžný 4, vysoký 5
        const shopPage = () => { const h = (root && root.innerHeight) || 0; return 3 * (h && h < 700 ? 3 : h && h < 800 ? 4 : 5); };
        const pageArrow = (to, pages, icon, label) => `<button type="button" data-action="nest-market-page" data-page="${to}" ${to >= 0 && to < pages ? '' : 'disabled'} aria-label="${label}" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="${icon}" class="h-5 w-5"></i></button>`;
        const HINTS = {
            leky: 'Léky jsou v červeném rámečku, vzácné věci ve zlatém. Posilovač jde dát jeden za den.',
            jidlo: 'Jídlo posílí útok nebo výdrž tvora v Karetním duelu.',
            hracky: 'Hračka učí tvora schopnost do Karetního duelu.',
            vse: 'Peříčka dostáváš za péči a od dospělých sov. Léky jsou v červeném rámečku.'
        };
        const marketHtml = () => {
            const state = current();
            const t = today();
            const bal = Nest.balance(state);
            const tabs = [['zbozi', 'Zboží'], ['pamlsky', 'Pamlsky'], ['vejce', 'Vejce'], ['sklad', `Sklad ${Nest.stored(state).length}/${Nest.STORE_MAX}`], ['prodat', 'Prodat']];
            let body = '';
            if (ctx.marketTab === 'prodat') {
                // Oddíl 36: prodej věcí ze zásoby za 70 % ceny, po SELL_PAGE na stránce (bez posouvání)
                const list = Nest.sellList(state);
                const pages = Math.max(1, Math.ceil(list.length / SELL_PAGE));
                ctx.sellPage = Math.min(ctx.sellPage, pages - 1);
                const tiles = list.slice(ctx.sellPage * SELL_PAGE, (ctx.sellPage + 1) * SELL_PAGE).map(({ id, n, price, placed }) => {
                    const item = Nest.ITEMS[id];
                    return `<button type="button" data-action="nest-sell-item" data-item="${id}" aria-label="${esc(`${item.name}: máš ${n}, za kus ${plural(price, 'peříčko', 'peříčka', 'peříček')}${placed ? ', zdobí hnízdo' : ''}`)}" class="hn-panel relative flex min-h-[3.3rem] min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1 text-left short:min-h-[2.9rem]${placed ? ' opacity-70' : ''}">
                        <span class="relative shrink-0">${img(Nest.itemArt(id), 'h-8 w-8 object-contain short:h-7 short:w-7')}<span data-item-count class="hn-badge absolute -bottom-1 -right-0.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9px] font-black leading-[1.15rem] tabular-nums">${n > 99 ? '99+' : n}</span></span>
                        <span class="min-w-0 flex-1"><span class="hn-ink block hyphens-auto wrap-anywhere text-[10.5px] font-black leading-[1.1]" lang="cs">${esc(item.name)}</span><span class="flex items-center gap-0.5 text-[11px] font-black tabular-nums text-gold-700 dark:text-gold-300">+${feather('h-3.5 w-3.5')}${price}${placed ? '<i data-lucide="map-pin" class="hn-ink-2 ml-auto h-3 w-3"></i>' : ''}</span></span>
                    </button>`;
                }).join('');
                const pager = pages > 1 ? `<div data-sell-pager class="flex shrink-0 items-center justify-center gap-2">
                    <button type="button" data-action="nest-sell-page" data-page="${ctx.sellPage - 1}" ${ctx.sellPage ? '' : 'disabled'} aria-label="Předchozí stránka" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                    <span class="hn-ink-2 min-w-[3.5rem] text-center text-[12px] font-black tabular-nums">${ctx.sellPage + 1} / ${pages}</span>
                    <button type="button" data-action="nest-sell-page" data-page="${ctx.sellPage + 1}" ${ctx.sellPage < pages - 1 ? '' : 'disabled'} aria-label="Další stránka" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
                </div>` : '';
                body = list.length ? `<div data-sell-list class="grid min-h-0 flex-1 grid-cols-3 content-start gap-1.5 short:gap-1">${tiles}</div>${pager}
                    <p class="${HINT}">Prodáš za ${Math.round(Nest.SELL_RATE * 100)} % ceny z Tržnice, materiál za ${plural(Nest.MAT_SELL, 'peříčko', 'peříčka', 'peříček')} za kus.</p>`
                    : '<p data-sell-empty class="hn-ink-2 px-1 py-6 text-center text-[13px] font-semibold">Zásoba je prázdná. Věci dávají hry, péče a Kvíz dne.</p>';
            } else if (ctx.marketTab === 'pamlsky') {
                body = Album.treatsTab(bal, { hint: HINT, feather: feather('h-4 w-4') });
            } else if (ctx.marketTab === 'zbozi') {
                // Barevné pamlsky mají vlastní kartu (Pamlsky), ať je hned vidět, co dělají; zboží je rozdělené do kategorií (MARKET_CATS),
                // ať se vejde bez posouvání i s jídlem, hračkami a výzdobou podle druhu (oddíl 22)
                const cat = MARKET_CATS.find(item => item.id === ctx.marketCat) || MARKET_CATS[0];
                const chips = `<div role="tablist" aria-label="Druh zboží" class="flex shrink-0 gap-1">${MARKET_CATS.map(item => `<button type="button" role="tab" data-action="nest-market-cat" data-cat="${item.id}" aria-selected="${item.id === cat.id}" class="${item.id === cat.id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] min-w-0 flex-1 rounded-xl px-0.5 text-[11px] font-black leading-tight">${esc(item.label)}</button>`).join('')}</div>`;
                // Kategorie po stránkách (oddíl 138): kolik věcí se vejde bez posouvání, podle výšky displeje
                const all = Nest.marketItems(t).filter(id => !Nest.ITEMS[id].tone && cat.has(Nest.ITEMS[id]));
                const size = shopPage();
                const pages = Math.max(1, Math.ceil(all.length / size));
                ctx.marketPage = Math.min(ctx.marketPage, pages - 1);
                const page = ctx.marketPage;
                // Nabídka dne: tři věci, pro všechny stejné, jen střídání (Nest.dayOffer). Cena je běžná a koupit jdou kdykoli
                const offer = Nest.dayOffer(t);
                body = `${offer.length ? `<section data-market-offer aria-label="Nabídka dne" class="hn-offer flex shrink-0 flex-col gap-1 rounded-2xl p-1.5">
                    <p class="flex items-baseline gap-1.5 px-1"><span class="hn-ink text-[12px] font-black leading-tight">Nabídka dne</span><span class="hn-ink-2 min-w-0 flex-1 text-right text-[10.5px] font-semibold leading-tight">Koupíš je i kdykoli jindy</span></p>
                    <div class="grid grid-cols-3 gap-1.5 short:gap-1">${offer.map(id => itemTile(bal, id)).join('')}</div></section>` : ''}
                ${chips}<div data-market-cat="${cat.id}" class="grid min-h-0 flex-1 grid-cols-3 content-start gap-1.5 short:gap-1">${all.slice(page * size, (page + 1) * size).map(id => itemTile(bal, id)).join('')}</div>
                ${pages > 1 ? `<div data-market-pager class="flex shrink-0 items-center justify-center gap-2">${pageArrow(page - 1, pages, 'chevron-left', 'Předchozí stránka')}<span class="hn-ink-2 min-w-[3.5rem] text-center text-[12px] font-black tabular-nums">${page + 1} / ${pages}</span>${pageArrow(page + 1, pages, 'chevron-right', 'Další stránka')}</div>` : ''}
                <p class="${HINT}">${HINTS[cat.id] || HINTS.vse}</p>`;
            } else if (ctx.marketTab === 'vejce') {
                body = `<div class="flex min-h-0 flex-1 flex-col gap-1.5">${Nest.marketEggs(state, t).map(offer => `
                    <div data-egg-offer="${offer.id}" class="hn-panel${offer.tier === 'vzacne' ? ' hn-rare' : ''} flex min-h-0 flex-1 items-center gap-3 rounded-2xl px-3 py-1.5">
                        ${eggImg(Nest.offerLook(offer.eg), 'hn-egg-pick h-14 w-14 shrink-0 short:h-11 short:w-11')}
                        <span class="min-w-0 flex-1"><span class="hn-ink block text-[14px] font-black leading-tight">${esc(Nest.EGG_TIERS[offer.tier])}</span><span class="hn-ink-2 block text-[11.5px] font-semibold leading-snug">${esc(Nest.EGG_COLORS[offer.eg.c])} · co se vylíhne, je překvapení</span></span>
                        ${offer.sold ? '<span class="hn-moss-text shrink-0 text-[12px] font-black">Koupeno</span>' : `<button type="button" data-action="nest-buy-egg" data-offer="${offer.id}" ${bal.feathers >= offer.price ? '' : 'aria-disabled="true"'} class="${bal.feathers >= offer.price ? BTN : BTN_SOFT} shrink-0 tabular-nums ${bal.feathers >= offer.price ? '' : 'opacity-60'}">${feather('h-4 w-4')}${offer.price}</button>`}
                    </div>`).join('')}</div>
                <p class="${HINT}">Nabídka se mění každý den. Co se z vejce vylíhne, je vždycky překvapení.</p>`;
            } else {
                const eggs = Nest.stored(state);
                const waiting = Object.keys(state.c).filter(id => state.c[id].w === 'wait');
                const rows = [...waiting, ...eggs].map(id => {
                    const c = state.c[id];
                    const left = c.w === 'sklad' ? Nest.storeLeft(state, c, t) : null;
                    return `
                    <div data-stored="${esc(id)}" class="hn-panel${Nest.isSuperEgg(c.eg) && !c.hatched ? ' hn-super-row' : ''} flex shrink-0 items-center gap-2 rounded-2xl px-2.5 py-1">
                        <button type="button" data-action="nest-profile" data-id="${esc(id)}" aria-label="${esc(`Profil: ${c.hatched ? c.name : Nest.eggName(c)}`)}" class="flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-2 rounded-xl text-left">
                        ${thumb(c, 'hn-egg-pick h-11 w-11 shrink-0 short:h-10 short:w-10')}
                        <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(c.hatched ? c.name : Nest.isSuperEgg(c.eg) ? Nest.eggName(c) : Nest.EGG_TIERS[Nest.eggTier(c)])}</span><span class="${Nest.isSuperEgg(c.eg) && !c.hatched ? 'hn-super-text' : 'hn-ink-2'} block text-[11px] font-semibold leading-tight">${c.w === 'wait' ? 'Čeká u babičky sovy' : Nest.storeKeeps(c) ? 'Nikdy nevychladne' : `Vychladne za ${daysText(left)}`}</span></span>
                        </button>
                        <button type="button" data-action="nest-sell" data-id="${esc(id)}" aria-label="Předat do dobrých rukou" class="${BTN_SOFT} !px-2 shrink-0">${feather('h-4 w-4')}${Nest.sellPrice(c)}</button>
                        <button type="button" data-action="nest-to-nest" data-id="${esc(id)}" class="${BTN} !px-2.5 shrink-0">${Nest.kindFor(c) === 'krmitko' ? 'Do krmítka' : c.hatched && Nest.isDomov(Nest.placeFor(state, c) || Nest.placeOf(c)) ? 'Do domova' : 'Do hnízda'}</button>
                    </div>`;
                }).join('');
                body = `<div class="flex min-h-0 flex-1 flex-col gap-1.5">${rows || '<p class="hn-ink-2 px-1 py-6 text-center text-[13px] font-semibold">Sklad je prázdný. Vejce koupíš na kartě Vejce.</p>'}</div>
                <p class="${HINT}">Ve skladu vydrží ${Nest.STORE_MAX} vajec ${Nest.STORE_DAYS} dní, pak vychladnou a promění se v peříčka. Super vzácná vejce nevychladnou.</p>`;
            }
            return `
                <div id="nest-market" data-nest-screen="market" data-market-tab="${ctx.marketTab}" class="fade-in ${ROOT}">
                    <div class="flex shrink-0 items-center gap-2">
                        <div class="min-w-0 flex-1"><h1 class="${H1}">Tržnice</h1><p class="${SUB}">Za peříčka z péče a dárků</p></div>
                        ${homeChip()}
                        <span data-nest-feathers class="${CHIP}">${feather('h-6 w-6 -my-1')}<span class="tabular-nums">${bal.feathers}</span></span>
                        ${burzaChip()}
                    </div>
                    <div role="tablist" class="hn-tabs grid shrink-0 grid-cols-5 gap-1 rounded-2xl p-1">${tabs.map(([id, label]) => `<button type="button" role="tab" data-action="nest-market-tab" data-tab="${id}" aria-selected="${ctx.marketTab === id}" class="min-h-[2.5rem] min-w-0 rounded-xl px-0.5 text-[11.5px] font-black leading-tight ${ctx.marketTab === id ? 'hn-tab-on' : 'hn-tab'}">${esc(label)}</button>`).join('')}</div>
                    ${body}
                </div>`;
        };

        // Posilovač (teplý kámen, vitamíny, zlatý pamlsek): ze záložky Posílit klepnutím, nebo přetažením na tvora (careDrag)
        const useBoost = (itemId) => {
            const result = Nest.boost(load(), today(), itemId, now(), here());
            if (!result.ok) { deps.showToast(result.reason); return false; }
            save(result.state);
            if (result.events) ctx.pendingEvents.push(...result.events);
            deps.closeDialog();
            const grownUp = result.state.c[hereId(result.state)];
            deps.showToast(Nest.ITEMS[itemId].boost === 'egg' ? 'Vejce je o den blíž k líhnutí. Další posilovač zase zítra.' : `${grownUp && Nest.isCreatureSp(grownUp.sp) ? `${grownUp.name || cap(kindWord(grownUp))} ${fem(grownUp, 'povyrostla', 'povyrostl')} o den.` : 'Sovička povyrostla o den.'} Dospěje o den dřív.`);
            render();
            react(Nest.ITEMS[itemId].boost === 'egg' ? 'warm' : 'boost', itemId);
            return true;
        };
        const openSit = () => {
            const state = load();
            const t = today();
            const info = Nest.sitInfo(state, t);
            const body = info.active ? `
                <p class="text-[14px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Babička sova hlídá do ${shortDate(info.active.to)}. Do té doby se nic nezhorší, jen se zastaví růst.${info.active.from === t ? ' Když hlídání ukončíš ještě dnes, nepočítá se a zapnout znovu ho jde zítra.' : ''}</p>
                <button type="button" data-sit="end" class="${BTN} w-full">Jsem zpět, ukončit hlídání</button>` : `
                <div class="flex items-center gap-3">${img(`${ART}/pomocnik-babicka-sova.webp`, 'h-16 w-16 shrink-0 object-contain')}<p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Jedeš pryč? Babička sova pohlídá hnízdo až ${Nest.SIT_DAYS} dní. Nic se nezhorší, jen se mezitím zastaví růst. Kdykoli se můžeš vrátit dřív.</p></div>
                <p class="text-[12px] font-bold text-slate-500 dark:text-slate-400">${info.tomorrow ? 'Dnes už hlídání skončilo, další jde zítra.' : info.freeLeft ? `Letos zdarma ještě ${info.freeLeft}×.` : info.items ? `Hlídání zdarma letos došla, použije se babička ze zásoby (${info.items}×).` : 'Hlídání zdarma letos došla. Babičku sovu můžeš získat jako vzácnou věc za hraní.'}</p>
                <button type="button" data-sit="start" ${!info.tomorrow && (info.freeLeft || info.items) ? '' : 'disabled'} class="${BTN} w-full">Pohlídat ${Nest.SIT_DAYS} dní</button>`;
            dialog('Hlídání babičkou sovou', `<div class="flex flex-col gap-3">${body}</div>`, (event) => {
                const button = event.target.closest('[data-sit]');
                if (!button) return;
                const result = button.dataset.sit === 'end' ? Nest.endSit(load(), today()) : Nest.startSit(load(), today());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                deps.closeDialog();
                const home = result.state.c[hereId(result.state)];
                deps.showToast(button.dataset.sit === 'end' ? `Vítej zpátky! ${home && home.hatched && Nest.isCreatureSp(home.sp) ? home.name || cap(kindWord(home)) : 'Sovička'} se těší.` : 'Babička sova hlídá. Hezký výlet!');
                render();
            });
        };
        // back = kam vrátí Nechat si (profil tvora); bez něj se okno zavře
        const confirmSell = (id, back = null) => {
            const state = load();
            const c = state.c[id];
            if (!c) return;
            const price = Nest.sellPrice(c);
            const what = c.hatched ? (c.name || (Nest.isCreatureSp(c.sp) ? cap(kindWord(c)) : 'Sovičku')) : 'Vejce';
            dialog('Předat do dobrých rukou?', `
                <div class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${thumb(c, 'h-16 w-16 shrink-0')}<p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(what)} si vezme do péče někdo jiný. Dostaneš ${price} peříček a vzpomínka zůstane v Sovím lese. Vrátit to nejde.</p></div>
                    <div class="grid grid-cols-2 gap-2"><button type="button" ${back ? 'data-sell-no' : 'data-close'} class="${BTN_SOFT}">Nechat si</button><button type="button" data-sell-yes class="${BTN}">Předat</button></div>
                </div>`, (event) => {
                if (back && event.target.closest('[data-sell-no]')) { back(); return; }
                if (!event.target.closest('[data-sell-yes]')) return;
                const result = Nest.sell(load(), id, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                deps.closeDialog();
                ctx.sbirka.prof = null;
                deps.showToast(`Předáno do dobrých rukou.${result.feathers ? ` +${result.feathers} peříček` : ''}`);
                render();
            });
        };
        // K čemu předmět je (potvrzení nákupu v Tržnici): stejný text jako okno věci v Zásobě (nest-zasoba-ui.js purpose)
        const itemPurpose = (id) => ZasobaUi.purpose(Nest, id);
        // Plná zásoba běžných věcí (oddíl 40, strop Nest.COMMON_CAP): místo hlášky okno s cestou do Tržnice › Prodat. Léky, výbava
        // a výzdoba se kupují dál bez omezení. Z Tržnice se jen přepne záložka, z Hnízda (rychlý nákup) se Tržnice otevře.
        const commonNow = () => Nest.commonCount(Nest.balance(load()).items);
        const isFull = (id) => Boolean(Nest.ITEMS[id] && Nest.ITEMS[id].tier === 'basic' && commonNow() >= Nest.COMMON_CAP);
        const openFull = () => {
            dialog('Zásoba je plná', `
                <div data-stock-full class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${img(`${ART}/denni-balicek.webp`, 'h-16 w-16 shrink-0 object-contain')}<p class="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Běžných věcí máš <span data-stock-count class="tabular-nums">${commonNow()} z ${Nest.COMMON_CAP}</span>. Než koupíš další, něco spotřebuj na tvora nebo prodej v Tržnici.</p></div>
                    <p class="text-[12px] font-bold leading-snug text-slate-500 dark:text-slate-400">Léky, výbavu a výzdobu koupíš i tak.</p>
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-close class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-full-sell data-autofocus class="${BTN}">${feather('h-5 w-5')}Prodat věci</button></div>
                </div>`, (event) => {
                if (!event.target.closest('[data-full-sell]')) return;
                deps.closeDialog();
                ctx.marketTab = 'prodat';
                ctx.sellPage = 0;
                ctx.sellPick = null;
                if (ctx.view === 'market') render();
                else ctx.open('market');
            });
        };
        // Krokovač počtu − / + (okno nákupu i prodeje stejně): na krajích (1 a nejvýš) je tlačítko vypnuté
        const stepBtn = (attrs, icon, label, off) => `<button type="button" ${attrs} ${off ? 'disabled' : ''} aria-label="${esc(label)}" class="hn-disc flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="${icon}" class="h-5 w-5"></i></button>`;
        // Proč víc kusů koupit nejde (věta pod krokovačem, jen když je počet na maximu; Nest.buyLimit by)
        const BUY_WHY = { peri: 'Na víc kusů nemáš dost peříček.', strop: `Víc se do zásoby nevejde (nejvýš ${Nest.COMMON_CAP} běžných věcí).`, max: `Naráz jde koupit nejvýš ${Nest.BUY_MAX} kusů.` };
        // Nákup v Tržnici: nejdřív se zeptá a řekne, k čemu věc je (hráč klepnutím nekoupí omylem); běžná věc při plné zásobě rovnou
        // okno Zásoba je plná. Víc kusů naráz (oddíl 49): krokovač − / + jako u prodeje, výchozí 1, nejvýš Nest.buyLimit (peříčka,
        // místo v zásobě, věc, která stačí jednou); vejde-li se jen jeden kus, okno je bez krokovače jako dřív. want = vybraný počet.
        // S krokovačem je Zpět jen tak široké, jak musí, ať se „Koupit 12 za 72“ vejde do řádku i na 360 px.
        const confirmBuy = (id, want = 1) => {
            const item = Nest.ITEMS[id];
            if (!item) return;
            if (isFull(id)) { openFull(); return; }
            const state = load();
            const bal = Nest.balance(state);
            const afford = bal.feathers >= item.price;
            const { max, by } = Nest.buyLimit(state, id, today());
            const many = max > 1;
            const n = many ? Math.max(1, Math.min(max, Math.floor(want) || 1)) : 1;
            // Tvor v hnízdě tuhle věc nejí nebo mu nesedí (oddíl 138): ať to hráč ví dřív, než ji koupí
            const guest = state.c[hereId(state)];
            const refuse = guest && guest.hatched && !item.only && !Nest.fitsSpecies(id, guest.sp) ? Nest.onlyText(id, guest.sp) : '';
            dialog(`Koupit: ${item.name}?`, `
                <div data-buy-confirm="${id}" data-buy-n="${n}" class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${img(Nest.itemArt(id), 'h-16 w-16 shrink-0 object-contain')}<div class="min-w-0 flex-1"><p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(itemPurpose(id))}</p><p class="mt-1 text-[12.5px] font-bold text-slate-500 dark:text-slate-400">Máš ${bal.items[id] || 0}× · cena ${item.price} peříček <span class="whitespace-nowrap">(máš ${bal.feathers})</span></p></div></div>
                    ${refuse ? `<p data-buy-refuse class="hn-panel-warn rounded-xl px-3 py-2 text-[12.5px] font-bold leading-snug">${esc(refuse)}</p>` : ''}
                    ${many ? `<div data-buy-count class="flex items-center justify-center gap-2">${stepBtn('data-buy-step="-1"', 'minus', 'O kus méně', n <= 1)}<span data-buy-n-label class="hn-ink min-w-[3rem] text-center text-[20px] font-black tabular-nums">${n}×</span>${stepBtn('data-buy-step="1"', 'plus', 'O kus víc', n >= max)}</div>` : ''}
                    ${many && n >= max && BUY_WHY[by] ? `<p data-buy-limit class="-mt-1 text-center text-[12px] font-bold leading-snug text-slate-500 dark:text-slate-400">${esc(BUY_WHY[by])}</p>` : ''}
                    <div class="grid ${many ? 'grid-cols-[auto_minmax(0,1fr)]' : 'grid-cols-2'} gap-2"><button type="button" data-close class="${BTN_SOFT}${many ? ' !px-4' : ''}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-buy-yes ${afford ? 'data-autofocus' : 'aria-disabled="true"'} class="${BTN} tabular-nums${afford ? '' : ' opacity-60'}">${feather('h-5 w-5')}${many ? `Koupit ${n} za ${item.price * n}` : `Koupit za ${item.price}`}</button></div>
                </div>`, (event) => {
                const t = event.target;
                const stepper = t.closest('[data-buy-step]');
                if (stepper && !stepper.disabled) { confirmBuy(id, n + (Number(stepper.dataset.buyStep) || 0)); return; }
                if (!t.closest('[data-buy-yes]')) return;
                const result = Nest.buyItem(load(), id, today(), n);
                if (!result.ok) { if (result.full) openFull(); else deps.showToast(result.reason); return; }
                save(result.state);
                sound('nest');
                deps.closeDialog();
                deps.showToast(n > 1 ? `Koupeno: ${item.name} ${n}×` : `Koupeno: ${item.name}`);
                render();
            });
        };
        // Prodej věci ze zásoby (oddíl 36): kolik kusů (po jednom, nebo vše), celkem peříček; dražší prodej (od SELL_SURE peříček nebo
        // věc, která se v Tržnici koupit nedá) se potvrzuje zaškrtnutím. Ozdoba, která visí, se prodejem sundá (okno to řekne předem).
        const SELL_SURE = 20;
        const confirmSellItem = (id) => {
            const item = Nest.ITEMS[id];
            const state = load();
            const have = Nest.balance(state).items[id] || 0;
            if (!item || !have) { ctx.sellPick = null; deps.closeDialog(); render(); return; }
            const max = Math.min(have, Nest.SELL_MAX);
            if (!ctx.sellPick || ctx.sellPick.id !== id) ctx.sellPick = { id, n: 1, sure: false };
            const p = ctx.sellPick;
            p.n = Math.max(1, Math.min(max, p.n));
            const price = Nest.itemSellPrice(id);
            const total = price * p.n;
            const rare = !item.price && !item.mat;
            // Vzácné věci (lékárnička, posilovače, babička sova) se potvrzují vždy, i když jde koupit
            const needSure = total >= SELL_SURE || rare || item.tier === 'better';
            const placed = Nest.decoPlaced(state, id);
            const ready = !needSure || p.sure;
            dialog(`Prodat: ${item.name}?`, `
                <div data-sell-confirm="${id}" data-sell-n="${p.n}" class="flex flex-col gap-2.5">
                    <div class="flex items-center gap-3">${img(Nest.itemArt(id), 'h-14 w-14 shrink-0 object-contain')}<div class="min-w-0 flex-1"><p class="text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Máš ${have}×. Za kus dostaneš ${plural(price, 'peříčko', 'peříčka', 'peříček')}.</p>${rare ? '<p class="mt-0.5 text-[12px] font-bold leading-snug text-slate-500 dark:text-slate-400">V Tržnici se tahle věc koupit nedá.</p>' : ''}</div></div>
                    ${max > 1 ? `<div data-sell-count class="flex items-center justify-center gap-2">${stepBtn('data-sell-step="-1"', 'minus', 'O kus méně', p.n <= 1)}<span data-sell-n-label class="hn-ink min-w-[3rem] text-center text-[20px] font-black tabular-nums">${p.n}×</span>${stepBtn('data-sell-step="1"', 'plus', 'O kus víc', p.n >= max)}<button type="button" data-sell-all ${p.n >= max ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.75rem] !px-3 disabled:!opacity-40">Vše (${max})</button></div>` : ''}
                    ${placed ? '<p data-sell-placed class="hn-panel hn-ink-2 rounded-2xl px-3 py-2 text-[12.5px] font-semibold leading-snug">Ozdoba je teď v hnízdě. Prodejem ji sundáš.</p>' : ''}
                    ${needSure ? `<label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-sell-sure ${p.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci prodat</label>` : ''}
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-close class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-sell-yes ${ready ? 'data-autofocus' : 'disabled'} class="${BTN} tabular-nums">${feather('h-5 w-5')}Prodat za ${total}</button></div>
                </div>`, (event) => {
                const t = event.target;
                const stepBtn = t.closest('[data-sell-step]');
                if (stepBtn && !stepBtn.disabled) { p.n += Number(stepBtn.dataset.sellStep) || 0; p.sure = false; confirmSellItem(id); return; }
                const all = t.closest('[data-sell-all]');
                if (all && !all.disabled) { p.n = max; p.sure = false; confirmSellItem(id); return; }
                const sure = t.closest('[data-sell-sure]');
                if (sure) { p.sure = sure.checked; const yes = sure.closest('[data-sell-confirm]').querySelector('[data-sell-yes]'); if (yes) yes.disabled = !p.sure; return; }
                const yes = t.closest('[data-sell-yes]');
                if (!yes || yes.disabled) return;
                const result = Nest.sellItem(load(), id, p.n, today(), now(), { takeDown: true });
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound('nest');
                ctx.sellPick = null;
                deps.closeDialog();
                deps.showToast(`Prodáno: ${item.name} ${result.n}×. +${plural(result.feathers, 'peříčko', 'peříčka', 'peříček')}`);
                render();
            });
        };
        const confirmBuyEgg = (offerId) => {
            const state = load();
            const offer = Nest.marketEggs(state, today()).find(entry => entry.id === offerId);
            if (!offer || offer.sold) return;
            const afford = Nest.balance(state).feathers >= offer.price;
            dialog(`Koupit: ${Nest.EGG_TIERS[offer.tier]}?`, `
                <div class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">${eggImg(Nest.offerLook(offer.eg), 'h-16 w-16 shrink-0')}<p class="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(Nest.EGG_COLORS[offer.eg.c])} vejce. Půjde do prázdného hnízda, jinak do skladu. Co se z něj vylíhne, je překvapení.</p></div>
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-close class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-buy-yes ${afford ? 'data-autofocus' : 'aria-disabled="true"'} class="${BTN} tabular-nums${afford ? '' : ' opacity-60'}">${feather('h-5 w-5')}Koupit za ${offer.price}</button></div>
                </div>`, (event) => {
                if (!event.target.closest('[data-buy-yes]')) return;
                // Do hnízda, odkud hráč přišel, je-li prázdné (oddíl 25), jinak do prvního prázdného, jinak do skladu
                const result = Nest.buyEgg(load(), today(), offerId, now(), ctx.lastHome);
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                deps.closeDialog();
                deps.showToast(result.toNest ? `Vejce je ${Nest.whereOf(result.place)}.` : 'Vejce je ve skladu.');
                if (result.toNest) { ctx.view = result.place; ctx.lastHome = ctx.view; ctx.dropIn = true; }
                render();
                // Realistické vejce (oddíl 82): přírodní vzhled se odkryje až po koupi, hned okno převzetí s nátěry
                if (ctx.takeOver) ctx.takeOver(offerId);
            });
        };
        // Dečka na zahřátí vejce (nebo lampička na uspání) rovnou z Hnízda bez cesty do Tržnice; true = koupeno
        const buyNow = (itemId = Nest.WARM_ITEM) => {
            const result = Nest.buyItem(load(), itemId, today());
            if (!result.ok) { if (result.full) openFull(); else deps.showToast(result.reason); return false; }
            save(result.state);
            sound('nest');
            deps.showToast(`Koupeno: ${Nest.ITEMS[itemId].name}`);
            return true;
        };
        return { buyNow, confirmBuy, confirmBuyEgg, confirmSell, confirmSellItem, marketHtml, openSit, useBoost };
    };
    return { create };
});
