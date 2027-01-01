// Dobývání, vzhled desky pro conquest.js, conquest-deska.js a conquest-ui.js: kované rohy rámu mapy, vrstvy „moje říše“ a „kam jde zaútočit“
// a značky na mapě bez překrývání. Čisté funkce bez DOMu.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestVzhled = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Kovaný roh rámu (kreslený pro levý horní roh, ostatní otočí CSS)
    const IRON = '<svg viewBox="0 0 34 34" aria-hidden="true" focusable="false"><path d="M3 12Q3 3 12 3H29Q32 3 31 6Q29 11 23 10.5Q19 10 17 13Q19 17 15 19Q11 21 11 24Q11 29 6 31Q3 32 3 29Z" fill="#e2a93c" stroke="#3c121c" stroke-width="2.4" stroke-linejoin="round"/>'
        + '<path d="M6.5 12.5Q6.5 6.5 12.5 6.5H25" fill="none" stroke="#ffe7a0" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="2.7" fill="#8a4b16" stroke="#3c121c" stroke-width="1.3"/></svg>';
    const cornersHtml = () => ['lh', 'ph', 'pd', 'ld'].map(id => `<span class="cq-iron cq-iron-${id}">${IRON}</span>`).join('');

    // Vrstvy mapy nad barvami: zlatý lem kolem celé mé říše (kreslí se jen ven z ní, mezi mými územími není nic) a čárkovaný obrys území,
    // na která teď jde zaútočit. mine, targets = seznamy území { id, d }, w a h = velikost mapy
    const empireSvg = (mine, { w, h, prefix }) => {
        if (!mine.length) return { defs: '', svg: '' };
        const d = mine.map(item => item.d).join('');
        return {
            defs: `<clipPath id="${prefix}-rise"><path d="M-60 -60H${w + 60}V${h + 60}H-60Z${d}" clip-rule="evenodd"/></clipPath>`,
            svg: `<g class="cq-empire" pointer-events="none" clip-path="url(#${prefix}-rise)"><path class="cq-empire-ink" d="${d}"/><path class="cq-empire-gold" d="${d}"/></g>`
        };
    };
    const targetsSvg = (targets) => {
        if (!targets.length) return '';
        const d = targets.map(item => item.d).join('');
        return `<g class="cq-targets" pointer-events="none"><path class="cq-target-fill" d="${d}"/><path class="cq-target-ink" d="${d}"/><path class="cq-target-dash" d="${d}"/></g>`;
    };

    // Značky bez překrývání. marks = [{ id, x, y, w, h, rank, flag }] v px displeje, (x, y) = střed spodní hrany; menší rank má přednost.
    // Vrací Map id → měřítko: 1 celá, SMALL zmenšená, 0 schovaná (jen vlaječka: majitele říká barva území, po přiblížení se ukáže)
    const SMALL = 0.68;
    const declutter = (marks) => {
        const placed = [];
        const out = new Map();
        const boxOf = (mark, k) => ({ x0: mark.x - mark.w * k / 2, x1: mark.x + mark.w * k / 2, y0: mark.y - mark.h * k, y1: mark.y });
        // Dotyk o pár px nevadí (kresby mají prázdné rohy)
        const free = (box) => placed.every(other => Math.min(box.x1, other.x1) - Math.max(box.x0, other.x0) < 2.5 || Math.min(box.y1, other.y1) - Math.max(box.y0, other.y0) < 2.5);
        [...marks].sort((a, b) => a.rank - b.rank || b.size - a.size).forEach(mark => {
            const full = boxOf(mark, 1);
            if (free(full)) { placed.push(full); out.set(mark.id, 1); return; }
            const small = boxOf(mark, SMALL);
            if (mark.flag && !free(small)) { out.set(mark.id, 0); return; }
            placed.push(small);
            out.set(mark.id, SMALL);
        });
        return out;
    };

    // Stavba na malém území (Slovinsko, Lucembursko): stojí na středu území a roste nahoru, takže by z dálky celá ležela v sousedním státě.
    // Když je vyšší než místo nad středem (room = poloměr území), zmenší se a posune dolů, nejvýš na svůj střed. Po přiblížení
    // se vejde a stojí jako dřív. tall = výška stavby ve stejných jednotkách. Vrací { k: měřítko, down: posun dolů }
    const MIN_SEAT = 0.72;
    const seat = (tall, room) => {
        if (!(tall > 0) || !(room > 0) || tall <= room) return { k: 1, down: 0 };
        const k = Math.max(MIN_SEAT, Math.min(1, 2.2 * room / tall));
        const high = tall * k;
        return { k, down: Math.max(0, Math.min(high / 2, high - room)) };
    };

    return { cornersHtml, empireSvg, targetsSvg, declutter, seat, SMALL };
});
