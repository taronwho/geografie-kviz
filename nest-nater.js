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
        americky: [126, 125, 386, 444, 109, 107, 403, 461, 0],
        ara: [138, 114, 374, 444, 121, 97, 391, 461, 0],
        belavy: [129, 126, 383, 445, 114, 110, 398, 461, 0],
        blakiston: [127, 123, 385, 443, 109, 104, 403, 461, 0],
        bradaty: [124, 113, 388, 443, 107, 94, 405, 461, 0],
        brylaty: [137, 115, 375, 441, 118, 95, 395, 461, 0],
        cap: [129, 115, 383, 446, 114, 100, 398, 461, 0],
        chameleon: [130, 107, 382, 445, 113, 90, 399, 461, 0],
        husa: [133, 102, 379, 445, 118, 86, 395, 461, 1],
        jesterka: [144, 137, 368, 442, 125, 118, 387, 461, 0],
        kachna: [140, 113, 373, 445, 123, 96, 389, 461, 0],
        kakadu: [130, 109, 382, 443, 113, 90, 399, 461, 0],
        kalous: [150, 148, 362, 443, 132, 130, 380, 461, 0],
        kivi: [140, 137, 372, 443, 123, 119, 389, 461, 0],
        kolibrik: [168, 181, 345, 443, 150, 163, 362, 461, 0],
        kos: [136, 107, 376, 444, 119, 89, 393, 461, 1],
        krahujova: [149, 149, 363, 443, 131, 131, 381, 461, 0],
        kralici: [159, 183, 353, 444, 142, 165, 370, 461, 1],
        kulisek: [138, 138, 374, 442, 119, 119, 393, 461, 0],
        labut: [131, 106, 381, 446, 117, 91, 395, 461, 0],
        lednacek: [148, 156, 364, 442, 130, 137, 382, 461, 0],
        palena: [121, 79, 391, 442, 102, 59, 410, 461, 1],
        papuchalk: [124, 79, 388, 443, 107, 60, 405, 461, 1],
        pav: [129, 97, 383, 442, 111, 78, 401, 461, 0],
        pelikan: [131, 87, 381, 442, 113, 68, 399, 461, 0],
        plamenak: [133, 100, 379, 443, 115, 82, 397, 461, 1],
        pustik: [124, 118, 388, 444, 108, 101, 404, 461, 0],
        pustovka: [124, 84, 388, 444, 107, 66, 405, 461, 1],
        rousny: [155, 183, 357, 446, 140, 167, 372, 461, 0],
        snezna: [136, 116, 376, 443, 118, 98, 394, 461, 1],
        sycek: [131, 125, 381, 443, 113, 106, 399, 461, 0],
        sykora: [153, 173, 359, 443, 135, 154, 377, 461, 1],
        trpaslici: [152, 177, 360, 442, 134, 158, 379, 461, 0],
        tukan: [136, 119, 376, 443, 119, 101, 393, 461, 0],
        uzovka: [142, 91, 370, 444, 126, 74, 386, 461, 1],
        varan: [148, 124, 364, 444, 131, 106, 381, 461, 0],
        virginsky: [118, 86, 395, 441, 98, 66, 414, 461, 0],
        vlastovka: [147, 136, 365, 444, 130, 119, 382, 461, 1],
        vrabec: [141, 130, 372, 446, 125, 114, 387, 461, 1],
        vyr: [110, 75, 402, 442, 91, 55, 421, 461, 0],
        vyrecek: [145, 181, 367, 443, 127, 163, 385, 461, 0]
    };
    const STD = [72, 14, 440, 498];
    const OVAL = [121, 89, 391, 439];
    const KREM = ['brylaty', 'chameleon', 'husa', 'jesterka', 'papuchalk', 'pav', 'pustovka', 'uzovka', 'varan', 'vyr'];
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
