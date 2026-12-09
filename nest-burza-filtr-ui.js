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
    // Dotaz pro server (nest_market_find p_find): { q: true, sp, eg, i, k, pt, bs } a { af: zásoba }; null = bez filtru
    const queryOf = (Nest, state, filter) => {
        const find = filter && filter.q ? findOf(Nest, filter.q) : null;
        const afford = Boolean(filter && filter.afford);
        if (!find && !afford) return null;
        return { ...(find ? { q: true, ...find } : {}), ...(afford ? { af: walletOf(Nest, state) } : {}) };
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
    // Stránka ze starší databáze: filtr jen nad tím, co server poslal
    const filterRows = (Nest, state, rows, filter) => {
        const find = filter && filter.q ? findOf(Nest, filter.q) : null;
        return (rows || []).filter(row => (!find || rowMatches(Nest, row, find)) && (!(filter && filter.afford) || affordable(Nest, state, row)));
    };
    const active = (filter) => Boolean(filter && (words(filter.q).length || filter.afford));
    // Řádek nad seznamem: hledání a zaškrtávátko Jen co si můžu dovolit
    const rowHtml = (filter) => `<div data-market-search class="flex shrink-0 items-center gap-1.5">
        <label class="relative flex min-w-0 flex-1 items-center"><i data-lucide="search" class="hn-ink-2 pointer-events-none absolute left-2 h-4 w-4"></i><span class="sr-only">Hledat v nabídkách</span><input type="search" data-market-q value="${esc((filter && filter.q) || '')}" maxlength="${Q_MAX}" placeholder="Hledat tvora nebo věc" enterkeyhint="search" autocomplete="off" spellcheck="false" class="hn-soft hn-ink hn-burza-q min-h-[2.25rem] w-full min-w-0 rounded-xl pl-7 pr-2 text-[12.5px] font-bold"></label>
        <label data-market-afford-label class="hn-soft hn-ink flex min-h-[2.25rem] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2 text-[11px] font-black leading-tight"><input type="checkbox" data-market-afford ${filter && filter.afford ? 'checked' : ''} class="hn-burza-check h-4 w-4 shrink-0"><span class="max-w-[5.5rem]">Jen co si můžu dovolit</span></label>
    </div>`;
    const EMPTY = 'Nic tomu neodpovídá.';

    return { EMPTY, KIND_WORDS, Q_MAX, SURPRISE_WORDS, active, affordable, cleanQ, filterRows, findOf, fold, matches, queryOf, rowHtml, rowMatches, walletOf, words };
});
