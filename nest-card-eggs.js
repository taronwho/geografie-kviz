// Vaječné styly sběratelské karty 36–45 a 86–103 (docs/SOVICKA.md oddíl 30, přání hráče 1. 12. a 6. 12. 2026): karty vzácných vajec
// mají vlastní styly s různými hnízdy. Vzácnosti jsou v jediné tabulce EGG_STYLE_TIER (nest-cards.js): Obyčejná až Legendární po čtyřech,
// Extrémně, Neuvěřitelně, Mega vzácná a Luxusní po dvou (popis 86–103 níže). Z původních deseti pět kreslí
// jen kód na plátně 1080 × 1512 (Mechové hnízdo, Slaměné hnízdo v dubu, Sněžné hnízdo, Pouštní hnízdo, Rákosové hnízdo u rybníka),
// pět vzácnějších má malovaný podklad z ElevenLabs (icons/karty/vejce-<id>.webp, prompty docs/OBRAZKY.md oddíl 60, načte se líně, ne
// v předem ukládaných souborech sw.js): Vánoční krmítko, Skalní orlí hnízdo, Hnízdo v pralese, Hvězdné hnízdo a Zlaté legendární hnízdo.
// Stejný malovaný podklad mají od 6. 12. 2026 i obě Mega vzácné a obě Luxusní (100–103, prompty oddíl 67).
// Bez načteného podkladu (chyba sítě) zůstane přechod v barvách stylu (100–103 kreslené pozadí). Vejce (přebarvené jako ve hře) sedí uprostřed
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
        if (T.overBg) T.overBg(ctx);
        glow(ctx, P.cx, P.ny - P.egg * 0.45, P.egg * 0.75, T.halo, 0.95);
        ctx.restore();
    };

    // ---------- Společná kostra karty vejce ----------
    // T: paint(ctx, d, A) pozadí a rám (kód), nebo bg (záložní přechod) a asset podkladu; back(ctx) a front(ctx) hnízdo za vejcem
    // a před ním (jen kreslené styly); nest (miska malovaného podkladu) a overBg(ctx) ozdoby přes podklad (luxusní vlasový rám);
    // halo (záře za vejcem), panel, stroke, ink, ink2, accent, fonts { name, head, body, italic }
    // live = náhled v okně u stylů s živou vrstvou (T.live): jiskry nekreslí plátno, ale vrstva nad ním (nest-cards-ui.js LIVE)
    // draw.egg = kde na kartě vejce sedí (Karetní duel podle toho kreslí praskliny a skořápky, duel-karta-alba-ui.js eggAt)
    const drawEggCard = (T, style) => Object.assign(paintEggCard(T, style), { egg: eggPlace(T) });
    const paintEggCard = (T, style) => (ctx, d, A, live = false) => {
        const t = textsOf(d);
        // Malovaný podklad (T.nest a načtený A.bg): hnízdo je v obrázku, kreslené hnízdo (back, front) se vynechá a T.overBg
        // dokreslí jen ozdoby přes obrázek (luxusní vlasový rám). Styly s kresleným záložním pozadím (T.paint) bez načteného
        // podkladu kreslí celé kreslené pozadí i hnízdo a vejce sedí jako u kreslených stylů (miska T.nest platí jen pro obrázek).
        const painted = !!(T.nest && A.bg);
        if (painted && T.paint) { ctx.drawImage(A.bg, 0, 0, W, H); if (T.overBg) T.overBg(ctx); }
        else if (T.paint) T.paint(ctx, d, A, live);
        else { fill(ctx, linear(ctx, 0, 0, 0, H, T.bg)); if (A.bg) ctx.drawImage(A.bg, 0, 0, W, H); }
        const N = painted || !T.paint ? T : { ...T, nest: null };
        const P = eggPlace(N);
        glow(ctx, P.cx, P.ny - P.egg * 0.45, P.egg * 0.75, T.halo, 0.95);
        if (T.back && !painted) T.back(ctx);
        // Stín pod vejcem (na podkladu i v kresleném hnízdě)
        ctx.save(); ctx.globalAlpha = 0.5; ellipse(ctx, P.cx, P.ny - 6, P.egg * 0.3, P.egg * 0.06, 'rgba(0,0,0,.55)'); ctx.restore();
        const box = { x: P.cx - P.egg / 2, y: P.ny - P.egg * 0.906 };
        if (A.body) {
            ctx.save(); shadow(ctx, T.eggGlow || 'rgba(255,255,255,.5)', 40); ctx.drawImage(A.body, box.x, box.y, P.egg, P.egg); ctx.restore();
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.3)', 14, 0, 8); ctx.drawImage(A.body, box.x, box.y, P.egg, P.egg); ctx.restore();
        }
        paintRim(ctx, N, A, P);
        if (T.front && !painted) T.front(ctx, live);
        if (T.after) T.after(ctx, live);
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

    // ---------- Styly 41–45 (a 100–103 níže): malovaný podklad (icons/karty/vejce-<id>.webp); hnízdo je v obrázku, plátno kreslí vejce a texty ----------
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
    // =====================================================================================================================================
    // Rozšíření 6. 12. 2026 (přání hráče): vaječné styly 86–103 kreslí kód (přechody, tvary a ozdoby ze semínka).
    // Obyčejná až Legendární po dvou navíc (každá má čtyři), nově Extrémně, Neuvěřitelně, Mega vzácná a Luxusní po dvou. Mega vzácné
    // a Luxusní (100–103) mají navíc malovaný podklad z ElevenLabs (icons/karty/vejce-<id>.webp, docs/OBRAZKY.md oddíl 67) se změřenou
    // miskou jako 41–45; kreslené pozadí a hnízdo jsou u nich náhrada, než se podklad načte (prompty ostatních 86–99 čekají). Extrémně,
    // Neuvěřitelně a Mega vzácné mají v okně živou vrstvu glint (jiskry v rozích a lesk), Luxusní vrstvu lux (pomalý kovový odlesk),
    // stejně jako ostatní styly té vzácnosti; ve sdíleném PNG jsou jiskry nakreslené.
    // =====================================================================================================================================
    const dot = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    const poly = (ctx, pts) => { ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
    // Jiskry v rozích a u vejce (místa odpovídají živé vrstvě glint v src/input.css), jen ve statickém obrázku
    const cornerSparks = (ctx, color) => { for (const [x, y, s] of [[76, 76, 22], [1004, 76, 22], [76, 1436, 22], [1004, 1436, 22], [238, 454, 14], [864, 756, 14]]) sparkle(ctx, x, y, s, '#ffffff', color); };
    const sparks = (color) => (ctx, live) => { if (!live) cornerSparks(ctx, color); };
    // Luxusní rám: dvojitá vlasová linka a kosočtverce v rozích (jako luxusní karty)
    const hairFrame = (ctx, color) => {
        ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.strokeRect(44, 44, W - 88, H - 88); ctx.lineWidth = 1.2; ctx.strokeRect(60, 60, W - 120, H - 120);
        for (const [x, y] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]) { poly(ctx, [[x, y - 16], [x + 16, y], [x, y + 16], [x - 16, y]]); ctx.fillStyle = color; ctx.fill(); }
        ctx.restore();
    };
    // Kytička s pěti plátky
    const flower = (ctx, x, y, r, petal, center, n = 5) => {
        ctx.save(); ctx.translate(x, y);
        for (let k = 0; k < n; k++) { ctx.rotate(Math.PI * 2 / n); ctx.fillStyle = petal; ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.34, r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); }
        dot(ctx, 0, 0, r * 0.28, center);
        ctx.restore();
    };
    const butterfly = (ctx, x, y, s, c1, c2, a = 0) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        for (const side of [-1, 1]) { ellipse(ctx, side * s * 0.5, -s * 0.3, s * 0.55, s * 0.42, c1); ellipse(ctx, side * s * 0.4, s * 0.3, s * 0.36, s * 0.3, c2); }
        ctx.fillStyle = '#2a2018'; ctx.fillRect(-s * 0.06, -s * 0.6, s * 0.12, s * 1.2);
        ctx.restore();
    };
    const cloud = (ctx, x, y, s, color) => { for (const [dx, dy, r] of [[0, 0, 1], [-0.9, 0.25, 0.7], [0.9, 0.25, 0.75], [-0.4, -0.35, 0.65], [0.45, -0.3, 0.6]]) dot(ctx, x + dx * s, y + dy * s, r * s, color); };
    const gear = (ctx, x, y, r, teeth, color, hole = 'rgba(0,0,0,.35)', rot = 0) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
        for (let k = 0; k < teeth * 2; k++) {
            const a0 = k * Math.PI / teeth; const a1 = (k + 1) * Math.PI / teeth; const rr = k % 2 ? r * 0.84 : r;
            ctx.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr); ctx.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr);
        }
        ctx.closePath(); ctx.fillStyle = color; ctx.fill();
        ctx.strokeStyle = 'rgba(60,30,0,.5)'; ctx.lineWidth = 3; ctx.stroke();
        dot(ctx, 0, 0, r * 0.3, hole);
        for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; dot(ctx, Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.1, hole); }
        ctx.restore();
    };
    // Krystal: šestiboký hranol se světlou a tmavou stěnou
    const crystal = (ctx, x, y, w, h, a, light, dark) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        poly(ctx, [[-w / 2, 0], [-w / 2, -h * 0.78], [0, -h], [0, 0]]); ctx.fillStyle = light; ctx.fill();
        poly(ctx, [[0, 0], [0, -h], [w / 2, -h * 0.78], [w / 2, 0]]); ctx.fillStyle = dark; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2, -h * 0.78); ctx.lineTo(0, -h); ctx.lineTo(w / 2, -h * 0.78); ctx.moveTo(0, -h); ctx.lineTo(0, 0); ctx.stroke();
        ctx.restore();
    };
    const gem = (ctx, x, y, r, color) => {
        ctx.save(); shadow(ctx, color, r);
        poly(ctx, [[x, y - r], [x + r * 0.8, y - r * 0.2], [x + r * 0.5, y + r * 0.8], [x - r * 0.5, y + r * 0.8], [x - r * 0.8, y - r * 0.2]]);
        ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.4, 1, r * 1.3, [[0, '#ffffff'], [0.35, color], [1, 'rgba(0,0,0,.6)']]); ctx.fill();
        ctx.restore();
    };
    // Hnízdo z tahů posunuté a s vlastní šířkou (stejné jako strokesNest), front může přidat ozdoby
    const withFront = (nest, extra) => ({ back: nest.back, front: (ctx, live) => { nest.front(ctx); extra(ctx, live); } });

    // ---------- 86 Hnízdo v rozkvetlé louce (Obyčejná): letní nebe, tráva, kopretiny, pampelišky, vlčí máky, motýli ----------
    const meadowNest = strokesNest(['#c9b45a', '#a8c24a', '#e3d07a', '#7fa83a', '#b89a48'], '#6f7a2e', { seed: 'louka', lw: 6, count: 320 });
    const paintMeadow = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#8fd0ff'], [0.42, '#d8f0ff'], [0.5, '#bfe39a'], [1, '#5a9a3a']]));
        glow(ctx, 860, 210, 260, 'rgba(255,250,200,.95)'); dot(ctx, 860, 210, 70, '#fff3b0');
        cloud(ctx, 230, 250, 60, 'rgba(255,255,255,.9)'); cloud(ctx, 560, 170, 44, 'rgba(255,255,255,.8)');
        const r = rng(seedOf('louka|kvety'));
        ctx.save(); ctx.lineCap = 'round';
        for (let k = 0; k < 260; k++) { const x = r() * W; const y = 640 + r() * 420; ctx.strokeStyle = ['#4f8a2c', '#6aa83a', '#3f7424', '#86c24a'][k % 4]; ctx.lineWidth = 3 + r() * 3; ctx.beginPath(); ctx.moveTo(x, y + 60); ctx.quadraticCurveTo(x + (r() - 0.5) * 30, y + 20, x + (r() - 0.5) * 40, y - 20 - r() * 50); ctx.stroke(); }
        ctx.restore();
        for (let k = 0; k < 30; k++) { const x = 70 + r() * 940; const y = 640 + r() * 330; if (Math.abs(x - 540) < 260 && y > 760) continue; const kind = k % 3; flower(ctx, x, y, 18 + r() * 12, kind === 0 ? '#ffffff' : kind === 1 ? '#ffd23a' : '#e8322a', kind === 2 ? '#2a1a10' : '#f2b416', kind === 1 ? 12 : 5); }
        butterfly(ctx, 200, 520, 34, '#ffb02e', '#ff7a1a', -0.3); butterfly(ctx, 890, 470, 28, '#7ab8ff', '#4a7aff', 0.4);
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#7ab84a'], [0.5, '#a5d86a'], [1, '#5a9a3a']]), 'rgba(255,255,240,.9)', 30, 38);
        for (const [x, y] of [[60, 60], [1020, 60], [60, 1452], [1020, 1452]]) flower(ctx, x, y, 34, '#ffffff', '#f2b416');
    };

    // ---------- 87 Hnízdo pod střechou (Obyčejná): půda, trámy, pálené tašky, okap a kousek modrého nebe ----------
    const roofNest = strokesNest(['#b08a50', '#8a6a3a', '#d0b070', '#6f5230', '#c49a5a'], '#5a4020', { seed: 'strecha', lw: 6, count: 320 });
    const paintRoof = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#9a6a3a'], [0.6, '#c99a62'], [1, '#6a4422']]));
        // Prkna půdy
        const r = rng(seedOf('strecha|prkna'));
        for (let x = 0; x < W; x += 90) { fill(ctx, `rgba(${90 + r() * 40},${55 + r() * 25},${25 + r() * 15},.35)`, x, 0, 88, H); ctx.fillStyle = 'rgba(40,20,5,.35)'; ctx.fillRect(x + 88, 0, 2, H); }
        // Okno do nebe (vikýř) za hnízdem
        rrect(ctx, 330, 330, 420, 360, 18, linear(ctx, 0, 330, 0, 690, [[0, '#7cc4ff'], [1, '#e0f4ff']]));
        cloud(ctx, 450, 450, 40, 'rgba(255,255,255,.95)'); cloud(ctx, 650, 560, 30, 'rgba(255,255,255,.85)');
        ctx.save(); ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 18; ctx.strokeRect(330, 330, 420, 360); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(540, 330); ctx.lineTo(540, 690); ctx.moveTo(330, 510); ctx.lineTo(750, 510); ctx.stroke(); ctx.restore();
        // Šikmé trámy
        for (const [x0, x1] of [[0, 420], [W, W - 420]]) { ctx.save(); ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(x0, 900); ctx.lineTo(x1, 210); ctx.stroke(); ctx.strokeStyle = 'rgba(255,220,160,.25)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + (x0 ? -18 : 18), 900); ctx.lineTo(x1 + (x0 ? -18 : 18), 210); ctx.stroke(); ctx.restore(); }
        // Pálené tašky nahoře (oblouky v řadách)
        for (let row = 0; row < 4; row++) for (let x = -40 + (row % 2) * 45; x < W + 40; x += 90) {
            const y = 30 + row * 52;
            ctx.fillStyle = linear(ctx, 0, y, 0, y + 70, [[0, '#d0603a'], [1, '#8a3418']]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90, y); ctx.lineTo(x + 90, y + 40); ctx.arc(x + 45, y + 40, 45, 0, Math.PI); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(60,20,5,.45)'; ctx.lineWidth = 3; ctx.stroke();
        }
        // Okap
        fill(ctx, linear(ctx, 0, 236, 0, 266, [[0, '#c0c8cc'], [0.5, '#f0f4f6'], [1, '#808a90']]), 0, 236, W, 30);
        frame(ctx, '#8a3418', 'rgba(255,214,170,.9)', 26, 30);
    };

    // ---------- 88 Podzimní hnízdo (Neobvyklá): oranžový les, padající listí, muchomůrky a jeřabiny ----------
    const autumnNest = strokesNest(['#8a5a2a', '#c06a2a', '#e0a040', '#6a3a1a', '#b04a20'], '#4a2a12', { seed: 'podzim', lw: 6, count: 340 });
    const mushroom = (ctx, x, y, s) => {
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = '#f4ead6'; ctx.fillRect(-s * 0.16, -s * 0.7, s * 0.32, s * 0.7);
        ctx.fillStyle = '#d62a1a'; ctx.beginPath(); ctx.ellipse(0, -s * 0.7, s * 0.6, s * 0.42, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
        for (const [dx, dy, r] of [[-0.3, -0.85, 0.08], [0.1, -0.95, 0.07], [0.35, -0.8, 0.06], [-0.05, -0.78, 0.05]]) dot(ctx, dx * s, dy * s, r * s, '#ffffff');
        ctx.restore();
    };
    const paintAutumn = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#f6d28a'], [0.45, '#e08a3a'], [1, '#7a3a14']]));
        glow(ctx, 540, 360, 520, 'rgba(255,235,180,.75)');
        ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#4a2410';
        for (const [x, w] of [[120, 60], [300, 36], [780, 48], [940, 70]]) ctx.fillRect(x, 0, w, 1000);
        ctx.restore();
        const r = rng(seedOf('podzim|listi'));
        const colors = ['#d8481a', '#f0a020', '#b8301a', '#e8c040', '#a86a20'];
        for (let k = 0; k < 46; k++) { const x = 60 + r() * 960; const y = 160 + r() * 820; if (Math.abs(x - 540) < 230 && y > 470 && y < 920) continue; (k % 2 ? oakLeaf : leaf)(ctx, x, y, 50 + r() * 50, r() * Math.PI * 2, colors[k % colors.length]); }
        mushroom(ctx, 170, 960, 120); mushroom(ctx, 260, 950, 80); mushroom(ctx, 900, 960, 100);
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#a8401a'], [0.5, '#d8781a'], [1, '#7a2a10']]), 'rgba(255,230,170,.9)', 30, 34);
        // Jeřabiny v rozích
        for (const [x, y] of [[90, 90], [990, 90], [90, 1422], [990, 1422]]) for (let k = 0; k < 7; k++) dot(ctx, x + Math.cos(k) * 22, y + Math.sin(k * 1.7) * 18, 12, k % 2 ? '#e0281a' : '#ff4a2a');
    };

    // ---------- 89 Hnízdo v květináči na okně (Neobvyklá): parapet, okno se záclonkami, střechy města, muškáty ----------
    const potNest = strokesNest(['#9a7a4a', '#7a5a30', '#b89a60', '#5e4426'], '#4a3218', { seed: 'kvetinac', lw: 6, count: 300, width: 260 });
    const paintWindow = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#f4e6d0'], [1, '#e0c8a8']]));
        // Okno: nebe a střechy
        rrect(ctx, 150, 170, 780, 700, 16, linear(ctx, 0, 170, 0, 870, [[0, '#ffb89a'], [0.5, '#ffd9a8'], [1, '#c8e0f0']]));
        ctx.save(); roundRect(ctx, 150, 170, 780, 700, 16); ctx.clip();
        for (let k = 0; k < 9; k++) { const x = 150 + k * 92; const h = 130 + ((k * 53) % 120); ctx.fillStyle = k % 2 ? '#a85a4a' : '#8a4a3a'; ctx.beginPath(); ctx.moveTo(x, 870); ctx.lineTo(x, 870 - h); ctx.lineTo(x + 46, 820 - h); ctx.lineTo(x + 92, 870 - h); ctx.lineTo(x + 92, 870); ctx.fill(); ctx.fillStyle = 'rgba(255,230,150,.85)'; ctx.fillRect(x + 30, 900 - h, 22, 26); }
        glow(ctx, 300, 330, 120, 'rgba(255,240,200,.9)');
        ctx.restore();
        ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 22; ctx.strokeRect(150, 170, 780, 700); ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(540, 170); ctx.lineTo(540, 870); ctx.moveTo(150, 470); ctx.lineTo(930, 470); ctx.stroke(); ctx.restore();
        // Záclonky
        for (const side of [0, 1]) {
            const x0 = side ? 930 : 150; const dir = side ? -1 : 1;
            ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.beginPath(); ctx.moveTo(x0, 160); ctx.lineTo(x0 + dir * 200, 160); ctx.quadraticCurveTo(x0 + dir * 90, 420, x0 + dir * 60, 880); ctx.lineTo(x0, 880); ctx.fill();
            ctx.strokeStyle = 'rgba(200,170,150,.5)'; ctx.lineWidth = 3; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x0 + dir * k * 38, 162); ctx.quadraticCurveTo(x0 + dir * k * 20, 520, x0 + dir * k * 12, 870); ctx.stroke(); }
        }
        // Parapet
        fill(ctx, linear(ctx, 0, 880, 0, 960, [[0, '#ffffff'], [1, '#c8b8a0']]), 100, 880, 880, 80);
        // Muškáty po stranách
        for (const x of [200, 880]) { ctx.fillStyle = '#c0603a'; poly(ctx, [[x - 70, 800], [x + 70, 800], [x + 50, 900], [x - 50, 900]]); ctx.fill(); for (let k = 0; k < 6; k++) leaf(ctx, x, 800, 70, -Math.PI / 2 + (k - 2.5) * 0.45, '#4a8a3a'); for (const [dx, dy] of [[-40, -70], [20, -95], [45, -55], [-10, -40]]) for (let q = 0; q < 5; q++) dot(ctx, x + dx + Math.cos(q * 1.3) * 12, 800 + dy + Math.sin(q * 1.3) * 12, 11, q % 2 ? '#e8283a' : '#ff4a5a'); }
        frame(ctx, '#7a9ab0', 'rgba(255,255,255,.95)', 26, 30);
    };
    const potFront = (ctx) => {
        potNest.front(ctx);
        // Okraj květináče před hnízdem
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.3)', 14, 0, 6);
        fill(ctx, linear(ctx, 0, 930, 0, 980, [[0, '#e07a4a'], [1, '#a04a26']]), 250, 930, 580, 60);
        ctx.restore();
        fill(ctx, 'rgba(255,255,255,.25)', 250, 934, 580, 8);
    };

    // ---------- 90 Hnízdo v knihovně starých map (Vzácná): police s knihami, rozložená mapa, kompas, hnízdo z proužků map ----------
    const mapNest = strokesNest(['#e8d3a0', '#d2b878', '#f2e2b8', '#b8955a', '#c9a76a'], '#7a5a30', { seed: 'mapy', lw: 8, count: 300 });
    const compass = (ctx, x, y, r, color) => {
        ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 8; k++) { ctx.rotate(Math.PI / 4); poly(ctx, [[0, -r * (k % 2 ? 0.6 : 0.95)], [r * 0.1, 0], [0, r * 0.1], [-r * 0.1, 0]]); ctx.fillStyle = k % 2 ? 'rgba(90,50,20,.6)' : color; ctx.fill(); }
        ctx.restore();
    };
    const paintMaps = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#3a2414'], [1, '#1a0e06']]));
        // Police s knihami
        const r = rng(seedOf('mapy|knihy'));
        for (const y of [60, 330, 600]) {
            let x = 40;
            while (x < W - 40) { const w = 30 + r() * 34; const h = 190 + r() * 60; ctx.fillStyle = ['#6a1a1a', '#1a3a5a', '#2a4a2a', '#5a3a1a', '#4a2a4a', '#7a5a2a'][Math.floor(r() * 6)]; ctx.fillRect(x, y + 250 - h, w - 3, h); ctx.fillStyle = 'rgba(255,210,120,.55)'; ctx.fillRect(x + 4, y + 270 - h, w - 11, 4); ctx.fillRect(x + 4, y + 230, w - 11, 4); x += w; }
            fill(ctx, linear(ctx, 0, y + 250, 0, y + 276, [[0, '#6a4426'], [1, '#2a180a']]), 0, y + 250, W, 26);
        }
        // Rozložená stará mapa za hnízdem
        ctx.save(); ctx.translate(540, 640); ctx.rotate(-0.05);
        shadow(ctx, 'rgba(0,0,0,.55)', 30, 0, 10);
        fill(ctx, linear(ctx, -380, -300, 380, 300, [[0, '#f2e0b0'], [0.5, '#e6cc90'], [1, '#c9a868']]), -380, -300, 760, 600);
        ctx.restore();
        ctx.save(); ctx.translate(540, 640); ctx.rotate(-0.05); ctx.beginPath(); ctx.rect(-380, -300, 760, 600); ctx.clip();
        ctx.strokeStyle = 'rgba(110,70,30,.75)'; ctx.lineWidth = 4;
        for (const [cx, cy, rr] of [[-220, -120, 130], [200, 60, 170], [-120, 200, 90]]) { ctx.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2; const q = rr * (0.75 + 0.25 * Math.sin(a * 3 + cx)); ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.7); } ctx.stroke(); }
        ctx.setLineDash([14, 12]); ctx.strokeStyle = 'rgba(170,40,30,.8)'; ctx.beginPath(); ctx.moveTo(-300, -220); ctx.bezierCurveTo(-100, -260, 0, 80, 260, -60); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(110,70,30,.25)'; ctx.lineWidth = 2; for (let x = -380; x < 380; x += 76) { ctx.beginPath(); ctx.moveTo(x, -300); ctx.lineTo(x, 300); ctx.stroke(); } for (let y = -300; y < 300; y += 76) { ctx.beginPath(); ctx.moveTo(-380, y); ctx.lineTo(380, y); ctx.stroke(); }
        // Růžice je nakreslená na mapě (leží v jejím rohu a otáčí se s ní), nepřečnívá přes okraj
        compass(ctx, 288, -208, 62, '#7a4a1a');
        ctx.restore();
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#5a3418'], [0.5, '#7a4a22'], [1, '#3a200c']]), 'rgba(230,190,110,.9)', 30, 26);
        for (const [x, y] of [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]]) { dot(ctx, x, y, 28, '#c9a050'); dot(ctx, x, y, 14, '#7a5a20'); }
    };
    const mapFront = (ctx) => {
        mapNest.front(ctx);
        // Inkoustové čárky na proužcích map
        const r = rng(seedOf('mapy|inkoust'));
        ctx.save(); ctx.strokeStyle = 'rgba(90,50,20,.55)'; ctx.lineWidth = 2;
        for (let k = 0; k < 40; k++) { const a = r() * Math.PI; const x = 540 + Math.cos(a) * 280 * (0.6 + r() * 0.4); const y = NEST_Y + Math.sin(a) * 100 * (0.6 + r() * 0.4); ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y + (r() - 0.5) * 6); ctx.stroke(); }
        ctx.restore();
    };

    // ---------- 91 Hnízdo na majáku (Vzácná): noční moře, maják s kuželem světla, vlny, hnízdo na skalce ----------
    const rockNest = strokesNest(['#8a8070', '#a89a84', '#6a6256', '#c4b49a'], '#3a362e', { seed: 'majak', lw: 7, count: 280 });
    const paintLighthouse = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#08142e'], [0.5, '#1a3a6a'], [0.62, '#2a5a8a'], [1, '#0a1a30']]));
        const r = rng(seedOf('majak|hvezdy'));
        for (let k = 0; k < 80; k++) dot(ctx, r() * W, r() * 560, 1 + r() * 2, `rgba(255,255,255,${0.3 + r() * 0.6})`);
        // Kužel světla
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        poly(ctx, [[230, 300], [W + 60, 120], [W + 60, 520]]); ctx.fillStyle = linear(ctx, 230, 0, W, 0, [[0, 'rgba(255,240,170,.75)'], [1, 'rgba(255,240,170,0)']]); ctx.fill();
        poly(ctx, [[230, 300], [-60, 200], [-60, 400]]); ctx.fillStyle = linear(ctx, 230, 0, 0, 0, [[0, 'rgba(255,240,170,.5)'], [1, 'rgba(255,240,170,0)']]); ctx.fill();
        ctx.restore();
        // Maják
        poly(ctx, [[180, 900], [280, 900], [258, 340], [202, 340]]); ctx.fillStyle = '#f4f0e8'; ctx.fill();
        for (const y of [460, 600, 740]) { ctx.save(); ctx.beginPath(); ctx.rect(150, y, 160, 60); ctx.clip(); poly(ctx, [[180, 900], [280, 900], [258, 340], [202, 340]]); ctx.fillStyle = '#c8302a'; ctx.fill(); ctx.restore(); }
        fill(ctx, '#2a2a2a', 190, 300, 80, 40); glow(ctx, 230, 300, 110, 'rgba(255,240,170,1)'); dot(ctx, 230, 300, 26, '#fff8d0');
        poly(ctx, [[180, 300], [280, 300], [230, 250]]); ctx.fillStyle = '#2a2a2a'; ctx.fill();
        // Vlny
        for (let k = 0; k < 7; k++) { const y = 860 + k * 40; ctx.strokeStyle = `rgba(200,230,255,${0.5 - k * 0.05})`; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x / 50 + k) * 8); ctx.stroke(); }
        // Skalka pod hnízdem
        ctx.fillStyle = '#2a2a30'; ctx.beginPath(); ctx.moveTo(180, 1000); ctx.quadraticCurveTo(300, 860, 540, 880); ctx.quadraticCurveTo(800, 860, 920, 1000); ctx.fill();
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#1a3a6a'], [0.5, '#2a5a8a'], [1, '#0a1a3a']]), 'rgba(255,240,190,.9)', 30, 34);
        // Lano po obvodu rámu
        ctx.save(); ctx.strokeStyle = '#d8c08a'; ctx.lineWidth = 6; ctx.setLineDash([16, 8]); ctx.strokeRect(14, 14, W - 28, H - 28); ctx.restore();
    };

    // ---------- 92 Hodinové mosazné hnízdo (Epická): ciferník za vejcem, ozubená kola, mosazný rám s nýty, hnízdo z drátků ----------
    const brassNest = strokesNest(['#d8a84a', '#b8863a', '#f0cf7a', '#9a6a2a', '#c8783a'], '#5a3a14', { seed: 'hodiny', lw: 4, count: 420 });
    const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    const paintClock = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#2a1a10'], [0.5, '#3a2818'], [1, '#1a0e06']]));
        gear(ctx, 150, 260, 150, 16, '#a8783a', 'rgba(0,0,0,.45)', 0.2); gear(ctx, 940, 230, 110, 12, '#c8963a', 'rgba(0,0,0,.45)', 0.1); gear(ctx, 120, 880, 120, 14, '#8a5a2a', 'rgba(0,0,0,.45)'); gear(ctx, 960, 820, 150, 18, '#b8863a', 'rgba(0,0,0,.45)', 0.3);
        // Ciferník
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.6)', 40);
        dot(ctx, 540, 600, 330, radial(ctx, 500, 540, 20, 360, [[0, '#fff6dc'], [0.8, '#e8d4a0'], [1, '#b8955a']]));
        ctx.restore();
        ctx.save(); ctx.strokeStyle = '#8a5a1a'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(540, 600, 330, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(540, 600, 300, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        ROMAN.forEach((n, k) => { const a = k * Math.PI / 6 - Math.PI / 2; text(ctx, n, 540 + Math.cos(a) * 258, 612 + Math.sin(a) * 258, F('cinzel', 40, '#4a2c0a', { weight: 700 }), 'center'); });
        ctx.save(); ctx.strokeStyle = '#2a1a08'; ctx.lineCap = 'round'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(540, 600); ctx.lineTo(540 + 140, 600 - 100); ctx.stroke(); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(540, 600); ctx.lineTo(540 - 60, 600 - 220); ctx.stroke(); ctx.restore();
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#f0cf7a'], [0.3, '#b8863a'], [0.6, '#f6dc94'], [1, '#8a5a1a']]), 'rgba(80,40,0,.8)', 34, 30);
        for (let k = 0; k < 9; k++) for (const [x, y] of [[17, 120 + k * 160], [W - 17, 120 + k * 160]]) { dot(ctx, x, y, 8, '#6a4010'); dot(ctx, x - 2, y - 2, 4, '#ffe8a8'); }
    };

    // ---------- 93 Sopečné hnízdo (Epická): sopka se žhnoucím kráterem, lávové řeky, popel a čedičové hnízdo ----------
    const basaltNest = strokesNest(['#3a2a26', '#4a3630', '#2a1e1a', '#5a3a2a'], '#1a1210', { seed: 'sopka', lw: 9, count: 260 });
    const paintVolcano = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#2a0a0a'], [0.4, '#7a1a0a'], [0.7, '#3a0e06'], [1, '#120404']]));
        const r = rng(seedOf('sopka|popel'));
        for (let k = 0; k < 6; k++) { ctx.save(); ctx.globalAlpha = 0.35; cloud(ctx, 200 + r() * 700, 120 + r() * 200, 60 + r() * 60, '#3a2a28'); ctx.restore(); }
        // Sopka
        ctx.fillStyle = linear(ctx, 0, 330, 0, 980, [[0, '#3a2622'], [1, '#160c0a']]);
        ctx.beginPath(); ctx.moveTo(0, 980); ctx.lineTo(380, 360); ctx.lineTo(700, 360); ctx.lineTo(W, 980); ctx.fill();
        glow(ctx, 540, 360, 260, 'rgba(255,120,30,.9)');
        ellipse(ctx, 540, 362, 160, 22, '#ffb43a');
        // Lávové řeky
        ctx.save(); ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const [x0, bend] of [[450, -220], [630, 230], [500, -60], [585, 90]]) {
            // Klikatá řeka lávy po svahu: body s malým vychýlením ze semínka
            const pts = [];
            for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([x0 + bend * t * t + (k && k < 12 ? (r() - 0.5) * 50 : 0), 372 + t * 610]); }
            for (const [lw, c, b] of [[26 * (1 - Math.abs(bend) / 600), 'rgba(255,90,20,.4)', 26], [10, '#ff7a1a', 14], [3.5, '#ffe08a', 4]]) { shadow(ctx, '#ff5a10', b); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
        }
        ctx.restore();
        // Žhavé jiskry
        for (let k = 0; k < 50; k++) dot(ctx, 300 + r() * 480, 60 + r() * 300, 1.5 + r() * 3, `rgba(255,${140 + r() * 100},60,${0.5 + r() * 0.5})`);
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#2a1a16'], [0.5, '#4a2a20'], [1, '#1a0e0a']]), 'rgba(255,140,50,.9)', 32, 30);
    };
    const basaltFront = (ctx) => {
        basaltNest.front(ctx);
        // Žhnoucí pukliny v čedičovém hnízdě
        const r = rng(seedOf('sopka|pukliny'));
        ctx.save(); ctx.lineCap = 'round';
        for (let k = 0; k < 9; k++) { const a = 0.3 + r() * 2.5; const x = 540 + Math.cos(a) * 250; const y = NEST_Y + Math.sin(a) * 90; shadow(ctx, '#ff6a10', 14); ctx.strokeStyle = '#ff9a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 30, y - 6); ctx.lineTo(x, y + 4); ctx.lineTo(x + 26, y - 2); ctx.stroke(); }
        ctx.restore();
    };

    // ---------- 94 Hnízdo v krystalové jeskyni (Legendární): fialová jeskyně, shluky krystalů a hnízdo z úlomků ----------
    const crystalBack = (ctx) => {
        ellipse(ctx, 540, NEST_Y + 6, 300, 60, '#2a1050');
        const r = rng(seedOf('krystal|zadni'));
        for (let k = 0; k < 14; k++) { const x = 270 + k * 40 + r() * 10; crystal(ctx, x, NEST_Y + 10, 30 + r() * 20, 70 + r() * 90, (r() - 0.5) * 0.7, '#d8b8ff', '#8a5ad8'); }
    };
    const crystalFront = (ctx) => {
        const r = rng(seedOf('krystal|predni'));
        ctx.save(); ctx.beginPath(); ctx.ellipse(540, NEST_Y + 6, 300, 120, 0, 0, Math.PI); ctx.lineTo(240, NEST_Y - 14); ctx.closePath(); ctx.fillStyle = '#2a1050'; ctx.fill(); ctx.restore();
        for (let k = 0; k < 13; k++) { const x = 250 + k * 48 + r() * 10; const h = 60 + r() * 70; crystal(ctx, x, NEST_Y + 60 + Math.sin((x - 250) / 580 * Math.PI) * 40, 34 + r() * 18, h, (r() - 0.5) * 0.6, ['#f0e0ff', '#c8f0ff', '#ffd8f0'][k % 3], ['#9a6ae8', '#5ab8e8', '#e07ac0'][k % 3]); }
    };
    const paintCrystal = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#1a0830'], [0.5, '#3a1a6a'], [1, '#0e0420']]));
        glow(ctx, 540, 600, 480, 'rgba(200,160,255,.55)');
        const r = rng(seedOf('krystal|jeskyne'));
        // Krápníky a shluky krystalů po stranách
        for (let x = 0; x < W; x += 60) { const h = 60 + r() * 180; poly(ctx, [[x, 0], [x + 60, 0], [x + 30, h]]); ctx.fillStyle = `rgba(${60 + r() * 40},${30 + r() * 20},${110 + r() * 50},.9)`; ctx.fill(); }
        // Shluky rostou ze stěn jeskyně (zleva a zprava šikmo dovnitř) a ze dna
        for (const [cx, cy, s, tilt] of [[40, 360, 0.9, 1.05], [W - 40, 330, 0.9, -1.05], [40, 620, 1.1, 0.8], [W - 40, 600, 1.1, -0.8]]) for (let k = 0; k < 6; k++) crystal(ctx, cx, cy + (k - 2.5) * 36 * s, 40 * s, (90 + r() * 150) * s, tilt + (k - 2.5) * 0.14, ['#e8d0ff', '#c0e8ff', '#ffd0ee'][k % 3], ['#7a4ad0', '#3a98d8', '#c85aa8'][k % 3]);
        for (const [cx, cy, s] of [[150, 960, 1.3], [930, 960, 1.2]]) for (let k = 0; k < 7; k++) crystal(ctx, cx + (k - 3) * 30 * s, cy, 40 * s, (90 + r() * 140) * s, (k - 3) * 0.22, ['#e8d0ff', '#c0e8ff', '#ffd0ee'][k % 3], ['#7a4ad0', '#3a98d8', '#c85aa8'][k % 3]);
        for (let k = 0; k < 40; k++) dot(ctx, r() * W, r() * 960, 1.5 + r() * 2.5, `rgba(230,210,255,${0.4 + r() * 0.6})`);
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#e8d0ff'], [0.3, '#8a5ad8'], [0.6, '#c8f0ff'], [1, '#5a2aa8']]), 'rgba(255,255,255,.9)', 30, 36);
    };

    // ---------- 95 Hnízdo v rajské zahradě (Legendární): zlaté oblouky, exotické květy, palmové listy a hnízdo z květů ----------
    const paradiseNest = strokesNest(['#d8a84a', '#f0cf7a', '#7ab84a', '#b8863a'], '#4a3a14', { seed: 'raj', lw: 6, count: 300 });
    const palm = (ctx, x, y, len, a, color) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.15, len, 0); ctx.stroke();
        for (let k = 1; k < 16; k++) { const at = len * k / 16; const s = len * 0.3 * Math.sin(Math.PI * k / 16) + 10; leaf(ctx, at, -len * 0.06 * Math.sin(Math.PI * k / 16), s, -0.9, color, 'rgba(0,0,0,0)'); leaf(ctx, at, -len * 0.06 * Math.sin(Math.PI * k / 16), s, 0.9, color, 'rgba(0,0,0,0)'); }
        ctx.restore();
    };
    const paintParadise = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#0a5a5a'], [0.45, '#2a9a7a'], [1, '#0a3a2a']]));
        glow(ctx, 540, 560, 500, 'rgba(255,230,160,.7)');
        // Zlatý oblouk za hnízdem
        ctx.save(); ctx.lineWidth = 26; ctx.strokeStyle = linear(ctx, 0, 200, 0, 980, [[0, '#fff0b0'], [0.5, '#d8a030'], [1, '#8a5a10']]); ctx.beginPath(); ctx.moveTo(220, 980); ctx.lineTo(220, 560); ctx.arc(540, 560, 320, Math.PI, 0); ctx.lineTo(860, 980); ctx.stroke();
        ctx.lineWidth = 4; ctx.strokeStyle = '#fff0b0'; ctx.beginPath(); ctx.moveTo(190, 980); ctx.lineTo(190, 560); ctx.arc(540, 560, 350, Math.PI, 0); ctx.lineTo(890, 980); ctx.stroke(); ctx.restore();
        palm(ctx, 30, 150, 430, 0.45, '#1a6a3a'); palm(ctx, W - 30, 150, 430, Math.PI - 0.45, '#1a6a3a'); palm(ctx, 20, 760, 360, -0.25, '#2a8a4a'); palm(ctx, W - 20, 760, 360, Math.PI + 0.25, '#2a8a4a');
        for (const [x, y, s, c] of [[170, 520, 42, '#ff5a7a'], [910, 520, 42, '#ff8a3a'], [280, 900, 36, '#ff5ac0'], [800, 900, 36, '#ffd04a'], [120, 340, 30, '#ff8a3a'], [960, 340, 30, '#ff5a7a']]) flower(ctx, x, y, s, c, '#fff0b0');
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#fff0b0'], [0.35, '#d8a030'], [0.65, '#ffe08a'], [1, '#8a5a10']]), 'rgba(255,255,230,.9)', 30, 40);
        for (const [x, y, s] of [[150, 220, 18], [930, 240, 16], [260, 780, 12], [830, 740, 14]]) sparkle(ctx, x, y, s, '#fffbe0', 'rgba(255,214,110,1)');
    };
    const paradiseFront = (ctx) => {
        paradiseNest.front(ctx);
        for (const [x, c] of [[300, '#ff5a7a'], [400, '#ffd04a'], [540, '#ff8a3a'], [680, '#ff5ac0'], [780, '#ff5a7a']]) flower(ctx, x, NEST_Y + 60 + Math.sin((x - 300) / 480 * Math.PI) * 30, 26, c, '#fff0b0');
    };

    // ---------- 96 Hnízdo v korálovém útesu (Extrémně vzácná): tyrkysová voda, korály, sasanky, rybky a perly ----------
    const coralBranch = (ctx, x, y, len, a, depth, c, r) => {
        if (depth === 0) return;
        const x2 = x + Math.cos(a) * len; const y2 = y + Math.sin(a) * len;
        ctx.strokeStyle = c; ctx.lineWidth = depth * 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        coralBranch(ctx, x2, y2, len * 0.76, a - 0.35 - r() * 0.2, depth - 1, c, r);
        coralBranch(ctx, x2, y2, len * 0.76, a + 0.35 + r() * 0.2, depth - 1, c, r);
    };
    const fish = (ctx, x, y, s, c, dir = 1) => {
        ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
        ellipse(ctx, 0, 0, s, s * 0.5, c); poly(ctx, [[-s * 0.8, 0], [-s * 1.5, -s * 0.5], [-s * 1.5, s * 0.5]]); ctx.fillStyle = c; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-s * 0.2, -s * 0.48, s * 0.18, s * 0.96);
        dot(ctx, s * 0.55, -s * 0.1, s * 0.12, '#10202a');
        ctx.restore();
    };
    const reefNest = strokesNest(['#ff8aa8', '#ffb07a', '#ff6f8a', '#ffd0a0', '#e85a7a'], '#7a2a4a', { seed: 'koraly', lw: 7, count: 300 });
    const paintReef = (ctx, d, A, live) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#6ae8f0'], [0.45, '#1a9ac0'], [1, '#063a5a']]));
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (let k = 0; k < 6; k++) { const x = 80 + k * 180; ctx.globalAlpha = 0.16; poly(ctx, [[x - 20, 0], [x + 50, 0], [x + 220, 1000], [x - 60, 1000]]); ctx.fillStyle = linear(ctx, 0, 0, 0, 1000, [[0, '#e0ffff'], [1, 'rgba(224,255,255,0)']]); ctx.fill(); }
        ctx.restore();
        const r = rng(seedOf('koraly|utes'));
        fill(ctx, linear(ctx, 0, 900, 0, H, [[0, '#e8d09a'], [1, '#b89a60']]), 0, 900, W, H - 900);
        for (const [x, c] of [[90, '#ff6f8a'], [210, '#ffa04a'], [880, '#c06bff'], [1000, '#ff6f8a'], [330, '#ffd04a'], [760, '#4affc0']]) coralBranch(ctx, x, 960, 100 + r() * 60, -Math.PI / 2 + (r() - 0.5) * 0.3, 5, c, r);
        fish(ctx, 230, 380, 40, '#ffb02e', 1); fish(ctx, 860, 300, 34, '#ffd04a', -1); fish(ctx, 800, 520, 28, '#ff6f8a', -1);
        if (!live) for (let k = 0; k < 36; k++) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r() * W, r() * 940, 3 + r() * 9, 0, Math.PI * 2); ctx.stroke(); }
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#ffd04a'], [0.35, '#ff6f8a'], [0.7, '#4affc0'], [1, '#4fa8ff']]), 'rgba(255,255,255,.9)', 22, 34);
    };
    const reefFront = withFront(reefNest, (ctx) => { for (let k = 0; k < 9; k++) { const a = 0.25 + k * 0.33; dot(ctx, 540 + Math.cos(a) * 270, NEST_Y + 14 + Math.sin(a) * 100, 13, radial(ctx, 540 + Math.cos(a) * 270 - 4, NEST_Y + 10 + Math.sin(a) * 100, 1, 14, [[0, '#ffffff'], [1, '#e0d6e8']])); } });

    // ---------- 97 Ledové hnízdo pod polární září (Extrémně vzácná): zelenofialová záře, hvězdy, ledové kry, hnízdo z ledu ----------
    const iceNest = strokesNest(['#ffffff', '#d8f0ff', '#a8d8f8', '#e8f6ff', '#88c0e8'], '#bcdcf4', { seed: 'led', lw: 9, count: 260 });
    const paintAurora = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#020818'], [0.55, '#0a2240'], [1, '#14365a']]));
        const r = rng(seedOf('zare|nebe'));
        for (let k = 0; k < 120; k++) dot(ctx, r() * W, r() * 800, 0.8 + r() * 2, `rgba(255,255,255,${0.3 + r() * 0.7})`);
        // Pásy polární záře
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (const [y0, c, amp] of [[260, '#3affa0', 80], [360, '#b07cff', 60], [200, '#5affe0', 50]]) {
            for (let x = 0; x < W; x += 6) { const y = y0 + Math.sin(x / 160 + y0) * amp; ctx.fillStyle = linear(ctx, 0, y - 220, 0, y + 40, [[0, 'rgba(0,0,0,0)'], [0.75, c], [1, 'rgba(0,0,0,0)']]); ctx.globalAlpha = 0.34 + 0.2 * Math.sin(x / 40 + y0); ctx.fillRect(x, y - 220, 7, 260); }
        }
        ctx.restore();
        // Ledové kry a zasněžená pláň
        ctx.fillStyle = '#d8ecfa'; ctx.beginPath(); ctx.moveTo(0, 860); ctx.quadraticCurveTo(540, 800, W, 860); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
        for (const [x, w, h] of [[60, 220, 160], [820, 200, 190], [300, 120, 80]]) { poly(ctx, [[x, 880], [x + w * 0.2, 880 - h], [x + w * 0.7, 880 - h * 0.85], [x + w, 880]]); ctx.fillStyle = linear(ctx, x, 880 - h, x + w, 880, [[0, '#f4fbff'], [1, '#8ac0e8']]); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke(); }
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#3affa0'], [0.4, '#5ad8ff'], [0.7, '#b07cff'], [1, '#e0f6ff']]), 'rgba(255,255,255,.9)', 22, 34);
    };

    // ---------- 98 Galaktické hnízdo (Neuvěřitelně vzácná): spirální galaxie za vejcem, mlhoviny, hnízdo z hvězdného prachu ----------
    const galaxy = (ctx, x, y, R, r) => {
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        glow(ctx, x, y, R * 0.6, 'rgba(255,230,240,.9)');
        glow(ctx, x, y, R * 0.25, 'rgba(255,250,235,1)');
        for (let arm = 0; arm < 3; arm++) {
            // Mlhavé rameno (měkké skvrny) a hvězdy na něm
            for (let k = 0; k < 40; k++) { const t = 0.08 + k / 40 * 0.92; const a = arm * Math.PI * 2 / 3 + t * Math.PI * 3.2; glow(ctx, x + Math.cos(a) * t * R, y + Math.sin(a) * t * R * 0.55, 70 * (1 - t * 0.6), arm === 1 ? 'rgba(255,150,220,.32)' : 'rgba(140,170,255,.32)'); }
            for (let k = 0; k < 340; k++) {
                const t = k / 340; const a = arm * Math.PI * 2 / 3 + t * Math.PI * 3.2; const d = t * R;
                const px = x + Math.cos(a) * d + (r() - 0.5) * 50 * t; const py = y + Math.sin(a) * d * 0.55 + (r() - 0.5) * 30 * t;
                dot(ctx, px, py, 1.2 + r() * 3.5 * (1 - t), `rgba(${210 + r() * 45},${190 + r() * 60},255,${0.5 + r() * 0.5})`);
            }
        }
        ctx.restore();
    };
    const stardustBack = (ctx) => {
        const r = rng(seedOf('galaxie|prach-zadni'));
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (let k = 0; k < 260; k++) { const a = Math.PI + r() * Math.PI; const q = 0.75 + r() * 0.3; dot(ctx, 540 + Math.cos(a) * 300 * q, NEST_Y + 6 + Math.sin(a) * 70 * q, 1.5 + r() * 3, `rgba(${180 + r() * 75},${170 + r() * 60},255,${0.4 + r() * 0.6})`); }
        ctx.restore();
    };
    const stardustFront = (ctx) => {
        const r = rng(seedOf('galaxie|prach-predni'));
        ctx.save(); ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(540, NEST_Y + 6, 300, 120, 0, 0, Math.PI); ctx.lineTo(240, NEST_Y - 14); ctx.closePath(); ctx.fillStyle = radial(ctx, 540, NEST_Y + 20, 20, 320, [[0, 'rgba(90,60,180,.9)'], [1, 'rgba(20,10,60,.95)']]); ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (let k = 0; k < 520; k++) { const a = r() * Math.PI; const q = 0.55 + r() * 0.45; dot(ctx, 540 + Math.cos(a) * 300 * q, NEST_Y + Math.sin(a) * 110 * q, 1 + r() * 3.2, ['rgba(255,220,255,.9)', 'rgba(170,200,255,.9)', 'rgba(255,240,200,.9)'][k % 3]); }
        ctx.restore();
    };
    const paintGalaxy = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#04020e'], [0.5, '#0e0628'], [1, '#04020a']]));
        const r = rng(seedOf('galaxie|nebe'));
        for (const [x, y, rad, c] of [[200, 300, 300, 'rgba(255,80,180,.35)'], [880, 700, 340, 'rgba(80,140,255,.35)'], [700, 200, 220, 'rgba(160,90,255,.35)']]) glow(ctx, x, y, rad, c);
        for (let k = 0; k < 160; k++) dot(ctx, r() * W, r() * H, 0.6 + r() * 1.8, `rgba(255,255,255,${0.3 + r() * 0.7})`);
        galaxy(ctx, 540, 560, 440, r);
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#ffb0d8'], [0.35, '#8a7cff'], [0.7, '#5ad8ff'], [1, '#ffe08a']]), 'rgba(255,255,255,.85)', 20, 34);
    };

    // ---------- 99 Hnízdo v měsíčním kráteru (Neuvěřitelně vzácná): šedý povrch Měsíce, krátery, Země na černém nebi ----------
    const craterBack = (ctx) => { ellipse(ctx, 540, NEST_Y + 6, 320, 70, '#4a4a52'); ellipse(ctx, 540, NEST_Y + 2, 290, 56, '#2e2e34'); };
    const craterFront = (ctx) => {
        ctx.save(); ctx.beginPath(); ctx.ellipse(540, NEST_Y + 6, 330, 130, 0, 0, Math.PI); ctx.lineTo(210, NEST_Y - 10); ctx.closePath();
        ctx.fillStyle = linear(ctx, 0, NEST_Y - 10, 0, NEST_Y + 136, [[0, '#c8c8d0'], [0.4, '#9a9aa4'], [1, '#5a5a62']]); ctx.fill(); ctx.restore();
        const r = rng(seedOf('mesic|okraj'));
        for (let k = 0; k < 16; k++) { const a = 0.15 + r() * 2.8; const x = 540 + Math.cos(a) * 280 * (0.6 + r() * 0.4); const y = NEST_Y + 20 + Math.sin(a) * 90 * (0.5 + r() * 0.5); ellipse(ctx, x, y, 14 + r() * 18, 6 + r() * 7, 'rgba(60,60,70,.55)'); }
    };
    const paintMoon = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#000006'], [0.6, '#060818'], [1, '#101018']]));
        const r = rng(seedOf('mesic|nebe'));
        for (let k = 0; k < 180; k++) dot(ctx, r() * W, r() * 780, 0.6 + r() * 1.8, `rgba(255,255,255,${0.3 + r() * 0.7})`);
        // Země
        glow(ctx, 790, 300, 230, 'rgba(120,180,255,.45)');
        ctx.save(); ctx.beginPath(); ctx.arc(790, 300, 150, 0, Math.PI * 2); ctx.clip();
        fill(ctx, radial(ctx, 740, 250, 10, 190, [[0, '#7ac8ff'], [0.7, '#1a5ab0'], [1, '#0a2a60']]), 640, 150, 300, 300);
        ctx.fillStyle = '#3a9a4a'; for (const [x, y, rx, ry] of [[740, 260, 60, 40], [820, 340, 70, 45], [860, 230, 35, 55]]) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 0.7; cloud(ctx, 720, 330, 26, '#ffffff'); cloud(ctx, 850, 200, 22, '#ffffff');
        ctx.globalAlpha = 1; fill(ctx, linear(ctx, 640, 0, 940, 0, [[0, 'rgba(0,0,0,0)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,10,.75)']]), 640, 150, 300, 300);
        ctx.restore();
        // Povrch Měsíce
        ctx.fillStyle = linear(ctx, 0, 760, 0, H, [[0, '#b0b0b8'], [1, '#5a5a62']]); ctx.beginPath(); ctx.moveTo(0, 820); ctx.quadraticCurveTo(300, 740, 560, 790); ctx.quadraticCurveTo(820, 830, W, 760); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
        for (const [x, y, rx] of [[140, 860, 70], [930, 840, 90], [330, 960, 50]]) { ellipse(ctx, x, y, rx, rx * 0.28, 'rgba(60,60,70,.5)'); ellipse(ctx, x, y - 4, rx * 0.86, rx * 0.2, 'rgba(40,40,48,.55)'); }
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#e8e8f0'], [0.4, '#9aa0b0'], [0.7, '#f4f4fa'], [1, '#6a7080']]), 'rgba(170,210,255,.9)', 22, 34);
    };

    // ---------- 100 Fénixí hnízdo (Mega vzácná, malovaný podklad vejce-fenixi.webp; kreslená náhrada): ohnivá křídla za vejcem, žhavé uhlíky, zlatý rám, hnízdo z hořících větviček ----------
    const flameFeather = (ctx, x, y, len, a, w) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.4, -w, len, 0); ctx.quadraticCurveTo(len * 0.4, w * 0.6, 0, 0);
        ctx.fillStyle = linear(ctx, 0, 0, len, 0, [[0, '#ffe08a'], [0.4, '#ff8a1a'], [0.8, '#d82a0a'], [1, 'rgba(160,20,0,0)']]); ctx.fill();
        ctx.restore();
    };
    const fireNest = strokesNest(['#ffb43a', '#ff7a1a', '#ffe08a', '#d84a0a', '#8a3a10'], '#4a1406', { seed: 'fenix', lw: 6, count: 380 });
    const paintPhoenix = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#2a0404'], [0.45, '#7a1006'], [1, '#1a0202']]));
        glow(ctx, 540, 620, 560, 'rgba(255,120,30,.6)');
        // Křídla z plamenných per (vějíř na obě strany)
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (const side of [-1, 1]) for (let k = 0; k < 13; k++) { const a = side < 0 ? Math.PI - 0.3 + k * 0.13 : 0.3 - k * 0.13; flameFeather(ctx, 540 + side * 40, 680, 300 + Math.sin(k / 12 * Math.PI) * 160, a, 70); }
        ctx.restore();
        const r = rng(seedOf('fenix|uhliky'));
        for (let k = 0; k < 70; k++) dot(ctx, r() * W, r() * 980, 1.5 + r() * 3, `rgba(255,${150 + r() * 100},60,${0.4 + r() * 0.6})`);
        frame(ctx, linear(ctx, 0, 0, W, H, [[0, '#fff0b0'], [0.3, '#d8a030'], [0.55, '#fff6d0'], [0.8, '#b8781a'], [1, '#6a3a08']]), 'rgba(255,90,20,.9)', 30, 30);
        // Zlaté ornamenty v rozích: plamínky
        for (const [x, y, a] of [[70, 70, 0.78], [1010, 70, 2.36], [70, 1442, -0.78], [1010, 1442, -2.36]]) for (let k = -1; k <= 1; k++) flameFeather(ctx, x, y, 110, a + k * 0.35, 30);
    };

    // ---------- 101 Hnízdo na duhovém mostě (Mega vzácná, podklad vejce-duhove.webp; kreslená náhrada): nebe s oblaky, duha přes celou kartu, létající ostrůvky, hnízdo v oblaku ----------
    const RAINBOW = ['#ff4a5a', '#ff9a3a', '#ffe04a', '#4ad86a', '#3aa8ff', '#6a5aff', '#b05aff'];
    const cloudBack = (ctx) => { for (let k = 0; k < 9; k++) dot(ctx, 300 + k * 60, NEST_Y - 10 + Math.sin(k) * 10, 56, 'rgba(240,246,255,.95)'); };
    const cloudFront = (ctx) => {
        for (let k = 0; k < 11; k++) { const x = 250 + k * 58; const y = NEST_Y + 40 + Math.sin(k * 1.3) * 16; dot(ctx, x, y + 6, 66, 'rgba(180,200,230,.6)'); dot(ctx, x, y, 64, '#ffffff'); }
        for (let k = 0; k < 6; k++) dot(ctx, 300 + k * 96, NEST_Y + 10, 40, 'rgba(255,255,255,.9)');
    };
    const paintRainbow = (ctx) => {
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#6ab8ff'], [0.5, '#c8e8ff'], [1, '#fff0f8']]));
        // Duha
        ctx.save(); ctx.lineWidth = 34; RAINBOW.forEach((c, k) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(540, 980, 560 - k * 32, Math.PI, 0); ctx.stroke(); }); ctx.restore();
        cloud(ctx, 120, 960, 90, '#ffffff'); cloud(ctx, 960, 960, 90, '#ffffff');
        // Létající ostrůvky s vodopádky
        for (const [x, y, s] of [[180, 330, 1], [900, 270, 0.8]]) {
            ctx.fillStyle = '#7a5a3a'; poly(ctx, [[x - 90 * s, y], [x + 90 * s, y], [x + 30 * s, y + 90 * s], [x - 20 * s, y + 110 * s]]); ctx.fill();
            ellipse(ctx, x, y, 95 * s, 22 * s, '#5ab84a');
            fill(ctx, linear(ctx, 0, y, 0, y + 200 * s, [[0, 'rgba(200,240,255,.9)'], [1, 'rgba(200,240,255,0)']]), x + 30 * s, y, 14 * s, 200 * s);
            for (let k = 0; k < 3; k++) { ctx.fillStyle = '#2a8a3a'; ctx.beginPath(); ctx.arc(x - 40 * s + k * 34 * s, y - 24 * s, 24 * s, 0, Math.PI * 2); ctx.fill(); }
        }
        frame(ctx, linear(ctx, 0, 0, W, H, RAINBOW.map((c, k) => [k / (RAINBOW.length - 1), c])), 'rgba(255,255,255,.95)', 26, 38);
    };

    // ---------- 102 Klenotnické hnízdo (Luxusní, podklad vejce-klenotnicke.webp + vlasový rám; kreslená náhrada): tmavě vínový samet, zlaté filigránové hnízdo s drobnými drahokamy ----------
    // Luxusní hnízda jsou miska: okraj je elipsa nad spodkem vejce, přední stěna zakryje spodek vejce a sahá pod horní hranu panelu
    const BOWL = { y: NEST_Y - 38, rx: 270, ry: 46, depth: 130 };
    const bowlWall = (ctx) => {
        const { y, rx, ry, depth } = BOWL;
        ctx.beginPath(); ctx.moveTo(540 - rx, y); ctx.ellipse(540, y, rx, ry, 0, Math.PI, 0, true);
        ctx.bezierCurveTo(540 + rx, y + depth * 0.7, 540 + rx * 0.7, y + depth, 540, y + depth); ctx.bezierCurveTo(540 - rx * 0.7, y + depth, 540 - rx, y + depth * 0.7, 540 - rx, y); ctx.closePath();
    };
    const rimHalf = (ctx, front, color, lw) => { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(540, BOWL.y, BOWL.rx, BOWL.ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke(); ctx.restore(); };
    const filigreeBack = (ctx) => {
        ellipse(ctx, 540, BOWL.y, BOWL.rx, BOWL.ry, radial(ctx, 540, BOWL.y + 10, 10, BOWL.rx, [[0, '#1a0206'], [1, '#4a2a10']]));
        rimHalf(ctx, false, linear(ctx, 270, 0, 810, 0, [[0, '#a8782a'], [0.5, '#ffe6a0'], [1, '#a8782a']]), 5);
    };
    const filigreeFront = (ctx) => {
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.5)', 24, 0, 8); bowlWall(ctx); ctx.fillStyle = linear(ctx, 0, BOWL.y, 0, BOWL.y + BOWL.depth, [[0, '#3a1a08'], [1, '#120404']]); ctx.fill(); ctx.restore();
        ctx.save(); bowlWall(ctx); ctx.clip();
        ctx.strokeStyle = linear(ctx, 270, 0, 810, 0, [[0, '#a8782a'], [0.5, '#ffe6a0'], [1, '#a8782a']]); ctx.lineWidth = 3;
        // Spirálky filigránu ve dvou řadách
        for (const [row, n] of [[0, 9], [1, 8]]) for (let k = 0; k < n; k++) {
            const x = 540 + (k - (n - 1) / 2) * 58; const y = BOWL.y + 44 + row * 52 + Math.cos((x - 540) / BOWL.rx * Math.PI / 2) * 12;
            for (const sgn of [-1, 1]) { ctx.beginPath(); for (let t = 0; t < 24; t++) { const ang = t * 0.45; const q = 3 + t * 1.05; ctx.lineTo(x + sgn * Math.cos(ang) * q, y + Math.sin(ang) * q * 0.8); } ctx.stroke(); }
        }
        ctx.restore();
        rimHalf(ctx, true, linear(ctx, 270, 0, 810, 0, [[0, '#a8782a'], [0.5, '#fff0c0'], [1, '#a8782a']]), 7);
        for (const [k, c] of [[0.3, '#c81a3a'], [0.85, '#1a9a5a'], [1.57, '#2a5ad8'], [2.29, '#1a9a5a'], [2.84, '#c81a3a']]) gem(ctx, 540 + Math.cos(k) * BOWL.rx, BOWL.y + Math.sin(k) * BOWL.ry, 15, c);
    };
    const paintJeweler = (ctx) => {
        fill(ctx, radial(ctx, 540, 600, 40, 900, [[0, '#5a1424'], [0.6, '#2a0610'], [1, '#100206']]));
        // Měkké světlo shora (reflektor vitríny)
        glow(ctx, 540, 520, 420, 'rgba(255,220,200,.22)');
        hairFrame(ctx, '#d8b870');
    };

    // ---------- 103 Sametové hnízdo (Luxusní, podklad vejce-sametove.webp + vlasový rám; kreslená náhrada): půlnočně modrý samet, hnízdo jako sametový polštářek s perlovou šňůrou ----------
    const pearls = (ctx, front) => { for (let k = 0; k <= 22; k++) { const ang = (front ? 0 : Math.PI) + k / 22 * Math.PI; const x = 540 + Math.cos(ang) * BOWL.rx; const y = BOWL.y + Math.sin(ang) * BOWL.ry; dot(ctx, x, y, 10, radial(ctx, x - 3, y - 3, 1, 12, [[0, '#ffffff'], [0.6, '#ece4f0'], [1, '#a8a0b8']])); } };
    const velvetBack = (ctx) => { ellipse(ctx, 540, BOWL.y, BOWL.rx, BOWL.ry, radial(ctx, 540, BOWL.y + 8, 10, BOWL.rx, [[0, '#04061a'], [1, '#2a3478']])); pearls(ctx, false); };
    const velvetFront = (ctx) => {
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.55)', 26, 0, 8); bowlWall(ctx);
        ctx.fillStyle = linear(ctx, 0, BOWL.y, 0, BOWL.y + BOWL.depth, [[0, '#5a6ac8'], [0.3, '#2a3488'], [1, '#080c2a']]); ctx.fill(); ctx.restore();
        // Sametový lesk (měkký světlý pruh)
        ctx.save(); bowlWall(ctx); ctx.clip(); glow(ctx, 470, BOWL.y + 40, 160, 'rgba(190,200,255,.35)'); ctx.restore();
        pearls(ctx, true);
    };
    const paintVelvet = (ctx) => {
        fill(ctx, radial(ctx, 540, 560, 40, 900, [[0, '#26306a'], [0.6, '#0e1236'], [1, '#04060e']]));
        glow(ctx, 540, 540, 400, 'rgba(210,220,255,.18)');
        hairFrame(ctx, '#c8ccd8');
    };

    const LUX = { panel: 'rgba(8,6,10,.78)', stroke2: 'rgba(255,255,255,.12)' };
    Object.assign(STYLES, {
        lucni: {
            name: 'Hnízdo v rozkvetlé louce', fonts: ['baloo', 'fredoka'],
            draw: drawEggCard({ paint: paintMeadow, back: meadowNest.back, front: meadowNest.front, halo: 'rgba(255,255,220,.85)', panel: 'rgba(250,252,236,.95)', stroke: '#6aa83a', stroke2: 'rgba(106,168,58,.35)', ink: '#24401a', ink2: '#466a32', accent: '#d8781a', fonts: { name: 'baloo', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, nameWeight: 800 }, 'lucni')
        },
        strecha: {
            name: 'Hnízdo pod střechou', fonts: ['patrick', 'kalamBold'],
            draw: drawEggCard({ paint: paintRoof, back: roofNest.back, front: roofNest.front, halo: 'rgba(255,240,200,.8)', panel: 'rgba(252,240,222,.95)', stroke: '#8a3418', stroke2: 'rgba(138,52,24,.35)', ink: '#3a1a0a', ink2: '#6a3e22', accent: '#b0401a', fonts: { name: 'kalamBold', head: 'patrick', body: 'patrick', italic: 'patrick' }, nameSize: 92 }, 'strecha')
        },
        podzimni: {
            name: 'Podzimní hnízdo', fonts: ['abril', 'oldStd', 'oldStdBold', 'oldStdItalic'],
            draw: drawEggCard({ paint: paintAutumn, back: autumnNest.back, front: autumnNest.front, halo: 'rgba(255,240,190,.85)', panel: 'rgba(252,236,210,.95)', stroke: '#a8401a', stroke2: 'rgba(168,64,26,.35)', ink: '#3a1606', ink2: '#6a3a1a', accent: '#c0501a', fonts: { name: 'abril', head: 'oldStdBold', body: 'oldStd', italic: 'oldStdItalic' }, nameWeight: 400 }, 'podzimni')
        },
        kvetinac: {
            name: 'Hnízdo v květináči na okně', fonts: ['dancing', 'comfortaa'],
            draw: drawEggCard({ paint: paintWindow, back: potNest.back, front: potFront, halo: 'rgba(255,240,220,.85)', panel: 'rgba(255,250,244,.95)', stroke: '#7a9ab0', stroke2: 'rgba(122,154,176,.35)', ink: '#2a3440', ink2: '#4a5a6a', accent: '#c0402a', fonts: { name: 'dancing', head: 'comfortaa', body: 'comfortaa', italic: 'comfortaa' }, nameSize: 100 }, 'kvetinac')
        },
        mapove: {
            name: 'Hnízdo v knihovně starých map', fonts: ['pirata', 'oldStd', 'oldStdBold', 'oldStdItalic'],
            draw: drawEggCard({ paint: paintMaps, back: mapNest.back, front: mapFront, halo: 'rgba(255,236,190,.8)', panel: 'rgba(242,226,186,.96)', stroke: '#7a4a1a', stroke2: 'rgba(122,74,26,.35)', ink: '#3a2008', ink2: '#5e3e1a', accent: '#a0301a', fonts: { name: 'pirata', head: 'oldStdBold', body: 'oldStd', italic: 'oldStdItalic' }, nameSize: 96, nameWeight: 400 }, 'mapove')
        },
        majak: {
            name: 'Hnízdo na majáku', fonts: ['oswald', 'rubik'],
            draw: drawEggCard({ paint: paintLighthouse, back: rockNest.back, front: rockNest.front, halo: 'rgba(255,240,190,.75)', eggGlow: 'rgba(255,240,190,.9)', panel: 'rgba(8,22,48,.86)', stroke: '#f0d68c', stroke2: 'rgba(240,214,140,.3)', ink: '#f4f8ff', ink2: '#c4d6ee', accent: '#ffd98a', fonts: { name: 'oswald', head: 'oswald', body: 'rubik', italic: 'rubik' }, nameSize: 92, nameSpacing: 3 }, 'majak')
        },
        hodinove: {
            name: 'Hodinové mosazné hnízdo', fonts: ['cinzel', 'cormorant', 'cormorantItalic'],
            draw: drawEggCard({ paint: paintClock, back: brassNest.back, front: brassNest.front, halo: 'rgba(255,230,170,.7)', eggGlow: 'rgba(255,220,150,.9)', panel: 'rgba(40,24,10,.88)', stroke: '#e8c070', stroke2: 'rgba(232,192,112,.3)', ink: '#fff4dc', ink2: '#e0c8a0', accent: '#f0cf7a', fonts: { name: 'cinzel', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic' }, nameSize: 74, nameWeight: 700 }, 'hodinove')
        },
        sopecne: {
            name: 'Sopečné hnízdo', fonts: ['bebas', 'rubik'],
            draw: drawEggCard({ paint: paintVolcano, back: basaltNest.back, front: basaltFront, halo: 'rgba(255,160,80,.7)', eggGlow: 'rgba(255,140,60,.9)', panel: 'rgba(30,10,6,.88)', stroke: '#ff8a3a', stroke2: 'rgba(255,138,58,.3)', ink: '#fff0e4', ink2: '#ecc4a8', accent: '#ffb43a', fonts: { name: 'bebas', head: 'rubik', body: 'rubik', italic: 'rubik' }, nameSize: 112, nameSpacing: 4, nameWeight: 400 }, 'sopecne')
        },
        krystalove: {
            name: 'Hnízdo v krystalové jeskyni', fonts: ['cinzelDeco', 'cinzel', 'cormorantItalic'],
            draw: drawEggCard({ paint: paintCrystal, back: crystalBack, front: crystalFront, halo: 'rgba(220,190,255,.8)', eggGlow: 'rgba(210,180,255,.95)', panel: 'rgba(22,8,44,.86)', stroke: '#e0c8ff', stroke2: 'rgba(224,200,255,.3)', ink: '#faf4ff', ink2: '#d4c4ee', accent: '#c8f0ff', fonts: { name: 'cinzelDeco', head: 'cinzel', body: 'cinzel', italic: 'cormorantItalic' }, nameSize: 70, nameWeight: 900, after: (ctx) => { for (const [x, y, s] of [[160, 230, 18], [920, 250, 16], [250, 780, 12], [840, 720, 14]]) sparkle(ctx, x, y, s, '#ffffff', 'rgba(210,170,255,1)'); } }, 'krystalove')
        },
        rajske: {
            name: 'Hnízdo v rajské zahradě', fonts: ['playfair', 'playfairItalic'],
            draw: drawEggCard({ paint: paintParadise, back: paradiseNest.back, front: paradiseFront, halo: 'rgba(255,236,170,.85)', eggGlow: 'rgba(255,220,130,.95)', panel: 'rgba(6,40,34,.86)', stroke: '#ffd66e', stroke2: 'rgba(255,214,110,.3)', ink: '#fffbea', ink2: '#d8ecd0', accent: '#ffd66e', fonts: { name: 'playfair', head: 'playfair', body: 'playfair', italic: 'playfairItalic' }, nameWeight: 900, nameSize: 78 }, 'rajske')
        },
        koralove: {
            name: 'Hnízdo v korálovém útesu', fonts: ['dancing', 'fredoka'], live: 'glint',
            draw: drawEggCard({ paint: paintReef, back: reefFront.back, front: reefFront.front, after: sparks('rgba(120,240,255,1)'), halo: 'rgba(255,255,255,.6)', eggGlow: 'rgba(200,255,255,.95)', panel: 'rgba(4,40,62,.84)', stroke: '#ffd0a0', stroke2: 'rgba(255,208,160,.3)', ink: '#f0fcff', ink2: '#bfe6ee', accent: '#ffd04a', fonts: { name: 'dancing', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, nameSize: 100 }, 'koralove')
        },
        polarnizare: {
            name: 'Ledové hnízdo pod polární září', fonts: ['comfortaa'], live: 'glint',
            draw: drawEggCard({ paint: paintAurora, back: iceNest.back, front: iceNest.front, after: sparks('rgba(120,255,200,1)'), halo: 'rgba(190,255,230,.75)', eggGlow: 'rgba(170,255,220,.95)', panel: 'rgba(4,16,36,.86)', stroke: '#9affd8', stroke2: 'rgba(154,255,216,.3)', ink: '#f0fffa', ink2: '#bce4dc', accent: '#c8a8ff', fonts: { name: 'comfortaa', head: 'comfortaa', body: 'comfortaa', italic: 'comfortaa' }, nameSize: 70 }, 'polarnizare')
        },
        galakticke: {
            name: 'Galaktické hnízdo', fonts: ['chakraBold', 'comfortaa'], live: 'glint', assets: { bg: 'icons/karty/vejce-galakticke.webp' },
            draw: drawEggCard({ nest: { x: 545, y: 668, rx: 195, ry: 98 }, paint: paintGalaxy, back: stardustBack, front: stardustFront, after: sparks('rgba(200,170,255,1)'), halo: 'rgba(230,210,255,.75)', eggGlow: 'rgba(220,190,255,.95)', panel: 'rgba(6,4,20,.86)', stroke: '#c8b0ff', stroke2: 'rgba(200,176,255,.3)', ink: '#f8f4ff', ink2: '#cfc4ee', accent: '#ffb0d8', fonts: { name: 'chakraBold', head: 'chakraBold', body: 'comfortaa', italic: 'comfortaa' }, nameSize: 86 }, 'galakticke')
        },
        mesicni: {
            name: 'Hnízdo v měsíčním kráteru', fonts: ['chakraBold', 'comfortaa'], live: 'glint', assets: { bg: 'icons/karty/vejce-mesicni.webp' },
            draw: drawEggCard({ nest: { x: 540, y: 742, rx: 200, ry: 62 }, paint: paintMoon, back: craterBack, front: craterFront, after: sparks('rgba(170,210,255,1)'), halo: 'rgba(220,230,255,.7)', eggGlow: 'rgba(200,220,255,.9)', panel: 'rgba(8,8,18,.86)', stroke: '#c8d4f0', stroke2: 'rgba(200,212,240,.3)', ink: '#f4f6ff', ink2: '#c8cce0', accent: '#8ac0ff', fonts: { name: 'chakraBold', head: 'chakraBold', body: 'comfortaa', italic: 'comfortaa' }, nameSize: 80 }, 'mesicni')
        },
        fenixi: {
            name: 'Fénixí hnízdo', fonts: ['cinzelDeco', 'cinzel', 'cormorantItalic'], live: 'glint', assets: { bg: 'icons/karty/vejce-fenixi.webp' },
            draw: drawEggCard({ nest: { x: 545, y: 840, rx: 150, ry: 42 }, paint: paintPhoenix, back: fireNest.back, front: fireNest.front, after: sparks('rgba(255,150,40,1)'), halo: 'rgba(255,200,120,.85)', eggGlow: 'rgba(255,170,70,.95)', panel: 'rgba(40,6,2,.88)', stroke: '#ffd66e', stroke2: 'rgba(255,214,110,.3)', ink: '#fff6e0', ink2: '#f0d0a8', accent: '#ffb43a', fonts: { name: 'cinzelDeco', head: 'cinzel', body: 'cinzel', italic: 'cormorantItalic' }, nameSize: 80, nameWeight: 900 }, 'fenixi')
        },
        duhove: {
            name: 'Hnízdo na duhovém mostě', fonts: ['lilita', 'fredoka'], live: 'glint', assets: { bg: 'icons/karty/vejce-duhove.webp' },
            draw: drawEggCard({ nest: { x: 545, y: 815, rx: 160, ry: 45 }, paint: paintRainbow, back: cloudBack, front: cloudFront, after: sparks('rgba(255,170,230,1)'), halo: 'rgba(255,255,255,.85)', eggGlow: 'rgba(255,240,255,.95)', panel: 'rgba(255,255,255,.94)', stroke: '#8a6aff', stroke2: 'rgba(138,106,255,.3)', ink: '#2a2050', ink2: '#4a4478', accent: '#d8408a', fonts: { name: 'lilita', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, nameSize: 88, nameWeight: 400 }, 'duhove')
        },
        klenotnicke: {
            name: 'Klenotnické hnízdo', fonts: ['cinzel', 'cormorant', 'cormorantItalic'], live: 'lux', assets: { bg: 'icons/karty/vejce-klenotnicke.webp' },
            draw: drawEggCard({ nest: { x: 530, y: 655, rx: 195, ry: 70 }, overBg: (ctx) => hairFrame(ctx, '#d8b870'), paint: paintJeweler, back: filigreeBack, front: filigreeFront, halo: 'rgba(255,220,180,.45)', eggGlow: 'rgba(255,230,190,.6)', ...LUX, stroke: '#d8b870', ink: '#fbf2e0', ink2: '#d6c6a8', accent: '#e8c878', fonts: { name: 'cormorant', head: 'cinzel', body: 'cinzel', italic: 'cormorantItalic' }, nameSize: 92, nameWeight: 600, nameSpacing: 2 }, 'klenotnicke')
        },
        sametove: {
            name: 'Sametové hnízdo', fonts: ['cinzel', 'cormorant', 'cormorantItalic'], live: 'lux', assets: { bg: 'icons/karty/vejce-sametove.webp' },
            draw: drawEggCard({ nest: { x: 535, y: 805, rx: 185, ry: 65 }, overBg: (ctx) => hairFrame(ctx, '#c8ccd8'), paint: paintVelvet, back: velvetBack, front: velvetFront, halo: 'rgba(200,210,255,.4)', eggGlow: 'rgba(220,226,255,.6)', ...LUX, stroke: '#c8ccd8', ink: '#f4f6fb', ink2: '#c4c8d6', accent: '#d8dce8', fonts: { name: 'cormorant', head: 'cinzel', body: 'cinzel', italic: 'cormorantItalic' }, nameSize: 92, nameWeight: 600, nameSpacing: 2 }, 'sametove')
        }
    });
    C.addStyles(STYLES);
})(typeof self !== 'undefined' ? self : this);
