// Hnízdo: kraje v krajině z dálky, kde bydlí dospělí tvorové (docs/sovicka/198-prostredi-dospelych.md). Jen data a čistá logika.
// Ve stavu hry se nic nemění: dospělý venku má dál w = 'forest' a kraj se pozná z druhu tvora, takže dárky, moudrost, parťák,
// strážce i páry fungují všude stejně. Místo na stránce (pe) platí v rámci kraje.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestKraje = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Místa pro tvory: t = druh místa, x a y = nohy tvora v podílech obrázku kraje (9 : 16), m = výška tvora velikosti 1 v podílu šířky
    // obrázku (vzadu menší, vpředu větší). Místa 2k a 2k + 1 jsou dvojice stejného druhu: soused na dvojici může být partner.
    const spot = (t, x, y, m) => ({ t, x, y, m });
    const KRAJE = {
        les: { name: 'Soví les', kde: 'v Sovím lese', kam: 'do Sovího lesa', z: 'ze Sovího lesa', spots: Array.from({ length: 6 }, () => spot('police', 0, 0, 0)) },
        rybnik: {
            name: 'Louka a rybník', kde: 'na louce u rybníka', kam: 'na louku k rybníku', z: 'z louky u rybníka', at: [0.137, 0.454, 0.24], sx: 0.5, sy: 0.55,
            spots: [spot('voda', 0.55, 0.475, 0.13), spot('voda', 0.4, 0.42, 0.11), spot('vetev', 0.31, 0.279, 0.075), spot('vetev', 0.09, 0.277, 0.075), spot('breh', 0.435, 0.563, 0.1), spot('breh', 0.86, 0.415, 0.11), spot('louka', 0.62, 0.675, 0.14), spot('louka', 0.36, 0.8, 0.17)]
        },
        pobrezi: {
            name: 'Pobřeží', kde: 'na pobřeží', kam: 'na pobřeží', z: 'z pobřeží', at: [0.47, 0.7, 0.28], sx: 0.5, sy: 0.75,
            spots: [spot('more', 0.52, 0.5, 0.13), spot('more', 0.8, 0.53, 0.14), spot('more', 0.72, 0.7, 0.155), spot('more', 0.6, 0.86, 0.16), spot('skala', 0.755, 0.338, 0.095), spot('skala', 0.375, 0.765, 0.115)]
        },
        savana: {
            name: 'Savana a poušť', kde: 'v savaně', kam: 'do savany', z: 'ze savany', at: [0.02, 0.16, 0.28], sx: 0.42, sy: 0.75,
            spots: [spot('trava', 0.7, 0.5, 0.125), spot('trava', 0.58, 0.87, 0.16), spot('kamen', 0.17, 0.525, 0.075), spot('kamen', 0.105, 0.777, 0.08), spot('akacie', 0.415, 0.73, 0.075), spot('akacie', 0.155, 0.717, 0.075)]
        },
        prales: {
            name: 'Prales pod vodopádem', kde: 'v pralese pod vodopádem', kam: 'do pralesa pod vodopádem', z: 'z pralesa pod vodopádem', at: [0.55, 0.14, 0.24], sx: 0.5, sy: 1,
            spots: [spot('vetev', 0.27, 0.578, 0.11), spot('vetev', 0.67, 0.655, 0.12), spot('list', 0.31, 0.885, 0.075), spot('list', 0.645, 0.77, 0.075), spot('zem', 0.37, 0.8, 0.14), spot('zem', 0.52, 0.87, 0.15)]
        },
        hory: {
            name: 'Hory v oblacích', kde: 'v horách v oblacích', kam: 'do hor v oblacích', z: 'z hor v oblacích', at: [0.608, 0.0338, 0.156], sx: 0.5, sy: 0.45,
            spots: [spot('led', 0.735, 0.505, 0.105), spot('led', 0.8, 0.488, 0.1), spot('skala', 0.43, 0.505, 0.14), spot('skala', 0.24, 0.445, 0.13), spot('louka', 0.3, 0.625, 0.18), spot('louka', 0.62, 0.695, 0.19), spot('vysina', 0.392, 0.352, 0.095), spot('vysina', 0.55, 0.408, 0.1)]
        }
    };
    const ORDER = ['les', 'rybnik', 'pobrezi', 'savana', 'prales', 'hory'];
    // Kdo kam patří: kraj → druh místa → druh tvora a jeho velikost (vůči ostatním na stejném místě). Kdo tu není, patří do Sovího lesa.
    const KDO = {
        rybnik: {
            voda: { kachna: 0.8, labut: 1, husa: 0.95, mandarinka: 0.75, koi: 0.6, axolotl: 0.55, krevetka: 0.5 },
            breh: { cap: 1.5, lednacek: 0.65, mlok: 0.65, ptakopysk: 0.75, uzovka: 0.75, plamenak: 1.6 },
            louka: { slepice: 0.9, pav: 1.2, kulik: 0.6, snek: 0.5, beruska: 0.45, rumenice: 0.45, jesterka: 0.5, zelvicka: 0.55, dodo: 1.1, kivi: 0.75 },
            vetev: { vrabec: 0.9, vlastovka: 0.9, stehlik: 0.9, zvonek: 0.9, dudek: 1.05, vlhovec: 0.95, cetie: 0.85, mandelik: 1.05, vlha: 1, postolka: 1.2, sokol: 1.3, vazka: 0.85, svetluska: 0.8, kvesal: 1.2, origami: 1, robot: 1.2 }
        },
        pobrezi: {
            more: { kareta: 0.75, chobotnice: 0.7, konik: 0.6, lochneska: 1.3, pelikan: 1 },
            skala: { papuchalk: 0.9, alkoun: 0.95, tlustozoby: 0.95, albatros: 1.35 }
        },
        savana: {
            trava: { pstros: 1.1, emu: 0.95, triceratops: 1.1, stegosaurus: 1.15, brachiosaurus: 1.7, raptor: 0.95 },
            kamen: { varan: 1, agama: 0.85, gekon: 0.85, jezura: 0.95, amfisbaena: 0.95 },
            akacie: { archaeopteryx: 1, pterodaktyl: 1.4, bennu: 1.3 }
        },
        prales: {
            vetev: { tukan: 0.95, ara: 1.1, kakadu: 1, kolibrik: 0.65, chameleon: 0.9 },
            list: { strasna: 0.9, dvoubarva: 0.9, barvirska: 0.9, trojbarva: 0.9, rohatka: 1, tarantule: 0.95, golias: 0.95 },
            zem: { tinama: 0.7, naga: 1.15 }
        },
        hory: {
            led: { tucnak: 1 },
            skala: { dracek: 1, wyverna: 1.15, hydra: 1.2, bazilisek: 0.85, kokatrice: 0.75, salamandra: 0.65, krtnik: 0.7, snezna: 0.65 },
            louka: { jednorozec: 1.05, hipogryf: 1.05, cikavac: 0.6, cinskydrak: 1.15 },
            vysina: { fenix: 0.95, noh: 1.3, garuda: 1.15, aruna: 0.95, yatagarasu: 0.8, ohnivak: 1, motyl: 0.75 }
        }
    };
    const ME = {};
    for (const [kraj, types] of Object.entries(KDO)) for (const [t, who] of Object.entries(types)) for (const [sp, v] of Object.entries(who)) ME[sp] = { kraj, t, v };
    const LES = { kraj: 'les', t: 'police', v: 1 };
    const spOf = (sp) => String(sp || '').split('~')[0];
    const domovOf = (sp) => ME[spOf(sp)] || LES;
    const krajOf = (sp) => domovOf(sp).kraj;
    const fits = (kraj, index, sp) => { const k = KRAJE[kraj]; const s = k && k.spots[index % k.spots.length]; return Boolean(s) && domovOf(sp).kraj === kraj && domovOf(sp).t === s.t; };
    const perPage = (kraj) => KRAJE[kraj].spots.length;
    // Tvor ve vodě plave (je ponořený, bez stínu na zemi)
    const swims = (t) => t === 'voda' || t === 'more';
    // Nejmenší tvor na obrázku (podíl šířky), ať je vidět a dá se na něj klepnout
    const MIN = 0.062;
    const sizeAt = (kraj, index, sp) => Math.max(MIN, KRAJE[kraj].spots[index % perPage(kraj)].m * domovOf(sp).v);
    // Rozmístění v kraji: { místo: id }. Kdo má vybrané místo (pe ≥ 0) a sedí k němu, stojí na něm (o stejné místo rozhodne novější
    // stěhování), ostatní jdou v pořadí příchodu na první volné místo svého druhu. Místa 0 až n − 1 jsou 1. stránka.
    const arrange = (c, ids, kraj) => {
        const slots = {};
        const taken = (slot) => Object.prototype.hasOwnProperty.call(slots, slot);
        const seated = new Set();
        const placed = ids.filter(id => c[id].pe >= 0 && fits(kraj, c[id].pe, c[id].sp)).sort((a, b) => (c[b].peAt - c[a].peAt) || (a < b ? -1 : 1));
        for (const id of placed) if (!taken(c[id].pe)) { slots[c[id].pe] = id; seated.add(id); }
        for (const id of ids) {
            if (seated.has(id)) continue;
            let slot = 0;
            while (taken(slot) || !fits(kraj, slot, c[id].sp)) slot++;
            slots[slot] = id;
        }
        return slots;
    };
    return { arrange, domovOf, fits, KRAJE, krajOf, ORDER, perPage, sizeAt, swims };
});
