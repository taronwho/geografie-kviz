// Karta Hraj dál na záložce Dnes (přání hráče 22. 12. 2026, docs/sovicka/87-dnes-hraj-dal.md): místo prázdného místa mezi řádkem
// Všechny hry a bannerem Hnízda velký obrázek s Mudrlantem, který láká hrát dál jen pro radost (bez odměny). Vede na záložku Hrát
// (volná hra), Soupeři (výzvy, Dobývání, turnaje) nebo rovnou do Karetního duelu. Karty se střídají při každém příchodu na Dnes
// (obrázky dokola), překreslení zobrazené záložky (doplněná data) kartu nemění. Bez záložky Soupeři (bez Supabase) jen karty na Hrát,
// karta duelu jen tomu, kdo má jeho dlaždici.
// Kartu skládá dnes-ui.js (ctx.hrajDal) až po dohrání všech her dne a ukáže ji, jen když se vejde do volného místa a banner Hnízda kvůli ní nezmenší.
// app.js volá create(ctx), načítá se v index.html před app.js. Žádné inline styly (CSP), obrázky docs/obrazky/96-dnes-hraj-dal.md.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create, ...create.statics };
    else root.MudrlantDnesHrajDal = { create, ...create.statics };
})(typeof self !== 'undefined' ? self : this, (() => {
    // Poslední ukázaná karta (jen v zařízení): { v: 1, last: '<id karty>' }
    const KEY = 'mudrlant.hrajDal';
    // Karty v pořadí střídání: Hrát a Soupeři napřeskáčku, poslední dvě na Soupeře. Duel (duel: true) není vedle Souboje, protože má
    // stejný les. pos = výřez obrázku 4 : 3 (object-position), ať Mudrlant zůstane celý na široké kartě (360×640)
    // i na vysoké (412×915). Text je vlevo dole, kde má obrázek klidný les
    const CARDS = [
        { id: 'karty', tab: 'hrat', art: 'icons/dnes/hraj-karty.webp', pos: 'object-[80%_35%]', label: 'Volná hra', title: 'Hraj dál jen tak', text: 'Otázky ze všech témat, jen pro radost', cta: 'Hrát' },
        { id: 'duel', tab: 'souperi', duel: true, art: 'icons/dnes/souperi-duel.webp', pos: 'object-[82%_52%]', label: 'Soupeři', title: 'Karetní duel', text: 'Karetní hra s tvory', cta: 'Hrát' },
        { id: 'houpacka', tab: 'hrat', art: 'icons/dnes/hraj-houpacka.webp', pos: 'object-[85%_45%]', label: 'Volná hra', title: 'Ještě chvilku?', text: 'Vyber si téma nebo režim podle nálady', cta: 'Hrát' },
        { id: 'souboj', tab: 'souperi', art: 'icons/dnes/souperi-souboj.webp', pos: 'object-[75%_20%]', label: 'Soupeři', title: 'Přátelský souboj', text: 'Změř síly s přáteli nebo s kýmkoli', cta: 'Vyzvat' },
        { id: 'mapa', tab: 'souperi', art: 'icons/dnes/souperi-mapa.webp', pos: 'object-[90%_65%]', label: 'Soupeři', title: 'Dobývání a turnaje', text: 'Zahraj si s ostatními, jen tak pro radost', cta: 'Hrát' }
    ];
    // Karty, které jdou ukázat (bez záložky Soupeři jen Hrát, duel jen s jeho dlaždicí)
    const pool = (multi, duel = false) => CARDS.filter(card => (multi || card.tab !== 'souperi') && (duel || !card.duel));
    // Další karta po té naposledy ukázané (neznámá nebo žádná: první v pořadí)
    const nextCard = (last, multi, duel = false) => {
        const list = pool(multi, duel);
        const at = list.findIndex(card => card.id === last);
        return list[(at + 1) % list.length];
    };
    const parse = (raw) => ({ v: 1, last: raw && typeof raw === 'object' && typeof raw.last === 'string' ? raw.last : '' });
    const statics = { KEY, CARDS, pool, nextCard, parse };

    // ctx: escapeHtml, readJson, writeJson, multi() (záložka Soupeři je v liště), duel() (hráč má dlaždici Karetního duelu), appContent (obsah záložek: karta v něm už je = jen
    //   překreslení, karta zůstane stejná)
    const factory = (ctx) => {
        const esc = ctx.escapeHtml;
        let current = null;
        // Karta pro vykreslení: nová při příchodu na Dnes, stejná při překreslení zobrazené záložky (a když už není k mání,
        // třeba zmizela záložka Soupeři)
        const pick = () => {
            const multi = Boolean(ctx.multi && ctx.multi());
            const duel = Boolean(ctx.duel && ctx.duel());
            const shown = Boolean(ctx.appContent && ctx.appContent.querySelector('#dnes-hraj-dal'));
            if (current && shown && pool(multi, duel).includes(current)) return { card: current, fresh: false };
            current = nextCard(parse(ctx.readJson(KEY)).last, multi, duel);
            ctx.writeJson(KEY, { v: 1, last: current.id });
            return { card: current, fresh: true };
        };
        // Karta přes celé volné místo: obrázek (pomalý pohyb), tmavý přechod zdola a zleva, štítek, nadpis, věta a tlačítko jako
        // na banneru Hnízda. Tmavé pozadí pod obrázkem drží kontrast textu, i když se obrázek ještě nenačetl. Náběh jen u nové karty.
        // Vykreslí se skrytá (hidden): ukáže ji až měření záložky (dnes-ui.js squeeze), když se vejde.
        const html = () => {
            const { card, fresh } = pick();
            const label = `${card.title}: ${card.text}. ${card.cta}`;
            return `
                <button type="button" id="dnes-hraj-dal" data-action="hraj-dal" data-tab="${card.tab}" data-card="${card.id}" aria-label="${esc(label)}" class="hraj-dal${fresh ? ' hraj-dal-in' : ''} hidden relative isolate flex min-h-[9rem] max-h-[30rem] w-full min-w-0 flex-1 basis-0 flex-col justify-end overflow-hidden rounded-[1.25rem] bg-[#1b2210] text-left shadow-md ring-1 ring-slate-200/80 transition-transform active:scale-[0.99] dark:ring-slate-700/70">
                    <img src="${card.art}" alt="" draggable="false" class="hraj-dal-art pointer-events-none absolute inset-0 h-full w-full object-cover ${card.pos}">
                    <span aria-hidden="true" class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121608]/85 via-[#121608]/35 via-40% to-transparent to-65%"></span>
                    <span aria-hidden="true" class="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#121608]/55 via-[#121608]/15 via-35% to-transparent to-60%"></span>
                    <span class="relative flex items-end gap-2 px-3 pb-3">
                        <span class="min-w-0 flex-1">
                            <span class="block text-[10.5px] font-black uppercase leading-tight tracking-[0.12em] text-cream">${esc(card.label)}</span>
                            <span class="block wrap-anywhere text-[19px] font-black leading-tight text-white drop-shadow">${esc(card.title)}</span>
                            <span class="mt-0.5 block wrap-anywhere text-[12.5px] font-bold leading-tight text-white/90 drop-shadow">${esc(card.text)}</span>
                        </span>
                        <span data-hraj-dal-cta class="flex h-[2.125rem] shrink-0 items-center gap-0.5 whitespace-nowrap rounded-xl bg-white pl-3 pr-1.5 text-[13px] font-black text-brand-800 shadow-[0_3px_0_rgba(0,0,0,0.25)]">${esc(card.cta)}<i data-lucide="chevron-right" class="h-4 w-4"></i></span>
                    </span>
                </button>`;
        };
        // Náběh karty proběhne jen jednou: po skončení se třída odebere, ať se nezopakuje, když ji měření záložky schová a znovu ukáže
        if (ctx.appContent) ctx.appContent.addEventListener('animationend', (event) => {
            if (event.target && event.target.id === 'dnes-hraj-dal' && event.animationName === 'hrajDalIn') event.target.classList.remove('hraj-dal-in');
        });
        return { html, pick, current: () => current };
    };
    factory.statics = statics;
    return factory;
})());
