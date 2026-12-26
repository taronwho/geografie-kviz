// Mega vzácné styly sběratelské karty 31–35 (docs/SOVICKA.md oddíl 24, přání hráče 1. 12. 2026): Kosmická mlhovina, Zrcadlový labyrint,
// Bouřkové nebe, Duhový vodopád a Strom života. Pozadí s rámem a ornamenty jsou malované podklady z ElevenLabs (icons/karty/mega-*.webp,
// prompty docs/OBRAZKY.md oddíl 58, načtou se, až když se styl kreslí); tvora, jméno, vlastnosti, talent a obor kreslí plátno
// 1080 × 1512 ze skutečných dat tvora jako u ostatních stylů. Bez podkladu (chyba sítě) zůstane přechod v barvách stylu.
// Pohyb v okně karty (live) nekreslí plátno, ale vrstvy nad ním (nest-cards-ui.js liveHtml, src/input.css .hn-live-*): otáčející se
// galaxie, přejíždějící odlesk, blesk, tekoucí voda a duha, třpyt listí a drahokamů. Sdílený PNG je statický s nakreslenými jiskrami.
(function (root) {
    'use strict';
    const C = root && root.MudrlantNestCard;
    if (!C) return;
    const { W, H, fam, text, textWidth, fitSize, paragraph, roundRect, starPath, sparkle, shadow, noShadow, linear, radial, TRAIT_ORDER, TRAIT_NAMES, starText, textsOf } = C.helpers;
    const F = (key, size, color, extra = {}) => {
        const def = C.FONTS[key];
        const fb = /dancing/i.test(key) ? 'hand' : /bebas|oswald|fredoka|comfortaa|chakra|rubik/i.test(key) ? 'sans' : 'serif';
        return { family: fam(key, fb), weight: Number(String(def.weight).split(' ')[0]) || 400, style: def.style, size, color, ...extra };
    };
    const tierLabel = (style) => { const Cards = root.MudrlantNestCards; return Cards ? Cards.tierName(Cards.tierOf(style)) : 'Mega vzácná'; };
    const fill = (ctx, style, x = 0, y = 0, w = W, h = H) => { ctx.fillStyle = style; ctx.fillRect(x, y, w, h); };
    const rrect = (ctx, x, y, w, h, r, fillStyle, stroke = null, lw = 2) => { roundRect(ctx, x, y, w, h, r); if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
    const glow = (ctx, x, y, r, color, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; fill(ctx, radial(ctx, x, y, 0, r, [[0, color], [1, 'rgba(0,0,0,0)']]), x - r, y - r, r * 2, r * 2); ctx.restore(); };
    // Řádek z úseků { t, f }; zmenší se, aby se vešel do maxW
    const inline = (ctx, runs, x, y, maxW) => {
        const list = runs.filter(r => r && r.t);
        const total = list.reduce((s, r) => s + textWidth(ctx, r.t, r.f), 0);
        const k = total > maxW ? maxW / total : 1;
        let at = x;
        for (const r of list) at += text(ctx, r.t, at, y, { ...r.f, size: r.f.size * k, spacing: (r.f.spacing || 0) * k });
    };
    // Duhový přechod štítku Mega vzácné (stejné barvy jako .hn-tier-mega v src/input.css)
    const RAINBOW = [[0, '#ff9a9a'], [0.25, '#ffd36a'], [0.5, '#8ff0a4'], [0.75, '#8fd3ff'], [1, '#d1a8ff']];

    // ---------- Značky vlastností (1–5) podle stylu ----------
    const PIPS = {
        // Čtyřcípá hvězda
        star: (ctx, x, y, on, c) => { ctx.save(); if (on) { shadow(ctx, c, 14); ctx.fillStyle = '#ffffff'; } else { ctx.fillStyle = 'rgba(255,255,255,.12)'; } starPath(ctx, x, y, 20, 6, 4); ctx.fill(); if (on) { noShadow(ctx); ctx.fillStyle = c; starPath(ctx, x, y, 11, 3.5, 4); ctx.fill(); } ctx.restore(); },
        // Broušený stříbrný kosočtverec
        diamond: (ctx, x, y, on, c) => {
            ctx.save(); ctx.translate(x, y);
            ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(15, 0); ctx.lineTo(0, 18); ctx.lineTo(-15, 0); ctx.closePath();
            if (on) { shadow(ctx, c, 12); ctx.fillStyle = linear(ctx, -15, -18, 15, 18, [[0, '#ffffff'], [0.45, '#cfd6ea'], [0.55, '#7f879e'], [1, '#eef1ff']]); ctx.fill(); noShadow(ctx); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke(); }
            else { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); ctx.strokeStyle = 'rgba(220,226,255,.45)'; ctx.lineWidth = 1.5; ctx.stroke(); }
            ctx.restore();
        },
        // Blesk
        bolt: (ctx, x, y, on, c) => {
            ctx.save(); ctx.translate(x, y);
            ctx.beginPath(); ctx.moveTo(4, -20); ctx.lineTo(-11, 3); ctx.lineTo(-1, 3); ctx.lineTo(-5, 20); ctx.lineTo(11, -4); ctx.lineTo(1, -4); ctx.closePath();
            if (on) { shadow(ctx, c, 16); ctx.fillStyle = '#f4f0ff'; ctx.fill(); noShadow(ctx); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke(); }
            else { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); ctx.strokeStyle = 'rgba(200,190,255,.4)'; ctx.lineWidth = 1.5; ctx.stroke(); }
            ctx.restore();
        },
        // Perla
        pearl: (ctx, x, y, on, c) => {
            ctx.save();
            if (on) { shadow(ctx, 'rgba(0,0,0,.35)', 6, 0, 2); ctx.fillStyle = radial(ctx, x - 5, y - 6, 1, 18, [[0, '#ffffff'], [0.45, '#fdeef4'], [0.8, c], [1, '#b9a4b8']]); }
            else ctx.fillStyle = 'rgba(255,255,255,.14)';
            ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill();
            if (!on) { ctx.strokeStyle = 'rgba(255,240,250,.5)'; ctx.lineWidth = 1.5; ctx.stroke(); }
            ctx.restore();
        },
        // Broušený drahokam v barvě vlastnosti
        gem: (ctx, x, y, on, c) => {
            ctx.save(); ctx.translate(x, y);
            const pts = Array.from({ length: 6 }, (_, k) => [Math.cos(k / 6 * Math.PI * 2 - Math.PI / 2) * 17, Math.sin(k / 6 * Math.PI * 2 - Math.PI / 2) * 17]);
            ctx.beginPath(); pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
            if (on) {
                shadow(ctx, c, 14); ctx.fillStyle = radial(ctx, -5, -6, 1, 20, [[0, '#ffffff'], [0.35, c], [1, '#1b1206']]); ctx.fill(); noShadow(ctx);
                ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); for (const [px, py] of pts) { ctx.moveTo(0, 0); ctx.lineTo(px * 0.6, py * 0.6); } ctx.stroke();
            } else { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,216,130,.45)'; ctx.lineWidth = 1.5; ctx.stroke(); }
            ctx.restore();
        }
    };

    // ---------- Společná kostra mega karty ----------
    // T: bg (záložní přechod), creature { y, size, glow, ground }, scene(ctx, live) (efekty přes podklad; při live jen nepohyblivé),
    // shade (ztmavení dolní části pod texty), fonts { tag, name, head, body, italic }, name (přechod jména), nameShadow, sub, panel,
    // stroke, head, ink, ink2, pip (tvar značky), pipColors (barvy vlastností)
    const drawMega = (T, style) => (ctx, d, A, live = false) => {
        const t = textsOf(d);
        fill(ctx, linear(ctx, 0, 0, 0, H, T.bg));
        if (A.bg) ctx.drawImage(A.bg, 0, 0, W, H);
        if (T.scene) T.scene(ctx, live);
        // Klidnější plocha pod texty (uvnitř rámu)
        ctx.save(); const inset = T.inset || 52; roundRect(ctx, inset, 800, W - 2 * inset, H - 808 - inset, 26); ctx.clip();
        fill(ctx, linear(ctx, 0, 800, 0, 1100, [[0, 'rgba(0,0,0,0)'], [1, T.shade]]), 0, 800, W, H - 800);
        ctx.restore();
        // Tvor se září v barvě stylu (a stínem na skále u stylů, kde stojí)
        const s = T.creature.size || 500;
        const x = 540 - s / 2;
        const y = T.creature.y;
        if (T.creature.ground) { ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = radial(ctx, 540, y + s * 0.95, 0, s * 0.42, [[0, 'rgba(0,0,0,.7)'], [1, 'rgba(0,0,0,0)']]); ctx.beginPath(); ctx.ellipse(540, y + s * 0.95, s * 0.42, s * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        glow(ctx, 540, y + s * 0.52, s * 0.62, T.creature.halo, 0.9);
        if (A.body) {
            ctx.save(); shadow(ctx, T.creature.glow, 60); ctx.drawImage(A.body, x, y, s, s); ctx.restore();
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.35)', 18, 0, 8); ctx.drawImage(A.body, x, y, s, s); ctx.restore();
        }
        // Štítek vzácnosti: duhová pilulka nahoře uvnitř rámu (jiná vzácnost dá vlastní přechod T.tag)
        const tag = tierLabel(style).toUpperCase();
        const tf = F(T.fonts.tag, 24, T.tagInk || '#1b1b22', { weight: 700, spacing: 5 });
        const tw = textWidth(ctx, tag, tf) + 64;
        ctx.save(); shadow(ctx, 'rgba(255,255,255,.75)', 22); rrect(ctx, 540 - tw / 2, 92, tw, 48, 24, linear(ctx, 540 - tw / 2, 0, 540 + tw / 2, 0, T.tag || RAINBOW)); ctx.restore();
        rrect(ctx, 540 - tw / 2 + 1.5, 93.5, tw - 3, 45, 22.5, null, 'rgba(255,255,255,.85)', 2);
        text(ctx, tag, 540 + 2.5, 125, tf, 'center');
        // Jméno a podtitul
        const ny = T.nameY || 990;
        const name = T.upper === false ? String(d.name) : String(d.name).toUpperCase();
        const nf = F(T.fonts.name, T.nameSize || 100, '#fff', { weight: T.nameWeight || 700, spacing: T.nameSpacing || 3 });
        const ns = fitSize(ctx, name, nf, 900, 44);
        ctx.save(); shadow(ctx, T.nameShadow, 24); text(ctx, name, 540, ny + 2, { ...nf, size: ns, color: T.nameUnder }, 'center'); ctx.restore();
        text(ctx, name, 540, ny, { ...nf, size: ns, color: linear(ctx, 0, ny - ns * 0.8, 0, ny + 6, T.name) }, 'center');
        const sub = `${d.species} · ${d.color ? t.color : t.tier} · ${d.personality || 'zatím tajemství'}`.toUpperCase();
        const sf = F(T.fonts.head, 22, T.sub, { weight: 700, spacing: 3 });
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.8)', 8); text(ctx, sub, 540, ny + 44, { ...sf, size: fitSize(ctx, sub, sf, 900, 13) }, 'center'); ctx.restore();
        // Dva panely: vlastnosti a talent s oborem
        const y0 = 1062;
        const ph = 362;
        const pan = (px, pw) => {
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.45)', 26); rrect(ctx, px, y0, pw, ph, 22, T.panel); ctx.restore();
            rrect(ctx, px + 1, y0 + 1, pw - 2, ph - 2, 21, null, T.stroke, 2.5);
            rrect(ctx, px + 8, y0 + 8, pw - 16, ph - 16, 15, null, T.stroke2 || 'rgba(255,255,255,.18)', 1.2);
        };
        pan(92, 424); pan(530, 458);
        const hf = F(T.fonts.head, 20, T.head, { weight: 700, spacing: 5 });
        text(ctx, 'VLASTNOSTI', 304 + 2.5, y0 + 40, hf, 'center');
        text(ctx, 'TALENT A OBOR', 759 + 2.5, y0 + 40, hf, 'center');
        TRAIT_ORDER.forEach((tr, k) => {
            const ry = y0 + 56 + k * 74;
            text(ctx, TRAIT_NAMES[tr].toUpperCase(), 118, ry + 46, { ...F(T.fonts.body, 25, T.ink, { weight: 700 }), size: fitSize(ctx, TRAIT_NAMES[tr].toUpperCase(), F(T.fonts.body, 25, T.ink, { weight: 700 }), 152, 16) });
            for (let q = 0; q < 5; q++) (typeof T.pip === 'function' ? T.pip : PIPS[T.pip])(ctx, 300 + q * 42, ry + 38, q < d.traits[tr], T.pipColors[tr]);
            if (k < 3) { ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = T.stroke; ctx.fillRect(118, ry + 72, 372, 1.5); ctx.restore(); }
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

    // ---------- Styl 31: Kosmická mlhovina (temný kovový rám se zářícími souhvězdími, spirální galaxie) ----------
    // Galaxie v podkladu má jádro asi v 44 % šířky a 27 % výšky (vrstva .hn-live-nebula se nad ním pomalu otáčí)
    const GALAXY = [475, 412];
    const NEBULA_STARS = [[64, 300], [1016, 380], [60, 860], [1018, 1000], [300, 52], [800, 50], [420, 1468], [700, 1466], [150, 250], [920, 720], [230, 640], [860, 300]];
    const sceneNebula = (ctx, live) => {
        glow(ctx, GALAXY[0], GALAXY[1], 230, 'rgba(255,236,200,.45)');
        glow(ctx, 540, 590, 380, 'rgba(110,90,255,.22)');
        if (live) return;
        // Ve sdíleném PNG ramena galaxie zjasní a souhvězdí v rámu se rozzáří
        ctx.save(); ctx.translate(GALAXY[0], GALAXY[1]); ctx.rotate(-0.5); ctx.scale(1, 0.42); ctx.globalCompositeOperation = 'screen';
        for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 60; k++) { const a = arm * Math.PI + k * 0.11; const r = 20 + k * 5.2; ctx.globalAlpha = 0.5 * (1 - k / 60); ctx.fillStyle = k % 3 ? '#b9a8ff' : '#ffd9f0'; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3 + (1 - k / 60) * 4, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        for (const [sx, sy] of NEBULA_STARS) sparkle(ctx, sx, sy, 16, '#ffffff', 'rgba(140,210,255,.95)');
    };

    // ---------- Styl 32: Zrcadlový labyrint (stříbrný rám, nekonečné odrazy) ----------
    const sceneMirror = (ctx, live) => {
        glow(ctx, 540, 560, 420, 'rgba(200,190,255,.35)');
        // Odrazy tvora mizející do dálky: zmenšující se stříbrné rámy kolem středu
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (let k = 0; k < 6; k++) { const w = 760 - k * 110; const h = 900 - k * 130; ctx.globalAlpha = 0.28 - k * 0.04; ctx.strokeStyle = '#eef2ff'; ctx.lineWidth = 4 - k * 0.5; roundRect(ctx, 540 - w / 2, 560 - h / 2, w, h, 30 - k * 4); ctx.stroke(); }
        ctx.restore();
        if (live) return;
        // Ve sdíleném PNG šikmý odlesk přes zrcadla
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.translate(300, 0); ctx.rotate(0.38);
        fill(ctx, linear(ctx, -120, 0, 120, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.42)'], [1, 'rgba(255,255,255,0)']]), -120, -200, 240, 1900);
        ctx.restore();
        for (const [sx, sy, sz] of [[120, 160, 22], [960, 220, 18], [880, 760, 14], [190, 820, 16]]) sparkle(ctx, sx, sy, sz, '#ffffff', 'rgba(200,210,255,.95)');
    };

    // ---------- Styl 33: Bouřkové nebe (vrchol skály nad mraky, blesky, kované stříbro s krystaly) ----------
    const sceneStorm = (ctx, live) => {
        glow(ctx, 540, 560, 360, 'rgba(150,120,255,.28)');
        if (live) return;
        // Ve sdíleném PNG blesky v podkladu právě zazáří (rozsvícené mraky kolem nich)
        glow(ctx, 250, 400, 300, 'rgba(200,190,255,.35)');
        glow(ctx, 860, 430, 260, 'rgba(170,200,255,.3)');
        for (const [sx, sy, sz] of [[86, 96, 24], [994, 96, 24], [86, 1416, 24], [994, 1416, 24]]) sparkle(ctx, sx, sy, sz, '#ffffff', 'rgba(120,180,255,1)');
    };

    // ---------- Styl 34: Duhový vodopád (skála pod vodopádem, duha, rám z mechu, květin a perel) ----------
    const sceneFalls = (ctx, live) => {
        glow(ctx, 540, 560, 360, 'rgba(255,255,255,.3)');
        if (live) return;
        // Ve sdíleném PNG jiskřivé kapky v duze a ve vodní tříšti
        for (const [sx, sy, sz] of [[180, 470, 14], [300, 300, 12], [540, 230, 16], [780, 300, 12], [900, 470, 14], [640, 700, 10], [420, 760, 11], [700, 120, 9]]) sparkle(ctx, sx, sy, sz, '#ffffff', 'rgba(170,240,255,.95)');
    };

    // ---------- Styl 35: Strom života (zlatý strom, kořeny a větve tvoří rám, drahokamy místo plodů) ----------
    const sceneTree = (ctx, live) => {
        glow(ctx, 540, 560, 420, 'rgba(255,226,140,.38)');
        if (live) return;
        // Ve sdíleném PNG drahokamy zazáří a listí se zatřpytí
        for (const [gx, gy, c] of [[80, 92, 'rgba(255,80,80,.7)'], [1000, 92, 'rgba(80,255,140,.7)'], [80, 1420, 'rgba(90,140,255,.7)'], [1000, 1420, 'rgba(200,110,255,.7)']]) glow(ctx, gx, gy, 80, c);
        for (const [sx, sy, sz] of [[250, 170, 14], [400, 110, 12], [690, 110, 12], [840, 170, 14], [170, 380, 12], [910, 380, 12], [330, 250, 10], [760, 250, 10]]) sparkle(ctx, sx, sy, sz, '#fffbe0', 'rgba(255,214,110,1)');
    };

    const TRAITS_NEON = { m: '#7fd1ff', o: '#ff8fc4', h: '#ffe07a', p: '#8fffcf' };
    const STYLES = {
        mlhovina: {
            name: 'Kosmická mlhovina', fonts: ['chakraBold', 'comfortaa'], live: 'nebula', assets: { bg: 'icons/karty/mega-mlhovina.webp' },
            draw: drawMega({
                bg: [[0, '#04030f'], [0.5, '#0d0a2e'], [1, '#03020a']], scene: sceneNebula, shade: 'rgba(2,3,14,.72)',
                creature: { y: 320, size: 500, halo: 'rgba(150,180,255,.35)', glow: 'rgba(150,200,255,.75)' },
                fonts: { tag: 'chakraBold', name: 'chakraBold', head: 'chakraBold', body: 'comfortaa', italic: 'comfortaa' }, nameSize: 104, nameSpacing: 4,
                name: [[0, '#ffffff'], [0.45, '#bfe6ff'], [0.75, '#9b8cff'], [1, '#ff9be0']], nameUnder: '#0b0a30', nameShadow: 'rgba(120,170,255,.9)', sub: '#cfe2ff',
                panel: 'rgba(6,8,28,.8)', stroke: 'rgba(140,200,255,.7)', head: '#9fd6ff', ink: '#eef4ff', ink2: '#b9c6ee', pip: 'star', pipColors: TRAITS_NEON
            }, 'mlhovina')
        },
        zrcadla: {
            name: 'Zrcadlový labyrint', fonts: ['playfair', 'playfairItalic'], live: 'mirror', assets: { bg: 'icons/karty/mega-zrcadla.webp' },
            draw: drawMega({
                bg: [[0, '#dfe3f0'], [0.5, '#aab1c8'], [1, '#3a3f52']], scene: sceneMirror, shade: 'rgba(22,24,40,.62)',
                creature: { y: 330, size: 500, halo: 'rgba(255,255,255,.4)', glow: 'rgba(190,200,255,.9)' },
                fonts: { tag: 'playfair', name: 'playfair', head: 'playfair', body: 'playfair', italic: 'playfairItalic' }, nameSize: 100, nameWeight: 900, nameSpacing: 3,
                name: [[0, '#ffffff'], [0.35, '#e3e7f4'], [0.55, '#8d95ad'], [0.75, '#f6f8ff'], [1, '#b4bbd0']], nameUnder: '#1a1c2a', nameShadow: 'rgba(10,12,30,.9)', sub: '#eef1ff',
                panel: 'rgba(24,27,44,.82)', stroke: 'rgba(232,236,255,.85)', head: '#e6e9ff', ink: '#f6f7ff', ink2: '#c7cbe0', pip: 'diamond', pipColors: { m: '#b9c6ff', o: '#ffc1d8', h: '#fff1b0', p: '#c1ffe6' }
            }, 'zrcadla')
        },
        bourka: {
            name: 'Bouřkové nebe', fonts: ['bebas', 'oswald', 'rubik'], live: 'storm', assets: { bg: 'icons/karty/mega-bourka.webp' },
            draw: drawMega({
                bg: [[0, '#0b0d26'], [0.55, '#1c1a44'], [1, '#07081a']], scene: sceneStorm, shade: 'rgba(5,6,20,.7)',
                creature: { y: 470, size: 470, halo: 'rgba(160,140,255,.3)', glow: 'rgba(170,160,255,.85)', ground: true },
                fonts: { tag: 'oswald', name: 'bebas', head: 'oswald', body: 'rubik', italic: 'rubik' }, nameSize: 128, nameSpacing: 6, nameY: 1000,
                name: [[0, '#ffffff'], [0.5, '#c9d8ff'], [1, '#9c86ff']], nameUnder: '#0a0820', nameShadow: 'rgba(150,140,255,.95)', sub: '#d8d2ff',
                panel: 'rgba(8,10,28,.82)', stroke: 'rgba(180,165,255,.75)', head: '#c9b8ff', ink: '#f1efff', ink2: '#bdb7e2', pip: 'bolt', pipColors: { m: '#8fc0ff', o: '#c79bff', h: '#fff07a', p: '#8ffff0' }
            }, 'bourka')
        },
        vodopad: {
            name: 'Duhový vodopád', fonts: ['fredoka', 'dancing'], live: 'falls', assets: { bg: 'icons/karty/mega-vodopad.webp' },
            draw: drawMega({
                bg: [[0, '#8fd8ff'], [0.5, '#2f9e95'], [1, '#0c3b3c']], scene: sceneFalls, shade: 'rgba(3,40,44,.72)',
                creature: { y: 455, size: 470, halo: 'rgba(255,255,255,.35)', glow: 'rgba(255,255,255,.85)', ground: true },
                fonts: { tag: 'fredoka', name: 'dancing', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, nameSize: 118, nameSpacing: 0, upper: false,
                name: [[0, '#ffe3ef'], [0.3, '#fff6c8'], [0.6, '#d8fff0'], [1, '#d6ecff']], nameUnder: '#0d3a40', nameShadow: 'rgba(0,30,40,.9)', sub: '#e8fffb',
                panel: 'rgba(6,46,54,.8)', stroke: 'rgba(255,236,246,.85)', head: '#ffd9ea', ink: '#f4fffd', ink2: '#bfe6e2', pip: 'pearl', pipColors: { m: '#d9e6ff', o: '#ffd0e2', h: '#fff1c4', p: '#d4ffe9' }
            }, 'vodopad')
        },
        strom: {
            name: 'Strom života', fonts: ['cinzelDeco', 'cinzel', 'cormorant', 'cormorantItalic'], live: 'tree', assets: { bg: 'icons/karty/mega-strom.webp' },
            draw: drawMega({
                bg: [[0, '#3a2a06'], [0.5, '#1d3416'], [1, '#0b1608']], scene: sceneTree, shade: 'rgba(14,22,8,.74)',
                creature: { y: 330, size: 500, halo: 'rgba(255,230,150,.4)', glow: 'rgba(255,214,110,.85)' },
                fonts: { tag: 'cinzel', name: 'cinzelDeco', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic' }, nameSize: 92, nameWeight: 900, nameSpacing: 3,
                name: [[0, '#fffbe6'], [0.35, '#ffe08a'], [0.6, '#e0a23a'], [0.8, '#fff1b8'], [1, '#b97a1c']], nameUnder: '#3a2404', nameShadow: 'rgba(255,200,110,.75)', sub: '#ffeec4',
                panel: 'rgba(16,26,10,.82)', stroke: 'rgba(255,214,120,.8)', head: '#ffd98a', ink: '#fff8e6', ink2: '#e4d6b0', pip: 'gem', pipColors: { m: '#5f8cff', o: '#ff4f6a', h: '#ffd24a', p: '#3fe08c' }
            }, 'strom')
        }
    };
    C.addStyles(STYLES);
    // Společná kostra pro další Mega vzácné styly (nest-card-mega-dalsi.js): T.pip může být i vlastní funkce značky
    C.MEGA_KIT = { drawMega, PIPS, glow };
})(typeof self !== 'undefined' ? self : this);
