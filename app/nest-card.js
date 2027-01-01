// Sběratelská karta tvora z Hnízda (docs/SOVICKA.md oddíl 23): plátno 1080 × 1512 se skutečnými daty tvora (Nest.cardData: jméno,
// druh, vzácnost, sériové číslo, datum vylíhnutí, povaha, 4 vlastnosti, talent, nejlepší obor, naučená věta nebo fakt, znamení).
// Styl karty je samostatná vlastnost tvora (c.card, id z CARD_STYLES); padá a vylepšuje se podle nest-cards.js (oddíl 24, vzácnosti stylů
// v jediné tabulce STYLE_TIER). Bez c.card: dospělý jako dřív podle vzácnosti (defaultStyle), mládě náhled v Základním stylu.
// Tady jsou styly 1–5, styly 6–30 přidá nest-card-styles.js přes addStyles. Nový styl = řádek v registru s vlastní kreslicí funkcí.
// Kreslí se jen plátnem a obrázky ze stejného původu (CSP beze změny, plátno se nezamkne); písma jsou přibalená woff2 (fonts/, licence
// SIL OFL 1.1 v licence.html a fonts/OFL.txt) a načtou se přes FontFace, až když je karta potřeba. Bez písma se kreslí záložním.
// Sdílení souborem přes navigator.share (nest-photo.js share), jinak se PNG stáhne.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestCard = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const W = 1080;
    const H = 1512;
    const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
    const LATIN_EXT = 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF';
    // Písma (Google Fonts, SIL Open Font License 1.1): soubor = fonts/<file>-latin.woff2 a -latin-ext.woff2
    const FONTS = {
        fraunces: { family: 'Fraunces', file: 'fraunces', weight: '400 900', style: 'normal' },
        frauncesItalic: { family: 'Fraunces', file: 'fraunces-italic', weight: '400 700', style: 'italic' },
        courier: { family: 'Courier Prime', file: 'courier-prime', weight: '400', style: 'normal' },
        courierBold: { family: 'Courier Prime', file: 'courier-prime-bold', weight: '700', style: 'normal' },
        caveat: { family: 'Caveat', file: 'caveat', weight: '400 700', style: 'normal' },
        alfa: { family: 'Alfa Slab One', file: 'alfa-slab-one', weight: '400', style: 'normal' },
        oswald: { family: 'Oswald', file: 'oswald', weight: '400 700', style: 'normal' },
        cinzel: { family: 'Cinzel', file: 'cinzel', weight: '400 900', style: 'normal' },
        cinzelDeco: { family: 'Cinzel Decorative', file: 'cinzel-decorative-black', weight: '900', style: 'normal' },
        cormorant: { family: 'Cormorant Garamond', file: 'cormorant-garamond', weight: '500 700', style: 'normal' },
        cormorantItalic: { family: 'Cormorant Garamond', file: 'cormorant-garamond-italic', weight: '500 700', style: 'italic' },
        pirata: { family: 'Pirata One', file: 'pirata-one', weight: '400', style: 'normal' },
        baloo: { family: 'Baloo 2', file: 'baloo-2', weight: '400 800', style: 'normal' },
        // Písma stylů 6–30 (nest-card-styles.js); ext: false = jen latin (UnifrakturMaguntia jinou podmnožinu nemá)
        abril: { family: 'Abril Fatface', file: 'abril-fatface', weight: '400', style: 'normal' },
        oldStd: { family: 'Old Standard TT', file: 'old-standard-tt', weight: '400', style: 'normal' },
        oldStdBold: { family: 'Old Standard TT', file: 'old-standard-tt-bold', weight: '700', style: 'normal' },
        oldStdItalic: { family: 'Old Standard TT', file: 'old-standard-tt-italic', weight: '400', style: 'italic' },
        kalam: { family: 'Kalam', file: 'kalam', weight: '400', style: 'normal' },
        kalamBold: { family: 'Kalam', file: 'kalam-bold', weight: '700', style: 'normal' },
        patrick: { family: 'Patrick Hand', file: 'patrick-hand', weight: '400', style: 'normal' },
        shantell: { family: 'Shantell Sans', file: 'shantell-sans', weight: '400 800', style: 'normal' },
        bebas: { family: 'Bebas Neue', file: 'bebas-neue', weight: '400', style: 'normal' },
        playfair: { family: 'Playfair Display', file: 'playfair-display', weight: '400 900', style: 'normal' },
        playfairItalic: { family: 'Playfair Display', file: 'playfair-display-italic', weight: '400 900', style: 'italic' },
        fraktur: { family: 'UnifrakturMaguntia', file: 'unifrakturmaguntia', weight: '400', style: 'normal', ext: false },
        // Lilita One a Fredoka nemají č, ď, ě, ň, ř, ť, ů (jména se kreslila napůl náhradním písmem), od 25. 12. 2026 je zastupuje Baloo 2
        lilita: { family: 'Baloo 2', file: 'baloo-2', weight: '800', style: 'normal' },
        jetbrains: { family: 'JetBrains Mono', file: 'jetbrains-mono', weight: '400 800', style: 'normal' },
        fredoka: { family: 'Baloo 2', file: 'baloo-2', weight: '400 800', style: 'normal' },
        comfortaa: { family: 'Comfortaa', file: 'comfortaa', weight: '400 700', style: 'normal' },
        dancing: { family: 'Dancing Script', file: 'dancing-script', weight: '400 700', style: 'normal' },
        chakra: { family: 'Chakra Petch', file: 'chakra-petch-medium', weight: '500', style: 'normal' },
        chakraBold: { family: 'Chakra Petch', file: 'chakra-petch-bold', weight: '700', style: 'normal' },
        rubik: { family: 'Rubik', file: 'rubik', weight: '400 900', style: 'normal' }
    };
    const FALLBACK = { serif: 'Georgia, "Times New Roman", serif', sans: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif', mono: '"Courier New", monospace', hand: '"Comic Sans MS", "Segoe Print", cursive' };
    const fam = (key, fb = 'serif') => `"${FONTS[key].family}", ${FALLBACK[fb]}`;
    const loaded = new Set();
    const loading = new Map(); // klíč písma → slib: druhá karta kreslená zároveň na totéž písmo také počká
    const loadFonts = async (keys, timeout = 5000) => {
        if (!root.FontFace || !root.document || !root.document.fonts) return false;
        const all = [];
        for (const key of keys) {
            if (!FONTS[key]) continue;
            if (loading.has(key)) { all.push(loading.get(key)); continue; }
            loaded.add(key);
            const jobs = [];
            const f = FONTS[key];
            for (const [part, range] of f.ext === false ? [['latin', LATIN]] : [['latin', LATIN], ['latin-ext', LATIN_EXT]]) {
                try {
                    const face = new root.FontFace(f.family, `url(fonts/${f.file}-${part}.woff2) format('woff2')`, { style: f.style, weight: f.weight, unicodeRange: range, display: 'block' });
                    root.document.fonts.add(face);
                    jobs.push(face.load().catch(() => null));
                } catch (error) { /* bez písma záložní */ }
            }
            loading.set(key, Promise.all(jobs));
            all.push(loading.get(key));
        }
        let timer = null;
        await Promise.race([Promise.all(all), new Promise(resolve => { timer = setTimeout(resolve, timeout); })]);
        clearTimeout(timer);
        return true;
    };

    // ---------- Kreslicí pomůcky ----------
    const font = (ctx, f) => { ctx.font = `${f.style || 'normal'} ${f.weight || 400} ${Math.round(f.size)}px ${f.family}`; };
    const spacingOk = (ctx) => 'letterSpacing' in ctx;
    const textWidth = (ctx, text, f) => {
        font(ctx, f);
        const sp = f.spacing || 0;
        if (!sp) return ctx.measureText(text).width;
        return ctx.measureText(text).width + sp * Math.max(0, [...text].length - 1);
    };
    // Text s mezerami mezi písmeny (ctx.letterSpacing, jinak po znacích); align left | center | right
    const text = (ctx, value, x, y, f, align = 'left') => {
        const t = String(value);
        font(ctx, f);
        ctx.fillStyle = f.color || '#000';
        const sp = f.spacing || 0;
        const w = textWidth(ctx, t, f);
        const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        if (!sp) { ctx.fillText(t, left, y); return w; }
        if (spacingOk(ctx)) { ctx.letterSpacing = `${sp}px`; ctx.fillText(t, left, y); ctx.letterSpacing = '0px'; return w; }
        let at = left;
        for (const ch of t) { ctx.fillText(ch, at, y); at += ctx.measureText(ch).width + sp; }
        return w;
    };
    // Velikost písma, aby se text vešel na šířku (nikdy se nezkracuje, jen zmenší; pod min se zalomí přes wrap)
    const fitSize = (ctx, value, f, maxW, min) => {
        let size = f.size;
        while (size > min && textWidth(ctx, value, { ...f, size }) > maxW) size -= 1;
        return size;
    };
    // Zalomení po slovech (příliš dlouhé slovo po znacích); vrací řádky
    // Jednopísmenné předložky a spojky nezůstanou na konci řádku („v sadech“, „a u vesnic“): nezlomitelná mezera za nimi
    const glue = (value) => String(value).replace(/(?<=^|[\s\u00a0])([vVkKsSzZoOuUaAiI]) /g, '$1\u00a0');
    const wrap = (ctx, value, f, maxW) => {
        const words = glue(value).split(/[ \t\n]+/).filter(Boolean);
        const lines = [];
        let line = '';
        for (const word of words) {
            const next = line ? `${line} ${word}` : word;
            if (textWidth(ctx, next, f) <= maxW || !line) {
                if (!line && textWidth(ctx, word, f) > maxW) {
                    let part = '';
                    for (const ch of word) { if (textWidth(ctx, part + ch, f) > maxW && part) { lines.push(part); part = ch; } else part += ch; }
                    line = part;
                } else line = next;
            } else { lines.push(line); line = word; }
        }
        if (line) lines.push(line);
        return lines;
    };
    // Odstavec do rámečku: zmenšuje písmo, dokud se všechny řádky nevejdou do výšky (lh = násobek velikosti)
    const fitBox = (ctx, value, f, maxW, maxH, lh, min) => {
        let size = f.size;
        let lines = wrap(ctx, value, { ...f, size }, maxW);
        while (size > min && lines.length * size * lh > maxH) { size -= 1; lines = wrap(ctx, value, { ...f, size }, maxW); }
        return { size, lines, height: lines.length * size * lh };
    };
    const paragraph = (ctx, value, x, y, f, maxW, maxH, lh, min, align = 'left') => {
        const box = fitBox(ctx, value, f, maxW, maxH, lh, min);
        box.lines.forEach((line, i) => text(ctx, line, align === 'center' ? x + maxW / 2 : x, y + box.size * (0.82 + i * lh), { ...f, size: box.size }, align));
        return box;
    };
    // Bohatý text: úseky { text, f } (písmo a barva) a obrázky { img, size }, zalomené po slovech; vrací výšku. scale zmenší vše.
    const richLayout = (ctx, runs, maxW, lh, scale = 1) => {
        const tokens = [];
        for (const run of runs) {
            if (run.img !== undefined) { tokens.push({ img: run.img, w: run.size * scale + 8 * scale, size: run.size * scale }); continue; }
            const f = { ...run.f, size: run.f.size * scale };
            glue(run.text).split(/([ \t\n]+)/).forEach(part => { if (part) tokens.push({ text: part, f, space: /^[ \t\n]+$/.test(part), w: textWidth(ctx, part, f) }); });
        }
        const lines = [[]];
        let width = 0;
        for (const token of tokens) {
            if (token.space && !lines[lines.length - 1].length) continue;
            if (!token.space && width + token.w > maxW && lines[lines.length - 1].length) { lines.push([]); width = 0; }
            if (token.space && !lines[lines.length - 1].length) continue;
            lines[lines.length - 1].push(token);
            width += token.w;
        }
        const base = runs.find(run => run.f) ? runs.find(run => run.f).f.size * scale : 20;
        return { lines, height: lines.length * base * lh, base };
    };
    const rich = (ctx, runs, x, y, maxW, maxH, lh, minScale = 0.6) => {
        let scale = 1;
        let layout = richLayout(ctx, runs, maxW, lh, scale);
        while (scale > minScale && layout.height > maxH) { scale -= 0.03; layout = richLayout(ctx, runs, maxW, lh, scale); }
        layout.lines.forEach((line, i) => {
            let at = x;
            const by = y + layout.base * (0.82 + i * lh);
            for (const token of line) {
                if (token.img) { if (token.img.image) ctx.drawImage(token.img.image, at + 4 * scale, by - token.size * 0.8, token.size, token.size); at += token.w; continue; }
                text(ctx, token.text, at, by, token.f);
                at += token.w;
            }
        });
        return layout;
    };
    const roundRect = (ctx, x, y, w, h, r) => {
        const rr = typeof r === 'number' ? [r, r, r, r] : r;
        ctx.beginPath();
        ctx.moveTo(x + rr[0], y);
        ctx.arcTo(x + w, y, x + w, y + h, rr[1]);
        ctx.arcTo(x + w, y + h, x, y + h, rr[2]);
        ctx.arcTo(x, y + h, x, y, rr[3]);
        ctx.arcTo(x, y, x + w, y, rr[0]);
        ctx.closePath();
    };
    const starPath = (ctx, x, y, outer, inner, points, rot = -Math.PI / 2) => {
        ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const r = i % 2 ? inner : outer;
            const a = rot + Math.PI * i / points;
            if (i) ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); else ctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
        }
        ctx.closePath();
    };
    const sparkle = (ctx, x, y, s, color = '#fffbe8', glow = 'rgba(255,230,160,.9)') => {
        ctx.save();
        ctx.shadowColor = glow;
        ctx.shadowBlur = s * 0.6;
        ctx.fillStyle = color;
        starPath(ctx, x, y, s, s * 0.3, 4);
        ctx.fill();
        ctx.restore();
    };
    // Obrázek vepsaný do obdélníku se zachovaným poměrem stran
    const contain = (ctx, image, x, y, w, h) => {
        if (!image) return null;
        const iw = image.naturalWidth || image.width || w;
        const ih = image.naturalHeight || image.height || h;
        const k = Math.min(w / iw, h / ih);
        const dw = iw * k;
        const dh = ih * k;
        ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        return { x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh };
    };
    const canvas = (w, h) => {
        const el = root.document.createElement('canvas');
        el.width = Math.max(1, Math.round(w));
        el.height = Math.max(1, Math.round(h));
        return el;
    };
    // Přebarvení obrázku po pixelech (šedá, jedna barva podle jasu): náhrada ctx.filter, který Safari neumí
    const recolor = (image, fn) => {
        if (!image || !root.document) return null;
        const w = image.naturalWidth || image.width;
        const h = image.naturalHeight || image.height;
        const el = canvas(w, h);
        const c = el.getContext('2d');
        c.drawImage(image, 0, 0);
        try {
            const data = c.getImageData(0, 0, w, h);
            const px = data.data;
            for (let i = 0; i < px.length; i += 4) {
                const l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
                const [r, g, b, a] = fn(l, px[i + 3]);
                px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
            }
            c.putImageData(data, 0, 0);
        } catch (error) { return image; }
        return el;
    };
    const gray = (image, alpha = 0.3) => recolor(image, (l, a) => { const v = Math.round(150 + 90 * l); return [v, v, v, a * alpha]; });
    const ink = (image, [r, g, b], alpha = 1) => recolor(image, (l, a) => [r + (255 - r) * l * 0.25, g + (255 - g) * l * 0.25, b + (255 - b) * l * 0.25, a * alpha * (1 - l * 0.55)]);
    const gold = (image) => recolor(image, (l, a) => [Math.round(120 + 135 * l), Math.round(80 + 130 * l), Math.round(20 + 90 * l), a]);
    // Opakovaný vzor z obrázku (textura) přes celou plochu
    const tile = (ctx, image, x, y, w, h, size) => {
        if (!image) return;
        const el = canvas(size, size);
        el.getContext('2d').drawImage(image, 0, 0, size, size);
        const pattern = ctx.createPattern(el, 'repeat');
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
    };
    // Náhoda ze semínka (hvězdné nebe, potrhaný okraj): stejná karta = stejný obrázek
    const rng = (seed) => { let s = seed % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
    const seedOf = (text) => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 2147483646 + 1; };
    const shadow = (ctx, color, blur, x = 0, y = 0) => { ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.shadowOffsetX = x; ctx.shadowOffsetY = y; };
    const noShadow = (ctx) => shadow(ctx, 'transparent', 0, 0, 0);
    const linear = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, color]) => g.addColorStop(at, color)); return g; };
    const radial = (ctx, x, y, r0, r1, stops, x1 = x, y1 = y) => { const g = ctx.createRadialGradient(x, y, r0, x1, y1, r1); stops.forEach(([at, color]) => g.addColorStop(at, color)); return g; };
    // Duhová fólie: opakovaný přechod pod úhlem (repeating-linear-gradient 115deg z návrhu)
    const HOLO = ['#ff8ad8', '#ffcf6e', '#9bffb8', '#74c6ff', '#b48cff'];
    const holo = (ctx, x, y, w, h, period = 350, angle = 115) => {
        const a = (angle - 90) * Math.PI / 180;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const len = Math.abs(w * dx) + Math.abs(h * dy);
        const cx = x + w / 2;
        const cy = y + h / 2;
        const g = ctx.createLinearGradient(cx - dx * len / 2, cy - dy * len / 2, cx + dx * len / 2, cy + dy * len / 2);
        const cycles = len / period;
        for (let i = 0; i <= Math.ceil(cycles * HOLO.length); i++) {
            const at = i / (cycles * HOLO.length);
            if (at > 1) break;
            g.addColorStop(at, HOLO[i % HOLO.length]);
        }
        return g;
    };
    const sorted = (traits) => [...TRAIT_ORDER].sort((a, b) => traits[b] - traits[a] || TRAIT_ORDER.indexOf(a) - TRAIT_ORDER.indexOf(b));
    const TRAIT_ORDER = ['m', 'o', 'h', 'p'];
    const TRAIT_NAMES = { m: 'Moudrost', o: 'Odvaha', h: 'Hravost', p: 'Pouto' };
    const starText = (n, max = 3) => `${'★'.repeat(n)}${'☆'.repeat(Math.max(0, max - n))}`;
    const date = (day) => { const [y, m, d] = String(day).split('-').map(Number); return `${d}. ${m}. ${y}`; };

    // ---------- Texty karty z dat tvora ----------
    // Vzácnost na kartě: legendární tvor (d.legend, Nest.isLegendSp) má vlastní slovo, jinak podle d.tier. TIER_ADJ samotný přívlastek.
    const TIER_WORD = { bezne: 'běžný druh', vzacne: 'vzácný druh', super: 'super vzácný tvor', legend: 'legendární tvor', bozske: 'božský tvor' };
    const TIER_ADJ = { bezne: 'běžný', vzacne: 'vzácný', super: 'super vzácný', legend: 'legendární', bozske: 'božský' };
    const rankOf = (d) => (d.divine ? 'bozske' : d.legend && d.tier === 'super' ? 'legend' : d.tier);
    const tierAdj = (d) => TIER_ADJ[rankOf(d)] || '';
    const COLOR_WORD = { vzacne: 'vzácná barva', trpytiva: 'třpytivá barva', vzor: 'výjimečný vzor', forma: 'přirozená forma' };
    const textsOf = (d) => {
        const f = (fem, masc) => (d.fem ? fem : masc);
        const egg = d.ck === 'e';
        // Karta ze Sbírky karet (oddíl 32, ck 'b'): dospělý druh z balíčku karet, bez živého tvora; d.trade = karta z výměny (oddíl 33b)
        const pack = d.ck === 'b';
        // Karta koupená na burze (oddíl 34): ve sbírce s původem „Z burzy“
        const market = pack && d.from === 'burza';
        const color = d.color && d.color.id !== 'puvodni'
            ? (d.color.tier === 'bezne' ? `barva ${d.color.name}` : `${COLOR_WORD[d.color.tier]} ${d.color.name}`)
            : d.color ? 'původní barva' : '';
        const sentence = d.sentence ? d.sentence.text : '';
        return {
            // Karta vejce (oddíl 30): den, odkdy vejce leží v hnízdě, a vzácnost vejce; po vylíhnutí poznámka, kdo se z něj vylíhl
            hatchedWord: egg ? 'V hnízdě od' : market ? 'Z Burzy' : pack ? (d.trade ? 'Z výměny' : 'Z balíčku') : f('Vylíhla se', 'Vylíhl se'), learnedWord: f('Naučila se v kvízu', 'Naučil se v kvízu'),
            tier: egg ? d.tierWord : TIER_WORD[rankOf(d)] || '', color, date: date(d.hatched), sentence,
            note: egg ? (d.born ? `${d.born.fem ? 'Vylíhla' : 'Vylíhl'} se z něj ${d.born.name}.` : 'Co se z něj vylíhne?') : market ? 'Sběratelská karta koupená na Burze.' : pack ? (d.trade ? 'Sběratelská karta z výměny s kamarádem.' : 'Sběratelská karta z balíčku karet.') : sentence || (d.favs.length ? `Má nejradši ${d.favs.join(' a ')}.` : ''),
            obor: d.obor ? `Obor ${d.obor.name}` : 'Obor zatím žádný', oborStars: d.obor ? starText(d.obor.stars) : '',
            talentLine: d.talent ? `${d.talent.name}` : '', talentText: d.talent ? d.talent.text : '',
            sign: d.sign ? d.sign.name : ''
        };
    };

    // ---------- Styl 1: Přírodovědný list (herbářový list z přírodovědné sbírky) ----------
    const drawList = (ctx, d, A) => {
        const t = textsOf(d);
        const INK = '#3a2716';
        const INK2 = '#6b4f35';
        const SEPIA = '#8a5a2b';
        ctx.fillStyle = '#f3e6c9';
        ctx.fillRect(0, 0, W, H);
        tile(ctx, A.paperLight, 0, 0, W, H, 540);
        ctx.fillStyle = radial(ctx, 540, 680, 0, 700, [[0, 'rgba(255,250,235,.55)'], [1, 'rgba(255,250,235,0)']]);
        ctx.fillRect(0, 0, W, H);
        for (const [x, y, r0, r1, a] of [[130, 1330, 30, 70, 0.16], [994, 272, 18, 50, 0.12], [842, 968, 10, 34, 0.08]]) {
            ctx.fillStyle = radial(ctx, x, y, r0, r1, [[0, `rgba(150,95,40,${a})`], [1, 'rgba(150,95,40,0)']]);
            ctx.fillRect(x - r1, y - r1, r1 * 2, r1 * 2);
        }
        ctx.fillStyle = radial(ctx, 540, 756, 500, 980, [[0, 'rgba(120,75,30,0)'], [1, 'rgba(120,75,30,.35)']]);
        ctx.fillRect(0, 0, W, H);
        // Dvojitá linka listu
        ctx.strokeStyle = INK2; ctx.lineWidth = 3; roundRect(ctx, 31.5, 31.5, W - 63, H - 63, 6); ctx.stroke();
        ctx.strokeStyle = 'rgba(107,79,53,.6)'; ctx.lineWidth = 1.5; roundRect(ctx, 42, 42, W - 84, H - 84, 3); ctx.stroke();
        const head = { family: fam('courierBold', 'mono'), weight: 700, size: 25, color: INK2, spacing: 3.5 };
        text(ctx, 'MUDRLANT · HNÍZDO · PŘÍRODOVĚDNÝ LIST', 64, 88, { ...head, size: fitSize(ctx, 'MUDRLANT · HNÍZDO · PŘÍRODOVĚDNÝ LIST', head, 760, 16) });
        text(ctx, `LIST Č. ${d.ordinal}`, W - 64, 88, { ...head, spacing: 1.5 }, 'right');
        ctx.strokeStyle = 'rgba(107,79,53,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(64, 101); ctx.lineTo(W - 64, 101); ctx.stroke();
        // Jméno a druh
        const nameF = { family: fam('frauncesItalic'), style: 'italic', weight: 800, size: 158, color: INK };
        text(ctx, d.name, 70, 240, { ...nameF, size: fitSize(ctx, d.name, nameF, 680, 70) });
        const spF = { family: fam('fraunces'), weight: 600, size: 46, color: INK };
        const latinF = { family: fam('frauncesItalic'), style: 'italic', weight: 400, size: 40, color: SEPIA };
        const spW = textWidth(ctx, d.species, spF);
        const latW = d.latin ? textWidth(ctx, d.latin, latinF) + 14 : 0;
        const k = Math.min(1, 700 / (spW + latW));
        text(ctx, d.species, 76, 328, { ...spF, size: 46 * k });
        if (d.latin) text(ctx, d.latin, 76 + spW * k + 14, 328, { ...latinF, size: 40 * k });
        paragraph(ctx, d.fact, 78, 352, { family: fam('frauncesItalic'), style: 'italic', weight: 400, size: 27, color: INK2 }, 640, 72, 1.28, 18);
        // Razítko sbírky (fialové, otočené)
        ctx.save();
        ctx.translate(W - 70 - 116, 116 + 116);
        ctx.rotate(-11 * Math.PI / 180);
        ctx.globalAlpha = 0.88;
        ctx.globalCompositeOperation = 'multiply';
        ctx.strokeStyle = '#5b3b8c';
        ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.stroke();
        const ring = 'SBÍRKA HNÍZDA ✦ MUDRLANT ✦ ';
        const ringF = { family: fam('courierBold', 'mono'), weight: 700, size: 25, color: '#5b3b8c' };
        font(ctx, ringF);
        ctx.fillStyle = '#5b3b8c';
        let angle = Math.PI;
        const total = [...ring].reduce((s, ch) => s + ctx.measureText(ch).width + 3.2, 0);
        const fit = (Math.PI * 2 * 88) / total;
        for (const ch of ring) {
            const w = (ctx.measureText(ch).width + 3.2) * fit;
            const a = angle + w / 2 / 88;
            ctx.save();
            ctx.rotate(a);
            ctx.translate(0, -88);
            ctx.textAlign = 'center';
            ctx.fillText(ch, 0, 8);
            ctx.restore();
            angle += w / 88;
        }
        if (A.stampLogo) ctx.drawImage(A.stampLogo, -56, -64, 112, 112);
        ctx.restore();
        // Exemplář přilepený páskami, list a větvička
        ctx.save();
        shadow(ctx, 'rgba(80,50,20,.28)', 12, 0, 10);
        if (A.body) ctx.drawImage(A.body, -3, 346, 714, 714);
        noShadow(ctx);
        if (A.eyes) ctx.drawImage(A.eyes, -3, 346, 714, 714);
        ctx.restore();
        const tape = (x, y, w, h, deg) => {
            ctx.save();
            ctx.translate(x + w / 2, y + h / 2);
            ctx.rotate(deg * Math.PI / 180);
            shadow(ctx, 'rgba(80,50,20,.18)', 4, 0, 2);
            ctx.fillStyle = linear(ctx, 0, -h / 2, 0, h / 2, [[0, 'rgba(250,244,222,.88)'], [1, 'rgba(232,220,186,.82)']]);
            const p = [[0.03, 0], [0.97, 0.04], [1, 0.3], [0.96, 0.55], [1, 0.8], [0.97, 1], [0.02, 0.96], [0, 0.7], [0.04, 0.45], [0, 0.18]];
            ctx.beginPath();
            p.forEach(([px, py], i) => { const X = -w / 2 + px * w; const Y = -h / 2 + py * h; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        };
        tape(118, 470, 150, 58, -42);
        tape(455, 912, 150, 58, -42);
        const deco = (image, x, y, w, deg, alpha = 1) => {
            if (!image) return;
            const h = w * (image.naturalHeight || image.height) / (image.naturalWidth || image.width);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(x + w / 2, y + h / 2);
            ctx.rotate(deg * Math.PI / 180);
            shadow(ctx, 'rgba(80,50,20,.25)', 5, 0, 4);
            ctx.drawImage(image, -w / 2, -h / 2, w, h);
            ctx.restore();
        };
        deco(A.leaf, W - 86 - 150, 430, 150, 24, 0.92);
        deco(A.twig, 640, 880, 260, -8);
        // Ručně psaná poznámka se šipkou: naučená věta (nebo co má rád)
        if (t.note) {
            ctx.save();
            ctx.strokeStyle = '#2f4a7a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath(); ctx.moveTo(556 + 90, 600 + 52); ctx.bezierCurveTo(556 + 66, 600 + 60, 556 + 34, 600 + 46, 556 + 14, 600 + 18); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(556 + 8, 600 + 36); ctx.lineTo(556 + 13, 600 + 15); ctx.lineTo(556 + 32, 600 + 22); ctx.stroke();
            ctx.translate(640, 640);
            ctx.rotate(-4 * Math.PI / 180);
            text(ctx, t.sentence ? `${t.learnedWord}:` : 'Poznámka:', 0, 28, { family: fam('caveat', 'hand'), weight: 400, size: 32, color: '#5b6f95' });
            paragraph(ctx, t.note, 0, 40, { family: fam('caveat', 'hand'), weight: 500, size: 46, color: '#2f4a7a' }, 330, 210, 1.02, 26);
            ctx.restore();
        }
        // Štítek vzácnosti na kraji listu
        const tab = d.tier === 'bezne' ? '#5e7f3f' : d.tier === 'vzacne' ? '#9a6a1f' : '#6b3aa8';
        ctx.save();
        shadow(ctx, 'rgba(60,40,20,.3)', 6, -3, 3);
        ctx.fillStyle = tab;
        roundRect(ctx, W - 64, 560, 64, 330, [12, 0, 0, 12]);
        ctx.fill();
        noShadow(ctx);
        ctx.translate(W - 32, 725);
        ctx.rotate(-Math.PI / 2);
        const tabF = { family: fam('courierBold', 'mono'), weight: 700, size: 28, color: '#f4efd8', spacing: 5 };
        text(ctx, t.tier.toUpperCase(), 0, 10, { ...tabF, size: fitSize(ctx, t.tier.toUpperCase(), tabF, 300, 16) }, 'center');
        ctx.restore();
        // Štítek sbírky (inventární karta)
        ctx.save();
        ctx.translate(66 + 270, 1050 + 200);
        ctx.rotate(-1.2 * Math.PI / 180);
        ctx.translate(-270, -200);
        shadow(ctx, 'rgba(80,50,20,.22)', 12, 0, 6);
        ctx.fillStyle = '#fbf6e6';
        ctx.fillRect(0, 0, 540, 400);
        noShadow(ctx);
        ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.strokeRect(1, 1, 538, 398);
        ctx.strokeStyle = 'rgba(107,79,53,.45)'; ctx.lineWidth = 1; ctx.strokeRect(6.5, 6.5, 527, 387);
        text(ctx, 'MUDRLANTOVA SBÍRKA HNÍZDA', 270, 46, { family: fam('courier', 'mono'), weight: 400, size: 22, color: INK2, spacing: 3.5 }, 'center');
        ctx.strokeStyle = 'rgba(107,79,53,.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(26, 62); ctx.lineTo(514, 62); ctx.stroke(); ctx.setLineDash([]);
        const rows = [
            ['Jméno', d.name], ['Druh', d.species], ['Vzácnost', t.tier], d.sign ? ['Znamení', d.sign.name] : ['Barva', d.color && d.color.id !== 'puvodni' ? d.color.name.toLowerCase() : 'přirozená'],
            [t.hatchedWord, t.date], ['Povaha', d.personality || 'zatím tajemství'], ['Oblíbené', d.favs.length ? d.favs.join(', ') : 'zatím tajemství'], ['Inv. č.', d.serial]
        ];
        rows.forEach(([label, value], i) => {
            const y = 100 + i * 37;
            text(ctx, label, 26, y, { family: fam('courier', 'mono'), weight: 400, size: 25, color: INK2 });
            const vf = { family: fam('courierBold', 'mono'), weight: 700, size: 27, color: '#2b2118' };
            text(ctx, value, 26 + 190, y, { ...vf, size: fitSize(ctx, value, vf, 300, 14) });
        });
        ctx.restore();
        // Vlastnosti (listy), talent a obor
        const sx = 640;
        text(ctx, 'Vlastnosti', sx, 1072, { family: fam('frauncesItalic'), style: 'italic', weight: 700, size: 38, color: INK });
        TRAIT_ORDER.forEach((tr, i) => {
            const y = 1086 + i * 48;
            text(ctx, TRAIT_NAMES[tr], sx, y + 34, { family: fam('fraunces'), weight: 600, size: 29, color: INK });
            for (let k2 = 0; k2 < 5; k2++) { const image = k2 < d.traits[tr] ? A.leaf : A.leafOff; if (image) contain(ctx, image, sx + 376 - 5 * 31 + k2 * 31, y + 6, 28, 36); }
            ctx.strokeStyle = 'rgba(107,79,53,.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(sx, y + 47); ctx.lineTo(sx + 376, y + 47); ctx.stroke(); ctx.setLineDash([]);
        });
        let ty = 1290;
        if (d.talent) {
            const tf = { family: fam('fraunces'), weight: 700, size: 30, color: INK };
            text(ctx, d.talent.name, sx, ty + 26, { ...tf, size: fitSize(ctx, d.talent.name, tf, 376, 20) });
            const box = rich(ctx, [{ text: 'Talent druhu: ', f: { family: fam('frauncesItalic'), style: 'italic', weight: 400, size: 25, color: INK2 } }, { text: d.talent.text, f: { family: fam('fraunces'), weight: 400, size: 25, color: INK } }], sx, ty + 34, 376, 100, 1.22, 0.7);
            ty += 34 + box.height + 6;
        }
        const ix = d.obor && A.topic ? 64 : 0;
        if (ix) contain(ctx, A.topic, sx, ty, 54, 54);
        const of = { family: fam('fraunces'), weight: 700, size: 29, color: INK };
        const label = d.obor ? `Obor ${d.obor.name} ` : 'Obor zatím žádný';
        const lw = textWidth(ctx, label, of);
        const k3 = Math.min(1, (376 - ix - (d.obor ? 64 : 0)) / lw);
        text(ctx, label, sx + ix, ty + 38, { ...of, size: 29 * k3 });
        if (d.obor) text(ctx, t.oborStars, sx + ix + lw * k3, ty + 38, { family: fam('fraunces', 'sans'), weight: 700, size: 30, color: '#b8862b', spacing: 2 });
    };

    // ---------- Styl 2: Obrázek z čokolády (sběratelský obrázek ze staré čokolády) ----------
    const drawChocolate = (ctx, d, A) => {
        const t = textsOf(d);
        const CHOC = '#3e2016';
        const CREAM = '#f6e7c6';
        const RED = '#b8323a';
        const TEAL = '#2f6f73';
        const MUSTARD = '#e3a93b';
        const INK = '#2a1a12';
        const GOLD = '#d9b45a';
        ctx.fillStyle = radial(ctx, 540, 605, 0, 900, [[0, '#6a3a28'], [0.7, CHOC], [1, CHOC]]);
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 2;
        for (let i = -H; i < W + H; i += 14) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - H, H); ctx.stroke(); }
        ctx.restore();
        ctx.strokeStyle = GOLD; ctx.lineWidth = 3; roundRect(ctx, 23.5, 23.5, W - 47, H - 47, 30); ctx.stroke();
        ctx.strokeStyle = 'rgba(217,180,90,.7)'; ctx.lineWidth = 1.5; roundRect(ctx, 30.5, 30.5, W - 61, H - 61, 24); ctx.stroke();
        for (const [cx, cy, sx, sy] of [[22, 22, 1, 1], [W - 22, 22, -1, 1], [22, H - 22, 1, -1], [W - 22, H - 22, -1, -1]]) {
            ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, sy);
            ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
            for (const r of [54, 36, 18]) { ctx.beginPath(); ctx.arc(6 + r, 6 + r, r, Math.PI, Math.PI * 1.5); ctx.stroke(); }
            ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(40, 40); ctx.stroke();
            ctx.restore();
        }
        // Krémový obrázek s okrajem
        const P = { x: 52, y: 52, w: W - 104, h: H - 104 };
        ctx.save();
        roundRect(ctx, P.x, P.y, P.w, P.h, 22);
        ctx.clip();
        ctx.fillStyle = CREAM; ctx.fillRect(P.x, P.y, P.w, P.h);
        tile(ctx, A.paper, P.x, P.y, P.w, P.h, 500);
        ctx.fillStyle = 'rgba(246,231,198,.86)'; ctx.fillRect(P.x, P.y, P.w, P.h);
        ctx.fillStyle = radial(ctx, 540, 620, 300, 900, [[0, 'rgba(120,70,30,0)'], [1, 'rgba(120,70,30,.28)']]);
        ctx.fillRect(P.x, P.y, P.w, P.h);
        ctx.restore();
        for (const [inset, width, color] of [[2, 4, INK], [7, 6, CREAM], [11, 2, RED]]) { ctx.strokeStyle = color; ctx.lineWidth = width; roundRect(ctx, P.x + inset, P.y + inset, P.w - inset * 2, P.h - inset * 2, Math.max(4, 22 - inset)); ctx.stroke(); }
        // Slunce s paprsky a krajinou
        const S = { x: 540, y: 52 + 462, rx: 440, ry: 315 };
        ctx.save();
        for (const [grow, color] of [[18, INK], [14, MUSTARD], [6, INK]]) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(S.x, S.y, S.rx + grow, S.ry + grow, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.beginPath(); ctx.ellipse(S.x, S.y, S.rx, S.ry, 0, 0, Math.PI * 2); ctx.clip();
        for (let i = 0; i < 48; i++) {
            ctx.fillStyle = i % 2 ? '#f2b866' : '#f9d98e';
            ctx.beginPath(); ctx.moveTo(S.x, S.y);
            ctx.arc(S.x, S.y, 900, (i * 7.5 - 90) * Math.PI / 180, ((i + 1) * 7.5 - 90) * Math.PI / 180);
            ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = radial(ctx, S.x, S.y - 30, 120, 330, [[0, 'rgba(255,246,214,.95)'], [1, 'rgba(255,246,214,0)']]);
        ctx.fillRect(S.x - S.rx, S.y - S.ry, S.rx * 2, S.ry * 2);
        ctx.save();
        ctx.translate(S.x - S.rx, S.y + S.ry - 330);
        ctx.scale(S.rx * 2 / 900, 1);
        const path = (dPath, color, alpha = 1) => { ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fill(new root.Path2D(dPath)); ctx.globalAlpha = 1; };
        path('M0 210 L120 150 L190 186 L300 96 L360 40 L420 96 L520 170 L640 120 L760 176 L900 140 L900 330 L0 330 Z', '#c98a4b');
        path('M330 70 L360 40 L392 70 Q376 60 360 66 Q344 58 330 70 Z', RED);
        path('M0 250 Q160 200 300 236 T620 228 T900 214 L900 330 L0 330 Z', TEAL);
        for (const p of ['M70 250 q20 -70 4 -120 q24 40 10 120 z', 'M78 250 q40 -60 70 -84 q-30 40 -60 84 z', 'M66 250 q-40 -56 -70 -70 q30 30 60 70 z', 'M800 232 q20 -80 6 -130 q26 46 8 130 z', 'M808 232 q42 -60 74 -88 q-32 44 -64 88 z', 'M796 232 q-40 -60 -74 -76 q32 34 64 76 z']) path(p, '#24585b');
        path('M0 290 Q300 262 450 276 T900 268 L900 330 L0 330 Z', CHOC, 0.9);
        ctx.restore();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = 'rgba(90,40,20,.22)';
        for (let y = S.y - S.ry; y < S.y + S.ry; y += 9) for (let x = S.x - S.rx; x < S.x + S.rx; x += 9) { ctx.beginPath(); ctx.arc(x + 4.5, y + 4.5, 1.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        // Tvor se stínem jako tisk
        ctx.save();
        shadow(ctx, 'rgba(42,26,18,.55)', 0, 5, 6);
        if (A.body) ctx.drawImage(A.body, 540 - 345, 52 + 476 - 345, 690, 690);
        noShadow(ctx);
        if (A.eyes) ctx.drawImage(A.eyes, 540 - 345, 52 + 476 - 345, 690, 690);
        ctx.restore();
        // Stuha se jménem
        ctx.save();
        ctx.translate(540 - 410, 52 + 742);
        ctx.lineJoin = 'round';
        const shape = (dPath, fill, stroke, width) => { const p = new root.Path2D(dPath); if (fill) { ctx.fillStyle = fill; ctx.fill(p); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(p); } };
        shape('M0 34 L70 34 L70 120 L0 120 L34 77 Z', '#8a2028', INK, 5);
        shape('M820 34 L750 34 L750 120 L820 120 L786 77 Z', '#8a2028', INK, 5);
        shape('M50 16 L770 16 L770 106 L50 106 Z', RED, INK, 6);
        shape('M50 106 L70 120 L70 106 Z M770 106 L750 120 L750 106 Z', INK);
        ctx.strokeStyle = 'rgba(246,231,198,.7)'; ctx.lineWidth = 2.5; ctx.setLineDash([10, 8]);
        for (const y of [28, 94]) { ctx.beginPath(); ctx.moveTo(64, y); ctx.lineTo(756, y); ctx.stroke(); }
        ctx.setLineDash([]);
        const nm = d.name.toUpperCase();
        const nf = { family: fam('alfa'), weight: 400, size: 96, color: CREAM, spacing: 4 };
        const size = fitSize(ctx, nm, nf, 640, 40);
        text(ctx, nm, 410 - 4, 61 + size * 0.36 + 3, { ...nf, size, color: TEAL }, 'center');
        text(ctx, nm, 410 + 3, 61 + size * 0.36 + 4, { ...nf, size, color: INK }, 'center');
        text(ctx, nm, 410, 61 + size * 0.36, { ...nf, size }, 'center');
        ctx.restore();
        const top = { family: fam('oswald', 'sans'), weight: 600, size: 30, color: CHOC, spacing: 6 };
        text(ctx, 'MUDRLANTOVY OBRÁZKY', 515, 52 + 52, { ...top, size: fitSize(ctx, 'MUDRLANTOVY OBRÁZKY', top, 560, 18) }, 'center');
        text(ctx, 'ŘADA HNÍZDO', 515, 52 + 96, { ...top, size: 38, color: RED, spacing: 4.5 }, 'center');
        // Druh a barva
        const spText = `${d.short.toUpperCase()} · `;
        const colText = (t.color || t.tier).toUpperCase();
        const sf = { family: fam('oswald', 'sans'), weight: 600, size: 37, color: CHOC, spacing: 3 };
        const total = textWidth(ctx, spText + colText, sf);
        const ss = total > 880 ? 37 * 880 / total : 37;
        const w1 = textWidth(ctx, spText, { ...sf, size: ss });
        const w2 = textWidth(ctx, colText, { ...sf, size: ss });
        text(ctx, spText, 540 - (w1 + w2) / 2, 52 + 884 + 36, { ...sf, size: ss });
        text(ctx, colText, 540 - (w1 + w2) / 2 + w1, 52 + 884 + 36, { ...sf, size: ss, color: RED });
        // Zadní strana: zajímavost a talent, vlastnosti a obor
        const IX = 96;
        const C1 = 451;
        const C2X = IX + C1 + 34;
        const C2 = 403;
        const IY = 52 + 950;
        const h5 = (label, x, w) => {
            text(ctx, label, x, IY + 26, { family: fam('oswald', 'sans'), weight: 700, size: 27, color: RED, spacing: 3.8 });
            ctx.fillStyle = CHOC; ctx.fillRect(x, IY + 36, w, 1.2); ctx.fillRect(x, IY + 40, w, 1.2);
        };
        h5('ZAJÍMAVOST', IX, C1);
        const fact = paragraph(ctx, d.fact, IX, IY + 50, { family: fam('fraunces'), weight: 400, size: 25, color: INK }, C1, 140, 1.3, 17);
        if (d.talent) rich(ctx, [{ text: d.talent.name, f: { family: fam('fraunces'), weight: 800, size: 28, color: INK } }, { text: ` · talent druhu: ${d.talent.text}`, f: { family: fam('fraunces'), weight: 400, size: 24, color: INK } }], IX, IY + 50 + fact.height + 10, C1, 320 - 60 - fact.height, 1.28, 0.6);
        h5('VLASTNOSTI', C2X, C2);
        sorted(d.traits).forEach((tr, i) => {
            const y = IY + 50 + i * 46;
            const lf = { family: fam('fraunces'), weight: 700, size: 28, color: INK };
            const lw = text(ctx, TRAIT_NAMES[tr], C2X, y + 32, lf);
            const barX = C2X + C2 - 5 * 30;
            ctx.strokeStyle = 'rgba(62,32,22,.5)'; ctx.lineWidth = 3; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(C2X + lw + 10, y + 34); ctx.lineTo(barX - 10, y + 34); ctx.stroke(); ctx.setLineDash([]);
            for (let k = 0; k < 5; k++) {
                const x = barX + k * 30;
                if (k < d.traits[tr]) {
                    ctx.fillStyle = linear(ctx, x, y + 10, x + 26, y + 36, [[0, '#8a4a2c'], [1, '#4a2416']]);
                    roundRect(ctx, x, y + 10, 26, 26, 4); ctx.fill();
                    ctx.fillStyle = 'rgba(255,220,180,.35)'; ctx.fillRect(x + 2, y + 12, 22, 2);
                } else { ctx.strokeStyle = 'rgba(62,32,22,.45)'; ctx.lineWidth = 2.5; roundRect(ctx, x + 1.25, y + 11.25, 23.5, 23.5, 4); ctx.stroke(); }
            }
        });
        const oy = IY + 50 + 4 * 46 + 8;
        if (A.topic) contain(ctx, A.topic, C2X, oy, 48, 48);
        const of = { family: fam('fraunces'), weight: 700, size: 25, color: INK };
        const ol = d.obor ? `Obor: ${d.obor.name} ` : 'Obor: zatím žádný';
        const ow = textWidth(ctx, ol, of);
        const ok = Math.min(1, (C2 - 58 - (d.obor ? 70 : 0)) / ow);
        text(ctx, ol, C2X + 58, oy + 33, { ...of, size: 25 * ok });
        if (d.obor) text(ctx, t.oborStars, C2X + 58 + ow * ok, oy + 33, { family: fam('fraunces', 'sans'), weight: 700, size: 25, color: RED, spacing: 2 });
        // Pata: logo, datum, povaha, číslo obrázku, znamení
        const FY = H - 52 - 34 - 84;
        ctx.fillStyle = CHOC; ctx.fillRect(IX - 52 + 44, FY, W - 2 * (IX - 52 + 44), 3);
        if (A.logo) contain(ctx, A.logo, IX - 4, FY + 14, 66, 66);
        const ff = { family: fam('oswald', 'sans'), weight: 500, size: 26, color: CHOC, spacing: 1 };
        const line1 = `${t.hatchedWord} ${t.date}${d.personality ? ` · Povaha ${d.personality}` : ''}`;
        const pillW = t.sign ? Math.min(330, textWidth(ctx, t.sign, { ...ff, weight: 600 }) + 58) : 0;
        const maxW = W - 96 - (IX + 74) - pillW - 10;
        text(ctx, line1, IX + 74, FY + 44, { ...ff, size: fitSize(ctx, line1, ff, maxW, 16) });
        text(ctx, `Obrázek ${d.serial}`, IX + 74, FY + 76, { ...ff, weight: 700, color: INK });
        if (t.sign) {
            const px = W - 96 - pillW;
            ctx.fillStyle = TEAL; roundRect(ctx, px, FY + 26, pillW, 40, 20); ctx.fill();
            ctx.save(); shadow(ctx, 'rgba(255,240,180,.9)', 8); ctx.fillStyle = radial(ctx, px + 22, FY + 42, 2, 13, [[0, '#fffbe6'], [1, '#f1dc96']]); ctx.beginPath(); ctx.arc(px + 25, FY + 46, 13, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            text(ctx, t.sign, px + 46, FY + 55, { ...ff, weight: 600, color: CREAM, size: fitSize(ctx, t.sign, { ...ff, weight: 600 }, pillW - 56, 14) });
        }
        // Medaile s číslem a hvězdice vzácnosti
        ctx.save();
        shadow(ctx, 'rgba(0,0,0,.25)', 0, 4, 8);
        for (const [r, color] of [[88 + 14, INK], [88 + 11, CREAM], [88 + 5, INK], [88, RED]]) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(34 + 88, 30 + 88, r, 0, Math.PI * 2); ctx.fill(); if (r === 102) noShadow(ctx); }
        ctx.restore();
        text(ctx, 'OBRÁZEK', 122, 94, { family: fam('oswald', 'sans'), weight: 600, size: 24, color: CREAM, spacing: 4 }, 'center');
        const num = String(d.ordinal);
        text(ctx, num, 122, 166, { family: fam('alfa'), weight: 400, size: fitSize(ctx, num, { family: fam('alfa'), size: 74 }, 140, 30), color: CREAM }, 'center');
        ctx.save();
        ctx.translate(W - 34 - 125, 24 + 125);
        ctx.rotate(10 * Math.PI / 180);
        starPath(ctx, 0, 0, 122, 98, 18);
        ctx.fillStyle = TEAL; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
        const legend = rankOf(d) === 'legend';
        const burst = d.divine ? ['', 'BOŽSKÝ', 'TVOR'] : legend ? ['', 'LEGENDÁRNÍ', 'TVOR'] : d.tier === 'super' ? ['SUPER', 'VZÁCNÝ', 'TVOR'] : d.tier === 'vzacne' ? ['', 'VZÁCNÝ', 'DRUH'] : ['', 'BĚŽNÝ', 'DRUH'];
        if (burst[0]) text(ctx, burst[0], 0, -26, { family: fam('oswald', 'sans'), weight: 700, size: 30, color: CREAM, spacing: 1 }, 'center');
        // Dlouhé slovo úzkým písmem, ať se vejde mezi cípy hvězdy
        const word = legend ? { family: fam('oswald', 'sans'), weight: 700, size: 40, color: '#fff3d0' } : { family: fam('alfa'), weight: 400, size: 40, color: '#fff3d0' };
        text(ctx, burst[1], 0, legend ? 12 : 18, legend ? { ...word, size: fitSize(ctx, burst[1], word, 172, 26) } : word, 'center');
        text(ctx, burst[2], 0, 52, { family: fam('oswald', 'sans'), weight: 700, size: 30, color: CREAM, spacing: 1 }, 'center');
        ctx.restore();
    };

    // ---------- Styl 3: Karta souhvězdí (noční nebe, astroláb, zlato) ----------
    const archPath = (ctx, x, y, w, h, rTop, rBottom) => {
        ctx.beginPath();
        ctx.moveTo(x, y + rTop);
        ctx.arc(x + w / 2, y + rTop, w / 2, Math.PI, 0);
        ctx.lineTo(x + w, y + h - rBottom);
        ctx.arcTo(x + w, y + h, x + w - rBottom, y + h, rBottom);
        ctx.lineTo(x + rBottom, y + h);
        ctx.arcTo(x, y + h, x, y + h - rBottom, rBottom);
        ctx.closePath();
    };
    const drawStars = (ctx, d, A) => {
        const t = textsOf(d);
        const GOLD = '#e9c876';
        const TEXT = '#f3ead2';
        const MUTED = '#b9b4d6';
        ctx.fillStyle = linear(ctx, 0, 0, 0, H, [[0, '#1b1650'], [0.6, '#0c1030'], [1, '#070a1f']]);
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = radial(ctx, 540, 514, 0, 520, [[0, 'rgba(110,90,200,.35)'], [1, 'rgba(110,90,200,0)']]); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = radial(ctx, 540, 1663, 0, 700, [[0, 'rgba(40,120,140,.35)'], [1, 'rgba(40,120,140,0)']]); ctx.fillRect(0, 0, W, H);
        const r = rng(seedOf(`${d.serial}|nebe`));
        for (let i = 0; i < 260; i++) {
            const big = r() >= 0.9;
            const rad = big ? 2 + r() * 1.4 : 0.8 + r() * 1.2;
            ctx.globalAlpha = 0.35 + r() * 0.6;
            ctx.fillStyle = r() < 0.2 ? '#cfd6ff' : '#fff7de';
            ctx.beginPath(); ctx.arc(r() * W, r() * H, rad, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        const holoLine = (x, y, w, h, rad, width) => { ctx.strokeStyle = linear(ctx, x, y + h, x + w, y, [[0, '#ffd27a'], [0.18, '#ff8fc8'], [0.36, '#9fa8ff'], [0.54, '#7ff0e0'], [0.72, '#fff3a6'], [0.9, '#ff9cd6'], [1, '#ffd27a']]); ctx.lineWidth = width; roundRect(ctx, x, y, w, h, rad); ctx.stroke(); };
        holoLine(28, 28, W - 56, H - 56, 34, 4);
        ctx.strokeStyle = 'rgba(233,200,118,.75)'; ctx.lineWidth = 1.5; roundRect(ctx, 40.75, 40.75, W - 81.5, H - 81.5, 24); ctx.stroke();
        // Oblouk okna s tvorem
        const AR = { x: 110, y: 112, w: 860, h: 760 };
        ctx.save();
        shadow(ctx, 'rgba(0,0,0,.6)', 40);
        archPath(ctx, AR.x, AR.y, AR.w, AR.h, 430, 26);
        ctx.fillStyle = '#0a0d28'; ctx.fill();
        noShadow(ctx);
        ctx.clip();
        ctx.fillStyle = radial(ctx, 540, AR.y + AR.h * 0.54, 0, 560, [[0, 'rgba(120,255,200,.20)'], [0.4, 'rgba(60,40,140,.25)'], [0.75, 'rgba(8,10,30,.85)'], [1, 'rgba(8,10,30,.85)']]);
        ctx.fillRect(AR.x, AR.y, AR.w, AR.h);
        shadow(ctx, 'rgba(150,255,210,.6)', 26);
        if (A.body) { ctx.drawImage(A.body, 540 - 360, 520 - 360, 720, 720); shadow(ctx, 'rgba(150,255,210,.45)', 6); ctx.drawImage(A.body, 540 - 360, 520 - 360, 720, 720); }
        noShadow(ctx);
        if (A.eyes) ctx.drawImage(A.eyes, 540 - 360, 520 - 360, 720, 720);
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = linear(ctx, AR.x, AR.y, AR.x + AR.w * 0.9, AR.y + AR.h * 0.6, [[0.3, 'rgba(255,255,255,0)'], [0.42, 'rgba(255,255,255,.10)'], [0.46, 'rgba(180,200,255,.16)'], [0.58, 'rgba(255,255,255,0)']]);
        ctx.fillRect(AR.x, AR.y, AR.w, AR.h);
        ctx.restore();
        // Stupnice astrolábu kolem oblouku
        ctx.save();
        const cx = 540;
        const cy = AR.y + 430;
        for (let i = 0; i <= 72; i++) {
            const a = Math.PI + Math.PI * i / 72;
            const long = i % 6 === 0;
            const r1 = 404;
            const r2 = long ? 378 : 390;
            ctx.globalAlpha = long ? 0.9 : 0.55; ctx.strokeStyle = GOLD; ctx.lineWidth = long ? 2.4 : 1.2;
            ctx.beginPath(); ctx.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); ctx.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); ctx.stroke();
        }
        ctx.globalAlpha = 0.35; ctx.setLineDash([2, 8]); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 372, Math.PI, 0); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
        ctx.strokeStyle = 'rgba(233,200,118,.85)'; ctx.lineWidth = 2; archPath(ctx, AR.x, AR.y, AR.w, AR.h, 430, 26); ctx.stroke();
        ctx.strokeStyle = linear(ctx, 96, 886, 984, 98, [[0, '#ffd27a'], [0.18, '#ff8fc8'], [0.36, '#9fa8ff'], [0.54, '#7ff0e0'], [0.72, '#fff3a6'], [0.9, '#ff9cd6'], [1, '#ffd27a']]);
        ctx.lineWidth = 5; archPath(ctx, 98.5, 100.5, 883, 783, 441.5, 33.5); ctx.stroke();
        // Znak Mudrlanta nahoře
        ctx.save();
        shadow(ctx, 'rgba(233,200,118,.5)', 24);
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(540, 132, 74, 0, Math.PI * 2); ctx.fill();
        noShadow(ctx);
        ctx.fillStyle = '#0c1030'; ctx.beginPath(); ctx.arc(540, 132, 70, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = radial(ctx, 527, 110, 0, 66, [[0, '#2d2a6e'], [1, '#0d0f30']]); ctx.beginPath(); ctx.arc(540, 132, 66, 0, Math.PI * 2); ctx.fill();
        if (A.emblemGold) contain(ctx, A.emblemGold, 540 - 48, 132 - 48, 96, 96);
        ctx.restore();
        // Znamení (vlevo nahoře), stuha s barvou, jméno zlatem, druh a povaha
        if (d.sign) signBadge(ctx, d.sign.id, 118, 118, 34, GOLD, '#0c1030', d.ordinal);
        const ribbonText = (d.color && d.color.tier !== 'bezne' ? `${COLOR_WORD[d.color.tier]} · ${d.color.name}` : t.color || t.tier).toUpperCase();
        const rf = { family: fam('cinzel'), weight: 800, size: 30, color: '#20164a', spacing: 4.8 };
        const rs = fitSize(ctx, ribbonText, rf, 760, 16);
        const rw = textWidth(ctx, ribbonText, { ...rf, size: rs }) + 92;
        ctx.save();
        shadow(ctx, 'rgba(0,0,0,.5)', 24, 0, 8);
        ctx.fillStyle = GOLD; roundRect(ctx, 540 - rw / 2 - 5, 836 - 5, rw + 10, 66, 38); ctx.fill();
        noShadow(ctx);
        ctx.fillStyle = '#0c1030'; roundRect(ctx, 540 - rw / 2 - 3, 836 - 3, rw + 6, 62, 36); ctx.fill();
        ctx.fillStyle = linear(ctx, 540 - rw / 2, 892, 540 + rw / 2, 836, [[0, '#ffd27a'], [0.18, '#ff8fc8'], [0.36, '#9fa8ff'], [0.54, '#7ff0e0'], [0.72, '#fff3a6'], [0.9, '#ff9cd6'], [1, '#ffd27a']]);
        roundRect(ctx, 540 - rw / 2, 836, rw, 56, 28); ctx.fill();
        ctx.restore();
        text(ctx, ribbonText, 540, 836 + 28 + rs * 0.36, { ...rf, size: rs }, 'center');
        const nf = { family: fam('cinzelDeco'), weight: 900, size: 116, spacing: 0 };
        const ns = fitSize(ctx, d.name, nf, 900, 50);
        ctx.save();
        shadow(ctx, 'rgba(0,0,0,.45)', 0, 0, 4);
        text(ctx, d.name, 540, 912 + ns * 0.86, { ...nf, size: ns, color: linear(ctx, 0, 912, 0, 912 + ns, [[0, '#fff6d8'], [0.45, '#f2d48a'], [1, '#c8953d']]) }, 'center');
        ctx.restore();
        const subA = `${d.short} · ${t.tier}${d.personality ? ' · ' : ''}`;
        const sf = { family: fam('cormorantItalic'), style: 'italic', weight: 600, size: 40, color: TEXT };
        const bf = { family: fam('cormorant'), weight: 700, size: 40, color: GOLD };
        const total = textWidth(ctx, subA, sf) + (d.personality ? textWidth(ctx, d.personality, bf) : 0);
        const k = Math.min(1, 900 / total);
        const sx = 540 - total * k / 2;
        const aw = text(ctx, subA, sx, 1072, { ...sf, size: 40 * k });
        if (d.personality) text(ctx, d.personality, sx + aw, 1072, { ...bf, size: 40 * k });
        // Souhvězdí vlastností
        const BX = 64;
        const BY = 1108;
        const h6 = (label, x, y) => text(ctx, label, x, y, { family: fam('cinzel'), weight: 700, size: 21, color: GOLD, spacing: 4.6 });
        h6('SOUHVĚZDÍ VLASTNOSTÍ', BX, BY + 20);
        const ox = BX + 200;
        const oy = BY + 36 + 150;
        const R = 96;
        ctx.save();
        ctx.strokeStyle = '#9fa8ff'; ctx.lineWidth = 1;
        for (let i = 1; i <= 5; i++) { ctx.globalAlpha = i === 5 ? 0.45 : 0.2; ctx.beginPath(); ctx.arc(ox, oy, R * i / 5, 0, Math.PI * 2); ctx.stroke(); }
        const ang = [-135, -45, 45, 135].map(a => a * Math.PI / 180);
        const order = ['m', 'o', 'p', 'h'];
        ctx.globalAlpha = 0.3;
        ang.forEach(a => { ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + R * Math.cos(a), oy + R * Math.sin(a)); ctx.stroke(); });
        ctx.globalAlpha = 1;
        const pts = order.map((tr, i) => [ox + R * d.traits[tr] / 5 * Math.cos(ang[i]), oy + R * d.traits[tr] / 5 * Math.sin(ang[i])]);
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
        ctx.fillStyle = 'rgba(233,200,118,.12)'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.stroke();
        pts.forEach(([x, y], i) => {
            ctx.fillStyle = 'rgba(255,240,190,.25)'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff4cf'; starPath(ctx, x, y, 9 + d.traits[order[i]] * 1.6, (9 + d.traits[order[i]] * 1.6) * 0.32, 4); ctx.fill();
        });
        ctx.restore();
        const lab = [[ox - 108, oy - 92], [ox + 108, oy - 92], [ox + 108, oy + 108], [ox - 108, oy + 108]];
        order.forEach((tr, i) => text(ctx, `${TRAIT_NAMES[tr]} ${d.traits[tr]}`, lab[i][0], lab[i][1], { family: fam('cormorant'), weight: 700, size: 27, color: TEXT }, 'center'));
        // Talent, obor, naučená věta
        const SX = BX + 426;
        const SW = W - 64 - SX;
        h6('TALENT DRUHU', SX, BY + 20);
        let y = BY + 30;
        if (d.talent) {
            const tf = { family: fam('cinzel'), weight: 700, size: 31, color: TEXT };
            text(ctx, d.talent.name, SX, y + 32, { ...tf, size: fitSize(ctx, d.talent.name, tf, SW, 18) });
            const box = paragraph(ctx, d.talent.text, SX, y + 40, { family: fam('cormorantItalic'), style: 'italic', weight: 500, size: 30, color: MUTED }, SW, 72, 1.16, 18);
            y += 46 + box.height;
        }
        if (A.topic) contain(ctx, A.topic, SX, y + 4, 58, 58);
        const of = { family: fam('cormorant'), weight: 700, size: 31, color: TEXT };
        const ol = d.obor ? `Obor ${d.obor.name} ` : 'Obor zatím žádný';
        const ow = textWidth(ctx, ol, of);
        const ok = Math.min(1, (SW - 70 - (d.obor ? 80 : 0)) / ow);
        text(ctx, ol, SX + 70, y + 44, { ...of, size: 31 * ok });
        if (d.obor) text(ctx, t.oborStars, SX + 70 + ow * ok, y + 44, { family: fam('cormorant', 'sans'), weight: 700, size: 31, color: GOLD, spacing: 3 });
        y += 74;
        const quote = t.sentence ? `„${t.sentence}“` : d.fact;
        ctx.fillStyle = '#b98a35'; ctx.fillRect(SX, y, 3, Math.max(40, BY + 330 - y - 6));
        const qb = paragraph(ctx, quote, SX + 19, y - 4, { family: fam('cormorantItalic'), style: 'italic', weight: 500, size: 30, color: '#e6e0ff' }, SW - 19, BY + 330 - y - 34, 1.15, 17);
        text(ctx, t.sentence ? t.learnedWord.toUpperCase() : 'ZAJÍMAVOST', SX + 19, y + qb.height + 22, { family: fam('cinzel'), weight: 700, size: 19, color: MUTED, spacing: 3.4 });
        const foot = `${t.hatchedWord.toUpperCase()} ${t.date}  ✦  Č. ${d.serial}  ✦  MUDRLANT`;
        const ff = { family: fam('cinzel'), weight: 700, size: 22, color: GOLD, spacing: 4.8 };
        text(ctx, foot, 540, H - 56 - 4, { ...ff, size: fitSize(ctx, foot, ff, 940, 14) }, 'center');
        for (const [x, y2, s] of [[150, 230, 1], [930, 300, 0.8], [880, 760, 0.9], [190, 700, 0.7], [1010, 1000, 0.6], [80, 980, 0.7], [960, 120, 0.9]]) sparkle(ctx, x, y2, 16 * s);
    };

    // ---------- Styl 4: Lesní kronika (iluminovaný zápis v kronice z kůže) ----------
    const drawChronicle = (ctx, d, A) => {
        const t = textsOf(d);
        const INK = '#2b1d12';
        const INK2 = '#5e4127';
        const RUBRIC = '#8e1c1c';
        const LAPIS = '#1d3a8a';
        const GOLDHI = '#f4d27a';
        ctx.fillStyle = radial(ctx, 540, 605, 0, 1000, [[0, '#2c5340'], [0.7, '#1e3a2b'], [1, '#13261c']]);
        ctx.fillRect(0, 0, W, H);
        const r = rng(seedOf(`${d.serial}|kuze`));
        for (let i = 0; i < 1400; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.arc(r() * W, r() * H, 1.5 + r(), 0, Math.PI * 2); ctx.fill(); }
        ctx.strokeStyle = 'rgba(200,150,46,.55)'; ctx.lineWidth = 2; roundRect(ctx, 15, 15, W - 30, H - 30, 10); ctx.stroke();
        ctx.strokeStyle = 'rgba(200,150,46,.35)'; ctx.lineWidth = 1; roundRect(ctx, 21.5, 21.5, W - 43, H - 43, 6); ctx.stroke();
        // Stránka s potrhaným okrajem
        const PX = 36;
        const PY = 36;
        const PW = 1008;
        const PH = 1440;
        const rr = rng(seedOf(`${d.serial}|okraj`));
        const edge = [];
        for (let x = 0; x <= 1; x += 0.012) edge.push([x, 0.004 + rr() * 0.006]);
        for (let y = 0; y <= 1; y += 0.0084) edge.push([0.996 - rr() * 0.007, y]);
        for (let x = 1; x >= 0; x -= 0.012) edge.push([x, 0.996 - rr() * 0.006]);
        for (let y = 1; y >= 0; y -= 0.0084) edge.push([0.004 + rr() * 0.007, y]);
        const deckle = () => { ctx.beginPath(); edge.forEach(([x, y], i) => (i ? ctx.lineTo(PX + x * PW, PY + y * PH) : ctx.moveTo(PX + x * PW, PY + y * PH))); ctx.closePath(); };
        ctx.save();
        shadow(ctx, 'rgba(0,0,0,.55)', 18, 0, 10);
        deckle(); ctx.fillStyle = '#ead7ae'; ctx.fill();
        noShadow(ctx);
        deckle(); ctx.clip();
        tile(ctx, A.paper, PX, PY, PW, PH, 520);
        ctx.fillStyle = 'rgba(245,228,190,.35)'; ctx.fillRect(PX, PY, PW, PH);
        ctx.fillStyle = radial(ctx, 540, 756, 420, 900, [[0, 'rgba(110,60,20,0)'], [1, 'rgba(110,60,20,.42)']]); ctx.fillRect(PX, PY, PW, PH);
        ctx.restore();
        // Nadpis s ozdobami
        text(ctx, 'Lesní kronika', 540, 58 + 54, { family: fam('pirata'), weight: 400, size: 66, color: RUBRIC }, 'center');
        text(ctx, `ZÁPIS Č. ${d.serial}`, 540, 58 + 66 + 30, { family: fam('cormorant'), weight: 700, size: 25, color: INK2, spacing: 6.5 }, 'center');
        for (const [x, flip] of [[150, 1], [W - 150, -1]]) {
            ctx.save(); ctx.translate(x, 80); ctx.scale(flip, 1);
            ctx.strokeStyle = RUBRIC; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.stroke(new root.Path2D('M188 15 C 150 15, 140 2, 110 8 C 86 13, 96 28, 70 24 C 50 21, 40 10, 2 15'));
            ctx.fillStyle = '#c8962e'; ctx.beginPath(); ctx.arc(110, 8, 4, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
        // Iniciála
        const first = [...d.name][0] || '?';
        const rest = d.name.slice(first.length);
        const IX = 82;
        const IY = 196;
        ctx.save();
        shadow(ctx, 'rgba(0,0,0,.35)', 12, 0, 6);
        ctx.fillStyle = INK; roundRect(ctx, IX - 9, IY - 9, 228, 228, 10); ctx.fill();
        noShadow(ctx);
        ctx.fillStyle = GOLDHI; roundRect(ctx, IX - 7, IY - 7, 224, 224, 9); ctx.fill();
        ctx.fillStyle = RUBRIC; roundRect(ctx, IX - 4, IY - 4, 218, 218, 8); ctx.fill();
        roundRect(ctx, IX, IY, 210, 210, 6); ctx.clip();
        ctx.fillStyle = '#c8962e'; ctx.fillRect(IX, IY, 210, 210);
        tile(ctx, A.goldTex, IX, IY, 210, 210, 300);
        ctx.fillStyle = LAPIS; roundRect(ctx, IX + 16, IY + 16, 178, 178, 3); ctx.fill();
        ctx.fillStyle = 'rgba(244,210,122,.85)';
        for (let y = IY + 27; y < IY + 194; y += 22) for (let x = IX + 27; x < IX + 194; x += 22) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.translate(IX + 16, IY + 16);
        ctx.strokeStyle = '#c8962e'; ctx.lineWidth = 3;
        ctx.stroke(new root.Path2D('M12 166 C 40 140, 20 110, 46 92 S 70 40, 40 14'));
        ctx.stroke(new root.Path2D('M166 12 C 140 40, 160 70, 132 88 S 110 140, 140 166'));
        for (const [x, y, rad, color] of [[46, 92, 6, '#b8323a'], [132, 88, 6, '#b8323a'], [40, 14, 5, GOLDHI], [140, 166, 5, GOLDHI]]) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        const initF = { family: fam('pirata'), weight: 400, size: 210 };
        const is = fitSize(ctx, first, initF, 170, 80);
        ctx.save(); shadow(ctx, '#7a4f12', 2, 0, 3);
        text(ctx, first, IX + 105, IY + 105 + is * 0.3, { ...initF, size: is, color: '#f9e2a2' }, 'center');
        ctx.restore();
        const restF = { family: fam('pirata'), weight: 400, size: 170, color: INK };
        if (rest) text(ctx, rest, 306, IY + 140, { ...restF, size: fitSize(ctx, rest, restF, 700, 60) });
        const spLine = `${d.species} · ${t.tier}`;
        const spF = { family: fam('cormorantItalic'), style: 'italic', weight: 600, size: 42, color: INK2 };
        text(ctx, spLine, 312, 362 + 34, { ...spF, size: fitSize(ctx, spLine, spF, 690, 22) });
        // Zlacené okno s tvorem
        ctx.save();
        ctx.translate(150, 430);
        const arch = new root.Path2D('M40 620 L40 250 C 40 110, 230 30, 390 6 C 550 30, 740 110, 740 250 L740 620 Z');
        ctx.save();
        ctx.clip(arch);
        ctx.fillStyle = LAPIS; ctx.fillRect(0, 0, 780, 620);
        ctx.fillStyle = 'rgba(244,210,122,.8)';
        for (let y = 14; y < 620; y += 28) for (let x = 14; x < 780; x += 28) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = radial(ctx, 390, 360, 0, 430, [[0, 'rgba(255,243,196,.75)'], [0.45, 'rgba(244,210,122,.25)'], [1, 'rgba(244,210,122,0)']]);
        ctx.fillRect(0, 0, 780, 620);
        shadow(ctx, 'rgba(255,220,120,.65)', 18);
        if (A.body) ctx.drawImage(A.body, 70, 40, 640, 640);
        noShadow(ctx);
        if (A.eyes) ctx.drawImage(A.eyes, 70, 40, 640, 640);
        ctx.restore();
        const goldStroke = A.goldTex ? ctx.createPattern((() => { const el = canvas(300, 300); el.getContext('2d').drawImage(A.goldTex, 0, 0, 300, 300); return el; })(), 'repeat') : '#c8962e';
        const frame = new root.Path2D('M40 620 L40 250 C 40 110, 230 30, 390 6 C 550 30, 740 110, 740 250 L740 620');
        ctx.strokeStyle = goldStroke; ctx.lineWidth = 26; ctx.stroke(frame);
        ctx.strokeStyle = '#5e3a0c'; ctx.lineWidth = 2.5; ctx.stroke(frame);
        ctx.stroke(new root.Path2D('M20 620 L20 248 C 20 96, 222 14, 390 -14 C 558 14, 760 96, 760 248 L760 620'));
        ctx.fillStyle = goldStroke; ctx.fillRect(6, 596, 768, 30); ctx.strokeRect(6, 596, 768, 30);
        // Měsíční sova (oddíl 27) jiskří stříbřitě modrobíle, ostatní zlatavě
        const moon = d.color && d.color.id === 'mesicni';
        if (d.color && (d.color.tier === 'trpytiva' || d.color.tier === 'vzor' || d.color.tier === 'vzacne')) for (const [x, y, s] of [[150, 250, 22], [620, 210, 26], [690, 430, 16], [112, 470, 18], [520, 120, 14], [270, 140, 12], [600, 560, 18]]) sparkle(ctx, x, y, s, moon ? '#f6f9ff' : '#fff8dc', moon ? 'rgba(170,205,255,1)' : 'rgba(255,215,110,1)');
        ctx.restore();
        // Pečeť
        ctx.save();
        ctx.translate(806, 862);
        ctx.scale(0.86, 0.86);
        ctx.fillStyle = '#8e1c1c'; ctx.fill(new root.Path2D('M80 150 L50 250 L68 238 L80 258 L102 156 Z'));
        ctx.fillStyle = '#a52424'; ctx.fill(new root.Path2D('M130 150 L160 250 L142 238 L130 258 L108 156 Z'));
        shadow(ctx, 'rgba(0,0,0,.45)', 10, 0, 6);
        ctx.beginPath();
        for (let i = 0; i < 32; i++) { const a = Math.PI * 2 * i / 32; const rad = 105 - (i % 2 ? 4 : 0) - (i % 3 === 0 ? 2 : 0); if (i) ctx.lineTo(105 + rad * Math.cos(a), 105 + rad * Math.sin(a)); else ctx.moveTo(105 + rad * Math.cos(a), 105 + rad * Math.sin(a)); }
        ctx.closePath();
        ctx.fillStyle = radial(ctx, 76, 67, 0, 120, [[0, '#d94a3c'], [0.55, '#9c1e1e'], [1, '#6a1010']]); ctx.fill();
        noShadow(ctx);
        ctx.strokeStyle = 'rgba(70,8,8,.55)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(105, 105, 73, 0, Math.PI * 2); ctx.stroke();
        if (A.emblemSeal) contain(ctx, A.emblemSeal, 105 - 56, 105 - 56, 112, 112);
        ctx.restore();
        // Barva zlatým písmem
        const rarity = `✦ ${d.color ? (d.color.id === 'puvodni' ? 'Barva původní' : `Barva ${d.color.name.toLowerCase()}`) : t.tier.charAt(0).toUpperCase() + t.tier.slice(1)} ✦`;
        const rf = { family: fam('pirata'), weight: 400, size: 50 };
        const rs2 = fitSize(ctx, rarity, rf, 600, 26);
        ctx.save(); shadow(ctx, 'rgba(255,240,200,.8)', 0, 0, 1);
        text(ctx, rarity, 470, 1066 + rs2 * 0.8, { ...rf, size: rs2, color: linear(ctx, 0, 1066, 0, 1066 + rs2, [[0, '#8a5a10'], [0.45, '#e7bd55'], [1, '#8a5a10']]) }, 'center');
        ctx.restore();
        // Vlastnosti brky a zápis
        const BX = 84;
        const BY = 1140;
        text(ctx, 'VLASTNOSTI', BX, BY + 26, { family: fam('cormorant'), weight: 700, size: 30, color: RUBRIC, spacing: 6 });
        sorted(d.traits).forEach((tr, i) => {
            const y = BY + 34 + i * 50;
            text(ctx, TRAIT_NAMES[tr], BX, y + 36, { family: fam('cormorant'), weight: 700, size: 32, color: INK });
            for (let k = 0; k < 5; k++) { const image = k < d.traits[tr] ? A.quill : A.quillOff; if (image) contain(ctx, image, BX + 380 - 5 * 41 + k * 41, y + 6, 38, 38); }
            ctx.fillStyle = 'rgba(94,65,39,.3)'; ctx.fillRect(BX, y + 49, 380, 1.5);
        });
        const red = (value) => ({ text: value, f: { family: fam('cormorant'), weight: 700, size: 29, color: RUBRIC } });
        const plain = (value) => ({ text: value, f: { family: fam('cormorant'), weight: 500, size: 29, color: INK } });
        const it = (value) => ({ text: value, f: { family: fam('cormorantItalic'), style: 'italic', weight: 500, size: 29, color: INK } });
        const runs = d.ck === 'e' ? [red(t.hatchedWord), plain(` ${t.date}: ${d.fact}`)] : d.ck === 'b' ? [red(t.hatchedWord), plain(` ${t.date}.`)] : [red(t.hatchedWord), plain(` ${t.date} z vejce: ${d.egg}.`)];
        if (d.personality) runs.push(plain(' Povahou '), red(d.personality.toLowerCase()), plain(`, ${d.persText.charAt(0).toLowerCase()}${d.persText.slice(1)}`));
        if (d.talent) runs.push(plain(' Talent druhu '), red(d.talent.name), plain(`: ${d.talent.text.charAt(0).toLowerCase()}${d.talent.text.slice(1)}`));
        if (d.obor) runs.push(plain(' '), { img: A.topicRef, size: 36 }, red(`Obor ${d.obor.name}`), plain(` ${t.oborStars}.`));
        if (d.sign) runs.push(plain(' Znamení: '), red(d.sign.name), plain('.'));
        if (d.favs.length) runs.push(plain(` Nejraději má ${d.favs.join(' a ')}.`));
        if (t.sentence) runs.push(plain(` ${t.learnedWord}: `), it(`„${t.sentence}“`));
        rich(ctx, runs, BX + 420, BY, W - 84 - (BX + 420), 1408 - BY, 1.26, 0.55);
        const col = 'Z KRONIKY HNÍZDA MUDRLANTA';
        const cf = { family: fam('cormorant'), weight: 700, size: 24, color: INK2, spacing: 7 };
        const cw = textWidth(ctx, col, cf);
        text(ctx, col, 540, H - 66 - 4, cf, 'center');
        text(ctx, '❧', 540 - cw / 2 - 30, H - 66 - 4, { family: fam('cormorant', 'serif'), weight: 700, size: 26, color: RUBRIC }, 'center');
        text(ctx, '❧', 540 + cw / 2 + 30, H - 66 - 4, { family: fam('cormorant', 'serif'), weight: 700, size: 26, color: RUBRIC }, 'center');
    };

    // ---------- Styl 5: Duhová fólie (třpytivá karta s duhovou fólií) ----------
    const ICON_PATHS = {
        m: 'M3 5.5C6 4 9 4.2 12 6c3-1.8 6-2 9-.5V19c-3-1.4-6-1.2-9 .6-3-1.8-6-2-9-.6z M12 6v13.6',
        o: 'M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z',
        h: 'M12 3.5a8.5 8.5 0 1 0 0.01 0z M5 8.5c4 1 9 4.5 11 11.5M8.5 4.2c2.6 3 7 5 12 4.8M3.6 13.6c3.6.2 7 2.2 8.2 6.6',
        p: 'M12 20.5s-8-4.8-8-10.6C4 6.8 6.3 4.8 8.8 4.8c1.6 0 2.6.8 3.2 1.8.6-1 1.6-1.8 3.2-1.8 2.5 0 4.8 2 4.8 5.1 0 5.8-8 10.6-8 10.6z'
    };
    const drawFoil = (ctx, d, A) => {
        const t = textsOf(d);
        const MUTED = '#cfc4f2';
        ctx.fillStyle = holo(ctx, 0, 0, W, H);
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        for (let y = 15; y < H; y += 31) for (let x = 15; x < W; x += 31) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        for (let y = 17; y < H; y += 47) for (let x = 13; x < W; x += 47) { ctx.beginPath(); ctx.arc(x, y, 1.2, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = linear(ctx, 0, 0, W, H * 0.47, [[0.28, 'rgba(255,255,255,0)'], [0.44, 'rgba(255,255,255,.65)'], [0.58, 'rgba(255,255,255,0)']]); ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1;
        for (let i = -H; i < W + H; i += 8) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H * 0.53, H); ctx.stroke(); }
        ctx.restore();
        // Tmavý panel
        const P = { x: 36, y: 36, w: W - 72, h: H - 72 };
        ctx.save();
        roundRect(ctx, P.x, P.y, P.w, P.h, 44);
        ctx.fillStyle = linear(ctx, 0, P.y, 0, P.y + P.h, [[0, '#2b1468'], [0.55, '#170f38'], [1, '#0f0a26']]); ctx.fill();
        ctx.clip();
        ctx.fillStyle = radial(ctx, 540, P.y + P.h * 0.3, 0, 600, [[0, 'rgba(160,90,255,.35)'], [1, 'rgba(160,90,255,0)']]); ctx.fillRect(P.x, P.y, P.w, P.h);
        ctx.globalAlpha = 0.12; ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = holo(ctx, P.x, P.y, P.w, P.h); ctx.fillRect(P.x, P.y, P.w, P.h);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; roundRect(ctx, P.x - 1.5, P.y - 1.5, P.w + 3, P.h + 3, 45); ctx.stroke();
        // Hlavička: logo a štítek vzácnosti
        if (A.logo) { ctx.save(); shadow(ctx, 'rgba(0,0,0,.4)', 4, 0, 3); contain(ctx, A.logo, 70, 56, 76, 76); ctx.restore(); }
        text(ctx, 'MUDRLANT', 158, 98, { family: fam('baloo', 'sans'), weight: 800, size: 34, color: '#fff8ec', spacing: 2 });
        text(ctx, 'HNÍZDO', 158, 124, { family: fam('baloo', 'sans'), weight: 600, size: 21, color: MUTED, spacing: 3.8 });
        const pill = d.color ? (d.color.tier === 'vzor' ? 'Výjimečný vzor' : d.color.tier === 'trpytiva' ? 'Třpytivá barva' : d.color.tier === 'vzacne' ? 'Vzácná barva' : 'Sběratelská karta') : 'Sběratelská karta';
        const pf = { family: fam('baloo', 'sans'), weight: 800, size: 28, color: '#2a1460', spacing: 1 };
        const pw = textWidth(ctx, pill, pf) + 52;
        ctx.save();
        shadow(ctx, 'rgba(0,0,0,.35)', 16, 0, 6);
        ctx.fillStyle = '#fff'; roundRect(ctx, W - 70 - pw - 3, 74 - 3, pw + 6, 50 + 6, 28); ctx.fill();
        noShadow(ctx);
        ctx.fillStyle = holo(ctx, W - 70 - pw, 74, pw, 50, 200); roundRect(ctx, W - 70 - pw, 74, pw, 50, 25); ctx.fill();
        ctx.fillStyle = linear(ctx, W - 70 - pw, 74, W - 70, 124, [[0.3, 'rgba(255,255,255,0)'], [0.48, 'rgba(255,255,255,.7)'], [0.62, 'rgba(255,255,255,0)']]); roundRect(ctx, W - 70 - pw, 74, pw, 50, 25); ctx.fill();
        ctx.restore();
        text(ctx, pill, W - 70 - pw / 2, 74 + 36, pf, 'center');
        // Okno s duhovými paprsky
        const WIN = { x: 72, y: 236, w: 936, h: 600 };
        ctx.save();
        ctx.fillStyle = holo(ctx, WIN.x - 8, WIN.y - 8, WIN.w + 16, WIN.h + 16, 350);
        roundRect(ctx, WIN.x - 8, WIN.y - 8, WIN.w + 16, WIN.h + 16, 48); ctx.fill();
        roundRect(ctx, WIN.x, WIN.y, WIN.w, WIN.h, 40); ctx.clip();
        const cx = WIN.x + WIN.w / 2;
        const cy = WIN.y + WIN.h * 0.62;
        ctx.fillStyle = radial(ctx, cx, WIN.y + WIN.h * 0.6, 0, 700, [[0, '#4a2596'], [0.75, '#1a0f42'], [1, '#1a0f42']]); ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
        const rays = ['rgba(255,138,216,.22)', 'rgba(255,207,110,.18)', 'rgba(155,255,184,.16)', 'rgba(116,198,255,.2)', 'rgba(180,140,255,.2)'];
        for (let i = 0; i < 60; i++) { ctx.fillStyle = rays[i % 5]; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 1100, (i * 6 - 90) * Math.PI / 180, ((i + 1) * 6 - 90) * Math.PI / 180); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = radial(ctx, cx, cy, 0, 320, [[0, 'rgba(255,236,190,.55)'], [1, 'rgba(255,236,190,0)']]); ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
        for (const [x, y, s, rot, color] of [[90, 120, 70, 20, '#ff8ad8'], [800, 90, 60, -18, '#74c6ff'], [130, 470, 54, 34, '#9bffb8'], [820, 450, 80, -30, '#ffcf6e'], [700, 250, 40, 12, '#b48cff'], [230, 280, 36, -10, '#ffcf6e']]) {
            ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(WIN.x + x + s / 2, WIN.y + y + s / 2); ctx.rotate(rot * Math.PI / 180);
            ctx.beginPath(); ctx.moveTo(0, -0.46 * s); ctx.lineTo(0.46 * s, 0.42 * s); ctx.lineTo(-0.46 * s, 0.42 * s); ctx.closePath();
            ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = s * 0.04; ctx.stroke(); ctx.restore();
        }
        ctx.restore();
        ctx.save();
        shadow(ctx, 'rgba(255,190,255,.55)', 22);
        if (A.body) ctx.drawImage(A.body, 540 - 395 - 18, 106, 790, 790);
        shadow(ctx, 'rgba(0,0,0,.45)', 18, 0, 14);
        if (A.body) ctx.drawImage(A.body, 540 - 395 - 18, 106, 790, 790);
        noShadow(ctx);
        if (A.eyes) ctx.drawImage(A.eyes, 540 - 395 - 18, 106, 790, 790);
        ctx.restore();
        for (const [x, y, s] of [[250, 300, 22], [850, 200, 26], [880, 560, 18], [200, 700, 20], [700, 140, 14], [330, 170, 12], [960, 960, 16]]) sparkle(ctx, x, y, s, '#fff', 'rgba(255,230,255,1)');
        if (d.sign) signBadge(ctx, d.sign.id, 128, 292, 36, '#ffffff', '#2a1460', d.ordinal);
        // Jméno s barevnými stíny
        const nf = { family: fam('baloo', 'sans'), weight: 800, size: 124 };
        const ns = fitSize(ctx, d.name, nf, 900, 50);
        const ny = 846 + ns * 0.86;
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.45)', 26, 0, 12); text(ctx, d.name, 548, ny + 8, { ...nf, size: ns, color: '#74c6ff' }, 'center'); ctx.restore();
        text(ctx, d.name, 544, ny + 4, { ...nf, size: ns, color: '#ff8ad8' }, 'center');
        text(ctx, d.name, 540, ny, { ...nf, size: ns, color: '#ffffff' }, 'center');
        // Druh, barva (duhovým písmem), povaha
        const sf = { family: fam('baloo', 'sans'), weight: 600, size: 38, color: MUTED };
        const colName = d.color ? d.color.name : '';
        const parts = [[`${d.short} · ${colName ? 'barva ' : t.tier}`, sf], [colName, { ...sf, weight: 800 }], [d.personality ? ' · ' : '', sf], [d.personality, { ...sf, weight: 800, color: '#fff' }]].filter(([v]) => v);
        const tw = parts.reduce((s, [v, f]) => s + textWidth(ctx, v, f), 0);
        const k = Math.min(1, 900 / tw);
        let sx = 540 - tw * k / 2;
        for (const [v, f] of parts) {
            const ff = { ...f, size: f.size * k };
            const fill = v === colName ? holo(ctx, sx, 990, textWidth(ctx, v, ff), 40, 120, 90) : ff.color;
            sx += text(ctx, v, sx, 1012, { ...ff, color: fill });
        }
        // Čtyři vlastnosti v duhových čipech
        TRAIT_ORDER.forEach((tr, i) => {
            const x = 72 + (i % 2) * (461 + 14);
            const y = 1036 + Math.floor(i / 2) * (84 + 14);
            ctx.fillStyle = 'rgba(255,255,255,.09)'; roundRect(ctx, x, y, 461, 84, 26); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; roundRect(ctx, x + 1, y + 1, 459, 82, 25); ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 44, y + 42, 32, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = holo(ctx, x + 14, y + 12, 60, 60, 60); ctx.beginPath(); ctx.arc(x + 44, y + 42, 30, 0, Math.PI * 2); ctx.fill();
            ctx.save(); ctx.translate(x + 44 - 18, y + 42 - 18); ctx.scale(1.5, 1.5); ctx.strokeStyle = '#2a1460'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke(new root.Path2D(ICON_PATHS[tr])); ctx.restore();
            text(ctx, TRAIT_NAMES[tr], x + 88, y + 53, { family: fam('baloo', 'sans'), weight: 700, size: 31, color: '#fff8ec' });
            for (let s = 0; s < 5; s++) {
                const bx = x + 461 - 20 - 5 * 27 + s * 27;
                if (s < d.traits[tr]) { ctx.save(); shadow(ctx, 'rgba(255,200,255,.6)', 8); ctx.fillStyle = holo(ctx, bx - s * 40, y, 350, 84, 350); roundRect(ctx, bx, y + 27, 22, 30, 7); ctx.fill(); ctx.restore(); } else { ctx.fillStyle = 'rgba(255,255,255,.16)'; roundRect(ctx, bx, y + 27, 22, 30, 7); ctx.fill(); }
            }
        });
        // Talent a obor
        const box = (x, w) => { ctx.fillStyle = 'rgba(255,255,255,.09)'; roundRect(ctx, x, 1230, w, 104, 26); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; roundRect(ctx, x + 1, 1231, w - 2, 102, 25); ctx.stroke(); };
        const C1 = 503;
        box(72, C1);
        box(72 + C1 + 14, W - 72 - (72 + C1 + 14));
        ctx.save(); ctx.translate(90, 1253); ctx.scale(58 / 24, 58 / 24);
        ctx.fillStyle = '#ff9a4a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.5;
        const flame = new root.Path2D('M12 2c1.5 3.5 5.5 5.8 5.5 11a5.5 5.5 0 0 1-11 0c0-2.4 1-4 2.4-5.4.2 1.8 1 2.8 2.2 3.4C10.6 8 11 5 12 2z');
        ctx.fill(flame); ctx.stroke(flame); ctx.restore();
        if (d.talent) {
            const tf = { family: fam('baloo', 'sans'), weight: 800, size: 30, color: '#fff' };
            text(ctx, d.talent.name, 162, 1268, { ...tf, size: fitSize(ctx, d.talent.name, tf, C1 - 106, 18) });
            paragraph(ctx, d.talent.text, 162, 1276, { family: fam('baloo', 'sans'), weight: 500, size: 22, color: MUTED }, C1 - 106, 52, 1.12, 14);
        }
        const OX = 72 + C1 + 14;
        if (A.topic) contain(ctx, A.topic, OX + 16, 1253, 58, 58);
        const of = { family: fam('baloo', 'sans'), weight: 800, size: 30, color: '#fff' };
        const ol = d.obor ? `${d.obor.name} ` : 'Obor zatím žádný';
        const ow = textWidth(ctx, ol, of);
        const okk = Math.min(1, (W - 72 - OX - 100 - (d.obor ? 76 : 0)) / ow);
        text(ctx, ol, OX + 88, 1272, { ...of, size: 30 * okk });
        if (d.obor) text(ctx, t.oborStars, OX + 88 + ow * okk, 1272, { family: fam('baloo', 'sans'), weight: 800, size: 28, color: '#ffd36e', spacing: 2 });
        text(ctx, d.obor ? 'obor · nápověda v tréninku' : 'sbírá kapky v kvízu', OX + 88, 1304, { family: fam('baloo', 'sans'), weight: 500, size: 22, color: MUTED });
        // Naučená věta a sériové číslo
        const quote = t.sentence ? `„${t.sentence}“` : d.fact;
        const qb = fitBox(ctx, quote, { family: fam('baloo', 'sans'), weight: 600, style: 'italic', size: 27 }, 900, 46, 1.1, 14);
        qb.lines.forEach((line, i) => text(ctx, line, 540, 1350 + qb.size * (0.82 + i * 1.1), { family: fam('baloo', 'sans'), weight: 600, style: 'italic', size: qb.size, color: '#fff' }, 'center'));
        text(ctx, t.sentence ? t.learnedWord.toUpperCase() : 'ZAJÍMAVOST', 540, Math.min(1418, 1350 + qb.height + 18), { family: fam('baloo', 'sans'), weight: 700, size: 19, color: MUTED, spacing: 2.5 }, 'center');
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(72, 1426, W - 144, 2);
        const serial = [[`${t.hatchedWord.toUpperCase()} `, MUTED, 600], [`${t.date}  ·  `, '#fff', 800], ['Č. ', MUTED, 600], [`${d.serial}  ·  `, '#fff', 800], [t.tier.toUpperCase(), '#fff', 800]];
        const sfz = { family: fam('baloo', 'sans'), size: 23, spacing: 2.6 };
        const sw = serial.reduce((s, [v, , w]) => s + textWidth(ctx, v, { ...sfz, weight: w }), 0);
        const kk = Math.min(1, 930 / sw);
        let zx = 540 - sw * kk / 2;
        for (const [v, color, w] of serial) zx += text(ctx, v, zx, 1462, { ...sfz, weight: w, size: 23 * kk, spacing: 2.6 * kk, color });
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = linear(ctx, 0, 0, W, H * 0.55, [[0.3, 'rgba(255,255,255,0)'], [0.4, 'rgba(255,255,255,.10)'], [0.45, 'rgba(255,190,240,.16)'], [0.49, 'rgba(170,230,255,.14)'], [0.58, 'rgba(255,255,255,0)']]);
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
    };

    // Odznak znamení (kreslený symbol bez písma navíc): úplněk, koruna, medaile s číslem, hvězda, jiskra, levá tlapka
    const signBadge = (ctx, id, x, y, r, color, back, ordinal) => {
        ctx.save();
        ctx.fillStyle = back; ctx.strokeStyle = color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = color; ctx.strokeStyle = color;
        if (id === 'uplnek') { shadow(ctx, 'rgba(255,240,180,.9)', 10); ctx.fillStyle = radial(ctx, x - 5, y - 5, 2, r * 0.6, [[0, '#fffbe6'], [1, '#f1dc96']]); ctx.beginPath(); ctx.arc(x, y, r * 0.58, 0, Math.PI * 2); ctx.fill(); } else if (id === 'prvorozeny') {
            ctx.beginPath(); ctx.moveTo(x - r * 0.55, y + r * 0.35); ctx.lineTo(x - r * 0.6, y - r * 0.3); ctx.lineTo(x - r * 0.25, y); ctx.lineTo(x, y - r * 0.45); ctx.lineTo(x + r * 0.25, y); ctx.lineTo(x + r * 0.6, y - r * 0.3); ctx.lineTo(x + r * 0.55, y + r * 0.35); ctx.closePath(); ctx.fill();
        } else if (id === 'jubilant') {
            text(ctx, String(ordinal), x, y + r * 0.28, { family: FALLBACK.sans, weight: 900, size: r * (String(ordinal).length > 2 ? 0.62 : 0.8), color }, 'center');
        } else if (id === 'svatecni') { starPath(ctx, x, y, r * 0.62, r * 0.26, 5); ctx.fill(); } else if (id === 'hvezdne') { starPath(ctx, x, y, r * 0.66, r * 0.18, 4); ctx.fill(); } else {
            text(ctx, 'L', x, y + r * 0.3, { family: FALLBACK.serif, weight: 900, size: r * 0.9, color }, 'center');
        }
        ctx.restore();
    };

    // ---------- Registr stylů karty ----------
    // id → { name, rarity (vzácnost stylu z JEDINÉ tabulky STYLE_TIER v nest-cards.js), fonts (klíče FONTS), draw(ctx, data, obrázky),
    // assets (obrázky navíc), prep (úprava obrázků před kreslením), live (animace v okně náhledu u nejvzácnějších stylů) }.
    // Styly 6–30 přidá nest-card-styles.js přes addStyles. Tvor nosí styl v c.card; padání a leštění má nest-cards.js.
    const Cards = typeof module === 'object' && module.exports ? require('./nest-cards.js') : root.MudrlantNestCards;
    const Nater = typeof module === 'object' && module.exports ? require('./nest-nater.js') : root.MudrlantNestNater;
    const CARD_STYLES = {};
    const ASSETS = {};
    const PREP = {};
    const addStyles = (defs) => {
        for (const [id, def] of Object.entries(defs)) {
            CARD_STYLES[id] = { id, name: def.name, no: Cards.styleNo(id), egg: Cards.isEggStyle(id), get rarity() { return Cards.tierOf(id); }, fonts: def.fonts || [], draw: def.draw, live: def.live || '' };
            ASSETS[id] = def.assets || {};
            if (def.prep) PREP[id] = def.prep;
        }
    };
    addStyles({
        list: { name: 'Přírodovědný list', fonts: ['fraunces', 'frauncesItalic', 'courier', 'courierBold', 'caveat'], draw: drawList, assets: { paperLight: 'icons/textury/textura-pergamen-svetly.webp', leaf: 'icons/hnizdo/ozdoba-list.webp', twig: 'icons/hnizdo/ozdoba-vetvicka.webp', logo: 'icons/logo.webp' }, prep: (A) => { A.leafOff = gray(A.leaf); A.stampLogo = A.logo ? ink(A.logo, [91, 59, 140], 0.85) : null; } },
        cokolada: { name: 'Obrázek z čokolády', fonts: ['alfa', 'oswald', 'fraunces'], draw: drawChocolate, assets: { paper: 'icons/textury/textura-pergamen.webp', logo: 'icons/logo.webp' } },
        souhvezdi: { name: 'Karta souhvězdí', fonts: ['cinzel', 'cinzelDeco', 'cormorant', 'cormorantItalic'], draw: drawStars, assets: { emblem: 'icons/znaky/sova-mudrlant.webp' }, prep: (A) => { A.emblemGold = A.emblem ? gold(A.emblem) : null; } },
        kronika: { name: 'Lesní kronika', fonts: ['pirata', 'cormorant', 'cormorantItalic'], draw: drawChronicle, assets: { paper: 'icons/textury/textura-pergamen.webp', goldTex: 'icons/textury/textura-zlato.webp', emblem: 'icons/znaky/sova-mudrlant.webp', quill: 'icons/hnizdo/pericko.webp' }, prep: (A) => { A.quillOff = gray(A.quill, 0.25); A.emblemSeal = A.emblem ? ink(A.emblem, [70, 10, 10], 0.8) : null; A.topicRef = { image: A.topic }; } },
        folie: { name: 'Duhová fólie', fonts: ['baloo'], draw: drawFoil, assets: { logo: 'icons/logo.webp' } }
    });
    // Soubory, které karta v tomhle stylu potřebuje navíc k obrázku tvora (podklady a písma), pro stahování předem (nest-predem.js)
    const styleFiles = (id) => (CARD_STYLES[id] ? [...Object.values(ASSETS[id]), ...CARD_STYLES[id].fonts.filter(key => FONTS[key])
        .flatMap(key => (FONTS[key].ext === false ? ['latin'] : ['latin', 'latin-ext']).map(part => `fonts/${FONTS[key].file}-${part}.woff2`))] : []);
    // Všechny soubory jedné karty (tvor, pozadí a písma stylu) pro stažení předem (nest-odhaleni-predem.js)
    const cardFiles = (d, id) => [...new Set([...Object.values(assetList(d, id).list), ...styleFiles(id)].filter(Boolean))];
    // Vzácnosti stylů (id → název) pro okna
    const STYLE_RARITY = Object.fromEntries(Cards.TIERS.map(t => [t.id, t.name.toLowerCase()]));
    // Styl bez c.card: dospělý jako před losováním (legacyStyle), mládě náhled ze Základních stylů (karta padne v dospělosti)
    const defaultStyle = (d) => {
        if (!d) return 'list';
        if (d.adult === false && d.id) return Cards.previewStyle(d.id);
        return Cards.legacyStyle(d.tier, d.color ? d.color.tier : 'bezne');
    };
    const styleOf = (d, wanted = '') => (CARD_STYLES[wanted] ? wanted : d && CARD_STYLES[d.card] ? d.card : defaultStyle(d));

    // Obrázky karty (stejný původ): tvor a jeho šťastné oči, textury, logo, znak Mudrlanta, ikona oboru, list a pírko
    const loadImage = (src) => new Promise(resolve => {
        if (!src || !root.Image) { resolve(null); return; }
        const image = new root.Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
    });
    // Póza karty (oddíl 24, d.pose): tělo s výrazem (zavřené oči, mrknutí, šťastné či velké oči), roztažená křídla, zrcadlení, větší
    // tvor a mírný náklon se složí do jednoho obrázku těla stejné velikosti. Všech 30 stylů pak kreslí A.body jako dřív a pozice se
    // ukáže všude (okno, album, leštění, sdílené PNG). Bez pózy (otevřené oči) je tělo beze změny.
    const ZOOM = 1.1;
    const TILT = -6 * Math.PI / 180;
    const EDGE = 0.02;
    // Obrys tvora (neprůhledné pixely těla a křídel) ve zmenšené kopii: z něj se pozná, kolik místa má tvor kolem sebe
    const contentBox = (images, w, h) => {
        const n = 128;
        const c = canvas(n, n);
        const cx = c.getContext('2d');
        for (const image of images) if (image) cx.drawImage(image, 0, 0, n, n);
        let data = null;
        try { data = cx.getImageData(0, 0, n, n).data; } catch (e) { return { x0: 0, y0: 0, x1: w, y1: h }; }
        let x0 = n; let y0 = n; let x1 = -1; let y1 = -1;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[(y * n + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return { x0: 0, y0: 0, x1: w, y1: h };
        return { x0: (x0 / n) * w, y0: (y0 / n) * h, x1: ((x1 + 1) / n) * w, y1: ((y1 + 1) / n) * h };
    };
    // Rozložení pózy: zvětšení (kolem spodku tvora, ať stojí na stejném místě), náklon a zrcadlení. Zvětšení se zmenší tak, aby tvor
    // (i rohy, chochol, křídla, natočený náklonem) zůstal v obrázku s okrajem 2 % (nebo aspoň tam, kde byl bez pózy). Styly kreslí
    // obrázek těla do svého okna celé, takže pak nic neusekne ani ořez okna (hlášení 1. 12. 2026: dráčkovi chyběl roh).
    const poseFit = (box, w, h, pose) => {
        const p = pose || {};
        const ay = box.y1 - h / 2;
        const angle = p.t ? (p.f ? -TILT : TILT) : 0;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const lim = { x0: Math.min(w * EDGE, box.x0), y0: Math.min(h * EDGE, box.y0), x1: Math.max(w * (1 - EDGE), box.x1), y1: Math.max(h * (1 - EDGE), box.y1) };
        const fits = (scale) => [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]].every(([x, y]) => {
            let X = x - w / 2;
            let Y = y - h / 2;
            if (p.f) X = -X;
            X *= scale;
            Y = ay + (Y - ay) * scale;
            const rx = X * cos - Y * sin + w / 2;
            const ry = X * sin + Y * cos + h / 2;
            return rx >= lim.x0 - 0.5 && rx <= lim.x1 + 0.5 && ry >= lim.y0 - 0.5 && ry <= lim.y1 + 0.5;
        });
        let scale = p.z ? ZOOM : 1;
        while (scale > 0.8 && !fits(scale)) scale = Math.round((scale - 0.01) * 100) / 100;
        return { scale, angle, ay };
    };
    // Roztažená křídla na kartě (docs/obrazky/107-kridla-tvoru.md): karta kreslí samolepku se světlým okrajem, takže by za zvednutým
    // křídlem vykoukla špička složeného křídla těla a v malé mezeře zbylo tmavé pozadí. Obrys proto dává maska scény
    // -kridla-scena (má ji každý létající tvor, pro všechny barvy i vzory stejnou): kresba sahá SHAPE_INK pixelů za ni (celá obrysová
    // čára) a okraj samolepky se kolem ní nakreslí znovu. Míry jsou pro obrázek 512 × 512.
    const SHAPE_INK = 2;
    const SHAPE_RIM = 7.2;
    const SHAPE_CREAM = '#fbedd6';
    const wingShape = (wings) => {
        const m = /^(.*?\/)(?:barvy\/)?(hnizdo-[a-z]+-[2-5]-kridla)(?:-[a-z]+)?\.webp$/.exec(wings || '');
        return m ? `${m[1]}${m[2]}-scena.webp` : '';
    };
    const spread = (mask, w, h, r) => {
        const el = canvas(w, h);
        const ctx = el.getContext('2d');
        ctx.drawImage(mask, 0, 0, w, h);
        const k = w / 512;
        for (const q of r > 3 ? [r / 2, r] : [r]) {
            const n = Math.max(12, Math.ceil(q * 4));
            for (let i = 0; i < n; i++) ctx.drawImage(mask, Math.cos(2 * Math.PI * i / n) * q * k, Math.sin(2 * Math.PI * i / n) * q * k, w, h);
        }
        return el;
    };
    // Tělo, výraz a křídla v jednom obrázku velikosti těla, oříznuté podle masky, s novým okrajem samolepky
    const wingedBody = (layers, mask) => {
        const w = layers[0].naturalWidth || layers[0].width;
        const h = layers[0].naturalHeight || layers[0].height;
        const el = canvas(w, h);
        const ctx = el.getContext('2d');
        for (const layer of layers) if (layer) ctx.drawImage(layer, 0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(spread(mask, w, h, SHAPE_INK), 0, 0);
        const rim = spread(mask, w, h, SHAPE_RIM);
        const paint = rim.getContext('2d');
        paint.globalCompositeOperation = 'source-in';
        paint.fillStyle = SHAPE_CREAM;
        paint.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.drawImage(rim, 0, 0);
        return el;
    };
    const posedBody = (body, eyes, wings, pose, wink = null) => {
        const p = pose || {};
        if (!body || (!eyes && !wings && !wink && !p.f && !p.z && !p.t)) return body;
        const w = body.naturalWidth || body.width;
        const h = body.naturalHeight || body.height;
        if (!w || !h) return body;
        const fit = p.z || p.t ? poseFit(contentBox([body, wings], w, h), w, h, p) : { scale: 1, angle: 0, ay: 0 };
        const el = canvas(w, h);
        const ctx = el.getContext('2d');
        ctx.translate(w / 2, h / 2);
        if (fit.angle) ctx.rotate(fit.angle);
        if (fit.scale !== 1) { ctx.translate(0, fit.ay); ctx.scale(fit.scale, fit.scale); ctx.translate(0, -fit.ay); }
        if (p.f) ctx.scale(-1, 1);
        ctx.translate(-w / 2, -h / 2);
        ctx.drawImage(body, 0, 0, w, h);
        if (eyes) ctx.drawImage(eyes, 0, 0, w, h);
        // Mrknutí: přes zavřené oči jedno pootevřené oko
        if (wink) ctx.drawImage(wink, 0, 0, w, h);
        if (wings) ctx.drawImage(wings, 0, 0, w, h);
        el.dataset.zoom = String(fit.scale);
        return el;
    };
    // Přebarvené vejce (karta vejce, oddíl 30): obrázek vejce a vrstvy barvy (Nest.eggLayers) jako .hn-tint, stejně jako fotka
    // z foťáku; kreslí je nest-nater.js paint. pic(adresa) = načtený obrázek
    const tintedBody = (body, layers, pic) => {
        if (!body || !layers.length) return body;
        const w = body.naturalWidth || body.width;
        const h = body.naturalHeight || body.height;
        if (!w || !h) return body;
        const el = canvas(w, h);
        const ctx = el.getContext('2d');
        ctx.drawImage(body, 0, 0, w, h);
        for (const layer of layers) Nater.paint(ctx, layer, w, h, pic, canvas);
        return el;
    };
    const assetList = (d, style) => {
        const tints = d.tints || [];
        const list = { body: d.art, eyes: d.eyes, wink: d.wink || '', wings: d.wings || '', topic: d.obor ? `icons/topics/${d.obor.topic}.webp` : '', ...ASSETS[style] };
        const masks = [...new Set(tints.flatMap(tn => [tn.mask, tn.shade]).filter(Boolean))];
        masks.forEach((src, k) => { list[`tint${k}`] = src; });
        if (d.wings) list.shape = wingShape(d.wings);
        // Ořez obrysu (karta vejce): maska -scena odřízne krémový okraj samolepky jako ve scéně Hnízda
        if (d.cut) list.cut = d.cut;
        return { list, tints, masks };
    };
    const loadAssets = async (d, style) => {
        const { list, tints, masks } = assetList(d, style);
        const keys = Object.keys(list);
        const images = await Promise.all(keys.map(key => loadImage(list[key])));
        const A = Object.fromEntries(keys.map((key, i) => [key, images[i]]));
        A.body = tintedBody(A.body, tints, src => A[`tint${masks.indexOf(src)}`]);
        masks.forEach((src, k) => { delete A[`tint${k}`]; });
        if (A.cut && A.body) {
            const w = A.body.naturalWidth || A.body.width;
            const h = A.body.naturalHeight || A.body.height;
            const el = canvas(w, h);
            const g = el.getContext('2d');
            g.drawImage(A.body, 0, 0, w, h);
            g.globalCompositeOperation = 'destination-in';
            g.drawImage(A.cut, 0, 0, w, h);
            A.body = el;
        }
        delete A.cut;
        // Bez masky (nenačetla se) se křídla nakreslí přes tělo jako dřív
        if (A.body && A.wings && A.shape) {
            A.body = wingedBody([A.body, A.eyes, A.wink, A.wings], A.shape);
            A.eyes = A.wink = A.wings = null;
        }
        delete A.shape;
        A.body = posedBody(A.body, A.eyes, A.wings, d.pose, A.wink);
        A.eyes = null;
        A.wink = null;
        A.zoom = A.body && A.body.dataset && A.body.dataset.zoom ? A.body.dataset.zoom : '';
        A.wings = null;
        if (PREP[style]) PREP[style](A, d);
        return A;
    };
    // Pečeť učení v lese (oddíly 26 a 47): malá zlatá pečeť s pírkem a počtem pírek Moudrosti (stejné číslo jako pírka Moudrosti
    // na kartě, žádná zvláštní úroveň) v pravém horním rohu, nad každým stylem stejně. Jen když se dospělý tvor v lese učil
    // (d.wisdom > 0), jinak karta zůstává beze změny.
    const featherIcon = (ctx, x, y, s) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.6);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s * 0.62, -s * 0.5, s * 0.5, s * 0.5, 0, s * 0.8);
        ctx.bezierCurveTo(-s * 0.5, s * 0.5, -s * 0.62, -s * 0.5, 0, -s);
        ctx.fillStyle = '#fff6d8';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.8);
        ctx.lineTo(0, s * 1.2);
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#8a5a14';
        ctx.stroke();
        ctx.restore();
    };
    const wisdomBadge = (ctx, level) => {
        const x = W - 86;
        const y = 86;
        ctx.save();
        shadow(ctx, 'rgba(40,20,0,.45)', 14, 0, 4);
        ctx.beginPath();
        ctx.arc(x, y, 58, 0, Math.PI * 2);
        ctx.fillStyle = radial(ctx, x - 18, y - 20, 4, 70, [[0, '#ffe9a8'], [0.55, '#e7b443'], [1, '#a8701a']]);
        ctx.fill();
        noShadow(ctx);
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#6b4310';
        ctx.stroke();
        featherIcon(ctx, x, y - 16, 24);
        text(ctx, String(level), x, y + 40, { family: fam('baloo', 'sans'), weight: 800, size: 34, color: '#4a2c06' }, 'center');
        ctx.restore();
    };
    // Plátno s kartou; vrací canvas s dataset (styl a co se nakreslilo, pro testy)
    // live = náhled v okně u nejvzácnějších stylů: pohyblivé prvky (záře, paprsky, jiskry) nekreslí plátno, ale vrstvy nad ním
    const render = async (d, { style = '', live = false } = {}) => {
        const id = styleOf(d, style);
        const def = CARD_STYLES[id];
        const [, A] = await Promise.all([loadFonts(def.fonts), loadAssets(d, id)]);
        const el = canvas(W, H);
        const ctx = el.getContext('2d');
        def.draw(ctx, d, A, Boolean(live && def.live));
        if (d.wisdom > 0) wisdomBadge(ctx, d.wisdom);
        el.dataset.wisdom = d.wisdom > 0 ? String(d.wisdom) : '';
        el.dataset.style = id;
        el.dataset.live = live && def.live ? def.live : '';
        el.dataset.body = A.body ? d.art : '';
        el.dataset.zoom = A.zoom || '';
        el.dataset.pose = d.pose ? Object.entries(d.pose).map(([k, v]) => `${k}${v}`).join(' ') : '';
        el.dataset.fonts = def.fonts.every(key => loaded.has(key)) && root.document && root.document.fonts ? def.fonts.filter(key => root.document.fonts.check(`${FONTS[key].style} ${FONTS[key].weight.split(' ')[0]} 20px "${FONTS[key].family}"`, 'Žluťoučký')).length : 0;
        return el;
    };
    const toBlob = (el) => new Promise((resolve, reject) => el.toBlob(blob => (blob ? resolve(blob) : reject(new Error('PNG se nepodařilo vytvořit'))), 'image/png'));
    const fileName = (name, serial) => `mudrlant-karta-${String(name || 'tvor').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tvor'}${serial ? `-${String(serial).toLowerCase()}` : ''}.png`;
    // Připravená karta: { blob, file, name, url, style } jako fotka z nest-photo.js (sdílení a stažení přes Photo.share / Photo.download)
    const prepare = async (d, options = {}) => {
        const el = await render(d, options);
        const blob = await toBlob(el);
        const name = fileName(d.name, d.serial);
        let file = null;
        try { file = new root.File([blob], name, { type: 'image/png' }); } catch (error) { file = null; }
        return { blob, file, name, url: root.URL.createObjectURL(blob), width: el.width, height: el.height, style: el.dataset.style, drawn: { ...el.dataset } };
    };
    // Pomůcky pro styly v dalších souborech (nest-card-styles.js)
    const HELP = { W, H, fam, FALLBACK, font, textWidth, text, fitSize, glue, wrap, fitBox, paragraph, rich, roundRect, starPath, sparkle, contain, canvas, recolor, gray, ink, gold, tile, rng, seedOf, shadow, noShadow, linear, radial, holo, HOLO, sorted, TRAIT_ORDER, TRAIT_NAMES, starText, date, textsOf, rankOf, tierAdj, signBadge, archPath };
    return { W, H, FONTS, CARD_STYLES, STYLE_RARITY, addStyles, helpers: HELP, styleFiles, cardFiles, defaultStyle, styleOf, loadFonts, render, prepare, toBlob, fileName, textsOf, wingShape, wingedBody, LATIN, LATIN_EXT };
});
