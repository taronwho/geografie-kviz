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
    // Co jídlo nebo hračka posílí: { name: 'Útok', gives: 'Posílí útok' } nebo null (Nest.BODY_INFO, SKILL_INFO)
    const givesOf = (Nest, id) => Nest.BODY_INFO[Nest.FOOD_BODY[id]] || Nest.SKILL_INFO[Nest.TOY_SKILL[id]] || null;
    // Pořadí v zásobě: jídlo, péče, hračky, spaní, léky, vzácné věci, výbava, výzdoba, materiál (v každé skupině jako v ITEMS)
    const GROUPS = [
        (i) => i.need === 'hlad', (i) => i.need === 'cistota', (i) => i.need === 'nalada', (i) => i.need === 'odpocinek', (i) => i.tier === 'lek',
        (i) => i.tier === 'better', (i) => i.tier === 'vybava', (i) => i.tier === 'deco', () => true
    ];
    const sortIds = (Nest, ids) => {
        const all = Object.keys(Nest.ITEMS);
        const rank = (id) => GROUPS.findIndex(test => test(Nest.ITEMS[id])) * 1000 + all.indexOf(id);
        return [...ids].sort((a, b) => rank(a) - rank(b));
    };
    // Posouvaný seznam věcí (.hn-list v src/input.css, Tržnice › Zboží a Prodat, Zásoba): po překreslení se vrátí tam, kde byl, a dokud je pod
    // okrajem další obsah, dolní okraj se prolíná do pozadí (--hn-fade, nejvýš FADE bodů, na konci 0). memo = { key, top } si drží ten,
    // kdo seznam kreslí; jiný key (jiná kategorie) začíná nahoře
    const FADE = 28;
    const watchList = (el, memo, key = '') => {
        if (!el) return;
        const fade = () => el.style.setProperty('--hn-fade', `${Math.max(0, Math.min(FADE, el.scrollHeight - el.clientHeight - el.scrollTop))}px`);
        if (memo.key !== key) { memo.key = key; memo.top = 0; }
        el.scrollTop = memo.top || 0;
        // Seznam se mohl zkrátit (prodaná věc zmizí): platí, kam opravdu dojel
        memo.top = el.scrollTop;
        fade();
        el.addEventListener('scroll', () => {
            // Dobíhající posun seznamu, který už překreslení vyměnilo, místo nepřepíše
            if (!el.isConnected) return;
            memo.top = el.scrollTop;
            fade();
        }, { passive: true });
        if (typeof ResizeObserver === 'function') new ResizeObserver(fade).observe(el);
    };
    // K čemu věc je (okno věci v zásobě i potvrzení nákupu v Tržnici): popis z ITEMS.note, u léku podle čeho se nemoc pozná,
    // potřeba, kterou splní (s peříčkem navíc), věc jen pro některé druhy a kam jde ozdoba
    const purpose = (Nest, id) => {
        const item = Nest.ITEMS[id];
        if (!item) return '';
        const parts = [];
        if (item.note) parts.push(item.note);
        const ill = item.cure && item.cure !== '*' ? Nest.ILLS[item.cure] : null;
        if (ill) parts.push(`${ill.name} poznáš takhle: ${ill.sign}`);
        // Oddíl 138: co jídlo a hračka posílí (výchova, oddíl 135)
        const gives = givesOf(Nest, id);
        if (gives) parts.push(`${gives.gives}.`);
        if (item.need && Nest.NEEDS[item.need]) parts.push(`Splní potřebu ${Nest.NEEDS[item.need].label} (${Nest.NEEDS[item.need].action}).${item.bonus ? ' Za použití dostaneš peříčko navíc.' : ''}`);
        // Oddíl 135: co jídlo posílí a co hračka učí, ať je doma kdokoli
        const teaches = Nest.FOOD_BODY[id] || Nest.TOY_SKILL[id];
        if (teaches) parts.push(`${(Nest.BODY_INFO[teaches] || Nest.SKILL_INFO[teaches]).gives}.`);
        // Oddíl 22: věc jen pro některé druhy, výzdoba
        if (item.only) parts.push(Nest.onlyText(id));
        if (item.deco) parts.push('Ozdobu umístíš v Hnízdě pod tlačítkem Víc, Výzdoba.');
        // Bylinka zapomnění (oddíl 138) se používá v profilu dospělého tvora
        if (item.forget) parts.push('Použiješ ji v profilu dospělého tvora na záložce Duel.');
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
    // { hatched, tabs: id záložek pod scénou } nebo null (prázdné hnízdo). action = { kind, label, tab? } nebo null:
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
        return { id, name: item.name, n, tier: TIER_LABEL[item.tier] || '', text: purpose(Nest, id), fact: item.fact || '', price: sold ? item.price : 0, action };
    };

    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, esc, feather, img, load, Nest, plural, today, dialog } = ctx;
        const step = (key, reopen) => { if (ctx.step) ctx.step(key, reopen); };
        // Zásoba ve Víc: přehled všeho, co hráč má (i věcí, jejichž záložka teď není vidět, třeba krmení u vejce). Každá věc je
        // tlačítko, které ukáže okno věci (openItem); používají se v inventáři pod scénou (záložky potřeb, Léky, Posílit)
        // (fromTop = otevřená z Víc, začíná nahoře; návrat z okna věci a z vitríny nechá seznam, kde byl)
        const place = { key: '', top: 0 };
        const openItems = (fromTop = false) => {
            if (fromTop) place.top = 0;
            const state = load();
            const bal = Nest.balance(state);
            const ids = sortIds(Nest, Object.keys(bal.items).filter(id => bal.items[id] > 0 && Nest.ITEMS[id]));
            // Vitrína nálezů (oddíl 138, nest-nalezy-ui.js)
            const finds = ctx.openVitrina ? Nest.nalezyView(state).have : 0;
            const vitrina = ctx.openVitrina ? `<button type="button" data-zasoba-vitrina class="hn-panel flex min-h-[2.75rem] w-full shrink-0 items-center gap-2.5 rounded-2xl px-2.5 py-1 text-left">${img(ctx.VITRINA_ART, 'h-9 w-9 shrink-0 object-contain')}<span class="min-w-0 flex-1"><span class="hn-ink block text-[13.5px] font-black leading-tight">Vitrína nálezů</span><span class="hn-ink-2 block text-[11px] font-semibold leading-snug">${finds ? `Máš v ní ${plural(finds, 'nález', 'nálezy', 'nálezů')}` : 'Co ti tvorové sami přinesou'}</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>` : '';
            const tile = (id) => {
                const item = Nest.ITEMS[id];
                return `<button type="button" data-zasoba-item="${id}" aria-label="${esc(`${item.name}, ${bal.items[id]}×. K čemu to je`)}" class="hn-panel${item.tier === 'better' ? ' hn-rare' : ''} relative flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-1 text-center">
                    <span class="relative shrink-0">${img(Nest.itemArt(id), 'h-8 w-8 object-contain')}<span class="hn-badge absolute bottom-0 -right-2.5 min-w-[1.15rem] rounded-full px-1 text-center text-[9px] font-black leading-[1.15rem] tabular-nums">${bal.items[id] > 99 ? '99+' : bal.items[id]}</span></span>
                    <span class="hn-ink block w-full hyphens-auto wrap-anywhere text-[10.5px] font-black leading-tight" lang="cs">${esc(item.name)}</span>
                </button>`;
            };
            const overlay = dialog('Zásoba', `
                <div data-zasoba class="flex min-h-0 flex-col gap-2">
                    ${vitrina}
                    ${ids.length ? `<div data-zasoba-list class="hn-list grid grid-cols-4 content-start gap-1.5">${ids.map(tile).join('')}</div>` : '<p class="px-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">Zásoba je prázdná. Věci dostaneš za Kvíz dne, Dnešní otázky, Řetězovku, Tajemnou otázku, Minihry dne a trénink.</p>'}
                    <p data-items-how class="shrink-0 px-1 text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Klepni na věc a uvidíš, k čemu je. Věci se používají v záložkách pod obrázkem. Běžných uschováš nejvýš ${Nest.COMMON_CAP}, další se promění v peříčka.</p>
                </div>`, (event) => {
                const button = event.target.closest('[data-zasoba-item]');
                if (button) openItem(button.dataset.zasobaItem);
                else if (event.target.closest('[data-zasoba-vitrina]')) ctx.openVitrina();
            });
            // Okno je sloupec: hlavička, vitrína a vysvětlení stojí, posouvá se jen seznam
            if (overlay && overlay.firstElementChild) {
                overlay.firstElementChild.classList.add('hn-zasoba-panel');
                watchList(overlay.querySelector('[data-zasoba-list]'), place);
            }
            step('zasoba', () => openItems());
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
    return { TIER_LABEL, create, detail, givesOf, purpose, sortIds, tabOf, watchList };
});
