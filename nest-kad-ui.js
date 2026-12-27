// Hnízdo: káď s vodou v Sovím lese (docs/sovicka/148-ryba-kreveta-dinosauri.md). Kdo dýchá pod vodou (Nest.isWaterSp: kapr koi,
// krevetka, mořský koník, axolotl, chobotnice), nesedí na větvi nasucho, ale stojí v dřevěné kádi: celá káď je za tvorem, přední stěna s vodou
// před ním (stejný obrázek, z něj vyříznutá maska, scripts/hnizdo-kad.py). Stejně les, stěhování mezi větvemi, kopie pod prstem
// i cesta z hnízda do lesa a zpátky. Kareta a Lochneska dýchají vzduch, ty sedí jako ostatní.
// ready = jsou obrázky ve složce icons/hnizdo? Dokud ne, tvorové sedí na větvi jako dřív. Po uložení obou souborů přepnout na true
// (hlídá tests/nest-kad.test.js). Polohy .hn-kad a .hn-v-kadi jsou v src/input.css.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestKadUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const NAMES = ['kad-les', 'kad-les-predek'];
    // Tvor v kádi: menší a výš, ať nohy zmizí za přední stěnou (src/input.css .hn-v-kadi). Cesta do lesa do téhle polohy přejde
    const POSE = 'translateY(-12%) scale(0.85)';
    // Rám obrázku a kde v něm káď stojí (scripts/hnizdo-kad.py FRAME_*, BOTTOM_Y): dno kádě sedí na větvi
    const FRAME = { w: 480, h: 224, water: 56, bottom: 209 };

    // ctx: Nest, ART, img(src, třídy), cut(maska, vnitřek) = světlo denní doby v obrysu
    const create = ({ Nest, ART, img, cut }) => {
        const [back, front] = NAMES.map(name => `${ART}/${name}.webp`);
        const FULL = 'absolute inset-0 h-full w-full object-contain';
        // look = druh, nebo druh~barva (Nest.lookOf)
        const needs = (look) => api.ready && Nest.isWaterSp(String(look || '').split('~')[0]);
        const box = (inner, where) => `<span class="hn-kad pointer-events-none absolute" data-kad="${where}" aria-hidden="true">${inner}</span>`;
        const pose = (inner) => `<span class="hn-v-kadi block h-full w-full">${inner}</span>`;
        return {
            needs, POSE,
            // Tvor ve scéně (světlo denní doby na kádi i na něm): bez kádě vrátí vnitřek beze změny
            wrap: (look, inner) => (needs(look) ? `${box(cut(back, img(back, FULL)), 'vzadu')}${pose(inner)}${box(cut(front, img(back, FULL)), 'vpredu')}` : inner),
            // Kopie pod prstem (samolepka beze světla scény)
            sticker: (look, inner) => (needs(look) ? `${box(img(back, FULL), 'vzadu')}${pose(inner)}${box(img(front, FULL), 'vpredu')}` : inner),
            // Obrázky ke stažení předem, když je mezi vzhledy tvor do kádě
            files: (looks) => (looks.some(needs) ? [back, front] : [])
        };
    };
    const api = { ready: false, create, FRAME, NAMES, POSE };
    return api;
});
