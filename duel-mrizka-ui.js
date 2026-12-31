// Karetní duel: mřížka karet před hrou (docs/sovicka/85-karetni-duel.md, oddíl 85.32). Používá ji obrazovka před hrou
// (duel-vyber-ui.js) a změna tvorů (duel-sestava-ui.js), pravidla hry nezná.
// - layout: co největší karty, aby se všechny vešly bez posouvání. Celá karta je 5 : 7, když na ni není místo, ukáže se nízká:
//   výřez s tvorem a pod ním proužek se jménem, stejně jako ruka o dvou řadách ve hře.
// - apply: nastaví velikost a každé kartě písmo jména tak, aby bylo co největší a celé jméno se vešlo.
// - create: pohyb karet (rozdání, přelet mezi místy, poskočení), jen transform a opacity. Při omezení pohybu se nic nehýbe.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelMrizka = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const FULL = 1.4; // výška celé karty k šířce
    const LOW = 0.86; // nejmenší výška nízké karty
    const LOW_MAX = 0.98;
    const FULL_BONUS = 1.25; // celá karta je hezčí, proto smí být o něco užší než nízká
    const MIN = 52; // užší karta už není čitelná
    const MINI = 56; // pod touhle šířkou se ukáže jen tvor, cena a jméno, síla by se na kartu nevešla
    const SMALL = 62; // pod touhle šířkou je síla menší, ať nezakrývá jméno
    const TIGHT = 0.068; // o kolik em jsou na malé kartě písmena blíž u sebe (.dv-mini)

    // Rozložení count karet do plochy width × height. cols = povolené počty sloupců, vrací null, když by karty byly užší než min
    const layout = (count, width, height, { cols = null, gap = 8, min = MIN, max = 104, low = true, full = true } = {}) => {
        const n = Math.max(1, count);
        const most = Math.min(n, Math.floor((width + gap) / (min + gap)));
        let best = null;
        for (const c of cols || Array.from({ length: Math.max(0, most) }, (_, i) => i + 1)) {
            const rows = Math.ceil(n / c);
            const room = (height - gap * (rows - 1)) / rows;
            const wide = Math.min(max, (width - gap * (c - 1)) / c);
            for (const [isLow, ratio] of [[false, FULL], [true, LOW]]) {
                if (isLow ? !low : !full) continue;
                const w = Math.floor(Math.min(wide, room / ratio) * 10) / 10;
                const filled = (c * w + gap * (c - 1)) / width; // prázdné okraje po stranách ubírají
                const score = w * (isLow ? 1 : FULL_BONUS) * (0.7 + 0.3 * filled);
                if (w >= min && (!best || score > best.score)) best = { cols: c, rows, gap, w, h: Math.floor((isLow ? Math.min(room, w * LOW_MAX) : w * FULL) * 10) / 10, low: isLow, score };
            }
        }
        return best;
    };
    const heightOf = (grid) => grid.rows * grid.h + (grid.rows - 1) * grid.gap;

    // --- Písmo jména: šířka textu v em podle skutečného písma aplikace ---
    const widths = new Map();
    let pen = null;
    const emWidth = (text) => {
        if (!widths.has(text)) {
            if (!pen) { pen = document.createElement('canvas').getContext('2d'); pen.font = `900 100px ${getComputedStyle(document.body).fontFamily}`; }
            widths.set(text, pen.measureText(text).width / 100);
        }
        return widths.get(text);
    };
    // Nejdelší jména z jednoho slova: kde se smí rozdělit na dva řádky (měkký spojovník, na jednom řádku není vidět)
    const SHY = '\u00ad';
    const SPLIT = { Brachiosaurus: `Brachio${SHY}saurus`, Archaeopteryx: `Archaeo${SHY}pteryx`, Mandarinka: `Manda${SHY}rinka` };
    // Jeden řádek, a když by byl moc drobný, dvě slova (nebo rozdělené slovo) pod sebou
    const nameFit = (name, w, widthOf = emWidth) => {
        const measure = (text) => widthOf(text) - (w < MINI ? TIGHT * text.length : 0);
        const room = w - (w < MINI ? 2 : 4);
        const cap = Math.max(11.5, w * 0.14);
        const one = Math.min(cap, room / measure(name));
        const parts = SPLIT[name] ? SPLIT[name].replace(SHY, '- ').split(' ') : name.split(' ');
        if (one >= 9.5 || parts.length < 2) return { size: one, two: false };
        const widest = Math.max(...parts.map(measure));
        // Nejdelší slovo (dvoubarevná) smí skoro až ke kraji proužku, ať písmo neklesne pod 8 bodů
        const two = Math.min(10, Math.max(room / widest, Math.min(8, (w - 0.6) / widest), Math.min(8.2, (w - 2) / widest)));
        return two > one ? { size: two, two: true } : { size: one, two: false };
    };
    // Jméno v dlaždici: nejdelší slovo se musí vejít do šířky a všechny řádky do výšky height
    const fitText = (el, { max, height }) => {
        let size = Math.min(max, el.clientWidth / Math.max(...el.textContent.trim().split(' ').map(word => emWidth(word))));
        const set = () => el.style.setProperty('--fs', `${size.toFixed(2)}px`);
        for (set(); el.offsetHeight > height && size > 8; set()) size -= 0.5;
    };
    // Napíše jméno do box (písmo --fs, třída cls = dva řádky); label = prvek s textem jména
    const setName = (box, label, w, cls) => {
        const name = label.textContent.trim().replaceAll(SHY, '');
        const { size, two } = nameFit(name, w);
        if (SPLIT[name]) label.textContent = two ? SPLIT[name] : name;
        box.style.setProperty('--fs', `${size.toFixed(2)}px`);
        box.classList.toggle(cls, two);
    };
    const fitNames = (el, w) => el.querySelectorAll('.dk-name').forEach(strip => setName(strip, strip.firstElementChild, w, 'dv-two'));
    const apply = (el, grid) => {
        el.classList.toggle('dv-low', grid.low);
        el.classList.toggle('dv-mini', grid.w < MINI);
        el.classList.toggle('dv-small', grid.w < SMALL);
        for (const [name, value] of [['--dk-w', `${grid.w}px`], ['--dk-h', `${grid.h}px`], ['--cols', grid.cols], ['--gap', `${grid.gap}px`]]) el.style.setProperty(name, value);
        fitNames(el, grid.w);
    };

    // --- Pohyb. ctx: { reduced(), speed() } ---
    const EASE = 'cubic-bezier(.2,.8,.3,1)';
    const create = (ctx) => {
        const run = (el, frames, duration, options = {}) => (el && el.animate && !ctx.reduced() ? el.animate(frames, { easing: EASE, ...options, duration: duration * ctx.speed(), delay: (options.delay || 0) * ctx.speed() }) : null);
        const center = (box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
        // Karty se rozdají z místa from (obdélník, třeba tlačítko Hrát) jedna po druhé
        const deal = (els, from) => {
            if (!from || ctx.reduced()) return;
            const start = center(from);
            const boxes = els.map(el => center(el.getBoundingClientRect()));
            els.forEach((el, i) => run(el, [
                { transform: `translate(${(start.x - boxes[i].x).toFixed(1)}px, ${(start.y - boxes[i].y).toFixed(1)}px) rotate(${i % 2 ? 14 : -14}deg) scale(.5)`, opacity: 0 },
                { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }
            ], 340, { delay: 90 + i * 26, fill: 'backwards' }));
        };
        // Karta přeletí z obdélníku from tam, kde je teď. lift = letí nad ostatními a cestou se nadzvedne
        const fly = (el, from, lift = false) => {
            const now = el.getBoundingClientRect();
            const [a, b] = [center(from), center(now)];
            const [dx, dy, scale] = [a.x - b.x, a.y - b.y, from.width / (now.width || 1)];
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.02) return;
            const at = (part, up = 0, grow = 1) => `translate(${(dx * part).toFixed(1)}px, ${(dy * part - up).toFixed(1)}px) scale(${((1 + (scale - 1) * part) * grow).toFixed(3)})`;
            const anim = run(el, lift ? [{ transform: at(1) }, { transform: at(0.45, 12, 1.14), offset: 0.5 }, { transform: 'none' }] : [{ transform: at(1) }, { transform: 'none' }], lift ? 380 : 260, lift ? { easing: 'ease-in-out' } : {});
            if (!anim || !lift) return;
            el.classList.add('dv-fly');
            anim.finished.catch(() => {}).then(() => el.classList.remove('dv-fly'));
        };
        // Karta zmizí do prvku to (třeba do záložky své skupiny): letí její kopie z obdélníku from
        const vanish = (el, from, to, host) => {
            if (ctx.reduced() || !to) return;
            const ghost = el.cloneNode(true);
            ghost.classList.add('dv-ghost');
            ghost.setAttribute('aria-hidden', 'true');
            for (const [name, value] of [['left', from.left], ['top', from.top], ['--dk-w', from.width], ['--dk-h', from.height]]) ghost.style.setProperty(name, `${value}px`);
            host.appendChild(ghost);
            const [a, b] = [center(from), center(to)];
            const anim = run(ghost, [{ transform: 'none', opacity: 1 }, { transform: `translate(${((b.x - a.x) * 0.5).toFixed(1)}px, ${((b.y - a.y) * 0.5 - 12).toFixed(1)}px) scale(.8)`, opacity: 1, offset: 0.55 }, { transform: `translate(${(b.x - a.x).toFixed(1)}px, ${(b.y - a.y).toFixed(1)}px) scale(.25)`, opacity: 0 }], 380, { easing: 'ease-in-out', fill: 'forwards' });
            if (!anim) { ghost.remove(); return; }
            anim.finished.catch(() => {}).then(() => ghost.remove());
        };
        const pop = (el, delay = 0) => run(el, [{ transform: 'scale(.6) rotate(-6deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(2deg)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], 320, { delay, fill: 'backwards' });
        const nudge = (el) => run(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], 260);
        return { run, deal, fly, vanish, pop, nudge };
    };

    return { MIN, SPLIT, layout, heightOf, nameFit, setName, fitText, apply, create };
});
