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
    // Kolikrát už tenhle telefon ukázal „Klepnutím přeskočíš“: po RADY animacích, nebo jakmile hráč jednou přeskočí, už se neukáže
    const KEY = 'mudrlant.zazitekRady', RADY = 3;
    // Lehčí podoba pro slabý telefon: méně kapek a rovná hladina bez masky, pohyb i délka stejné. Zapne se sama, když má telefon málo paměti
    // nebo jader, nebo když se minulá animace trhala (POMALE ms na snímek), a zase se vypne, když jde plynule (RYCHLE)
    const KEY_LEHKA = 'mudrlant.zazitekLite', POMALE = 34, RYCHLE = 20;
    const slabyTelefon = (nav) => Boolean(nav && ((nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2)));
    const lehkaOf = (plan) => ({ ...plan, castice: plan.castice.filter(([, kind]) => kind !== 'kapky').map(([t, kind, sila, ...kde]) => [t, kind, sila * 0.4, ...kde]) });
    // Kam se tvor v obrázku místa dostane: bod = hladina, větev nebo květ (podíl šířky a výšky obrázku), sirka = kolik ze šířky obrázku je
    // vidět po přiblížení, kde = kam na obrazovce bod přijde (podíl scény), dal = druhý bod (další květ), vel = zmenšení těla.
    // Bez bodu (null) zůstane tvor na svém místě. houpe = kus obrázku, který se kývá ve větru: stred, rx, ry výřezu, osa otáčení, uhel ve stupních
    const MISTA = {
        jezirko: { bod: [0.37, 0.8], sirka: 0.7, kde: [0.5, 0.7] },
        laguna: { bod: [0.24, 0.41], sirka: 0.62, kde: [0.5, 0.68] },
        potok: { bod: [0.42, 0.775], sirka: 0.66, kde: [0.5, 0.68] },
        utes: { bod: [0.862, 0.45], sirka: 0.36, kde: [0.6, 0.68] },
        tun: { bod: [0.53, 0.63], sirka: 0.84, kde: [0.5, 0.86] },
        koruna: { bod: [0.165, 0.337], sirka: 0.5, kde: [0.5, 0.64], houpe: { stred: [0.17, 0.325], rx: 0.37, ry: 0.15, osa: [-0.02, 0.41], uhel: 3.6 } },
        korunaHnizdo: { bod: null, sirka: 0.86, kde: [0.5, 0.74], houpe: { stred: [0.5, 0.56], rx: 0.62, ry: 0.2, osa: [0.5, 0.95], uhel: 2.5 } },
        louka: { bod: [0.226, 0.42], dal: [0.59, 0.42], sirka: 0.8, kde: [0.28, 0.66] },
        loukaZblizka: { bod: [0.226, 0.42], dal: [0.325, 0.365], sirka: 0.5, kde: [0.42, 0.68], vel: 0.62 },
        prales: { bod: null, sirka: 0.8, kde: [0.5, 0.78] },
        zidka: { bod: null, sirka: 0.78, kde: [0.5, 0.76] }
    };
    // Zážitky s animací: typ a jak se tvor koupe (kousek), ponor = jaká část těla je pod hladinou, bezKridel = místo pro mládě, které
    // ještě neletí, zpiva = tvor se u toho ozve svým hlasem
    const ZAZITKY = {
        'zazitek-jezirko': { typ: 'koupel', misto: 'jezirko', druhy: { kachna: { kousek: 'preklop' }, mandarinka: { kousek: 'preklop' }, labut: { kousek: 'preklop' }, vazka: { ponor: 0.24 } } },
        'zazitek-laguna': { typ: 'koupel', misto: 'laguna', druhy: { plamenak: { kousek: 'brod', ponor: 0.24 }, konik: { ponor: 0.34 } } },
        'zazitek-potok': { typ: 'koupel', misto: 'potok', kousek: 'ponor', ponor: 0.46 },
        'zazitek-alkoun': { typ: 'koupel', misto: 'utes', kousek: 'ponor' },
        'zazitek-tun': { typ: 'podvodou', misto: 'tun' },
        'zazitek-koruna': { typ: 'vitr', misto: 'koruna', bezKridel: 'korunaHnizdo', zpiva: true },
        'zazitek-louka': { typ: 'kvety', misto: 'loukaZblizka', druhy: { stehlik: { misto: 'louka', bezKridel: 'loukaZblizka' } } },
        'zazitek-prales': { typ: 'dest', misto: 'prales' },
        'zazitek-zidka': { typ: 'slunce', misto: 'zidka' }
    };
    const PONOR = 0.38;
    // Jak se tvor dostane k vodě a zpět: ptáci a vážka letí (číslo = délka jednoho máchnutí v ms), mládě bez křídel skočí, ostatní dojdou
    // nebo sklouznou nízko při zemi. HLEDI = kam tvor na obrázku kouká (1 doprava, -1 doleva), ať se cestou otočí po směru pohybu
    const LETCI = { alkoun: 75, tlustozoby: 75, mandarinka: 90, kachna: 90, labut: 120, plamenak: 120, vazka: 45, kos: 80, stehlik: 70, sojka: 90, straka: 90, holub: 90, havran: 110, krkavec: 120, drozd: 80, kolibrik: 45, cetie: 65, penkava: 70, mlynarik: 60, zvonek: 70, cizek: 65, dlask: 80, krivka: 75, brkoslav: 80, kralicek: 50, zluva: 90, spacek: 75, strizlik: 50, kane: 120, orel: 140 };
    const HLEDI = { alkoun: 1, tlustozoby: 1, mandarinka: 1, kachna: 1, labut: 1, plamenak: 1, vazka: 1, mlok: 1, zelvicka: 1, kareta: 1, konik: 1, ptakopysk: -1, kos: 1, stehlik: 1, sojka: 1, straka: 1, holub: 1, havran: 1, krkavec: 1, drozd: 1, kolibrik: 1, cetie: 1, penkava: 1, mlynarik: 1, zvonek: 1, cizek: 1, dlask: 1, krivka: 1, brkoslav: 1, kralicek: 1, kane: 1, orel: 1, zluva: 1, spacek: 1, strizlik: 1, beruska: 1, svetluska: 1, snek: 1, rumenice: 1 };
    // Velikost těla v záběru podle fáze (holátko je menší než dospělý)
    const FAZE = [0.72, 0.72, 0.8, 0.88, 0.94, 1];

    // ----- Předpisy typů. Časy jsou v ms od začátku. tvor: [čas, poloha, zrychlení k dalšímu], poloha je proti klidu ve vodě v násobcích
    // těla (x doprava, y dolů), r = natočení ve stupních, sx a sy = stlačení, doma = místo, odkud tvor vyjde, nad = nejmíň tolik nad hladinou.
    // oci: [od, do, 'stastne' nebo 'zavrene'], kridla: [od, do], pryc = kdy je celý pod vodou (čára hladiny kolem něj zmizí),
    // castice: [čas, druh, síla, 1 = u druhého květu], na = 1 poloha u druhého květu, veter = o kolik výkyvu (houpe) se posune s větví,
    // vetev: [čas, výkyv -1 až 1, zrychlení], dest a slunce: [od, do], kdy prší a svítí, zvuky: [čas, jméno], navrat: kdy kamera odjíždí zpět. Zvuky jsou vybrané nahrávky z oddílu 96, bez nich je ticho. -----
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
    const mavani = (od, konec, takt) => { if (!(takt > 0)) return []; const out = []; for (let t = od; t < konec; t += 2 * takt) out.push([t, Math.min(t + 1.25 * takt, konec)]); return out; };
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
                const domu = { od: pesky ? 3140 : 3300, do: 3800, otoc: 3140, druh, takt: T, tam: false };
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
        },
        // Houpání ve větru: pták přeletí na větvičku, ta se pod ním zhoupne, v poryvech balancuje křídly a vrátí se. Holátko bez křídel
        // zůstane v hnízdě a houpe se celé hnízdo
        vitr: {
            ms: 4000, kratce: 1500, voda: false, predek: true, klid: { zvuk: 'zazitek-vitr' },
            cela: (x) => {
                const V = [[0, 0, 'linear'], [840, 0, 'ease-out'], [1010, 1, 'ease-in-out'], [1300, -0.65, 'ease-in-out'], [1680, 0.95, 'ease-in-out'], [2080, -1, 'ease-in-out'], [2480, 0.9, 'ease-in-out'], [2800, -0.35, 'ease-in-out'], [2980, 0.25, 'ease-out'], [3180, -0.5, 'ease-in-out'], [3500, 0.2, 'ease-in-out'], [3800, 0, 'linear'], [4000, 0]];
                const listi = [[700, 'listi', 0.6], [1250, 'vanek', 1], [1350, 'listi', 1], [1900, 'vanek', 1], [2050, 'listi', 1], [2650, 'listi', 0.6]];
                const hlas = x.hlas ? [[1150, x.hlas]] : [];
                if (!x.kridla) return {
                    kamera: [180, 900], navrat: [3200, 3800], vetev: V.map(([t, v, e]) => [t, v, e]),
                    tvor: [[0, {}, 'ease-in-out'], [840, { sy: 0.97 }, 'ease-in-out'], [1300, { r: 5 }, 'ease-in-out'], [1680, { r: -7, y: -0.03 }, 'ease-in-out'], [2080, { r: 7 }, 'ease-in-out'], [2480, { r: -6, y: -0.03 }, 'ease-in-out'], [2800, { r: 3 }, 'ease-in-out'], [3180, {}, 'linear'], [4000, {}]],
                    oci: [[500, 1300, 'stastne'], [1350, 2100, 'zavrene'], [2150, 4000, 'stastne']], kridla: [], castice: listi, zvuky: [[0, 'zazitek-vitr'], ...hlas]
                };
                const T = x.leti;
                return {
                    kamera: [180, 950], navrat: [2980, 3700], vetev: V, cesty: [{ od: 200, do: 840, druh: 'let', takt: T }, { od: 2980, do: 3760, druh: 'let', takt: T }],
                    tvor: [[0, 'doma', 'ease-in-out'], [100, 'doma', 'ease-in-out', { sx: 1.04, sy: 0.94 }], [200, 'doma', 'linear', { sx: 1.02, sy: 0.97 }],
                        [840, {}, 'ease-out'], [1010, { veter: 1, sx: 1.05, sy: 0.92, r: 3 }, 'ease-in-out'], [1300, { veter: -0.65, r: -5 }, 'ease-in-out'], [1680, { veter: 0.95, r: 8 }, 'ease-in-out'], [2080, { veter: -1, r: -8 }, 'ease-in-out'], [2480, { veter: 0.9, r: 7 }, 'ease-in-out'], [2800, { veter: -0.35, r: -2 }, 'ease-in-out'], [2980, { veter: 0.25, sx: 1.04, sy: 0.93 }, 'linear'],
                        [3760, 'doma', 'ease-out'], [3860, 'doma', 'ease-in-out', { sx: 1.03, sy: 0.95 }], [4000, 'doma']],
                    oci: [[1000, 1300, 'stastne'], [1320, 1660, 'zavrene'], [1700, 4000, 'stastne']],
                    // V poryvu roztáhne křídla a párkrát mávne, ať se udrží
                    kridla: [...mavani(200, 840 - T / 2, T), [840, 980], [1560, 1790], [1960, 2130], ...mavani(2230, 2230 + 4 * T, T), ...mavani(2980, 3750, T)],
                    castice: [[820, 'listi', 0.5], ...listi.slice(1)], zvuky: [[0, 'zazitek-vitr'], ...(x.peri ? [[0, 'hnizdo-kridla']] : []), ...hlas, ...(x.peri ? [[2690, 'hnizdo-kridla']] : [])]
                };
            },
            kratka: (x) => {
                const mava = Boolean(x.kridla), T = x.leti, h = x.hledi || 1;
                return {
                    kamera: null, vetev: [[0, 0, 'linear'], [310, 0, 'ease-out'], [460, 1, 'ease-in-out'], [760, -0.8, 'ease-in-out'], [1080, 0.7, 'ease-in-out'], [1500, -0.4]],
                    tvor: mava ? [[0, { x: -0.5 * h, y: -0.3, r: 6 * h }, 'linear'], [310, {}, 'ease-out'], [460, { veter: 1, sx: 1.05, sy: 0.92, r: 3 }, 'ease-in-out'], [760, { veter: -0.8, r: -6 }, 'ease-in-out'], [1080, { veter: 0.7, r: 6 }, 'ease-in-out'], [1500, { veter: -0.4, r: -3 }]]
                        : [[0, {}, 'ease-in-out'], [460, { r: -4 }, 'ease-in-out'], [760, { r: 6 }, 'ease-in-out'], [1080, { r: -5 }, 'ease-in-out'], [1500, { r: 2 }]],
                    oci: [[400, 1500, 'stastne']], kridla: mava ? [...mavani(0, 310 - T / 2, T), [310, 430], [700, 860], [1010, 1150]] : [],
                    castice: [[200, 'listi', 1], [350, 'vanek', 1], [800, 'listi', 0.6]], zvuky: [[0, 'zazitek-vitr'], ...(mava && x.peri ? [[0, 'hnizdo-kridla']] : []), ...(x.hlas ? [[450, x.hlas]] : [])]
                };
            }
        },
        // Z květu na květ: tvor přeletí nebo doleze na kopretinu, čichá k ní, práší se z ní pyl, pak na druhý květ a zpět na list
        kvety: {
            ms: 4000, kratce: 1500, voda: false, predek: true, klid: { zvuk: 'zazitek-louka' },
            cela: (x) => {
                const druh = cestaOf(x), mava = druh === 'let', T = x.leti;
                const usedne = (t, na, r) => [[t, { na }, 'ease-out'], [t + 90, { na, sx: 1.05, sy: 0.93 }, 'ease-in-out'], [t + 250, { na, r }, 'ease-in-out'], [t + 400, { na, r: r * 0.6 }, 'ease-in-out'], [t + 560, { na, r: r * 1.1 }, 'ease-in-out']];
                return {
                    kamera: [180, 900], navrat: [3060, 3620], cesty: [{ od: 200, do: 860, druh, takt: T }, { od: 1640, do: 2200, druh, takt: T }, { od: 3060, do: 3650, druh, takt: T }],
                    tvor: [[0, 'doma', 'ease-in-out'], [100, 'doma', 'ease-in-out', { sx: 1.04, sy: 0.94 }], [200, 'doma', 'linear', { sx: 1.02, sy: 0.97 }],
                        ...usedne(860, 0, 15), [1640, { na: 0 }, 'linear'], ...usedne(2200, 1, 15), [2920, { na: 1, r: -4 }, 'ease-in-out'], [3060, { na: 1 }, 'linear'],
                        // Dosedne a hned se otočí, jak seděl předtím, než se scéna prolne zpět
                        [3650, 'doma', 'ease-out'], [3740, 'doma', 'ease-in-out', { sx: 1.03, sy: 0.95 }], [4000, 'doma']],
                    oci: [[700, 1080, 'stastne'], [1100, 1500, 'zavrene'], [1520, 2420, 'stastne'], [2440, 2840, 'zavrene'], [2860, 4000, 'stastne']],
                    kridla: mava ? [...mavani(200, 860 - T / 2, T), [860, 960], ...mavani(1640, 2200 - T / 2, T), [2200, 2300], ...mavani(3060, 3640, T)] : [],
                    castice: [[1090, 'pyl', 1], [1400, 'pyl', 0.8], [2430, 'pyl', 1, 1], [2740, 'pyl', 0.8, 1]],
                    zvuky: [[0, 'zazitek-louka'], ...(mava && x.peri ? [[0, 'hnizdo-kridla'], [2790, 'hnizdo-kridla']] : [])]
                };
            },
            kratka: (x) => {
                const druh = cestaOf(x), mava = druh === 'let', T = x.leti, h = x.hledi || 1;
                return {
                    kamera: null,
                    tvor: [[0, druh === 'skluz' ? { x: -0.5 * h, y: 0.12, r: -3 * h } : { x: mava ? -0.6 * h : -0.2 * h, y: -0.35, r: 6 * h }, druh === 'skluz' ? 'ease-in-out' : 'ease-in'], [330, {}, 'ease-out'], [430, { sx: 1.05, sy: 0.93 }, 'ease-in-out'], [600, { r: 15 }, 'ease-in-out'], [750, { r: 9 }, 'ease-in-out'], [900, { r: 16 }, 'ease-in-out'], [1120, { r: -3 }, 'ease-in-out'], [1500, {}]],
                    oci: [[300, 560, 'stastne'], [580, 940, 'zavrene'], [960, 1500, 'stastne']], kridla: mava ? [...mavani(0, 330 - T / 2, T), [330, 430]] : [],
                    castice: [[590, 'pyl', 1], [880, 'pyl', 0.8]], zvuky: [[0, 'zazitek-louka'], ...(mava && x.peri ? [[0, 'hnizdo-kridla']] : [])]
                };
            }
        },
        // Teplý déšť: tvor poskočí radostí, nastaví kapkám obličej (ptáci i křídla) a nakonec se oklepe
        dest: {
            ms: 4000, kratce: 1500, voda: false, predek: true, klid: { dest: true, zvuk: 'zazitek-dest' },
            cela: (x) => ({
                kamera: [180, 900], navrat: [3240, 3800], dest: [250, 3050],
                tvor: [[0, {}, 'linear'], [560, {}, 'ease-in-out'], [660, { sx: 1.05, sy: 0.92 }, 'ease-out'], [820, { y: -0.12, r: -4 }, 'ease-in'], [970, { sx: 1.04, sy: 0.94 }, 'ease-out'], [1120, { r: -6 }, 'ease-in-out'], [1400, { r: -13 }, 'ease-in-out'], [1750, { r: -9 }, 'ease-in-out'], [2100, { r: -13 }, 'ease-in-out'], [2300, {}, 'ease-in-out'], ...oklep(2360, 65, 9, x.kridla ? 4 : 6), [2960, {}, 'ease-in-out'], [3080, { sy: 1.03 }, 'ease-in-out'], [3240, {}, 'linear'], [4000, {}]],
                oci: [[560, 1150, 'stastne'], [1170, 2250, 'zavrene'], [2300, 4000, 'stastne']],
                kridla: x.kridla ? [[1180, 1420], [1530, 1760], [1880, 2160], [2360, 2490], [2555, 2685], [2750, 2880]] : [],
                castice: [[420, 'cakance', 0.7], [760, 'cakance', 1], [1150, 'cakance', 1], [1550, 'cakance', 1], [1950, 'cakance', 1], [2350, 'cakance', 1], [2370, 'kapky', 1.1], [2620, 'kapky', 1.1], [2720, 'cakance', 0.7]],
                zvuky: [[0, 'zazitek-dest'], ...(x.kridla && x.peri ? [[2060, 'hnizdo-kridla']] : [])]
            }),
            kratka: (x) => ({
                kamera: null, dest: [0, 1500],
                tvor: [[0, {}, 'ease-in-out'], [300, { r: -12 }, 'ease-in-out'], [620, { r: -9 }, 'ease-in-out'], [700, {}, 'ease-in-out'], ...oklep(740, 65, 6, x.kridla ? 4 : 6), [1150, {}, 'linear'], [1500, {}]],
                oci: [[150, 640, 'zavrene'], [660, 1500, 'stastne']], kridla: x.kridla ? [[250, 600], [740, 860], [930, 1040]] : [],
                castice: [[100, 'cakance', 1], [450, 'cakance', 1], [750, 'kapky', 1.1], [900, 'cakance', 1]], zvuky: [[0, 'zazitek-dest'], ...(x.kridla && x.peri ? [[440, 'hnizdo-kridla']] : [])]
            })
        },
        // Vyhřívání na kameni: slunce zesílí, tvor se rozplácne, zavře oči a pomalu dýchá, pták k tomu roztáhne křídla
        slunce: {
            ms: 3800, kratce: 1500, voda: false, predek: true, klid: { slunce: true, zvuk: 'zazitek-slunce' },
            cela: (x) => ({
                kamera: [180, 950], navrat: [3050, 3620], slunce: [250, 3350],
                tvor: [[0, {}, 'linear'], [450, {}, 'ease-in-out'], [900, { sx: 1.07, sy: 0.88 }, 'ease-in-out'], [1350, { sx: 1.04, sy: 0.92 }, 'ease-in-out'], [1800, { sx: 1.08, sy: 0.87 }, 'ease-in-out'], [2250, { sx: 1.04, sy: 0.92 }, 'ease-in-out'], [2600, { sx: 1.07, sy: 0.88 }, 'ease-in-out'], [2820, { sx: 0.96, sy: 1.06, r: -4 }, 'ease-in-out'], [3050, {}, 'linear'], [3800, {}]],
                oci: [[500, 860, 'stastne'], [880, 2660, 'zavrene'], [2700, 3800, 'stastne']], kridla: x.kridla ? [[1000, 2560], [2740, 2880]] : [],
                castice: [[600, 'zar', 1], [1100, 'zar', 1], [1600, 'zar', 1], [2100, 'zar', 1]], zvuky: [[0, 'zazitek-slunce']]
            }),
            kratka: (x) => ({
                kamera: null, slunce: [0, 1500],
                tvor: [[0, {}, 'ease-in-out'], [350, { sx: 1.07, sy: 0.88 }, 'ease-in-out'], [700, { sx: 1.04, sy: 0.92 }, 'ease-in-out'], [1020, { sx: 1.07, sy: 0.88 }, 'ease-in-out'], [1200, { sx: 0.97, sy: 1.05 }, 'ease-in-out'], [1500, {}]],
                oci: [[250, 1040, 'zavrene'], [1060, 1500, 'stastne']], kridla: x.kridla ? [[350, 1020]] : [], castice: [[100, 'zar', 1], [500, 'zar', 1]], zvuky: [[0, 'zazitek-slunce']]
            })
        }
    };
    // Klidná podoba (omezit pohyb): tvor sedí ve vodě, na větvi nebo na květu a usmívá se, scéna se jen prolne
    const KLID = 1900;
    const klid = (typ) => {
        const { dest, slunce, zvuk = 'pohyb-splouch' } = typ.klid || {}, y = typ.voda || typ.klid ? 0 : -0.16;
        return { kamera: null, voda: [0, KLID], vnitr: [0, KLID], tvor: [[0, { y }], [KLID, { y }]], oci: [[0, KLID, 'stastne']], kridla: [], castice: [], dest: dest && [0, KLID], slunce: slunce && [0, KLID], zvuky: [[typ.klid ? 0 : 150, zvuk]] };
    };

    const hlasOf = (sp) => {
        const hlasy = root.MudrlantNestHlasy || (typeof require === 'function' ? require('./nest-hlasy.js') : null);
        return (hlasy && hlasy.nameOf(sp)) || `hlas-${sp}`;
    };
    // Animace zážitku tvora: { typ, misto, kousek, ponor }, nebo null
    const zazitekOf = (art, sp) => {
        const z = Object.prototype.hasOwnProperty.call(ZAZITKY, String(art)) ? ZAZITKY[art] : null;
        if (!z) return null;
        const { druhy = {}, zpiva, ...zaklad } = z;
        return { ...(zpiva ? { hlas: hlasOf(sp) } : {}), kousek: 'plavani', ponor: PONOR, leti: LETCI[sp] || 0, hledi: HLEDI[sp] || 0, ...zaklad, ...(druhy[sp] || {}) };
    };
    // Celý předpis (podoba: 'cela', 'kratka', 'klid'). Mládě alkouna bez křídel z moře na útes nevyskočí, to se scéna jen prolne
    const planOf = (z, podoba, x = {}) => {
        const typ = TYPY[z.typ];
        const ms = podoba === 'klid' ? KLID : podoba === 'kratka' ? typ.kratce : typ.ms;
        return { ms, ...(podoba === 'klid' ? klid(typ) : typ[podoba === 'kratka' ? 'kratka' : 'cela']({ zpet: Boolean(!z.leti || x.kridla || z.misto !== 'utes'), leti: z.leti, hledi: z.hledi, hlas: z.hlas, ...x, kousek: z.kousek })) };
    };

    // ----- Rozměry (px scény). Pozadí kryje scénu stejně jako fitScene (object-cover 50 % 60 %), kamera = jeho kopie v konečném přiblížení.
    // w, h = scéna, body = obrys tvora v obrázku { l, t, r, b } (0–1), doma = box tvora ve scéně { x, y, size } -----
    const RATIO = 1912 / 1080;
    const mezi = (v, a, b) => Math.max(a, Math.min(b, v));
    const layout = ({ w, h, misto, ponor, phase, body, doma, voda }) => {
        const m = MISTA[misto];
        const W = Math.max(w, h / RATIO), H = W * RATIO;
        const L = (w - W) * 0.5, T = (h - H) * 0.6;
        const bw = Math.max(0.1, body.r - body.l), bh = Math.max(0.1, body.b - body.t);
        const cx = (body.l + body.r) / 2, cy = (body.t + body.b) / 2;
        // Bez bodu zůstává tvor na svém místě a kamera se přiblíží jen tolik, aby byl vidět celý i se zvednutými křídly
        const bod = m.bod || [(doma.x + cx * doma.size - L) / W, (doma.y + body.b * doma.size - T) / H];
        const z = m.bod ? Math.max(1.12, w / (m.sirka * W)) : mezi(Math.min(w / (m.sirka * W), h * 0.74 / (bh * doma.size), w * 0.8 / (bw * doma.size)), 1, 1.5);
        const Wz = W * z, Hz = H * z;
        const left = mezi(m.kde[0] * w - bod[0] * Wz, w - Wz, 0);
        const top = mezi(m.kde[1] * h - bod[1] * Hz, h - Hz, 0);
        // Hladina (nebo větev, květ, pelíšek) v souřadnicích kamery
        const vx = bod[0] * Wz, vy = bod[1] * Hz;
        // Tělo se vejde celé i se zvednutými křídly a při plavání do stran
        const line = vy + top, side = Math.min(vx + left, w - vx - left);
        const size = !m.bod ? doma.size * z : (m.vel || 1) * Math.min(side * 2 * 0.56 / bw, line * 0.8 / (bh * (1 - (voda ? ponor : 0) + 0.12)), voda ? Infinity : line * 0.55 / bh) * FAZE[mezi(phase, 0, 5)];
        const box = { size, left: vx - cx * size, top: vy - body.b * size + (voda ? ponor * bh * size : 0) };
        // Odkud tvor vyjde: jeho skutečné místo ve scéně přepočítané do kamery, která ještě není přiblížená
        const start = doma ? {
            x: ((doma.x + cx * doma.size) - L) * z - (box.left + cx * size),
            y: ((doma.y + cy * doma.size) - T) * z - (box.top + cy * size),
            s: doma.size * z / size
        } : { x: 0, y: 0, s: 1 };
        const dal = m.dal ? { x: (m.dal[0] - bod[0]) * Wz, y: (m.dal[1] - bod[1]) * Hz } : { x: 0, y: 0 };
        const u = m.houpe;
        const houpe = u ? { x: u.stred[0] * Wz, y: u.stred[1] * Hz, rx: u.rx * Wz, ry: u.ry * Hz, ox: u.osa[0] * Wz, oy: u.osa[1] * Hz, uhel: u.uhel, cele: !m.bod } : null;
        return { w, h, z, Wz, Hz, left, top, vx, vy, dal, houpe, zem: !voda, box, origin: [cx, cy], tw: bw * size, th: bh * size, ponor: voda ? ponor : 0, start, wide: { x: L - left, y: T - top, s: 1 / z } };
    };
    // Poloha tvora z předpisu → transform
    const poseOf = (g, pose, extra) => {
        const p = { ...(pose === 'doma' ? {} : pose), ...(extra || {}) };
        // od = posun místa (druhý květ, kývající se větev), ten se s otočením tvora nezrcadlí
        let x = (p.x || 0) * g.tw, y = (p.y || 0) * g.th, s = 1, od = 0;
        if (pose === 'doma') { x = g.start.x; y = g.start.y; s = g.start.s; }
        else if (g.zem) {
            // Na zemi, na větvi i na květu se naklání a stlačuje kolem nohou, ne kolem středu
            const a = (p.r || 0) * Math.PI / 180, vyska = (p.sy || 1) * g.th / 2;
            x += Math.sin(a) * vyska; y += g.th / 2 - Math.cos(a) * vyska;
        }
        if (p.nad !== undefined) y = -(g.ponor + p.nad) * g.th;
        if (p.na) { od += g.dal.x; y += g.dal.y; }
        if (p.veter && g.houpe) {
            const a = p.veter * g.houpe.uhel * Math.PI / 180, dx = g.vx - g.houpe.ox, dy = g.vy - g.houpe.oy;
            od += dx * (Math.cos(a) - 1) - dy * Math.sin(a); y += dx * Math.sin(a) + dy * (Math.cos(a) - 1);
        }
        return { x: x + od, od, y, s, r: p.r || 0, sx: p.sx || 1, sy: p.sy || 1 };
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
        if (!plan.cesty || !hledi) return 1;
        const poloha = (at) => { const i = plan.tvor.findIndex(([x]) => x === at); return poseOf(g, plan.tvor[i][1]).x; };
        let smer = 1;
        for (const c of plan.cesty) {
            if (t < (c.otoc || c.od)) break;
            const dx = poloha(c.do) - poloha(c.od);
            if (Math.abs(dx) >= g.tw * 0.2) smer = Math.sign(dx) * hledi;
        }
        const konec = plan.cesty[plan.cesty.length - 1];
        return plan.navrat && t > konec.do ? 1 : smer;
    };
    // Klíčové snímky tvora: předpis typu, mezi pelíškem a vodou doplněný o přesun
    const tvorFrames = (g, plan, hledi = 0) => {
        const out = [];
        let drive = 1;
        plan.tvor.forEach(([t, pose, easing = 'linear', extra], i) => {
            const p = poseOf(g, pose, extra), f = smerAt(g, plan, hledi, t);
            const push = (at, q, fl, ease) => out.push({ offset: at / plan.ms, transform: css({ ...q, sx: q.sx * fl }), easing: ease });
            // Otočka je střih na místě: táž poloha dvakrát ve stejném čase, jen zrcadlově
            const q = { ...p, x: pose === 'doma' ? p.x : p.od + (p.x - p.od) * f, r: p.r * f };
            if (f !== drive) push(t, q, drive, 'linear');
            drive = f;
            push(t, q, f, easing);
            const c = plan.cesty && plan.cesty.find(item => item.od === t);
            if (c) { const [, pose2, , extra2] = plan.tvor[i + 1]; cestaFrames(g, plan, c, p, poseOf(g, pose2, extra2)).forEach(([at, q]) => push(at, q, f, 'linear')); }
        });
        return out;
    };
    // Kývání větve nebo hnízda kolem osy
    const vetevFrames = (g, plan) => plan.vetev.map(([t, v, easing = 'linear']) => ({ offset: t / plan.ms, transform: `rotate(${(v * g.houpe.uhel).toFixed(2)}deg)`, easing }));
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

    // ctx: { Nest, calm, cut, deps, front, img, root, sceneMask, sound, sparkle, tint, today, ztis }. front(místo, denní doba) = { src, box }
    // přední vrstva pelíšku a její místo v obrázku, ztis(jméno, s) = ztlumit zvuk, který ještě hraje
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
            },
            // Listy nesené větrem přes celý záběr, zleva doprava, s převracením
            listi: (g, layers, t, s) => {
                const n = Math.round(6 * s);
                for (let i = 0; i < n; i++) {
                    const d = 12 + ((i * 29) % 6) * 1.8, y = -g.top + g.h * (0.12 + ((i * 37 + Math.round(t)) % 60) / 80), x = -g.left - 30, k = 0.75 + ((i * 7) % 5) / 10;
                    const el = node(`hn-zz-list${i % 3 === 1 ? ' hn-zz-list2' : ''}`, i % 2 ? layers.front : layers.back, [x, y, d, d * 0.62]);
                    const frame = (u, dy, r, o) => ({ offset: u, transform: `translate(${((g.w + 60) * u).toFixed(1)}px, ${(g.h * dy * k).toFixed(1)}px) rotate(${r}deg) scaleY(${u === 0.25 || u === 0.75 ? 0.45 : 1})`, opacity: o });
                    castice(el, [frame(0, 0, 0, 0), { ...frame(0.08, -0.01, 20, 1) }, frame(0.25, -0.05, 80, 1), frame(0.5, 0.05, 190, 1), frame(0.75, 0.02, 260, 1), frame(1, 0.13, 400, 0)], 1050 / k, t + i * 85);
                }
            },
            // Závany: tenké světlé pruhy
            vanek: (g, layers, t, s) => {
                for (let i = 0; i < 4; i++) {
                    const w = g.w * (0.3 + (i % 3) * 0.08), y = -g.top + g.h * (0.18 + i * 0.19);
                    const el = node('hn-zz-vanek', layers.back, [-g.left - w, y, w, 2]);
                    castice(el, [{ transform: 'translateX(0) scaleX(0.5)', opacity: 0 }, { offset: 0.35, opacity: 0.75 * s }, { transform: `translate(${(g.w * 1.25).toFixed(1)}px, ${(i % 2 ? 12 : -10)}px) scaleX(1.2)`, opacity: 0 }], 620, t + i * 70, 'ease-in-out');
                }
            },
            // Pyl z květu: žlutý obláček a zrnka
            pyl: (g, layers, t, s) => {
                const n = Math.round(15 * s);
                for (let i = 0; i < n; i++) {
                    const a = (i + 0.5) / n * 2 - 1, d = 3 + ((i * 31) % 5), k = 0.6 + ((i * 7) % 6) / 8;
                    const el = node('hn-zz-pyl', layers.front, [g.vx + a * g.tw * 0.3 - d / 2, g.vy - d, d, d]);
                    castice(el, [{ transform: 'scale(0.4)', opacity: 0, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' }, { offset: 0.2, opacity: 1 }, { offset: 0.6, transform: `translate(${(a * g.tw * 0.5 * k).toFixed(1)}px, ${(-g.th * 0.42 * k).toFixed(1)}px) scale(1)`, opacity: 0.95, easing: 'ease-in-out' }, { transform: `translate(${(a * g.tw * 0.62 * k + 6).toFixed(1)}px, ${(-g.th * 0.34 * k).toFixed(1)}px) scale(0.8)`, opacity: 0 }], 900, t + (i % 4) * 25);
                }
            },
            // Kapky deště dopadají kolem tvora i na něj
            cakance: (g, layers, t, s) => {
                const n = Math.round(9 * s);
                for (let i = 0; i < n; i++) {
                    const a = (((i * 61 + Math.round(t / 7)) % 100) / 100 - 0.5) * 2, naTvora = i % 3 === 0;
                    const x = g.vx + a * (naTvora ? g.tw * 0.28 : g.w * 0.42), y = g.vy + (naTvora ? -g.th * (0.86 - Math.abs(a) * 0.25) : g.th * (0.02 + ((i * 17) % 10) / 60));
                    for (let j = -1; j <= 1; j++) {
                        const el = node('hn-zz-kapka', layers.front, [x - 1.75, y - 1.75, 3.5, 3.5]);
                        castice(el, [{ transform: 'translate(0, 0) scale(0.6)', opacity: 0, easing: 'ease-out' }, { offset: 0.12, opacity: 0.95 }, { offset: 0.5, transform: `translate(${j * 7}px, ${j ? -8 : -13}px) scale(1)`, opacity: 0.95, easing: 'ease-in' }, { transform: `translate(${j * 11}px, 2px) scale(0.7)`, opacity: 0 }], 380, t + i * 40);
                    }
                }
            },
            // Zlatavá zrnka prachu ve slunci pomalu stoupají
            zar: (g, layers, t, s) => {
                const n = Math.round(7 * s);
                for (let i = 0; i < n; i++) {
                    const a = (((i * 43 + Math.round(t / 11)) % 100) / 100 - 0.5) * 2, d = 6 + ((i * 19) % 5) * 1.8;
                    const el = node('hn-zz-zar', i % 2 ? layers.front : layers.back, [g.vx + a * g.tw * 0.75 - d / 2, g.vy - g.th * (((i * 23) % 10) / 14), d, d]);
                    castice(el, [{ transform: 'translateY(0) scale(0.5)', opacity: 0 }, { offset: 0.35, opacity: 0.95 }, { transform: `translate(${(8 - i * 2.5).toFixed(1)}px, ${(-g.th * 0.4).toFixed(1)}px) scale(1)`, opacity: 0 }], 1500, t + i * 60, 'ease-out');
                }
            }
        };
        // Dlouhé zvuky (vítr, déšť, louka) skončí s animací, ne až samy
        const ticho = (cur, za) => { try { if (ctx.ztis) cur.dlouhe.forEach(name => ctx.ztis(name, za)); } catch (error) { /* dozní samy */ } };
        const drop = () => {
            const cur = now;
            now = null;
            if (!cur) return;
            ticho(cur, 0.3);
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
            ticho(cur, 0.3);
            cur.timers.forEach(clearTimeout);
            cur.box.classList.add('pointer-events-none');
            try {
                const from = getComputedStyle(cur.box).opacity;
                cur.fade.cancel();
                cur.anims.push(cur.box.animate([{ opacity: from }, { opacity: 0 }], { duration: 140, fill: 'both' }));
            } catch (error) { drop(); return; }
            cur.timers = [setTimeout(() => { if (now === cur) drop(); }, 150)];
        };
        // Animace je vždy celá (přání uživatele 29. 12. 2026), kdo nechce čekat, klepne
        const rady = () => Number(deps.readJson(KEY, 0)) || 0;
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
            const wings = Boolean(art.wings && hold[art.wings] && hold[art.wings].hnReady && hold[art.wingMask] && hold[art.wingMask].hnReady);
            const g = layout({
                w: rect.width, h: rect.height, misto: (!wings && z.bezKridel) || z.misto, ponor: z.ponor, phase: art.phase, voda: typ.voda, body: bodyOf(bodyImg),
                doma: { x: at.left - rect.left, y: at.top - rect.top, size: at.width }
            });
            const podoba = ctx.calm() ? 'klid' : 'cela', radit = podoba === 'cela' && rady() < RADY;
            if (radit) deps.writeJson(KEY, rady() + 1);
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
            const front = typ.predek && ctx.front ? ctx.front(place, tod) : null;
            const vetev = g.houpe && plan.vetev ? `<span class="hn-zz-vyrez absolute" data-zz="vyrez">${img(bg, 'absolute max-w-none')}</span>` : '';
            const predek = front ? `<span class="pointer-events-none absolute" data-zz="predek">${img(front.src, 'absolute inset-0 h-full w-full max-w-none')}</span>` : '';
            const kyve = Boolean(vetev && g.houpe.cele); // kývá se celé hnízdo i s tvorem
            box.innerHTML = `<div class="hn-zz-kamera absolute" data-zz="kamera">
                    ${img(bg, 'absolute inset-0 h-full w-full max-w-none')}
                    ${vetev ? `<span class="absolute inset-0" data-zz="vetev">${vetev}${kyve ? '' : '</span>'}` : ''}
                    <span class="hn-zz-vrstva" data-zz="vzadu"></span>
                    <span class="hn-zz-tvor absolute" data-zz="tvor">
                        <span class="absolute inset-0" data-zz="slozena">${cut(sceneMask(art.base), body + extra)}</span>
                        ${wings ? `<span class="absolute inset-0" data-zz="kridla">${cut(art.wingMask, `${body}${img(art.wings, FULL)}`)}</span>` : ''}
                    </span>
                    ${predek}${kyve ? '</span>' : ''}
                    ${typ.voda ? `<span class="hn-zz-voda absolute overflow-hidden" data-zz="voda">${img(bg, 'absolute max-w-none')}</span>` : ''}
                    <span class="hn-zz-vrstva" data-zz="vpredu"></span>
                </div>
                ${plan.dest ? '<span class="hn-zz-pocasi hn-zz-sero" data-zz="pocasi"><span class="hn-zz-dest"></span><span class="hn-zz-dest hn-zz-dest2"></span></span>' : ''}
                ${plan.slunce ? '<span class="hn-zz-pocasi" data-zz="pocasi"><span class="hn-zz-slunce"></span></span>' : ''}
                ${radit ? '<span class="hn-zz-preskoc pointer-events-none absolute" data-zz="preskoc">Klepnutím přeskočíš</span>' : ''}`;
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
            if (vetev) {
                const { x, y, rx, ry, ox, oy } = g.houpe, l = Math.max(0, x - rx), t = Math.max(0, y - ry), vyrez = q('vyrez');
                size(vyrez, l, t, Math.min(g.Wz, x + rx) - l, Math.min(g.Hz, y + ry) - t);
                size(vyrez.querySelector('img'), -l, -t, g.Wz, g.Hz);
                for (const [key, v] of [['--zz-x', x - l], ['--zz-y', y - t], ['--zz-rx', rx], ['--zz-ry', ry]]) vyrez.style.setProperty(key, `${v.toFixed(1)}px`);
                q('vetev').style.setProperty('transform-origin', `${ox.toFixed(1)}px ${oy.toFixed(1)}px`);
            }
            if (predek) size(q('predek'), front.box[0] * g.Wz, front.box[1] * g.Hz, front.box[2] * g.Wz, front.box[3] * g.Hz);
            tint(box);
            now = { box, anims: [], timers: [], listeners: [], dlouhe: plan.zvuky.map(([, name]) => name).filter(name => name.startsWith('zazitek-')), id: c, place, w: rect.width, h: rect.height, born: Date.now() };
            const ms = plan.ms;
            const inMs = podoba === 'cela' ? 200 : podoba === 'klid' ? 420 : 170, outMs = podoba === 'klid' ? 420 : plan.navrat ? 200 : 300;
            now.fade = box.animate([{ offset: 0, opacity: 0 }, { offset: inMs / ms, opacity: 1 }, { offset: 1 - outMs / ms, opacity: 1 }, { offset: 1, opacity: 0 }], { duration: ms, fill: 'both' });
            now.anims.push(now.fade);
            if (plan.kamera) animate(cam, kameraFrames(g, plan), ms);
            animate(tvor, tvorFrames(g, plan, z.hledi), ms);
            if (vetev) animate(q('vetev'), vetevFrames(g, plan), ms);
            const pocasi = q('pocasi');
            if (pocasi) {
                animate(pocasi, spanFrames([plan.dest || plan.slunce], ms, plan.dest ? 260 : 450), ms);
                // Dlaždice kapek se posune přesně o svou výšku, takže déšť plyne bez švu
                if (plan.dest && podoba !== 'klid') pocasi.querySelectorAll('.hn-zz-dest').forEach((el, i) => animate(el, [{ transform: 'translate(0, 0)' }, { transform: `translate(${i ? -14 : -20}px, ${i ? 140 : 190}px)` }], ms).effect.updateTiming({ duration: i ? 330 : 360, iterations: Math.ceil(ms / 330) }));
                if (plan.slunce && podoba !== 'klid') animate(pocasi.firstElementChild, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], ms, 0, 'ease-in-out');
            }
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
            for (const [t, kind, sila, kde] of plan.castice) cur.timers.push(setTimeout(() => { try { if (now === cur && !cur.leaving) CASTICE[kind](kde ? { ...g, vx: g.vx + g.dal.x, vy: g.vy + g.dal.y } : g, layers, t - (Number(cur.fade.currentTime) || 0), sila); } catch (error) { /* bez částic */ } }, Math.max(0, t - 60)));
            for (const [t, name] of plan.zvuky) cur.timers.push(setTimeout(() => { try { ctx.sound(name, null); } catch (error) { /* bez zvuku */ } }, t));
            if (cur.dlouhe.length) cur.timers.push(setTimeout(() => ticho(cur, 0.5), ms - 450));
            cur.timers.push(setTimeout(() => { if (now === cur) drop(); }, ms + 20));
            if (podoba === 'cela') cur.timers.push(setTimeout(() => { if (now === cur) zmer(cur); }, 250));
            // Klepnutí kamkoli animaci ukončí. Ve scéně jen přeskočí (tlačítka pod ní jsou schovaná), tlačítko mimo scénu udělá i svoje.
            // Klepnutí mimo hned po začátku patří ještě ke kartě zážitku (puštění přetažené karty)
            const onClick = (event) => {
                if (now !== cur) return;
                const inside = cur.box.contains(event.target);
                if (inside) { event.stopPropagation(); event.preventDefault(); }
                if (Date.now() - cur.born > 300 || (inside && event.isTrusted === false)) { if (inside) deps.writeJson(KEY, RADY); skip(); }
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
    return { FAZE, KEY, KLID, KOUSKY, MISTA, PONOR, TYPY, ZAZITKY, create, kameraFrames, layout, lehkaOf, slabyTelefon, mavani, planOf, spanFrames, tvorFrames, vetevFrames, vodaOf, zazitekOf };
});
