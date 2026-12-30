// Kapky a kruhy na hladině v domovech u vody (docs/sovicka/199-hladina.md): po dopadu kapky se rozběhne několik slábnoucích vln.
// Hladina se počítá bod po bodu z obrázku scény: sklon vlny posune obraz pod ní (lom a odraz) a přidá světlo a stín. Kde je hladina klidná,
// plátno je průhledné, takže nikde nevzniká šev. Počítá se jen malý výřez kolem kapky v rozlišení obrázku, mezi kapkami nic neběží.
// Při „omezit pohyb“ a na skryté stránce nekape. Klasický skript: window.MudrlantNestVoda, v Node module.exports.
(function (root) {
    'use strict';
    const LIFE = 4600;      // jak dlouho je kapka vidět (ms)
    const FLAT = 0.3;       // zploštění kruhu (pohled šikmo na hladinu)
    const WAVE = 0.17;      // délka vlny (podíl největšího poloměru)
    const TABLE = 256;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    // Výška hladiny ve vzdálenosti r (0–1 = největší poloměr) v čase t (0–1): čelo vlny zpomaluje, za ním běží tři až čtyři slabší
    // vlny, delší vzadu; s časem a vzdáleností slábnou. Uprostřed se hladina po dopadu krátce zhoupne.
    const front = (t) => 1.02 * (1 - Math.pow(1 - t, 1.7));
    const height = (r, t) => {
        const u = (front(t) - r) / WAVE;
        const rings = u <= -0.5 ? 0 : Math.sin(2 * Math.PI * Math.pow(Math.max(0, u + 0.5), 0.9)) * smooth(-0.5, 0.35, u) * Math.exp(-Math.max(0, u) * 0.5)
            * Math.pow(1 - t, 1.25) / Math.sqrt(1 + r * 5);
        const bob = Math.cos(t * 46) * Math.exp(-t * 15) * Math.exp(-r * r * 260) * 0.8;
        return (rings + bob) * (1 - smooth(0.82, 1, r));
    };
    // Tabulka sklonů dh/dr pro jeden snímek
    const slopes = (t, out = new Float32Array(TABLE + 1)) => {
        const e = 0.5 / TABLE;
        for (let i = 0; i <= TABLE; i++) { const r = i / TABLE; out[i] = (height(r + e, t) - height(Math.max(0, r - e), t)) / (r < e ? e + r : 2 * e) * WAVE; }
        return out;
    };
    // Jeden snímek: src a out = RGBA w × h, střed kapky uprostřed, rx = největší poloměr v bodech
    const paint = (src, out, w, h, rx, t, table) => {
        const S = slopes(t, table), cx = w / 2, cy = h / 2, ry = rx * FLAT, bend = rx * 0.062;
        for (let y = 0, i = 0; y < h; y++) {
            const dy = (y + 0.5 - cy) / ry;
            for (let x = 0; x < w; x++, i += 4) {
                const dx = (x + 0.5 - cx) / rx, r = Math.sqrt(dx * dx + dy * dy);
                if (r >= 1) { out[i + 3] = 0; continue; }
                const f = r * TABLE, k = f | 0, raw = S[k] + (S[k + 1] - S[k]) * (f - k), s = raw / (1 + Math.abs(raw) * 0.55);
                const a = Math.abs(s);
                if (a < 0.012) { out[i + 3] = 0; continue; }
                const nx = r ? dx / r : 0, ny = r ? dy / r : 0;
                // Obraz pod vlnou posunutý po sklonu; svisle víc, protože odraz na šikmé hladině se protahuje dolů
                const sx = clamp(x + s * nx * bend, 0, w - 1.001), sy = clamp(y + s * ny * bend * 1.25, 0, h - 1.001);
                const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, p = (y0 * w + x0) * 4, q = p + w * 4;
                const a0 = (1 - fx) * (1 - fy), a1 = fx * (1 - fy), a2 = (1 - fx) * fy, a3 = fx * fy;
                // Světlo jde shora zezadu a trochu zleva: svah k němu zesvětlí, odvrácený ztmavne, na hřebeni se krátce zaleskne
                const lit = s * (ny * 0.85 + nx * 0.3);
                const gain = 1 + (lit > 0 ? 0.32 : 0.36) * lit, spark = lit > 0.2 ? Math.min(1, (lit - 0.2) * 1.5) : 0;
                for (let c = 0; c < 3; c++) {
                    const v = src[p + c] * a0 + src[p + 4 + c] * a1 + src[q + c] * a2 + src[q + 4 + c] * a3;
                    out[i + c] = v * gain + spark * (30 + v * 0.22);
                }
                out[i + 3] = 255 * smooth(0.012, 0.09, a);
            }
        }
    };

    // Kapání ve scéně: layer = vrstva prostředí přes celé pozadí (.hn-amb), img = obrázek scény, spots = [[x, y, šířka]] ve zlomcích
    // pozadí. Vrací stop(). Kapky padají nepravidelně: většinou po 2,5–9 s,
    // občas hned za sebou druhá jinde. Tři poslední místa se neopakují (kde je jich dost), současně jsou vidět nejvýš tři kapky.
    const start = (layer, img, spots, { random = Math.random, first = 500 } = {}) => {
        const doc = layer.ownerDocument, win = doc.defaultView;
        const drops = [];
        let timer = 0, frame = 0, dead = false, recent = [];
        const stop = () => { dead = true; win.clearTimeout(timer); win.cancelAnimationFrame(frame); drops.splice(0).forEach(d => d.el.remove()); };
        const step = (now) => {
            frame = 0;
            if (dead) return;
            if (!layer.isConnected) { stop(); return; }
            for (let i = drops.length - 1; i >= 0; i--) {
                const d = drops[i];
                if (!d.t0) d.t0 = now;
                const t = (now - d.t0) / LIFE;
                if (t >= 1) { d.el.remove(); drops.splice(i, 1); continue; }
                // Třicet snímků za sekundu stačí a šetří baterii
                if (now - d.drawn < 30) continue;
                d.drawn = now;
                paint(d.src, d.out.data, d.w, d.h, d.rx, t, d.table);
                d.ctx.putImageData(d.out, 0, 0);
            }
            if (drops.length) frame = win.requestAnimationFrame(step);
        };
        const drop = () => {
            if (dead) return;
            if (!layer.isConnected) { stop(); return; }
            timer = win.setTimeout(drop, random() < 0.18 ? 350 + random() * 700 : 2500 + random() * 6500);
            if (doc.hidden || drops.length >= 3 || !img.complete || !img.naturalWidth) return;
            const free = spots.filter(spot => !recent.includes(spot)), spot = free[Math.floor(random() * free.length)];
            recent = [spot, ...recent].slice(0, Math.min(3, spots.length - 1));
            const [px, py, width] = spot;
            const W = img.naturalWidth, H = img.naturalHeight;
            const rx = Math.round(width * W * (0.3 + random() * 0.35)), w = rx * 2 + 2, h = Math.round(rx * 2 * FLAT) + 2;
            // Výřez zůstane celý v obrázku
            const x = clamp(Math.round((px + (random() - 0.5) * width * 0.24) * W - w / 2), 0, W - w), y = clamp(Math.round((py + (random() - 0.5) * 0.008) * H - h / 2), 0, H - h);
            const el = doc.createElement('canvas');
            el.width = w; el.height = h; el.className = 'hn-voda';
            const ctx = el.getContext('2d', { willReadFrequently: true });
            if (!ctx) { stop(); return; }
            let src;
            try { ctx.drawImage(img, x, y, w, h, 0, 0, w, h); src = ctx.getImageData(0, 0, w, h).data; } catch (error) { stop(); return; }
            const out = ctx.createImageData(w, h);
            ctx.clearRect(0, 0, w, h);
            el.style.setProperty('left', `${x / W * 100}%`); el.style.setProperty('top', `${y / H * 100}%`);
            el.style.setProperty('width', `${w / W * 100}%`); el.style.setProperty('height', `${h / H * 100}%`);
            layer.appendChild(el);
            drops.push({ el, ctx, src, out, w, h, rx, t0: 0, drawn: -100, table: new Float32Array(TABLE + 1) });
            if (!frame) frame = win.requestAnimationFrame(step);
        };
        timer = win.setTimeout(drop, first);
        return stop;
    };

    // Scéna na obrazovce Hnízda: místa kapek jsou neviditelné značky .hn-dm-ripple (nest-domovy-ui.js SCENE), obrázek je pozadí scény.
    // Nové vykreslení starou vrstvu odpojí, její kapání skončí a začne nové.
    let stopLast = null;
    const attach = (scope, calm, options) => {
        if (stopLast) { stopLast(); stopLast = null; }
        const stage = scope && scope.querySelector('[data-nest-stage]');
        const marks = stage ? [...stage.querySelectorAll('.hn-amb[data-nest-scene] .hn-dm-ripple[data-at]')] : [];
        const img = stage && [...stage.querySelectorAll('img')].find(el => /\/domov-[a-z0-9]+-(den|soumrak|noc)\.webp/.test(el.getAttribute('src') || ''));
        if (calm || !marks.length || !img) return null;
        const spots = marks.map(el => { const [x, y, w, h] = el.dataset.at.split(',').map(Number); return [x + w / 2, y + h / 2, w]; });
        stopLast = start(marks[0].parentElement, img, spots, options);
        return stopLast;
    };

    const api = { FLAT, LIFE, attach, height, paint, slopes, start };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestVoda = api;
})(typeof window !== 'undefined' ? window : globalThis);
