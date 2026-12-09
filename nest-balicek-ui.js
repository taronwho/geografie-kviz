// Hnízdo: balíček od Mudrlanta (druh dárku 'balicek', blok 64, docs/sovicka/34b-mudrlant.md), část ovladače nest-ui.js. Okno
// rozbalení po přijetí v Burze › Kamarádi › Dárky (balíček se vrtí, klepnutím se otevře a věci postupně vyskočí; bez pohybu,
// když si to hráč přeje) a části skládačky balíčku v okně Od Mudrlanta (peříčka, předměty po skupinách, počet, Překvapení).
// Výběr předmětů (pickerHtml, pickAdd, pickDel) sdílí skládačka balíčku i cena na Burze (Vystavit v nest-burza-ui.js a Burza
// v okně Od Mudrlanta): kterýkoli předmět z ITEMS, select po skupinách, počet, +, dlaždice vybraných věcí (klepnutím pryč).
// Čisté funkce vracejí HTML; obsluhu klepnutí mají nest-burza-ui.js a nest-mudrlant-ui.js. Žádné inline styly (CSP): pořadí
// vyskakování dělá CSS (:nth-child v src/input.css). Blok 67: v balíčku můžou být i vejce, karty a balíčky karet (záložky skládačky
// Věci, Vejce, Karty, Balíčky; dlaždice v rozbaleném balíčku kreslí nest-balicky-ui.js extraTiles, víc než 12 dlaždic = hustší mřížka).
// Blok 68: balíček věcí od Mudrlanta i na Burze; po koupi či vyhrané dražbě stejné okno rozbalení s vlastním nadpisem (u.head),
// obsah balíčku bez překvapení v Koupit? a Přihodit jako malé dlaždice (contentsHtml), na Burze v náhledu místo názvu zaškrtávátko
// Balíček překvapení s větou (market v previewHtml) a Překvapení (náhodný obsah) jen ikonou, aby se okno vešlo i na 360×640.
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

    // Kolik dlaždic se vejde po 4 s názvem; víc (až 26: peříčka, 12 předmětů, 5 vajec, 5 karet, 3 balíčky karet) jde po 6 bez názvů
    const TILES_ROOMY = 12;
    // h = { esc, img, feather, BTN, BTN_SOFT, Nest, BalickyUi, thumb, cardThumb }; u = { box, got, note, open, head (nadpis zavřeného balíčku,
    // jinak Mudrlant ti posílá balíček) }
    const unwrapHtml = (h, u) => {
        const { esc, img, Nest } = h;
        const note = u.note ? `<p data-box-note class="hn-ink-2 wrap-anywhere px-1 text-center text-[12.5px] font-semibold italic leading-snug">„${esc(u.note)}“</p>` : '';
        if (!u.open) {
            return `<div data-box-unwrap="shut" class="flex flex-col items-center gap-3 py-2">
                <button type="button" data-box-open aria-label="Rozbalit balíček" class="hn-box-glow relative flex h-44 w-44 items-center justify-center rounded-full">${img(ART, 'hn-box-shut h-36 w-36 object-contain drop-shadow-lg')}</button>
                <p data-box-head class="hn-ink text-center text-[15px] font-black leading-tight">${esc(u.head || 'Mudrlant ti posílá balíček')}</p>
                ${note}
                <p class="hn-ink-2 text-center text-[12.5px] font-semibold">Klepni na něj a rozbal ho.</p>
                <button type="button" data-box-open class="${h.BTN} w-full"><i data-lucide="sparkles" class="h-4 w-4"></i>Rozbalit</button>
            </div>`;
        }
        const tiles = tilesOf(Nest, u.got);
        const f = (u.got && u.got.f) || 0;
        const got = u.got || {};
        const extra = ((got.e || []).length + (got.k || []).length + (got.p || []).length);
        const dense = (f ? 1 : 0) + tiles.length + extra > TILES_ROOMY;
        // Hustá mřížka: název jen pro čtečku (dlaždice by se nevešly bez posouvání)
        const tile = (art, n, name, attrs) => `<li ${attrs} class="hn-box-tile hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 ${dense ? 'py-1' : 'pb-1 pt-1.5'}">
            <span class="relative flex h-9 w-9 items-center justify-center">${art}<span class="hn-chip absolute -right-2 -top-1 rounded-full px-1 text-[10px] font-black tabular-nums">${n}×</span></span>
            <span class="${dense ? 'sr-only' : 'hn-ink wrap-anywhere w-full text-center text-[10px] font-bold leading-tight'}">${esc(name)}</span></li>`;
        const list = [
            ...(f ? [tile(h.feather('h-8 w-8'), f, 'Peříčka', 'data-box-tile="f"')] : []),
            ...tiles.map(t => tile(img(t.art, 'h-9 w-9 object-contain'), t.n, t.name, `data-box-tile="${esc(t.id)}"`)),
            ...(h.BalickyUi && extra ? h.BalickyUi.extraTiles(h, got, tile) : [])
        ];
        const items = Object.fromEntries(tiles.map(t => [t.id, t.n]));
        const text = Nest.boxText({ f, i: items, e: got.e || [], k: got.k || [], p: got.p || [] });
        const where = h.BalickyUi && extra ? h.BalickyUi.whereText(got, tiles.length > 0 || f > 0) : 'Všechno je v zásobě Hnízda.';
        return `<div data-box-unwrap="open" class="flex flex-col gap-2">
            <div class="flex items-center gap-2.5">${img(ART, 'hn-box-burst h-14 w-14 shrink-0 object-contain')}<span class="min-w-0"><span class="hn-ink block text-[15px] font-black leading-tight">Uvnitř bylo</span><span class="hn-ink-2 block text-[12px] font-semibold leading-snug">${esc(text || 'Nic')}</span></span></div>
            <ul data-box-tiles ${dense ? 'data-box-dense ' : ''}class="grid ${dense ? 'grid-cols-6 gap-1' : 'grid-cols-4 gap-1.5'}">${list.join('')}</ul>
            ${changed(u.box, u.got) ? '<p data-box-changed class="hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug">Co se z jídla a péče nevešlo do zásoby, je proměněné na peříčka.</p>' : ''}
            <p data-box-where class="hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug">${esc(where)}</p>
            <button type="button" data-box-done class="${h.BTN} w-full"><i data-lucide="check" class="h-4 w-4"></i>Hotovo</button>
        </div>`;
    };

    // Náhled balíčku v okně Od Mudrlanta a v přehledu
    const thumbHtml = (h, cls) => h.img(ART, `${cls} object-contain`);

    // Obsah balíčku bez překvapení v Koupit? a Přihodit (blok 68): malé dlaždice jako po rozbalení, název jen pro čtečku. box = Nest.boxOf,
    // mid = id nabídky (karta pod klíčem jako po koupi, Nest.boxCardKey); h jako u unwrapHtml
    const contentsHtml = (h, box, mid) => {
        if (!box) return '';
        const { esc, img, Nest } = h;
        const tile = (art, n, name, attrs) => `<li ${attrs} class="hn-panel flex min-w-0 items-center justify-center rounded-lg py-1"><span class="relative flex h-9 w-9 items-center justify-center">${art}<span class="hn-chip absolute -right-2 -top-1 rounded-full px-1 text-[9.5px] font-black tabular-nums">${n}×</span></span><span class="sr-only">${esc(name)}</span></li>`;
        const got = { e: box.e.map(c => ({ c })), k: box.k.map((card, n) => ({ key: Nest.boxCardKey(mid, n), card })), p: box.p.map((t, n) => ({ key: `${t}-${n}`, t })) };
        const list = [
            ...(box.f ? [tile(h.feather('h-8 w-8'), box.f, 'Peříčka', 'data-box-tile="f"')] : []),
            ...tilesOf(Nest, box).map(t => tile(img(t.art, 'h-9 w-9 object-contain'), t.n, t.name, `data-box-tile="${esc(t.id)}"`)),
            ...(h.BalickyUi ? h.BalickyUi.extraTiles(h, got, tile) : [])
        ];
        return `<ul data-box-contents aria-label="Uvnitř: ${esc(Nest.boxText(box))}" class="grid grid-cols-7 gap-1">${list.join('')}</ul>`;
    };

    // Výběr předmětů ze všech ITEMS. c = { key: předpona atributů data-<key>- a id, items: { id: počet }, item: vybraný v selectu,
    // n: počet kusů, nMax, kindsMax, lead: HTML před selectem (peříčka), hint: nápověda, když nic není vybrané, add a clear: popisky }.
    // Atributy: data-<key>-item (select), -n (počet), -add (+), -items (dlaždice), -del="<id>" (odebrat), -clear (vše pryč), -hint
    const pickerHtml = (h, c) => {
        const { esc, img, Nest } = h;
        const k = c.key;
        const ids = Nest.ITEM_IDS || Object.keys(Nest.ITEMS);
        const item = Nest.ITEMS[c.item] ? c.item : ids[0];
        const groups = GROUPS.map(([, label, test]) => {
            const list = ids.filter(id => test(Nest.ITEMS[id]));
            return list.length ? `<optgroup label="${esc(label)}">${list.map(id => `<option value="${esc(id)}"${id === item ? ' selected' : ''}>${esc(Nest.ITEMS[id].name)}</option>`).join('')}</optgroup>` : '';
        }).join('');
        const kinds = Object.keys(c.items).filter(id => c.items[id]);
        const full = kinds.length >= c.kindsMax && !c.items[item];
        const wide = c.nMax > 99 ? 'w-[3.6rem]' : 'w-[3rem]';
        const chip = (id) => `<button type="button" data-${k}-del="${esc(id)}" aria-label="Odebrat: ${esc(nameOf(Nest, id))} ${c.items[id]}×" class="hn-panel relative flex h-9 min-w-0 items-center justify-center rounded-lg">${img(Nest.itemArt(id), 'h-6 w-6 object-contain')}<span class="hn-chip absolute -right-1 -top-1.5 rounded-full px-1 text-[9.5px] font-black tabular-nums">${c.items[id]}</span></button>`;
        return `<div class="flex items-center gap-1">
                ${c.lead || ''}<select id="${k}-item" data-${k}-item aria-label="Předmět" class="${h.SEL} flex-1">${groups}</select>
                <input id="${k}-n" data-${k}-n type="number" inputmode="numeric" min="1" max="${c.nMax}" step="1" value="${c.n || 1}" aria-label="Počet kusů" class="${h.INPUT} ${wide} shrink-0 text-center tabular-nums">
                <button type="button" data-${k}-add ${full ? 'disabled' : ''} aria-label="${esc(c.add || 'Přidat')}" class="hn-disc flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="plus" class="h-5 w-5"></i></button>
            </div>
            <div data-${k}-items class="grid grid-cols-7 gap-1">${kinds.map(chip).join('')}${kinds.length ? `<button type="button" data-${k}-clear aria-label="${esc(c.clear || 'Odebrat všechno')}" class="hn-disc flex h-9 min-w-0 items-center justify-center rounded-lg"><i data-lucide="x" class="h-4 w-4"></i></button>` : ''}</div>
            ${kinds.length || !c.hint ? '' : `<p data-${k}-hint class="hn-ink-2 px-1 text-[11px] font-semibold leading-snug">${esc(c.hint)}</p>`}`;
    };
    // Přidat n kusů předmětu: { items, item, n, error } (nad kindsMax druhů chyba s českou větou, počet nejvýš nMax)
    const pickAdd = (Nest, items, rawId, rawN, kindsMax, nMax, word = 'V ceně') => {
        const id = Nest.ITEMS[rawId] ? rawId : (Nest.ITEM_IDS || Object.keys(Nest.ITEMS))[0];
        const n = Math.max(1, Math.min(nMax, Math.floor(Number(rawN) || 1)));
        const kinds = Object.keys(items).filter(k => items[k]);
        if (!items[id] && kinds.length >= kindsMax) return { items, item: id, n, error: `${word} je nejvýš ${kindsMax} ${kindsMax < 5 ? 'druhy' : 'druhů'} předmětů.` };
        return { items: { ...items, [id]: Math.min(nMax, (items[id] || 0) + n) }, item: id, n, error: '' };
    };
    const pickDel = (items, id) => { const out = { ...items }; delete out[id]; return out; };

    // Skládačka balíčku (okno Od Mudrlanta › Dárek › Balíček). f = { box: { f, i }, item, n }; h = { esc, img, feather, Nest, SEL, INPUT, BTN_SOFT }
    const composerHtml = (h, f) => `<div data-box-composer class="flex flex-col gap-1">
            ${pickerHtml(h, {
        key: 'box', items: f.box.i, item: f.item, n: f.n, nMax: h.Nest.BOX_N_MAX, kindsMax: h.Nest.BOX_KINDS_MAX, add: 'Přidat do balíčku', clear: 'Vyprázdnit balíček',
        hint: 'Vyber předmět a počet, pak +. Klepnutím na věc ji z balíčku zase odebereš.',
        lead: `<label class="hn-ink flex shrink-0 items-center gap-0.5">${h.feather('h-5 w-5')}<input id="box-f" data-box-f type="number" inputmode="numeric" min="0" max="${h.Nest.BOX_F_MAX}" step="5" value="${f.box.f || 0}" aria-label="Peříčka" class="${h.INPUT} w-[4.3rem] text-center tabular-nums"></label>`
    })}
        </div>`;
    // Náhled nad skládačkou: obrázek, název, obsah slovy a tlačítko Překvapení (náhodný obsah). Na Burze (blok 68) market = { head, foot }:
    // místo názvu zaškrtávátko (head), pod obsahem věta (foot) a Překvapení jen ikonou (dvě různá „překvapení“ vedle sebe by mátla)
    const previewHtml = (h, box, title = '', market = null) => {
        const text = box ? h.Nest.boxText(box) : '';
        const head = market ? market.head : `<span data-box-title class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${h.esc(title || 'Balíček od Mudrlanta')}</span>`;
        const random = market ? `<button type="button" data-box-surprise aria-label="Překvapení: náhodný obsah" title="Překvapení: náhodný obsah" class="${h.BTN_SOFT} !min-h-[2.25rem] !w-10 shrink-0 !px-0"><i data-lucide="sparkles" class="h-4 w-4"></i></button>`
            : `<button type="button" data-box-surprise class="${h.BTN_SOFT} !min-h-[2.25rem] shrink-0 !px-2 !text-[12px]"><i data-lucide="sparkles" class="h-4 w-4"></i>Překvapení</button>`;
        return `<div data-mudr-preview="balicek" class="hn-panel flex items-center gap-2.5 rounded-2xl p-1.5">${thumbHtml(h, 'h-14 w-14 shrink-0')}<span class="min-w-0 flex-1">${head}<span data-box-text class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${h.esc(text || 'Zatím prázdný')}</span>${market ? market.foot : ''}</span>
            ${random}</div>`;
    };
    // Záložky skládačky (blok 67): Věci (peříčka a předměty), Vejce, Karty, Balíčky karet, každá s počtem. box = { f, i, e, k, p }
    const BOX_TABS = [['i', 'Věci'], ['e', 'Vejce'], ['k', 'Karty'], ['p', 'Balíčky']];
    const tabCount = (box, id) => (id === 'i' ? Object.keys(box.i || {}).length + (box.f ? 1 : 0) : (box[id] || []).length);
    const tabsHtml = (h, box, tab) => `<div role="group" aria-label="Obsah balíčku" class="hn-tabs grid shrink-0 grid-cols-4 gap-0.5 rounded-xl p-0.5">${BOX_TABS.map(([id, label]) => {
        const n = tabCount(box, id);
        return `<button type="button" data-box-tab="${id}" aria-pressed="${tab === id}" class="${tab === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2rem] rounded-lg px-0.5 text-[11.5px] font-black">${label}${n ? ` <span class="tabular-nums">${n}</span>` : ''}</button>`;
    }).join('')}</div>`;
    // Řádek Přidat: náhled (pic), název a podrobnost, tlačítko + (data-box-add-<key>, vypnuté, když je plno)
    const addRowHtml = (h, c) => `<div data-box-add-row="${c.key}" class="hn-panel flex items-center gap-2 rounded-2xl p-1">${c.pic}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[12.5px] font-black leading-tight">${h.esc(c.title)}</span><span class="hn-ink-2 block wrap-anywhere text-[10.5px] font-semibold leading-tight">${h.esc(c.sub)}</span></span>
            <button type="button" data-box-add-${c.key} ${c.full ? 'disabled' : ''} aria-label="${h.esc(c.label)}" class="hn-disc flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="plus" class="h-5 w-5"></i></button></div>`;
    // Vybraná vejce, karty či balíčky karet: dlaždice, klepnutím pryč (data-box-del-<key>="<pořadí>"); list = [{ art, name }]
    const chosenHtml = (h, key, list, hint) => (list.length
        ? `<div data-box-chosen="${key}" class="grid grid-cols-7 gap-1">${list.map((x, n) => `<button type="button" data-box-del-${key}="${n}" aria-label="Odebrat: ${h.esc(x.name)}" class="hn-panel relative flex h-10 min-w-0 items-center justify-center rounded-lg">${x.art}</button>`).join('')}</div>`
        : `<p data-box-chosen-hint="${key}" class="hn-ink-2 px-1 text-[11px] font-semibold leading-snug">${h.esc(hint)}</p>`);
    // Přidat do e, k či p (nejvýš max kusů); vrací nový stav skládačky nebo s chybou
    const addTo = (f, key, value, max, word) => {
        const list = f.box[key] || [];
        if (list.length >= max) return { ...f, error: `V balíčku je nejvýš ${max} ${word}.` };
        return { ...f, error: '', box: { ...f.box, [key]: [...list, value] } };
    };
    const delFrom = (f, key, n) => ({ ...f, error: '', box: { ...f.box, [key]: (f.box[key] || []).filter((x, i) => i !== n) } });
    // Úprava balíčku po klepnutí či psaní (vrací nový { box, item, n } nebo { ..., error })
    const addItem = (Nest, f) => {
        const r = pickAdd(Nest, f.box.i, f.item, f.n, Nest.BOX_KINDS_MAX, Nest.BOX_N_MAX, 'V balíčku');
        if (r.error) return { ...f, error: r.error };
        return { ...f, item: r.item, n: r.n, error: '', box: { ...f.box, i: r.items } };
    };
    const delItem = (f, id) => ({ ...f, error: '', box: { ...f.box, i: pickDel(f.box.i, id) } });
    const setFeathers = (Nest, f, value) => ({ ...f, box: { ...f.box, f: Math.max(0, Math.min(Nest.BOX_F_MAX, Math.floor(Number(value) || 0))) } });

    return {
        ART, BOX_TABS, GROUPS, TILES_ROOMY, groupOf, tilesOf, changed, unwrapHtml, thumbHtml, contentsHtml, composerHtml, previewHtml, addItem, delItem, setFeathers, pickerHtml, pickAdd, pickDel,
        tabsHtml, addRowHtml, chosenHtml, addTo, delFrom
    };
});
