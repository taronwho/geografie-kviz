// Hnízdo: sběratelské album karet (docs/SOVICKA.md oddíl 24 a 35, přání hráče 1. 12. a 6. 12. 2026). Album sbírky, vlastní alba
// i Album stylů karet vypadají jako skutečné kroužkové album: kožené desky s prošitím a mosaznými rohy (icons/textury/textura-kuze.webp
// přebarvená podle barvy alba, icons/hnizdo/album-roh.webp), mosazná kroužková mechanika přes hřbet (album-krouzky.webp), list
// z krémového kartonu (album-list.webp) s průhlednými fóliovými kapsami 3 × 3, 2 × 3 nebo 2 × 2 a vytištěným číslem strany,
// titulní list se zlatým erbem a názvem alba (album-erb.webp). V kapsách malé karty tvorů hráče nakreslené kódem hry (nest-card.js).
// Listuje se šipkami, tažením prstem nebo klávesami: list se otočí ve 3D kolem kroužků (jen transform a opacity, při „omezit pohyb“
// jen prolnutí). Klepnutí kartu vyjme a zvětší (otáčení nest-tilt.js). Podržení karty (~300 ms) ji zvedne a dá se přetáhnout na
// jiné místo (karty se posunou), k okraji listu (list se otočí) nebo na záložku vlastního alba (karta se do něj přidá).
// Výkon: malé karty se kreslí líně jen pro viditelný list (pak tiše další list), jejich bitmapy (WebP) zůstávají v mezipaměti.
// Žádné inline styly v HTML (CSP): rozměry přes style.setProperty. Čisté části (rozvržení, HTML) jdou otestovat v Node bez DOMu.
(function (root, factory) {
    // Stav modulu (mezipaměť malých karet) je jeden pro všechny podoby z create, ať se karta nekreslí pro každou znovu
    const shared = { cache: new Map(), pruned: false };
    const api = factory(root, null, shared);
    // create({ BTN, BTN_SOFT }): totéž API s tlačítky Hnízda (zvětšená karta: Zpět do alba, Karta); jediná kopie jejich tříd je v nest-ui.js.
    // Album, karty z balíčku a karta v Burze berou tuto podobu z nest-ui.js (withButtons), bez create jsou tlačítka bez tříd
    api.create = (ctx) => factory(root, ctx, shared);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBinder = api;
})(typeof self !== 'undefined' ? self : this, (root, ctx, shared) => {
    'use strict';
    const { BTN = '', BTN_SOFT = '' } = ctx || {};
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const RATIO = 1512 / 1080;
    // Vzácnosti od Vzácné výš mají v kapse jemný třpyt (pořadí jako nest-cards.js TIERS)
    const RARE = ['vzacna', 'epicka', 'legendarni', 'extremni', 'neuveritelna', 'mega', 'luxus'];
    const GAP = 6;
    // Okraje listu: vlevo dírky pro kroužky, dole vytištěné číslo strany
    const PAD = { l: 28, r: 9, t: 9, b: 22 };
    // Kroužky: výška mechaniky vůči listu a místa tří kroužků na ní (album-krouzky.webp, 134 × 600)
    const RINGS = { h: 0.52, max: 250, at: [0.205, 0.5, 0.795], ratio: 0.8 * 134 / 600 };
    // Barvy kůže (nest.js ALBUM_COLORS; src/input.css .hn-book-<barva>)
    const COLORS = ['zelena', 'vinova', 'modra', 'hneda', 'medova', 'svestkova'];
    const colorOf = (c) => (COLORS.includes(c) ? c : 'zelena');

    // ----- Rozvržení listu: 3 × 3, když se karty vejdou skoro stejně velké jako při 2 × 3 (jinak 2 × 3, na hodně malém displeji
    // 2 × 2); big = hráč si v nabídce alba zvolil velké karty (2 × 2) -----
    const sizeFor = (w, h, cols, rows) => Math.floor(Math.max(0, Math.min((w - PAD.l - PAD.r - (cols - 1) * GAP) / cols, (h - PAD.t - PAD.b - (rows - 1) * GAP) / rows / RATIO)));
    const layout = (w, h, big = false) => {
        const nine = sizeFor(w, h, 3, 3);
        const six = sizeFor(w, h, 2, 3);
        const four = sizeFor(w, h, 2, 2);
        let pick = big ? { cols: 2, rows: 2, card: four } : nine >= 0.8 * six && nine >= 54 ? { cols: 3, rows: 3, card: nine } : six >= 58 ? { cols: 2, rows: 3, card: six } : { cols: 2, rows: 2, card: four };
        pick = { ...pick, per: pick.cols * pick.rows };
        pick.pageW = pick.cols * pick.card + (pick.cols - 1) * GAP + PAD.l + PAD.r;
        pick.pageH = Math.round(pick.rows * pick.card * RATIO + (pick.rows - 1) * GAP + PAD.t + PAD.b);
        return pick;
    };
    const pages = (count, per) => Math.max(1, Math.ceil(count / per));

    // ----- HTML (bez stavu) -----
    // Titulní strana: zlatý erb s názvem alba, pod ním znak Hnízda a počet karet. lid = kožené desky (otevírají se), jinak list.
    const titleHtml = (cover = {}, lid = false) => `<span class="hn-book-title${lid ? ' hn-book-title-lid' : ''}">
            <span class="hn-book-erb"><span class="hn-book-erb-name" lang="cs">${esc(cover.title || 'Album')}</span></span>
            <span class="hn-book-crest"><img src="icons/logo.webp" alt="" draggable="false" decoding="async"></span>
            ${cover.sub ? `<span class="hn-book-sub">${esc(cover.sub)}</span>` : ''}
            ${cover.note ? `<span class="hn-book-note">${esc(cover.note)}</span>` : ''}
        </span>`;
    const cornersHtml = () => ['tl', 'tr', 'bl', 'br'].map(c => `<span class="hn-book-corner hn-book-corner-${c}" aria-hidden="true"></span>`).join('');
    // Obal alba: záložky (tabs), desky s prošitím a rohy, okno s listem, kroužky, listování a řádek „Strana 1 z 3“.
    // head = co je nad albem (počítadla), empty = text prázdného alba (na papírovém štítku na deskách), cover = { title, sub, color },
    // label = popis knihy pro čtečku (atlas vajec má svůj)
    const VIEW_LABEL = 'Album karet, listuj šipkami nebo tažením prstem. Podrž kartu a přetáhni ji jinam.';
    const shellHtml = ({ kind, count, head = '', empty = '', tabs = '', cover = {}, menu = '', label = VIEW_LABEL }) => `<div data-binder="${esc(kind)}" data-binder-count="${count}" class="hn-binder hn-book hn-book-${colorOf(cover.color)} flex min-h-0 flex-1 flex-col">
        ${head ? `<div class="hn-book-head flex flex-col gap-1">${head}</div>` : ''}
        ${tabs}
        <div data-binder-cover class="hn-binder-cover hn-book-cover relative flex min-h-0 w-full flex-1 justify-center">
            <span class="hn-book-stitch" aria-hidden="true"></span>
            ${cornersHtml()}
            ${count ? `<div data-binder-view class="hn-binder-view relative flex w-full items-center justify-center" tabindex="-1" aria-roledescription="album" aria-label="${esc(label)}">
                <i data-lucide="loader" class="hn-book-wait h-6 w-6 motion-safe:animate-spin"></i>
            </div>
            <span data-binder-rings class="hn-book-rings" aria-hidden="true"></span>` : `<div class="hn-book-closed">${titleHtml(cover, true)}<p data-binder-empty class="hn-book-label">${esc(empty)}</p></div>`}
        </div>
        ${count ? `<div class="hn-book-nav flex shrink-0 items-center gap-2">
            <button type="button" data-binder-prev aria-label="Předchozí list" class="hn-binder-arrow flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
            <p data-binder-page-no class="hn-book-pageno min-w-0 flex-1 text-center text-[12.5px] font-black tabular-nums" aria-live="polite">Strana 1</p>
            ${menu}
            <button type="button" data-binder-next aria-label="Další list" class="hn-binder-arrow flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
        </div>` : ''}
    </div>`;
    // Rub v kapse stylu bez tvora: item.back = třídy rubu té vzácnosti (Cards.backOf(tier).cls), true = společný rub
    const backHtml = (item) => `<span class="${esc(typeof item.back === 'string' ? item.back : 'hn-card-back')}"></span>`;
    // Jedna kapsa: karta (obrázek se dokreslí), fólie s leskem a výřezem na palec, u vzácných třpyt.
    // item = { key, label, tier, attrs: {data-…: hodnota}, back }; prázdná kapsa nese jen pořadí místa (data-slot) pro přetahování
    const pocketHtml = (item, index, lift = '') => {
        if (!item) return `<span class="hn-pocket hn-pocket-empty" data-slot="${index}" aria-hidden="true"><span class="hn-pocket-sleeve"></span></span>`;
        const attrs = Object.entries(item.attrs || {}).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
        // Třpyt: vzácné styly a třpytivé tvory (třpytivá barva, vzor, Měsíční sova stříbřitě: item.shine)
        const rare = RARE.includes(item.tier) || Boolean(item.shine);
        const hole = lift && item.key === lift;
        return `<button type="button" data-pocket="${index}" data-slot="${index}" data-pocket-key="${esc(item.key)}" data-tier="${esc(item.tier || '')}"${item.shine ? ` data-shine="${esc(item.shine)}"` : ''}${attrs} aria-label="${esc(item.label)}" class="hn-pocket${rare ? ' hn-pocket-rare' : ''}${item.shine === 'moon' ? ' hn-pocket-moon' : ''}${item.back ? ' hn-pocket-back' : ''}${hole ? ' hn-pocket-lifted' : ''}">
            <span class="hn-pocket-card" data-pocket-card>${item.back ? backHtml(item) : '<span class="hn-pocket-wait" aria-hidden="true"></span>'}</span>
            ${rare ? '<span class="hn-pocket-glint" aria-hidden="true"><i></i></span>' : ''}
            <span class="hn-pocket-sleeve" aria-hidden="true"></span>
        </button>`;
    };
    // List s kapsami (prázdné kapsy na konci posledního listu jsou jen průhledná fólie, žádné siluety); dole vytištěné číslo strany.
    // page −1 = titulní list (cover). lift = klíč karty, která je právě zvednutá (její kapsa je prázdná a svítí).
    const pageHtml = (items, page, lay, cover = null, lift = '') => {
        if (page < 0) return `<div data-binder-page="-1" class="hn-binder-page hn-binder-title" role="group" aria-label="Titulní list"><span class="hn-binder-holes" aria-hidden="true"><i></i><i></i><i></i></span>${titleHtml(cover || {})}</div>`;
        const start = page * lay.per;
        const cells = Array.from({ length: lay.per }, (_, k) => pocketHtml(items[start + k], start + k, lift)).join('');
        return `<div data-binder-page="${page}" class="hn-binder-page hn-binder-cols-${lay.cols}" role="group" aria-label="Strana ${page + 1}"><span class="hn-binder-holes" aria-hidden="true"><i></i><i></i><i></i></span>${cells}<span class="hn-page-no" aria-hidden="true">${page + 1}</span></div>`;
    };
    // Vyjmutá karta: zvětšená, otáčí se prstem (nest-tilt.js); dole zpět do alba a otevření karty (sdílení, styly, leštění).
    // Tlačítko zpět nese data-x-back: Zpět v telefonu, Escape i křížek okna zavřou nejdřív zvětšenou kartu
    // back = text a ikona tlačítka zpět (balíček karet: Zpět ke kartám); extra = další řádek tlačítek (Přidat do alba, Vyjmout z alba; data-zoom-act);
    // openIcon = ikona tlačítka openText (u karty ze Sbírky karet Vyměnit kartu, oddíl 33b)
    const zoomHtml = (item, openText, back = { text: 'Zpět do alba', icon: 'book-open' }, extra = '', openIcon = 'layers') => `<div data-binder-zoom class="hn-zoom" role="group" aria-label="${esc(item.label)}">
        <div class="hn-zoom-dim" data-zoom-close></div>
        <div class="hn-zoom-stage">
            <div data-zoom-card data-tier="${esc(item.tier || '')}" class="hn-zoom-card${RARE.includes(item.tier) ? ' hn-pocket-rare' : ''}">
                <span data-zoom-box class="hn-zoom-face">${item.back ? backHtml(item) : '<i data-lucide="loader" class="h-6 w-6 text-white motion-safe:animate-spin"></i>'}</span>
            </div>
        </div>
        <div class="hn-zoom-bar flex flex-col gap-2" data-zoom-bar>
            <div class="grid ${openText ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                <button type="button" data-zoom-close data-x-back class="${BTN_SOFT}"><i data-lucide="${esc(back.icon)}" class="h-4 w-4"></i>${esc(back.text)}</button>
                ${openText ? `<button type="button" data-zoom-open class="${BTN}"><i data-lucide="${esc(openIcon)}" class="h-4 w-4"></i>${esc(openText)}</button>` : ''}
            </div>
            ${extra}
        </div>
    </div>`;

    // Kroužky: mosazná mechanika u levého okraje listu, tři kroužky procházejí dírkami listu (album karet i atlas vajec)
    const placeRings = (coverEl, view, pageW, pageH) => {
        const rh = Math.round(Math.min(RINGS.max, pageH * RINGS.h));
        const rw = Math.round(rh * RINGS.ratio);
        const vr = view.getBoundingClientRect();
        const cr = coverEl.getBoundingClientRect();
        const pageLeft = vr.left - cr.left + (vr.width - pageW) / 2;
        const pageTop = vr.top - cr.top + (vr.height - pageH) / 2;
        coverEl.style.setProperty('--hn-rings-h', `${rh}px`);
        coverEl.style.setProperty('--hn-rings-w', `${rw}px`);
        coverEl.style.setProperty('--hn-rings-x', `${Math.round(pageLeft + 12 - rw * 0.74)}px`);
        coverEl.style.setProperty('--hn-rings-y', `${Math.round(pageTop + (pageH - rh) / 2)}px`);
        RINGS.at.forEach((at, i) => view.style.setProperty(`--hn-hole-${i}`, `${Math.round((pageH - rh) / 2 + rh * at)}px`));
    };
    // Otočení listu kolem kroužků: nový list el nahradí v okně view dosavadní. dir 1 = list se zvedne a přetočí doleva, −1 = přiletí
    // zleva zpět, 0 = výměna bez pohybu; rub listu (holý karton) se ukáže ve druhé polovině otočení, list pod ním dostane stín, který
    // zmizí. calm = jen prolnutí. size(el) nastaví rozměr rubu. Vrací funkci, která rozběhnuté otočení hned dokončí (null = nic neběží).
    // Nový list je v DOMu vždy poslední (testy a čtečky berou poslední list).
    const turnPage = (view, el, { dir = 0, calm = false, size = (x) => x } = {}) => {
        const old = view.querySelector('[data-binder-page]');
        view.querySelectorAll(':scope > :not([data-binder-page])').forEach(n => n.remove());
        if (old && dir && !calm) {
            const back = size(root.document.createElement('div'));
            back.className = `hn-page-back ${dir > 0 ? 'hn-page-back-next' : 'hn-page-back-prev'}`;
            back.setAttribute('aria-hidden', 'true');
            if (dir > 0) {
                el.classList.add('hn-page-under');
                old.classList.add('hn-page-turn-next');
                view.insertBefore(back, old);
            } else {
                old.classList.add('hn-page-shaded');
                view.appendChild(back);
                el.classList.add('hn-page-turn-prev');
            }
            view.appendChild(el);
            let over = false;
            const done = () => {
                if (over) return;
                over = true;
                old.remove();
                back.remove();
                el.classList.remove('hn-page-under', 'hn-page-turn-prev');
            };
            const moving = dir > 0 ? old : el;
            moving.addEventListener('animationend', (event) => { if (event.target === moving) done(); });
            setTimeout(done, 900);
            return done;
        }
        if (old && dir) el.classList.add('hn-page-fade');
        if (old) old.remove();
        view.querySelectorAll(':scope > .hn-page-back').forEach(n => n.remove());
        view.appendChild(el);
        return null;
    };

    // ----- Mezipaměť malých karet (WebP bitmapy, sdílená mezi otevřeními alba; nejstarší se uvolní) -----
    const CACHE_MAX = 160;
    const { cache } = shared;
    const remember = (key, url) => {
        cache.set(key, url);
        while (cache.size > CACHE_MAX) {
            const [old, oldUrl] = cache.entries().next().value;
            cache.delete(old);
            try { root.URL.revokeObjectURL(oldUrl); } catch (e) { /* nic */ }
        }
    };
    // Trvalá mezipaměť (Cache Storage, přežije zavření aplikace): malé karty se při dalším otevření alba jen načtou, nekreslí se znovu.
    // Klíč je otisk dat karty (nest-sbirka-ui.js binderKey), STORE_V se zvedne při změně kreslení karet nebo obrázků pod stejným jménem.
    // Při každém otevření alba se smažou uložené karty, které v albu už nejsou (změněná karta), takže úložiště neroste. Nová verze
    // aplikace (service worker) mezipaměť alba nechává, takže se karty po nasazení nekreslí znovu.
    const STORE_V = 1;
    const storeName = (kind) => `mudrlant-album-${kind}-v${STORE_V}`;
    const storeUrl = (key) => `${(root.location && root.location.origin) || ''}/__album/${encodeURIComponent(key)}`;
    // Mezipaměti starších verzí kreslení (jiné STORE_V) se smažou jednou za spuštění; service worker je při nové verzi aplikace nechává
    const pruneOld = () => {
        if (shared.pruned) return;
        shared.pruned = true;
        root.caches.keys().then(names => Promise.all(names.filter(n => /^mudrlant-album-/.test(n) && !n.endsWith(`-v${STORE_V}`)).map(n => root.caches.delete(n)))).catch(() => {});
    };
    const openStore = (kind) => {
        try {
            if (!kind || !root.caches || !root.location) return Promise.resolve(null);
            pruneOld();
            return root.caches.open(storeName(kind)).catch(() => null);
        } catch (e) { return Promise.resolve(null); }
    };
    const pause = () => new Promise(resolve => (root.requestIdleCallback ? root.requestIdleCallback(() => resolve(), { timeout: 120 }) : setTimeout(resolve, 16)));
    // Plné plátno karty zmenšené na velikost kapsy (podle hustoty pixelů, nejvýš 2×) a uložené jako WebP
    const shrinkBlob = (big, cssW) => new Promise(resolve => {
        const scale = Math.min(2, Math.max(1, root.devicePixelRatio || 1));
        const w = Math.max(60, Math.min(360, Math.round(cssW * scale)));
        const small = root.document.createElement('canvas');
        small.width = w;
        small.height = Math.round(w * RATIO);
        const ctx = small.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(big, 0, 0, small.width, small.height);
        small.toBlob(blob => resolve(blob || null), 'image/webp', 0.86);
    });
    // Malé karty předem (nest-predem.js quietly, v klidu dřív, než hráč album otevře). lacking = karty alba, které v trvalé mezipaměti
    // ještě nejsou (a úklid těch, které v albu už nejsou, jako při otevření); ahead = nakreslení jedné z nich. Šířka je kapsa listu
    // o dvou sloupcích na běžném telefonu, menší kapsa si kartu jen zmenší.
    const AHEAD_W = 165;
    const lacking = (kind, items) => openStore(kind).then(store => (store ? store.keys().then(reqs => {
        const mine = items.filter(item => !item.back);
        const keep = new Set(mine.map(item => storeUrl(item.key)));
        const have = new Set(reqs.map(req => req.url));
        return Promise.all(reqs.filter(req => !keep.has(req.url)).map(req => store.delete(req))).then(() => mine.filter(item => !have.has(storeUrl(item.key))));
    }) : [])).catch(() => []);
    const ahead = (kind, item, draw) => openStore(kind).then(store => (store ? Promise.resolve(draw(item)).then(big => (big ? shrinkBlob(big, AHEAD_W) : null))
        .then(blob => (blob ? store.put(storeUrl(item.key), new Response(blob, { headers: { 'Content-Type': 'image/webp' } })) : null)) : null)).catch(() => null);
    // Přesun karty v seznamu: karta z místa from na místo to (ostatní se posunou)
    const moveItem = (list, from, to) => {
        const out = list.slice();
        const [it] = out.splice(from, 1);
        out.splice(Math.max(0, Math.min(out.length, to)), 0, it);
        return out;
    };

    // ----- Ovladač alba v otevřeném okně -----
    // opts: items (kapsy v pořadí), draw(item) → Promise<canvas 1080 × 1512> (kód hry), big(item, box) → Promise (velký náhled do boxu),
    // openText (text tlačítka u vyjmuté karty), onOpen(item), calm() → „omezit pohyb“, page (začáteční list), cover ({ title, sub,
    // color }: titulní list a desky), lid (desky se při otevření otevřou), large (velké karty 2 × 2), reorder (přetahování),
    // onReorder(items) (nové pořadí po puštění karty), onDropTab(item, tabId) (karta puštěná na záložku vlastního alba),
    // zoomExtra(item) → HTML řádku tlačítek u vyjmuté karty, onZoomAct(act, item, zoomEl, close),
    // sbText / sbIcon (tlačítko u karty ze Sbírky karet, např. Vyměnit kartu, oddíl 33b; bez něj karta ze sbírky tlačítko nemá)
    const LONG_PRESS = 300;
    const EDGE = 28;
    const EDGE_WAIT = 520;
    const EDGE_TICK = 120;
    const mount = (scope, opts) => {
        const view = scope && scope.querySelector('[data-binder-view]');
        if (!view) return null;
        const overlay = scope.closest('#dialog-overlay') || scope;
        const panel = overlay.firstElementChild || scope;
        const coverEl = view.parentElement;
        const rings = scope.querySelector('[data-binder-rings]');
        let items = (opts.items || []).slice();
        const calm = () => Boolean(opts.calm && opts.calm());
        let lay = null;
        // −1 = titulní list; začíná se na první straně s kartami
        let page = Math.max(0, opts.page || 0);
        let token = 0;
        // Rozpracované otočení listu: další listování ho hned dokončí (na pomalém telefonu se nic nezasekne)
        let settle = null;
        let zoom = null;
        let drag = null;
        // Výška okna s listem tak, aby se celé okno vešlo bez posouvání (měří se po vykreslení)
        const fit = () => {
            view.style.setProperty('height', '');
            const over = panel.scrollHeight - panel.clientHeight;
            const want = Math.max(190, Math.min(view.clientHeight - Math.max(0, over), 900));
            view.style.setProperty('height', `${want}px`);
            const next = layout(view.clientWidth, want, Boolean(opts.large));
            const changed = !lay || next.per !== lay.per || next.card !== lay.card;
            lay = next;
            for (const el of [coverEl, view]) {
                if (!el) continue;
                el.style.setProperty('--hn-card-w', `${lay.card}px`);
                el.style.setProperty('--hn-page-w', `${lay.pageW}px`);
                el.style.setProperty('--hn-page-h', `${lay.pageH}px`);
            }
            placeRings(coverEl, view, lay.pageW, lay.pageH);
            if (rings) rings.dataset.ready = '1';
            return changed;
        };
        const total = () => pages(items.length, lay.per);
        const label = () => {
            const no = scope.querySelector('[data-binder-page-no]');
            if (no) no.textContent = page < 0 ? 'Titulní list' : `Strana ${page + 1} z ${total()}`;
            const prev = scope.querySelector('[data-binder-prev]');
            const next = scope.querySelector('[data-binder-next]');
            if (prev) prev.disabled = page <= (opts.cover ? -1 : 0);
            if (next) next.disabled = page >= total() - 1;
            scope.dataset.binderPage = String(page);
            scope.dataset.binderPages = String(total());
            scope.dataset.binderLayout = `${lay.cols}x${lay.rows}`;
        };
        // Karty viditelného listu: z mezipaměti hned, ostatní líně jedna po druhé; potom tiše další list
        const paint = async (pageEl, my) => {
            const pockets = [...pageEl.querySelectorAll('[data-pocket]')];
            const later = [];
            for (const el of pockets) {
                const item = items.find(it => it.key === el.dataset.pocketKey) || (drag && drag.item.key === el.dataset.pocketKey ? drag.item : null);
                if (!item || item.back) continue;
                const url = cache.get(item.key);
                if (url) put(el, url); else later.push([el, item]);
            }
            // Viditelný list: karty se nakreslí (nebo načtou z trvalé mezipaměti) bez čekání na nečinnost a ukážou se všechny naráz
            const ready = [];
            for (const [el, item] of later) {
                if (my !== token || !el.isConnected) return;
                ready.push([el, await small(item)]);
            }
            if (my !== token) return;
            for (const [el, url] of ready) if (url && el.isConnected) put(el, url, true);
            if (my !== token || page < 0) return;
            // Předkreslení dalšího listu (bez DOMu), ať je listování plynulé
            const start = (page + 1) * lay.per;
            for (const item of items.slice(start, start + lay.per)) {
                if (my !== token) return;
                if (!item.back && !cache.has(item.key)) { await small(item); await pause(); }
            }
        };
        const drawing = new Map();
        const store = openStore(opts.store);
        // Úklid trvalé mezipaměti: nechá jen karty, které v albu teď jsou (vlastní alba sdílí jednu mezipaměť: storeKeep = karty
        // všech vlastních alb)
        store.then(c => {
            if (!c) return;
            const keep = new Set((opts.storeKeep || items.filter(item => !item.back).map(item => item.key)).map(storeUrl));
            return c.keys().then(reqs => Promise.all(reqs.filter(req => !keep.has(req.url)).map(req => c.delete(req))));
        }).catch(() => {});
        const small = (item) => {
            if (cache.has(item.key)) return Promise.resolve(cache.get(item.key));
            if (drawing.has(item.key)) return drawing.get(item.key);
            const key = item.key;
            const fromStore = () => store.then(c => (c ? c.match(storeUrl(key)) : null)).then(res => (res ? res.blob() : null)).catch(() => null);
            const fresh = () => Promise.resolve().then(() => opts.draw(item)).then(big => (big ? shrinkBlob(big, lay.card) : null)).then(blob => {
                if (blob) store.then(c => c && c.put(storeUrl(key), new Response(blob, { headers: { 'Content-Type': 'image/webp' } }))).catch(() => {});
                return blob;
            });
            const job = fromStore().then(blob => blob || fresh()).then(blob => {
                const url = blob ? root.URL.createObjectURL(blob) : '';
                if (url) remember(key, url);
                drawing.delete(key);
                return url;
            }, () => { drawing.delete(key); return ''; });
            drawing.set(item.key, job);
            return job;
        };
        const put = (el, url, fade = false) => {
            const box = el.querySelector('[data-pocket-card]');
            if (!box || box.querySelector('img')) return;
            box.innerHTML = `<img src="${esc(url)}" alt="" draggable="false" decoding="async"${fade && !calm() ? ' class="hn-pocket-in"' : ''}>`;
            el.dataset.drawn = '1';
        };
        const sized = (el) => { el.style.setProperty('width', `${lay.pageW}px`); el.style.setProperty('height', `${lay.pageH}px`); return el; };
        const build = (list, lift = '') => {
            const holder = root.document.createElement('div');
            holder.innerHTML = pageHtml(list, page, lay, opts.cover, lift);
            return sized(holder.firstElementChild);
        };
        // Rozpracované otočení se dokončí hned, pak se otočí na nový list
        const show = (dir = 0, list = items, lift = '') => {
            const my = ++token;
            if (settle) settle();
            const el = build(list, lift);
            settle = turnPage(view, el, { dir, calm: calm(), size: sized });
            label();
            paint(el, my).catch(() => {});
            return el;
        };
        const go = (dir) => {
            if (zoom) return;
            const to = Math.max(opts.cover ? -1 : 0, Math.min(total() - 1, page + dir));
            if (to === page) return;
            page = to;
            if (drag) { show(dir, drag.list, drag.item.key); dragged(); return; }
            show(dir);
        };
        // ----- Vyjmutí karty (otáčení má nest-tilt.js) -----
        const closeZoom = () => {
            if (!zoom) return;
            const el = zoom;
            zoom = null;
            el.classList.add('hn-zoom-out');
            setTimeout(() => el.remove(), calm() ? 10 : 260);
        };
        const openZoom = (index, from) => {
            const item = items[index];
            if (!item || zoom) return;
            const holder = root.document.createElement('div');
            // Karta ze Sbírky karet (item.sb, oddíl 32) nemá živého tvora, takže bez tlačítka do okna karty
            const extra = opts.zoomExtra ? opts.zoomExtra(item) : '';
            holder.innerHTML = item.sb && !item.back ? zoomHtml(item, opts.sbText || '', undefined, extra, opts.sbIcon || 'layers')
                : zoomHtml(item, item.back ? '' : opts.openText || '', undefined, extra);
            zoom = holder.firstElementChild;
            zoom.dataset.zoomKey = item.key;
            if (calm()) zoom.classList.add('hn-zoom-calm');
            overlay.appendChild(zoom);
            if (opts.icons) opts.icons(zoom);
            const card = zoom.querySelector('[data-zoom-card]');
            // Karta vyletí z kapsy: začne na místě kapsy a doletí doprostřed (jen transform)
            if (from && !calm()) {
                const a = from.getBoundingClientRect();
                const b = card.getBoundingClientRect();
                if (a.width && b.width) {
                    const s = a.width / b.width;
                    card.parentElement.style.setProperty('transform', `translate(${(a.left + a.width / 2 - (b.left + b.width / 2)).toFixed(1)}px, ${(a.top + a.height / 2 - (b.top + b.height / 2)).toFixed(1)}px) scale(${s.toFixed(3)})`);
                    card.parentElement.getBoundingClientRect();
                    card.parentElement.classList.add('hn-zoom-fly');
                    card.parentElement.style.setProperty('transform', '');
                }
            }
            const zoomEl = zoom;
            zoom.addEventListener('click', (event) => {
                event.stopPropagation();
                if (event.target.closest('[data-zoom-open]')) { const it = item; closeZoom(); if (opts.onOpen) opts.onOpen(it); return; }
                const act = event.target.closest('[data-zoom-act]');
                if (act && opts.onZoomAct) { opts.onZoomAct(act.dataset.zoomAct, item, zoomEl, closeZoom, act); return; }
                if (event.target.closest('[data-zoom-close]')) closeZoom();
            });
            // Volné otáčení prstem nebo myší s rubem, hranou a odleskem (nest-tilt.js; při „omezit pohyb“ jen náklon do ±15°)
            const Tilt = root.MudrlantNestTilt;
            if (Tilt) Tilt.zoom(card, { calm: calm() });
            const box = zoom.querySelector('[data-zoom-box]');
            if (!item.back && opts.big) {
                const cached = cache.get(item.key);
                if (cached) box.innerHTML = `<img src="${esc(cached)}" alt="" class="hn-zoom-low" draggable="false">`;
                Promise.resolve(opts.big(item, box)).catch(() => {});
            }
            const focus = zoom.querySelector('button[data-zoom-close]');
            if (focus) focus.focus({ preventScroll: true });
        };
        // ----- Přetahování karet: podržet ~300 ms, pak táhnout (prst i myš). Karty se za prstem posunou (vložit a posunout),
        // u okraje listu se list otočí, puštění na záložce vlastního alba kartu do něj přidá. Klepnutí a přejetí listu zůstávají. -----
        let press = null;
        let quiet = 0;
        const pocketAt = (x, y) => {
            const el = root.document.elementFromPoint(x, y);
            // Jen kapsa listu, který je právě navrchu (ne otáčejícího se starého listu)
            const slot = el && el.closest('[data-slot]');
            return slot && slot.closest('[data-binder-page]') === view.lastElementChild ? slot : null;
        };
        const tabAt = (x, y) => {
            const el = root.document.elementFromPoint(x, y);
            const tab = el && el.closest('[data-album-drop]');
            return tab && tab.closest('[data-album-tabs]') && scope.parentElement && scope.parentElement.contains(tab) ? tab : null;
        };
        // Plynulý posun karet po změně pořadí (FLIP: jen transform)
        const flip = (before) => {
            if (calm()) return;
            view.querySelectorAll(':scope > [data-binder-page]:last-child [data-pocket]').forEach(el => {
                const was = before.get(el.dataset.pocketKey);
                if (!was) return;
                const now = el.getBoundingClientRect();
                const dx = was.left - now.left;
                const dy = was.top - now.top;
                if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
                el.classList.remove('hn-pocket-flip');
                el.style.setProperty('transform', `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`);
                el.getBoundingClientRect();
                el.classList.add('hn-pocket-flip');
                el.style.setProperty('transform', '');
            });
        };
        const rects = () => new Map([...view.querySelectorAll(':scope > [data-binder-page]:last-child [data-pocket]')].map(el => [el.dataset.pocketKey, el.getBoundingClientRect()]));
        const repaint = () => {
            const before = rects();
            const el = view.querySelector('[data-binder-page]:last-child');
            const fresh = build(drag.list, drag.item.key);
            if (el) el.replaceWith(fresh); else view.appendChild(fresh);
            fresh.querySelectorAll('[data-pocket]').forEach(p => { const url = cache.get(p.dataset.pocketKey); if (url) put(p, url); });
            flip(before);
            return fresh;
        };
        // Po otočení listu během tažení: najít místo pod prstem znovu
        const dragged = () => { if (drag) { drag.slot = -1; moveDrag(drag.x, drag.y); } };
        const startDrag = (pocketEl, x, y, pointerId) => {
            const index = Number(pocketEl.dataset.pocket);
            const item = items[index];
            if (!item) return;
            const r = pocketEl.getBoundingClientRect();
            const img = pocketEl.querySelector('[data-pocket-card]');
            const ghost = root.document.createElement('div');
            ghost.className = `hn-drag-ghost${calm() ? ' hn-drag-calm' : ''}`;
            ghost.setAttribute('aria-hidden', 'true');
            ghost.innerHTML = `<span class="hn-drag-card">${img ? img.innerHTML : ''}</span>`;
            ghost.style.setProperty('width', `${r.width}px`);
            ghost.style.setProperty('height', `${r.height}px`);
            overlay.appendChild(ghost);
            const or = overlay.getBoundingClientRect();
            drag = { item, from: index, list: items.slice(), ghost, dx: x - r.left, dy: y - r.top, ox: or.left, oy: or.top, x, y, slot: index, edge: 0, edgeAt: 0, tab: null, pointerId };
            scope.dataset.dragging = '1';
            overlay.classList.add('hn-dragging');
            try { view.setPointerCapture(pointerId); } catch (e) { /* nic */ }
            if (root.navigator && root.navigator.vibrate) { try { root.navigator.vibrate(12); } catch (e) { /* nic */ } }
            repaint();
            moveDrag(x, y);
        };
        const placeGhost = () => {
            drag.ghost.style.setProperty('transform', `translate(${(drag.x - drag.dx - drag.ox).toFixed(1)}px, ${(drag.y - drag.dy - drag.oy).toFixed(1)}px)`);
        };
        const moveDrag = (x, y) => {
            drag.x = x;
            drag.y = y;
            placeGhost();
            // Záložka vlastního alba pod prstem: svítí, puštění kartu přidá
            const tab = tabAt(x, y);
            if (tab !== drag.tab) {
                if (drag.tab) drag.tab.classList.remove('hn-tab-drop');
                drag.tab = tab;
                if (tab) tab.classList.add('hn-tab-drop');
            }
            // Okraj listu: chvíli podržet a list se otočí
            const vr = view.getBoundingClientRect();
            const edge = x < vr.left + EDGE && y > vr.top && y < vr.bottom ? -1 : x > vr.right - EDGE && y > vr.top && y < vr.bottom ? 1 : 0;
            if (edge !== drag.edge) { drag.edge = edge; drag.edgeAt = 0; }
            scope.dataset.dragEdge = edge ? (edge > 0 ? 'next' : 'prev') : '';
            if (page < 0) return;
            const slotEl = pocketAt(x, y);
            if (!slotEl) return;
            let slot = Math.min(Number(slotEl.dataset.slot), drag.list.length - 1);
            if (!Number.isFinite(slot) || slot === drag.slot) return;
            const at = drag.list.findIndex(it => it.key === drag.item.key);
            if (at === slot) { drag.slot = slot; return; }
            drag.list = moveItem(drag.list, at, slot);
            drag.slot = slot;
            repaint();
        };
        let edgeTimer = 0;
        const edgeTick = () => {
            if (!drag) { edgeTimer = 0; return; }
            // Počítají se kroky časovače (ne hodiny): když telefon zrovna kreslí karty, list se neotočí víckrát za sebou
            if (drag.edge && ++drag.edgeAt * EDGE_TICK >= EDGE_WAIT) {
                const to = page + drag.edge;
                // Další otočení až po delší chvíli u okraje
                if (to >= 0 && to < pages(drag.list.length, lay.per)) { drag.edgeAt = -Math.round(700 / EDGE_TICK); go(drag.edge); }
            }
            edgeTimer = setTimeout(edgeTick, EDGE_TICK);
        };
        const endDrag = (drop) => {
            const d = drag;
            drag = null;
            clearTimeout(edgeTimer);
            edgeTimer = 0;
            delete scope.dataset.dragging;
            delete scope.dataset.dragEdge;
            overlay.classList.remove('hn-dragging');
            if (d.tab) d.tab.classList.remove('hn-tab-drop');
            try { view.releasePointerCapture(d.pointerId); } catch (e) { /* nic */ }
            quiet = Date.now();
            const toTab = drop && d.tab ? d.tab.dataset.albumDrop : '';
            const moved = drop && !toTab && d.list.findIndex(it => it.key === d.item.key) !== d.from;
            const target = view.querySelector(`:scope > [data-binder-page]:last-child [data-pocket-key="${(root.CSS && root.CSS.escape ? root.CSS.escape(d.item.key) : d.item.key)}"]`);
            // Karta se snese zpět do kapsy (jen transform), pak zmizí
            const ghost = d.ghost;
            if (target && !calm()) {
                const r = target.getBoundingClientRect();
                ghost.classList.add('hn-drag-drop');
                ghost.style.setProperty('transform', `translate(${(r.left - d.ox).toFixed(1)}px, ${(r.top - d.oy).toFixed(1)}px)`);
                setTimeout(() => ghost.remove(), 220);
            } else ghost.remove();
            if (moved) {
                items = d.list;
                if (opts.onReorder) opts.onReorder(items.slice());
            }
            if (toTab && opts.onDropTab) opts.onDropTab(d.item, toTab);
            // Zpět na list s kartou (po otočení u okraje zůstává list, kde se karta pustila)
            const el = view.querySelector('[data-binder-page]:last-child');
            const before = rects();
            const fresh = build(items);
            if (el) el.replaceWith(fresh); else view.appendChild(fresh);
            if (page >= total()) { page = total() - 1; show(0); return; }
            label();
            paint(fresh, ++token).catch(() => {});
            if (!moved) flip(before);
        };
        view.addEventListener('contextmenu', (event) => { if (event.target.closest('[data-pocket]')) event.preventDefault(); });
        view.addEventListener('pointerdown', (event) => {
            if (zoom || drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
            const pocket = opts.reorder && event.target.closest('[data-pocket]');
            press = { x: event.clientX, y: event.clientY, t: Date.now(), id: event.pointerId, timer: 0 };
            if (pocket && page >= 0) {
                const p = press;
                p.timer = setTimeout(() => { if (press === p) { press = null; startDrag(pocket, p.x, p.y, p.id); } }, LONG_PRESS);
            }
        });
        view.addEventListener('pointermove', (event) => {
            if (drag) { if (event.pointerId === drag.pointerId) { event.preventDefault(); moveDrag(event.clientX, event.clientY); if (!edgeTimer) edgeTick(); } return; }
            if (press && press.timer && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 9) { clearTimeout(press.timer); press.timer = 0; }
        });
        view.addEventListener('pointerup', (event) => {
            if (drag) { if (event.pointerId === drag.pointerId) endDrag(true); return; }
            if (!press) return;
            clearTimeout(press.timer);
            const dx = event.clientX - press.x;
            const dy = event.clientY - press.y;
            press = null;
            if (Math.abs(dx) > 40 && Math.abs(dx) > 1.3 * Math.abs(dy)) { view.dataset.swiped = String(Date.now()); go(dx < 0 ? 1 : -1); }
        });
        view.addEventListener('pointercancel', () => {
            if (press) { clearTimeout(press.timer); press = null; }
            if (drag) endDrag(false);
        });
        scope.addEventListener('click', (event) => {
            if (event.target.closest('[data-binder-prev]')) { event.stopPropagation(); go(-1); return; }
            if (event.target.closest('[data-binder-next]')) { event.stopPropagation(); go(1); return; }
            const pocket = event.target.closest('[data-pocket]');
            if (pocket) {
                event.stopPropagation();
                if (view.dataset.swiped && Date.now() - Number(view.dataset.swiped) < 350) return;
                if (Date.now() - quiet < 400) return;
                openZoom(Number(pocket.dataset.pocket), pocket.querySelector('[data-pocket-card]'));
            }
        });
        const key = (event) => {
            if (!view.isConnected) { root.document.removeEventListener('keydown', key, true); root.removeEventListener('resize', resize); return; }
            if (zoom && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeZoom(); return; }
            if (drag && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); drag.list = items.slice(); endDrag(false); return; }
            if (zoom || drag) return;
            if (event.target && event.target.closest && event.target.closest('input, textarea')) return;
            if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); go(1); }
            if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); go(-1); }
        };
        root.document.addEventListener('keydown', key, true);
        let wait = 0;
        const resize = () => {
            if (!view.isConnected) { root.removeEventListener('resize', resize); return; }
            clearTimeout(wait);
            wait = setTimeout(() => { if (drag) return; if (fit()) { page = Math.min(page, total() - 1); show(0); } }, 150);
        };
        root.addEventListener('resize', resize);
        fit();
        page = Math.min(page, total() - 1);
        show(0);
        // Desky se při otevření alba otevřou (kožené desky s erbem se přetočí kolem kroužků doleva); jen ozdoba, klepnutí propustí
        if (opts.lid && opts.cover && !calm() && coverEl) {
            const lid = root.document.createElement('div');
            lid.className = `hn-book-lid hn-book-${colorOf(opts.cover.color)}`;
            lid.setAttribute('aria-hidden', 'true');
            lid.innerHTML = `<span class="hn-book-stitch"></span>${cornersHtml()}${titleHtml(opts.cover, true)}`;
            coverEl.appendChild(lid);
            lid.addEventListener('animationend', (event) => { if (event.target === lid) lid.remove(); });
            setTimeout(() => lid.remove(), 2200);
        }
        return {
            go, page: () => page, layout: () => lay, open: (i) => openZoom(i, null), close: closeZoom, items: () => items.slice(),
            // Nové karty (např. po vyjmutí karty z vlastního alba) bez nového otevření okna
            setItems: (list) => { items = list.slice(); page = Math.max(opts.cover ? -1 : 0, Math.min(page, total() - 1)); show(0); }
        };
    };
    return { layout, pages, shellHtml, pocketHtml, pageHtml, zoomHtml, titleHtml, cornersHtml, placeRings, turnPage, mount, moveItem, RARE, COLORS, PAD, cache, openStore, storeUrl, lacking, ahead };
});
