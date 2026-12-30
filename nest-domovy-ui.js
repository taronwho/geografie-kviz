// Hnízdo: speciální domovy na obrazovce (docs/sovicka/72-specialni-domovy.md), část ovladače nest-ui.js. Živé prostředí domova
// podle jeho obrázků (paprsky, světlušky, jiskry, vlnky, pyl, sníh, třpyt, mlha, kapky, bublinky, záře), přední okraj pelíšku a místa ozdob
// (docs/obrazky/87-specialni-domovy.md), prázdný domov, cedulky
// míst (s mnoha místy jen ty nejdůležitější a okno Všechna místa), přestěhování hosta mezi hnízdem a domovem a novinka o stěhování.
// Pohyb je jen v třídách src/input.css (.hn-dm-*), při „omezit pohyb“ stojí; polohy přes data-at a CSSOM (placeScene), žádné
// inline styly. Statické části (prostředí, přední okraj, výzdoba) volá nest-ui.js přímo, zbytek create(ctx) z createController.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDomovyUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Domovy = typeof module === 'object' && module.exports ? require('./nest-domovy.js') : root.MudrlantNestDomovy;
    const { DOMOVY } = Domovy;

    // --- Živé prostředí domova podle obrázků (návrh v docs/obrazky/87-specialni-domovy.md, tabulka Animace) ---
    // Druh → třída CSS a jestli jde o plochu (x, y, šířka, výška) nebo tečky (x, y), vše v souřadnicích pozadí (0–1). Pohyb je jen
    // v src/input.css a stojí při „omezit pohyb“. Ze stejných tříd jako dub: paprsky, prach, světlušky, třpyt (hvězdy) a záře lampy.
    const AMB = {
        ray: { cls: 'hn-ray', box: true },          // sluneční paprsky (pulzují)
        moon: { cls: 'hn-moonlight', box: true },   // měsíční svit (dýchá)
        glow: { cls: 'hn-glow hn-flicker', box: true }, // teplá záře ohně, lávy, lampy či lampionu (mihotá se)
        crystal: { cls: 'hn-dm-crystal', box: true }, // studená záře krystalů (pomalu pulzuje)
        mist: { cls: 'hn-dm-mist', box: true },     // mlha a mraky (plují do strany)
        ripple: { cls: 'hn-dm-ripple', box: true }, // místa kapek na hladině (neviditelné značky, vlny kreslí nest-voda.js)
        mote: { cls: 'hn-mote' },                   // zrnka prachu ve světle
        firefly: { cls: 'hn-firefly' },             // světlušky
        glint: { cls: 'hn-star' },                  // třpyt vody, ledu, mincí (za soumraku teplý)
        ember: { cls: 'hn-dm-ember' },              // jiskry stoupají a hasnou
        pollen: { cls: 'hn-dm-pollen' },            // pyl, chmýří a lístky ve vzduchu
        snow: { cls: 'hn-snih', box: true },        // padající sníh (plátno přes celou scénu, kreslí nest-snih.js)
        drop: { cls: 'hn-dm-drop' },                // kapky z listů
        bubble: { cls: 'hn-dm-bubble' }             // bublinky stoupají ode dna (podvodní zahrada)
    };
    const AMB_TYPES = Object.keys(AMB);
    const TODS = ['den', 'soumrak', 'noc'];
    // Domov → vrstvy [druh, polohy, denní doby (mezerou oddělené, bez nich celý den)]. Jen to, co jde jednoduše a bez přeplácání:
    // houpání trávy, vlající prapory, točící se kola, polární záře a tetelení vzduchu zatím ne (na později).
    const SCENE = {
        pravek: [['ray', [[0.2, 0, 0.4, 0.4]], 'den'], ['mote', [[0.3, 0.2], [0.42, 0.3], [0.5, 0.14], [0.36, 0.36]], 'den'],
            ['glint', [[0.93, 0.3], [0.96, 0.34], [0.94, 0.37]], 'den soumrak'],
            ['firefly', [[0.14, 0.56], [0.3, 0.66], [0.7, 0.64], [0.86, 0.54], [0.5, 0.7]], 'soumrak noc']],
        jezirko: [['ripple', [[0.12, 0.66, 0.16, 0.022], [0.47, 0.85, 0.18, 0.026], [0.3, 0.77, 0.15, 0.02], [0.08, 0.82, 0.16, 0.024], [0.22, 0.9, 0.18, 0.026], [0.58, 0.78, 0.12, 0.018], [0.02, 0.55, 0.12, 0.016]]],
            ['glint', [[0.1, 0.6], [0.88, 0.64], [0.2, 0.86], [0.78, 0.9], [0.5, 0.94]]],
            ['firefly', [[0.5, 0.3], [0.66, 0.38], [0.82, 0.28], [0.74, 0.42]], 'soumrak noc']],
        prales: [['ray', [[0.3, 0, 0.3, 0.4]], 'den'], ['drop', [[0.82, 0.3], [0.88, 0.36], [0.93, 0.32], [0.85, 0.42]]],
            ['mist', [[-0.1, 0.32, 0.6, 0.1], [0.5, 0.42, 0.6, 0.1]]]],
        zidka: [['pollen', [[0.08, 0.5], [0.18, 0.62], [0.1, 0.78], [0.22, 0.86]], 'den soumrak'],
            ['mist', [[0.5, 0.02, 0.5, 0.08], [0.62, 0.08, 0.4, 0.06]]], ['firefly', [[0.12, 0.6], [0.84, 0.5], [0.2, 0.82]], 'noc']],
        dvorek: [['ray', [[0.08, 0.2, 0.4, 0.42]], 'den soumrak'], ['moon', [[0.08, 0.2, 0.4, 0.42]], 'noc'],
            ['mote', [[0.18, 0.28], [0.26, 0.36], [0.32, 0.44], [0.38, 0.52], [0.22, 0.46]]]],
        louka: [['pollen', [[0.24, 0.2], [0.4, 0.3], [0.6, 0.18], [0.78, 0.36], [0.5, 0.44], [0.86, 0.24]], 'den soumrak'],
            ['firefly', [[0.2, 0.5], [0.4, 0.4], [0.7, 0.46], [0.84, 0.36]], 'noc']],
        dilna: [['glow', [[0.22, 0.28, 0.16, 0.1]]], ['mote', [[0.28, 0.4], [0.32, 0.46], [0.36, 0.52], [0.3, 0.5]]]],
        hrad: [['pollen', [[0.56, 0.16], [0.7, 0.26], [0.86, 0.2], [0.62, 0.4], [0.92, 0.44]], 'den soumrak'],
            ['mist', [[0.5, 0.06, 0.5, 0.1], [0.6, 0.24, 0.45, 0.08]]], ['glint', [[0.08, 0.06], [0.3, 0.12], [0.86, 0.04]], 'noc']],
        sopka: [['ember', [[0.38, 0.6], [0.45, 0.62], [0.52, 0.6], [0.58, 0.63], [0.63, 0.6], [0.48, 0.64]]],
            ['glow', [[0.02, 0.27, 0.2, 0.16], [0.32, 0.25, 0.2, 0.1], [0.8, 0.3, 0.15, 0.15]]]],
        sluj: [['glint', [[0.34, 0.56], [0.46, 0.6], [0.58, 0.55], [0.7, 0.62], [0.52, 0.65], [0.76, 0.57]]],
            ['crystal', [[0.52, 0.18, 0.1, 0.1], [0.63, 0.25, 0.12, 0.1], [0, 0.7, 0.15, 0.12], [0.7, 0.82, 0.1, 0.06]]],
            ['ray', [[0.08, 0, 0.34, 0.16]], 'den']],
        oaza: [['glint', [[0.88, 0.49], [0.94, 0.52], [0.97, 0.5]]], ['mote', [[0.04, 0.42], [0.12, 0.44], [0.2, 0.41], [0.27, 0.46]], 'den soumrak'],
            ['glint', [[0.12, 0.06], [0.34, 0.14], [0.6, 0.05], [0.82, 0.12]], 'noc']],
        laguna: [['ripple', [[0.04, 0.4, 0.2, 0.02], [0.48, 0.35, 0.14, 0.014], [0.24, 0.3, 0.12, 0.012], [0.08, 0.34, 0.12, 0.014], [0.3, 0.385, 0.14, 0.016], [0.7, 0.34, 0.12, 0.012]]],
            ['glint', [[0.1, 0.2], [0.3, 0.26], [0.5, 0.18], [0.7, 0.3], [0.86, 0.22]]]],
        kra: [['snow', [[0, 0, 1, 1]]],
            ['glint', [[0.24, 0.56], [0.4, 0.66], [0.62, 0.62], [0.76, 0.54]]]],
        utes: [['mist', [[0.66, 0.08, 0.4, 0.1], [0.7, 0.28, 0.35, 0.08]]], ['glint', [[0.78, 0.18], [0.88, 0.3], [0.94, 0.12]]]],
        nebesa: [['mist', [[-0.1, 0.28, 0.55, 0.1], [0.55, 0.4, 0.55, 0.12], [0.1, 0.5, 0.5, 0.08]]],
            ['glow', [[0.02, 0.13, 0.08, 0.05], [0.72, 0.23, 0.08, 0.05], [0.92, 0.03, 0.07, 0.04]], 'soumrak noc']],
        lotos: [['ripple', [[0.18, 0.62, 0.16, 0.022], [0.56, 0.635, 0.12, 0.02], [0.36, 0.665, 0.12, 0.02], [0.44, 0.63, 0.1, 0.016]]],
            ['glint', [[0.12, 0.62], [0.86, 0.66], [0.2, 0.88], [0.74, 0.9]]],
            ['glow', [[0.6, 0.2, 0.08, 0.05], [0.78, 0.28, 0.08, 0.05]], 'soumrak noc']],
        nora: [['crystal', [[0, 0.5, 0.15, 0.1], [0.2, 0.45, 0.1, 0.1], [0.75, 0.45, 0.15, 0.15], [0.7, 0.75, 0.15, 0.1]]],
            ['pollen', [[0.07, 0.38], [0.11, 0.42], [0.14, 0.37]]], ['ray', [[0.68, 0.14, 0.28, 0.22]], 'den']],
        ohen: [['glow', [[0.36, 0.52, 0.24, 0.08]]], ['ember', [[0.32, 0.56], [0.42, 0.58], [0.5, 0.55], [0.6, 0.57], [0.68, 0.55], [0.46, 0.6]]],
            ['mist', [[-0.15, 0.4, 0.4, 0.12], [0.75, 0.55, 0.4, 0.12]]]],
        stit: [['mist', [[0.1, 0.7, 0.6, 0.12], [0.4, 0.84, 0.6, 0.12], [-0.05, 0.06, 0.35, 0.08]]],
            ['glint', [[0.2, 0.08], [0.5, 0.04], [0.76, 0.12]], 'noc']],
        horska: [['pollen', [[0.1, 0.3], [0.3, 0.4], [0.55, 0.28], [0.75, 0.45], [0.9, 0.34], [0.2, 0.55]], 'den soumrak'],
            ['firefly', [[0.16, 0.52], [0.8, 0.5], [0.5, 0.4]], 'noc']],
        savana: [['mote', [[0.2, 0.48], [0.4, 0.52], [0.7, 0.5], [0.85, 0.56]], 'den soumrak'],
            ['glint', [[0.1, 0.06], [0.3, 0.14], [0.55, 0.04], [0.72, 0.18], [0.9, 0.08], [0.42, 0.24]], 'noc']],
        potok: [['glint', [[0.08, 0.5], [0.22, 0.62], [0.34, 0.46], [0.16, 0.8], [0.46, 0.9], [0.7, 0.84], [0.84, 0.94]]],
            ['ripple', [[0.06, 0.74, 0.16, 0.022], [0.41, 0.86, 0.18, 0.024], [0.26, 0.73, 0.14, 0.02], [0.3, 0.8, 0.14, 0.02]]],
            ['firefly', [[0.56, 0.44], [0.7, 0.52], [0.84, 0.46], [0.92, 0.56]], 'soumrak noc']],
        kmen: [['ray', [[0, 0, 0.4, 0.42]], 'den'], ['mote', [[0.12, 0.22], [0.2, 0.3], [0.28, 0.16], [0.16, 0.4], [0.34, 0.26]], 'den soumrak'],
            ['moon', [[0.5, 0, 0.5, 0.45]], 'noc'],
            ['firefly', [[0.1, 0.55], [0.88, 0.5], [0.12, 0.78], [0.9, 0.74], [0.52, 0.2]], 'soumrak noc']],
        haj: [['ray', [[0.02, 0, 0.42, 0.4]], 'den'], ['mote', [[0.14, 0.2], [0.26, 0.28], [0.36, 0.18], [0.2, 0.38], [0.44, 0.32]], 'den soumrak'],
            ['pollen', [[0.5, 0.44], [0.7, 0.4], [0.86, 0.5]], 'den'], ['mist', [[0.15, 0.34, 0.5, 0.08], [0.5, 0.38, 0.45, 0.07]], 'soumrak'],
            ['moon', [[0.5, 0, 0.5, 0.45]], 'noc'], ['glint', [[0.28, 0.1], [0.36, 0.2], [0.3, 0.27]], 'noc'],
            ['firefly', [[0.5, 0.46], [0.72, 0.43], [0.1, 0.62], [0.92, 0.64]], 'noc']],
        usvit: [['ray', [[-0.05, 0, 0.45, 0.34]], 'den'], ['mist', [[-0.12, 0.36, 0.6, 0.09], [0.1, 0.44, 0.5, 0.08], [-0.1, 0.52, 0.4, 0.07]]],
            ['mote', [[0.14, 0.2], [0.28, 0.3], [0.4, 0.22], [0.2, 0.42]], 'den soumrak'], ['glint', [[0.36, 0.26], [0.63, 0.24], [0.5, 0.29]], 'den soumrak'],
            ['glint', [[0.08, 0.14], [0.3, 0.2], [0.5, 0.17], [0.7, 0.21], [0.2, 0.05]], 'noc']],
        vcelin: [['ray', [[0, 0, 0.42, 0.4]], 'den'], ['pollen', [[0.14, 0.42], [0.36, 0.38], [0.6, 0.44], [0.8, 0.5], [0.22, 0.56], [0.9, 0.36]], 'den soumrak'],
            ['glow', [[0.6, 0.77, 0.2, 0.11]], 'soumrak noc'], ['glint', [[0.64, 0.82], [0.72, 0.85]], 'den soumrak'], ['moon', [[0.1, 0, 0.5, 0.45]], 'noc'],
            ['glint', [[0.2, 0.05], [0.28, 0.1], [0.4, 0.13]], 'noc'], ['firefly', [[0.1, 0.55], [0.3, 0.5], [0.7, 0.52], [0.92, 0.6], [0.24, 0.76], [0.5, 0.84]], 'soumrak noc']],
        jezero: [['mist', [[-0.1, 0.34, 0.6, 0.06], [0.3, 0.37, 0.5, 0.05], [-0.05, 0.42, 0.4, 0.05]]], ['ray', [[0, 0, 0.45, 0.3]], 'den'],
            ['ripple', [[0.04, 0.84, 0.2, 0.024], [0.34, 0.91, 0.2, 0.026], [0.08, 0.92, 0.16, 0.022], [0.44, 0.83, 0.14, 0.02], [0.58, 0.95, 0.16, 0.02], [0.4, 0.42, 0.1, 0.012]]], ['glint', [[0.1, 0.8], [0.3, 0.88], [0.5, 0.95], [0.16, 0.44]]],
            ['moon', [[0.55, 0, 0.45, 0.4]], 'noc'], ['glint', [[0.08, 0.06], [0.24, 0.13], [0.42, 0.05], [0.58, 0.15]], 'noc']],
        paseka: [['ray', [[0.2, 0, 0.5, 0.46]], 'den soumrak'], ['pollen', [[0.26, 0.3], [0.44, 0.38], [0.6, 0.28], [0.74, 0.44], [0.34, 0.48]], 'den soumrak'],
            ['glint', [[0.4, 0.2], [0.55, 0.34], [0.3, 0.42], [0.82, 0.8]]], ['moon', [[0.4, 0, 0.5, 0.45]], 'noc'],
            ['firefly', [[0.12, 0.6], [0.3, 0.44], [0.62, 0.42], [0.9, 0.62], [0.2, 0.78], [0.7, 0.88]], 'soumrak noc']],
        svatyne: [['ray', [[0.24, 0, 0.48, 0.44]], 'den'], ['pollen', [[0.18, 0.26], [0.38, 0.34], [0.66, 0.24], [0.82, 0.36], [0.5, 0.44]], 'den soumrak'],
            ['glow', [[0.0, 0.42, 0.14, 0.12]], 'soumrak noc'], ['moon', [[0.35, 0, 0.5, 0.44]], 'noc'],
            ['firefly', [[0.16, 0.54], [0.34, 0.46], [0.74, 0.48], [0.88, 0.58], [0.26, 0.74]], 'soumrak noc']],
        // Pod hladinou: paprsky shora, bublinky ode dna mezi kameny a zrnka ve světle paprsků, odlesky na hladině
        tun: [['ray', [[0.28, 0.1, 0.3, 0.4], [0.54, 0.08, 0.24, 0.38]], 'den soumrak'], ['moon', [[0.26, 0, 0.56, 0.5]], 'noc'],
            ['bubble', [[0.21, 0.57], [0.13, 0.73], [0.83, 0.58], [0.92, 0.72], [0.31, 0.5], [0.7, 0.49]]],
            ['mote', [[0.36, 0.4], [0.45, 0.3], [0.52, 0.24], [0.62, 0.34], [0.68, 0.26]], 'den soumrak'],
            ['glint', [[0.54, 0.06], [0.74, 0.12], [0.6, 0.18], [0.36, 0.17]]]],
        // Tundra: mlha nad plání, odlesky na jezírku, chmýří suchopýru ve vzduchu, v noci hvězdy (polární záře je v obrázku)
        tundra: [['mist', [[-0.15, 0.355, 0.6, 0.05], [0.45, 0.42, 0.65, 0.05]]], ['glint', [[0.22, 0.396], [0.31, 0.39], [0.4, 0.4], [0.49, 0.393]], 'den soumrak'],
            ['pollen', [[0.08, 0.52], [0.16, 0.44], [0.3, 0.34], [0.72, 0.46], [0.9, 0.6]], 'den soumrak'],
            ['glint', [[0.12, 0.215], [0.28, 0.25], [0.44, 0.2], [0.6, 0.235], [0.78, 0.21], [0.93, 0.25], [0.2, 0.1], [0.54, 0.08], [0.8, 0.12]], 'noc']],
        // Novozélandský les: paprsky mezi kmeny, mlha u kořenů a kapky z listů stromových kapradin (světlušky na Zélandu nejsou)
        zeland: [['ray', [[0.12, 0, 0.44, 0.36]], 'den soumrak'], ['moon', [[0.05, 0, 0.55, 0.42]], 'noc'],
            ['mist', [[-0.15, 0.3, 0.5, 0.08], [0.62, 0.34, 0.5, 0.08], [-0.05, 0.75, 0.6, 0.06]]], ['drop', [[0.26, 0.19], [0.14, 0.24], [0.74, 0.2], [0.88, 0.26]]],
            ['mote', [[0.24, 0.22], [0.32, 0.28], [0.4, 0.2], [0.2, 0.32]], 'den soumrak'], ['glint', [[0.17, 0.42], [0.83, 0.44], [0.9, 0.7]], 'noc']],
        // Hnízdo ve větvích: slunce mezi listím, chmýří ve větru nad krajinou, v noci hvězdy a světlušky dole mezi větvemi
        koruna: [['ray', [[0.14, 0, 0.42, 0.36]], 'den soumrak'], ['moon', [[0.3, 0, 0.5, 0.42]], 'noc'],
            ['pollen', [[0.3, 0.3], [0.5, 0.24], [0.68, 0.34], [0.82, 0.27], [0.44, 0.38]], 'den soumrak'], ['mist', [[0.1, 0.27, 0.6, 0.05], [0.45, 0.33, 0.5, 0.05]]],
            ['glint', [[0.42, 0.08], [0.56, 0.05], [0.6, 0.13], [0.47, 0.16]], 'noc'], ['firefly', [[0.1, 0.86], [0.24, 0.93], [0.86, 0.84], [0.93, 0.72]], 'soumrak noc']],
        // Bažina: slunce skrz listí platanu, mlha nad rákosem, pramen mezi kořeny, kruhy na vodě a v noci světlušky
        bazina: [['ray', [[0.1, 0, 0.5, 0.36]], 'den soumrak'], ['moon', [[0.05, 0, 0.5, 0.4]], 'noc'],
            ['mist', [[-0.15, 0.2, 0.6, 0.06], [0.1, 0.25, 0.5, 0.05], [-0.1, 0.36, 0.5, 0.05]]],
            ['glint', [[0.75, 0.355], [0.73, 0.385], [0.7, 0.41], [0.34, 0.42], [0.46, 0.39]]], ['ripple', [[0.36, 0.41, 0.12, 0.016], [0.24, 0.84, 0.18, 0.024], [0.6, 0.78, 0.18, 0.024], [0.34, 0.9, 0.16, 0.022], [0.55, 0.88, 0.16, 0.022], [0.3, 0.455, 0.1, 0.014]]],
            ['pollen', [[0.12, 0.3], [0.34, 0.26], [0.52, 0.32], [0.88, 0.44]], 'den soumrak'],
            ['glint', [[0.08, 0.06], [0.2, 0.12], [0.3, 0.04]], 'noc'], ['firefly', [[0.1, 0.34], [0.22, 0.44], [0.46, 0.35], [0.9, 0.48], [0.08, 0.74], [0.84, 0.8]], 'soumrak noc']],
        // Sad: slunce mezi jabloněmi, chmýří nad trávou, odlesky na jablkách a v noci světlušky v trávě
        sad: [['ray', [[0.28, 0, 0.44, 0.4]], 'den soumrak'], ['moon', [[0.25, 0, 0.5, 0.42]], 'noc'],
            ['pollen', [[0.16, 0.36], [0.36, 0.3], [0.52, 0.4], [0.7, 0.34], [0.9, 0.46]], 'den soumrak'],
            ['glint', [[0.04, 0.125], [0.77, 0.055], [0.96, 0.115], [0.81, 0.215], [0.15, 0.835], [0.88, 0.91]]],
            ['glint', [[0.42, 0.05], [0.48, 0.13], [0.4, 0.2]], 'noc'], ['firefly', [[0.12, 0.7], [0.3, 0.46], [0.56, 0.44], [0.92, 0.56], [0.3, 0.8], [0.7, 0.76]], 'soumrak noc']],
        // Vodopád: vodní tříšť nad hladinou, kapky u paty vodopádu a kruhy kolem ostrůvku
        vodopad: [['mist', [[0.2, 0.41, 0.5, 0.07], [0.35, 0.36, 0.45, 0.06], [-0.1, 0.45, 0.5, 0.05]]], ['ray', [[0.3, 0, 0.42, 0.34]], 'den soumrak'], ['moon', [[0.3, 0, 0.45, 0.34]], 'noc'],
            ['glint', [[0.49, 0.26], [0.54, 0.31], [0.58, 0.28], [0.51, 0.37], [0.6, 0.41]]],
            ['ripple', [[0.42, 0.485, 0.2, 0.02], [0.05, 0.71, 0.18, 0.024], [0.73, 0.745, 0.14, 0.02], [0.4, 0.82, 0.2, 0.026], [0.24, 0.87, 0.14, 0.02], [0.62, 0.86, 0.14, 0.02], [0.46, 0.91, 0.16, 0.022], [0.12, 0.54, 0.12, 0.014], [0.7, 0.53, 0.12, 0.014]]],
            ['glint', [[0.44, 0.05], [0.56, 0.08], [0.5, 0.14]], 'noc']],
        // Ostrovní les: slunce mezi listím, odlesky na laguně, prach nad pískem a v noci hvězdy nad horou
        mauricius: [['ray', [[0.3, 0, 0.42, 0.36]], 'den soumrak'], ['moon', [[0.3, 0, 0.45, 0.36]], 'noc'],
            ['glint', [[0.4, 0.38], [0.5, 0.4], [0.6, 0.37], [0.66, 0.42]]], ['mote', [[0.3, 0.46], [0.46, 0.42], [0.62, 0.47], [0.74, 0.4]], 'den soumrak'],
            ['glint', [[0.44, 0.06], [0.54, 0.12], [0.48, 0.2], [0.62, 0.17]], 'noc']],
        // Hvězdný kruh: mraky pod vrcholem, odlesky souhvězdí na kamenech a v noci hvězdy
        hvezdnykruh: [['mist', [[-0.1, 0.3, 0.6, 0.06], [0.45, 0.33, 0.6, 0.06], [0.1, 0.37, 0.5, 0.05]]], ['ray', [[0.3, 0, 0.42, 0.34]], 'den soumrak'], ['moon', [[0.3, 0, 0.45, 0.34]], 'noc'],
            ['glint', [[0.1, 0.36], [0.05, 0.42], [0.92, 0.36], [0.96, 0.43], [0.82, 0.41], [0.07, 0.73]]], ['pollen', [[0.2, 0.5], [0.4, 0.42], [0.66, 0.48], [0.84, 0.55]], 'den soumrak'],
            ['glint', [[0.14, 0.06], [0.32, 0.12], [0.5, 0.05], [0.68, 0.1], [0.86, 0.06], [0.42, 0.18]], 'noc']],
        // První pahorek: mlha na obzoru, odlesky a kruhy na vodě, v noci hvězdy
        pahorek: [['mist', [[-0.1, 0.33, 0.6, 0.05], [0.45, 0.35, 0.6, 0.05]]], ['ray', [[0.3, 0, 0.42, 0.34]], 'den soumrak'], ['moon', [[0.3, 0, 0.45, 0.34]], 'noc'],
            ['glint', [[0.3, 0.42], [0.46, 0.45], [0.6, 0.41], [0.7, 0.47], [0.4, 0.5]]], ['ripple', [[0.36, 0.47, 0.2, 0.02], [0.24, 0.435, 0.12, 0.014], [0.45, 0.93, 0.2, 0.026], [0.58, 0.43, 0.12, 0.014], [0.3, 0.52, 0.12, 0.016], [0.6, 0.5, 0.12, 0.016]]],
            ['glint', [[0.16, 0.07], [0.34, 0.12], [0.52, 0.05], [0.7, 0.1], [0.86, 0.07], [0.44, 0.19]], 'noc']],
        // Zlaté duny: slunce, zrnka písku ve větru, odlesky zlatých žilek a v noci hvězdy
        duny: [['ray', [[0.3, 0, 0.42, 0.34]], 'den soumrak'], ['moon', [[0.3, 0, 0.45, 0.26]], 'noc'],
            ['mote', [[0.24, 0.42], [0.4, 0.38], [0.56, 0.44], [0.7, 0.4], [0.84, 0.72]]], ['glint', [[0.05, 0.39], [0.93, 0.47], [0.2, 0.505], [0.1, 0.585], [0.79, 0.635], [0.67, 0.85]]],
            ['glint', [[0.14, 0.06], [0.32, 0.12], [0.5, 0.05], [0.66, 0.14], [0.86, 0.07], [0.4, 0.19]], 'noc']],
        // Čtyřlístková louka: slunce, pyl nad jetelem, záře lampionů večer a v noci a jiskry ohňostroje
        ctyrlistky: [['ray', [[0.3, 0, 0.42, 0.34]], 'den'], ['pollen', [[0.18, 0.52], [0.36, 0.44], [0.62, 0.47], [0.82, 0.54]], 'den soumrak'],
            ['glint', [[0.155, 0.845], [0.21, 0.9], [0.86, 0.4], [0.1, 0.37]], 'den soumrak'],
            ['glint', [[0.31, 0.16], [0.36, 0.13], [0.5, 0.21], [0.56, 0.24], [0.7, 0.15], [0.76, 0.19]], 'noc']],
        // Obsidiánová jeskyně: světlo a měsíc ve vchodu, jiskřičky nad lávou, odlesky na černých kamenech a v noci hvězdy
        obsidian: [['ray', [[0.36, 0.18, 0.48, 0.32]], 'den soumrak'], ['moon', [[0.4, 0.18, 0.44, 0.28]], 'noc'],
            ['mote', [[0.36, 0.46], [0.46, 0.43], [0.56, 0.45], [0.64, 0.41], [0.52, 0.39]]],
            ['glint', [[0.15, 0.24], [0.24, 0.33], [0.05, 0.36], [0.92, 0.27], [0.8, 0.36], [0.86, 0.17], [0.28, 0.13], [0.97, 0.62]]],
            ['glint', [[0.48, 0.25], [0.56, 0.21], [0.66, 0.24], [0.75, 0.22]], 'noc']],
        // Vyhřáté skály: slunce, prach ve vzduchu, v noci hvězdy
        skaly: [['ray', [[0.3, 0, 0.42, 0.34]], 'den'], ['ray', [[0.3, 0.1, 0.42, 0.32]], 'soumrak'], ['pollen', [[0.18, 0.5], [0.36, 0.42], [0.62, 0.45], [0.82, 0.5]], 'den soumrak'],
            ['glint', [[0.12, 0.06], [0.3, 0.12], [0.48, 0.05], [0.66, 0.13], [0.86, 0.08]], 'noc']],
        // Tajemné hnízdo (oddíl 109): mlha při zemi, světlo shora a pár jiskřiček nad mechem
        tajne: [['mist', [[-0.12, 0.46, 0.55, 0.09], [0.55, 0.5, 0.55, 0.09], [0.05, 0.74, 0.6, 0.08]]],
            ['ray', [[0.3, 0, 0.4, 0.42]], 'den'], ['moon', [[0.3, 0, 0.4, 0.42]], 'noc'],
            ['mote', [[0.42, 0.36], [0.56, 0.3], [0.5, 0.43], [0.64, 0.4], [0.36, 0.45]], 'den soumrak'],
            ['glint', [[0.4, 0.4], [0.6, 0.36], [0.5, 0.3], [0.32, 0.48], [0.68, 0.47]]]],
        // Tajemná tůňka: mlha nad hladinou, kruhy na vodě a světlo shora
        tunka: [['mist', [[-0.12, 0.42, 0.55, 0.09], [0.55, 0.46, 0.55, 0.09]]], ['ripple', [[0.1, 0.58, 0.16, 0.022], [0.705, 0.595, 0.15, 0.022], [0.24, 0.51, 0.12, 0.016], [0.62, 0.51, 0.12, 0.016], [0.3, 0.655, 0.12, 0.016], [0.56, 0.66, 0.12, 0.016]]],
            ['ray', [[0.3, 0, 0.4, 0.42]], 'den'], ['moon', [[0.3, 0, 0.4, 0.42]], 'noc'],
            ['glint', [[0.4, 0.4], [0.6, 0.36], [0.5, 0.3], [0.32, 0.48], [0.68, 0.47]]]]
    };
    const layersOf = (place, tod) => (SCENE[Domovy.artKey(place)] || []).filter(([, , tods]) => !tods || tods.split(' ').includes(tod));
    // at = pomocník nest-ui.js (data-at="x,y,w,h"), vrstvu usadí fitScene a placeScene jako ostatní prostředí
    const sceneHtml = (place, tod, at) => {
        if (!DOMOVY[place] && !Domovy.isTajne(place)) return '';
        const layers = layersOf(place, tod);
        const parts = layers.map(([type, list]) => {
            if (type === 'snow') return `<canvas class="${AMB.snow.cls} absolute inset-0 h-full w-full"></canvas>`;
            const cls = type === 'glint' && tod === 'soumrak' ? 'hn-star hn-star-warm' : AMB[type].cls;
            return list.map((p, i) => `<span class="${cls} hn-a${i % 6} absolute" ${at(...p)}></span>`).join('');
        });
        return `<div data-nest-scene="${place}-${tod}" data-domov-amb="${[...new Set(layers.map(([type]) => type))].join(' ')}" aria-hidden="true" class="hn-amb pointer-events-none absolute left-0 top-0 h-full w-full">${parts.join('')}</div>`;
    };
    // --- Přední okraj pelíšku (docs/obrazky/87-specialni-domovy.md, scripts/hnizdo-art.py domov_box) ---
    // Vrstva domov-<id>-<doba>-predek.webp je výřez pozadí x0, y0, x1, y1 v pixelech pozadí 1080 × 1912, průhledný nad hranou
    // pelíšku; klade se přes tvora jako krmitko-<doba>-predek.webp. Rozměr souboru je x1 − x0 × y1 − y0 (hlídá tests/hnizdo-art.test.js).
    // Soubor pozadí má rozlišení zdroje 768 × 1360 ve stejném poměru stran, polohy se dál počítají v pixelech 1080 × 1912.
    const BG = { w: 1080, h: 1912 };
    const FRONT_PX = {
        pravek: [190, 1142, 900, 1330], jezirko: [300, 1169, 862, 1260], prales: [250, 1125, 830, 1260], zidka: [250, 1016, 940, 1260],
        dvorek: [250, 1135, 795, 1295], louka: [160, 1242, 960, 1300], dilna: [250, 1158, 832, 1260], hrad: [285, 1112, 800, 1260],
        sopka: [300, 1141, 780, 1300], sluj: [240, 1154, 845, 1280], oaza: [210, 1148, 880, 1350], laguna: [180, 1163, 865, 1350],
        kra: [180, 1213, 900, 1260], utes: [290, 1097, 810, 1270], nebesa: [160, 1142, 940, 1330], lotos: [345, 1077, 760, 1260],
        nora: [170, 1125, 910, 1300], ohen: [200, 1120, 905, 1330], stit: [210, 1135, 875, 1330], horska: [150, 1063, 950, 1300],
        savana: [280, 1140, 810, 1290], potok: [330, 1135, 850, 1280], kmen: [183, 1136, 895, 1300],
        haj: [130, 1183, 945, 1350], usvit: [160, 1103, 945, 1350], vcelin: [285, 1125, 810, 1330], jezero: [190, 1136, 935, 1350], paseka: [225, 1125, 870, 1350], svatyne: [168, 1140, 960, 1350],
        tun: [238, 1186, 866, 1350], tundra: [198, 1083, 878, 1350], zeland: [188, 1122, 908, 1350], koruna: [196, 1069, 888, 1350], bazina: [110, 1121, 975, 1350],
        sad: [138, 1147, 930, 1350], vodopad: [198, 1162, 885, 1350], mauricius: [138, 1142, 930, 1350], hvezdnykruh: [133, 1162, 938, 1350], pahorek: [168, 1160, 910, 1350], duny: [140, 1148, 915, 1350], ctyrlistky: [195, 1146, 905, 1350], obsidian: [96, 1087, 988, 1350], skaly: [60, 1086, 1030, 1350], tajne: [160, 1138, 905, 1350], tunka: [290, 1109, 810, 1300]
    };
    // Usazení v pelíšku: o kolik pixelů pozadí jsou nohy dospělého tvora níž než v dubu (60 % výšky pozadí, 1147 px), aby stál uprostřed
    // pelíšku a přední okraj (hrana přední vrstvy, DOMOV_EDGE ve scripts/hnizdo-art.py) mu kryl prsty asi 5–15 px nad nohama jako mech
    // v dubu. Mládě a vejce se zanoří úměrně své velikosti. Rovné plochy (leknín, list, kámen, polštář, kra, kmen), větev a pelíšky s vyšším
    // okrajem (lotos, květinové a ohnivé hnízdo) zůstávají na 0. nest-ui.js fitScene z toho dělá --hn-bed v px scény.
    const BED_PX = {
        pravek: 52, jezirko: 0, prales: 0, zidka: 0, dvorek: 82, louka: 0, dilna: 0, hrad: 52, sopka: 32, sluj: 32, oaza: 52, laguna: 62, kra: 0, utes: 43, nebesa: 78, lotos: 0, nora: 92, ohen: 12, stit: 50, horska: 22, savana: 22, potok: 26, kmen: 0, haj: 62, usvit: 76, vcelin: 54, jezero: 74, paseka: 52, svatyne: 48, tun: 42, tundra: 62, zeland: 62, koruna: 32, bazina: 48, sad: 72, vodopad: 42, mauricius: 62, hvezdnykruh: 62, pahorek: 58, duny: 68, ctyrlistky: 42, obsidian: 62, skaly: 62, tajne: 40, tunka: 0
    };
    const bedPx = (place) => (Domovy.artReady(place) && BED_PX[Domovy.artKey(place)]) || 0;
    // Svisle celá plocha: o kolik px pozadí stojí všichni (dospělý, mládě i vejce stejně) níž (kladné) nebo výš (záporné) než v dubu.
    // Zídka: horní deska kamene sahá od zadního kraje asi v 940 po přední v 1020–1068 (šikmo), tvor stojí na ní v 1017. Dílna: horní
    // plocha polštáře je asi v 997–1180, robot stojí uprostřed ní v 1077. nest-ui.js fitScene: --hn-bed-y.
    // Jezero: skalní tůňka, všichni jsou spodkem těla pod hladinou (přední vrstva scripts/hnizdo-tunka.py, čára ponoru 1150 px).
    // Podvodní zahrada: rovný písek v kruhu z oblázků, všichni plavou nad jeho středem.
    // Novozélandský les: rovná vrstva listí, všichni stojí u jejího středu.
    // Tajemná tůňka: vejce leží v důlku s oblázky, spodek má pod průsvitnou hladinou (DOMOV_WATER ve scripts/hnizdo-art.py).
    // Mládě patří doprostřed pelíšku, ne k přednímu okraji (hráč 29. 12. 2026, kachnátko): v malých a kulatých pelíšcích (dvorek, útes,
    // hrad, nora, podvodní zahrada, novozélandský les) je proto BED_Y záporné nebo menší a BED_PX o to větší. Dospělý tak stojí stejně
    // jako dřív a mládě o 20–25 px výš. V Tajemném hnízdě stojí všichni uprostřed prohlubně (asi 1050–1194 px).
    // Střed pelíšku (hráč 30. 12. 2026: mládě ve svatyni se vznášelo, robot a kuře v sadu stáli moc vepředu, hnízda nejsou přesně uprostřed
    // obrázku): všech 43 domovů je změřených na mřížce. Na rovném dně stojí tvor v jeho středu (dospělý o kousek níž, je větší), v hlubokém
    // hnízdě hned za předním okrajem, jinak visí nad tmavou prohlubní. Kontrola scripts/hnizdo-usazeni.py po každém novém tvorovi i domově.
    const BED_Y = {
        zidka: -130, dilna: -70, tajne: -20, tunka: 45, jezero: 26, tun: -2, zeland: -37, dvorek: -35, utes: -25, hrad: -40, nora: -40, koruna: -7, hvezdnykruh: -32, pahorek: 12, duny: -43, ctyrlistky: 18, obsidian: -87, skaly: -72, pravek: 13, ohen: -37, sopka: -7, horska: -82, oaza: -2, savana: -2, potok: -9, laguna: -37, kmen: -25, haj: -37, paseka: -22, svatyne: 50, tundra: -52, bazina: -35, sad: -62, vodopad: -2, mauricius: -37
    };
    const bedY = (place) => (Domovy.artReady(place) && BED_Y[Domovy.artKey(place)]) || 0;
    // Vodorovně: o kolik px pozadí je střed pelíšku vpravo od středu scény (x 540), tvor i vejce se posunou s ním (jinde 0)
    const BED_X = {
        potok: 60, jezirko: 40, jezero: 14, tun: 30, tunka: 8, pravek: 15, dvorek: -18, ohen: 14, sopka: 18, horska: 12, savana: 15, paseka: 8, svatyne: 27, tundra: -8, zeland: 10, koruna: 12, vodopad: 8, mauricius: 10, ctyrlistky: 10, skaly: 10, utes: 8, nebesa: 8, usvit: 8, vcelin: 20
    };
    const bedX = (place) => (Domovy.artReady(place) && BED_X[Domovy.artKey(place)]) || 0;
    // Domov bez výřezu (nový, obrázek přes celé pozadí): celý obraz
    const FRONT_BOX = [0, 0, 1, 1];
    const frontBox = (place) => {
        const px = FRONT_PX[Domovy.artKey(place)];
        return px ? [px[0] / BG.w, px[1] / BG.h, (px[2] - px[0]) / BG.w, (px[3] - px[1]) / BG.h] : FRONT_BOX;
    };
    // Adresa vrstvy nese svůj výřez (?v=x0-y0-x1-y1). Obrázky Hnízda dává service worker hned z mezipaměti obrázků a nový soubor
    // stáhne až na pozadí (sw.js imageFirst), kód s novým FRONT_PX ale platí hned po nasazení. Se stejnou adresou by se starý soubor
    // jiného rozměru vtěsnal do nového výřezu a přes scénu by vedl šev s posunutým obsahem (hlášení hráče 22. 12. 2026: louka, vrstva
    // 800 × 107 z výřezu 1153–1260 natažená do 1242–1300, list posunutý o 40–89 px pozadí). Nový výřez = nová adresa, kterou
    // service worker hledá přesně, takže se stáhne nový soubor. Používá ji scéna, fotka (nest-stavba-ui.js) i tapeta (cisty-den-tapeta.js).
    const frontSrc = (place, tod) => {
        const px = FRONT_PX[Domovy.artKey(place)];
        return px ? `${Domovy.domovFront(place, tod)}?v=${px.join('-')}` : Domovy.domovFront(place, tod);
    };
    const frontHtml = (place, tod, at) => `<div data-nest-scene="front" aria-hidden="true" class="pointer-events-none absolute left-0 top-0 h-full w-full"><img src="${frontSrc(place, tod)}" alt="" class="hn-front-krm absolute" ${at(...frontBox(place))} draggable="false"></div>`;
    // --- Místa ozdob kolem pelíšku (docs/obrazky/87-specialni-domovy.md, DOMOV_DECO_AT) ---
    // Stejné názvy a rozměry jako v dubu (nest-photo.js DECO_AT), x, y, šířka, výška ve zlomcích pozadí, za tvorem a mimo přední
    // vrstvu. Pozice nahoře (vlaječky přes dutinu) domovy nemají, nad pelíškem není nic, na čem by visela; útes nemá místo vpravo dole
    // (za římsou je moře). DECO_AT platí pro domov bez vlastních míst (nový domov bez obrázků).
    const DECO_AT = {
        nahore: [0.25, 0.31, 0.5, 0.08],
        vlevo: [0.06, 0.44, 0.15, 0.085],
        vpravo: [0.79, 0.44, 0.15, 0.085],
        'mech-l': [0.15, 0.545, 0.11, 0.05],
        'mech-r': [0.74, 0.545, 0.11, 0.05]
    };
    const DOMOV_DECO_AT = {
        pravek: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.8, 0.45, 0.15, 0.085], 'mech-l': [0.08, 0.6, 0.11, 0.05], 'mech-r': [0.81, 0.6, 0.11, 0.05] },
        jezirko: { vlevo: [0.05, 0.35, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.1, 0.475, 0.11, 0.05], 'mech-r': [0.8, 0.565, 0.11, 0.05] },
        prales: { vlevo: [0.04, 0.44, 0.15, 0.085], vpravo: [0.81, 0.44, 0.15, 0.085], 'mech-l': [0.07, 0.585, 0.11, 0.05], 'mech-r': [0.82, 0.585, 0.11, 0.05] },
        zidka: { vlevo: [0.05, 0.42, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.08, 0.585, 0.11, 0.05], 'mech-r': [0.81, 0.57, 0.11, 0.05] },
        dvorek: { vlevo: [0.03, 0.415, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.06, 0.78, 0.11, 0.05], 'mech-r': [0.8, 0.78, 0.11, 0.05] },
        louka: { vlevo: [0.05, 0.43, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.03, 0.64, 0.11, 0.05], 'mech-r': [0.88, 0.6, 0.11, 0.05] },
        dilna: { vlevo: [0.04, 0.42, 0.15, 0.085], vpravo: [0.78, 0.43, 0.15, 0.085], 'mech-l': [0.04, 0.6, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
        hrad: { vlevo: [0.04, 0.37, 0.15, 0.085], vpravo: [0.8, 0.4, 0.15, 0.085], 'mech-l': [0.08, 0.585, 0.11, 0.05], 'mech-r': [0.82, 0.585, 0.11, 0.05] },
        sopka: { vlevo: [0.04, 0.42, 0.15, 0.085], vpravo: [0.81, 0.42, 0.15, 0.085], 'mech-l': [0.1, 0.615, 0.11, 0.05], 'mech-r': [0.8, 0.615, 0.11, 0.05] },
        sluj: { vlevo: [0.04, 0.4, 0.15, 0.085], vpravo: [0.8, 0.4, 0.15, 0.085], 'mech-l': [0.06, 0.585, 0.11, 0.05], 'mech-r': [0.81, 0.585, 0.11, 0.05] },
        oaza: { vlevo: [0.05, 0.43, 0.15, 0.085], vpravo: [0.8, 0.45, 0.15, 0.085], 'mech-l': [0.08, 0.62, 0.11, 0.05], 'mech-r': [0.8, 0.62, 0.11, 0.05] },
        laguna: { vlevo: [0.03, 0.5, 0.15, 0.085], vpravo: [0.81, 0.44, 0.15, 0.085], 'mech-l': [0.05, 0.6, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
        kra: { vlevo: [0.04, 0.42, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.08, 0.6, 0.11, 0.05], 'mech-r': [0.81, 0.6, 0.11, 0.05] },
        utes: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.8, 0.49, 0.15, 0.085], 'mech-l': [0.1, 0.6, 0.11, 0.05] },
        nebesa: { vlevo: [0.05, 0.38, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.03, 0.63, 0.11, 0.05], 'mech-r': [0.85, 0.63, 0.11, 0.05] },
        lotos: { vlevo: [0.04, 0.43, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.07, 0.6, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
        nora: { vlevo: [0.03, 0.4, 0.15, 0.085], vpravo: [0.82, 0.4, 0.15, 0.085], 'mech-l': [0.06, 0.63, 0.11, 0.05], 'mech-r': [0.83, 0.63, 0.11, 0.05] },
        ohen: { vlevo: [0.04, 0.5, 0.15, 0.085], vpravo: [0.8, 0.44, 0.15, 0.085], 'mech-l': [0.08, 0.6, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
        stit: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.08, 0.63, 0.11, 0.05], 'mech-r': [0.8, 0.62, 0.11, 0.05] },
        horska: { vlevo: [0.04, 0.44, 0.15, 0.085], vpravo: [0.81, 0.44, 0.15, 0.085], 'mech-l': [0.03, 0.62, 0.11, 0.05], 'mech-r': [0.87, 0.62, 0.11, 0.05] },
        savana: { vlevo: [0.04, 0.44, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.06, 0.61, 0.11, 0.05], 'mech-r': [0.83, 0.61, 0.11, 0.05] },
        potok: { vlevo: [0.04, 0.38, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.22, 0.66, 0.11, 0.05], 'mech-r': [0.82, 0.62, 0.11, 0.05] },
        kmen: { vlevo: [0.04, 0.44, 0.15, 0.085], vpravo: [0.81, 0.44, 0.15, 0.085], 'mech-l': [0.02, 0.6, 0.11, 0.05], 'mech-r': [0.86, 0.6, 0.11, 0.05] },
        haj: { vlevo: [0.04, 0.4, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.03, 0.6, 0.11, 0.05], 'mech-r': [0.86, 0.6, 0.11, 0.05] },
        usvit: { vlevo: [0.02, 0.42, 0.15, 0.085], vpravo: [0.68, 0.36, 0.15, 0.085], 'mech-l': [0.03, 0.665, 0.11, 0.05], 'mech-r': [0.86, 0.655, 0.11, 0.05] },
        vcelin: { vlevo: [0.04, 0.43, 0.15, 0.085], vpravo: [0.78, 0.43, 0.15, 0.085], 'mech-l': [0.13, 0.62, 0.11, 0.05], 'mech-r': [0.755, 0.62, 0.11, 0.05] },
        jezero: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.81, 0.4, 0.15, 0.085], 'mech-l': [0.05, 0.655, 0.11, 0.05], 'mech-r': [0.82, 0.6, 0.11, 0.05] },
        paseka: { vlevo: [0.04, 0.42, 0.15, 0.085], vpravo: [0.81, 0.42, 0.15, 0.085], 'mech-l': [0.08, 0.62, 0.11, 0.05], 'mech-r': [0.84, 0.62, 0.11, 0.05] },
        svatyne: { vlevo: [0.05, 0.42, 0.15, 0.085], vpravo: [0.80, 0.42, 0.15, 0.085], 'mech-l': [0.06, 0.62, 0.11, 0.05], 'mech-r': [0.83, 0.62, 0.11, 0.05] },
        tun: { vlevo: [0.03, 0.445, 0.15, 0.085], vpravo: [0.82, 0.4, 0.15, 0.085], 'mech-l': [0.05, 0.69, 0.11, 0.05], 'mech-r': [0.85, 0.61, 0.11, 0.05] },
        tundra: { vlevo: [0.03, 0.43, 0.15, 0.085], vpravo: [0.81, 0.43, 0.15, 0.085], 'mech-l': [0.05, 0.625, 0.11, 0.05], 'mech-r': [0.83, 0.62, 0.11, 0.05] },
        zeland: { vlevo: [0.03, 0.45, 0.15, 0.085], vpravo: [0.82, 0.49, 0.15, 0.085], 'mech-l': [0.04, 0.63, 0.11, 0.05], 'mech-r': [0.86, 0.62, 0.11, 0.05] },
        koruna: { vlevo: [0.02, 0.37, 0.15, 0.085], vpravo: [0.83, 0.39, 0.15, 0.085], 'mech-l': [0.04, 0.6, 0.11, 0.05], 'mech-r': [0.85, 0.6, 0.11, 0.05] },
        bazina: { vlevo: [0.03, 0.4, 0.15, 0.085], vpravo: [0.82, 0.41, 0.15, 0.085], 'mech-l': [0.02, 0.62, 0.11, 0.05], 'mech-r': [0.87, 0.62, 0.11, 0.05] },
        sad: { vlevo: [0.03, 0.41, 0.15, 0.085], vpravo: [0.82, 0.41, 0.15, 0.085], 'mech-l': [0.02, 0.655, 0.11, 0.05], 'mech-r': [0.86, 0.655, 0.11, 0.05] },
        vodopad: { vlevo: [0.02, 0.43, 0.15, 0.085], vpravo: [0.82, 0.42, 0.15, 0.085], 'mech-l': [0.07, 0.6, 0.11, 0.05], 'mech-r': [0.83, 0.6, 0.11, 0.05] },
        mauricius: { vlevo: [0.04, 0.42, 0.15, 0.085], vpravo: [0.8, 0.42, 0.15, 0.085], 'mech-l': [0.03, 0.66, 0.11, 0.05], 'mech-r': [0.86, 0.66, 0.11, 0.05] },
        hvezdnykruh: { vlevo: [0.04, 0.43, 0.15, 0.085], vpravo: [0.8, 0.43, 0.15, 0.085], 'mech-l': [0.03, 0.65, 0.11, 0.05], 'mech-r': [0.86, 0.65, 0.11, 0.05] },
        pahorek: { vlevo: [0.01, 0.5, 0.15, 0.085], vpravo: [0.84, 0.5, 0.15, 0.085], 'mech-l': [0.02, 0.65, 0.11, 0.05], 'mech-r': [0.87, 0.65, 0.11, 0.05] },
        duny: { vlevo: [0.02, 0.44, 0.15, 0.085], vpravo: [0.82, 0.43, 0.15, 0.085], 'mech-l': [0.02, 0.66, 0.11, 0.05], 'mech-r': [0.86, 0.66, 0.11, 0.05] },
        ctyrlistky: { vlevo: [0.05, 0.41, 0.15, 0.085], vpravo: [0.8, 0.41, 0.15, 0.085], 'mech-l': [0.03, 0.66, 0.11, 0.05], 'mech-r': [0.86, 0.66, 0.11, 0.05] },
        obsidian: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.81, 0.42, 0.15, 0.085], 'mech-l': [0.0, 0.62, 0.11, 0.05], 'mech-r': [0.88, 0.62, 0.11, 0.05] },
        skaly: { vlevo: [0.03, 0.42, 0.15, 0.085], vpravo: [0.81, 0.42, 0.15, 0.085], 'mech-l': [0.0, 0.62, 0.11, 0.05], 'mech-r': [0.88, 0.62, 0.11, 0.05] }
    };
    // Tajemné hnízdo ozdoby nemá: vejce v něm jen čeká na vylíhnutí
    const decoAt = (place) => (Domovy.isTajne(place) ? {} : DOMOV_DECO_AT[place] || DECO_AT);
    // Pozice, které místo má (Výzdoba nabídne jen ty; ozdoba na pozici, kterou domov nemá, se neukáže, zůstane hráči)
    const decoSlots = (place) => Object.keys(decoAt(place));

    // Cedulky míst jdou po pravé straně scény od horního okraje až nad tlačítka dole (Foťák a Víc). Kolik se jich vejde, záleží na výšce
    // scény (plaqueRoom), aspoň MAX_PLAQUES se ukáže vždy. Když se nevejdou všechna místa, jsou vidět ta, kde dnes něco čeká, a pak
    // podle pořadí míst, a úplně dole je cedulka, která otevře okno Všechna místa.
    const MAX_PLAQUES = 3;
    const PLAQUE = { size: 44, gap: 6, top: 8, bottom: 8 + 44 + 10 };
    const plaqueRoom = (height, taken = 0) => Math.max(MAX_PLAQUES, Math.floor((height - PLAQUE.top - PLAQUE.bottom + PLAQUE.gap) / (PLAQUE.size + PLAQUE.gap)) - taken);
    const pickPlaques = (places, place, dueOf, max = MAX_PLAQUES) => {
        const others = places.filter(p => p !== place);
        if (others.length <= max) return { show: others, more: 0 };
        const order = (p) => places.indexOf(p);
        const ranked = [...others].sort((a, b) => Number(dueOf(b)) - Number(dueOf(a)) || order(a) - order(b));
        const show = ranked.slice(0, max - 1).sort((a, b) => order(a) - order(b));
        return { show, more: others.length - show.length };
    };
    // Po rozvržení (a při každé změně velikosti scény) ukáže tolik cedulek, kolik se do pravé strany vejde
    const fitPlaques = (stage) => {
        const side = stage && stage.querySelector('[data-place-switch]');
        const more = side && side.querySelector('[data-places-more]');
        const height = stage ? stage.getBoundingClientRect().height : 0;
        if (!more || !height) return;
        const buttons = [...side.querySelectorAll('[data-action="nest-switch"]')];
        const due = new Set(buttons.filter(b => b.querySelector('[data-switch-due]')).map(b => b.dataset.to));
        const picked = pickPlaques(buttons.map(b => b.dataset.to), '', (p) => due.has(p), plaqueRoom(height, side.querySelector('[data-nest-packs]') ? 1 : 0));
        buttons.forEach(b => b.classList.toggle('hidden', !picked.show.includes(b.dataset.to)));
        more.classList.toggle('hidden', !picked.more);
        if (!picked.more) return;
        const waiting = [...due].some(p => !picked.show.includes(p));
        more.dataset.placesMore = String(picked.more);
        more.setAttribute('aria-label', moreLabel(picked.more, waiting));
        more.querySelector('[data-places-count]').textContent = `+${picked.more}`;
    };
    const moreLabel = (count, waiting) => `Všechna místa: ještě ${count}${waiting ? ', někde dnes čeká péče' : ''}`;

    const create = (ctx) => {
        const { BTN, BTN_SOFT, ROW, Nest, deps, esc, img, plural, thumb } = ctx;
        const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
        const info = (place) => DOMOVY[place];
        // Kde je tvor nebo vejce (do vět „je …“): ve skladu, v hnízdě, ve Vánočním krmítku, v jezírku
        const homeAt = (place) => (!place || place === 'sklad' ? 've skladu v Hnízdě' : `${Nest.whereOf(place)}${Nest.isDomov(place) ? ' v Hnízdě' : ''}`);
        // Malý obrázek domova bez tvora (cedulka, okno Všechna místa): s hotovými obrázky výřez scény, jinak ikona oblíbené péče
        const placeIcon = (place, cls, tod) => (Nest.domovArtReady(place) || !info(place)
            ? `<span class="hn-place-thumb relative ${cls} shrink-0 overflow-hidden rounded-lg">${img(Nest.sceneArt(place, tod), 'absolute inset-0 h-full w-full object-cover object-[50%_60%]')}</span>`
            : `<span data-domov-icon="${place}" class="hn-disc flex ${cls} shrink-0 items-center justify-center rounded-lg"><i data-lucide="${info(place).care.icon}" class="h-5 w-5"></i></span>`);
        // Mláďata od babičky, která sem smí (Nest.canPlace: skupina domova a host). Vejce jen do hnízda ve větvích (oddíl 171), jiný domov by
        // prozradil, kdo se vylíhne
        const eligible = (state, place) => [...Nest.waiting(state), ...Nest.stored(state)].filter(id => Nest.canPlace(state, state.c[id], place));
        // Mladý host v hnízdě na stromě, který by se sem mohl přestěhovat (domov hráč má a je volný)
        const guestsAway = (state, place) => Object.keys(state.c).filter(id => {
            const c = state.c[id];
            return Nest.NESTS.includes(c.w) && !Nest.isAdult(c) && Nest.isHost(c, place) && Nest.canPlace(state, c, place);
        });
        // Dospělý tvor odsud, který je v Sovím lese
        const awayAdults = (state, place) => Nest.forest(state).filter(id => Nest.canBringHome(state, id, place));
        // Prázdný domov: nikdo tu teď nebydlí. Nabídne mládě od babičky, které sem patří, dospělého z lesa, mladého hosta z hnízda,
        // jinak řekne, kdo z tvorů, které hráč zná, sem patří. O vejcích nemluví nikdy (ani když některé hráč má): mládě se sem nastěhuje
        // rovnou po vylíhnutí a do té doby je to překvapení (přání hráče 23. 12. 2026).
        // layers = { under, over } (scéna pod tlačítkem vejce a nad ním, staví nest-ui.js)
        const emptyHtml = (state, place, head, layers, ROOT) => {
            const d = info(place);
            const stored = eligible(state, place);
            const away = awayAdults(state, place);
            const guests = guestsAway(state, place);
            const names = (list) => list.map(sp => (Nest.SPECIES[sp] ? Nest.SPECIES[sp].short.toLowerCase() : sp));
            const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} a ${list[list.length - 1]}` : list[0] || '');
            // Jen tvorové, kteří se hráči už vylíhli: kdo další ve hře je, prázdný domov neprozradí
            const met = new Set(Object.values(state.c).filter(c => c.hatched && c.sp).map(c => c.sp));
            const who = names([...d.sp, ...d.hosts].filter(sp => met.has(sp)));
            const crown = place === Nest.CROWN;
            const eggs = stored.filter(id => !state.c[id].hatched).length;
            const guest = guests.length ? state.c[guests[0]] : null;
            const adult = away.length ? state.c[away[0]] : null;
            const hint = eggs
                ? `Ve skladu ${eggs >= 2 && eggs <= 4 ? 'čekají' : 'čeká'} ${plural(eggs, 'vejce', 'vejce', 'vajec')}, ${eggs > 1 ? 'která' : 'které'} sem patří.`
                : stored.length
                ? `U babičky sovy ${stored.length >= 2 && stored.length <= 4 ? 'čekají' : 'čeká'} ${plural(stored.length, 'mládě', 'mláďata', 'mláďat')}, ${stored.length > 1 ? 'která' : 'které'} sem patří.`
                : adult ? `${adult.name || 'Tvor'} je v Sovím lese a může se sem vrátit.`
                    : guest ? `${guest.name || 'Mládě'} se sem hodí víc než do hnízda a může se přestěhovat.`
                        : `${who.length ? `Z tvorů, které znáš, sem patří ${join(who)}. ` : ''}${crown ? 'Vejce, které sem patří, půjde rovnou sem.' : 'Až se ti vylíhne mládě, které sem patří, nastěhuje se rovnou sem.'}`;
            const button = stored.length
                ? `<button type="button" data-action="nest-pick-egg" data-place="${place}" class="${BTN} w-full"><i data-lucide="${eggs ? 'archive' : 'house'}" class="h-4 w-4"></i>${eggs ? `Vložit do hnízda (${stored.length})` : `Vzít od babičky (${stored.length})`}</button>`
                : adult ? `<button type="button" data-action="nest-bring" data-id="${esc(away[0])}" class="${BTN} w-full"><i data-lucide="trees" class="h-4 w-4"></i>Vzít ze Sovího lesa</button>`
                    : guest ? `<button type="button" data-action="nest-move-home" data-id="${esc(guests[0])}" data-to="${place}" class="${BTN} w-full"><i data-lucide="house" class="h-4 w-4"></i>Přestěhovat sem</button>` : '';
            return `
                <div id="nest-${place}" data-nest-screen="${place}" data-nest-empty data-nest-domov="${place}" class="fade-in ${ROOT}">
                    ${head(esc(d.name), 'Nikdo tu teď nebydlí')}
                    <div data-nest-stage data-light="${layers.tod}" data-nest-place="${place}" class="relative min-h-[9rem] flex-1 overflow-hidden rounded-[1.4rem] bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/70">
                        ${layers.under}
                        ${stored.length ? `<button type="button" data-action="nest-pick-egg" data-place="${place}" aria-label="${eggs ? 'Vložit' : 'Vzít od babičky'} ${esc(d.to)}" class="hn-spot absolute left-1/2 -translate-x-1/2">
                            <span class="hn-scale relative block h-full w-full" data-scale="0.6"><span class="hn-empty-egg absolute flex items-center justify-center"><i data-lucide="plus" class="h-7 w-7 text-white/90"></i></span></span>
                        </button>` : ''}
                        ${layers.over}
                    </div>
                    <section data-nest-empty-panel aria-label="${esc(d.name)}" class="hn-panel flex shrink-0 flex-col gap-1.5 rounded-2xl px-3 py-2">
                        <p class="hn-ink text-[15px] font-black leading-tight">${esc(d.name)}</p>
                        <p class="hn-ink-2 text-[12.5px] font-semibold leading-snug">${esc(`${d.text} ${hint}`)}</p>
                        ${button}
                    </section>
                </div>`;
        };
        // Okno Všechna místa (poslední cedulka, když je míst víc, než se vejde na scénu): mřížka míst s obrázkem tvora nebo místa,
        // zlatá tečka, kde dnes něco čeká; klepnutí přejde na místo. dueOf(place) = dnes tam něco čeká
        const openPlaces = (state, here, places, dueOf, tod, go) => {
            const tiles = places.map(p => {
                const id = Nest.homeId(state, p);
                const c = id ? state.c[id] : null;
                const due = dueOf(p);
                // Tajemná hnízda se jmenují všechna stejně, rozezná je obrázek vejce (pro čtečku název vejce)
                const art = c ? thumb(c, 'h-11 w-11 shrink-0') : Nest.isDomov(p) ? placeIcon(p, 'h-11 w-11', tod)
                    : img(`${Nest.ART}/ikona-hnizdo.webp`, 'h-11 w-11 shrink-0 object-contain');
                const label = `${Nest.SITE_INFO[p].name}${c ? `: ${c.hatched ? c.name || 'tvor' : Nest.eggName(c)}` : ''}${due ? ', dnes čeká na péči' : ''}${p === here ? ', jsi tady' : ''}`;
                return `<button type="button" data-place-go="${p}" aria-label="${esc(label)}"${p === here ? ' aria-current="true"' : ''} class="hn-panel relative flex min-w-0 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-center${p === here ? ' hn-place-here' : ''}">
                    ${art}${due ? '<span aria-hidden="true" class="hn-due absolute right-1 top-1 h-2.5 w-2.5 rounded-full"></span>' : ''}
                    <span class="hn-ink block w-full wrap-anywhere text-[11px] font-black leading-tight">${esc(Nest.SITE_INFO[p].short)}</span>
                </button>`;
            }).join('');
            ctx.dialog('Všechna místa', `<div data-places-all class="grid grid-cols-4 gap-1.5">${tiles}</div>`, (event) => {
                const button = event.target.closest('[data-place-go]');
                if (!button) return;
                deps.closeDialog();
                if (button.dataset.placeGo !== here) go(button.dataset.placeGo);
            });
        };
        // Přestěhování hosta (běžný či vzácný tvor, který se hodí do domova) na přání hráče: z hnízda do volného získaného domova,
        // nebo z domova zpátky do volného postaveného hnízda. Speciální tvor se stěhuje sám (Nest.settle), dospělý zůstává.
        const moveOption = (state, id) => {
            const c = id ? state.c[id] : null;
            // Vejce ne: nabídka domova by prozradila, kdo se vylíhne
            if (!c || !c.hatched || Nest.isAdult(c) || !c.sp) return null;
            if (Nest.isTajne(c.w)) {
                const to = Nest.placeFor(state, c);
                return to ? { to, title: Nest.isDomov(to) ? 'Přestěhovat' : 'Přestěhovat do hnízda', text: Nest.isDomov(to) ? cap(info(to).to) : Nest.SITE_INFO[to].name } : null;
            }
            if (Nest.isDomov(c.w) && Nest.isHost(c, c.w)) {
                const to = Nest.builtNests(state).find(p => !Nest.homeId(state, p) && Nest.canPlace(state, c, p));
                return to ? { to, title: 'Přestěhovat do hnízda', text: Nest.SITE_INFO[to].name } : null;
            }
            if (Nest.NESTS.includes(c.w)) {
                const to = Nest.guestHomes(state, c)[0];
                return to ? { to, title: 'Přestěhovat', text: cap(info(to).to) } : null;
            }
            return null;
        };
        // Přestěhovat: místo se hned ukáže (render), krátká zpráva řekne kam
        const moveHome = (id, to) => {
            const result = Nest.moveHome(ctx.load(), id, to, ctx.now());
            if (!result.ok) { deps.showToast(result.reason); return; }
            ctx.save(result.state);
            deps.closeDialog();
            const c = result.state.c[id];
            deps.showToast(`${c.name || 'Mládě'} bydlí ${Nest.whereOf(to)}.`);
            ctx.go(to);
        };
        // Novinka o stěhování (Nest.settle: událost domov-move): speciální tvor se přestěhoval z hnízda do svého domova. Vejce, které
        // na stromě být nemá, se přesune do Tajemného hnízda nebo tůňky a hráč se dozví proč (kdo se vylíhne, neříká, oddíl 164)
        const news = (state, events) => events.filter(e => e.kind === 'domov-move' && state.c[e.id] && Nest.SITE_INFO[e.to]).map(e => {
            const c = state.c[e.id];
            if (!c.hatched && (e.to === Nest.CROWN || e.to === Nest.ownHomeEgg(c))) return `Vejce se přestěhovalo ${Nest.SITE_INFO[e.to].to}. Péče mu zůstala.`;
            // Vejce, které starší verze dala do domova, se vrátí potichu
            if (!c.hatched && !Nest.NESTS.includes(e.from)) return '';
            if (!c.hatched) return `Vejce se přestěhovalo ${Nest.SITE_INFO[e.to].to}${Nest.isTunka(e.to) ? ', patří do vody' : c.re && Nest.offTree(c.re.s) ? ', na strom nepatří' : ''}.`;
            if (Nest.isTajne(e.to)) return `${c.name || 'Mládě'} teď bydlí ${Nest.whereOf(e.to)}, na strom nepatří.`;
            return `${c.name || 'Mládě'} teď bydlí ${Nest.whereOf(e.to)}.`;
        }).filter(Boolean).join(' ');
        // Odhalení domova po vylíhnutí (Nest.hatch: moved = kam mládě šlo, fresh = domov, který hráč ještě neměl, left = dospělý, který
        // ustoupil do lesa, wait = domov, kde ještě bydlí mládě). Vrací { place, title, text }, nebo null (mládě zůstalo, kde se vylíhlo).
        const hatchHome = (state, r) => {
            if (r.wait && info(r.wait)) {
                const who = state.c[Nest.homeId(state, r.wait)];
                return { place: r.wait, fresh: false, title: `Patří ${info(r.wait).to}`, text: `Teď tam bydlí ${(who && who.name) || 'jiný tvor'}. Mládě počká ${Nest.whereOf(state.c[r.id].w)}, až se tam uvolní místo.` };
            }
            if (!r.moved) return Nest.isTajne(state.c[r.id].w) ? { place: state.c[r.id].w, fresh: false, title: `Zatím ${Nest.whereOf(state.c[r.id].w)}`, text: 'Hnízda na stromě jsou teď obsazená. Až se některé uvolní, můžeš tam mládě přestěhovat.' } : null;
            const left = r.left && state.c[r.left] ? ` ${state.c[r.left].name || 'Dospělý tvor'} teď bydlí v Sovím lese.` : '';
            if (!info(r.moved)) return { place: r.moved, fresh: false, title: `Bydlí ${Nest.whereOf(r.moved)}`, text: `Mládě se tam hned přestěhovalo.${left}` };
            return r.fresh ? { place: r.moved, fresh: true, title: `Nový domov: ${info(r.moved).name}`, text: `Mládě se tam z hnízda hned nastěhovalo.${left}` }
                : { place: r.moved, fresh: false, title: info(r.moved).name, text: `Mládě se z hnízda hned nastěhovalo ${info(r.moved).to}.${left}` };
        };
        // Karta oblíbené péče v záložce Užít si (Nest.extrasOf: id 'domov', label, icon a text z tabulky domovů)
        const careCard = (x) => ({
            item: '', kind: 'extra', need: 'domov', name: x.label, art: x.art, icon: x.icon, ready: !x.today, free: true, why: 'Na dnes už hotovo.',
            effect: x.today ? 'Hotovo' : 'Oblíbené', say: x.today ? '' : `Oblíbené, ${plural(x.feathers || 0, 'peříčko', 'peříčka', 'peříček')}`
        });
        return { careCard, eligible, emptyHtml, hatchHome, homeAt, moveHome, moveOption, news, openPlaces, placeIcon };
    };
    return { AMB, AMB_TYPES, BED_PX, BED_X, BED_Y, DECO_AT, DOMOV_DECO_AT, FRONT_BOX, FRONT_PX, MAX_PLAQUES, SCENE, TODS, bedPx, bedX, bedY, create, decoAt, decoSlots, fitPlaques, frontBox, frontHtml, frontSrc, isTajne: Domovy.isTajne, isTunka: Domovy.isTunka, layersOf, moreLabel, pickPlaques, plaqueRoom, sceneHtml };
});
