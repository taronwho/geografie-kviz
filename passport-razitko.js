// Kresba razítek cestovního pasu (passport.js) jako SVG: otisk inkoustem s dvojitou linkou, názvem státu, datem a drobnou vlajkou.
// Tvar, pootočení a obrázek dopravy patří ke státu napořád (počítají se z jeho QID), takže pas vypadá při každém otevření stejně.
// Čisté funkce bez DOMu, barvu dává currentColor (.pas-c-EU a další v src/input.css) a nerovnoměrný inkoust maska .pas-otisk.
// Žádné inline styly (CSP), poloha a pootočení jsou atributy SVG.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root.MudrlantPassport || (isNode ? require('./passport.js') : null), root.MudrlantCore || (isNode ? require('./quiz-core.js') : null));
    if (isNode) module.exports = api;
    else root.MudrlantPassportRazitko = api;
})(typeof self !== 'undefined' ? self : this, (Passport, Core) => {
    'use strict';
    const esc = (text) => Core.escapeHtml(String(text));
    const upper = (text) => String(text).toLocaleUpperCase('cs');
    const round = (value) => Math.round(value * 100) / 100;

    // Pevné „náhodné“ číslo ze státu; salt = pro co (tvar, pootočení, posun)
    const hash = (text) => { let h = 2166136261; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };
    const unit = (id, salt) => hash(`${salt}:${id}`) / 4294967296;

    // --- Písmo ---
    // Šířky písmen písma Oswald 600 v setinách velikosti (změřené v prohlížeči). Každý řádek má navíc textLength, takže se do razítka
    // vejde i s náhradním písmem, než se Oswald stáhne.
    const WIDTHS = { A: 54, B: 57, C: 55, D: 57, E: 44, F: 42, G: 57, H: 60, I: 29, J: 34, K: 55, L: 43, M: 69, N: 55, O: 58, P: 55, Q: 58, R: 58, S: 50, T: 44, U: 58, V: 52, W: 70, X: 51, Y: 49, Z: 43, 1: 38, 7: 43, ' ': 25, '.': 23, '-': 32 };
    const widthOf = (text) => [...upper(text).normalize('NFD')].reduce((sum, ch) => sum + (/[\u0300-\u036f]/.test(ch) ? 0 : (WIDTHS[ch] || 53) / 100), 0);
    // Slova názvu; krátká spojka „a“ zůstane s dalším slovem, ať nestojí na konci řádku
    const wordsOf = (name) => name.split(' ').reduce((out, word) => { if (out.length && out[out.length - 1] === 'a') out[out.length - 1] = `a ${word}`; else out.push(word); return out; }, []);
    // Nejlepší rozdělení názvu na daný počet řádků (nejkratší nejdelší řádek)
    const splitInto = (words, lines) => {
        if (lines === 1) return [words.join(' ')];
        let best = null, bestWidth = Infinity;
        for (let cut = 1; cut <= words.length - lines + 1; cut++) {
            const rows = [words.slice(0, cut).join(' '), ...splitInto(words.slice(cut), lines - 1)];
            const width = Math.max(...rows.map(widthOf));
            if (width < bestWidth) { best = rows; bestWidth = width; }
        }
        return best;
    };
    const LINE = 1.06;
    // Název do obdélníku w × h: { rows, size }; víc řádků jen když je písmo znatelně větší
    const fitName = (name, w, h, { max = 15, lines = 3 } = {}) => {
        const words = wordsOf(name);
        let best = null;
        for (let count = 1; count <= Math.min(lines, words.length); count++) {
            const rows = splitInto(words, count);
            const size = Math.min(max, w / Math.max(...rows.map(widthOf)), h / (count * LINE));
            if (!best || size > best.size * 1.12) best = { rows, size: round(size) };
        }
        return best;
    };
    const textRow = (text, x, y, size, cls = 'pas-pismo') => `<text x="${round(x)}" y="${round(y)}" font-size="${round(size)}" text-anchor="middle" textLength="${round(widthOf(text) * size)}" lengthAdjust="spacingAndGlyphs" class="${cls}">${esc(upper(text))}</text>`;
    // Řádky názvu vystředěné kolem výšky cy (velká písmena mají výšku asi 0,8 velikosti)
    const nameRows = ({ rows, size }, cx, cy) => rows.map((row, index) => textRow(row, cx, cy + size * 0.4 + (index - (rows.length - 1) / 2) * size * LINE, size)).join('');
    const dateRow = (day, x, y, size) => { const text = Passport.dayLabel(day); return `<text x="${round(x)}" y="${round(y)}" font-size="${round(size)}" text-anchor="middle" textLength="${round(widthOf(text) * size)}" lengthAdjust="spacingAndGlyphs" class="pas-datum">${esc(text)}</text>`; };
    // Text po oblouku kružnice se středem cx, cy; top = horní oblouk čtený zleva doprava, jinak spodní. id musí být na stránce jedinečné.
    const arcText = (id, text, { cx, cy, r, size, top = true, spread = 1 }) => {
        const length = widthOf(text) * size * spread, half = Math.min(Math.PI * 0.86, length / r / 2);
        const at = (angle) => `${round(cx + r * Math.sin(angle))} ${round(cy - r * Math.cos(angle) * (top ? 1 : -1))}`;
        return `<path id="${id}" d="M${at(-half)}A${r} ${r} 0 ${half > Math.PI / 2 ? 1 : 0} ${top ? 1 : 0} ${at(half)}" fill="none"/><text font-size="${round(size)}" class="pas-pismo"><textPath href="#${id}" textLength="${round(half * 2 * r)}" lengthAdjust="spacing">${esc(upper(text))}</textPath></text>`;
    };

    // --- Drobnosti ---
    // Vlajka vytištěná v razítku s tenkým rámečkem; stát bez vlajky v datech má místo ní hvězdu a stejná hvězda
    // (.pas-nahrada) nahradí vlajku, která se nestáhla
    const star = (cx, cy, r) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = Math.PI * i / 5, d = i % 2 ? r * 0.42 : r; return `${round(cx + d * Math.sin(a))} ${round(cy - d * Math.cos(a))}`; }).join('L')}Z" fill="currentColor" stroke="none"/>`;
    const flagAt = (url, cx, cy, w) => {
        const h = w * 2 / 3, x = round(cx - w / 2), y = round(cy - h / 2);
        const spare = star(cx, cy, h * 0.62);
        return url ? `<g data-pas-vlajka><image href="${esc(url)}" x="${x}" y="${y}" width="${round(w)}" height="${round(h)}" preserveAspectRatio="xMidYMid slice" class="pas-vlajka"/><rect x="${x}" y="${y}" width="${round(w)}" height="${round(h)}" fill="none" stroke="currentColor" stroke-width="0.7"/><g class="pas-nahrada">${spare}</g></g>` : spare;
    };
    // Čím se do země přijelo (jen ozdoba): letadlo, loď, vlak; políčko 24 × 24
    const RIDES = [
        'M17.8 19.2 16 11l3.5-3.5c1.5-1.5 2-3.5 1.5-4.5-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z',
        'M2 15h20l-3 6H5ZM6 13V8h12v5ZM10 6V2h4v4Z',
        'M6 2h12a2 2 0 0 1 2 2v12a3 3 0 0 1-3 3l2 3h-3l-1.5-3h-5L8 22H5l2-3a3 3 0 0 1-3-3V4a2 2 0 0 1 2-2ZM7 5v5h10V5ZM8 13.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM16 13.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z'
    ];
    const rideAt = (id, x, y, size) => `<path d="${RIDES[hash(`cesta:${id}`) % RIDES.length]}" fill="currentColor" fill-rule="evenodd" stroke="none" transform="translate(${round(x)} ${round(y)}) scale(${round(size / 24)})"/>`;
    // Dvojitá linka: silný a uvnitř tenký obrys
    const double = (outer, inner) => `<g fill="none" stroke="currentColor" stroke-linejoin="round"><g stroke-width="2.3">${outer}</g><g stroke-width="0.8">${inner}</g></g>`;
    const polygon = (points) => `<path d="M${points.map(point => point.join(' ')).join('L')}Z"/>`;
    const thin = (x1, y, x2) => `<path d="M${x1} ${y}H${x2}" fill="none" stroke="currentColor" stroke-width="0.8"/>`;

    // --- Tvary (políčko 100 × 88, kolem něj okraj na pootočení: maska inkoustu kreslí jen uvnitř SVG) ---
    const SHAPES = {
        obdelnik: ({ id, name, day, flag }) => `${double('<rect x="2" y="11" width="96" height="66" rx="8"/>', '<rect x="5.5" y="14.5" width="89" height="59" rx="5"/>')}
            ${flagAt(flag, 20.5, 23.6, 19)}${rideAt(id, 78, 17.8, 12)}${nameRows(fitName(name, 82, 25, { max: 17 }), 50, 46.8)}${thin(12, 61.5, 88)}${dateRow(day, 50, 71.3, 10.3)}`,
        sestiuhelnik: ({ name, day, flag }) => `${double(polygon([[25, 4], [75, 4], [97, 44], [75, 84], [25, 84], [3, 44]]), polygon([[27.2, 8], [72.8, 8], [92.5, 44], [72.8, 80], [27.2, 80], [7.5, 44]]))}
            ${flagAt(flag, 50, 19.5, 22)}${thin(14, 31, 86)}${thin(14, 58, 86)}${nameRows(fitName(name, 76, 24, { max: 16 }), 50, 44.5)}${dateRow(day, 50, 71, 10.3)}`,
        oval: ({ name, day, flag }) => `${double('<ellipse cx="50" cy="44" rx="48" ry="38"/>', '<ellipse cx="50" cy="44" rx="44" ry="34"/>')}
            ${flagAt(flag, 50, 22.5, 21)}${nameRows(fitName(name, 74, 24, { max: 16 }), 50, 45)}${dateRow(day, 50, 67.5, 10)}`,
        kruh: ({ uid, name, day, flag }) => {
            const size = Math.min(11, 90 / widthOf(name));
            return `${double('<circle cx="50" cy="44" r="42"/>', '<circle cx="50" cy="44" r="38.5"/><circle cx="50" cy="44" r="24"/>')}
            ${arcText(`${uid}n`, name, { cx: 50, cy: 44, r: 26.6, size, spread: 1.08 })}${arcText(`${uid}v`, 'vstup', { cx: 50, cy: 44, r: 35.2, size: 8, top: false, spread: 1.25 })}
            ${star(21.5, 58.5, 2.6)}${star(78.5, 58.5, 2.6)}${flagAt(flag, 50, 36.2, 23)}${dateRow(day, 50, 55.4, 8.4)}`;
        },
        stit: ({ name, day, flag }) => `${double('<path d="M13 4H87Q92 4 92 9V45C92 65 72 78 50 86 28 78 8 65 8 45V9Q8 4 13 4Z"/>', '<path d="M15 7.5H85Q88.5 7.5 88.5 11V45C88.5 62 70 74.5 50 82 30 74.5 11.5 62 11.5 45V11Q11.5 7.5 15 7.5Z"/>')}
            ${nameRows(fitName(name, 70, 25, { max: 15 }), 50, 23.5)}${thin(11.5, 38, 88.5)}${flagAt(flag, 50, 49, 22)}${dateRow(day, 50, 69, 9.8)}`,
        trojuhelnik: ({ name, day, flag }) => `${double(polygon([[50, 3], [97, 83], [3, 83]]), polygon([[50, 10.5], [90.6, 79.4], [9.4, 79.4]]))}
            ${flagAt(flag, 50, 39, 17)}${dateRow(day, 50, 57.6, 8.6)}${nameRows(fitName(name, 60, 14, { max: 13, lines: 1 }), 50, 68.5)}`
    };
    // Tvary, do kterých se název čitelně vejde; vybere je QID. Kruh má název po oblouku a trojúhelník jen krátká jména.
    const shapeOf = (cell) => {
        const width = widthOf(cell.name);
        const fits = ['obdelnik', 'sestiuhelnik', 'oval', 'stit', ...(width <= 8.4 ? ['kruh'] : []), ...(width <= 4.4 && !cell.name.includes(' ') ? ['trojuhelnik', 'trojuhelnik'] : [])];
        return fits[hash(`tvar:${cell.id}`) % fits.length];
    };
    // Pootočení −9 až 9 stupňů a posun o pár jednotek, ať stránka nevypadá jako tabulka
    const tiltOf = (id) => round((unit(id, 'sklon') - 0.5) * 18);
    const shiftOf = (id) => [round((unit(id, 'x') - 0.5) * 3), round((unit(id, 'y') - 0.5) * 3)];
    const MASKS = 6;
    const maskOf = (id) => `pas-m${hash(`inkoust:${id}`) % MASKS}`;
    // Oficiální název, který by v razítku vyšel nečitelně malý, má běžný krátký tvar (celý je v popisku)
    const SHORT = { 'Konžská demokratická republika': 'DR Kongo', 'Svatý Tomáš a Princův ostrov': 'Sv. Tomáš a Princův ostrov', 'Svatý Vincenc a Grenadiny': 'Sv. Vincenc a Grenadiny', 'Svatý Kryštof a Nevis': 'Sv. Kryštof a Nevis' };

    // Razítko státu; cell z passport.js book (id, name, day, flag). prefix = rozlišení více kreseb stejného státu na obrazovce
    const stampSvg = (cell, prefix = 'p') => {
        const [dx, dy] = shiftOf(cell.id);
        const name = SHORT[cell.name] || cell.name;
        const shape = shapeOf({ id: cell.id, name });
        return `<svg viewBox="-5 -2 110 92" aria-hidden="true" focusable="false" class="pas-otisk ${maskOf(cell.id)}" data-pas-tvar="${shape}"><g transform="translate(${dx} ${dy}) rotate(${tiltOf(cell.id)} 50 44)">${SHAPES[shape]({ id: cell.id, uid: `${prefix}-${cell.id}`, name, day: cell.day, flag: Passport.flagUrl(cell) })}</g></svg>`;
    };

    // Velké razítko za celý světadíl: zoubkovaná pečeť s názvem po oblouku, počtem států a dnem, kdy se světadíl doplnil
    const bigSvg = (continent) => {
        const C = 80, teeth = 36;
        const edge = Array.from({ length: teeth * 2 }, (_, i) => { const a = Math.PI * i / teeth, r = i % 2 ? 74 : 78.5; return `${round(C + r * Math.sin(a))} ${round(C - r * Math.cos(a))}`; }).join('L');
        const rays = Array.from({ length: 48 }, (_, i) => { const a = Math.PI * i / 24, from = 45.5, to = i % 2 ? 48 : 50; return `M${round(C + from * Math.sin(a))} ${round(C - from * Math.cos(a))}L${round(C + to * Math.sin(a))} ${round(C - to * Math.cos(a))}`; }).join('');
        const size = Math.min(15.5, 150 / widthOf(continent.name));
        const word = Passport.plural(continent.total, 'stát', 'státy', 'států').replace(/^\d+\s*/, '');
        return `<svg viewBox="-1 -1 162 162" aria-hidden="true" focusable="false" class="pas-otisk pas-m1"><g transform="rotate(-10 80 80)">
            <path d="M${edge}Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>
            <g fill="none" stroke="currentColor"><circle cx="80" cy="80" r="70.5" stroke-width="1"/><circle cx="80" cy="80" r="45.5" stroke-width="2.4"/><path d="${rays}" stroke-width="1"/><circle cx="80" cy="80" r="42" stroke-width="0.8"/></g>
            ${arcText(`pas-v-${continent.id}`, continent.name, { cx: C, cy: C, r: 53.5, size, spread: 1.1 })}${arcText(`pas-k-${continent.id}`, 'kompletní', { cx: C, cy: C, r: 65.5, size: 12, top: false, spread: 1.2 })}
            ${star(20.5, 91, 4.2)}${star(139.5, 91, 4.2)}
            ${star(80, 48.5, 4.4)}${star(68.5, 51, 3)}${star(91.5, 51, 3)}
            ${textRow(String(continent.total), C, 86, 33)}${textRow(word, C, 98.5, 11)}${dateRow(continent.doneDay, C, 110.5, 8.8)}
        </g></svg>`;
    };

    // --- Nerovnoměrný inkoust ---
    // Průhlednost bezešvé dlaždice size × size (0–255): většinou skoro plná, místy vybledlá, s drobnými zrnky papíru. Kreslí se jednou
    // a použije se jako maska všech razítek, žádný filtr, takže stránka se plynule posouvá i na slabém telefonu.
    const inkMask = (size, rng = Math.random) => {
        const noise = (cells) => {
            const grid = Array.from({ length: cells * cells }, () => rng());
            const ease = (t) => t * t * (3 - 2 * t);
            return (x, y) => {
                const gx = x / size * cells, gy = y / size * cells, x0 = Math.floor(gx), y0 = Math.floor(gy), tx = ease(gx - x0), ty = ease(gy - y0);
                const at = (i, j) => grid[((y0 + j) % cells) * cells + (x0 + i) % cells];
                return (at(0, 0) * (1 - tx) + at(1, 0) * tx) * (1 - ty) + (at(0, 1) * (1 - tx) + at(1, 1) * tx) * ty;
            };
        };
        const blotches = noise(7), cloudy = noise(19), grain = noise(Math.round(size / 2.6));
        const out = new Uint8ClampedArray(size * size);
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
            const wear = blotches(x, y) * 0.65 + cloudy(x, y) * 0.35, speck = grain(x, y);
            const base = 1 - Math.max(0, wear - 0.46) * 0.75;
            out[y * size + x] = 255 * Math.max(0.42, speck > 0.9 - Math.max(0, wear - 0.4) * 0.5 ? base * 0.62 : base);
        }
        return out;
    };

    return { SHAPES: Object.keys(SHAPES), MASKS, widthOf, wordsOf, fitName, shapeOf, tiltOf, stampSvg, bigSvg, inkMask };
});
