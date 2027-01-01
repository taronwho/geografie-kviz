// Hnízdo: záložky péče pod scénou (docs/sovicka/131-zalozky-pece.md, ikonky docs/obrazky/122-ikonky-zalozek.md), část ovladače
// nest-ui.js. Nahoře jsou povinné potřeby (u nemocného tvora před nimi Léky), zespodu na stejné polici visí záložky navíc: úklid,
// učení, zahřátí v zimě, oblíbená péče v domově, hlídání a posilovače. Dole je jen to, co má dnes smysl. Každá záložka má vlastní
// malovanou ikonku icons/hnizdo/zalozka-<id>.webp. Co je na kartách, skládá nest-ui.js (invCards).
// Nová potřeba navíc (Nest.EXTRA_NEEDS) = řádek v ORDER, ikonka (scripts/hnizdo-zalozky.py) a barva hn-cat-<id> v src/input.css.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestZalozkyUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Pořadí spodních záložek
    const ORDER = ['uklid', 'uceni', 'zima', 'domov', 'hlidani', 'posily'];
    const ICONS = ['hlad', 'cistota', 'nalada', 'odpocinek', 'voda', 'olej', 'teplo', 'leky', ...ORDER];
    // Od kolika spodních záložek je ikonka nad popiskem (jinak vedle něj), ať se vejdou do řádku i na 360 px
    const MANY = 5;
    // Úklid, který už spěchá (Nest.messInfo: 3 hrozí paraziti, 4 paraziti), má červený lem jako Léky
    const MESS_ALERT = 3;

    // Záložky tvora: [{ id, row: 'top' | 'bottom', need | shelf | extras | sit | joke }]
    // o = { sit: je karta babičky sovy, boosts: kolik má hráč posilovačů pro tohohle tvora, joke: tučňák slaví zimu, leky, posily: řádky SHELVES }
    const tabsOf = (v, o) => {
        const tabs = v.list.needs.map(need => ({ id: need.id, row: 'top', need }));
        if (v.sick.length) tabs.unshift({ id: 'leky', row: 'top', shelf: o.leky });
        const bottom = (v.extras || []).map(extra => ({ id: extra.id, row: 'bottom', extras: [extra] }));
        if (o.joke && !bottom.some(tab => tab.id === 'zima')) bottom.push({ id: 'zima', row: 'bottom', extras: [], joke: true });
        if (o.sit) bottom.push({ id: 'hlidani', row: 'bottom', sit: true });
        // (tvor bez potřeb i bez záložek navíc: police by byla bez obsahu, zůstane vysvětlení posilovačů)
        if (o.boosts || !(tabs.length + bottom.length)) bottom.push({ id: 'posily', row: 'bottom', shelf: o.posily });
        const at = (tab) => (ORDER.includes(tab.id) ? ORDER.indexOf(tab.id) : ORDER.length);
        return [...tabs, ...bottom.sort((a, b) => at(a) - at(b))];
    };
    // Výchozí záložka: nemoc → Léky, jinak první nesplněná potřeba, pak první čekající potřeba navíc (vše hotovo: první potřeba)
    const defaultTab = (tabs) => {
        const open = tabs.find(tab => tab.id === 'leky') || tabs.find(tab => tab.need && !tab.need.today)
            || tabs.find(tab => (tab.extras || []).some(extra => !extra.today)) || tabs.find(tab => tab.need) || tabs[0];
        return open.id;
    };
    const iconOf = (tab, sp) => (tab.id === 'voda' && sp === 'robot' ? 'olej' : tab.id);
    // Obrázek záložky: potřeba navíc skupiny tvora má vlastní (zima pod vodou lopatku na sníh, nest-skupiny.js art)
    const artOf = (tab, sp) => { const extra = (tab.extras || [])[0]; return (extra && extra.art) || `zalozka-${iconOf(tab, sp)}`; };

    // Vlastnosti, které dnes hotová péče přidá (Nest.skillsView: spark; progress null = vlastnost už neroste): „Dnes poroste Moudrost“
    const growsText = (skills, info) => {
        if (!skills || !skills.spark) return '';
        const names = [...skills.spark].filter(t => info[t] && (!skills.progress || skills.progress[t] !== null)).map(t => info[t].name);
        return names.length > 1 ? `Poroste ${names.join(' a ')}` : names.length ? `Dnes poroste ${names[0]}` : '';
    };

    // ctx: Nest, ART, esc, glue, plural, needBar(need) (nádoba s hladinou, nest-ukazatele-ui.js), justDone(), REPEAT_DONE
    const create = (ctx) => {
        const { Nest, ART, esc, glue, plural, needBar, REPEAT_DONE } = ctx;
        const seal = (id, at) => `<span class="${ctx.justDone() === id ? 'hn-tick ' : ''}hn-seal absolute ${at}" aria-hidden="true"><i data-lucide="check" class="h-2.5 w-2.5"></i></span>`;
        const pic = (art, cls) => `<img src="${ART}/${art}.webp" alt="" draggable="false" class="hn-itab-pic ${cls} shrink-0 object-contain">`;
        const tabHtml = (tab, on, sp) => {
            const base = `type="button" role="tab" aria-selected="${on}" data-action="nest-tab" data-tab="${tab.id}"`;
            const label = (text) => `<span class="whitespace-nowrap font-black leading-none">${esc(text)}</span>`;
            if (tab.row === 'top') {
                const look = `hn-itab hn-cat-${tab.id}${on ? ' hn-itab-on' : ''} relative flex min-w-0 flex-1 flex-col items-center justify-start rounded-xl short:gap-px short:pt-[3px]`;
                const icon = pic(artOf(tab, sp), 'h-[1.75rem] w-[1.75rem] short:h-[1.55rem] short:w-[1.55rem]');
                if (!tab.need) return `<button ${base} aria-label="Léky, teď potřeba" class="${look}${on ? '' : ' hn-tile'} hn-itab-alert">${icon}${label(tab.shelf.label)}</button>`;
                const need = tab.need;
                const again = need.today && Nest.REPEAT_NEEDS.includes(need.id);
                return `<button ${base} data-need="${need.id}" data-done="${need.today ? 1 : 0}"${again ? ' data-again' : ''} aria-label="${esc(`${need.action}: zbývá ${need.show} %${need.today ? `, na dnes ${again ? REPEAT_DONE[need.id] : 'hotovo'}` : ''}`)}" class="${look}${on ? '' : need.today ? ' hn-tile-done' : ' hn-tile'}">${needBar(need)}${icon}${label(need.action)}${need.today ? seal(need.id, '-right-1 -top-1') : ''}</button>`;
            }
            const extra = (tab.extras || [])[0];
            const done = Boolean(extra && extra.today);
            const name = extra ? extra.action : tab.joke ? Nest.EXTRA_NEEDS.zima.action : tab.sit ? 'Hlídání' : 'Posílit';
            const say = extra ? `${name}: ${done ? 'na dnes hotovo' : 'čeká, nepovinné'}` : tab.joke ? 'Zima' : tab.sit ? 'Hlídání babičkou sovou' : 'Posilovače';
            const alert = Boolean(extra && !done && (extra.mess || 0) >= MESS_ALERT);
            return `<button ${base}${extra ? ` data-done="${done ? 1 : 0}"` : ''} aria-label="${esc(say)}" class="hn-dtab hn-cat-${tab.id}${on ? ' hn-dtab-on' : done ? ' hn-dtab-done' : ''}${alert ? ' hn-dtab-alert' : ''} relative flex min-w-0 items-center justify-center">${pic(artOf(tab, sp), 'hn-dtab-pic')}${label(name)}${done ? seal(tab.id, '-bottom-1 -right-1') : ''}</button>`;
        };
        const topHtml = (tabs, sel, sp) => {
            const top = tabs.filter(tab => tab.row === 'top');
            return top.length ? `<div role="tablist" aria-label="Zásoba podle potřeb" class="hn-itabs${top.length > 5 ? ' hn-itabs-many' : top.length < 3 ? ' hn-itabs-few' : ''} relative z-[2] flex h-[3.35rem] shrink-0 gap-1 short:h-[2.95rem]">${top.map(tab => tabHtml(tab, tab.id === sel, sp)).join('')}</div>` : '';
        };
        const bottomHtml = (tabs, sel, sp) => {
            const list = tabs.filter(tab => tab.row === 'bottom');
            return list.length ? `<div role="tablist" aria-label="Navíc, nepovinné" class="hn-dtabs${list.length >= MANY ? ' hn-dtabs-many h-[2.65rem] short:h-[2.4rem]' : ' h-[2.2rem] short:h-[2.05rem]'} flex shrink-0 justify-center">${list.map(tab => tabHtml(tab, tab.id === sel, sp)).join('')}</div>` : '';
        };
        // Věta vedle jediné karty (jinak by byla půlka police prázdná), u spodních záložek co za to hráč dostane. Číslo odměny na
        // záložce by nikdo nepochopil (dotaz uživatele 27. 12. 2026), proto je odměna slovy až tady
        const noteText = (tab, card, sp) => {
            if (tab.need) {
                if (tab.need.today) return Nest.REPEAT_NEEDS.includes(tab.id) ? '' : 'Na dnes hotovo.';
                return tab.id === 'voda' ? `${sp === 'robot' ? 'Olej' : 'Voda'} je vždy zdarma.` : 'Stačí jednou za den.';
            }
            const extra = (tab.extras || [])[0];
            if (extra) {
                if (extra.today) return extra.id === 'uceni' ? 'Na dnes hotovo. Další otázka za pár dní.' : 'Na dnes hotovo.';
                const gain = extra.feathers ? `ostaneš ${plural(extra.feathers, 'peříčko', 'peříčka', 'peříček')}.` : '';
                if (!gain) return '';
                if (extra.id === 'uceni') return `Za správnou odpověď d${gain}`;
                if (extra.id === 'uklid') return `D${gain}${(extra.mess || 0) >= MESS_ALERT ? '' : ' Nepořádek po čase přiláká parazity.'}`;
                if (extra.id === 'zima') return `D${gain}${extra.note ? ` ${extra.note}` : card.kind === 'buy' ? ' Šála se nespotřebuje.' : ''}`;
                return `D${gain} Jde to každý den.`;
            }
            if (tab.joke) return 'Klepni a Mudrlant ti řekne proč.';
            if (tab.sit) return 'Když nebudeš hrát, postará se o hnízdo.';
            return tab.id === 'posily' ? 'Za den jde dát jeden posilovač.' : '';
        };
        const noteHtml = (tab, cards, sp) => {
            const text = cards.length === 1 ? noteText(tab, cards[0], sp) : '';
            return text ? `<p data-nest-tab-note class="hn-ink-2 flex min-w-0 flex-1 items-center px-1.5 text-[12px] font-bold leading-[1.25] short:text-[11.5px]">${esc(glue(text))}</p>` : '';
        };
        return { topHtml, bottomHtml, noteHtml, noteText };
    };
    return { create, tabsOf, defaultTab, growsText, iconOf, artOf, ORDER, ICONS, MANY, MESS_ALERT };
});
