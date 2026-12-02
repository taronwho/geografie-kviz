// Vaječné styly sběratelské karty 36–45 (docs/SOVICKA.md oddíl 30, přání hráče 1. 12. 2026): karty vzácných vajec mají vlastní styly
// s různými hnízdy. Vzácnosti jsou v jediné tabulce EGG_STYLE_TIER (nest-cards.js), od Obyčejné po Legendární po dvou. Pět stylů kreslí
// jen kód na plátně 1080 × 1512 (Mechové hnízdo, Slaměné hnízdo v dubu, Sněžné hnízdo, Pouštní hnízdo, Rákosové hnízdo u rybníka),
// pět vzácnějších má malovaný podklad z ElevenLabs (icons/karty/vejce-<id>.webp, prompty docs/OBRAZKY.md oddíl 60, načte se líně, ne
// v předem ukládaných souborech sw.js): Vánoční krmítko, Skalní orlí hnízdo, Hnízdo v pralese, Hvězdné hnízdo a Zlaté legendární hnízdo.
// Bez načteného podkladu (chyba sítě) zůstane přechod v barvách stylu. Vejce (přebarvené jako ve hře) sedí uprostřed
// v hnízdě, dole na panelu jméno vejce, vzácnost vejce, odkdy leží v hnízdě, popis a po vylíhnutí, kdo se z něj vylíhl.
(function (root) {
    'use strict';
    const C = root && root.MudrlantNestCard;
    if (!C) return;
    const { W, H, fam, text, textWidth, fitSize, paragraph, roundRect, sparkle, shadow, linear, radial, rng, seedOf, textsOf } = C.helpers;
    const Cards = root.MudrlantNestCards;
    const F = (key, size, color, extra = {}) => {
        const def = C.FONTS[key];
        const fb = /dancing|kalam|patrick/i.test(key) ? 'hand' : /bebas|oswald|fredoka|comfortaa|chakra|rubik|baloo|lilita/i.test(key) ? 'sans' : 'serif';
        return { family: fam(key, fb), weight: Number(String(def.weight).split(' ')[0]) || 400, style: def.style, size, color, ...extra };
    };
    const fill = (ctx, style, x = 0, y = 0, w = W, h = H) => { ctx.fillStyle = style; ctx.fillRect(x, y, w, h); };
    const rrect = (ctx, x, y, w, h, r, fillStyle, stroke = null, lw = 2) => { roundRect(ctx, x, y, w, h, r); if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
    const glow = (ctx, x, y, r, color, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; fill(ctx, radial(ctx, x, y, 0, r, [[0, color], [1, 'rgba(0,0,0,0)']]), x - r, y - r, r * 2, r * 2); ctx.restore(); };
    const ellipse = (ctx, x, y, rx, ry, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
    const tierOf = (style) => (Cards ? Cards.tierOf(style) : 'obycejna');
    const tierColor = (style) => { const t = Cards && Cards.TIERS.find(x => x.id === tierOf(style)); return t ? t.color : '#eef2f6'; };
    const tierName = (style) => (Cards ? Cards.tierName(tierOf(style)) : '');

    // Hnízdo (dno hnízda, kde vejce sedí): střed vodorovně, NEST_Y = spodek vejce; vejce v obrázku 512 × 512 končí v 90,6 % výšky
    // a je široké asi 62 % obrázku. Malované podklady mají hnízdo jinde: T.nest { x, y, rx, ry } = miska hnízda v podkladu
    // (střed a poloosy otvoru, změřené na icons/karty/vejce-<id>.webp), vejce se usadí do ní a velikostí se jí přizpůsobí.
    const NEST_Y = 905;
    const EGG = 470;
    const eggPlace = (T) => {
        const n = T.nest;
        if (!n) return { cx: 540, ny: NEST_Y, egg: EGG };
        const egg = Math.min(EGG, Math.round(n.rx * 2.72));
        return { cx: n.x, ny: Math.round(n.y + n.ry * (n.sink || 1.5)), egg };
    };
    // Přední okraj malované misky přes spodek vejce: podklad znovu jen pod přední hranou otvoru (pod spodní půlí elipsy misky),
    // aby vejce sedělo v hnízdě, ne před ním; záře se dokreslí stejně jako pod vejcem, ať na hraně nevznikne šev
    const paintRim = (ctx, T, A, P) => {
        const n = T.nest;
        if (!n || !A.bg) return;
        const ry = n.ry * (n.lip || 1);
        ctx.save();
        ctx.beginPath(); ctx.rect(n.x - n.rx - 60, n.y, n.rx * 2 + 120, H - n.y);
        ctx.moveTo(n.x + n.rx, n.y); ctx.ellipse(n.x, n.y, n.rx, ry, 0, 0, Math.PI, false); ctx.closePath();
        ctx.clip('evenodd');
        ctx.drawImage(A.bg, 0, 0, W, H);
        glow(ctx, P.cx, P.ny - P.egg * 0.45, P.egg * 0.75, T.halo, 0.95);
        ctx.restore();
    };

    // ---------- Společná kostra karty vejce ----------
    // T: paint(ctx, d, A) pozadí a rám (kód), nebo bg (záložní přechod) a asset podkladu; back(ctx) a front(ctx) hnízdo za vejcem
    // a před ním (jen kreslené styly); halo (záře za vejcem), panel, stroke, ink, ink2, accent, fonts { name, head, body, italic }
    const drawEggCard = (T, style) => (ctx, d, A) => {
        const t = textsOf(d);
        if (T.paint) T.paint(ctx, d, A);
        else { fill(ctx, linear(ctx, 0, 0, 0, H, T.bg)); if (A.bg) ctx.drawImage(A.bg, 0, 0, W, H); }
        const P = eggPlace(T);
        glow(ctx, P.cx, P.ny - P.egg * 0.45, P.egg * 0.75, T.halo, 0.95);
        if (T.back) T.back(ctx);
        // Stín pod vejcem (na podkladu i v kresleném hnízdě)
        ctx.save(); ctx.globalAlpha = 0.5; ellipse(ctx, P.cx, P.ny - 6, P.egg * 0.3, P.egg * 0.06, 'rgba(0,0,0,.55)'); ctx.restore();
        const box = { x: P.cx - P.egg / 2, y: P.ny - P.egg * 0.906 };
        if (A.body) {
            ctx.save(); shadow(ctx, T.eggGlow || 'rgba(255,255,255,.5)', 40); ctx.drawImage(A.body, box.x, box.y, P.egg, P.egg); ctx.restore();
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.3)', 14, 0, 8); ctx.drawImage(A.body, box.x, box.y, P.egg, P.egg); ctx.restore();
        }
        paintRim(ctx, T, A, P);
        if (T.front) T.front(ctx);
        if (T.after) T.after(ctx);
        // Štítek vzácnosti stylu nahoře (barva vzácnosti, tmavé písmo)
        const tag = tierName(style).toUpperCase();
        const tf = F(T.fonts.head, 24, '#1b1b22', { weight: 700, spacing: 5 });
        const tw = textWidth(ctx, tag, tf) + 64;
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.35)', 14, 0, 4); rrect(ctx, 540 - tw / 2, 86, tw, 50, 25, tierColor(style)); ctx.restore();
        rrect(ctx, 540 - tw / 2 + 2, 88, tw - 4, 46, 23, null, 'rgba(255,255,255,.8)', 2);
        text(ctx, tag, 540 + 2.5, 120, tf, 'center');
        // Panel s texty (spodní část karty)
        const py = 968;
        const ph = 462;
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.35)', 26, 0, 8); rrect(ctx, 80, py, 920, ph, 30, T.panel); ctx.restore();
        rrect(ctx, 81.5, py + 1.5, 917, ph - 3, 28.5, null, T.stroke, 3);
        rrect(ctx, 92, py + 12, 896, ph - 24, 20, null, T.stroke2 || 'rgba(255,255,255,.2)', 1.2);
        const name = String(d.name);
        const nf = F(T.fonts.name, T.nameSize || 84, T.ink, { weight: T.nameWeight || 700, spacing: T.nameSpacing || 0 });
        text(ctx, name, 540, py + 92, { ...nf, size: fitSize(ctx, name, nf, 840, 40) }, 'center');
        const sub = `${d.tierWord || t.tier} · ${t.hatchedWord} ${t.date}`.toUpperCase();
        const sf = F(T.fonts.head, 25, T.accent, { weight: 700, spacing: 3 });
        text(ctx, sub, 540, py + 140, { ...sf, size: fitSize(ctx, sub, sf, 840, 14) }, 'center');
        // Ozdobná linka s kosočtvercem
        ctx.save(); ctx.strokeStyle = T.stroke; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.moveTo(220, py + 166); ctx.lineTo(520, py + 166); ctx.moveTo(560, py + 166); ctx.lineTo(860, py + 166); ctx.stroke();
        ctx.fillStyle = T.stroke; ctx.beginPath(); ctx.moveTo(540, py + 156); ctx.lineTo(550, py + 166); ctx.lineTo(540, py + 176); ctx.lineTo(530, py + 166); ctx.closePath(); ctx.fill();
        ctx.restore();
        paragraph(ctx, d.fact || '', 130, py + 190, F(T.fonts.italic, 33, T.ink2, { weight: 500 }), 820, 118, 1.22, 20, 'center');
        const note = t.note || '';
        const of = F(T.fonts.body, 34, T.ink, { weight: 700 });
        text(ctx, note, 540, py + 360, { ...of, size: fitSize(ctx, note, of, 820, 18) }, 'center');
        const foot = `${C.CARD_STYLES[style] ? C.CARD_STYLES[style].name : ''} · č. ${d.serial}`;
        const ff = F(T.fonts.body, 22, T.ink2, { weight: 600, spacing: 1 });
        text(ctx, foot, 540, py + 420, { ...ff, size: fitSize(ctx, foot, ff, 820, 13) }, 'center');
    };

    // ---------- Kreslené hnízdo: dno za vejcem a okraj před ním z tahů (sláma, mech, rákos, sníh) ----------
    // colors = barvy tahů, cup = barva dna, rim = výška okraje
    const strokesNest = (colors, cup, { width = 300, rim = 70, seed = 'hnizdo', lw = 6, count = 260 } = {}) => {
        const back = (ctx) => {
            ellipse(ctx, 540, NEST_Y + 6, width, rim * 0.9, cup);
            const r = rng(seedOf(`${seed}|zadni`));
            ctx.save(); ctx.lineCap = 'round';
            for (let k = 0; k < count * 0.4; k++) {
                const a = Math.PI + r() * Math.PI;
                const x = 540 + Math.cos(a) * width * (0.75 + r() * 0.25);
                const y = NEST_Y + 6 + Math.sin(a) * rim * (0.7 + r() * 0.3);
                ctx.strokeStyle = colors[k % colors.length]; ctx.lineWidth = lw * (0.6 + r() * 0.7);
                ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (r() - 0.5) * 80, y - 10 - r() * 20, x + (r() - 0.5) * 120, y + (r() - 0.5) * 16); ctx.stroke();
            }
            ctx.restore();
        };
        const front = (ctx) => {
            const r = rng(seedOf(`${seed}|predni`));
            ctx.save();
            ctx.beginPath(); ctx.ellipse(540, NEST_Y + 6, width, rim * 1.9, 0, 0, Math.PI); ctx.lineTo(540 - width, NEST_Y - 14); ctx.closePath();
            ctx.fillStyle = cup; ctx.fill();
            ctx.lineCap = 'round';
            for (let k = 0; k < count; k++) {
                const a = r() * Math.PI;
                const rr = 0.55 + r() * 0.45;
                const x = 540 + Math.cos(a) * width * rr;
                const y = NEST_Y + Math.sin(a) * rim * 1.7 * rr - 6;
                ctx.strokeStyle = colors[k % colors.length]; ctx.lineWidth = lw * (0.5 + r() * 0.8);
                ctx.beginPath(); ctx.moveTo(x - 50 - r() * 40, y + (r() - 0.5) * 20); ctx.quadraticCurveTo(x, y - 18 - r() * 14, x + 50 + r() * 40, y + (r() - 0.5) * 20); ctx.stroke();
            }
            ctx.restore();
        };
        return { back, front };
    };
    // Rám po okrajích karty (pás barvy s vnitřní linkou)
    const frame = (ctx, band, line, width = 34, r = 40) => {
        ctx.save();
        // Vnější obdélník a vnitřní zaoblený otvor v jedné cestě (roundRect by cestu začal znovu), vyplní se jen pás mezi nimi
        const x0 = width; const y0 = width; const x1 = W - width; const y1 = H - width;
        ctx.beginPath(); ctx.rect(0, 0, W, H);
        ctx.moveTo(x0 + r, y0); ctx.arcTo(x1, y0, x1, y1, r); ctx.arcTo(x1, y1, x0, y1, r); ctx.arcTo(x0, y1, x0, y0, r); ctx.arcTo(x0, y0, x1, y0, r); ctx.closePath();
        ctx.fillStyle = band; ctx.fill('evenodd');
        ctx.restore();
        rrect(ctx, width + 6, width + 6, W - 2 * width - 12, H - 2 * width - 12, r - 6, null, line, 3);
    };
    const leaf = (ctx, x, y, len, angle, color, vein = 'rgba(255,255,255,.35)') => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
        ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0); ctx.fill();
        ctx.strokeStyle = vein; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
        ctx.restore();
    };
    // Kapradí: stonek a lístky po obou stranách
    const fern = (ctx, x, y, len, angle, color) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
        ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.08, len, 0); ctx.stroke();
        for (let k = 1; k < 12; k++) { const at = len * k / 12; const s = (1 - k / 12) * len * 0.22 + 8; leaf(ctx, at, -2, s, -1.1, color, 'rgba(0,0,0,0)'); leaf(ctx, at, 2, s, 1.1, color, 'rgba(0,0,0,0)'); }
        ctx.restore();
    };
    const snowflake = (ctx, x, y, r, color, lw = 3) => {
        ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.moveTo(0, -r * 0.55); ctx.lineTo(-r * 0.22, -r * 0.75); ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.22, -r * 0.75); ctx.stroke();
        }
        ctx.restore();
    };

    // ---------- Styl 36: Mechové hnízdo (Obyčejná): zelený les v ranním světle, kapradí v rozích, mechový polštář ----------
    const mossNest = strokesNest(['#4e7d2e', '#6f9e3a', '#3c6623', '#8bbf4a', '#5d8a33'], '#3f5f22', { seed: 'mech', lw: 9, count: 300 });
    const paintMoss = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#eaf5d6'], [0.45, '#b9d99a'], [1, '#5f8f45']]));
        const r = rng(seedOf('mech|svetla'));
        for (let k = 0; k < 26; k++) glow(ctx, 60 + r() * 960, 60 + r() * 820, 30 + r() * 70, 'rgba(255,255,220,.65)', 0.5 + r() * 0.4);
        // Kmeny stromů v mlze
        ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#2f4a22';
        for (const [x, w] of [[150, 70], [330, 40], [760, 55], [930, 80]]) ctx.fillRect(x, 0, w, 980);
        ctx.restore();
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#3f6a26'], [0.5, '#5c8a35'], [1, '#2f5320']]), 'rgba(230,245,200,.85)');
        for (const [x, y, a] of [[40, 70, 0.6], [1040, 70, Math.PI - 0.6], [40, 1450, -0.6], [1040, 1450, Math.PI + 0.6]]) { fern(ctx, x, y, 230, a, '#2f5a1f'); fern(ctx, x, y, 170, a + 0.35 * Math.sign(Math.cos(a)), '#4f8a2c'); }
        // Kapky rosy
        for (const [x, y] of [[180, 300], [880, 260], [230, 760], [850, 700]]) sparkle(ctx, x, y, 14, '#ffffff', 'rgba(200,255,200,.9)');
    };

    // ---------- Styl 37: Slaměné hnízdo v dubu (Obyčejná): kůra dubu, listy a žaludy, zlaté světlo ----------
    const strawNest = strokesNest(['#e3c46a', '#c9a24a', '#f1dc8e', '#b8893a', '#d9b45b'], '#7a5526', { seed: 'slama', lw: 5, count: 380 });
    const acorn = (ctx, x, y, s) => {
        ctx.save(); ctx.translate(x, y);
        ellipse(ctx, 0, s * 0.35, s * 0.42, s * 0.55, '#b5772f');
        ctx.fillStyle = '#6b4a22'; ctx.beginPath(); ctx.ellipse(0, -s * 0.05, s * 0.5, s * 0.28, 0, Math.PI, 0); ctx.lineTo(s * 0.5, s * 0.05); ctx.lineTo(-s * 0.5, s * 0.05); ctx.fill();
        ctx.strokeStyle = '#4a3216'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -s * 0.3); ctx.lineTo(s * 0.08, -s * 0.5); ctx.stroke();
        ctx.restore();
    };
    const oakLeaf = (ctx, x, y, s, angle, color) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, 0);
        for (let k = 0; k <= 6; k++) { const at = s * k / 6; const w = s * 0.2 * Math.sin(Math.PI * k / 6) + 6; ctx.quadraticCurveTo(at - s / 12, -w * 1.5, at, -w * 0.6); }
        for (let k = 6; k >= 0; k--) { const at = s * k / 6; const w = s * 0.2 * Math.sin(Math.PI * k / 6) + 6; ctx.quadraticCurveTo(at + s / 12, w * 1.5, at, w * 0.6); }
        ctx.fill(); ctx.strokeStyle = 'rgba(40,30,10,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s, 0); ctx.stroke();
        ctx.restore();
    };
    const paintStraw = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#ffe7a6'], [0.5, '#e9b45f'], [1, '#8a5a2c']]));
        glow(ctx, 540, 380, 520, 'rgba(255,250,210,.8)');
        // Dutina v kmeni dubu: tmavší oblouk za hnízdem
        ctx.save(); ctx.fillStyle = 'rgba(70,40,15,.28)'; ctx.beginPath(); ctx.ellipse(540, 760, 380, 470, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        // Kůra po stranách
        const r = rng(seedOf('dub|kura'));
        for (const side of [0, 1]) {
            const x0 = side ? W - 120 : 0;
            fill(ctx, linear(ctx, x0, 0, x0 + 120, 0, side ? [[0, '#6b4524'], [1, '#3e2612']] : [[0, '#3e2612'], [1, '#6b4524']]), x0, 0, 120, H);
            ctx.save(); ctx.strokeStyle = 'rgba(30,15,5,.55)'; ctx.lineWidth = 4;
            for (let k = 0; k < 14; k++) { const x = x0 + 10 + r() * 100; ctx.beginPath(); ctx.moveTo(x, 0); for (let y = 0; y <= H; y += 80) ctx.lineTo(x + (r() - 0.5) * 18, y); ctx.stroke(); }
            ctx.restore();
        }
        frame(ctx, 'rgba(62,38,18,.95)', 'rgba(255,226,150,.85)', 26, 34);
        for (const [x, y, a, c] of [[90, 120, 0.5, '#5f7f2a'], [180, 70, 0.1, '#7a9a36'], [990, 120, Math.PI - 0.5, '#5f7f2a'], [900, 70, Math.PI - 0.1, '#86a83c'], [90, 1400, -0.4, '#a5782a'], [990, 1400, Math.PI + 0.4, '#a5782a']]) oakLeaf(ctx, x, y, 170, a, c);
        acorn(ctx, 210, 150, 50); acorn(ctx, 870, 150, 50); acorn(ctx, 180, 1340, 44); acorn(ctx, 900, 1340, 44);
    };

    // ---------- Styl 38: Sněžné hnízdo (Neobvyklá): zimní noc, vločky, jinovatka v rámu, hnízdo ze sněhu a větviček ----------
    const snowNest = strokesNest(['#ffffff', '#e3f0ff', '#c9def5', '#6b4a33', '#f4f9ff'], '#d7e6f6', { seed: 'snih', lw: 10, count: 240 });
    const paintSnow = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#0c1f4a'], [0.55, '#2b5a9a'], [1, '#bcd6f2']]));
        const r = rng(seedOf('snih|nebe'));
        for (let k = 0; k < 90; k++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; ctx.beginPath(); ctx.arc(r() * W, r() * 700, 1 + r() * 2.5, 0, Math.PI * 2); ctx.fill(); }
        glow(ctx, 820, 230, 140, 'rgba(240,248,255,.8)');
        ellipse(ctx, 820, 230, 62, 62, '#f4f8ff');
        // Zasněžené kopce
        ctx.fillStyle = '#e9f2fc'; ctx.beginPath(); ctx.moveTo(0, 980); ctx.quadraticCurveTo(300, 860, 560, 950); ctx.quadraticCurveTo(820, 1030, W, 900); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
        for (let k = 0; k < 34; k++) snowflake(ctx, 60 + r() * 960, 60 + r() * 900, 8 + r() * 16, `rgba(255,255,255,${0.5 + r() * 0.5})`, 2 + r() * 1.5);
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#dff0ff'], [0.5, '#a9cdf0'], [1, '#e9f5ff']]), 'rgba(255,255,255,.95)', 30, 36);
        // Rampouchy nahoře
        ctx.fillStyle = 'rgba(235,246,255,.95)';
        for (let x = 60; x < W - 40; x += 46) { const h = 26 + ((x * 37) % 50); ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x + 18, 30); ctx.lineTo(x + 9, 30 + h); ctx.closePath(); ctx.fill(); }
        for (const [x, y] of [[70, 70], [1010, 70], [70, 1442], [1010, 1442]]) snowflake(ctx, x, y, 36, '#ffffff', 4);
    };

    // ---------- Styl 39: Pouštní hnízdo (Neobvyklá): duny při západu slunce, kaktusy, hnízdo v písku s oblázky ----------
    const sandNest = strokesNest(['#d9a35e', '#c48a45', '#e8bf7a', '#a8703a'], '#b07a44', { seed: 'pisek', lw: 7, count: 200 });
    const cactus = (ctx, x, y, h, color) => {
        ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round';
        ctx.lineWidth = h * 0.16; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
        ctx.lineWidth = h * 0.11; ctx.beginPath(); ctx.moveTo(x, y - h * 0.45); ctx.lineTo(x - h * 0.28, y - h * 0.45); ctx.lineTo(x - h * 0.28, y - h * 0.75); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y - h * 0.6); ctx.lineTo(x + h * 0.26, y - h * 0.6); ctx.lineTo(x + h * 0.26, y - h * 0.85); ctx.stroke();
        ctx.restore();
    };
    const paintDesert = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#3c2a6e'], [0.3, '#c75a6a'], [0.55, '#f6a04d'], [1, '#e9b872']]));
        glow(ctx, 540, 640, 420, 'rgba(255,220,140,.7)');
        ellipse(ctx, 540, 640, 150, 150, 'rgba(255,214,120,.85)');
        // Vrstvy dun
        for (const [y, c, a] of [[700, '#d98a4e', 60], [800, '#e6a15e', 90], [900, '#efb877', 70]]) {
            ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(300, y - a, 600, y + a, W, y - a * 0.5); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
        }
        cactus(ctx, 190, 900, 260, '#3d4a2a'); cactus(ctx, 900, 880, 200, '#4a5a32'); cactus(ctx, 1000, 760, 110, 'rgba(70,40,60,.6)');
        frame(ctx, '#9a4a26', 'rgba(255,225,170,.9)', 32, 30);
        // Klikatý vzor v rámu
        ctx.save(); ctx.strokeStyle = '#f2c98a'; ctx.lineWidth = 4; ctx.beginPath();
        for (let x = 40; x <= W - 40; x += 40) { ctx.lineTo(x, 22 + ((x / 40) % 2) * 14); }
        ctx.stroke(); ctx.beginPath();
        for (let x = 40; x <= W - 40; x += 40) { ctx.lineTo(x, H - 22 - ((x / 40) % 2) * 14); }
        ctx.stroke(); ctx.restore();
    };
    const desertFront = (ctx) => {
        sandNest.front(ctx);
        // Oblázky na okraji
        const r = rng(seedOf('pisek|oblazky'));
        for (let k = 0; k < 14; k++) { const a = 0.15 + r() * 2.8; ellipse(ctx, 540 + Math.cos(a) * 300 * (0.8 + r() * 0.2), NEST_Y + 10 + Math.sin(a) * 90, 18 + r() * 14, 12 + r() * 8, ['#8f8a80', '#b7ab98', '#6f6a62', '#d1c4ae'][k % 4]); }
    };

    // ---------- Styl 40: Rákosové hnízdo u rybníka (Vzácná): soumrak nad rybníkem, rákos, lekníny, světlušky ----------
    const reedNest = strokesNest(['#8a8a3c', '#a5a050', '#6d6a2c', '#c2b866', '#5c7a3a'], '#4f5a2a', { seed: 'rakos', lw: 5, count: 340 });
    const reed = (ctx, x, y, h, bend) => {
        ctx.save(); ctx.strokeStyle = '#3f5a2a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + bend * 0.5, y - h * 0.5, x + bend, y - h); ctx.stroke();
        ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.ellipse(x + bend * 0.93, y - h * 0.82, 11, 40, bend * 0.004, 0, Math.PI * 2); ctx.fill();
        leaf(ctx, x, y - h * 0.25, h * 0.3, -Math.PI / 2 + bend * 0.004 - 0.2, '#4f7a34', 'rgba(0,0,0,0)');
        ctx.restore();
    };
    const lily = (ctx, x, y, s) => {
        ctx.save(); ctx.fillStyle = '#3f7a46'; ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.35, 0, 0.3, Math.PI * 2); ctx.lineTo(x, y); ctx.fill();
        for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#ffd3e6' : '#ffb4d2'; ctx.save(); ctx.translate(x, y - 8); ctx.rotate(k * Math.PI / 4); ctx.beginPath(); ctx.ellipse(0, -s * 0.22, s * 0.12, s * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        ellipse(ctx, x, y - 8, s * 0.1, s * 0.08, '#ffe27a');
        ctx.restore();
    };
    const paintPond = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#2a2156'], [0.35, '#a0587e'], [0.6, '#f0a878'], [0.62, '#3a6a78'], [1, '#0f2f3a']]));
        // Hladina s odlesky
        ctx.save(); ctx.strokeStyle = 'rgba(255,220,190,.35)'; ctx.lineWidth = 3;
        for (let k = 0; k < 18; k++) { const y = 960 + k * 30; const w = 120 + (k * 53) % 240; const x = 120 + (k * 137) % 760; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke(); }
        ctx.restore();
        const r = rng(seedOf('rakos|rostliny'));
        for (let k = 0; k < 9; k++) reed(ctx, 60 + k * 26 + r() * 10, 1000, 520 + r() * 260, 30 + r() * 50);
        for (let k = 0; k < 9; k++) reed(ctx, W - 60 - k * 26 - r() * 10, 1000, 520 + r() * 260, -30 - r() * 50);
        lily(ctx, 250, 960, 90); lily(ctx, 840, 950, 80);
        for (let k = 0; k < 22; k++) glow(ctx, 120 + r() * 840, 140 + r() * 700, 14 + r() * 12, 'rgba(255,245,150,.95)');
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#1f4a3a'], [0.5, '#2f6a4a'], [1, '#183a2e']]), 'rgba(240,214,140,.95)', 30, 36);
    };

    // ---------- Styly 41–45: malovaný podklad (icons/karty/vejce-<id>.webp); hnízdo je v obrázku, plátno kreslí vejce a texty ----------
    const STYLES = {
        mechove: {
            name: 'Mechové hnízdo', fonts: ['fraunces', 'frauncesItalic'],
            draw: drawEggCard({ paint: paintMoss, back: mossNest.back, front: mossNest.front, halo: 'rgba(255,255,220,.8)', panel: 'rgba(248,246,230,.94)', stroke: '#5d8a35', stroke2: 'rgba(93,138,53,.35)', ink: '#1f3a17', ink2: '#3f5a33', accent: '#4f7a2c', fonts: { name: 'fraunces', head: 'fraunces', body: 'fraunces', italic: 'frauncesItalic' }, nameWeight: 800 }, 'mechove')
        },
        slamene: {
            name: 'Slaměné hnízdo v dubu', fonts: ['oldStd', 'oldStdBold', 'oldStdItalic'],
            draw: drawEggCard({ paint: paintStraw, back: strawNest.back, front: strawNest.front, halo: 'rgba(255,240,190,.85)', panel: 'rgba(252,242,214,.95)', stroke: '#8a5a24', stroke2: 'rgba(138,90,36,.35)', ink: '#3a2410', ink2: '#5e4022', accent: '#8a5a24', fonts: { name: 'oldStdBold', head: 'oldStdBold', body: 'oldStd', italic: 'oldStdItalic' } }, 'slamene')
        },
        snezne: {
            name: 'Sněžné hnízdo', fonts: ['comfortaa'],
            draw: drawEggCard({ paint: paintSnow, back: snowNest.back, front: snowNest.front, halo: 'rgba(220,240,255,.85)', eggGlow: 'rgba(200,230,255,.9)', panel: 'rgba(16,40,82,.82)', stroke: '#cfe6ff', stroke2: 'rgba(207,230,255,.3)', ink: '#f4f9ff', ink2: '#c9def5', accent: '#9fd0ff', fonts: { name: 'comfortaa', head: 'comfortaa', body: 'comfortaa', italic: 'comfortaa' } }, 'snezne')
        },
        poustni: {
            name: 'Pouštní hnízdo', fonts: ['bebas', 'rubik'],
            draw: drawEggCard({ paint: paintDesert, back: sandNest.back, front: desertFront, halo: 'rgba(255,230,160,.8)', panel: 'rgba(250,232,200,.95)', stroke: '#9a4a26', stroke2: 'rgba(154,74,38,.35)', ink: '#4a2210', ink2: '#6e3f22', accent: '#b0522a', fonts: { name: 'bebas', head: 'rubik', body: 'rubik', italic: 'rubik' }, nameSize: 110, nameSpacing: 4, nameWeight: 400 }, 'poustni')
        },
        rakosove: {
            name: 'Rákosové hnízdo u rybníka', fonts: ['playfair', 'playfairItalic'],
            draw: drawEggCard({ paint: paintPond, back: reedNest.back, front: reedNest.front, halo: 'rgba(255,230,200,.7)', panel: 'rgba(10,40,46,.84)', stroke: '#f0d68c', stroke2: 'rgba(240,214,140,.3)', ink: '#f2fff8', ink2: '#bfe2d6', accent: '#f0c88c', fonts: { name: 'playfair', head: 'playfair', body: 'playfair', italic: 'playfairItalic' }, nameWeight: 900 }, 'rakosove')
        },
        krmitko: {
            name: 'Vánoční krmítko', fonts: ['dancing', 'fredoka'], assets: { bg: 'icons/karty/vejce-krmitko.webp' },
            draw: drawEggCard({ nest: { x: 525, y: 830, rx: 150, ry: 35 }, bg: [[0, '#16324a'], [0.55, '#1f4a36'], [1, '#0e2418']], halo: 'rgba(255,220,150,.75)', panel: 'rgba(60,14,18,.84)', stroke: '#f2cf6a', stroke2: 'rgba(242,207,106,.3)', ink: '#fff6e4', ink2: '#f1d9c0', accent: '#ffd98a', fonts: { name: 'dancing', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, nameSize: 96 }, 'krmitko')
        },
        orli: {
            name: 'Skalní orlí hnízdo', fonts: ['oswald', 'rubik'], assets: { bg: 'icons/karty/vejce-orli.webp' },
            draw: drawEggCard({ nest: { x: 530, y: 760, rx: 170, ry: 55 }, bg: [[0, '#9fc4e6'], [0.5, '#7a6a5a'], [1, '#2b2420']], halo: 'rgba(255,240,210,.7)', panel: 'rgba(36,30,26,.84)', stroke: '#e0b874', stroke2: 'rgba(224,184,116,.3)', ink: '#fbf3e6', ink2: '#d9cbb6', accent: '#f0c27a', fonts: { name: 'oswald', head: 'oswald', body: 'rubik', italic: 'rubik' }, nameSize: 92, nameSpacing: 3 }, 'orli')
        },
        prales: {
            name: 'Hnízdo v pralese', fonts: ['lilita', 'fredoka'], assets: { bg: 'icons/karty/vejce-prales.webp' },
            draw: drawEggCard({ nest: { x: 550, y: 845, rx: 135, ry: 35 }, bg: [[0, '#2f8a5a'], [0.5, '#1a5a3a'], [1, '#0a2a1a']], halo: 'rgba(220,255,200,.7)', panel: 'rgba(8,44,28,.84)', stroke: '#ffb3d1', stroke2: 'rgba(255,179,209,.3)', ink: '#f1fff4', ink2: '#c6ead2', accent: '#ffc6dd', fonts: { name: 'lilita', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, nameSize: 90, nameWeight: 400 }, 'prales')
        },
        hvezdne: {
            name: 'Hvězdné hnízdo', fonts: ['cinzelDeco', 'cinzel', 'cormorantItalic'], assets: { bg: 'icons/karty/vejce-hvezdne.webp' },
            draw: drawEggCard({ nest: { x: 550, y: 740, rx: 150, ry: 50 }, bg: [[0, '#0b1030'], [0.5, '#1b1a55'], [1, '#05061a']], halo: 'rgba(180,200,255,.75)', eggGlow: 'rgba(170,200,255,.95)', panel: 'rgba(8,10,34,.84)', stroke: '#c9d6ff', stroke2: 'rgba(201,214,255,.3)', ink: '#f3f5ff', ink2: '#c3c9ee', accent: '#ffe08a', fonts: { name: 'cinzelDeco', head: 'cinzel', body: 'cinzel', italic: 'cormorantItalic' }, nameSize: 74, nameWeight: 900, after: (ctx) => { for (const [x, y, s] of [[150, 220, 18], [930, 260, 16], [250, 760, 12], [840, 720, 14]]) sparkle(ctx, x, y, s, '#ffffff', 'rgba(160,190,255,.95)'); } }, 'hvezdne')
        },
        zlate: {
            name: 'Zlaté legendární hnízdo', fonts: ['cinzelDeco', 'cinzel', 'cormorantItalic'], assets: { bg: 'icons/karty/vejce-zlate.webp' },
            draw: drawEggCard({ nest: { x: 535, y: 730, rx: 200, ry: 45 }, bg: [[0, '#fff1b8'], [0.45, '#d9a23a'], [1, '#5a3a0a']], halo: 'rgba(255,236,160,.9)', eggGlow: 'rgba(255,214,110,.95)', panel: 'rgba(52,32,6,.86)', stroke: '#ffd66e', stroke2: 'rgba(255,214,110,.35)', ink: '#fff8e2', ink2: '#ecd9a8', accent: '#ffd66e', fonts: { name: 'cinzelDeco', head: 'cinzel', body: 'cinzel', italic: 'cormorantItalic' }, nameSize: 74, nameWeight: 900, after: (ctx) => { for (const [x, y, s] of [[170, 240, 20], [910, 240, 18], [230, 800, 14], [850, 780, 16]]) sparkle(ctx, x, y, s, '#fffbe0', 'rgba(255,214,110,1)'); } }, 'zlate')
        }
    };
    C.addStyles(STYLES);
})(typeof self !== 'undefined' ? self : this);
