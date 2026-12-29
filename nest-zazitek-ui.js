// Hnízdo: krátká animace zážitku ze záložky Užít si (docs/sovicka/172-animace-zazitku.md), část ovladače nest-ui.js. Přes scénu se
// prolne její kopie: totéž pozadí místa, kamera přijede k vodě a tvor ze svého místa skočí dovnitř. Skládá se z hotových obrázků
// (pozadí místa, tělo, oči, křídla) a z CSS (src/input.css .hn-zz-*), pohyb je Web Animations jen s transform a opacity.
// Odměna i zápis péče jsou hotové dřív, než animace začne (nest-pece-ui.js doExtra), takže o nic nejde: play nikdy nevyhodí chybu a
// vrátí false, když zážitek animaci nemá (pak běží dosavadní reakce). Klepnutí kamkoli ji ukončí.
// Nový zážitek = řádek v ZAZITKY (klíč je obrázek zážitku z Nest.careOf), nový typ = předpis v TYPY, nové místo = řádek v MISTA.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestZazitekUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const KEY = 'mudrlant.zazitekDen'; // den, kdy v tomhle telefonu běžela celá animace
    // Kde je v obrázku místa voda: voda = bod hladiny (podíl šířky a výšky obrázku), sirka = kolik ze šířky obrázku je vidět po přiblížení,
    // kde = kam na obrazovce bod přijde (podíl scény)
    const MISTA = {
        jezirko: { voda: [0.37, 0.8], sirka: 0.7, kde: [0.5, 0.7] },
        laguna: { voda: [0.24, 0.41], sirka: 0.62, kde: [0.5, 0.68] },
        potok: { voda: [0.42, 0.775], sirka: 0.66, kde: [0.5, 0.68] },
        utes: { voda: [0.862, 0.45], sirka: 0.36, kde: [0.6, 0.68] },
        tun: { voda: [0.53, 0.63], sirka: 0.84, kde: [0.5, 0.86] }
    };
    // Zážitky s animací: typ a jak se tvor koupe (kousek), ponor = jaká část těla je pod hladinou
    const ZAZITKY = {
        'zazitek-jezirko': { typ: 'koupel', misto: 'jezirko', druhy: { kachna: { kousek: 'preklop' }, labut: { kousek: 'preklop' }, vazka: { ponor: 0.24 } } },
        'zazitek-laguna': { typ: 'koupel', misto: 'laguna', druhy: { plamenak: { kousek: 'brod', ponor: 0.24 }, konik: { ponor: 0.34 } } },
        'zazitek-potok': { typ: 'koupel', misto: 'potok', kousek: 'ponor', ponor: 0.46 },
        'zazitek-alkoun': { typ: 'koupel', misto: 'utes', kousek: 'ponor' },
        'zazitek-tun': { typ: 'podvodou', misto: 'tun' }
    };
    const PONOR = 0.38;
    // Velikost těla v záběru podle fáze (holátko je menší než dospělý)
    const FAZE = [0.72, 0.72, 0.8, 0.88, 0.94, 1];

    // ----- Předpisy typů. Časy jsou v ms od začátku. tvor: [čas, poloha, zrychlení k dalšímu], poloha je proti klidu ve vodě v násobcích
    // těla (x doprava, y dolů), r = natočení ve stupních, sx a sy = stlačení, doma = místo, odkud tvor vyjde, nad = nejmíň tolik nad hladinou.
    // oci: [od, do, 'stastne' nebo 'zavrene'], kridla: [od, do], pryc = kdy je celý pod vodou (čára hladiny kolem něj zmizí), hladina = kdy voda zakryje spodek těla (tvor je v tu chvíli nad ní),
    // castice: [čas, druh, síla], zvuky: [čas, jméno]. Zvuky jsou vybrané nahrávky z oddílu 96, bez nich je ticho. -----
    const KOUSKY = {
        // Plave ze strany na stranu, oči slastí zavřené
        plavani: {
            tvor: [[1750, { x: 0 }, 'ease-in-out'], [2080, { x: -0.26, y: 0.03, r: -7 }, 'ease-in-out'], [2300, { x: -0.1, y: -0.03, r: 2 }, 'ease-in-out'], [2620, { x: 0.26, y: 0.03, r: 7 }, 'ease-in-out'], [2900, { x: 0 }, 'ease-in-out']],
            oci: [[1800, 2850, 'zavrene']], castice: [[1800, 'kruhy', 0.7], [2150, 'strik', 0.35], [2350, 'kruhy', 0.7], [2650, 'strik', 0.35]], zvuky: [[1850, 'pohyb-bublinky']]
        },
        // Hlava pod vodou, ocásek nahoře (kachna, labuť)
        preklop: {
            tvor: [[1700, { y: 0 }, 'ease-in'], [2000, { x: 0.04, y: 0.34, r: 134 }, 'ease-in-out'], [2170, { x: 0.02, y: 0.31, r: 126 }, 'ease-in-out'], [2340, { x: 0.05, y: 0.35, r: 140 }, 'ease-in-out'], [2510, { x: 0.03, y: 0.32, r: 128 }, 'ease-in-out'], [2800, { y: -0.05, r: -5 }, 'ease-in-out'], [2950, { y: 0 }, 'ease-in-out']],
            oci: [], castice: [[1920, 'strik', 0.6], [1950, 'kruhy', 1], [2100, 'bubliny', 1], [2350, 'kruhy', 0.7], [2680, 'strik', 0.7]], zvuky: [[1900, 'pohyb-bublinky']]
        },
        // Celý pod vodu a zase ven (ptakopysk, alkoun)
        ponor: {
            tvor: [[1700, { y: -0.06, r: 0 }, 'ease-in'], [1980, { y: 1.15, r: 14 }, 'linear'], [2430, { x: 0.05, y: 1.15, r: -4 }, 'cubic-bezier(0.2, 0.8, 0.4, 1)'], [2680, { y: -0.16, r: -4 }, 'ease-in-out'], [2900, { y: 0.03 }, 'ease-in-out'], [3000, { y: 0 }, 'ease-in-out']],
            pryc: [1960, 2470], oci: [[1700, 2560, 'zavrene']], castice: [[1830, 'strik', 0.8], [1860, 'kruhy', 1], [1980, 'bubliny', 1], [2210, 'bubliny', 0.8], [2500, 'strik', 1], [2520, 'kruhy', 1]], zvuky: [[1830, 'pohyb-bublinky']]
        },
        // Brodí na dlouhých nohách a sklání hlavu k vodě (plameňák)
        brod: {
            tvor: [[1700, { x: 0 }, 'ease-in-out'], [1870, { x: 0.08, y: -0.05, r: -2 }, 'ease-in-out'], [2020, { x: 0.15, y: 0.01, r: 4 }, 'ease-in-out'], [2230, { x: 0.17, y: 0.05, r: 21 }, 'ease-in-out'], [2480, { x: 0.17, y: 0.05, r: 17 }, 'ease-in-out'], [2700, { x: 0.07, y: -0.04, r: -2 }, 'ease-in-out'], [2900, { x: 0 }, 'ease-in-out']],
            oci: [[2100, 2550, 'zavrene']], castice: [[1880, 'kruhy', 0.7], [2060, 'strik', 0.3], [2260, 'kruhy', 0.7], [2720, 'strik', 0.3]], zvuky: [[1850, 'pohyb-bublinky']]
        }
    };
    // Oklepání: rychlé kývání ze strany na stranu
    const oklep = (od, krok, n, r) => Array.from({ length: n }, (_, i) => [od + i * krok, { x: (i % 2 ? 0.02 : -0.02), y: -0.03, r: i % 2 ? r : -r, sx: 1.03, sy: 0.98 }, 'ease-in-out']);
    const TYPY = {
        koupel: {
            ms: 4000, kratce: 1500, voda: true,
            // x = { kousek, peri: má peří, kridla: jsou načtená křídla }
            cela: (x) => {
                const k = KOUSKY[x.kousek] || KOUSKY.plavani;
                return {
                    kamera: [260, 1150], hladina: 660, pryc: k.pryc,
                    tvor: [[0, 'doma', 'ease-in-out'], [280, 'doma', 'ease-out', { sx: 1.06, sy: 0.9 }], [660, { nad: 0.12, r: -7, sx: 0.97, sy: 1.04 }, 'ease-in'], [970, { y: 0.3, r: 4, sx: 1.05, sy: 0.95 }, 'ease-out'], [1200, { y: -0.09, r: -2 }, 'ease-in-out'], [1450, { y: 0.03 }, 'ease-in-out'], ...k.tvor,
                        ...oklep(3040, 70, 8, x.kridla ? 3.5 : 6), [3620, { y: 0 }, 'ease-in-out'], [3800, { y: 0.025 }, 'ease-in-out'], [4000, { y: 0 }]],
                    oci: [[1120, k.oci.length ? k.oci[0][0] : 1700, 'stastne'], ...k.oci, [k.oci.length ? k.oci[0][1] : 1700, 4000, 'stastne']],
                    kridla: [[3040, 3180], [3250, 3390], [3460, 3600]],
                    castice: [[880, 'strik', 1.3], [900, 'kruhy', 1.2], [1180, 'strik', 0.5], [1300, 'kruhy', 0.8], ...k.castice, [3050, 'kapky', 1], [3080, 'kruhy', 0.8], [3240, 'kapky', 1], [3430, 'kapky', 0.8], [3600, 'kruhy', 0.6]],
                    zvuky: [[880, x.peri ? 'hnizdo-koupel' : 'pohyb-splouch'], ...k.zvuky, [3030, x.peri ? 'hnizdo-kridla' : 'pohyb-splouch']]
                };
            },
            kratka: (x) => ({
                kamera: null, hladina: 0,
                tvor: [[0, { nad: 0.3, r: -5 }, 'linear'], [150, { nad: 0.32, r: -5 }, 'ease-in'], [380, { y: 0.3, r: 3, sx: 1.05, sy: 0.95 }, 'ease-out'], [580, { y: -0.08 }, 'ease-in-out'], [720, { y: 0 }, 'ease-in-out'], ...oklep(740, 65, 5, x.kridla ? 3.5 : 6), [1080, { y: 0 }, 'ease-in-out'], [1500, { y: 0.02 }]],
                oci: [[430, 1500, 'stastne']], kridla: [[740, 860], [930, 1040]],
                castice: [[300, 'strik', 1.2], [320, 'kruhy', 1.1], [560, 'kruhy', 0.8], [750, 'kapky', 1], [930, 'kapky', 0.8]],
                zvuky: [[290, x.peri ? 'hnizdo-koupel' : 'pohyb-splouch']]
            })
        },
        // Tvor z podvodní zahrady: voda je všude, proto bez hladiny. Vyplave, zakrouží, prohrabe oblázky a vrátí se
        podvodou: {
            ms: 3700, kratce: 1500, voda: false,
            cela: () => ({
                kamera: [200, 1000], hladina: 0,
                tvor: [[0, 'doma', 'ease-in-out'], [260, 'doma', 'ease-in-out', { sx: 1.04, sy: 0.95 }], [850, { x: -0.22, y: -0.75, r: -16 }, 'ease-in-out'], [1350, { x: 0.24, y: -0.85, r: 5 }, 'ease-in-out'], [1750, { x: 0.12, y: -0.2, r: 34 }, 'ease-in-out'], [1900, { x: 0.15, y: -0.12, r: 40 }, 'ease-in-out'], [2050, { x: 0.12, y: -0.18, r: 32 }, 'ease-in-out'], [2200, { x: 0.15, y: -0.12, r: 40 }, 'ease-in-out'], [2350, { x: 0.12, y: -0.18, r: 32 }, 'ease-in-out'], [2850, { x: 0, y: -0.35, r: -8 }, 'ease-in-out'], [3250, { y: -0.12, r: 0 }, 'ease-in-out'], [3700, { y: -0.16 }]],
                oci: [[600, 1700, 'stastne'], [1750, 2400, 'zavrene'], [2450, 3700, 'stastne']], kridla: [],
                castice: [[450, 'bubliny', 1], [1000, 'bubliny', 0.8], [1860, 'pisek', 1], [2160, 'pisek', 1], [2300, 'bubliny', 1], [2900, 'bubliny', 1]],
                zvuky: [[450, 'pohyb-bublinky'], [2250, 'pohyb-bublinky']]
            }),
            kratka: () => ({
                kamera: null, hladina: 0,
                tvor: [[0, { x: -0.2, y: -0.6, r: -8 }, 'ease-in-out'], [500, { x: 0.14, y: -0.16, r: 34 }, 'ease-in-out'], [650, { x: 0.16, y: -0.1, r: 40 }, 'ease-in-out'], [800, { x: 0.12, y: -0.17, r: 32 }, 'ease-in-out'], [1200, { y: -0.2, r: -4 }, 'ease-in-out'], [1500, { y: -0.16 }]],
                oci: [[850, 1500, 'stastne']], kridla: [], castice: [[100, 'bubliny', 0.8], [580, 'pisek', 1], [850, 'bubliny', 1]], zvuky: [[150, 'pohyb-bublinky']]
            })
        }
    };
    // Klidná podoba (omezit pohyb): tvor sedí ve vodě a usmívá se, scéna se jen prolne
    const KLID = 1900;
    const klid = (typ) => ({ kamera: null, hladina: 0, tvor: [[0, { y: typ.voda ? 0 : -0.16 }], [KLID, { y: typ.voda ? 0 : -0.16 }]], oci: [[0, KLID, 'stastne']], kridla: [], castice: [], zvuky: [[150, 'pohyb-splouch']] });

    // Animace zážitku tvora: { typ, misto, kousek, ponor }, nebo null
    const zazitekOf = (art, sp) => {
        const z = Object.prototype.hasOwnProperty.call(ZAZITKY, String(art)) ? ZAZITKY[art] : null;
        if (!z) return null;
        const { druhy = {}, ...zaklad } = z;
        return { kousek: 'plavani', ponor: PONOR, ...zaklad, ...(druhy[sp] || {}) };
    };
    // Celý předpis (podoba: 'cela', 'kratka', 'klid')
    const planOf = (z, podoba, x = {}) => {
        const typ = TYPY[z.typ];
        const ms = podoba === 'klid' ? KLID : podoba === 'kratka' ? typ.kratce : typ.ms;
        return { ms, ...(podoba === 'klid' ? klid(typ) : typ[podoba === 'kratka' ? 'kratka' : 'cela']({ ...x, kousek: z.kousek })) };
    };

    // ----- Rozměry (px scény). Pozadí kryje scénu stejně jako fitScene (object-cover 50 % 60 %), kamera = jeho kopie v konečném přiblížení.
    // w, h = scéna, body = obrys tvora v obrázku { l, t, r, b } (0–1), doma = box tvora ve scéně { x, y, size } -----
    const RATIO = 1912 / 1080;
    const mezi = (v, a, b) => Math.max(a, Math.min(b, v));
    const layout = ({ w, h, misto, ponor, phase, body, doma, voda }) => {
        const m = MISTA[misto];
        const W = Math.max(w, h / RATIO), H = W * RATIO;
        const L = (w - W) * 0.5, T = (h - H) * 0.6;
        const z = Math.max(1.12, w / (m.sirka * W));
        const Wz = W * z, Hz = H * z;
        const left = mezi(m.kde[0] * w - m.voda[0] * Wz, w - Wz, 0);
        const top = mezi(m.kde[1] * h - m.voda[1] * Hz, h - Hz, 0);
        // Hladina v souřadnicích kamery
        const vx = m.voda[0] * Wz, vy = m.voda[1] * Hz;
        const bw = Math.max(0.1, body.r - body.l), bh = Math.max(0.1, body.b - body.t);
        // Tělo se vejde celé i se zvednutými křídly a při plavání do stran
        const line = vy + top, side = Math.min(vx + left, w - vx - left);
        const size = Math.min(side * 2 * 0.56 / bw, line * 0.8 / (bh * (1 - (voda ? ponor : 0) + 0.12)), voda ? Infinity : line * 0.55 / bh) * FAZE[mezi(phase, 0, 5)];
        const cx = (body.l + body.r) / 2, cy = (body.t + body.b) / 2;
        const box = { size, left: vx - cx * size, top: vy - body.b * size + (voda ? ponor * bh * size : 0) };
        // Odkud tvor vyjde: jeho skutečné místo ve scéně přepočítané do kamery, která ještě není přiblížená
        const start = doma ? {
            x: ((doma.x + cx * doma.size) - L) * z - (box.left + cx * size),
            y: ((doma.y + cy * doma.size) - T) * z - (box.top + cy * size),
            s: doma.size * z / size
        } : { x: 0, y: 0, s: 1 };
        return { w, h, z, Wz, Hz, left, top, vx, vy, box, origin: [cx, cy], tw: bw * size, th: bh * size, ponor: voda ? ponor : 0, start, wide: { x: L - left, y: T - top, s: 1 / z } };
    };
    // Poloha tvora z předpisu → transform
    const poseOf = (g, pose, extra) => {
        const p = { ...(pose === 'doma' ? {} : pose), ...(extra || {}) };
        let x = (p.x || 0) * g.tw, y = (p.y || 0) * g.th, s = 1;
        if (pose === 'doma') { x = g.start.x; y = g.start.y; s = g.start.s; }
        if (p.nad !== undefined) y = -(g.ponor + p.nad) * g.th;
        return { x, y, s, r: p.r || 0, sx: p.sx || 1, sy: p.sy || 1 };
    };
    const css = (p) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.r.toFixed(1)}deg) scale(${(p.s * p.sx).toFixed(3)}, ${(p.s * p.sy).toFixed(3)})`;
    // Kamera v podílu cesty f (0 = celá scéna, 1 = u vody). V čase hladiny je přesně v půlce, ať se ví, kam se vejde vrchol skoku
    const kameraAt = (g, f) => ({ x: g.wide.x * (1 - f), y: g.wide.y * (1 - f), s: g.wide.s + (1 - g.wide.s) * f });
    const PUL = 0.42;
    const kameraFrames = (g, plan) => {
        const at = (f) => { const k = kameraAt(g, f); return `translate(${k.x.toFixed(2)}px, ${k.y.toFixed(2)}px) scale(${k.s.toFixed(5)})`; };
        const [a, b] = plan.kamera, mid = plan.hladina;
        return [[0, 0], [a, 0, 'cubic-bezier(0.5, 0, 0.75, 0.6)'], ...(mid > a && mid < b ? [[mid, PUL, 'cubic-bezier(0.25, 0.4, 0.5, 1)']] : []), [b, 1], [plan.ms, 1]]
            .map(([t, f, easing = 'linear']) => ({ offset: t / plan.ms, transform: at(f), easing }));
    };
    // Klíčové snímky tvora. Skok z domova má vrchol v půli cesty nad hladinou i nad pelíškem, hlava ale zůstane v záběru
    const tvorFrames = (g, plan) => plan.tvor.map(([t, pose, easing = 'linear', extra], i) => {
        const p = poseOf(g, pose, extra);
        const prev = plan.tvor[i - 1];
        if (prev && prev[1] === 'doma' && pose !== 'doma') { 
            p.x = (p.x + g.start.x) / 2; p.s = (1 + g.start.s) / 2;
            if (plan.hladina) {
                const k = kameraAt(g, PUL), rest = g.vy + (g.ponor - 0.5) * g.th; // rest = střed těla v klidu
                const strop = (6 - g.top - k.y) / k.s + g.th * p.s * 0.55 - rest;
                p.y = Math.max(strop, Math.min(g.vy - g.th * p.s * 0.55 - rest, g.start.y - g.th * 0.12));
            }
        }
        return { offset: t / plan.ms, transform: css(p), easing };
    });
    // Vrstva vidět jen v daných úsecích [od, do] (střih natvrdo, nebo krátké prolnutí fade ms)
    const spanFrames = (spans, ms, fade = 0) => {
        const list = [{ offset: 0, opacity: 0 }];
        const push = (t, opacity) => list.push({ offset: mezi(t / ms, list[list.length - 1].offset, 1), opacity });
        for (const [a, b] of spans) {
            if (a <= 0) list[0].opacity = 1; else { push(a, 0); push(a + fade, 1); }
            if (b < ms) { push(b, 1); push(b + fade, 0); }
        }
        list.push({ offset: 1, opacity: list[list.length - 1].opacity });
        return list;
    };

    // ctx: { Nest, calm, cut, deps, img, root, sceneMask, sound, sparkle, tint, today }
    const create = (ctx) => {
        const { Nest, cut, deps, img, sceneMask, tint } = ctx;
        let now = null; // { box, anims, timers, id, place, w, h }
        const hold = {}; // obrázky a jejich obrysy předem: adresa → Image (nejvýš pro jednoho tvora)
        let holdId = '';
        const stageOf = () => { const wrap = ctx.root(); return wrap && wrap.querySelector ? wrap.querySelector('[data-nest-stage]') : null; };
        const artOf = (c) => {
            const look = Nest.lookOf(c), phase = Nest.phaseOf(c);
            const wings = Nest.wingArt(look, phase);
            return { look, phase, base: Nest.owlArt(look, phase), happy: Nest.owlArt(look, phase, 'stastne'), closed: Nest.owlArt(look, phase, 'zavrene'), wings, wingMask: wings ? sceneMask(wings) : '' };
        };
        const find = (c) => {
            const care = c && c.hatched ? Nest.careOf(c) : null;
            return care ? zazitekOf(care.art, c.sp) : null;
        };
        const fetchImg = (src) => {
            if (!src || hold[src]) return hold[src] || null;
            const el = new Image();
            el.src = src;
            hold[src] = el;
            if (el.decode) el.decode().then(() => { el.hnReady = true; }).catch(() => {});
            else el.onload = () => { el.hnReady = true; };
            return el;
        };
        const zvukyOf = (z) => [...new Set(['cela', 'kratka'].flatMap(podoba => [true, false].flatMap(peri => planOf(z, podoba, { peri }).zvuky.map(([, name]) => name))))];
        // Obrázky a zvuky předem, jakmile je tvor s takovým zážitkem na obrazovce
        const prepare = (c) => {
            try {
                const z = find(c);
                if (!z || typeof Image === 'undefined') return false;
                const art = artOf(c);
                if (holdId !== art.base) { Object.keys(hold).forEach(key => { delete hold[key]; }); holdId = art.base; }
                [art.base, art.happy, art.closed, art.wings, art.wingMask].forEach(fetchImg);
                if (deps.sound && deps.sound.prepare) zvukyOf(z).forEach(name => deps.sound.prepare(name));
                return true;
            } catch (error) { return false; }
        };
        // Obrys tvora v obrázku (0–1) z průhlednosti, bez krémového okraje samolepky na něm nezáleží
        const bodyOf = (el) => {
            const whole = { l: 0.15, t: 0.1, r: 0.85, b: 0.9 };
            try {
                const N = 64;
                const canvas = document.createElement('canvas');
                canvas.width = N; canvas.height = N;
                const g = canvas.getContext('2d', { willReadFrequently: true });
                g.drawImage(el, 0, 0, N, N);
                const data = g.getImageData(0, 0, N, N).data;
                let l = N, t = N, r = -1, b = -1;
                for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (data[(y * N + x) * 4 + 3] > 90) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
                return r < 0 ? whole : { l: l / N, t: t / N, r: (r + 1) / N, b: (b + 1) / N };
            } catch (error) { return whole; }
        };
        const animate = (el, frames, duration, delay = 0, easing = 'linear') => {
            const anim = el.animate(frames, { duration, delay, easing, fill: 'both' });
            now.anims.push(anim);
            return anim;
        };
        const node = (cls, parent, sizes) => {
            const el = document.createElement('span');
            el.className = `${cls} pointer-events-none absolute`;
            if (sizes) { const [x, y, w, h] = sizes; el.style.setProperty('left', `${x}px`); el.style.setProperty('top', `${y}px`); el.style.setProperty('width', `${w}px`); el.style.setProperty('height', `${h}px`); }
            parent.appendChild(el);
            return el;
        };
        // ----- Částice: každá je malý prvek s jedinou animací, po čase zmizí. s = síla (počet a dosah) -----
        const CASTICE = {
            // Koruna stříkanců kolem místa dopadu, za tělem i před ním
            strik: (g, layers, t, s) => {
                const n = Math.round(9 + 9 * s);
                for (let i = 0; i < n; i++) {
                    const a = (i + 0.5) / n * 2 - 1, k = 0.65 + ((i * 37) % 10) / 14;
                    const d = 4 + ((i * 53) % 7) * 0.9;
                    const el = node('hn-zz-kapka', i % 3 ? layers.front : layers.back, [g.vx + a * g.tw * 0.42 - d / 2, g.vy - d / 2, d, d * 1.25]);
                    const dx = a * g.tw * 0.42 * s * k, up = -g.th * 0.42 * s * k * (1.15 - Math.abs(a) * 0.6);
                    animate(el, [{ transform: 'translate(0, 0) scale(0.6)', opacity: 0, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' }, { offset: 0.08, opacity: 1 }, { offset: 0.42, transform: `translate(${(dx * 0.6).toFixed(1)}px, ${up.toFixed(1)}px) scale(1)`, opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)' }, { offset: 0.94, opacity: 0.9 }, { offset: 1, transform: `translate(${dx.toFixed(1)}px, ${(g.th * 0.05).toFixed(1)}px) scale(0.8)`, opacity: 0 }], 460 + 160 * k, t);
                }
                // Pěna: měkké bílé obláčky kolem těla, které se u hladiny rozlijí do stran
                const m = Math.round(4 + 4 * s);
                for (let i = 0; i < m; i++) {
                    const a = (i + 0.5) / m * 2 - 1, d = g.tw * (0.2 + ((i * 13) % 5) * 0.035) * Math.min(1.15, 0.6 + s * 0.5);
                    const el = node('hn-zz-pena', layers.front, [g.vx + a * g.tw * 0.44 - d / 2, g.vy + g.tw * 0.12 * Math.sqrt(1 - a * a) - d * 0.45, d, d * 0.7]);
                    animate(el, [{ transform: 'scale(0.4)', opacity: 0, easing: 'ease-out' }, { offset: 0.18, transform: `translateY(${(-g.th * 0.06 * s * (1 - Math.abs(a) * 0.5)).toFixed(1)}px) scale(1)`, opacity: 0.95, easing: 'ease-out' }, { offset: 1, transform: `translate(${(a * g.tw * 0.2).toFixed(1)}px, 2px) scale(1.5, 0.7)`, opacity: 0 }], 620, t + (i % 3) * 25);
                }
            },
            // Kruhy na hladině: zadní půlka za tělem, přední před ním
            kruhy: (g, layers, t, s) => {
                for (let i = 0; i < 2; i++) for (const [layer, half] of [[layers.back, 'hn-zz-kruh-zad'], [layers.front, 'hn-zz-kruh-pred']]) {
                    const w = g.tw * 1.1, h = w * 0.26;
                    const el = node(`hn-zz-kruh ${half}`, layer, [g.vx - w / 2, g.vy - h / 2, w, h]);
                    animate(el, [{ transform: 'scale(0.75)', opacity: 0 }, { offset: 0.15, opacity: 0.9 * Math.min(1, s) }, { transform: `scale(${(1.35 + 0.55 * s).toFixed(2)})`, opacity: 0 }], 1150, t + i * 190, 'cubic-bezier(0.2, 0.6, 0.5, 1)');
                }
            },
            // Kapky z oklepaného těla do všech stran
            kapky: (g, layers, t, s) => {
                const n = Math.round(16 * s);
                const y0 = g.vy - g.th * (0.5 - g.ponor / 2);
                for (let i = 0; i < n; i++) {
                    const a = Math.PI * (1.08 + (i + ((i * 7) % 5) / 6) / n * 0.84), k = 0.55 + ((i * 7 + 3) % 11) / 13;
                    const d = 3 + ((i * 3) % 7) * 0.7;
                    const x = Math.cos(a), y = Math.sin(a);
                    const el = node('hn-zz-kapka', layers.front, [g.vx + x * g.tw * 0.42 - d / 2, y0 + y * g.th * 0.24 - d / 2, d, d]);
                    const dx = x * g.tw * 0.5 * k, dy = y * g.th * 0.2 * k;
                    animate(el, [{ transform: 'translate(0, 0) scale(0.7)', opacity: 0, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' }, { offset: 0.1, opacity: 1 }, { offset: 0.45, transform: `translate(${(dx * 0.75).toFixed(1)}px, ${dy.toFixed(1)}px) scale(1)`, opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' }, { offset: 1, transform: `translate(${dx.toFixed(1)}px, ${(g.th * 0.42).toFixed(1)}px) scale(0.8)`, opacity: 0 }], 520 + 120 * k, t);
                }
            },
            // Bubliny: nad vodou praskají na hladině, pod vodou stoupají vzhůru
            bubliny: (g, layers, t, s) => {
                const n = Math.round(9 * s);
                for (let i = 0; i < n; i++) {
                    const d = 5 + ((i * 41) % 7) * 1.5, a = ((i * 47) % 100) / 100 - 0.5;
                    const x = g.vx + a * g.tw * (g.ponor ? 0.6 : 0.8), rise = g.ponor ? g.th * 0.1 : g.th * (1 + ((i * 17) % 10) / 12);
                    const el = node('hn-zz-bublina', layers.front, [x - d / 2, g.vy + (g.ponor ? g.th * 0.08 : -g.th * 0.45) - d / 2, d, d]);
                    animate(el, [{ transform: 'translateY(0) scale(0.3)', opacity: 0 }, { offset: 0.25, transform: `translate(${(a * 6).toFixed(1)}px, ${(-rise * 0.25).toFixed(1)}px) scale(1)`, opacity: 0.95 }, { offset: 0.85, opacity: 0.9 }, { transform: `translate(${(a * -14).toFixed(1)}px, ${(-rise).toFixed(1)}px) scale(${g.ponor ? 1.35 : 1})`, opacity: 0 }], g.ponor ? 420 : 1150, t + i * (g.ponor ? 45 : 60), 'ease-out');
                }
            },
            // Zvířený písek u oblázků (podvodní zahrada)
            pisek: (g, layers, t, s) => {
                const n = Math.round(7 * s);
                for (let i = 0; i < n; i++) {
                    const a = (i + 0.5) / n * 2 - 1, d = g.tw * (0.14 + ((i * 23) % 5) * 0.03);
                    const el = node('hn-zz-pisek', layers.front, [g.vx + g.tw * (0.38 + a * 0.16) - d / 2, g.vy - d * 0.7, d, d * 0.7]);
                    animate(el, [{ transform: 'scale(0.3)', opacity: 0 }, { offset: 0.25, transform: `translate(${(a * 8).toFixed(1)}px, -4px) scale(0.9)`, opacity: 0.85 }, { transform: `translate(${(a * 30).toFixed(1)}px, ${(-14 - 6 * (i % 3)).toFixed(1)}px) scale(1.7)`, opacity: 0 }], 800, t + (i % 3) * 40, 'ease-out');
                }
            }
        };
        const drop = () => {
            const cur = now;
            now = null;
            if (!cur) return;
            cur.timers.forEach(clearTimeout);
            for (const [type, fn] of cur.listeners) document.removeEventListener(type, fn, true);
            cur.anims.forEach(a => { try { a.cancel(); } catch (error) { /* už skončila */ } });
            cur.box.remove();
        };
        // Přeskočení: krátce se rozplyne (scéna pod ní je hotová)
        const skip = () => {
            const cur = now;
            if (!cur || cur.leaving) return;
            cur.leaving = true;
            cur.timers.forEach(clearTimeout);
            cur.box.classList.add('pointer-events-none');
            try {
                const from = getComputedStyle(cur.box).opacity;
                cur.fade.cancel();
                cur.anims.push(cur.box.animate([{ opacity: from }, { opacity: 0 }], { duration: 140, fill: 'both' }));
            } catch (error) { drop(); return; }
            cur.timers = [setTimeout(() => { if (now === cur) drop(); }, 150)];
        };
        // Celá animace jen poprvé za den (v tomhle telefonu), další týž den krátká
        const podobaOf = (day) => {
            if (ctx.calm()) return 'klid';
            if (deps.readJson(KEY, '') === day) return 'kratka';
            deps.writeJson(KEY, day);
            return 'cela';
        };
        const build = (c, z, stage, place) => {
            const typ = TYPY[z.typ];
            const art = artOf(c);
            const real = stage.querySelector('[data-nest-creature="owl"] .hn-live');
            const bodyImg = real && real.querySelector('img');
            if (!real || !bodyImg) return false;
            const rect = stage.getBoundingClientRect(), at = real.getBoundingClientRect();
            if (rect.width < 80 || rect.height < 80 || !at.width) return false;
            const tod = stage.dataset.light;
            const g = layout({
                w: rect.width, h: rect.height, misto: z.misto, ponor: z.ponor, phase: art.phase, voda: typ.voda, body: bodyOf(bodyImg),
                doma: { x: at.left - rect.left, y: at.top - rect.top, size: at.width }
            });
            const wings = Boolean(art.wings && hold[art.wings] && hold[art.wings].hnReady && hold[art.wingMask] && hold[art.wingMask].hnReady);
            const podoba = podobaOf(ctx.today());
            const plan = planOf(z, podoba, { peri: Nest.isFeathered(c.sp), kridla: wings });
            const bg = Nest.sceneArt(place, tod);
            const box = document.createElement('div');
            box.className = 'hn-zz absolute inset-0 overflow-hidden';
            box.dataset.nestZazitek = z.typ;
            box.dataset.podoba = podoba;
            box.setAttribute('aria-hidden', 'true');
            const FULL = 'absolute inset-0 h-full w-full object-contain';
            const body = `${img(art.base, FULL)}<span class="absolute inset-0" data-zz="zavrene">${img(art.closed, FULL)}</span><span class="absolute inset-0" data-zz="stastne">${img(art.happy, FULL)}</span>`;
            const extra = ctx.sparkle ? ctx.sparkle(art.look, art.phase) : '';
            box.innerHTML = `<div class="hn-zz-kamera absolute" data-zz="kamera">
                    ${img(bg, 'absolute inset-0 h-full w-full max-w-none')}
                    <span class="hn-zz-vrstva" data-zz="vzadu"></span>
                    <span class="hn-zz-tvor absolute" data-zz="tvor">
                        <span class="absolute inset-0" data-zz="slozena">${cut(sceneMask(art.base), body + extra)}</span>
                        ${wings ? `<span class="absolute inset-0" data-zz="kridla">${cut(art.wingMask, `${body}${img(art.wings, FULL)}`)}</span>` : ''}
                    </span>
                    ${typ.voda ? `<span class="hn-zz-voda absolute overflow-hidden" data-zz="voda">${img(bg, 'absolute max-w-none')}</span>` : ''}
                    <span class="hn-zz-vrstva" data-zz="vpredu"></span>
                </div>
                ${podoba === 'cela' ? '<span class="hn-zz-preskoc pointer-events-none absolute" data-zz="preskoc">Klepnutím přeskočíš</span>' : ''}`;
            const q = (name) => box.querySelector(`[data-zz="${name}"]`);
            const size = (el, x, y, w, h) => { el.style.setProperty('left', `${x.toFixed(2)}px`); el.style.setProperty('top', `${y.toFixed(2)}px`); el.style.setProperty('width', `${w.toFixed(2)}px`); el.style.setProperty('height', `${h.toFixed(2)}px`); };
            const cam = q('kamera'), tvor = q('tvor'), water = q('voda');
            size(cam, g.left, g.top, g.Wz, g.Hz);
            size(tvor, g.box.left, g.box.top, g.box.size, g.box.size);
            tvor.style.setProperty('transform-origin', `${(g.origin[0] * 100).toFixed(2)}% ${(g.origin[1] * 100).toFixed(2)}%`);
            const layers = { back: q('vzadu'), front: q('vpredu') };
            if (water) {
                // Voda před tvorem: týž kus pozadí od hladiny dolů, s obloukem prohnutým kolem těla
                const pad = 4;
                const wx = -g.left - pad, wh = Math.max(20, g.h - (g.vy + g.top) + pad);
                size(water, wx, g.vy, g.w + 2 * pad, wh);
                size(water.querySelector('img'), -wx, -g.vy, g.Wz, g.Hz);
                water.style.setProperty('--zz-x', `${(g.vx - wx).toFixed(1)}px`);
                water.style.setProperty('--zz-rx', `${(g.tw * 0.8).toFixed(1)}px`);
                water.style.setProperty('--zz-ry', `${(g.th * z.ponor * 0.42).toFixed(1)}px`);
            }
            tint(box);
            now = { box, anims: [], timers: [], listeners: [], id: c, place, w: rect.width, h: rect.height, born: Date.now() };
            const ms = plan.ms;
            const inMs = podoba === 'cela' ? 240 : podoba === 'klid' ? 420 : 170, outMs = podoba === 'klid' ? 420 : 300;
            now.fade = box.animate([{ offset: 0, opacity: 0 }, { offset: inMs / ms, opacity: 1 }, { offset: 1 - outMs / ms, opacity: 1 }, { offset: 1, opacity: 0 }], { duration: ms, fill: 'both' });
            now.anims.push(now.fade);
            if (plan.kamera) animate(cam, kameraFrames(g, plan), ms);
            animate(tvor, tvorFrames(g, plan), ms);
            if (water && plan.hladina) animate(water, spanFrames([[plan.hladina, ms]], ms), ms);
            for (const name of ['zavrene', 'stastne']) box.querySelectorAll(`[data-zz="${name}"]`).forEach(el => animate(el, spanFrames(plan.oci.filter(o => o[2] === name), ms, 60), ms));
            if (wings) {
                animate(q('kridla'), spanFrames(plan.kridla, ms), ms);
                animate(q('slozena'), spanFrames(plan.kridla, ms).map(f => ({ ...f, opacity: 1 - f.opacity })), ms);
            }
            if (typ.voda) {
                // Stálá čára hladiny kolem těla a stín pod ním, od chvíle, kdy je tvor ve vodě
                const od = podoba === 'klid' ? 0 : podoba === 'cela' ? 930 : 340;
                const w = g.tw * 1.12, h = w * 0.24;
                for (const [layer, cls] of [[layers.back, 'hn-zz-stin'], [layers.front, 'hn-zz-lem']]) {
                    const el = node(cls, layer, [g.vx - w / 2, g.vy - h / 2, w, h]);
                    animate(el, od ? spanFrames(plan.pryc ? [[od, plan.pryc[0]], [plan.pryc[1], ms]] : [[od, ms]], ms, 160) : [{ opacity: 1 }, { opacity: 1 }], ms);
                    if (podoba !== 'klid') animate(el, [{ transform: 'scale(0.98)' }, { transform: 'scale(1.05, 1.1)' }, { transform: 'scale(0.98)' }], ms).effect.updateTiming({ duration: 900, iterations: Math.ceil(ms / 900) });
                }
            }
            for (const [t, kind, sila] of plan.castice) CASTICE[kind](g, layers, t, sila);
            const hint = q('preskoc');
            if (hint) animate(hint, spanFrames([[700, ms - 500]], ms, 250), ms);
            stage.appendChild(box);
            const cur = now;
            for (const [t, name] of plan.zvuky) cur.timers.push(setTimeout(() => { try { ctx.sound(name, null); } catch (error) { /* bez zvuku */ } }, t));
            cur.timers.push(setTimeout(() => { if (now === cur) drop(); }, ms + 20));
            // Klepnutí kamkoli animaci ukončí. Ve scéně jen přeskočí (tlačítka pod ní jsou schovaná), tlačítko mimo scénu udělá i svoje.
            // Klepnutí mimo hned po začátku patří ještě ke kartě zážitku (puštění přetažené karty)
            const onClick = (event) => {
                if (now !== cur) return;
                const inside = cur.box.contains(event.target);
                if (inside) { event.stopPropagation(); event.preventDefault(); }
                if (Date.now() - cur.born > 300 || (inside && event.isTrusted === false)) skip();
            };
            const onKey = () => { if (now === cur && Date.now() - cur.born > 300) skip(); };
            cur.listeners = [['click', onClick], ['keydown', onKey]];
            for (const [type, fn] of cur.listeners) document.addEventListener(type, fn, true);
            return true;
        };
        // Spustí animaci zážitku pro tvora na obrazovce. false = zážitek animaci nemá nebo se nepovedla
        const play = (c, place) => {
            drop();
            try {
                const z = find(c);
                const stage = z && stageOf();
                if (!stage || typeof stage.animate !== 'function') return false;
                prepare(c);
                if (build(c, z, stage, place)) { now.id = c.id || ''; return true; }
            } catch (error) { drop(); }
            return false;
        };
        // Obrazovka se překreslila: na stejném místě a ve stejné velikosti animace pokračuje, jinak skončí
        const keep = (place) => {
            if (!now) return;
            const stage = stageOf();
            const rect = stage && place === now.place ? stage.getBoundingClientRect() : null;
            if (rect && Math.abs(rect.width - now.w) < 2 && Math.abs(rect.height - now.h) < 2) { if (now.box.parentNode !== stage) stage.appendChild(now.box); } else drop();
        };
        return { keep, play, prepare, running: () => Boolean(now && !now.leaving), skip, stop: drop };
    };
    return { FAZE, KEY, KLID, KOUSKY, MISTA, PONOR, TYPY, ZAZITKY, create, kameraFrames, layout, planOf, spanFrames, tvorFrames, zazitekOf };
});
