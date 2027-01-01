// Hnízdo: okno Burza (docs/SOVICKA.md oddíl 34, přání hráče 6. 12. 2026). Jedno celoobrazovkové okno místo tří dlaždic ve Víc (Dárky,
// Výměny, Burza): záložky Nabídky (nabídky všech hráčů, pevná cena i dražby), Moje (moje nabídky a příhozy, Vystavit), Kamarádi
// (Výměny a Dárky s přáteli, nová výměna či dar) a Historie (Burza a Kamarádi). Vzhled lesního tržiště z Hnízda: malovaný pruh
// s tržištěm pod dubem (icons/hnizdo/burza-trziste.webp), záložky s malovanými ikonami (košík, brašna, dárek se šipkami, kniha),
// odznak dražby (kladívko) a pevné ceny (cenovka), pečeť u hotových obchodů (docs/OBRAZKY.md oddíl 68). Tady jsou jen čisté části
// (HTML a historie s kamarády ze stažených dat), stav, načítání a kroky jsou v nest-ui.js. Žádné inline styly (CSP).
// Blok 68: balíček od Mudrlanta na Burze (obal dárku, štítek Balíček překvapení či Balíček věcí, obsah slovy a v Koupit? a Přihodit
// dlaždice, překvapení jen větou), po koupi okno rozbalení, vyhraná dražba balíčku se rozbalí při příštím otevření Burzy; koupě
// a příhoz posílají verzi nabídky a „Nabídka se mezitím změnila.“ Burzu obnoví.
// Profil nabízeného tvora či vejce: obrázek a název nabídky (v Nabídkách, Moje, Koupit? a Přihodit) otevře profil jen pro čtení
// (nest-sbirka-ui.js openReadProfile), Zpět vrátí Burzu na stejné místo.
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
    // Seznam v okně má až LIST_PAGE záznamů a posouvá se prstem; obrázky v něm se načtou, až k nim seznam dojede (loading="lazy"),
    // ať 20 karet nezdrží první vykreslení
    const LIST_PAGE = 20;
    const lazy = (html) => String(html).replace(/<img (?![^>]*\bloading=)/g, '<img loading="lazy" ');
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
    // Celé okno: malovaný pruh s větou záložky, záložky, řádek pod nimi (filtr či přepínač), obsah a poznámka a tlačítka dole.
    // Obsah (data-burza-scroll) se posouvá prstem uvnitř okna (až LIST_PAGE záznamů na stránku, stránkování na konci seznamu), pruh,
    // záložky, filtr a tlačítka zůstávají na místě. data-burza-main: hlavní pohled (kroky jako Koupit? ho nemají)
    const frameHtml = ({ tab, row = '', body = '', foot = '', actions = '', counts = {} }) => {
        const t = tabOf(tab);
        return `<div data-burza="${t.id}" data-burza-main class="hn-burza flex min-h-0 flex-1 flex-col gap-1.5">
            <div data-burza-hero class="hn-burza-hero relative shrink-0 overflow-hidden rounded-2xl">${pic(IMG.hero, 'hn-burza-hero-img absolute inset-0 h-full w-full object-cover')}<p data-burza-line class="hn-plaque hn-burza-line absolute bottom-1.5 left-1.5 right-1.5 w-fit rounded-lg px-2 py-0.5 text-[11.5px] font-black leading-tight">${esc(t.line)}</p></div>
            ${tabsHtml(t.id, counts)}
            ${row}
            <div data-burza-body data-burza-scroll class="hn-burza-body hn-burza-scroll flex min-h-0 flex-1 flex-col gap-1.5">${lazy(body)}</div>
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
    // Položka: { id, type: dar | tvor | karta | vymena (side, own), role, who, dir: od | pro, at, made (created_at nabídky), payload (co se ukáže), done (pečeť) }. Po výměně se ukáže,
    // co přišlo, a od koho (i u mojí nabídky)
    const GIFT_ROLE = { sent: 'way', claimed: 'given', declined: 'declined', returned: 'returned', expired: 'returned' };
    const TRADE_ROLE = { accepted: 'swap', declined: 'refused', cancelled: 'cancelled', expired: 'expired' };
    const ROLE_TITLE = {
        got: 'Dárek od kamaráda', mudrlant: 'Dárek od Mudrlanta', given: 'Darováno', way: 'Dárek na cestě', declined: 'Dárek nepřijatý', returned: 'Dárek je zpátky',
        swap: 'Získáno výměnou', refused: 'Výměna odmítnutá', cancelled: 'Výměna zrušená', expired: 'Výměna vypršela'
    };
    const DONE = ['got', 'mudrlant', 'given', 'swap'];
    const list = (data, name) => (data && Array.isArray(data[name]) ? data[name].filter(row => row && typeof row === 'object' && row.id) : []);
    const friendHistory = (gifts, trades, cards, swaps) => {
        const out = [];
        const add = (row, type, role, dir, payload, who) => out.push({ id: `${type}|${row.id}|${role}`, type, role, who: who || (dir === 'od' ? row.from : row.to), dir, at: String(row.done_at || row.created_at || ''), made: String(row.created_at || ''), payload: payload || null, done: DONE.includes(role) });
        // Dárek od Mudrlanta (oddíl 34b): vlastní nadpis; system, kind a young pro náhled karty a mladého tvora
        for (const row of list(gifts, 'got')) {
            add(row, 'dar', row.system === true ? 'mudrlant' : 'got', 'od', row.payload);
            if (row.system === true) out[out.length - 1].gift = { system: true, kind: row.kind, young: row.young === true };
        }
        for (const row of list(gifts, 'out')) if (GIFT_ROLE[row.status]) add(row, 'dar', GIFT_ROLE[row.status], 'pro', row.payload);
        for (const [data, type] of [[trades, 'tvor'], [cards, 'karta']]) {
            // Moje nabídka: po výměně ukázat, co přišlo (back_payload), jinak co jsem nabízel
            for (const row of list(data, 'out')) {
                if (row.status === 'accepted') add(row, type, 'swap', 'od', row.back_payload || row.payload, row.to);
                else if (TRADE_ROLE[row.status]) add(row, type, TRADE_ROLE[row.status], 'pro', row.payload);
            }
            for (const row of list(data, 'acc')) if (row.status === 'accepted') add(row, type, 'swap', 'od', row.payload);
        }
        // Výměna čehokoliv (oddíl 44): side = co přišlo (po výměně) nebo co jsem nabízel (own = moje věci, náhled z Hnízda)
        const side = (e, v, own) => { e.side = v && typeof v === 'object' ? v : {}; e.own = own; };
        for (const row of list(swaps, 'out')) {
            if (row.status === 'accepted') { add(row, 'vymena', 'swap', 'od', null, row.to); side(out[out.length - 1], row.back, false); } else if (TRADE_ROLE[row.status]) { add(row, 'vymena', TRADE_ROLE[row.status], 'pro', null); side(out[out.length - 1], row.give, true); }
        }
        for (const row of list(swaps, 'acc')) if (row.status === 'accepted') { add(row, 'vymena', 'swap', 'od', null); side(out[out.length - 1], row.give, false); }
        const seen = new Set();
        return out.filter(e => (seen.has(e.id) ? false : seen.add(e.id))).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? -1 : 1));
    };
    // Řádek historie s kamarády: thumbHtml = obrázek (nest-ui.js kreslí tvora či kartu), name = co to bylo
    const friendRowHtml = (entry, thumbHtml, name) => `<div data-friend-hist="${esc(entry.role)}" data-friend-type="${esc(entry.type)}" class="hn-panel flex items-center gap-2.5 rounded-2xl p-2">${stampHtml(thumbHtml, entry.done)}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(ROLE_TITLE[entry.role] || '')}${name ? `: ${esc(name)}` : ''}</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(`${entry.dir === 'od' ? 'Od' : 'Pro'}: ${entry.who || 'Hráč'}${dayText(entry.at) ? ` · ${dayText(entry.at)}` : ''}`)}</span></span></div>`;

    // Kroky výměn a Burzy (docs/SOVICKA.md oddíly 33, 33b a 34): dar kamarádovi, výměna tvorů, výměna karet, Burza (nabídky, příhozy,
    // vystavení) a okno Burza se stavem, načítáním a kroky. Část ovladače nest-ui.js (createController volá createFlows na stejném
    // místě, kde kód dřív byl): ctx dává pomocníky a kroky ovladače, sdílený stav (prof) se čte i zapisuje přes ctx.
    const createFlows = (ctx) => {
        const {
            BalicekUi, BalickyUi, BTN, BTN_SOFT, BurzaFiltr, BurzaUi, cap, Card, deps, dialog, esc, feather, img, KartaUi, kindWord, load, Nest, now, ObsahUi, openAlbum, openProfile, openReadProfile, plural, PomuckyUi, ROW,
            RozbaleniUi, save, shortDate, SmenaUi, sound, thumb, tint, today, openStyles, render
        } = ctx;
        // ----- Výměny mezi hráči (docs/SOVICKA.md oddíl 33): jen když jsou zapnuté (Nest.TRADE_ON, ve vývojářském režimu na zkoušku).
        // Darovat kamarádovi (z profilu › Další, nebo v Burze › Kamarádi › Dárky › Darovat kamarádovi): výběr přítele po stránkách,
        // potvrzení (vzácný dar ještě zaškrtnutím) a odeslání; tvor zmizí až po potvrzení serveru. Dárky (Burza › Kamarádi › Dárky):
        // přijmout, odmítnout, vzít zpět nepřijatý. Kroky začaté v Burze jsou v jejím okně a vrací se do ní. Okna se vejdou bez posouvání.
        const tradeApi = () => (deps.trade && deps.trade.on && deps.trade.on() ? deps.trade : null);
        // Mimo Burzu (z profilu, z Alba) se výběr vejde bez posouvání po 4; v okně Burza je na stránce až LIST_PAGE záznamů a seznam
        // se posouvá uvnitř okna (scrollList), Zpět a tlačítka zůstávají dole
        const GIFT_PAGE = 4;
        const per = (inBurza, small) => (inBurza ? LIST_PAGE : small);
        const scrollList = (inBurza, html) => (inBurza ? `<div data-burza-scroll class="hn-burza-scroll flex min-h-0 flex-1 flex-col gap-1.5">${lazy(html)}</div>` : html);
        let giftFlow = null; // { id, friends (null = načítá se), page, to, busy, sure, error, burza (začátek v Burze) }
        let inbox = null; // { data (null = načítá se), page, busy (id dárku), error }
        const giftWhat = (c) => (c.hatched ? (c.name || cap(kindWord(c))) : Nest.eggName(c));
        const loading = (text) => `<p data-gift-loading class="hn-ink-2 flex items-center justify-center gap-2 py-6 text-[13px] font-semibold"><i data-lucide="loader" class="h-4 w-4 motion-safe:animate-spin"></i>${esc(text)}</p>`;
        const giftNote = (text, attrs = '') => `<p ${attrs} class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[13px] font-semibold leading-snug">${esc(text)}</p>`;
        const pager = (page, pages, attr) => (pages > 1 ? `<div data-gift-pager class="flex items-center justify-center gap-2">
            <button type="button" ${attr}="${page - 1}" ${page ? '' : 'disabled'} aria-label="Předchozí stránka" class="hn-disc flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
            <span class="hn-ink-2 min-w-[3.5rem] text-center text-[12px] font-black tabular-nums">${page + 1} / ${pages}</span>
            <button type="button" ${attr}="${page + 1}" ${page < pages - 1 ? '' : 'disabled'} aria-label="Další stránka" class="hn-disc flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
        </div>` : '');
        const notSigned = (title) => dialog(title, `<div class="flex flex-col gap-2">${giftNote('Výměny jdou jen s přihlášeným účtem. Přihlásíš se v Nastavení.', 'data-gift-signin')}<button type="button" data-close class="${BTN_SOFT}">Zavřít</button></div>`, () => {});
        // Okno Burza a jeho kroky: přes celou výšku (src/input.css .hn-burza-panel), v záhlaví peříčka. Kroky začaté v Burze mají
        // u Zpět data-x-back: křížek (i Escape, Zpět na mobilu) vede o krok zpět, z hlavního pohledu Burzu zavře
        const purse = () => { const n = Nest.balance(load()).feathers; return `<span data-burza-purse class="hn-chip flex min-h-[2rem] items-center gap-1 rounded-full py-0.5 pl-1 pr-2.5 text-[13px] font-black tabular-nums">${feather('h-5 w-5')}<span class="sr-only">Peříčka: </span>${n}</span>`; };
        // Posun seznamu (data-burza-scroll): překreslení stejného pohledu (klíč key) posun zachová, návrat z kroku do hlavního pohledu
        // vrátí posun, kde hráč skončil; jiná záložka, přepínač, filtr či stránka začíná nahoře
        let scrollMem = { key: '', main: null };
        const burzaDialog = (title, body, onClick, key = title) => {
            const old = typeof document !== 'undefined' ? document.querySelector('#dialog-overlay > .hn-burza-panel [data-burza-scroll]') : null;
            const top = old ? old.scrollTop : 0;
            if (old && scrollMem.key.startsWith('main|') && !key.startsWith('main|')) scrollMem.main = { key: scrollMem.key, top };
            const overlay = dialog(title, body, onClick, purse());
            if (overlay && overlay.firstElementChild) overlay.firstElementChild.classList.add('hn-burza-panel');
            // Malé skutečné karty (nest-burza-karta-ui.js): z mezipaměti hned, ostatní líně, až k nim seznam dojede
            if (KartaUi) KartaUi.paint(overlay);
            // Obrázek obalu dárku od Mudrlanta se nenačetl (obaly nejsou v precache): náhradní obrázek (nest-rozbaleni-ui.js)
            if (RozbaleniUi) RozbaleniUi.fallback(overlay);
            const list = overlay && overlay.querySelector ? overlay.querySelector('[data-burza-scroll]') : null;
            const back = key === scrollMem.key ? top : scrollMem.main && scrollMem.main.key === key ? scrollMem.main.top : 0;
            if (list) list.scrollTop = back;
            scrollMem.key = key;
            return overlay;
        };
        const flowDialog = (inBurza, title, body, onClick, key = title) => {
            if (inBurza) return burzaDialog(title, body, onClick, key);
            const overlay = dialog(title, body, onClick);
            if (KartaUi) KartaUi.paint(overlay);
            return overlay;
        };
        const xb = (inBurza) => (inBurza ? ' data-x-back' : '');
        const giftOpen = () => Boolean(giftFlow) && typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay [data-gift-pick], #dialog-overlay [data-gift-confirm]'));
        const openGift = async (id, opts = {}) => {
            const api = tradeApi();
            const c = load().c[id];
            if (!api || !c) return;
            ctx.prof = null;
            if (!api.signed()) { notSigned('Darovat kamarádovi'); return; }
            giftFlow = { id, friends: null, page: 0, to: null, busy: false, sure: false, error: '', burza: Boolean(opts.burza) };
            drawGiftPick();
            let rows = [];
            let error = '';
            try { rows = (await api.friends()) || []; } catch (e) { error = (e && e.message) || 'Přátele se nepodařilo načíst.'; }
            if (!giftFlow || giftFlow.id !== id || !giftOpen()) return;
            giftFlow.friends = rows.filter(row => row && row.status === 'accepted');
            giftFlow.error = error;
            drawGiftPick();
        };
        const drawGiftPick = () => {
            const f = giftFlow;
            const state = load();
            const c = state.c[f.id];
            if (!c) { giftFlow = null; deps.closeDialog(); return; }
            const left = Math.max(0, Nest.GIFT_DAY_MAX - Nest.giftsToday(state, today()));
            const list = f.friends || [];
            const n = per(f.burza, GIFT_PAGE);
            const pages = Math.max(1, Math.ceil(list.length / n));
            f.page = Math.min(f.page, pages - 1);
            const rows = list.slice(f.page * n, (f.page + 1) * n).map(p => `<button type="button" data-gift-to="${esc(p.id)}" class="${ROW} !min-h-[3rem]"><span class="relative shrink-0">${deps.trade.avatar ? deps.trade.avatar(p) : ''}</span><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[14px] font-black leading-tight">${esc(p.display_name)}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`).join('');
            const body = f.friends === null ? loading('Načítám přátele')
                : f.error ? giftNote(f.error, 'data-gift-error')
                    : !list.length ? giftNote('Zatím nemáš žádné přátele. Přidáš je na záložce Soupeři.', 'data-gift-empty')
                        : `${scrollList(f.burza, `<div data-gift-friends class="flex flex-col gap-1.5">${rows}</div>`)}${pager(f.page, pages, 'data-gift-page')}`;
            flowDialog(f.burza, 'Komu darovat?', `<div data-gift-pick="${esc(f.id)}" class="flex flex-col gap-2">
                <div class="flex items-center gap-3">${thumb(c, 'h-12 w-12 shrink-0')}<p class="hn-ink-2 text-[12.5px] font-semibold leading-snug"><b class="hn-ink">${esc(giftWhat(c))}</b> dostane někdo z přátel. Dnes můžeš darovat ještě ${left}×.</p></div>
                ${body}
                <button type="button" data-gift-back${xb(f.burza)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
            </div>`, onGift, `gift|${f.page}`);
        };
        const SPECIAL_NOTE = {
            legend: 'Legendární tvor je ze všech nejvzácnější. Druhý takový se ti nemusí poštěstit.',
            season: 'Sváteční vejce a tvorové přicházejí jen jednou za rok.',
            super: 'Super vzácné vejce ani tvora nejde koupit v Tržnici.'
        };
        const drawGiftConfirm = () => {
            const f = giftFlow;
            const state = load();
            const c = state.c[f.id];
            if (!c || !f.to) { giftFlow = null; deps.closeDialog(); return; }
            const special = Nest.giftSpecial(c);
            const ready = !special || f.sure;
            flowDialog(f.burza, 'Darovat?', `<div data-gift-confirm="${esc(f.id)}" data-gift-special="${special}" class="flex flex-col gap-2">
                <div class="flex items-center gap-3">${thumb(c, 'h-16 w-16 shrink-0')}<p class="hn-ink text-[13.5px] font-semibold leading-snug"><b>${esc(f.to.display_name)}</b> dostane <b>${esc(giftWhat(c))}</b>. U tebe zůstane vzpomínka. Vrátí se, jen když dárek nikdo nepřijme.</p></div>
                ${special ? `<div data-gift-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(SPECIAL_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-gift-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci darovat</label></div>` : ''}
                ${f.error ? giftNote(f.error, 'data-gift-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-gift-back${xb(f.burza)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-gift-yes ${ready && !f.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'send'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Darovat'}</button></div>
            </div>`, onGift);
        };
        // Odeslání daru, výměny, karty i na Burzu jde přes Nest.sendOnce (nest-presuny.js): věc odejde, jen když ji server opravdu drží.
        // keep = uloží stav po zápisu starého návratu, NOT_SENT = věta, když server nabídku nezapsal
        const keep = (r) => { if (r.ok && r.state !== load()) save(r.state); };
        const NOT_SENT = 'Nabídka se neodeslala, všechno zůstává u tebe. Zkus to znovu.';
        const sendGift = async () => {
            const f = giftFlow;
            const api = tradeApi();
            if (!f || f.busy || !f.to || !api) return;
            const offer = Nest.prepareGift(load(), f.id, today());
            if (!offer.ok) { f.error = offer.reason; drawGiftConfirm(); return; }
            f.busy = true; f.error = '';
            drawGiftConfirm();
            try {
                const { offer: sent, row } = await Nest.sendOnce({
                    prepare: () => Nest.prepareGift(load(), f.id, today()), send: (o) => api.send({ to: f.to.id, key: o.key, creature: f.id }),
                    away: Nest.giftAway, back: (old) => keep(Nest.giftBack(load(), old, today(), now())), fail: 'Dárek se neodeslal, zůstává u tebe. Zkus to znovu.'
                });
                // Server dar zapsal: teprve teď tvor zmizí (stejný klíč odeslaný dřív jinde vrátí původní dar a jeho příjemce)
                const out = Nest.giftOut(load(), { id: f.id, key: row.key || sent.key, to: row.to || f.to.display_name, made: row.created_at }, today(), now());
                if (out.ok && out.changed) save(out.state);
                giftFlow = null;
                if (f.burza) openBurza('friends', { friends: 'gifts' }); else deps.closeDialog();
                deps.showToast(row.dup && ['declined', 'expired'].includes(row.status) ? 'Dárek nikdo nepřijal. Vezmi si ho zpátky v Dárcích.' : `Dárek je na cestě: ${row.dup ? row.to : f.to.display_name}`);
                render();
            } catch (e) {
                if (!giftFlow) return;
                f.busy = false;
                f.error = (e && e.message) || 'Dárek se nepodařilo poslat. Zkus to znovu.';
                if (giftOpen()) drawGiftConfirm();
            }
        };
        const onGift = (event) => {
            const f = giftFlow;
            if (!f) return;
            const target = event.target;
            if (target.closest('[data-gift-back]')) {
                if (f.to && !f.busy) { f.to = null; f.sure = false; f.error = ''; drawGiftPick(); return; }
                if (!f.to) { giftFlow = null; if (f.burza) backToBurza(); else openProfile(f.id); }
                return;
            }
            const page = target.closest('[data-gift-page]');
            if (page && !page.disabled) { f.page = Math.max(0, Number(page.dataset.giftPage) || 0); drawGiftPick(); return; }
            const to = target.closest('[data-gift-to]');
            if (to) { f.to = (f.friends || []).find(p => p.id === to.dataset.giftTo) || null; f.sure = false; f.error = ''; if (f.to) drawGiftConfirm(); return; }
            const sure = target.closest('[data-gift-sure]');
            if (sure) { f.sure = sure.checked; const yes = sure.closest('[data-gift-confirm]').querySelector('[data-gift-yes]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
            if (target.closest('[data-gift-yes]')) sendGift();
        };
        // Dárky: na cestě ke mně (in) a moje nepřijaté, které si můžu vzít zpět (back: odmítnuté či po 30 dnech nevyzvednuté)
        const inboxItems = (data) => !data ? [] : [
            ...data.in.filter(row => row.status === 'sent').map(row => ({ row, kind: 'in' })),
            ...data.back.filter(row => row.status === 'declined' || row.status === 'expired').map(row => ({ row, kind: 'back' }))
        ].map(item => ({ ...item, view: Nest.giftRowView(item.row) })).filter(item => item.view);
        // Burza › Kamarádi › Dárky: dárky na cestě ke mně a moje nepřijaté, dole Darovat kamarádovi
        const giftsPart = () => {
            const box = inbox;
            const items = inboxItems(box.data);
            const pages = Math.max(1, Math.ceil(items.length / LIST_PAGE));
            box.page = Math.min(box.page, pages - 1);
            const state = load();
            const card = ({ row, kind, view }) => {
                const busy = box.busy === row.id;
                const system = kind === 'in' && row.system === true;
                const line = `${kind === 'in' ? `Od: ${row.from}` : row.status === 'declined' ? `Nepřijato: ${row.to}` : `Nevyzvednuto: ${row.to}`}`;
                // Mladý tvor od Mudrlanta potřebuje volné hnízdo (krmítko) jako na burze; jinak Přijmout počká
                const house = kind === 'in' && view.kind === 'mlady' && !Nest.canHouse(state, view.c) ? Nest.houseReason(view.c) : '';
                // Ochrana série a pomůcky od Mudrlanta mají strop: když se teď nevejde nic, místo Přijmout je věta proč (schéma 105)
                const full = kind === 'in' && PomuckyUi ? PomuckyUi.waitHtml({ esc, Nest }, row) : '';
                // Bez volného místa je místo Přijmout věta proč (Přijmout se ukáže, až bude kam)
                const take = full || (house ? `<p data-gift-house class="hn-ink-2 flex items-center px-1 text-[11px] font-semibold leading-tight">${esc(house)}</p>`
                    : `<button type="button" data-gift-claim="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'check'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Přijmout</button>`);
                const rest = kind === 'in' && PomuckyUi && PomuckyUi.isRest(row) ? PomuckyUi.restHtml({ esc, img, Nest }, row, take) : '';
                if (rest) return rest;
                const row2 = full ? 'grid-cols-[auto_1fr]' : 'grid-cols-2';
                const buttons = kind === 'in'
                    ? `<button type="button" data-gift-decline="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]">Odmítnout</button>${take}`
                    : `<button type="button" data-gift-claim="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} col-span-2 !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Vzít zpět</button>`;
                const chips = [system ? `<span data-gift-mudrlant class="hn-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-black">${img('icons/logo.webp', 'h-3.5 w-3.5 object-contain')}Dárek od Mudrlanta</span>` : '',
                    view.special && !view.card ? `<span class="hn-chip inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">${view.special === 'legend' ? 'Legendární' : view.special === 'season' ? 'Sváteční' : 'Super vzácné'}</span>` : ''].filter(Boolean).join('');
                const pic = view.pack && BalickyUi ? BalickyUi.thumbHtml(view.pack, 'h-12 w-[2.15rem]') : view.pomucka && PomuckyUi ? PomuckyUi.picHtml({ img, Nest }, view.pomucka, 'h-12 w-12 shrink-0') : view.kind === 'balicek' ? BalicekUi.thumbHtml({ img }, 'h-12 w-12 shrink-0') : view.card ? cardThumb({ ...view.card, t: view.tier, title: view.title }, 'h-12 w-[2.15rem]', { key: `burza|${String(row.id).toLowerCase()}`, day: row.created_at }) : thumb(view.c, 'h-12 w-12 shrink-0');
                const title = view.card ? `Karta: ${view.title}, ${styleNameOf(view.card.s)}` : view.title;
                // Balíček: co v něm je, prozradí až rozbalení (tady jen kolik)
                const inside = view.kind === 'balicek' ? `<p data-gift-box class="hn-ink-2 wrap-anywhere px-1 text-[12px] font-semibold leading-snug">Uvnitř: ${esc(view.text)}</p>` : '';
                const note = system && row.note ? `<p data-gift-note class="hn-ink-2 wrap-anywhere px-1 text-[12px] font-semibold italic leading-snug">„${esc(row.note)}“</p>` : '';
                // Dárek od Mudrlanta je překvapení (oddíl 34c): obal, který vybral správce, obsah až po přijetí v okně rozbalení
                if (system && wrapOn()) {
                    const wrap = Nest.cleanWrap(row.wrap);
                    return `<div data-gift-item="${esc(row.id)}" data-gift-kind="${kind}" data-gift-system data-gift-wrapped="${esc(wrap)}" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    <div class="flex items-center gap-2.5"><span data-gift-wrap="${esc(wrap)}" class="flex h-12 w-12 shrink-0 items-center justify-center">${img(Nest.wrapArt(wrap), 'hn-wrap-art h-12 w-12 object-contain', `${Nest.WRAPS[wrap].name} obal`)}</span><span class="min-w-0 flex-1"><span data-gift-mudrlant class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">Dárek od Mudrlanta</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">Co je uvnitř, uvidíš po rozbalení.</span></span></div>
                    ${note}
                    <div class="grid ${row2} gap-1.5">${buttons}</div>
                </div>`;
                }
                return `<div data-gift-item="${esc(row.id)}" data-gift-kind="${kind}"${system ? ' data-gift-system' : ''} class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    <div class="flex items-center gap-2.5">${pic}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(title)}</span><span class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span class="hn-ink-2 wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line)}</span>${chips}</span></span></div>
                    ${inside}
                    ${note}
                    <div class="grid ${row2} gap-1.5">${buttons}</div>
                </div>`;
            };
            const data = box.data;
            const body = !data && !box.error ? loading('Načítám dárky')
                : box.error ? giftNote(box.error, 'data-gift-error')
                    : !items.length ? BurzaUi.emptyHtml('friends', 'Zatím tu nic není. Dárky od přátel se objeví tady.', 'data-gift-empty')
                        : `<div data-gift-list class="flex flex-col gap-1.5">${items.slice(box.page * LIST_PAGE, (box.page + 1) * LIST_PAGE).map(card).join('')}</div>${pager(box.page, pages, 'data-inbox-page')}`;
            const sent = data ? `Dnes darováno ${Math.min(data.today, data.limit)} z ${data.limit}. Tvora z dárku jde darovat dál po ${Nest.GIFT_REGIFT_DAYS} dnech.` : '';
            return {
                body: `<div data-gift-inbox class="flex flex-col gap-1.5">${body}</div>`,
                foot: sent ? `<p data-gift-today class="hn-ink-2 shrink-0 px-1 text-[11.5px] font-semibold leading-snug">${esc(sent)}</p>` : '',
                actions: `<button type="button" data-burza-start="gift" class="${BTN_SOFT} shrink-0"><i data-lucide="send" class="h-4 w-4"></i>Darovat kamarádovi</button>`
            };
        };
        // Kde přijaté vejce opravdu je: přijde do skladu, ale na druhém zařízení už může ležet v hnízdě či v Tajemném hnízdě
        const eggWhere = (c, stored = 've skladu vajec') => (!c || c.hatched || !c.w || c.w === 'sklad' ? stored : Nest.whereOf(c.w));
        // Kam přišel přijatý dárek (věta pod obsahem v okně rozbalení): karta, vejce, dospělý v lese, mladý tvor v hnízdě či u babičky
        const giftWhere = (got) => {
            if (got.card) return 'Karta je ve Sbírce karet.';
            const c = got.state.c[got.id];
            return !c || !c.hatched ? `Vejce je ${eggWhere(c)}.` : c.w === 'forest' ? `Je ${Nest.krajWord(c.sp, 'kde')}.` : c.w === 'wait' ? 'Čeká u babičky sovy na volné hnízdo.' : c.w === 'krmitko' || Nest.isDomov(c.w) ? `Je ${Nest.whereOf(c.w)}.` : 'Je v hnízdě.';
        };
        // Co se rozbalí: balíček (věci, vejce, karty), karta (jako ve Sbírce karet pod burza|id), vejce či tvor z Hnízda
        const giftUnwrap = (item, got, gid) => {
            const row = item.row;
            const system = row.system === true;
            const head = system ? { wrap: row.wrap, head: 'Dárek od Mudrlanta', note: row.note || '' } : { wrap: Nest.WRAP_DEFAULT, head: 'Dárek', from: row.from || '' };
            if (item.view.kind === 'balicek') return { ...head, kind: 'balicek', box: got.box, got: got.got, left: item.left || null };
            if (got.card) return { ...head, kind: 'karta', card: item.view.card, cardKey: `burza|${String(gid).toLowerCase()}`, where: giftWhere(got) };
            const c = got.state.c[got.id];
            return { ...head, kind: !c || !c.hatched ? 'egg' : Nest.isAdult(c) ? 'tvor' : 'mlady', c, where: giftWhere(got) };
        };
        // Kam přišel přijatý dárek, když okno rozbalení není (věta v hlášce)
        const giftGotText = (got) => {
            if (got.card) return 'Dárek je u tebe: karta ve Sbírce karet';
            const c = got.state.c[got.id];
            return `Dárek je u tebe: ${!c || !c.hatched ? eggWhere(c) : c.w === 'forest' ? Nest.krajWord(c.sp, 'kde') : c.w === 'wait' ? 'čeká u babičky sovy na volné hnízdo' : c.w === 'krmitko' || Nest.isDomov(c.w) ? Nest.whereOf(c.w) : 'v hnízdě'}`;
        };
        const onInbox = async (event) => {
            const box = inbox;
            const api = tradeApi();
            if (!box || !api) return;
            const target = event.target;
            const page = target.closest('[data-inbox-page]');
            if (page && !page.disabled) { box.page = Math.max(0, Number(page.dataset.inboxPage) || 0); drawBurza(); return; }
            const claim = target.closest('[data-gift-claim]');
            const decline = target.closest('[data-gift-decline]');
            const button = claim || decline;
            if (!button || button.disabled || box.busy || !box.data) return;
            const gid = claim ? claim.dataset.giftClaim : decline.dataset.giftDecline;
            const item = inboxItems(box.data).find(it => it.row.id === gid);
            if (!item) return;
            let opened = null; // co se po přijetí rozbalí (giftUnwrap)
            box.busy = gid;
            drawBurza();
            try {
                if (decline) {
                    await api.decline(gid);
                    // Dárek od Mudrlanta se nikomu nevrací, jen zmizí
                    deps.showToast(item.row.system === true ? 'Dárek zmizí' : 'Dárek se vrátí dárci');
                } else {
                    if (item.kind === 'in' && item.view.kind === 'mlady' && !Nest.canHouse(load(), item.view.c)) throw new Error(Nest.houseReason(item.view.c));
                    const res = await api.claim(gid, item.view.box ? item.view.box.u : null);
                    // Pomůcky, které se nevešly, zůstaly ve schránce jako další dárek (schéma 105)
                    const left = res && res.left ? Nest.boxOf(res.left.payload) : null;
                    if (left && left.u) { item.left = left.u; box.data.in = [...box.data.in, res.left]; }
                    const row = { ...item.row, payload: (res && res.payload) || item.row.payload };
                    // Přijetí: karta a mladý tvor od Mudrlanta přes giftRowIn (oddíl 34b), vejce a dospělý jako dřív
                    const got = item.kind === 'in'
                        ? Nest.giftRowIn(load(), { ...row, id: gid }, today(), now())
                        : Nest.giftBack(load(), { ...row, id: gid }, today(), now());
                    if (!got.ok) throw new Error(got.reason);
                    save(got.state);
                    if (item.kind === 'in') box.data.got = [...box.data.got, { ...row, status: 'claimed' }];
                    // Přijatý dárek (od Mudrlanta v jeho obalu, od přítele v Obyčejném) se rozbalí přes celou obrazovku (oddíl 34c);
                    // vzatý zpět ohlásí věta
                    if (item.kind === 'in' && wrapOn()) opened = giftUnwrap(item, got, gid);
                    else deps.showToast(item.kind === 'in' ? giftGotText(got) : 'Dárek je zpátky u tebe');
                    render();
                }
                box.data.in = box.data.in.filter(row => row.id !== gid);
                box.data.back = box.data.back.filter(row => row.id !== gid);
            } catch (e) {
                deps.showToast((e && e.message) || 'Zkus to znovu.');
                // Mezitím se zásoba pomůcek naplnila (jiné zařízení, hra): schránka se načte znovu a řekne proč dárek čeká
                if (/počká ve schránce/.test((e && e.message) || '')) { const fresh = await api.inbox().catch(() => null); if (fresh) box.data = fresh; }
            }
            box.busy = '';
            if (inbox === box && burzaOn()) drawBurza();
            if (opened) showUnwrap(opened);
        };
        // Okno rozbalení dárku (nest-rozbaleni-ui.js, oddíl 34c): přes celou obrazovku nad Burzou, Hotovo ji zase ukáže. Přijatý dárek
        // hned po Přijmout, balíček z Burzy (blok 68) po koupi hned, vyhraná dražba (srovnání se serverem) čeká ve frontě, než se
        // otevře Burza. Bez modulu rozbalení (testy bez prohlížeče) dárek ohlásí věta jako dřív.
        const boxQueue = [];
        // Vejce, karty a balíčky karet z balíčku (blok 67): vejce jako ve skladu, karta jako ve Sbírce karet (bez vodoznaku), obal balíčku
        const boxCard = (key, card, cls) => cardThumb({ ...card, t: Nest.Cards.tierOf(card.s), title: Nest.SPECIES[card.sp].short }, cls, { key });
        let unwrapUi = null;
        const wrapOn = () => Boolean(RozbaleniUi) && typeof document !== 'undefined';
        const unwrapper = () => unwrapUi || (unwrapUi = RozbaleniUi.create({
            Nest, esc, img, feather, BTN, BalicekUi, BalickyUi, PomuckyUi, thumb, cardThumb: KartaUi ? boxCard : null, styleName: styleNameOf, KartaUi,
            calm: () => Boolean(deps.reducedMotion && deps.reducedMotion()),
            sound,
            renderIcons: deps.renderIcons, tint
        }));
        const unwrapOpen = () => Boolean(unwrapUi && unwrapUi.isOpen());
        // u = { wrap, head, note, kind, … } (nest-rozbaleni-ui.js show); po Hotovo další vyhraný balíček z fronty
        const showUnwrap = (u) => {
            if (!wrapOn()) return;
            unwrapper().show(u, () => { if (burzaOn()) showBoxQueue(); });
        };
        const boxUnwrap = (x, head) => ({ wrap: Nest.WRAP_DEFAULT, head, note: '', kind: 'balicek', got: x.got, box: x.box });
        // Vyhrané dražby balíčků čekají na otevřenou Burzu (hlavní okno, ne rozdělaný krok ani jiné rozbalení)
        const showBoxQueue = () => {
            if (!boxQueue.length || !burzaMain() || unwrapOpen()) return;
            showUnwrap(boxQueue.shift());
        };
        // ----- Výměna dvou tvorů (oddíl 33, za stejným vypínačem): z profilu (Další › Vyměnit s kamarádem) nebo z Burzy (Kamarádi ›
        // Výměny › Nabídnout tvora) výběr přítele, výběr jeho tvora (seznam z jeho Hnízda v účtu) nebo „Ať vybere kamarád“, potvrzení
        // a nabídka; nabídnutý tvor počká v úschově (vzpomínka „Výměna“), dokud kamarád neodpoví. Burza › Kamarádi › Výměny: nabídky
        // pro mě (Vyměnit: vlastní tvor podle přání nebo výběr, potvrzení; Odmítnout) a moje čekající nabídky (Zrušit). Mimo Burzu po
        // 4 tvorech bez posouvání, v Burze až 20 na stránku a seznam se posouvá.
        const TRADE_PAGE = 4;
        let tradeFlow = null; // { id, step: friend | want | confirm, friends, page, to, items (null = načítá), want ('' = vybere kamarád), busy, sure, error, burza }
        let trades = null; // { data, page, busy, error, pick: { row, mine, page, sure, busy, error } }
        const tradeShown = (sel) => typeof document !== 'undefined' && Boolean(document.querySelector(`#dialog-overlay ${sel}`));
        const swapIcon = '<span class="hn-disc flex h-8 w-8 shrink-0 items-center justify-center rounded-full"><i data-lucide="repeat" class="hn-accent h-4 w-4"></i></span>';
        const unknownThumb = (cls) => `<span class="hn-disc ${cls} flex items-center justify-center rounded-full"><i data-lucide="sparkles" class="hn-accent h-6 w-6"></i></span>`;
        // Dvojice Dáš ⇄ Dostaneš (obrázky a jména); c = null: vybere kamarád
        const swapPair = (give, get, getText) => `<div data-trade-pair class="flex items-center justify-center gap-2">
            <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">${thumb(give, 'h-14 w-14 shrink-0')}<span class="hn-ink-2 text-[11px] font-black">Dáš</span><span class="hn-ink block w-full wrap-anywhere text-[13px] font-black leading-tight">${esc(giftWhat(give))}</span></div>
            ${swapIcon}
            <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">${get ? thumb(get, 'h-14 w-14 shrink-0') : unknownThumb('h-14 w-14 shrink-0')}<span class="hn-ink-2 text-[11px] font-black">Dostaneš</span><span class="hn-ink block w-full wrap-anywhere text-[13px] font-black leading-tight">${esc(get ? giftWhat(get) : getText)}</span></div>
        </div>`;
        const pickGrid = (list, attr) => `<div data-trade-grid class="grid grid-cols-2 gap-1.5">${list.map(({ id, c }) => `<button type="button" ${attr}="${esc(id)}" class="hn-panel flex min-h-[3.5rem] min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left">${thumb(c, 'h-11 w-11 shrink-0')}<span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[12.5px] font-black leading-tight">${esc(giftWhat(c))}</span></button>`).join('')}</div>`;
        const openTrade = async (id, opts = {}) => {
            const api = tradeApi();
            const c = load().c[id];
            if (!api || !c) return;
            ctx.prof = null;
            if (!api.signed()) { notSigned('Vyměnit s kamarádem'); return; }
            tradeFlow = { id, step: 'friend', friends: null, page: 0, to: null, items: null, want: '', busy: false, sure: false, error: '', burza: Boolean(opts.burza) };
            drawTrade();
            let rows = [];
            let error = '';
            try { rows = (await api.friends()) || []; } catch (e) { error = (e && e.message) || 'Přátele se nepodařilo načíst.'; }
            if (!tradeFlow || tradeFlow.id !== id || !tradeShown('[data-trade-flow]')) return;
            tradeFlow.friends = rows.filter(row => row && row.status === 'accepted');
            tradeFlow.error = error;
            drawTrade();
        };
        const loadTradeItems = async () => {
            const f = tradeFlow;
            const api = tradeApi();
            if (!f || !f.to || !api) return;
            f.items = null; f.error = ''; f.page = 0;
            drawTrade();
            let rows = [];
            let error = '';
            try { rows = (await api.items(f.to.id)) || []; } catch (e) { error = (e && e.message) || 'Tvory kamaráda se nepodařilo načíst.'; }
            if (tradeFlow !== f || f.step !== 'want' || !tradeShown('[data-trade-flow="want"]')) return;
            f.items = rows.map(row => ({ id: row.id, c: (Nest.giftView(row.payload) || {}).c })).filter(row => row.c);
            f.error = error;
            drawTrade();
        };
        const drawTrade = () => {
            const f = tradeFlow;
            const state = load();
            const c = state.c[f.id];
            if (!c) { tradeFlow = null; deps.closeDialog(); return; }
            const back = `<button type="button" data-trade-back${xb(f.burza)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (f.step === 'friend') {
                const list = f.friends || [];
                const n = per(f.burza, GIFT_PAGE);
                const pages = Math.max(1, Math.ceil(list.length / n));
                f.page = Math.min(f.page, pages - 1);
                const rows = list.slice(f.page * n, (f.page + 1) * n).map(p => `<button type="button" data-trade-to="${esc(p.id)}" class="${ROW} !min-h-[3rem]"><span class="relative shrink-0">${deps.trade.avatar ? deps.trade.avatar(p) : ''}</span><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[14px] font-black leading-tight">${esc(p.display_name)}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`).join('');
                const body = f.friends === null ? loading('Načítám přátele')
                    : f.error ? giftNote(f.error, 'data-trade-error')
                        : !list.length ? giftNote('Zatím nemáš žádné přátele. Přidáš je na záložce Soupeři.', 'data-trade-empty')
                            : `${scrollList(f.burza, `<div data-trade-friends class="flex flex-col gap-1.5">${rows}</div>`)}${pager(f.page, pages, 'data-trade-page')}`;
                flowDialog(f.burza, 'S kým vyměnit?', `<div data-trade-flow="friend" class="flex flex-col gap-2">
                    <div class="flex items-center gap-3">${thumb(c, 'h-12 w-12 shrink-0')}<p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Nabídneš <b class="hn-ink">${esc(giftWhat(c))}</b> a za to dostaneš tvora od někoho z přátel.</p></div>
                    ${body}${back}
                </div>`, onTrade, `trade-friend|${f.page}`);
                return;
            }
            if (f.step === 'want') {
                const list = f.items || [];
                const n = per(f.burza, TRADE_PAGE);
                const pages = Math.max(1, Math.ceil(list.length / n));
                f.page = Math.min(f.page, pages - 1);
                const body = f.items === null && !f.error ? loading('Načítám tvory kamaráda')
                    : f.error ? giftNote(f.error, 'data-trade-error')
                        : !list.length ? giftNote('Kamarád teď nemá nic, co jde vyměnit. Nech ho vybrat, až něco bude mít.', 'data-trade-empty')
                            : `${scrollList(f.burza, pickGrid(list.slice(f.page * n, (f.page + 1) * n), 'data-trade-want'))}${pager(f.page, pages, 'data-trade-page')}`;
                flowDialog(f.burza, 'Co chceš za to?', `<div data-trade-flow="want" class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Vejce a dospělí, které <b class="hn-ink">${esc(f.to.display_name)}</b> může vyměnit:</p>
                    ${body}
                    <button type="button" data-trade-want="" class="${BTN_SOFT}"><i data-lucide="sparkles" class="h-4 w-4"></i>Ať vybere kamarád</button>
                    ${back}
                </div>`, onTrade, `trade-want|${f.page}`);
                return;
            }
            const get = f.want ? ((f.items || []).find(item => item.id === f.want) || {}).c : null;
            const special = Nest.giftSpecial(c);
            const ready = !special || f.sure;
            flowDialog(f.burza, 'Nabídnout výměnu?', `<div data-trade-flow="confirm" data-trade-confirm="${esc(f.id)}" data-trade-special="${special}" class="flex flex-col gap-2">
                ${swapPair(c, get, 'Vybere kamarád')}
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Pro: <b class="hn-ink">${esc(f.to.display_name)}</b>. Než odpoví, nejdéle ${Nest.TRADE_EXPIRE_DAYS} dní, bude ${esc(giftWhat(c))} v úschově. Nabídku jde zrušit na Burze u Kamarádů.</p>
                ${special ? `<div data-trade-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(SPECIAL_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-trade-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci vyměnit</label></div>` : ''}
                ${f.error ? giftNote(f.error, 'data-trade-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-trade-back${xb(f.burza)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-trade-yes ${ready && !f.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'repeat'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Nabídnout'}</button></div>
            </div>`, onTrade);
        };
        const sendTrade = async () => {
            const f = tradeFlow;
            const api = tradeApi();
            if (!f || f.busy || !f.to || !api) return;
            const offer = Nest.prepareTrade(load(), f.id, today());
            if (!offer.ok) { f.error = offer.reason; drawTrade(); return; }
            f.busy = true; f.error = '';
            drawTrade();
            try {
                const { offer: sent, row } = await Nest.sendOnce({
                    prepare: () => Nest.prepareTrade(load(), f.id, today()), send: (o) => api.offer({ to: f.to.id, key: o.key, creature: f.id, want: f.want || '' }),
                    away: Nest.tradeAway, back: (old) => keep(Nest.tradeBack(load(), old, today(), now())), fail: NOT_SENT
                });
                // Server nabídku zapsal: teprve teď jde tvor do úschovy
                const out = Nest.tradeOut(load(), { id: f.id, key: row.key || sent.key, to: row.to || f.to.display_name, made: row.created_at }, today(), now());
                if (out.ok && out.changed) save(out.state);
                tradeFlow = null;
                if (f.burza) openBurza('friends', { friends: 'trades' }); else deps.closeDialog();
                deps.showToast(`Nabídka je odeslaná: ${row.dup ? row.to : f.to.display_name}`);
                render();
            } catch (e) {
                if (tradeFlow !== f) return;
                f.busy = false;
                f.error = (e && e.message) || 'Výměnu se nepodařilo nabídnout. Zkus to znovu.';
                if (tradeShown('[data-trade-confirm]')) drawTrade();
            }
        };
        const onTrade = (event) => {
            const f = tradeFlow;
            if (!f) return;
            const target = event.target;
            if (target.closest('[data-trade-back]')) {
                if (f.busy) return;
                f.error = ''; f.sure = false; f.page = 0;
                if (f.step === 'confirm') { f.step = 'want'; drawTrade(); if (f.items === null) loadTradeItems(); return; }
                if (f.step === 'want') { f.step = 'friend'; f.to = null; f.items = null; drawTrade(); return; }
                tradeFlow = null; if (f.burza) backToBurza(); else openProfile(f.id);
                return;
            }
            const page = target.closest('[data-trade-page]');
            if (page && !page.disabled) { f.page = Math.max(0, Number(page.dataset.tradePage) || 0); drawTrade(); return; }
            const to = target.closest('[data-trade-to]');
            if (to) { f.to = (f.friends || []).find(p => p.id === to.dataset.tradeTo) || null; if (f.to) { f.step = 'want'; loadTradeItems(); } return; }
            const want = target.closest('[data-trade-want]');
            if (want) { f.want = want.dataset.tradeWant || ''; f.step = 'confirm'; f.sure = false; f.error = ''; drawTrade(); return; }
            const sure = target.closest('[data-trade-sure]');
            if (sure) { f.sure = sure.checked; const yes = sure.closest('[data-trade-confirm]').querySelector('[data-trade-yes]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
            if (target.closest('[data-trade-yes]')) sendTrade();
        };
        // Burza › Kamarádi › Výměny: in = nabídky pro mě, out = moje čekající nabídky (po srovnání se serverem); tvorové i karty
        // (oddíl 33b) v jednom seznamu, karta má type 'card' a ikonu karet
        const tradeItems = (data) => !data ? [] : [
            ...data.in.filter(row => row.status === 'offered').map(row => ({ row, kind: 'in' })),
            ...data.out.filter(row => row.status === 'offered').map(row => ({ row, kind: 'out' }))
        ].map(item => ({ ...item, type: 'tvor', view: Nest.giftView(item.row.payload) })).filter(item => item.view);
        const cardTradeItems = (data) => !data ? [] : [
            ...data.in.filter(row => row.status === 'offered').map(row => ({ row, kind: 'in' })),
            ...data.out.filter(row => row.status === 'offered').map(row => ({ row, kind: 'out' }))
        ].map(item => ({ ...item, type: 'card', view: Nest.cardTradeView(item.row.payload) })).filter(item => item.view);
        const allTradeItems = (box) => {
            const list = [...(box.sdata && smena() ? smena().items(box.sdata) : []), ...tradeItems(box.data), ...cardTradeItems(box.cdata)];
            return [...list.filter(it => it.kind === 'in'), ...list.filter(it => it.kind === 'out')];
        };
        const tradesPart = () => {
            const box = trades;
            const api = tradeApi();
            const state = load();
            const items = allTradeItems(box);
            const pages = Math.max(1, Math.ceil(items.length / LIST_PAGE));
            box.page = Math.min(box.page, pages - 1);
            const card = (item) => (item.type === 'swap' ? smena().rowHtml(item, box.busy) : item.type === 'card' ? cardTradeRow(item, box) : tvorRow(item));
            const tvorRow = ({ row, kind, view }) => {
                const busy = box.busy === row.id;
                const wanted = kind === 'in' ? (row.want && state.c[row.want]) : null;
                const wantName = kind === 'in' && row.want ? (wanted ? giftWhat(wanted) : 'tvor, kterého už nemáš') : '';
                const line = kind === 'in' ? `Od: ${row.from}` : `Pro: ${row.to} · čeká na odpověď`;
                const line2 = kind === 'in' ? (row.want ? `Chce: ${wantName}` : 'Vybereš, co dáš') : (row.want ? 'Chceš konkrétního tvora' : 'Vybere kamarád');
                const buttons = kind === 'in'
                    ? `<button type="button" data-trade-close="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]">Odmítnout</button><button type="button" data-trade-take="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="repeat" class="h-4 w-4"></i>Vyměnit</button>`
                    : `<button type="button" data-trade-close="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} col-span-2 !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Zrušit nabídku</button>`;
                return `<div data-trade-item="${esc(row.id)}" data-trade-kind="${kind}" data-trade-type="tvor" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    <div class="flex items-center gap-2.5">${thumb(view.c, 'h-12 w-12 shrink-0')}<span class="min-w-0 flex-1"><span class="hn-ink flex items-center gap-1 wrap-anywhere text-[14px] font-black leading-tight">${typeIcon('tvor')}${esc(view.title)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line2)}</span></span>${wanted ? `${swapIcon}${thumb(wanted, 'h-10 w-10 shrink-0')}` : ''}</div>
                    <div class="grid grid-cols-2 gap-1.5">${buttons}</div>
                </div>`;
            };
            const data = box.data;
            const body = !data && !box.error ? loading('Načítám výměny')
                : box.error ? giftNote(box.error, 'data-trade-error')
                    : !items.length ? BurzaUi.emptyHtml('friends', 'Teď tu žádná výměna nečeká. Novou nabídneš tlačítkem dole.', 'data-trade-empty')
                        : `<div data-trade-list class="flex flex-col gap-1.5">${items.slice(box.page * LIST_PAGE, (box.page + 1) * LIST_PAGE).map(card).join('')}</div>${pager(box.page, pages, 'data-trades-page')}`;
            const cd = box.cdata;
            const sd = box.sdata;
            const sent = data ? `Dnes nabídnuto: ${sd ? `výměny ${Math.min(sd.today, sd.limit)} z ${sd.limit}, ` : ''}tvorové ${Math.min(data.today, data.limit)} z ${data.limit}${cd ? `, karty ${Math.min(cd.today, cd.limit)} z ${cd.limit}` : ''}. Nabídka platí ${Nest.TRADE_EXPIRE_DAYS} dní.` : '';
            const cards = Boolean(api && api.cardOffer);
            // Výměna čehokoliv: hlavní tlačítko nahoře, výměna jednoho tvora či karty zůstává pod ním
            const swapBtn = swapOn() ? `<button type="button" data-swap-start class="${BTN} col-span-2 !min-h-[2.75rem]"><i data-lucide="repeat" class="h-4 w-4 shrink-0"></i>Nabídnout výměnu</button>` : '';
            return {
                body: `<div data-trades class="flex flex-col gap-1.5">${body}</div>`,
                foot: sent ? `<p data-trade-today class="hn-ink-2 shrink-0 px-1 text-[11.5px] font-semibold leading-snug">${esc(sent)}</p>` : '',
                actions: `<div class="grid shrink-0 ${cards || swapBtn ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">${swapBtn}<button type="button" data-burza-start="trade" class="${BTN_SOFT} ${swapBtn && !cards ? 'col-span-2 ' : ''}!min-h-[2.5rem] !px-2"><i data-lucide="${swapBtn ? 'bird' : 'repeat'}" class="h-4 w-4 shrink-0"></i>${swapBtn ? 'Jen tvor' : 'Nabídnout tvora'}</button>${cards ? `<button type="button" data-burza-start="card" class="${BTN_SOFT} !min-h-[2.5rem] !px-2"><i data-lucide="layers" class="h-4 w-4 shrink-0"></i>${swapBtn ? 'Jen karta' : 'Nabídnout kartu'}</button>` : ''}</div>`
            };
        };
        // Přijetí: výběr vlastního tvora (když kamarád nechal výběr na mně) a potvrzení
        const drawTradePick = () => {
            const box = trades;
            const p = box.pick;
            const state = load();
            const view = Nest.giftView(p.row.payload);
            const back = `<button type="button" data-trade-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (!p.mine) {
                const list = Nest.tradeable(state, today()).map(id => ({ id, c: state.c[id] }));
                const pages = Math.max(1, Math.ceil(list.length / LIST_PAGE));
                p.page = Math.min(p.page, pages - 1);
                burzaDialog('Co dáš za to?', `<div data-trades data-trade-give-pick class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Za <b class="hn-ink">${esc(view.title)}</b> od: ${esc(p.row.from)}. Vyber vejce ze skladu nebo dospělého tvora z krajiny.</p>
                    ${list.length ? `${scrollList(true, pickGrid(list.slice(p.page * LIST_PAGE, (p.page + 1) * LIST_PAGE), 'data-trade-give'))}${pager(p.page, pages, 'data-trades-page')}` : giftNote('Teď nemáš nic, co jde vyměnit: žádné vejce ve skladu ani dospělého tvora v krajině.', 'data-trade-empty')}
                    ${back}
                </div>`, onTrades, `trade-give|${p.page}`);
                return;
            }
            const c = state.c[p.mine];
            const special = c ? Nest.giftSpecial(c) : '';
            const ready = Boolean(c) && (!special || p.sure);
            burzaDialog('Vyměnit?', `<div data-trades data-trade-accept="${esc(p.row.id)}" data-trade-special="${special}" class="flex flex-col gap-2">
                ${c ? swapPair(c, view.c, '') : ''}
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Od: <b class="hn-ink">${esc(p.row.from)}</b>. ${esc(c ? giftWhat(c) : 'Tvor')} odejde a ve Vzpomínkách zůstane „Výměna“. Vrátit to nejde.</p>
                ${special ? `<div data-trade-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(SPECIAL_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-trade-sure ${p.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci vyměnit</label></div>` : ''}
                ${p.error ? giftNote(p.error, 'data-trade-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-trade-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-trade-yes ${ready && !p.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${p.busy ? 'loader' : 'repeat'}" class="h-4 w-4${p.busy ? ' motion-safe:animate-spin' : ''}"></i>${p.busy ? 'Měním' : 'Vyměnit'}</button></div>
            </div>`, onTrades);
        };
        const acceptTrade = async () => {
            const box = trades;
            const api = tradeApi();
            const p = box && box.pick;
            if (!p || p.busy || !p.mine || !api) return;
            const state = load();
            if (!Nest.tradeable(state, today()).includes(p.mine)) { p.error = Nest.canTrade(state, p.mine, today()).reason || 'Tenhle tvor se teď vyměnit nedá.'; drawTradePick(); return; }
            const key = Nest.tradeKey(state, p.mine);
            p.busy = true; p.error = '';
            drawTradePick();
            try {
                const res = await api.accept({ id: p.row.id, key, creature: p.mine });
                // Server výměnu zapsal: můj tvor odejde, kamarádův přijde (pevné klíče, podruhé nic nepřidají)
                const out = Nest.tradeOut(load(), { id: p.mine, key: res.back_key || key, to: p.row.from, made: res.done_at }, today(), now());
                const got = Nest.tradeIn(out.ok ? out.state : load(), { id: p.row.id, from: p.row.from, creature: p.row.creature, payload: res.payload || p.row.payload, avoid: res.back_key || key, made: p.row.created_at }, today(), now());
                if (!got.ok) throw new Error(got.reason);
                save(got.state);
                const c = got.state.c[got.id];
                deps.showToast(`Vyměněno! ${c && c.hatched ? `Nový tvor je ${Nest.krajWord(c.sp, 'kde')}` : `Nové vejce je ${eggWhere(c, 've skladu')}`}`);
                render();
                box.data.in = box.data.in.filter(row => row.id !== p.row.id);
                box.pick = null;
            } catch (e) {
                p.busy = false;
                p.error = (e && e.message) || 'Výměnu se nepodařilo přijmout. Zkus to znovu.';
            }
            if (trades === box && burzaOn()) drawBurza();
        };
        const onTrades = async (event) => {
            const box = trades;
            const api = tradeApi();
            if (!box || !api) return;
            const target = event.target;
            const p = box.pick;
            if (target.closest('[data-trade-back]')) {
                if (p && p.busy) return;
                if (p && p.mine && !p.row.want) { p.mine = ''; p.sure = false; p.error = ''; drawBurza(); return; }
                if (p) box.pick = null;
                drawBurza();
                return;
            }
            const page = target.closest('[data-trades-page]');
            if (page && !page.disabled) { const n = Math.max(0, Number(page.dataset.tradesPage) || 0); if (p) p.page = n; else box.page = n; drawBurza(); return; }
            // Výměna čehokoliv (oddíl 44): Prohlédnout, Odmítnout, Zrušit (nest-smena-ui.js)
            if (!p && smena() && target.closest('[data-swap-open], [data-swap-close]')) {
                if (box.busy) return;
                smena().onList(event, box.sdata, (id) => { box.busy = id; if (trades === box && burzaMain()) drawBurza(); });
                return;
            }
            // Výměna karet (oddíl 33b): přijetí vlastní kartou, odmítnutí a zrušení
            if ((p && p.type === 'card') || target.closest('[data-ctrade-take], [data-ctrade-close]')) { onCardTrades(event, box, api); return; }
            if (p) {
                const give = target.closest('[data-trade-give]');
                if (give) { p.mine = give.dataset.tradeGive; p.sure = false; p.error = ''; drawTradePick(); return; }
                const sure = target.closest('[data-trade-sure]');
                if (sure) { p.sure = sure.checked; const yes = sure.closest('[data-trade-accept]').querySelector('[data-trade-yes]'); if (yes) yes.disabled = !p.sure || p.busy; return; }
                if (target.closest('[data-trade-yes]')) acceptTrade();
                return;
            }
            const take = target.closest('[data-trade-take]');
            if (take && !take.disabled && !box.busy) {
                const item = tradeItems(box.data).find(it => it.row.id === take.dataset.tradeTake);
                if (!item) return;
                if (item.row.want && !load().c[item.row.want]) { deps.showToast('Tvor, kterého kamarád chce, už u tebe není.'); return; }
                box.pick = { row: item.row, mine: item.row.want || '', page: 0, sure: false, busy: false, error: '' };
                drawTradePick();
                return;
            }
            const close = target.closest('[data-trade-close]');
            if (!close || close.disabled || box.busy || !box.data) return;
            const tid = close.dataset.tradeClose;
            const item = tradeItems(box.data).find(it => it.row.id === tid);
            if (!item) return;
            box.busy = tid;
            drawBurza();
            try {
                const res = await api.close(tid);
                if (item.kind === 'out') {
                    const back = Nest.tradeBack(load(), { ...item.row, status: (res && res.status) || 'cancelled' }, today(), now());
                    if (back.ok && back.state !== load()) save(back.state);
                    deps.showToast(`Nabídka je zrušená. ${item.view.title} je zpátky.`);
                    render();
                } else deps.showToast('Nabídka je odmítnutá');
                box.data.in = box.data.in.filter(row => row.id !== tid);
                box.data.out = box.data.out.filter(row => row.id !== tid);
            } catch (e) {
                deps.showToast((e && e.message) || 'Zkus to znovu.');
            }
            box.busy = '';
            if (trades === box && burzaOn()) drawBurza();
        };
        // ----- Výměna karet (docs/SOVICKA.md oddíl 33b, za stejným vypínačem): z Alba (karta ze Sbírky karet ve zvětšení › Vyměnit kartu),
        // z okna Styly karty tvora (Vyměnit kartu › která karta) nebo z Burzy (Kamarádi › Výměny › Nabídnout kartu). Výběr přítele, „Co
        // chceš za to?“ (karty přítele z jeho Hnízda v účtu, po 4) nebo „Ať vybere kamarád“, potvrzení Dáš ⇄ Dostaneš, nabídka. Karta jde
        // do úschovy až po potvrzení serveru. V Burze u Kamarádů jsou karty mezi tvory (ikona karet); přijetí: vlastní karta podle přání
        // nebo výběr, potvrzení.
        let cardFlow = null; // { ref, creature, back: album | styles | burza, step: card | friend | want | confirm, friends, page, to, items, want, busy, sure, error }
        const TYPE_ICON = { card: 'layers', tvor: 'bird' };
        const typeIcon = (type) => `<span data-trade-icon="${type}" role="img" aria-label="${type === 'card' ? 'Karta' : 'Tvor'}" class="flex shrink-0"><i data-lucide="${TYPE_ICON[type]}" class="hn-accent h-3.5 w-3.5"></i></span>`;
        const styleNameOf = (s) => (Card && Card.CARD_STYLES[s] ? Card.CARD_STYLES[s].name : s);
        const cardLook = (v) => v.look || (v.c && v.c !== 'puvodni' ? `${v.sp}~${v.c}` : v.sp);
        // Malá karta: skutečná zmenšená karta (nest-burza-karta-ui.js, kreslí se líně a drží v mezipaměti), klepnutí ji zvětší a jde s ní
        // otáčet. Vlastní karta (kind kr či sb) se kreslí ze Hnízda, cizí (výměna, dárek) jako ve Sbírce karet pod klíčem opts.key (kam
        // po přijetí přijde). opts: { key, mark (vodoznak), open: false (uvnitř tlačítka výběru jen obrázek), label }. Dárky a výměny jsou
        // bez vodoznaku: kartu dostane hráč, nic nekupuje. opts.day či v.day = created_at nabídky (Nest.cardDay). Bez modulu karet
        // zástupce: rámeček v barvě vzácnosti stylu a dospělý tvor.
        const cardThumb = (v, cls = 'h-14 w-10', opts = {}) => {
            if (!KartaUi) return cardStub(v, cls);
            const own = (v.kind === 'kr' || v.kind === 'sb') && v.ref ? v.ref : '';
            const key = opts.key || (own ? `ref|${own}` : `k|${v.sp}|${v.s}|${v.c || ''}|${v.o ? Object.entries(v.o).join(',') : ''}`);
            return KartaUi.thumb({ key, card: { sp: v.sp, s: v.s, c: v.c, o: v.o }, ...(own ? { ref: own } : {}), day: opts.day || v.day || '', mark: opts.mark || '' }, cls,
                { open: opts.open, label: opts.label || `${v.who || v.title || ''}, ${styleNameOf(v.s)}`, attrs: `data-mcard="${esc(v.s)}"` });
        };
        const cardStub = (v, cls) => `<span data-mcard="${esc(v.s)}" class="hn-mcard hn-tier-${esc(v.t)} ${cls} relative flex shrink-0 items-end justify-center overflow-hidden rounded-md" aria-hidden="true">${img(Nest.owlArt(cardLook(v), 5), 'h-[84%] w-[94%] object-contain')}</span>`;
        const cardName = (v) => `${v.who || v.title}: ${styleNameOf(v.s)}`;
        const cardSub = (v) => `${Nest.Cards.tierName(v.t)}${v.kind === 'kr' ? ` · karta tvora${v.worn ? ', nasazená' : ''}` : v.kind === 'sb' ? ' · ze sbírky' : ''}`;
        // Upozornění u vzácné karty ve výměně (burza má vlastní CARD_NOTE s jinou hranicí vzácnosti)
        const TRADE_CARD_NOTE = { rare: 'Tak vzácná karta padá jen výjimečně. Druhou takovou mít nemusíš.', luxus: 'Luxusní karta je ze všech nejvzácnější. Druhou takovou mít nemusíš.' };
        const cardGrid = (list, attr) => `<div data-trade-grid class="grid grid-cols-2 gap-1.5">${list.map(v => `<button type="button" ${attr}="${esc(v.ref || v.card)}" class="hn-panel flex min-h-[3.75rem] min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left">${cardThumb(v, 'h-[3.25rem] w-[2.3rem]', { open: false })}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[12px] font-black leading-tight">${esc(v.who || v.title)}</span><span class="hn-ink-2 block wrap-anywhere text-[10.5px] font-bold leading-tight">${esc(styleNameOf(v.s))}</span></span></button>`).join('')}</div>`;
        // Výměna čehokoliv (oddíl 44, blok 69, nest-smena-ui.js): okno Nabídnout výměnu a nabídky v seznamu Výměn; vytvoří se při prvním použití
        let smenaUi = null;
        const smena = () => (SmenaUi && tradeApi() && tradeApi().swap ? (smenaUi || (smenaUi = SmenaUi.create({
            BTN, BTN_SOFT, deps, esc, feather, img, Nest, load, save, today, now, thumb, cardThumb, styleNameOf, burzaDialog, render, giftNote, loading, SPECIAL_NOTE, TRADE_CARD_NOTE,
            tradeApi: () => tradeApi(), openBurza: (...args) => openBurza(...args), backToBurza: (...args) => backToBurza(...args),
            dropRow: (id) => { if (trades && trades.sdata) { trades.sdata.in = trades.sdata.in.filter(row => row.id !== id); trades.sdata.out = trades.sdata.out.filter(row => row.id !== id); } }
        }))) : null);
        const swapOn = () => Boolean(smena() && smena().on());
        const cardPair = (give, get, getText) => `<div data-trade-pair class="flex items-center justify-center gap-2">
            <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">${cardThumb(give, 'h-[4.5rem] w-[3.2rem]')}<span class="hn-ink-2 text-[11px] font-black">Dáš</span><span class="hn-ink block w-full wrap-anywhere text-[12.5px] font-black leading-tight">${esc(cardName(give))}</span></div>
            ${swapIcon}
            <div class="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center">${get ? cardThumb(get, 'h-[4.5rem] w-[3.2rem]') : unknownThumb('h-14 w-14 shrink-0')}<span class="hn-ink-2 text-[11px] font-black">Dostaneš</span><span class="hn-ink block w-full wrap-anywhere text-[12.5px] font-black leading-tight">${esc(get ? cardName(get) : getText)}</span></div>
        </div>`;
        const cardShown = (sel) => typeof document !== 'undefined' && Boolean(document.querySelector(`#dialog-overlay ${sel}`));
        // opts: { ref (karta), creature (vybrat kartu tohoto tvora), back: 'album' | 'styles', album (záložka alba, kam se vrátit) }
        const openCardTrade = async (opts = {}) => {
            const api = tradeApi();
            if (!api || !api.cardOffer) return;
            if (!api.signed()) { notSigned('Vyměnit kartu'); return; }
            const state = load();
            if (opts.ref) {
                const can = Nest.canCardTrade(state, opts.ref, today());
                if (!can.ok) { deps.showToast(can.reason); return; }
            }
            ctx.prof = null;
            const flow = { ref: opts.ref || '', creature: opts.creature || '', back: opts.back || '', album: opts.album || 'sbirka', step: opts.ref ? 'friend' : 'card', friends: null, page: 0, to: null, items: null, want: '', busy: false, sure: false, error: '' };
            cardFlow = flow;
            drawCardTrade();
            let rows = [];
            let error = '';
            try { rows = (await api.friends()) || []; } catch (e) { error = (e && e.message) || 'Přátele se nepodařilo načíst.'; }
            if (cardFlow !== flow) return;
            flow.friends = rows.filter(row => row && row.status === 'accepted');
            flow.error = error;
            if (cardShown('[data-ctrade-flow]')) drawCardTrade();
        };
        const loadCardItems = async () => {
            const f = cardFlow;
            const api = tradeApi();
            if (!f || !f.to || !api) return;
            f.items = null; f.error = ''; f.page = 0;
            drawCardTrade();
            let rows = [];
            let error = '';
            try { rows = (await api.cardItems(f.to.id)) || []; } catch (e) { error = (e && e.message) || 'Karty kamaráda se nepodařilo načíst.'; }
            if (cardFlow !== f || f.step !== 'want' || !cardShown('[data-ctrade-flow="want"]')) return;
            f.items = rows.map(row => { const v = Nest.cardTradeView(row.payload); return v ? { ...v, ref: row.card, card: row.card, who: '' } : null; }).filter(Boolean)
                .sort((a, b) => (Nest.Cards.tierIndex(b.t) - Nest.Cards.tierIndex(a.t)) || (a.ref < b.ref ? -1 : 1));
            f.error = error;
            drawCardTrade();
        };
        const leaveCardTrade = (f) => {
            cardFlow = null;
            if (f.back === 'album') openAlbum(f.album || 'sbirka');
            else if (f.back === 'styles' && f.creature) openStyles(f.creature);
            else if (f.back === 'burza') backToBurza();
            else deps.closeDialog();
        };
        const drawCardTrade = () => {
            const f = cardFlow;
            if (!f) return;
            const state = load();
            const inB = f.back === 'burza';
            const back = `<button type="button" data-ctrade-back${xb(inB)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (f.step === 'card') {
                const c = state.c[f.creature];
                const list = Nest.cardTradeable(state, today(), 'trade').filter(v => v.kind === 'kr' && v.id === f.creature);
                const n = per(inB, TRADE_PAGE);
                const pages = Math.max(1, Math.ceil(list.length / n));
                f.page = Math.min(f.page, pages - 1);
                const why = c && c.kr ? (Nest.Cards.ownedStyles(c.kr).length < 2 ? 'Poslední kartu tvora vyměnit nejde. Tvor si musí nechat aspoň jednu.' : Nest.canCardTrade(state, `kr:${f.creature}:${Nest.Cards.ownedStyles(c.kr)[0]}`, today()).reason) : 'Tenhle tvor kartu nemá.';
                flowDialog(inB, 'Kterou kartu?', `<div data-ctrade-flow="card" class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Karty${c ? ` tvora <b class="hn-ink">${esc(c.name || Nest.SPECIES[c.sp].short)}</b>` : ''}, které jde vyměnit. Jedna mu vždycky zůstane.</p>
                    ${list.length ? `${scrollList(inB, cardGrid(list.slice(f.page * n, (f.page + 1) * n), 'data-ctrade-card'))}${pager(f.page, pages, 'data-ctrade-page')}` : giftNote(why || 'Teď žádnou kartu vyměnit nejde.', 'data-ctrade-empty')}
                    ${back}
                </div>`, onCardTrade, `ctrade-card|${f.page}`);
                return;
            }
            const mine = Nest.cardRefView(state, f.ref);
            if (!mine) { leaveCardTrade(f); return; }
            if (f.step === 'friend') {
                const list = f.friends || [];
                const n = per(inB, GIFT_PAGE);
                const pages = Math.max(1, Math.ceil(list.length / n));
                f.page = Math.min(f.page, pages - 1);
                const rows = list.slice(f.page * n, (f.page + 1) * n).map(p => `<button type="button" data-ctrade-to="${esc(p.id)}" class="${ROW} !min-h-[3rem]"><span class="relative shrink-0">${deps.trade.avatar ? deps.trade.avatar(p) : ''}</span><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[14px] font-black leading-tight">${esc(p.display_name)}</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>`).join('');
                const body = f.friends === null ? loading('Načítám přátele')
                    : f.error ? giftNote(f.error, 'data-ctrade-error')
                        : !list.length ? giftNote('Zatím nemáš žádné přátele. Přidáš je na záložce Soupeři.', 'data-ctrade-empty')
                            : `${scrollList(inB, `<div data-ctrade-friends class="flex flex-col gap-1.5">${rows}</div>`)}${pager(f.page, pages, 'data-ctrade-page')}`;
                flowDialog(inB, 'S kým vyměnit kartu?', `<div data-ctrade-flow="friend" class="flex flex-col gap-2">
                    <div class="flex items-center gap-3">${cardThumb(mine, 'h-[3.4rem] w-[2.4rem]')}<p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Nabídneš kartu <b class="hn-ink">${esc(cardName(mine))}</b> a za to dostaneš kartu od někoho z přátel.</p></div>
                    ${body}${back}
                </div>`, onCardTrade, `ctrade-friend|${f.page}`);
                return;
            }
            if (f.step === 'want') {
                const list = f.items || [];
                const n = per(inB, TRADE_PAGE);
                const pages = Math.max(1, Math.ceil(list.length / n));
                f.page = Math.min(f.page, pages - 1);
                const body = f.items === null && !f.error ? loading('Načítám karty kamaráda')
                    : f.error ? giftNote(f.error, 'data-ctrade-error')
                        : !list.length ? giftNote('Kamarád teď nemá kartu, kterou jde vyměnit. Nech ho vybrat, až nějakou bude mít.', 'data-ctrade-empty')
                            : `${scrollList(inB, cardGrid(list.slice(f.page * n, (f.page + 1) * n), 'data-ctrade-want'))}${pager(f.page, pages, 'data-ctrade-page')}`;
                flowDialog(inB, 'Co chceš za to?', `<div data-ctrade-flow="want" class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Karty, které <b class="hn-ink">${esc(f.to.display_name)}</b> může vyměnit:</p>
                    ${body}
                    <button type="button" data-ctrade-want="" class="${BTN_SOFT}"><i data-lucide="sparkles" class="h-4 w-4"></i>Ať vybere kamarád</button>
                    ${back}
                </div>`, onCardTrade, `ctrade-want|${f.page}`);
                return;
            }
            const get = f.want ? (f.items || []).find(item => item.ref === f.want) : null;
            const special = Nest.tradeCardSpecial(mine);
            const ready = !special || f.sure;
            flowDialog(inB, 'Nabídnout výměnu karty?', `<div data-ctrade-flow="confirm" data-ctrade-confirm="${esc(f.ref)}" data-ctrade-special="${special}" class="flex flex-col gap-2">
                ${cardPair(mine, get, 'Vybere kamarád')}
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Pro: <b class="hn-ink">${esc(f.to.display_name)}</b>. Než odpoví, nejdéle ${Nest.TRADE_EXPIRE_DAYS} dní, bude karta v úschově. Karta od kamaráda přibude do Sbírky karet.</p>
                ${special ? `<div data-ctrade-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(TRADE_CARD_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-ctrade-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci vyměnit</label></div>` : ''}
                ${f.error ? giftNote(f.error, 'data-ctrade-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-ctrade-back${xb(inB)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-ctrade-yes ${ready && !f.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'repeat'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Nabídnout'}</button></div>
            </div>`, onCardTrade);
        };
        const sendCardTrade = async () => {
            const f = cardFlow;
            const api = tradeApi();
            if (!f || f.busy || !f.to || !api) return;
            const offer = Nest.prepareCardTrade(load(), f.ref, today());
            if (!offer.ok) { f.error = offer.reason; drawCardTrade(); return; }
            f.busy = true; f.error = '';
            drawCardTrade();
            try {
                const { offer: sent, row } = await Nest.sendOnce({
                    prepare: () => Nest.prepareCardTrade(load(), f.ref, today()), send: (o) => api.cardOffer({ to: f.to.id, key: o.key, card: f.ref, want: f.want || '' }),
                    away: Nest.tradeAway, back: (old) => keep(Nest.cardBack(load(), old, today())), fail: NOT_SENT
                });
                // Server nabídku zapsal: teprve teď jde karta do úschovy
                const out = Nest.tradeCardOut(load(), { ref: f.ref, key: row.key || sent.key }, today(), now());
                if (out.ok && out.changed) save(out.state);
                cardFlow = null;
                if (f.back === 'burza') openBurza('friends', { friends: 'trades' }); else deps.closeDialog();
                deps.showToast(`Nabídka karty je odeslaná: ${row.dup ? row.to : f.to.display_name}`);
                render();
            } catch (e) {
                if (cardFlow !== f) return;
                f.busy = false;
                f.error = (e && e.message) || 'Výměnu karty se nepodařilo nabídnout. Zkus to znovu.';
                if (cardShown('[data-ctrade-confirm]')) drawCardTrade();
            }
        };
        const onCardTrade = (event) => {
            const f = cardFlow;
            if (!f) return;
            const target = event.target;
            if (target.closest('[data-ctrade-back]')) {
                if (f.busy) return;
                f.error = ''; f.sure = false; f.page = 0;
                if (f.step === 'confirm') { f.step = 'want'; drawCardTrade(); if (f.items === null) loadCardItems(); return; }
                if (f.step === 'want') { f.step = 'friend'; f.to = null; f.items = null; drawCardTrade(); return; }
                if (f.step === 'friend' && f.creature) { f.step = 'card'; f.ref = ''; drawCardTrade(); return; }
                leaveCardTrade(f);
                return;
            }
            const page = target.closest('[data-ctrade-page]');
            if (page && !page.disabled) { f.page = Math.max(0, Number(page.dataset.ctradePage) || 0); drawCardTrade(); return; }
            const pick = target.closest('[data-ctrade-card]');
            if (pick) { f.ref = pick.dataset.ctradeCard; f.step = 'friend'; f.page = 0; drawCardTrade(); return; }
            const to = target.closest('[data-ctrade-to]');
            if (to) { f.to = (f.friends || []).find(p => p.id === to.dataset.ctradeTo) || null; if (f.to) { f.step = 'want'; loadCardItems(); } return; }
            const want = target.closest('[data-ctrade-want]');
            if (want) { f.want = want.dataset.ctradeWant || ''; f.step = 'confirm'; f.sure = false; f.error = ''; drawCardTrade(); return; }
            const sure = target.closest('[data-ctrade-sure]');
            if (sure) { f.sure = sure.checked; const yes = sure.closest('[data-ctrade-confirm]').querySelector('[data-ctrade-yes]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
            if (target.closest('[data-ctrade-yes]')) sendCardTrade();
        };
        // Řádek výměny karty v Burze u Kamarádů (nabídka pro mě, nebo moje čekající)
        const cardTradeRow = ({ row, kind, view }, box) => {
            const busy = box.busy === row.id;
            const wantView = kind === 'in' && row.want ? Nest.cardRefView(load(), row.want) : null;
            const line = kind === 'in' ? `Od: ${row.from}` : `Pro: ${row.to} · čeká na odpověď`;
            const line2 = kind === 'in' ? (row.want ? `Chce: ${wantView ? cardName(wantView) : 'kartu, kterou už nemáš'}` : 'Vybereš, kterou kartu dáš') : (row.want ? 'Chceš konkrétní kartu' : 'Vybere kamarád');
            const buttons = kind === 'in'
                ? `<button type="button" data-ctrade-close="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]">Odmítnout</button><button type="button" data-ctrade-take="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="repeat" class="h-4 w-4"></i>Vyměnit</button>`
                : `<button type="button" data-ctrade-close="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} col-span-2 !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Zrušit nabídku</button>`;
            return `<div data-trade-item="${esc(row.id)}" data-trade-kind="${kind}" data-trade-type="card" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                <div class="flex items-center gap-2.5">${cardThumb(view, 'h-12 w-[2.15rem]', { ...(kind === 'in' ? { key: `vymk|${String(row.id).toLowerCase()}#0` } : {}), day: row.created_at })}<span class="min-w-0 flex-1"><span class="hn-ink flex items-center gap-1 wrap-anywhere text-[14px] font-black leading-tight">${typeIcon('card')}${esc(`${view.title}: ${styleNameOf(view.s)}`)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(line2)}</span></span>${wantView ? `${swapIcon}${cardThumb(wantView, 'h-10 w-7')}` : ''}</div>
                <div class="grid grid-cols-2 gap-1.5">${buttons}</div>
            </div>`;
        };
        // Přijetí výměny karty: výběr vlastní karty (když kamarád nechal výběr na mně) a potvrzení
        const drawCardPick = () => {
            const box = trades;
            const p = box.pick;
            const state = load();
            const view = Nest.cardTradeView(p.row.payload);
            const back = `<button type="button" data-trade-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (!p.mine) {
                const list = Nest.cardTradeable(state, today(), 'accept');
                const pages = Math.max(1, Math.ceil(list.length / LIST_PAGE));
                p.page = Math.min(p.page, pages - 1);
                burzaDialog('Kterou kartu dáš?', `<div data-trades data-ctrade-give-pick class="flex flex-col gap-2">
                    <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Za kartu <b class="hn-ink">${esc(`${view.title}: ${styleNameOf(view.s)}`)}</b> od: ${esc(p.row.from)}. Vyber kartu ze sbírky nebo kartu tvora.</p>
                    ${list.length ? `${scrollList(true, cardGrid(list.slice(p.page * LIST_PAGE, (p.page + 1) * LIST_PAGE), 'data-ctrade-give'))}${pager(p.page, pages, 'data-trades-page')}` : giftNote('Teď nemáš kartu, kterou jde vyměnit. Tvor si musí nechat aspoň jednu kartu.', 'data-ctrade-empty')}
                    ${back}
                </div>`, onTrades, `ctrade-give|${p.page}`);
                return;
            }
            const mine = Nest.cardRefView(state, p.mine);
            const special = Nest.tradeCardSpecial(mine);
            const ready = Boolean(mine) && (!special || p.sure);
            burzaDialog('Vyměnit kartu?', `<div data-trades data-ctrade-accept="${esc(p.row.id)}" data-ctrade-special="${special}" class="flex flex-col gap-2">
                ${mine ? cardPair({ ...mine, day: p.row.created_at }, { ...view, day: p.row.created_at }, '') : ''}
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">Od: <b class="hn-ink">${esc(p.row.from)}</b>. Tvoje karta odejde a karta od kamaráda přibude do Sbírky karet. Vrátit to nejde.</p>
                ${special ? `<div data-ctrade-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(TRADE_CARD_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.75rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-ctrade-sure ${p.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci vyměnit</label></div>` : ''}
                ${p.error ? giftNote(p.error, 'data-trade-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-trade-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-ctrade-yes ${ready && !p.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${p.busy ? 'loader' : 'repeat'}" class="h-4 w-4${p.busy ? ' motion-safe:animate-spin' : ''}"></i>${p.busy ? 'Měním' : 'Vyměnit'}</button></div>
            </div>`, onTrades);
        };
        const acceptCardTrade = async (box, api) => {
            const p = box && box.pick;
            if (!p || p.busy || !p.mine || !api) return;
            const state = load();
            const why = Nest.tradeCardCheck(state, p.mine, today(), 'accept');
            if (why) { p.error = why; drawCardPick(); return; }
            const key = Nest.tradeCardKey(state, p.mine);
            p.busy = true; p.error = '';
            drawCardPick();
            try {
                const res = await api.cardAccept({ id: p.row.id, key, card: p.mine });
                // Server výměnu zapsal: moje karta odejde, kamarádova přibude do Sbírky karet (pevné klíče, podruhé nic nepřidají)
                const out = Nest.tradeCardOut(load(), { ref: p.mine, key: res.back_key || key, accept: true }, today(), now());
                const got = Nest.cardIn(out.ok ? out.state : load(), { id: p.row.id, from: p.row.from, payload: res.payload || p.row.payload, created_at: p.row.created_at }, today());
                if (!got.ok) throw new Error(got.reason);
                save(got.state);
                deps.showToast('Vyměněno! Nová karta je ve Sbírce karet v Albu');
                render();
                box.cdata.in = box.cdata.in.filter(row => row.id !== p.row.id);
                box.pick = null;
            } catch (e) {
                p.busy = false;
                p.error = (e && e.message) || 'Výměnu karty se nepodařilo přijmout. Zkus to znovu.';
            }
            if (trades === box && burzaOn()) drawBurza();
        };
        const onCardTrades = async (event, box, api) => {
            const target = event.target;
            const p = box.pick;
            if (p) {
                const give = target.closest('[data-ctrade-give]');
                if (give) { p.mine = give.dataset.ctradeGive; p.sure = false; p.error = ''; drawCardPick(); return; }
                const sure = target.closest('[data-ctrade-sure]');
                if (sure) { p.sure = sure.checked; const yes = sure.closest('[data-ctrade-accept]').querySelector('[data-ctrade-yes]'); if (yes) yes.disabled = !p.sure || p.busy; return; }
                if (target.closest('[data-ctrade-yes]')) acceptCardTrade(box, api);
                return;
            }
            const take = target.closest('[data-ctrade-take]');
            if (take && !take.disabled && !box.busy) {
                const item = cardTradeItems(box.cdata).find(it => it.row.id === take.dataset.ctradeTake);
                if (!item) return;
                if (item.row.want && !Nest.cardRefView(load(), item.row.want)) { deps.showToast('Karta, kterou kamarád chce, už u tebe není.'); return; }
                box.pick = { type: 'card', row: item.row, mine: item.row.want || '', page: 0, sure: false, busy: false, error: '' };
                drawCardPick();
                return;
            }
            const close = target.closest('[data-ctrade-close]');
            if (!close || close.disabled || box.busy || !box.cdata) return;
            const tid = close.dataset.ctradeClose;
            const item = cardTradeItems(box.cdata).find(it => it.row.id === tid);
            if (!item) return;
            box.busy = tid;
            drawBurza();
            try {
                const res = await api.cardClose(tid);
                if (item.kind === 'out') {
                    const back = Nest.cardBack(load(), { ...item.row, status: (res && res.status) || 'cancelled' }, today());
                    if (back.ok && back.fresh) save(back.state);
                    deps.showToast('Nabídka karty je zrušená. Karta je zpátky.');
                    render();
                } else deps.showToast('Nabídka karty je odmítnutá');
                box.cdata.in = box.cdata.in.filter(row => row.id !== tid);
                box.cdata.out = box.cdata.out.filter(row => row.id !== tid);
            } catch (e) {
                deps.showToast((e && e.message) || 'Zkus to znovu.');
            }
            box.busy = '';
            if (trades === box && burzaOn()) drawBurza();
        };
        // ----- Burza (docs/SOVICKA.md oddíl 34, za stejným vypínačem): záložky Nabídky (nabídky všech hráčů po stránkách podle serveru, druh
        // Vše · Vejce · Tvorové · Karty · Balíčky a vzácnost, hledání; koupě za pevnou cenu, příhoz do dražby), Moje (moje nabídky, stažení, dražby, do kterých jsem přihodil, Vystavit) a Historie ›
        // Burza (prodeje, koupě, dražby a vrácené nabídky ze serveru, bez sítě z Hnízda) okna Burza (dole). Vystavení (z profilu › Další ›
        // Nabídnout na burze, nebo z Moje): výběr tvora nebo karty, cena (peříčka krokem 10, 100 či 1000 nebo zapsaná, kterýkoli předmět z Hnízda, nejvýš 6 druhů),
        // potvrzení s volbou Pevná cena / Dražba. Úschova až po potvrzení serveru, platba až po potvrzení serveru.
        const CLS_LABEL = { bezne: 'Běžné', vzacne: 'Vzácné', super: 'Super vzácné', season: 'Sváteční', legend: 'Legendární' };
        // Návrh ceny podle vzácnosti (hráč ji pak upraví)
        const SUGGEST = { bezne: 40, vzacne: 120, super: 250, season: 300, legend: 400, karta: 30 };
        const ROLE_LABEL = { sold: 'Prodáno', bought: 'Koupeno', won: 'Vyhraná dražba', lost: 'Prohraná dražba', back: 'Vráceno' };
        const CARD_NOTE = { luxus: 'Luxusní karta je ze všech nejvzácnější. Druhou takovou nemusíš získat.', rare: 'Vzácnou kartu není snadné získat znovu.' };
        let market = null; // { cls, page, list, mine, hist, busy, error, down (burza na serveru není), buy: { row, busy, error }, bid: { row, amount, busy, error } }
        let sellFlow = null; // { id, card, from, step: pick | price | confirm, pick: tvor | karta, page, price, fstep, item, n (výběr předmětu do ceny), mode, days, busy, sure, error }
        const goodName = (id) => (Nest.ITEMS[id] ? Nest.ITEMS[id].name : id);
        const feathersText = (n) => plural(n, 'peříčko', 'peříčka', 'peříček');
        const priceText = (price) => [price.f ? feathersText(price.f) : '', ...Object.entries(price.i || {}).map(([id, n]) => `${goodName(id)} ${n}×`)].filter(Boolean).join(', ');
        const priceChips = (price, attrs = 'data-market-price') => `<ul ${attrs} aria-label="Cena: ${esc(priceText(price))}" class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">${price.f ? `<li data-price-f="${price.f}" class="hn-ink flex items-center gap-1 text-[13px] font-black tabular-nums">${feather('h-5 w-5')}${price.f}</li>` : ''}${Object.entries(price.i || {}).map(([id, n]) => `<li data-price-i="${esc(id)}" class="hn-ink flex items-center gap-1 text-[13px] font-black tabular-nums">${img(Nest.itemArt(id), 'h-5 w-5 shrink-0 object-contain')}${n}</li>`).join('')}</ul>`;
        const clsChip = (cls) => (CLS_LABEL[cls] ? `<span data-market-cls="${cls}" class="hn-chip inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">${esc(CLS_LABEL[cls])}</span>` : '');
        const marketShown = (sel) => typeof document !== 'undefined' && Boolean(document.querySelector(`#dialog-overlay ${sel}`));
        const whenText = (value) => { const t = new Date(value); return Number.isFinite(t.getTime()) ? `${t.getDate()}. ${t.getMonth() + 1}. ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` : ''; };
        // Karta na burze: obrázek dospělého tvora v barvě karty a štítek se stupněm karty
        const cardPet = (card) => ({ sp: card.sp, hatched: '2000-01-01', adult: '2000-01-01', grown: [], boost: [], gn: 999, col: card.c || 'puvodni', eg: { s: 'ovalne-hladke', c: 'kremova' }, w: 'forest', done: {}, sick: {}, cured: {} });
        // Balíček od Mudrlanta na Burze (blok 68): obal dárku Balíček, štítek podle překvapení, obsah slovy (překvapení jen větou)
        const isBox = (view) => Boolean(view) && view.kind === 'balicek';
        const boxLine = (view) => (view.surprise ? 'Co je uvnitř, uvidíš po rozbalení.' : `Uvnitř: ${view.text}.`);
        // Obsah balíčku bez překvapení (nest-balicek-obsah-ui.js, přání hráče 9. 12. 2026): řádek ikon s počty, klepnutím okno Obsah balíčku
        // s úplným seznamem (karta pod klíčem, pod kterým ji kupující dostane; v Historii bez vodoznaku). Překvapení obsah nemá.
        const obsahH = (mark = 'prodej', day = '') => ({ esc, img, feather, Nest, thumb, styleName: styleNameOf,
            cardThumb: KartaUi ? (key, card, cls) => cardThumb({ ...card, t: Nest.Cards.tierOf(card.s), title: Nest.SPECIES[card.sp].short }, cls, { key, mark, day }) : null });
        const boxStrip = (view, row, mark = 'prodej') => (ObsahUi && isBox(view) && view.box && row && row.id ? ObsahUi.stripHtml(obsahH(mark, row.created_at), view.box, String(row.id).toLowerCase()) : '');
        const boxTiles = (view, row) => (ObsahUi ? boxStrip(view, row) : isBox(view) && view.box && BalicekUi.contentsHtml
            ? BalicekUi.contentsHtml({ esc, img, feather, Nest, BalickyUi, thumb, cardThumb: KartaUi ? (key, card, cls) => cardThumb({ ...card, t: Nest.Cards.tierOf(card.s), title: Nest.SPECIES[card.sp].short }, cls, { key, mark: 'prodej' }) : null }, view.box, String(row.id).toLowerCase())
            : '');
        const viewThumb = (view, cls) => (isBox(view) ? BalicekUi.thumbHtml({ img }, cls) : view.pack && BalickyUi ? BalickyUi.thumbHtml(view.pack, cls) : thumb(view.card ? cardPet(view.card) : view.c, cls));
        // Karta na burze: skutečná malá karta s vodoznakem Na prodej (klepnutí ji zvětší a jde s ní otáčet); klíč burza|<id nabídky> je
        // ten, pod kterým ji kupující dostane do Sbírky karet, takže sériové číslo i póza sedí. Tvor a vejce jako dřív.
        // Balíček karet od Mudrlanta (blok 67, nest-balicky-ui.js): obal balíčku v barvě typu, velký jako karta
        const marketPic = (view, row, cls, cardCls, mark = 'prodej') => (isBox(view) ? BalicekUi.thumbHtml({ img }, cls) : view.pack && BalickyUi ? BalickyUi.thumbHtml(view.pack, cardCls)
            : view.card && KartaUi && row && row.id
                ? cardThumb({ ...view.card, title: view.title }, cardCls, { key: `burza|${String(row.id).toLowerCase()}`, mark, day: row.created_at || row.at })
                : viewThumb(view, cls));
        const viewChip = (view) => (isBox(view) ? `<span data-market-cls="balicek"${view.surprise ? ' data-market-surprise' : ''} class="hn-chip inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">${esc(view.title)}</span>`
            : view.pack && BalickyUi ? BalickyUi.chipHtml() : view.card ? `<span data-market-cls="karta" class="hn-chip inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-black">Karta ${esc(Nest.Cards.tierName(view.tier))}</span>` : clsChip(view.cls));
        // Tvor se jménem od majitele (blok 68: jméno jde s tvorem): „Jiskra · Sýček“; vejce a tvor bez jména jen druh či název vejce.
        // Předem zvolenou barvu dospělého (schéma 70, Nest.presetCol) název neprozradí: je to překvapení až v dospělosti (vidí ji jen správce v okně Mudrlanta)
        const viewName = (view) => (isBox(view) ? 'Balíček od Mudrlanta' : view.card ? `Karta: ${view.title}` : `${view.name ? `${view.name} · ${view.title}` : view.title}`);
        // Profil nabízeného tvora či vejce (jen pro čtení): jen u nabídky s id tvora (povaha a vlastnosti se počítají z id; Historie ho
        // ze serveru nemá, proto profil nemá). Karta, balíček karet a balíček věcí profil nemají (karta se klepnutím zvětší).
        const profileId = (view, row) => (openReadProfile && view && view.c && !view.card && !view.pack && !isBox(view) && row && row.id
            && /^[a-z0-9-]{1,40}$/.test(String(row.creature || '')) && row.creature !== 'sbirka' ? String(row.id) : '');
        // Obrázek a název nabídky jako jedno tlačítko se šipkou (inner = obsah řádku); bez profilu obyčejný řádek
        const profileHead = (pid, inner, gap = 'gap-2.5') => (pid
            ? `<button type="button" data-market-profile="${esc(pid)}" class="flex w-full min-w-0 items-center ${gap} rounded-xl text-left active:scale-[0.99]">${inner}<span class="sr-only">Profil</span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0" aria-hidden="true"></i></button>`
            : `<div class="flex items-center ${gap}">${inner}</div>`);
        // Šance v balíčku (rozbalovací, pamatuje se v okně Burza, ať překreslení nezavře)
        const packOdds = (view) => (view.pack && BalickyUi ? BalickyUi.oddsHtml(Nest, view.pack, Boolean(market && market.odds)) : '');
        // Nabídka Mudrlanta (oddíl 34b): prodává hra, štítek Od Mudrlanta; pevná cena je bez časového omezení (starší platí do ends_at,
        // u dražby je konec v auctionText)
        const systemChip = (row) => (row && row.system === true ? `<span data-market-system class="hn-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-black">${img('icons/logo.webp', 'h-3.5 w-3.5 object-contain')}Od Mudrlanta</span>` : '');
        const sellerText = (row) => `Prodává: ${row.seller}${row.system === true && row.mode !== 'auction' && whenText(row.ends_at) ? `. Platí do ${whenText(row.ends_at)}` : ''}`;
        const rowView = (row) => Nest.marketView(row.payload, row.kind);
        const auctionText = (row) => `${row.bid ? `Nejvyšší příhoz ${row.bid}` : 'Zatím bez příhozu'}, konec ${whenText(row.ends_at)}`;
        // Srovnání se serverem (moje nabídky, koupě a příhozy): úschova, prodané (cena), vrácené, koupené a vyhrané, blokované příhozy
        const marketNews = (r) => [r.sold ? `prodáno ${r.sold}` : '', r.won ? `vyhraná dražba ${r.won}` : '', r.bought ? `koupeno ${r.bought}` : '', r.back ? `vráceno ${r.back}` : ''].filter(Boolean);
        // Překreslení po odpovědi serveru: jen když je Hnízdo pořád na obrazovce (hráč mezitím mohl odejít jinam)
        const repaint = () => { if (typeof document === 'undefined' || document.querySelector('[data-nest-screen]')) render(); };
        // Než se prodej, koupě nebo výměna ohlásí, stav se znovu sloučí s účtem: co hráč už viděl na jiném zařízení, se podruhé neřekne
        // (oddíl 107). at = čas odpovědi serveru, čekáním nezestárne
        // false = mezitím se přihlásil jiný účet (nest-ucty.js held) a výsledek do jeho Hnízda nepatří
        const seenElsewhere = async () => {
            try { if (deps.syncAccount) await deps.syncAccount(); } catch (e) { return !(e && e.account); /* bez účtu se ohlásí hned */ }
            return true;
        };
        const syncMarket = async (mine, wait = true) => {
            if (!mine) return;
            const at = now();
            let r = Nest.reconcileMarket(load(), mine, today(), at);
            if (wait && r.changed && marketNews(r).length) { if (!await seenElsewhere()) return; r = Nest.reconcileMarket(load(), mine, today(), at); }
            if (!r.changed) return;
            save(r.state);
            // Vyhraná dražba balíčku od Mudrlanta (blok 68): obsah už je v Hnízdě, rozbalí se v Burze (koupě na jiném zařízení jen větou)
            for (const x of r.boxes || []) if (x.mode === 'auction' && wrapOn()) boxQueue.push(boxUnwrap(x, 'Vyhraná dražba: balíček je tvůj'));
            // Nejdřív překreslit (může ohlásit kartu v Albu), pak hláška o burze, ať ji nic nepřepíše
            repaint();
            const news = marketNews(r);
            if (news.length) deps.showToast(`Burza: ${news.join(', ')}. Vše je v Hnízdě.`);
        };
        // Po otevření Hnízda nebo Sovího lesa: peníze a tvorové z burzy se připíšou hned (nejvýš jednou za minutu, bez čekání na okno Burzy),
        // dary a výměny s kamarády nejvýš jednou za FRIENDS_SYNC_MS (oddíl 104). Otevřená Burza se o obojí stará sama
        const FRIENDS_SYNC_MS = 600000;
        let marketSyncAt = 0;
        let friendsSyncAt = 0;
        const entryMarketSync = async () => {
            const api = tradeApi();
            if (!api || !api.signed()) return;
            if (api.marketMine && now() - marketSyncAt >= 60000) {
                marketSyncAt = now();
                try { await syncMarket(await api.marketMine()); } catch (e) { /* bez sítě to zkusí příště */ }
            }
            if (now() - friendsSyncAt < FRIENDS_SYNC_MS || burzaOn()) return;
            friendsSyncAt = now();
            const all = await friendsData(api);
            const at = now();
            if (planFriends(load(), all, at).got && !await seenElsewhere()) return;
            const r = applyFriends(all, at);
            if (r.changed) repaint();
            if (r.got) deps.showToast('Výměna s kamarádem je hotová. Vše je v Hnízdě.');
        };
        // Výměny tvorů a karet, dárky a výměna čehokoliv ze serveru naráz (null = nepodařilo se, terr a ierr = proč)
        const friendsData = async (api) => {
            const out = { terr: '', ierr: '' };
            const get = (fn, err, text) => (fn ? fn().catch((e) => { out[err] = out[err] || (e && e.message) || text; return null; }) : null);
            const T_FAIL = 'Výměny se nepodařilo načíst.';
            [out.data, out.cdata, out.idata, out.sdata] = await Promise.all([
                get(api.trades, 'terr', T_FAIL), get(api.cardTrades, 'terr', T_FAIL), get(api.inbox, 'ierr', 'Dárky se nepodařilo načíst.'),
                get(swapOn() && api.swap ? api.swap.inbox : null, 'terr', T_FAIL)
            ]);
            return out;
        };
        // Srovnání se serverem (úschova, tvorové a karty z hotových výměn, návrat nevyřízených nabídek, odeslané dary zmizí, ztracené
        // přijetí daru se doplní). got = kolik věcí přibylo z výměn
        const planFriends = (input, { data, cdata, idata, sdata }, at) => {
            let state = input;
            let changed = false;
            let got = 0;
            const put = (r, n = 0) => { if (r.changed) { state = r.state; changed = true; got += n; } };
            if (data) { const r = Nest.reconcileTrades(state, data, today(), at); put(r, r.got.length); }
            if (cdata) { const r = Nest.reconcileCardTrades(state, cdata, today(), at); put(r, r.got.length); }
            if (idata) put(Nest.reconcileGifts(state, idata, today(), at));
            if (sdata) { const r = Nest.reconcileSwaps(state, sdata, today(), at); put(r, r.got.c.length + r.got.k.length + (r.got.f || Object.keys(r.got.i).length ? 1 : 0)); }
            return { state, changed, got };
        };
        const applyFriends = (all, at = now()) => {
            const r = planFriends(load(), all, at);
            if (r.changed) save(r.state);
            return r;
        };
        // ----- Okno Burza (přání hráče 6. 12. 2026): jedno okno přes celou výšku místo tří ve Víc (Dárky, Výměny, Burza). Záložky
        // Nabídky, Moje, Kamarádi (Výměny | Dárky) a Historie (Burza | Kamarádi), HTML v nest-burza-ui.js. Po otevření se naráz načte
        // burza (moje nabídky se srovnají, pak nabídky všech), výměny tvorů a karet i dárky (se srovnáním se serverem jako dřív v jejich
        // oknech). Kroky (koupě, příhoz, přijetí výměny, výběr k daru či výměně, dar, výměna, vystavení) jsou ve stejném okně, Zpět
        // i křížek vedou o krok zpět. Seznamy mají až 20 záznamů na stránku a posouvají se uvnitř okna, okno samo se vejde bez posouvání.
        let burza = null; // { tab: buy | mine | friends | hist, friends: trades | gifts, hist: market | friends, fpage, pick: { kind: gift | trade | card, page } }
        const burzaOn = () => Boolean(burza) && typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay > .hn-burza-panel'));
        const burzaMain = () => Boolean(burza) && typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay [data-burza-main]'));
        const openBurza = async (tab = 'buy', opts = {}) => {
            const api = tradeApi();
            if (!api) return;
            if (!api.signed()) { notSigned('Burza'); return; }
            // Tip od Mudrlanta o Burze už není potřeba (app.js touchTip)
            if (deps.touch) deps.touch('burza');
            ctx.prof = null;
            giftFlow = null; tradeFlow = null; cardFlow = null; sellFlow = null;
            const b = { tab: BurzaUi.TAB_IDS.includes(tab) ? tab : 'buy', friends: BurzaUi.subOf('friends', opts.friends), hist: BurzaUi.subOf('hist', opts.hist), fpage: 0, pick: null };
            burza = b;
            scrollMem = { key: '', main: null };
            market = { ...savedPick(), q: '', afford: false, seq: 0, page: 0, list: null, mine: null, hist: null, busy: '', error: '', down: false, buy: null, bid: null };
            trades = { data: null, cdata: null, sdata: null, page: 0, busy: '', error: '', pick: null };
            inbox = { data: null, page: 0, busy: '', error: '' };
            drawBurza();
            await Promise.all([loadBurzaMarket(b), loadFriends(b)]);
        };
        // Zpět z kroku do Burzy (bez nového načítání); když okno mezitím zmizelo, otevře se znovu
        const backToBurza = (tab = '') => {
            if (!burza || !market || !trades || !inbox) { openBurza(tab || 'friends'); return; }
            if (tab) { burza.tab = tab; burza.pick = null; }
            drawBurza();
        };
        const loadBurzaMarket = async (b) => {
            const api = tradeApi();
            const box = market;
            let mine = null;
            if (api && api.marketMine) { try { mine = await api.marketMine(); } catch (e) { box.error = (e && e.message) || 'Burzu se nepodařilo načíst.'; } } else box.error = 'Burza zatím na serveru není.';
            if (burza !== b || market !== box) return;
            if (box.error) { box.down = true; if (burzaMain()) drawBurza(); return; }
            marketSyncAt = now();
            await syncMarket(mine);
            if (burza !== b || market !== box) return;
            box.mine = mine;
            showBoxQueue();
            if (b.tab === 'hist' && b.hist === 'market') await loadHistory(box); else await loadMarketList(box);
        };
        // Výměny tvorů, výměny karet a dárky naráz (friendsData) a srovnání se serverem (applyFriends)
        const loadFriends = async (b) => {
            const api = tradeApi();
            const tbox = trades;
            const ibox = inbox;
            if (!api) return;
            friendsSyncAt = now();
            const all = await friendsData(api);
            const { data, cdata, idata, sdata, terr, ierr } = all;
            if (applyFriends(all).changed) repaint();
            if (burza !== b || trades !== tbox || inbox !== ibox) return;
            tbox.data = data || (cdata || sdata ? { in: [], out: [], acc: [], today: 0, open: 0, limit: Nest.TRADE_DAY_MAX } : null);
            tbox.cdata = cdata;
            tbox.sdata = sdata;
            tbox.error = data || cdata || sdata ? '' : (terr || 'Výměny se nepodařilo načíst.');
            ibox.data = idata;
            ibox.error = idata ? '' : (ierr || 'Dárky se nepodařilo načíst.');
            if (burzaMain()) drawBurza();
        };
        // Co čeká: přehozené dražby (Moje), nabídky výměn pro mě, dárky na cestě ke mně a nepřijaté k vrácení (Kamarádi). Zbytek dárku,
        // na který zatím není místo, se nepočítá: nic s ním teď udělat nejde
        const burzaCounts = () => ({
            mine: market && market.mine ? (market.mine.bids || []).filter(row => !row.leading).length : 0,
            trades: trades ? allTradeItems(trades).filter(item => item.kind === 'in').length : 0,
            gifts: inbox ? inboxItems(inbox.data).filter(({ row }) => !(row.rest === true && row.stuck === true)).length : 0
        });
        const drawBurza = () => {
            const b = burza;
            if (!b || !market || !trades || !inbox) return;
            // Kroky uvnitř okna mají přednost před záložkami (Obsah balíčku i před Koupit? a Přihodit, ze kterých se otevřel)
            if (market.peek) { drawMarketPeek(); return; }
            if (market.buy) { drawMarketBuy(); return; }
            if (market.bid) { drawMarketBid(); return; }
            if (trades.pick) { if (trades.pick.type === 'card') drawCardPick(); else drawTradePick(); return; }
            if (b.pick) { drawBurzaPick(); return; }
            const counts = burzaCounts();
            const part = b.tab === 'friends' ? (b.friends === 'gifts' ? giftsPart() : tradesPart())
                : b.tab === 'hist' && b.hist === 'friends' ? friendHistPart() : marketPart(b.tab);
            const row = b.tab === 'friends' ? BurzaUi.subHtml('friends', b.friends, counts) : b.tab === 'hist' ? BurzaUi.subHtml('hist', b.hist) : (part.row || '');
            // Klíč posunu: záložka, přepínač, filtr a stránka (jiný klíč = seznam nahoře)
            const page = b.tab === 'friends' ? (b.friends === 'gifts' ? inbox.page : trades.page) : b.tab === 'hist' && b.hist === 'friends' ? b.fpage : market.page;
            const key = `main|${b.tab}|${b.tab === 'friends' ? b.friends : b.tab === 'hist' ? b.hist : ''}|${b.tab === 'buy' ? filterSig(market) : ''}|${page}`;
            const html = BurzaUi.frameHtml({ tab: b.tab, row, body: part.body, foot: part.foot || '', actions: part.actions || '', counts: { mine: counts.mine, friends: counts.trades + counts.gifts } });
            if (b.tab === 'buy' && patchBuy(html, key)) return;
            wireFilter(burzaDialog('Burza', html, onBurza, key));
        };
        // ----- Hledání a Jen co si můžu dovolit v Nabídkách (nest-burza-filtr-ui.js, filtruje server: nest_market_find, blok 66). Pole se při psaní
        // nepřekresluje (na telefonu by zmizela klávesnice): když už okno ukazuje Nabídky, vymění se jen ostatní části okna (patchBuy).
        // Hledá se 300 ms po posledním písmenu (Enter hned), změna filtru vrací na první stránku.
        const filterSig = (box) => (BurzaFiltr ? `${box.kind || ''}|${box.rarity || ''}|${BurzaFiltr.words(box.q).join(' ')}|${box.afford ? 1 : 0}` : '');
        let filterTimer = null;
        const refilter = () => {
            clearTimeout(filterTimer);
            const box = market;
            if (!box || !burza || burza.tab !== 'buy' || filterSig(box) === box.sig) return;
            box.page = 0; box.error = '';
            loadMarketList(box);
        };
        // Druh a vzácnost (přání hráče 14. 12. 2026): Burza si je pamatuje v tomhle zařízení (localStorage), takže kdo sbírá karty,
        // najde je hned i po dalším otevření; hledání a Jen co si můžu dovolit začínají s každým otevřením znovu
        const PICK_KEY = 'mudrlant.nestBurzaDruh';
        const savedPick = () => {
            let raw = null;
            try { raw = JSON.parse(localStorage.getItem(PICK_KEY) || 'null'); } catch (e) { raw = null; }
            return BurzaFiltr ? BurzaFiltr.cleanPick(Nest, raw) : { kind: '', rarity: '' };
        };
        const pickMarket = (box, pick, force = false) => {
            const p = BurzaFiltr ? BurzaFiltr.cleanPick(Nest, pick) : { kind: '', rarity: '' };
            if (!force && p.kind === box.kind && p.rarity === box.rarity) return;
            box.kind = p.kind; box.rarity = p.rarity;
            try { if (p.kind || p.rarity) localStorage.setItem(PICK_KEY, JSON.stringify(p)); else localStorage.removeItem(PICK_KEY); } catch (e) { /* bez úložiště */ }
            box.page = 0; box.error = '';
            loadMarketList(box);
        };
        const wireFilter = (overlay) => {
            const row = overlay && overlay.querySelector ? overlay.querySelector('[data-burza-main] [data-market-search]') : null;
            if (!row || !BurzaFiltr) return;
            const q = row.querySelector('[data-market-q]');
            const af = row.querySelector('[data-market-afford]');
            const rar = row.querySelector('[data-market-rarity]');
            q.addEventListener('input', () => { if (market) market.q = BurzaFiltr.cleanQ(q.value); clearTimeout(filterTimer); filterTimer = setTimeout(refilter, 300); });
            q.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); refilter(); } });
            af.addEventListener('change', () => { if (market) market.afford = af.checked; refilter(); });
            if (rar) rar.addEventListener('change', () => { if (market) pickMarket(market, { kind: market.kind, rarity: rar.value }); });
        };
        // Okno už ukazuje Nabídky: vymění se všechno kromě řádku s hledáním (zůstane zaměřené i s rozepsaným textem); jiný druh či
        // vzácnost (data-market-row) překreslí celé okno, protože se mění nápověda v poli a výběr vzácnosti
        const patchBuy = (html, key) => {
            if (typeof document === 'undefined' || !BurzaFiltr) return false;
            const overlay = document.getElementById('dialog-overlay');
            const old = overlay ? overlay.querySelector(':scope > .hn-burza-panel [data-burza-main][data-burza="buy"]') : null;
            const keep = old ? old.querySelector(':scope > [data-market-search]') : null;
            if (!keep) return false;
            const tpl = document.createElement('template');
            tpl.innerHTML = html;
            const fresh = tpl.content.querySelector('[data-burza-main]');
            const kids = fresh ? [...fresh.children] : [];
            const at = kids.findIndex(el => el.matches('[data-market-search]'));
            if (at < 0 || kids[at].dataset.marketRow !== keep.dataset.marketRow) return false;
            const oldList = old.querySelector('[data-burza-scroll]');
            const top = oldList ? oldList.scrollTop : 0;
            for (const el of [...old.children]) if (el !== keep) el.remove();
            for (const el of kids.slice(0, at)) old.insertBefore(el, keep);
            for (const el of kids.slice(at + 1)) old.appendChild(el);
            const af = keep.querySelector('[data-market-afford]');
            if (af) af.checked = Boolean(market && market.afford);
            if (deps.renderIcons) deps.renderIcons(old);
            if (KartaUi) KartaUi.paint(overlay);
            const list = old.querySelector('[data-burza-scroll]');
            if (list) list.scrollTop = key === scrollMem.key ? top : 0;
            scrollMem.key = key;
            return true;
        };
        // Historie › Kamarádi: dárky a výměny za posledních 60 dní ze stažených dat (nest-burza-ui.js friendHistory)
        const friendHistPart = () => {
            const b = burza;
            const waiting = (!trades.data && !trades.error) || (!inbox.data && !inbox.error);
            const rows = BurzaUi.friendHistory(inbox.data, trades.data, trades.cdata, trades.sdata);
            const pages = Math.max(1, Math.ceil(rows.length / LIST_PAGE));
            b.fpage = Math.min(b.fpage, pages - 1);
            const line = (entry) => {
                if (entry.type === 'vymena') {
                    const v = Nest.sideView(load(), entry.side, entry.own, entry.made);
                    const first = v.c[0] && v.c[0].c ? thumb(v.c[0].c, 'h-10 w-10 shrink-0') : v.k[0] && v.k[0].card ? cardThumb(v.k[0].card, 'h-10 w-7', { open: false }) : v.i[0] ? img(Nest.itemArt(v.i[0].id), 'h-10 w-10 shrink-0 object-contain') : feather('h-10 w-10');
                    return BurzaUi.friendRowHtml(entry, first, Nest.sideText(v) || 'nic');
                }
                const card = entry.type === 'karta';
                const view = card ? Nest.cardTradeView(entry.payload) : Nest.giftRowView({ ...(entry.gift || {}), payload: entry.payload });
                const rid = String(entry.id.split('|')[1] || '').toLowerCase();
                const pic = !view ? '' : card ? cardThumb(view, 'h-10 w-7', { ...(entry.role === 'swap' ? { key: `vymk|${rid}#0` } : {}), day: entry.made }) : view.pack && BalickyUi ? BalickyUi.thumbHtml(view.pack, 'h-10 w-7') : view.kind === 'balicek' ? BalicekUi.thumbHtml({ img }, 'h-10 w-10 shrink-0') : view.card ? cardThumb({ ...view.card, t: view.tier, title: view.title }, 'h-10 w-7', { key: `burza|${rid}`, day: entry.made }) : thumb(view.c, 'h-10 w-10 shrink-0');
                return BurzaUi.friendRowHtml(entry, pic, !view ? '' : card ? `${view.title}: ${styleNameOf(view.s)}` : view.card ? `${view.title}: ${styleNameOf(view.card.s)}` : view.title);
            };
            const body = waiting && !rows.length ? loading('Načítám historii')
                : trades.error && inbox.error && !rows.length ? giftNote(inbox.error, 'data-friend-error')
                    : !rows.length ? BurzaUi.emptyHtml('hist', 'S kamarády zatím nic neproběhlo. Dárky a výměny se objeví tady.', 'data-friend-empty')
                        : `<div data-friend-list class="flex flex-col gap-1">${rows.slice(b.fpage * LIST_PAGE, (b.fpage + 1) * LIST_PAGE).map(line).join('')}</div>${pager(b.fpage, pages, 'data-friend-page')}`;
            return { body: `<div data-friend-hist-list class="flex flex-col gap-1.5">${body}</div>`, foot: `<p data-friend-foot class="hn-ink-2 shrink-0 px-1 text-[11.5px] font-semibold leading-snug">Dárky a výměny s přáteli za posledních 60 dní.</p>` };
        };
        // Výběr tvora či karty, se kterým začne dar nebo výměna (Kamarádi › Darovat kamarádovi, Nabídnout tvora, Nabídnout kartu)
        const drawBurzaPick = () => {
            const p = burza.pick;
            const state = load();
            const card = p.kind === 'card';
            const list = card ? Nest.cardTradeable(state, today(), 'trade') : Nest.tradeable(state, today()).map(id => ({ id, c: state.c[id] }));
            const pages = Math.max(1, Math.ceil(list.length / LIST_PAGE));
            p.page = Math.min(p.page, pages - 1);
            const part = list.slice(p.page * LIST_PAGE, (p.page + 1) * LIST_PAGE);
            const title = card ? 'Kterou kartu nabídneš?' : p.kind === 'gift' ? 'Co daruješ?' : 'Co nabídneš?';
            const text = card ? 'Kartu ze sbírky nebo kartu tvora. Tvor si vždycky nechá aspoň jednu.' : `Vejce ze skladu nebo dospělého tvora, který už bydlí v krajině. Pak vybereš, kdo ${p.kind === 'gift' ? 'dárek dostane' : 'dostane nabídku'}.`;
            const empty = card ? 'Teď nemáš kartu, kterou jde vyměnit. Tvor si musí nechat aspoň jednu kartu.' : `Teď nemáš nic, co jde ${p.kind === 'gift' ? 'darovat' : 'vyměnit'}: žádné vejce ve skladu ani dospělého tvora v krajině.`;
            burzaDialog(title, `<div data-burza-pick="${p.kind}" class="flex flex-col gap-2">
                <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(text)}</p>
                ${list.length ? `${scrollList(true, card ? cardGrid(part, 'data-burza-take') : pickGrid(part, 'data-burza-take'))}${pager(p.page, pages, 'data-burza-page')}` : giftNote(empty, 'data-burza-empty')}
                <button type="button" data-burza-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
            </div>`, onBurza, `pick|${p.kind}|${p.page}`);
        };
        const onBurzaPick = (event) => {
            const b = burza;
            const p = b.pick;
            const target = event.target;
            if (target.closest('[data-burza-back]')) { b.pick = null; drawBurza(); return; }
            const page = target.closest('[data-burza-page]');
            if (page && !page.disabled) { p.page = Math.max(0, Number(page.dataset.burzaPage) || 0); drawBurza(); return; }
            const take = target.closest('[data-burza-take]');
            if (!take) return;
            const id = take.dataset.burzaTake;
            if (p.kind === 'card') { openCardTrade({ ref: id, back: 'burza' }); return; }
            const can = p.kind === 'gift' ? Nest.canGift(load(), id, today()) : Nest.canTrade(load(), id, today());
            if (!can.ok) { deps.showToast(can.reason); return; }
            if (p.kind === 'gift') openGift(id, { burza: true }); else openTrade(id, { burza: true });
        };
        // Přepnutí záložky: Nabídky a Historie › Burza se načtou znovu (čerstvé), ostatní se jen překreslí
        const burzaTab = (id) => {
            const b = burza;
            if (!BurzaUi.TAB_IDS.includes(id) || id === b.tab) return;
            b.tab = id;
            market.page = 0;
            if (id === 'buy' && !market.down) { market.error = ''; loadMarketList(market); return; }
            if (id === 'hist' && b.hist === 'market') { loadHistory(market); return; }
            drawBurza();
        };
        const burzaSub = (id) => {
            const b = burza;
            if (b.tab === 'friends') { const sub = BurzaUi.subOf('friends', id); if (sub !== b.friends) { b.friends = sub; drawBurza(); } return; }
            if (b.tab !== 'hist') return;
            const sub = BurzaUi.subOf('hist', id);
            if (sub === b.hist) return;
            b.hist = sub; b.fpage = 0; market.page = 0;
            if (sub === 'market') loadHistory(market); else drawBurza();
        };
        const onBurza = (event) => {
            const b = burza;
            if (!b || !market || !trades || !inbox) return;
            const target = event.target;
            if (market.peek) { if (target.closest('[data-box-peek-back]')) { market.peek = null; drawBurza(); } return; }
            if (market.buy || market.bid) { onMarket(event); return; }
            if (trades.pick) { onTrades(event); return; }
            if (b.pick) { onBurzaPick(event); return; }
            const tab = target.closest('[data-burza-tab]');
            if (tab) { burzaTab(tab.dataset.burzaTab); return; }
            const sub = target.closest('[data-burza-sub]');
            if (sub) { burzaSub(sub.dataset.burzaSub); return; }
            if (target.closest('[data-swap-start]') && smena()) { smena().start(); return; }
            const start = target.closest('[data-burza-start]');
            if (start && !start.disabled) { b.pick = { kind: start.dataset.burzaStart, page: 0 }; drawBurza(); return; }
            if (b.tab === 'friends') { if (b.friends === 'gifts') onInbox(event); else onTrades(event); return; }
            if (b.tab === 'hist' && b.hist === 'friends') {
                const page = target.closest('[data-friend-page]');
                if (page && !page.disabled) { b.fpage = Math.max(0, Number(page.dataset.friendPage) || 0); drawBurza(); }
                return;
            }
            onMarket(event);
        };
        const loadMarketList = async (box) => {
            const api = tradeApi();
            if (!api) return;
            box.list = null;
            // Pořadí odpovědí: platí jen ta poslední (při psaní do hledání jich může běžet víc)
            const seq = (box.seq || 0) + 1;
            box.seq = seq;
            box.sig = filterSig(box);
            if (burzaMain()) drawBurza();
            let list = null;
            let error = '';
            const find = BurzaFiltr ? BurzaFiltr.queryOf(Nest, load(), box) : null;
            try { list = await api.marketList({ cls: BurzaFiltr ? BurzaFiltr.clsOf(Nest, box) : '', page: box.page, find }); } catch (e) { error = (e && e.message) || 'Nabídky se nepodařilo načíst.'; }
            if (market !== box || box.seq !== seq) return;
            if (error) box.error = error;
            box.list = list || { rows: [], total: 0, size: LIST_PAGE };
            if (burzaMain()) drawBurza();
        };
        const loadHistory = async (box) => {
            const api = tradeApi();
            if (!api) return;
            box.hist = null;
            if (burzaMain()) drawBurza();
            let hist = null;
            if (api.marketHistory) { try { hist = await api.marketHistory(box.page); } catch (e) { hist = null; } }
            if (market !== box) return;
            // Bez serveru: co je o burze v Hnízdě
            if (!hist) { const rows = Nest.marketHistoryLocal(load()); hist = { rows: rows.slice(box.page * LIST_PAGE, (box.page + 1) * LIST_PAGE).map(r => ({ ...r, at: r.d, payload: null })), total: rows.length, size: LIST_PAGE, local: true }; }
            box.hist = hist;
            if (burzaMain()) drawBurza();
        };
        // Starší databáze (bez nest_market_find, list.local): hledání a Jen co si můžu dovolit filtrují jen stránku, kterou server poslal
        const marketRows = (box) => (box.list ? (box.list.local && BurzaFiltr ? BurzaFiltr.filterRows(Nest, load(), box.list.rows, box) : box.list.rows) : []).map(row => ({ row, view: rowView(row) })).filter(item => item.view && Nest.cleanPrice(item.row.price));
        // Moje: moje živé nabídky (tvor z vlastní vzpomínky i se jménem, jinak z kopie na serveru) a dražby, do kterých jsem přihodil
        const myRows = (box) => {
            const state = load();
            const own = (box.mine ? box.mine.mine : []).filter(row => row.status === 'open').map(row => {
                if (row.kind === 'karta') return { row, view: rowView(row) };
                const c = state.c[row.creature] || ((rowView(row) || {}).c);
                return { row, view: c ? { c, title: giftWhat(c), cls: Nest.marketClass(c) } : null };
            });
            const bids = (box.mine && box.mine.bids ? box.mine.bids : []).map(row => ({ row, view: rowView(row), bid: true }));
            return [...own, ...bids].filter(item => item.view);
        };
        // Nabídky, Moje a Historie › Burza: { row (filtr), body, foot, actions }
        const marketPart = (which) => {
            const box = market;
            const state = load();
            const foot = (text) => `<p data-market-foot class="hn-ink-2 shrink-0 px-1 text-[11.5px] font-semibold leading-snug">${esc(text)}</p>`;
            const head = (view, sub, mode, row = null, own = row) => profileHead(profileId(view, own), `<span class="relative flex shrink-0">${marketPic(view, own, 'h-12 w-12 shrink-0', 'h-14 w-10')}${BurzaUi.modeIconHtml(mode)}</span><span class="min-w-0 flex-1"><span class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5"><span class="hn-ink wrap-anywhere text-[14px] font-black leading-tight">${esc(viewName(view))}</span>${viewChip(view)}${systemChip(row)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(sub)}</span></span>`);
            if (which === 'buy') {
                const items = marketRows(box);
                // Velikost stránky určuje server (size: od schématu 65 po 20, starší databáze po 2)
                const pages = Math.max(1, Math.ceil(((box.list && box.list.total) || 0) / ((box.list && box.list.size) || LIST_PAGE)));
                const card = ({ row, view }) => `<div data-market-item="${esc(row.id)}" data-market-mode="${row.mode}" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    ${head(view, `${row.mode === 'auction' ? `Prodává: ${row.seller}. ${auctionText(row)}` : sellerText(row)}${isBox(view) ? `. ${boxLine(view)}` : ''}`, row.mode, row)}
                    ${boxStrip(view, row)}
                    <div class="hn-burza-price flex items-center gap-2 rounded-xl py-1 pl-2 pr-1"><span class="hn-ink-2 shrink-0 text-[10.5px] font-black leading-tight">${row.mode === 'auction' ? 'Příhoz od' : 'Cena'}</span><div class="min-w-0 flex-1">${priceChips(row.mode === 'auction' ? { ...(Nest.cleanPrice(row.price) || {}), f: Nest.minBid(row) } : Nest.cleanPrice(row.price))}</div>${row.mode === 'auction'
                        ? `<button type="button" data-market-bid="${esc(row.id)}" ${box.busy || row.leading ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem] shrink-0"><i data-lucide="${row.leading ? 'crown' : 'hammer'}" class="h-4 w-4"></i>${row.leading ? 'Vedeš' : 'Přihodit'}</button>`
                        : `<button type="button" data-market-take="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem] shrink-0"><i data-lucide="check" class="h-4 w-4"></i>Koupit</button>`}</div>
                </div>`;
                // Prázdná řada říká, co je vybrané, a s jakýmkoli filtrem nabídne Ukázat všechny nabídky
                const filtered = Boolean(BurzaFiltr && BurzaFiltr.active(box));
                const narrowed = Boolean(BurzaFiltr && BurzaFiltr.any(box));
                const reset = narrowed ? `<button type="button" data-market-reset class="${BTN_SOFT} !min-h-[2.5rem] shrink-0"><i data-lucide="x" class="h-4 w-4"></i>Ukázat všechny nabídky</button>` : '';
                const body = box.error ? giftNote(box.error, 'data-market-error') : box.list === null ? loading('Načítám nabídky')
                    : !items.length ? BurzaUi.emptyHtml('buy', BurzaFiltr ? BurzaFiltr.emptyText(Nest, box) : 'Na Burze teď nikdo nic neprodává. Zkus to později.', `data-market-empty${filtered ? ' data-market-nofind' : ''}`) + reset + (pages > 1 ? pager(box.page, pages, 'data-market-page') : '')
                        : `<div data-market-list class="flex flex-col gap-1.5">${items.map(card).join('')}</div>${pager(box.page, pages, 'data-market-page')}`;
                const held = Nest.heldFeathers(state);
                const note = [held ? `V příhozech máš ${feathersText(held)}.` : '', narrowed && box.list && box.list.local ? 'Filtr platí jen pro tuto stránku.' : ''].filter(Boolean).join(' ');
                return { row: BurzaFiltr ? `${BurzaFiltr.kindsHtml(box)}${BurzaFiltr.rowHtml(box, Nest)}` : '', body: `<div data-market="buy" class="flex flex-col gap-1.5">${body}</div>`, foot: note ? foot(note) : '' };
            }
            if (which === 'mine') {
                const items = myRows(box);
                const pages = Math.max(1, Math.ceil(items.length / LIST_PAGE));
                box.page = Math.min(box.page, pages - 1);
                const card = ({ row, view, bid }) => {
                    const busy = box.busy === row.id;
                    if (bid) {
                        return `<div data-market-item="${esc(row.id)}" data-market-bidrow="${row.leading ? 'lead' : 'out'}" class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                            ${head(view, `${row.leading ? 'Vedeš' : 'Někdo tě přehodil'}. ${auctionText(row)}`, 'auction', row)}
                            ${boxStrip(view, row)}
                            ${row.leading ? '' : `<button type="button" data-market-bid="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN} !min-h-[2.5rem]"><i data-lucide="hammer" class="h-4 w-4"></i>Přihodit</button>`}
                        </div>`;
                    }
                    const locked = row.mode === 'auction' && row.bids > 0;
                    const sub = row.mode === 'auction' ? `Dražba. ${auctionText(row)}` : `Na Burze do ${shortDate(Nest.addDays(String(row.created_at).slice(0, 10), Nest.MARKET_EXPIRE_DAYS))}`;
                    return `<div data-market-item="${esc(row.id)}" data-market-mine class="hn-panel flex flex-col gap-1.5 rounded-2xl p-2">
                    ${head(view, sub, row.mode, null, row)}
                    ${locked ? `<p data-market-locked class="hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug">Dražba s příhozem doběhne do konce.</p>`
                        : `<button type="button" data-market-cancel="${esc(row.id)}" ${box.busy ? 'disabled' : ''} class="${BTN_SOFT} !min-h-[2.5rem]"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Stáhnout z Burzy</button>`}
                </div>`;
                };
                const body = box.error ? giftNote(box.error, 'data-market-error') : box.mine === null ? loading('Načítám tvoje nabídky')
                    : !items.length ? BurzaUi.emptyHtml('mine', 'Na Burze teď nic nemáš. Vystavit jde vejce, tvora i kartu.', 'data-market-empty')
                        : `<div data-market-list class="flex flex-col gap-1.5">${items.slice(box.page * LIST_PAGE, (box.page + 1) * LIST_PAGE).map(card).join('')}</div>${pager(box.page, pages, 'data-market-page')}`;
                const m = box.mine;
                return {
                    body: `<div data-market="mine" class="flex flex-col gap-1.5">${body}</div>`,
                    foot: m ? foot(`Dnes vystaveno ${Math.min(m.today, Nest.MARKET_DAY_MAX)} z ${Nest.MARKET_DAY_MAX}, najednou nejvýš ${Nest.MARKET_OPEN_MAX}.`) : '',
                    actions: `<button type="button" data-market-new ${box.mine === null || box.error ? 'disabled' : ''} class="${BTN} shrink-0">${img(BurzaUi.IMG.fixed, 'h-6 w-6 shrink-0 object-contain')}Vystavit vejce, tvora nebo kartu</button>`
                };
            }
            const h = box.hist;
            const pages = h ? Math.max(1, Math.ceil(h.total / (h.size || LIST_PAGE))) : 1;
            const line = (r) => {
                const view = r.payload ? rowView(r) : null;
                const price = r.role === 'lost' ? { f: r.my_bid } : (Nest.cleanPrice(r.price) || {});
                const who = r.who ? (r.role === 'sold' ? `, kupující: ${r.who}` : ['bought', 'won'].includes(r.role) ? `, prodávající: ${r.who}` : '') : '';
                return `<div data-market-hist="${r.role}" class="hn-panel flex items-center gap-2.5 rounded-2xl p-2">${view ? BurzaUi.stampHtml(marketPic(view, r, 'h-10 w-10 shrink-0', 'h-10 w-7', ''), ['sold', 'bought', 'won'].includes(r.role)) : ''}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(ROLE_LABEL[r.role])}${view ? `: ${esc(viewName(view))}` : ''}</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(r.at ? (String(r.at).length > 10 ? whenText(r.at) : shortDate(r.at)) : '')}${esc(who)}</span>${view && isBox(view) && view.box ? `<span class="mt-1 block">${boxStrip(view, r, '')}</span>` : ''}</span>${price.f || price.i ? `<span class="shrink-0">${priceChips(price, 'data-market-hist-price')}</span>` : ''}</div>`;
            };
            const body = !h ? loading('Načítám historii') : !h.rows.length ? BurzaUi.emptyHtml('hist', 'Na Burze zatím nic neproběhlo.', 'data-market-empty')
                : `<div data-market-list class="flex flex-col gap-1">${h.rows.map(line).join('')}</div>${pager(box.page, pages, 'data-market-page')}`;
            return { body: `<div data-market="hist" class="flex flex-col gap-1.5">${body}</div>`, foot: h && h.local ? foot('Bez spojení se serverem: jen to, co je v Hnízdě.') : '' };
        };
        // Balíček věcí: u překvapení větu o obsahu už říká řádek pod názvem
        const arriveText = (view) => (isBox(view) ? 'Balíček rozbalíš, jakmile bude tvůj, a všechno přijde do Hnízda.'
            : view.pack && BalickyUi ? BalickyUi.arriveText(Nest, view.pack) : view.card ? 'Karta přijde do Sbírky karet.' : view.kind === 'egg' ? 'Vejce přijde do skladu.' : view.kind === 'mlady' ? 'Mladý tvor přijde do volného hnízda a péče pokračuje.' : 'Tvor se nastěhuje do krajiny.');
        // Koupě: potvrzení s cenou a tím, co hráči zůstane (nebo proč to nejde)
        const drawMarketBuy = () => {
            const box = market;
            const b = box.buy;
            const view = rowView(b.row);
            const price = Nest.cleanPrice(b.row.price);
            const state = load();
            const can = Nest.canBuy(state, b.row, today());
            const bal = Nest.balance(state);
            const missing = [can.missing.f ? feathersText(can.missing.f) : '', ...Object.entries(can.missing.i).map(([id, n]) => `${goodName(id)} ${n}×`)].filter(Boolean).join(', ');
            const note = can.ok ? '' : missing ? `Na tohle zatím nemáš. Chybí: ${missing}.` : can.reason;
            const left = can.ok ? `Zbude ti ${feathersText(bal.feathers - (price.f || 0))}.` : '';
            burzaDialog('Koupit?', `<div data-market data-market-buy="${esc(b.row.id)}" class="flex flex-col gap-2">
                ${profileHead(profileId(view, b.row), `${marketPic(view, b.row, 'h-16 w-16 shrink-0', 'h-[7.5rem] w-[5.35rem]')}<span class="min-w-0 flex-1"><span class="flex flex-wrap items-center gap-x-1.5"><b class="hn-ink wrap-anywhere text-[15px] font-black leading-tight">${esc(viewName(view))}</b>${viewChip(view)}${systemChip(b.row)}</span><span class="hn-ink-2 block text-[12px] font-semibold leading-snug">${esc(`${sellerText(b.row)}${isBox(view) ? `. ${boxLine(view)}` : ''}`)}</span>${view.card && KartaUi ? '<span data-market-zoomhint class="hn-ink-2 mt-0.5 block text-[11.5px] font-semibold leading-snug">Klepnutím kartu zvětšíš a otočíš.</span>' : ''}</span>`, 'gap-3')}
                ${boxTiles(view, b.row)}
                <div class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-2"><p class="hn-ink-2 text-[11.5px] font-black">Zaplatíš</p>${priceChips(price)}${left ? `<p data-market-left class="hn-ink-2 text-[11.5px] font-semibold leading-snug">${esc(left)}</p>` : ''}</div>
                <p class="hn-ink-2 text-[12px] font-semibold leading-snug">${esc(arriveText(view))}${view.card || view.pack || isBox(view) ? '' : ` Dál prodat, darovat nebo vyměnit půjde po ${Nest.GIFT_REGIFT_DAYS} dnech.`}</p>
                ${packOdds(view)}
                ${note ? giftNote(note, 'data-market-short role="alert"') : ''}
                ${b.error ? giftNote(b.error, 'data-market-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-market-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-market-yes ${can.ok && !b.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${b.busy ? 'loader' : 'check'}" class="h-4 w-4${b.busy ? ' motion-safe:animate-spin' : ''}"></i>${b.busy ? 'Kupuji' : 'Koupit'}</button></div>
            </div>`, onMarket);
        };
        const gotText = (got) => {
            if (got.box) return 'Balíček je rozbalený a všechno je v Hnízdě';
            if (got.pack) return 'Balíček karet čeká v Hnízdě';
            if (got.card) return 'Karta je ve Sbírce karet';
            const c = got.state.c[got.id];
            return !c ? 'Je to v Hnízdě' : !c.hatched ? `Nové vejce je ${eggWhere(c, 've skladu')}` : c.w === 'forest' ? `Nový tvor je ${Nest.krajWord(c.sp, 'kde')}` : c.w === 'wait' ? 'Mladý tvor čeká u babičky na volné hnízdo' : 'Mladý tvor je v hnízdě';
        };
        // Nabídku mezitím Mudrlant upravil (blok 68, server odmítl verzi): krátká věta a Burza se načte znovu (nová cena a obsah)
        const STALE = /mezitím změnila/;
        const staleOffer = (box) => {
            deps.showToast('Nabídka se mezitím změnila.');
            box.buy = null; box.bid = null;
            if (market !== box || !burzaOn() || !burza) return;
            drawBurza();
            loadBurzaMarket(burza);
        };
        const buyMarket = async () => {
            const box = market;
            const api = tradeApi();
            const b = box && box.buy;
            if (!b || b.busy || !api) return;
            if (!Nest.canBuy(load(), b.row, today()).ok) { drawMarketBuy(); return; }
            b.busy = true; b.error = '';
            drawMarketBuy();
            try {
                const res = await api.marketBuy(b.row.id, b.row.rev);
                // Server koupi zapsal: teprve teď se zaplatí (pod id nabídky) a tvor či karta přijde
                const got = Nest.marketBuy(load(), { ...b.row, ...res, price: (res && res.price) || b.row.price, payload: (res && res.payload) || b.row.payload, seller: (res && res.seller) || b.row.seller }, today(), now());
                if (!got.ok) throw new Error(got.reason);
                save(got.state);
                // Balíček od Mudrlanta (blok 68) se hned rozbalí přes celou obrazovku (oddíl 34c), ostatní ohlásí věta
                const boxed = b.row.kind === 'balicek' && got.box && got.fresh && wrapOn();
                if (!boxed) deps.showToast(`Koupeno! ${gotText(got)}`);
                render();
                if (box.mine) box.mine.buys += 1;
                box.buy = null;
                const shown = market === box && burzaOn();
                if (shown) drawBurza();
                if (boxed) showUnwrap(boxUnwrap(got, 'Balíček z Burzy je tvůj'));
                if (shown) await loadMarketList(box);
                return;
            } catch (e) {
                b.busy = false;
                b.error = (e && e.message) || 'Koupit se nepodařilo. Zkus to znovu.';
                if (STALE.test(b.error)) { staleOffer(box); return; }
            }
            if (market === box && burzaOn()) drawBurza();
        };
        // Příhoz: nejmenší možný, nebo víc (+10, +100, +1000, zapsané číslo); peříčka se zablokují, dokud hráč vede
        const amountOf = (sel, fallback) => {
            const input = typeof document !== 'undefined' && document.querySelector(`#dialog-overlay ${sel}`);
            const n = input ? Math.floor(Number(input.value)) : NaN;
            return Number.isFinite(n) && n >= 0 ? Math.min(n, Nest.MARKET_F_MAX) : fallback;
        };
        // Výběr předmětu do ceny (select a počet): zapamatuje se před každým překreslením, aby po klepnutí zůstal
        const PICK_SEL = 'hn-soft hn-ink hn-mudr-sel min-h-[2.25rem] w-full min-w-0 rounded-xl px-1.5 text-[12.5px] font-bold';
        const PICK_INPUT = 'hn-soft hn-ink min-h-[2.25rem] min-w-0 rounded-xl px-2 text-[12.5px] font-bold';
        const pickRead = (f, itemSel, nSel) => {
            if (typeof document === 'undefined') return;
            const item = document.querySelector(`#dialog-overlay ${itemSel}`);
            const n = document.querySelector(`#dialog-overlay ${nSel}`);
            if (item && Nest.ITEMS[item.value]) f.item = item.value;
            if (n) f.n = Math.max(1, Math.min(Nest.MARKET_N_MAX, Math.floor(Number(n.value)) || 1));
        };
        // Okno Obsah balíčku (nest-balicek-obsah-ui.js): souhrn, úplný seznam po skupinách (posouvá se uvnitř okna) a Zpět
        const peekRow = (box, rid) => {
            const id = String(rid || '').toLowerCase();
            const rows = [box.buy && box.buy.row, box.bid && box.bid.row, ...(box.list ? marketRows(box).map(it => it.row) : []), ...myRows(box).map(it => it.row), ...((box.hist && box.hist.rows) || [])];
            return rows.find(r => r && r.id && String(r.id).toLowerCase() === id) || null;
        };
        const drawMarketPeek = () => {
            const p = market.peek;
            const view = rowView(p.row);
            if (!ObsahUi || !isBox(view) || !view.box) { market.peek = null; drawBurza(); return; }
            const h = obsahH(p.hist ? '' : 'prodej', p.row.created_at);
            const mid = String(p.row.id).toLowerCase();
            burzaDialog('Obsah balíčku', `<div data-box-peekbox="${esc(p.row.id)}" class="flex flex-col gap-2">
                ${ObsahUi.headHtml(h, view.box)}
                <div data-burza-scroll data-box-list class="hn-burza-scroll flex min-h-0 flex-1 flex-col gap-2">${lazy(ObsahUi.listHtml(h, view.box, mid))}</div>
                <button type="button" data-box-peek-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
            </div>`, onBurza, `peek|${mid}`);
        };
        const drawMarketBid = () => {
            const box = market;
            const b = box.bid;
            const view = rowView(b.row);
            const state = load();
            const can = Nest.canBid(state, b.row, b.amount, now());
            const bal = Nest.balance(state);
            burzaDialog('Přihodit', `<div data-market data-market-bidbox="${esc(b.row.id)}" class="flex flex-col gap-2">
                ${profileHead(profileId(view, b.row), `${marketPic(view, b.row, 'h-14 w-14 shrink-0', 'h-[4.5rem] w-[3.2rem]')}<span class="min-w-0 flex-1"><span class="flex flex-wrap items-center gap-x-1.5"><b class="hn-ink wrap-anywhere text-[15px] font-black leading-tight">${esc(viewName(view))}</b>${viewChip(view)}${systemChip(b.row)}</span><span class="hn-ink-2 block text-[12px] font-semibold leading-snug">${esc(auctionText(b.row))}</span></span>`, 'gap-3')}
                ${boxTiles(view, b.row)}
                <div class="hn-panel flex flex-col gap-1.5 rounded-2xl px-2 py-2">
                    <label class="hn-ink flex items-center justify-center gap-1.5 text-[15px] font-black">${feather('h-6 w-6')}<input type="number" inputmode="numeric" min="${can.min}" max="${Nest.MARKET_F_MAX}" step="1" data-mkt-amount data-market-amount value="${b.amount}" aria-label="Příhoz v peříčkách" class="hn-soft hn-ink w-32 rounded-xl px-2 py-1 text-center tabular-nums"></label>
                    <div class="grid grid-cols-4 gap-1">${[['min', 'Nejméně'], ['10', '+10'], ['100', '+100'], ['1000', '+1000']].map(([v, label]) => `<button type="button" data-market-add="${v}" class="hn-tab min-h-[2.25rem] rounded-xl px-0.5 text-[11.5px] font-black">${label}</button>`).join('')}</div>
                    ${Nest.cleanPrice(b.row.price) && Nest.cleanPrice(b.row.price).i ? `<p class="hn-ink-2 text-[11px] font-semibold leading-snug">K tomu věci z vyvolávací ceny: ${esc(priceText({ i: Nest.cleanPrice(b.row.price).i }))}.</p>` : ''}
                </div>
                <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Příhoz aspoň ${can.min}. Máš ${feathersText(bal.feathers)}. Dokud vedeš, jsou peříčka blokovaná. Když tě někdo přehodí, hned se vrátí. ${esc(arriveText(view))}</p>
                ${packOdds(view)}
                ${!can.ok && b.touched ? giftNote(can.reason, 'data-market-short role="alert"') : ''}
                ${b.error ? giftNote(b.error, 'data-market-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-market-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-market-bidyes ${b.busy ? 'disabled' : ''} class="${BTN}"><i data-lucide="${b.busy ? 'loader' : 'hammer'}" class="h-4 w-4${b.busy ? ' motion-safe:animate-spin' : ''}"></i>${b.busy ? 'Posílám' : 'Přihodit'}</button></div>
            </div>`, onMarket);
        };
        const bidMarket = async () => {
            const box = market;
            const api = tradeApi();
            const b = box && box.bid;
            if (!b || b.busy || !api || !api.marketBid) return;
            b.amount = amountOf('[data-market-amount]', b.amount);
            b.touched = true;
            const can = Nest.canBid(load(), b.row, b.amount, now());
            if (!can.ok) { drawMarketBid(); return; }
            b.busy = true; b.error = '';
            drawMarketBid();
            try {
                const res = await api.marketBid(b.row.id, b.amount, b.row.rev);
                save(Nest.bidHold(load(), { ...b.row, ...res }, b.amount, now()));
                deps.showToast('Přihozeno. Teď vedeš.');
                render();
                box.bid = null;
                if (box.mine) {
                    const row = { ...b.row, ...res, leading: true };
                    box.mine.bids = [row, ...(box.mine.bids || []).filter(r => r.id !== row.id)];
                }
                if (market !== box || !burzaOn()) return;
                drawBurza();
                if (burza && burza.tab === 'buy') await loadMarketList(box);
                return;
            } catch (e) {
                b.busy = false;
                b.error = (e && e.message) || 'Přihodit se nepodařilo. Zkus to znovu.';
                if (STALE.test(b.error)) { staleOffer(box); return; }
            }
            if (market === box && burzaOn()) drawBurza();
        };
        // Profil nabídky (jen pro čtení): řádek se najde v tom, co Burza právě ukazuje (Koupit?, Přihodit, Nabídky, Moje). Rozepsaný
        // příhoz a posun seznamu se zapamatují; Zpět (i křížek) nakreslí Burzu znovu, stránka, filtr i hledání zůstaly v market.
        const offerRow = (id) => {
            const box = market;
            if (!box) return null;
            const rows = [box.buy && box.buy.row, box.bid && box.bid.row, ...((box.list && box.list.rows) || []), ...((box.mine && box.mine.mine) || []), ...((box.mine && box.mine.bids) || [])];
            return rows.find(row => row && String(row.id) === String(id)) || null;
        };
        const openOfferProfile = (id) => {
            const row = offerRow(id);
            const view = row ? rowView(row) : null;
            const c = view && view.c ? view.c : row && load().c[row.creature] ? load().c[row.creature] : null;
            if (!c || !burza || !profileId({ c }, row)) return;
            if (market.bid) market.bid.amount = amountOf('[data-market-amount]', market.bid.amount);
            const list = typeof document !== 'undefined' ? document.querySelector('#dialog-overlay > .hn-burza-panel [data-burza-scroll]') : null;
            if (list && scrollMem.key.startsWith('main|')) scrollMem.main = { key: scrollMem.key, top: list.scrollTop };
            scrollMem.key = 'profil';
            const b = burza;
            openReadProfile(c, { id: row.creature, back: () => { if (burza === b && market) drawBurza(); else deps.closeDialog(); } });
        };
        const onMarket = async (event) => {
            const box = market;
            const api = tradeApi();
            if (!box || !api) return;
            const target = event.target;
            const pf = target.closest('[data-market-profile]');
            if (pf) { openOfferProfile(pf.dataset.marketProfile); return; }
            // Obsah balíčku (z karty nabídky, Moje, Historie, Koupit? či Přihodit): rozepsaný příhoz se zapamatuje
            const peek = target.closest('[data-box-peek]');
            if (peek) {
                const row = peekRow(box, peek.dataset.boxPeek);
                if (!row) return;
                if (box.bid) box.bid.amount = amountOf('[data-market-amount]', box.bid.amount);
                box.peek = { row, hist: Boolean(burza && burza.tab === 'hist') && !box.buy && !box.bid };
                drawBurza();
                return;
            }
            // Šance v balíčku: rozbalení se pamatuje (klepnutí ho přepne až po této obsluze)
            const odds = target.closest('[data-pack-odds-toggle]');
            if (odds) { const d = odds.closest('details'); box.odds = Boolean(d && !d.open); return; }
            if (target.closest('[data-market-back]')) {
                if (box.buy) { if (!box.buy.busy) { box.buy = null; drawBurza(); } return; }
                if (box.bid) { if (!box.bid.busy) { box.bid = null; drawBurza(); } return; }
                return;
            }
            if (box.buy) { if (target.closest('[data-market-yes]')) buyMarket(); return; }
            if (box.bid) {
                const add = target.closest('[data-market-add]');
                if (add) {
                    const min = Nest.minBid(box.bid.row);
                    const cur = amountOf('[data-market-amount]', box.bid.amount);
                    box.bid.amount = add.dataset.marketAdd === 'min' ? min : Math.min(Nest.MARKET_F_MAX, Math.max(cur, min) + Number(add.dataset.marketAdd));
                    box.bid.error = '';
                    drawMarketBid();
                    return;
                }
                if (target.closest('[data-market-bidyes]')) bidMarket();
                return;
            }
            // Druh nabídky (Vše, Vejce, Tvorové, Karty, Balíčky): vzácnost zůstane, jen když k novému druhu patří (vejce a tvorové)
            const kind = target.closest('[data-market-kind]');
            if (kind) { pickMarket(box, { kind: kind.dataset.marketKind, rarity: box.rarity }); return; }
            // Prázdná řada: Ukázat všechny nabídky zruší druh, vzácnost, hledání i Jen co si můžu dovolit
            if (target.closest('[data-market-reset]')) {
                box.q = ''; box.afford = false;
                const q = typeof document !== 'undefined' ? document.querySelector('#dialog-overlay [data-market-q]') : null;
                if (q) q.value = '';
                pickMarket(box, { kind: '', rarity: '' }, true);
                return;
            }
            const page = target.closest('[data-market-page]');
            if (page && !page.disabled) { box.page = Math.max(0, Number(page.dataset.marketPage) || 0); if (burza.tab === 'buy') loadMarketList(box); else if (burza.tab === 'hist') loadHistory(box); else drawBurza(); return; }
            const take = target.closest('[data-market-take]');
            if (take && !take.disabled) {
                const item = marketRows(box).find(it => it.row.id === take.dataset.marketTake);
                if (item) { box.buy = { row: item.row, busy: false, error: '' }; drawMarketBuy(); }
                return;
            }
            const bid = target.closest('[data-market-bid]');
            if (bid && !bid.disabled) {
                const item = [...marketRows(box), ...myRows(box)].find(it => it.row.id === bid.dataset.marketBid);
                if (item) { box.bid = { row: item.row, amount: Nest.minBid(item.row), busy: false, error: '', touched: false }; drawMarketBid(); }
                return;
            }
            if (target.closest('[data-market-new]')) { const b = target.closest('[data-market-new]'); if (!b.disabled) openSell('', 'market'); return; }
            const cancel = target.closest('[data-market-cancel]');
            if (!cancel || cancel.disabled || box.busy || !box.mine) return;
            const mid = cancel.dataset.marketCancel;
            const row = box.mine.mine.find(r => r.id === mid);
            if (!row) return;
            box.busy = mid;
            drawBurza();
            try {
                const res = await api.marketCancel(mid);
                // Mezitím se prodala (server vrátil prodanou): srovná se cena a vzpomínka
                if (res && res.status === 'sold') syncMarket({ mine: [{ ...row, ...res }] }, false);
                else {
                    const back = Nest.marketBack(load(), { ...row, ...(res || {}), status: 'cancelled' }, today(), now());
                    if (back.ok && back.state !== load()) save(back.state);
                    const c = row.kind === 'karta' ? null : load().c[row.creature];
                    deps.showToast(row.kind === 'karta' ? 'Nabídka je stažená. Karta je zpátky.' : c && c.w !== 'memory' ? `Nabídka je stažená. ${giftWhat(c)} je zpátky.` : 'Nabídka je stažená.');
                }
                render();
                box.mine.mine = box.mine.mine.filter(r => r.id !== mid);
            } catch (e) {
                deps.showToast((e && e.message) || 'Zkus to znovu.');
            }
            box.busy = '';
            if (market === box && burzaOn()) drawBurza();
        };
        // Vystavení: id = tvor (z profilu), nebo '' = výběr z Moje (tvorové a karty)
        const openSell = (id, from = 'profile') => {
            const api = tradeApi();
            if (!api || !api.marketOffer) return;
            ctx.prof = null;
            if (!api.signed()) { notSigned('Nabídnout na Burze'); return; }
            sellFlow = { id, card: null, from, step: id ? 'price' : 'pick', pick: 'tvor', page: 0, price: null, fstep: Nest.MARKET_F_STEP, item: '', n: 1, mode: 'fixed', days: 3, busy: false, sure: false, error: '' };
            if (id) startPrice();
            drawSell();
        };
        const cardSrcAttr = (src) => (src.sb ? `sb|${src.sb}` : `c|${src.c}|${src.s}`);
        const cardSrcOf = (value) => { const v = String(value || ''); if (v.startsWith('sb|')) return { sb: v.slice(3) }; const [, c, s] = v.split('|'); return { c, s }; };
        const sellInfo = (f, state) => {
            if (!f.card) { const c = state.c[f.id]; return c ? { thumbHtml: (cls) => thumb(c, cls), name: giftWhat(c), chip: clsChip(Nest.marketClass(c)), cls: Nest.marketClass(c), special: Nest.giftSpecial(c), c } : null; }
            const item = Nest.marketCardList(state).find(x => cardSrcAttr(x.src) === cardSrcAttr(f.card));
            if (!item) return null;
            const view = { card: { sp: item.sp, s: item.s, c: item.col }, tier: item.t, title: Nest.SPECIES[item.sp].short };
            // Vlastní karta ze Hnízda (skutečná, klepnutí ji zvětší); vodoznak až na burze
            const own = { kind: item.src.sb ? 'sb' : 'kr', ref: item.src.sb ? `sb:${item.src.sb}` : `kr:${item.src.c}:${item.s}`, sp: item.sp, s: item.s, c: item.col, title: item.name || view.title };
            return { thumbHtml: (cls) => (KartaUi ? cardThumb(own, /\bh-12\b/.test(cls) ? 'h-12 w-[2.15rem]' : 'h-10 w-7') : viewThumb(view, cls)), name: viewName(view), chip: viewChip(view), cls: 'karta', special: Nest.cardSpecial(item.s), card: true, drops: Nest.cardDrops(state, item.src, today()) };
        };
        const startPrice = () => {
            const f = sellFlow;
            const state = load();
            const info = sellInfo(f, state);
            const c = info && info.c;
            f.price = { f: Math.min(Nest.MARKET_F_MAX, (SUGGEST[info ? info.cls : 'bezne'] || 40) + (c && c.hatched ? 60 : 0)), i: {} };
            f.item = f.item || ''; f.n = 1;
        };
        const sellBack = () => {
            const f = sellFlow;
            if (f.busy) return;
            f.error = ''; f.sure = false;
            if (f.step === 'confirm') { f.step = 'price'; drawSell(); return; }
            if (f.step === 'price' && f.from === 'market') { f.step = 'pick'; f.id = ''; f.card = null; drawSell(); return; }
            sellFlow = null;
            if (f.from === 'market') backToBurza('mine'); else openProfile(f.id);
        };
        const drawSell = () => {
            const f = sellFlow;
            const state = load();
            const inB = f.from === 'market';
            const back = `<button type="button" data-mkt-back${xb(inB)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`;
            if (f.step === 'pick') {
                const tabs = `<div role="tablist" aria-label="Co vystavit" class="hn-tabs grid shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${[['tvor', 'Vejce a tvorové'], ['karta', 'Karty']].map(([id, label]) => `<button type="button" role="tab" data-mkt-picktab="${id}" aria-selected="${f.pick === id}" class="min-h-[2.5rem] rounded-xl px-1 text-[13px] font-black ${f.pick === id ? 'hn-tab-on' : 'hn-tab'}">${label}</button>`).join('')}</div>`;
                let grid;
                let pages = 1;
                const n = per(inB, TRADE_PAGE);
                if (f.pick === 'tvor') {
                    const list = Nest.marketable(state, today()).map(id => ({ id, c: state.c[id] }));
                    pages = Math.max(1, Math.ceil(list.length / n));
                    f.page = Math.min(f.page, pages - 1);
                    grid = list.length ? scrollList(inB, pickGrid(list.slice(f.page * n, (f.page + 1) * n), 'data-mkt-pick')) : giftNote('Teď nemáš žádné vejce ani tvora, které jde prodat.', 'data-mkt-empty');
                } else {
                    const list = Nest.marketCardList(state);
                    pages = Math.max(1, Math.ceil(list.length / n));
                    f.page = Math.min(f.page, pages - 1);
                    const tile = (x) => { const view = { card: { sp: x.sp, s: x.s, c: x.col }, tier: x.t }; const own = { kind: x.src.sb ? 'sb' : 'kr', ref: x.src.sb ? `sb:${x.src.sb}` : `kr:${x.src.c}:${x.s}`, sp: x.sp, s: x.s, c: x.col }; return `<button type="button" data-mkt-card="${esc(cardSrcAttr(x.src))}" class="hn-panel flex min-h-[3.5rem] min-w-0 items-center gap-2 rounded-2xl px-2 py-1 text-left">${KartaUi ? cardThumb(own, 'h-[3.1rem] w-[2.2rem]', { open: false }) : viewThumb(view, 'h-11 w-11 shrink-0')}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[12px] font-black leading-tight">${esc(x.name || Nest.SPECIES[x.sp].short)}</span><span class="hn-ink-2 block text-[10.5px] font-black leading-tight">${esc(Nest.Cards.tierName(x.t))}${x.src.sb ? ', ze sbírky' : ''}</span></span></button>`; };
                    grid = list.length ? scrollList(inB, `<div data-trade-grid class="grid grid-cols-2 gap-1.5">${list.slice(f.page * n, (f.page + 1) * n).map(tile).join('')}</div>`) : giftNote('Teď nemáš kartu, kterou jde prodat. Tvor si musí nechat aspoň jednu.', 'data-mkt-empty');
                }
                flowDialog(inB, 'Co vystavit?', `<div data-mkt="pick" class="flex flex-col gap-2">
                    ${tabs}
                    ${grid}${pager(f.page, pages, 'data-mkt-page')}
                    ${back}
                </div>`, onSell, `sell|${f.pick}|${f.page}`);
                return;
            }
            const info = sellInfo(f, state);
            if (!info) { sellFlow = null; deps.closeDialog(); return; }
            const p = f.price;
            if (f.step === 'price') {
                const step = (attrs, icon, label, off) => `<button type="button" ${attrs} ${off ? 'disabled' : ''} aria-label="${label}" class="hn-disc flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="${icon}" class="h-5 w-5"></i></button>`;
                // Věci v ceně: kterýkoli předmět z Hnízda (BalicekUi.pickerHtml), nejvýš MARKET_KINDS_MAX druhů
                const goods = BalicekUi.pickerHtml({ esc, img, Nest, SEL: PICK_SEL, INPUT: PICK_INPUT }, {
                    key: 'mkt-cena', items: p.i, item: f.item, n: f.n, nMax: Nest.MARKET_N_MAX, kindsMax: Nest.MARKET_KINDS_MAX, add: 'Přidat k ceně', clear: 'Bez věcí',
                    hint: `K peříčkům můžeš chtít i věci: vyber předmět a počet, pak + (nejvýš ${Nest.MARKET_KINDS_MAX} druhů).`
                });
                flowDialog(inB, 'Za kolik?', `<div data-mkt="price" data-mkt-id="${esc(f.id || cardSrcAttr(f.card))}" class="flex flex-col gap-1.5">
                    <div class="flex items-center gap-2.5">${info.thumbHtml('h-10 w-10 shrink-0')}<span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[13.5px] font-black leading-tight">${esc(info.name)}</span>${info.chip}</div>
                    <div class="hn-panel flex flex-col gap-1 rounded-2xl px-2 py-1.5">
                        <div class="flex items-center gap-2">${step('data-mkt-f="-"', 'minus', 'Méně peříček', !p.f)}<label class="hn-ink flex min-w-0 flex-1 items-center justify-center gap-1.5 text-[15px] font-black">${feather('h-6 w-6 shrink-0')}<input type="number" inputmode="numeric" min="0" max="${Nest.MARKET_F_MAX}" step="1" data-mkt-amount data-mkt-feathers="${p.f}" value="${p.f}" aria-label="Peříčka" class="hn-soft hn-ink w-28 min-w-0 rounded-xl px-2 py-1 text-center tabular-nums"></label>${step('data-mkt-f="+"', 'plus', 'Víc peříček', p.f >= Nest.MARKET_F_MAX)}</div>
                        <div role="group" aria-label="Krok" class="grid grid-cols-3 gap-1">${Nest.MARKET_F_STEPS.map(n => `<button type="button" data-mkt-fstep="${n}" aria-pressed="${f.fstep === n}" class="${f.fstep === n ? 'hn-tab-on' : 'hn-tab'} min-h-[2rem] rounded-xl text-[11.5px] font-black">po ${n}</button>`).join('')}</div>
                    </div>
                    <div data-mkt-goods class="flex flex-col gap-1">${goods}</div>
                    ${f.error ? giftNote(f.error, 'data-mkt-error role="alert"') : ''}
                    <div class="grid grid-cols-2 gap-2"><button type="button" data-mkt-back${xb(inB)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-mkt-next class="${BTN}">Dál<i data-lucide="chevron-right" class="h-4 w-4"></i></button></div>
                </div>`, onSell);
                return;
            }
            const special = info.special;
            const ready = !special || f.sure;
            const price = Nest.cleanPrice(p);
            const auction = f.mode === 'auction';
            const what = info.card ? 'Karta bude' : 'Bude';
            const modes = `<div role="group" aria-label="Způsob prodeje" class="hn-tabs grid grid-cols-2 gap-1 rounded-2xl p-1">${[['fixed', 'Pevná cena'], ['auction', 'Dražba']].map(([id, label]) => `<button type="button" data-mkt-mode="${id}" aria-pressed="${f.mode === id}" class="min-h-[2.25rem] rounded-xl text-[12.5px] font-black ${f.mode === id ? 'hn-tab-on' : 'hn-tab'}">${label}</button>`).join('')}</div>`;
            const days = auction ? `<div role="group" aria-label="Délka dražby" class="grid grid-cols-3 gap-1">${Nest.AUCTION_DAYS.map(n => `<button type="button" data-mkt-days="${n}" aria-pressed="${f.days === n}" class="${f.days === n ? 'hn-tab-on' : 'hn-tab'} min-h-[2rem] rounded-xl text-[11.5px] font-black">${plural(n, 'den', 'dny', 'dní')}</button>`).join('')}</div>` : '';
            // Starší karta bezobratlého (oddíl 97): v prodeji už je vzácná, řekne se to dřív, než se cena potvrdí
            const drops = info.drops ? ` Tenhle druh už není ${info.drops === 'vzacne' ? 'super vzácný' : 'vzácný'}, na kartě kupujícího bude „${info.drops === 'vzacne' ? 'vzácný' : 'běžný'} druh“.` : '';
            const text = auction ? `${what} v dražbě ${plural(f.days, 'den', 'dny', 'dní')}. Vyhraje nejvyšší příhoz v peříčkách, k němu kupující přidá věci z ceny. Bez příhozu se vrátí.${drops}`
                : `${what} na Burze pro všechny hráče, nejdéle ${Nest.MARKET_EXPIRE_DAYS} dní. Mezitím je v úschově, stáhnout jde na Burze v záložce Moje.${drops}`;
            flowDialog(inB, 'Vystavit?', `<div data-mkt="confirm" data-mkt-confirm="${esc(f.id || cardSrcAttr(f.card))}" data-mkt-special="${special}" class="flex flex-col gap-1.5">
                <div class="flex items-center gap-3">${info.thumbHtml('h-12 w-12 shrink-0')}<p class="hn-ink text-[12.5px] font-semibold leading-snug"><b>${esc(info.name)}</b>. ${esc(text)}</p></div>
                ${modes}${days}
                <div class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-1.5"><p class="hn-ink-2 text-[11.5px] font-black">${auction ? 'Vyvolávací cena' : 'Cena'}</p>${priceChips(price)}</div>
                ${special ? `<div data-mkt-warn class="hn-panel flex flex-col gap-1 rounded-2xl px-3 py-1.5"><p class="hn-ink-2 text-[12px] font-semibold leading-snug">${esc(info.card ? CARD_NOTE[special] : SPECIAL_NOTE[special])}</p>
                    <label class="hn-ink flex min-h-[2.5rem] items-center gap-2 text-[13px] font-black"><input type="checkbox" data-mkt-sure ${f.sure ? 'checked' : ''} class="h-5 w-5 shrink-0">Opravdu chci prodat</label></div>` : ''}
                ${f.error ? giftNote(f.error, 'data-mkt-error role="alert"') : ''}
                <div class="grid grid-cols-2 gap-2"><button type="button" data-mkt-back${xb(inB)} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button><button type="button" data-mkt-yes ${ready && !f.busy ? '' : 'disabled'} class="${BTN}"><i data-lucide="${f.busy ? 'loader' : 'tag'}" class="h-4 w-4${f.busy ? ' motion-safe:animate-spin' : ''}"></i>${f.busy ? 'Posílám' : 'Vystavit'}</button></div>
            </div>`, onSell);
        };
        const sendSell = async () => {
            const f = sellFlow;
            const api = tradeApi();
            if (!f || f.busy || !api) return;
            const opts = { mode: f.mode, days: f.days };
            const prepare = () => (f.card ? Nest.prepareCardMarket(load(), f.card, today(), f.price, opts) : Nest.prepareMarket(load(), f.id, today(), f.price, opts));
            const first = prepare();
            if (!first.ok) { f.error = first.reason; drawSell(); return; }
            f.busy = true; f.error = '';
            drawSell();
            try {
                const { offer, row } = await Nest.sendOnce({
                    prepare,
                    send: (o) => { const body = { key: o.key, kind: o.kind, price: o.price, mode: o.mode, days: o.days }; return api.marketOffer(f.card ? { ...body, card: o.card } : { ...body, creature: f.id, cls: o.cls }); },
                    away: Nest.marketAway, back: (old) => keep(Nest.marketBack(load(), old, today(), now())), fail: NOT_SENT
                });
                // Server nabídku zapsal: teprve teď jde tvor či karta do úschovy (u ztracené odpovědi vrátí server původní nabídku)
                const r = f.card ? Nest.cardOut(load(), { card: offer.card, key: row.key || offer.key }, today())
                    : Nest.reconcileMarket(load(), { mine: [{ ...row, key: row.key || offer.key, creature: row.creature || f.id, status: row.status || 'open' }] }, today(), now());
                if (r.changed) save(r.state);
                const from = f.from;
                sellFlow = null;
                deps.showToast(row.status === 'sold' ? 'Už je prodáno' : offer.mode === 'auction' ? 'Dražba začala' : 'Nabídka je na Burze');
                render();
                if (from === 'market') openBurza('mine'); else deps.closeDialog();
            } catch (e) {
                if (sellFlow !== f) return;
                f.busy = false;
                f.error = (e && e.message) || 'Vystavit se nepodařilo. Zkus to znovu.';
                if (marketShown('[data-mkt-confirm]')) drawSell();
            }
        };
        const onSell = (event) => {
            const f = sellFlow;
            if (!f) return;
            const target = event.target;
            if (target.closest('[data-mkt-back]')) { sellBack(); return; }
            const page = target.closest('[data-mkt-page]');
            if (page && !page.disabled) { f.page = Math.max(0, Number(page.dataset.mktPage) || 0); drawSell(); return; }
            const pickTab = target.closest('[data-mkt-picktab]');
            if (pickTab) { f.pick = pickTab.dataset.mktPicktab; f.page = 0; drawSell(); return; }
            const pick = target.closest('[data-mkt-pick]');
            if (pick) {
                const can = Nest.canMarket(load(), pick.dataset.mktPick, today());
                if (!can.ok) { deps.showToast(can.reason); return; }
                f.id = pick.dataset.mktPick; f.card = null; f.step = 'price'; startPrice(); drawSell(); return;
            }
            const cardPick = target.closest('[data-mkt-card]');
            if (cardPick) {
                const src = cardSrcOf(cardPick.dataset.mktCard);
                const can = Nest.canMarketCard(load(), src, today());
                if (!can.ok) { deps.showToast(can.reason); return; }
                f.card = src; f.id = ''; f.step = 'price'; startPrice(); drawSell(); return;
            }
            const p = f.price;
            if (f.step === 'price' && target.matches && target.matches('input')) return;
            if (f.step === 'price') { p.f = amountOf('[data-mkt-amount]', p.f); pickRead(f, '[data-mkt-cena-item]', '[data-mkt-cena-n]'); }
            const fs = target.closest('[data-mkt-fstep]');
            if (fs) { f.fstep = Number(fs.dataset.mktFstep) || Nest.MARKET_F_STEP; drawSell(); return; }
            const fb = target.closest('[data-mkt-f]');
            if (fb && !fb.disabled) { p.f = Math.max(0, Math.min(Nest.MARKET_F_MAX, p.f + (fb.dataset.mktF === '+' ? 1 : -1) * f.fstep)); f.error = ''; drawSell(); return; }
            if (target.closest('[data-mkt-cena-add]')) {
                const r = BalicekUi.pickAdd(Nest, p.i, f.item, f.n, Nest.MARKET_KINDS_MAX, Nest.MARKET_N_MAX);
                f.price = { ...p, i: r.items }; f.item = r.item; f.n = r.n; f.error = r.error;
                drawSell();
                return;
            }
            const del = target.closest('[data-mkt-cena-del]');
            if (del) { f.price = { ...p, i: BalicekUi.pickDel(p.i, del.dataset.mktCenaDel) }; f.error = ''; drawSell(); return; }
            if (target.closest('[data-mkt-cena-clear]')) { f.price = { ...p, i: {} }; f.error = ''; drawSell(); return; }
            const next = target.closest('[data-mkt-next]');
            if (next) {
                if (!Nest.cleanPrice(p)) { f.error = 'Nastav cenu: peříčka nebo aspoň jednu věc.'; drawSell(); return; }
                const can = f.card ? Nest.canMarketCard(load(), f.card, today()) : Nest.canMarket(load(), f.id, today());
                if (!can.ok) { f.error = can.reason; drawSell(); return; }
                f.step = 'confirm'; f.sure = false; f.error = ''; drawSell();
                return;
            }
            const mode = target.closest('[data-mkt-mode]');
            if (mode) { f.mode = mode.dataset.mktMode === 'auction' ? 'auction' : 'fixed'; f.error = ''; drawSell(); return; }
            const days = target.closest('[data-mkt-days]');
            if (days) { f.days = Number(days.dataset.mktDays) || 3; drawSell(); return; }
            const sure = target.closest('[data-mkt-sure]');
            if (sure) { f.sure = sure.checked; const yes = sure.closest('[data-mkt-confirm]').querySelector('[data-mkt-yes]'); if (yes) yes.disabled = !f.sure || f.busy; return; }
            if (target.closest('[data-mkt-yes]')) sendSell();
        };
        return { entryMarketSync, openBurza, openCardTrade, openGift, openSell, openTrade, tradeApi };
    };

    return { createFlows, LIST_PAGE, lazy, IMG, TABS, TAB_IDS, SUBS, tabOf, subOf, tabsHtml, subHtml, frameHtml, modeIconHtml, emptyHtml, sealHtml, stampHtml, dayText, friendHistory, friendRowHtml, ROLE_TITLE };
});
