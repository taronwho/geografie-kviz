// Hnízdo: hledání a filtr Jen co si můžu dovolit v Burze › Nabídky (přání hráče 7. 12. 2026: „V burze by měl být filtr vyhledávání a možnost
// zatrhnout, zobrazit jen ty které si hráč může dovolit.“, docs/sovicka/34-burza.md). Nabídky se stránkují na serveru (po 20), proto
// filtruje server (nest_market_find, blok 66): aplikace přeloží hledaný text na seznamy id (druhy tvorů a karet, vejce podle tvaru
// a barvy, předměty v ceně, druh nabídky vejce, karta či balíček karet, typ balíčku karet podle názvu, blok 67) a pošle i svou
// zásobu (peříčka a předměty bez blokovaných příhozů), ať server
// vrátí jen nabídky, na které hráč má. Hledá se bez ohledu na velká písmena a diakritiku, každé slovo zvlášť (zlatave vzac najde
// Zlatavé vzácné). Vejce se hledají jen podle názvu vejce (tvor ve vejci je překvapení). Balíček věcí od Mudrlanta (blok 68) najde
// slovo balíček či věcí (druh 'balicek'), balíček překvapení i slovo překvapení (bs); balíček bez překvapení i podle obsahu (vejce, karty,
// balíčky karet, předměty), balíček překvapení podle obsahu nikdy (server ho ostatním neukáže). Se starší databází (bez nest_market_find)
// se filtruje jen stránka, kterou server poslal (rowMatches, affordable). Tady jsou jen čisté části a HTML řádku, stav a načítání
// jsou v nest-burza-ui.js. Žádné inline styly (CSP).
// Druh a vzácnost (přání hráče 14. 12. 2026: „Nejde tam třeba zadat jenom balíčky a tak. Ať je to přehledné a logické a hlavně
// intuitivní.“): nad hledáním řada druhů Vše · Vejce · Tvorové · Karty · Balíčky (KINDS, server p_find.t A ZÁROVEŇ s hledáním, blok 70)
// a v řádku hledání výběr Vzácnost jen u druhu, který vzácnost má: vejce a tvorové podle vejce (Běžné až Legendární, server p_cls),
// karty podle stylu (Základní až Luxusní, server p_find.ks = styly té vzácnosti). Databáze bez bloku 70 druh a styly nezná (nevrátí
// "t": true), aplikace je pak dofiltruje jen na stránce (kindFits ve filterRows).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBurzaFiltr = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const Q_MAX = 40;
    // Text bez diakritiky, malými písmeny, mezery sloučené
    const fold = (text) => String(text == null ? '' : text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    // Hledaný text z pole (nejvýš Q_MAX znaků, bez řídicích znaků)
    const cleanQ = (text) => String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trimStart().slice(0, Q_MAX);
    const words = (q) => fold(q).split(' ').filter(Boolean);
    // Odpovídá název hledání? Každé slovo hledání musí být v názvu (kdekoli)
    const matches = (name, q) => {
        const ws = words(q);
        const n = fold(name);
        return ws.length > 0 && ws.every(w => n.includes(w));
    };
    // Druh nabídky podle slova: vejce, karta, mladý tvor, balíček karet od Mudrlanta (blok 67), balíček věcí od Mudrlanta (blok 68)
    const KIND_WORDS = { egg: 'vejce', karta: 'karta', mlady: 'mladý tvor', pack: 'balíček karet', balicek: 'balíček věcí' };
    // Balíček překvapení (blok 68): slovo překvapení najde jen balíčky se skrytým obsahem
    const SURPRISE_WORDS = 'balíček překvapení';
    // Hledaný text → co hledat na serveru: { sp: druhy, eg: vejce ('tvar' u super vajec, 'tvar~barva' u ostatních), i: předměty, k: druhy
    // nabídky, pt: typy balíčků karet podle názvu barvy (Vínový balíček…, Nest.PACK_TYPE_NAMES), bs: balíčky překvapení, n: slova pro jméno
    // tvora (blok 68: jméno jde s tvorem i na Burzu; každé slovo musí být ve jméně, nejvýš 5 slov po 16 znacích) }; null = nic se nehledá
    const findOf = (Nest, q) => {
        if (!words(q).length) return null;
        const sp = Object.keys(Nest.SPECIES).filter(id => matches(Nest.SPECIES[id].short, q) || matches(Nest.SPECIES[id].name, q));
        const eg = [];
        for (const s of Object.keys(Nest.EGG_SHAPES)) {
            if (Nest.isSuperEgg({ s })) { if (matches(Nest.eggName({ s, c: 'kremova' }), q)) eg.push(s); continue; }
            for (const c of Object.keys(Nest.EGG_COLORS)) if (matches(Nest.eggName({ s, c }), q)) eg.push(`${s}~${c}`);
        }
        const i = Object.keys(Nest.ITEMS).filter(id => matches(Nest.ITEMS[id].name, q));
        const k = Object.keys(KIND_WORDS).filter(id => matches(KIND_WORDS[id], q));
        const pt = Object.keys(Nest.PACK_TYPE_NAMES || {}).filter(id => matches(Nest.PACK_TYPE_NAMES[id], q));
        const n = words(q).filter(w => w.length <= 16).slice(0, 5);
        return { sp, eg, i, k, pt, bs: matches(SURPRISE_WORDS, q), n };
    };
    // Zásoba pro server: peříčka a kladné počty předmětů (bez blokovaných příhozů, Nest.balance)
    const walletOf = (Nest, state) => {
        const bal = Nest.balance(state);
        const i = {};
        for (const [id, n] of Object.entries(bal.items || {})) if (Nest.ITEMS[id] && Number.isInteger(n) && n > 0) i[id] = Math.min(n, 1000000);
        return { f: Math.max(0, Math.min(Math.floor(bal.feathers) || 0, 1000000)), i };
    };
    // ----- Druh a vzácnost (blok 70) -----
    // Druh nabídky: t = druhy na serveru (p_find.t), icon = ikona Lucide jako ve Výměně (Vše bez ikony), what = co se neprodává
    // (prázdná řada), find = nápověda v poli hledání (u druhu se vzácností krátká, pole je na 360 px úzké). Samotné věci se na Burze
    // neprodávají (jsou jen v ceně a v balíčcích).
    const KINDS = [
        { id: '', label: 'Vše', icon: '', t: null, find: 'Hledat tvora nebo věc' },
        { id: 'vejce', label: 'Vejce', icon: 'egg', t: ['egg'], what: 'vejce', find: 'Hledat' },
        { id: 'tvorove', label: 'Tvorové', icon: 'bird', t: ['tvor', 'mlady'], what: 'tvory', find: 'Hledat' },
        { id: 'karty', label: 'Karty', icon: 'layers', t: ['karta'], what: 'karty', find: 'Hledat' },
        { id: 'balicky', label: 'Balíčky', icon: 'package', t: ['pack', 'balicek'], what: 'balíčky', find: 'Hledat balíček' }
    ];
    const kindOf = (id) => KINDS.find(k => k.id === id) || KINDS[0];
    // Vzácnost vajec a tvorů (podle vejce, jako štítek nabídky); adj = tvar do věty o prázdné řadě (vejce, tvory)
    const EGG_RARITY = [
        { id: 'bezne', label: 'Běžné', vejce: 'běžná', tvorove: 'běžné' },
        { id: 'vzacne', label: 'Vzácné', vejce: 'vzácná', tvorove: 'vzácné' },
        { id: 'super', label: 'Super vzácné', vejce: 'super vzácná', tvorove: 'super vzácné' },
        { id: 'season', label: 'Sváteční', vejce: 'sváteční', tvorove: 'sváteční' },
        { id: 'legend', label: 'Legendární', vejce: 'legendární', tvorove: 'legendární' }
    ];
    // Výběr vzácnosti pro druh: [{ id, label, adj }]; prázdné = druh vzácnost nemá (Vše, Balíčky). Karty podle vzácnosti stylu
    // (nest-cards.js TIERS), „žádné vzácné karty“
    const rarities = (Nest, kind) => {
        if (kind === 'vejce' || kind === 'tvorove') return EGG_RARITY.map(r => ({ id: r.id, label: r.label, adj: r[kind] }));
        if (kind === 'karty' && Nest && Nest.Cards) return Nest.Cards.TIERS.map(t => ({ id: t.id, label: t.name, adj: t.name.toLowerCase().replace(/á$/, 'é') }));
        return [];
    };
    const rarityOf = (Nest, filter) => {
        const id = filter && filter.rarity;
        return (id && rarities(Nest, filter.kind).find(r => r.id === id)) || null;
    };
    // Výběr z úložiště či z okna: platný druh a vzácnost, která k němu patří (jinak bez vzácnosti)
    const cleanPick = (Nest, raw) => {
        const kind = kindOf(raw && typeof raw.kind === 'string' ? raw.kind : '').id;
        const rarity = raw && typeof raw.rarity === 'string' && rarities(Nest, kind).some(r => r.id === raw.rarity) ? raw.rarity : '';
        return { kind, rarity };
    };
    // Vzácnost vajec a tvorů pro server (p_cls); u karet se posílají styly (stylesOf)
    const clsOf = (Nest, filter) => {
        const r = rarityOf(Nest, filter);
        return r && (filter.kind === 'vejce' || filter.kind === 'tvorove') ? r.id : '';
    };
    const stylesOf = (Nest, tier) => (Nest && Nest.Cards ? Nest.Cards.STYLE_IDS.filter(s => Nest.Cards.tierOf(s) === tier) : []);
    // Dotaz pro server (nest_market_find p_find): { q: true, sp, eg, i, k, pt, bs }, { af: zásoba }, { t: druhy } a { ks: styly karet };
    // null = bez filtru
    const queryOf = (Nest, state, filter) => {
        const find = filter && filter.q ? findOf(Nest, filter.q) : null;
        const afford = Boolean(filter && filter.afford);
        const kind = kindOf(filter && filter.kind);
        const r = kind.id === 'karty' ? rarityOf(Nest, filter) : null;
        if (!find && !afford && !kind.t) return null;
        return { ...(find ? { q: true, ...find } : {}), ...(afford ? { af: walletOf(Nest, state) } : {}), ...(kind.t ? { t: kind.t } : {}), ...(r ? { ks: stylesOf(Nest, r.id) } : {}) };
    };
    // Odpovídá nabídka druhu a vzácnosti karty z dotazu (t, ks)? Stejně jako server (blok 70); pro starší databázi a testy
    const kindFits = (Nest, row, find) => {
        if (!find || (!find.t && !find.ks)) return true;
        const view = row ? Nest.marketView(row.payload, row.kind) : null;
        if (!view || (find.t && !find.t.includes(view.kind))) return false;
        return !find.ks || (view.kind === 'karta' && find.ks.includes(view.card.s));
    };
    // Odpovídá nabídka hledání? (stejně jako server; pro starší databázi a testy)
    const rowMatches = (Nest, row, find) => {
        if (!find) return true;
        const view = row ? Nest.marketView(row.payload, row.kind) : null;
        if (!view) return false;
        if (find.k.includes(view.kind)) return true;
        if (view.kind === 'balicek') {
            // Překvapení jen podle slova, obsah (u překvapení ho aplikace ani nemá) se prohledá jen u balíčku bez překvapení
            if (view.surprise) { if (find.bs) return true; }
            else if (view.box) {
                const b = view.box;
                if (b.e.some(c => find.eg.includes(c.eg.s) || find.eg.includes(`${c.eg.s}~${c.eg.c}`)) || b.k.some(k => find.sp.includes(k.sp))
                    || (b.t || []).some(c => find.sp.includes(c.sp))
                    || b.p.some(t => (find.pt || []).includes(t)) || Object.keys(b.i).some(id => find.i.includes(id))) return true;
            }
        } else if (view.kind === 'pack') { if ((find.pt || []).includes(view.pack)) return true; }
        else if (view.kind === 'egg') { if (find.eg.includes(view.c.eg.s) || find.eg.includes(`${view.c.eg.s}~${view.c.eg.c}`)) return true; }
        else if (find.sp.includes(view.card ? view.card.sp : view.c.sp)) return true;
        // Jméno tvora (blok 68): každé slovo hledání ve jméně
        else if (view.name && (find.n || []).length && find.n.every(w => fold(view.name).includes(w))) return true;
        const price = Nest.cleanPrice(row.price) || {};
        return Object.keys(price.i || {}).some(id => find.i.includes(id));
    };
    // Může si to hráč dovolit? Pevná cena: má celou cenu; dražba: má nejmenší další příhoz a věci z vyvolávací ceny, dražba, ve které
    // vede, zůstává. Vlastní nabídky server mezi Nabídky neposílá.
    const affordable = (Nest, state, row) => {
        const price = Nest.cleanPrice(row && row.price);
        if (!price || (row && row.mine)) return false;
        if (row.mode === 'auction') return row.leading === true || Nest.marketAfford(state, { f: Nest.minBid(row), ...(price.i ? { i: price.i } : {}) }).ok;
        return Nest.marketAfford(state, price).ok;
    };
    // Stránka ze starší databáze: filtr jen nad tím, co server poslal (druh, vzácnost karty, hledání, Jen co si můžu dovolit;
    // vzácnost vajec a tvorů filtruje server i ve starší databázi)
    const filterRows = (Nest, state, rows, filter) => {
        const find = filter && filter.q ? findOf(Nest, filter.q) : null;
        const kind = queryOf(Nest, state, { kind: filter && filter.kind, rarity: filter && filter.rarity }) || {};
        return (rows || []).filter(row => kindFits(Nest, row, kind) && (!find || rowMatches(Nest, row, find)) && (!(filter && filter.afford) || affordable(Nest, state, row)));
    };
    // Hledání či Jen co si můžu dovolit (prázdná řada = „Nic tomu neodpovídá.“); any = navíc druh či vzácnost (nabídne Ukázat vše)
    const active = (filter) => Boolean(filter && (words(filter.q).length || filter.afford));
    const any = (filter) => Boolean(filter && (active(filter) || kindOf(filter.kind).id || filter.rarity));
    const EMPTY = 'Nic tomu neodpovídá.';
    // Prázdná řada říká, co je vybrané: „Teď nikdo neprodává žádná vzácná vejce.“, s hledáním „Hledání nenašlo žádné karty.“,
    // jen se zaškrtávátkem „Teď si nemůžeš dovolit žádné tvory.“; ve Vše či s hledáním i zaškrtávátkem jen že nic neodpovídá
    const emptyText = (Nest, filter) => {
        const kind = kindOf(filter && filter.kind);
        const q = Boolean(filter && words(filter.q).length);
        const afford = Boolean(filter && filter.afford);
        if (!kind.id) return q || afford ? EMPTY : 'Na burze teď nikdo nic neprodává. Zkus to později.';
        if (q && afford) return EMPTY;
        const r = rarityOf(Nest, filter);
        const what = `${kind.id === 'vejce' ? 'žádná' : 'žádné'} ${r ? `${r.adj} ` : ''}${kind.what}.`;
        return q ? `Hledání nenašlo ${what}` : afford ? `Teď si nemůžeš dovolit ${what}` : `Teď nikdo neprodává ${what}`;
    };
    // Řada druhů pod záložkami: celá slova s ikonou, vybraný druh jako vystouplý lístek
    const kindsHtml = (filter) => {
        const on = kindOf(filter && filter.kind).id;
        return `<div data-market-kinds role="group" aria-label="Druh nabídky" class="hn-tabs flex shrink-0 gap-0.5 rounded-2xl p-0.5">${KINDS.map(k => `<button type="button" data-market-kind="${k.id}" aria-pressed="${on === k.id}" class="${on === k.id ? 'hn-tab-on' : 'hn-tab'} flex min-h-[2.25rem] min-w-0 flex-auto items-center justify-center gap-1 rounded-xl px-1 text-[11.5px] font-black leading-none">${k.icon ? `<i data-lucide="${k.icon}" class="hn-accent h-3.5 w-3.5 shrink-0" aria-hidden="true"></i>` : ''}<span class="whitespace-nowrap">${k.label}</span></button>`).join('')}</div>`;
    };
    // Vzácnost: rozbalovací výběr jen u druhu, který ji má. Nápis ukazuje vybranou vzácnost (dlouhý název na dva řádky, šířka podle
    // nejdelšího slova Neuvěřitelně), bez výběru
    // slovo Vzácnost; skutečný select leží průhledně přes nápis (telefon otevře svůj výběr), vybraná vzácnost má lístek jako druh
    const rarityHtml = (Nest, filter) => {
        const list = rarities(Nest, filter && filter.kind);
        if (!list.length) return '';
        const r = rarityOf(Nest, filter);
        return `<label data-market-rarity-label class="${r ? 'hn-tab-on' : 'hn-soft'} hn-ink hn-burza-rar relative flex min-h-[2.25rem] w-[6.25rem] shrink-0 cursor-pointer items-center gap-0.5 rounded-xl py-0.5 pl-1.5 pr-1 text-[11px] font-black leading-tight"><span data-market-rarity-text class="min-w-0 flex-1">${esc(r ? r.label : 'Vzácnost')}</span><i data-lucide="chevron-down" class="hn-ink-2 h-3 w-3 shrink-0" aria-hidden="true"></i><select data-market-rarity aria-label="Vzácnost" class="absolute inset-0 h-full w-full cursor-pointer opacity-0"><option value="">Všechny vzácnosti</option>${list.map(x => `<option value="${x.id}"${r && r.id === x.id ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>`;
    };
    // Řádek nad seznamem: hledání (nápověda podle druhu), vzácnost a zaškrtávátko Jen co si můžu dovolit. data-market-row = druh
    // a vzácnost: jiná hodnota znamená překreslit celý řádek (jinak zůstane pole i s rozepsaným textem)
    const rowHtml = (filter, Nest = null) => {
        const kind = kindOf(filter && filter.kind);
        const r = rarityOf(Nest, filter);
        return `<div data-market-search data-market-row="${kind.id}|${r ? r.id : ''}" class="flex shrink-0 items-center gap-1.5">
        <label class="relative flex min-w-0 flex-1 items-center"><i data-lucide="search" class="hn-ink-2 pointer-events-none absolute left-2 h-4 w-4"></i><span class="sr-only">Hledat v nabídkách</span><input type="search" data-market-q value="${esc((filter && filter.q) || '')}" maxlength="${Q_MAX}" placeholder="${kind.find}" enterkeyhint="search" autocomplete="off" spellcheck="false" class="hn-soft hn-ink hn-burza-q min-h-[2.25rem] w-full min-w-0 rounded-xl pl-7 pr-2 text-[12.5px] font-bold"></label>
        ${rarityHtml(Nest, filter)}<label data-market-afford-label class="hn-soft hn-ink flex min-h-[2.25rem] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2 text-[11px] font-black leading-tight"><input type="checkbox" data-market-afford ${filter && filter.afford ? 'checked' : ''} class="hn-burza-check h-4 w-4 shrink-0"><span class="max-w-[5.5rem]">Jen co si můžu dovolit</span></label>
    </div>`;
    };

    return {
        EGG_RARITY, EMPTY, KINDS, KIND_WORDS, Q_MAX, SURPRISE_WORDS, active, affordable, any, cleanPick, cleanQ, clsOf, emptyText, filterRows, findOf, fold,
        kindFits, kindOf, kindsHtml, matches, queryOf, rarities, rarityHtml, rarityOf, rowHtml, rowMatches, stylesOf, walletOf, words
    };
});
