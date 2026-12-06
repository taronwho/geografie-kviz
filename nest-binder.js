// Hnízdo: sběratelské album karet (docs/SOVICKA.md oddíl 24, přání hráče 1. 12. 2026). Album sbírky i Album stylů karet vypadají jako
// skutečné album: kožené desky (icons/textury/textura-kuze.webp), listy s průhlednými kapsami 3 × 3 nebo 2 × 3 podle displeje,
// v kapsách malé karty tvorů hráče nakreslené kódem hry (nest-card.js) v jejich stylu a póze. Listuje se šipkami, tažením prstem nebo
// klávesami (otočení listu jen transform a opacity), klepnutí kartu vyjme a zvětší, prstem nebo myší se dá volně otáčet (nest-tilt.js:
// rub, hrana a odlesk; při „omezit pohyb“ jen náklon do ±15° a listy se jen prolnou).
// Výkon: malé karty se kreslí líně jen pro viditelný list (pak tiše další list), jedna po druhé s pauzou, a jejich bitmapy (WebP)
// zůstávají v mezipaměti, takže další otevření alba je okamžité. Žádné inline styly v HTML (CSP): rozměry přes style.setProperty.
// Čisté části (rozvržení, HTML listu a kapes) jdou otestovat v Node bez DOMu (tests/nest-album-karty.test.js).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBinder = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const RATIO = 1512 / 1080;
    // Vzácnosti od Vzácné výš mají v kapse jemný třpyt (pořadí jako nest-cards.js TIERS)
    const RARE = ['vzacna', 'epicka', 'legendarni', 'extremni', 'neuveritelna', 'mega', 'luxus'];
    const GAP = 8;
    const PAD = 10;

    // ----- Rozvržení listu: 3 × 3, když se karty vejdou skoro stejně velké jako při 2 × 3 (jinak 2 × 3, na hodně malém displeji 2 × 2) -----
    const sizeFor = (w, h, cols, rows) => Math.floor(Math.max(0, Math.min((w - 2 * PAD - (cols - 1) * GAP) / cols, (h - 2 * PAD - (rows - 1) * GAP) / rows / RATIO)));
    const layout = (w, h) => {
        const nine = sizeFor(w, h, 3, 3);
        const six = sizeFor(w, h, 2, 3);
        const four = sizeFor(w, h, 2, 2);
        let pick = nine >= 0.86 * six && nine >= 54 ? { cols: 3, rows: 3, card: nine } : six >= 58 ? { cols: 2, rows: 3, card: six } : { cols: 2, rows: 2, card: four };
        pick = { ...pick, per: pick.cols * pick.rows };
        pick.pageW = pick.cols * pick.card + (pick.cols - 1) * GAP + 2 * PAD;
        pick.pageH = Math.round(pick.rows * pick.card * RATIO + (pick.rows - 1) * GAP + 2 * PAD);
        return pick;
    };
    const pages = (count, per) => Math.max(1, Math.ceil(count / per));

    // ----- HTML (bez stavu) -----
    // Obal alba: desky, okno s listem, listování a řádek „Strana 1 z 3“. head = co je nad albem (počítadla), empty = text prázdného alba.
    const shellHtml = ({ kind, count, head = '', empty = '' }) => `<div data-binder="${esc(kind)}" data-binder-count="${count}" class="hn-binder flex flex-col gap-2">
        ${head}
        ${count ? `<div data-binder-cover class="hn-binder-cover relative mx-auto flex w-full justify-center rounded-[1.1rem] p-2">
            <div data-binder-view class="hn-binder-view relative flex w-full items-center justify-center" tabindex="-1" aria-roledescription="album" aria-label="Album karet, listuj šipkami nebo tažením prstem">
                <i data-lucide="loader" class="hn-ink-2 h-6 w-6 motion-safe:animate-spin"></i>
            </div>
        </div>
        <div class="flex items-center gap-2">
            <button type="button" data-binder-prev aria-label="Předchozí list" class="hn-binder-arrow flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
            <p data-binder-page-no class="hn-ink-2 min-w-0 flex-1 text-center text-[12.5px] font-black tabular-nums" aria-live="polite">Strana 1</p>
            <button type="button" data-binder-next aria-label="Další list" class="hn-binder-arrow flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button>
        </div>` : `<p data-binder-empty class="hn-ink-2 px-1 text-[12.5px] font-semibold leading-snug">${esc(empty)}</p>`}
    </div>`;
    // Rub v kapse stylu bez tvora: item.back = třídy rubu té vzácnosti (Cards.backOf(tier).cls), true = společný rub
    const backHtml = (item) => `<span class="${esc(typeof item.back === 'string' ? item.back : 'hn-card-back')}"></span>`;
    // Jedna kapsa: karta (obrázek se dokreslí), fólie s leskem, u vzácných třpyt. item = { key, label, tier, attrs: {data-…: hodnota}, back }
    const pocketHtml = (item, index) => {
        if (!item) return '<span class="hn-pocket hn-pocket-empty" aria-hidden="true"><span class="hn-pocket-sleeve"></span></span>';
        const attrs = Object.entries(item.attrs || {}).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
        // Třpyt: vzácné styly a třpytivé tvory (třpytivá barva, vzor, Měsíční sova stříbřitě: item.shine)
        const rare = RARE.includes(item.tier) || Boolean(item.shine);
        return `<button type="button" data-pocket="${index}" data-pocket-key="${esc(item.key)}" data-tier="${esc(item.tier || '')}"${item.shine ? ` data-shine="${esc(item.shine)}"` : ''}${attrs} aria-label="${esc(item.label)}" class="hn-pocket${rare ? ' hn-pocket-rare' : ''}${item.shine === 'moon' ? ' hn-pocket-moon' : ''}${item.back ? ' hn-pocket-back' : ''}">
            <span class="hn-pocket-card" data-pocket-card>${item.back ? backHtml(item) : '<span class="hn-pocket-wait" aria-hidden="true"></span>'}</span>
            ${rare ? '<span class="hn-pocket-glint" aria-hidden="true"><i></i></span>' : ''}
            <span class="hn-pocket-sleeve" aria-hidden="true"></span>
        </button>`;
    };
    // List s kapsami (prázdné kapsy na konci posledního listu jsou jen průhledná fólie, žádné siluety)
    const pageHtml = (items, page, lay) => {
        const start = page * lay.per;
        const cells = Array.from({ length: lay.per }, (_, k) => pocketHtml(items[start + k], start + k)).join('');
        return `<div data-binder-page="${page}" class="hn-binder-page hn-binder-cols-${lay.cols}" role="group" aria-label="Strana ${page + 1}"><span class="hn-binder-holes" aria-hidden="true"><i></i><i></i><i></i></span>${cells}</div>`;
    };
    // Vyjmutá karta: zvětšená, otáčí se prstem (nest-tilt.js); dole zpět do alba a otevření karty (sdílení, styly, leštění)
    const zoomHtml = (item, openText, openIcon = 'layers') => `<div data-binder-zoom class="hn-zoom" role="group" aria-label="${esc(item.label)}">
        <div class="hn-zoom-dim" data-zoom-close></div>
        <div class="hn-zoom-stage">
            <div data-zoom-card data-tier="${esc(item.tier || '')}" class="hn-zoom-card${RARE.includes(item.tier) ? ' hn-pocket-rare' : ''}">
                <span data-zoom-box class="hn-zoom-face">${item.back ? backHtml(item) : '<i data-lucide="loader" class="h-6 w-6 text-white motion-safe:animate-spin"></i>'}</span>
            </div>
        </div>
        <div class="hn-zoom-bar grid grid-cols-2 gap-2">
            <button type="button" data-zoom-close class="btn-3d-light hn-soft flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold"><i data-lucide="book-open" class="h-4 w-4"></i>Do alba</button>
            ${openText ? `<button type="button" data-zoom-open class="btn-3d flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl bg-brand-700 px-3 text-sm font-black text-white"><i data-lucide="${esc(openIcon)}" class="h-4 w-4"></i>${esc(openText)}</button>` : ''}
        </div>
    </div>`;

    // ----- Mezipaměť malých karet (WebP bitmapy, sdílená mezi otevřeními alba; nejstarší se uvolní) -----
    const CACHE_MAX = 160;
    const cache = new Map();
    const remember = (key, url) => {
        cache.set(key, url);
        while (cache.size > CACHE_MAX) {
            const [old, oldUrl] = cache.entries().next().value;
            cache.delete(old);
            try { root.URL.revokeObjectURL(oldUrl); } catch (e) { /* nic */ }
        }
    };
    // Trvalá mezipaměť (Cache Storage, přežije zavření aplikace): malé karty se při dalším otevření alba jen načtou, nekreslí se znovu.
    // Klíč obsahuje stav tvora a den (nest-ui.js binderKey), STORE_V se zvedne při změně kreslení karet. Při každém otevření alba
    // se smažou uložené karty, které v albu už nejsou (stará verze tvora, včerejší den), takže úložiště neroste.
    const STORE_V = 1;
    const storeName = (kind) => `mudrlant-album-${kind}-v${STORE_V}`;
    const storeUrl = (key) => `${(root.location && root.location.origin) || ''}/__album/${encodeURIComponent(key)}`;
    const openStore = (kind) => {
        try { return kind && root.caches && root.location ? root.caches.open(storeName(kind)).catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); }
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

    // ----- Ovladač alba v otevřeném okně -----
    // opts: items (kapsy v pořadí), draw(item) → Promise<canvas 1080 × 1512> (kód hry), big(item, box) → Promise (velký náhled do boxu),
    // openText (text tlačítka u vyjmuté karty), onOpen(item), calm() → „omezit pohyb“, page (začáteční list),
    // sbText / sbIcon (tlačítko u karty ze Sbírky karet, např. Vyměnit kartu, oddíl 33b; bez něj karta ze sbírky tlačítko nemá)
    const mount = (scope, opts) => {
        const view = scope && scope.querySelector('[data-binder-view]');
        if (!view) return null;
        const overlay = scope.closest('#dialog-overlay') || scope;
        const panel = overlay.firstElementChild || scope;
        const items = opts.items || [];
        const calm = () => Boolean(opts.calm && opts.calm());
        let lay = null;
        let page = Math.max(0, opts.page || 0);
        let token = 0;
        // Rozpracované otočení listu: další listování ho hned dokončí (na pomalém telefonu se nic nezasekne)
        let settle = null;
        let zoom = null;
        // Výška okna s listem tak, aby se celé okno vešlo bez posouvání (měří se po vykreslení)
        const fit = () => {
            view.style.setProperty('height', '');
            const cover = view.parentElement;
            const over = panel.scrollHeight - panel.clientHeight;
            const want = Math.max(190, Math.min(view.clientHeight - Math.max(0, over), 560));
            view.style.setProperty('height', `${want}px`);
            const next = layout(view.clientWidth, want);
            const changed = !lay || next.per !== lay.per || next.card !== lay.card;
            lay = next;
            if (cover) cover.style.setProperty('--hn-card-w', `${lay.card}px`);
            view.style.setProperty('--hn-card-w', `${lay.card}px`);
            return changed;
        };
        const total = () => pages(items.length, lay.per);
        const label = () => {
            const no = scope.querySelector('[data-binder-page-no]');
            if (no) no.textContent = `Strana ${page + 1} z ${total()}`;
            const prev = scope.querySelector('[data-binder-prev]');
            const next = scope.querySelector('[data-binder-next]');
            if (prev) prev.disabled = page <= 0;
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
                const item = items[Number(el.dataset.pocket)];
                if (!item || item.back) continue;
                const url = cache.get(item.key);
                if (url) put(el, url); else later.push([el, item]);
            }
            // Viditelný list: karty se nakreslí (nebo načtou z trvalé mezipaměti) bez čekání na nečinnost a ukážou se všechny naráz
            // jemným prolnutím, místo aby naskakovaly jedna po druhé
            const ready = [];
            for (const [el, item] of later) {
                if (my !== token || !el.isConnected) return;
                ready.push([el, await small(item)]);
            }
            if (my !== token) return;
            for (const [el, url] of ready) if (url && el.isConnected) put(el, url, true);
            if (my !== token) return;
            // Předkreslení dalšího listu (bez DOMu), ať je listování plynulé
            const start = (page + 1) * lay.per;
            for (const item of items.slice(start, start + lay.per)) {
                if (my !== token) return;
                if (!item.back && !cache.has(item.key)) { await small(item); await pause(); }
            }
        };
        const drawing = new Map();
        const store = openStore(opts.store);
        // Úklid trvalé mezipaměti: nechá jen karty, které v albu teď jsou
        store.then(c => {
            if (!c) return;
            const keep = new Set(items.filter(item => !item.back).map(item => storeUrl(item.key)));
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
        const show = (dir = 0) => {
            const my = ++token;
            if (settle) settle();
            const html = pageHtml(items, page, lay);
            const old = view.querySelector('[data-binder-page]');
            const holder = root.document.createElement('div');
            holder.innerHTML = html;
            const el = holder.firstElementChild;
            el.style.setProperty('width', `${lay.pageW}px`);
            el.style.setProperty('height', `${lay.pageH}px`);
            view.querySelectorAll(':scope > :not([data-binder-page])').forEach(n => n.remove());
            if (old && dir && !calm()) {
                // Otočení listu: starý list se přetočí kolem hřbetu (vlevo, resp. vpravo), nový pod ním vyjede
                el.classList.add(dir > 0 ? 'hn-page-in-next' : 'hn-page-in-prev');
                view.appendChild(el);
                old.classList.add(dir > 0 ? 'hn-page-out-next' : 'hn-page-out-prev');
                const done = () => { if (settle !== done) return; settle = null; old.remove(); el.classList.remove('hn-page-in-next', 'hn-page-in-prev'); };
                settle = done;
                old.addEventListener('animationend', done, { once: true });
                setTimeout(done, 800);
            } else if (old && dir) {
                el.classList.add('hn-page-fade');
                view.appendChild(el);
                old.remove();
            } else {
                if (old) old.remove();
                view.appendChild(el);
            }
            label();
            paint(el, my).catch(() => {});
        };
        const go = (dir) => {
            if (zoom) return;
            const to = Math.max(0, Math.min(total() - 1, page + dir));
            if (to === page) return;
            page = to;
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
            holder.innerHTML = item.sb && !item.back ? zoomHtml(item, opts.sbText || '', opts.sbIcon || 'layers')
                : zoomHtml(item, item.back ? '' : opts.openText || '');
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
            zoom.addEventListener('click', (event) => {
                event.stopPropagation();
                if (event.target.closest('[data-zoom-open]')) { const it = item; closeZoom(); if (opts.onOpen) opts.onOpen(it); return; }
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
            const focus = zoom.querySelector('[data-zoom-close].btn-3d-light');
            if (focus) focus.focus({ preventScroll: true });
        };
        // ----- Ovládání: šipky, tažení prstem, klávesy, klepnutí na kapsu -----
        let swipe = null;
        view.addEventListener('pointerdown', (event) => { swipe = { x: event.clientX, y: event.clientY, t: Date.now() }; });
        view.addEventListener('pointerup', (event) => {
            if (!swipe) return;
            const dx = event.clientX - swipe.x;
            const dy = event.clientY - swipe.y;
            swipe = null;
            if (Math.abs(dx) > 40 && Math.abs(dx) > 1.3 * Math.abs(dy)) { view.dataset.swiped = String(Date.now()); go(dx < 0 ? 1 : -1); }
        });
        view.addEventListener('pointercancel', () => { swipe = null; });
        scope.addEventListener('click', (event) => {
            if (event.target.closest('[data-binder-prev]')) { event.stopPropagation(); go(-1); return; }
            if (event.target.closest('[data-binder-next]')) { event.stopPropagation(); go(1); return; }
            const pocket = event.target.closest('[data-pocket]');
            if (pocket) {
                event.stopPropagation();
                if (view.dataset.swiped && Date.now() - Number(view.dataset.swiped) < 350) return;
                openZoom(Number(pocket.dataset.pocket), pocket.querySelector('[data-pocket-card]'));
            }
        });
        const key = (event) => {
            if (!view.isConnected) { root.document.removeEventListener('keydown', key, true); root.removeEventListener('resize', resize); return; }
            if (zoom && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeZoom(); return; }
            if (zoom) return;
            if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); go(1); }
            if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); go(-1); }
        };
        root.document.addEventListener('keydown', key, true);
        let wait = 0;
        const resize = () => {
            if (!view.isConnected) { root.removeEventListener('resize', resize); return; }
            clearTimeout(wait);
            wait = setTimeout(() => { if (fit()) { page = Math.min(page, total() - 1); show(0); } }, 150);
        };
        root.addEventListener('resize', resize);
        fit();
        page = Math.min(page, total() - 1);
        show(0);
        return { go, page: () => page, layout: () => lay, open: (i) => openZoom(i, null), close: closeZoom };
    };
    return { layout, pages, shellHtml, pocketHtml, pageHtml, zoomHtml, mount, RARE, cache };
});
