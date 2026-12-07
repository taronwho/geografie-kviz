// Hnízdo: balíček od Mudrlanta (druh dárku 'balicek', blok 64, docs/sovicka/34b-mudrlant.md), část ovladače nest-ui.js. Okno
// rozbalení po přijetí v Burze › Kamarádi › Dárky (balíček se vrtí, klepnutím se otevře a věci postupně vyskočí; bez pohybu,
// když si to hráč přeje) a části skládačky balíčku v okně Od Mudrlanta (peříčka, předměty po skupinách, počet, Překvapení).
// Čisté funkce vracejí HTML; obsluhu klepnutí mají nest-burza-ui.js a nest-mudrlant-ui.js. Žádné inline styly (CSP): pořadí
// vyskakování dělá CSS (:nth-child v src/input.css).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBalicekUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const ART = 'icons/hnizdo/darek-od-sovy.webp';
    // Skupiny předmětů ve výběru správce (podle ITEMS v nest.js: tier a potřeba)
    const GROUPS = [
        ['jidlo', 'Jídlo', (t) => t.tier === 'basic' && t.need === 'hlad'],
        ['pece', 'Péče a hračky', (t) => t.tier === 'basic' && t.need !== 'hlad'],
        ['leky', 'Léky', (t) => t.tier === 'lek'],
        ['vitaminy', 'Vitamíny a posilovače', (t) => t.tier === 'better'],
        ['vybava', 'Výbava', (t) => t.tier === 'vybava'],
        ['vyzdoba', 'Výzdoba', (t) => t.tier === 'deco'],
        ['material', 'Materiál', (t) => t.tier === 'mat']
    ];
    const groupOf = (item) => { const g = GROUPS.find(([, , test]) => item && test(item)); return g ? g[0] : ''; };
    const nameOf = (Nest, id) => (Nest.ITEMS[id] ? Nest.ITEMS[id].name : id);
    // Co z balíčku opravdu přišlo (got z Nest.giftBoxIn: základní věci nad zásobu se mění v peříčka), v pořadí balíčku
    const tilesOf = (Nest, got) => Object.entries((got && got.i) || {}).filter(([id, n]) => Nest.ITEMS[id] && n > 0).map(([id, n]) => ({ id, n, name: nameOf(Nest, id), art: Nest.itemArt(id) }));
    const changed = (box, got) => Boolean(box && got) && (got.f || 0) > (box.f || 0);

    // h = { esc, img, feather, BTN, BTN_SOFT, Nest }; u = { box, got, note, open }
    const unwrapHtml = (h, u) => {
        const { esc, img, Nest } = h;
        const note = u.note ? `<p data-box-note class="hn-ink-2 wrap-anywhere px-1 text-center text-[12.5px] font-semibold italic leading-snug">„${esc(u.note)}“</p>` : '';
        if (!u.open) {
            return `<div data-box-unwrap="shut" class="flex flex-col items-center gap-3 py-2">
                <button type="button" data-box-open aria-label="Rozbalit balíček" class="hn-box-glow relative flex h-44 w-44 items-center justify-center rounded-full">${img(ART, 'hn-box-shut h-36 w-36 object-contain drop-shadow-lg')}</button>
                <p class="hn-ink text-center text-[15px] font-black leading-tight">Mudrlant ti posílá balíček</p>
                ${note}
                <p class="hn-ink-2 text-center text-[12.5px] font-semibold">Klepni na něj a rozbal ho.</p>
                <button type="button" data-box-open class="${h.BTN} w-full"><i data-lucide="sparkles" class="h-4 w-4"></i>Rozbalit</button>
            </div>`;
        }
        const tiles = tilesOf(Nest, u.got);
        const f = (u.got && u.got.f) || 0;
        const tile = (art, n, name, attrs) => `<li ${attrs} class="hn-box-tile hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1.5">
            <span class="relative flex h-9 w-9 items-center justify-center">${art}<span class="hn-chip absolute -right-2 -top-1 rounded-full px-1 text-[10px] font-black tabular-nums">${n}×</span></span>
            <span class="hn-ink wrap-anywhere w-full text-center text-[10px] font-bold leading-tight">${esc(name)}</span></li>`;
        const list = [
            ...(f ? [tile(h.feather('h-8 w-8'), f, 'Peříčka', 'data-box-tile="f"')] : []),
            ...tiles.map(t => tile(img(t.art, 'h-9 w-9 object-contain'), t.n, t.name, `data-box-tile="${esc(t.id)}"`))
        ];
        return `<div data-box-unwrap="open" class="flex flex-col gap-2">
            <div class="flex items-center gap-2.5">${img(ART, 'hn-box-burst h-14 w-14 shrink-0 object-contain')}<span class="min-w-0"><span class="hn-ink block text-[15px] font-black leading-tight">Uvnitř bylo</span><span class="hn-ink-2 block text-[12px] font-semibold leading-snug">${esc(Nest.boxText({ f, i: Object.fromEntries(tiles.map(t => [t.id, t.n])) }) || 'Nic')}</span></span></div>
            <ul data-box-tiles class="grid grid-cols-4 gap-1.5">${list.join('')}</ul>
            ${changed(u.box, u.got) ? '<p data-box-changed class="hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug">Co se z jídla a péče nevešlo do zásoby, je proměněné na peříčka.</p>' : ''}
            <p class="hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug">Všechno je v zásobě Hnízda.</p>
            <button type="button" data-box-done class="${h.BTN} w-full"><i data-lucide="check" class="h-4 w-4"></i>Hotovo</button>
        </div>`;
    };

    // Náhled balíčku v okně Od Mudrlanta a v přehledu
    const thumbHtml = (h, cls) => h.img(ART, `${cls} object-contain`);

    // Skládačka balíčku (okno Od Mudrlanta › Dárek › Balíček). f = { box: { f, i }, item, n }; h = { esc, img, feather, Nest, SEL, INPUT, BTN_SOFT }
    const composerHtml = (h, f) => {
        const { esc, img, Nest } = h;
        const ids = Nest.ITEM_IDS || Object.keys(Nest.ITEMS);
        const item = Nest.ITEMS[f.item] ? f.item : ids[0];
        const groups = GROUPS.map(([, label, test]) => {
            const list = ids.filter(id => test(Nest.ITEMS[id]));
            return list.length ? `<optgroup label="${esc(label)}">${list.map(id => `<option value="${esc(id)}"${id === item ? ' selected' : ''}>${esc(Nest.ITEMS[id].name)}</option>`).join('')}</optgroup>` : '';
        }).join('');
        const kinds = Object.keys(f.box.i);
        const full = kinds.length >= Nest.BOX_KINDS_MAX && !f.box.i[item];
        const chip = (id) => `<button type="button" data-box-del="${esc(id)}" aria-label="Odebrat: ${esc(nameOf(Nest, id))} ${f.box.i[id]}×" class="hn-panel relative flex h-9 min-w-0 items-center justify-center rounded-lg">${img(Nest.itemArt(id), 'h-6 w-6 object-contain')}<span class="hn-chip absolute -right-1 -top-1.5 rounded-full px-1 text-[9.5px] font-black tabular-nums">${f.box.i[id]}</span></button>`;
        return `<div data-box-composer class="flex flex-col gap-1">
            <div class="flex items-center gap-1">
                <label class="hn-ink flex shrink-0 items-center gap-0.5">${h.feather('h-5 w-5')}<input id="box-f" data-box-f type="number" inputmode="numeric" min="0" max="${Nest.BOX_F_MAX}" step="5" value="${f.box.f || 0}" aria-label="Peříčka" class="${h.INPUT} w-[4.3rem] text-center tabular-nums"></label>
                <select id="box-item" data-box-item aria-label="Předmět" class="${h.SEL} flex-1">${groups}</select>
                <input id="box-n" data-box-n type="number" inputmode="numeric" min="1" max="${Nest.BOX_N_MAX}" step="1" value="${f.n || 1}" aria-label="Počet kusů" class="${h.INPUT} w-[3rem] shrink-0 text-center tabular-nums">
                <button type="button" data-box-add ${full ? 'disabled' : ''} aria-label="Přidat do balíčku" class="hn-disc flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="plus" class="h-5 w-5"></i></button>
            </div>
            <div data-box-items class="grid grid-cols-7 gap-1">${kinds.map(chip).join('')}${kinds.length ? '<button type="button" data-box-clear aria-label="Vyprázdnit balíček" class="hn-disc flex h-9 min-w-0 items-center justify-center rounded-lg"><i data-lucide="x" class="h-4 w-4"></i></button>' : ''}</div>
            ${kinds.length ? '' : '<p data-box-hint class="hn-ink-2 px-1 text-[11px] font-semibold leading-snug">Vyber předmět a počet, pak +. Klepnutím na věc ji z balíčku zase odebereš.</p>'}
        </div>`;
    };
    // Náhled nad skládačkou: obrázek, obsah slovy a tlačítko Překvapení
    const previewHtml = (h, box) => {
        const text = box ? h.Nest.boxText(box) : '';
        return `<div data-mudr-preview="balicek" class="hn-panel flex items-center gap-2.5 rounded-2xl p-1.5">${thumbHtml(h, 'h-14 w-14 shrink-0')}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">Balíček od Mudrlanta</span><span data-box-text class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${h.esc(text || 'Zatím prázdný')}</span></span>
            <button type="button" data-box-surprise class="${h.BTN_SOFT} !min-h-[2.25rem] shrink-0 !px-2 !text-[12px]"><i data-lucide="sparkles" class="h-4 w-4"></i>Překvapení</button></div>`;
    };
    // Úprava balíčku po klepnutí či psaní (vrací nový { box, item, n } nebo { ..., error })
    const addItem = (Nest, f) => {
        const id = Nest.ITEMS[f.item] ? f.item : (Nest.ITEM_IDS || Object.keys(Nest.ITEMS))[0];
        const n = Math.max(1, Math.min(Nest.BOX_N_MAX, Math.floor(Number(f.n) || 1)));
        if (!f.box.i[id] && Object.keys(f.box.i).length >= Nest.BOX_KINDS_MAX) return { ...f, error: `V balíčku je nejvýš ${Nest.BOX_KINDS_MAX} druhů předmětů.` };
        return { ...f, item: id, n, error: '', box: { ...f.box, i: { ...f.box.i, [id]: Math.min(Nest.BOX_N_MAX, (f.box.i[id] || 0) + n) } } };
    };
    const delItem = (f, id) => { const i = { ...f.box.i }; delete i[id]; return { ...f, error: '', box: { ...f.box, i } }; };
    const setFeathers = (Nest, f, value) => ({ ...f, box: { ...f.box, f: Math.max(0, Math.min(Nest.BOX_F_MAX, Math.floor(Number(value) || 0))) } });

    return { ART, GROUPS, groupOf, tilesOf, changed, unwrapHtml, thumbHtml, composerHtml, previewHtml, addItem, delItem, setFeathers };
});
