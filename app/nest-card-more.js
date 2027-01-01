// Další styly sběratelské karty 51–75 (docs/SOVICKA.md oddíl 24, rozšíření 6. 12. 2026): Obyčejná, Epická, Legendární, Extrémně
// a Neuvěřitelně vzácná po pěti nových stylech (Základní 46–50 jsou scény šablony v nest-card-styles.js). Vše kreslí kód (přechody,
// tvary, vzory ze semínka), žádné obrázky navíc: tvor, jméno, vlastnosti, talent a obor jsou skutečná data tvora na plátně 1080 × 1512
// jako u ostatních stylů. Každý styl = malíř pozadí (paint) a barvy, písma a značky vlastností ve společné kostře (drawMore).
// Pohyb v okně karty (live) u Extrémně a Neuvěřitelně vzácných nekreslí plátno, ale vrstva nad ním (nest-cards-ui.js LIVE glint,
// src/input.css .hn-live-glint): jiskry v rozích a pomalý odlesk. Sdílený PNG je statický s nakreslenými jiskrami.
(function (root) {
    'use strict';
    const C = root && root.MudrlantNestCard;
    if (!C) return;
    const { W, H, fam, text, textWidth, fitSize, paragraph, roundRect, starPath, sparkle, rng, shadow, noShadow, linear, radial, TRAIT_ORDER, TRAIT_NAMES, starText, textsOf, archPath } = C.helpers;
    const F = (key, size, color, extra = {}) => {
        const def = C.FONTS[key];
        const fb = /caveat|kalam|patrick|shantell|dancing/i.test(key) ? 'hand' : /bebas|oswald|baloo|lilita|fredoka|comfortaa|chakra|rubik/i.test(key) ? 'sans' : 'serif';
        return { family: fam(key, fb), weight: Number(String(def.weight).split(' ')[0]) || 400, style: def.style, size, color, ...extra };
    };
    const Cards = () => root.MudrlantNestCards;
    const tierOfStyle = (style) => (Cards() ? Cards().tierOf(style) : 'zakladni');
    const tierLabel = (style) => (Cards() ? Cards().tierName(tierOfStyle(style)) : '');
    const fill = (ctx, style, x = 0, y = 0, w = W, h = H) => { ctx.fillStyle = style; ctx.fillRect(x, y, w, h); };
    const rrect = (ctx, x, y, w, h, r, fillStyle, stroke = null, lw = 2) => { roundRect(ctx, x, y, w, h, r); if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
    const glow = (ctx, x, y, r, color, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; fill(ctx, radial(ctx, x, y, 0, r, [[0, color], [1, 'rgba(0,0,0,0)']]), x - r, y - r, r * 2, r * 2); ctx.restore(); };
    const dot = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    const inline = (ctx, runs, x, y, maxW) => {
        const list = runs.filter(r => r && r.t);
        const total = list.reduce((s, r) => s + textWidth(ctx, r.t, r.f), 0);
        const k = total > maxW ? maxW / total : 1;
        let at = x;
        for (const r of list) at += text(ctx, r.t, at, y, { ...r.f, size: r.f.size * k, spacing: (r.f.spacing || 0) * k });
    };
    const poly = (ctx, pts) => { ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
    // Rám kolem dokola (pruh šířky w s přechodem) a tenká vnitřní linka
    const rim = (ctx, w, stops, inner = 'rgba(255,255,255,.45)') => {
        ctx.save();
        const p = new root.Path2D(); p.rect(0, 0, W, H); p.rect(w, w, W - 2 * w, H - 2 * w);
        ctx.clip(p, 'evenodd');
        fill(ctx, linear(ctx, 0, 0, W * 0.4, H, stops));
        ctx.restore();
        ctx.strokeStyle = inner; ctx.lineWidth = 2; ctx.strokeRect(w + 6, w + 6, W - 2 * w - 12, H - 2 * w - 12);
    };
    const stars = (ctx, R, n, h = H, alpha = 1) => { for (let k = 0; k < n; k++) dot(ctx, R() * W, R() * h, 0.6 + R() * 1.8, `rgba(255,255,255,${(0.25 + R() * 0.75) * alpha})`); };

    // ---------- Značky vlastností ----------
    const PIPS = {
        dot: (ctx, x, y, on, c, off) => { ctx.save(); if (on) { shadow(ctx, c, 8); dot(ctx, x, y, 14, c); } else { ctx.strokeStyle = off; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 12.5, 0, Math.PI * 2); ctx.stroke(); } ctx.restore(); },
        star: (ctx, x, y, on, c, off) => { ctx.save(); if (on) { shadow(ctx, c, 12); ctx.fillStyle = c; } else ctx.fillStyle = off; starPath(ctx, x, y, 19, 8, 5); ctx.fill(); ctx.restore(); },
        spark: (ctx, x, y, on, c, off) => { ctx.save(); if (on) { shadow(ctx, c, 14); ctx.fillStyle = '#fff'; starPath(ctx, x, y, 20, 6, 4); ctx.fill(); noShadow(ctx); ctx.fillStyle = c; starPath(ctx, x, y, 11, 3.5, 4); ctx.fill(); } else { ctx.fillStyle = off; starPath(ctx, x, y, 20, 6, 4); ctx.fill(); } ctx.restore(); },
        diamond: (ctx, x, y, on, c, off) => { ctx.save(); poly(ctx, [[x, y - 18], [x + 14, y], [x, y + 18], [x - 14, y]]); if (on) { shadow(ctx, c, 10); ctx.fillStyle = linear(ctx, x - 14, y - 18, x + 14, y + 18, [[0, '#fff'], [0.45, c], [1, c]]); ctx.fill(); } else { ctx.strokeStyle = off; ctx.lineWidth = 2; ctx.stroke(); } ctx.restore(); },
        square: (ctx, x, y, on, c, off) => { ctx.save(); if (on) { ctx.fillStyle = c; ctx.fillRect(x - 13, y - 13, 26, 26); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - 13, y - 13, 26, 8); } else { ctx.strokeStyle = off; ctx.lineWidth = 2.5; ctx.strokeRect(x - 12, y - 12, 24, 24); } ctx.restore(); },
        drop: (ctx, x, y, on, c, off) => {
            ctx.save(); ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.bezierCurveTo(x + 6, y - 10, x + 15, y - 2, x + 15, y + 6); ctx.arc(x, y + 6, 15, 0, Math.PI); ctx.bezierCurveTo(x - 15, y - 2, x - 6, y - 10, x, y - 20); ctx.closePath();
            if (on) { shadow(ctx, c, 12); ctx.fillStyle = radial(ctx, x - 4, y, 1, 20, [[0, '#fff'], [0.4, c], [1, c]]); ctx.fill(); } else { ctx.strokeStyle = off; ctx.lineWidth = 2; ctx.stroke(); }
            ctx.restore();
        },
        flame: (ctx, x, y, on, c, off) => {
            ctx.save(); ctx.beginPath(); ctx.moveTo(x, y - 21); ctx.quadraticCurveTo(x + 18, y - 2, x + 12, y + 12); ctx.quadraticCurveTo(x, y + 22, x - 12, y + 12); ctx.quadraticCurveTo(x - 18, y - 2, x, y - 21); ctx.closePath();
            if (on) { shadow(ctx, c, 14); ctx.fillStyle = linear(ctx, 0, y - 21, 0, y + 20, [[0, '#fff4c4'], [0.5, c], [1, '#7a1d06']]); ctx.fill(); } else { ctx.strokeStyle = off; ctx.lineWidth = 2; ctx.stroke(); }
            ctx.restore();
        },
        planet: (ctx, x, y, on, c, off) => {
            ctx.save();
            if (on) { shadow(ctx, c, 12); ctx.fillStyle = radial(ctx, x - 5, y - 5, 1, 15, [[0, '#fff'], [0.5, c], [1, '#10182a']]); ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill(); noShadow(ctx); }
            ctx.strokeStyle = on ? c : off; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 21, 6, -0.35, 0, Math.PI * 2); ctx.stroke();
            if (!on) { ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.stroke(); }
            ctx.restore();
        }
    };

    // ---------- Okno tvora (u světlejších stylů tvor stojí v rámečku, u tmavších se vznáší se září) ----------
    const windowPath = (ctx, shape) => {
        if (shape === 'circle') { ctx.beginPath(); ctx.arc(540, 590, 330, 0, Math.PI * 2); return; }
        if (shape === 'arch') { archPath(ctx, 170, 230, 740, 700, 370, 26); return; }
        if (shape === 'diamond') { poly(ctx, [[540, 240], [900, 590], [540, 940], [180, 590]]); return; }
        roundRect(ctx, 150, 240, 780, 690, 30);
    };

    // ---------- Společná kostra ----------
    // T: paint(ctx, R, live) pozadí, window (tvar okna: rect | circle | arch | diamond | ''), win (výplň okna), winLine (linka okna),
    // halo a glow (záře tvora bez okna), shade (ztmavení pod texty, '' = žádné), tag [pozadí štítku, písmo], fonts { name, head, body,
    // italic }, name (přechod jména), nameUnder, nameShadow, sub, panel, stroke, head, ink, ink2, pip, pipOn (barvy vlastností), pipOff,
    // over(ctx, R, live) kresba nad vším (rám, jiskry),
    // stand { y, size } (kde na malovaném pozadí icons/karty/obraz-<id>.webp stojí tvor), rim a spark (rám a jiskry přes obrázek)
    const drawMore = (T, style) => (ctx, d, A, live = false) => {
        const t = textsOf(d);
        const R = rng(T.seed || 7);
        // Malované pozadí (T.stand a načtený A.bg): obrázek místo kreslení, tvor stojí na malovaném místě. Bez obrázku zůstává kreslené pozadí
        const painted = !!(T.stand && A.bg);
        ctx.save();
        if (painted) { ctx.drawImage(A.bg, 0, 0, W, H); rim(ctx, 14, T.rim); if (!live) cornerSparks(ctx, T.spark); } else T.paint(ctx, R, live);
        ctx.restore();
        if (T.shade) { ctx.save(); fill(ctx, linear(ctx, 0, 880, 0, 1120, [[0, 'rgba(0,0,0,0)'], [1, T.shade]]), 0, 880, W, H - 880); ctx.restore(); }
        // Tvor: v okně, nebo volně se září
        if (T.window) {
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.3)', 24, 0, 10); windowPath(ctx, T.window); ctx.fillStyle = T.win; ctx.fill(); ctx.restore();
            ctx.save(); windowPath(ctx, T.window); ctx.clip();
            if (T.winPaint) T.winPaint(ctx, R);
            if (A.body) { ctx.save(); shadow(ctx, 'rgba(0,0,0,.28)', 14, 0, 10); ctx.drawImage(A.body, 270, 330, 540, 540); ctx.restore(); }
            ctx.restore();
            ctx.save(); windowPath(ctx, T.window); ctx.strokeStyle = T.winLine; ctx.lineWidth = 8; ctx.stroke(); ctx.restore();
        } else if (painted) {
            // Patky tvora jsou v 95 % výšky jeho obrázku, pod nimi měkký stín na kameni
            const size = T.stand.size || 510;
            const top = T.stand.y - size * 0.95;
            ctx.save(); ctx.fillStyle = radial(ctx, 540, 0, 0, size * 0.36, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); ctx.translate(0, T.stand.y); ctx.scale(1, 0.2); ctx.fillRect(540 - size / 2, -size / 2, size, size); ctx.restore();
            glow(ctx, 540, top + size * 0.5, size * 0.62, T.halo, 0.9);
            if (A.body) { ctx.save(); shadow(ctx, T.glow, 26); ctx.drawImage(A.body, 540 - size / 2, top, size, size); ctx.restore(); }
        } else {
            glow(ctx, 540, 590, 330, T.halo, 0.9);
            if (A.body) {
                ctx.save(); shadow(ctx, T.glow, 50); ctx.drawImage(A.body, 290, 330, 500, 500); ctx.restore();
                ctx.save(); shadow(ctx, 'rgba(0,0,0,.35)', 16, 0, 8); ctx.drawImage(A.body, 290, 330, 500, 500); ctx.restore();
            }
        }
        // Štítek vzácnosti nahoře
        const tag = tierLabel(style).toUpperCase();
        const tf = F(T.fonts.head, 23, T.tag[1], { weight: 700, spacing: 5 });
        const tw = textWidth(ctx, tag, tf) + 60;
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.25)', 14, 0, 3); rrect(ctx, 540 - tw / 2, 88, tw, 46, 23, T.tag[0]); ctx.restore();
        text(ctx, tag, 540 + 2.5, 120, tf, 'center');
        if (T.over) { ctx.save(); T.over(ctx, R, live); ctx.restore(); }
        // Jméno a podtitul
        const ny = 1000;
        const name = T.upper === false ? String(d.name) : String(d.name).toUpperCase();
        const nf = F(T.fonts.name, T.nameSize || 100, '#fff', { weight: T.nameWeight || 700, spacing: T.nameSpacing === undefined ? 3 : T.nameSpacing });
        const ns = fitSize(ctx, name, nf, 900, 44);
        ctx.save(); shadow(ctx, T.nameShadow, 20); text(ctx, name, 540, ny + 2, { ...nf, size: ns, color: T.nameUnder }, 'center'); ctx.restore();
        text(ctx, name, 540, ny, { ...nf, size: ns, color: linear(ctx, 0, ny - ns * 0.8, 0, ny + 6, T.name) }, 'center');
        const sub = `${d.species} · ${d.color ? t.color : t.tier} · ${d.personality || 'zatím tajemství'}`.toUpperCase();
        const sf = F(T.fonts.head, 22, T.sub, { weight: 700, spacing: 3 });
        ctx.save(); shadow(ctx, T.subShadow || 'rgba(0,0,0,.7)', 8); text(ctx, sub, 540, ny + 44, { ...sf, size: fitSize(ctx, sub, sf, 900, 13) }, 'center'); ctx.restore();
        // Panely: vlastnosti a talent s oborem
        const y0 = 1066;
        const ph = 362;
        const pan = (px, pw) => {
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.35)', 22); rrect(ctx, px, y0, pw, ph, T.radius === undefined ? 22 : T.radius, T.panel); ctx.restore();
            rrect(ctx, px + 1, y0 + 1, pw - 2, ph - 2, Math.max(0, (T.radius === undefined ? 22 : T.radius) - 1), null, T.stroke, 2.5);
        };
        pan(92, 424); pan(530, 458);
        const hf = F(T.fonts.head, 20, T.head, { weight: 700, spacing: 5 });
        text(ctx, 'VLASTNOSTI', 304 + 2.5, y0 + 40, hf, 'center');
        text(ctx, 'TALENT A OBOR', 759 + 2.5, y0 + 40, hf, 'center');
        TRAIT_ORDER.forEach((tr, k) => {
            const ry = y0 + 56 + k * 74;
            const lf = F(T.fonts.body, 25, T.ink, { weight: 700 });
            text(ctx, TRAIT_NAMES[tr].toUpperCase(), 118, ry + 46, { ...lf, size: fitSize(ctx, TRAIT_NAMES[tr].toUpperCase(), lf, 160, 16) });
            const pip = typeof T.pip === 'function' ? T.pip : PIPS[T.pip];
            for (let q = 0; q < 5; q++) pip(ctx, 300 + q * 42, ry + 38, q < d.traits[tr], T.pipOn[tr], T.pipOff);
            if (k < 3) { ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = T.stroke; ctx.fillRect(118, ry + 72, 372, 1.5); ctx.restore(); }
        });
        const rx = 556;
        const rw = 408;
        let ty = y0 + 56;
        const tfn = F(T.fonts.body, 27, T.ink, { weight: 700 });
        const st = F(T.fonts.body, 25, T.head, { weight: 700 });
        if (d.talent) {
            inline(ctx, [{ t: `${d.talent.name} `, f: tfn }, { t: starText(d.talent.stars || 1), f: st }], rx, ty + 28, rw);
            const b = paragraph(ctx, d.talent.text, rx, ty + 38, F(T.fonts.italic, 24, T.ink2, { weight: 600 }), rw, 92, 1.2, 15);
            ty += 38 + b.height + 14;
        }
        inline(ctx, [{ t: d.obor ? `Obor ${d.obor.name} ` : 'Obor zatím žádný', f: tfn }, d.obor ? { t: starText(d.obor.stars), f: st } : null], rx, ty + 28, rw);
        ty += 48;
        if (t.sentence) { const b = paragraph(ctx, `„${t.sentence}“`, rx, ty, F(T.fonts.italic, 23, T.ink, { weight: 600 }), rw, y0 + ph - 74 - ty, 1.2, 14); ty += b.height + 10; }
        const mf = F(T.fonts.body, 20, T.ink2, { weight: 600 });
        const meta = `${t.hatchedWord} ${t.date} · znamení ${d.sign ? d.sign.name : 'žádné'}`;
        text(ctx, meta, rx, y0 + ph - 46, { ...mf, size: fitSize(ctx, meta, mf, rw, 13) });
        text(ctx, `č. ${d.serial}`, rx, y0 + ph - 20, mf);
    };

    // ===================== Obyčejná (51–55): světlé řemeslné vzory, tvor v okně =====================
    // 51 Modrotisk: indigové plátno s bílými tečkovanými květy
    const paintModrotisk = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#24427a'], [1, '#172d58']]));
        for (let k = 0; k < 900; k++) dot(ctx, R() * W, R() * H, 1 + R() * 1.5, 'rgba(255,255,255,.035)');
        for (let row = 0, y = 40; y < H + 80; row++, y += 150) {
            for (let x = row % 2 ? 75 : 0; x < W + 80; x += 150) {
                dot(ctx, x, y, 9, 'rgba(240,244,252,.9)');
                for (let p = 0; p < 8; p++) { const a = p / 8 * Math.PI * 2; dot(ctx, x + Math.cos(a) * 24, y + Math.sin(a) * 24, 7, 'rgba(240,244,252,.85)'); }
                for (let p = 0; p < 16; p++) { const a = p / 16 * Math.PI * 2; dot(ctx, x + Math.cos(a) * 42, y + Math.sin(a) * 42, 2.6, 'rgba(240,244,252,.6)'); }
                for (const s of [-1, 1]) { ctx.save(); ctx.translate(x + 75 * s / 2, y + 75); ctx.rotate(s * 0.6); ctx.fillStyle = 'rgba(240,244,252,.55)'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
            }
        }
        ctx.strokeStyle = 'rgba(240,244,252,.85)'; ctx.lineWidth = 3; ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.strokeRect(34, 34, W - 68, H - 68); ctx.setLineDash([]);
    };
    // 52 Kostkovaný ubrus: červenobílé kostky na pikniku
    const paintUbrus = (ctx) => {
        fill(ctx, '#fbf6ee');
        ctx.fillStyle = 'rgba(200,40,48,.42)';
        for (let x = 0; x < W; x += 120) ctx.fillRect(x, 0, 60, H);
        for (let y = 0; y < H; y += 120) ctx.fillRect(0, y, W, 60);
        ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 6) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        fill(ctx, radial(ctx, 540, 700, 300, 1000, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(90,30,20,.18)']]));
    };
    const winUbrus = (ctx) => { ctx.strokeStyle = 'rgba(200,40,48,.6)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); roundRect(ctx, 168, 258, 744, 654, 20); ctx.stroke(); ctx.setLineDash([]); };
    // 53 Origami: přeložený pastelový papír z trojúhelníků
    const paintOrigami = (ctx, R) => {
        const COLS = ['#ffd6d9', '#ffe7b8', '#d4f0dc', '#cfe4ff', '#e6d8ff', '#fff1d6'];
        const s = 180;
        for (let y = -s; y < H + s; y += s) for (let x = -s; x < W + s; x += s) {
            const c = COLS[Math.floor(R() * COLS.length)];
            const flip = R() < 0.5;
            const tri = flip ? [[[x, y], [x + s, y], [x, y + s]], [[x + s, y], [x + s, y + s], [x, y + s]]] : [[[x, y], [x + s, y], [x + s, y + s]], [[x, y], [x + s, y + s], [x, y + s]]];
            tri.forEach((pts, k) => { poly(ctx, pts); ctx.fillStyle = c; ctx.fill(); ctx.fillStyle = k ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.25)'; ctx.fill(); });
        }
        ctx.strokeStyle = 'rgba(120,90,120,.12)'; ctx.lineWidth = 1.5;
        for (let y = 0; y < H; y += s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    };
    // 54 Školní tabule: zelená tabule v dřevěném rámu, křídové čáry a hvězdičky
    const paintTabule = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#2f5443'], [1, '#22412f']]));
        for (let k = 0; k < 14; k++) glow(ctx, R() * W, R() * H, 120 + R() * 200, 'rgba(255,255,255,.06)');
        ctx.strokeStyle = 'rgba(245,245,235,.5)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        for (const [x, y] of [[150, 200], [930, 210], [130, 860], [950, 880]]) { ctx.save(); ctx.fillStyle = 'rgba(245,245,235,.55)'; starPath(ctx, x, y, 26, 11, 5); ctx.fill(); ctx.restore(); }
        ctx.beginPath(); ctx.arc(540, 590, 380, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.beginPath(); for (let x = 120; x < 960; x += 30) ctx.lineTo(x, 950 + Math.sin(x / 40) * 8); ctx.stroke();
        rim(ctx, 30, [[0, '#a8743f'], [0.5, '#8a5a2b'], [1, '#6e4520']], 'rgba(255,240,210,.35)');
        fill(ctx, '#7a4e25', 380, H - 52, 320, 16);
        fill(ctx, '#f4f1e6', 420, H - 62, 60, 12);
    };
    // 55 Lidový ornament: krémové plátno s malovanými tulipány a srdíčky
    const tulip = (ctx, x, y, s, c, leaf) => {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        ctx.strokeStyle = leaf; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 60); ctx.stroke();
        ctx.fillStyle = leaf; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * 14, 44, 16, 6, d * 0.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-22, -16); ctx.lineTo(-10, -4); ctx.lineTo(0, -24); ctx.lineTo(10, -4); ctx.lineTo(22, -16); ctx.quadraticCurveTo(24, 18, 0, 16); ctx.quadraticCurveTo(-24, 18, -22, -16); ctx.fill();
        ctx.restore();
    };
    const heart = (ctx, x, y, s, c) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(-26, -6, -12, -26, 0, -12); ctx.bezierCurveTo(12, -26, 26, -6, 0, 12); ctx.fill(); ctx.restore(); };
    const paintLidovy = (ctx) => {
        fill(ctx, '#f7eedb');
        for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? '#2f6b3a' : '#b8262f'; ctx.lineWidth = k ? 3 : 8; ctx.strokeRect(30 + k * 18, 30 + k * 18, W - 60 - k * 36, H - 60 - k * 36); }
        const reds = ['#c8303a', '#e0813a', '#2c5aa0'];
        let n = 0;
        for (let x = 110; x < W - 60; x += 120) { tulip(ctx, x, 70, 0.7, reds[n++ % 3], '#2f6b3a'); tulip(ctx, x, H - 120, 0.7, reds[n++ % 3], '#2f6b3a'); }
        for (let y = 230; y < H - 200; y += 130) { heart(ctx, 70, y, 1, '#c8303a'); heart(ctx, W - 70, y, 1, '#c8303a'); }
        for (const [x, y] of [[90, 1000], [990, 1000]]) tulip(ctx, x, y, 1.1, '#e0813a', '#2f6b3a');
    };
    const LIGHT = { m: '#2c5aa0', o: '#c8303a', h: '#e0a21a', p: '#2f8a4a' };

    // ===================== Epická (56–60): výrazné pestré světy =====================
    // 56 Kaleidoskop: zrcadlené barevné střepy kolem středu
    const paintKaleido = (ctx, R) => {
        fill(ctx, '#150a26');
        const shards = Array.from({ length: 26 }, () => ({ pts: Array.from({ length: 3 }, () => [80 + R() * 820, (R() - 0.5) * 0.52 * (80 + R() * 820)]), c: ['#ff5fa2', '#ffcf4a', '#4fd6ff', '#9b6bff', '#5fe0a0', '#ff8a3d'][Math.floor(R() * 6)], a: 0.35 + R() * 0.4 }));
        ctx.save(); ctx.translate(540, 590); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 12; k++) {
            ctx.save(); ctx.rotate(k * Math.PI / 6); if (k % 2) ctx.scale(1, -1);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1100, -1100 * Math.tan(Math.PI / 12)); ctx.lineTo(1100, 1100 * Math.tan(Math.PI / 12)); ctx.closePath(); ctx.clip();
            for (const s of shards) { ctx.globalAlpha = s.a; ctx.fillStyle = s.c; poly(ctx, s.pts.map(([x, y]) => [x, Math.abs(y) * 0.45])); ctx.fill(); }
            ctx.restore();
        }
        ctx.restore();
        glow(ctx, 540, 590, 260, 'rgba(255,255,255,.35)');
        rim(ctx, 16, [[0, '#ff5fa2'], [0.25, '#ffcf4a'], [0.5, '#4fd6ff'], [0.75, '#9b6bff'], [1, '#ff5fa2']]);
    };
    // 57 Neonová noc: síť do dálky, pruhované slunce, neonové trubice
    const paintNeon = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#0a0420'], [0.55, '#2a0a4a'], [1, '#08021a']]));
        stars(ctx, R, 120, 600, 0.8);
        ctx.save(); ctx.beginPath(); ctx.arc(540, 640, 280, Math.PI, 0); ctx.clip();
        fill(ctx, linear(ctx, 0, 360, 0, 640, [[0, '#ffe36a'], [0.5, '#ff6aa8'], [1, '#b03aff']]), 260, 360, 560, 280);
        ctx.fillStyle = '#1a0636'; for (let k = 0; k < 7; k++) ctx.fillRect(260, 480 + k * 24, 560, 4 + k * 2.4);
        ctx.restore();
        ctx.save(); ctx.strokeStyle = 'rgba(255,80,220,.75)'; ctx.lineWidth = 2.5; shadow(ctx, '#ff4fd8', 10);
        for (let k = 0; k <= 14; k++) { const y = 640 + Math.pow(k / 14, 2) * 870; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        for (let k = -12; k <= 12; k++) { ctx.beginPath(); ctx.moveTo(540 + k * 30, 640); ctx.lineTo(540 + k * 260, H); ctx.stroke(); }
        ctx.restore();
        ctx.save(); ctx.lineWidth = 7; ctx.lineJoin = 'round';
        for (const [c, inset] of [['#41f0ff', 30], ['#ff4fd8', 46]]) { shadow(ctx, c, 22); ctx.strokeStyle = c; roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, 28); ctx.stroke(); }
        ctx.restore();
    };
    // 58 Modrý porcelán: lesklá bílá glazura s kobaltovým ornamentem a zlatým okrajem
    const paintPorcelan = (ctx) => {
        fill(ctx, radial(ctx, 540, 600, 100, 1000, [[0, '#ffffff'], [1, '#e4ebf5']]));
        const B = '#1f4fa0';
        ctx.strokeStyle = B; ctx.lineCap = 'round';
        // Vlnky a úponky po okraji
        for (const y of [64, H - 64]) { ctx.lineWidth = 5; ctx.beginPath(); for (let x = 60; x <= W - 60; x += 4) ctx.lineTo(x, y + Math.sin(x / 22) * 10); ctx.stroke(); }
        for (const x of [64, W - 64]) { ctx.lineWidth = 5; ctx.beginPath(); for (let y = 80; y <= H - 80; y += 4) ctx.lineTo(x + Math.sin(y / 22) * 10, y); ctx.stroke(); }
        ctx.lineWidth = 4;
        for (const [cx, cy, s] of [[130, 130, 1], [950, 130, -1], [130, 1382, -1], [950, 1382, 1]]) {
            for (let r = 20; r < 80; r += 18) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 1.5 * s); ctx.stroke(); }
        }
        ctx.save(); ctx.globalAlpha = 0.85;
        for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; ctx.save(); ctx.translate(540 + Math.cos(a) * 390, 590 + Math.sin(a) * 390); ctx.rotate(a); ctx.fillStyle = B; ctx.beginPath(); ctx.ellipse(0, 0, 30, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        ctx.restore();
        rim(ctx, 14, [[0, '#fff2b8'], [0.4, '#d4a43a'], [0.7, '#fff0b0'], [1, '#b8862a']], 'rgba(31,79,160,.6)');
    };
    // 59 Paví pera: oka pavích per na tmavě tyrkysovém
    const peacockEye = (ctx, x, y, s, rot) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
        ctx.strokeStyle = 'rgba(120,200,160,.35)'; ctx.lineWidth = 1.5;
        for (let k = -12; k <= 12; k++) { ctx.beginPath(); ctx.moveTo(0, 60); ctx.quadraticCurveTo(k * 6, 0, k * 10, -110); ctx.stroke(); }
        for (const [rx, ry, c] of [[56, 74, '#2c8a5a'], [44, 58, '#c89a3a'], [34, 46, '#1aa0a8'], [22, 30, '#14306e'], [12, 16, '#081436']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -10, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
    };
    const paintPavi = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#06303a'], [1, '#0c1b3c']]));
        for (let k = 0; k < 22; k++) peacockEye(ctx, R() * W, R() * H, 0.9 + R() * 0.8, (R() - 0.5) * 0.8);
        fill(ctx, radial(ctx, 540, 590, 200, 640, [[0, 'rgba(6,30,40,.85)'], [1, 'rgba(6,30,40,0)']]));
        rim(ctx, 14, [[0, '#f1d27a'], [0.5, '#2c8a5a'], [1, '#1aa0a8']]);
    };
    // 60 Papírové lucerny: noc nad vodou, svítící lucerny na šňůrách
    const lantern = (ctx, x, y, r, c) => {
        glow(ctx, x, y, r * 3, c, 0.45);
        ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.3, 2, r * 1.2, [[0, '#fff6d0'], [0.5, c], [1, '#7a1a10']]);
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3a1a10'; ctx.fillRect(x - r * 0.45, y - r * 1.25, r * 0.9, r * 0.18); ctx.fillRect(x - r * 0.45, y + r * 1.08, r * 0.9, r * 0.18);
    };
    const paintLucerny = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#120a2e'], [0.6, '#2a1250'], [1, '#0a0a24']]));
        stars(ctx, R, 140, 700, 0.7);
        ctx.strokeStyle = 'rgba(40,20,20,.8)'; ctx.lineWidth = 2;
        const rows = [[150, 0.06], [260, 0.05]];
        for (const [y0, sag] of rows) { ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(540, y0 + 1080 * sag * 1.6, W, y0); ctx.stroke(); }
        for (const [y0, sag] of rows) for (let x = 60; x < W; x += 140) { const y = y0 + 4 * sag * 1.6 * 1080 * (x / W) * (1 - x / W) / 2 + 30; lantern(ctx, x + (y0 > 200 ? 70 : 0), y, 26, ['#ff7a3a', '#ffb43a', '#ff4a5a'][Math.floor(R() * 3)]); }
        fill(ctx, linear(ctx, 0, 940, 0, H, [[0, 'rgba(20,10,40,.6)'], [1, '#05051a']]), 0, 940, W, H - 940);
        for (let k = 0; k < 40; k++) fill(ctx, `rgba(255,170,80,${0.1 + R() * 0.25})`, R() * W, 950 + R() * 100, 30 + R() * 90, 2);
        rim(ctx, 12, [[0, '#ffb43a'], [0.5, '#ff4a5a'], [1, '#9b6bff']]);
    };
    const NEONP = { m: '#7fd1ff', o: '#ff8fc4', h: '#ffe07a', p: '#8fffcf' };

    // ===================== Legendární (61–65): drahé fólie a zlato =====================
    const GOLD = [[0, '#fff4c2'], [0.3, '#e8b84a'], [0.55, '#8a5a12'], [0.75, '#ffe08a'], [1, '#b07a1a']];
    // 61 Opál: hra barev v mléčném kameni
    const paintOpal = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#dfe9f2'], [1, '#b9c9dc']]));
        ctx.save(); ctx.globalCompositeOperation = 'multiply';
        for (let k = 0; k < 90; k++) { const c = ['#ff6fa8', '#ffd23f', '#3fe0a0', '#4fa8ff', '#a06bff', '#ff8a3d'][Math.floor(R() * 6)]; ctx.globalAlpha = 0.18 + R() * 0.25; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(R() * W, R() * H, 40 + R() * 160, 14 + R() * 60, R() * Math.PI, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (let k = 0; k < 160; k++) { ctx.globalAlpha = 0.25 + R() * 0.5; dot(ctx, R() * W, R() * H, 2 + R() * 6, ['#9fffe0', '#ffe8a0', '#b0d0ff', '#ffc0e0'][k % 4]); }
        ctx.restore();
        fill(ctx, radial(ctx, 540, 600, 120, 520, [[0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]));
        rim(ctx, 16, GOLD);
    };
    // 62 Smaragdová fólie: broušené plošky zelené fólie
    const paintSmaragd = (ctx, R) => {
        fill(ctx, '#063d2a');
        const s = 120;
        for (let y = 0; y < H + s; y += s) for (let x = 0; x < W + s; x += s) {
            const cx = x + (R() - 0.5) * 30; const cy = y + (R() - 0.5) * 30;
            for (const [a, b] of [[[x - s / 2, y - s / 2], [x + s / 2, y - s / 2]], [[x + s / 2, y - s / 2], [x + s / 2, y + s / 2]], [[x + s / 2, y + s / 2], [x - s / 2, y + s / 2]], [[x - s / 2, y + s / 2], [x - s / 2, y - s / 2]]]) {
                const l = 18 + R() * 50; poly(ctx, [[cx, cy], a, b]); ctx.fillStyle = `hsl(${148 + R() * 20},70%,${l}%)`; ctx.fill();
            }
        }
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.translate(540, 756); ctx.rotate(-0.5);
        fill(ctx, linear(ctx, -500, 0, 500, 0, [[0, 'rgba(255,255,255,0)'], [0.45, 'rgba(200,255,220,.0)'], [0.5, 'rgba(220,255,230,.35)'], [0.55, 'rgba(200,255,220,0)'], [1, 'rgba(255,255,255,0)']]), -1000, -1200, 2000, 2400);
        ctx.restore();
        fill(ctx, radial(ctx, 540, 590, 150, 560, [[0, 'rgba(4,40,26,.75)'], [1, 'rgba(4,40,26,0)']]));
        rim(ctx, 16, GOLD);
    };
    // 63 Ohňostroj: noční nebe s barevnými výbuchy
    const burst = (ctx, x, y, r, c, R) => {
        glow(ctx, x, y, r * 0.9, c, 0.35);
        ctx.save(); ctx.strokeStyle = c; ctx.lineCap = 'round'; shadow(ctx, c, 10);
        for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2 + R() * 0.1; const l = r * (0.65 + R() * 0.35); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.15); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); dot(ctx, x + Math.cos(a) * (l + 8), y + Math.sin(a) * (l + 8), 4, '#fff'); }
        ctx.restore();
    };
    const paintOhnostroj = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#05061a'], [0.7, '#141032'], [1, '#1c1030']]));
        stars(ctx, R, 160, H, 0.6);
        for (const [x, y, r, c] of [[200, 260, 170, '#ffd23f'], [860, 220, 150, '#ff5fa2'], [540, 150, 110, '#5fe0ff'], [140, 760, 130, '#7dff9a'], [930, 720, 150, '#b07cff'], [700, 430, 90, '#ffd23f']]) burst(ctx, x, y, r, c, R);
        ctx.fillStyle = '#05050f'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 60) ctx.lineTo(x, 960 - Math.abs(Math.sin(x / 130)) * 50 - (x % 180 === 0 ? 60 : 0)); ctx.lineTo(W, H); ctx.fill();
        rim(ctx, 16, GOLD);
    };
    // 64 Zlatý list: zlatá mozaika se spirálami a čtverečky
    const paintZlatylist = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#3a2606'], [1, '#1c1204']]));
        for (let k = 0; k < 340; k++) {
            const x = R() * W; const y = R() * H; const s = 14 + R() * 40;
            if (R() < 0.6) { ctx.fillStyle = linear(ctx, x, y, x + s, y + s, GOLD); ctx.fillRect(x, y, s, s); ctx.strokeStyle = 'rgba(30,18,4,.6)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, s, s); } else { ctx.fillStyle = R() < 0.5 ? '#0f0a04' : '#f4ecd8'; ctx.fillRect(x, y, s * 0.6, s * 0.6); }
        }
        ctx.save(); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3;
        for (let k = 0; k < 18; k++) { const x = R() * W; const y = R() * H; ctx.beginPath(); for (let a = 0; a < Math.PI * 6; a += 0.2) ctx.lineTo(x + Math.cos(a) * a * 4, y + Math.sin(a) * a * 4); ctx.stroke(); }
        ctx.restore();
        fill(ctx, radial(ctx, 540, 590, 160, 560, [[0, 'rgba(40,26,6,.85)'], [1, 'rgba(40,26,6,0)']]));
        rim(ctx, 16, GOLD, 'rgba(255,240,190,.6)');
    };
    // 65 Duhový hranol: bílý paprsek se v hranolu rozloží na duhu
    const paintHranol = (ctx, R) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#07070f'], [1, '#141428']]));
        stars(ctx, R, 80, H, 0.5);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 10; shadow(ctx, '#fff', 18); ctx.beginPath(); ctx.moveTo(-20, 360); ctx.lineTo(470, 220); ctx.stroke(); noShadow(ctx);
        const RB = ['#ff4a4a', '#ff9a3a', '#ffe94a', '#4ae06a', '#4ab8ff', '#8a5aff'];
        RB.forEach((c, k) => { ctx.fillStyle = c; ctx.globalAlpha = 0.55; poly(ctx, [[600, 230], [600, 250], [W + 40, 420 + k * 70], [W + 40, 360 + k * 70]]); ctx.fill(); });
        ctx.restore();
        poly(ctx, [[540, 110], [660, 320], [420, 320]]);
        ctx.fillStyle = linear(ctx, 420, 110, 660, 320, [[0, 'rgba(255,255,255,.55)'], [0.5, 'rgba(180,220,255,.2)'], [1, 'rgba(255,255,255,.4)']]); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
        rim(ctx, 16, [[0, '#ff4a4a'], [0.2, '#ff9a3a'], [0.4, '#ffe94a'], [0.6, '#4ae06a'], [0.8, '#4ab8ff'], [1, '#8a5aff']]);
    };
    const GEMP = { m: '#5f8cff', o: '#ff4f6a', h: '#ffd24a', p: '#3fe08c' };

    // ===================== Extrémně vzácná (66–70): přírodní divy, živá vrstva glint =====================
    const cornerSparks = (ctx, color) => { for (const [x, y, s] of [[90, 96, 22], [990, 96, 22], [90, 1416, 22], [990, 1416, 22], [140, 520, 14], [940, 660, 14]]) sparkle(ctx, x, y, s, '#ffffff', color); };
    // 66 Lávový proud: černý čedič se žhnoucími puklinami
    const paintLava = (ctx, R, live) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#1a0a06'], [0.6, '#2a0e06'], [1, '#110604']]));
        for (let k = 0; k < 400; k++) dot(ctx, R() * W, R() * H, 1 + R() * 3, `rgba(${60 + R() * 40},${30 + R() * 20},20,.5)`);
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let k = 0; k < 16; k++) {
            let x = R() * W; let y = R() * H;
            const pts = [[x, y]];
            for (let q = 0; q < 14; q++) { x += (R() - 0.5) * 120; y += 30 + R() * 60; pts.push([x, y]); }
            for (const [lw, c, b] of [[16, 'rgba(255,90,20,.35)', 30], [6, '#ff7a1a', 16], [2.5, '#ffe08a', 6]]) { shadow(ctx, '#ff5a10', b); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke(); }
        }
        ctx.restore();
        glow(ctx, 540, H, 700, 'rgba(255,90,20,.45)');
        if (!live) for (let k = 0; k < 40; k++) dot(ctx, R() * W, R() * 900, 1.5 + R() * 2.5, `rgba(255,${150 + R() * 100},60,${0.5 + R() * 0.5})`);
        rim(ctx, 14, [[0, '#ffe08a'], [0.4, '#ff7a1a'], [0.7, '#b0200a'], [1, '#ffb43a']]);
        if (!live) cornerSparks(ctx, 'rgba(255,140,40,1)');
    };
    // 67 Svítící hlubina: paprsky shora, světélkující plankton a medúzy
    const paintHlubina = (ctx, R, live) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#0a3a5a'], [0.35, '#062440'], [1, '#020a1a']]));
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (let k = 0; k < 7; k++) { const x = 100 + k * 150 + R() * 40; ctx.globalAlpha = 0.12 + R() * 0.1; poly(ctx, [[x - 20, 0], [x + 40, 0], [x + 200, 1100], [x - 60, 1100]]); ctx.fillStyle = linear(ctx, 0, 0, 0, 1100, [[0, '#bff4ff'], [1, 'rgba(191,244,255,0)']]); ctx.fill(); }
        ctx.restore();
        for (let k = 0; k < 220; k++) { const c = R() < 0.7 ? '120,255,240' : '190,140,255'; ctx.save(); shadow(ctx, `rgba(${c},1)`, 8); dot(ctx, R() * W, R() * H, 1 + R() * 3, `rgba(${c},${0.4 + R() * 0.6})`); ctx.restore(); }
        for (const [x, y, s, c] of [[170, 300, 1, '170,140,255'], [900, 420, 0.8, '120,255,240'], [820, 860, 0.7, '255,140,220'], [200, 820, 0.6, '120,255,240']]) {
            ctx.save(); ctx.translate(x, y); ctx.scale(s, s); shadow(ctx, `rgba(${c},1)`, 30);
            ctx.fillStyle = `rgba(${c},.35)`; ctx.beginPath(); ctx.arc(0, 0, 70, Math.PI, 0); ctx.quadraticCurveTo(0, 20, -70, 0); ctx.fill();
            ctx.strokeStyle = `rgba(${c},.6)`; ctx.lineWidth = 3; for (let q = -3; q <= 3; q++) { ctx.beginPath(); ctx.moveTo(q * 18, 6); ctx.bezierCurveTo(q * 18 + 20, 60, q * 18 - 20, 110, q * 18, 170); ctx.stroke(); }
            ctx.restore();
        }
        rim(ctx, 14, [[0, '#7dffe8'], [0.5, '#2a8aff'], [1, '#b07cff']]);
        if (!live) cornerSparks(ctx, 'rgba(120,255,240,1)');
    };
    // 68 Ledovcová jeskyně: modré ledové krystaly a světlo ve vchodu
    const paintLedovec = (ctx, R, live) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#0d3a6a'], [0.5, '#1c6aa8'], [1, '#0a2a50']]));
        glow(ctx, 540, 560, 520, 'rgba(220,250,255,.6)');
        for (let k = 0; k < 70; k++) {
            const left = k % 2 === 0;
            const x = left ? R() * 340 : W - R() * 340; const y = R() * H; const s = 60 + R() * 160;
            poly(ctx, [[x, y], [x + (left ? s : -s) * 0.5, y - s * 0.3], [x + (left ? s : -s), y + s * 0.2], [x + (left ? s : -s) * 0.4, y + s * 0.6]]);
            ctx.fillStyle = `rgba(${170 + R() * 80},${220 + R() * 35},255,${0.15 + R() * 0.35})`; ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
        }
        for (let x = 0; x < W; x += 70) { const h = 60 + R() * 140; poly(ctx, [[x, 0], [x + 70, 0], [x + 35, h]]); ctx.fillStyle = `rgba(220,245,255,${0.35 + R() * 0.3})`; ctx.fill(); }
        rim(ctx, 14, [[0, '#ffffff'], [0.4, '#9fe0ff'], [0.7, '#4a9aff'], [1, '#e0f6ff']]);
        if (!live) cornerSparks(ctx, 'rgba(160,220,255,1)');
    };
    // 69 Korálový útes: tyrkysová voda, pestré korály, bublinky
    const coral = (ctx, x, y, len, a, depth, c, R) => {
        if (depth === 0) return;
        const x2 = x + Math.cos(a) * len; const y2 = y + Math.sin(a) * len;
        ctx.strokeStyle = c; ctx.lineWidth = depth * 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        coral(ctx, x2, y2, len * 0.78, a - 0.35 - R() * 0.2, depth - 1, c, R);
        coral(ctx, x2, y2, len * 0.78, a + 0.35 + R() * 0.2, depth - 1, c, R);
    };
    const paintKoraly = (ctx, R, live) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#4fd8e0'], [0.45, '#1a8ab0'], [1, '#0a3a5a']]));
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.25;
        for (let k = 0; k < 30; k++) { ctx.strokeStyle = '#e0ffff'; ctx.lineWidth = 2; ctx.beginPath(); const y = R() * 500; ctx.moveTo(0, y); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x / 50 + k) * 12); ctx.stroke(); }
        ctx.restore();
        fill(ctx, linear(ctx, 0, 1300, 0, H, [[0, '#d8c08a'], [1, '#a88a50']]), 0, 1300, W, H - 1300);
        for (const [x, c] of [[90, '#ff6f8a'], [220, '#ffa04a'], [880, '#c06bff'], [1000, '#ff6f8a'], [400, '#ffd04a'], [700, '#4affc0']]) coral(ctx, x, 1330, 110 + R() * 60, -Math.PI / 2 + (R() - 0.5) * 0.3, 5, c, R);
        for (let k = 0; k < 40; k++) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(R() * W, R() * 1200, 3 + R() * 9, 0, Math.PI * 2); ctx.stroke(); }
        rim(ctx, 14, [[0, '#ffd04a'], [0.35, '#ff6f8a'], [0.7, '#4affc0'], [1, '#4fa8ff']]);
        if (!live) cornerSparks(ctx, 'rgba(120,240,255,1)');
    };
    // 70 Fata morgána: duny ve zlaté hodině, chvějící se obzor s odrazem
    const paintFata = (ctx, R, live) => {
        fill(ctx, linear(ctx, 0, 0, 0, 760, [[0, '#3a1a5a'], [0.45, '#e05a5a'], [1, '#ffc45a']]), 0, 0, W, 760);
        // Rozpálený písek pod obzorem (zrcadlení nebe je poloprůhledné, pod ním nesmí zůstat prázdno)
        fill(ctx, linear(ctx, 0, 760, 0, H, [[0, '#f0a050'], [1, '#8a3a10']]), 0, 760, W, H - 760);
        glow(ctx, 540, 700, 260, 'rgba(255,240,180,.9)');
        dot(ctx, 540, 700, 90, '#fff2c0');
        for (let k = 0; k < 10; k++) { ctx.save(); ctx.globalAlpha = 0.5; fill(ctx, `rgba(255,${200 - k * 8},${150 - k * 10},.5)`, 0, 720 + k * 9 + Math.sin(k) * 3, W, 4); ctx.restore(); }
        ctx.save(); ctx.translate(0, 1520); ctx.scale(1, -1); ctx.globalAlpha = 0.35;
        fill(ctx, linear(ctx, 0, 0, 0, 760, [[0, '#3a1a5a'], [0.45, '#e05a5a'], [1, '#ffc45a']]), 0, 0, W, 760);
        ctx.restore();
        for (const [y, c1, c2] of [[880, '#e08a3a', '#b0581a'], [1040, '#d0702a', '#8a3a10'], [1220, '#b0581a', '#5a2408']]) {
            ctx.fillStyle = linear(ctx, 0, y - 80, 0, H, [[0, c1], [1, c2]]);
            ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x / 170 + y) * 50); ctx.lineTo(W, H); ctx.fill();
        }
        rim(ctx, 14, [[0, '#ffe08a'], [0.5, '#ff7a5a'], [1, '#b07cff']]);
        if (!live) cornerSparks(ctx, 'rgba(255,200,120,1)');
    };

    // ===================== Neuvěřitelně vzácná (71–75): vesmír, živá vrstva glint =====================
    // 71 Černá díra: akreční disk a ohnuté světlo
    const paintDira = (ctx, R, live) => {
        fill(ctx, '#020208');
        stars(ctx, R, 260, H, 0.9);
        const cx = 540; const cy = 380;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 40; k++) { ctx.strokeStyle = `rgba(255,${150 + k * 2},${60 + k * 3},${0.05 + (1 - Math.abs(k - 20) / 20) * 0.12})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(cx, cy, 230 + k * 7, 52 + k * 1.6, -0.12, 0, Math.PI * 2); ctx.stroke(); }
        for (let k = 0; k < 18; k++) { ctx.strokeStyle = `rgba(255,220,170,${0.04 + (1 - k / 18) * 0.1})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(cx, cy - 10, 160 + k * 4, 150 + k * 4, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
        ctx.restore();
        ctx.save(); shadow(ctx, 'rgba(255,170,90,.9)', 40); dot(ctx, cx, cy, 140, '#000'); ctx.restore();
        ctx.strokeStyle = 'rgba(255,230,190,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 142, 0, Math.PI * 2); ctx.stroke();
        rim(ctx, 14, [[0, '#ffd08a'], [0.5, '#5a3aff'], [1, '#36e0d0']]);
        if (!live) cornerSparks(ctx, 'rgba(255,200,140,1)');
    };
    // 72 Zatmění Slunce: černý kotouč s korónou a diamantovým prstenem
    const paintZatmeni = (ctx, R, live) => {
        fill(ctx, radial(ctx, 540, 360, 50, 1100, [[0, '#2a3a6a'], [0.4, '#0d1430'], [1, '#03040c']]));
        stars(ctx, R, 140, H, 0.6);
        const cx = 540; const cy = 360;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 160; k++) { const a = R() * Math.PI * 2; const l = 170 + R() * 260; ctx.strokeStyle = `rgba(220,235,255,${0.04 + R() * 0.12})`; ctx.lineWidth = 2 + R() * 6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140); ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); ctx.stroke(); }
        ctx.restore();
        glow(ctx, cx, cy, 260, 'rgba(230,240,255,.7)');
        dot(ctx, cx, cy, 140, '#04050a');
        glow(ctx, cx + 100, cy - 96, 70, 'rgba(255,255,255,1)');
        sparkle(ctx, cx + 100, cy - 96, 40, '#ffffff', 'rgba(200,230,255,1)');
        for (const [a, c] of [[2.5, '#ff5a7a'], [3.8, '#ff7a9a']]) dot(ctx, cx + Math.cos(a) * 141, cy + Math.sin(a) * 141, 8, c);
        rim(ctx, 14, [[0, '#e6f0ff'], [0.5, '#8aa8ff'], [1, '#36e0d0']]);
        if (!live) cornerSparks(ctx, 'rgba(200,220,255,1)');
    };
    // 73 Supernova: výbuch hvězdy, rozpínající se barevné slupky a vlákna
    const paintSupernova = (ctx, R, live) => {
        fill(ctx, '#03020a');
        stars(ctx, R, 200, H, 0.7);
        const cx = 540; const cy = 560;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [r, c] of [[560, 'rgba(255,60,120,.18)'], [440, 'rgba(255,140,60,.22)'], [320, 'rgba(120,200,255,.25)'], [200, 'rgba(255,255,220,.5)']]) glow(ctx, cx, cy, r, c);
        for (let k = 0; k < 220; k++) { const a = R() * Math.PI * 2; const l = 120 + R() * 430; ctx.strokeStyle = ['rgba(255,120,160,.35)', 'rgba(255,200,120,.35)', 'rgba(140,210,255,.35)'][k % 3]; ctx.lineWidth = 1 + R() * 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * l * 0.6, cy + Math.sin(a) * l * 0.6); ctx.quadraticCurveTo(cx + Math.cos(a + 0.1) * l * 0.85, cy + Math.sin(a + 0.1) * l * 0.85, cx + Math.cos(a) * l, cy + Math.sin(a) * l); ctx.stroke(); }
        ctx.restore();
        rim(ctx, 14, [[0, '#ff7ab0'], [0.35, '#ffd08a'], [0.7, '#7ad0ff'], [1, '#36e0d0']]);
        if (!live) cornerSparks(ctx, 'rgba(255,200,230,1)');
    };
    // 74 Prstence Saturnu: planeta s prstenci nad tvorem, měsíce
    const paintPrstence = (ctx, R, live) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#0a0a20'], [1, '#04040c']]));
        stars(ctx, R, 220, H, 0.8);
        const cx = 770; const cy = 260;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.35);
        const ring = (front) => { for (let k = 0; k < 30; k++) { ctx.strokeStyle = `rgba(${230 - k * 2},${200 - k * 3},${150 - k * 2},${0.12 + (k % 5 === 0 ? 0.25 : 0.1)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, 200 + k * 6, 46 + k * 1.4, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke(); } };
        ring(false);
        ctx.fillStyle = radial(ctx, -50, -60, 10, 180, [[0, '#ffe8c0'], [0.5, '#d8a86a'], [1, '#6a4a2a']]); ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.clip(); for (let k = -5; k <= 5; k++) fill(ctx, `rgba(${k % 2 ? 120 : 255},${k % 2 ? 80 : 230},60,.12)`, -150, k * 26, 300, 12); ctx.restore();
        ring(true);
        ctx.restore();
        for (const [x, y, r] of [[200, 200, 26], [140, 420, 14], [940, 620, 18]]) { ctx.fillStyle = radial(ctx, x - r / 3, y - r / 3, 1, r, [[0, '#fff'], [1, '#7a8aa8']]); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        rim(ctx, 14, [[0, '#ffe0a8'], [0.5, '#8a7aff'], [1, '#36e0d0']]);
        if (!live) cornerSparks(ctx, 'rgba(255,230,180,1)');
    };
    // 75 Kometa: zářící hlava s dlouhým ohonem nad horami
    const paintKometa = (ctx, R, live) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#050a24'], [0.6, '#0e1a44'], [1, '#1a1a3a']]));
        stars(ctx, R, 240, H, 0.8);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [w, c] of [[90, 'rgba(120,180,255,.10)'], [50, 'rgba(160,220,255,.18)'], [20, 'rgba(230,245,255,.35)']]) {
            ctx.fillStyle = linear(ctx, 880, 180, 60, 760, [[0, c], [1, 'rgba(120,180,255,0)']]);
            ctx.beginPath(); ctx.moveTo(880, 180 - w * 0.3); ctx.quadraticCurveTo(500, 380, 40, 760 - w * 2); ctx.lineTo(40, 760 + w * 2); ctx.quadraticCurveTo(500, 440, 880, 180 + w * 0.3); ctx.fill();
        }
        ctx.restore();
        glow(ctx, 880, 180, 120, 'rgba(220,240,255,.9)');
        dot(ctx, 880, 180, 22, '#ffffff');
        ctx.fillStyle = '#070a1c'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 1000); [[120, 900], [260, 980], [380, 880], [520, 990], [680, 910], [820, 990], [960, 900], [1080, 960]].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(W, H); ctx.fill();
        rim(ctx, 14, [[0, '#e0f0ff'], [0.5, '#6aa0ff'], [1, '#36e0d0']]);
        if (!live) cornerSparks(ctx, 'rgba(170,210,255,1)');
    };
    const COSMIC = { m: '#8ab8ff', o: '#ff8ab0', h: '#ffe08a', p: '#7affe0' };

    // ---------- Registr ----------
    const light = (paint, extra) => ({ paint, window: 'rect', shade: '', fonts: { name: 'fraunces', head: 'oswald', body: 'baloo', italic: 'baloo' }, name: [[0, '#2a2a3a'], [1, '#2a2a3a']], nameUnder: 'rgba(255,255,255,.9)', nameShadow: 'rgba(255,255,255,.8)', sub: '#2a2a3a', subShadow: 'rgba(255,255,255,.9)', panel: 'rgba(255,252,244,.94)', stroke: 'rgba(60,50,40,.35)', head: '#6a4a2a', ink: '#2a2a2a', ink2: '#5a5048', pip: 'dot', pipOn: LIGHT, pipOff: 'rgba(60,50,40,.35)', nameWeight: 800, nameSpacing: 1, upper: false, ...extra });
    const dark = (paint, extra) => ({ paint, window: '', shade: 'rgba(0,0,0,.6)', fonts: { name: 'cinzelDeco', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic' }, halo: 'rgba(255,255,255,.3)', glow: 'rgba(255,255,255,.7)', nameUnder: '#100820', nameShadow: 'rgba(0,0,0,.8)', sub: '#f0eaff', panel: 'rgba(10,8,26,.8)', stroke: 'rgba(255,255,255,.55)', ink: '#f6f3ff', ink2: '#c9c2e6', pipOff: 'rgba(255,255,255,.16)', ...extra });
    const TAG = { obycejna: ['#eef2f6', '#1b1b22'], epicka: ['linear', '#1b0f2e'], legendarni: ['gold', '#2a1a04'], extremni: ['pink', '#2a0a1a'], neuveritelna: ['cyan', '#04201e'] };
    const tagFill = (tier) => {
        // Pozadí štítku jako přechod (vytvoří se až při kreslení, proto funkce)
        const stops = { epicka: [[0, '#d9c2ff'], [1, '#a07cff']], legendarni: [[0, '#fff1b8'], [0.5, '#ffc23d'], [1, '#e8a01a']], extremni: [[0, '#ffd0e6'], [1, '#ff6fb5']], neuveritelna: [[0, '#c8fff6'], [1, '#36e0d0']] }[tier];
        return stops;
    };
    const DEFS = {
        modrotisk: { name: 'Modrotisk', fonts: ['fraunces', 'oswald', 'baloo'], T: light(paintModrotisk, { seed: 51, window: 'circle', win: '#eef2fa', winLine: '#f0f4fc', name: [[0, '#ffffff'], [1, '#e6ecf8']], nameUnder: '#0e1e40', nameShadow: 'rgba(0,0,0,.5)', sub: '#e6ecf8', subShadow: 'rgba(0,0,0,.6)', head: '#1f3a6e', ink: '#172d58', ink2: '#3a4f78', stroke: 'rgba(31,58,110,.4)', pipOn: { m: '#1f3a6e', o: '#2c5aa0', h: '#4a7ac8', p: '#6a9ae0' } }) },
        ubrus: { name: 'Kostkovaný ubrus', fonts: ['fraunces', 'oswald', 'baloo'], T: light(paintUbrus, { seed: 52, win: '#fffaf0', winLine: '#fffaf0', winPaint: winUbrus, head: '#a8202a', pip: 'square', pipOn: { m: '#c8303a', o: '#a8202a', h: '#e0813a', p: '#2f8a4a' } }) },
        origami: { name: 'Origami', fonts: ['fraunces', 'oswald', 'baloo'], T: light(paintOrigami, { seed: 53, window: 'diamond', win: '#ffffff', winLine: '#ffffff', head: '#8a4a7a', pip: 'diamond', pipOn: { m: '#6a9ae0', o: '#ff6f8a', h: '#ffb43a', p: '#4ac08a' } }) },
        tabule: { name: 'Školní tabule', fonts: ['kalamBold', 'oswald', 'patrick'], T: light(paintTabule, { seed: 54, window: '', halo: 'rgba(255,255,255,.12)', glow: 'rgba(255,255,255,.25)', fonts: { name: 'kalamBold', head: 'oswald', body: 'patrick', italic: 'patrick' }, name: [[0, '#ffffff'], [1, '#f0efe4']], nameUnder: 'rgba(0,0,0,.25)', nameShadow: 'rgba(0,0,0,.3)', sub: '#f0efe4', subShadow: 'rgba(0,0,0,.3)', panel: 'rgba(28,52,40,.88)', stroke: 'rgba(245,245,235,.55)', head: '#ffe9a0', ink: '#f6f4ea', ink2: '#cfd8cc', pip: 'star', pipOn: { m: '#a0d8ff', o: '#ffb0c0', h: '#ffe9a0', p: '#b8f0b0' }, pipOff: 'rgba(245,245,235,.25)', radius: 6 }) },
        lidovy: { name: 'Lidový ornament', fonts: ['fraunces', 'oswald', 'baloo'], T: light(paintLidovy, { seed: 55, window: 'arch', win: '#fffaf0', winLine: '#c8303a', head: '#b8262f', ink: '#3a1a14', pip: 'dot' }) },

        kaleidoskop: { name: 'Kaleidoskop', fonts: ['chakraBold', 'comfortaa'], T: dark(paintKaleido, { seed: 56, fonts: { name: 'chakraBold', head: 'chakraBold', body: 'comfortaa', italic: 'comfortaa' }, halo: 'rgba(255,220,255,.35)', glow: 'rgba(255,200,255,.8)', name: [[0, '#ffffff'], [0.5, '#ffd0f0'], [1, '#b0a0ff']], nameShadow: 'rgba(255,90,200,.8)', head: '#ffcf4a', pip: 'diamond', pipOn: NEONP }) },
        neon: { name: 'Neonová noc', fonts: ['bebas', 'oswald', 'rubik'], T: dark(paintNeon, { seed: 57, fonts: { name: 'bebas', head: 'oswald', body: 'rubik', italic: 'rubik' }, nameSize: 130, nameSpacing: 6, halo: 'rgba(255,80,220,.3)', glow: 'rgba(65,240,255,.85)', name: [[0, '#ffffff'], [0.5, '#9ff6ff'], [1, '#ff8ae6']], nameShadow: 'rgba(255,79,216,.95)', panel: 'rgba(14,4,32,.82)', stroke: 'rgba(65,240,255,.75)', head: '#41f0ff', pip: 'dot', pipOn: NEONP }) },
        porcelan: { name: 'Modrý porcelán', fonts: ['playfair', 'playfairItalic'], T: light(paintPorcelan, { seed: 58, window: 'circle', win: '#ffffff', winLine: '#1f4fa0', fonts: { name: 'playfair', head: 'playfair', body: 'playfair', italic: 'playfairItalic' }, name: [[0, '#2a5ab8'], [1, '#143a80']], nameUnder: 'rgba(255,255,255,.8)', sub: '#1f4fa0', head: '#b8862a', ink: '#143a80', ink2: '#3a5a90', stroke: 'rgba(31,79,160,.45)', pip: 'drop', pipOn: { m: '#1f4fa0', o: '#3a6ac8', h: '#d4a43a', p: '#5a8ae0' }, nameWeight: 900 }) },
        pavi: { name: 'Paví pera', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintPavi, { seed: 59, halo: 'rgba(80,220,200,.35)', glow: 'rgba(120,255,220,.7)', name: [[0, '#fff6d0'], [0.5, '#7ff0d0'], [1, '#2ab0c0']], nameShadow: 'rgba(20,160,160,.9)', panel: 'rgba(4,28,36,.84)', stroke: 'rgba(241,210,122,.7)', head: '#f1d27a', pip: 'drop', pipOn: { m: '#1aa0a8', o: '#2c8a5a', h: '#f1d27a', p: '#5fe0c0' } }) },
        lucerny: { name: 'Papírové lucerny', fonts: ['dancing', 'fredoka'], T: dark(paintLucerny, { seed: 60, fonts: { name: 'dancing', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, upper: false, nameSize: 120, nameSpacing: 0, halo: 'rgba(255,170,80,.35)', glow: 'rgba(255,180,90,.8)', name: [[0, '#fff6d0'], [1, '#ffb43a']], nameShadow: 'rgba(255,120,40,.9)', head: '#ffb43a', pip: 'dot', pipOn: { m: '#ffb43a', o: '#ff4a5a', h: '#ffe07a', p: '#ff7a3a' } }) },

        opal: { name: 'Opál', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintOpal, { seed: 61, shade: 'rgba(20,24,50,.55)', halo: 'rgba(255,255,255,.5)', glow: 'rgba(255,255,255,.9)', name: [[0, '#ffffff'], [0.4, '#ffe8f4'], [0.7, '#c8f0ff'], [1, '#e0d0ff']], nameUnder: '#2a2a50', nameShadow: 'rgba(40,40,90,.9)', panel: 'rgba(30,32,64,.82)', stroke: 'rgba(255,224,138,.8)', head: '#ffe08a', pip: 'spark', pipOn: GEMP }) },
        smaragd: { name: 'Smaragdová fólie', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintSmaragd, { seed: 62, halo: 'rgba(120,255,170,.3)', glow: 'rgba(140,255,190,.8)', name: [[0, '#fffbe6'], [0.35, '#ffe08a'], [0.6, '#e0a23a'], [1, '#fff1b8']], nameUnder: '#0a2a1a', nameShadow: 'rgba(255,200,110,.7)', panel: 'rgba(4,30,20,.84)', stroke: 'rgba(255,214,120,.8)', head: '#ffd98a', pip: 'diamond', pipOn: { m: '#7affb0', o: '#3fe08c', h: '#ffd24a', p: '#b0ffd0' } }) },
        ohnostroj: { name: 'Ohňostroj', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintOhnostroj, { seed: 63, halo: 'rgba(255,220,120,.3)', glow: 'rgba(255,220,140,.8)', name: [[0, '#fffbe6'], [0.35, '#ffe08a'], [0.6, '#e0a23a'], [1, '#fff1b8']], nameShadow: 'rgba(255,190,90,.8)', stroke: 'rgba(255,214,120,.8)', head: '#ffd98a', pip: 'spark', pipOn: { m: '#5fe0ff', o: '#ff5fa2', h: '#ffd23f', p: '#7dff9a' } }) },
        zlatylist: { name: 'Zlatý list', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], T: dark(paintZlatylist, { seed: 64, halo: 'rgba(255,220,130,.3)', glow: 'rgba(255,214,110,.85)', name: [[0, '#fffbe6'], [0.35, '#ffe08a'], [0.6, '#c88a2a'], [1, '#fff1b8']], nameUnder: '#2a1a04', nameShadow: 'rgba(255,200,110,.6)', panel: 'rgba(26,16,4,.86)', stroke: 'rgba(255,214,120,.85)', head: '#ffd98a', ink: '#fff6e0', ink2: '#e4d4b0', pip: 'square', pipOn: { m: '#ffe08a', o: '#e8b84a', h: '#fff1b8', p: '#c88a2a' } }) },
        hranol: { name: 'Duhový hranol', fonts: ['chakraBold', 'comfortaa'], T: dark(paintHranol, { seed: 65, fonts: { name: 'chakraBold', head: 'chakraBold', body: 'comfortaa', italic: 'comfortaa' }, halo: 'rgba(255,255,255,.3)', glow: 'rgba(255,255,255,.85)', name: [[0, '#ff8a8a'], [0.25, '#ffd36a'], [0.5, '#8ff0a4'], [0.75, '#8fd3ff'], [1, '#d1a8ff']], nameShadow: 'rgba(255,255,255,.5)', head: '#ffe94a', pip: 'spark', pipOn: NEONP }) },

        lava: { name: 'Lávový proud', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], live: 'glint', T: dark(paintLava, { seed: 66, halo: 'rgba(255,120,40,.35)', glow: 'rgba(255,140,60,.85)', name: [[0, '#fff4c4'], [0.4, '#ffb43a'], [0.7, '#ff5a1a'], [1, '#b0200a']], nameShadow: 'rgba(255,90,20,.95)', panel: 'rgba(24,8,4,.85)', stroke: 'rgba(255,140,60,.8)', head: '#ffb43a', ink: '#fff0e0', ink2: '#e8c4a8', pip: 'flame', pipOn: { m: '#ffb43a', o: '#ff5a1a', h: '#ffe08a', p: '#ff8a3a' } }) },
        hlubina: { name: 'Svítící hlubina', fonts: ['comfortaa', 'dancing'], live: 'glint', T: dark(paintHlubina, { seed: 67, fonts: { name: 'dancing', head: 'comfortaa', body: 'comfortaa', italic: 'comfortaa' }, upper: false, nameSize: 120, nameSpacing: 0, halo: 'rgba(120,255,240,.3)', glow: 'rgba(120,255,240,.85)', name: [[0, '#e8fffb'], [0.5, '#7dffe8'], [1, '#b07cff']], nameShadow: 'rgba(60,220,255,.9)', panel: 'rgba(2,14,30,.84)', stroke: 'rgba(125,255,232,.7)', head: '#7dffe8', pip: 'drop', pipOn: { m: '#7dffe8', o: '#ff8ae0', h: '#ffe07a', p: '#8ab8ff' } }) },
        ledovec: { name: 'Ledovcová jeskyně', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], live: 'glint', T: dark(paintLedovec, { seed: 68, halo: 'rgba(220,250,255,.5)', glow: 'rgba(200,240,255,.9)', name: [[0, '#ffffff'], [0.5, '#cfefff'], [1, '#7ab8ff']], nameUnder: '#0a2a50', nameShadow: 'rgba(20,80,160,.9)', panel: 'rgba(6,30,60,.84)', stroke: 'rgba(200,240,255,.8)', head: '#bfeaff', pip: 'diamond', pipOn: { m: '#bfeaff', o: '#9fd0ff', h: '#ffffff', p: '#7ab8ff' } }) },
        koraly: { name: 'Korálový útes', fonts: ['fredoka', 'dancing'], live: 'glint', T: dark(paintKoraly, { seed: 69, fonts: { name: 'dancing', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, upper: false, nameSize: 120, nameSpacing: 0, halo: 'rgba(255,255,255,.35)', glow: 'rgba(255,255,255,.85)', name: [[0, '#fff0f4'], [0.5, '#ffd0a0'], [1, '#ff8aa8']], nameUnder: '#0a3a5a', nameShadow: 'rgba(0,40,70,.9)', panel: 'rgba(4,40,60,.82)', stroke: 'rgba(255,208,160,.8)', head: '#ffd04a', pip: 'dot', pipOn: { m: '#4affc0', o: '#ff6f8a', h: '#ffd04a', p: '#c06bff' } }) },
        fatamorgana: { name: 'Fata morgána', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], live: 'glint', T: dark(paintFata, { seed: 70, halo: 'rgba(255,220,160,.4)', glow: 'rgba(255,210,150,.85)', name: [[0, '#fff6dc'], [0.5, '#ffc45a'], [1, '#ff7a5a']], nameUnder: '#3a1a08', nameShadow: 'rgba(120,40,10,.9)', panel: 'rgba(40,16,8,.82)', stroke: 'rgba(255,220,138,.8)', head: '#ffe08a', ink: '#fff4e4', ink2: '#ecd0b0', pip: 'spark', pipOn: { m: '#ffe08a', o: '#ff7a5a', h: '#ffc45a', p: '#b07cff' } }) },

        cernadira: { name: 'Černá díra', assets: { bg: 'icons/karty/obraz-cernadira.webp' }, fonts: ['chakraBold', 'comfortaa'], live: 'glint', T: dark(paintDira, { seed: 71, stand: { y: 895 }, rim: [[0, '#ffd08a'], [0.5, '#5a3aff'], [1, '#36e0d0']], spark: 'rgba(255,200,140,1)', fonts: { name: 'chakraBold', head: 'chakraBold', body: 'comfortaa', italic: 'comfortaa' }, halo: 'rgba(255,180,100,.25)', glow: 'rgba(255,200,140,.8)', name: [[0, '#ffffff'], [0.4, '#ffd08a'], [1, '#ff8a3a']], nameShadow: 'rgba(255,150,60,.9)', panel: 'rgba(6,4,14,.86)', stroke: 'rgba(255,208,138,.75)', head: '#ffd08a', pip: 'planet', pipOn: COSMIC }) },
        zatmeni: { name: 'Zatmění Slunce', assets: { bg: 'icons/karty/obraz-zatmeni.webp' }, fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], live: 'glint', T: dark(paintZatmeni, { seed: 72, stand: { y: 850 }, rim: [[0, '#e6f0ff'], [0.5, '#8aa8ff'], [1, '#36e0d0']], spark: 'rgba(200,220,255,1)', halo: 'rgba(200,220,255,.3)', glow: 'rgba(220,235,255,.85)', name: [[0, '#ffffff'], [0.5, '#dfe8ff'], [1, '#8aa8ff']], nameShadow: 'rgba(140,170,255,.9)', panel: 'rgba(6,8,24,.86)', stroke: 'rgba(220,235,255,.75)', head: '#dfe8ff', pip: 'spark', pipOn: COSMIC }) },
        supernova: { name: 'Supernova', assets: { bg: 'icons/karty/obraz-supernova.webp' }, fonts: ['chakraBold', 'comfortaa'], live: 'glint', T: dark(paintSupernova, { seed: 73, stand: { y: 890 }, rim: [[0, '#ff7ab0'], [0.35, '#ffd08a'], [0.7, '#7ad0ff'], [1, '#36e0d0']], spark: 'rgba(255,200,230,1)', fonts: { name: 'chakraBold', head: 'chakraBold', body: 'comfortaa', italic: 'comfortaa' }, halo: 'rgba(255,240,220,.4)', glow: 'rgba(255,220,240,.9)', name: [[0, '#ffffff'], [0.4, '#ffd0e6'], [0.7, '#ffd08a'], [1, '#7ad0ff']], nameShadow: 'rgba(255,90,160,.9)', panel: 'rgba(8,4,18,.86)', stroke: 'rgba(255,170,210,.75)', head: '#ffb0d8', pip: 'spark', pipOn: COSMIC }) },
        prstence: { name: 'Prstence Saturnu', assets: { bg: 'icons/karty/obraz-prstence.webp' }, fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], live: 'glint', T: dark(paintPrstence, { seed: 74, stand: { y: 885 }, rim: [[0, '#ffe0a8'], [0.5, '#8a7aff'], [1, '#36e0d0']], spark: 'rgba(255,230,180,1)', halo: 'rgba(255,230,180,.25)', glow: 'rgba(255,230,190,.8)', name: [[0, '#fffbe6'], [0.5, '#ffe0a8'], [1, '#d8a86a']], nameShadow: 'rgba(255,200,120,.7)', panel: 'rgba(6,6,20,.86)', stroke: 'rgba(255,224,168,.75)', head: '#ffe0a8', pip: 'planet', pipOn: COSMIC }) },
        kometa: { name: 'Kometa', assets: { bg: 'icons/karty/obraz-kometa.webp' }, fonts: ['comfortaa', 'cinzelDeco'], live: 'glint', T: dark(paintKometa, { seed: 75, stand: { y: 905 }, rim: [[0, '#e0f0ff'], [0.5, '#6aa0ff'], [1, '#36e0d0']], spark: 'rgba(170,210,255,1)', fonts: { name: 'cinzelDeco', head: 'comfortaa', body: 'comfortaa', italic: 'comfortaa' }, halo: 'rgba(160,210,255,.3)', glow: 'rgba(180,220,255,.85)', name: [[0, '#ffffff'], [0.5, '#cfe6ff'], [1, '#6aa0ff']], nameShadow: 'rgba(90,150,255,.9)', panel: 'rgba(4,8,26,.86)', stroke: 'rgba(170,210,255,.75)', head: '#a8d0ff', pip: 'spark', pipOn: COSMIC }) }
    };
    // Štítek vzácnosti: barva vzácnosti (přechod kreslí kostra přes CanvasGradient, proto se tu jen předá funkce pozadí)
    const withTag = (style, T) => {
        const tier = tierOfStyle(style);
        const stops = tagFill(tier);
        const tag = TAG[tier] || TAG.obycejna;
        return { ...T, tag: stops ? [null, tag[1]] : tag, tagStops: stops };
    };
    const STYLES = {};
    for (const [id, def] of Object.entries(DEFS)) {
        STYLES[id] = {
            name: def.name, fonts: def.fonts, live: def.live || '', ...(def.assets ? { assets: def.assets } : {}),
            draw: (ctx, d, A, live = false) => {
                const T = withTag(id, def.T);
                if (T.tagStops) T.tag = [linear(ctx, 380, 0, 700, 0, T.tagStops), T.tag[1]];
                drawMore(T, id)(ctx, d, A, live);
            }
        };
    }
    C.addStyles(STYLES);
    // Pro náhledy a testy: id stylů tohoto souboru
    C.MORE_STYLES = Object.keys(STYLES);
    // Společná kostra a pomůcky pro další soubory se styly (nest-card-dalsi.js): T.pip může být i vlastní funkce značky
    C.MORE_KIT = { drawMore, PIPS, F, fill, rrect, glow, dot, poly, rim, stars, inline, light, dark, tierOfStyle };
})(typeof self !== 'undefined' ? self : this);
