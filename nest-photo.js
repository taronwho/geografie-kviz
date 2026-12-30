// Foťák Hnízda (docs/SOVICKA.md oddíl 22): hezký obrázek tvora ve scéně na sdílení, bez serveru. Plátno 1080 × 1350 (4 : 5):
// dřevěný rámeček Mudrlanta a scéna přesně tak, jak ji hráč vidí (snapshot(): vrstvy scény podle getBoundingClientRect a vypočtených
// stylů – výřez pozadí, tvor v masce scény s přebarvením a světlem, výzdoba, světýlka, přední okraj; sova se šťastnýma očima).
// Bez snímku (mimo prohlížeč) se scéna složí z modelu: scéna hnízda (nebo Vánočního krmítka) podle denní doby výřezem jako na obrazovce (object-cover, poloha
// 50 % 60 %, pozadí 1080 × 1912), výzdoba na svých pozicích, tvor ve šťastném výrazu (nohy v 60 % výšky scény, velikost podle fáze
// jako .hn-spot a .hn-scale v src/input.css), přední okraj mechu přes nohy, pod scénou pergamen se jménem, druhem, fází a barvou,
// v rohu Mudrlant a logo. Kreslí se jen obrázky ze stejného původu (plátno se nezamkne), CSP nevadí (plátno a blob:). Sdílí se jako
// soubor přes navigator.share({ files }), kde to prohlížeč umí, jinak se PNG stáhne. layout() je čistá funkce (tests/nest-novinky.test.js).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPhoto = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nater = typeof module === 'object' && module.exports ? require('./nest-nater.js') : root.MudrlantNestNater;
    const OzdobyMista = typeof module === 'object' && module.exports ? require('./nest-ozdoby-mista.js') : root.MudrlantOzdobyMista;
    const W = 1080;
    const H = 1350;
    const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
    // Pozadí scén Hnízda (icons/hnizdo/hnizdo-*.webp, krmitko-*.webp)
    const BG = { w: 1080, h: 1912 };
    // Pozice výzdoby v obrázku pozadí (x, y, šířka, výška; podíl 0–1) pro hnízdo v dubu a Vánoční krmítko. Okraje dutiny (krmítka)
    // mimo tvora (box tvora je uprostřed, nohy v 60 %) a mimo ovládání scény (rohy obrazovky); nest-ui.js je bere odsud.
    const DECO_AT = { nest: OzdobyMista.boxes('nest'), skala: OzdobyMista.boxes('skala'), krmitko: OzdobyMista.boxes('krmitko') };
    // Přední okraj ptačího hnízda v krmítku (stejně jako nest-ui.js KRM_FRONT, pixely pozadí)
    const KRM_FRONT = [330, 1029, 776, 1223];
    const COLORS = { wood: '#5a3a1f', woodDark: '#3a2716', woodLight: '#8a5f36', paper: '#f6ead2', ink: '#3a2716', ink2: '#6b4f35', gold: '#e2b236' };

    // Rozvržení (čisté, bez plátna): kam se kreslí scéna, výřez pozadí, box tvora, výzdoba a texty
    const layout = (model) => {
        const pad = 48;
        const scene = { x: pad, y: pad, w: W - 2 * pad, h: W - 2 * pad };
        // object-cover s polohou 50 % 60 %: pozadí se zvětší tak, aby pokrylo scénu, a posune
        const k = Math.max(scene.w / BG.w, scene.h / BG.h);
        const bw = BG.w * k;
        const bh = BG.h * k;
        const bx = scene.x + (scene.w - bw) * 0.5;
        const by = scene.y + (scene.h - bh) * 0.6;
        const map = ([x, y, w, h]) => ({ x: bx + x * bw, y: by + y * bh, w: w * bw, h: h * bh });
        const place = model.place === 'krmitko' ? 'krmitko' : 'nest';
        // Box tvora: v hnízdě 62 % výšky scény od 5,4 %, v krmítku 52,7 % od 13,62 % (malý ptáček); nohy v 88 % boxu, velikost fáze od nohou
        const boxH = scene.h * (place === 'krmitko' ? 0.527 : 0.62);
        const top = scene.y + scene.h * (place === 'krmitko' ? 0.1362 : 0.054);
        const scale = Math.max(0.3, Math.min(1, Number(model.scale) || 1));
        const size = boxH * scale;
        const feet = top + boxH * 0.88;
        const sink = Math.max(0, Number(model.sink) || 0) * size;
        // Tvor mimo střed obrázku se posune do strany jako ve scéně (Nest.dxOf, podíl boxu, kladné doprava)
        const dx = Math.max(-0.2, Math.min(0.2, Number(model.dx) || 0)) * size;
        const creature = { x: scene.x + scene.w / 2 - size / 2 + dx, y: feet - size * 0.88 + sink, w: size, h: size };
        // Speciální domov s vlastními obrázky (oddíl 72): pozice výzdoby a přední okraj podle domova (model.decoAt, model.frontBox)
        const spots = model.decoAt || (DECO_AT[place] || DECO_AT.nest);
        const decos = (model.decos || []).filter(d => spots[d.slot]).map(d => ({ ...d, ...map(spots[d.slot]) }));
        const front = Array.isArray(model.frontBox) && model.frontBox.length === 4 ? { ...map(model.frontBox), layer: true }
            : place === 'krmitko'
            ? { ...map([KRM_FRONT[0] / BG.w, KRM_FRONT[1] / BG.h, (KRM_FRONT[2] - KRM_FRONT[0]) / BG.w, (KRM_FRONT[3] - KRM_FRONT[1]) / BG.h]), src: KRM_FRONT }
            : (([fx, fy, fw, fh]) => ({ ...map([fx, fy, fw, fh]), src: [fx * BG.w, fy * BG.h, fw * BG.w, fh * BG.h] }))(Array.isArray(model.frontAt) && model.frontAt.length === 4 ? model.frontAt : [0.3, 0.585, 0.4, 0.06]);
        const caption = { x: pad, y: scene.y + scene.h + 28, w: W - 2 * pad, h: H - (scene.y + scene.h + 28) - pad };
        // Snímek obrazovky (model.scene): scéna z obrazovky vyplní scénu fotky (jako object-cover, ukotvení 50 % 60 %)
        const snap = model.scene && model.scene.w && model.scene.h ? model.scene : null;
        const sk = snap ? Math.max(scene.w / snap.w, scene.h / snap.h) : 0;
        const toPhoto = snap ? { k: sk, ox: scene.x + (scene.w - snap.w * sk) * 0.5, oy: scene.y + (scene.h - snap.h * sk) * 0.6 } : null;
        return { W, H, pad, scene, bg: { x: bx, y: by, w: bw, h: bh }, creature, decos, front, caption, place, map: toPhoto };
    };

    const loadImage = (src) => new Promise(resolve => {
        if (!src || !root.Image) { resolve(null); return; }
        const image = new root.Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
    });
    const roundRect = (ctx, x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    };
    // Text do šířky: zmenší písmo až na min, pak zalomí na dva řádky (nikdy se nezkracuje třemi tečkami)
    const fitLines = (ctx, text, weight, size, maxWidth, min) => {
        let current = size;
        ctx.font = `${weight} ${current}px ${FONT}`;
        while (ctx.measureText(text).width > maxWidth && current > min) { current -= 2; ctx.font = `${weight} ${current}px ${FONT}`; }
        if (ctx.measureText(text).width <= maxWidth) return { lines: [text], size: current };
        const words = String(text).split(' ');
        const lines = [''];
        for (const word of words) {
            const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
            if (ctx.measureText(next).width > maxWidth && lines[lines.length - 1]) lines.push(word);
            else lines[lines.length - 1] = next;
        }
        return { lines, size: current };
    };

    // Jemný třpyt třpytivé barvy, vzoru a Měsíční sovy (na obrazovce .hn-spark v nest-album.js): pět čtyřcípých jiskřiček na stejných
    // místech jako ve scéně (podíl obrázku tvora: x, y, šířka), zlatavé, u Měsíční stříbřitě modrobílé
    const SHINE_AT = [[0.30, 0.28, 0.09], [0.60, 0.40, 0.07], [0.40, 0.58, 0.06], [0.66, 0.66, 0.08], [0.24, 0.46, 0.05]];
    const SHINE_COLORS = { gold: ['rgba(255, 251, 230, 1)', 'rgba(255, 236, 160, 0.9)', 'rgba(255, 214, 110, 0)'], moon: ['rgba(255, 255, 255, 1)', 'rgba(150, 192, 255, 0.95)', 'rgba(110, 160, 255, 0)'] };
    const shine = (ctx, box, kind) => {
        const [c0, c1, c2] = SHINE_COLORS[kind] || SHINE_COLORS.gold;
        ctx.save();
        for (const [x, y, s] of SHINE_AT) {
            const r = (box.w * s) / 2;
            const cx = box.x + x * box.w + r;
            const cy = box.y + y * box.h + r;
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, c0);
            g.addColorStop(0.35, c1);
            g.addColorStop(0.72, c2);
            ctx.fillStyle = g;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
                const a = (k * Math.PI) / 4 - Math.PI / 2;
                const rr = k % 2 ? r * 0.28 : r;
                ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    };
    // Prskavka (Nest.SPARKLER; na obrazovce animovaná, nest-album.js): na fotce záře na hrotu a pár statických jisker do všech stran.
    // Hrot [x, y] v podílu obrázku tvora, velikost jako box .hn-prsk (34 % obrázku); úhly a délky pevné, ať je fotka pokaždé stejná.
    const SPARK_RAYS = [[-8, 0.92], [22, 0.62], [47, 0.85], [76, 0.55], [101, 0.8], [133, 0.66], [158, 0.9], [187, 0.6], [214, 0.84], [242, 0.7], [268, 0.95], [297, 0.58], [322, 0.8]];
    const sparkler = (ctx, box, [x, y]) => {
        const cx = box.x + x * box.w;
        const cy = box.y + y * box.h;
        const r = box.w * 0.17;
        ctx.save();
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 0.42);
        glow.addColorStop(0, 'rgba(255, 253, 240, 1)');
        glow.addColorStop(0.24, 'rgba(255, 232, 160, 0.95)');
        glow.addColorStop(0.56, 'rgba(255, 196, 92, 0.5)');
        glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.42, 0, 2 * Math.PI);
        ctx.fill();
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(255, 200, 90, 0.9)';
        ctx.shadowBlur = r * 0.08;
        SPARK_RAYS.forEach(([deg, len], i) => {
            const a = deg * Math.PI / 180;
            const from = r * (0.3 + 0.25 * len);
            const to = r * len;
            const line = ctx.createLinearGradient(cx + Math.cos(a) * from, cy + Math.sin(a) * from, cx + Math.cos(a) * to, cy + Math.sin(a) * to);
            line.addColorStop(0, 'rgba(255, 214, 110, 0)');
            line.addColorStop(1, i % 3 === 1 ? '#ffffff' : '#ffd86b');
            ctx.strokeStyle = line;
            ctx.lineWidth = Math.max(1.5, r * 0.035);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from);
            ctx.lineTo(cx + Math.cos(a) * to, cy + Math.sin(a) * to);
            ctx.stroke();
        });
        ctx.restore();
    };

    // ----- Scéna z obrazovky (snapshot): fotka kreslí to, co hráč vidí, podle rozměrů vrstev scény (getBoundingClientRect) a jejich
    // vypočtených stylů, bez ručně opsaných konstant: pozadí s object-fit/object-position, výzdoba, nepořádek, stín, tvor v masce scény
    // (-scena, bez krémového okraje samolepky) s přebarvením vejce (vrstvy .hn-tint: barva + maska v hard-light) a světlem denní doby
    // (.hn-shade násobí, .hn-rim přisvětlí), přední okraj hnízda, živé prostředí (paprsky, záře, prach), světýlka, dráty a vločky. -----
    const rgba0 = /^(transparent|rgba\([^)]*,\s*0\))$/;
    // Rozdělí seznam podle čárek nejvyšší úrovně (mimo závorky)
    const splitTop = (text) => {
        const out = [];
        let depth = 0;
        let cur = '';
        for (const ch of String(text)) {
            if (ch === '(') depth++;
            if (ch === ')') depth--;
            if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
        }
        if (cur.trim()) out.push(cur.trim());
        return out;
    };
    const len = (token, full) => (/%$/.test(token) ? parseFloat(token) / 100 * full : parseFloat(token));
    // Barevné zastávky: barva a jedna či dvě polohy; chybějící polohy se doplní rovnoměrně (jako v CSS)
    const stopsOf = (args, full) => {
        const stops = [];
        for (const arg of args) {
            const m = arg.match(/^((?:rgba?|hsla?)\([^)]*\)|#[0-9a-f]+|[a-z]+)\s*(.*)$/i);
            if (!m) continue;
            const pos = m[2] ? m[2].split(/\s+/).filter(Boolean).map(t => len(t, full) / full) : [];
            if (!pos.length) stops.push({ color: m[1], at: null });
            for (const p of pos) stops.push({ color: m[1], at: p });
        }
        if (!stops.length) return stops;
        if (stops[0].at === null) stops[0].at = 0;
        if (stops[stops.length - 1].at === null) stops[stops.length - 1].at = 1;
        for (let i = 1; i < stops.length; i++) {
            if (stops[i].at !== null) { stops[i].at = Math.max(stops[i].at, stops[i - 1].at); continue; }
            let j = i;
            while (stops[j].at === null) j++;
            const from = stops[i - 1].at;
            for (let n = i; n < j; n++) stops[n].at = from + (stops[j].at - from) * (n - i + 1) / (j - i + 1);
        }
        return stops;
    };
    const isColor = (arg) => /^((?:rgba?|hsla?)\(|#|transparent\b|black\b|white\b)/i.test(arg);
    // Jedna vrstva CSS přechodu (linear-gradient, radial-gradient) do obdélníku w × h na plátně (počátek v 0, 0)
    const paintGradient = (ctx, css, w, h) => {
        const m = String(css).match(/^(repeating-)?(linear|radial|conic)-gradient\((.*)\)$/s);
        if (!m || m[1]) return;
        const args = splitTop(m[3]);
        const conf = args.length && !isColor(args[0]) ? args.shift() : '';
        ctx.save();
        if (m[2] === 'conic') {
            // Duhová záře super vejce: úhel od 12 hodin po směru hodin (na plátně od 3 hodin)
            if (typeof ctx.createConicGradient !== 'function') { ctx.restore(); return; }
            const from = conf.match(/from\s+(-?[\d.]+)deg/);
            const at = conf.match(/at\s+(\S+)\s+(\S+)/);
            const g = ctx.createConicGradient(((from ? parseFloat(from[1]) : 0) - 90) * Math.PI / 180, at ? len(at[1], w) : w / 2, at ? len(at[2], h) : h / 2);
            stopsOf(args, 1).forEach(s => g.addColorStop(Math.min(1, Math.max(0, s.at)), s.color));
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
        } else if (m[2] === 'linear') {
            let deg = 180;
            const a = conf.match(/(-?[\d.]+)deg/);
            if (a) deg = parseFloat(a[1]);
            else if (/to /.test(conf)) deg = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 }[conf.trim()] ?? 180;
            const r = deg * Math.PI / 180;
            const dx = Math.sin(r);
            const dy = -Math.cos(r);
            const L = Math.abs(w * dx) + Math.abs(h * dy);
            const g = ctx.createLinearGradient(w / 2 - dx * L / 2, h / 2 - dy * L / 2, w / 2 + dx * L / 2, h / 2 + dy * L / 2);
            stopsOf(args, L).forEach(s => g.addColorStop(Math.min(1, Math.max(0, s.at)), s.color));
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
        } else {
            const at = conf.match(/at\s+(\S+)\s+(\S+)/);
            const cx = at ? len(at[1], w) : w / 2;
            const cy = at ? len(at[2], h) : h / 2;
            const size = conf.replace(/at\s+\S+\s+\S+/, '').replace(/\b(ellipse|circle)\b/, '').trim();
            let rx;
            let ry;
            const two = size.match(/^(\S+)\s+(\S+)$/);
            if (two && !/side|corner/.test(size)) { rx = len(two[1], w); ry = len(two[2], h); }
            else if (/closest-side/.test(size)) { rx = Math.min(cx, w - cx); ry = Math.min(cy, h - cy); }
            else { rx = Math.max(cx, w - cx) * Math.SQRT2; ry = Math.max(cy, h - cy) * Math.SQRT2; }
            rx = Math.max(0.01, rx);
            ry = Math.max(0.01, ry);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
            stopsOf(args, rx).forEach(s => g.addColorStop(Math.min(1, Math.max(0, s.at)), s.color));
            ctx.translate(cx, cy);
            ctx.scale(1, ry / rx);
            ctx.fillStyle = g;
            ctx.fillRect(-cx, -cy * rx / ry, w, h * rx / ry);
        }
        ctx.restore();
    };
    // Celé pozadí prvku: vrstvy se kreslí odspodu (poslední v seznamu je vespod)
    const paintBackground = (ctx, css, w, h) => splitTop(css).filter(layer => /gradient\(/.test(layer)).reverse().forEach(layer => paintGradient(ctx, layer, w, h));
    const BLENDS = { multiply: 'multiply', screen: 'screen', 'hard-light': 'hard-light', overlay: 'overlay', 'soft-light': 'soft-light', lighten: 'lighten', darken: 'darken' };
    const blank = (w, h) => {
        const c = root.document.createElement('canvas');
        c.width = Math.max(1, Math.round(w));
        c.height = Math.max(1, Math.round(h));
        return c;
    };
    // Obrázek do boxu podle object-fit (cover, contain, fill) a object-position
    const fitBox = (image, box, fit = 'fill', pos = '50% 50%') => {
        const iw = image.naturalWidth || image.width || box.w;
        const ih = image.naturalHeight || image.height || box.h;
        if (fit !== 'cover' && fit !== 'contain') return { x: box.x, y: box.y, w: box.w, h: box.h };
        const k = fit === 'cover' ? Math.max(box.w / iw, box.h / ih) : Math.min(box.w / iw, box.h / ih);
        const [px, py] = String(pos).split(/\s+/).map(t => (/%$/.test(t) ? parseFloat(t) / 100 : 0.5));
        return { x: box.x + (box.w - iw * k) * (Number.isFinite(px) ? px : 0.5), y: box.y + (box.h - ih * k) * (Number.isFinite(py) ? py : 0.5), w: iw * k, h: ih * k };
    };

    // Snímek scény z obrazovky; stage = [data-nest-stage], creature = { layers: [{ src } | { tint, color }] } (vrstvy tvora bez výrazu
    // spánku: tělo a šťastné oči, u vejce obrázek a vrstvy přebarvení), sparkler = hrot prskavky. Souřadnice v CSS px vůči scéně.
    const snapshot = (stage, creature = {}) => {
        if (!stage || !root.getComputedStyle) return null;
        const S = stage.getBoundingClientRect();
        if (!S.width || !S.height) return null;
        const items = [];
        const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - S.left, y: r.top - S.top, w: r.width, h: r.height }; };
        const alpha = (el) => { let a = 1; for (let n = el; n && n !== stage; n = n.parentElement) a *= Number(root.getComputedStyle(n).opacity); return a; };
        const shown = (el) => { const cs = root.getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden'; };
        const maskOf = (cs) => { const m = cs.maskImage || cs.webkitMaskImage || ''; return /gradient\(/.test(m) ? m : ''; };
        // Prvek jako obrázek, výřez z pozadí, přechod nebo barevná tečka (světýlko, prach)
        const add = (el) => {
            if (!shown(el)) return;
            const cs = root.getComputedStyle(el);
            const opacity = alpha(el);
            if (opacity <= 0.01) return;
            const r = rectOf(el);
            if (r.w < 0.5 || r.h < 0.5) return;
            const base = { rect: r, opacity, blend: BLENDS[cs.mixBlendMode] || 'source-over', mask: maskOf(cs) };
            if (el.tagName === 'IMG') {
                // Ozdoba ve vánku je zrovna pootočená: nakreslí se rovně kolem svého středu
                if (el.classList.contains('hn-deco') && el.offsetWidth) base.rect = { x: r.x + (r.w - el.offsetWidth) / 2, y: r.y + (r.h - el.offsetHeight) / 2, w: el.offsetWidth, h: el.offsetHeight };
                if (el.classList.contains('hn-deco-zrcadlo')) base.mirror = true;
                items.push({ ...base, kind: 'img', src: el.getAttribute('src'), fit: cs.objectFit, pos: cs.objectPosition });
                return;
            }
            if (el.tagName === 'CANVAS') { items.push({ ...base, kind: 'canvas', el }); return; }
            if (el.dataset.bg) {
                // Výřez z pozadí (list, přední okraj mechu): nepootočený box kolem středu, velikost a poloha obrázku z background-*
                const w = el.offsetWidth || r.w;
                const h = el.offsetHeight || r.h;
                const box = { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h };
                const [sw, sh] = cs.backgroundSize.split(/\s+/).map((t, i) => len(t, i ? h : w));
                const [px, py] = cs.backgroundPosition.split(/\s+/).map((t, i) => (/%$/.test(t) ? ((i ? h : w) - (i ? sh : sw)) * parseFloat(t) / 100 : parseFloat(t)));
                items.push({ ...base, rect: box, kind: 'cutout', src: el.dataset.bg, bg: { x: px, y: py, w: sw, h: sh } });
                return;
            }
            if (/gradient\(/.test(cs.backgroundImage)) { items.push({ ...base, kind: 'grad', css: cs.backgroundImage }); return; }
            const color = cs.backgroundColor;
            if (color && !rgba0.test(color.replace(/\s+/g, ' '))) {
                const glow = (cs.boxShadow || '').match(/^((?:rgba?)\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px(?:\s+([\d.]+)px)?/);
                items.push({ ...base, kind: 'dot', color, round: parseFloat(cs.borderTopLeftRadius) > 0, glow: glow ? { color: glow[1], blur: Number(glow[4]), spread: Number(glow[5] || 0) } : null });
            }
        };
        const bg = stage.querySelector(':scope > img');
        if (bg) add(bg);
        stage.querySelectorAll(':scope > .hn-amb[data-nest-scene] *').forEach(add);
        stage.querySelectorAll(':scope > [data-nest-layer] img').forEach(el => { add(el); const last = items[items.length - 1]; if (last && last.src === el.getAttribute('src') && el.dataset.deco) last.layer = 'deco'; });
        const spot = stage.querySelector('[data-nest-creature]');
        const cut = spot && spot.querySelector('.hn-cut');
        if (spot) spot.querySelectorAll('.hn-egg-aura, .hn-egg-halo, .hn-shadow').forEach(add);
        if (cut && shown(cut)) {
            const cs = (sel) => { const el = cut.querySelector(`:scope > ${sel}`); return el ? { css: root.getComputedStyle(el).backgroundImage, blend: BLENDS[root.getComputedStyle(el).mixBlendMode] || 'source-over' } : null; };
            // Vrstvy tvora: zadané (sova: tělo a šťastné oči), jinak z obrazovky (vejce: obrázek a přebarvení)
            const layers = creature.layers && creature.layers.length ? creature.layers
                : [...cut.querySelectorAll(':scope > span:not(.hn-shade):not(.hn-rim):not(.hn-sheen):not(.hn-iris) img, :scope > img, :scope > span:not(.hn-shade):not(.hn-rim) .hn-tint')]
                    .filter(el => !el.closest('[data-nest-cracks]'))
                    .map(el => (el.tagName === 'IMG' ? { src: el.getAttribute('src') } : { mask: el.dataset.tint, color: el.dataset.color, ...(el.dataset.at ? { shade: el.dataset.shade, at: el.dataset.at.split(',').map(Number) } : {}) }));
            items.push({ kind: 'creature', rect: rectOf(cut), opacity: alpha(cut), mask: cut.dataset.cut, layers, light: [cs('.hn-shade'), cs('.hn-rim')].filter(Boolean), sparkler: creature.sparkler || null, shine: creature.shine || '' });
        }
        const front = stage.querySelector(':scope > [data-nest-scene="front"]');
        if (front) front.querySelectorAll('*').forEach(add);
        const decor = stage.querySelector(':scope > [data-nest-decor]');
        if (decor) {
            const svg = decor.querySelector('svg.hn-wires');
            if (svg && shown(svg)) {
                const r = rectOf(svg);
                const vb = (svg.getAttribute('viewBox') || '0 0 900 1600').split(/\s+/).map(Number);
                svg.querySelectorAll('polyline').forEach(line => {
                    const pcs = root.getComputedStyle(line);
                    const points = (line.getAttribute('points') || '').trim().split(/\s+/).map(p => p.split(',').map(Number)).map(([x, y]) => [r.x + x / vb[2] * r.w, r.y + y / vb[3] * r.h]);
                    items.push({ kind: 'line', points, stroke: pcs.stroke, width: parseFloat(pcs.strokeWidth) || 1, opacity: alpha(line) });
                });
            }
            decor.querySelectorAll('.hn-bulb, canvas').forEach(add);
        }
        return { w: S.width, h: S.height, items };
    };
    // Všechny obrázky, které snímek potřebuje
    const snapshotSources = (snap) => {
        const out = new Set();
        for (const it of (snap && snap.items) || []) {
            if (it.src) out.add(it.src);
            if (it.kind === 'creature') {
                if (it.mask) out.add(it.mask);
                for (const l of it.layers) [l.src, l.mask, l.shade].forEach(src => { if (src) out.add(src); });
            }
        }
        return [...out];
    };
    // Kreslení snímku do scény fotky: m(x, y) a k převádí CSS px scény na plátno
    const drawSnapshot = (ctx, L, snap, imgs) => {
        const { k, ox, oy } = L.map;
        const box = (r) => ({ x: ox + r.x * k, y: oy + r.y * k, w: r.w * k, h: r.h * k });
        const withMask = (c, css) => {
            if (!css) return c;
            const g = c.getContext('2d');
            g.globalCompositeOperation = 'destination-in';
            paintBackground(g, css, c.width, c.height);
            return c;
        };
        const put = (c, b, it) => {
            ctx.save();
            ctx.globalAlpha = Math.min(1, it.opacity ?? 1);
            ctx.globalCompositeOperation = it.blend || 'source-over';
            ctx.drawImage(c, b.x, b.y, b.w, b.h);
            ctx.restore();
        };
        for (const it of snap.items) {
            // Sníh a vlny na hladině: plátno tak, jak je právě na obrazovce
            if (it.kind === 'canvas') { if (it.el.width && it.el.height) put(it.el, box(it.rect), it); continue; }
            if (it.kind === 'line') {
                ctx.save();
                ctx.globalAlpha = it.opacity ?? 1;
                ctx.strokeStyle = it.stroke;
                ctx.lineWidth = it.width * k;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                it.points.forEach(([x, y], i) => (i ? ctx.lineTo(ox + x * k, oy + y * k) : ctx.moveTo(ox + x * k, oy + y * k)));
                ctx.stroke();
                ctx.restore();
                continue;
            }
            const b = box(it.rect);
            if (it.kind === 'img') {
                const image = imgs[it.src];
                if (!image) continue;
                if (!it.mask && (it.blend || 'source-over') === 'source-over') {
                    const f = fitBox(image, b, it.fit, it.pos);
                    ctx.save();
                    ctx.globalAlpha = Math.min(1, it.opacity ?? 1);
                    ctx.beginPath();
                    ctx.rect(b.x, b.y, b.w, b.h);
                    ctx.clip();
                    if (it.mirror) { ctx.translate(2 * b.x + b.w, 0); ctx.scale(-1, 1); }
                    ctx.drawImage(image, f.x, f.y, f.w, f.h);
                    ctx.restore();
                    continue;
                }
                const c = blank(b.w, b.h);
                const f = fitBox(image, { x: 0, y: 0, w: c.width, h: c.height }, it.fit, it.pos);
                c.getContext('2d').drawImage(image, f.x, f.y, f.w, f.h);
                put(withMask(c, it.mask), b, it);
            } else if (it.kind === 'cutout') {
                const image = imgs[it.src];
                if (!image) continue;
                const c = blank(b.w, b.h);
                c.getContext('2d').drawImage(image, it.bg.x * k, it.bg.y * k, it.bg.w * k, it.bg.h * k);
                put(withMask(c, it.mask), b, it);
            } else if (it.kind === 'grad') {
                const c = blank(b.w, b.h);
                paintBackground(c.getContext('2d'), it.css, c.width, c.height);
                put(withMask(c, it.mask), b, it);
            } else if (it.kind === 'dot') {
                ctx.save();
                ctx.globalAlpha = Math.min(1, it.opacity ?? 1);
                ctx.globalCompositeOperation = it.blend || 'source-over';
                const shape = (grow) => {
                    ctx.beginPath();
                    if (it.round) ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + grow, b.h / 2 + grow, 0, 0, 2 * Math.PI);
                    else ctx.rect(b.x - grow, b.y - grow, b.w + 2 * grow, b.h + 2 * grow);
                };
                if (it.glow) {
                    ctx.save();
                    ctx.shadowColor = it.glow.color;
                    ctx.shadowBlur = it.glow.blur * k;
                    ctx.fillStyle = it.glow.color;
                    shape(it.glow.spread * k);
                    ctx.fill();
                    ctx.restore();
                }
                ctx.fillStyle = it.color;
                shape(0);
                ctx.fill();
                ctx.restore();
            } else if (it.kind === 'creature') {
                const c = blank(b.w, b.h);
                const g = c.getContext('2d');
                const full = { x: 0, y: 0, w: c.width, h: c.height };
                for (const layer of it.layers) {
                    if (layer.src && imgs[layer.src]) {
                        const f = fitBox(imgs[layer.src], full, 'contain');
                        g.drawImage(imgs[layer.src], f.x, f.y, f.w, f.h);
                    } else if (layer.mask) {
                        // Přebarvení jako .hn-tint (barva, maska v režimu hard-light, celé jen uvnitř masky)
                        Nater.paint(g, layer, c.width, c.height, src => imgs[src], blank);
                    }
                }
                for (const light of it.light) {
                    g.save();
                    g.globalCompositeOperation = light.blend;
                    const lc = blank(c.width, c.height);
                    paintBackground(lc.getContext('2d'), light.css, lc.width, lc.height);
                    g.drawImage(lc, 0, 0);
                    g.restore();
                }
                if (it.mask && imgs[it.mask]) {
                    g.globalCompositeOperation = 'destination-in';
                    g.drawImage(imgs[it.mask], 0, 0, c.width, c.height);
                }
                put(c, b, it);
                // Jemný třpyt (třpytivá barva, vzor, Měsíční sova) na tvorovi
                if (it.shine) shine(ctx, b, it.shine);
                // Prskavka je na obrazovce mimo masku (jiskry létají i za obrys), kreslí se až po ořezu
                if (it.sparkler) sparkler(ctx, b, it.sparkler);
            }
        }
    };

    const draw = (canvas, model, images) => {
        const ctx = canvas.getContext('2d');
        const L = layout(model);
        // Dřevěný rámeček (Hnízdo je les): tmavé dřevo s jemnými letokruhy
        const wood = ctx.createLinearGradient(0, 0, W, H);
        wood.addColorStop(0, COLORS.woodLight);
        wood.addColorStop(0.5, COLORS.wood);
        wood.addColorStop(1, COLORS.woodDark);
        ctx.fillStyle = wood;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255, 230, 190, 0.07)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(W / 2, H * 1.4, 260 + i * 70, 120 + i * 60, 0, Math.PI, 2 * Math.PI); ctx.stroke(); }
        // Scéna v rámu se stínem
        const { scene } = L;
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, scene.x, scene.y, scene.w, scene.h, 40);
        ctx.fill();
        ctx.restore();
        ctx.save();
        roundRect(ctx, scene.x, scene.y, scene.w, scene.h, 40);
        ctx.clip();
        if (L.map && images.scene) drawSnapshot(ctx, L, model.scene, images.scene);
        else drawRebuilt(ctx, L, model, images);
        ctx.restore();
        drawFrame(ctx, L, model, images);
        return L;
    };
    // Scéna složená z modelu (bez snímku obrazovky, např. mimo prohlížeč): pozadí, výzdoba, tvor a přední okraj podle layout()
    const drawRebuilt = (ctx, L, model, images) => {
        if (images.bg) ctx.drawImage(images.bg, L.bg.x, L.bg.y, L.bg.w, L.bg.h);
        // Výzdoba za tvorem (vepsaná do své pozice se zachovaným poměrem stran, jako object-contain na obrazovce)
        for (const d of L.decos) {
            const image = images.decos[d.slot];
            if (!image) continue;
            const k = Math.min(d.w / (image.naturalWidth || d.w), d.h / (image.naturalHeight || d.h));
            const w = (image.naturalWidth || d.w) * k;
            const h = (image.naturalHeight || d.h) * k;
            ctx.drawImage(image, d.x + (d.w - w) / 2, d.y + (d.h - h) / 2, w, h);
        }
        // Tvor (tělo a šťastné oči) nebo vejce; jemný stín pod nohama
        const c = L.creature;
        ctx.fillStyle = 'rgba(20, 12, 4, 0.28)';
        ctx.beginPath();
        ctx.ellipse(c.x + c.w / 2, c.y + c.h * 0.88, c.w * 0.26, c.w * 0.05, 0, 0, 2 * Math.PI);
        ctx.fill();
        if (images.body) {
            // Vejce s nátěrem (model.tints = Nest.eggLayers) se přebarví zvlášť a pak položí na místo
            const body = (model.tints || []).length ? blank(images.body.naturalWidth || c.w, images.body.naturalHeight || c.h) : null;
            if (body) {
                const g = body.getContext('2d');
                g.drawImage(images.body, 0, 0, body.width, body.height);
                for (const layer of model.tints) Nater.paint(g, layer, body.width, body.height, src => images.tints[src], blank);
            }
            ctx.drawImage(body || images.body, c.x, c.y, c.w, c.h);
        }
        if (images.eyes) ctx.drawImage(images.eyes, c.x, c.y, c.w, c.h);
        if (images.body && model.shine) shine(ctx, c, model.shine);
        if (images.body && model.sparkler) sparkler(ctx, c, model.sparkler);
        // Přední okraj mechu (hnízdo: pruh pozadí s měkkým horním okrajem) nebo hnízda v krmítku (vlastní vrstva) přes nohy
        if (L.place === 'krmitko' || L.front.layer) {
            if (images.front) ctx.drawImage(images.front, L.front.x, L.front.y, L.front.w, L.front.h);
        } else if (images.bg && root.document) {
            const strip = root.document.createElement('canvas');
            strip.width = Math.max(1, Math.round(L.front.w));
            strip.height = Math.max(1, Math.round(L.front.h));
            const sctx = strip.getContext('2d');
            const [sx, sy, sw, sh] = L.front.src;
            sctx.drawImage(images.bg, sx, sy, sw, sh, 0, 0, strip.width, strip.height);
            sctx.globalCompositeOperation = 'destination-in';
            const fade = sctx.createLinearGradient(0, 0, 0, strip.height);
            fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
            fade.addColorStop(0.45, 'rgba(0, 0, 0, 1)');
            sctx.fillStyle = fade;
            sctx.fillRect(0, 0, strip.width, strip.height);
            ctx.drawImage(strip, L.front.x, L.front.y, L.front.w, L.front.h);
        }
    };
    const drawFrame = (ctx, L, model, images) => {
        const { scene } = L;
        // Světlá linka rámu kolem scény
        ctx.strokeStyle = 'rgba(255, 240, 210, 0.55)';
        ctx.lineWidth = 4;
        roundRect(ctx, scene.x, scene.y, scene.w, scene.h, 40);
        ctx.stroke();
        // Pergamen s texty
        const cap = L.caption;
        ctx.fillStyle = COLORS.paper;
        roundRect(ctx, cap.x, cap.y, cap.w, cap.h, 32);
        ctx.fill();
        const mascot = 150;
        const textX = cap.x + 36;
        const textW = cap.w - 72 - mascot;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = COLORS.ink;
        const name = fitLines(ctx, String(model.name || ''), 900, 64, textW, 40);
        let y = cap.y + 18 + name.size;
        ctx.font = `900 ${name.size}px ${FONT}`;
        for (const line of name.lines.slice(0, 2)) { ctx.fillText(line, textX, y); y += name.size * 1.05; }
        ctx.fillStyle = COLORS.ink2;
        // Řádky nesmí vjet do podpisu vpravo dole (místo a datum): u spodního okraje jsou užší
        ctx.font = `800 26px ${FONT}`;
        const footerTop = cap.y + cap.h - 26 - 26;
        const footerW = ctx.measureText(String(model.footer || 'Mudrlant · Hnízdo')).width;
        let dot = null;
        for (const text of (model.lines || []).slice(0, 2)) {
            const low = y + 4 + 32 > footerTop;
            const fit = fitLines(ctx, String(text), 700, 32, low ? Math.max(160, textW - footerW - 24) : textW, 22);
            ctx.font = `700 ${fit.size}px ${FONT}`;
            for (const line of fit.lines.slice(0, 2)) {
                y += 4;
                ctx.fillText(line, textX, y);
                // Barva dospělého tvora: kolečko se vzorkem hned za řádkem s barvou
                if (model.color && model.color.name && line.includes(model.color.name)) dot = { x: textX + ctx.measureText(line).width + 22, y: y - fit.size * 0.36, r: Math.min(14, fit.size * 0.42) };
                y += fit.size * 1.12;
            }
        }
        if (model.color && model.color.hex) {
            ctx.fillStyle = model.color.hex;
            ctx.beginPath();
            if (dot) ctx.arc(dot.x, dot.y, dot.r, 0, 2 * Math.PI);
            else ctx.arc(textX + 16, Math.min(y + 14, cap.y + cap.h - 30), 14, 0, 2 * Math.PI);
            ctx.fill();
        }
        // Mudrlant v rohu pergamenu a podpis hry
        if (images.mascot) ctx.drawImage(images.mascot, cap.x + cap.w - mascot - 20, cap.y + cap.h - mascot - 14, mascot, mascot);
        ctx.fillStyle = COLORS.ink2;
        ctx.font = `800 26px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(String(model.footer || 'Mudrlant · Hnízdo'), cap.x + cap.w - mascot - 32, cap.y + cap.h - 26);
        ctx.textAlign = 'left';
        if (images.logo) ctx.drawImage(images.logo, scene.x + 22, scene.y + 22, 92, 92);
    };

    // Plátno s fotkou; model: { place, bg, body, tints (vrstvy barvy vejce), eyes, front, scale, sink, dx, sparkler, decos: [{ slot, src }], name, lines, color, mascot, logo, footer }
    const render = async (model) => {
        const decoList = (model.decos || []).filter(d => d && d.src);
        const [bg, body, eyes, front, mascot, logo, ...decoImages] = await Promise.all([
            loadImage(model.bg), loadImage(model.body), loadImage(model.eyes), loadImage(model.front), loadImage(model.mascot), loadImage(model.logo),
            ...decoList.map(d => loadImage(d.src))
        ]);
        const decos = {};
        decoList.forEach((d, i) => { decos[d.slot] = decoImages[i]; });
        const tints = {};
        await Promise.all([...new Set((model.tints || []).flatMap(l => [l.mask, l.shade]).filter(Boolean))].map(async src => { tints[src] = await loadImage(src); }));
        // Snímek scény z obrazovky: všechny jeho obrázky
        let scene = null;
        if (model.scene && model.scene.items) {
            const srcs = snapshotSources(model.scene);
            const loaded = await Promise.all(srcs.map(loadImage));
            scene = {};
            srcs.forEach((src, i) => { if (loaded[i]) scene[src] = loaded[i]; });
        }
        const canvas = root.document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        draw(canvas, model, { bg, body, eyes, front, mascot, logo, decos, scene, tints });
        // Co se opravdu nakreslilo (kontrola v testech; obrázek, který se nenačetl, na fotce prostě chybí)
        const items = scene ? model.scene.items : [];
        const creature = items.find(it => it.kind === 'creature');
        canvas.dataset.bg = scene ? (items.find(it => it.kind === 'img' && scene[it.src]) || {}).src || '' : bg ? model.bg : '';
        canvas.dataset.body = scene ? (creature && creature.layers.some(l => l.src && scene[l.src]) ? (creature.layers.find(l => l.src) || {}).src : '') : body ? model.body : '';
        canvas.dataset.decos = String(scene ? items.filter(it => it.kind === 'img' && it.layer === 'deco' && scene[it.src]).length : Object.values(decos).filter(Boolean).length);
        canvas.dataset.sparkler = scene ? (creature && creature.sparkler ? '1' : '') : body && model.sparkler ? '1' : '';
        canvas.dataset.scene = scene ? '1' : '';
        // Kam na fotce padla scéna z obrazovky a tvor (x, y, šířka, výška v px fotky; kontrola v testech)
        if (scene) {
            const { k, ox, oy } = layout(model).map;
            canvas.dataset.stage = [ox, oy, model.scene.w * k, model.scene.h * k].map(v => v.toFixed(1)).join(',');
            if (creature) canvas.dataset.creature = [ox + creature.rect.x * k, oy + creature.rect.y * k, creature.rect.w * k, creature.rect.h * k].map(v => v.toFixed(1)).join(',');
        }
        canvas.dataset.bulbs = String(items.filter(it => it.kind === 'dot' && it.glow).length);
        canvas.dataset.shine = (scene ? creature && creature.shine : body && model.shine) || '';
        return canvas;
    };
    const toBlob = (canvas) => new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('PNG se nepodařilo vytvořit'))), 'image/png'));
    const fileName = (name, day) => `mudrlant-hnizdo-${String(name || 'tvor').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tvor'}${day ? `-${day}` : ''}.png`;
    // Připravená fotka: { blob, file, url } (url pro náhled v okně; po zavření okna revoke)
    const prepare = async (model, name) => {
        const canvas = await render(model);
        const blob = await toBlob(canvas);
        let file = null;
        try { file = new root.File([blob], name, { type: 'image/png' }); } catch (error) { file = null; }
        return { blob, file, name, url: root.URL.createObjectURL(blob), width: canvas.width, height: canvas.height, drawn: { ...canvas.dataset } };
    };
    const download = (photo) => {
        const link = root.document.createElement('a');
        link.href = photo.url;
        link.download = photo.name;
        root.document.body.appendChild(link);
        link.click();
        link.remove();
    };
    // Sdílení: soubor přes systémové sdílení (canShare), jinak stažení; vrací 'shared', 'aborted', 'downloaded' nebo 'failed'
    const share = async (photo, { title = '', text = '' } = {}) => {
        const nav = root.navigator;
        const files = photo.file ? [photo.file] : null;
        if (files && nav && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files })) {
            try {
                await nav.share({ files, ...(title ? { title } : {}), ...(text ? { text } : {}) });
                return 'shared';
            } catch (error) {
                if (error && error.name === 'AbortError') return 'aborted';
            }
        }
        try { download(photo); return 'downloaded'; } catch (error) { return 'failed'; }
    };
    return { W, H, BG, DECO_AT, KRM_FRONT, layout, render, prepare, share, download, fileName, snapshot, paintGradient };
});
