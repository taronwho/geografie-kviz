// Padající sníh ve scénách, kde na obrázku opravdu leží (o Vánocích Vánoční krmítko, po celý rok Ledová kra, docs/sovicka/200-snih.md).
// Kreslí se na jedno plátno: vzdálené vločky jsou drobné a pomalé, blízké větší, rychlejší a rozostřené. Vítr je společný
// a pomalu se mění, takže sníh chvíli padá rovně a chvíli ho to snáší.
(function (root) {
    'use strict';
    const PLACES = ['krmitko'];
    const COUNT = 95;

    // Vítr v pixelech za sekundu (vločka uprostřed hloubky): klid, vánek a občas poryv
    const wind = (t) => 7 * Math.sin(t * 0.13) + 5 * Math.sin(t * 0.37 + 1.7) + 16 * Math.max(0, Math.sin(t * 0.21 + 4) - 0.55);

    // Hloubka 0 = daleko, 1 = těsně před okem; blízkých je málo
    const flake = (random, w, h) => {
        const z = random() ** 2.4;
        return { z, x: random() * w, y: random() * h, r: 0.7 + z * 3.1, v: 15 + z * 38, a: 0.55 + random() * 0.4 - z * 0.25, p: random() * 6.283, s: 0.5 + random() * 0.9, w: 3 + random() * 7, n: Math.floor(random() * 3) };
    };
    // Posun o dt sekund; kdo vypadne dole nebo stranou, vrátí se na druhé straně
    const move = (f, t, dt, w, h, random) => {
        f.y += f.v * dt;
        f.x += (wind(t) * (0.5 + f.z) + Math.cos(t * f.s + f.p) * f.w) * dt;
        const m = f.r * 3;
        if (f.y > h + m) { f.y = -m; f.x = random() * w; }
        if (f.x > w + m) f.x = -m; else if (f.x < -m) f.x = w + m;
    };

    // Tři měkké, nepravidelné chomáčky (žádné kolečko s obrysem)
    const sprites = (doc, random) => [0, 1, 2].map(() => {
        const el = doc.createElement('canvas'), size = 48;
        el.width = el.height = size;
        const c = el.getContext('2d');
        if (!c) return null;
        for (let i = 0; i < 6; i++) {
            const a = i * 1.047 + random() * 0.7, d = i ? 4 + random() * 5 : 0, r = i ? 8 + random() * 5 : 15;
            const x = size / 2 + Math.cos(a) * d, y = size / 2 + Math.sin(a) * d, g = c.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(0.45, 'rgba(250,252,255,0.32)'); g.addColorStop(1, 'rgba(245,250,255,0)');
            c.fillStyle = g; c.fillRect(0, 0, size, size);
        }
        return el;
    });

    const start = (el, calm, { random = Math.random } = {}) => {
        const doc = el.ownerDocument, win = doc.defaultView, ctx = el.getContext('2d');
        const w = el.clientWidth, h = el.clientHeight;
        if (!ctx || !w || !h) return null;
        const k = Math.min(2, win.devicePixelRatio || 1), art = sprites(doc, random);
        el.width = Math.round(w * k); el.height = Math.round(h * k);
        const flakes = Array.from({ length: COUNT }, () => flake(random, w, h)).sort((a, b) => a.z - b.z);
        const draw = (t) => {
            ctx.setTransform(k, 0, 0, k, 0, 0);
            ctx.clearRect(0, 0, w, h);
            flakes.forEach(f => {
                const r = f.r * 2;
                ctx.globalAlpha = f.a;
                ctx.setTransform(k, 0, 0, k, f.x * k, f.y * k);
                ctx.rotate(f.p + t * f.s * 0.4);
                ctx.drawImage(art[f.n], -r, -r * 0.85, r * 2, r * 1.7);
            });
        };
        draw(0);
        if (calm) return null;
        let frame = 0, last = 0, begin = 0;
        const step = (now) => {
            if (!el.isConnected) return;
            frame = win.requestAnimationFrame(step);
            if (!begin) { begin = last = now; return; }
            // Třicet snímků za sekundu stačí a šetří baterii
            if (now - last < 30) return;
            const t = (now - begin) / 1000, dt = Math.min(0.1, (now - last) / 1000);
            last = now;
            flakes.forEach(f => move(f, t, dt, w, h, random));
            draw(t);
        };
        frame = win.requestAnimationFrame(step);
        return () => win.cancelAnimationFrame(frame);
    };

    let stopLast = null;
    const attach = (scope, calm, options) => {
        if (stopLast) { stopLast(); stopLast = null; }
        const el = scope && scope.querySelector('[data-nest-stage] canvas.hn-snih');
        if (el) stopLast = start(el, calm, options);
        return stopLast;
    };

    const api = { COUNT, PLACES, attach, flake, move, start, wind };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestSnih = api;
})(typeof window !== 'undefined' ? window : globalThis);
