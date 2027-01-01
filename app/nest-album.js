// Hnízdo: barvy tvorů a Album sbírky (docs/SOVICKA.md oddíl 19, album karet oddíl 24). Jen skládání HTML bez stavu a bez DOMu, logiku
// má nest.js (COLORS, album, colorInfo, lookOf), listy alba nest-binder.js; nest-ui.js odsud bere okno Album (karty v kapsách), řádek s barvou v info o tvorovi, kartu Pamlsky v Tržnici
// a jemný třpyt třpytivých barev. Odděleně od nest-ui.js, ať se dá snadno slučovat se změnami obrazovek.
// Bez inline stylů (CSP style-src 'self'): barva vzorku přes data-fx-color (nest-ui.js tint), třpyt a siluety jsou třídy v src/input.css.
(function (root, factory) {
    // Stav modulu (hlídání jiskřiček mimo obrazovku) je jeden pro všechny podoby z create
    const shared = { watcher: null, watched: new Set() };
    const api = factory(root, null, shared);
    // create({ BTN, BTN_SOFT }): totéž API s tlačítky Hnízda; jediná kopie jejich tříd je v nest-ui.js (bez create tlačítka bez tříd)
    api.create = (ctx) => factory(root, ctx, shared);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestAlbum = api;
})(typeof self !== 'undefined' ? self : this, (root, ctx, shared) => {
    'use strict';
    // Hlavní a měkké tlačítko Hnízda dodá nest-ui.js přes create(ctx) (formulář alba, Přidat do alba a Vyjmout z alba u vyjmuté karty)
    const { BTN = '', BTN_SOFT = '' } = ctx || {};
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const Binder = typeof module === 'object' && module.exports ? require('./nest-binder.js') : root.MudrlantNestBinder;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const img = (src, cls, alt = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" draggable="false" loading="lazy" decoding="async">`;
    const SHINY = ['trpytiva', 'vzor'];
    const isShiny = (look) => { const { col } = Nest.parseLook(look); return Boolean(col) && SHINY.includes(Nest.COLORS[col].tier); };
    // Jemný třpyt (5 jiskřiček, src/input.css .hn-spark-0 až 4): jen transform a opacity, při „omezit pohyb“ stojí jako slabé tečky.
    // Jen dospělý (barva se ustálí v dospělosti); ve scéně leží v masce tvora (nest-ui.js liveOwlCut), takže jiskří jen na něm.
    // Mladší tvor, který míří k třpytivé barvě či vzoru (vzhled …~jiskra, Nest.omenOf, oddíl 26), jen občas tajemně zajiskří (dvě
    // jiskřičky, src/input.css .hn-omen-star); nic víc neprozradí
    // Měsíční sova (oddíl 27) jiskří stříbřitě modrobíle (.hn-sparkle-moon), ostatní třpytivé barvy a vzory zlatavě
    const shineOf = (look) => (!isShiny(look) ? '' : Nest.parseLook(look).col === 'mesicni' ? 'moon' : 'gold');
    const sparkle = (look, phase = 5) => (phase >= 5 && isShiny(look)
        ? `<span data-nest-sparkle="${shineOf(look)}" class="hn-sparkle${shineOf(look) === 'moon' ? ' hn-sparkle-moon' : ''} pointer-events-none absolute inset-0" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<span class="hn-spark hn-spark-${i} absolute"></span>`).join('')}</span>`
        : phase >= 2 && phase < 5 && Nest.parseLook(look).omen
            ? '<span data-nest-omen class="pointer-events-none absolute inset-0" aria-hidden="true"><span class="hn-omen-star hn-om0 absolute"></span><span class="hn-omen-star hn-om1 absolute"></span></span>' : '');
    // Prskavka v tlapce dospělého tvora (Nest.SPARKLER, docs/SOVICKA.md oddíl 21): záře na hrotu a jiskřičky rozlétající do všech
    // stran (src/input.css .hn-prsk). Leží mimo masku scény (jiskry létají i mimo obrys), ve stejném boxu jako obrázek tvora, takže
    // se s ním hýbe (pohlazení, poskočení, dýchání). small = jen každá druhá jiskra (Album, řádek na Dnes, sklad). Pozice i vzhled
    // jsou třídy, žádné inline styly (CSP).
    const SPARKS = 20;
    const sparkler = (look, phase = 5, small = false) => {
        if (!Nest.sparklerOf || !Nest.sparklerOf(look, phase)) return '';
        const sp = Nest.parseLook(look).sp;
        const rays = Array.from({ length: SPARKS }, (_, i) => i).filter(i => !small || i % 2 === 0)
            .map(i => `<span class="hn-prsk-ray hn-pr${i} absolute"><span class="hn-prsk-dot absolute"></span></span>`).join('');
        return `<span data-nest-sparkler="${esc(sp)}" class="hn-prsk hn-prsk-${esc(sp)}${small ? ' hn-prsk-sm' : ''} pointer-events-none absolute" aria-hidden="true"><span class="hn-prsk-glow absolute"></span>${rays}</span>`;
    };
    // Jiskřičky mimo obrazovku stojí (třída hn-prsk-off pozastaví animace): nest-ui.js tint() po každém vykreslení předá nové prvky
    const { watched } = shared;
    const watchSparklers = (scope) => {
        if (!scope || !scope.querySelectorAll || !root.IntersectionObserver) return;
        if (!shared.watcher) shared.watcher = new root.IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle('hn-prsk-off', !entry.isIntersecting)));
        const { watcher } = shared;
        // Prvky, které z obrazovky zmizely (nové vykreslení), už se nehlídají
        watched.forEach(el => { if (!el.isConnected) { watcher.unobserve(el); watched.delete(el); } });
        scope.querySelectorAll('[data-nest-sparkler]').forEach(el => { if (!watched.has(el)) { watched.add(el); watcher.observe(el); } });
    };
    const swatch = (col, cls = 'h-3.5 w-3.5') => (col && Nest.COLORS[col].hex
        ? `<span class="hn-swatch inline-block shrink-0 rounded-full ${cls}" data-fx-color="${Nest.COLORS[col].hex}" aria-hidden="true"></span>`
        : `<span class="hn-swatch hn-swatch-orig inline-block shrink-0 rounded-full ${cls}" aria-hidden="true"></span>`);
    const TIER_WORD = { bezne: '', vzacne: 'vzácná barva', trpytiva: 'třpytivá, super vzácná', vzor: 'výjimečný vzor', forma: 'přirozená forma' };
    // Pták ze vzácného vejce (docs/SOVICKA.md oddíl 29): barvy jsou pohádkové, ne skutečné formy
    const FAIRY_WORD = { bezne: 'pohádková barva', vzacne: 'vzácná pohádková barva', trpytiva: 'třpytivá pohádková, super vzácná' };
    // Slovo k ustálené barvě (profil tvora, nest-profile.js): „přirozená forma“, „vzácná pohádková barva“…; běžná barva sovy nic
    const colorWord = (c, info = Nest.colorInfo(c)) => (!info || !info.col ? '' : Nest.isPaintSp(c.sp) && info.col !== 'puvodni' ? FAIRY_WORD[info.tier] || '' : TIER_WORD[info.tier] || '');
    const isShinyTier = (tier) => SHINY.includes(tier);
    // Řádek o barvě v info o tvorovi (Soví les, Hnízdo › Víc): dospělý ustálenou barvu, mladší tajemnou nápovědu, kam to směřuje
    const colorLine = (c) => {
        const info = Nest.colorInfo(c);
        if (!info) return '';
        if (info.col) {
            const extra = Nest.isPaintSp(c.sp) && info.col !== 'puvodni' ? FAIRY_WORD[info.tier] : TIER_WORD[info.tier];
            // Sova (oddíl 27): pod barvou pravdivá věta o její formě (nebo že druh formy nemá, Měsíční je vymyšlená)
            const fact = info.fact ? `<span data-nest-form-fact class="basis-full text-[11.5px] font-semibold leading-snug">${esc(info.fact)}</span>` : '';
            return `<p data-nest-color="${info.col}" class="flex flex-wrap items-center gap-x-1.5 text-[12.5px] font-bold leading-snug text-slate-600 dark:text-slate-300">${swatch(info.col)}<span>Barva: <b class="${SHINY.includes(info.tier) ? 'hn-super-text' : ''}">${esc(Nest.COLORS[info.col].name)}</b>${extra ? ` · ${esc(extra)}` : ''}</span>${fact}</p>`;
        }
        return `<p data-nest-color-hint="${info.lean || ''}" class="flex items-start gap-1.5 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300"><span class="hn-swatch hn-swatch-mystery mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[9px] font-black" aria-hidden="true">?</span><span>${esc(info.text)}</span></p>`;
    };
    // Kategorie Pamlsky v Tržnici (karta Zboží): dva sloupce velkých karet (10 pamlsků od 30. 11. 2026), ať je na první pohled jasné, co pamlsek dělá
    // (cls = třídy tlačítek a nápovědy z nest-ui.js)
    // Dlaždice v Tržnici: počet v zásobě a cena na štítku (old = cena před slevou)
    const shopBits = (feather) => ({
        haveHtml: (bal, id) => (bal.items[id] ? `<span class="hn-shop-have whitespace-nowrap text-[9.5px] font-black leading-none tabular-nums">máš <span data-item-count>${bal.items[id] > 99 ? '99+' : bal.items[id]}</span></span>` : ''),
        priceHtml: (price, old = 0, sign = '') => `<span class="flex items-center gap-x-0.5"><span class="hn-shop-price flex items-center gap-0.5 rounded-full py-0.5 pl-1 ${old ? 'pr-1.5' : 'pr-2'} text-[12.5px] font-black leading-none tabular-nums">${feather(old ? 'h-3.5 w-3.5' : 'h-4 w-4 -my-0.5')}${sign}${price}</span>${old ? `<s data-item-old aria-hidden="true" class="hn-ink-2 text-[10px] font-bold">${old}</s>` : ''}</span>`
    });
    const treatsList = (bal, cls) => {
        const { haveHtml, priceHtml } = shopBits(cls.icon);
        const rows = Nest.TREAT_IDS.map(id => {
            const item = Nest.ITEMS[id];
            const afford = bal.feathers >= item.price;
            const tones = Object.keys(item.tone);
            return `<button type="button" data-action="nest-buy" data-item="${id}" data-treat="${id}" ${afford ? '' : 'aria-disabled="true"'} aria-label="${esc(`${item.name}, ${item.price} peříček. ${item.note} Máš ${bal.items[id] || 0}`)}" class="hn-panel relative flex min-h-[3.6rem] min-w-0 items-center gap-1.5 rounded-2xl px-1.5 py-1 text-left ${afford ? '' : 'hn-shop-poor'}">
                <span class="flex w-10 shrink-0 flex-col items-center justify-center gap-0.5">${img(Nest.itemArt(id), 'hn-shop-art h-10 w-10 object-contain short:h-8 short:w-8')}${haveHtml(bal, id)}</span>
                <span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere hyphens-auto text-[12px] font-black leading-[1.1]" lang="cs">${esc(item.name)}</span><span class="hn-ink-2 mt-0.5 flex flex-wrap items-center gap-x-1 text-[10.5px] font-semibold leading-tight">${tones.map(col => swatch(col, 'h-2.5 w-2.5')).join('')}<span>${esc(item.note.replace(/^Barevný pamlsek: /, ''))}</span></span><span class="mt-1 block">${priceHtml(item.price)}</span></span>
            </button>`;
        }).join('');
        return `${rows}
            <p data-treats-info class="${cls.hint} col-span-2">Stejný pamlsek každý den od mláděte do dospívání tvora skoro jistě zbarví. Vzácné barvy padají spíš tvorům bez pamlsků. Sovám s barevnými formami (puštík, výreček, sova pálená, puštík bělavý) určí formu Kaštanová, Maková a Oříšková.</p>`;
    };
    // Okno Album sbírky jako skutečné sběratelské album (oddíl 24, přání hráče 1. 12. 2026, nest-binder.js): v kapsách listů jsou
    // skutečné karty tvorů hráče v jejich stylu a póze. Jen tvorové, které hráč má (hnízda, pak Soví les); karty tvorů ve Vzpomínkách
    // (vypuštění, odlet, předání) v albu nejsou, vlastní vypuštěné a odletěné jdou rozkliknout ve Vzpomínkách (přání hráče 11. 12. 2026,
    // memoryCard). Neobjevené druhy ani barvy se neukazují ani nepočítají (žádné siluety, žádné „X z Y“), aby každé líhnutí a každá
    // dospělost zůstaly překvapením (přání hráče 30. 11. 2026). Počítadlo Objeveno = druhy a barvy, které už u hráče vyrostly (zůstávají
    // i po odchodu tvora).
    const Cards = Nest.Cards;
    const GROUP_NAMES = ['V hnízdě', 'Venku v krajině'];
    const groupOf = (c) => (!c || !c.hatched || !c.sp ? -1 : Nest.inHome(c) || c.w === 'wait' ? 0 : c.w === 'forest' ? 1 : -1);
    // Karta vzpomínky (okno Vzpomínky): 'd' karta tvora, 'e' karta vejce, '' žádná. Jen vlastní tvor, který odletěl nebo byl vypuštěn
    // do divočiny, a vychladlé vejce s kartou; tvor předaný jinému hráči (dar, výměna, Burza) či do dobrých rukou v Tržnici odnesl
    // své karty s sebou, takže se neotvírá.
    const MEMORY_KEEPS = ['flown', 'wild', 'cooled'];
    const memoryCard = (c) => (!c || c.w !== 'memory' || !MEMORY_KEEPS.includes(c.end) ? '' : c.hatched && c.sp ? 'd' : !c.hatched && c.ke && c.ke.e ? 'e' : '');
    // Styl, který karta tvora nosí (stejně jako nest-card.js styleOf bez přání): nasazený, u mláděte náhled, jinak výchozí podle vzácnosti
    const cardStyle = (c, id) => {
        if (Cards.isStyle(c.card)) return c.card;
        if (!Nest.isAdult(c)) return Cards.previewStyle(id);
        const col = Nest.hasColors(c.sp) && c.col && Nest.COLORS[c.col] ? Nest.COLORS[c.col].tier : 'bezne';
        return Cards.legacyStyle(Nest.rankOf(c), col);
    };
    // Karty v albu v pořadí kapes: { id, ck, style, tier, group }. Karty jednoho tvora leží u sebe jako řada vývoje (oddíl 30): karta
    // vejce, karty fází (holátko až dospívající) a nakonec karta tvora. Vejce s kartou, které se ještě nevylíhlo (doma či ve skladu),
    // je V hnízdě za vylíhnutými tvory; vychladlé vejce je jen ve Vzpomínkách.
    const eggGroupOf = (c) => (!c || c.hatched || !c.ke || !c.ke.e || c.w === 'memory' ? -1 : 0);
    // Jen karty, které hráč opravdu má a už viděl jejich odhalení (přání hráče 13. 12. 2026): karta navíc s v = 1, karta tvora až po
    // prvním odhaleném losu (c.kr.v). Karta fáze, která se teprve uloží, ani karta tvora před dospělostí (náhled stylu) v albu nejsou.
    const extraShown = (x) => x.v === 1;
    const cardShown = (c) => Boolean(c.hatched && c.sp && c.kr && c.kr.r && c.kr.r.length && (c.kr.v || 0) >= 1);
    const seriesOf = (state, id) => {
        const c = state.c[id];
        const out = Cards.extraList(c.ke).filter(extraShown).map(x => { const style = Cards.extraStyle(x); return { id, ck: x.k, style, tier: Cards.tierOf(style) }; });
        if (cardShown(c)) { const style = cardStyle(c, id); out.push({ id, ck: '', style, tier: Cards.tierOf(style) }); }
        return out;
    };
    const albumCards = (state) => {
        const order = Nest.hatchOrder(state);
        const eggs = Object.keys(state.c).filter(id => eggGroupOf(state.c[id]) >= 0).sort((a, b) => (state.c[a].got < state.c[b].got ? -1 : state.c[a].got > state.c[b].got ? 1 : a < b ? -1 : 1));
        return [0, 1].flatMap(g => [...order.filter(id => groupOf(state.c[id]) === g), ...eggs.filter(id => eggGroupOf(state.c[id]) === g)]
            .flatMap(id => seriesOf(state, id).map(x => ({ ...x, group: g }))));
    };
    // Dvě záložky alba (přání hráče 6. 12. 2026): Mí tvorové (karty vychovaných tvorů, dosavadní album) a Sbírka karet (karty z balíčků
    // karet bez živého tvora, oddíl 32). Ve sbírce jen nasbírané karty od nejvzácnějšího stylu (Nest.collectionList), žádné „X z Y“
    // ani prázdná místa za chybějící druhy (tvorové budou přibývat); nad albem jen počet nasbíraných karet.
    const ALBUM_TABS = [['tvorove', 'Mí tvorové'], ['sbirka', 'Sbírka karet']];
    // Počet karet česky: 1 karta, 2–4 karty, 5 karet
    const cardsWord = (n) => `${n} ${n === 1 ? 'karta' : n >= 2 && n <= 4 ? 'karty' : 'karet'}`;
    // Záložky alba (oddíl 35): kožené záložky vyčnívající z horního okraje desek, každá v barvě kůže svého alba; vlastní alba za
    // vestavěnými (na ně jde pustit přetaženou kartu, data-album-drop) a nakonec záložka s plusem „Nové album“
    const albumTabs = (on, state = null) => {
        const custom = state ? Nest.customAlbums(state) : [];
        const list = [...ALBUM_TABS.map(([id, name]) => ({ id, name, c: Nest.ALBUM_BUILTIN_COLOR[id], custom: false })), ...custom.map(a => ({ id: a.id, name: a.n, c: a.c, custom: true }))];
        const tabs = list.map(t => `<button type="button" role="tab" data-album-tab="${esc(t.id)}" aria-selected="${on === t.id}"${t.custom ? ` data-album-drop="${esc(t.id)}"` : ''} class="hn-book-tab hn-book-${esc(t.c)}${on === t.id ? ' hn-book-tab-on' : ''}"><span class="hn-book-tab-text" lang="cs">${esc(t.name)}</span></button>`).join('');
        // Nové album jen se znaménkem plus (s Atlasem vajec by se výchozí záložky na 360 i 390 px nevešly bez posouvání do strany)
        // Atlas vajec (oddíl 94): vlastní okno se sbírkou objevených vajec (nest-atlas-ui.js), ne album karet
        const atlas = state && Nest.eggAtlas ? `<button type="button" data-album-atlas class="hn-book-tab hn-book-medova"><span class="hn-book-tab-text" lang="cs">Atlas vajec</span></button>` : '';
        const add = state && custom.length < Nest.ALBUM_MAX ? '<button type="button" data-album-new class="hn-book-tab hn-book-tab-new hn-book-tab-icon" aria-label="Nové album" title="Nové album"><i data-lucide="plus" class="h-4 w-4 shrink-0"></i></button>' : '';
        return `<div role="tablist" aria-label="Alba" data-album-tabs class="hn-book-tabs">${tabs}${atlas}${add}</div>`;
    };
    // Karty Sbírky karet v automatickém pořadí: { sb klíč, sp, style, tier, col, ak klíč karty v albu }
    const collectionCards = (state) => Nest.collectionList(state).map(x => ({ sb: x.key, sp: x.sp, style: x.s, tier: x.t, col: x.c, ak: `b:${x.key}` }));
    // Karty v pořadí kapes podle alba (oddíl 35): vestavěná alba ve vlastním pořadí hráče (nové karty za kartami téhož tvora, jinak na
    // konec), vlastní album jen své karty v pořadí hráče. Každá karta má ak (klíč karty v albu, Nest.albumCardKey).
    const withKeys = (list) => list.map(x => ({ ...x, ak: x.ak || Nest.albumCardKey(x) }));
    const orderBy = (list, keys) => { const map = new Map(list.map(x => [x.ak, x])); return keys.map(k => map.get(k)).filter(Boolean); };
    const orderedCards = (state, tab = 'tvorove') => {
        const mine = withKeys(albumCards(state));
        if (tab === 'tvorove') return orderBy(mine, Nest.albumOrder(state, 'tvorove', mine.map(x => x.ak)));
        const coll = collectionCards(state);
        if (tab === 'sbirka') return orderBy(coll, Nest.albumOrder(state, 'sbirka', coll.map(x => x.ak)));
        return orderBy([...mine, ...coll], Nest.albumOrder(state, tab));
    };
    // Automatické pořadí všech karet (Mí tvorové, pak Sbírka karet): podle něj „Seřadit automaticky“ seřadí vlastní album
    const defaultKeys = (state) => [...withKeys(albumCards(state)), ...collectionCards(state)].map(x => x.ak);
    const COLLECTION_EMPTY = 'Zatím tu žádná karta není. Karty přibývají z balíčků karet: z každého otevřeného balíčku sem přijde všech 5 karet. Další koupíš na Burze nebo vyměníš s kamarádem.';
    const CUSTOM_EMPTY = 'Album je zatím prázdné. Podrž kartu v Mých tvorech nebo ve Sbírce karet a přetáhni ji na záložku tohoto alba, nebo kartu otevři a vyber Přidat do alba.';
    // Tlačítko nabídky alba (seřadit automaticky, velikost karet, u vlastního alba přejmenovat a smazat) v řádku listování
    const MENU_BTN = '<button type="button" data-album-menu aria-label="Nabídka alba" class="hn-binder-arrow flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><i data-lucide="settings-2" class="h-5 w-5"></i></button>';
    const SUB = 'Hnízdo · sběratelské album';
    const collectionHtml = (state, tabs = '') => {
        const cards = orderedCards(state, 'sbirka');
        const head = cards.length ? `<p data-collection-head class="hn-book-count">Nasbírané karty: <b data-collection-count class="hn-ink tabular-nums">${cards.length}</b> · z balíčků, Burzy a výměn</p>` : '';
        return `<div data-nest-collection class="flex min-h-0 flex-1 flex-col">${Binder.shellHtml({ kind: 'balicky', count: cards.length, head, empty: COLLECTION_EMPTY, tabs, menu: MENU_BTN, cover: { title: 'Sbírka karet', sub: SUB, note: cardsWord(cards.length), color: Nest.ALBUM_BUILTIN_COLOR.sbirka } })}</div>`;
    };
    // Celé album: tab = tvorove, sbirka nebo id vlastního alba; state.ab určuje pořadí a vlastní alba
    const albumHtml = (state, tab = 'tvorove') => {
        const custom = tab !== 'tvorove' && tab !== 'sbirka' && Nest.isCustomAlbum(state, tab) ? Nest.customAlbums(state).find(a => a.id === tab) : null;
        const on = custom ? tab : tab === 'sbirka' ? 'sbirka' : 'tvorove';
        const tabs = albumTabs(on, state);
        if (on === 'sbirka') return collectionHtml(state, tabs);
        if (custom) {
            const cards = orderedCards(state, tab);
            const head = `<p data-custom-head class="hn-book-count">Vlastní album · <b data-custom-count class="hn-ink tabular-nums">${cardsWord(cards.length)}</b></p>`;
            return `<div data-nest-custom="${esc(tab)}" class="flex min-h-0 flex-1 flex-col">${Binder.shellHtml({ kind: 'vlastni', count: cards.length, head, empty: CUSTOM_EMPTY, tabs, menu: MENU_BTN, cover: { title: custom.n, sub: SUB, note: cardsWord(cards.length), color: custom.c } })}</div>`;
        }
        const data = Nest.album(state);
        const cards = orderedCards(state, 'tvorove');
        const groups = [0, 1].map(g => cards.filter(x => x.group === g).length);
        // Jeden řádek nad albem (ať má album na telefonu co nejvíc místa): počet objevených druhů a barev, kolik karet je odkud
        // (V hnízdě, V Sovím lese; prázdná skupina se nepíše)
        const head = `<p data-album-groups class="hn-book-count">Objeveno druhů a barev: <b data-album-count class="hn-ink tabular-nums">${data.have}</b>${cards.length ? ` · ${groups.map((n, g) => (n ? `${GROUP_NAMES[g]} ${n}` : '')).filter(Boolean).join(' · ')}` : ''}</p>`;
        return `<div data-nest-album class="flex min-h-0 flex-1 flex-col">${Binder.shellHtml({ kind: 'sbirka', count: cards.length, head, empty: 'Zatím tu nic není. Až se ti vylíhne tvor, jeho karta bude tady.', tabs, menu: MENU_BTN, cover: { title: 'Mí tvorové', sub: SUB, note: cardsWord(cards.length), color: Nest.ALBUM_BUILTIN_COLOR.tvorove } })}</div>`;
    };
    // Nabídka alba (otevře se nad albem): seřadit automaticky, velikost karet, u vlastního alba přejmenovat, barva a smazat
    const menuHtml = (tab, custom, large) => `<div data-album-sheet class="hn-book-sheet" role="menu" aria-label="Nabídka alba">
        <p class="hn-book-sheet-title">Nabídka alba</p>
        <button type="button" role="menuitem" data-album-do="auto" class="hn-book-sheet-row"><i data-lucide="list-ordered" class="h-4 w-4 shrink-0"></i><span>Seřadit automaticky</span></button>
        <button type="button" role="menuitem" data-album-do="size" class="hn-book-sheet-row"><i data-lucide="${large ? 'grid-3x3' : 'layout-grid'}" class="h-4 w-4 shrink-0"></i><span>${large ? 'Menší karty: víc na stranu' : 'Velké karty: 4 na stranu'}</span></button>
        ${custom ? `<button type="button" role="menuitem" data-album-do="edit" class="hn-book-sheet-row"><i data-lucide="pencil" class="h-4 w-4 shrink-0"></i><span>Přejmenovat a barva desek</span></button>
        <button type="button" role="menuitem" data-album-do="delete" class="hn-book-sheet-row hn-book-sheet-danger"><i data-lucide="trash-2" class="h-4 w-4 shrink-0"></i><span>Smazat album</span></button>` : ''}
        <p class="hn-book-sheet-hint">Kartu přeskládáš tak, že ji podržíš a přetáhneš jinam. U okraje listu se list otočí.</p>
        <button type="button" data-album-do="close" class="hn-book-sheet-close">Zavřít</button>
    </div>`;
    // Formulář nového alba a úpravy vlastního alba: název (nejvýš 24 znaků) a barva kůže desek
    const formHtml = (name = '', color = Nest.ALBUM_COLOR_IDS[0], edit = false) => `<form data-album-form class="flex flex-col gap-3">
        <label class="flex flex-col gap-1 text-[13px] font-bold text-slate-600 dark:text-slate-300">Název alba
            <input id="album-name" data-autofocus name="name" maxlength="${Nest.ALBUM_NAME_MAX}" autocomplete="off" value="${esc(name)}" placeholder="Třeba Moje nejvzácnější" class="min-h-[2.75rem] rounded-xl border border-slate-300 bg-white px-3 text-base font-bold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
        </label>
        <fieldset class="flex flex-col gap-1.5"><legend class="mb-1 text-[13px] font-bold text-slate-600 dark:text-slate-300">Barva kožených desek</legend>
            <div class="grid grid-cols-3 gap-2">${Nest.ALBUM_COLOR_IDS.map(c => `<label class="hn-book-swatch hn-book-${c} relative flex min-h-[3.25rem] cursor-pointer items-end rounded-xl p-1.5"><input type="radio" name="color" value="${c}" class="peer sr-only"${c === color ? ' checked' : ''}><span class="hn-book-swatch-name text-[11px] font-black leading-tight">${esc(Nest.ALBUM_COLORS[c])}</span><span class="hn-book-swatch-ring" aria-hidden="true"></span></label>`).join('')}</div>
        </fieldset>
        <p data-album-form-note class="min-h-[1.1rem] text-[12.5px] font-semibold text-rose-700 dark:text-rose-400" role="status"></p>
        <div class="grid grid-cols-2 gap-2">
            <button type="button" data-album-form-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
            <button type="submit" class="${BTN}">${edit ? 'Uložit' : 'Založit album'}</button>
        </div>
    </form>`;
    // Výběr vlastních alb u vyjmuté karty (Přidat do alba): zaškrtnutá alba kartu mají, klepnutí ji přidá nebo vyjme
    const pickHtml = (state, ak) => {
        const list = Nest.customAlbums(state);
        const rows = list.map(a => {
            const on = a.k.includes(ak);
            return `<button type="button" data-zoom-act="pick" data-pick-album="${esc(a.id)}" aria-pressed="${on}" class="hn-book-pick-row"><span class="hn-book-dot hn-book-${esc(a.c)}" aria-hidden="true"></span><span class="min-w-0 flex-1 text-left" lang="cs">${esc(a.n)}</span><i data-lucide="${on ? 'circle-check' : 'circle'}" class="h-5 w-5 shrink-0"></i></button>`;
        }).join('');
        return `<div data-zoom-pick class="hn-zoom-pick" role="group" aria-label="Přidat do alba">
            <p class="hn-book-sheet-title">Přidat do alba</p>
            ${rows || '<p class="hn-book-sheet-hint">Zatím nemáš žádné vlastní album. Založ si ho a karta se do něj hned přidá.</p>'}
            ${list.length < Nest.ALBUM_MAX ? '<button type="button" data-zoom-act="new" class="hn-book-pick-row hn-book-pick-new"><i data-lucide="plus" class="h-4 w-4 shrink-0"></i><span class="flex-1 text-left">Nové album</span></button>' : ''}
            <button type="button" data-zoom-act="done" class="hn-book-sheet-close">Hotovo</button>
        </div>`;
    };
    // Řádek tlačítek u vyjmuté karty: Přidat do alba; ve vlastním albu i Vyjmout z alba (karta zůstane ve sbírce). more = další tlačítko
    const zoomExtraHtml = (custom, more = '') => `${more}<div class="grid ${custom ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
        <button type="button" data-zoom-act="add" class="${BTN_SOFT}"><i data-lucide="plus" class="h-4 w-4"></i>Přidat do alba</button>
        ${custom ? `<button type="button" data-zoom-act="remove" class="${BTN_SOFT}"><i data-lucide="minus" class="h-4 w-4"></i>Vyjmout z alba</button>` : ''}
    </div>`;
    return { cardShown, extraShown, sparkle, sparkler, watchSparklers, isShiny, isShinyTier, shineOf, swatch, colorLine, colorWord, shopBits, treatsList, albumHtml, albumCards, albumTabs, ALBUM_TABS, collectionCards, collectionHtml, COLLECTION_EMPTY, CUSTOM_EMPTY, cardStyle, GROUP_NAMES, memoryCard,
        orderedCards, defaultKeys, cardsWord, menuHtml, formHtml, pickHtml, zoomExtraHtml };
});
