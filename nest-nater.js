// Hnízdo: nátěr realistického vejce (docs/sovicka/82-realisticka-vejce.md). Nabarvené vejce s c.re má vždy přesně obrys, velikost a místo
// přírodního vejce svého druhu, mění se jen barva a vzor. Kreslí se z přírodního obrázku (icons/hnizdo/vejce-prirodni-<druh>.webp: krémový
// okraj, obrys a scéna zůstávají) a na něj přijde barva v masce skořápky druhu (-skorapka, u vajec s vlastní kresbou pod vzor -podklad).
// Vzor je jeden pro všechny druhy (nater-<vzor>.webp): natáhne se na obdélník vejce druhu, vystínuje jeho skořápkou a ořízne se jí, takže
// nic nepřesáhne obrys. Masky, vzory i tabulku počítá scripts/vejce-nater.py (nový druh = pustit ho znovu, hlídá tests/nest-nater.test.js).
// Vejce bez c.re a super vzácná vejce tudy nejdou. Druh je jen v cestě obrázku, nikdy v textu.
// Nabídka v Tržnici (look { s, c, n: 1 }) se kreslí stejnými vrstvami na obecném oválném vejci: tvar nabídky nerozhoduje, po koupi má
// vejce obrys svého druhu.
(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./nest-vzory.js') : root.MudrlantNestVzory);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestNater = api;
})(typeof self !== 'undefined' ? self : this, (Vzory) => {
    'use strict';
    const { COLORED } = Vzory;
    // Rám obrázků vajec je 512 × 512. EGGS: obdélník skořápky uvnitř obrysu, obdélník celé samolepky a 1 = vejce má vlastní kresbu
    // (podklad pod vzor zvlášť). STD: obdélník vejce ve vrstvě vzoru. OVAL: skořápka obecného oválného vejce. KREM: druhy s krémovým
    // vejcem, na kterých krémový hladký nátěr není poznat (v návrzích zdarma se vynechá).
    // NATER-START (scripts/vejce-nater.py, neupravovat ručně)
    const EGGS = {
        agama: [147, 126, 365, 448, 134, 113, 378, 461, 0, 441],
        alkoun: [157, 127, 357, 451, 145, 113, 367, 461, 1, 345],
        americky: [120, 126, 393, 448, 107, 113, 406, 461, 1, 436],
        ara: [130, 126, 382, 448, 117, 113, 395, 461, 1, 430],
        barvirska: [129, 175, 383, 448, 116, 161, 396, 461, 1, 427],
        belavy: [121, 126, 391, 448, 108, 113, 404, 461, 1, 434],
        beruska: [186, 139, 326, 448, 174, 125, 338, 461, 1, 433],
        blakiston: [128, 126, 384, 448, 115, 113, 397, 461, 1, 431],
        bradaty: [128, 126, 384, 448, 115, 113, 397, 461, 1, 427],
        brhlik: [135, 126, 377, 448, 122, 113, 390, 461, 1, 416],
        brkoslav: [129, 121, 384, 453, 121, 114, 392, 461, 1, 413],
        brylaty: [124, 126, 388, 448, 111, 113, 401, 461, 0, 433],
        cap: [139, 126, 373, 448, 126, 113, 386, 461, 1, 425],
        cervenka: [135, 126, 377, 449, 122, 113, 390, 461, 1, 416],
        cetie: [131, 122, 385, 452, 118, 113, 394, 461, 1, 418],
        chameleon: [149, 126, 364, 448, 136, 113, 377, 461, 1, 442],
        chobotnice: [199, 118, 314, 449, 187, 106, 325, 461, 0, 431],
        cizek: [128, 121, 384, 454, 121, 114, 392, 461, 1, 413],
        dlask: [127, 121, 384, 454, 120, 114, 392, 461, 1, 410],
        drozd: [136, 126, 377, 448, 123, 113, 389, 461, 1, 415],
        dudek: [145, 126, 367, 448, 132, 113, 380, 461, 1, 421],
        dvoubarva: [129, 175, 383, 448, 116, 161, 396, 461, 1, 427],
        emu: [146, 126, 370, 452, 133, 113, 379, 461, 1, 437],
        gekon: [170, 126, 342, 448, 157, 113, 355, 461, 1, 442],
        golias: [143, 133, 370, 448, 129, 120, 383, 461, 1, 445],
        havran: [141, 126, 372, 452, 128, 113, 384, 461, 1, 408],
        holub: [139, 126, 373, 448, 126, 113, 386, 461, 0, 437],
        husa: [147, 126, 365, 448, 134, 113, 378, 461, 1, 424],
        jesterka: [152, 126, 360, 448, 139, 113, 373, 461, 1, 442],
        kachna: [140, 126, 372, 448, 127, 113, 385, 461, 0, 424],
        kakadu: [143, 126, 370, 448, 130, 113, 383, 461, 1, 425],
        kalous: [127, 126, 385, 448, 114, 113, 398, 461, 1, 433],
        kane: [123, 114, 390, 450, 111, 101, 403, 461, 1, 428],
        kareta: [115, 160, 397, 448, 102, 147, 410, 461, 1, 443],
        kivi: [152, 126, 360, 448, 139, 113, 373, 461, 0, 434],
        koi: [115, 162, 397, 448, 102, 149, 410, 461, 1, 443],
        kolibrik: [151, 126, 362, 448, 138, 113, 375, 461, 0, 441],
        konik: [146, 126, 366, 448, 133, 113, 379, 461, 1, 368],
        kos: [139, 126, 373, 448, 126, 113, 386, 461, 1, 413],
        krahujova: [131, 126, 381, 448, 118, 113, 394, 461, 1, 429],
        kralicek: [128, 121, 385, 454, 121, 114, 392, 461, 1, 413],
        kralici: [123, 126, 389, 448, 110, 113, 402, 461, 1, 433],
        krivka: [129, 121, 384, 453, 121, 114, 392, 461, 1, 413],
        krkavec: [147, 126, 370, 452, 133, 113, 379, 461, 1, 409],
        kulik: [148, 127, 365, 451, 135, 113, 377, 461, 1, 374],
        kulisek: [128, 126, 384, 448, 115, 113, 397, 461, 1, 431],
        kvesal: [122, 126, 390, 448, 109, 113, 403, 461, 0, 423],
        labut: [149, 126, 363, 448, 136, 113, 376, 461, 1, 427],
        lednacek: [117, 126, 395, 448, 104, 113, 408, 461, 0, 438],
        leguan: [145, 114, 369, 448, 132, 101, 382, 461, 0, 442],
        mandarinka: [137, 126, 376, 448, 124, 113, 388, 461, 0, 420],
        mandelik: [121, 126, 391, 448, 108, 113, 404, 461, 0, 434],
        mlok: [129, 175, 383, 448, 116, 161, 396, 461, 1, 427],
        mlynarik: [130, 126, 382, 448, 117, 113, 395, 461, 1, 419],
        modrinka: [131, 126, 381, 448, 118, 113, 394, 461, 1, 415],
        orel: [124, 114, 389, 448, 111, 101, 402, 461, 0, 430],
        palena: [131, 126, 381, 448, 118, 113, 394, 461, 1, 418],
        papuchalk: [143, 126, 369, 448, 130, 113, 382, 461, 1, 403],
        parukarka: [129, 126, 383, 448, 116, 113, 396, 461, 1, 416],
        pav: [137, 126, 376, 448, 124, 113, 388, 461, 1, 420],
        pelikan: [154, 126, 358, 448, 141, 113, 371, 461, 1, 420],
        penkava: [132, 126, 380, 448, 119, 113, 393, 461, 1, 414],
        plamenak: [158, 126, 355, 448, 145, 113, 367, 461, 1, 426],
        postolka: [127, 126, 389, 451, 113, 113, 399, 461, 1, 428],
        pustik: [125, 126, 387, 448, 112, 113, 400, 461, 1, 432],
        pustovka: [131, 126, 381, 448, 118, 113, 394, 461, 1, 431],
        rohac: [128, 126, 384, 448, 115, 113, 397, 461, 0, 447],
        rohatka: [129, 175, 383, 448, 116, 161, 396, 461, 1, 427],
        rosnicka: [145, 121, 368, 453, 138, 114, 375, 461, 0, 443],
        rousny: [125, 126, 387, 448, 112, 113, 400, 461, 1, 432],
        rumenice: [145, 160, 366, 448, 132, 147, 379, 461, 1, 431],
        snek: [128, 188, 384, 448, 115, 175, 397, 461, 1, 441],
        snezna: [129, 126, 383, 448, 116, 113, 396, 461, 1, 427],
        sojka: [137, 126, 376, 448, 124, 113, 388, 461, 1, 415],
        sokol: [128, 126, 385, 452, 115, 113, 397, 461, 1, 427],
        spacek: [141, 101, 372, 451, 130, 90, 382, 461, 0, 409],
        stehlik: [133, 126, 379, 448, 120, 113, 392, 461, 1, 414],
        straka: [143, 126, 370, 448, 130, 113, 383, 461, 1, 409],
        strakapoud: [134, 126, 378, 448, 121, 113, 391, 461, 0, 420],
        strasna: [129, 175, 384, 448, 116, 162, 396, 461, 1, 430],
        strizlik: [132, 100, 380, 451, 122, 89, 391, 461, 1, 413],
        svetluska: [141, 175, 371, 449, 129, 163, 383, 461, 0, 431],
        sycek: [121, 126, 391, 448, 108, 113, 404, 461, 1, 434],
        sykora: [131, 126, 380, 448, 118, 113, 394, 461, 1, 415],
        tarantule: [118, 168, 393, 449, 106, 155, 405, 461, 1, 431],
        tesarik: [183, 136, 330, 448, 170, 123, 342, 461, 1, 445],
        tinama: [129, 126, 383, 450, 116, 113, 396, 461, 1, 430],
        tlustozoby: [155, 128, 360, 448, 142, 113, 370, 461, 1, 388],
        trojbarva: [129, 175, 383, 448, 116, 161, 396, 461, 1, 427],
        trpaslici: [118, 126, 394, 448, 105, 113, 407, 461, 0, 435],
        tukan: [137, 126, 376, 448, 124, 113, 388, 461, 1, 430],
        uzovka: [166, 127, 346, 447, 153, 113, 359, 461, 0, 439],
        varan: [164, 126, 348, 448, 151, 113, 361, 461, 1, 445],
        vazka: [198, 118, 314, 450, 187, 106, 325, 461, 1, 431],
        virginsky: [120, 126, 393, 448, 107, 113, 406, 461, 1, 436],
        vlastovka: [141, 126, 371, 448, 128, 113, 384, 461, 1, 408],
        vlha: [125, 126, 387, 448, 112, 113, 400, 461, 1, 436],
        vlhovec: [141, 126, 372, 448, 127, 113, 385, 461, 1, 413],
        vrabec: [141, 126, 371, 449, 128, 113, 384, 461, 1, 416],
        vyr: [124, 126, 388, 448, 111, 113, 401, 461, 1, 433],
        vyrecek: [116, 126, 396, 448, 103, 113, 409, 461, 0, 436],
        zluva: [134, 101, 379, 451, 124, 90, 389, 461, 1, 409],
        zvonek: [128, 121, 383, 454, 121, 114, 392, 461, 1, 413]
    };
    const STD = [72, 14, 440, 498];
    const OVAL = [121, 89, 391, 439];
    const KREM = ['chameleon', 'leguan', 'mandarinka', 'pav', 'pustovka', 'rohac', 'snek'];
    // NATER-KONEC
    const SIZE = 512;
    // O kolik smí být vzor v jednom směru natažený víc než v druhém (puntíky zůstanou kulaté), zbytek ořízne skořápka
    const STRETCH = 1.06;
    // Zlom skořápky při líhnutí (stejná čísla má scripts/hnizdo-art.py themed_shells, LOM_*): výška středu oválného otvoru v podílu výšky
    // samolepky, prohnutí přední hrany, nepravidelné zuby [místo −1 až 1 přes otvor, posun] a mezera pro obrys a tloušťku skořápky
    const LOM = { cut: 0.27, bow: 0.095, gap: 8, jag: [[-1, 0], [-0.9, -0.022], [-0.8, 0.004], [-0.71, -0.004], [-0.56, 0.052], [-0.47, 0.012], [-0.4, 0.02], [-0.29, -0.05], [-0.2, -0.034], [-0.1, -0.052], [0.03, 0.03], [0.09, 0.022], [0.2, 0.062], [0.33, -0.008], [0.42, 0.004], [0.5, -0.05], [0.64, -0.034], [0.74, 0.024], [0.83, 0.006], [0.92, 0.012], [1, 0]] };

    // Vzor z tvaru vejce: „protahle-plamenove“ → „plamenove“. U realistického vejce se rozlišuje jen on, tvar zůstává podle druhu.
    const patternOf = (s) => { const at = String(s).indexOf('-'); return at < 0 ? 'hladke' : String(s).slice(at + 1); };
    const samePattern = (a, b) => patternOf(a) === patternOf(b);
    // Místo vrstvy vzoru v rámu vejce druhu [x, y, šířka, výška] (podíl rámu): střed na střed skořápky, celá skořápka pokrytá
    const fitOf = (sp) => fitBox(EGGS[sp]);
    const fitBox = ([x0, y0, x1, y1]) => {
        let w = (x1 - x0) / (STD[2] - STD[0]);
        let h = (y1 - y0) / (STD[3] - STD[1]);
        w = Math.max(w, h / STRETCH);
        h = Math.max(h, w / STRETCH);
        const x = ((x0 + x1) / 2 - ((STD[0] + STD[2]) / 2) * w) / SIZE;
        const y = ((y0 + y1) / 2 - ((STD[1] + STD[3]) / 2) * h) / SIZE;
        return [x, y, w, h].map(v => Math.round(v * 1e5) / 1e5);
    };
    // Vzory v plných barvách (nest-vzory.js COLORED): střední šeď v režimu hard-light nechá barvy malby, jak jsou
    const PLAIN_TONE = '#808080';
    // Vrstvy barvy na přírodním obrázku: [{ mask, color }] a u vzoru ještě { mask, color, shade, at } (vzor na místě at, stínovaný
    // a oříznutý skořápkou shade). colors = [barva skořápky, barva vzoru].
    const coatOf = (art, shell, box, s, colors) => [{ mask: shell, color: colors[0] },
        ...(patternOf(s) === 'hladke' ? [] : [{ mask: `${art}/nater-${patternOf(s)}.webp`, color: COLORED.includes(patternOf(s)) ? PLAIN_TONE : colors[1], shade: shell, at: fitBox(box) }])];
    const layersOf = (art, sp, s, colors) => coatOf(art, `${art}/vejce-prirodni-${sp}-${patternOf(s) !== 'hladke' && EGGS[sp][8] ? 'podklad' : 'skorapka'}.webp`, EGGS[sp], s, colors);
    // Totéž na obecném oválném vejci (nabídka v Tržnici)
    const OVAL_EGG = 'vejce-ovalne-hladke';
    const ovalOf = (art, s, colors) => coatOf(art, `${art}/${OVAL_EGG}-skorapka.webp`, OVAL, s, colors);
    const isCream = (sp) => KREM.includes(sp);
    // Výřez nátěru na skořápce po líhnutí (part 'spodni' / 'vicko'): body mnohoúhelníku v % rámu podle zubaté hrany zlomu
    const lomOf = (sp, part) => {
        const [x0, y0, x1, y1] = EGGS[sp].slice(4, 8);
        const down = part === 'spodni';
        const half = EGGS[sp][9] / 1000;
        const jag = (u) => {
            const k = Math.max(1, LOM.jag.findIndex(p => p[0] >= u));
            const [a, b] = [LOM.jag[k - 1], LOM.jag[k]];
            return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
        };
        // Zuby a mezi nimi body oválu, ať je hrana prohnutá stejně jako na obrázku
        const steps = [...new Set([...LOM.jag.map(p => p[0]), ...Array.from({ length: 21 }, (_, k) => (k - 10) / 10)])].sort((a, b) => a - b);
        const edge = steps.map(u => [x0 + (x1 - x0) * (0.5 + u * half), y0 + (y1 - y0) * (LOM.cut + LOM.bow * Math.sqrt(1 - u * u) + jag(u)) + (down ? LOM.gap : -LOM.gap)]);
        const far = down ? SIZE : 0;
        return [[0, edge[0][1]], ...edge, [SIZE, edge[edge.length - 1][1]], [SIZE, far], [0, far]].map(point => point.map(v => Math.round((v / SIZE) * 1e4) / 100));
    };
    // Nakreslí vrstvu na plátno w × h (karta vejce, fotka) stejně jako .hn-tint a .hn-vzor v src/input.css: barva, stínování v režimu
    // hard-light (šeď 128 = přesně zvolená barva), ořez. pic(adresa) = načtený obrázek, blank(w, h) = prázdné plátno.
    const paint = (ctx, layer, w, h, pic, blank) => {
        const mask = pic(layer.mask);
        const shade = layer.shade ? pic(layer.shade) : null;
        if (!mask || (layer.shade && !shade)) return;
        const [x, y, sx, sy] = layer.at || [0, 0, 1, 1];
        const el = blank(w, h);
        const g = el.getContext('2d');
        const put = (mode) => {
            g.globalCompositeOperation = mode;
            g.drawImage(mask, x * w, y * h, sx * w, sy * h);
            if (shade) g.drawImage(shade, 0, 0, w, h);
        };
        g.fillStyle = layer.color;
        g.fillRect(0, 0, w, h);
        put('hard-light');
        put('destination-in');
        ctx.drawImage(el, 0, 0);
    };
    return { EGGS, STD, OVAL, KREM, SIZE, STRETCH, LOM, OVAL_EGG, patternOf, samePattern, fitOf, fitBox, layersOf, ovalOf, isCream, lomOf, paint };
});
