// Hnízdo: přechody mezi obrazovkami, část ovladače nest-ui.js. Přechod Hnízdo ↔ Soví les (let kamery po panoramatu cesty do
// lesa), přechod krmítko ↔ Soví les, předem připravená místa a plynulý posun mezi hnízdy (docs/SOVICKA.md oddíl 25), přejetí
// prstem a šipky na klávesnici mezi místy. Jen transform a opacity; při „omezit pohyb“ jen prolnutí.
// createController v nest-ui.js volá create(ctx) na místě, kde kód dřív byl: ctx dává pomocníky a kroky ovladače, sdílený
// stav ovladače se čte i zapisuje přes ctx. Žádné inline styly (CSP), rozměry přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPrechodyUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const create = (ctx) => {
        const {
            ART, calm, current, deps, entryMarketSync, fitScene, here, img, isHome, kad, lesBg, lesLight, levels, load, Nest, nestHtml, nowMs, owlCut,
            panoBg, placeScene, pragueHour, root, showEvents, shownPlaces, timeOfDay, tint, today, render
        } = ctx;
        // ----- Přechod Hnízdo ↔ Soví les (5 s: ikony pozvolna zmizí, let kamery, ikony se vrátí): jeden plynulý pohyb kamery po „světě“ = panoramatu cesta-do-lesa (souřadnice
        // v pixelech panoramatu). Dub (hnizdo-strom-*), panorama a Soví les jsou do světa usazené podle změřených kotev (šablonové
        // porovnání: dutina dubu v panoramatu, police Sovího lesa v panoramatu), takže se při prolínání dutina i police nehnou ani
        // nezmění velikost. Scéna hnízda sedí v dutině, voliéra Sovího lesa na svém místě v panoramatu. Kamera (střed a přiblížení) jde
        // po monotónní kubické křivce přes 4 záběry (hnízdo → dub → cesta → les) s jediným easingem pro celý přechod, všechny vrstvy
        // počítá z téhož průběhu (snímky Web Animations se stejným startem, běží v kompozitoru, jen transform a opacity). Dospělá sova
        // při posílání do lesa (a vzetí do hnízda) cupitá s kamerou po cestě (poskoky, nelétá) až na svou polici či do hnízda.
        // Cílová obrazovka se vykreslí pod vrstvu jednou předem, obrázky se přednačtou a dekódují; klepnutí přechod přeskočí.
        // Při „omezit pohyb“ jen krátké prolnutí. -----
        // Dutina v obrázku dubu (hnizdo-strom-*, 1080 × 1912; soumrak a noc jsou úpravy denního, stejná poloha): střed x, y, šířka, výška otvoru
        const HOLLOW = [0.3309, 0.3622, 0.2207, 0.145];
        // Obrázek hnízda (hnizdo-*, 1080 × 1912) v obrázku dubu: levý horní roh (x, y) a měřítko v podílech obrázku dubu, změřeno
        // šablonovým porovnáním (dutina, mech, kůra kolem). Scéna hnízda se do dubu klade přesně podle něj, ať mech a dutina obou
        // obrázků leží na sobě (jinak se při prolnutí ukážou dvě mechová hnízda nad sebou a sova změní velikost)
        const NEST_IN_OAK = [0.1541, 0.21754, 0.338];
        // Usazení obrázků do světa (panorama 1800 × 1016): levý horní roh a měřítko (px světa na px obrázku), změřeno šablonovým porovnáním
        const WORLD = {
            w: 1800, h: 1016,
            // Dub = zostřený výřez panoramatu (levý okraj, 867 × 1536 px zdroje, docs/OBRAZKY.md č. 1436–1438): stejný strom jako v panoramatu,
            // takže se při prolnutí panorama → dub nic nemění (dřív to byla jiná malba s jinými větvemi)
            oak: { x: 0, y: 0, k: 0.5314, w: 1080, h: 1912 },
            les: { x: 1244, y: 128.5, k: 0.33, w: 1080, h: 1912 }
        };
        const TRIP_MS = 5000;
        // Průběh kamery: sinusový rozjezd i dojezd (rychlost se mění plynule, bez špičky uprostřed)
        const tripEase = (t) => (1 - Math.cos(Math.PI * t)) / 2;
        // Monotónní kubická interpolace (Fritsch–Butland): spojitá rychlost v uzlech a žádné přestřelení za krajní záběr
        const spline = (knots, values) => {
            const n = knots.length;
            const h = knots.slice(1).map((k, i) => k - knots[i]);
            const d = values.slice(1).map((v, i) => (v - values[i]) / h[i]);
            const m = values.map((_, i) => {
                if (i === 0) return d[0];
                if (i === n - 1) return d[n - 2];
                if (d[i - 1] * d[i] <= 0) return 0;
                return 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
            });
            return (u) => {
                let i = 0;
                while (i < n - 2 && u > knots[i + 1]) i++;
                const s = Math.max(0, Math.min(1, (u - knots[i]) / h[i]));
                const s2 = s * s;
                const s3 = s2 * s;
                return (2 * s3 - 3 * s2 + 1) * values[i] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * values[i + 1] + (s3 - s2) * h[i] * m[i + 1];
            };
        };
        // Hladká křivka přes body (Catmull–Rom s nerovnoměrnými uzly): rychlost v uzlech se nikdy nevynuluje, kamera se nezastaví
        const curve = (knots, values) => {
            const n = knots.length;
            const m = values.map((_, i) => {
                if (i === 0) return (values[1] - values[0]) / (knots[1] - knots[0]);
                if (i === n - 1) return (values[n - 1] - values[n - 2]) / (knots[n - 1] - knots[n - 2]);
                return (values[i + 1] - values[i - 1]) / (knots[i + 1] - knots[i - 1]);
            });
            return (u) => {
                let i = 0;
                while (i < n - 2 && u > knots[i + 1]) i++;
                const h = knots[i + 1] - knots[i];
                const s = Math.max(0, Math.min(1, (u - knots[i]) / h));
                const s2 = s * s;
                const s3 = s2 * s;
                return (2 * s3 - 3 * s2 + 1) * values[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * values[i + 1] + (s3 - s2) * h * m[i + 1];
            };
        };
        const ramp = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
        // Měkké prolnutí (bez ostrého začátku a konce)
        const smooth = (v) => v * v * (3 - 2 * v);
        const tripArt = (tod) => [`${ART}/hnizdo-strom-${tod}.webp`, panoBg(tod), lesBg(tod), `${ART}/hnizdo-${tod}.webp`, `${ART}/prechod-kmen.webp`];
        const preloaded = new Map();
        const preloadTrip = () => {
            if (typeof Image === 'undefined') return Promise.resolve(false);
            // Kromě kulis i sovy druhé obrazovky (les ↔ hnízdo), ať se cílová obrazovka pod vrstvou nevykresluje s nenačtenými obrázky
            let owls = [];
            let tubs = [];
            try {
                const state = current();
                const ids = ctx.view === 'nest' ? Nest.forest(state, 'les').slice(ctx.forestPage * Nest.PERCHES, (ctx.forestPage + 1) * Nest.PERCHES) : [Nest.nestId(state)];
                owls = ids.filter(id => id && state.c[id] && state.c[id].hatched).map(id => Nest.owlArt(Nest.lookOf(state.c[id]), ctx.view === 'nest' ? 5 : Nest.creatureView(state, id, today()).phase || 5));
                tubs = kad.files([...Nest.forest(state), Nest.nestId(state)].filter(id => id && state.c[id] && state.c[id].hatched).map(id => Nest.lookOf(state.c[id])));
            } catch (error) { owls = []; }
            const list = [...tripArt(timeOfDay(pragueHour())), ...owls, ...tubs].map(src => {
                if (!preloaded.has(src)) {
                    const image = new Image();
                    image.decoding = 'async';
                    image.src = src;
                    preloaded.set(src, { image, ready: (image.decode ? image.decode() : Promise.resolve()).then(() => true, () => false) });
                }
                return preloaded.get(src).ready;
            });
            return Promise.all(list).then(all => all.every(Boolean));
        };
        let trip = null; // běžící přechod { finish }
        const finishTrip = () => { if (trip) trip.finish(); };
        // Kopie části obrazovky do vrstvy přechodu: bez id, akcí a značek, podle kterých se hledají obrazovky (nejde na ni klepnout)
        const TRIP_STRIP = '.hn-amb, .hn-rim, .hn-sheen, .hn-iris, .hn-glint, .hn-zzz-wrap, .hn-fxbox, .hn-glow, .hn-sparkle, .hn-spark, .hn-heat, .hn-flash, .hn-prsk-ray';
        const GHOST_ATTRS = ['id', 'data-action', 'data-nest-screen', 'data-nest-stage', 'data-nest-swipe', 'data-nest-creature', 'data-forest-box', 'data-forest-wrap', 'data-nest-fx', 'data-nest-feathers', 'data-perch'];
        const stripGhost = (copy) => {
            for (const node of [copy, ...copy.querySelectorAll('*')]) {
                if (node.hasAttribute('data-nest-stage')) node.classList.add('hn-stage-copy'); // drží usazení tvora v pelíšku
                for (const name of GHOST_ATTRS) node.removeAttribute(name);
            }
            copy.setAttribute('aria-hidden', 'true');
            copy.classList.remove('fade-in');
            return copy;
        };
        const ghost = (el, strip = true) => {
            const copy = stripGhost(el.cloneNode(true));
            // Během letu kamery pryč s nejdražšími vrstvami pro grafiku mobilu (prolínání barev, světlušky, paprsky, třpyt): při
            // oddálení nejsou vidět a na telefonu kvůli nim snímky trhaly. Hlavní světlo na sově (.hn-shade) a stín zůstávají.
            if (strip) copy.querySelectorAll(TRIP_STRIP).forEach(node => node.remove());
            return copy;
        };
        const rectIn = (el, base) => { const r = el.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; };
        // Vrstva světa: prvek s vlastní velikostí (w × h px), roh vlevo nahoře; do světa ho usadí poloha (x, y) a měřítko k (px světa na px prvku)
        const worldLayer = (el, w, h, place) => {
            el.classList.add('hn-trip-layer', 'absolute', 'left-0', 'top-0');
            el.style.width = `${w}px`;
            el.style.height = `${h}px`;
            return { el, ...place };
        };
        const tf = (x, y, s) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(5)})`;
        // to = 'forest' | 'nest'; owl = { id, sp } (sova jde s kamerou); hotovo = cílová obrazovka vykreslená a vrstva pryč
        const travel = (to, owl = null) => {
            finishTrip();
            const content = deps.appContent;
            const fromRoot = root();
            const go = () => { ctx.view = to; render(); if (to === 'forest') entryMarketSync(); };
            if (typeof document === 'undefined' || !fromRoot || !content.getBoundingClientRect || !document.body.animate) { go(); return; }
            // Vjížděcí animace obrazovky (.fade-in: posun o 10 px zespodu) by posunula měření poloh scény a voliéry, takže by kamera
            // dojela o kus vedle a na konci by se obraz při prolnutí posunul; pod vrstvou přechodu není vidět, proto ji vypneme
            const settleRoot = (scope) => { if (scope) [scope, ...scope.querySelectorAll('.fade-in')].forEach(el => el.classList.remove('fade-in')); };
            settleRoot(fromRoot);
            const base = content.getBoundingClientRect();
            const W = base.width;
            const H = base.height;
            const forward = to === 'forest';
            const fromStage = fromRoot.querySelector('[data-nest-stage]');
            const fromBox = fromRoot.querySelector('[data-forest-box]');
            const owlIn = (scope) => scope && owl && (scope.querySelector(`[data-action="nest-owl"][data-id="${owl.id}"]`) || scope.querySelector('[data-nest-creature] .hn-scale') || scope.querySelector('[data-nest-creature]'));
            const fromOwl = owlIn(fromRoot);
            const fromOwlRect = fromOwl ? rectIn(fromOwl, base) : null;
            const fromStageRect = fromStage ? rectIn(fromStage, base) : null;
            const fromBoxRect = fromBox ? rectIn(fromBox, base) : null;
            const overlay = document.createElement('div');
            overlay.className = 'hn-trip';
            overlay.dataset.nestTrip = calm() ? 'fade' : to;
            overlay.setAttribute('aria-hidden', 'true');
            overlay.style.left = `${base.left}px`;
            overlay.style.top = `${base.top}px`;
            overlay.style.width = `${W}px`;
            overlay.style.height = `${H}px`;
            // Výchozí obrazovka (kopie) nahoře: dokud se nic nehýbe, vypadá vrstva stejně jako obrazovka pod ní
            // Výchozí obrazovka beze změny (jen se rozplyne na místě), ať na začátku nic neproblikne
            const snapshot = ghost(fromRoot, false);
            snapshot.classList.add('absolute', 'inset-0');
            overlay.appendChild(snapshot);
            const anims = [];
            let done = false;
            let frame = 0;
            const end = () => {
                if (done) return;
                done = true;
                if (frame) cancelAnimationFrame(frame);
                anims.forEach(a => { try { a.cancel(); } catch (e) { /* už skončila */ } });
                if (held) held.classList.remove('hn-hold');
                overlay.remove();
                if (trip && trip.overlay === overlay) trip = null;
            };
            let held = null;
            trip = { overlay, finish: end };
            // Klepnutí přechod přeskočí (cíl už je vykreslený pod vrstvou)
            overlay.addEventListener('pointerdown', end);
            document.body.appendChild(overlay);
            go();
            if (calm()) {
                // Omezit pohyb: jen prolnutí staré obrazovky do nové
                const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease', fill: 'forwards' });
                anims.push(fade);
                fade.onfinish = end;
                return;
            }
            const newRoot = root();
            settleRoot(newRoot);
            // Cílová obrazovka pod vrstvou stojí (dech, mrkání, rozhlížení) ve stejné chvíli jako její kopie v přechodu; rozběhne se
            // až po doletu, jinak by se při závěrečném prolnutí ukázaly dvě sovy (kopie a skutečná, která se mezitím pohnula)
            if (newRoot) { held = newRoot; held.classList.add('hn-hold'); }
            const toStage = newRoot && newRoot.querySelector('[data-nest-stage]');
            const toBox = newRoot && newRoot.querySelector('[data-forest-box]');
            const toOwl = owlIn(newRoot);
            const nestStage = forward ? fromStage : toStage;
            const forestBox = forward ? toBox : fromBox;
            const stageRect = (forward ? fromStageRect : toStage && rectIn(toStage, base)) || { x: 0, y: 0, w: W, h: H * 0.6 };
            const boxRect = (forward ? toBox && rectIn(toBox, base) : fromBoxRect) || { x: W * 0.15, y: 0, w: W * 0.7, h: H };
            const nestOwl = forward ? fromOwlRect : toOwl && rectIn(toOwl, base);
            const perchOwl = forward ? toOwl && rectIn(toOwl, base) : fromOwlRect;
            const tod = timeOfDay(pragueHour());
            // --- Usazení vrstev do světa ---
            const oak = WORLD.oak;
            const hollow = { x: oak.x + HOLLOW[0] * oak.w * oak.k, y: oak.y + HOLLOW[1] * oak.h * oak.k, w: HOLLOW[2] * oak.w * oak.k, h: HOLLOW[3] * oak.h * oak.k };
            // Scéna hnízda v dutině: pozadí scény (object-cover, object-position 50 % 60 %) leží přesně na své kresbě v obrázku dubu,
            // nezávisle na poměru stran scény na daném telefonu; měkce zakulacený okraj (maska) se prolne do dubu kolem
            const bgS = Math.max(stageRect.w / oak.w, stageRect.h / oak.h);
            const bgX = (stageRect.w - oak.w * bgS) * 0.5;
            const bgY = (stageRect.h - oak.h * bgS) * 0.6;
            const stageK = NEST_IN_OAK[2] * oak.k / bgS;
            const stagePlace = { x: oak.x + NEST_IN_OAK[0] * oak.w * oak.k - bgX * stageK, y: oak.y + NEST_IN_OAK[1] * oak.h * oak.k - bgY * stageK, k: stageK };
            // Voliéra: obrázek sovi-les v boxu jako object-cover, box tedy leží ve světě tam, kde jeho výřez obrázku
            const les = WORLD.les;
            const cover = Math.max(boxRect.w / les.w, boxRect.h / les.h);
            const boxPlace = { x: les.x + (les.w * cover - boxRect.w) / 2 / cover * les.k, y: les.y + (les.h * cover - boxRect.h) / 2 / cover * les.k, k: les.k / cover };
            // --- Záběry kamery: střed (x, y ve světě) a přiblížení z (px obrazovky na px světa) ---
            const shot = (rect, place) => {
                const z = 1 / place.k;
                return { x: place.x - (rect.x - W / 2) / z, y: place.y - (rect.y - H / 2) / z, z };
            };
            const camNest = shot(stageRect, stagePlace);
            const camLes = shot(boxRect, boxPlace);
            // Záběr na dub v místě, kde se dub prolne do panoramatu: celý záběr leží v obou obrázcích (bez okrajů při prolnutí)
            const both = { x0: Math.max(0, oak.x), x1: Math.min(WORLD.w, oak.x + oak.w * oak.k), y0: Math.max(0, oak.y), y1: Math.min(WORLD.h, oak.y + oak.h * oak.k) };
            const oakH = Math.min(both.y1 - both.y0, (both.x1 - both.x0) * H / W) * 0.84;
            const camOak = { x: (both.x0 + both.x1) / 2, y: Math.max(both.y0 + oakH / 2, Math.min(both.y1 - oakH / 2, hollow.y + oakH * 0.1)), z: H / oakH };
            // Záběr kamery vždy celý uvnitř panoramatu (bez okrajů)
            const inside = (c) => {
                const z = Math.max(c.z, H / WORLD.h, W / WORLD.w);
                const hw = W / z / 2;
                const hh = H / z / 2;
                return { x: Math.max(hw, Math.min(WORLD.w - hw, c.x)), y: Math.max(hh, Math.min(WORLD.h - hh, c.y)), z };
            };
            // Les zdálky: stejně velký záběr jako na dub, střed na voliéře
            const lesMid = { x: boxPlace.x + boxRect.w * boxPlace.k / 2, y: boxPlace.y + boxRect.h * boxPlace.k / 2 };
            const camLesWide = inside({ x: lesMid.x, y: lesMid.y, z: camOak.z });
            // Klidný posun do strany (asi pětina obrazovky) během prolnutí: od dubu doprava, k lesu zleva, mírně oddálený
            const DRIFT = 0.2;
            const camOakOn = inside({ x: camOak.x + DRIFT * W / camOak.z, y: camOak.y, z: camOak.z * 0.95 });
            const camLesIn = inside({ x: camLesWide.x - DRIFT * W / camLesWide.z, y: camLesWide.y, z: camLesWide.z * 0.95 });
            // Dvě kamery: A (hnízdo → dub → posun) a B (posun → les zdálky → voliéra); uprostřed se scény prolnou za pohybu.
            // Žádný dlouhý rychlý přejezd přes celé panorama (ten při 60 snímcích za sekundu působil sekaně).
            const KA = [0, 0.45, 0.7];
            const KB = [0.36, 0.62, 1];
            const camera = (knots, shots) => {
                const cx = curve(knots, shots.map(c => c.x));
                const cy = curve(knots, shots.map(c => c.y));
                const cz = curve(knots, shots.map(c => Math.log(c.z)));
                return (u) => ({ x: cx(u), y: cy(u), z: Math.exp(cz(u)) });
            };
            const camA = camera(KA, [camNest, camOak, camOakOn]);
            const camB = camera(KB, [camLesIn, camLesWide, camLes]);
            const clampU = (u, knots) => Math.max(knots[0], Math.min(knots[knots.length - 1], u));
            const toScreen = (c, wx, wy) => [(wx - c.x) * c.z + W / 2, (wy - c.y) * c.z + H / 2];
            const place = (c, p) => { const [x, y] = toScreen(c, p.x, p.y); return tf(x, y, p.k * c.z); };
            // Prolnutí scén: A → B uprostřed (za pohybu obou kamer)
            // Scény se vymění přesně za kmenem v popředí, který právě zakrývá celou obrazovku (bez dvojitého obrazu za pohybu)
            const SWAP = [0.515, 0.545];
            // Kmen v popředí: těsně před kamerou přejede zprava doleva (popředí se při pohybu kamery doprava míjí nejrychleji)
            const TRUNK_U = [0.39, 0.67];
            // --- Vrstvy (odspodu): panorama B, panorama A, dub, scéna hnízda, voliéra, sova; nahoře výchozí obrazovka ---
            // Obrázek vrstvy: přednačtený a dekódovaný prvek (je-li), jinak nový
            const imgLayer = (src, w, h, p, fresh = false) => {
                const box = document.createElement('div');
                const known = preloaded.get(src);
                const image = !fresh && known && !known.image.isConnected ? known.image : new Image();
                image.src = src;
                image.alt = '';
                image.draggable = false;
                image.className = 'absolute inset-0 h-full w-full';
                box.appendChild(image);
                return worldLayer(box, w, h, p);
            };
            const panoB = imgLayer(panoBg(tod), WORLD.w, WORLD.h, { x: 0, y: 0, k: 1 }, true);
            const pano = imgLayer(panoBg(tod), WORLD.w, WORLD.h, { x: 0, y: 0, k: 1 });
            const tree = imgLayer(`${ART}/hnizdo-strom-${tod}.webp`, oak.w, oak.h, { x: oak.x, y: oak.y, k: oak.k });
            const layers = [panoB, pano, tree];
            let stage = null;
            if (nestStage) {
                const copy = ghost(nestStage);
                copy.classList.remove('flex-1', 'shadow-sm', 'ring-1');
                copy.classList.add('h-full', 'w-full');
                if (owl) copy.querySelectorAll('.hn-spot').forEach(el => el.classList.add('opacity-0'));
                // Ovládání ve scéně (Soví les, Víc) do dutiny nepatří
                copy.querySelectorAll('button:not(.hn-spot)').forEach(el => el.remove());
                const box = document.createElement('div');
                box.className = 'hn-trip-stage';
                box.appendChild(copy);
                stage = worldLayer(box, stageRect.w, stageRect.h, stagePlace);
                layers.push(stage);
            }
            let grove = null;
            if (forestBox) {
                const copy = ghost(forestBox);
                copy.classList.add('h-full', 'w-full');
                if (owl) copy.querySelectorAll(`[data-id="${owl.id}"]`).forEach(el => el.classList.add('opacity-0'));
                const box = document.createElement('div');
                box.className = 'hn-trip-grove';
                box.appendChild(copy);
                grove = worldLayer(box, boxRect.w, boxRect.h, boxPlace);
                layers.push(grove);
            }
            layers.forEach(l => overlay.insertBefore(l.el, snapshot));
            tint(overlay);
            // Sova: ve světě A jde z hnízda k patě dubu, ve světě B od kraje lesa na polici; při prolnutí scén se na chvilku
            // rozplyne a objeví (jako kamera). Poskoky v čase, žádné létání.
            let sprite = null;
            let owlAt = null;
            if (owl && nestOwl && perchOwl) {
                const size = Math.max(nestOwl.w, perchOwl.w);
                sprite = document.createElement('div');
                sprite.className = 'hn-trip-owl absolute left-0 top-0';
                sprite.dataset.light = forward ? tod : lesLight(tod);
                sprite.style.width = `${size}px`;
                sprite.style.height = `${size}px`;
                sprite.innerHTML = kad.wrap(owl.sp, owlCut(owl.sp, 5, img(Nest.owlArt(owl.sp, 5), 'absolute inset-0 h-full w-full object-contain')));
                tint(sprite);
                // Do lesa vychází z hnízda ještě bez kádě (objeví se až za jízdy kamery, viz inKad níž)
                if (forward) sprite.querySelectorAll('.hn-kad').forEach(el => { el.style.opacity = '0'; });
                overlay.insertBefore(sprite, snapshot);
                const feet = (r, c) => { const z = c.z; return { x: c.x + (r.x + r.w / 2 - W / 2) / z, y: c.y + (r.y + r.w * 0.88 - H / 2) / z, s: r.w / z }; };
                const a = feet(nestOwl, camNest);
                const d = feet(perchOwl, camLes);
                const at = (c, fx, fy, s) => ({ x: c.x + (fx - 0.5) * W / c.z, y: c.y + (fy - 0.5) * H / c.z, s });
                const sMid = (a.s + d.s) / 2 * 1.3;
                const pathA = [a, at(camOak, 0.62, 0.86, sMid), at(camOakOn, 0.74, 0.86, sMid)];
                const pathB = [at(camLesIn, 0.26, 0.86, sMid), at(camLesWide, 0.38, 0.86, sMid), d];
                const owlPath = (knots, pts) => {
                    const ox = curve(knots, pts.map(p => p.x));
                    const oy = curve(knots, pts.map(p => p.y));
                    const os = curve(knots, pts.map(p => Math.log(p.s)));
                    return (u) => ({ x: ox(u), y: oy(u), s: Math.exp(os(u)) });
                };
                const owlA = owlPath(KA, pathA);
                const owlB = owlPath(KB, pathB);
                const hops = 6;
                owlAt = (u, t) => {
                    const inB = u >= (SWAP[0] + SWAP[1]) / 2;
                    const cm = inB ? camB(clampU(u, KB)) : camA(clampU(u, KA));
                    const p = inB ? owlB(clampU(u, KB)) : owlA(clampU(u, KA));
                    // Poskoky: oblouky v čase, na začátku a na konci v klidu, aby sova seděla přesně na místě
                    const phase = ramp(t, 0.08, 0.93);
                    const hop = Math.abs(Math.sin(Math.PI * hops * phase)) * Math.sin(Math.PI * phase) ** 0.35 * p.s * 0.4;
                    const [x, y] = toScreen(cm, p.x, p.y - hop);
                    const k = p.s * cm.z / size;
                    return tf(x - size / 2 * k, y - size * 0.88 * k, k);
                };
            }
            // Kmen: rozmazaný obrázek s průhledným okolím; viditelný kmen zabírá asi 59 % šířky obrázku (sloupce 0,2–0,79)
            const TRUNK_SHARE = 0.59;
            const trunkW = W * 1.35;
            const trunkBoxW = trunkW / TRUNK_SHARE;
            const trunkBoxH = trunkBoxW * 1275 / 720;
            const trunkBox = document.createElement('div');
            trunkBox.innerHTML = img(`${ART}/prechod-kmen.webp`, `hn-trunk-${tod} absolute inset-0 h-full w-full`);
            const trunk = worldLayer(trunkBox, trunkBoxW, trunkBoxH, { x: 0, y: 0, k: 1 });
            overlay.insertBefore(trunk.el, snapshot);
            const trunkAt = (u) => {
                const p = ramp(u, TRUNK_U[0], TRUNK_U[1]);
                const cx = (W + trunkW / 2) - p * (W + trunkW);
                return tf(cx - trunkBoxW * 0.495, H / 2 - trunkBoxH / 2, 1);
            };
            // --- Snímky animace: jeden průběh t (čas 0–1) → u (sinusový rozjezd a dojezd; zpět do hnízda obráceně) ---
            const STEPS = 300;
            // Kamera letí jen v prostřední části přechodu; na začátku a na konci stojí, zatímco mizí a vracejí se ikony
            const CAM_T = [0.17, 0.8];
            const frames = { panoB: [], pano: [], tree: [], stage: [], grove: [], owl: [], trunk: [] };
            for (let i = 0; i <= STEPS; i++) {
                const t = ramp(i / STEPS, CAM_T[0], CAM_T[1]);
                const e = tripEase(t);
                const u = forward ? e : 1 - e;
                const ca = camA(clampU(u, KA));
                const cb = camB(clampU(u, KB));
                const offset = i / STEPS;
                const swap = smooth(ramp(u, SWAP[0], SWAP[1]));
                frames.panoB.push({ offset, transform: place(cb, panoB), opacity: swap });
                frames.pano.push({ offset, transform: place(ca, pano), opacity: 1 - swap });
                frames.tree.push({ offset, transform: place(ca, tree), opacity: 1 - smooth(ramp(u, 0.24, 0.44)) });
                if (stage) frames.stage.push({ offset, transform: place(ca, stage), opacity: 1 - smooth(ramp(u, 0.03, 0.22)) });
                if (grove) frames.grove.push({ offset, transform: place(cb, grove), opacity: smooth(ramp(u, 0.68, 0.9)) });
                frames.trunk.push({ offset, transform: trunkAt(u) });
                if (owlAt) {
                    const fade = u < (SWAP[0] + SWAP[1]) / 2 ? 1 - smooth(ramp(u, SWAP[0] - 0.02, (SWAP[0] + SWAP[1]) / 2)) : smooth(ramp(u, (SWAP[0] + SWAP[1]) / 2, SWAP[1] + 0.02));
                    frames.owl.push({ offset, transform: owlAt(u, t), opacity: fade });
                }
            }
            // Výchozí stav hned (vrstvy pod výchozí obrazovkou), ať se před rozjezdem stihnou vykreslit
            const first = (l, f) => { if (l && f.length) { l.style.transform = f[0].transform; if ('opacity' in f[0]) l.style.opacity = String(f[0].opacity); } };
            first(panoB.el, frames.panoB);
            first(pano.el, frames.pano);
            first(tree.el, frames.tree);
            if (stage) first(stage.el, frames.stage);
            if (grove) first(grove.el, frames.grove);
            if (sprite) first(sprite, frames.owl);
            first(trunk.el, frames.trunk);
            const start = () => {
                if (done) return;
                overlay.dataset.moving = '1';
                const timing = { duration: TRIP_MS, fill: 'both' };
                const list = [[panoB.el, frames.panoB], [pano.el, frames.pano], [tree.el, frames.tree]];
                if (stage) list.push([stage.el, frames.stage]);
                if (grove) list.push([grove.el, frames.grove]);
                if (sprite) list.push([sprite, frames.owl]);
                // Kdo dýchá pod vodou (nest-kad-ui.js): káď se na začátku cesty do lesa objeví a na konci cesty domů zmizí, tvor do ní
                // plynule vklouzne (v hnízdě stojí bez kádě, na větvi v kádi)
                if (sprite && kad.needs(owl.sp)) {
                    const inKad = (off, on) => (forward ? [{ offset: 0, ...off }, { offset: CAM_T[0], ...off, easing: 'ease-in-out' }, { offset: CAM_T[0] + 0.14, ...on }, { offset: 1, ...on }]
                        : [{ offset: 0, ...on }, { offset: CAM_T[1] - 0.14, ...on, easing: 'ease-in-out' }, { offset: CAM_T[1], ...off }, { offset: 1, ...off }]);
                    sprite.querySelectorAll('.hn-kad').forEach(el => list.push([el, inKad({ opacity: 0 }, { opacity: 1 })]));
                    list.push([sprite.querySelector('.hn-v-kadi'), inKad({ transform: 'translateY(0%) scale(1)' }, { transform: kad.POSE })]);
                }
                list.push([trunk.el, frames.trunk]);
                // Výchozí obrazovka se rozplyne v prvních chvílích pohybu, na konci se celá vrstva prolne do cílové obrazovky
                // (delší a měkké prolnutí na začátku i na konci, ať příjezd na cílovou obrazovku nepůsobí jako skok)
                // Ikony a ovládání mizí pozvolna (asi 1,5 s) a stejně pozvolna se na konci vracejí (asi 1,6 s)
                // Nejdřív ikony a ovládání pozvolna zmizí, zatímco scéna stojí (kopie scény pod nimi je na stejném místě), pak letí
                // kamera, a až kamera zastaví, ikony se stejně pozvolna vrátí (cílová obrazovka pod vrstvou sedí na koncový záběr)
                list.push([snapshot, [{ offset: 0, opacity: 1, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, { offset: CAM_T[0] + 0.06, opacity: 0 }, { offset: 1, opacity: 0 }]]);
                list.push([overlay, [{ offset: 0, opacity: 1 }, { offset: CAM_T[1] - 0.02, opacity: 1, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, { offset: 1, opacity: 0 }]]);
                const now = document.timeline ? document.timeline.currentTime : null;
                for (const [el, kf] of list) {
                    const a = el.animate(kf, timing);
                    if (now !== null) a.startTime = now;
                    anims.push(a);
                }
                anims[anims.length - 1].onfinish = end;
            };
            // Obrázky přechodu dekódovat předem (přednačtené už při otevření Hnízda), pak dva snímky na vykreslení vrstev a teprve pohyb
            const decodes = [...overlay.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : null)).filter(Boolean);
            const wait = new Promise(resolve => setTimeout(resolve, 700));
            Promise.race([Promise.all(decodes), wait]).then(() => {
                if (done) return;
                frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { frame = 0; start(); }); });
            });
        };

        // ----- Přechod krmítko ↔ Soví les (switchGhost): obě obrazovky leží vedle sebe a kamera se posune o šířku obrazovky
        // (SWITCH_MS, jeden měkký průběh). Kopie výchozí a cílové obrazovky jsou ve vlastní vrstvě nad obsahem, cíl je pod ní
        // už vykreslený; animuje se jen transform (Web Animations), obrázky cíle se před rozjezdem dekódují. Klepnutí přechod přeskočí,
        // při „omezit pohyb“ se obrazovka vymění hned. Přechod Hnízdo ↔ Soví les (travel) zůstává beze změny.
        // Mezi místy (dub, lípa, skála, krmítko) jezdí switchTo s předem připravenými kopiemi (viz Předem připravená místa).
        // dir: 1 = cíl přijede zprava (krmítko je vpravo od hnízda, les za krmítkem), -1 = zleva.
        const SWITCH_MS = 1400;
        let slide = null; // ukončení běžícího posunu
        const finishSlide = () => { if (slide) slide(); };
        const switchGhost = (to, dir = 1, start0 = 0) => {
            finishSlide();
            finishTrip();
            const content = deps.appContent;
            const fromRoot = root();
            const go = () => { ctx.view = to; if (isHome(to)) ctx.lastHome = to; render(); };
            if (calm() || typeof document === 'undefined' || !fromRoot || !content.getBoundingClientRect || !document.body.animate) { go(); return; }
            const base = content.getBoundingClientRect();
            const W = base.width;
            const overlay = document.createElement('div');
            overlay.className = 'hn-switch';
            overlay.dataset.nestSwitch = to;
            overlay.setAttribute('aria-hidden', 'true');
            overlay.style.left = `${base.left}px`;
            overlay.style.top = `${base.top}px`;
            overlay.style.width = `${W}px`;
            overlay.style.height = `${base.height}px`;
            // Obě kopie leží přes sebe na stejném místě (obrazovka má třídu relative, ta by přebila absolute a druhá kopie by byla pod první)
            const from = ghost(fromRoot, false);
            from.classList.remove('relative');
            from.classList.add('absolute', 'inset-0');
            overlay.appendChild(from);
            document.body.appendChild(overlay);
            go();
            const next = root();
            if (!next) { overlay.remove(); return; }
            [next, ...next.querySelectorAll('.fade-in')].forEach(el => el.classList.remove('fade-in'));
            const into = ghost(next, false);
            into.classList.remove('relative');
            into.classList.add('absolute', 'inset-0');
            into.style.transform = `translateX(${dir * W + start0}px)`;
            overlay.appendChild(into);
            from.style.transform = `translateX(${start0}px)`;
            const anims = [];
            let done = false;
            let frame = 0;
            const end = () => {
                if (done) return;
                done = true;
                if (frame) cancelAnimationFrame(frame);
                anims.forEach(a => { try { a.cancel(); } catch (e) { /* už skončila */ } });
                overlay.remove();
                if (slide === end) slide = null;
            };
            slide = end;
            overlay.addEventListener('pointerdown', end);
            const start = () => {
                if (done) return;
                overlay.dataset.moving = '1';
                // Po tahu prstem dojede jen zbytek cesty (kratší doba, bez rozjezdu)
                const rest = Math.max(0.15, 1 - Math.abs(start0) / W);
                const timing = start0 ? { duration: Math.round(Math.max(260, 620 * rest)), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'both' } : { duration: SWITCH_MS, easing: 'cubic-bezier(0.55, 0, 0.25, 1)', fill: 'both' };
                anims.push(from.animate([{ transform: `translateX(${start0}px)` }, { transform: `translateX(${-dir * W}px)` }], timing));
                anims.push(into.animate([{ transform: `translateX(${dir * W + start0}px)` }, { transform: 'translateX(0)' }], timing));
                anims[1].onfinish = end;
            };
            const decodes = [...into.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : null)).filter(Boolean);
            Promise.race([Promise.all(decodes), new Promise(resolve => setTimeout(resolve, 600))]).then(() => {
                if (done) return;
                frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { frame = 0; start(); }); });
            });
        };

        // ----- Předem připravená místa (oddíl 25, plynulý posun mezi hnízdy) -----
        // Dřív se cílové místo vykreslilo až v okamžiku posunu (celé HTML, ikony, ozdoby, dvě kopie obrazovky, dekódování obrázků):
        // na telefonu to znamenalo zhruba sekundu stání po puštění prstu či klepnutí na cedulku a trhaný rozjezd. Teď se po vykreslení
        // místa v klidu (requestIdleCallback, po jednom místě) postaví kopie ostatních míst do skryté vrstvy .hn-pre nad obsahem:
        // stojí mimo výřez vrstvy, animace v nich stojí (nic se nepřepočítává), obrázky jsou dekódované. Při tahu prstem jde kopie
        // sousedního místa těsně vedle obrazovky za prstem, při posunu se hýbou jen dvě hotové vrstvy (živá obrazovka a kopie cíle,
        // transform na compositoru) a skutečná cílová obrazovka se vykreslí až po doběhnutí, pod kopií, která na ní přesně sedí.
        // Stav hry se přípravou nemění (záložka inventáře, ukazatele potřeb, padající vejce zůstávají, jak byly).
        const PRE_TTL = 5 * 60 * 1000; // starší kopie (jiná denní doba, ozdoby) se postaví znovu
        const PRE_PARK = (W) => `translateX(${-3 * W}px)`;
        let pre = null; // { host, base, at, W, H, left, top, places: Map(místo → kopie) }
        let preBack = null; // { place, el, base }: obrazovka, ze které hráč právě přijel (posun mezi místy)
        let preTimer = 0;
        let preIdle = 0;
        const preCancel = () => {
            if (preTimer) { clearTimeout(preTimer); preTimer = 0; }
            if (preIdle && typeof cancelIdleCallback === 'function') cancelIdleCallback(preIdle);
            preIdle = 0;
        };
        const preDrop = () => { preCancel(); if (pre) { pre.host.remove(); pre = null; } };
        const preHost = () => {
            const r = root();
            if (!r || typeof document === 'undefined' || !document.body || !document.body.animate || !deps.appContent.getBoundingClientRect) return null;
            const box = deps.appContent.getBoundingClientRect();
            if (pre && pre.base === r && nowMs() - pre.at < PRE_TTL && pre.W === box.width && pre.H === box.height && pre.left === box.left && pre.top === box.top) return pre;
            if (pre) { pre.host.remove(); pre = null; }
            const host = document.createElement('div');
            host.className = 'hn-pre';
            host.setAttribute('aria-hidden', 'true');
            host.style.left = `${box.left}px`;
            host.style.top = `${box.top}px`;
            host.style.width = `${box.width}px`;
            host.style.height = `${box.height}px`;
            document.body.appendChild(host);
            pre = { host, base: r, at: nowMs(), W: box.width, H: box.height, left: box.left, top: box.top, places: new Map() };
            return pre;
        };
        // Kopie místa (bez id a akcí, nejde na ni klepnout) v vrstvě .hn-pre; null, když nejde postavit
        const prePlace = (place) => {
            const p = preHost();
            if (!p || !isHome(place)) return null;
            const have = p.places.get(place);
            if (have) return have;
            // Obrazovka, ze které hráč právě přijel (switchTo): stačí ji přesunout, nic se znovu nestaví
            const back = preBack;
            if (back && back.base === p.base && back.place === place) {
                preBack = null;
                const el = stripGhost(back.el);
                el.classList.remove('relative');
                el.classList.add('absolute', 'inset-0');
                el.style.transform = PRE_PARK(p.W);
                el.hnDecoded = true;
                p.host.appendChild(el);
                p.places.set(place, el);
                return el;
            }
            const saved = { view: ctx.view, dropIn: ctx.dropIn, invTab: ctx.invTab, invOf: ctx.invOf, levels: { ...levels }, events: ctx.pendingEvents.length };
            let html = '';
            try {
                ctx.view = place;
                html = place === 'nest' ? nestHtml() : nestHtml(place);
            } catch (error) {
                html = '';
            } finally {
                ctx.view = saved.view;
                ctx.dropIn = saved.dropIn;
                ctx.invTab = saved.invTab;
                ctx.invOf = saved.invOf;
                Object.keys(levels).forEach(key => { delete levels[key]; });
                Object.assign(levels, saved.levels);
            }
            const box = document.createElement('div');
            box.innerHTML = html;
            const el = box.firstElementChild;
            if (!el) return null;
            [el, ...el.querySelectorAll('.fade-in')].forEach(node => node.classList.remove('fade-in'));
            el.querySelectorAll('[data-progress]').forEach(bar => { bar.style.width = `${bar.dataset.progress}%`; });
            el.querySelectorAll('[data-scale]').forEach(node => { node.style.setProperty('--hn-scale', node.dataset.scale); });
            // Ukazatele potřeb rovnou na hladině (v kopii neklesají ani se neplní)
            el.querySelectorAll('[data-fill]').forEach(node => { const value = Number(node.dataset.fill) / 100; node.style.setProperty('--p', value); node.style.setProperty('--p0', value); node.classList.remove('hn-tank-down', 'hn-tank-up'); });
            deps.renderIcons(el);
            tint(el);
            placeScene(el);
            el.classList.remove('relative');
            el.classList.add('absolute', 'inset-0');
            el.style.transform = PRE_PARK(p.W);
            p.host.appendChild(el);
            fitScene(el);
            fitScene(el, '[data-nest-decor], [data-nest-layer], .hn-amb[data-nest-scene]');
            stripGhost(el);
            const decodes = [...el.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : null)).filter(Boolean);
            el.hnReady = Promise.all(decodes).then(() => { el.hnDecoded = true; });
            p.places.set(place, el);
            // Příprava mohla dopočítat stav (Nest.settle): události ukázat hned, jako po vykreslení
            if (ctx.pendingEvents.length > saved.events) showEvents();
            return el;
        };
        const PRE_MAX = 4;
        const preOrder = () => {
            const places = shownPlaces(load());
            const i = places.indexOf(here());
            if (i < 0 || places.length < 2) return [];
            const n = places.length;
            const near = [places[(i + 1) % n], places[(i - 1 + n) % n]];
            // S mnoha místy (speciální domovy, oddíl 72) jen sousedé a pár dalších, ať příprava nezabere paměť telefonu; ostatní místa
            // se připraví až při posunu (switchTo)
            return [...new Set([...near, ...places.filter(p => p !== here())])].slice(0, PRE_MAX);
        };
        // Po vykreslení místa: v klidu postavit kopie ostatních míst (nejdřív sousedů), po jednom místě na jedno volné okno
        const preStep = () => {
            preTimer = 0;
            if (!isHome(ctx.view) || !root() || calm()) return;
            if (ctx.busy || slide || trip || swipe) { preTimer = setTimeout(preStep, 700); return; }
            const missing = preOrder().find(place => !(pre && pre.base === root() && pre.places.has(place)));
            if (!missing) return;
            const run = () => {
                preIdle = 0;
                if (!isHome(ctx.view) || !root() || calm()) return;
                if (ctx.busy || slide || trip || swipe) { preTimer = setTimeout(preStep, 700); return; }
                try { prePlace(missing); } catch (error) { /* příprava je jen pro plynulost */ }
                preTimer = setTimeout(preStep, 60);
            };
            if (typeof requestIdleCallback === 'function') preIdle = requestIdleCallback(run, { timeout: 2000 }); else preTimer = setTimeout(run, 50);
        };
        const preSchedule = () => { preCancel(); preTimer = setTimeout(preStep, 900); };

        // ----- Posun mezi místy: živá obrazovka odjede, hotová kopie cíle přijede, pak se cíl vykreslí pod kopií -----
        // drag = { dx, into } po tahu prstem (dojede jen zbytek cesty z posunu dx)
        const switchTo = (to, dir = 1, drag = null) => {
            if (!drag) { finishSlide(); finishTrip(); }
            const wrap = root();
            const x0 = drag ? drag.dx : 0;
            if (!isHome(to) || !isHome(ctx.view) || calm() || !wrap || typeof document === 'undefined' || !document.body || !document.body.animate) {
                if (wrap && drag) { wrap.style.transform = ''; wrap.style.willChange = ''; }
                switchGhost(to, dir, calm() ? 0 : x0);
                return;
            }
            finishSlide();
            finishTrip();
            const into = (drag && drag.into && pre && drag.into.parentNode === pre.host) ? drag.into : prePlace(to);
            const p = pre;
            if (!into || !p) {
                if (drag) { wrap.style.transform = ''; wrap.style.willChange = ''; }
                switchGhost(to, dir, x0);
                return;
            }
            const W = p.W;
            const host = p.host;
            p.places.forEach(el => { if (el !== into) el.style.transform = PRE_PARK(W); });
            into.style.transform = `translateX(${dir * W + x0}px)`;
            wrap.style.willChange = 'transform';
            wrap.style.transform = x0 ? `translateX(${x0}px)` : '';
            host.dataset.nestSwitch = to;
            const anims = [];
            let done = false;
            let frame = 0;
            const end = () => {
                if (done) return;
                done = true;
                if (frame) cancelAnimationFrame(frame);
                if (slide === end) slide = null;
                host.removeEventListener('pointerdown', end);
                delete host.dataset.moving;
                // Kopie cíle zůstane přesně na místě, dokud se pod ní nevykreslí skutečná obrazovka (pak zmizí)
                into.style.transform = 'translateX(0)';
                anims.forEach(a => { try { a.cancel(); } catch (e) { /* už skončila */ } });
                if (pre === p) pre = null;
                const fromPlace = here();
                ctx.view = to;
                ctx.lastHome = to;
                render();
                const next = root();
                if (next) [next, ...next.querySelectorAll('.fade-in')].forEach(el => el.classList.remove('fade-in'));
                // Odjetá obrazovka je hotová kopie místa, odkud hráč přijel: poslouží pro cestu zpátky (přejetí opačným směrem), do vrstvy
                // připravených míst se vloží až v klidu, nebo hned při dalším tahu (prePlace)
                if (next && isHome(ctx.view) && !calm() && wrap !== next && fromPlace !== to) {
                    wrap.style.willChange = '';
                    preBack = { place: fromPlace, el: wrap, base: next };
                }
                if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(() => host.remove()));
                else host.remove();
            };
            slide = end;
            const start = () => {
                if (done) return;
                // Klepnutí během posunu ho dokončí hned
                host.dataset.moving = '1';
                host.addEventListener('pointerdown', end);
                // Po tahu prstem dojede jen zbytek cesty (kratší doba, bez rozjezdu)
                const rest = Math.max(0.15, 1 - Math.abs(x0) / W);
                const timing = x0 ? { duration: Math.round(Math.max(260, 620 * rest)), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'both' } : { duration: SWITCH_MS, easing: 'cubic-bezier(0.55, 0, 0.25, 1)', fill: 'both' };
                anims.push(wrap.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${-dir * W}px)` }], timing));
                anims.push(into.animate([{ transform: `translateX(${dir * W + x0}px)` }, { transform: 'translateX(0)' }], timing));
                anims[1].onfinish = end;
            };
            // Kopie připravená předem má obrázky dekódované: rozjezd hned (po puštění prstu bez zastavení). Čerstvě postavená
            // počká na dekódování (nejvýš 600 ms) a na jeden snímek, ať se vrstva vykreslí dřív, než se pohne.
            if (into.hnDecoded) { start(); return; }
            Promise.race([into.hnReady || Promise.resolve(), new Promise(resolve => setTimeout(resolve, 600))]).then(() => {
                if (done) return;
                frame = requestAnimationFrame(() => { frame = 0; start(); });
            });
        };
        // ----- Přejetí prstem mezi hnízdy (oddíl 25): na scéně tah doleva = další místo v pořadí teček, doprava = předchozí (dokola).
        // Obrazovka jde za prstem a těsně vedle ní předem připravená kopie sousedního místa (jen transform), po puštění za čtvrtinou
        // šířky (nebo rychlým švihem) dojede switchTo na sousední místo, jinak se obě vrátí. Tah se rozhodne až po 10 px: svisle =
        // posouvání stránky (scéna má touch-action: pan-y), vodorovně = swipe. Netýká se cedulek a tlačítek scény ani tažení věcí
        // z inventáře (začíná pod scénou); z tvora jde přejet také, klepnutí po přejetí se zahodí (pomazlení podržením se pohybem
        // zruší samo). Na kraji pořadí se obrazovka jen pružně pohne. Při „omezit pohyb“ se přepne hned.
        // Tah smí začít i na přepravce se skladem (stojí u levého kraje, odkud se táhne doprava)
        const SWIPE_SKIP = 'button:not([data-nest-creature]):not([data-action="nest-sklad"]), a, input, [data-care-drag], [data-cure-drag], [data-place-switch]';
        let swipe = null;
        const swipeNeighbors = () => {
            const places = shownPlaces(load());
            const i = places.indexOf(here());
            // Dokola: z prvního místa přejetí doprava vede na poslední, z posledního doleva zpátky na první
            if (i < 0 || places.length < 2) return { prev: '', next: '' };
            return { prev: places[(i - 1 + places.length) % places.length], next: places[(i + 1) % places.length] };
        };
        // Kopie sousedního místa vedle obrazovky (dx < 0: další místo zprava, jinak předchozí zleva)
        const swipePeek = (s) => {
            const el = s.dx < 0 ? s.nextEl : s.prevEl;
            const other = s.dx < 0 ? s.prevEl : s.nextEl;
            if (other && other !== el) other.style.transform = PRE_PARK(s.width);
            if (el) el.style.transform = `translateX(${(s.dx < 0 ? s.width : -s.width) + s.dx}px)`;
            return el;
        };
        const swipeEnd = (event, cancel = false) => {
            const s = swipe;
            swipe = null;
            if (!s || !s.on) return;
            const wrap = s.wrap;
            if (s.pointer !== undefined && s.stage.hasPointerCapture && s.stage.hasPointerCapture(s.pointer)) { try { s.stage.releasePointerCapture(s.pointer); } catch (e) { /* nic */ } }
            // Klepnutí, které by po přejetí vzniklo (na tvora), se zahodí
            s.stage.hnSwiped = nowMs();
            const dx = s.dx;
            const W = s.width;
            const fast = Math.abs(s.vx) > 0.6 && Math.abs(dx) > 30;
            const to = dx < 0 ? s.next : s.prev;
            const peek = dx < 0 ? s.nextEl : s.prevEl;
            if (!cancel && to && (Math.abs(dx) > W * 0.25 || fast)) {
                switchTo(to, dx < 0 ? 1 : -1, { dx: calm() ? 0 : dx, into: peek });
                return;
            }
            const reset = () => { wrap.style.transform = ''; wrap.style.willChange = ''; [s.prevEl, s.nextEl].forEach(el => { if (el) el.style.transform = PRE_PARK(W); }); };
            if (calm() || !wrap.animate) { reset(); return; }
            const timing = { duration: 260, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' };
            const back = wrap.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], timing);
            wrap.style.transform = '';
            if (peek) {
                const side = dx < 0 ? W : -W;
                peek.animate([{ transform: `translateX(${side + dx}px)` }, { transform: `translateX(${side}px)` }], timing);
                peek.style.transform = `translateX(${side}px)`;
            }
            back.onfinish = () => { if (!swipe && !slide) reset(); };
        };
        if (deps.appContent && deps.appContent.addEventListener) {
            deps.appContent.addEventListener('pointerdown', (event) => {
                swipe = null;
                if (typeof event.button === 'number' && event.button > 0) return;
                const t = event.target && event.target.closest ? event.target : null;
                const stage = t && t.closest('[data-nest-stage][data-nest-swipe]');
                if (!stage || t.closest(SWIPE_SKIP) || ctx.busy || slide || !isHome(ctx.view)) return;
                const n = swipeNeighbors();
                if (!n.prev && !n.next) return;
                swipe = { stage, wrap: root(), x: event.clientX, y: event.clientY, t: nowMs(), dx: 0, vx: 0, on: false, pointer: event.pointerId, width: (pre && pre.base === root() && pre.W) || (root() && root().getBoundingClientRect().width) || 360, ...n };
            });
            deps.appContent.addEventListener('pointermove', (event) => {
                const s = swipe;
                if (!s || event.pointerId !== s.pointer) return;
                const dx = event.clientX - s.x;
                const dy = event.clientY - s.y;
                if (!s.on) {
                    if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { swipe = null; return; }
                    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
                    s.on = true;
                    s.x0 = event.clientX;
                    try { s.stage.setPointerCapture(event.pointerId); } catch (e) { /* nic */ }
                    // Kopie sousedů (připravené v klidu; jinak se postaví teď) a obrazovka na vlastní vrstvě po dobu tahu
                    if (!calm()) {
                        preCancel();
                        try { s.prevEl = s.prev ? prePlace(s.prev) : null; s.nextEl = s.next ? prePlace(s.next) : null; } catch (e) { s.prevEl = null; s.nextEl = null; }
                        if (pre) s.width = pre.W;
                        if (s.wrap) s.wrap.style.willChange = 'transform';
                    }
                }
                const now = nowMs();
                s.vx = (dx - s.dx) / Math.max(1, now - s.t);
                s.t = now;
                // Na kraji pořadí (žádné místo tím směrem) jen pružný odpor
                s.dx = (dx < 0 ? s.next : s.prev) ? dx : dx * 0.25;
                if (!calm() && s.wrap) { s.wrap.style.transform = `translateX(${s.dx}px)`; swipePeek(s); }
                if (event.cancelable) event.preventDefault();
            });
            deps.appContent.addEventListener('pointerup', (event) => { if (swipe && event.pointerId === swipe.pointer) swipeEnd(event); });
            deps.appContent.addEventListener('pointercancel', (event) => { if (swipe && event.pointerId === swipe.pointer) swipeEnd(event, true); });
            // Klepnutí hned po přejetí (pustil prst na tvorovi) se nepočítá
            deps.appContent.addEventListener('click', (event) => {
                const stage = event.target && event.target.closest ? event.target.closest('[data-nest-stage]') : null;
                if (stage && stage.hnSwiped && nowMs() - stage.hnSwiped < 400) { stage.hnSwiped = 0; event.stopPropagation(); event.preventDefault(); }
            }, true);
        }
        // Šipky na klávesnici mezi místy (stejně jako přejetí, dokola): → další místo v pořadí teček, ← předchozí. Ne v okně,
        // v textovém poli ani s modifikátorem; jen na obrazovce hnízda či krmítka.
        if (typeof document !== 'undefined' && document.addEventListener) {
            document.addEventListener('keydown', (event) => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                if (!isHome(ctx.view) || ctx.busy || slide || swipe) return;
                const wrap = root();
                if (!wrap || !wrap.dataset || !wrap.dataset.nestScreen || !isHome(wrap.dataset.nestScreen)) return;
                const target = event.target;
                if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"], [role="slider"]')) return;
                if (['dialog-overlay', 'settings-overlay', 'fact-overlay', 'photo-zoom', 'photo-source', 'place-info', 'play-chooser', 'chest-overlay', 'season-overlay'].some(id => document.getElementById(id)) || document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
                const n = swipeNeighbors();
                const to = event.key === 'ArrowRight' ? n.next : n.prev;
                if (!to) return;
                event.preventDefault();
                if (deps.touch) deps.touch();
                switchTo(to, event.key === 'ArrowRight' ? 1 : -1);
            });
        }
        // Obrázky Vánočního krmítka (pozadí a tvor) se přednačtou, když je hráč v Hnízdě, ať posun nezačne s prázdnou scénou
        const preloadSwitch = () => {
            if (typeof Image === 'undefined' || !root()) return;
            try {
                const state = load();
                if (!Nest.krmitkoShown(state)) return;
                const tod = timeOfDay(pragueHour());
                const list = [Nest.sceneArt('krmitko', tod), Nest.sceneArt('nest', tod)];
                for (const place of Nest.HOMES) {
                    const id = Nest.homeId(state, place);
                    const c = id && state.c[id];
                    if (c && c.hatched) list.push(Nest.owlArt(Nest.lookOf(c), Nest.phaseOf(c)));
                    else if (c) { const look = Nest.eggLook(c); list.push(Nest.lookArt(look), ...Nest.eggLayers(look).map(l => l.mask)); }
                }
                list.forEach(src => { if (!preloaded.has(src)) { const image = new Image(); image.decoding = 'async'; image.src = src; preloaded.set(src, { image, ready: (image.decode ? image.decode() : Promise.resolve()).then(() => true, () => false) }); } });
            } catch (error) { /* přednačtení je jen pro plynulost */ }
        };

        return {
            finishSlide, finishTrip, preDrop, preSchedule, preloadSwitch, preloadTrip, switchTo, travel,
            get preBack() { return preBack; }, set preBack(value) { preBack = value; }
        };
    };
    return { create };
});
