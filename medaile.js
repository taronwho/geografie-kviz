// Medaile za 1. až 3. místo v pořadích (pořadí dne miniher minigame-rank.js, Řetězovka chain.js, Kvíz dne daily-quiz.js, Víkendový kvíz
// weekend-quiz.js, skupiny groups.js): samolepka icons/topics/medaile-zlato|stribro|bronz.webp (docs/obrazky/85-vizual-her.md č. 2513–2515)
// místo emoji 🏆, které vypadá na každém telefonu jinak. Od 4. místa zůstává číslo („4.“).
// Obrázek má alt „1. místo“ (čtečka) a pevnou velikost menší než obrázek hráče v řádku, takže řádek nezmění výšku. Můj řádek na medailovém
// místě: medaile jednou vyskočí (třída medaile-ja, src/input.css, jen bez omezeného pohybu). Čistá funkce bez DOMu (testy v Node:
// tests/medaile.test.js). Pořadí výzvy a turnaje v app.js zatím ukazují pohár.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantMedaile = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KINDS = { 1: 'zlato', 2: 'stribro', 3: 'bronz' };
    const src = (place) => (KINDS[place] ? `icons/topics/medaile-${KINDS[place]}.webp` : '');
    // HTML místa v řádku pořadí: medaile (1. až 3. místo), jinak číslo s tečkou ('' bez platného místa).
    // cls = velikost obrázku (výchozí 20 px pro řádek s obrázkem hráče 24 px), me = můj řádek (medaile jednou vyskočí)
    const html = (place, { cls = 'h-5 w-5', me = false } = {}) => {
        const n = Number(place);
        if (!Number.isInteger(n) || n < 1) return '';
        if (!KINDS[n]) return `${n}.`;
        return `<img src="${src(n)}" alt="${n}. místo" data-medaile="${n}" class="medaile ${cls}${me ? ' medaile-ja' : ''}" draggable="false">`;
    };
    return { KINDS, src, html };
});
