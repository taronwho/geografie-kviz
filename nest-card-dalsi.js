// Další styly sběratelské karty 104–114 (docs/sovicka/24-styly-karet.md, rozšíření 7. 12. 2026): pět Neobvyklých (řemeslné
// materiály: Intarzie, Terakota, Sgrafito, Tepaná měď, Pletený svetr) a šest Vzácných, o stupeň bohatších (Paličkovaná krajka,
// Filigrán, Lakovaná skříňka, Tapiserie, Hedvábný šátek, Malachit). Vše kreslí kód ve společné kostře nest-card-more.js
// (C.MORE_KIT.drawMore: štítek vzácnosti, okno nebo záře tvora, jméno, podtitul, panely s vlastnostmi a talentem), žádné obrázky
// navíc: tvor, jméno, vlastnosti, talent a obor jsou skutečná data tvora na plátně 1080 × 1512. Čísla 86–103 mají vaječné styly,
// proto tyto styly začínají číslem 104. Živou vrstvu v okně karty nemají (ta je až od Extrémně vzácné).
(function (root) {
    'use strict';
    const C = root && root.MudrlantNestCard;
    if (!C || !C.MORE_KIT) return;
    const { W, H, starPath, shadow, noShadow, linear, radial, archPath } = C.helpers;
    const { drawMore, fill, rrect, glow, dot, poly, rim, light, dark, tierOfStyle } = C.MORE_KIT;

    // ---------- Pomůcky ----------
    // Kresba v pruhu okraje (vnější odsazení a, šířka w)
    const inBand = (ctx, a, w, fn) => {
        ctx.save();
        const p = new root.Path2D(); p.rect(a, a, W - 2 * a, H - 2 * a); p.rect(a + w, a + w, W - 2 * (a + w), H - 2 * (a + w));
        ctx.clip(p, 'evenodd');
        fn();
        ctx.restore();
    };
    // Kresba podél všech čtyř okrajů: místní osa x běží podél okraje (délka len), y = 0 je čára v odsazení c, +y míří dovnitř karty
    const edgeRun = (ctx, c, fn) => {
        for (const [x, y, rot, len] of [[0, c, 0, W], [W, H - c, Math.PI, W], [c, H, -Math.PI / 2, H], [W - c, 0, Math.PI / 2, H]]) {
            ctx.save(); ctx.translate(x, y); ctx.rotate(rot); fn(len); ctx.restore();
        }
    };
    // Rovnoměrně rozložené body podél obvodu (bez rohů): [x, y, úhel, od kterého se kreslí oblouček dovnitř]
    const alongEdges = (a, step) => {
        const out = [];
        const nx = Math.max(1, Math.round((W - 2 * a) / step));
        const ny = Math.max(1, Math.round((H - 2 * a) / step));
        for (let k = 0; k < nx; k++) { const x = a + (W - 2 * a) / nx * (k + 0.5); out.push([x, a, 0], [x, H - a, Math.PI]); }
        for (let k = 0; k < ny; k++) { const y = a + (H - 2 * a) / ny * (k + 0.5); out.push([a, y, -Math.PI / 2], [W - a, y, Math.PI / 2]); }
        return out;
    };
    // Kresba dřeva: vlnité tenké linky přes obdélník
    const grain = (ctx, R, x, y, w, h, color, step = 8, amp = 6) => {
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.strokeStyle = color; ctx.lineWidth = 1.4;
        const f = 50 + R() * 50;
        const ph = R() * 6;
        for (let yy = y - amp * 2; yy < y + h + amp * 2; yy += step * (0.6 + R() * 0.8)) {
            const a = amp * (0.5 + R());
            ctx.globalAlpha = 0.3 + R() * 0.7;
            ctx.beginPath();
            for (let xx = x; xx <= x + w + 12; xx += 12) ctx.lineTo(xx, yy + Math.sin(xx / f + ph + yy / 70) * a);
            ctx.stroke();
        }
        ctx.restore();
    };
    // Kulička (filigrán, nýt): koule s odleskem
    const sphere = (ctx, x, y, r, mid, edge) => {
        ctx.fillStyle = radial(ctx, x - r * 0.35, y - r * 0.4, r * 0.05, r * 1.05, [[0, '#ffffff'], [0.4, mid], [1, edge]], x, y);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    // Spirála z vnějšího poloměru r dovnitř (filigrán, sgrafito, terakota)
    const spiralPath = (ctx, x, y, r, rot, turns = 1.5, dir = 1) => {
        const end = turns * Math.PI * 2;
        for (let t = 0; t <= end; t += 0.16) {
            const rr = r * (1 - t / (end + 1.4));
            const a = rot + dir * t;
            if (t === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
            else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
    };
    const GILT = [[0, '#fff1b8'], [0.3, '#e0aa40'], [0.55, '#8a5a12'], [0.75, '#ffe08a'], [1, '#b07a1a']];

    // ---------- Vlastní značky vlastností (T.pip jako funkce) ----------
    const bloom = (petals) => (ctx, x, y, on, c, off) => {
        ctx.save();
        if (on) shadow(ctx, 'rgba(0,0,0,.35)', 4, 0, 1);
        ctx.beginPath();
        for (let k = 0; k < petals; k++) {
            const a = k / petals * Math.PI * 2 - Math.PI / 2;
            const px = x + Math.cos(a) * 9;
            const py = y + Math.sin(a) * 9;
            ctx.moveTo(px + 7.5, py); ctx.arc(px, py, 7.5, 0, Math.PI * 2);
        }
        if (on) { ctx.fillStyle = c; ctx.fill(); noShadow(ctx); dot(ctx, x, y, 4.5, '#fff6d8'); } else { ctx.strokeStyle = off; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.restore();
    };
    const dome = (edge) => (ctx, x, y, on, c, off) => {
        ctx.save();
        if (on) { shadow(ctx, 'rgba(0,0,0,.45)', 6, 1, 2); sphere(ctx, x, y, 14, c, edge); } else { ctx.strokeStyle = off; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 12.5, 0, Math.PI * 2); ctx.stroke(); }
        ctx.restore();
    };

    // ===================== Neobvyklá (104–108): řemeslné materiály =====================
    // 104 Intarzie: javorová dýha, kompasová růžice ze dvou dřev, pilovitý okraj, vějíře v rozích a vykládaná jmenovka z ořechu
    const WALNUT = '#3a2010';
    const paintIntarzie = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#efcf98'], [1, '#d9ad74']]));
        grain(ctx, R, 0, 0, W, H, 'rgba(140,86,34,.26)', 10, 8);
        ctx.save(); ctx.translate(540, 590); ctx.lineJoin = 'round';
        for (let k = 0; k < 16; k++) {
            const a = k / 16 * Math.PI * 2 - Math.PI / 2;
            const long = k % 2 === 0;
            const r = long ? 470 : 405;
            const half = long ? 0.15 : 0.1;
            const tip = [Math.cos(a) * r, Math.sin(a) * r];
            const l = [Math.cos(a - half) * 280, Math.sin(a - half) * 280];
            const rr = [Math.cos(a + half) * 280, Math.sin(a + half) * 280];
            poly(ctx, [[0, 0], l, tip]); ctx.fillStyle = long ? '#5a3216' : '#f6e0b4'; ctx.fill();
            poly(ctx, [[0, 0], tip, rr]); ctx.fillStyle = long ? '#9a5e2a' : '#c48a4a'; ctx.fill();
            poly(ctx, [[0, 0], l, tip, rr]); ctx.strokeStyle = 'rgba(42,22,6,.75)'; ctx.lineWidth = 2.5; ctx.stroke();
        }
        ctx.restore();
        grain(ctx, R, 0, 0, W, H, 'rgba(60,30,10,.08)', 16, 10);
        // Vějíře v rozích uvnitř okraje
        for (const [cx, cy, a0] of [[72, 72, 0], [W - 72, 72, Math.PI / 2], [W - 72, H - 72, Math.PI], [72, H - 72, -Math.PI / 2]]) {
            for (let k = 0; k < 6; k++) {
                ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 150, a0 + k * Math.PI / 12, a0 + (k + 1) * Math.PI / 12); ctx.closePath();
                ctx.fillStyle = k % 2 ? '#f6e0b4' : '#8a5426'; ctx.fill(); ctx.strokeStyle = 'rgba(42,22,6,.6)'; ctx.lineWidth = 2; ctx.stroke();
            }
            ctx.beginPath(); ctx.arc(cx, cy, 150, a0, a0 + Math.PI / 2); ctx.strokeStyle = WALNUT; ctx.lineWidth = 6; ctx.stroke();
        }
        // Pilovitý okraj ze světlé a tmavé dýhy mezi ebenovými linkami
        inBand(ctx, 26, 46, () => {
            fill(ctx, '#4a2a12');
            ctx.fillStyle = '#f0d6a4';
            for (let x = 26; x < W - 26; x += 46) { poly(ctx, [[x, 26], [x + 46, 26], [x + 23, 72]]); ctx.fill(); poly(ctx, [[x, H - 26], [x + 46, H - 26], [x + 23, H - 72]]); ctx.fill(); }
            for (let y = 26; y < H - 26; y += 46) { poly(ctx, [[26, y], [26, y + 46], [72, y + 23]]); ctx.fill(); poly(ctx, [[W - 26, y], [W - 26, y + 46], [W - 72, y + 23]]); ctx.fill(); }
        });
        rim(ctx, 26, [[0, '#2e180a'], [0.5, '#6a3e1c'], [1, '#2a1408']], 'rgba(0,0,0,0)');
        ctx.strokeStyle = WALNUT; ctx.lineWidth = 4; ctx.strokeRect(26, 26, W - 52, H - 52); ctx.strokeRect(72, 72, W - 144, H - 144);
        // Jmenovka z ořechu pod oknem (jméno a podtitul na ní)
        ctx.save(); shadow(ctx, 'rgba(40,20,6,.4)', 12, 0, 4); rrect(ctx, 96, 924, 888, 136, 20, linear(ctx, 0, 924, 0, 1060, [[0, '#62381a'], [1, '#3e2210']])); ctx.restore();
        grain(ctx, R, 110, 928, 860, 128, 'rgba(255,220,170,.12)', 8, 4);
        rrect(ctx, 106, 934, 868, 116, 14, null, '#f0d6a4', 2.5);
    };
    const winIntarzie = (ctx, R) => {
        grain(ctx, R, 200, 250, 680, 680, 'rgba(160,100,40,.16)', 12, 6);
        fill(ctx, radial(ctx, 540, 560, 40, 340, [[0, 'rgba(255,250,235,.7)'], [1, 'rgba(255,250,235,0)']]), 200, 250, 680, 680);
    };
    const overIntarzie = (ctx) => {
        ctx.beginPath(); ctx.arc(540, 590, 342, 0, Math.PI * 2); ctx.strokeStyle = '#f6e0b4'; ctx.lineWidth = 6; ctx.stroke();
        ctx.beginPath(); ctx.arc(540, 590, 349, 0, Math.PI * 2); ctx.strokeStyle = WALNUT; ctx.lineWidth = 3; ctx.stroke();
    };

    // 105 Terakota: pálená hlína, černý lem s meandrem, vavřín, palmety a řada teček nad obloukem
    const INK = '#1c100a';
    // Meandr (řecký klíč) v pásu výšky 8u od y0, zleva doprava
    const fret = (ctx, x0, y0, len, u, color) => {
        ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = u * 0.9; ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
        ctx.beginPath();
        ctx.moveTo(x0, y0); ctx.lineTo(x0 + len, y0);
        ctx.moveTo(x0, y0 + 8 * u); ctx.lineTo(x0 + len, y0 + 8 * u);
        const n = Math.floor((len - u) / (6 * u));
        const start = x0 + (len - n * 6 * u + 2 * u) / 2;
        for (let k = 0; k < n; k++) {
            const x = start + k * 6 * u;
            [[0, 8], [0, 2], [4, 2], [4, 6], [2, 6], [2, 4]].forEach(([dx, dy], q) => (q ? ctx.lineTo(x + dx * u, y0 + dy * u) : ctx.moveTo(x + dx * u, y0 + dy * u)));
        }
        ctx.stroke(); ctx.restore();
    };
    const laurel = (ctx, x, y0, y1, flip) => {
        ctx.save(); ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y1); ctx.quadraticCurveTo(x + 12 * flip, (y0 + y1) / 2, x, y0); ctx.stroke();
        for (let y = y1 - 24; y > y0 + 8; y -= 34) {
            for (const s of [-1, 1]) { ctx.save(); ctx.translate(x + 6 * flip * Math.sin((y - y0) / (y1 - y0) * Math.PI), y); ctx.rotate(-s * 0.6); ctx.beginPath(); ctx.ellipse(s * 15, 0, 15, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        }
        ctx.beginPath(); ctx.ellipse(x, y0 - 6, 6, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    };
    const palmette = (ctx, x, y, s) => {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 4;
        for (let k = -3; k <= 3; k++) { ctx.save(); ctx.rotate(k * 0.36); ctx.beginPath(); ctx.ellipse(0, -46 - (3 - Math.abs(k)) * 5, 9, 30 + (3 - Math.abs(k)) * 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
        for (const d of [-1, 1]) { ctx.beginPath(); spiralPath(ctx, d * 34, 10, 20, d > 0 ? Math.PI : 0, 1.2, d); ctx.stroke(); }
        ctx.restore();
    };
    const paintTerakota = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W * 0.3, H, [[0, '#cf6f42'], [0.6, '#bb5a32'], [1, '#a84c28']]));
        for (let k = 0; k < 1400; k++) dot(ctx, R() * W, R() * H, 0.8 + R() * 1.8, R() < 0.5 ? 'rgba(90,30,10,.18)' : 'rgba(255,200,160,.16)');
        fill(ctx, radial(ctx, 540, 560, 200, 900, [[0, 'rgba(255,220,180,.16)'], [1, 'rgba(80,24,6,.2)']]));
        // Černý lem s meandrem v barvě hlíny
        inBand(ctx, 0, 96, () => fill(ctx, INK));
        edgeRun(ctx, 28, (len) => fret(ctx, 96, 0, len - 192, 5, '#d27c4e'));
        for (const [x, y] of [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]]) { dot(ctx, x, y, 16, '#d27c4e'); dot(ctx, x, y, 7, INK); }
        ctx.strokeStyle = '#d27c4e'; ctx.lineWidth = 3; ctx.strokeRect(86, 86, W - 172, H - 172);
        // Vavřín po stranách oblouku, palmety v horních rozích a tečky nad obloukem
        laurel(ctx, 134, 320, 900, 1); laurel(ctx, W - 134, 320, 900, -1);
        palmette(ctx, 186, 214, 1); palmette(ctx, W - 186, 214, 1);
        for (let k = 0; k <= 26; k++) { const a = Math.PI + k / 26 * Math.PI; dot(ctx, 540 + Math.cos(a) * 394, 600 + Math.sin(a) * 394, 6, INK); }
    };
    const winTerakota = (ctx) => fill(ctx, radial(ctx, 540, 520, 60, 420, [[0, 'rgba(255,214,176,.55)'], [1, 'rgba(255,214,176,0)']]));

    // 106 Sgrafito: dvě vrstvy omítky, psaníčková bosáž, vlys s úponkou a hladký pás pod jméno
    const DARKP = '#2e2b28';
    const LIME = '#efe9dc';
    const curl = (ctx, x, y, r, dir) => { ctx.beginPath(); spiralPath(ctx, x, y, r, dir > 0 ? -Math.PI / 2 : Math.PI / 2, 1.1, dir); ctx.stroke(); };
    const paintSgrafito = (ctx, R) => {
        fill(ctx, DARKP);
        const bw = 120;
        const bh = 64;
        for (let row = 0, y = 0; y < H; row++, y += bh) {
            for (let x = row % 2 ? -bw / 2 : 0; x < W; x += bw) {
                const x0 = x + 5; const y0 = y + 5; const w = bw - 10; const h = bh - 10; const cx = x0 + w / 2; const cy = y0 + h / 2;
                poly(ctx, [[x0, y0], [x0 + w, y0], [cx, cy]]); ctx.fillStyle = LIME; ctx.fill();
                poly(ctx, [[x0, y0 + h], [x0 + w, y0 + h], [cx, cy]]); ctx.fillStyle = '#e1dbcc'; ctx.fill();
                for (const side of [[[x0, y0], [x0, y0 + h], [cx, cy]], [[x0 + w, y0], [x0 + w, y0 + h], [cx, cy]]]) {
                    ctx.save(); poly(ctx, side); ctx.clip(); ctx.fillStyle = '#4a4642'; ctx.fill();
                    ctx.strokeStyle = 'rgba(239,233,220,.5)'; ctx.lineWidth = 2; ctx.beginPath();
                    for (let k = -h; k < w; k += 8) { ctx.moveTo(x0 + k, y0 + h); ctx.lineTo(x0 + k + h, y0); }
                    ctx.stroke(); ctx.restore();
                }
            }
        }
        for (let k = 0; k < 18; k++) { const x = R() * W; const y = R() * H; const r = 80 + R() * 200; fill(ctx, radial(ctx, x, y, 0, r, [[0, 'rgba(150,120,80,.1)'], [1, 'rgba(150,120,80,0)']]), x - r, y - r, r * 2, r * 2); }
        // Vlys s vyškrábanou úponkou pod štítkem a dole pod panely
        const frieze = (y, h) => {
            fill(ctx, DARKP, 30, y, W - 60, h);
            ctx.save(); ctx.strokeStyle = LIME; ctx.fillStyle = LIME; ctx.lineWidth = 4; ctx.lineCap = 'round';
            ctx.beginPath(); for (let x = 46; x <= W - 46; x += 4) ctx.lineTo(x, y + h / 2 + Math.sin((x - 46) / 40) * h * 0.2); ctx.stroke();
            for (let k = 0; ; k++) {
                const x = 46 + 40 * (Math.PI / 2 + Math.PI * k);
                if (x > W - 70) break;
                const up = k % 2 === 0;
                curl(ctx, x + 20, y + h / 2 + (up ? 1 : -1) * h * 0.22, h * 0.22, up ? 1 : -1);
                ctx.beginPath(); ctx.ellipse(x - 18, y + h / 2 + (up ? -1 : 1) * h * 0.12, 9, 4, up ? -0.5 : 0.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
            ctx.fillStyle = LIME; ctx.fillRect(30, y + 4, W - 60, 2); ctx.fillRect(30, y + h - 6, W - 60, 2);
        };
        frieze(150, 80);
        frieze(1436, 50);
        // Hladký pás pod jménem
        fill(ctx, LIME, 30, 938, W - 60, 124);
        ctx.fillStyle = DARKP; ctx.fillRect(30, 938, W - 60, 6); ctx.fillRect(30, 1056, W - 60, 6);
        rim(ctx, 30, [[0, '#24211f'], [1, '#3a3632']], 'rgba(239,233,220,.6)');
    };
    const winSgrafito = (ctx, R) => {
        for (let k = 0; k < 6; k++) { const x = 200 + R() * 680; const y = 280 + R() * 600; const r = 120 + R() * 160; fill(ctx, radial(ctx, x, y, 0, r, [[0, 'rgba(160,130,90,.08)'], [1, 'rgba(160,130,90,0)']]), x - r, y - r, r * 2, r * 2); }
    };

    // 107 Tepaná měď: měděný plech s důlky po kladívku, nýty, měděnka v rozích a nýtované kulaté okénko
    const COPPER = [[0, '#f4b47c'], [0.35, '#c06a36'], [0.7, '#e89a5e'], [1, '#8a3e1a']];
    const rivet = (ctx, x, y, r) => { ctx.save(); shadow(ctx, 'rgba(30,8,0,.5)', 4, 1, 2); sphere(ctx, x, y, r, '#c87a44', '#4a1c06'); ctx.restore(); };
    const paintMed = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#b8642f'], [0.45, '#d98a50'], [1, '#93441e']]));
        for (let row = 0, y = 0; y < H + 40; row++, y += 44) {
            for (let x = row % 2 ? 22 : 0; x < W + 40; x += 44) {
                const cx = x + (R() - 0.5) * 18; const cy = y + (R() - 0.5) * 18; const r = 18 + R() * 12;
                ctx.fillStyle = radial(ctx, cx - r * 0.35, cy - r * 0.4, 1, r * 1.1, [[0, 'rgba(255,226,190,.42)'], [0.55, 'rgba(255,200,150,.06)'], [1, 'rgba(70,24,6,.22)']], cx, cy);
                ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, 'rgba(255,255,255,0)'], [0.36, 'rgba(255,220,180,0)'], [0.45, 'rgba(255,230,200,.2)'], [0.54, 'rgba(255,220,180,0)'], [1, 'rgba(255,255,255,0)']]));
        ctx.restore();
        // Měděnka v rozích a u okrajů
        for (const [px, py, pr] of [[0, 0, 260], [W, 120, 200], [30, H - 220, 300], [W, H, 320], [W - 50, 760, 150], [50, 640, 120]]) {
            for (let k = 0; k < 14; k++) {
                const x = px + (R() - 0.5) * pr * 1.2; const y = py + (R() - 0.5) * pr * 1.2; const r = pr * (0.15 + R() * 0.3);
                fill(ctx, radial(ctx, x, y, 0, r, [[0, 'rgba(86,180,150,.5)'], [0.6, 'rgba(70,160,130,.2)'], [1, 'rgba(70,160,130,0)']]), x - r, y - r, r * 2, r * 2);
            }
            for (let k = 0; k < 60; k++) dot(ctx, px + (R() - 0.5) * pr * 1.4, py + (R() - 0.5) * pr * 1.4, 1 + R() * 2.5, 'rgba(120,210,180,.5)');
        }
        rim(ctx, 34, [[0, '#6a2c10'], [0.5, '#b66a38'], [1, '#5c240c']], 'rgba(255,210,170,.45)');
        for (const [x, y] of alongEdges(17, 72)) rivet(ctx, x, y, 7);
    };
    const winMed = (ctx) => {
        fill(ctx, radial(ctx, 540, 560, 20, 340, [[0, '#ffdcb8'], [0.6, '#e09a62'], [1, '#a95426']]));
        ctx.strokeStyle = 'rgba(255,232,205,.07)'; ctx.lineWidth = 2;
        for (let r = 20; r < 340; r += 6) { ctx.beginPath(); ctx.arc(540, 590, r, 0, Math.PI * 2); ctx.stroke(); }
    };
    const overMed = (ctx) => {
        ctx.save(); shadow(ctx, 'rgba(30,10,2,.5)', 14, 0, 6);
        ctx.strokeStyle = linear(ctx, 200, 250, 880, 930, COPPER); ctx.lineWidth = 30; ctx.beginPath(); ctx.arc(540, 590, 348, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(60,20,4,.7)'; ctx.lineWidth = 2;
        for (const r of [333, 363]) { ctx.beginPath(); ctx.arc(540, 590, r, 0, Math.PI * 2); ctx.stroke(); }
        for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; rivet(ctx, 540 + Math.cos(a) * 348, 590 + Math.sin(a) * 348, 8); }
    };

    // 108 Pletený svetr: námořnicky modrý úplet z očí do V, krémové severské hvězdy po stranách, pruhy nahoře a dole
    const STAR = ['x..x..x', '.x.x.x.', '..xxx..', 'xxx.xxx', '..xxx..', '.x.x.x.', 'x..x..x'];
    const KNIT = { navy: ['#1f3a5f', '#223e64', '#1c3658'], cream: ['#efe6d2', '#e9dfc8'], red: ['#c8303a', '#bd2a34'], light: ['#f3ebd9', '#ebe1cb', '#efe6d2'] };
    const SX = 22;
    const SY = 19;
    const knitColor = (col, row) => {
        if (row === 8 || row === 12 || row === 75 || row === 78) return 'red';
        if (row >= 9 && row <= 11) return (col + row) % 4 === 0 || (col - row + 400) % 4 === 0 ? 'cream' : 'navy';
        if (row === 76 || row === 77) return col % 2 === row % 2 ? 'cream' : 'navy';
        const sc = col <= 6 ? col : col >= 42 && col <= 48 ? col - 42 : -1;
        if (sc >= 0 && row >= 14 && row <= 50) {
            const sr = (row - 14) % 10;
            if (sr < 7 && STAR[sr][sc] === 'x') return 'cream';
            if (sr === 8 && sc === 3) return 'red';
        }
        return 'navy';
    };
    const stitch = (ctx, x, y, c) => {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(x - 5.5, y, 6.4, 11, -0.5, 0, Math.PI * 2); ctx.moveTo(x + 11.9, y); ctx.ellipse(x + 5.5, y, 6.4, 11, 0.5, 0, Math.PI * 2); ctx.fill();
    };
    const knitRows = (ctx, x0, y0, x1, y1, pick) => {
        for (let row = Math.floor(y0 / SY); row * SY <= y1 + SY; row++) {
            const y = row * SY + 10;
            for (let col = Math.floor(x0 / SX); col * SX <= x1 + SX; col++) stitch(ctx, col * SX + 11, y, pick(col, row));
            fill(ctx, linear(ctx, 0, y - 10, 0, y + 10, [[0, 'rgba(255,255,255,.1)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.2)']]), x0, y - 10, x1 - x0, 20);
        }
    };
    const paintSvetr = (ctx, R) => {
        fill(ctx, '#14253d');
        knitRows(ctx, 0, 0, W, H, (col, row) => { const list = KNIT[knitColor(col, row)]; return list[Math.floor(R() * list.length)]; });
    };
    const winSvetr = (ctx, R) => {
        fill(ctx, '#d9cdb4', 150, 240, 780, 690);
        knitRows(ctx, 150, 240, 930, 930, () => KNIT.light[Math.floor(R() * KNIT.light.length)]);
        fill(ctx, radial(ctx, 540, 560, 60, 420, [[0, 'rgba(255,252,244,.35)'], [1, 'rgba(255,252,244,0)']]), 150, 240, 780, 690);
    };

    // ===================== Vzácná (109–114): bohatší materiály =====================
    // 109 Paličkovaná krajka: bílá krajka na modrém sametu, síťka a obloučky v okraji, růžice v rozích, dečka kolem okna, sametová stuha pod jménem
    const THREAD = 'rgba(250,248,255,.92)';
    const rosette = (ctx, x, y, r) => {
        for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ctx.save(); ctx.translate(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.42, r * 0.18, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
        ctx.beginPath(); ctx.arc(x, y, r * 0.2, 0, Math.PI * 2); ctx.stroke();
        dot(ctx, x, y, r * 0.08, THREAD);
    };
    const paintKrajka = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#1c2c62'], [1, '#0c1534']]));
        for (let k = 0; k < 2200; k++) dot(ctx, R() * W, R() * H, 0.6 + R() * 1.2, R() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.08)');
        fill(ctx, radial(ctx, 300, 260, 50, 900, [[0, 'rgba(120,140,220,.18)'], [1, 'rgba(120,140,220,0)']]));
        ctx.save(); shadow(ctx, 'rgba(0,0,12,.6)', 4, 1, 2); ctx.strokeStyle = THREAD; ctx.fillStyle = THREAD; ctx.lineCap = 'round';
        // Síťka v okraji, šňůrky a obloučky s pikotami
        inBand(ctx, 26, 70, () => {
            ctx.lineWidth = 1.6; ctx.globalAlpha = 0.55; ctx.beginPath();
            for (let k = -H; k < W + H; k += 22) { ctx.moveTo(k, 0); ctx.lineTo(k + H, H); ctx.moveTo(k + H, 0); ctx.lineTo(k, H); }
            ctx.stroke();
        });
        ctx.lineWidth = 3; ctx.strokeRect(26, 26, W - 52, H - 52); ctx.strokeRect(96, 96, W - 192, H - 192);
        ctx.lineWidth = 2.4;
        for (const [x, y, a] of alongEdges(96, 36)) {
            ctx.beginPath(); ctx.arc(x, y, 18, a, a + Math.PI); ctx.stroke();
            dot(ctx, x + Math.cos(a + Math.PI / 2) * 23, y + Math.sin(a + Math.PI / 2) * 23, 3, THREAD);
        }
        for (const [x, y] of [[61, 61], [W - 61, 61], [61, H - 61], [W - 61, H - 61]]) { ctx.save(); shadow(ctx, 'rgba(0,0,12,.8)', 6); dot(ctx, x, y, 44, '#13204a'); ctx.restore(); rosette(ctx, x, y, 48); }
        // Dečka kolem kulatého okna: paprsky, smyčky, obloučky s pikotami
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2; ctx.moveTo(540 + Math.cos(a) * 336, 590 + Math.sin(a) * 336); ctx.lineTo(540 + Math.cos(a) * 382, 590 + Math.sin(a) * 382); }
        ctx.stroke();
        for (const r of [336, 383]) { ctx.beginPath(); ctx.arc(540, 590, r, 0, Math.PI * 2); ctx.stroke(); }
        for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; ctx.save(); ctx.translate(540 + Math.cos(a) * 359, 590 + Math.sin(a) * 359); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, 19, 10, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
        for (let k = 0; k < 40; k++) {
            const a = (k + 0.5) / 40 * Math.PI * 2;
            ctx.beginPath(); ctx.arc(540 + Math.cos(a) * 385, 590 + Math.sin(a) * 385, 30, a - Math.PI / 2, a + Math.PI / 2); ctx.stroke();
            dot(ctx, 540 + Math.cos(a) * 421, 590 + Math.sin(a) * 421, 3.4, THREAD);
        }
        ctx.restore();
        // Sametová stuha pod jménem s krajkovým lemem
        ctx.save(); shadow(ctx, 'rgba(0,0,10,.6)', 14, 0, 4); fill(ctx, linear(ctx, 0, 936, 0, 1062, [[0, '#0e1840'], [0.5, '#16245a'], [1, '#0a1232']]), 96, 936, W - 192, 126); ctx.restore();
        ctx.save(); ctx.strokeStyle = THREAD; ctx.fillStyle = THREAD; ctx.lineWidth = 2;
        for (const y of [940, 1058]) { ctx.beginPath(); ctx.moveTo(96, y); ctx.lineTo(W - 96, y); ctx.stroke(); }
        for (let x = 108; x < W - 96; x += 24) { ctx.beginPath(); ctx.arc(x, 940, 8, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(x, 1058, 8, 0, Math.PI); ctx.stroke(); }
        ctx.restore();
    };
    const winKrajka = (ctx) => fill(ctx, radial(ctx, 540, 560, 30, 340, [[0, '#2c3f80'], [1, '#121d44']]));

    // 110 Filigrán: stříbrné drátky a zrnka na petrolejovém sametu, řetěz spirál v okraji, růžice v rozích, oblouk s dvojitým drátem
    const wire = (ctx, path, w = 3.4) => {
        ctx.save(); shadow(ctx, 'rgba(0,10,12,.7)', 5, 1, 2); ctx.strokeStyle = '#c9d3dc'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); path(); ctx.stroke();
        noShadow(ctx); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = w * 0.35;
        ctx.beginPath(); path(); ctx.stroke();
        ctx.restore();
    };
    const granule = (ctx, x, y, r) => { ctx.save(); shadow(ctx, 'rgba(0,10,12,.7)', 4, 1, 2); sphere(ctx, x, y, r, '#c9d3dc', '#4a5862'); ctx.restore(); };
    const scrollPair = (ctx, x, y, s, rot) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
        wire(ctx, () => { spiralPath(ctx, -30, 0, 30, Math.PI / 2, 1.4, 1); ctx.moveTo(-30, 30); ctx.bezierCurveTo(0, 34, 0, -34, 30, -30); spiralPath(ctx, 30, 0, 30, -Math.PI / 2, 1.4, 1); }, 3.4 / s);
        granule(ctx, 0, 0, 5 / s);
        ctx.restore();
    };
    const paintFiligran = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#0e4a50'], [1, '#062528']]));
        for (let k = 0; k < 2200; k++) dot(ctx, R() * W, R() * H, 0.6 + R() * 1.2, R() < 0.5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.08)');
        fill(ctx, radial(ctx, 760, 300, 40, 900, [[0, 'rgba(120,220,220,.14)'], [1, 'rgba(120,220,220,0)']]));
        // Okraj: dva drátky a mezi nimi řetěz spirál se zrnky
        wire(ctx, () => { ctx.rect(32, 32, W - 64, H - 64); ctx.rect(98, 98, W - 196, H - 196); }, 3);
        edgeRun(ctx, 65, (len) => {
            for (let x = 130, k = 0; x < len - 120; x += 64, k++) {
                const s = k % 2 ? 1 : -1;
                wire(ctx, () => spiralPath(ctx, x, s * 6, 15, s > 0 ? Math.PI : 0, 1.3, s), 2.6);
                granule(ctx, x + 32, -s * 12, 4);
            }
        });
        for (const [x, y] of [[65, 65], [W - 65, 65], [65, H - 65], [W - 65, H - 65]]) {
            wire(ctx, () => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ctx.moveTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); ctx.ellipse(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 20, 8, a, 0, Math.PI * 2); } }, 2.6);
            granule(ctx, x, y, 8);
        }
        // Spirály v horních cípech nad obloukem a zrnka po stranách
        for (const m of [1, -1]) {
            ctx.save(); if (m < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
            scrollPair(ctx, 200, 210, 1.5, -0.55);
            scrollPair(ctx, 345, 140, 0.8, 0.1);
            scrollPair(ctx, 135, 380, 0.8, 1.4);
            for (let y = 620; y < 920; y += 34) granule(ctx, 128, y, y % 68 ? 4 : 6);
            ctx.restore();
        }
        // Dvojitý drát kolem oblouku se zrnky
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 890); ctx.clip();
        wire(ctx, () => archPath(ctx, 154, 214, 772, 732, 386, 40), 3.2);
        ctx.restore();
        for (let k = 0; k <= 30; k++) { const a = Math.PI + k / 30 * Math.PI; granule(ctx, 540 + Math.cos(a) * 402, 600 + Math.sin(a) * 402, 4.5); }
    };
    const winFiligran = (ctx) => fill(ctx, radial(ctx, 540, 560, 30, 420, [[0, '#1e6068'], [1, '#082a2e']]));

    // 111 Lakovaná skříňka: černý lak se zlatým práškem, rumělkový rám se zlatými kováními, kvetoucí větve švestky ze zlata
    const blossom = (ctx, x, y, r, gold) => {
        ctx.fillStyle = gold;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; const px = x + Math.cos(a) * r * 0.55; const py = y + Math.sin(a) * r * 0.55; ctx.moveTo(px + r * 0.5, py); ctx.arc(px, py, r * 0.5, 0, Math.PI * 2); }
        ctx.fill();
        dot(ctx, x, y, r * 0.3, '#b8321e');
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2 + 0.6; dot(ctx, x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.07, '#fff2c8'); }
    };
    const paintLak = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#16090a'], [1, '#050203']]));
        fill(ctx, radial(ctx, 260, 360, 40, 900, [[0, 'rgba(90,24,14,.35)'], [1, 'rgba(90,24,14,0)']]));
        // Zlatý prášek, hustší u okrajů
        for (let k = 0; k < 2600; k++) {
            const x = R() * W; const y = R() * H;
            const edge = Math.max(Math.abs(x - 540) / 540, Math.abs(y - 756) / 756);
            if (R() > edge * edge) continue;
            dot(ctx, x, y, 0.6 + R() * 1.6, `rgba(232,192,112,${0.25 + R() * 0.6})`);
        }
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        fill(ctx, linear(ctx, 0, 0, W, H * 0.7, [[0, 'rgba(255,255,255,0)'], [0.42, 'rgba(255,240,220,0)'], [0.5, 'rgba(255,240,220,.07)'], [0.58, 'rgba(255,240,220,0)'], [1, 'rgba(255,255,255,0)']]));
        ctx.restore();
        const gold = linear(ctx, 0, 0, W, H, [[0, '#fff0c0'], [0.35, '#e0b050'], [0.65, '#b8862a'], [1, '#f4d27a']]);
        // Měsíční kruh kolem tvora
        ctx.save(); ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(540, 590, 312, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; dot(ctx, 540 + Math.cos(a) * 296, 590 + Math.sin(a) * 296, 2.2, '#e0b050'); }
        ctx.restore();
        // Větve švestky
        const branch = (pts, w) => { ctx.save(); ctx.strokeStyle = gold; ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); ctx.stroke(); ctx.restore(); };
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.6)', 6, 1, 2);
        branch([30, 480, 170, 300, 470, 170], 11); branch([170, 318, 120, 260, 100, 215], 6); branch([300, 220, 330, 180, 320, 120], 5); branch([420, 186, 480, 150, 560, 150], 4);
        branch([W - 30, 640, W - 160, 760, 760, 870], 10); branch([W - 120, 700, W - 120, 620, W - 70, 560], 5); branch([880, 812, 900, 870, 960, 900], 4);
        for (const [x, y, r] of [[100, 212, 26], [320, 118, 24], [470, 172, 22], [250, 262, 18], [560, 150, 14], [180, 360, 14], [W - 70, 556, 24], [860, 810, 22], [960, 902, 16], [765, 868, 18], [W - 190, 728, 14]]) blossom(ctx, x, y, r, gold);
        for (const [x, y] of [[392, 196], [140, 290], [610, 138], [W - 110, 640], [820, 840], [W - 40, 600]]) dot(ctx, x, y, 6, '#e0b050');
        ctx.restore();
        // Rumělkový rám, zlatá linka a kování v rozích
        rim(ctx, 24, [[0, '#7a140c'], [0.5, '#c8321e'], [1, '#6a100a']], 'rgba(240,196,96,.85)');
        ctx.strokeStyle = gold; ctx.lineWidth = 2.5; ctx.strokeRect(46, 46, W - 92, H - 92);
        ctx.fillStyle = gold;
        for (const [x, y, sx, sy] of [[30, 30, 1, 1], [W - 30, 30, -1, 1], [30, H - 30, 1, -1], [W - 30, H - 30, -1, -1]]) {
            poly(ctx, [[x, y], [x + 90 * sx, y], [x + 90 * sx, y + 10 * sy], [x + 10 * sx, y + 10 * sy], [x + 10 * sx, y + 90 * sy], [x, y + 90 * sy]]); ctx.fill();
            dot(ctx, x + 22 * sx, y + 22 * sy, 6, '#f4d27a');
        }
    };

    // 112 Tapiserie: tkaná rudá půda s tisícem kvítků, modrý ostrůvek s tvorem, dva stromy a modrá bordura se zlatými kosočtverci
    const PETALS = ['#f6f0e0', '#ffd24a', '#8ab0ff', '#ff9aa8', '#ffffff', '#f6a040'];
    const sprig = (ctx, x, y, s, petal) => {
        ctx.strokeStyle = '#2f6a2a'; ctx.lineWidth = 2.2 * s; ctx.beginPath(); ctx.moveTo(x, y + 15 * s); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = '#3f8a34'; ctx.beginPath(); ctx.ellipse(x - 6 * s, y + 10 * s, 6 * s, 2.6 * s, -0.6, 0, Math.PI * 2); ctx.moveTo(x + 12 * s, y + 7 * s); ctx.ellipse(x + 6 * s, y + 7 * s, 6 * s, 2.6 * s, 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = petal; ctx.beginPath();
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const px = x + Math.cos(a) * 4 * s; const py = y + Math.sin(a) * 4 * s; ctx.moveTo(px + 3.2 * s, py); ctx.arc(px, py, 3.2 * s, 0, Math.PI * 2); }
        ctx.fill();
        dot(ctx, x, y, 1.8 * s, '#c8302a');
    };
    const tree = (ctx, R, x, y) => {
        fill(ctx, '#4a2a14', x - 9, y, 18, 330);
        for (const [dx, dy, r] of [[0, -40, 62], [-50, 0, 48], [50, 0, 48], [-30, 40, 44], [30, 40, 44], [0, 20, 50]]) dot(ctx, x + dx, y + dy, r, ['#1f4a24', '#2a5e2c', '#24532a'][Math.floor(R() * 3)]);
        for (let k = 0; k < 9; k++) dot(ctx, x + (R() - 0.5) * 120, y - 40 + R() * 110, 7, '#e8742a');
    };
    const paintTapiserie = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#a02426'], [1, '#7c151a']]));
        for (let y = 0; y < H; y += 4) fill(ctx, 'rgba(40,0,4,.09)', 0, y, W, 1.6);
        for (let x = 0; x < W; x += 6) fill(ctx, 'rgba(255,220,200,.035)', x, 0, 1.4, H);
        for (let y = 20; y < H; y += 52) for (let x = 20; x < W; x += 52) sprig(ctx, x + (R() - 0.5) * 30, y + (R() - 0.5) * 30, 0.9 + R() * 0.4, PETALS[Math.floor(R() * PETALS.length)]);
        tree(ctx, R, 132, 400); tree(ctx, R, W - 132, 400);
        // Modrý ostrůvek pod tvorem (končí nad jménem)
        ctx.save(); shadow(ctx, 'rgba(20,0,0,.5)', 20, 0, 8);
        ctx.beginPath(); ctx.ellipse(540, 606, 400, 318, 0, 0, Math.PI * 2); ctx.fillStyle = radial(ctx, 540, 580, 60, 400, [[0, '#2e4088'], [1, '#18245a']]); ctx.fill();
        ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.ellipse(540, 606, 400, 318, 0, 0, Math.PI * 2); ctx.clip();
        for (let y = 0; y < H; y += 4) fill(ctx, 'rgba(0,0,20,.1)', 0, y, W, 1.6);
        for (let k = 0; k < 64; k++) { const a = R() * Math.PI * 2; const r = Math.sqrt(R()); sprig(ctx, 540 + Math.cos(a) * r * 380, 606 + Math.sin(a) * r * 300, 0.8 + R() * 0.3, PETALS[Math.floor(R() * PETALS.length)]); }
        ctx.restore();
        ctx.beginPath(); ctx.ellipse(540, 606, 400, 318, 0, 0, Math.PI * 2); ctx.strokeStyle = '#0e1638'; ctx.lineWidth = 6; ctx.stroke();
        // Tkaný prapor pod jménem a podtitulem: konce se zástřihem za ním, zlaté lemy
        ctx.save(); shadow(ctx, 'rgba(20,0,0,.55)', 14, 0, 6);
        for (const m of [1, -1]) {
            ctx.save(); if (m < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
            poly(ctx, [[74, 958], [168, 958], [168, 1078], [74, 1078], [106, 1018]]); ctx.fillStyle = '#121a40'; ctx.fill();
            poly(ctx, [[128, 1062], [168, 1078], [168, 1062]]); ctx.fillStyle = '#0a1030'; ctx.fill();
            ctx.restore();
        }
        fill(ctx, linear(ctx, 0, 934, 0, 1062, [[0, '#24326e'], [0.5, '#1c285c'], [1, '#16204a']]), 128, 934, W - 256, 128);
        ctx.restore();
        for (let y = 938; y < 1060; y += 4) fill(ctx, 'rgba(0,0,20,.14)', 130, y, W - 260, 1.6);
        ctx.strokeStyle = 'rgba(242,207,128,.9)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(128, 942); ctx.lineTo(W - 128, 942); ctx.moveTo(128, 1054); ctx.lineTo(W - 128, 1054); ctx.stroke();
        // Bordura
        rim(ctx, 56, [[0, '#16204a'], [0.5, '#1f2c62'], [1, '#16204a']], 'rgba(242,207,128,.85)');
        ctx.strokeStyle = 'rgba(242,207,128,.85)'; ctx.lineWidth = 2; ctx.strokeRect(8, 8, W - 16, H - 16);
        edgeRun(ctx, 28, (len) => {
            for (let x = 50, k = 0; x < len - 40; x += 44, k++) {
                if (k % 2) { dot(ctx, x, 0, 6, '#c8302a'); continue; }
                poly(ctx, [[x, -13], [x + 9, 0], [x, 13], [x - 9, 0]]); ctx.fillStyle = '#f2cf80'; ctx.fill();
            }
        });
    };

    // 113 Hedvábný šátek: slonovinové hedvábí s leskem v záhybech, kašmírový vzor, tyrkysová bordura a klidný medailon uprostřed
    const paisleyPath = (ctx, k) => {
        ctx.beginPath(); ctx.moveTo(0, 50 * k);
        ctx.bezierCurveTo(-48 * k, 50 * k, -52 * k, -10 * k, -18 * k, -38 * k);
        ctx.bezierCurveTo(4 * k, -56 * k, 34 * k, -60 * k, 40 * k, -44 * k);
        ctx.bezierCurveTo(46 * k, -30 * k, 30 * k, -26 * k, 26 * k, -36 * k);
        ctx.bezierCurveTo(30 * k, -10 * k, 52 * k, 20 * k, 0, 50 * k);
        ctx.closePath();
    };
    const paisley = (ctx, x, y, s, rot, cols, mirror = 1) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * mirror, s);
        for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; dot(ctx, Math.cos(a) * 50 + 2, Math.sin(a) * 58 + 2, 2.6, cols[3]); }
        paisleyPath(ctx, 1); ctx.fillStyle = cols[0]; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = cols[3]; ctx.stroke();
        ctx.translate(-2, 6); paisleyPath(ctx, 0.72); ctx.fillStyle = cols[1]; ctx.fill();
        ctx.translate(-1, 5); paisleyPath(ctx, 0.45); ctx.fillStyle = cols[2]; ctx.fill();
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(-4 + k * 4, 2 - k * 10, 3.5, 7, 0.3, 0, Math.PI * 2); ctx.fillStyle = cols[0]; ctx.fill(); }
        ctx.restore();
    };
    const SILK = [['#1f6f78', '#f6e6c8', '#b02a6a', '#173f52'], ['#b02a6a', '#f8dca0', '#2a3a8a', '#5a0f36'], ['#d89a18', '#fff2d6', '#1f6f78', '#7a4a08'], ['#2a3a8a', '#e8eefc', '#d89a18', '#141e52']];
    const paintHedvabi = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#fbf5ea'], [1, '#efe3cf']]));
        // Kašmírový vzor kolem medailonu
        for (const [x, y, s, rot, m, c] of [[180, 230, 1.45, 0.5, 1, 0], [W - 180, 230, 1.45, -0.5, -1, 1], [118, 620, 1.05, 0.15, 1, 2], [W - 118, 620, 1.05, -0.15, -1, 3], [190, 880, 0.95, -0.6, 1, 1], [W - 190, 880, 0.95, 0.6, -1, 0], [370, 168, 0.62, 1.2, 1, 3], [W - 370, 168, 0.62, -1.2, -1, 2]]) paisley(ctx, x, y, s, rot, SILK[c], m);
        for (let k = 0; k < 90; k++) { const x = R() * W; const y = 80 + R() * 880; if (Math.hypot(x - 540, y - 590) < 420) continue; dot(ctx, x, y, 2 + R() * 2.5, SILK[k % 4][R() < 0.5 ? 0 : 2]); }
        // Klidný medailon, tyrkysový prstenec a tečky
        fill(ctx, radial(ctx, 540, 590, 0, 420, [[0, 'rgba(251,245,234,1)'], [0.8, 'rgba(251,245,234,.92)'], [1, 'rgba(251,245,234,0)']]));
        ctx.strokeStyle = '#1f6f78'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(540, 590, 372, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 120; k++) { const a = k / 120 * Math.PI * 2; dot(ctx, 540 + Math.cos(a) * 388, 590 + Math.sin(a) * 388, 2.6, k % 2 ? '#b02a6a' : '#d89a18'); }
        // Lesk a stíny záhybů hedvábí
        ctx.save(); ctx.translate(540, 756); ctx.rotate(-0.62);
        for (const [x, w, c] of [[-640, 220, 'rgba(255,255,255,.5)'], [-380, 160, 'rgba(140,100,60,.08)'], [-120, 260, 'rgba(255,255,255,.4)'], [200, 180, 'rgba(140,100,60,.08)'], [470, 240, 'rgba(255,255,255,.45)']]) {
            fill(ctx, linear(ctx, x, 0, x + w, 0, [[0, 'rgba(255,255,255,0)'], [0.5, c], [1, 'rgba(255,255,255,0)']]), x, -1100, w, 2200);
        }
        ctx.restore();
        // Bordura s kvítky
        rim(ctx, 70, [[0, '#1f6f78'], [0.5, '#195a6c'], [1, '#174f66']], 'rgba(176,42,106,.8)');
        ctx.strokeStyle = '#d89a18'; ctx.lineWidth = 2.5; ctx.strokeRect(16, 16, W - 32, H - 32);
        const flower = bloom(6);
        edgeRun(ctx, 43, (len) => { for (let x = 80; x < len - 60; x += 56) flower(ctx, x, 0, true, '#e8b040', ''); });
    };

    // 114 Malachit: zelené pruhované uzliny, lesk leštěného kamene, rám ze zlaceného bronzu s mušlemi v rozích
    const MAL_DARK = ['#04331f', '#062a1a', '#0b5236'];
    const MAL_LIGHT = ['#1e9a62', '#3cc489', '#17845a', '#2bb077'];
    const nodule = (ctx, R, cx, cy, rmax) => {
        const ph = R() * 6;
        const ph2 = R() * 6;
        const wob = 0.04 + R() * 0.05;
        let k = 0;
        for (let r = rmax; r > 8; r -= 8 + R() * 12, k++) {
            ctx.beginPath();
            for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.07) {
                const rr = r * (1 + wob * Math.sin(3 * a + ph + r / 60) + wob * 0.6 * Math.sin(7 * a + ph2 - r / 40));
                const x = cx + Math.cos(a) * rr;
                const y = cy + Math.sin(a) * rr * 0.92;
                if (a) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            }
            ctx.closePath();
            const list = k % 2 ? MAL_LIGHT : MAL_DARK;
            ctx.fillStyle = list[Math.floor(R() * list.length)]; ctx.fill();
        }
    };
    const shell = (ctx, x, y, r, a0, gold) => {
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.5)', 8, 2, 3); ctx.fillStyle = gold;
        for (let k = 0; k < 5; k++) { const a = a0 + (k + 0.5) / 5 * Math.PI / 2; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.18, a, 0, Math.PI * 2); ctx.fill(); }
        ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    };
    const paintMalachit = (ctx, R) => {
        fill(ctx, '#0b5236');
        for (const [x, y, r] of [[160, 180, 420], [960, 260, 460], [540, 760, 560], [120, 1120, 480], [980, 1200, 520], [560, 1520, 420]]) nodule(ctx, R, x, y, r);
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, 'rgba(255,255,255,0)'], [0.3, 'rgba(220,255,235,0)'], [0.38, 'rgba(220,255,235,.12)'], [0.46, 'rgba(220,255,235,0)'], [1, 'rgba(255,255,255,0)']]));
        ctx.restore();
        // Tmavý leštěný pruh pod oknem: zlaté jméno na klidném kameni
        fill(ctx, linear(ctx, 0, 938, 0, 1064, [[0, '#03261a'], [0.5, '#021c12'], [1, '#03261a']]), 30, 938, W - 60, 126);
        ctx.strokeStyle = 'rgba(232,192,96,.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(30, 940); ctx.lineTo(W - 30, 940); ctx.moveTo(30, 1062); ctx.lineTo(W - 30, 1062); ctx.stroke();
    };
    const winMalachit = (ctx, R) => {
        fill(ctx, radial(ctx, 540, 560, 30, 460, [[0, '#14583a'], [1, '#031a10']]));
        ctx.save(); ctx.globalAlpha = 0.16; nodule(ctx, R, 540, 640, 520); ctx.restore();
        fill(ctx, radial(ctx, 540, 580, 60, 420, [[0, 'rgba(3,26,16,.55)'], [1, 'rgba(3,26,16,0)']]));
    };
    const overMalachit = (ctx) => {
        rim(ctx, 30, GILT, 'rgba(255,240,190,.7)');
        const gilt = linear(ctx, 0, 0, W, H, GILT);
        for (const [x, y, a0] of [[30, 30, 0], [W - 30, 30, Math.PI / 2], [W - 30, H - 30, Math.PI], [30, H - 30, -Math.PI / 2]]) shell(ctx, x, y, 96, a0, gilt);
        const gold = linear(ctx, 150, 240, 930, 930, GILT);
        for (const [x, y] of [[150, 240], [930, 240], [150, 930], [930, 930]]) {
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.5)', 6, 1, 2); ctx.fillStyle = gold;
            ctx.beginPath(); for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; const px = x + Math.cos(a) * 12; const py = y + Math.sin(a) * 12; ctx.moveTo(px + 11, py); ctx.arc(px, py, 11, 0, Math.PI * 2); } ctx.fill();
            ctx.restore();
            dot(ctx, x, y, 6, '#0b5236');
        }
    };

    // ---------- Registr ----------
    const DEFS = {
        intarzie: { name: 'Intarzie', fonts: ['playfair', 'oswald', 'baloo'], T: light(paintIntarzie, { seed: 104, window: 'circle', win: '#f7e4c0', winLine: WALNUT, winPaint: winIntarzie, over: overIntarzie, fonts: { name: 'playfair', head: 'oswald', body: 'baloo', italic: 'baloo' }, upper: true, nameSize: 82, nameWeight: 900, nameSpacing: 3, name: [[0, '#fff3d6'], [1, '#f2d39a']], nameUnder: '#1e0e04', nameShadow: 'rgba(20,8,0,.6)', sub: '#f6e0b4', subShadow: 'rgba(0,0,0,.7)', panel: 'rgba(253,244,226,.985)', stroke: 'rgba(74,42,18,.5)', head: '#7a4518', ink: '#2a1a0e', ink2: '#5e4430', pip: 'diamond', pipOn: { m: '#5a3216', o: '#b0602a', h: '#d9a441', p: '#6a7a2a' }, pipOff: 'rgba(74,42,18,.32)' }) },
        terakota: { name: 'Terakota', fonts: ['cinzel', 'fraunces', 'frauncesItalic'], T: light(paintTerakota, { seed: 105, window: 'arch', win: '#e9a87a', winLine: INK, winPaint: winTerakota, fonts: { name: 'cinzel', head: 'cinzel', body: 'fraunces', italic: 'frauncesItalic' }, upper: true, nameWeight: 900, nameSpacing: 4, nameSize: 84, name: [[0, '#2a160c'], [1, '#120804']], nameUnder: 'rgba(255,214,176,.55)', nameShadow: 'rgba(255,200,150,.5)', sub: '#1c100a', subShadow: 'rgba(255,214,176,.7)', panel: 'rgba(250,232,210,.95)', stroke: 'rgba(28,16,10,.55)', head: '#8a3418', ink: '#22130b', ink2: '#6a3a22', pip: 'dot', pipOn: { m: '#1c100a', o: '#a83a1a', h: '#d9822b', p: '#5a6a2a' }, pipOff: 'rgba(28,16,10,.3)' }) },
        sgrafito: { name: 'Sgrafito', fonts: ['oldStdBold', 'oswald', 'fraunces', 'frauncesItalic'], T: light(paintSgrafito, { seed: 106, window: 'rect', win: '#f2ede2', winLine: DARKP, winPaint: winSgrafito, fonts: { name: 'oldStdBold', head: 'oswald', body: 'fraunces', italic: 'frauncesItalic' }, upper: true, nameSize: 92, nameWeight: 700, nameSpacing: 3, name: [[0, '#3a3633'], [1, '#1e1c1a']], nameUnder: 'rgba(255,255,255,.6)', nameShadow: 'rgba(255,255,255,.5)', sub: DARKP, subShadow: 'rgba(255,255,255,.8)', panel: 'rgba(246,242,234,.96)', stroke: 'rgba(46,43,40,.6)', head: '#9a3a24', ink: '#24221f', ink2: '#55504a', pip: 'square', pipOn: { m: DARKP, o: '#9a3a24', h: '#b8902e', p: '#4a6a5a' }, pipOff: 'rgba(46,43,40,.3)', radius: 4 }) },
        med: { name: 'Tepaná měď', fonts: ['alfa', 'oswald', 'rubik'], T: dark(paintMed, { seed: 107, window: 'circle', win: '#e9a46c', winLine: '#5a2a12', winPaint: winMed, over: overMed, shade: 'rgba(30,10,2,.6)', fonts: { name: 'alfa', head: 'oswald', body: 'rubik', italic: 'rubik' }, nameWeight: 400, nameSpacing: 3, nameSize: 96, name: [[0, '#fff6ea'], [0.5, '#ffd6b0'], [1, '#f0a870']], nameUnder: '#2a0e02', nameShadow: 'rgba(20,6,0,.85)', sub: '#ffe8d4', panel: 'rgba(36,16,6,.86)', stroke: 'rgba(240,170,110,.8)', head: '#ffc08a', ink: '#fff2e4', ink2: '#e8c8a8', pip: dome('#4a1c06'), pipOn: { m: '#ffb07a', o: '#e8743a', h: '#ffd08a', p: '#6ad0b0' }, pipOff: 'rgba(255,220,190,.22)' }) },
        svetr: { name: 'Pletený svetr', fonts: ['fredoka', 'oswald', 'baloo'], T: light(paintSvetr, { seed: 108, window: 'rect', win: '#efe6d2', winLine: '#c8303a', winPaint: winSvetr, fonts: { name: 'fredoka', head: 'oswald', body: 'baloo', italic: 'baloo' }, nameSize: 110, nameWeight: 700, name: [[0, '#ffffff'], [1, '#f1e8d6']], nameUnder: '#0a1628', nameShadow: 'rgba(0,0,0,.55)', sub: '#f1e8d6', subShadow: 'rgba(0,0,0,.7)', panel: 'rgba(250,246,236,.96)', stroke: 'rgba(31,58,95,.5)', head: '#c8303a', ink: '#1c2636', ink2: '#4a5468', pip: 'star', pipOn: { m: '#1f3a5f', o: '#c8303a', h: '#d99a1a', p: '#2f7a4a' }, pipOff: 'rgba(31,58,95,.28)', radius: 14 }) },

        krajka: { name: 'Paličkovaná krajka', fonts: ['cormorantItalic', 'cinzel', 'cormorant'], T: dark(paintKrajka, { seed: 109, window: 'circle', win: '#16244e', winLine: THREAD, winPaint: winKrajka, shade: 'rgba(6,10,30,.7)', fonts: { name: 'cormorantItalic', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic' }, upper: false, nameSize: 116, nameSpacing: 1, name: [[0, '#ffffff'], [1, '#dfe3f6']], nameUnder: '#04081c', nameShadow: 'rgba(170,190,255,.5)', sub: '#e4e8fa', panel: 'rgba(8,14,40,.86)', stroke: 'rgba(244,242,255,.7)', head: '#e3e8ff', ink: '#f6f4ff', ink2: '#c8d0ec', pip: bloom(6), pipOn: { m: '#bcd2ff', o: '#ffc8dc', h: '#fff0b8', p: '#c4f2dc' }, pipOff: 'rgba(255,255,255,.2)' }) },
        filigran: { name: 'Filigrán', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintFiligran, { seed: 110, nameSize: 86, window: 'arch', win: '#0c3a40', winLine: '#e4ecf2', winPaint: winFiligran, shade: 'rgba(2,16,18,.65)', name: [[0, '#ffffff'], [0.55, '#d6dfe6'], [1, '#9fb0bf']], nameUnder: '#021214', nameShadow: 'rgba(160,220,230,.45)', sub: '#e6f0f4', panel: 'rgba(3,26,30,.86)', stroke: 'rgba(220,232,240,.75)', head: '#d8e6ee', ink: '#f2f8fa', ink2: '#bcd0d6', pip: dome('#3a4a52'), pipOn: { m: '#cfe4ff', o: '#ffd0dc', h: '#ffeab0', p: '#c8f5e6' }, pipOff: 'rgba(220,232,240,.22)' }) },
        lak: { name: 'Lakovaná skříňka', fonts: ['playfair', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintLak, { seed: 111, fonts: { name: 'playfair', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic' }, nameWeight: 900, nameSpacing: 4, nameSize: 96, halo: 'rgba(255,214,140,.22)', glow: 'rgba(255,214,140,.55)', name: [[0, '#fff3cc'], [0.5, '#f0c464'], [1, '#c88a2c']], nameUnder: '#140604', nameShadow: 'rgba(0,0,0,.9)', sub: '#f6e6c8', panel: 'rgba(16,6,6,.88)', stroke: 'rgba(232,184,80,.75)', head: '#f0c464', ink: '#fff6ea', ink2: '#dcc8ae', pip: bloom(5), pipOn: { m: '#f0c464', o: '#e0503a', h: '#ffe9a8', p: '#e8a040' }, pipOff: 'rgba(240,196,100,.22)' }) },
        tapiserie: { name: 'Tapiserie', fonts: ['pirata', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintTapiserie, { seed: 112, shade: 'rgba(30,4,6,.62)', fonts: { name: 'pirata', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic' }, upper: false, nameSize: 104, nameSpacing: 1, nameWeight: 400, halo: 'rgba(255,240,200,.16)', glow: 'rgba(255,230,180,.5)', name: [[0, '#fff6dc'], [1, '#f2cf80']], nameUnder: '#2a0406', nameShadow: 'rgba(0,0,0,.9)', sub: '#fbeedd', panel: 'rgba(18,24,58,.88)', stroke: 'rgba(242,207,128,.75)', head: '#f2cf80', ink: '#fff8ec', ink2: '#d6cdb8', pip: bloom(5), pipOn: { m: '#a8c4ff', o: '#ff9aa8', h: '#ffe07a', p: '#a8e8a0' }, pipOff: 'rgba(255,240,220,.2)' }) },
        hedvabi: { name: 'Hedvábný šátek', fonts: ['playfairItalic', 'cinzel', 'fraunces', 'frauncesItalic'], T: light(paintHedvabi, { seed: 113, window: '', halo: 'rgba(255,255,255,.7)', glow: 'rgba(120,60,40,.25)', fonts: { name: 'playfairItalic', head: 'cinzel', body: 'fraunces', italic: 'frauncesItalic' }, nameSize: 118, nameWeight: 800, name: [[0, '#8a1f56'], [1, '#4a0f36']], nameUnder: 'rgba(255,255,255,.9)', nameShadow: 'rgba(255,250,240,.95)', sub: '#3a2440', subShadow: 'rgba(255,255,255,.95)', panel: 'rgba(255,252,246,.95)', stroke: 'rgba(31,111,120,.5)', head: '#1f6f78', ink: '#2a2030', ink2: '#5a4a5a', pip: 'drop', pipOn: { m: '#2a3a8a', o: '#b02a6a', h: '#d08a10', p: '#1f8a8a' }, pipOff: 'rgba(60,40,60,.28)' }) },
        malachit: { name: 'Malachit', fonts: ['abril', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintMalachit, { seed: 114, window: 'rect', win: '#062a1c', winLine: '#e8c060', winPaint: winMalachit, over: overMalachit, shade: 'rgba(1,18,10,.7)', fonts: { name: 'abril', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic' }, nameWeight: 400, nameSpacing: 3, nameSize: 86, name: [[0, '#fff6d0'], [0.45, '#f0c860'], [1, '#c08a2a']], nameUnder: '#021a10', nameShadow: 'rgba(0,0,0,.85)', sub: '#e6f6ec', panel: 'rgba(3,26,17,.88)', stroke: 'rgba(232,192,96,.8)', head: '#f0d080', ink: '#f0fff6', ink2: '#bfe0cc', pip: 'diamond', pipOn: { m: '#8affc8', o: '#2fd08a', h: '#ffe08a', p: '#c8ffe4' }, pipOff: 'rgba(255,255,255,.16)' }) }
    };
    // Štítek vzácnosti v barvě vzácnosti (zelená Neobvyklá, modrá Vzácná), přechod se vytvoří až při kreslení
    const TAGS = { neobvykla: [[[0, '#d9f7de'], [1, '#4cc26a']], '#0b2a12'], vzacna: [[[0, '#dcecff'], [1, '#4f9bff']], '#061a3a'] };
    const STYLES = {};
    for (const [id, def] of Object.entries(DEFS)) {
        STYLES[id] = {
            name: def.name, fonts: def.fonts,
            draw: (ctx, d, A, live = false) => {
                const [stops, ink] = TAGS[tierOfStyle(id)] || TAGS.neobvykla;
                drawMore({ ...def.T, tag: [linear(ctx, 380, 0, 700, 0, stops), ink] }, id)(ctx, d, A, live);
            }
        };
    }
    C.addStyles(STYLES);
    // Pro náhledy a testy: id stylů tohoto souboru
    C.DALSI_STYLES = Object.keys(STYLES);
})(typeof self !== 'undefined' ? self : this);
