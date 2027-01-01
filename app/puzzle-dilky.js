// Tvary dílků Skládačky (puzzle.js, docs/sovicka/116-skladacka-dilky.md): dílek má výběžky a zářezy jako skutečné puzzle. Výběžek hrany
// mezi dvěma dílky je pro všechny stejný (z čísla hrany), takže se sousedé přesně doplňují. Okraj obrázku je rovný.
// Čistá logika bez DOMu: cesty SVG v souřadnicích obrázku. Obrazovky a ovládání má puzzle.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPuzzleDilky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Poloměr výběžku a jeho výška podle kratší strany dílku
    const KNOB = 0.11;
    const REACH = 1.92 * KNOB;

    // Směr výběžku hrany: 1 nebo -1, pevně podle čísla hrany (míchání bitů, ať se směry nestřídají jako šachovnice)
    const signOf = (kind, row, col) => {
        let value = (kind + 1) * 73856093 ^ (row + 1) * 19349663 ^ (col + 1) * 83492791;
        value = Math.imul(value ^ (value >>> 13), 1274126177);
        return ((value ^ (value >>> 16)) >>> 3) & 1 ? 1 : -1;
    };
    const fmt = (value) => String(Math.round(value * 10) / 10);
    // Hrana z bodu a do bodu b s výběžkem na stranu sign (vlevo ve směru chůze = 1), bez počátečního bodu
    const edge = ([ax, ay], [bx, by], sign, r) => {
        if (!sign) return `L${fmt(bx)} ${fmt(by)}`;
        const length = Math.hypot(bx - ax, by - ay);
        const ux = (bx - ax) / length, uy = (by - ay) / length;
        const point = (along, out) => `${fmt(ax + ux * (length / 2 + along * r) + uy * out * r * sign)} ${fmt(ay + uy * (length / 2 + along * r) - ux * out * r * sign)}`;
        return `L${point(-1.05, 0)}C${point(-0.5, 0)} ${point(-0.42, 0.32)} ${point(-0.62, 0.75)}`
            + `C${point(-1.4, 2.3)} ${point(1.4, 2.3)} ${point(0.62, 0.75)}C${point(0.42, 0.32)} ${point(0.5, 0)} ${point(1.05, 0)}L${fmt(bx)} ${fmt(by)}`;
    };
    // Dílek na místě piece v mřížce side × side obrázku width × height: uzavřená cesta
    const piecePath = (piece, side, width, height) => {
        const w = width / side, h = height / side;
        const row = Math.floor(piece / side), col = piece % side;
        const x = col * w, y = row * h;
        const r = Math.min(w, h) * KNOB;
        const a = [x, y], b = [x + w, y], c = [x + w, y + h], d = [x, y + h];
        // Vodorovná hrana (row, col) je pod dílkem (row, col), svislá vpravo od něj; proti směru chůze se strana otočí
        const top = row ? -signOf(0, row - 1, col) : 0;
        const right = col < side - 1 ? signOf(1, row, col) : 0;
        const bottom = row < side - 1 ? signOf(0, row, col) : 0;
        const left = col ? -signOf(1, row, col - 1) : 0;
        return `M${fmt(x)} ${fmt(y)}${edge(a, b, top, r)}${edge(b, c, right, r)}${edge(c, d, bottom, r)}${edge(d, a, left, r)}Z`;
    };
    // Všechny vnitřní řezy (deska pod dílky): vodorovné a svislé hrany jednou
    const cutsPath = (side, width, height) => {
        const w = width / side, h = height / side, r = Math.min(w, h) * KNOB;
        let path = '';
        for (let row = 0; row < side; row++) {
            for (let col = 0; col < side; col++) {
                const x = col * w, y = row * h;
                if (row < side - 1) path += `M${fmt(x + w)} ${fmt(y + h)}${edge([x + w, y + h], [x, y + h], signOf(0, row, col), r)}`;
                if (col < side - 1) path += `M${fmt(x + w)} ${fmt(y)}${edge([x + w, y], [x + w, y + h], signOf(1, row, col), r)}`;
            }
        }
        return path;
    };
    return { KNOB, REACH, signOf, piecePath, cutsPath };
});
