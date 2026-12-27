// Hnízdo: okno Zásoba ve Víc, část ovladače nest-ui.js (docs/SOVICKA.md oddíly 20 a 43). Přehled všeho, co hráč má; klepnutí na
// věc ukáže, k čemu je (obrázek, popis z ITEMS.note, kolik jich je, cena v Tržnici) a akci, kde nějaká je: posilovač dát hned,
// lék a péče otevřou svou záložku pod scénou, babička sova hlídání, ozdoba výzdobu. Přání hráče 11. 12. 2026: „Ať když kliknu na
// cokoli v zásobě, ukáže se k čemu to je.“ U věci s faktem od Mudrlanta (barevné pamlsky, ITEMS.fact) je tu i ten: v bublině po
// použití se ukáže jen poprvé (Nest.factKey, nap), pak už jen tady (přání hráče 13. 12. 2026).
// Čisté pomocníky purpose a detail (bez DOMu) jdou testovat v Node; createController v nest-ui.js volá create(ctx). Žádné inline
// styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestZasobaUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Druh věci (štítek v okně věci) podle ITEMS[id].tier
    const TIER_LABEL = { basic: 'Běžná věc', lek: 'Lék', better: 'Vzácná věc', vybava: 'Výbava', deco: 'Výzdoba', mat: 'Materiál na stavbu' };
    // K čemu věc je (okno věci v zásobě i potvrzení nákupu v Tržnici): popis z ITEMS.note, u léku podle čeho se nemoc pozná,
    // potřeba, kterou splní (s peříčkem navíc), věc jen pro některé druhy a kam jde ozdoba
    // sp = druh tvora v hnízdě, odkud hráč přišel: nemoc má u tvorů bez peří a pod vodou jiný popis (Nest.illOf)
    const purpose = (Nest, id, sp = '') => {
        const item = Nest.ITEMS[id];
        if (!item) return '';
        const parts = [];
        if (item.note) parts.push(item.note);
        const ill = item.cure && item.cure !== '*' ? Nest.illOf(item.cure, sp) : null;
        if (ill) parts.push(`${ill.name} poznáš takhle: ${ill.sign}`);
        if (item.need && Nest.NEEDS[item.need]) parts.push(`Splní potřebu ${Nest.NEEDS[item.need].label} (${Nest.NEEDS[item.need].action}).${item.bonus ? ' Za použití dostaneš peříčko navíc.' : ''}`);
        // Oddíl 135: co jídlo posílí a co hračka učí, ať je doma kdokoli
        const teaches = Nest.FOOD_BODY[id] || Nest.TOY_SKILL[id];
        if (teaches) parts.push(`${(Nest.BODY_INFO[teaches] || Nest.SKILL_INFO[teaches]).gives}.`);
        // Oddíl 22: věc jen pro některé druhy, výzdoba
        if (item.only) parts.push(Nest.onlyText(id));
        if (item.deco) parts.push('Ozdobu umístíš v Hnízdě pod tlačítkem Víc, Výzdoba.');
        return parts.join(' ');
    };
    // Záložka pod scénou, kde se věc používá (nest-zalozky-ui.js): potřeba, potřeba navíc, lék (Léky), posilovač (Posílit)
    const tabOf = (Nest, item) => {
        if (item.need && Nest.NEEDS[item.need]) return item.need;
        if (item.need && Nest.EXTRA_NEEDS[item.need]) return item.need;
        if (item.cure) return 'leky';
        if (item.boost) return 'posily';
        return '';
    };
    // Okno věci: { id, name, n, tier, text, fact (fakt od Mudrlanta, '' = není), price (v Tržnici, 0 = nekupuje se), action }. home = co je v hnízdě, odkud hráč přišel:
    // { hatched, sp, tabs: id záložek pod scénou } nebo null (prázdné hnízdo). action = { kind, label, tab? } nebo null:
    // boost (posilovač hned, jen ten, který se pro vejce či mládě hodí), tab (Použít: přepne na záložku pod scénou, kde věc je),
    // sit (hlídání), decor (výzdoba)
    const detail = (Nest, id, n = 0, home = null, today = '') => {
        const item = Nest.ITEMS[id];
        if (!item) return null;
        let action = null;
        const tab = tabOf(Nest, item);
        if (item.sit) action = { kind: 'sit', label: 'Hlídání' };
        else if (item.deco) action = { kind: 'decor', label: 'Výzdoba' };
        else if (home && n > 0 && item.boost) action = item.boost === (home.hatched ? 'owl' : 'egg') ? { kind: 'boost', label: 'Dát posilovač' } : null;
        else if (home && n > 0 && tab && (home.tabs || []).includes(tab)) {
            action = { kind: 'tab', tab, label: 'Použít' };
        }
        const sold = Nest.MARKET_ITEMS.includes(id) && (!today || Nest.inSeason(id, today));
        return { id, name: item.name, n, tier: TIER_LABEL[item.tier] || '', text: purpose(Nest, id, (home && home.sp) || ''), fact: item.fact || '', price: sold ? item.price : 0, action };
    };

    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, esc, feather, img, load, Nest, plural, today, dialog } = ctx;
        const step = (key, reopen) => { if (ctx.step) ctx.step(key, reopen); };
        // Zásoba ve Víc: přehled všeho, co hráč má (i věcí, jejichž záložka teď není vidět, třeba krmení u vejce). Každá věc je
        // tlačítko, které ukáže okno věci (openItem); používají se v inventáři pod scénou (záložky potřeb, Léky, Posílit)
        const openItems = () => {
            const state = load();
            const bal = Nest.balance(state);
            const ids = Object.keys(bal.items).filter(id => bal.items[id] > 0 && Nest.ITEMS[id]).sort((a, b) => Nest.ITEM_IDS.indexOf(a) - Nest.ITEM_IDS.indexOf(b));
            const tile = (id) => {
                const item = Nest.ITEMS[id];
                return `<button type="button" data-zasoba-item="${id}" aria-label="${esc(`${item.name}, ${bal.items[id]}×. K čemu to je`)}" class="hn-panel${item.tier === 'better' ? ' hn-rare' : ''} relative flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-center">
                    ${img(Nest.itemArt(id), 'h-9 w-9 object-contain')}
                    <span class="hn-ink block w-full hyphens-auto wrap-anywhere text-[10.5px] font-black leading-tight" lang="cs">${esc(item.name)}</span>
                    <span class="hn-ink-2 text-[10.5px] font-bold tabular-nums">${bal.items[id]}×</span>
                </button>`;
            };
            dialog('Zásoba', `
                <div data-zasoba class="flex flex-col gap-2">
                    ${ids.length ? `<div class="grid grid-cols-4 gap-1.5">${ids.map(tile).join('')}</div>` : '<p class="px-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">Zásoba je prázdná. Věci dostaneš za Kvíz dne, Dnešní otázky, Řetězovku, Tajemnou otázku, Minihry dne a trénink.</p>'}
                    <p data-items-how class="px-1 text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Klepni na věc a uvidíš, k čemu je. Věci se používají v záložkách pod obrázkem: vyber záložku a věc přetáhni na tvora, nebo na ni klepni. Běžných věcí uschováš nejvýš ${Nest.COMMON_CAP}, co je navíc, promění se v peříčka. Vzácné věci (zlatý rámeček) přicházejí zhruba jednou za týden, některé koupíš i v Tržnici.</p>
                </div>`, (event) => {
                const button = event.target.closest('[data-zasoba-item]');
                if (button) openItem(button.dataset.zasobaItem);
            });
            step('zasoba', openItems);
        };
        // Okno věci: obrázek, druh, k čemu je, kolik jich je, cena v Tržnici; Zpět vrátí do Zásoby, akce (je-li) věc použije
        const openItem = (id) => {
            const state = load();
            const have = Nest.balance(state).items[id] || 0;
            const d = detail(Nest, id, have, ctx.homeInfo(), today());
            if (!d) return;
            const act = d.action;
            dialog(d.name, `
                <div data-zasoba-detail="${id}" class="flex flex-col gap-3">
                    <div class="flex items-center gap-3">
                        ${img(Nest.itemArt(id), 'h-20 w-20 shrink-0 object-contain')}
                        <div class="min-w-0 flex-1">
                            ${d.tier ? `<span data-zasoba-tier class="${Nest.ITEMS[id].tier === 'better' ? 'hn-rare ' : ''}hn-panel inline-block rounded-full px-2 py-0.5 text-[11px] font-black text-slate-600 dark:text-slate-300">${esc(d.tier)}</span>` : ''}
                            <p data-zasoba-count class="mt-1 text-[14px] font-black tabular-nums text-slate-800 dark:text-slate-100">Máš ${d.n}×</p>
                            ${d.price ? `<p class="flex items-center gap-0.5 text-[12px] font-bold tabular-nums text-slate-500 dark:text-slate-400">V Tržnici za ${feather('h-3.5 w-3.5')}${d.price}</p>` : ''}
                        </div>
                    </div>
                    <p data-zasoba-text class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(d.text)}</p>
                    ${d.fact ? `<p data-zasoba-fact class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300"><span class="font-black">Mudrlant:</span> ${esc(d.fact)}</p>` : ''}
                    <div class="grid ${act ? 'grid-cols-2' : 'grid-cols-1'} gap-2"><button type="button" data-zasoba-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>${act ? `<button type="button" data-zasoba-act="${act.kind}" data-autofocus class="${BTN}">${esc(act.label)}</button>` : ''}</div>
                </div>`, (event) => {
                if (event.target.closest('[data-zasoba-back]')) { openItems(); return; }
                if (!event.target.closest('[data-zasoba-act]') || !act) return;
                if (act.kind === 'boost') ctx.useBoost(id);
                else if (act.kind === 'sit') ctx.openSit();
                else if (act.kind === 'decor') ctx.openDecor();
                else if (act.kind === 'tab') {
                    deps.closeDialog();
                    ctx.showTab(act.tab);
                    deps.showToast(`${d.name}: přetáhni na tvora, nebo klepni.`);
                }
            });
            step(`zasoba:${id}`, () => openItem(id));
        };
        return { openItem, openItems };
    };
    return { TIER_LABEL, create, detail, purpose, tabOf };
});
