// Vzhled Sezóny Mudrlanta podle měsíce (season.js ho kreslí do karty, okna cesty a odhalení odměny; app.js do řádku na záložce Dnes).
// Sezóna je kalendářní měsíc a každý má vlastní náladu: obrázek cesty na kopec s truhlou oblečený do měsíce (icons/sezona/mesic-MM.webp,
// docs/OBRAZKY.md oddíl 69), barvy (.season-mMM v src/input.css: obloha karty, deska cesty, dárek) a ozdoby ve vektoru (decorHtml: girlanda
// nebo pás nahoře a drobný vzor, třeba světýlka a sníh v prosinci, rampouchy v lednu, listí v říjnu). Ozdoby jsou SVG přímo v HTML
// (přísné CSP nepovolí data: obrázky ani inline styly; barvy jsou atributy SVG), takže jsou ostré a v obou režimech stejné.
// Dál tu je cesta hada (5 × 4: liché řady zleva doprava, sudé zprava doleva, mezi dlaždicemi spojky), tajemný dárek na neodhalených
// stupních v barvách měsíce a ukázky barev: barevné téma jako vějíř vzorníku, barva doplňků jako kousek látky s cikcak okrajem.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantSeasonLook = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const pad2 = (n) => String(n).padStart(2, '0');
    // Nálada měsíce: id = motiv ozdob (name je jen pomůcka pro vývojáře, hráči se neukazuje: nadpis typu „Sníh a světýlka“ nic neříká, přání hráče 14. 12. 2026)
    const MOODS = [
        { id: 'led', name: 'Led a jinovatka' },
        { id: 'masopust', name: 'Masopust' },
        { id: 'snezenky', name: 'První sněženky' },
        { id: 'kapky', name: 'Aprílové počasí' },
        { id: 'kvety', name: 'Rozkvetlý máj' },
        { id: 'slunce', name: 'Slunce a slunečnice' },
        { id: 'more', name: 'Léto u moře' },
        { id: 'hvezdy', name: 'Padající hvězdy' },
        { id: 'skola', name: 'Zpátky do školy' },
        { id: 'listi', name: 'Listí a draci' },
        { id: 'lampiony', name: 'Lampiony' },
        { id: 'svetla', name: 'Sníh a světýlka' }
    ];
    // Měsíce, které už mají vlastní obrázek cesty (icons/sezona/mesic-MM.webp); ostatní ukážou společný obrázek Sezóny
    const ART_READY = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const monthOf = (id) => {
        const month = typeof id === 'number' ? id : Number(String(id || '').slice(5, 7));
        return month >= 1 && month <= 12 ? month : 0;
    };
    const moodOf = (id) => MOODS[monthOf(id) - 1] || null;
    const artSrc = (id) => (ART_READY.includes(monthOf(id)) ? `icons/sezona/mesic-${pad2(monthOf(id))}.webp` : 'icons/topics/sezona.webp');
    // Obrázek sezóny (karta, okno cesty, čip na úvodu): cesta na kopec s truhlou v náladě měsíce
    const artHtml = (id, cls) => `<img src="${artSrc(id)}" alt="" class="${cls} shrink-0 object-contain drop-shadow-md" data-season-art="${pad2(monthOf(id) || 0)}">`;

    // --- Ozdoby (SVG 400 × 100, nahoře pás asi 18 jednotek; vzor níž je průsvitný, text na kartě zůstane čitelný) ---
    const OUT = '#3b1424';
    const num = (value) => Math.round(value * 10) / 10;
    // Stejné rozmístění pokaždé (bez Math.random): jednoduchý los podle čísla měsíce
    const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    // Girlanda: drát prověšený mezi kotvami, k němu zavěšené věci (fn(x, y, index)) ve čtvrtinách každého oblouku
    const WIRE = [[-20, -1], [90, 0], [200, -1], [310, 0], [420, -1]];
    const quad = (a, c, b, t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
    const garland = ({ sag = 9, stroke = '#2b1a14', width = 1.4, hang, per = [0.22, 0.5, 0.78] }) => {
        let path = `M ${WIRE[0][0]} ${WIRE[0][1]}`;
        const items = [];
        let index = 0;
        for (let i = 1; i < WIRE.length; i++) {
            const a = WIRE[i - 1];
            const b = WIRE[i];
            const c = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + sag * 2];
            path += ` Q ${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
            for (const t of per) { const [x, y] = quad(a, c, b, t); items.push(hang(num(x), num(y), index++)); }
        }
        return `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>${items.join('')}`;
    };
    // Vločka: tři čáry a malé větvičky
    const flake = (x, y, r, color = '#ffffff', opacity = 0.7) => {
        const arms = [0, 60, 120].map(angle => `<line x1="${-r}" y1="0" x2="${r}" y2="0" transform="rotate(${angle})"/>`).join('');
        const twigs = [0, 60, 120, 180, 240, 300].map(angle => `<path d="M ${num(r * 0.55)} 0 l ${num(r * 0.3)} ${num(-r * 0.25)} M ${num(r * 0.55)} 0 l ${num(r * 0.3)} ${num(r * 0.25)}" transform="rotate(${angle})"/>`).join('');
        return `<g transform="translate(${x} ${y})" stroke="${color}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="${opacity}">${arms}${twigs}</g>`;
    };
    // Rozsypané tečky (sníh, bublinky) mimo horní pás, průsvitné
    const dots = (random, count, colors, { r0 = 0.8, r1 = 2, y0 = 14, y1 = 100, x0 = 0, x1 = 400, o0 = 0.35, o1 = 0.8 } = {}) => Array.from({ length: count }, (_, i) => {
        const x = num(x0 + random() * (x1 - x0));
        const y = num(y0 + random() * (y1 - y0));
        return `<circle cx="${x}" cy="${y}" r="${num(r0 + random() * (r1 - r0))}" fill="${colors[i % colors.length]}" opacity="${num(o0 + random() * (o1 - o0))}"/>`;
    }).join('');
    // Kvítek z pěti okvětních lístků
    const blossom = (x, y, r, petal, center, rotate = 0) => `<g transform="translate(${x} ${y}) rotate(${rotate})">${[0, 72, 144, 216, 288].map(angle => `<ellipse cx="0" cy="${num(-r * 0.62)}" rx="${num(r * 0.46)}" ry="${num(r * 0.62)}" transform="rotate(${angle})" fill="${petal}" stroke="${OUT}" stroke-width="0.7"/>`).join('')}<circle r="${num(r * 0.34)}" fill="${center}" stroke="${OUT}" stroke-width="0.6"/></g>`;
    const leaf = (x, y, size, color, rotate) => `<path d="M 0 ${-size} C ${num(size * 0.75)} ${num(-size * 0.45)} ${num(size * 0.62)} ${num(size * 0.55)} 0 ${size} C ${num(-size * 0.62)} ${num(size * 0.55)} ${num(-size * 0.75)} ${num(-size * 0.45)} 0 ${-size} Z M 0 ${-size} L 0 ${size}" transform="translate(${x} ${y}) rotate(${rotate})" fill="${color}" stroke="${OUT}" stroke-width="0.8"/>`;
    // Javorový list (zjednodušený, pět cípů)
    const maple = (x, y, s, color, rotate) => `<path d="M 0 ${num(-s)} L ${num(s * 0.28)} ${num(-s * 0.42)} L ${num(s * 0.9)} ${num(-s * 0.6)} L ${num(s * 0.55)} ${num(-s * 0.05)} L ${num(s * 0.95)} ${num(s * 0.25)} L ${num(s * 0.25)} ${num(s * 0.35)} L ${num(s * 0.12)} ${num(s * 0.95)} L 0 ${num(s * 0.55)} L ${num(-s * 0.12)} ${num(s * 0.95)} L ${num(-s * 0.25)} ${num(s * 0.35)} L ${num(-s * 0.95)} ${num(s * 0.25)} L ${num(-s * 0.55)} ${num(-s * 0.05)} L ${num(-s * 0.9)} ${num(-s * 0.6)} L ${num(-s * 0.28)} ${num(-s * 0.42)} Z" transform="translate(${x} ${y}) rotate(${rotate})" fill="${color}" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round"/>`;
    const star4 = (x, y, r, color, cls = '') => `<path${cls ? ` class="${cls}"` : ''} d="M 0 ${-r} Q ${num(r * 0.18)} ${num(-r * 0.18)} ${r} 0 Q ${num(r * 0.18)} ${num(r * 0.18)} 0 ${r} Q ${num(-r * 0.18)} ${num(r * 0.18)} ${-r} 0 Q ${num(-r * 0.18)} ${num(-r * 0.18)} 0 ${-r} Z" transform="translate(${x} ${y})" fill="${color}"/>`;

    const DECOR = {
        // Prosinec: girlanda barevných světýlek (blikají) a padající sníh
        svetla: (random) => {
            const colors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8'];
            const bulbs = garland({ sag: 8, hang: (x, y, i) => {
                const color = colors[i % colors.length];
                return `<g transform="translate(${x} ${num(y + 1)})"><circle class="season-twinkle season-tw-${i % 3}" cy="6.5" r="7.5" fill="${color}" opacity="0.35"/><rect x="-1.8" y="0" width="3.6" height="2.6" rx="0.6" fill="#4b5563" stroke="${OUT}" stroke-width="0.6"/><ellipse cy="6.3" rx="3" ry="4.1" fill="${color}" stroke="${OUT}" stroke-width="0.8"/><ellipse cx="-1" cy="5" rx="0.8" ry="1.3" fill="#ffffff" opacity="0.75"/></g>`;
            } });
            return dots(random, 34, ['#ffffff'], { r0: 0.8, r1: 2.1, y0: 16, o0: 0.35, o1: 0.85 }) + flake(372, 62, 5.5) + flake(258, 84, 4, '#ffffff', 0.5) + flake(140, 70, 3.5, '#ffffff', 0.45) + bulbs;
        },
        // Leden: rampouchy podél horního okraje, jinovatka a vločky
        led: (random) => {
            let path = 'M -5 -2 L 405 -2 L 405 3';
            for (let x = 405; x > -5;) {
                const w = 6 + random() * 7;
                const h = 5 + random() * 13;
                path += ` L ${num(x - w / 2)} ${num(3 + h)} L ${num(x - w)} 3`;
                x -= w + random() * 4;
            }
            path += ' L -5 3 Z';
            const flakes = [[350, 52, 6], [300, 80, 4.5], [205, 66, 4], [385, 88, 3.5], [120, 84, 3.5]].map(([x, y, r]) => flake(x, y, r, '#e0f2fe', 0.6)).join('');
            return `${dots(random, 22, ['#e0f2fe', '#ffffff'], { r0: 0.6, r1: 1.5, y0: 20, o0: 0.3, o1: 0.7 })}${flakes}<path d="${path}" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1" stroke-linejoin="round"/><path d="M -5 0.5 L 405 0.5" stroke="#ffffff" stroke-width="2.4"/>${[30, 96, 170, 250, 330].map(x => `<path d="M ${x} 4 l 1.4 6" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>`).join('')}`;
        },
        // Únor: masopustní praporky, konfety a serpentýny
        masopust: (random) => {
            const colors = ['#f472b6', '#a78bfa', '#facc15', '#2dd4bf', '#fb923c'];
            const flags = garland({ sag: 7, per: [0.14, 0.32, 0.5, 0.68, 0.86], hang: (x, y, i) => `<path d="M ${num(x - 4.5)} ${num(y)} L ${num(x + 4.5)} ${num(y)} L ${x} ${num(y + 10)} Z" fill="${colors[i % colors.length]}" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round"/>` });
            const confetti = Array.from({ length: 26 }, (_, i) => `<rect x="-1.4" y="-2.8" width="2.8" height="5.6" rx="0.6" fill="${colors[i % colors.length]}" opacity="${num(0.55 + random() * 0.4)}" transform="translate(${num(random() * 400)} ${num(18 + random() * 80)}) rotate(${Math.round(random() * 180)})"/>`).join('');
            const curls = [[330, 58, '#f472b6'], [230, 84, '#2dd4bf'], [385, 86, '#facc15']].map(([x, y, color]) => `<path d="M ${x} ${y} c 4 -6 9 -6 9 0 s -6 6 -2 10 s 9 2 10 -3" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>`).join('');
            return confetti + curls + flags;
        },
        // Březen: větvička se sněženkami a petrklíči, pár lístků
        snezenky: (random) => {
            const vine = garland({ sag: 7, stroke: '#4d7c0f', width: 1.8, hang: (x, y, i) => (i % 3 === 1
                ? blossom(x, num(y + 2), 4.2, '#fde047', '#f59e0b', i * 11)
                : `<g transform="translate(${x} ${y})"><path d="M 0 0 q 1 3 0 5" fill="none" stroke="#4d7c0f" stroke-width="1"/><ellipse cx="0" cy="4.2" rx="1.6" ry="1.2" fill="#65a30d"/><path d="M -3 5 Q -3.2 11 0 12.5 Q 3.2 11 3 5 Q 0 3.6 -3 5 Z" fill="#ffffff" stroke="${OUT}" stroke-width="0.7"/><path d="M -1 11.5 L 0 13 L 1 11.5" fill="#86efac"/></g>`) });
            const leaves = [[60, 6, 4, '#65a30d', 70], [150, 8, 3.6, '#84cc16', -60], [262, 7, 4, '#65a30d', 110], [352, 8, 3.6, '#84cc16', -70]].map(([x, y, s, c, r]) => leaf(x, y, s, c, r)).join('');
            const petals = Array.from({ length: 12 }, () => `<ellipse rx="1.3" ry="2.2" fill="${random() < 0.5 ? '#fef9c3' : '#ffffff'}" opacity="${num(0.35 + random() * 0.35)}" transform="translate(${num(random() * 400)} ${num(24 + random() * 74)}) rotate(${Math.round(random() * 180)})"/>`).join('');
            return petals + vine + leaves;
        },
        // Duben: déšť, mráček s duhou vpravo nahoře
        kapky: (random) => {
            const drops = Array.from({ length: 30 }, () => {
                const x = num(random() * 400);
                const y = num(10 + random() * 88);
                return `<path d="M 0 -3.4 Q 2.3 0 2.3 1.4 A 2.3 2.3 0 0 1 -2.3 1.4 Q -2.3 0 0 -3.4 Z" transform="translate(${x} ${y}) rotate(14)" fill="#bae6fd" opacity="${num(0.35 + random() * 0.4)}"/>`;
            }).join('');
            const rainbow = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].map((color, i) => { const r = 24 - i * 2.2; return `<path d="M ${num(338 - r)} 26 A ${num(r)} ${num(r)} 0 0 1 ${num(338 + r)} 26" fill="none" stroke="${color}" stroke-width="2.3" opacity="0.9"/>`; }).join('');
            const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M -17 4 Q -19 -4 -11 -5 Q -9 -13 0 -11 Q 7 -15 11 -7 Q 19 -7 17 2 Q 17 6 12 6 L -13 6 Q -17 6 -17 4 Z" fill="#ffffff" stroke="${OUT}" stroke-width="1"/><path d="M -8 -1 Q -6 -6 0 -6" fill="none" stroke="#e0f2fe" stroke-width="1.4"/></g>`;
            return `${drops}${rainbow}${cloud(360, 22, 0.85)}${cloud(318, 24, 0.6)}`;
        },
        // Květen: kvetoucí větvička a padající lístky
        kvety: (random) => {
            const twig = garland({ sag: 7, stroke: '#7c4a2d', width: 1.8, hang: (x, y, i) => (i % 2
                ? leaf(x, num(y + 3), 3.4, '#86efac', 150 + i * 20)
                : blossom(x, num(y + 1.5), 4.6, i % 4 ? '#fbcfe8' : '#ffffff', '#f472b6', i * 17)) });
            const petals = Array.from({ length: 18 }, () => `<ellipse rx="1.6" ry="2.6" fill="#fbcfe8" opacity="${num(0.4 + random() * 0.45)}" transform="translate(${num(random() * 400)} ${num(18 + random() * 80)}) rotate(${Math.round(random() * 180)})"/>`).join('');
            return petals + twig;
        },
        // Červen: slunce vpravo nahoře s paprsky, drobné slunečnice
        slunce: (random) => {
            const rays = Array.from({ length: 14 }, (_, i) => `<path d="M 0 -15 L 3 -27 L -3 -27 Z" transform="rotate(${i * (360 / 14)})" fill="#fde047" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round"/>`).join('');
            const sun = `<g transform="translate(358 4) scale(0.68)"><circle r="40" fill="#fef08a" opacity="0.18"/>${rays}<circle r="14" fill="#facc15" stroke="${OUT}" stroke-width="1.1"/><circle cx="-4" cy="-4" r="3.6" fill="#fef9c3" opacity="0.8"/></g>`;
            const flowers = [[24, 8, 4.5], [128, 6, 4], [232, 8, 4.4], [318, 6, 3.8]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${i * 20})">${Array.from({ length: 10 }, (_, k) => `<ellipse cy="${num(-r * 0.95)}" rx="${num(r * 0.32)}" ry="${num(r * 0.6)}" transform="rotate(${k * 36})" fill="#facc15" stroke="${OUT}" stroke-width="0.5"/>`).join('')}<circle r="${num(r * 0.55)}" fill="#78350f" stroke="${OUT}" stroke-width="0.6"/></g>`).join('');
            return dots(random, 16, ['#fef9c3', '#fde68a'], { r0: 0.7, r1: 1.6, y0: 20, o0: 0.25, o1: 0.6 }) + flowers + sun;
        },
        // Červenec: provaz s mušlemi a hvězdicemi, bublinky
        more: (random) => {
            const rope = garland({ sag: 7, stroke: '#d6b98c', width: 1.8, hang: (x, y, i) => (i % 3 === 0
                ? `<path d="M 0 -5 L 1.4 -1.6 L 5 -1.4 L 2.2 1 L 3.2 4.6 L 0 2.6 L -3.2 4.6 L -2.2 1 L -5 -1.4 L -1.4 -1.6 Z" transform="translate(${x} ${num(y + 6)}) rotate(${i * 13})" fill="#fb923c" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round"/>`
                : `<g transform="translate(${x} ${num(y + 5.5)})"><path d="M -4.6 2 Q -5 -4 0 -5 Q 5 -4 4.6 2 Q 0 4 -4.6 2 Z" fill="${i % 3 === 1 ? '#fecdd3' : '#fef3c7'}" stroke="${OUT}" stroke-width="0.8"/><path d="M -2 1.8 L 0 -4.4 L 2 1.8 M 0 2.4 L 0 -4.6" fill="none" stroke="${OUT}" stroke-width="0.5" opacity="0.6"/></g>`) });
            const bubbles = Array.from({ length: 16 }, () => `<circle cx="${num(random() * 400)}" cy="${num(22 + random() * 76)}" r="${num(1.2 + random() * 2.2)}" fill="none" stroke="#ccfbf1" stroke-width="0.9" opacity="${num(0.35 + random() * 0.4)}"/>`).join('');
            return bubbles + rope;
        },
        // Srpen: hvězdy (třpytí se) a dvě padající hvězdy
        hvezdy: (random) => {
            const stars = Array.from({ length: 22 }, (_, i) => star4(num(random() * 400), num(4 + random() * 94), num(1.4 + random() * 2.6), i % 4 ? '#fef3c7' : '#fbbf24', `season-twinkle season-tw-${i % 3}`)).join('');
            const shooting = [[250, 10, 0.9], [356, 30, 0.7]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M 0 0 L -46 -14" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/><path d="M 0 0 L -24 -7.3" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>${star4(0, 0, 4.2, '#fde047')}</g>`).join('');
            return stars + shooting;
        },
        // Září: pastelky podél horního okraje a první žluté listy
        skola: (random) => {
            const colors = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
            const crayons = Array.from({ length: 13 }, (_, i) => {
                const x = -8 + i * 33 + random() * 8;
                const color = colors[i % colors.length];
                return `<g transform="translate(${num(x)} -3) rotate(${num(-6 + random() * 12)})"><rect x="-3" y="-6" width="6" height="15" rx="1" fill="${color}" stroke="${OUT}" stroke-width="0.8"/><rect x="-3" y="2" width="6" height="2" fill="#ffffff" opacity="0.55"/><path d="M -3 9 L 0 15 L 3 9 Z" fill="#fde68a" stroke="${OUT}" stroke-width="0.8" stroke-linejoin="round"/><path d="M -1 13 L 0 15 L 1 13 Z" fill="${color}"/></g>`;
            }).join('');
            const leaves = Array.from({ length: 7 }, () => leaf(num(random() * 400), num(30 + random() * 66), num(3 + random() * 1.5), random() < 0.5 ? '#facc15' : '#fb923c', Math.round(random() * 360))).join('');
            return `<g opacity="0.75">${leaves}</g>${crayons}`;
        },
        // Říjen: padající listí a drak vpravo nahoře
        listi: (random) => {
            const colors = ['#f97316', '#dc2626', '#facc15', '#b45309'];
            const leaves = Array.from({ length: 16 }, (_, i) => (i % 3 ? maple : leaf)(num(random() * 400), num(6 + random() * 92), num(3.2 + random() * 2.4), colors[i % colors.length], Math.round(random() * 360))).join('');
            // Drak v horním pásu, ocas vlaje doprava (nezasahuje do textu karty)
            const kite = `<g transform="translate(292 9) scale(0.78)"><path d="M 9 3 C 18 8 24 -1 34 4 C 43 9 50 1 62 6" fill="none" stroke="#fef3c7" stroke-width="1.1" opacity="0.9"/>${[[20, 4.5], [36, 5], [52, 3.5]].map(([x, y]) => `<path d="M ${x - 2.5} ${y - 2} L ${x + 2.5} ${y + 2} M ${x - 2.5} ${y + 2} L ${x + 2.5} ${y - 2}" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round"/>`).join('')}<path d="M 0 -6 L 9 2 L 0 14 L -10 2 Z" fill="#facc15" stroke="${OUT}" stroke-width="1" stroke-linejoin="round"/><path d="M 0 -6 L 0 14 L -10 2 Z" fill="#38bdf8" stroke="${OUT}" stroke-width="1" stroke-linejoin="round"/><path d="M -10 2 L 9 2" stroke="${OUT}" stroke-width="0.8"/><path d="M 0 2 L 9 2 L 0 14 Z" fill="#ef4444" stroke="${OUT}" stroke-width="1" stroke-linejoin="round"/></g>`;
            return `<g opacity="0.65">${leaves}</g>${kite}`;
        },
        // Listopad: girlanda papírových lampionů se září
        lampiony: (random) => {
            const colors = ['#fb923c', '#ef4444', '#fbbf24'];
            const lanterns = garland({ sag: 7, per: [0.3, 0.7], hang: (x, y, i) => {
                const color = colors[i % colors.length];
                return `<g transform="translate(${x} ${num(y + 1)})"><circle class="season-twinkle season-tw-${i % 3}" cy="8" r="11" fill="${color}" opacity="0.28"/><path d="M 0 0 L 0 2" stroke="${OUT}" stroke-width="0.8"/><rect x="-3" y="1.6" width="6" height="2" rx="0.5" fill="#78350f" stroke="${OUT}" stroke-width="0.5"/><ellipse cy="8.4" rx="6" ry="5.6" fill="${color}" stroke="${OUT}" stroke-width="0.9"/><path d="M -2.6 3.6 Q -4 8.4 -2.6 13.2 M 2.6 3.6 Q 4 8.4 2.6 13.2" fill="none" stroke="${OUT}" stroke-width="0.5" opacity="0.55"/><ellipse cx="-2" cy="6.6" rx="1.2" ry="2" fill="#fef3c7" opacity="0.75"/><rect x="-2.4" y="13.4" width="4.8" height="1.8" rx="0.5" fill="#78350f" stroke="${OUT}" stroke-width="0.5"/></g>`;
            } });
            const mist = dots(random, 18, ['#fde68a', '#f5d0fe'], { r0: 0.7, r1: 1.7, y0: 24, o0: 0.2, o1: 0.55 });
            const leaves = Array.from({ length: 6 }, () => leaf(num(random() * 400), num(40 + random() * 56), num(3 + random()), '#a16207', Math.round(random() * 360))).join('');
            return `${mist}<g opacity="0.55">${leaves}</g>${lanterns}`;
        }
    };
    // Ozdoby měsíce: absolutně umístěné SVG přes celou kartu (kartu nic nerozšiřuje, horní pás je v jejím okraji).
    // band: false = bez horního pásu (nízká karta v Mém postupu, kde by girlanda zakryla nadpis), jen vzor pod ním
    const decorHtml = (id, cls = '', { band = true } = {}) => {
        const month = monthOf(id);
        const mood = MOODS[month - 1];
        if (!mood) return '';
        return `<svg class="season-decor season-decor-${mood.id}${cls ? ` ${cls}` : ''}" viewBox="0 ${band ? '0 400 100' : '26 400 74'}" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false" data-season-decor="${mood.id}">${DECOR[mood.id](rng(month * 7919))}</svg>`;
    };

    // --- Tajemný dárek (neodhalená věc na cestě): krabička v barvách měsíce (--gift1 krabice, --gift2 stuha; .season-mMM) ---
    const giftHtml = (cls = 'h-7 w-7') => `<svg class="season-gift ${cls} shrink-0" viewBox="0 0 32 32" aria-hidden="true" focusable="false" data-season-gift>
        <path class="season-gift-bow" d="M 16 9.5 C 12 3 6.5 4.2 8 8 C 9 10 13 10 16 9.5 Z M 16 9.5 C 20 3 25.5 4.2 24 8 C 23 10 19 10 16 9.5 Z" stroke="${OUT}" stroke-width="1.3" stroke-linejoin="round"/>
        <rect class="season-gift-box" x="5.5" y="14" width="21" height="14.5" rx="2.2" stroke="${OUT}" stroke-width="1.4"/>
        <rect class="season-gift-lid" x="3.8" y="9.6" width="24.4" height="5.6" rx="1.8" stroke="${OUT}" stroke-width="1.4"/>
        <rect class="season-gift-bow" x="14" y="9.6" width="4" height="18.9" stroke="${OUT}" stroke-width="1.1"/>
        <rect x="6.2" y="10.6" width="5" height="1.6" rx="0.8" fill="#ffffff" opacity="0.55"/>
        <rect x="7" y="16" width="1.6" height="8" rx="0.8" fill="#ffffff" opacity="0.3"/>
        <circle class="season-gift-bow" cx="16" cy="9.4" r="2" stroke="${OUT}" stroke-width="1.1"/>
    </svg>`;

    // --- Ukázky barev (odměny): téma = vějíř tří proužků vzorníku v odstínech tématu (data-theme nastaví --brand-*),
    // barva doplňků = kousek látky s cikcak okrajem, tkaním a stehy (.season-cloth-<barva> nastaví --cloth) ---
    const themeSwatchHtml = (themeId, size = 'h-7 w-7') => `<span class="season-vzornik relative inline-block ${size} shrink-0" data-theme="${themeId}" data-season-swatch="theme" aria-hidden="true"><span class="season-chip season-chip-1"></span><span class="season-chip season-chip-2"></span><span class="season-chip season-chip-3"></span><span class="season-chip-pin"></span></span>`;
    const CLOTHS = ['cervena', 'oranzova', 'zluta', 'zelena', 'modra', 'fialova', 'ruzova', 'cerna', 'vlastni'];
    const clothSwatchHtml = (colorId, size = 'h-7 w-7') => `<span class="season-cloth-wrap relative inline-flex ${size} shrink-0 items-center justify-center" data-season-swatch="color" aria-hidden="true"><span class="season-cloth season-cloth-${CLOTHS.includes(colorId) ? colorId : 'cervena'}"><span class="season-cloth-stitch"></span></span></span>`;

    // --- Cesta hada: stupeň → řada a sloupec (Tailwind třídy row-start-*, col-start-* napsané celé, ať je build najde) ---
    const ROWS = ['row-start-1', 'row-start-2', 'row-start-3', 'row-start-4'];
    const COLS = ['col-start-1', 'col-start-2', 'col-start-3', 'col-start-4', 'col-start-5'];
    const PER_ROW = 5;
    const cellOf = (tier) => {
        const row = Math.floor((tier - 1) / PER_ROW);
        const at = (tier - 1) % PER_ROW;
        return { row, col: row % 2 ? PER_ROW - 1 - at : at };
    };
    const cellClass = (tier) => { const { row, col } = cellOf(tier); return `${ROWS[row] || ''} ${COLS[col]}`; };
    // Směr spojky k dalšímu stupni: 'r' doprava, 'l' doleva, 'd' dolů (konec řady), '' poslední stupeň
    const linkOf = (tier, total = 20) => {
        if (tier >= total) return '';
        if (tier % PER_ROW === 0) return 'd';
        return cellOf(tier).row % 2 ? 'l' : 'r';
    };

    // Chybějící obrázek měsíce (nový měsíc offline, než se uloží do mezipaměti): náhradou společný obrázek Sezóny
    if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('error', (event) => {
            const img = event.target;
            if (img && img.tagName === 'IMG' && img.hasAttribute('data-season-art') && !img.src.endsWith('icons/topics/sezona.webp')) img.src = 'icons/topics/sezona.webp';
        }, true);
    }

    return { MOODS, ART_READY, monthOf, moodOf, artSrc, artHtml, decorHtml, giftHtml, themeSwatchHtml, clothSwatchHtml, CLOTHS, cellOf, cellClass, linkOf, PER_ROW };
});
