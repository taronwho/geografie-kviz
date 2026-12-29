// Hnízdo: krátká animace zážitku ze záložky Užít si (docs/sovicka/172-animace-zazitku.md), část ovladače nest-ui.js. Přes scénu se
// prolne její kopie: totéž pozadí místa, kamera přijede k vodě a tvor ze svého místa skočí dovnitř. Skládá se z hotových obrázků
// (pozadí místa, tělo, oči, křídla) a z CSS (src/input.css .hn-zaz a .hn-zz-*), pohyb je Web Animations jen s transform a opacity.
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
    // Lehčí podoba pro slabý telefon: méně kapek a rovná hladina bez masky, pohyb i délka stejné. Zapne se sama, když má telefon málo paměti
    // nebo jader, nebo když se minulá animace trhala (POMALE ms na snímek), a zase se vypne, když jde plynule (RYCHLE)
    const KEY_LEHKA = 'mudrlant.zazitekLite', POMALE = 34, RYCHLE = 20;
    const slabyTelefon = (nav) => Boolean(nav && ((nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2)));
    const lehkaOf = (plan) => ({ ...plan, castice: plan.castice.filter(([, kind]) => kind !== 'kapky').map(([t, kind, sila]) => [t, kind, sila * 0.4]) });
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
    // Jak se tvor dostane k vodě a zpět: ptáci a vážka letí (číslo = délka jednoho máchnutí v ms), mládě bez křídel skočí, ostatní dojdou
    // nebo sklouznou nízko při zemi. HLEDI = kam tvor na obrázku kouká (1 doprava, -1 doleva), ať se cestou otočí po směru pohybu
    const LETCI = { alkoun: 75, kachna: 90, labut: 120, plamenak: 120, vazka: 45 };
    const HLEDI = { alkoun: 1, kachna: 1, labut: 1, plamenak: 1, vazka: 1, mlok: 1, zelvicka: 1, kareta: 1, konik: 1, ptakopysk: -1 };
    // Velikost těla v záběru podle fáze (holátko je menší než dospělý)
    const FAZE = [0.72, 0.72, 0.8, 0.88, 0.94, 1];

    // ----- Předpisy typů. Časy jsou v ms od začátku. tvor: [čas, poloha, zrychlení k dalšímu], poloha je proti klidu ve vodě v násobcích
    // těla (x doprava, y dolů), r = natočení ve stupních, sx a sy = stlačení, doma = místo, odkud tvor vyjde, nad = nejmíň tolik nad hladinou.
    // oci: [od, do, 'stastne' nebo 'zavrene'], kridla: [od, do], pryc = kdy je celý pod vodou (čára hladiny kolem něj zmizí),
    // castice: [čas, druh, síla], zvuky: [čas, jméno], navrat: kdy kamera odjíždí zpět. Zvuky jsou vybrané nahrávky z oddílu 96, bez nich je ticho. -----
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
    // Kousky mají časy od 1700 do 3000, v celé animaci běží od 1300 do 2500
    const kdy = (t) => Math.round(1300 + (t - 1700) * 0.92);
    const kousekOf = (name) => {
        const k = KOUSKY[name] || KOUSKY.plavani;
        return { tvor: k.tvor.map(([t, ...a]) => [kdy(t), ...a]), oci: k.oci.map(([a, b, o]) => [kdy(a), kdy(b), o]), castice: k.castice.map(([t, ...a]) => [kdy(t), ...a]), zvuky: k.zvuky.map(([t, n]) => [kdy(t), n]), pryc: k.pryc && k.pryc.map(kdy) };
    };
    // Mávání: v každém páru taktů jsou křídla o něco déle nahoře než u těla
    const mavani = (od, konec, takt) => { const out = []; for (let t = od; t < konec; t += 2 * takt) out.push([t, Math.min(t + 1.25 * takt, konec)]); return out; };
    const cestaOf = (x) => (!x.leti ? 'skluz' : x.kridla ? 'let' : 'skok');
    // Oklepání: rychlé kývání ze strany na stranu
    const oklep = (od, krok, n, r) => Array.from({ length: n }, (_, i) => [od + i * krok, { x: (i % 2 ? 0.02 : -0.02), y: -0.03, r: i % 2 ? r : -r, sx: 1.03, sy: 0.98 }, 'ease-in-out']);
    const TYPY = {
        koupel: {
            ms: 4000, kratce: 1500, voda: true,
            // x = { kousek, peri: má peří, kridla: jsou načtená křídla, leti: takt mávání, zpet: vrací se stejnou cestou, hledi }.
            // cesty: přesun [od, do] mezi pelíškem a vodou, voda: kdy kryje spodek těla (null = podle místa, viz vodaOf), vnitr: kdy je ve vodě
            cela: (x) => {
                const k = kousekOf(x.kousek), druh = cestaOf(x), pesky = druh === 'skluz', zpet = x.zpet !== false;
                const T = x.leti || 0, mava = druh === 'let', brod = x.kousek === 'brod';
                const tam = { od: 200, do: pesky ? 880 : 780, druh, takt: T, tam: true };
                const domu = { od: pesky ? 3140 : 3300, do: 3800, druh, takt: T, tam: false };
                return {
                    kamera: [180, 950], navrat: zpet ? [3140, 3780] : null, cesty: zpet ? [tam, domu] : [tam],
                    voda: pesky ? null : [780, zpet ? 3300 : 4000], vnitr: [900, zpet ? 3140 : 4000], pryc: k.pryc,
                    tvor: [[0, 'doma', 'ease-in-out'], [100, 'doma', 'ease-in-out', { sx: 1.04, sy: 0.94 }], [200, 'doma', 'linear', { sx: 1.02, sy: 0.97 }],
                        ...(pesky ? [[880, { y: 0.14 }, 'ease-out']] : [[780, { nad: 0.1 }, 'ease-in'], [930, { y: brod ? 0.06 : mava ? 0.2 : 0.3, sx: 1.04, sy: 0.96 }, 'ease-out']]),
                        [1090, { y: brod ? -0.03 : -0.07 }, 'ease-in-out'], [1260, { y: 0.02 }, 'ease-in-out'], ...k.tvor, ...oklep(2550, 65, 8, x.kridla ? 3.5 : 6), [3060, { y: 0 }, 'ease-in-out'],
                        ...(!zpet ? [[3500, { y: 0.03 }, 'ease-in-out'], [4000, { y: 0 }]] : [[3140, { y: pesky ? 0 : 0.07, sx: 1.03, sy: 0.95 }, 'ease-out'], ...(pesky ? [] : [[3300, { nad: 0.06 }, 'linear']]), [3800, 'doma', 'ease-out'], [3880, 'doma', 'ease-in-out', { sx: 1.03, sy: 0.95 }], [4000, 'doma']])],
                    oci: [[1050, k.oci.length ? k.oci[0][0] : 1300, 'stastne'], ...k.oci, [k.oci.length ? k.oci[0][1] : 1300, 4000, 'stastne']],
                    kridla: mava ? [...mavani(200, 780 - T / 2, T), [780, 930], [2550, 2680], [2745, 2875], [2935, 3050], ...mavani(3140, 3790, T)] : x.kridla ? [[2550, 2680], [2745, 2875], [2935, 3050]] : [],
                    castice: [[850, 'strik', pesky ? 0.6 : brod ? 0.5 : mava ? 0.9 : 1.2], [870, 'kruhy', 1.1], [1150, 'kruhy', 0.8], ...k.castice, [2560, 'kapky', 1], [2590, 'kruhy', 0.8], [2780, 'kapky', 1], ...(zpet ? [[3200, 'kruhy', 0.8], [3210, pesky ? 'kapky' : 'strik', 0.5]] : [])],
                    // Nahrávka křídel začíná náběhem 0,3 s a koupel má nejsilnější cákanec po 0,65 s, proto běží napřed
                    zvuky: [...(mava && x.peri ? [[0, 'hnizdo-kridla']] : []), [860, 'pohyb-splouch'], ...(x.peri ? [[950, 'hnizdo-koupel']] : k.zvuky), ...(mava && x.peri ? [[2850, 'hnizdo-kridla']] : [[2540, 'pohyb-splouch']])]
                };
            },
            kratka: (x) => {
                const druh = cestaOf(x), mava = druh === 'let', brod = x.kousek === 'brod', h = x.hledi || 1;
                const start = druh === 'skluz' ? [[0, { x: -0.5 * h, y: -0.1, r: -4 * h }, 'ease-in-out'], [390, { y: 0.13 }, 'ease-out']]
                    : [[0, { nad: 0.28, x: mava ? -0.5 * h : 0, r: 6 * h }, mava ? 'linear' : 'ease-in'], [mava ? 310 : 250, { nad: 0.05, x: mava ? -0.06 * h : 0, r: 0 }, 'ease-in'], [420, { y: brod ? 0.06 : 0.22, sx: 1.04, sy: 0.96 }, 'ease-out']];
                return {
                    kamera: null, voda: [0, 1500], vnitr: [360, 1500],
                    tvor: [...start, [580, { y: brod ? -0.03 : -0.07 }, 'ease-in-out'], [700, { y: 0 }, 'ease-in-out'], ...oklep(740, 65, 5, x.kridla ? 3.5 : 6), [1080, { y: 0 }, 'ease-in-out'], [1500, { y: 0.02 }]],
                    oci: [[450, 1500, 'stastne']], kridla: [...(mava ? [...mavani(0, 310 - x.leti / 2, x.leti), [310, 420]] : []), ...(x.kridla ? [[740, 860], [930, 1040]] : [])],
                    castice: [[340, 'strik', druh === 'skluz' ? 0.6 : brod ? 0.5 : 0.9], [360, 'kruhy', 1.1], [600, 'kruhy', 0.8], [750, 'kapky', 1]],
                    zvuky: [...(mava && x.peri ? [[0, 'hnizdo-kridla']] : []), [340, 'pohyb-splouch']]
                };
            }
        },
        // Tvor z podvodní zahrady: voda je všude, proto bez hladiny. Vyplave, zakrouží, prohrabe oblázky a vrátí se
        podvodou: {
            ms: 3700, kratce: 1500, voda: false,
            cela: () => ({
                kamera: [200, 1000], navrat: [2700, 3380], voda: null,
                tvor: [[0, 'doma', 'ease-in-out'], [260, 'doma', 'ease-in-out', { sx: 1.04, sy: 0.95 }], [850, { x: -0.22, y: -0.75, r: -16 }, 'ease-in-out'], [1350, { x: 0.24, y: -0.85, r: 5 }, 'ease-in-out'], [1750, { x: 0.12, y: -0.2, r: 34 }, 'ease-in-out'], [1900, { x: 0.15, y: -0.12, r: 40 }, 'ease-in-out'], [2050, { x: 0.12, y: -0.18, r: 32 }, 'ease-in-out'], [2200, { x: 0.15, y: -0.12, r: 40 }, 'ease-in-out'], [2350, { x: 0.12, y: -0.18, r: 32 }, 'ease-in-out'], [2700, { x: 0, y: -0.35, r: -8 }, 'ease-in-out'], [3400, 'doma', 'ease-in-out'], [3700, 'doma']],
                oci: [[600, 1700, 'stastne'], [1750, 2400, 'zavrene'], [2450, 3700, 'stastne']], kridla: [],
                castice: [[450, 'bubliny', 1], [1000, 'bubliny', 0.8], [1860, 'pisek', 1], [2160, 'pisek', 1], [2300, 'bubliny', 1], [2900, 'bubliny', 1]],
                zvuky: [[450, 'pohyb-bublinky'], [2250, 'pohyb-bublinky']]
            }),
            kratka: () => ({
                kamera: null, voda: null,
                tvor: [[0, { x: -0.2, y: -0.6, r: -8 }, 'ease-in-out'], [500, { x: 0.14, y: -0.16, r: 34 }, 'ease-in-out'], [650, { x: 0.16, y: -0.1, r: 40 }, 'ease-in-out'], [800, { x: 0.12, y: -0.17, r: 32 }, 'ease-in-out'], [1200, { y: -0.2, r: -4 }, 'ease-in-out'], [1500, { y: -0.16 }]],
                oci: [[850, 1500, 'stastne']], kridla: [], castice: [[100, 'bubliny', 0.8], [580, 'pisek', 1], [850, 'bubliny', 1]], zvuky: [[150, 'pohyb-bublinky']]
            })
        }
    };
    // Klidná podoba (omezit pohyb): tvor sedí ve vodě a usmívá se, scéna se jen prolne
    const KLID = 1900;
    const klid = (typ) => ({ kamera: null, voda: [0, KLID], vnitr: [0, KLID], tvor: [[0, { y: typ.voda ? 0 : -0.16 }], [KLID, { y: typ.voda ? 0 : -0.16 }]], oci: [[0, KLID, 'stastne']], kridla: [], castice: [], zvuky: [[150, 'pohyb-splouch']] });

    // Animace zážitku tvora: { typ, misto, kousek, ponor }, nebo null
    const zazitekOf = (art, sp) => {
        const z = Object.prototype.hasOwnProperty.call(ZAZITKY, String(art)) ? ZAZITKY[art] : null;
        if (!z) return null;
        const { druhy = {}, ...zaklad } = z;
        return { kousek: 'plavani', ponor: PONOR, leti: LETCI[sp] || 0, hledi: HLEDI[sp] || 0, ...zaklad, ...(druhy[sp] || {}) };
    };
    // Celý předpis (podoba: 'cela', 'kratka', 'klid'). Mládě alkouna bez křídel z moře na útes nevyskočí, to se scéna jen prolne
    const planOf = (z, podoba, x = {}) => {
        const typ = TYPY[z.typ];
        const ms = podoba === 'klid' ? KLID : podoba === 'kratka' ? typ.kratce : typ.ms;
        return { ms, ...(podoba === 'klid' ? klid(typ) : typ[podoba === 'kratka' ? 'kratka' : 'cela']({ zpet: Boolean(!z.leti || x.kridla || z.misto !== 'utes'), leti: z.leti, hledi: z.hledi, ...x, kousek: z.kousek })) };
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
    // Kamera v podílu cesty f (0 = celá scéna, 1 = u vody) a jaký podíl má v čase t
    const kameraAt = (g, f) => ({ x: g.wide.x * (1 - f), y: g.wide.y * (1 - f), s: g.wide.s + (1 - g.wide.s) * f });
    const hladce = (t, a, b) => { const u = mezi((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
    const podilAt = (plan, t) => (!plan.kamera ? 1 : plan.navrat && t > plan.navrat[0] ? 1 - hladce(t, ...plan.navrat) : hladce(t, ...plan.kamera));
    const kameraFrames = (g, plan) => {
        const useky = [plan.kamera, plan.navrat].filter(Boolean), times = [0];
        for (const [a, b] of useky) for (let i = 0; i <= 12; i++) times.push(a + (b - a) * i / 12);
        return [...times, plan.ms].map(t => { const k = kameraAt(g, podilAt(plan, t)); return { offset: t / plan.ms, transform: `translate(${k.x.toFixed(2)}px, ${k.y.toFixed(2)}px) scale(${k.s.toFixed(5)})` }; });
    };
    // Kdy voda kryje spodek těla. Chodec, který bydlí nad hladinou, do ní sestupuje shora, takže voda může být vidět pořád. Kdo bydlí níž
    // než voda (pláž), tomu se kolem těla prolne, až když do ní vejde
    const vodaOf = (g, plan) => {
        if (plan.voda) return { useky: [plan.voda], fade: 0 };
        const nohy = g.ponor * g.th + g.start.y + (g.start.s - 1) * g.th / 2;
        return nohy <= 2 ? { useky: [[0, plan.ms]], fade: 0 } : { useky: [[plan.vnitr[0] - 160, plan.vnitr[1]]], fade: 160 };
    };
    // Přesun mezi pelíškem a vodou, a = odkud, b = kam (px): let s náklonem a pohupováním podle máchnutí, skok obloukem, chůze s kolébáním.
    // Tvor přitom zůstane celý v záběru kamery
    const CESTY = {
        let: { oblouk: 0.24, r: 10, houpe: (t, c) => 0.03 * Math.cos(Math.PI * t / c.takt) },
        skok: { oblouk: 0.4, r: 9 },
        skluz: { oblouk: 0, kolebe: 4, kroky: 2.5 }
    };
    const cestaFrames = (g, plan, c, a, b) => {
        const jak = CESTY[c.druh], n = Math.max(6, Math.round((c.do - c.od) / 40)), smer = Math.sign(b.x - a.x);
        return Array.from({ length: n - 1 }, (_, i) => {
            const u = (i + 1) / n, t = c.od + (c.do - c.od) * u, e = 0.5 - Math.cos(Math.PI * u) / 2, mix = (p, q) => p + (q - p) * e;
            const krok = jak.kroky ? Math.sin(2 * Math.PI * u * jak.kroky) : 0;
            const s = mix(a.s, b.s), k = kameraAt(g, podilAt(plan, t));
            let x = mix(a.x, b.x), y = mix(a.y, b.y) - g.th * s * (jak.oblouk * Math.sin(Math.PI * u) + 0.03 * Math.abs(krok) - (jak.houpe ? jak.houpe(t - c.od, c) : 0));
            const rest = g.vy + (g.ponor - 0.5) * g.th; // střed těla v klidu
            y = Math.max(y, (6 - g.top - k.y) / k.s + g.th * s * 0.55 - rest);
            const kraj = g.tw * s * 0.6 + 4, od = (-g.left - k.x) / k.s + kraj - g.vx, az = (g.w - g.left - k.x) / k.s - kraj - g.vx;
            if (od < az) x = mezi(x, od, az);
            return [t, { x, y, s, r: mix(a.r, b.r) + (jak.r || 0) * smer * Math.sin(Math.PI * u) + (jak.kolebe || 0) * krok, sx: 1, sy: 1 }];
        });
    };
    // Kam tvor kouká v čase t (1 = jako na obrázku, -1 = otočený): cestou tam i zpět po směru pohybu, doma zase jako předtím
    const smerAt = (g, plan, hledi, t) => {
        if (!plan.cesty || !hledi || Math.abs(g.start.x) < g.tw * 0.2) return 1;
        const tam = -Math.sign(g.start.x) * hledi, [a, b] = plan.cesty;
        if (t < a.od || (b && t > b.do)) return 1;
        return b && t >= 3140 ? -tam : tam;
    };
    // Klíčové snímky tvora: předpis typu, mezi pelíškem a vodou doplněný o přesun
    const tvorFrames = (g, plan, hledi = 0) => {
        const out = [];
        let drive = 1;
        plan.tvor.forEach(([t, pose, easing = 'linear', extra], i) => {
            const p = poseOf(g, pose, extra), f = smerAt(g, plan, hledi, t);
            const push = (at, q, fl, ease) => out.push({ offset: at / plan.ms, transform: css({ ...q, sx: q.sx * fl }), easing: ease });
            // Otočka je střih na místě: táž poloha dvakrát ve stejném čase, jen zrcadlově
            const q = { ...p, x: pose === 'doma' ? p.x : p.x * f, r: p.r * f };
            if (f !== drive) push(t, q, drive, 'linear');
            drive = f;
            push(t, q, f, easing);
            const c = plan.cesty && plan.cesty.find(item => item.od === t);
            if (c) { const [, pose2, , extra2] = plan.tvor[i + 1]; cestaFrames(g, plan, c, p, poseOf(g, pose2, extra2)).forEach(([at, q]) => push(at, q, f, 'linear')); }
        });
        return out;
    };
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
        const zvukyOf = (z) => [...new Set(['cela', 'kratka'].flatMap(podoba => [true, false].flatMap(peri => planOf(z, podoba, { peri, kridla: peri }).zvuky.map(([, name]) => name))))];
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
        // Částice: po doběhnutí se odstraní
        const castice = (el, frames, duration, delay, easing) => { const anim = animate(el, frames, duration, delay, easing); anim.onfinish = () => el.remove(); };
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
                    castice(el, [{ transform: 'translate(0, 0) scale(0.6)', opacity: 0, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' }, { offset: 0.08, opacity: 1 }, { offset: 0.42, transform: `translate(${(dx * 0.6).toFixed(1)}px, ${up.toFixed(1)}px) scale(1)`, opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)' }, { offset: 0.94, opacity: 0.9 }, { offset: 1, transform: `translate(${dx.toFixed(1)}px, ${(g.th * 0.05).toFixed(1)}px) scale(0.8)`, opacity: 0 }], 460 + 160 * k, t);
                }
                // Pěna: měkké bílé obláčky kolem těla, které se u hladiny rozlijí do stran
                const m = Math.round(4 + 4 * s);
                for (let i = 0; i < m; i++) {
                    const a = (i + 0.5) / m * 2 - 1, d = g.tw * (0.2 + ((i * 13) % 5) * 0.035) * Math.min(1.15, 0.6 + s * 0.5);
                    const el = node('hn-zz-pena', layers.front, [g.vx + a * g.tw * 0.44 - d / 2, g.vy + g.tw * 0.12 * Math.sqrt(1 - a * a) - d * 0.45, d, d * 0.7]);
                    castice(el, [{ transform: 'scale(0.4)', opacity: 0, easing: 'ease-out' }, { offset: 0.18, transform: `translateY(${(-g.th * 0.06 * s * (1 - Math.abs(a) * 0.5)).toFixed(1)}px) scale(1)`, opacity: 0.95, easing: 'ease-out' }, { offset: 1, transform: `translate(${(a * g.tw * 0.2).toFixed(1)}px, 2px) scale(1.5, 0.7)`, opacity: 0 }], 620, t + (i % 3) * 25);
                }
            },
            // Kruhy na hladině: zadní půlka za tělem, přední před ním
            kruhy: (g, layers, t, s) => {
                for (let i = 0; i < 2; i++) for (const [layer, half] of [[layers.back, 'hn-zz-kruh-zad'], [layers.front, 'hn-zz-kruh-pred']]) {
                    const w = g.tw * 1.1, h = w * 0.26;
                    const el = node(`hn-zz-kruh ${half}`, layer, [g.vx - w / 2, g.vy - h / 2, w, h]);
                    castice(el, [{ transform: 'scale(0.75)', opacity: 0 }, { offset: 0.15, opacity: 0.9 * Math.min(1, s) }, { transform: `scale(${(1.35 + 0.55 * s).toFixed(2)})`, opacity: 0 }], 1150, t + i * 190, 'cubic-bezier(0.2, 0.6, 0.5, 1)');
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
                    castice(el, [{ transform: 'translate(0, 0) scale(0.7)', opacity: 0, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' }, { offset: 0.1, opacity: 1 }, { offset: 0.45, transform: `translate(${(dx * 0.75).toFixed(1)}px, ${dy.toFixed(1)}px) scale(1)`, opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' }, { offset: 1, transform: `translate(${dx.toFixed(1)}px, ${(g.th * 0.42).toFixed(1)}px) scale(0.8)`, opacity: 0 }], 520 + 120 * k, t);
                }
            },
            // Bubliny: nad vodou praskají na hladině, pod vodou stoupají vzhůru
            bubliny: (g, layers, t, s) => {
                const n = Math.round(9 * s);
                for (let i = 0; i < n; i++) {
                    const d = 5 + ((i * 41) % 7) * 1.5, a = ((i * 47) % 100) / 100 - 0.5;
                    const x = g.vx + a * g.tw * (g.ponor ? 0.6 : 0.8), rise = g.ponor ? g.th * 0.1 : g.th * (1 + ((i * 17) % 10) / 12);
                    const el = node('hn-zz-bublina', layers.front, [x - d / 2, g.vy + (g.ponor ? g.th * 0.08 : -g.th * 0.45) - d / 2, d, d]);
                    castice(el, [{ transform: 'translateY(0) scale(0.3)', opacity: 0 }, { offset: 0.25, transform: `translate(${(a * 6).toFixed(1)}px, ${(-rise * 0.25).toFixed(1)}px) scale(1)`, opacity: 0.95 }, { offset: 0.85, opacity: 0.9 }, { transform: `translate(${(a * -14).toFixed(1)}px, ${(-rise).toFixed(1)}px) scale(${g.ponor ? 1.35 : 1})`, opacity: 0 }], g.ponor ? 420 : 1150, t + i * (g.ponor ? 45 : 60), 'ease-out');
                }
            },
            // Zvířený písek u oblázků (podvodní zahrada)
            pisek: (g, layers, t, s) => {
                const n = Math.round(7 * s);
                for (let i = 0; i < n; i++) {
                    const a = (i + 0.5) / n * 2 - 1, d = g.tw * (0.14 + ((i * 23) % 5) * 0.03);
                    const el = node('hn-zz-pisek', layers.front, [g.vx + g.tw * (0.38 + a * 0.16) - d / 2, g.vy - d * 0.7, d, d * 0.7]);
                    castice(el, [{ transform: 'scale(0.3)', opacity: 0 }, { offset: 0.25, transform: `translate(${(a * 8).toFixed(1)}px, -4px) scale(0.9)`, opacity: 0.85 }, { transform: `translate(${(a * 30).toFixed(1)}px, ${(-14 - 6 * (i % 3)).toFixed(1)}px) scale(1.7)`, opacity: 0 }], 800, t + (i % 3) * 40, 'ease-out');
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
        // Krátké měření za letu k vodě (24 snímků): podle něj se příště zvolí plná, nebo lehčí podoba
        const zmer = (cur) => {
            if (typeof root.requestAnimationFrame !== 'function') return;
            let last = 0, sum = 0, n = 0;
            const tick = (at) => {
                if (now !== cur || cur.leaving) return;
                // Přestávka (aplikace na pozadí) se nepočítá
                if (last && at - last < 250) { sum += at - last; n++; }
                last = at;
                if (n < 24) { root.requestAnimationFrame(tick); return; }
                const avg = sum / n, ted = deps.readJson(KEY_LEHKA, 0) === 1;
                if (!ted && avg > POMALE) deps.writeJson(KEY_LEHKA, 1); else if (ted && avg < RYCHLE) deps.writeJson(KEY_LEHKA, 0);
            };
            root.requestAnimationFrame(tick);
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
            const lehka = podoba !== 'klid' && (slabyTelefon(root.navigator) || deps.readJson(KEY_LEHKA, 0) === 1);
            const cely = planOf(z, podoba, { peri: Nest.isFeathered(c.sp), kridla: wings }), plan = lehka ? lehkaOf(cely) : cely;
            const bg = Nest.sceneArt(place, tod);
            const box = document.createElement('div');
            box.className = 'hn-zaz absolute inset-0 overflow-hidden';
            box.dataset.nestZazitek = z.typ;
            box.dataset.podoba = podoba;
            if (lehka) box.dataset.lehka = '1';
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
            const inMs = podoba === 'cela' ? 200 : podoba === 'klid' ? 420 : 170, outMs = podoba === 'klid' ? 420 : plan.navrat ? 200 : 300;
            now.fade = box.animate([{ offset: 0, opacity: 0 }, { offset: inMs / ms, opacity: 1 }, { offset: 1 - outMs / ms, opacity: 1 }, { offset: 1, opacity: 0 }], { duration: ms, fill: 'both' });
            now.anims.push(now.fade);
            if (plan.kamera) animate(cam, kameraFrames(g, plan), ms);
            animate(tvor, tvorFrames(g, plan, z.hledi), ms);
            const kryje = water ? vodaOf(g, plan) : null;
            if (kryje && (kryje.useky[0][0] > 0 || kryje.useky[0][1] < ms)) animate(water, spanFrames(kryje.useky, ms, kryje.fade), ms);
            for (const name of ['zavrene', 'stastne']) box.querySelectorAll(`[data-zz="${name}"]`).forEach(el => animate(el, spanFrames(plan.oci.filter(o => o[2] === name), ms, 60), ms));
            if (wings) {
                animate(q('kridla'), spanFrames(plan.kridla, ms), ms);
                animate(q('slozena'), spanFrames(plan.kridla, ms).map(f => ({ ...f, opacity: 1 - f.opacity })), ms);
            }
            if (typ.voda) {
                // Stálá čára hladiny kolem těla a stín pod ním, od chvíle, kdy je tvor ve vodě
                const [od, az] = plan.vnitr;
                const w = g.tw * 1.12, h = w * 0.24;
                for (const [layer, cls] of [[layers.back, 'hn-zz-stin'], [layers.front, 'hn-zz-lem']]) {
                    const el = node(cls, layer, [g.vx - w / 2, g.vy - h / 2, w, h]);
                    animate(el, od ? spanFrames(plan.pryc ? [[od, plan.pryc[0]], [plan.pryc[1], az]] : [[od, az]], ms, 160) : [{ opacity: 1 }, { opacity: 1 }], ms);
                    if (podoba !== 'klid') animate(el, [{ transform: 'scale(0.98)' }, { transform: 'scale(1.05, 1.1)' }, { transform: 'scale(0.98)' }], ms).effect.updateTiming({ duration: 900, iterations: Math.ceil(ms / 900) });
                }
            }
            const hint = q('preskoc');
            if (hint) animate(hint, spanFrames([[700, ms - 500]], ms, 250), ms);
            stage.appendChild(box);
            const cur = now;
            // Částice vzniknou až těsně před svou chvílí a po skončení zmizí, ať prohlížeč neskládá stovku vrstev po celou dobu
            for (const [t, kind, sila] of plan.castice) cur.timers.push(setTimeout(() => { try { if (now === cur && !cur.leaving) CASTICE[kind](g, layers, t - (Number(cur.fade.currentTime) || 0), sila); } catch (error) { /* bez částic */ } }, Math.max(0, t - 60)));
            for (const [t, name] of plan.zvuky) cur.timers.push(setTimeout(() => { try { ctx.sound(name, null); } catch (error) { /* bez zvuku */ } }, t));
            cur.timers.push(setTimeout(() => { if (now === cur) drop(); }, ms + 20));
            if (podoba === 'cela') cur.timers.push(setTimeout(() => { if (now === cur) zmer(cur); }, 250));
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
    return { FAZE, KEY, KLID, KOUSKY, MISTA, PONOR, TYPY, ZAZITKY, create, kameraFrames, layout, lehkaOf, slabyTelefon, mavani, planOf, spanFrames, tvorFrames, vodaOf, zazitekOf };
});
