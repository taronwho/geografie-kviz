// Hnízdo: skutečná karta v Burze a v okně Od Mudrlanta (přání hráče 7. 12. 2026: „Když je vystavena v burze karta, měla by být vidět
// konkrétní karta a mělo by si ji dát rozkliknout a otáčet, aby hráč věděl, co si kupuje. Akorát přes to bude nějaký vodoznak, ze kterého
// bude jasné, že je to na prodej a není to jeho.“). Malá karta v seznamu je zmenšená hotová sběratelská karta (nest-card.js, stejná data
// jako karta ve Sbírce karet: Nest.sbCardData na malém stavu s jedinou kartou pod klíčem, pod kterým ji hráč dostane, např. burza|<id
// nabídky>, takže sériové číslo i póza sedí). Kreslí se líně: až když se seznam (data-burza-scroll) ke kartě doposouvá, jedna po druhé
// v nečinnosti, zmenšené obrázky drží mezipaměť (stejně jako malé karty v profilu tvora), do nakreslení zástupce s tvorem. Klepnutí
// kartu zvětší ve stejném okně jako vyjmutá karta v albu (nest-binder.js zoomHtml, otáčení prstem nest-tilt.js, živé vrstvy
// nejvzácnějších stylů nest-cards-ui.js liveHtml). Vodoznak (Na prodej v Burze, Náhled v okně Od Mudrlanta) je jen vrstva CSS nad lícem
// (src/input.css .hn-kn-mark), do obrázku karty se nikdy nekreslí, takže koupená karta ve Sbírce karet ho nemá. Dárky a výměny
// karet mezi kamarády ukazují stejnou kartu bez vodoznaku. createController v nest-ui.js volá create(ctx). Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBurzaKarta = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const node = typeof module === 'object' && module.exports;
    const Cards = node ? require('./nest-cards.js') : root.MudrlantNestCards;
    const Ukazky = node ? require('./nest-karty-ukazky.js') : root.MudrlantNestKartyUkazky;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    // Vodoznaky: prodej (karta na burze), nahled (skládačka Od Mudrlanta)
    const MARKS = { prodej: 'Na prodej', nahled: 'Náhled' };
    const markOf = (mark) => (MARKS[mark] ? mark : '');
    const markHtml = (mark) => (markOf(mark) ? `<span data-kn-mark="${mark}" class="hn-kn-mark hn-kn-mark-${mark}" aria-hidden="true"><span class="hn-kn-mark-band">${MARKS[mark]}</span></span>` : '');
    const look = (card) => (card.c && card.c !== 'puvodni' ? `${card.sp}~${card.c}` : card.sp);
    // Karta z náhledu (cizí vstup už prošel Nest.marketView, cardTradeView či giftRowView): { sp, s, c?, o? } nebo null
    const cleanCard = (card) => {
        if (!card || typeof card !== 'object' || typeof card.sp !== 'string' || !Cards.isCardStyle(card.s)) return null;
        const out = { sp: card.sp, s: card.s };
        if (typeof card.c === 'string' && card.c && card.c !== 'puvodni') out.c = card.c;
        if (card.o && typeof card.o === 'object' && Object.keys(card.o).length) out.o = { ...card.o };
        return out;
    };
    // Data karty pro nest-card.js. spec = { key, card, day } (cizí karta: jako ve Sbírce karet pod klíčem key; day = created_at nabídky,
    // Nest.cardDay), { key, ref, day } (vlastní karta hráče k předání, Nest.parseRef; vzácnost tvora jako u nového majitele, given)
    // nebo { key, creature, card } (tvor od Mudrlanta s kartou: karta tvora jako u hráče). state = stav hráče (semeno).
    // Starší karta bezobratlého (oddíl 97) je po přesunu super vzácná jen u toho, kdo ji má: v prodeji a ve výměně se ukáže tak, jak ji
    // dostane nový majitel, ať obě strany vidí totéž
    const given = (Nest, d, day, today) => (d && Nest.isBugSp(d.sp) && !Nest.wasSuper(d.sp, Nest.cardDay(d.sp, day, today)) ? { ...d, tier: Nest.SPECIES[d.sp].tier } : d);
    const dataOf = (Nest, spec, state, today) => {
        if (!Nest || !spec) return null;
        try {
            if (spec.ref) {
                const p = Nest.parseRef(spec.ref);
                if (!p) return null;
                if (p.kind === 'sb') return given(Nest, Nest.sbCardData(state, p.key), spec.day, today);
                const d = Nest.cardData(state, p.id, today);
                return d ? given(Nest, { ...d, card: p.s }, spec.day, today) : null;
            }
            if (spec.creature) {
                const d = Nest.cardData({ ...Nest.emptyState(), seed: (state && state.seed) || '', c: { nahled: spec.creature } }, 'nahled', today);
                return d && spec.card ? { ...d, card: spec.card.s } : null;
            }
            const card = cleanCard(spec.card);
            if (!card) return null;
            const key = String(spec.key || 'nahled');
            // Už přijatá karta (historie) má den ze Sbírky karet
            const had = state && state.sb && Object.prototype.hasOwnProperty.call(state.sb, key) ? state.sb[key].d : '';
            return Nest.sbCardData({ seed: (state && state.seed) || '', sb: { [key]: { ...card, d: had || Nest.cardDay(card.sp, spec.day, today) } } }, key);
        } catch (e) { return null; }
    };
    // Malá karta: tlačítko (zvětšení) nebo jen obrázek (open: false, např. uvnitř tlačítka výběru). Do nakreslení je
    // hned vidět hotová ukázka stylu s tvorem (nest-karty-ukazky.js, oddíl 144). still = zůstane jen ukázka, skutečná karta se nekreslí
    // (dlaždice výběru stylu, kterých je přes dvě stě). attrs = další atributy (např. data-mcard pro testy), label = co to je (čtečky).
    const thumbHtml = (Nest, spec, cls = 'h-14 w-10', opts = {}) => {
        const card = cleanCard(spec.card);
        const s = (card && card.s) || spec.s || '';
        const tier = Cards.tierOf(s);
        const mark = markOf(spec.mark);
        const pic = card && Nest ? Nest.owlArt(look(card), 5) : '';
        const sample = Ukazky ? Ukazky.html(s, pic, 'hn-kn-ph') : '';
        const art = sample || (pic ? `<img src="${esc(pic)}" alt="" class="hn-kn-ph h-[84%] w-[94%] object-contain" draggable="false" decoding="async">` : '');
        const inner = `${art}<span data-kn-img class="hn-kn-img" aria-hidden="true"></span>${markHtml(mark)}`;
        const base = `${opts.still && sample ? 'data-kn-still' : 'data-kn-thumb'}="${esc(spec.key)}" data-kn-s="${esc(s)}"${mark ? ` data-kn-marked="${mark}"` : ''}${opts.attrs ? ` ${opts.attrs}` : ''} class="hn-mcard hn-kn-thumb hn-tier-${esc(tier)} ${cls} relative flex shrink-0 items-end justify-center overflow-hidden rounded-md"`;
        if (opts.open === false) return `<span ${base} aria-hidden="true">${inner}</span>`;
        const label = `Zvětšit kartu${opts.label ? `: ${opts.label}` : ''}${mark === 'prodej' ? ', na prodej' : ''}`;
        return `<button type="button" data-kn-open="${esc(spec.key)}" ${base} aria-label="${esc(label)}">${inner}</button>`;
    };

    const create = (ctx) => {
        const { deps, Nest, load, today } = ctx;
        const Card = node ? null : root.MudrlantNestCard;
        // Zvětšená karta s tlačítky Hnízda: Binder z nest-ui.js (withButtons), bez něj podoba bez tříd tlačítek
        const Binder = ctx.Binder || (node ? require('./nest-binder.js') : root.MudrlantNestBinder);
        const Tilt = node ? require('./nest-tilt.js') : root.MudrlantNestTilt;
        const CardsUi = node ? require('./nest-cards-ui.js') : root.MudrlantNestCardsUi;
        const calm = () => Boolean(deps && deps.reducedMotion && deps.reducedMotion());
        // Co je za kterým klíčem (thumbHtml si to zapíše, kreslení a zvětšení to čtou); nejstarší se zapomenou
        const specs = new Map();
        const SPECS_MAX = 240;
        const keep = (spec) => {
            specs.delete(spec.key);
            specs.set(spec.key, spec);
            while (specs.size > SPECS_MAX) specs.delete(specs.keys().next().value);
        };
        const thumb = (spec, cls, opts = {}) => { if (spec && spec.key) keep(spec); return thumbHtml(Nest, spec, cls, opts); };
        const data = (spec) => dataOf(Nest, spec, load(), today());
        // ----- Mezipaměť zmenšených karet (klíč = otisk dat karty, jako u karet v albu); nejstarší se uvolní -----
        const urls = new Map();
        const URLS_MAX = 160;
        const remember = (key, url) => {
            urls.set(key, url);
            while (urls.size > URLS_MAX) {
                const [old, oldUrl] = urls.entries().next().value;
                urls.delete(old);
                try { root.URL.revokeObjectURL(oldUrl); } catch (e) { /* nic */ }
            }
        };
        const keyOf = (d) => `${d.card}|${Nest.Cards.hash(JSON.stringify(d))}`;
        const pause = () => new Promise(resolve => (root.requestIdleCallback ? root.requestIdleCallback(() => resolve(), { timeout: 120 }) : setTimeout(resolve, 16)));
        // Plné plátno karty zmenšené na šířku malé karty (podle hustoty pixelů, nejvýš 3×)
        const shrink = (big, cssW) => new Promise(resolve => {
            const scale = Math.min(3, Math.max(1, root.devicePixelRatio || 1));
            const w = Math.max(48, Math.min(320, Math.round(cssW * scale)));
            const small = root.document.createElement('canvas');
            small.width = w;
            small.height = Math.round(w * big.height / big.width);
            const g = small.getContext('2d');
            g.imageSmoothingQuality = 'high';
            g.drawImage(big, 0, 0, small.width, small.height);
            small.toBlob(blob => resolve(blob || null), 'image/webp', 0.88);
        });
        const put = (el, url) => {
            const box = el.querySelector('[data-kn-img]');
            if (!box || !url) return;
            box.innerHTML = `<img src="${esc(url)}" alt="" draggable="false" decoding="async">`;
            el.dataset.knDrawn = '1';
        };
        // Fronta kreslení: jedna karta po druhé, mezi nimi pauza; karta, která mezitím zmizela z okna, se přeskočí
        const queue = [];
        let running = false;
        const drawing = new Map();
        const small = (d, cssW) => {
            const k = keyOf(d);
            if (urls.has(k)) return Promise.resolve(urls.get(k));
            if (drawing.has(k)) return drawing.get(k);
            const job = Promise.resolve().then(() => Card.render(d, { style: d.card })).then(big => (big ? shrink(big, cssW) : null)).then(blob => {
                const url = blob ? root.URL.createObjectURL(blob) : '';
                if (url) remember(k, url);
                drawing.delete(k);
                return url;
            }, () => { drawing.delete(k); return ''; });
            drawing.set(k, job);
            return job;
        };
        const run = async () => {
            if (running) return;
            running = true;
            try {
                while (queue.length) {
                    const el = queue.shift();
                    if (!el.isConnected || el.dataset.knDrawn) continue;
                    const d = data(specs.get(el.dataset.knThumb));
                    if (!d) { el.dataset.knDrawn = '0'; continue; }
                    const url = await small(d, el.clientWidth || 40);
                    if (el.isConnected) put(el, url);
                    await pause();
                }
            } finally { running = false; }
        };
        const want = (el) => { if (!queue.includes(el)) queue.push(el); run(); };
        let seen = null;
        const observer = () => {
            if (seen !== null) return seen;
            seen = typeof root.IntersectionObserver === 'function' ? new root.IntersectionObserver(entries => {
                for (const entry of entries) if (entry.isIntersecting) { seen.unobserve(entry.target); want(entry.target); }
            }, { rootMargin: '200px 0px' }) : false;
            return seen;
        };
        // Klepnutí na malou kartu ji zvětší: posluchač v zachytávací fázi na okně (okno #dialog-overlay zůstává, mění se jen obsah);
        // zvětšení se přidá do okna, ve kterém karta je (i okno rozbalení dárku #nest-unwrap nad Burzou, nest-rozbaleni-ui.js)
        const hooked = new WeakSet();
        const hook = (overlay) => {
            if (!overlay || hooked.has(overlay) || !overlay.addEventListener) return;
            hooked.add(overlay);
            overlay.addEventListener('click', (event) => {
                const btn = event.target && event.target.closest ? event.target.closest('[data-kn-open]') : null;
                if (!btn || !overlay.contains(btn) || (zoom && zoom.contains(btn))) return;
                event.preventDefault();
                event.stopPropagation();
                open(btn.dataset.knOpen, overlay);
            }, true);
        };
        // Po každém vykreslení okna: malé karty z mezipaměti hned, ostatní až budou vidět
        const paint = (overlay) => {
            if (!overlay || !overlay.querySelectorAll) return;
            hook(overlay);
            if (!Card) return;
            const io = observer();
            for (const el of overlay.querySelectorAll('[data-kn-thumb]:not([data-kn-drawn])')) {
                const d = data(specs.get(el.dataset.knThumb));
                if (!d) continue;
                const k = keyOf(d);
                if (urls.has(k)) { put(el, urls.get(k)); continue; }
                if (io) io.observe(el); else want(el);
            }
        };
        // ----- Zvětšená karta: vzhled a otáčení jako vyjmutá karta v albu, dole Zavřít; vodoznak zůstává nad lícem -----
        let zoom = null;
        let zoomUrl = '';
        const dropUrl = () => { if (zoomUrl) { try { root.URL.revokeObjectURL(zoomUrl); } catch (e) { /* nic */ } zoomUrl = ''; } };
        const onKey = (event) => { if (zoom && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); } };
        const close = () => {
            root.document.removeEventListener('keydown', onKey, true);
            if (!zoom) { dropUrl(); return; }
            const el = zoom;
            zoom = null;
            if (!el.isConnected) { dropUrl(); return; }
            el.classList.add('hn-zoom-out');
            setTimeout(() => { el.remove(); if (!zoom) dropUrl(); }, calm() ? 10 : 260);
        };
        const open = (key, host) => {
            const spec = specs.get(key);
            const overlay = host && host.isConnected ? host : root.document && root.document.getElementById('dialog-overlay');
            if (!spec || !overlay || !Binder || !Card) return;
            const d = data(spec);
            if (!d) return;
            if (zoom) { zoom.remove(); zoom = null; dropUrl(); }
            const mark = markOf(spec.mark);
            const tier = Cards.tierOf(d.card);
            const label = `Sběratelská karta: ${d.species}, ${Cards.tierName(tier)}${mark === 'prodej' ? ', na prodej' : mark === 'nahled' ? ', náhled' : ''}`;
            const holder = root.document.createElement('div');
            holder.innerHTML = Binder.zoomHtml({ key, label, tier }, '', { text: 'Zavřít', icon: 'x' }, ctx.duel ? ctx.duel.cardLine(d.sp) : '');
            const el = holder.firstElementChild;
            el.dataset.knZoom = key;
            if (mark) el.dataset.knMarked = mark;
            if (calm()) el.classList.add('hn-zoom-calm');
            zoom = el;
            overlay.appendChild(el);
            if (deps && deps.renderIcons) deps.renderIcons(el);
            el.addEventListener('click', (event) => { event.stopPropagation(); if (event.target.closest('[data-zoom-close]')) close(); });
            const box = el.querySelector('[data-zoom-box]');
            const low = urls.get(keyOf(d));
            box.innerHTML = `${low ? `<img src="${esc(low)}" alt="" class="hn-zoom-low" draggable="false">` : '<i data-lucide="loader" class="h-6 w-6 text-white motion-safe:animate-spin"></i>'}${markHtml(mark)}`;
            if (!low && deps && deps.renderIcons) deps.renderIcons(box);
            if (Tilt) Tilt.zoom(el.querySelector('[data-zoom-card]'), { calm: calm() });
            Card.render(d, { style: d.card, live: true }).then(big => new Promise(resolve => big.toBlob(blob => resolve(blob), 'image/png'))).then(blob => {
                if (zoom !== el || !blob) return;
                dropUrl();
                zoomUrl = root.URL.createObjectURL(blob);
                const def = Card.CARD_STYLES[d.card];
                box.innerHTML = `<img src="${esc(zoomUrl)}" alt="${esc(label)}" data-card-preview data-style="${esc(d.card)}" draggable="false">${def && def.live && CardsUi ? CardsUi.liveHtml(def.live) : ''}${markHtml(mark)}`;
            }).catch(() => {});
            root.document.addEventListener('keydown', onKey, true);
            const focus = el.querySelector('[data-zoom-close].btn-3d-light');
            if (focus) focus.focus({ preventScroll: true });
        };
        return { thumb, paint, open, close, data, isOpen: () => Boolean(zoom && zoom.isConnected) };
    };
    return { create, thumbHtml, markHtml, dataOf, cleanCard, MARKS };
});
