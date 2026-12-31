// Hnízdo: krajina z dálky a let kamery k místům, kde bydlí dospělí tvorové, a k hnízdům (docs/sovicka/198-prostredi-dospelych.md).
// Tři úrovně: hnízdo → krajina → místo. Kamera se jen přibližuje nebo vzdaluje: obrazy cesty leží v sobě (Kraje.LETY, KRAJE.at),
// takže se během letu nic nevymění. Do Sovího lesa se vjíždí branou mezi kmeny, vrstvy mají hloubku. Přímý let z hlavního
// hnízda do lesa a zpět zůstává v nest-prechody-ui.js.
// createController v nest-ui.js volá create(ctx); sdílený stav ovladače se čte i zapisuje přes ctx. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestKrajinaUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const A = 16 / 9;
    const TODS = ['den', 'soumrak', 'noc'];
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
    const cubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const quint = (t) => t * t * t * (t * (6 * t - 15) + 10);
    // Vjezd do lesa: poloha vrstev v jednotkách krajiny (1168 × 2064), hloubka z za rovinou brány (změřeno, docs/obrazky/156-krajina.md)
    const U = { w: 1168, h: 2064, gate: { x: 844, y: 1012 }, box: { x: 648, y: 639, w: 420, h: 742 }, z: 0.12, les: 0.44 * 0.36 * 310 * 0.40894 / 390 * 1.079 };
    // Rychlost vjezdu se řídí tím, co je právě nejblíž (brána, potom oblouk), aby nic neproletělo skokem. D = vzdálenost od brány
    const drive = (end) => {
        const n = 1500;
        const t = [0];
        let sum = 0;
        for (let i = 1; i <= n; i++) {
            const D = 1 + (end - 1) * (i - 0.5) / n;
            sum += 1 / (D + U.z) + 0.9 / (Math.abs(D - 0.03) + 0.05) * (D > -0.03 ? 1 : 0.35);
            t.push(sum);
        }
        return (u) => {
            const c = clamp(u) * sum;
            let a = 0;
            let b = n;
            while (b - a > 1) { const k = (a + b) >> 1; if (t[k] < c) a = k; else b = k; }
            return 1 + (end - 1) * (a + (c - t[a]) / (t[b] - t[a])) / n;
        };
    };
    // Pohled na krajinu: k = šířka krajiny v px, x a y = kde na obrazovce leží její levý horní roh
    const mix = (from, to, W, H, q) => {
        const k = from.k * Math.pow(to.k / from.k, q);
        const f = Math.abs(to.k - from.k) < 1e-6 ? q : (1 / k - 1 / from.k) / (1 / to.k - 1 / from.k);
        const cx = (W / 2 - from.x) / from.k + ((W / 2 - to.x) / to.k - (W / 2 - from.x) / from.k) * f;
        const cy = (H / 2 - from.y) / from.k + ((H / 2 - to.y) / to.k - (H / 2 - from.y) / from.k) * f;
        return { k, x: W / 2 - cx * k, y: H / 2 - cy * k };
    };
    // Vložené obrazy cesty k hnízdu v souřadnicích krajiny: [{ x, y (v násobcích šířky krajiny), w }]
    const chain = (steps) => {
        let x = 0;
        let y = 0;
        let w = 1;
        return steps.map(([dx, dy, dw]) => { x += dx * w; y += dy * w * A; w *= dw; return { x, y, w }; });
    };
    const create = (ctx) => {
        const { ART, calm, CHIP, current, deps, entryMarketSync, esc, featherChip, finishPage, H1, img, isHome, kad, lesBg, lesExt, load, Nest, pragueHour, render, ROOT, SCENE_BTN, shownPlaces, SUB, timeOfDay, travel } = ctx;
        const rootEl = () => ctx.root();
        const Kraje = Nest.Kraje;
        const DIR = `${ART}/krajina`;
        const tod = () => timeOfDay(pragueHour());
        const art = (name, t = tod()) => `${DIR}/${name}-${t}.webp`;
        // Hnízda, ke kterým se dá z krajiny letět: hráčova místa, kde někdo bydlí nebo se zahřívá vejce, a to, ze kterého přišel.
        // Tajemná hnízda v krajině nejsou, prázdné domovy by obraz jen zaplnily
        const homes = (state) => shownPlaces(state).filter(place => Kraje.placeOf(place) && (place === 'nest' || place === ctx.lastHome || Nest.homeId(state, place)));
        const homeName = (place) => (place === 'nest' ? 'Hnízdo v dubu' : place === 'krmitko' ? 'Krmítko' : Nest.SITE_INFO[place].name);
        const krajGifts = (state, kraj) => Nest.forest(state, kraj).filter(id => Nest.giftReady(state, id, ctx.today())).length;
        // Krajina má smysl, když je kam letět: někdo bydlí i jinde než v lese, nebo má hráč další hnízdo
        const open = (state) => Nest.krajList(state).length > 1 || homes(state).length > 1;

        // ----- Obrázky -----
        const cache = new Map(); // adresa → { image, ready, mips }
        const load1 = (src) => {
            if (!cache.has(src)) {
                const image = new Image();
                image.decoding = 'async';
                image.src = src;
                cache.set(src, { image, ready: (image.decode ? image.decode() : Promise.resolve()).then(() => true, () => false), mips: null });
            }
            return cache.get(src).ready;
        };
        const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
        const pen = (c) => { const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return g; };
        // Zmenšeniny obrázku, ať se drobné vrstvy při letu netřpytí
        const mips = (src) => {
            const item = cache.get(src);
            if (!item || !item.image.naturalWidth) return null;
            if (!item.mips) {
                const list = [item.image];
                let w = item.image.naturalWidth;
                let h = item.image.naturalHeight;
                while (w > 120) {
                    w /= 2; h /= 2;
                    const c = canvas(w, h);
                    pen(c).drawImage(list[list.length - 1], 0, 0, c.width, c.height);
                    list.push(c);
                }
                item.mips = list;
            }
            return item.mips;
        };
        // Paměť: obrazy se drží, dokud je hráč v krajině nebo na místech, potom se uvolní (soubory zůstanou v mezipaměti prohlížeče)
        const forget = () => { if (!flight) cache.clear(); };

        // ----- Kreslení -----
        // Obrázek na obdélník obrazovky, jen jeho viditelná část
        const put = (s, src, x, y, w, h, alpha = 1) => {
            if (alpha <= 0.003 || w < 2) return;
            const list = mips(src);
            if (!list) return;
            const u0 = Math.max(0, -x / w), v0 = Math.max(0, -y / h);
            const u1 = Math.min(1, (s.W - x) / w), v1 = Math.min(1, (s.H - y) / h);
            if (u1 <= u0 || v1 <= v0) return;
            let k = 0;
            while (k < list.length - 1 && list[k + 1].width >= w * s.r) k++;
            const m = list[k], iw = m.naturalWidth || m.width, ih = m.naturalHeight || m.height;
            s.g.globalAlpha = alpha;
            s.g.drawImage(m, u0 * iw, v0 * ih, (u1 - u0) * iw, (v1 - v0) * ih, x + u0 * w, y + v0 * h, (u1 - u0) * w, (v1 - v0) * h);
        };
        // Obraz s měkkými okraji (do krajiny přechází bez viditelné hrany); e = šířka okraje v podílu šířky obrázku
        const soften = (src, e) => {
            const key = `mekke|${e}|${src}`;
            if (cache.has(key)) return key;
            const list = mips(src);
            if (!list) return src;
            const m = list[0], c = canvas(m.naturalWidth, m.naturalHeight), g = pen(c);
            g.drawImage(m, 0, 0);
            g.globalCompositeOperation = 'destination-in';
            for (const [len, x1, y1] of [[c.width, 1, 0], [c.height, 0, 1]]) {
                const G = g.createLinearGradient(0, 0, x1 * len, y1 * len);
                const n = e * c.width / len;
                for (let i = 0; i <= 6; i++) { const v = sm(0, 1, i / 6); G.addColorStop(n * i / 6, `rgba(0,0,0,${v})`); G.addColorStop(1 - n * i / 6, `rgba(0,0,0,${v})`); }
                g.fillStyle = G; g.fillRect(0, 0, c.width, c.height);
            }
            c.naturalWidth = c.width; c.naturalHeight = c.height;
            cache.set(key, { image: c, ready: Promise.resolve(true), mips: null });
            return key;
        };
        const inCam = (s, cam, src, l, alpha = 1, hf = A) => put(s, src, cam.x + l.x * cam.k, cam.y + l.y * cam.k, l.w * cam.k, l.w * cam.k * hf, alpha);
        // Tvor zdálky: obrázek vyříznutý maskou scény (bez světlého lemu), se stínem doby
        const little = new Map();
        const SHADE = { den: 'rgb(243,232,214)', soumrak: 'rgb(205,170,158)', noc: 'rgb(132,146,196)' };
        const sprite = (look, t) => {
            const key = `${look}|${t}`;
            if (little.has(key)) return little.get(key);
            const src = Nest.owlArt(look, 5);
            const mask = Nest.maskArt(src);
            const a = cache.get(src);
            const b = cache.get(mask);
            if (!a || !b || !a.image.naturalWidth || !b.image.naturalWidth) return null;
            const c = canvas(128, 128);
            const g = pen(c);
            g.drawImage(mips(src)[Math.min(1, mips(src).length - 1)], 0, 0, 128, 128);
            g.globalCompositeOperation = 'multiply'; g.fillStyle = SHADE[t]; g.fillRect(0, 0, 128, 128);
            g.globalCompositeOperation = 'destination-in'; g.drawImage(a.image, 0, 0, 128, 128); g.drawImage(b.image, 0, 0, 128, 128);
            little.set(key, c);
            return c;
        };
        // Obyvatelé míst (první stránka) v souřadnicích krajiny
        const folk = (state) => Nest.krajList(state).filter(k => k.id !== 'les').flatMap(({ id: kraj }) => {
            const [ax, ay, aw] = Kraje.KRAJE[kraj].at;
            const slots = Nest.forestSlots(state, kraj);
            return Object.keys(slots).map(Number).filter(slot => slot < Kraje.perPage(kraj)).sort((a, b) => a - b).map(slot => {
                const look = Nest.lookOf(state.c[slots[slot]]);
                const b = Kraje.boxAt(kraj, slot, state.c[slots[slot]].sp);
                return { kraj, look, x: ax + b.x * aw, y: ay * A + b.y * aw, w: b.size * aw, water: b.water };
            });
        });
        const drawFolk = (s, cam, list, t, skip = '') => {
            for (const f of list) {
                if (f.kraj === skip) continue;
                const c = sprite(f.look, t);
                const w = f.w * cam.k;
                if (!c || w < 2) continue;
                s.g.globalAlpha = 1;
                s.g.drawImage(c, 0, 0, 128, 128 * f.water, cam.x + f.x * cam.k, cam.y + f.y * cam.k, w, w * f.water);
            }
        };
        // Krajina se vším, co hráč má: místa s obyvateli a hnízda (jen ta, která má postavená). deep = { home | kraj } cíl letu, kreslí se celý
        const tmpOf = (s) => {
            const T = s.tmp || (s.tmp = canvas(s.c.width, s.c.height));
            if (T.width !== s.c.width || T.height !== s.c.height) { T.width = s.c.width; T.height = s.c.height; }
            return T;
        };
        // Plocha mimo krajinu (širší displej a začátek letu): rozostřené pokračování krajiny, které do ní měkce přechází
        const sides = (s, cam, t) => {
            const list = mips(art('krajina', t));
            const y1 = cam.y + cam.k * A;
            if (!list || (cam.x <= 0 && cam.x + cam.k >= s.W && cam.y <= 0 && y1 >= s.H)) return;
            const T = tmpOf(s);
            const g = pen(T);
            g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, T.width, T.height); g.setTransform(s.r, 0, 0, s.r, 0, 0);
            const m = list[list.length - 1];
            const w = Math.max(s.W, s.H / A) * 1.05;
            g.drawImage(m, (s.W - w) / 2, (s.H - w * A) / 2, w, w * A);
            g.fillStyle = 'rgb(13 26 18 / 0.3)'; g.fillRect(0, 0, s.W, s.H);
            // Vyříznout krajinu s měkkým okrajem na těch stranách, kde za ní něco je
            const e = cam.k * 0.07;
            const soft = (a, b, vertical) => { const G = vertical ? g.createLinearGradient(0, a, 0, b) : g.createLinearGradient(a, 0, b, 0); return G; };
            const H = canvas(T.width, T.height);
            const h = pen(H); h.setTransform(s.r, 0, 0, s.r, 0, 0);
            h.fillStyle = '#000'; h.fillRect(cam.x, cam.y, cam.k, cam.k * A);
            h.globalCompositeOperation = 'destination-in';
            const band = (from, to, vertical, lo, hi) => {
                const G = soft(from, to, vertical);
                const n = e / (to - from);
                G.addColorStop(0, lo ? 'rgba(0,0,0,0)' : '#000'); if (lo) { G.addColorStop(n * 0.5, 'rgba(0,0,0,0.5)'); G.addColorStop(n, '#000'); }
                if (hi) { G.addColorStop(1 - n, '#000'); G.addColorStop(1 - n * 0.5, 'rgba(0,0,0,0.5)'); }
                G.addColorStop(1, hi ? 'rgba(0,0,0,0)' : '#000');
                h.fillStyle = G; h.fillRect(0, 0, s.W, s.H);
            };
            if (cam.x > 0 || cam.x + cam.k < s.W) band(cam.x, cam.x + cam.k, false, cam.x > 0, cam.x + cam.k < s.W);
            if (cam.y > 0 || y1 < s.H) band(cam.y, y1, true, cam.y > 0, y1 < s.H);
            g.globalCompositeOperation = 'destination-out'; g.drawImage(H, 0, 0, s.W, s.H); g.globalCompositeOperation = 'source-over';
            s.g.globalAlpha = 1; s.g.drawImage(T, 0, 0, s.W, s.H);
        };
        const LAST = (1912 / 1080); // obraz hnízda je o vlásek nižší než 16 : 9
        const drawLand = (s, cam, world, deep = {}, pom = 0) => {
            const t = world.tod;
            const g = s.g;
            const wrapped = (l, edge = 0.17) => { const x = cam.x + l.x * cam.k, y = cam.y + l.y * cam.k, w = l.w * cam.k, h = w * A; return x + w * edge <= 0 && y + h * edge <= 0 && x + w * (1 - edge) >= s.W && y + h * (1 - edge) >= s.H; };
            const layers = deep.home ? world.homes[deep.home] : null;
            // Vnější obrazy, které jsou celé zakryté, se nekreslí
            let from = -1;
            if (layers) layers.forEach((l, i) => { if (i < layers.length - 1 && wrapped(l)) from = i; });
            const krajL = deep.kraj && deep.kraj !== 'les' ? world.kraje[deep.kraj] : null;
            const covered = krajL && wrapped(krajL, 0.06);
            if (from < 0 && !covered) {
                inCam(s, cam, art('krajina', t), { x: 0, y: 0, w: 1 });
                for (const [kraj, l] of Object.entries(world.kraje)) if (kraj !== deep.kraj) inCam(s, cam, art(kraj === 'prales' ? 'prales-dalka' : kraj, t), l);
                for (const [home, ls] of Object.entries(world.homes)) if (home !== deep.home) inCam(s, cam, art(`let-${home}-1`, t), ls[0]);
            }
            if (krajL) {
                if (deep.kraj === 'prales') { inCam(s, cam, art('prales-dalka', t), krajL); inCam(s, cam, art('prales', t), krajL, 1 - sm(1.12, 1.9, pom)); }
                else inCam(s, cam, art(deep.kraj, t), krajL);
            }
            if (!covered) drawFolk(s, cam, world.folk, t, deep.ghost ? deep.kraj : '');
            sides(s, cam, t);
            if (!layers) return;
            const n = layers.length;
            // Lípa: bližší obraz má za kmenem prosluněný les, zdálky by kolem stromu svítil. Dokud je malý, stačí strom namalovaný
            // v obrazu pod ním (stejný tvar na stejném místě), bližší se přidává až s přiblížením
            const near = (l, i) => (deep.home === 'lipa' && i ? sm(0.5, 1, l.w * cam.k / s.W) : 1);
            for (let i = Math.max(0, from); i < n - 1; i++) {
                const l = layers[i];
                inCam(s, cam, art(`let-${deep.home}-${i + 1}`, t), l, near(l, i));
                if (deep.home === 'louka' && i === 1) inCam(s, cam, art('let-louka-2dalka', t), l, sm(1.1, 3, pom * layers[n - 1].w / l.w));
            }
            const l = layers[n - 1];
            const whole = deep.scene; // obraz hnízda, jak je na obrazovce (v zimě zasněžený)
            const X = cam.x + l.x * cam.k, Y = cam.y + l.y * cam.k, pw = l.w * cam.k, ph = pw * LAST;
            if (deep.home === 'louka' && pom < 1.8 && mips(whole)) {
                // Sklopení kamery: obloha s kopci odjede nahoru, pod obzorem se otevře louka
                const w = s.W, h = s.H, up = sm(1, 1.42, pom), d = Math.max(Y - deep.y, up * 0.62 * h);
                const T = tmpOf(s);
                const tg = pen(T);
                const belt = (a0, a1) => { const G = tg.createLinearGradient(0, a0, 0, a1); G.addColorStop(0, 'rgba(0,0,0,0)'); G.addColorStop(1, '#000'); tg.globalCompositeOperation = 'destination-in'; tg.globalAlpha = 1; tg.fillStyle = G; tg.fillRect(0, 0, w, h); tg.globalCompositeOperation = 'source-over'; };
                const clear = () => { tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, T.width, T.height); tg.setTransform(s.r, 0, 0, s.r, 0, 0); tg.globalAlpha = 1; };
                clear(); tg.drawImage(s.c, 0, 0, w, h); belt(Y + 0.235 * ph - d, Y + 0.33 * ph - d);
                const im = cache.get(soften(whole, 0.07)).image, grow = 1 + 0.12 * up;
                g.globalAlpha = 1;
                g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * 0.6, w / 2 - (w / 2 - X) * grow, Y - d, pw * grow, ph * 0.6);
                g.drawImage(T, 0, 0, w, h);
                const al = 1 - sm(1.02, 1.3, pom);
                if (al > 0) { clear(); tg.drawImage(im, X, Y, pw, ph); belt(Y + 0.235 * ph, Y + 0.33 * ph); g.globalAlpha = al; g.drawImage(T, 0, 0, w, h); }
                inCam(s, cam, art('let-louka-3bez', t), l, 1, LAST);
                return;
            }
            inCam(s, cam, art(deep.home === 'louka' ? 'let-louka-3bez' : `let-${deep.home}-${n}`, t), l, near(l, n - 1), LAST);
            if (deep.home !== 'louka') put(s, soften(whole, 0.07), X, Y, pw, ph, 1 - sm(1, deep.snow ? 1.9 : 1.045, pom));
        };
        // Krajina s otvorem v bráně lesa (skrz něj je vidět dovnitř)
        const holed = (world) => {
            if (world.holed) return world.holed;
            const list = mips(art('krajina', world.tod));
            const hole = cache.get(`${DIR}/les-dira.webp`);
            if (!list || !hole || !hole.image.naturalWidth) return null;
            const b = U.box;
            const k = list[0].naturalWidth / U.w;
            const c = canvas(b.w * k, b.h * k);
            const g = pen(c);
            drawLand({ g, W: c.width, H: c.height, r: 1, c }, { k: U.w * k, x: -b.x * k, y: -b.y * k }, world);
            g.globalAlpha = 1;
            g.globalCompositeOperation = 'destination-out';
            g.drawImage(hole.image, 0, 0, c.width, c.height);
            world.holed = c;
            return c;
        };
        // Vjezd do Sovího lesa. q = 0 krajina z dálky, 1 = les na obrazovce (box = kde na ní leží jeho obrázek 1080 × 1912)
        const drawLes = (s, leg, q, world) => {
            const { g, W, H } = s;
            const over = leg.over;
            const S0 = over.k / U.w;
            const sf = leg.box.w / 1080;
            const near = U.les * S0 / sf;
            const D = (leg.drive || (leg.drive = drive(near - U.z)))(q);
            const w = D > 0 ? D * sm(0.04, 0.75, D) : 0;
            const T = U.gate;
            const c0 = { x: (W / 2 - over.x) / S0, y: (H / 2 - over.y) / S0 };
            const mid = { x: leg.box.x + leg.box.w / 2, y: leg.box.y + leg.box.h / 2 };
            const cx = T.x - (T.x - c0.x) * w, cy = T.y - (T.y - c0.y) * w;
            const px = mid.x + (W / 2 - mid.x) * w, py = mid.y + (H / 2 - mid.y) * w;
            const t = world.tod;
            const at = (v, z) => { const den = D + z; if (den <= 0.005) return null; const k = S0 / den; return { x: px + (v.x - cx) * k, y: py + (v.y - cy) * k, w: v.w * k, h: v.h * k }; };
            const lay = (src, v, z, alpha = 1) => { const r = at(v, z); if (r) put(s, src, r.x, r.y, r.w, r.h, alpha); };
            g.globalAlpha = 1; g.fillStyle = '#0d1a12'; g.fillRect(0, 0, W, H);
            const nw = 310, nh = nw * 3245 / 1836, nx = T.x - 0.498 * nw, ny = T.y - 0.5816 * nh;
            const p = near / (D + U.z);
            lay(art('les-nitro', t), { x: nx, y: ny, w: nw, h: nh }, U.z);
            lay(art('les-oblouk', t), { x: nx + 0.318 * nw, y: ny + 0.38 * nh, w: 0.36 * nw, h: 0.36 * nh }, U.z);
            const wide = { x: T.x - 1080 * U.les, y: T.y - 1356 * U.les, w: 2160 * U.les, h: 2712 * U.les };
            lay(art('les-stromy', t), wide, U.z);
            lay(art('les-siroky', t), wide, U.z, sm(0.74, 0.96, p));
            const r = at({ x: T.x - 540 * U.les, y: T.y - 956 * U.les, w: 1080 * U.les, h: 1912 * U.les }, U.z);
            const veil = 0.62 * Math.pow(Math.max(0, Math.log((D + U.z) / near) / Math.log((1 + U.z) / near)), 0.8);
            if (r) put(s, lesBg(t), r.x, r.y, r.w, r.h, sm(0.985, 0.999, p));
            lay(art('les-zavoj', t), wide, U.z, veil);
            // Krajina kolem brány: čtyři pruhy kolem otvoru a výřez s otvorem
            const land = at({ x: 0, y: 0, w: U.w, h: U.h }, 0);
            const hole = holed(world);
            if (land && hole) {
                const b = at(U.box, 0);
                const S = 1 / D;
                g.save();
                g.beginPath(); g.rect(0, 0, W, H); g.rect(b.x, b.y, b.w, b.h); g.clip('evenodd');
                const cam = { k: land.w, x: land.x, y: land.y };
                drawLand(s, cam, world);
                g.restore();
                g.globalAlpha = 1;
                g.drawImage(hole, b.x - 0.3, b.y - 0.3, b.w + 0.6, b.h + 0.6);
                // První okamžik letu: brána tak, jak je namalovaná v krajině, pak se otevře pohled dovnitř
                const shut = 1 - sm(1.0, 1.25, S);
                if (shut > 0) { g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); inCam(s, cam, art('krajina', t), { x: 0, y: 0, w: 1 }, shut); g.restore(); }
                lay(art('les-brana', t), U.box, 0, sm(1.25, 2.2, S));
                const bb = U.box;
                lay(art('les-brana2', t), { x: bb.x + bb.w * 0.267974, y: bb.y + bb.h * 0.3125, w: bb.w * 0.411765, h: bb.h * 0.411765 }, 0, sm(2.6, 4, S));
                // Hnízda, která stojí před branou (lípa), patří před ni
                for (const [home, ls] of Object.entries(world.homes)) {
                    const l = ls[0];
                    if (l.x < (bb.x + bb.w) / U.w && l.x + l.w > bb.x / U.w && l.y < (bb.y + bb.h) / U.w && l.y + l.w * A > bb.y / U.w) inCam(s, cam, art(`let-${home}-1`, t), l);
                }
            }
            return r ? { ...r, veil } : null;
        };

        // ----- Co je potřeba načíst -----
        const world = (state, t = tod()) => ({
            tod: t, folk: folk(state),
            kraje: Object.fromEntries(Nest.krajList(state).filter(k => k.id !== 'les').map(k => { const [x, y, w] = Kraje.KRAJE[k.id].at; return [k.id, { x, y: y * A, w }]; })),
            homes: Object.fromEntries(homes(state).filter(place => Kraje.LETY[place]).map(place => [place, chain(Kraje.LETY[place])]))
        });
        const landFiles = (w) => [art('krajina', w.tod), ...Object.keys(w.kraje).map(k => art(k === 'prales' ? 'prales-dalka' : k, w.tod)), ...Object.keys(w.homes).map(h => art(`let-${h}-1`, w.tod)), ...w.folk.flatMap(f => [Nest.owlArt(f.look, 5), Nest.maskArt(Nest.owlArt(f.look, 5))])];
        const LES_FILES = ['les-nitro', 'les-oblouk', 'les-stromy', 'les-siroky', 'les-zavoj', 'les-brana', 'les-brana2'];
        const goalFiles = (goal, t) => {
            if (goal.kraj === 'les') return [...LES_FILES.map(n => art(n, t)), `${DIR}/les-dira.webp`, lesBg(t), lesExt(t)];
            if (goal.kraj) return [art(goal.kraj, t)];
            if (!goal.home) return [];
            const scene = Nest.sceneArt(goal.home, t);
            if (goal.home === 'nest') return [...LES_FILES.map(n => art(n, t)), `${DIR}/les-dira.webp`, scene];
            const steps = (Kraje.LETY[goal.home] || []).map((_, i) => art(`let-${goal.home}-${i + 1}`, t)).filter(src => !/let-louka-3-/.test(src));
            return [...steps, ...(goal.home === 'louka' ? [art('let-louka-2dalka', t), art('let-louka-3bez', t)] : []), scene];
        };
        const ready = (list) => Promise.all([...new Set(list)].map(load1)).then(all => all.every(Boolean));

        // ----- Obrazovka Krajina -----
        // Mapa zůstává volná: na místech jsou jen malé značky (místo s obyvateli větší, hnízdo menší). Název se ukáže pod mapou,
        // když hráč na značku klepne, a teprve odtud se letí (druhé klepnutí na stejnou značku letí taky)
        let picked = '';
        const pin = (kind, id, name, gifts, icon) => `<button type="button" data-action="nest-land-pick" data-${kind}="${esc(id)}" aria-pressed="false" aria-label="${esc(`${name}${gifts ? `, čekající dárky: ${gifts}` : ''}`)}" class="hn-land-pin hn-land-${kind} absolute flex items-center justify-center rounded-full">${icon}${gifts ? img(`${ART}/darek-od-sovy.webp`, 'hn-land-gift pointer-events-none absolute object-contain') : ''}</button>`;
        const goalName = (goal) => (goal.kraj ? Kraje.KRAJE[goal.kraj].name : homeName(goal.home));
        const goalText = (goal) => {
            const state = current();
            if (goal.kraj) {
                const n = Nest.forest(state, goal.kraj).length;
                const gifts = krajGifts(state, goal.kraj);
                return `${n ? ctx.plural(n, 'obyvatel', 'obyvatelé', 'obyvatel') : 'Zatím tu nikdo nebydlí'}${gifts ? ` · ${ctx.plural(gifts, 'dárek', 'dárky', 'dárků')}` : ''}`;
            }
            const id = Nest.homeId(state, goal.home);
            const c = id && state.c[id];
            return !c ? 'Prázdné hnízdo' : c.hatched ? `Bydlí tu ${c.name || Nest.SPECIES[c.sp].short}` : 'Zahřívá se tu vejce';
        };
        const goalOf = (el) => (el.dataset.home ? { home: el.dataset.home } : { kraj: el.dataset.kraj });
        const showPick = () => {
            const root = rootEl();
            const card = root && root.querySelector('[data-krajina-card]');
            if (!card) return;
            let goal = null;
            root.querySelectorAll('.hn-land-pin').forEach(el => { const g = goalOf(el); const on = (g.kraj || g.home) === picked; el.setAttribute('aria-pressed', String(on)); if (on) goal = g; });
            card.querySelector('[data-krajina-name]').textContent = goal ? goalName(goal) : '';
            card.querySelector('[data-krajina-who]').textContent = goal ? goalText(goal) : '';
            const go = card.querySelector('[data-action="nest-land"]');
            card.classList.toggle('invisible', !goal);
            root.querySelector('[data-krajina-bar]').classList.toggle('invisible', Boolean(goal));
            delete go.dataset.home; delete go.dataset.kraj;
            if (goal) Object.assign(go.dataset, goal);
        };
        // Klepnutí vybere nejbližší značku (malé značky můžou být blízko sebe)
        const pick = (el, event) => {
            let best = el.dataset.kraj || el.dataset.home ? el : null;
            const reach = best ? Infinity : 40;
            if (event && event.clientX && event.detail) {
                let min = reach;
                rootEl().querySelectorAll('.hn-land-pin').forEach(p => { const b = p.getBoundingClientRect(); const d = Math.hypot(b.left + b.width / 2 - event.clientX, b.top + b.height / 2 - event.clientY); if (d < min) { min = d; best = p; } });
            }
            // Klepnutí jinam do mapy výběr zruší a vrátí tlačítka
            const goal = best ? goalOf(best) : {};
            const id = goal.kraj || goal.home;
            if (id && picked === id) { fly(goal.kraj ? { view: 'forest', kraj: goal.kraj } : { view: goal.home }); return; }
            picked = id || '';
            showPick();
        };
        const krajinaHtml = () => {
            const state = current();
            picked = '';
            const list = Nest.krajList(state);
            const mine = homes(state).filter(place => place !== 'nest');
            const pins = [
                // Hnízda až po místech, ať je menší značka navrchu
                ...list.map(k => { const gifts = krajGifts(state, k.id); return pin('kraj', k.id, Kraje.KRAJE[k.id].name, gifts, `<i data-lucide="${k.id === 'les' ? 'trees' : 'map-pin'}" class="h-3.5 w-3.5 shrink-0"></i>`); }),
                ...mine.map(place => pin('home', place, homeName(place), 0, ''))
            ];
            return `
                <div id="nest-krajina" data-nest-screen="krajina" class="fade-in ${ROOT}">
                    <div class="flex shrink-0 items-center gap-2">
                        <div class="min-w-0 flex-1"><h1 class="${H1}">Krajina</h1>
                        <p class="${SUB}">Klepni na značku a uvidíš, co tam je.</p></div>
                        ${featherChip(state)}
                    </div>
                    <div data-krajina-wrap class="relative min-h-[10rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-900">
                        <canvas data-krajina-canvas data-action="nest-land-pick" aria-hidden="true" class="absolute left-0 top-0 h-full w-full"></canvas>
                        <div data-krajina-pins class="pointer-events-none absolute inset-0">${pins.join('')}</div>
                        <button type="button" data-action="nest-home" aria-label="${esc(`Zpět: ${homeName(isHome(ctx.lastHome) && Kraje.placeOf(ctx.lastHome) ? ctx.lastHome : 'nest')}`)}" class="${SCENE_BTN}"><i data-lucide="bird" class="ml-1.5 h-4 w-4"></i>Zpět do hnízda</button>
                    </div>
                    <div class="relative flex min-h-[3.25rem] shrink-0 flex-col justify-end">
                        <div data-krajina-bar>${ctx.obyvatele.barHtml(state)}</div>
                        <div data-krajina-card aria-live="polite" class="hn-panel invisible absolute inset-x-0 bottom-0 flex min-h-full items-center gap-2 rounded-2xl py-1 pl-3 pr-1">
                            <div class="min-w-0 flex-1"><p data-krajina-name class="hn-ink text-[14.5px] font-black leading-tight"></p>
                            <p data-krajina-who class="hn-ink-2 text-[12.5px] font-semibold leading-tight"></p></div>
                            <button type="button" data-action="nest-land" class="${ctx.BTN} shrink-0 !px-6">Letět</button>
                        </div>
                    </div>
                </div>`;
        };
        // Krajina v ploše: na telefonu vyplní celou plochu, na širokém displeji je celá na výšku a kolem ní pokračuje rozostřená
        const overOf = (r) => {
            const cover = Math.max(r.w, r.h / A);
            const k = Math.min(cover, r.h / A * 1.12);
            return { k, x: r.x + (r.w - k) / 2, y: r.y + (r.h - k * A) / 2 };
        };
        const surface = (c, w, h, r) => { c.width = Math.round(w * r); c.height = Math.round(h * r); const g = pen(c); g.setTransform(r, 0, 0, r, 0, 0); return { c, g, W: w, H: h, r }; };
        const dpr = () => Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
        const placePins = (wrap) => {
            const r = wrap.getBoundingClientRect();
            const cam = overOf({ x: 0, y: 0, w: r.width, h: r.height });
            wrap.querySelectorAll('.hn-land-pin').forEach(el => {
                const kraj = el.dataset.kraj;
                const at = kraj === 'les' || !kraj ? null : Kraje.KRAJE[kraj].at;
                const p = kraj === 'les' ? [Kraje.LES_AT[0] * 100, Kraje.LES_AT[1] * 100] : at ? [(at[0] + at[2] / 2) * 100, (at[1] + at[2] * 0.5) * 100] : Kraje.placeOf(el.dataset.home);
                el.style.left = `${clamp(cam.x + p[0] / 100 * cam.k, 14, r.width - 14).toFixed(1)}px`;
                el.style.top = `${clamp(cam.y + p[1] / 100 * cam.k * A, 14, r.height - 14).toFixed(1)}px`;
            });
        };
        let painted = 0;
        const paint = () => {
            const wrap = deps.appContent.querySelector('[data-krajina-wrap]');
            if (!wrap) return Promise.resolve(false);
            placePins(wrap);
            const w = world(load());
            const c = wrap.querySelector('canvas');
            const token = ++painted;
            const draw = () => {
                if (token !== painted || !c.isConnected) return false;
                const r = wrap.getBoundingClientRect();
                if (!r.width || !r.height) return false;
                const s = surface(c, r.width, r.height, dpr());
                drawLand(s, overOf({ x: 0, y: 0, w: r.width, h: r.height }), w);
                c.dataset.ready = '1';
                return true;
            };
            draw();
            return ready(landFiles(w)).then(draw);
        };
        // Obrázky letů, které odsud můžou začít, se stáhnou v klidu předem (na mobilních datech s úsporou jen první cíl)
        const warm = () => {
            if (typeof Image === 'undefined' || !ctx.view) return;
            const state = load();
            if (!open(state)) return;
            const t = tod();
            const w = world(state, t);
            const save = typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData;
            if (save) return;
            if (ctx.view === 'krajina') {
                const goals = [...Object.keys(w.kraje).map(kraj => ({ kraj })), { kraj: 'les' }, ...Object.keys(w.homes).map(home => ({ home }))];
                goals.reduce((wait, goal) => wait.then(() => (ctx.view === 'krajina' ? ready(goalFiles(goal, t)) : false)), Promise.resolve());
            } else if (ctx.view === 'forest' || (isHome(ctx.view) && ctx.view !== 'nest')) {
                ready(landFiles(w)).then(() => { if (ctx.view === 'forest') ready(goalFiles({ kraj: ctx.kraj }, t)); else if (isHome(ctx.view)) ready(goalFiles({ home: ctx.view }, t)); });
            }
        };

        // ----- Let -----
        const IN_MS = 4600, OUT_MS = 3200, BOTH_MS = 6000;
        let flight = null;
        const finish = () => { if (flight) flight.finish(); };
        const rectIn = (el, base) => { const r = el.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; };
        const settle = (scope) => { if (scope) [scope, ...scope.querySelectorAll('.fade-in')].forEach(el => el.classList.remove('fade-in')); };
        // Kopie obyvatel (bez pozadí a ovládání): letí s kamerou přesně na svém místě
        const riders = (el, hide = '') => {
            const copy = el.cloneNode(true);
            copy.querySelectorAll('.hn-amb, .hn-sparkle, .hn-prsk-ray, [data-nest-tags], [data-nest-fx], .hn-plaque, .hn-free-perch, [data-place-dots], .hn-zzz-wrap').forEach(node => node.remove());
            copy.querySelectorAll(':scope > img, :scope > [data-krajina-back]').forEach(node => node.remove());
            if (hide) copy.querySelectorAll(`[data-id="${hide}"], [data-owl-id="${hide}"]`).forEach(node => node.remove());
            for (const node of [copy, ...copy.querySelectorAll('*')]) for (const name of ['id', 'data-action', 'data-nest-stage', 'data-forest-box', 'data-nest-creature', 'data-perch', 'data-slot', 'data-id', 'data-nest-swipe', 'data-owl-id', 'data-nest-screen', 'data-nest-fx']) node.removeAttribute(name);
            copy.setAttribute('aria-hidden', 'true');
            copy.className = 'hn-ride absolute left-0 top-0';
            // Obraz místa mívá vlastní posun v rámu, polohu kopie určuje jen transform
            copy.style.left = '0px'; copy.style.top = '0px';
            return copy;
        };
        // Kde na obrazovce (v ploše letu) je obraz místa
        const spotOf = (scope, goal, base) => {
            if (!scope) return null;
            if (goal.kraj) { const box = scope.querySelector('[data-forest-box]'); if (!box) return null; const r = rectIn(box, base); if (goal.kraj !== 'les') return { el: box, r, pic: r }; const w = Math.max(r.w, r.h * 1080 / 1912); return { el: box, r, pic: { x: r.x + (r.w - w) / 2, y: r.y + (r.h - w * 1912 / 1080) / 2, w, h: w * 1912 / 1080 } }; }
            const stage = scope.querySelector('[data-nest-stage]');
            if (!stage) return null;
            const r = rectIn(stage, base);
            const w = Math.max(r.w, r.h * 1080 / 1912);
            return { el: stage, r, pic: { x: r.x + (r.w - w) * 0.5, y: r.y + (r.h - w * 1912 / 1080) * 0.6, w, h: w * 1912 / 1080 } };
        };
        // Jeden úsek: z krajiny (q = 0) na místo nebo do hnízda (q = 1)
        const legOf = (goal, spot, over, w, base) => {
            if (goal.kraj === 'les') return { goal, over, box: spot.pic, spot };
            if (goal.home === 'nest' || (goal.home && !w.homes[goal.home])) {
                // Hnízdo bez vlastních obrazů cesty: scéna se na svém místě v krajině rozplyne (dub je uvnitř lesa)
                const p = Kraje.placeOf(goal.home) || [50, 45];
                const k = spot.pic.w / (goal.home === 'nest' ? 0.06 : 0.045);
                const cam = { k, x: spot.pic.x + spot.pic.w / 2 - p[0] / 100 * k, y: spot.pic.y + spot.pic.h * 0.55 - p[1] / 100 * A * k };
                return { goal, over, cam, spot, soft: true, scene: Nest.sceneArt(goal.home, w.tod) };
            }
            const l = goal.kraj ? w.kraje[goal.kraj] : w.homes[goal.home][w.homes[goal.home].length - 1];
            const k = spot.pic.w / l.w;
            const scene = goal.home ? Nest.sceneArt(goal.home, w.tod) : '';
            return { goal, over, spot, cam: { k, x: spot.pic.x - l.x * k, y: spot.pic.y - l.y * k }, scene, snow: /zima-/.test(scene), y: spot.pic.y };
        };
        const drawLeg = (s, leg, q, w) => {
            const place = (r, alpha) => {
                if (!leg.ride) return;
                const k = r.w / leg.spot.pic.w;
                const dx = leg.spot.r.x - leg.spot.pic.x, dy = leg.spot.r.y - leg.spot.pic.y;
                leg.ride.style.transform = `translate(${(r.x + dx * k).toFixed(2)}px, ${(r.y + dy * k).toFixed(2)}px) scale(${k.toFixed(5)})`;
                leg.ride.style.opacity = alpha.toFixed(3);
            };
            if (leg.goal.kraj === 'les') {
                const r = drawLes(s, leg, q, w);
                if (r) place(r, (1 - r.veil) * sm(0, 0.12, q));
                return;
            }
            const cam = mix(leg.over, leg.cam, s.W, s.H, q);
            const pom = leg.cam.k / cam.k;
            if (leg.soft) {
                drawLand(s, cam, w);
                const pic = leg.spot.pic;
                const mid = Kraje.placeOf(leg.goal.home) || [50, 45];
                const k = Math.max(0.2, 1 / Math.pow(pom, 0.45));
                const cx = cam.x + mid[0] / 100 * cam.k, cy = cam.y + mid[1] / 100 * A * cam.k;
                const r = { x: cx - pic.w * k / 2, y: cy - pic.h * k * 0.55, w: pic.w * k, h: pic.h * k };
                const alpha = 1 - sm(1.15, 5, pom);
                put(s, soften(leg.scene, 0.24), r.x, r.y, r.w, r.h, alpha);
                put(s, soften(leg.scene, 0.07), r.x, r.y, r.w, r.h, 1 - sm(1, 1.35, pom));
                place(r, alpha);
                return;
            }
            drawLand(s, cam, w, { home: leg.goal.home, kraj: leg.goal.kraj, ghost: Boolean(leg.ride), scene: leg.scene, snow: leg.snow, y: leg.y }, pom);
            const l = leg.goal.kraj ? w.kraje[leg.goal.kraj] : w.homes[leg.goal.home][w.homes[leg.goal.home].length - 1];
            const pw = l.w * cam.k;
            place({ x: cam.x + l.x * cam.k, y: cam.y + l.y * cam.k, w: pw }, pw < 30 ? sm(8, 30, pw) : 1);
        };
        // Rychlost: měkký rozjezd i dojezd. Cesta z místa na místo krajinou jen proletí (zpomalí v nejvyšším bodě, ale nestojí)
        const easeIn = (goal) => (goal.kraj === 'les' ? (t) => 0.55 * quint(t) + 0.45 * sm(0, 1, t) : (t) => 0.55 * sm(0, 1, t) + 0.45 * cubic(t));
        // to: { view: 'krajina' } | { view: 'forest', kraj } | { view: <hnízdo> }; o: { page, pick, after }
        const fly = (to, o = {}) => {
            finish();
            finishPage();
            const from = ctx.view === 'krajina' ? {} : ctx.view === 'forest' ? { kraj: ctx.kraj } : { home: ctx.view };
            const goal = to.view === 'krajina' ? {} : to.view === 'forest' ? { kraj: to.kraj } : { home: to.view };
            const go = () => {
                if (goal.kraj) { ctx.kraj = goal.kraj; ctx.forestPage = o.page || 0; ctx.forestPick = o.pick || ''; ctx.cameFrom = 'krajina'; }
                ctx.forestMove = '';
                ctx.view = to.view;
                if (goal.home) ctx.lastHome = goal.home;
                render();
                if (!goal.home) entryMarketSync();
                if (o.after) o.after();
            };
            const fromRoot = rootEl();
            const content = deps.appContent;
            if (typeof document === 'undefined' || !fromRoot || !document.body || !document.body.animate || !content.getBoundingClientRect || !content.getBoundingClientRect().width) { go(); return; }
            // Tajemné hnízdo v krajině není: jen prolnutí
            const lost = (from.home && !Kraje.placeOf(from.home)) || (goal.home && !Kraje.placeOf(goal.home));
            const state = load();
            const w = world(state);
            if (goal.kraj && goal.kraj !== 'les' && !w.kraje[goal.kraj]) { go(); return; }
            const need = lost || calm() ? [] : [...landFiles(w), ...goalFiles(from, w.tod), ...goalFiles(goal, w.tod)];
            const run = (ok) => {
                if (flight !== wait) return;
                flight = null;
                launch(ok && !lost && !calm());
            };
            const wait = { finish: () => { if (flight === wait) { flight = null; go(); } } };
            flight = wait;
            const launch = (moving) => {
                const scope = rootEl();
                if (!scope) { go(); return; }
                settle(scope);
                const base = content.getBoundingClientRect();
                const W = base.width, H = base.height;
                const overlay = document.createElement('div');
                overlay.className = 'hn-trip hn-flight';
                overlay.dataset.nestTrip = moving ? to.view : 'fade';
                overlay.dataset.krajinaLet = `${from.kraj || from.home || 'krajina'}>${goal.kraj || goal.home || 'krajina'}`;
                overlay.setAttribute('aria-hidden', 'true');
                for (const [name, v] of [['left', base.left], ['top', base.top], ['width', W], ['height', H]]) overlay.style[name] = `${v}px`;
                const start = from.kraj || from.home ? spotOf(scope, from, base) : null;
                const fromWrap = scope.querySelector('[data-krajina-wrap]');
                const fromOver = fromWrap ? overOf(rectIn(fromWrap, base)) : null;
                const shot = scope.cloneNode(true);
                for (const node of [shot, ...shot.querySelectorAll('*')]) for (const name of ['id', 'data-action', 'data-nest-screen', 'data-nest-stage', 'data-nest-creature', 'data-forest-box', 'data-forest-wrap', 'data-krajina-wrap', 'data-krajina-canvas', 'data-krajina-pins', 'data-perch', 'data-slot', 'data-nest-feathers', 'data-nest-fx', 'data-owl-id']) node.removeAttribute(name);
                // Kopie plátna je prázdná, nakreslí se do ní stejný obraz
                const oldCanvas = scope.querySelector('canvas[data-krajina-canvas]');
                const newCanvas = oldCanvas && shot.querySelector('canvas');
                if (newCanvas) { newCanvas.width = oldCanvas.width; newCanvas.height = oldCanvas.height; if (oldCanvas.width) newCanvas.getContext('2d').drawImage(oldCanvas, 0, 0); }
                shot.classList.add('absolute', 'inset-0');
                shot.classList.remove('fade-in');
                const startRide = moving && start ? riders(start.el, o.hide) : null;
                overlay.appendChild(shot);
                document.body.appendChild(overlay);
                let done = false;
                let frame = 0;
                let held = null;
                const me = {};
                const end = () => {
                    if (done) return;
                    done = true;
                    if (frame) cancelAnimationFrame(frame);
                    if (held) held.classList.remove('hn-hold');
                    overlay.remove();
                    if (flight === me) flight = null;
                    if (ctx.view === 'krajina') setTimeout(warm, 300);
                };
                me.finish = end;
                flight = me;
                overlay.addEventListener('pointerdown', end);
                go();
                const next = rootEl();
                settle(next);
                const fadeAll = (ms) => { const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease', fill: 'forwards' }); fade.onfinish = end; };
                const goalSpot = goal.kraj || goal.home ? spotOf(next, goal, base) : null;
                if (!moving || (from.kraj || from.home ? !start : false) || (goal.kraj || goal.home ? !goalSpot : false)) { fadeAll(350); return; }
                held = next;
                held.classList.add('hn-hold');
                const toWrap = next.querySelector('[data-krajina-wrap]');
                const over = fromOver || (toWrap ? overOf(rectIn(toWrap, base)) : overOf({ x: 0, y: 0, w: W, h: H }));
                const board = document.createElement('canvas');
                board.className = 'absolute left-0 top-0 h-full w-full';
                let s = surface(board, W, H, dpr());
                overlay.insertBefore(board, shot);
                const legs = [];
                const ride = (leg, copy) => { if (!copy) return; copy.style.width = `${leg.spot.r.w}px`; copy.style.height = `${leg.spot.r.h}px`; overlay.insertBefore(copy, shot); leg.ride = copy; };
                if (start) { const leg = legOf(from, start, over, w, base); ride(leg, startRide); legs.push(leg); }
                if (goalSpot) { const leg = legOf(goal, goalSpot, over, w, base); ride(leg, riders(goalSpot.el)); legs.push(leg); }
                ctx.tint(overlay);
                const both = legs.length === 2;
                const total = both ? BOTH_MS : goalSpot ? IN_MS : OUT_MS;
                const draw = (t) => {
                    let leg = legs[0];
                    let q;
                    if (both) {
                        const e = 0.5 * sm(0, 1, t) + 0.5 * t;
                        if (e < 0.46) q = Math.cos(e / 0.46 * Math.PI / 2); else { leg = legs[1]; q = 1 - Math.cos((e - 0.46) / 0.54 * Math.PI / 2); }
                        if (leg === legs[1]) q = 1 - Math.pow(1 - q, 1.25);
                        legs.forEach(l => { if (l.ride) l.ride.style.visibility = l === leg ? '' : 'hidden'; });
                    } else { const e = easeIn(leg.goal)(t); q = goalSpot ? e : 1 - (leg.goal.kraj === 'les' ? 0.5 * sm(0, 1, t) + 0.5 * cubic(t) : e); }
                    drawLeg(s, leg, clamp(q), w);
                };
                // Zkoušky si můžou let zastavit a posouvat samy (tests/e2e-nest-krajina.test.js)
                if (typeof window !== 'undefined' && window.__mudrlantLet) { shot.remove(); window.__mudrlantLet = { draw, end, total }; draw(0); return; }
                draw(0);
                shot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease', fill: 'forwards' });
                let zero = 0;
                let last = 0;
                let slow = 0;
                const step = (now) => {
                    if (done) return;
                    if (!zero) { zero = now; last = now; }
                    // Zdržení (odskok na jinou kartu, pomalý snímek) let nepřeskočí, jen ho posune
                    if (now - last > 120) zero += now - last - 40;
                    if (now - last > 34) slow++;
                    last = now;
                    // Slabší telefon: menší plátno, ať je let plynulý
                    if (slow === 8 && s.r > 1.25) { s = surface(board, W, H, 1.25); slow = 9; }
                    const t = clamp((now - zero) / total);
                    draw(t);
                    if (t < 1) { frame = requestAnimationFrame(step); return; }
                    frame = 0;
                    fadeAll(200);
                };
                frame = requestAnimationFrame(step);
            };
            if (!need.length) { run(true); return; }
            // Obrázky cesty musí být stažené dřív, než se kamera pohne. Nestihnou-li se, obrazovky se jen prolnou
            Promise.race([ready(need), new Promise(resolve => setTimeout(() => resolve(false), 3500))]).then(run);
        };
        // Zpět z krajiny: do hnízda, ze kterého hráč přišel
        const home = () => {
            const state = load();
            const target = isHome(ctx.lastHome) && homes(state).includes(ctx.lastHome) ? ctx.lastHome : 'nest';
            fly({ view: target });
        };
        // Rovnou k tvorovi (seznam obyvatel, dárek z krajiny)
        const visit = (id, after = null) => {
            const at = Nest.forestSpot(load(), id);
            if (!at) return;
            if (ctx.view === 'forest' && ctx.kraj === at.kraj) { ctx.forestPage = at.page; ctx.forestPick = id; ctx.forestMove = ''; finishPage(); render(); if (after) after(); return; }
            if (ctx.view === 'nest' && at.kraj === 'les') { ctx.kraj = 'les'; ctx.forestPage = at.page; ctx.forestPick = id; travel('forest'); if (after) after(); return; }
            fly({ view: 'forest', kraj: at.kraj }, { page: at.page, pick: id, after });
        };
        return { art, files: landFiles, finish, fly, forget, home, homes, krajinaHtml, open, paint, pick, placePins, visit, warm, world, get flying() { return Boolean(flight); } };
    };
    return { A, chain, create, drive, mix, sm, TODS };
});
