// Hnízdo: nátěr realistického vejce (docs/sovicka/82-realisticka-vejce.md). Nabarvené vejce s c.re má vždy přesně obrys, velikost a místo
// přírodního vejce svého druhu, mění se jen barva a vzor. Kreslí se z přírodního obrázku (icons/hnizdo/vejce-prirodni-<druh>.webp: krémový
// okraj, obrys a scéna zůstávají) a na něj přijde barva v masce skořápky druhu (-skorapka, u vajec s vlastní kresbou pod vzor -podklad).
// Vzor je jeden pro všechny druhy (nater-<vzor>.webp): natáhne se na obdélník vejce druhu, vystínuje jeho skořápkou a ořízne se jí, takže
// nic nepřesáhne obrys. Masky, vzory i tabulku počítá scripts/vejce-nater.py (nový druh = pustit ho znovu, hlídá tests/nest-nater.test.js).
// Vejce bez c.re a super vzácná vejce tudy nejdou. Druh je jen v cestě obrázku, nikdy v textu.
// Nabídka v Tržnici (look { s, c, n: 1 }) se kreslí stejnými vrstvami na obecném oválném vejci: tvar nabídky nerozhoduje, po koupi má
// vejce obrys svého druhu.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestNater = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Rám obrázků vajec je 512 × 512. EGGS: obdélník skořápky uvnitř obrysu, obdélník celé samolepky a 1 = vejce má vlastní kresbu
    // (podklad pod vzor zvlášť). STD: obdélník vejce ve vrstvě vzoru. OVAL: skořápka obecného oválného vejce. KREM: druhy s krémovým
    // vejcem, na kterých krémový hladký nátěr není poznat (v návrzích zdarma se vynechá).
    // NATER-START (scripts/vejce-nater.py, neupravovat ručně)
    const EGGS = {
        agama: [123, 107, 387, 462, 123, 106, 388, 461, 0],
        alkoun: [145, 134, 368, 449, 132, 121, 380, 461, 1],
        americky: [126, 127, 386, 447, 111, 113, 400, 461, 0],
        ara: [138, 118, 374, 447, 124, 104, 388, 461, 0],
        barvirska: [129, 175, 383, 448, 116, 161, 396, 461, 1],
        belavy: [129, 129, 383, 448, 116, 116, 395, 461, 0],
        beruska: [186, 139, 326, 448, 174, 125, 338, 461, 1],
        blakiston: [127, 127, 385, 447, 113, 113, 399, 461, 0],
        bradaty: [124, 117, 388, 447, 111, 103, 401, 461, 0],
        brhlik: [137, 122, 376, 448, 123, 109, 389, 461, 1],
        brylaty: [137, 120, 375, 446, 122, 104, 390, 461, 0],
        cap: [129, 117, 383, 448, 116, 104, 396, 461, 0],
        cervenka: [129, 91, 383, 447, 115, 76, 397, 461, 1],
        cetie: [142, 133, 371, 447, 127, 118, 385, 461, 0],
        chameleon: [130, 111, 382, 448, 117, 97, 395, 461, 0],
        chobotnice: [199, 118, 314, 449, 187, 106, 325, 461, 0],
        drozd: [144, 134, 368, 449, 132, 120, 380, 461, 1],
        dudek: [147, 147, 365, 448, 134, 133, 378, 461, 0],
        dvoubarva: [129, 175, 383, 448, 116, 161, 396, 461, 1],
        emu: [143, 132, 370, 452, 132, 121, 380, 461, 1],
        gekon: [145, 105, 367, 462, 145, 105, 366, 461, 0],
        golias: [143, 133, 370, 448, 129, 120, 383, 461, 1],
        havran: [144, 134, 368, 449, 132, 121, 380, 461, 1],
        holub: [148, 162, 364, 448, 136, 149, 376, 461, 0],
        husa: [133, 105, 379, 448, 121, 92, 391, 461, 1],
        jesterka: [144, 142, 368, 446, 129, 127, 383, 461, 0],
        kachna: [140, 115, 373, 447, 126, 101, 386, 461, 0],
        kakadu: [130, 113, 382, 447, 116, 98, 396, 461, 0],
        kalous: [150, 153, 362, 448, 136, 139, 376, 461, 0],
        kareta: [128, 181, 384, 448, 115, 168, 397, 461, 0],
        kivi: [140, 141, 372, 448, 127, 128, 385, 461, 0],
        koi: [136, 161, 376, 444, 119, 144, 393, 461, 1],
        kolibrik: [168, 186, 345, 448, 154, 172, 358, 461, 0],
        konik: [163, 179, 349, 448, 148, 166, 364, 461, 1],
        kos: [136, 111, 376, 448, 123, 98, 389, 461, 1],
        krahujova: [149, 153, 363, 447, 134, 138, 377, 461, 0],
        kralici: [159, 186, 353, 447, 145, 172, 367, 461, 1],
        krkavec: [144, 134, 368, 449, 132, 121, 380, 461, 1],
        kulik: [144, 134, 368, 450, 132, 121, 380, 461, 1],
        kulisek: [138, 143, 374, 446, 123, 128, 389, 461, 0],
        labut: [131, 109, 381, 449, 119, 97, 393, 461, 0],
        lednacek: [148, 161, 364, 447, 134, 147, 378, 461, 0],
        mlok: [129, 175, 383, 448, 116, 161, 396, 461, 1],
        modrinka: [147, 147, 365, 448, 134, 133, 378, 461, 1],
        palena: [121, 85, 391, 449, 108, 72, 404, 461, 1],
        papuchalk: [125, 83, 388, 447, 111, 70, 401, 461, 1],
        parukarka: [147, 146, 365, 448, 134, 133, 378, 461, 1],
        pav: [129, 102, 383, 447, 116, 88, 396, 461, 1],
        pelikan: [131, 91, 381, 446, 117, 76, 396, 461, 0],
        penkava: [147, 146, 365, 448, 134, 133, 378, 461, 1],
        plamenak: [133, 104, 379, 446, 119, 89, 393, 461, 1],
        postolka: [123, 109, 389, 448, 110, 96, 402, 461, 1],
        pustik: [124, 121, 388, 447, 110, 107, 402, 461, 0],
        pustovka: [124, 87, 388, 448, 111, 74, 401, 461, 1],
        rohac: [142, 153, 370, 449, 130, 141, 382, 461, 1],
        rohatka: [129, 175, 383, 448, 116, 161, 396, 461, 1],
        rousny: [155, 185, 357, 448, 142, 171, 370, 461, 0],
        rumenice: [145, 160, 366, 448, 132, 147, 379, 461, 1],
        snek: [128, 188, 384, 448, 115, 175, 397, 461, 1],
        snezna: [136, 119, 376, 446, 121, 104, 390, 461, 1],
        sojka: [130, 99, 382, 448, 117, 86, 395, 461, 1],
        sokol: [144, 134, 368, 448, 132, 121, 380, 461, 1],
        stehlik: [147, 147, 365, 448, 134, 133, 378, 461, 1],
        straka: [144, 134, 368, 449, 132, 121, 380, 461, 1],
        strakapoud: [141, 124, 371, 447, 127, 109, 385, 461, 0],
        strasna: [129, 175, 384, 448, 116, 162, 396, 461, 1],
        svetluska: [141, 175, 371, 449, 129, 163, 383, 461, 0],
        sycek: [131, 129, 381, 447, 117, 115, 395, 461, 0],
        sykora: [153, 177, 359, 447, 140, 163, 372, 461, 1],
        tarantule: [118, 168, 393, 449, 106, 155, 405, 461, 1],
        tesarik: [183, 136, 330, 448, 170, 123, 342, 461, 1],
        tinama: [144, 133, 368, 449, 132, 121, 380, 461, 1],
        trojbarva: [129, 175, 383, 448, 116, 161, 396, 461, 1],
        trpaslici: [152, 181, 360, 446, 137, 166, 375, 461, 0],
        tukan: [136, 123, 376, 447, 122, 108, 390, 461, 0],
        uzovka: [142, 91, 370, 444, 126, 74, 386, 461, 1],
        varan: [148, 128, 364, 448, 135, 114, 377, 461, 0],
        vazka: [198, 118, 314, 450, 187, 106, 325, 461, 1],
        virginsky: [118, 91, 395, 446, 102, 76, 410, 461, 0],
        vlastovka: [147, 141, 365, 448, 134, 128, 378, 461, 1],
        vlha: [147, 147, 365, 448, 134, 133, 378, 461, 0],
        vlhovec: [144, 134, 368, 449, 132, 121, 380, 461, 1],
        vrabec: [141, 132, 372, 448, 128, 119, 385, 461, 1],
        vyr: [110, 80, 402, 448, 96, 67, 415, 461, 0],
        vyrecek: [145, 185, 367, 447, 131, 171, 381, 461, 0]
    };
    const STD = [72, 14, 440, 498];
    const OVAL = [121, 89, 391, 439];
    const KREM = ['agama', 'brylaty', 'chameleon', 'husa', 'jesterka', 'kareta', 'papuchalk', 'parukarka', 'pav', 'pustovka', 'snek', 'svetluska', 'tesarik', 'uzovka', 'varan', 'vyr'];
    // NATER-KONEC
    const SIZE = 512;
    // O kolik smí být vzor v jednom směru natažený víc než v druhém (puntíky zůstanou kulaté), zbytek ořízne skořápka
    const STRETCH = 1.06;
    // Zlom skořápky při líhnutí (scripts/hnizdo-art.py super_shell): zubatá čára v podílu výšky a šířky celé samolepky a mezera u hrany
    const LOM = { cut: 0.36, tooth: 0.045, teeth: 11, gap: 2.25 };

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
    // Vrstvy barvy na přírodním obrázku: [{ mask, color }] a u vzoru ještě { mask, color, shade, at } (vzor na místě at, stínovaný
    // a oříznutý skořápkou shade). colors = [barva skořápky, barva vzoru].
    const coatOf = (art, shell, box, s, colors) => [{ mask: shell, color: colors[0] },
        ...(patternOf(s) === 'hladke' ? [] : [{ mask: `${art}/nater-${patternOf(s)}.webp`, color: colors[1], shade: shell, at: fitBox(box) }])];
    const layersOf = (art, sp, s, colors) => coatOf(art, `${art}/vejce-prirodni-${sp}-${patternOf(s) !== 'hladke' && EGGS[sp][8] ? 'podklad' : 'skorapka'}.webp`, EGGS[sp], s, colors);
    // Totéž na obecném oválném vejci (nabídka v Tržnici)
    const OVAL_EGG = 'vejce-ovalne-hladke';
    const ovalOf = (art, s, colors) => coatOf(art, `${art}/${OVAL_EGG}-skorapka.webp`, OVAL, s, colors);
    const isCream = (sp) => KREM.includes(sp);
    // Výřez nátěru na skořápce po líhnutí (part 'spodni' / 'vicko'): body mnohoúhelníku v % rámu podle zubaté hrany zlomu
    const lomOf = (sp, part) => {
        const [x0, y0, x1, y1] = EGGS[sp].slice(4, 8);
        const down = part === 'spodni';
        const edge = Array.from({ length: LOM.teeth + 1 }, (_, k) => [x0 + ((x1 - x0) * k) / LOM.teeth, y0 + (y1 - y0) * (LOM.cut + (k % 2 ? LOM.tooth : -LOM.tooth)) + (down ? LOM.gap : -LOM.gap)]);
        const far = down ? SIZE : 0;
        return [[0, edge[0][1]], ...edge, [SIZE, edge[LOM.teeth][1]], [SIZE, far], [0, far]].map(point => point.map(v => Math.round((v / SIZE) * 1e4) / 100));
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
