// Hnízdo: okno Burza (docs/SOVICKA.md oddíl 34, přání hráče 6. 12. 2026). Jedno celoobrazovkové okno místo tří dlaždic ve Víc (Dárky,
// Výměny, Burza): záložky Nabídky (nabídky všech hráčů, pevná cena i dražby), Moje (moje nabídky a příhozy, Vystavit), Kamarádi
// (Výměny a Dárky s přáteli, nová výměna či dar) a Historie (Burza a Kamarádi). Vzhled lesního tržiště z Hnízda: malovaný pruh
// s tržištěm pod dubem (icons/hnizdo/burza-trziste.webp), záložky s malovanými ikonami (košík, brašna, dárek se šipkami, kniha),
// odznak dražby (kladívko) a pevné ceny (cenovka), pečeť u hotových obchodů (docs/OBRAZKY.md oddíl 68). Tady jsou jen čisté části
// (HTML a historie s kamarády ze stažených dat), stav, načítání a kroky jsou v nest-ui.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBurza = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const ART = 'icons/hnizdo';
    const IMG = {
        hero: `${ART}/burza-trziste.webp`, buy: `${ART}/burza-nabidky.webp`, mine: `${ART}/burza-moje.webp`, friends: `${ART}/burza-kamaradi.webp`,
        hist: `${ART}/burza-historie.webp`, auction: `${ART}/burza-drazba.webp`, fixed: `${ART}/burza-cena.webp`, seal: `${ART}/burza-pecet.webp`
    };
    const pic = (src, cls) => `<img src="${esc(src)}" alt="" class="${cls}" decoding="async" draggable="false">`;
    // Záložky okna a věta na malovaném pruhu
    const TABS = [
        { id: 'buy', label: 'Nabídky', line: 'Co prodávají ostatní hráči' },
        { id: 'mine', label: 'Moje', line: 'Tvoje nabídky a příhozy' },
        { id: 'friends', label: 'Kamarádi', line: 'Výměny a dárky s přáteli' },
        { id: 'hist', label: 'Historie', line: 'Co už proběhlo' }
    ];
    const TAB_IDS = TABS.map(t => t.id);
    const SUBS = { friends: [['trades', 'Výměny'], ['gifts', 'Dárky']], hist: [['market', 'Burza'], ['friends', 'Kamarádi']] };
    const tabOf = (id) => TABS.find(t => t.id === id) || TABS[0];
    const subOf = (group, id) => (SUBS[group] && SUBS[group].some(([s]) => s === id) ? id : SUBS[group][0][0]);
    const badge = (n, attrs = '', cls = '') => (n > 0 ? `<span ${attrs} class="hn-burza-badge${cls ? ` ${cls}` : ''} inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10.5px] font-black leading-none tabular-nums"><span class="sr-only">čeká </span>${n > 99 ? '99+' : n}</span>` : '');

    const tabsHtml = (tab, counts = {}) => `<div role="tablist" aria-label="Burza" class="hn-burza-tabs grid shrink-0 grid-cols-4 gap-1 rounded-2xl p-1">${TABS.map(t => {
        const on = t.id === tab;
        return `<button type="button" role="tab" data-burza-tab="${t.id}" aria-selected="${on}" class="hn-burza-tab${on ? ' hn-burza-tab-on' : ''} relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5">${pic(IMG[t.id], 'hn-burza-tab-img object-contain')}<span class="block w-full whitespace-nowrap text-center text-[11.5px] font-black leading-tight">${t.label}</span>${badge(counts[t.id] || 0, `data-burza-count="${t.id}"`, 'absolute right-0.5 top-0.5')}</button>`;
    }).join('')}</div>`;
    // Přepínač uvnitř záložky (Kamarádi: Výměny | Dárky, Historie: Burza | Kamarádi) s počtem, co čeká
    const subHtml = (group, on, counts = {}) => `<div role="tablist" aria-label="${group === 'friends' ? 'S kamarády' : 'Historie'}" class="hn-tabs grid shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${SUBS[group].map(([id, label]) => `<button type="button" role="tab" data-burza-sub="${id}" aria-selected="${on === id}" class="${on === id ? 'hn-tab-on' : 'hn-tab'} flex min-h-[2.25rem] items-center justify-center gap-1.5 rounded-xl px-1 text-[12.5px] font-black">${label}${badge(counts[id] || 0)}</button>`).join('')}</div>`;
    // Celé okno: malovaný pruh s větou záložky, záložky, řádek pod nimi (filtr či přepínač), obsah (posouvá se sám, když by se
    // nevešel), poznámka a tlačítka dole. data-burza-main: hlavní pohled (kroky jako Koupit? ho nemají)
    const frameHtml = ({ tab, row = '', body = '', foot = '', actions = '', counts = {} }) => {
        const t = tabOf(tab);
        return `<div data-burza="${t.id}" data-burza-main class="hn-burza flex min-h-0 flex-1 flex-col gap-1.5">
            <div data-burza-hero class="hn-burza-hero relative shrink-0 overflow-hidden rounded-2xl">${pic(IMG.hero, 'hn-burza-hero-img absolute inset-0 h-full w-full object-cover')}<p data-burza-line class="hn-plaque hn-burza-line absolute bottom-1.5 left-1.5 right-1.5 w-fit rounded-lg px-2 py-0.5 text-[11.5px] font-black leading-tight">${esc(t.line)}</p></div>
            ${tabsHtml(t.id, counts)}
            ${row}
            <div data-burza-body class="hn-burza-body flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">${body}</div>
            ${foot}${actions}
        </div>`;
    };
    // Odznak způsobu prodeje na rohu obrázku: kladívko (dražba) nebo cenovka (pevná cena)
    const modeIconHtml = (mode) => {
        const auction = mode === 'auction';
        return `<span data-burza-mode="${auction ? 'auction' : 'fixed'}" role="img" aria-label="${auction ? 'Dražba' : 'Pevná cena'}" class="hn-burza-modeicon absolute -bottom-1 -right-1.5 flex h-6 w-6">${pic(auction ? IMG.auction : IMG.fixed, 'h-6 w-6 object-contain')}</span>`;
    };
    // Prázdná záložka: obrázek záložky a věta
    const emptyHtml = (icon, text, attrs = '') => `<div ${attrs} class="hn-panel hn-burza-empty flex flex-col items-center justify-center gap-1.5 rounded-2xl px-3 py-4 text-center">${pic(IMG[icon] || IMG.buy, 'h-12 w-12 shrink-0 object-contain')}<p class="hn-ink-2 text-[13px] font-semibold leading-snug">${esc(text)}</p></div>`;
    // Pečeť hotového obchodu (prodáno, koupeno, vyhraná dražba, vyměněno, darováno) přes roh obrázku
    const sealHtml = () => `<span data-burza-seal class="hn-burza-seal absolute -bottom-1.5 -right-2 flex h-6 w-6" aria-hidden="true">${pic(IMG.seal, 'h-6 w-6 object-contain')}</span>`;
    // Obrázek řádku (tvor, vejce či karta) s pečetí, když je obchod hotový
    const stampHtml = (thumbHtml, done) => `<span class="relative flex shrink-0">${thumbHtml || ''}${done ? sealHtml() : ''}</span>`;
    const dayText = (value) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
        return m ? `${Number(m[3])}. ${Number(m[2])}.` : '';
    };

    // ----- Historie s kamarády (Historie › Kamarádi) ze stažených dat schránky dárků a výměn (social.js nestGiftInbox,
    // nestTradeInbox, nestCardInbox): dárky přijaté (got) a moje dary (out: na cestě, přijaté, odmítnuté, vrácené), moje nabídky
    // výměn kromě čekajících (out: vyměněno, odmítnuto, zrušeno, vypršelo) a výměny, které jsem přijal (acc). Server drží 60 dní.
    // Položka: { id, type: dar | tvor | karta, role, who, dir: od | pro, at, payload (co se ukáže), done (pečeť) }. Po výměně se ukáže,
    // co přišlo, a od koho (i u mojí nabídky)
    const GIFT_ROLE = { sent: 'way', claimed: 'given', declined: 'declined', returned: 'returned', expired: 'returned' };
    const TRADE_ROLE = { accepted: 'swap', declined: 'refused', cancelled: 'cancelled', expired: 'expired' };
    const ROLE_TITLE = {
        got: 'Dárek od kamaráda', given: 'Darováno', way: 'Dárek na cestě', declined: 'Dárek nepřijatý', returned: 'Dárek je zpátky',
        swap: 'Získáno výměnou', refused: 'Výměna odmítnutá', cancelled: 'Výměna zrušená', expired: 'Výměna vypršela'
    };
    const DONE = ['got', 'given', 'swap'];
    const list = (data, name) => (data && Array.isArray(data[name]) ? data[name].filter(row => row && typeof row === 'object' && row.id) : []);
    const friendHistory = (gifts, trades, cards) => {
        const out = [];
        const add = (row, type, role, dir, payload, who) => out.push({ id: `${type}|${row.id}|${role}`, type, role, who: who || (dir === 'od' ? row.from : row.to), dir, at: String(row.done_at || row.created_at || ''), payload: payload || null, done: DONE.includes(role) });
        for (const row of list(gifts, 'got')) add(row, 'dar', 'got', 'od', row.payload);
        for (const row of list(gifts, 'out')) if (GIFT_ROLE[row.status]) add(row, 'dar', GIFT_ROLE[row.status], 'pro', row.payload);
        for (const [data, type] of [[trades, 'tvor'], [cards, 'karta']]) {
            // Moje nabídka: po výměně ukázat, co přišlo (back_payload), jinak co jsem nabízel
            for (const row of list(data, 'out')) {
                if (row.status === 'accepted') add(row, type, 'swap', 'od', row.back_payload || row.payload, row.to);
                else if (TRADE_ROLE[row.status]) add(row, type, TRADE_ROLE[row.status], 'pro', row.payload);
            }
            for (const row of list(data, 'acc')) if (row.status === 'accepted') add(row, type, 'swap', 'od', row.payload);
        }
        const seen = new Set();
        return out.filter(e => (seen.has(e.id) ? false : seen.add(e.id))).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? -1 : 1));
    };
    // Řádek historie s kamarády: thumbHtml = obrázek (nest-ui.js kreslí tvora či kartu), name = co to bylo
    const friendRowHtml = (entry, thumbHtml, name) => `<div data-friend-hist="${esc(entry.role)}" data-friend-type="${esc(entry.type)}" class="hn-panel flex items-center gap-2.5 rounded-2xl p-2">${stampHtml(thumbHtml, entry.done)}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(ROLE_TITLE[entry.role] || '')}${name ? `: ${esc(name)}` : ''}</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(`${entry.dir === 'od' ? 'Od' : 'Pro'}: ${entry.who || 'Hráč'}${dayText(entry.at) ? ` · ${dayText(entry.at)}` : ''}`)}</span></span></div>`;

    return { IMG, TABS, TAB_IDS, SUBS, tabOf, subOf, tabsHtml, subHtml, frameHtml, modeIconHtml, emptyHtml, sealHtml, stampHtml, dayText, friendHistory, friendRowHtml, ROLE_TITLE };
});
