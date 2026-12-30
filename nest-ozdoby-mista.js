// Místa ozdob ve scéně Hnízda (docs/sovicka/204-ozdoby-ve-scene.md). Každé místo má souřadnice podle toho, co na jeho obrázku
// opravdu je: ['h', x, y] = hřebík na pevném povrchu (kmen, trám, stěna), ['s', x, y] = kde nic pevného není, stojí hůl
// zapíchnutá do země a věc visí na ní (x věci, y paty hole), ['z', x, y] = pata věci stojící na zemi, ['r', x, y, šířka] =
// řetěz přes dutinu. Všechno ve zlomcích obrázku pozadí (1080 × 1912). V trávě a mechu má věc u paty trs.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantOzdobyMista = api;
})(typeof self !== 'undefined' ? self : this, () => {
    const W = 1080;
    const H = 1912;
    const h = (x, y) => ['h', x, y];
    const s = (x, y) => ['s', x, y];
    const z = (x, y) => ['z', x, y];
    const M = (vlevo, vpravo, l, r, nahore) => ({ ...(nahore ? { nahore } : {}), vlevo, vpravo, 'mech-l': l, ...(r ? { 'mech-r': r } : {}) });
    const DUTINA = M(h(0.165, 0.4), h(0.88, 0.425), z(0.27, 0.625), z(0.735, 0.625), ['r', 0.5, 0.335, 0.64]);
    const MISTA = {
        nest: DUTINA,
        skala: M(h(0.105, 0.42), h(0.87, 0.42), z(0.215, 0.665), z(0.765, 0.64), ['r', 0.52, 0.375, 0.56]),
        krmitko: M(h(0.2, 0.455), h(0.9, 0.48), z(0.27, 0.695), z(0.83, 0.7), ['r', 0.42, 0.392, 0.44]),
        pravek: M(h(0.11, 0.4), h(0.91, 0.39), z(0.1, 0.65), z(0.93, 0.655)),
        jezirko: M(s(0.13, 0.475), h(0.84, 0.37), z(0.31, 0.665), z(0.86, 0.585)),
        prales: M(h(0.1, 0.36), h(0.87, 0.4), z(0.13, 0.635), z(0.9, 0.63)),
        zidka: M(h(0.13, 0.35), h(0.84, 0.355), z(0.2, 0.545), z(0.86, 0.525)),
        dvorek: M(h(0.13, 0.385), h(0.72, 0.4), z(0.21, 0.695), z(0.86, 0.71)),
        louka: M(s(0.13, 0.6), s(0.87, 0.59), z(0.08, 0.7), z(0.93, 0.68)),
        dilna: M(h(0.1, 0.455), h(0.83, 0.37), z(0.07, 0.7), z(0.87, 0.655)),
        hrad: M(h(0.27, 0.345), h(0.82, 0.465), z(0.17, 0.635), z(0.68, 0.665)),
        sopka: M(h(0.1, 0.4), h(0.9, 0.4), z(0.2, 0.66), z(0.8, 0.655)),
        sluj: M(h(0.15, 0.385), h(0.86, 0.395), z(0.1, 0.615), z(0.9, 0.64)),
        oaza: M(s(0.13, 0.55), h(0.79, 0.37), z(0.07, 0.695), z(0.92, 0.7)),
        laguna: M(s(0.17, 0.56), s(0.86, 0.555), z(0.07, 0.705), z(0.85, 0.71)),
        kra: M(s(0.13, 0.54), s(0.87, 0.57), z(0.15, 0.66), z(0.86, 0.665)),
        utes: M(h(0.1, 0.36), s(0.84, 0.59), z(0.12, 0.66)),
        nebesa: M(s(0.13, 0.655), h(0.91, 0.37), z(0.12, 0.72), z(0.93, 0.7)),
        lotos: M(s(0.13, 0.54), s(0.87, 0.54), z(0.13, 0.685), z(0.88, 0.7)),
        nora: M(h(0.1, 0.44), h(0.84, 0.375), z(0.07, 0.69), z(0.93, 0.69)),
        ohen: M(s(0.2, 0.67), h(0.88, 0.44), z(0.25, 0.7), z(0.83, 0.68)),
        stit: M(h(0.1, 0.39), h(0.87, 0.385), z(0.17, 0.715), z(0.9, 0.655)),
        horska: M(s(0.13, 0.55), s(0.87, 0.545), z(0.08, 0.66), z(0.92, 0.65)),
        savana: M(s(0.13, 0.555), s(0.87, 0.555), z(0.1, 0.66), z(0.9, 0.655)),
        potok: M(h(0.14, 0.385), h(0.81, 0.35), z(0.2, 0.65), z(0.88, 0.655)),
        kmen: M(s(0.13, 0.55), h(0.91, 0.36), z(0.24, 0.625), z(0.77, 0.62)),
        haj: M(s(0.13, 0.565), h(0.91, 0.35), z(0.09, 0.64), z(0.93, 0.64)),
        usvit: M(s(0.13, 0.68), h(0.73, 0.38), z(0.07, 0.715), z(0.91, 0.68)),
        vcelin: M(s(0.13, 0.6), s(0.87, 0.6), z(0.22, 0.665), z(0.79, 0.665)),
        jezero: M(s(0.13, 0.56), s(0.87, 0.535), z(0.1, 0.72), z(0.9, 0.66)),
        paseka: M(h(0.1, 0.36), h(0.91, 0.36), z(0.18, 0.675), z(0.82, 0.67)),
        svatyne: M(s(0.13, 0.6), h(0.84, 0.385), z(0.09, 0.7), z(0.93, 0.7)),
        tun: M(s(0.13, 0.56), s(0.87, 0.54), z(0.24, 0.7), z(0.9, 0.66)),
        tundra: M(s(0.13, 0.555), s(0.87, 0.55), z(0.1, 0.66), z(0.9, 0.66)),
        zeland: M(h(0.15, 0.4), h(0.84, 0.4), z(0.1, 0.665), z(0.9, 0.67)),
        koruna: M(h(0.09, 0.345), h(0.91, 0.455), z(0.07, 0.69), z(0.92, 0.68)),
        bazina: M(s(0.13, 0.53), s(0.87, 0.53), z(0.09, 0.66), z(0.92, 0.665)),
        sad: M(h(0.08, 0.36), h(0.86, 0.36), z(0.08, 0.7), z(0.92, 0.7)),
        vodopad: M(h(0.13, 0.4), h(0.87, 0.405), z(0.1, 0.66), z(0.9, 0.66)),
        mauricius: M(h(0.08, 0.37), h(0.92, 0.37), z(0.13, 0.725), z(0.87, 0.72)),
        hvezdnykruh: M(h(0.08, 0.4), h(0.92, 0.4), z(0.1, 0.7), z(0.9, 0.7)),
        pahorek: M(s(0.13, 0.64), s(0.87, 0.64), z(0.1, 0.7), z(0.9, 0.7)),
        duny: M(s(0.13, 0.545), h(0.91, 0.395), z(0.09, 0.71), z(0.91, 0.7)),
        ctyrlistky: M(s(0.13, 0.55), s(0.87, 0.55), z(0.09, 0.71), z(0.91, 0.71)),
        obsidian: M(s(0.13, 0.55), s(0.87, 0.55), z(0.07, 0.685), z(0.93, 0.68)),
        skaly: M(h(0.12, 0.335), h(0.89, 0.325), z(0.08, 0.7), z(0.93, 0.69))
    };
    // Kde u paty neroste tráva (písek, sníh, kámen, dřevo): věc tam má jen stín
    const HOLE = ['krmitko', 'skala', 'kra', 'oaza', 'laguna', 'duny', 'savana', 'haj', 'jezirko', 'zidka', 'dvorek', 'dilna', 'sopka', 'sluj', 'nebesa', 'lotos', 'nora', 'ohen', 'stit',
        'usvit', 'kmen', 'vcelin', 'koruna', 'obsidian', 'skaly', 'potok'];
    const trava = (id) => !HOLE.includes(id);
    // Velikosti v pixelech pozadí: visící věc 162, věc na zemi 124, hůl 125 × 352 se špičkou u hřebíku věci
    const VISI = 162;
    const STOJI = 124;
    const HUL = { w: 158, h: 352, tip: [0.905, 0.19], foot: 0.995 };
    const NAIL = 0.045; // hřebík v obrázku visící věci (od horního kraje)
    const r4 = (n) => Math.round(n * 10000) / 10000;
    const box = (x, y, w, hh) => [r4(Math.max(0, Math.min(W - w, x)) / W), r4(y / H), r4(w / W), r4(hh / H)];
    // Trs trávy přes spodní kraj věci nebo hole (scena-pata.webp, 320 × 90)
    const pata = (x, y, k) => box(x - 80 * k, y - 32 * k, 160 * k, 45 * k);
    const lay = (slot, m) => {
        if (!m) return null;
        const [kind, fx, fy] = m;
        const x = fx * W;
        const y = fy * H;
        if (kind === 'r') return { kind, box: box(x - m[3] * W / 2, y, m[3] * W, m[3] * W * 0.42) };
        if (kind === 'z') return { kind, box: box(x - STOJI / 2, y - STOJI * 0.92, STOJI, STOJI), pata: pata(x, y, 1) };
        const nail = kind === 's' ? y - (HUL.foot - HUL.tip[1]) * HUL.h : y;
        const item = box(x - VISI / 2, nail - VISI * NAIL, VISI, VISI);
        if (kind === 'h') return { kind, box: item };
        const flip = slot === 'vpravo';
        const hx = flip ? x - (1 - HUL.tip[0]) * HUL.w : x - HUL.tip[0] * HUL.w;
        const foot = hx + HUL.w * (flip ? 0.86 : 0.14);
        return { kind, box: item, flip, pata: pata(foot, y, 0.8), hul: [r4(hx / W), r4((nail - HUL.tip[1] * HUL.h) / H), r4(HUL.w / W), r4(HUL.h / H)] };
    };
    const place = (id) => MISTA[id] || MISTA.nest;
    const mista = (id) => Object.fromEntries(Object.entries(place(id)).map(([slot, m]) => [slot, lay(slot, m)]));
    const boxes = (id) => Object.fromEntries(Object.entries(mista(id)).map(([slot, m]) => [slot, m.box]));
    // Vrtulka větrníku je zvlášť, ať se může točit (střed a poloměr vypíše scripts/ozdoby-scena.py)
    const VRTULKA = { x: 0.4969, y: 0.3406, r: 0.3812 };
    // Jak se věc ve vánku hýbe (třídy v src/input.css, oddíl Ozdoby ve vánku); co tu není, stojí
    const POHYB = {
        venecek: 'houpe', 'kvetinovy-venec': 'houpe', lucernicka: 'houpe', lampion: 'houpe', 'pernikove-srdce': 'houpe', 'zvonek-zlaty': 'houpe', zvonkohra: 'houpe', 'ptaci-budka': 'houpe',
        vlajecka: 'vlni', hvezdicky: 'vlni', listi: 'vlni', levandule: 'klati'
    };
    const SVITI = ['lucernicka', 'lampion'];
    // Kreslení: hůl, věc a trs u paty. shown = [{ id, slot }], at(x, y, š, v) = data-at vrstvy přes celé pozadí
    const html = (id, shown, { art, at }) => {
        const spots = mista(id);
        const img = (name, cls, b, data = '') => `<img src="${art}/${name}.webp" alt="" draggable="false" ${data} class="${cls} absolute" ${at(...b)}>`;
        return shown.filter(d => spots[d.slot]).map(d => {
            const m = spots[d.slot];
            const [x, y, w, hh] = m.box;
            const sway = POHYB[d.id] ? ` hn-deco-${POHYB[d.id]}` : '';
            const late = d.slot === 'vpravo' || d.slot === 'mech-r' ? ' hn-deco-pozdeji' : '';
            const thing = img(`scena-${d.id}`, `hn-deco${sway || ' hn-deco-stoji'}${late} object-contain`, m.box, `data-deco="${d.id}" data-slot="${d.slot}" data-action="nest-deco"`);
            const wheel = () => {
                // Věc je ve svém čtverci celá, takže podíly obrázku platí i pro box
                const v = VRTULKA;
                return img('scena-vetrnik-vrtulka', `hn-deco hn-deco-toci${late} object-contain`, [x + (v.x - v.r) * w, y + (v.y - v.r) * hh, 2 * v.r * w, 2 * v.r * hh].map(r4), `data-deco-part="${d.slot}" data-action="nest-deco"`);
            };
            return [
                m.hul ? img('scena-hul', `hn-deco${m.flip ? ' hn-deco-zrcadlo' : ''} object-contain`, m.hul, 'data-deco-part') : '',
                thing,
                d.id === 'levandule' ? img('scena-levandule', `hn-deco hn-deco-klati-kvet${late} object-contain`, m.box, `data-deco-part="${d.slot}"`) : '',
                d.id === 'vetrnik' ? wheel() : '',
                SVITI.includes(d.id) ? `<span class="hn-deco-svetlo${late} absolute" ${at(...[x - w * 0.35, y - hh * 0.2, w * 1.7, hh * 1.7].map(r4))}></span>` : '',
                m.pata && trava(id) ? img('scena-pata', 'hn-deco object-contain', m.pata, 'data-deco-part') : ''
            ].join('');
        }).join('');
    };
    // Klepnutí na ozdobu: visící se rozhoupe a dokývá, řetěz se zavlní, větrník roztočí, levandule skloní, ostatní se zakymácí.
    // Pohyb se přičítá k vánku (composite add), další klepnutí začne znovu; při „omezit pohyb“ se nic neděje.
    const tlum = (prop, size, n) => {
        const steps = [{ transform: `${prop}(0deg)` }];
        for (let i = 0; i < n; i++) steps.push({ transform: `${prop}(${(size * (i % 2 ? -1 : 1) * (1 - i / n) ** 1.5).toFixed(2)}deg)` });
        return [...steps, { transform: `${prop}(0deg)` }].map(f => ({ ...f, easing: 'ease-in-out' }));
    };
    const KLEPNUTI = {
        houpe: [tlum('rotate', 19, 11), 4200],
        vlni: [tlum('skewX', 11, 9), 2600],
        klati: [tlum('skewX', 13, 9), 2600],
        toci: [[{ transform: 'rotate(0deg)' }, { transform: 'rotate(2160deg)' }], 4600, 'cubic-bezier(0.12, 0.7, 0.2, 1)'],
        stoji: [[0, 9, -7, 5, -3, 1.5, 0].map((r, i) => ({ transform: `translateY(${[0, -7, 0, -2, 0, 0, 0][i]}%) rotate(${r}deg)` })), 900]
    };
    const klepni = (el, still = false) => {
        const layer = el && el.closest('[data-nest-layer="vyzdoba"]');
        const slot = el && (el.dataset.slot || el.dataset.decoPart);
        const main = layer && layer.querySelector(`[data-deco][data-slot="${slot}"]`);
        if (!main || still) return '';
        const part = layer.querySelector(`[data-deco-part="${slot}"]`);
        const kind = main.dataset.deco === 'vetrnik' ? 'toci' : POHYB[main.dataset.deco] || 'stoji';
        const target = part || main;
        const [frames, duration, easing] = KLEPNUTI[kind];
        target.getAnimations().filter(a => a.id === 'klepnuti').forEach(a => a.cancel());
        target.animate(frames, { id: 'klepnuti', duration, easing: easing || 'linear', composite: 'add' });
        return kind;
    };
    // Tlačítko tvora je širší než tvor a sahá přes ozdoby po stranách: klepnutí mimo tvora, pod kterým je ozdoba, patří jí
    const podPrstem = (doc, x, y) => {
        const spot = doc.elementsFromPoint(x, y).find(el => el.classList.contains('hn-spot'));
        const r = spot && (spot.querySelector('.hn-cut') || spot).getBoundingClientRect();
        if (r && Math.abs(x - r.x - r.width / 2) < r.width * 0.3) return null;
        return doc.elementsFromPoint(x, y).find(el => el.dataset && el.dataset.action === 'nest-deco') || null;
    };
    const pripoj = (doc, still) => {
        doc.addEventListener('click', event => {
            if (!event.isTrusted || !event.target.closest || !event.target.closest('[data-nest-stage] .hn-spot')) return;
            const deco = podPrstem(doc, event.clientX, event.clientY);
            if (!deco) return;
            event.stopPropagation();
            event.preventDefault();
            klepni(deco, still());
        }, true);
    };
    return { KLEPNUTI, pripoj, MISTA, POHYB, boxes, klepni, html, mista, trava };
});
