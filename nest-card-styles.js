// Styly sběratelské karty 6–30 (docs/SOVICKA.md oddíl 24) podle návrhů: kreslí se jen plátnem 1080 × 1512 ze skutečných dat tvora
// (Nest.cardData) a obrázků ze stejného původu, stejně jako styly 1–5 v nest-card.js. Kde návrh používal CSS efekty (mísení, filtry,
// masky, rozmazání), napodobuje je plátno: přechody, globalCompositeOperation, stíny a opakované vzory. Vzácnost stylu je jen v tabulce
// STYLE_TIER (nest-cards.js), písma se načtou, až když se styl kreslí.
(function (root) {
    'use strict';
    const C = root && root.MudrlantNestCard;
    if (!C) return;
    const { W, H, fam, text, textWidth, fitSize, wrap, fitBox, paragraph, rich, roundRect, starPath, sparkle, contain, canvas, recolor, gray, ink, gold, tile, rng, seedOf,
        shadow, noShadow, linear, radial, holo, TRAIT_ORDER, TRAIT_NAMES, starText, textsOf, tierAdj, signBadge } = C.helpers;
    const P = (d) => new root.Path2D(d);
    // 4. pád za „jde o“ (Hnízdní noviny): jde o super vzácného tvora, o vzácnou sovu
    const TIER_ACC = { 'běžný druh': 'běžný druh', 'vzácný druh': 'vzácný druh', 'super vzácný tvor': 'super vzácného tvora', 'legendární tvor': 'legendárního tvora', 'božský tvor': 'božského tvora' };
    const rad = (deg) => deg * Math.PI / 180;

    // ---------- Společné pomůcky stylů ----------
    // Údaje karty v jednom místě (texty jako v návrzích, vše skutečné z tvora)
    const info = (d) => {
        const t = textsOf(d);
        return {
            ...t, name: d.name, species: d.species, latin: d.latin, tierWord: t.tier, persona: d.personality || 'zatím tajemství', serial: d.serial,
            talent: d.talent ? { name: d.talent.name, stars: starText(d.talent.stars || 1), text: d.talent.text } : null,
            obor: d.obor ? { name: d.obor.name, stars: starText(d.obor.stars), topic: d.obor.topic } : null,
            signName: d.sign ? d.sign.name : 'žádné', colorName: d.color && d.color.id !== 'puvodni' ? d.color.name : 'Původní',
            year: String(d.hatched).slice(0, 4)
        };
    };
    // Tvor (tělo a šťastné oči) se stínem; sh = [barva, rozmazání, x, y]
    const creature = (ctx, A, x, y, w, h = w, sh = null) => {
        ctx.save();
        if (sh) shadow(ctx, sh[0], sh[1], sh[2] || 0, sh[3] || 0);
        if (A.body) ctx.drawImage(A.body, x, y, w, h);
        noShadow(ctx);
        if (A.eyes) ctx.drawImage(A.eyes, x, y, w, h);
        ctx.restore();
    };
    // Řádek z úseků { t, f } (různá písma a barvy); zmenší se, aby se vešel do maxW; align left | center | right; vrací šířku
    const inline = (ctx, runs, x, y, align = 'left', maxW = 0) => {
        const list = runs.filter(r => r && (r.img !== undefined || (r.t !== '' && r.t !== undefined)));
        let total = list.reduce((s, r) => s + (r.img !== undefined ? r.size + (r.gap || 8) : textWidth(ctx, String(r.t), r.f)), 0);
        const k = maxW && total > maxW ? maxW / total : 1;
        total *= k;
        let at = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
        for (const r of list) {
            if (r.img !== undefined) { if (r.img) ctx.drawImage(r.img, at, y - r.size * k * (r.lift || 0.8), r.size * k, r.size * k); at += (r.size + (r.gap || 8)) * k; continue; }
            const f = { ...r.f, size: r.f.size * k, spacing: (r.f.spacing || 0) * k };
            at += text(ctx, String(r.t), at, y, f);
        }
        return total;
    };
    // Text po kružnici (razítka, pečeti): střed nahoře (top) nebo dole (bottom), mezery mezi písmeny sp
    const arcText = (ctx, value, cx, cy, r, f, where = 'top', sp = 0) => {
        ctx.save();
        ctx.font = `${f.style || 'normal'} ${f.weight || 400} ${Math.round(f.size)}px ${f.family}`;
        ctx.fillStyle = f.color || '#000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const chars = [...String(value)];
        const widths = chars.map(ch => ctx.measureText(ch).width + sp);
        const total = widths.reduce((a, b) => a + b, 0) - sp;
        const dir = where === 'top' ? 1 : -1;
        let a = (where === 'top' ? -Math.PI / 2 : Math.PI / 2) - dir * total / 2 / r;
        chars.forEach((ch, i) => {
            const mid = a + dir * widths[i] / 2 / r;
            ctx.save();
            ctx.translate(cx + r * Math.cos(mid), cy + r * Math.sin(mid));
            ctx.rotate(mid + dir * Math.PI / 2);
            ctx.fillText(ch, 0, where === 'top' ? 0 : f.size * 0.72);
            ctx.restore();
            a += dir * widths[i] / r;
        });
        ctx.restore();
    };
    // Odstavec s úseky (rich z nest-card.js) se zkrácením zápisu: runs = [[text, f], ...]
    const para = (ctx, runs, x, y, maxW, maxH, lh, minScale = 0.6) => rich(ctx, runs.filter(Boolean).map(([t, f]) => ({ text: String(t), f })), x, y, maxW, maxH, lh, minScale);
    // Pera (pírka) vlastností: 5 kruhů, plné do hodnoty
    const pips = (ctx, n, x, y, size, gap, on, off, stroke = null, lw = 3) => {
        for (let i = 0; i < 5; i++) {
            const cx = x + size / 2 + i * (size + gap);
            ctx.beginPath(); ctx.arc(cx, y, size / 2 - (stroke ? lw / 2 : 0), 0, Math.PI * 2);
            ctx.fillStyle = i < n ? on : off;
            if (ctx.fillStyle && (i < n ? on : off)) ctx.fill();
            if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
        }
    };
    const fill = (ctx, color, x = 0, y = 0, w = W, h = H) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    const line = (ctx, x0, y0, x1, y1, color, lw = 2, dash = null) => { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); };
    const rrect = (ctx, x, y, w, h, r, fillStyle, stroke = null, lw = 2) => { roundRect(ctx, x, y, w, h, r); if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
    const rotated = (ctx, x, y, deg, fn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rad(deg)); fn(); ctx.restore(); };
    // Obrázek s vlastním stínem (drop-shadow z návrhu)
    const image = (ctx, img, x, y, w, h, sh = null, alpha = 1) => { if (!img) return; ctx.save(); ctx.globalAlpha = alpha; if (sh) shadow(ctx, sh[0], sh[1], sh[2] || 0, sh[3] || 0); ctx.drawImage(img, x, y, w, h); ctx.restore(); };
    // Šum (zrno papíru): náhodné tečky ze semínka
    const grain = (ctx, seed, n, color, x = 0, y = 0, w = W, h = H, r = 1.2) => { const R = rng(seed); ctx.fillStyle = color; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x + R() * w, y + R() * h, r * (0.5 + R()), 0, Math.PI * 2); ctx.fill(); } };
    const F = (key, size, color, extra = {}) => {
        const def = C.FONTS[key];
        const fb = /courier|jetbrains/i.test(key) ? 'mono' : /caveat|kalam|patrick|shantell|dancing/i.test(key) ? 'hand' : /oswald|bebas|baloo|lilita|fredoka|comfortaa|chakra|rubik/i.test(key) ? 'sans' : 'serif';
        return { family: fam(key, fb), weight: Number(String(def.weight).split(' ')[0]) || 400, style: def.style, size, color, ...extra };
    };
    // Rod textů o tvorovi podle jeho pohlaví (d.fem z Nest.cardData = !Nest.isMasc). Kde je podmětem název druhu (Puštík obecný,
    // Sova pálená), věta se píše bez shody s rodem (rod názvu sovy v datech není), u sovy přídavné jméno k „sova“ v ženském rodě.
    const fem = (d, a, b) => (d.fem ? a : b);
    // Registr stylů tohoto souboru (id → definice pro MudrlantNestCard.addStyles); každý styl se zapíše hned za svou kreslicí funkci
    const STYLES = {};
    // Odstíny šedi s kontrastem a jasem (filtr grayscale/contrast/brightness z návrhů; filtry plátna Safari neumí)
    const grayFull = (img, contrast = 1, bright = 1) => (img ? recolor(img, (l, a) => { const v = Math.max(0, Math.min(255, ((l - 0.5) * contrast + 0.5) * 255 * bright)); return [v, v, v, a]; }) : null);
    // Sepie s danou silou (filter: sepia(k) z návrhů) po pixelech
    const sepiaMix = (img, k) => {
        if (!img || !root.document) return img || null;
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const el = canvas(w, h);
        const c = el.getContext('2d');
        c.drawImage(img, 0, 0);
        try {
            const data = c.getImageData(0, 0, w, h);
            const px = data.data;
            for (let q = 0; q < px.length; q += 4) {
                const r = px[q]; const g = px[q + 1]; const b = px[q + 2];
                px[q] = Math.min(255, r * (1 - 0.607 * k) + g * 0.769 * k + b * 0.189 * k);
                px[q + 1] = Math.min(255, r * 0.349 * k + g * (1 - 0.314 * k) + b * 0.168 * k);
                px[q + 2] = Math.min(255, r * 0.272 * k + g * 0.534 * k + b * (1 - 0.869 * k));
            }
            c.putImageData(data, 0, 0);
        } catch (e) { return img; }
        return el;
    };
    // Přebarvení do jednoho tónu (sepie, hue-rotate z návrhů): l = jas 0–1 → barva
    const tone = (img, dark, light, alpha = 1) => (img ? recolor(img, (l, a) => [dark[0] + (light[0] - dark[0]) * l, dark[1] + (light[1] - dark[1]) * l, dark[2] + (light[2] - dark[2]) * l, a * alpha]) : null);

    // Dlaždice šumu (průhledné tečky) pro zrno pastelky, křídy a tisku: vymaže se jí kresba přes destination-out
    const noiseCache = {};
    const noiseTile = (seed, density = 0.45, size = 256) => {
        const key = `${seed}|${density}|${size}`;
        if (noiseCache[key]) return noiseCache[key];
        const el = canvas(size, size);
        const c = el.getContext('2d');
        const data = c.createImageData(size, size);
        const R = rng(seed);
        for (let p = 0; p < size * size; p++) { const v = R(); data.data[p * 4 + 3] = v < density ? Math.round(255 * (0.55 + 0.45 * R())) : 0; }
        c.putImageData(data, 0, 0);
        noiseCache[key] = el;
        return el;
    };
    // Vrstva kreslená „pastelkou“: kresba na vlastní plátno a pak zrno (feTurbulence + feComposite z návrhu)
    const crayon = (ctx, seed, draw, density = 0.42, w = W, h = H) => {
        const el = canvas(w, h);
        const c = el.getContext('2d');
        draw(c);
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = c.createPattern(noiseTile(seed, density), 'repeat');
        c.fillRect(0, 0, w, h);
        ctx.drawImage(el, 0, 0);
    };
    // Roztřesená čára a body kružnice (ruční kresba z návrhů)
    const wobble = (rnd, pts, j = 3) => { const p = new root.Path2D(); pts.forEach(([x, y], k) => { const X = x + (rnd() - 0.5) * j; const Y = y + (rnd() - 0.5) * j; if (k) p.lineTo(X, Y); else p.moveTo(X, Y); }); return p; };
    const circlePts = (cx, cy, rx, ry, n = 40, turn = 1.08) => Array.from({ length: n + 1 }, (_, k) => { const a = k / n * Math.PI * 2 * turn; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
    const lcg = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
    const stroke = (ctx, path, color, lw) => { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(path); };

    // ---------- Styl 7: Sešit s pastelkami ----------
    const drawNotebook = (ctx, d, A) => {
        const i = info(d);
        const owl = d.tier !== 'super' && !d.tvor;
        const egg = d.ck === 'e';
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#d8c3a0'], [1, '#bba07a']]));
        ctx.fillStyle = 'rgba(120,84,48,.10)';
        rotated(ctx, 540, 756, 2, () => { for (let x = -800; x < 800; x += 19) ctx.fillRect(x, -900, 3, 1800); });
        // List sešitu s kroužkovými otvory
        const page = canvas(1040, 1478);
        const pc = page.getContext('2d');
        pc.fillStyle = '#fdfcf6'; pc.fillRect(0, 0, 1040, 1478);
        pc.fillStyle = 'rgba(110,160,210,.30)';
        for (let y = 18; y < 1478; y += 45) pc.fillRect(0, y, 1040, 1.4);
        for (let x = 23; x < 1040; x += 45) pc.fillRect(x, 0, 1.4, 1478);
        pc.fillStyle = '#e8747a'; pc.fillRect(128, 0, 3, 1478);
        pc.fillStyle = radial(pc, 728, 443, 0, 620, [[0, 'rgba(255,255,255,.5)'], [0.7, 'rgba(255,255,255,0)']]); pc.fillRect(0, 0, 1040, 1478);
        pc.globalCompositeOperation = 'destination-out';
        pc.fillStyle = '#000';
        pc.beginPath();
        for (let y = 30; y < 1478; y += 60) { pc.moveTo(34 + 15, y); pc.arc(34, y, 15, 0, Math.PI * 2); }
        pc.fill();
        rotated(ctx, 22 + 520, 18 + 739, -0.6, () => {
            shadow(ctx, 'rgba(60,40,20,.35)', 30, 0, 14);
            ctx.drawImage(page, -520, -739);
        });
        noShadow(ctx);
        // Kresba pastelkami: sluníčko, mráček, tráva, kytičky, srdíčka, bublina, podtržení
        const rnd = lcg(21);
        crayon(ctx, 7, (c) => {
            for (let k = 0; k < 3; k++) stroke(c, wobble(rnd, circlePts(948, 196, 46 - k * 14, 44 - k * 14, 36), 4), '#f6b81e', 13);
            for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; stroke(c, wobble(rnd, [[948 + 62 * Math.cos(a), 196 + 62 * Math.sin(a)], [948 + 92 * Math.cos(a), 196 + 92 * Math.sin(a)]], 5), '#f39c12', 9); }
            for (const [x, y, r] of [[740, 700, 50], [800, 676, 60], [866, 702, 48]]) stroke(c, wobble(rnd, circlePts(x, y, r, r * 0.8, 30, 1.05), 4), '#6fa6e8', 8);
            const grass = new root.Path2D();
            for (let x = 150; x < 1010; x += 16) { if (x === 150) grass.moveTo(x, 872 + rnd() * 6); else grass.lineTo(x, 872 + rnd() * 6); grass.lineTo(x + 8 + rnd() * 4, 826 + rnd() * 24); }
            stroke(c, grass, '#3faa4b', 7);
            stroke(c, wobble(rnd, Array.from({ length: 30 }, (_, k) => [150 + k * 30, 880 + Math.sin(k) * 4]), 3), '#2e8b3e', 9);
            for (const [x, y, col] of [[250, 860, '#e85d9a'], [700, 852, '#9b59d0'], [960, 862, '#e85d9a']]) {
                stroke(c, wobble(rnd, [[x, y + 30], [x + 2, y - 10]], 2), '#2e8b3e', 6);
                for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; stroke(c, wobble(rnd, circlePts(x + 2 + 14 * Math.cos(a), y - 14 + 14 * Math.sin(a), 10, 10, 14), 2), col, 7); }
                c.fillStyle = '#f6c21e'; c.beginPath(); c.arc(x + 2, y - 14, 7, 0, Math.PI * 2); c.fill();
            }
            const heart = (cx, cy, s) => Array.from({ length: 61 }, (_, k) => { const t = k / 60 * Math.PI * 2 * 1.04; return [cx + s * Math.pow(Math.sin(t), 3), cy - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; });
            for (const [x, y, s] of [[660, 338, 1.5], [215, 352, 1.2], [600, 900, 1.0]]) stroke(c, wobble(rnd, heart(x, y, s * 16), 2), '#e85d9a', 6);
            stroke(c, wobble(rnd, circlePts(826, 500, 206, 128, 48, 1.02), 3), '#6b6f80', 3.2);
            stroke(c, wobble(rnd, [[680, 560], [610, 640], [700, 586]], 2), '#6b6f80', 3.2);
            stroke(c, wobble(rnd, [[176, 992], [430, 986]], 3), '#c0392b', 6);
            stroke(c, wobble(rnd, [[620, 992], [800, 988]], 3), '#c0392b', 6);
            stroke(c, wobble(rnd, circlePts(470, 1344, 42, 42, 30, 1.15), 2), '#d0262d', 4.5);
            // Jméno barevnými pastelkami
            const cols = ['#d63a2b', '#f2a81d', '#3faa4b', '#3b6fd1', '#9b59d0', '#e85d9a'];
            const name = i.name.toUpperCase();
            const nf = F('shantell', 150, '#000', { weight: 800 });
            const size = fitSize(c, name, { ...nf, spacing: 3 }, 660, 60);
            let at = 168;
            [...name].forEach((ch, k) => {
                const w = textWidth(c, ch, { ...nf, size }) + 3;
                rotated(c, at + w / 2, 92 + size * 0.75 + (rnd() - 0.5) * 14, (k % 2 ? 3 : -4) + rnd() * 3, () => text(c, ch, 0, size * 0.1, { ...nf, size, color: cols[k % cols.length] }, 'center'));
                at += w;
            });
            text(c, 'VLASTNOSTI', 178, 982, F('shantell', 34, '#c0392b', { weight: 700 }));
            text(c, 'CO UMÍ', 620, 982, F('shantell', 34, '#c0392b', { weight: 700 }));
            // Políčka vlastností vybarvená šrafou
            const BOX = { m: '#3b6fd1', o: '#e0452f', h: '#f2a81d', p: '#3faa4b' };
            TRAIT_ORDER.forEach((tr, k) => {
                const y = 1010 + 11 + k * 67.5;
                for (let q = 0; q < d.traits[tr]; q++) {
                    c.save(); c.beginPath(); c.rect(368 + q * 42.5 + 4.5, y + 4.5, 36, 36); c.clip();
                    c.translate(368 + q * 42.5 + 22.5, y + 22.5); c.rotate(rad(-55)); c.fillStyle = BOX[tr];
                    for (let s = -40; s < 40; s += 7) c.fillRect(s, -40, 5, 80);
                    c.restore();
                }
            });
        });
        // Popisky tužkou
        rotated(ctx, 180, 56, -2, () => text(ctx, egg ? 'Moje vejce z Hnízda' : owl ? 'Moje sova z Hnízda' : 'Můj tvor z Hnízda', 0, 36, F('patrick', 38, '#5b6478')));
        rotated(ctx, W - 60, 58, 1.5, () => text(ctx, `č. ${i.serial}`, 0, 30, F('patrick', 30, '#6d7488'), 'right'));
        rotated(ctx, 180, 258, -0.8, () => inline(ctx, [{ t: `${i.species} · `, f: F('patrick', 40, '#33405e') }, { t: i.tierWord, f: F('patrick', 40, '#c0392b') }, { t: ` · je ${i.persona}`, f: F('patrick', 40, '#33405e') }], 0, 38, 'left', 640));
        rotated(ctx, 150 + 260, 350 + 260, -3, () => creature(ctx, A, -260, -260, 520, 520, ['rgba(80,60,40,.25)', 4, 0, 6]));
        // Bublina: co se naučil (nebo co má rád)
        rotated(ctx, 826, 500, 2, () => {
            const small = i.sentence ? `V kvízu jsem se ${fem(d, 'naučila', 'naučil')}:` : d.favs.length ? 'Mám nejradši:' : `Ahoj, jsem ${i.name}!`;
            const body = i.sentence || (d.favs.length ? d.favs.join(' a ') : 'Zatím se učím.');
            const box = fitBox(ctx, body, F('patrick', 37, '#2b3550'), 360, 150, 1.08, 22);
            const top = -((34 + box.height) / 2);
            text(ctx, small, 0, top + 24, F('patrick', 28, '#7a6f86'), 'center');
            box.lines.forEach((ln, k) => text(ctx, ln, 0, top + 34 + box.size * (0.85 + k * 1.08), F('patrick', box.size, '#2b3550'), 'center'));
        });
        // Vlastnosti
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1010 + k * 67.5;
            text(ctx, TRAIT_NAMES[tr], 178, y + 47, F('patrick', 40, '#33405e'));
            ctx.strokeStyle = '#4b5677'; ctx.lineWidth = 2.5;
            for (let q = 0; q < 5; q++) { roundRect(ctx, 368 + q * 42.5 + 1.25, y + 11 + 1.25, 42.5, 42.5, 3); ctx.stroke(); }
        });
        // Co umí
        const K = F('patrick', 33, '#8a6d9c');
        const V = F('patrick', 33, '#33405e');
        const ST = F('patrick', 33, '#e0a21a', { spacing: 1 });
        const SM = F('patrick', 27, '#5d6478');
        let y = 1000;
        const row = (runs) => { inline(ctx, runs, 620, y + 34, 'left', 400); y += 45; };
        const small = (value, maxH) => { const box = paragraph(ctx, value, 620, y + 2, SM, 400, maxH, 1.11, 18); y += box.height + 10; };
        if (i.talent) { row([{ t: 'Talent: ', f: K }, { t: `${i.talent.name} `, f: V }, { t: i.talent.stars, f: ST }]); small(i.talent.text, 64); }
        row([{ t: 'Obor: ', f: K }, { t: i.obor ? `${i.obor.name} ` : 'zatím žádný', f: V }, i.obor ? { t: i.obor.stars, f: ST } : null]);
        row([{ t: `${i.hatchedWord}: `, f: K }, { t: i.date, f: V }]);
        row([{ t: 'Znamení: ', f: K }, { t: i.signName, f: V }]);
        if (d.sign && d.sign.text && y < 1300) small(d.sign.text, 1330 - y);
        // Pochvala, razítko Mudrlanta a pastelky
        rotated(ctx, 180, 1318, -4, () => text(ctx, owl && !egg ? 'Krásná sova!' : 'Výborně!', 0, 46, F('kalamBold', 44, '#d0262d')));
        rotated(ctx, 452, 1300, -4, () => text(ctx, '1', 0, 66, F('kalamBold', 64, '#d0262d')));
        const st = stampLayer(160, 160, 13, (c) => {
            c.strokeStyle = '#6a3fa0';
            c.lineWidth = 4; c.beginPath(); c.arc(80, 80, 74, 0, Math.PI * 2); c.stroke();
            c.lineWidth = 2; c.beginPath(); c.arc(80, 80, 46, 0, Math.PI * 2); c.stroke();
            arcText(c, 'MUDRLANT CHVÁLÍ ✦ HNÍZDO ✦', 80, 80, 54, F('oswald', 17, '#6a3fa0', { weight: 600 }), 'top', 2.6);
            if (A.logoInk) contain(c, A.logoInk, 41, 35, 78, 78);
        }, 260);
        ctx.save(); ctx.globalAlpha = 0.82; ctx.globalCompositeOperation = 'multiply';
        rotated(ctx, 628, 1398, -12, () => ctx.drawImage(st, -80, -80));
        ctx.restore();
        const pencil = (x, y, deg, l, c, dk) => rotated(ctx, x, y + 23, deg, () => {
            shadow(ctx, 'rgba(50,30,10,.35)', 6, 0, 8);
            roundRect(ctx, 70, -23, 490, 46, [0, 6, 6, 0]);
            ctx.fillStyle = linear(ctx, 0, -23, 0, 23, [[0, l], [0.3, l], [0.3, c], [0.7, c], [0.7, dk], [1, dk]]); ctx.fill();
            noShadow(ctx);
            ctx.fillStyle = linear(ctx, 0, -23, 0, 23, [[0, '#f2d4a6'], [1, '#d9a86a']]);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(72, -23); ctx.lineTo(72, 23); ctx.closePath(); ctx.fill();
            ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -8.3); ctx.lineTo(26, 8.3); ctx.closePath(); ctx.fill();
        });
        pencil(760, 1390, -18, '#f07a6a', '#d63a2b', '#a3261b');
        pencil(800, 1446, -8, '#7fb0f2', '#3b6fd1', '#28509e');
        pencil(730, 1474, -2, '#ffd36b', '#f2a81d', '#c27d0b');
    };

    // Odstavec do bloku (zarovnání do bloku, poslední řádek vlevo); runs = [[text, f], ...], indent = { lines, by } (iniciála).
    // Zmenší písmo, dokud se nevejde do maxH. Vrací { height, lines }.
    const justify = (ctx, runs, x, y, w, maxH, lh, { indent = null, minScale = 0.7, align = 'justify' } = {}) => {
        const layout = (k) => {
            const words = [];
            for (const [t, f0] of runs.filter(Boolean)) {
                const f = { ...f0, size: f0.size * k };
                String(t).replace(/(?<=^|[\s ])([vVkKsSzZoOuUaAiI]) /g, '$1 ').split(/\s+/).filter(Boolean).forEach(word => words.push({ word, f, w: textWidth(ctx, word, f), sp: textWidth(ctx, ' ', f) }));
            }
            const lines = [[]];
            let used = 0;
            const avail = (n) => w - (indent && n < indent.lines ? indent.by : 0);
            for (const item of words) {
                const line = lines[lines.length - 1];
                const add = (line.length ? item.sp : 0) + item.w;
                if (line.length && used + add > avail(lines.length - 1)) { lines.push([item]); used = item.w; } else { line.push(item); used += add; }
            }
            const size = runs.find(Boolean)[1].size * k;
            return { lines, size, height: lines.length * size * lh };
        };
        let k = 1;
        let out = layout(k);
        while (k > minScale && out.height > maxH) { k -= 0.03; out = layout(k); }
        out.lines.forEach((line, n) => {
            const left = x + (indent && n < indent.lines ? indent.by : 0);
            const width = w - (left - x);
            const words = line.reduce((s, item) => s + item.w, 0);
            const natural = line.reduce((s, item, q) => s + item.w + (q ? item.sp : 0), 0);
            const gap = align === 'justify' && n < out.lines.length - 1 && line.length > 1 ? (width - words) / (line.length - 1) : null;
            let at = align === 'center' ? left + (width - natural) / 2 : left;
            const by = y + out.size * (0.85 + n * lh);
            line.forEach((item, q) => { if (q) at += gap === null ? item.sp : 0; text(ctx, item.word, at, by, item.f); at += item.w + (gap !== null && q < line.length - 1 ? gap : 0); });
        });
        return out;
    };
    const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
    const MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
    const WEEKDAYS = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];
    const longDate = (day) => { const [y, m, dd] = day.split('-').map(Number); return `${dd}. ${MONTHS[m - 1]} ${y}`; };
    const weekday = (day) => { const [y, m, dd] = day.split('-').map(Number); return WEEKDAYS[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]; };
    // Rastr jako v novinách: obrázek v odstínech šedi → tečky pod úhlem (průměr podle tmavosti)
    const halftone = (ctx, src, x, y, w, h, cell, ink, paper, angle = 30) => {
        const c = src.getContext('2d');
        let px = null;
        try { px = c.getImageData(0, 0, w, h).data; } catch (e) { ctx.drawImage(src, x, y); return; }
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.fillStyle = paper; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = ink;
        const a = rad(angle);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const R = Math.hypot(w, h);
        for (let v = -R; v < R; v += cell) {
            for (let u = -R; u < R; u += cell) {
                const px0 = w / 2 + u * ca - v * sa;
                const py0 = h / 2 + u * sa + v * ca;
                if (px0 < -cell || py0 < -cell || px0 > w + cell || py0 > h + cell) continue;
                const sx = Math.min(w - 1, Math.max(0, Math.round(px0)));
                const sy = Math.min(h - 1, Math.max(0, Math.round(py0)));
                const p = (sy * w + sx) * 4;
                const l = (0.3 * px[p] + 0.59 * px[p + 1] + 0.11 * px[p + 2]) / 255;
                // Jako v návrhu: bod rastru (0 uprostřed, 1 na 5,2 px) + jas, tmavé pod prahem 0,95
                const r = cell * 0.7 * (0.95 - l);
                if (r < 0.5) continue;
                ctx.beginPath(); ctx.arc(x + px0, y + py0, r, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
    };

    // ---------- Styl 8: Mimořádné vydání (Hnízdní noviny) ----------
    const drawNews = (ctx, d, A) => {
        const i = info(d);
        const INK = '#1d1a17';
        ctx.save(); ctx.translate(540, 680); ctx.scale(1.2, 0.9);
        ctx.fillStyle = radial(ctx, 0, 0, 0, 900, [[0.4, '#efe8d6'], [1, '#e2d6b9']]); ctx.fillRect(-540, -760, 1080, 1700);
        ctx.restore();
        fill(ctx, linear(ctx, 0, 0, W, 0, [[0, 'rgba(90,70,40,.06)'], [0.08, 'rgba(90,70,40,0)'], [0.92, 'rgba(90,70,40,0)'], [1, 'rgba(90,70,40,.08)']]));
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0.493, 'rgba(90,70,40,0)'], [0.498, 'rgba(90,70,40,.13)'], [0.502, 'rgba(255,255,255,.35)'], [0.509, 'rgba(255,255,255,0)']]));
        const R = lcg(5);
        for (let k = 0; k < 900; k++) { const x = R() * 1080; const y = R() * 1512; const r = 0.5 + R() * 1.1; const c = R() < 0.7 ? '138,122,90' : '74,64,48'; ctx.fillStyle = `rgba(${c},${(0.2 + R() * 0.5) * 0.35})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        const L = 50;
        const RR = 1030;
        const dbl = (y) => { line(ctx, L, y, RR, y, INK, 1.7); line(ctx, L, y + 3.4, RR, y + 3.4, INK, 1.7); };
        // Hlavička: ucha a titul
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.strokeRect(L + 1, 55, 174, 122); ctx.strokeRect(RR - 175, 55, 174, 122);
        if (A.logoGray) contain(ctx, A.logoGray, L + 10, 74, 64, 84);
        text(ctx, 'VYDÁVÁ', L + 84, 82, F('oswald', 17, INK, { weight: 600, spacing: 2.4 }));
        paragraph(ctx, 'Mudrlant, redakce v Sovím lese', L + 84, 84, F('oldStd', 18, INK), 84, 84, 1.15, 12);
        text(ctx, 'ZNAMENÍ', RR - 88, 82, F('oswald', 17, INK, { weight: 600, spacing: 2.4 }), 'center');
        if (d.sign) signBadge(ctx, d.sign.id, RR - 88, 103, 15, INK, 'rgba(0,0,0,0)', d.ordinal);
        else {
            ctx.save(); ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(RR - 88, 103, 7, 0, Math.PI * 2); ctx.fill();
            for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(RR - 88 + 10 * Math.cos(a), 103 + 10 * Math.sin(a)); ctx.lineTo(RR - 88 + 16 * Math.cos(a), 103 + 16 * Math.sin(a)); ctx.stroke(); }
            ctx.restore();
        }
        paragraph(ctx, d.sign ? d.sign.name : 'žádné, nad hnízdem jasno', RR - 168, 122, F('oldStd', 18, INK), 160, 48, 1.15, 12, 'center');
        const mast = 'Hnízdní noviny';
        text(ctx, mast, 540, 136, { ...F('fraktur', 82, INK), size: fitSize(ctx, mast, F('fraktur', 82, INK), 600, 50) }, 'center');
        dbl(193);
        const dl = F('oswald', 18, INK, { spacing: 2.9 });
        text(ctx, `ROČNÍK I · ČÍSLO ${d.ordinal}`, L + 2, 226, dl);
        text(ctx, `${weekday(d.hatched)} ${longDate(d.hatched)}`.toUpperCase(), 540, 226, dl, 'center');
        text(ctx, 'ZDARMA', RR - 2, 226, dl, 'right');
        line(ctx, L, 241, RR, 241, INK, 2);
        fill(ctx, '#b3261e', L, 255, 980, 62);
        ctx.strokeStyle = '#fbf3e2'; ctx.lineWidth = 2; ctx.strokeRect(L + 4, 259, 972, 54);
        text(ctx, 'MIMOŘÁDNÉ VYDÁNÍ', 540 + 7, 304, F('bebas', 50, '#fbf3e2', { spacing: 15 }), 'center');
        // Titulek a perex
        // Karta vejce (oddíl 30): zpráva o vejci, ne o vylíhnutí
        const head = d.ck === 'e' ? `V HNÍZDĚ SE OBJEVILO ${String(d.tierWord).toUpperCase()}!` : d.ck === 'b' ? `Z BALÍČKU KARET: ${d.short.toUpperCase()}!` : `NOVÉ MLÁDĚ V HNÍZDĚ: ${d.short.toUpperCase()}!`;
        const hb = fitBox(ctx, head, F('playfair', 88, INK, { weight: 900 }), 980, 180, 0.98, 50);
        hb.lines.forEach((ln, k) => text(ctx, ln, 540, 335 + hb.size * (0.78 + k * 0.98), F('playfair', hb.size, INK, { weight: 900 }), 'center'));
        const deck = d.ck === 'e' ? `${i.name}. ${d.fact}` : d.ck === 'b' ? `${cap(i.species)}${d.color && d.color.id !== 'puvodni' ? ` v barvě ${i.colorName}` : ''} na sběratelské kartě z ${d.trade ? 'výměny' : 'balíčku karet'}.` : `${cap(i.species)}${d.color ? ` v barvě ${i.colorName}` : ''} se jmenuje ${i.name}.${d.personality ? ` Povahou je ${d.personality.toLowerCase()}.` : ''}`;
        justify(ctx, [[deck, F('playfairItalic', 30, INK)]], 80, 517, 920, 74, 1.18, { align: 'center', minScale: 0.75 });
        line(ctx, L, 600, RR, 600, INK, 1.5);
        // Fotka v rastru
        const ph = canvas(560, 470);
        const pc = ph.getContext('2d');
        pc.fillStyle = linear(pc, 0, 0, 0, 470, [[0, '#8f8f8f'], [0.58, '#c4c4c4'], [0.59, '#e2e2e2'], [1, '#b4b4b4']]); pc.fillRect(0, 0, 560, 470);
        pc.fillStyle = '#a6a6a6';
        const pts = [[0, 1], [0.08, 0.4], [0.18, 0.7], [0.3, 0.1], [0.42, 0.6], [0.55, 0.2], [0.68, 0.75], [0.8, 0.3], [0.92, 0.66], [1, 0.45], [1, 1]];
        pc.beginPath(); pts.forEach(([px, py], k) => { const X = -40 + px * 640; const Y = 168 + py * 110; if (k) pc.lineTo(X, Y); else pc.moveTo(X, Y); }); pc.fill();
        if (A.bodyGray) pc.drawImage(A.bodyGray, 60, 14, 450, 450);
        if (A.eyesGray) pc.drawImage(A.eyesGray, 60, 14, 450, 450);
        halftone(ctx, ph, L, 618, 560, 470, 7.4, INK, '#efe8d6', 30);
        text(ctx, `${i.name}, ${i.species.toLowerCase()}, při prvním focení. Foto: Mudrlant`, L, 1112, { ...F('oldStdItalic', 19, INK), size: fitSize(ctx, `${i.name}, ${i.species.toLowerCase()}, při prvním focení. Foto: Mudrlant`, F('oldStdItalic', 19, INK), 560, 13) });
        line(ctx, L, 1124, L + 560, 1124, 'rgba(29,26,23,.5)', 1);
        // Sloupec zprávy s iniciálou, citátem a zajímavostí
        const cx = 636;
        const cw = 394;
        const body = F('oldStd', 21.5, INK);
        const bold = F('oswald', 19, INK, { weight: 600, spacing: 1.1 });
        const [, mm, dd] = d.hatched.split('-').map(Number);
        const lead = `OVÍ LES (mud) – ${dd}. ${MONTHS[mm - 1]} praskla skořápka vejce a ven vykouklo mládě:`;
        text(ctx, 'S', cx, 618 + 66, F('playfair', 84, INK, { weight: 900 }));
        const sw = textWidth(ctx, 'S', F('playfair', 84, INK, { weight: 900 })) + 8;
        let y = 618;
        let box = justify(ctx, [[lead, body], [`${i.species.toUpperCase()}.`, bold], [`Redakce ověřila: jde o ${TIER_ACC[i.tierWord] || i.tierWord}, evidenční číslo ${i.serial}.`, body]], cx, y, cw, 170, 1.32, { indent: { lines: 3, by: sw }, minScale: 0.8 });
        y += box.height + 8;
        const second = [[`Podle chovatelů je ${i.name} povahou`, body], [` ${(d.personality || fem(d, 'tajemná', 'tajemný')).toUpperCase()}.`, bold]];
        if (d.favs.length) second.push([` Nejradši má ${d.favs.join(' a ')}.`, body]);
        box = justify(ctx, second, cx, y, cw, 90, 1.32, { minScale: 0.75 });
        y += box.height + 12;
        line(ctx, cx, y, cx + cw, y, INK, 3);
        const quote = i.sentence ? `„${i.sentence}“` : `„Pozdravujte všechny v Hnízdě!“`;
        const qb = fitBox(ctx, quote, F('playfairItalic', 30, INK, { weight: 700 }), cw - 12, 1000 - y, 1.15, 18);
        qb.lines.forEach((ln, k) => text(ctx, ln, cx + cw / 2, y + 12 + qb.size * (0.85 + k * 1.15), F('playfairItalic', qb.size, INK, { weight: 700 }), 'center'));
        y += 12 + qb.height + 6;
        text(ctx, `${fem(d, 'ŘEKLA', 'ŘEKL')} ${i.name.toUpperCase()} NAŠEMU DENÍKU`, cx + cw / 2, y + 16, F('oswald', 16, INK, { weight: 500, spacing: 2.9 }), 'center');
        y += 30;
        line(ctx, cx, y, cx + cw, y, INK, 3);
        y += 12;
        if (d.fact && y < 1080) justify(ctx, [['VÍTE, ŽE', bold], [` ${d.fact}`, body]], cx, y, cw, 1124 - y, 1.32, { minScale: 0.6 });
        // Tři rámečky: vlastnosti, inzerát s talentem, obor
        dbl(1144);
        const cols = [[L, 332], [L + 332 + 22, 302], [L + 332 + 22 + 302 + 22, 302]];
        const h4 = F('oswald', 21, INK, { weight: 600, spacing: 3.8 });
        ['TABULKA VLASTNOSTÍ', 'INZERCE', 'VĚDA A ŠKOLA'].forEach((title, k) => { text(ctx, title, cols[k][0], 1189, { ...h4, size: fitSize(ctx, title, h4, cols[k][1], 14) }); line(ctx, cols[k][0], 1200, cols[k][0] + cols[k][1], 1200, INK, 2); });
        [...TRAIT_ORDER].sort((a, b) => d.traits[b] - d.traits[a] || TRAIT_ORDER.indexOf(a) - TRAIT_ORDER.indexOf(b)).forEach((tr, k) => {
            const ry = 1208 + k * 47;
            text(ctx, TRAIT_NAMES[tr], L, ry + 31, F('oldStd', 22, INK));
            text(ctx, '●'.repeat(d.traits[tr]) + '○'.repeat(5 - d.traits[tr]), L + 286, ry + 30, F('oldStd', 18, INK, { spacing: 1 }), 'right');
            text(ctx, String(d.traits[tr]), L + 332, ry + 32, F('oswald', 24, INK, { weight: 600 }), 'right');
            line(ctx, L, ry + 46, L + 332, ry + 46, 'rgba(29,26,23,.55)', 1, [1.5, 3]);
        });
        const [ax, aw] = cols[1];
        ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(ax + 1.25, 1210, aw - 2.5, 205);
        const ad = d.talent ? ['Nabízím mláďatům', i.talent.name.toUpperCase(), d.talent.text, i.talent.stars] : ['Hledám kamarády', 'HRY V LESE', 'Ozvěte se v Sovím lese.', ''];
        text(ctx, ad[0], ax + aw / 2, 1240, F('oldStd', 21, INK), 'center');
        const big = fitBox(ctx, ad[1], F('abril', 34, INK), aw - 24, 70, 1, 20);
        big.lines.forEach((ln, k) => text(ctx, ln, ax + aw / 2, 1250 + big.size * (0.85 + k), F('abril', big.size, INK), 'center'));
        justify(ctx, [[ad[2], F('oldStd', 21, INK)]], ax + 12, 1256 + big.height, aw - 24, 1380 - (1256 + big.height), 1.22, { align: 'center', minScale: 0.65 });
        if (ad[3]) text(ctx, ad[3], ax + aw / 2, 1402, F('oldStd', 24, INK, { spacing: 3 }), 'center');
        const [sx, sw2] = cols[2];
        if (A.topicGray) contain(ctx, A.topicGray, sx, 1210, 54, 54);
        const ot = i.obor ? `Obor ${i.obor.name}` : 'Obor zatím žádný';
        text(ctx, ot, sx + 64, 1248, { ...F('playfair', 30, INK, { weight: 900 }), size: fitSize(ctx, ot, F('playfair', 30, INK, { weight: 900 }), sw2 - 64, 16) });
        const sci = d.obor
            ? [[`${i.name} ${fem(d, 'dosáhla', 'dosáhl')} stupně `, F('oldStd', 21, INK)], [d.obor.level, F('oldStdBold', 21, INK)], [` ${i.obor.stars}. V tréninku teď škrtne špatnou odpověď až ${d.obor.stars}× denně.`, F('oldStd', 21, INK)]]
            : [[`${i.name} sbírá kapky za správné odpovědi. Obor se ustálí brzy.`, F('oldStd', 21, INK)]];
        justify(ctx, sci, sx, 1268, sw2, 150, 1.26, { align: 'left', minScale: 0.7 });
        line(ctx, L, 1438, RR, 1438, INK, 2);
        const ft = F('oswald', 17, INK, { spacing: 3 });
        text(ctx, 'HNÍZDNÍ NOVINY · MIMOŘÁDNÉ VYDÁNÍ', L, 1467, ft);
        text(ctx, `Č. ${i.serial} · STRANA 1`, RR, 1467, ft, 'right');
    };

    // Barevný šum papíru (feTurbulence z návrhů): dlaždice s náhodnými body dané barvy, přes plochu v režimu multiply
    const speckCache = {};
    const speckTile = (rgb, alpha, seed = 3, size = 260) => {
        const key = `${rgb}|${alpha}|${seed}|${size}`;
        if (speckCache[key]) return speckCache[key];
        const el = canvas(size, size);
        const c = el.getContext('2d');
        const data = c.createImageData(size, size);
        const R = rng(seed);
        for (let p = 0; p < size * size; p++) { data.data[p * 4] = rgb[0]; data.data[p * 4 + 1] = rgb[1]; data.data[p * 4 + 2] = rgb[2]; data.data[p * 4 + 3] = Math.round(255 * alpha * R() * R()); }
        c.putImageData(data, 0, 0);
        speckCache[key] = el;
        return el;
    };
    const speckle = (ctx, rgb, alpha, path = null, seed = 3) => {
        ctx.save();
        if (path) ctx.clip(path);
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = ctx.createPattern(speckTile(rgb, alpha, seed), 'repeat');
        ctx.fillRect(-W, -H, W * 3, H * 3);
        ctx.restore();
    };
    // Mnohoúhelník z procent (clip-path polygon z návrhů) v obdélníku w × h
    const poly = (pts, w, h, x = 0, y = 0) => { const p = new root.Path2D(); pts.forEach(([px, py], k) => { const X = x + px / 100 * w; const Y = y + py / 100 * h; if (k) p.lineTo(X, Y); else p.moveTo(X, Y); }); p.closePath(); return p; };
    const polyNums = (str) => str.split(',').map(s => s.trim().split(/\s+/).map(v => parseFloat(v)));

    // ---------- Styl 9: Papírová koláž ----------
    const drawCollage = (ctx, d, A) => {
        const i = info(d);
        const NOISE = [115, 97, 77];
        fill(ctx, '#c9a37a');
        ctx.fillStyle = 'rgba(110,70,30,.07)';
        for (let x = 0; x < W; x += 9) ctx.fillRect(x, 0, 2, H);
        speckle(ctx, NOISE, 0.35);
        const PS = ['rgba(90,46,24,.32)', 10, 0, 6];
        const sh = (fn, s = PS) => { ctx.save(); shadow(ctx, s[0], s[1], s[2], s[3]); fn(); ctx.restore(); };
        // Scéna: savana z papíru
        sh(() => rrect(ctx, 40, 40, 1000, 860, 18, '#fbf3e6'), ['rgba(60,35,20,.3)', 18, 0, 8]);
        ctx.save();
        roundRect(ctx, 40, 40, 1000, 860, 18); ctx.clip();
        ctx.translate(40, 40);
        fill(ctx, linear(ctx, 0, 0, 0, 860, [[0, '#f7cfa6'], [0.55, '#f4b48c'], [1, '#ef9f7e']]), 0, 0, 1000, 860);
        sh(() => { ctx.fillStyle = '#f07c48'; ctx.beginPath(); ctx.arc(770, 210, 118, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = '#f59a5c'; ctx.beginPath(); ctx.arc(770, 210, 86, 0, Math.PI * 2); ctx.fill();
        sh(() => { ctx.fillStyle = '#fffaf0'; ctx.fill(P('M120 170 a40 40 0 0 1 70 -26 a52 52 0 0 1 96 18 a34 34 0 0 1 8 66 h-168 a30 30 0 0 1 -6 -58z M520 110 a30 30 0 0 1 52 -18 a40 40 0 0 1 74 14 a26 26 0 0 1 4 50 h-128 a24 24 0 0 1 -2 -46z')); });
        sh(() => { ctx.fillStyle = '#d9a35c'; ctx.fill(P('M0 520 C 140 450, 300 470, 430 500 S 760 430, 1000 470 V860 H0Z')); });
        sh(() => {
            ctx.strokeStyle = '#7a4a2c'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.stroke(P('M806 520 l8 -110 -40 -40 m40 40 l46 -56'));
            ctx.fillStyle = '#4f8a55'; ctx.fill(P('M676 380 C 700 330, 790 318, 840 330 C 900 312, 980 330, 990 372 C 940 392, 760 398, 676 380Z'));
        });
        ctx.fillStyle = '#3f7546'; ctx.fill(P('M700 370 C 740 350, 830 346, 900 350 C 940 352, 966 360, 976 372 C 900 384, 760 386, 700 370Z'));
        sh(() => { ctx.fillStyle = '#c98a43'; ctx.fill(P('M0 610 C 160 560, 360 600, 520 590 S 840 560, 1000 600 V860 H0Z')); });
        sh(() => { ctx.fillStyle = '#b87038'; ctx.fill(P('M0 700 C 200 668, 420 700, 600 690 S 880 664, 1000 690 V860 H0Z')); });
        const R = lcg(9);
        [[60, 700], [300, 704], [520, 696], [900, 690], [130, 610], [440, 600]].forEach(([x, y], k) => {
            const p = new root.Path2D(); p.moveTo(x, y);
            for (let n = 0; n < 5; n++) { const bx = x + n * 14; p.lineTo(bx + 7, y - 40 - R() * 34); p.lineTo(bx + 14, y); }
            p.closePath();
            sh(() => { ctx.fillStyle = k % 2 ? '#8a9a3e' : '#a3a84a'; ctx.fill(p); });
        });
        sh(() => {
            ctx.save(); ctx.translate(110, 380); ctx.scale(1.05, 1.05);
            for (const [pts, c] of [['0,40 70,0 64,46', '#7ab8e8'], ['64,46 70,0 118,52', '#5a9ad0'], ['40,44 64,46 118,52 90,70', '#4a86bd'], ['118,52 150,22 140,58', '#7ab8e8'], ['0,40 -18,18 -6,44', '#5a9ad0'], ['64,46 30,-30 76,30', '#9fd0f5']]) {
                ctx.fillStyle = c; ctx.beginPath(); pts.split(' ').forEach((pt, k) => { const [x, y] = pt.split(',').map(Number); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
        });
        speckle(ctx, NOISE, 0.3, null, 5);
        ctx.restore();
        ctx.save(); roundRect(ctx, 40, 40, 1000, 860, 18); ctx.clip();
        ctx.strokeStyle = '#fbf3e6'; ctx.lineWidth = 20; roundRect(ctx, 40, 40, 1000, 860, 18); ctx.stroke();
        ctx.strokeStyle = 'rgba(80,40,20,.18)'; ctx.lineWidth = 8; roundRect(ctx, 46, 50, 988, 844, 12); ctx.stroke();
        ctx.restore();
        creature(ctx, A, 190, 212, 610, 610, ['rgba(90,40,20,.22)', 0, 10, 14]);
        // Odznak Mudrlanta
        const badge = poly(polyNums('50 0, 61 6, 74 4, 80 15, 93 20, 93 33, 100 44, 95 56, 98 69, 88 77, 84 90, 71 92, 61 100, 50 95, 39 100, 29 92, 16 90, 12 77, 2 69, 5 56, 0 44, 7 33, 7 20, 20 15, 26 4, 39 6'), 150, 150, 870, 66);
        sh(() => { ctx.fillStyle = '#fffaf0'; ctx.fill(badge); }, ['rgba(60,35,20,.32)', 5, 0, 6]);
        speckle(ctx, NOISE, 0.28, badge, 7);
        if (A.logo) contain(ctx, A.logo, 945 - 37, 66 + 63 - 37, 74, 74);
        text(ctx, 'MUDRLANT', 945, 66 + 130 - 4, F('lilita', 16, '#6a4bb0', { spacing: 1.6 }), 'center');
        // Proužek se jménem a pásky
        rotated(ctx, 96 + 320, 808 + 84, -3, () => {
            const strip = poly(polyNums('0 8, 3 0, 7 6, 12 1, 18 5, 25 0, 31 4, 38 1, 45 6, 52 0, 60 5, 67 1, 74 6, 81 0, 88 5, 94 1, 100 7, 99 30, 100 55, 98 80, 100 94, 95 100, 88 95, 80 100, 72 96, 64 100, 55 95, 47 100, 39 96, 30 100, 22 95, 14 100, 7 96, 0 100, 1 70, 0 40'), 640, 168, -320, -84);
            sh(() => { ctx.fillStyle = '#fffaf0'; ctx.fill(strip); }, ['rgba(60,35,20,.35)', 6, 0, 8]);
            speckle(ctx, NOISE, 0.28, strip, 11);
            const nf = F('lilita', 128, '#6a4bb0', { spacing: 2.5 });
            const name = i.name.toUpperCase();
            const size = fitSize(ctx, name, nf, 560, 50);
            text(ctx, name, -320 + 48 + 4, -84 + 6 + 128 * 0.95 + 4 - (128 - size) * 0.35, { ...nf, size, color: '#e8d9ff' });
            text(ctx, name, -320 + 48, -84 + 6 + 128 * 0.95 - (128 - size) * 0.35, { ...nf, size });
        });
        const tape = (x, y, w, deg) => rotated(ctx, x + w / 2, y + 23, deg, () => {
            const p = poly([[2, 0], [98, 6], [100, 50], [97, 100], [3, 94], [0, 50]], w, 46, -w / 2, -23);
            ctx.save(); ctx.clip(p);
            ctx.rotate(rad(45));
            for (let s = -120; s < 120; s += 20) { fill(ctx, 'rgba(255,214,120,.78)', s, -120, 10, 240); fill(ctx, 'rgba(255,236,180,.78)', s + 10, -120, 10, 240); }
            ctx.restore();
        });
        tape(70, 820, 150, -38);
        tape(650, 792, 120, 28);
        // Štítek s druhem
        rotated(ctx, 690 + 165, 828 + 60, 4, () => {
            const small = `${i.tierWord}${d.color ? ` · barva ${i.colorName}` : ''}`;
            const sb = fitBox(ctx, small, F('baloo', 21, '#133b35', { weight: 500 }), 264, 60, 1.12, 15);
            const h = 28 + 30 + sb.height;
            sh(() => rrect(ctx, -165, -60, 330, h, 4, '#6fc2b0'), ['rgba(60,35,20,.32)', 5, 0, 6]);
            ctx.fillStyle = '#c9a37a'; ctx.beginPath(); ctx.arc(-165 + 23, -60 + h / 2, 9, 0, Math.PI * 2); ctx.fill();
            text(ctx, i.species, -165 + 48, -60 + 14 + 26, { ...F('baloo', 27, '#133b35', { weight: 600 }), size: fitSize(ctx, i.species, F('baloo', 27, '#133b35', { weight: 600 }), 264, 16) });
            sb.lines.forEach((ln, k) => text(ctx, ln, -165 + 48, -60 + 44 + sb.size * (0.85 + k * 1.12), F('baloo', sb.size, 'rgba(19,59,53,.85)', { weight: 500 })));
        });
        // Linkovaný papír s vlastnostmi
        rotated(ctx, 56 + 240, 1010 + 200, -1.5, () => {
            ctx.translate(-240, -200);
            sh(() => fill(ctx, '#fffaf0', 0, 0, 480, 400), ['rgba(60,35,20,.32)', 5, 0, 6]);
            for (let y = 69; y < 400; y += 71) fill(ctx, '#bcd5e8', 0, y, 480, 2);
            fill(ctx, '#e9a9a3', 0, 62, 480, 2);
            speckle(ctx, NOISE, 0.28, (() => { const p = new root.Path2D(); p.rect(0, 0, 480, 400); return p; })(), 13);
            text(ctx, 'VLASTNOSTI', 26, 54, F('lilita', 34, '#c45a3d', { spacing: 1.4 }));
            const COL = { m: '#5b8fd9', o: '#e2573b', h: '#f2b52b', p: '#5aae73' };
            TRAIT_ORDER.forEach((tr, k) => {
                const cy = 76 + 35 + k * 71;
                text(ctx, TRAIT_NAMES[tr], 26, cy + 11, F('baloo', 31, '#3a2a24', { weight: 700 }));
                for (let q = 0; q < 5; q++) {
                    const cx = 480 - 26 - 19 - (4 - q) * 46;
                    if (q < d.traits[tr]) { sh(() => { ctx.fillStyle = COL[tr]; ctx.beginPath(); ctx.arc(cx, cy + (R() - 0.5) * 4, 19, 0, Math.PI * 2); ctx.fill(); }, ['rgba(60,35,20,.35)', 2, 0, 3]); }
                    else { ctx.save(); ctx.strokeStyle = 'rgba(90,60,40,.45)'; ctx.lineWidth = 2.5; ctx.setLineDash([4.5, 3.5]); ctx.beginPath(); ctx.arc(cx, cy, 17.75, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
                }
            });
        });
        // Žlutý papír: talent a obor
        rotated(ctx, 574 + 226, 1004 + 127, 2, () => {
            ctx.translate(-226, -127);
            sh(() => rrect(ctx, 0, 0, 452, 254, 3, '#ffd77a'), ['rgba(60,35,20,.32)', 5, 0, 6]);
            speckle(ctx, NOISE, 0.28, (() => { const p = new root.Path2D(); p.rect(0, 0, 452, 254); return p; })(), 17);
            text(ctx, 'TALENT DRUHU', 24, 46, F('lilita', 25, '#8a5a12', { spacing: 2 }));
            let y = 50;
            if (i.talent) {
                inline(ctx, [{ t: `${i.talent.name} `, f: F('baloo', 34, '#3a2a24', { weight: 800 }) }, { t: i.talent.stars, f: F('baloo', 34, '#c45a3d', { weight: 800, spacing: 1 }) }], 24, y + 34, 'left', 404);
                const box = paragraph(ctx, i.talent.text, 24, y + 42, F('baloo', 23, '#3a2a24', { weight: 500 }), 404, 54, 1.12, 16);
                y += 42 + box.height + 10;
            } else { text(ctx, 'zatím žádný', 24, y + 34, F('baloo', 30, '#3a2a24', { weight: 800 })); y += 50; }
            if (A.topic && i.obor) contain(ctx, A.topic, 24, y + 2, 52, 52);
            inline(ctx, i.obor ? [{ t: `Obor ${i.obor.name} `, f: F('baloo', 30, '#3a2a24', { weight: 800 }) }, { t: i.obor.stars, f: F('baloo', 30, '#c45a3d', { weight: 800, spacing: 1 }) }] : [{ t: 'Obor zatím žádný', f: F('baloo', 30, '#3a2a24', { weight: 800 }) }], i.obor ? 86 : 24, y + 38, 'left', i.obor ? 342 : 404);
        });
        // Bublina: naučená věta a údaje
        rotated(ctx, 586 + 219, 1282 + 88, -1, () => {
            ctx.translate(-219, -88);
            sh(() => { rrect(ctx, 0, 0, 438, 176, 26, '#fff'); ctx.beginPath(); ctx.moveTo(2, 50); ctx.lineTo(-24, 68); ctx.lineTo(2, 86); ctx.fill(); }, ['rgba(60,35,20,.32)', 5, 0, 6]);
            text(ctx, i.sentence ? `${i.learnedWord.toUpperCase()}` : 'O MNĚ', 22, 16 + 20, F('baloo', 19, '#8a6d5c', { weight: 600, spacing: 1.1 }));
            const q = i.sentence ? `„${i.sentence}“` : d.favs.length ? `Nejradši mám ${d.favs.join(' a ')}.` : 'Rád poznávám nové věci.';
            const qb = fitBox(ctx, q, F('baloo', 25, '#3a2a24', { weight: 600 }), 394, 58, 1.12, 15);
            qb.lines.forEach((ln, k) => text(ctx, ln, 22, 44 + qb.size * (0.85 + k * 1.12), F('baloo', qb.size, '#3a2a24', { weight: 600 })));
            const my = 44 + qb.height + 8;
            const m = F('baloo', 21, '#6d5446', { weight: 500 });
            const mb = F('baloo', 21, '#3a2a24', { weight: 700 });
            inline(ctx, [{ t: 'Povaha ', f: m }, { t: i.persona, f: mb }, { t: ` · ${i.hatchedWord.toLowerCase()} `, f: m }, { t: i.date, f: mb }], 22, my + 20, 'left', 394);
            inline(ctx, [{ t: `Znamení: ${i.signName}`, f: m }], 22, my + 45, 'left', 394);
        });
        // Lístek s číslem
        rotated(ctx, 70, 1432, -1, () => {
            const tf = F('lilita', 22, '#fff6ea', { spacing: 3 });
            const tw = textWidth(ctx, `Č. ${i.serial}`, tf) + 36;
            ctx.save();
            ctx.beginPath(); ctx.rect(0, 0, tw, 34); ctx.arc(0, 17, 8, 0, Math.PI * 2); ctx.arc(tw, 17, 8, 0, Math.PI * 2); ctx.clip('evenodd');
            fill(ctx, '#e9775a', 0, 0, tw, 34);
            ctx.restore();
            text(ctx, `Č. ${i.serial}`, 18, 26, tf);
        });
    };

    STYLES.kolaz = { name: 'Papírová koláž', fonts: ['baloo', 'lilita'], draw: drawCollage, assets: { logo: 'icons/logo.webp' } };

    // Rozeta (hypotrochoida) a vlnky z ochranného tisku cenin
    const rosette = (ctx, cx, cy, R, r, dd, n, color, lw, alpha) => {
        ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
        const N = 1400;
        for (let k = 0; k <= N; k++) { const t = k / N * Math.PI * 2 * n; const x = cx + (R - r) * Math.cos(t) + dd * Math.cos((R - r) / r * t); const y = cy + (R - r) * Math.sin(t) - dd * Math.sin((R - r) / r * t); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke(); ctx.restore();
    };
    const guilloche = (ctx, y0, amp, per, color, count, alpha, w = 1040) => {
        ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 0.9;
        for (let j = 0; j < count; j++) { ctx.beginPath(); for (let x = -10; x <= w; x += 6) { const y = y0 + j * 7 + amp * Math.sin(x / per + j * 0.35); if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
        ctx.restore();
    };
    const ascii = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '<');

    // ---------- Styl 10: Cestovní pas ----------
    const drawPassport = (ctx, d, A) => {
        const i = info(d);
        const RED = '#8a2a35';
        const INKC = '#1d2a40';
        ctx.save(); ctx.translate(540, 756); ctx.scale(1, 0.75);
        ctx.fillStyle = radial(ctx, 0, 0, 0, 870, [[0, '#2a4a5e'], [1, '#16293a']]); ctx.fillRect(-540, -1008, 1080, 2016);
        ctx.restore();
        // Strana 1: údaje
        const page = (y, top) => {
            ctx.save();
            roundRect(ctx, 28, y, 1024, 724, top ? [14, 14, 4, 4] : [4, 4, 14, 14]);
            ctx.clip();
            const a = rad(top ? 160 : 200);
            const g = linear(ctx, 540 - Math.sin(a) * 560, y + 362 + Math.cos(a) * 560, 540 + Math.sin(a) * 560, y + 362 - Math.cos(a) * 560, top ? [[0, '#eef6ef'], [0.45, '#f7efe6'], [1, '#f3e7ef']] : [[0, '#f1eef7'], [0.5, '#f6f1e6'], [1, '#e9f3ef']]);
            fill(ctx, g, 28, y, 1024, 724);
            ctx.translate(28, y);
        };
        page(26, true);
        rosette(ctx, 760, 380, 260, 37, 120, 37, '#8fc7b8', 0.8, 0.45);
        rosette(ctx, 760, 380, 180, 23, 70, 23, '#e2a6c8', 0.8, 0.45);
        guilloche(ctx, 600, 14, 60, '#a8c6e6', 10, 0.5);
        guilloche(ctx, 100, 10, 46, '#e8c3a8', 6, 0.45);
        fill(ctx, linear(ctx, 0, 724 - 44, 0, 724, [[0, 'rgba(40,50,70,0)'], [1, 'rgba(40,50,70,.3)']]), 0, 680, 1024, 44);
        if (A.logo) contain(ctx, A.logo, 40, 34, 70, 80);
        text(ctx, 'CESTOVNÍ PAS TVORA', 512 + 4, 68, F('oswald', 30, RED, { weight: 600, spacing: 9 }), 'center');
        text(ctx, 'Hnízdo Mudrlanta · Soví les', 512, 97, F('oldStdItalic', 22, '#4c5a70'), 'center');
        ctx.fillStyle = radial(ctx, 942, 68, 0, 42, [[0, '#b98a3a'], [1, '#8a5f1f']]); ctx.beginPath(); ctx.arc(942, 68, 42, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e8c77a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(942, 68, 40.5, 0, Math.PI * 2); ctx.stroke();
        if (A.emblem) contain(ctx, A.emblem, 942 - 31, 68 - 31, 62, 62);
        // Fotka s hologramem a stínový obrázek
        ctx.save(); roundRect(ctx, 52, 136, 330, 384, 10); ctx.clip();
        fill(ctx, linear(ctx, 0, 136, 0, 520, [[0, '#cfe3f0'], [1, '#e9f1f4']]), 52, 136, 330, 384);
        creature(ctx, A, 36, 146, 362, 362);
        ctx.globalCompositeOperation = 'screen';
        fill(ctx, linear(ctx, 52, 136, 382, 520, [[0.3, 'rgba(160,255,230,0)'], [0.4, 'rgba(160,255,230,.28)'], [0.5, 'rgba(255,170,240,.28)'], [0.58, 'rgba(255,240,150,.25)'], [0.68, 'rgba(255,240,150,0)']]), 52, 136, 330, 384);
        ctx.restore();
        ctx.strokeStyle = 'rgba(36,50,74,.25)'; ctx.lineWidth = 2; roundRect(ctx, 51, 135, 332, 386, 11); ctx.stroke();
        if (A.bodyGray) image(ctx, A.bodyGray, 845, 470, 150, 150, null, 0.22);
        text(ctx, i.name, 80, 566, { ...F('caveat', 46, '#1f3c8a'), size: fitSize(ctx, i.name, F('caveat', 46, '#1f3c8a'), 290, 24) });
        line(ctx, 60, 575, 380, 575, '#6a7488', 1.5);
        text(ctx, 'PODPIS DRŽITELE', 60, 596, F('oswald', 14, '#6a7488', { spacing: 2.2 }));
        // Údaje
        const lab = F('oswald', 15, '#7a8396', { weight: 500, spacing: 2.1 });
        const val = F('jetbrains', 27, INKC, { weight: 700, spacing: 0.5 });
        const field = (n, label, value, x, y, w, f = val) => { text(ctx, `${n}. ${label}`.toUpperCase(), x, y, lab); text(ctx, value, x, y + (f.size > 40 ? 51 : 38), { ...f, size: fitSize(ctx, value, f, w, 14) }); };
        const tierLine = `${tierAdj(d)}${d.color ? ` · ${i.colorName}` : ''}`.toUpperCase();
        field(1, 'Jméno', i.name.toUpperCase(), 421, 146, 560, { ...val, size: 46, spacing: 2.8 });
        field(2, 'Druh', i.species.toUpperCase(), 421, 229, 560);
        field(3, 'Vzácnost', tierLine, 421, 297, 560);
        field(4, i.hatchedWord, i.date.split('. ').map((p, k) => (k < 2 ? p.padStart(2, '0') : p)).join('. '), 421, 365, 270);
        field(5, 'Povaha', (d.personality || fem(d, 'tajemná', 'tajemný')).toUpperCase(), 711, 365, 270);
        field(6, d.ck === 'b' ? 'Původ' : 'Místo vylíhnutí', (d.egg || 'vejce').toUpperCase(), 421, 433, 270);
        field(7, 'Znamení', i.signName.toUpperCase(), 711, 433, 270);
        field(8, 'Číslo pasu', i.serial, 421, 501, 560, { ...val, color: RED });
        // Strojově čitelná zóna
        fill(ctx, 'rgba(255,255,255,.55)', 44, 612, 936, 90);
        const mrz1 = `P<HNZ${ascii(i.name)}<<${ascii(i.species)}`.padEnd(44, '<').slice(0, 44);
        const [yy, mm, dd] = d.hatched.split('-');
        const mrz2 = `${i.serial.replace(/-/g, '')}<${hashDigit(i.serial)}HNZ${yy.slice(2)}${mm}${dd}${d.fem ? 'F' : 'M'}<${ascii(i.colorName)}`.padEnd(42, '<').slice(0, 42) + String(d.ordinal % 100).padStart(2, '0');
        const mf = F('jetbrains', 29.5, INKC, { weight: 500, spacing: 1.6 });
        text(ctx, mrz1, 54, 646, { ...mf, size: fitSize(ctx, mrz1, mf, 916, 14) });
        text(ctx, mrz2, 54, 685, { ...mf, size: fitSize(ctx, mrz2, mf, 916, 14) });
        ctx.restore();
        // Šev
        fill(ctx, linear(ctx, 0, 750, 0, 762, [[0, '#c9c2b8'], [0.5, '#ece6dc'], [1, '#c9c2b8']]), 28, 750, 1024, 12);
        line(ctx, 28, 756, 1052, 756, RED, 2.5, [8, 6]);
        // Strana 2: víza a razítka
        page(762, false);
        rosette(ctx, 260, 360, 300, 43, 140, 43, '#b9b2e4', 0.8, 0.35);
        guilloche(ctx, 640, 12, 54, '#9fd0c0', 8, 0.45);
        fill(ctx, linear(ctx, 0, 0, 0, 44, [[0, 'rgba(40,50,70,.3)'], [1, 'rgba(40,50,70,0)']]), 0, 0, 1024, 44);
        const ph = F('oswald', 20, '#8b92a4', { spacing: 6 });
        text(ctx, 'VÍZA · RAZÍTKA', 44, 46, ph);
        text(ctx, `STRANA ${d.ordinal}`, 980, 46, ph, 'right');
        rotated(ctx, 56 + 280, 74 + 150, -1.2, () => {
            ctx.translate(-280, -150);
            ctx.save(); shadow(ctx, 'rgba(30,40,60,.25)', 6, 0, 3); rrect(ctx, 0, 0, 560, 300, 10, '#e7e0f4'); ctx.restore();
            ctx.save(); roundRect(ctx, 0, 0, 560, 300, 10); ctx.clip();
            fill(ctx, linear(ctx, 0, 0, 560, 300, [[0, '#d9efe6'], [0.6, '#e7e0f4'], [1, '#f6e5d8']]), 0, 0, 560, 300);
            rosette(ctx, 420, 160, 160, 27, 80, 27, '#7fb8a6', 0.7, 0.5);
            ctx.restore();
            ctx.strokeStyle = 'rgba(36,50,74,.25)'; ctx.lineWidth = 2; roundRect(ctx, 1, 1, 558, 298, 10); ctx.stroke();
            text(ctx, 'VÍZUM · OBOR', 22, 56, F('oswald', 34, '#2b6b5e', { weight: 600, spacing: 10 }));
            text(ctx, `č. ${i.serial}`, 538, 56, F('jetbrains', 18, '#4b5870'), 'right');
            rrect(ctx, 22, 84, 110, 110, 12, '#fff', 'rgba(43,107,94,.35)', 2);
            if (A.topic && i.obor) contain(ctx, A.topic, 30, 92, 94, 94);
            if (i.obor) {
                text(ctx, 'PLATÍ PRO TRÉNINK', 150, 110, F('oswald', 20, '#6a7488', { spacing: 2.8 }));
                text(ctx, i.obor.name, 150, 152, { ...F('playfair', 42, INKC, { weight: 800 }), size: fitSize(ctx, i.obor.name, F('playfair', 42, INKC, { weight: 800 }), 380, 22) });
                inline(ctx, [{ t: `${i.obor.stars} `, f: F('oswald', 26, '#b07a1e', { spacing: 3 }) }, { t: d.obor.level.toUpperCase(), f: F('oswald', 20, '#6a7488', { spacing: 2.4 }) }], 150, 186);
            } else {
                text(ctx, 'VÍZUM ČEKÁ', 150, 130, F('oswald', 20, '#6a7488', { spacing: 2.8 }));
                text(ctx, 'na první obor', 150, 172, F('playfair', 38, INKC, { weight: 800 }));
            }
            text(ctx, i.obor ? `nápověda v oboru ${d.obor.stars}× denně, jen v tréninku` : 'obor se ustálí podle správných odpovědí', 22, 279, { ...F('oldStdItalic', 21, '#3c4860'), size: fitSize(ctx, 'nápověda v oboru 3× denně, jen v tréninku', F('oldStdItalic', 21, '#3c4860'), 500, 14) });
        });
        // Duhová ochranná známka
        ctx.save(); ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.ellipse(540 + 48, 250 + 63, 48, 63, 0, 0, Math.PI * 2);
        if (ctx.createConicGradient) { const g = ctx.createConicGradient(rad(30 - 90), 588, 313); ['#ffd6f5', '#c9f5ff', '#d8ffd0', '#fff2b8', '#ffd0e0', '#d0d8ff', '#ffd6f5'].forEach((c, k) => g.addColorStop(k / 6, c)); ctx.fillStyle = g; } else ctx.fillStyle = linear(ctx, 540, 250, 636, 376, [[0, '#ffd6f5'], [0.5, '#c9f5ff'], [1, '#fff2b8']]);
        ctx.fill();
        ctx.fillStyle = radial(ctx, 588, 313, 30, 63, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.7)']]); ctx.fill();
        ctx.restore();
        text(ctx, i.name.charAt(0).toUpperCase(), 588, 332, F('playfair', 54, 'rgba(60,70,110,.45)', { weight: 900 }), 'center');
        // Razítka: talent, vlastnosti, přílet
        const stamp = (x, y, w, h, deg, seed, draw) => { const el = stampLayer(w, h, seed, draw, Math.round(w * h / 60)); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.72; rotated(ctx, x + w / 2, y + h / 2, deg, () => ctx.drawImage(el, -w / 2, -h / 2)); ctx.restore(); };
        const TR = '#b3283a';
        stamp(640, 60, 330, 330, 12, 8, (c) => {
            c.strokeStyle = TR;
            c.lineWidth = 7; c.beginPath(); c.arc(165, 165, 156, 0, Math.PI * 2); c.stroke();
            c.lineWidth = 3; c.beginPath(); c.arc(165, 165, 104, 0, Math.PI * 2); c.stroke();
            arcText(c, 'TALENT DRUHU', 165, 165, 117, F('oswald', 28, TR, { weight: 600 }), 'top', 6);
            arcText(c, d.talent ? `${i.talent.stars} · ZA ${d.talent.every} DNÍ` : 'ZATÍM ŽÁDNÝ', 165, 165, 122, F('oswald', 22, TR, { weight: 500 }), 'bottom', 4);
            const words = (d.talent ? d.talent.name : 'Tajemství').toUpperCase().split(' ');
            const half = Math.ceil(words.length / 2);
            const l1 = words.length > 1 ? words.slice(0, half).join(' ') : words[0];
            const l2 = words.length > 1 ? words.slice(half).join(' ') : '';
            const tf = F('oswald', 36, TR, { weight: 700 });
            text(c, l1, 165, l2 ? 150 : 172, { ...tf, size: fitSize(c, l1, tf, 190, 18) }, 'center');
            if (l2) text(c, l2, 165, 190, { ...tf, size: fitSize(c, l2, tf, 190, 18) }, 'center');
        });
        stamp(56, 388, 470, 170, -3, 12, (c) => {
            const B = '#2c4f9a';
            c.strokeStyle = B; c.lineWidth = 5; roundRect(c, 4, 4, 462, 162, 10); c.stroke();
            c.lineWidth = 2; roundRect(c, 14, 14, 442, 142, 6); c.stroke();
            text(c, 'VLASTNOSTI', 30, 50, F('oswald', 22, B, { weight: 600, spacing: 5 }));
            [['m', 30, 92], ['o', 30, 134], ['h', 250, 92], ['p', 250, 134]].forEach(([tr, x, y]) => {
                text(c, TRAIT_NAMES[tr].toUpperCase(), x, y, { ...F('oswald', 25, B, { weight: 500 }), size: fitSize(c, TRAIT_NAMES[tr].toUpperCase(), F('oswald', 25, B, { weight: 500 }), 110, 14) });
                for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(x + 124 + q * 19, y - 8, 7, 0, Math.PI * 2); c.lineWidth = 2; c.strokeStyle = B; c.fillStyle = B; if (q < d.traits[tr]) c.fill(); c.stroke(); }
            });
        });
        stamp(700, 430, 290, 200, -9, 15, (c) => {
            const V = '#6b3fa0';
            c.strokeStyle = V; c.lineWidth = 6; c.beginPath(); [[20, 6], [270, 6], [284, 100], [270, 194], [20, 194], [6, 100]].forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
            text(c, 'PŘÍLET', 145, 50, F('oswald', 24, V, { weight: 600, spacing: 6 }), 'center');
            text(c, i.date, 145, 104, { ...F('oswald', 44, V, { weight: 700 }), size: fitSize(c, i.date, F('oswald', 44, V, { weight: 700 }), 250, 24) }, 'center');
            text(c, 'SOVÍ LES · HNÍZDO', 145, 146, F('oswald', 22, V, { spacing: 3 }), 'center');
            const low = d.sign ? `${d.sign.name.toUpperCase()} · ${d.ordinal}. TVOR` : `${d.ordinal}. TVOR V HNÍZDĚ`;
            text(c, low, 145, 178, { ...F('oswald', 18, V, { spacing: 2 }), size: fitSize(c, low, F('oswald', 18, V, { spacing: 2 }), 250, 11) }, 'center');
        });
        // Poznámka úředníka
        rotated(ctx, 70, 556, -2, () => {
            text(ctx, i.sentence ? `Poznámka úředníka, ${fem(d, 'naučila', 'naučil')} se v kvízu:` : 'Poznámka úředníka:', 0, 30, F('caveat', 30, '#4a5f9a'));
            const note = i.sentence ? `„${i.sentence}“` : d.favs.length ? `Nejradši má ${d.favs.join(' a ')}.` : 'Cestuje rád a všude se mu líbí.';
            paragraph(ctx, note, 0, 38, F('caveat', 38, '#1f3c8a', { weight: 500 }), 600, 118, 1.02, 22);
        });
        ctx.restore();
    };
    const hashDigit = (s) => String([...String(s)].reduce((a, ch) => (a * 7 + ch.charCodeAt(0)) % 10, 3));
    STYLES.pas = {
        name: 'Cestovní pas', fonts: ['oswald', 'oldStdItalic', 'jetbrains', 'caveat', 'playfair'], draw: drawPassport,
        assets: { logo: 'icons/logo.webp', emblem: 'icons/znaky/sova-mudrlant.webp' },
        prep: (A) => { A.bodyGray = grayFull(A.body); }
    };

    // ---------- Styl 11: Stará mapa ----------
    const drawMap = (ctx, d, A) => {
        const i = info(d);
        const BR = '#4a2f17';
        const RED = '#6b1f12';
        fill(ctx, '#ead9b4');
        tile(ctx, A.paper, 0, 0, W, H, 540);
        fill(ctx, radial(ctx, 540, 726, 0, 600, [[0, 'rgba(255,246,222,.55)'], [1, 'rgba(255,246,222,0)']]));
        ctx.save(); ctx.translate(540, 756); ctx.scale(1, 1512 / 1188);
        ctx.fillStyle = radial(ctx, 0, 0, 0, 1188, [[0.58, 'rgba(110,60,20,0)'], [0.92, 'rgba(110,60,20,.55)'], [1, 'rgba(70,35,10,.85)']]); ctx.fillRect(-540, -600, 1080, 1200);
        ctx.restore();
        // Mapa: poledníky, pobřeží, hory, trasa, růžice
        const R = lcg(17);
        ctx.save();
        ctx.beginPath(); ctx.rect(52, 292, 976, 660); ctx.clip();
        fill(ctx, 'rgba(110,150,150,.16)', 52, 292, 976, 660);
        ctx.save(); ctx.globalAlpha = 0.25; ctx.strokeStyle = '#7a5228'; ctx.lineWidth = 1;
        for (let x = 120; x < 1000; x += 120) { ctx.beginPath(); ctx.moveTo(x, 290); ctx.lineTo(x + 30, 950); ctx.stroke(); }
        for (let y = 330; y < 950; y += 110) { ctx.beginPath(); ctx.moveTo(50, y); ctx.quadraticCurveTo(540, y - 26, 1030, y); ctx.stroke(); }
        ctx.restore();
        const coast = (y0, amp, ph) => { const pts = []; for (let x = 40; x <= 1040; x += 12) pts.push([x, y0 + amp * Math.sin(x / 90 + ph) + 18 * Math.sin(x / 37 + ph * 2) + (R() - 0.5) * 10]); return pts; };
        const rough = lcg(5);
        const jag = (pts) => pts.map(([x, y]) => [x + (rough() - 0.5) * 5, y + (rough() - 0.5) * 7]);
        const eu = jag(coast(545, 22, 0.4));
        const af = jag(coast(690, 18, 2.1));
        const shape = (pts, up) => { const p = new root.Path2D(); if (up) { p.moveTo(40, 280); p.lineTo(1040, 280); [...pts].reverse().forEach(([x, y]) => p.lineTo(x, y)); } else { pts.forEach(([x, y], k) => (k ? p.lineTo(x, y) : p.moveTo(x, y))); p.lineTo(1040, 960); p.lineTo(40, 960); } p.closePath(); return p; };
        const hatch = (() => { const el = canvas(9, 9); const c = el.getContext('2d'); c.strokeStyle = 'rgba(122,82,40,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0.6, 0); c.lineTo(0.6, 9); c.stroke(); return el; })();
        for (const [pts, up] of [[eu, true], [af, false]]) {
            const p = shape(pts, up);
            for (let k = 4; k >= 1; k--) { ctx.save(); ctx.translate(0, up ? k * 7 : -k * 7); ctx.globalAlpha = 0.18 + (4 - k) * 0.05; ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 1.2; ctx.stroke(p); ctx.restore(); }
            ctx.fillStyle = 'rgba(214,180,120,.45)'; ctx.fill(p);
            ctx.save(); ctx.clip(p); ctx.globalAlpha = 0.6; const pat = ctx.createPattern(hatch, 'repeat'); if (pat.setTransform && root.DOMMatrix) pat.setTransform(new root.DOMMatrix().rotate(35)); ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore();
            ctx.strokeStyle = BR; ctx.lineWidth = 3; ctx.stroke(p);
        }
        ctx.fillStyle = 'rgba(214,180,120,.6)'; ctx.strokeStyle = BR; ctx.lineWidth = 3;
        const it = P('M520 520 q 30 40 18 86 q -8 26 -26 8 q 6 -40 -16 -70z'); ctx.fill(it); ctx.stroke(it);
        ctx.lineWidth = 2.5;
        for (const [x, y, rx, ry] of [[700, 610, 26, 12], [820, 640, 18, 9], [430, 630, 14, 8]]) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        ctx.restore();
        ctx.strokeStyle = BR; ctx.lineWidth = 2.5; ctx.strokeRect(52, 292, 976, 660);
        const mtn = (x, y, s) => { const p = P(`M${x - s} ${y} L${x} ${y - s * 1.3} L${x + s} ${y}`); ctx.fillStyle = 'rgba(240,224,190,.9)'; ctx.fill(p); ctx.strokeStyle = BR; ctx.lineWidth = 2; ctx.stroke(p); ctx.save(); ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - s * 1.3); ctx.lineTo(x + s * 0.45, y); ctx.stroke(); ctx.restore(); };
        [[230, 462, 22], [270, 452, 28], [310, 466, 20], [200, 470, 16], [350, 470, 18]].forEach(a => mtn(...a));
        for (let k = 0; k < 9; k++) { const x = 84 + (k % 5) * 24 + (k > 4 ? 12 : 0); const y = 478 + (k > 4 ? 22 : 0); ctx.fillStyle = 'rgba(120,140,80,.55)'; ctx.strokeStyle = BR; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y - 12, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); line(ctx, x, y - 3, x, y + 4, BR, 2); }
        ctx.save(); ctx.strokeStyle = BR; ctx.globalAlpha = 0.7;
        for (let k = 0; k < 7; k++) { const x = 160 + R() * 700; const y = 590 + R() * 60; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 7, x + 16, y); ctx.quadraticCurveTo(x + 24, y + 7, x + 32, y); ctx.stroke(); }
        for (let k = 0; k < 6; k++) { const x = 220 + k * 46; const y = 810 + (k % 2) * 14; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 18, y - 14, x + 36, y); ctx.stroke(); }
        ctx.restore();
        ctx.save(); ctx.strokeStyle = '#8f2a17'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.setLineDash([2, 12]); ctx.stroke(P('M150 400 C 210 470, 380 470, 390 560 S 300 720, 380 880')); ctx.setLineDash([]); ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke(P('M372 864 l12 22 l8 -24')); ctx.restore();
        ctx.fillStyle = '#8f2a17'; ctx.beginPath(); ctx.arc(150, 400, 9, 0, Math.PI * 2); ctx.fill();
        const boat = P('M640 600 h50 l-8 12 h-34z M664 600 v-34 l20 26 z'); ctx.fillStyle = 'rgba(240,224,190,.95)'; ctx.fill(boat); ctx.strokeStyle = BR; ctx.lineWidth = 2; ctx.stroke(boat);
        // Tvor na mapě
        ctx.save(); shadow(ctx, 'rgba(70,40,10,.4)', 10, 10, 16); if (A.bodySepia) ctx.drawImage(A.bodySepia, 520, 300, 500, 500); ctx.restore();
        if (A.eyes) ctx.drawImage(A.eyes, 520, 300, 500, 500);
        // Větrná růžice s logem
        const cx = 928; const cy = 852;
        ctx.fillStyle = 'rgba(250,238,205,.85)'; ctx.strokeStyle = BR; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 16; k++) {
            const a = k / 16 * Math.PI * 2 - Math.PI / 2; const Ln = k % 4 === 0 ? 98 : k % 2 === 0 ? 78 : 62; const w = k % 4 === 0 ? 14 : 9;
            const tip = [cx + Ln * Math.cos(a), cy + Ln * Math.sin(a)];
            for (const [side, color] of [[-1, k % 4 === 0 ? RED : '#c9a46a'], [1, k % 4 === 0 ? '#f0dfb8' : '#efe0bd']]) {
                ctx.beginPath(); ctx.moveTo(...tip); ctx.lineTo(cx + w * Math.cos(a + side * Math.PI / 2), cy + w * Math.sin(a + side * Math.PI / 2)); ctx.lineTo(cx, cy); ctx.closePath();
                ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
            }
        }
        ctx.fillStyle = '#f4e6c4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (A.logo) contain(ctx, A.logo, cx - 22, cy - 28, 44, 55);
        text(ctx, 'S', cx, cy - 104, F('cinzel', 26, BR, { weight: 700 }), 'center');
        ctx.strokeStyle = BR; ctx.lineWidth = 1.5; ctx.strokeRect(560, 900, 200, 10);
        for (let k = 0; k < 4; k += 2) fill(ctx, BR, 560 + k * 50, 900, 50, 10);
        text(ctx, 'měřítko: 1 000 km', 660, 934, F('cormorantItalic', 20, BR, { weight: 600 }), 'center');
        // Popisky mapy
        const lbl = (t, x, y, size, extra = {}) => text(ctx, t, x, y + size * 0.85, F('cinzel', size, '#5a3a1c', { weight: 700, spacing: size * 0.3, ...extra }));
        lbl('EVROPA', 110, 330, 30);
        lbl('AFRIKA', 90, 850, 30);
        text(ctx, 'Středozemní moře', 120, 638, F('cormorantItalic', 19, '#5a3a1c', { weight: 700, spacing: 4.5 }));
        const itf = (t, x, y, size, color = BR) => text(ctx, t, x, y + size * 0.85, F('cormorantItalic', size, color, { weight: 600 }));
        itf('Alpy', 250, 470, 24); itf('Sahara', 200, 770, 25); itf('Hnízdo', 166, 374, 25, RED); itf('✦ zimoviště', 360, 900, 23, RED); itf('asi 4 000 km', 418, 596, 23, RED);
        // Přehyby a ozdobný rám
        for (const x of [0.331, 0.662]) fill(ctx, linear(ctx, W * x, 0, W * (x + 0.009), 0, [[0, 'rgba(90,50,15,0)'], [0.25, 'rgba(90,50,15,.16)'], [0.45, 'rgba(255,248,225,.35)'], [1, 'rgba(255,248,225,0)']]), W * x, 0, W * 0.01, H);
        fill(ctx, linear(ctx, 0, H * 0.496, 0, H * 0.505, [[0, 'rgba(90,50,15,0)'], [0.25, 'rgba(90,50,15,.18)'], [0.45, 'rgba(255,248,225,.35)'], [1, 'rgba(255,248,225,0)']]), 0, H * 0.496, W, H * 0.01);
        ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 3; ctx.strokeRect(27.5, 27.5, W - 55, H - 55);
        ctx.save(); ctx.globalAlpha = 0.8;
        for (let x = 34; x < W - 34; x += 60) { fill(ctx, '#5a3a1c', x, 34, Math.min(30, W - 34 - x), 14); fill(ctx, '#5a3a1c', x, H - 48, Math.min(30, W - 34 - x), 14); }
        fill(ctx, '#5a3a1c', 34, 34, 14, H - 68); fill(ctx, '#5a3a1c', W - 48, 34, 14, H - 68);
        ctx.restore();
        ctx.lineWidth = 1.5; ctx.strokeRect(52.75, 52.75, W - 105.5, H - 105.5);
        // Kartuše se jménem
        ctx.save(); ctx.translate(190, 70);
        const cart = P('M40 18 H660 q22 0 22 22 v38 q16 20 0 40 v38 q0 22 -22 22 H40 q-22 0 -22 -22 v-38 q-16 -20 0 -40 v-38 q0 -22 22 -22z');
        ctx.fillStyle = '#f4e6c4'; ctx.fill(cart); ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 3; ctx.stroke(cart);
        ctx.lineWidth = 1.2; ctx.stroke(P('M52 30 H648 q12 0 12 12 v34 q12 22 0 44 v34 q0 12 -12 12 H52 q-12 0 -12 -12 v-34 q-12 -22 0 -44 v-34 q0 -12 12 -12z'));
        ctx.lineWidth = 2; ctx.stroke(P('M18 98 q-14 -10 -10 -26 q10 10 26 4')); ctx.stroke(P('M682 98 q14 -10 10 -26 q-10 10 -26 4'));
        const nf = F('pirata', 104, RED, { spacing: 2 });
        text(ctx, i.name, 350, 114, { ...nf, size: fitSize(ctx, i.name, nf, 580, 50) }, 'center');
        const sp = `${i.species} · ${i.tierWord} · povahou ${i.persona}`;
        text(ctx, sp, 350, 160, { ...F('cormorantItalic', 31, '#3b2614', { weight: 600 }), size: fitSize(ctx, sp, F('cormorantItalic', 31, '#3b2614', { weight: 600 }), 600, 18) }, 'center');
        ctx.restore();
        // Panely: legenda a zápisky
        const panel = (x, w, title) => {
            fill(ctx, 'rgba(250,238,205,.7)', x, 980, w, 470);
            ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, 981, w - 2, 468);
            ctx.lineWidth = 1.5; ctx.strokeRect(x + 7.75, 987.75, w - 15.5, 454.5);
            text(ctx, title, x + w / 2 + 3, 1028, F('cinzel', 26, RED, { weight: 700, spacing: 6.8 }), 'center');
        };
        panel(62, 440, 'LEGENDA');
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1046 + k * 58;
            text(ctx, TRAIT_NAMES[tr], 90, y + 40, F('cormorant', 31, '#3b2614', { weight: 700 }));
            for (let q = 0; q < 5; q++) {
                ctx.save(); ctx.translate(474 - 40 - (4 - q) * 44, y + 12);
                const p = P('M3 31 L20 4 L37 31Z'); if (q < d.traits[tr]) { ctx.fillStyle = '#7a4a22'; ctx.fill(p); }
                ctx.strokeStyle = BR; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke(p);
                if (q < d.traits[tr]) { ctx.fillStyle = '#f4e6c4'; ctx.fill(P('M14 13.5 L20 4 L26 13.5 L22 12 L20 15 L18 12Z')); }
                ctx.restore();
            }
            line(ctx, 90, y + 58, 474, y + 58, 'rgba(90,58,28,.5)', 1, [4, 3]);
        });
        const k1 = F('cormorant', 26, '#3b2614', { weight: 500 });
        const k2 = F('cormorant', 26, '#3b2614', { weight: 700 });
        inline(ctx, [{ t: `${i.hatchedWord} `, f: k1 }, { t: i.date, f: k2 }], 90, 1318, 'left', 384);
        inline(ctx, [{ t: 'Znamení: ', f: k1 }, { t: i.signName, f: k2 }], 90, 1350, 'left', 384);
        inline(ctx, [{ t: 'List mapy č. ', f: k1 }, { t: i.serial, f: k2 }], 90, 1382, 'left', 384);
        panel(530, 490, 'ZÁPISKY');
        let y = 1040;
        const nx = 558;
        const nw = 434;
        const body = F('cormorant', 27, '#3b2614', { weight: 500 });
        const st = F('cormorant', 27, '#a8741c', { weight: 700, spacing: 2 });
        if (i.talent) {
            inline(ctx, [{ t: `${i.talent.name} `, f: F('cormorant', 31, '#3b2614', { weight: 700 }) }, { t: i.talent.stars, f: st }], nx, y + 34, 'left', nw);
            const b = paragraph(ctx, `Talent druhu: ${i.talent.text}`, nx, y + 40, body, nw, 74, 1.24, 18);
            y += 40 + b.height + 12;
        }
        inline(ctx, i.obor ? [{ img: A.topicSepia, size: 42, lift: 0.82 }, { t: `Obor ${i.obor.name} `, f: F('cormorant', 31, '#3b2614', { weight: 700 }) }, { t: i.obor.stars, f: st }] : [{ t: 'Obor zatím žádný', f: F('cormorant', 31, '#3b2614', { weight: 700 }) }], nx, y + 34, 'left', nw);
        const ob = paragraph(ctx, i.obor ? `${d.obor.level}: v tréninku škrtne špatnou možnost ${d.obor.stars}× denně.` : 'Obor se ustálí podle správných odpovědí v kvízu.', nx, y + 40, body, nw, 74, 1.24, 18);
        y += 40 + ob.height + 14;
        const q = i.sentence ? `${i.learnedWord}: „${i.sentence}“` : d.favs.length ? `Nejradši má ${d.favs.join(' a ')}.` : '';
        if (q) paragraph(ctx, q, nx, y, F('caveat', 37, '#2c3e6e', { weight: 500 }), nw, 1430 - y, 1.04, 22);
    };
    STYLES.mapa = {
        name: 'Stará mapa', fonts: ['cormorant', 'cormorantItalic', 'cinzel', 'pirata', 'caveat'], draw: drawMap,
        assets: { logo: 'icons/logo.webp', paper: 'icons/textury/textura-pergamen.webp' },
        prep: (A) => { A.bodySepia = sepiaMix(A.body, 0.18); A.topicSepia = sepiaMix(A.topic, 0.4); }
    };

    // Plakátování do několika barev podle jasu (feComponentTransfer discrete z návrhů): levels = [[do jasu, [r, g, b, a]], ...]
    const posterizeRaw = (img, levels, weights) => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const el = canvas(w, h);
        const c = el.getContext('2d');
        c.drawImage(img, 0, 0);
        try {
            const data = c.getImageData(0, 0, w, h);
            const px = data.data;
            for (let q = 0; q < px.length; q += 4) {
                const l = (weights[0] * px[q] + weights[1] * px[q + 1] + weights[2] * px[q + 2]) / 255;
                const hit = levels.find(([to]) => l < to) || levels[levels.length - 1];
                const [r, g, b, a] = hit[1];
                px[q] = r; px[q + 1] = g; px[q + 2] = b; px[q + 3] = px[q + 3] < 64 ? 0 : (a === undefined ? 255 : a);
            }
            c.putImageData(data, 0, 0);
        } catch (e) { return img; }
        return el;
    };

    // ---------- Styl 12: Linoryt ----------
    const drawLino = (ctx, d, A) => {
        const i = info(d);
        const PAPER = '#f1e8d4';
        const INK = '#1d1a1c';
        const RED = '#c4382b';
        ctx.save(); ctx.translate(540, 680); ctx.scale(1, 0.8 * 1512 / 1080 / 0.9);
        ctx.fillStyle = radial(ctx, 0, 0, 0, 972, [[0, '#f6efde'], [1, '#e9dcc2']]); ctx.fillRect(-540, -900, 1080, 1800);
        ctx.restore();
        const R = lcg(31);
        const edge = (x0, y0, x1, y1) => {
            const p = new root.Path2D(); p.moveTo(x0, y0);
            for (let x = x0; x <= x1; x += 24) p.lineTo(x, y0 + (R() - 0.5) * 5);
            for (let y = y0; y <= y1; y += 24) p.lineTo(x1 + (R() - 0.5) * 5, y);
            for (let x = x1; x >= x0; x -= 24) p.lineTo(x, y1 + (R() - 0.5) * 5);
            for (let y = y1; y >= y0; y -= 24) p.lineTo(x0 + (R() - 0.5) * 5, y);
            p.closePath(); return p;
        };
        // Tisková deska: noc, úplněk s rýhami, hvězdy, větev a pás se jménem
        crayon(ctx, 12, (c) => {
            c.fillStyle = INK; c.fill(edge(56, 56, 1024, 1012));
            c.strokeStyle = INK; c.lineWidth = 10; c.stroke(edge(56, 1012, 1024, 1324));
            const mx = 540; const my = 430;
            c.fillStyle = RED; c.beginPath(); c.arc(mx, my, 300, 0, Math.PI * 2); c.fill();
            c.lineCap = 'round';
            for (let r = 312; r < 470; r += 16 + R() * 6) {
                let a0 = R() * 6;
                c.beginPath();
                for (let k = 0; k < 7; k++) { const a1 = a0 + 0.4 + R() * 0.5; const rr = r + (R() - 0.5) * 4; c.moveTo(mx + rr * Math.cos(a0), my + rr * Math.sin(a0)); c.arc(mx, my, rr, a0, a1); a0 = a1 + 0.25 + R() * 0.4; }
                c.strokeStyle = PAPER; c.lineWidth = 3 + R() * 2.5; c.stroke();
            }
            c.save(); c.globalAlpha = 0.8;
            for (let r = 60; r < 290; r += 22 + R() * 8) {
                let a0 = R() * 6; c.beginPath();
                for (let k = 0; k < 4; k++) { const a1 = a0 + 0.3 + R() * 0.4; c.moveTo(mx + r * Math.cos(a0), my + r * Math.sin(a0)); c.arc(mx, my, r, a0, a1); a0 = a1 + 0.6 + R(); }
                c.strokeStyle = '#e0705e'; c.lineWidth = 2.5; c.stroke();
            }
            c.restore();
            c.fillStyle = PAPER;
            for (let k = 0; k < 70; k++) { const x = 80 + R() * 920; const y = 80 + R() * 700; const r = 1.5 + R() * 3; if (Math.hypot(x - mx, y - my) < 480) continue; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
            c.fillStyle = RED; c.fill(P('M40 780 C 260 740, 420 790, 600 770 S 900 730, 1040 760 L1040 800 C 900 776, 760 812, 600 808 S 260 790, 40 820Z'));
            c.strokeStyle = INK; c.lineWidth = 3;
            for (let k = 0; k < 26; k++) { const x = 70 + k * 37; c.beginPath(); c.moveTo(x, 786 + Math.sin(k) * 6); c.quadraticCurveTo(x + 14, 782 + Math.sin(k) * 6, x + 26, 788 + Math.sin(k) * 6); c.stroke(); }
            for (const [x, y, r] of [[150, 770, -40], [880, 752, 30]]) { c.save(); c.translate(x, y); c.rotate(rad(r)); c.fillStyle = RED; c.fill(P('M0 0 C 20 -40, 60 -60, 110 -56 C 80 -20, 40 0, 0 0Z')); c.stroke(P('M4 -2 C 40 -26, 70 -40, 104 -52')); c.restore(); }
            c.fillStyle = RED; c.fill(edge(56, 820, 1024, 1012));
            c.save(); c.globalAlpha = 0.7; c.strokeStyle = '#e0705e'; c.lineWidth = 2;
            for (let y = 832; y < 1006; y += 9) if (R() < 0.4) { const x = 70 + R() * 800; const L = 40 + R() * 120; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y + (R() - 0.5) * 4, x + L, y); c.stroke(); }
            c.restore();
            // Tvor jako tisk ve třech barvách
            if (A.bodyLino) c.drawImage(A.bodyLino, 250, 216, 580, 580);
            if (A.eyesLino) c.drawImage(A.eyesLino, 250, 216, 580, 580);
            // Vlastnosti a co umí
            TRAIT_ORDER.forEach((tr, k) => {
                const y = 1046 + k * 60;
                text(c, TRAIT_NAMES[tr].toUpperCase(), 92, y + 42, F('alfa', 30, INK, { spacing: 1.2 }));
                for (let q = 0; q < 5; q++) {
                    rotated(c, 502 - 17 - (4 - q) * 40, y + 30, (R() - 0.5) * 4, () => {
                        if (q < d.traits[tr]) { c.fillStyle = RED; c.fillRect(-17, -17, 34, 34); } else { c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(-15.25, -15.25, 30.5, 30.5); }
                    });
                }
                c.fillStyle = INK; c.fillRect(92, y + 57, 410, 3);
            });
            const rx = 538;
            const rw = 450;
            let y = 1046;
            const h5 = (t, stars) => { inline(c, [{ t: `${t} `, f: F('alfa', 31, INK) }, stars ? { t: stars, f: F('alfa', 31, RED, { spacing: 2 }) } : null], rx, y + 30, 'left', rw); y += 36; };
            if (i.talent) { h5(i.talent.name.toUpperCase(), i.talent.stars); const b = paragraph(c, `Talent: ${i.talent.text}`, rx, y, F('oldStd', 26, INK), rw, 66, 1.22, 18); y += b.height + 14; }
            h5(i.obor ? `OBOR ${i.obor.name.toUpperCase()}` : 'OBOR ZATÍM ŽÁDNÝ', i.obor ? i.obor.stars : '');
            if (i.sentence) { const b = paragraph(c, `„${i.sentence}“`, rx, y, F('oldStdItalic', 26, RED), rw, 1290 - y - 30, 1.22, 16); y += b.height + 6; }
            const small = [i.sentence ? i.learnedWord : '', d.obor ? `${d.obor.level} oboru` : ''].filter(Boolean).join(' · ');
            if (small) text(c, small, rx, Math.min(y + 22, 1296), F('oldStd', 21, INK));
            // Pečeť
            c.strokeStyle = RED; c.lineWidth = 7; roundRect(c, 474, 1364, 96, 96, 8); c.stroke();
            c.lineWidth = 2; roundRect(c, 484, 1374, 76, 76, 3); c.stroke();
            if (A.logoLino) contain(c, A.logoLino, 491, 1381, 62, 62);
        }, 0.22);
        // Jméno a druh vyřezané do pásu
        const nm = i.name.toUpperCase();
        const nf = F('alfa', 112, PAPER, { spacing: 9 });
        text(ctx, nm, 540 + 4, 928, { ...nf, size: fitSize(ctx, nm, { ...nf, spacing: 9 }, 940, 50) }, 'center');
        const sub = `${i.species} · ${i.tierWord} · ${i.persona}`.toUpperCase();
        const sf = F('oswald', 27, PAPER, { weight: 600, spacing: 8 });
        text(ctx, sub, 540 + 4, 992, { ...sf, size: fitSize(ctx, sub, sf, 940, 14) }, 'center');
        // Podpis tužkou
        ctx.save(); ctx.globalAlpha = 0.9;
        const pc = F('caveat', 36, '#5d5a5a');
        text(ctx, `1/1   ${i.name}, linoryt`, 70, 1412, { ...pc, size: fitSize(ctx, `1/1   ${i.name}, linoryt`, pc, 380, 22) });
        const sm = `${i.hatchedWord.toLowerCase()} ${i.date} · ${i.serial}`;
        text(ctx, sm, 70, 1448, { ...F('caveat', 28, '#5d5a5a'), size: fitSize(ctx, sm, F('caveat', 28, '#5d5a5a'), 390, 16) });
        text(ctx, d.sign ? d.sign.name : 'Soví les', 1010, 1394, F('caveat', 36, '#5d5a5a'), 'right');
        rotated(ctx, 1010, 1444, -3, () => text(ctx, 'Mudrlant', 0, 0, F('caveat', 48, '#5d5a5a'), 'right'));
        ctx.restore();
    };
    const LINO = [[0.25, [29, 26, 28]], [0.5, [196, 56, 43]], [2, [241, 232, 212]]];
    STYLES.linoryt = {
        name: 'Linoryt', fonts: ['alfa', 'oswald', 'oldStd', 'oldStdItalic', 'caveat'], draw: drawLino, assets: { logo: 'icons/logo.webp' },
        prep: (A) => { A.bodyLino = A.body ? posterizeRaw(A.body, LINO, [0.33, 0.5, 0.17]) : null; A.eyesLino = A.eyes ? posterizeRaw(A.eyes, LINO, [0.33, 0.5, 0.17]) : null; A.logoLino = A.logo ? posterizeRaw(A.logo, LINO, [0.33, 0.5, 0.17]) : null; }
    };

    // ---------- Styl 13: Výšivka (křížkový steh) ----------
    const THREADS = { r: ['#e0444a', '#b3262d', '#7f1a20'], g: ['#4f8a5c', '#2f5a3a', '#1e3d27'], y: ['#f6cf5a', '#d9a72a', '#a87b12'], k: ['#4a3a3a', '#2a1f1f', '#140e0e'] };
    const stitchCache = {};
    // Jeden křížek: dvě šikmé nitě s přechodem a jemným stínem (předkreslený, pak jen drawImage)
    const stitch = (th, s) => {
        const key = `${th}|${s}`;
        if (stitchCache[key]) return stitchCache[key];
        const el = canvas(Math.ceil(s) + 2, Math.ceil(s) + 3);
        const c = el.getContext('2d');
        const m = s * 0.14;
        const w = s * 0.3;
        c.lineCap = 'round'; c.lineWidth = w;
        c.strokeStyle = 'rgba(60,30,10,.25)'; c.beginPath(); c.moveTo(m, s - m + 1); c.lineTo(s - m, m + 1); c.stroke();
        c.strokeStyle = linear(c, 0, 0, s, s, [[0, THREADS[th][0]], [0.5, THREADS[th][1]], [1, THREADS[th][2]]]);
        c.beginPath(); c.moveTo(m, s - m); c.lineTo(s - m, m); c.moveTo(m, m); c.lineTo(s - m, s - m); c.stroke();
        stitchCache[key] = el;
        return el;
    };
    const X = (ctx, x, y, s, th) => ctx.drawImage(stitch(th, s), x, y);
    const pix = (ctx, rows, x0, y0, s, map) => rows.forEach((r, j) => [...r].forEach((ch, k) => { if (map[ch]) X(ctx, x0 + k * s, y0 + j * s, s, map[ch]); }));
    const MAPB = { r: 'r', g: 'g', y: 'y', k: 'k' };
    const drawStitch = (ctx, d, A) => {
        const i = info(d);
        const GREEN = '#2f5a3a';
        fill(ctx, '#eee4cf');
        ctx.fillStyle = 'rgba(150,130,95,.13)';
        for (let p = 0; p < W; p += 5) ctx.fillRect(p, 0, 1, H);
        for (let p = 0; p < H; p += 5) ctx.fillRect(0, p, W, 1);
        ctx.fillStyle = 'rgba(120,100,70,.22)';
        for (let y = 5; y < H; y += 10) for (let x = 5; x < W; x += 10) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
        ctx.save(); ctx.translate(540, 680); ctx.scale(1, 1.25);
        ctx.fillStyle = radial(ctx, 0, 0, 0, 864, [[0, 'rgba(255,252,240,.45)'], [0.75, 'rgba(255,252,240,0)']]); ctx.fillRect(-540, -700, 1080, 1400);
        ctx.restore();
        // Lidový okraj: tulipány a srdíčka
        const S = 10;
        for (let x = 40; x < 1040; x += S) { X(ctx, x, 30, S, 'r'); X(ctx, x, 1472, S, 'r'); }
        for (let y = 40; y < 1472; y += S) { X(ctx, 30, y, S, 'r'); X(ctx, 1040, y, S, 'r'); }
        for (let x = 60; x < 1020; x += 2 * S) { X(ctx, x, 50, S, 'g'); X(ctx, x + S, 1452, S, 'g'); }
        const tulip = ['..r.r.r..', '..rrrrr..', '...rrr...', '....g....', '.gg.g.gg.', '..ggggg..', '....g....'];
        const heart = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
        for (let k = 0; k < 11; k++) { const x = 70 + k * 88; if (k % 2) pix(ctx, tulip, x - 5, 66, S, MAPB); else pix(ctx, heart, x, 70, S, MAPB); }
        for (let y = 60; y < 1452; y += 2 * S) { X(ctx, 50, y, S, 'g'); X(ctx, 1020, y + S, S, 'g'); }
        // Jméno křížkovým stehem z textu na malém plátně
        const cv = canvas(400, 40);
        const cx = cv.getContext('2d');
        const word = i.name.toUpperCase();
        let fs = 15;
        while (fs > 8 && textWidth(cx, word, F('rubik', fs, '#000', { weight: 900 })) > 380) fs -= 1;
        text(cx, word, 2, 22, F('rubik', fs, '#000', { weight: 900 }));
        try {
            const data = cx.getImageData(0, 0, 400, 40).data;
            let x0 = 400; let x1 = 0; let y0 = 40; let y1 = 0;
            for (let j = 0; j < 40; j++) for (let k = 0; k < 400; k++) if (data[(j * 400 + k) * 4 + 3] > 110) { x0 = Math.min(x0, k); x1 = Math.max(x1, k); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
            const ns = Math.min(9.5, 900 / (x1 - x0 + 1), 130 / (y1 - y0 + 1));
            const gx = 540 - (x1 - x0 + 1) * ns / 2;
            const gy = 136 + Math.max(0, (130 - (y1 - y0 + 1) * ns) / 2);
            for (let j = y0; j <= y1; j++) for (let k = x0; k <= x1; k++) if (data[(j * 400 + k) * 4 + 3] > 110) X(ctx, gx + (k - x0) * ns, gy + (j - y0) * ns, ns, 'r');
        } catch (e) { text(ctx, word, 540, 250, F('rubik', 110, '#b3262d', { weight: 900 }), 'center'); }
        const sub = `${i.species} · ${d.color && d.color.id !== 'puvodni' ? i.color : i.tierWord} · ${i.persona}`;
        text(ctx, sub, 540, 312, { ...F('frauncesItalic', 31, '#5a2222', { weight: 600 }), size: fitSize(ctx, sub, F('frauncesItalic', 31, '#5a2222', { weight: 600 }), 900, 18) }, 'center');
        // Vyšívací obruč
        const hx = 540; const hy = 682;
        ctx.save(); shadow(ctx, 'rgba(70,40,15,.28)', 50, 0, 18); ctx.fillStyle = '#8a5a2c'; ctx.beginPath(); ctx.arc(hx, hy, 313, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        for (const [r, c] of [[310, '#d7a771'], [299, '#9c6a38'], [296, '#c89660']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill(); }
        ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, 280, 0, Math.PI * 2); ctx.clip();
        fill(ctx, radial(ctx, hx, hy, 0, 280, [[0.64, '#f5eedd'], [0.7, '#efe5cf'], [1, '#efe5cf']]), hx - 280, hy - 280, 560, 560);
        ctx.fillStyle = 'rgba(120,100,70,.2)';
        for (let y = hy - 275; y < hy + 280; y += 10) for (let x = hx - 275; x < hx + 280; x += 10) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
        ctx.strokeStyle = 'rgba(70,40,15,.18)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(hx, hy + 6, 288, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        fill(ctx, linear(ctx, 512, 0, 568, 0, [[0, '#8a6a3a'], [0.45, '#e9cf97'], [1, '#8a6a3a']]), 512, 342, 56, 56);
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.3)', 3, 0, 2); ctx.fillStyle = radial(ctx, 537, 330, 0, 16, [[0, '#f4e2b4'], [1, '#9a7840']]); ctx.beginPath(); ctx.arc(540, 334, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        creature(ctx, A, 315, 446, 450, 450, ['rgba(70,30,20,.25)', 4, 0, 6]);
        const flower = ['.y.', 'yry', '.y.'];
        [[330, 866], [720, 866], [320, 486], [730, 476]].forEach(([x, y], k) => { pix(ctx, k % 2 ? ['.r.', 'ryr', '.r.'] : flower, x, y, 11, MAPB); pix(ctx, ['g.', '.g'], x + 30, y + 30, 11, MAPB); });
        // Nášivky: vlastnosti a co umí
        const patch = (x, y, w, h, deg, fn) => rotated(ctx, x + w / 2, y + h / 2, deg, () => {
            ctx.translate(-w / 2, -h / 2);
            ctx.save(); shadow(ctx, 'rgba(70,40,15,.25)', 10, 0, 6); rrect(ctx, 0, 0, w, h, 10, '#fbf6ea'); ctx.restore();
            rrect(ctx, 1, 1, w - 2, h - 2, 10, null, 'rgba(140,110,70,.25)', 2);
            ctx.save(); ctx.setLineDash([9, 6]); rrect(ctx, 10.5, 10.5, w - 21, h - 21, 6, null, '#b3262d', 3); ctx.restore();
            fn();
        });
        patch(70, 1008, 450, 388, -1, () => {
            text(ctx, 'VLASTNOSTI', 225 + 2.6, 56, F('fraunces', 26, GREEN, { weight: 800, spacing: 5.2 }), 'center');
            const hs = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
            const ho = ['.kk.kk.', 'k..k..k', 'k.....k', '.k...k.', '..k.k..', '...k...'];
            TRAIT_ORDER.forEach((tr, k) => {
                const y = 66 + k * 74;
                text(ctx, TRAIT_NAMES[tr], 26, y + 47, F('fraunces', 30, '#4a1c1c', { weight: 700 }));
                for (let q = 0; q < 5; q++) pix(ctx, q < d.traits[tr] ? hs : ho, 450 - 26 - 232 + q * 46.4 + 2, y + 14 + 6, 6, MAPB);
            });
        });
        patch(548, 1002, 462, 394, 1, () => {
            const x = 26; const w = 410;
            let y = 22;
            const st = F('fraunces', 31, '#c99a1e', { weight: 800, spacing: 1 });
            if (i.talent) {
                inline(ctx, [{ t: `${i.talent.name} `, f: F('fraunces', 31, '#4a1c1c', { weight: 800 }) }, { t: i.talent.stars, f: st }], x, y + 30, 'left', w);
                const b = paragraph(ctx, `Talent: ${i.talent.text}`, x, y + 38, F('fraunces', 23, '#4a1c1c'), w, 58, 1.2, 15);
                y += 38 + b.height + 10;
            }
            inline(ctx, i.obor ? [{ img: A.topic, size: 46, lift: 0.82 }, { t: `Obor ${i.obor.name} `, f: F('fraunces', 28, '#4a1c1c', { weight: 800 }) }, { t: i.obor.stars, f: { ...st, size: 28 } }] : [{ t: 'Obor zatím žádný', f: F('fraunces', 28, '#4a1c1c', { weight: 800 }) }], x, y + 38, 'left', w);
            y += 52;
            if (i.sentence) { const b = paragraph(ctx, `„${i.sentence}“`, x, y, F('caveat', 34, GREEN, { weight: 500 }), w, 72, 1.02, 20); y += b.height + 10; }
            const m = F('fraunces', 21, '#6a4a40');
            const mb = F('fraunces', 21, '#4a1c1c', { weight: 700 });
            inline(ctx, [{ t: `${i.hatchedWord} `, f: m }, { t: i.date, f: mb }, { t: ' · znamení ', f: m }, { t: i.signName, f: mb }], x, Math.min(y + 22, 330), 'left', w);
            inline(ctx, [{ t: 'č. ', f: m }, { t: i.serial, f: mb }], x, Math.min(y + 50, 358), 'left', w);
        });
        // Štítek Mudrlanta
        ctx.save(); shadow(ctx, 'rgba(40,30,10,.3)', 6, 0, 4); rrect(ctx, 400, 1404, 280, 70, 3, GREEN); ctx.restore();
        ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 400; x < 680; x += 4) ctx.fillRect(x, 1404, 2, 70);
        ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = 'rgba(243,230,194,.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(405.75, 1409.75, 268.5, 58.5); ctx.restore();
        const lf = F('oswald', 24, '#f3e6c2', { weight: 600, spacing: 4.8 });
        const lw = textWidth(ctx, 'MUDRLANT', lf);
        if (A.logo) contain(ctx, A.logo, 540 - (lw + 52) / 2, 1418, 42, 42);
        text(ctx, 'MUDRLANT', 540 - (lw + 52) / 2 + 52, 1448, lf);
    };
    STYLES.vysivka = { name: 'Výšivka', fonts: ['fraunces', 'frauncesItalic', 'caveat', 'oswald', 'rubik'], draw: drawStitch, assets: { logo: 'icons/logo.webp' } };

    // Lavírovaná skvrna akvarelu: nepravidelný obrys (součet sinusovek ze semínka), tmavší okraj a zrno
    const blobPath = (cx, cy, rx, ry, seed, rough = 0.16) => {
        const R = rng(seed);
        const waves = Array.from({ length: 6 }, (_, k) => [2 + k * 2 + Math.floor(R() * 3), rough * (0.3 + R()) / (1 + k * 0.5), R() * Math.PI * 2]);
        const p = new root.Path2D();
        for (let s = 0; s <= 96; s++) {
            const a = s / 96 * Math.PI * 2;
            const r = 1 + waves.reduce((sum, [k, amp, ph]) => sum + amp * Math.sin(k * a + ph), 0);
            const x = cx + rx * r * Math.cos(a); const y = cy + ry * r * Math.sin(a);
            if (s) p.lineTo(x, y); else p.moveTo(x, y);
        }
        p.closePath();
        return p;
    };
    const wash = (c, path, color, alpha, edge = 5) => {
        c.save();
        c.globalAlpha = alpha * 0.62; c.fillStyle = color; c.fill(path);
        c.globalAlpha = alpha * 0.3; c.strokeStyle = color; c.lineWidth = edge; c.lineJoin = 'round'; shadow(c, color, edge * 1.6); c.stroke(path);
        c.restore();
    };
    const roughStroke = (c, d, color, lw, alpha, seed) => {
        const R = rng(seed);
        c.save(); c.lineCap = 'round'; c.strokeStyle = color;
        for (let k = 0; k < 3; k++) { c.save(); c.globalAlpha = alpha * (k ? 0.35 : 0.8); c.translate((R() - 0.5) * 4, (R() - 0.5) * 4); c.lineWidth = lw * (k ? 0.8 : 1); c.stroke(P(d)); c.restore(); }
        c.restore();
    };

    // ---------- Styl 14: Akvarel ----------
    const drawWatercolor = (ctx, d, A) => {
        const i = info(d);
        const RED = '#8f2c2c';
        fill(ctx, '#fbf8f1');
        speckle(ctx, [150, 140, 125], 0.18, null, 21);
        // Lavírované plochy na samostatné vrstvě (multiply), oříznuté do obrazu
        const layer = canvas(W, H);
        const c = layer.getContext('2d');
        c.globalCompositeOperation = 'multiply';
        [[260, 200, 400, 250, '#8fa9d2', 0.8], [140, 110, 200, 140, '#6f8cc0', 0.55], [840, 180, 300, 230, '#b9a6d8', 0.7], [560, 500, 330, 280, '#f0aaa6', 0.75], [600, 430, 170, 150, '#e88a86', 0.45], [170, 690, 300, 200, '#a9cfc4', 0.7], [910, 690, 260, 210, '#f0cf92', 0.7], [620, 160, 220, 150, '#d3e0f0', 0.8], [980, 420, 160, 160, '#c9b4e0', 0.55]]
            .forEach(([x, y, rx, ry, col, o], k) => wash(c, blobPath(x, y, rx * 0.92, ry * 0.92, 40 + k), col, o, 7));
        const R = lcg(41);
        for (let k = 0; k < 24; k++) { const x = 80 + R() * 920; const y = 80 + R() * 700; const r = 3 + R() * 6; wash(c, blobPath(x, y, r, r, 90 + k, 0.1), '#7f98c4', 0.35, 1); }
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = c.createPattern(noiseTile(9, 0.25), 'repeat'); c.globalAlpha = 0.5; c.fillRect(0, 0, W, H);
        ctx.save(); ctx.beginPath(); ctx.rect(48, 48, 984, 812); ctx.clip(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(layer, 0, 0); ctx.restore();
        // Větev jeřábu s listy
        ctx.save(); ctx.globalCompositeOperation = 'multiply';
        roughStroke(ctx, 'M30 790 C 200 760, 330 780, 470 742 S 760 700, 1060 650', '#6b4a3a', 26, 0.85, 3);
        roughStroke(ctx, 'M760 706 C 820 640, 860 600, 930 560', '#6b4a3a', 13, 0.8, 4);
        roughStroke(ctx, 'M260 772 C 230 720, 200 690, 150 668', '#6b4a3a', 11, 0.8, 5);
        for (const [x, y, a, s] of [[930, 560, -30, 90], [930, 560, 20, 80], [930, 560, -80, 70], [150, 668, 200, 80], [150, 668, 240, 70], [150, 668, 160, 70]]) {
            rotated(ctx, x, y, a, () => { ctx.globalAlpha = 0.75; ctx.fillStyle = '#7a9a5a'; ctx.fill(P(`M0 0 q ${s * 0.5} ${-s * 0.32} ${s} 0 q ${-s * 0.5} ${s * 0.32} ${-s} 0z`)); });
        }
        ctx.restore();
        creature(ctx, A, 330, 250, 520, 520, ['rgba(90,60,70,.25)', 8, 0, 8]);
        // Jeřabiny a sníh
        const cluster = (x, y, n) => { for (let k = 0; k < n; k++) { const a = R() * Math.PI * 2; const r = R() * 34; const bx = x + r * Math.cos(a); const by = y + r * Math.sin(a) * 0.8; ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = radial(ctx, bx - 3.5, by - 4.5, 0, 21, [[0, '#f27a6a'], [0.55, '#d23a2f'], [1, '#8f1f1a']]); ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx - 5, by - 5, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } };
        cluster(210, 820, 9); cluster(880, 650, 11); cluster(990, 600, 7);
        for (const [x, y, w] of [[120, 776, 70], [360, 758, 60], [620, 712, 80], [900, 662, 50]]) { ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = '#fff'; ctx.fill(blobPath(x, y - 10, w, 9, x, 0.08)); ctx.restore(); }
        // Pásky v rozích
        const tape = (x, y, w, deg) => rotated(ctx, x + w / 2, y + 27, deg, () => { ctx.save(); shadow(ctx, 'rgba(0,0,0,.12)', 2, 0, 1); ctx.fillStyle = 'rgba(240,232,205,.82)'; ctx.fill(poly(polyNums('0 6, 4 0, 9 8, 14 0, 100 3, 97 30, 100 60, 98 100, 6 94, 2 100, 0 70, 3 40'), w, 54, -w / 2, -27)); ctx.restore(); });
        tape(-20, 22, 240, -35); tape(W + 30 - 240, 30, 240, 38); tape(-20, 820, 220, 32); tape(W + 24 - 220, 812, 220, -30);
        // Jméno a druh
        const nf = F('cormorantItalic', 132, RED, { weight: 600, spacing: 1.3 });
        text(ctx, i.name, 540, 1000, { ...nf, size: fitSize(ctx, i.name, nf, 940, 60) }, 'center');
        const sf = F('cormorant', 30, '#5a4646', { weight: 600, spacing: 0.6 });
        inline(ctx, [{ t: `${i.species} · `, f: sf }, { t: i.tierWord, f: F('cormorantItalic', 30, RED, { weight: 600 }) }, { t: `${d.color ? ` · barva ${i.colorName}` : ''} · ${i.persona}`, f: sf }], 540, 1068, 'center', 960);
        // Paleta vlastností
        const h4 = F('cormorant', 24, '#9a7f7f', { weight: 700, spacing: 7.2 });
        text(ctx, 'PALETA VLASTNOSTÍ', 80, 1126, h4);
        const COL = { m: '#5b7fb8', o: '#c9473b', h: '#e2a63b', p: '#6f9a6a' };
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1136 + k * 62;
            text(ctx, TRAIT_NAMES[tr], 80, y + 43, F('cormorant', 33, '#3d2b2b', { weight: 700 }));
            for (let q = 0; q < 5; q++) {
                const x = 260 + q * 54 + 4;
                if (q < d.traits[tr]) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; const sq = new root.Path2D(); sq.roundRect ? sq.roundRect(x, y + 10, 44, 42, 6) : sq.rect(x, y + 10, 44, 42); wash(ctx, sq, COL[tr], (0.78 - q * 0.06) * 1.4, 3); ctx.restore(); } else { ctx.save(); ctx.setLineDash([5, 3]); ctx.strokeStyle = '#b9a9a9'; ctx.lineWidth = 1.6; roundRect(ctx, x + 2, y + 12, 40, 38, 3); ctx.stroke(); ctx.restore(); }
            }
        });
        // Zápisník
        const tx = 576; const tw = 430;
        text(ctx, 'ZÁPISNÍK', tx, 1122, h4);
        let y = 1132;
        const st = F('cormorant', 26, '#b88a2c', { weight: 700, spacing: 2 });
        const tf = F('cormorantItalic', 34, '#3d2b2b', { weight: 700 });
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tf }, { t: i.talent.stars, f: st }], tx, y + 32, 'left', tw); const b = paragraph(ctx, `Talent: ${i.talent.text}`, tx, y + 38, F('cormorant', 27, '#3d2b2b', { weight: 500 }), tw, 66, 1.2, 18); y += 38 + b.height + 12; }
        inline(ctx, [{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tf }, i.obor ? { t: i.obor.stars, f: st } : null], tx, y + 32, 'left', tw);
        y += 48;
        const q = i.sentence ? `${i.learnedWord}: „${i.sentence}“` : d.favs.length ? `Nejradši má ${d.favs.join(' a ')}.` : '';
        if (q) paragraph(ctx, q, tx, y, F('caveat', 33, '#3c5a78', { weight: 500 }), tw, 1400 - y, 1.04, 20);
        const foot = `${i.hatchedWord} ${i.date} · znamení ${i.signName} · ${i.serial}`;
        text(ctx, foot, 80, 1456, { ...F('caveat', 30, '#7a6a6a'), size: fitSize(ctx, foot, F('caveat', 30, '#7a6a6a'), 780, 18) });
        // Slepotisk s logem
        const ex = W - 56 - 56; const ey = 1384 + 56;
        ctx.save(); shadow(ctx, 'rgba(120,100,80,.35)', 4, 2, 3); ctx.fillStyle = radial(ctx, ex, ey, 0, 56, [[0.6, '#fbf8f1'], [1, '#f4efe4']]); ctx.beginPath(); ctx.arc(ex, ey, 56, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); shadow(ctx, 'rgba(255,255,255,.95)', 3, -2, -2); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ex, ey, 55, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        arcText(ctx, 'MUDRLANT · HNÍZDO · AKVAREL ·', ex, ey, 43, F('cormorant', 12, 'rgba(150,130,110,.55)', { weight: 700 }), 'top', 2.6);
        if (A.logoSepia) image(ctx, A.logoSepia, ex - 27, ey - 33, 54, 60, null, 0.75);
    };
    STYLES.akvarel = {
        name: 'Akvarel', fonts: ['cormorant', 'cormorantItalic', 'caveat'], draw: drawWatercolor, assets: { logo: 'icons/logo.webp' },
        prep: (A) => { A.logoSepia = sepiaMix(A.logo, 0.6); }
    };

    // Rozmazání části plátna (backdrop-filter a feGaussianBlur z návrhů): zmenšit a zvětšit s vyhlazením; clip = Path2D
    const blurRegion = (ctx, x, y, w, h, factor = 8, clip = null) => {
        const small = canvas(Math.max(1, w / factor), Math.max(1, h / factor));
        const sc = small.getContext('2d');
        sc.imageSmoothingQuality = 'high';
        sc.drawImage(ctx.canvas, x, y, w, h, 0, 0, small.width, small.height);
        ctx.save();
        if (clip) ctx.clip(clip);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(small, x, y, w, h);
        ctx.restore();
    };
    // Rozmazaná vrstva: kresba v menším měřítku (1/factor), vykreslená zvětšená
    const softLayer = (ctx, factor, draw, alpha = 1, op = 'source-over') => {
        const el = canvas(W / factor, H / factor);
        const c = el.getContext('2d');
        c.scale(1 / factor, 1 / factor);
        draw(c);
        ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(el, 0, 0, W, H); ctx.restore();
    };
    // Odlesky na dně (feTurbulence typu turbulence s prahem): síť světlých linek z vlnového pole
    const caustics = (ctx, x, y, w, h, alpha, seed = 6) => {
        const sw = Math.round(w / 3); const sh = Math.round(h / 3);
        const el = canvas(sw, sh);
        const c = el.getContext('2d');
        const img = c.createImageData(sw, sh);
        const R = rng(seed);
        const waves = Array.from({ length: 5 }, () => [0.02 + R() * 0.05, 0.03 + R() * 0.06, R() * 6, R() * 6]);
        for (let j = 0; j < sh; j++) for (let k = 0; k < sw; k++) {
            let v = 0;
            for (const [fx, fy, px, py] of waves) v += Math.sin(k * fx + Math.sin(j * fy * 0.7 + py) * 2 + px) * Math.cos(j * fy + Math.sin(k * fx * 0.6 + px));
            const line = Math.max(0, 1 - Math.abs(v) * 2.2);
            const p = (j * sw + k) * 4;
            img.data[p] = 255; img.data[p + 1] = 255; img.data[p + 2] = 255; img.data[p + 3] = Math.round(255 * line * line);
        }
        c.putImageData(img, 0, 0);
        ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(el, x, y, w, h); ctx.restore();
    };

    // ---------- Styl 15: Říční akvárium ----------
    const drawAquarium = (ctx, d, A) => {
        const i = info(d);
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#46c1c9'], [0.3, '#1f8fae'], [0.62, '#136a93'], [1, '#0b3d63']]));
        caustics(ctx, 0, 70, W, 700, 0.2);
        softLayer(ctx, 12, (c) => { for (const [x, w] of [[120, 80], [330, 60], [560, 110], [780, 70], [960, 90]]) { c.globalAlpha = 0.55; c.fillStyle = linear(c, 0, 60, 0, 1100, [[0, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.moveTo(x, 60); c.lineTo(x + w, 60); c.lineTo(x + w * 2.6 - 120, 1100); c.lineTo(x - 160, 1100); c.closePath(); c.fill(); } });
        const R = lcg(77);
        ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = '#4a3626';
        ctx.fill(P('M640 1300 C 700 1210, 820 1180, 1000 1200 C 1040 1206, 1080 1190, 1100 1180 L1100 1240 C 960 1250, 820 1250, 720 1310Z'));
        ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.stroke(P('M820 1196 C 840 1150, 880 1120, 930 1110'));
        ctx.restore();
        ctx.fillStyle = linear(ctx, 0, 1262, 0, 1440, [[0, '#e5c68a'], [1, '#b98d52']]); ctx.fill(P('M0 1300 C 200 1270, 380 1300, 560 1286 S 900 1262, 1080 1290 V1440 H0Z'));
        for (let k = 0; k < 60; k++) { const x = R() * 1080; const y = 1300 + R() * 140; const r = 8 + R() * 22; ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.2, 0, r * 1.3, [[0, '#cfd3cf'], [1, '#6c7470']]); ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        const blade = (x, h, c) => { const b = (R() - 0.5) * 80; ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = c; ctx.fill(P(`M${x} 1320 C ${x + b * 0.3} ${1320 - h * 0.4}, ${x - b} ${1320 - h * 0.7}, ${x + b * 0.6} ${1320 - h} C ${x - b * 0.9 + 6} ${1320 - h * 0.7}, ${x + b * 0.3 + 8} ${1320 - h * 0.4}, ${x + 12} 1320Z`)); ctx.restore(); };
        for (let k = 0; k < 16; k++) blade(10 + R() * 150, 300 + R() * 500, R() < 0.5 ? '#3f9a5a' : '#2e7d4a');
        for (let k = 0; k < 14; k++) blade(900 + R() * 170, 260 + R() * 460, R() < 0.5 ? '#4fae66' : '#2e7d4a');
        for (let k = 0; k < 6; k++) blade(460 + R() * 160, 80 + R() * 80, '#3f9a5a');
        const bubble = (x, y, r) => { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2); ctx.fill(); };
        for (let k = 0; k < 18; k++) { const y = 1200 - k * 62; if (y < 90) break; bubble(870 + Math.sin(k * 0.9) * 22 + k * 1.5, y, 4 + (k % 4) * 2.5); }
        rotated(ctx, 196 + 330, 150 + 330, -7, () => creature(ctx, A, -330, -330, 660, 660, ['rgba(0,30,50,.35)', 24, 0, 30]));
        for (const [x, y, r] of [[770, 290, 14], [800, 240, 9], [790, 200, 6], [820, 160, 11], [250, 300, 10], [230, 250, 6], [140, 520, 8], [980, 480, 7]]) bubble(x, y, r);
        // Matné sklo: jméno, vlastnosti, talent a obor
        const frost = (x, y, w, h) => {
            const p = new root.Path2D(); p.roundRect ? p.roundRect(x, y, w, h, 26) : p.rect(x, y, w, h);
            blurRegion(ctx, x, y, w, h, 10, p);
            ctx.save(); shadow(ctx, 'rgba(0,30,50,.25)', 24, 0, 10); ctx.fillStyle = 'rgba(230,250,255,.16)'; ctx.fill(p); ctx.restore();
            ctx.strokeStyle = 'rgba(220,250,255,.45)'; ctx.lineWidth = 2; ctx.stroke(p);
            line(ctx, x + 22, y + 1.5, x + w - 22, y + 1.5, 'rgba(255,255,255,.5)', 1);
        };
        frost(60, 812, 960, 160);
        const name = i.name.toUpperCase();
        const nf = F('fredoka', 106, '#fff', { weight: 700, spacing: 3.2 });
        const size = fitSize(ctx, name, nf, 900, 50);
        ctx.save(); shadow(ctx, 'rgba(0,30,50,.4)', 16, 0, 8); text(ctx, name, 540, 812 + 95 + 4, { ...nf, size, color: '#f08a74' }, 'center'); ctx.restore();
        text(ctx, name, 540, 812 + 95, { ...nf, size }, 'center');
        const sf = F('fredoka', 27, '#e4fbff', { weight: 500 });
        inline(ctx, [{ t: `${i.species} · ${i.tierWord}${d.color ? ' · ' : ''}`, f: sf }, d.color ? { t: `barva ${i.colorName}`, f: { ...sf, color: '#ffc9b8', weight: 600 } } : null, { t: ` · ${i.persona}`, f: sf }], 540, 812 + 142, 'center', 920);
        frost(60, 994, 456, 268);
        const h4 = F('fredoka', 20, '#bff3ff', { weight: 600, spacing: 4.8 });
        text(ctx, 'VLASTNOSTI', 84, 1032, h4);
        TRAIT_ORDER.forEach((tr, k) => {
            const cy = 1042 + 27 + k * 54;
            text(ctx, TRAIT_NAMES[tr], 84, cy + 10, F('fredoka', 29, '#fff', { weight: 600 }));
            for (let q = 0; q < 5; q++) {
                const cx = 492 - 18 - (4 - q) * 42;
                const on = q < d.traits[tr];
                ctx.save();
                if (on) { shadow(ctx, 'rgba(255,170,150,.6)', 10); ctx.fillStyle = radial(ctx, cx, cy + 3.6, 0, 18, [[0, '#ffb39f'], [1, '#f0765c']]); ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill(); noShadow(ctx); }
                ctx.strokeStyle = on ? '#fff' : 'rgba(220,250,255,.7)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, 16.75, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = on ? '#fff' : 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(cx - 5.8, cy - 7.2, on ? 5.8 : 6.5, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        });
        frost(536, 994, 484, 268);
        text(ctx, 'TALENT A OBOR', 560, 1032, h4);
        let y = 1040;
        const st = F('fredoka', 28, '#ffd58a', { weight: 700, spacing: 1 });
        const tf = F('fredoka', 28, '#fff', { weight: 700 });
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tf }, { t: i.talent.stars, f: st }], 560, y + 28, 'left', 436); const b = paragraph(ctx, i.talent.text, 560, y + 34, F('fredoka', 23, '#fff'), 436, 56, 1.18, 15); y += 34 + b.height + 8; }
        inline(ctx, i.obor ? [{ img: A.topic, size: 40, lift: 0.82 }, { t: `Obor ${i.obor.name} `, f: tf }, { t: i.obor.stars, f: st }] : [{ t: 'Obor zatím žádný', f: tf }], 560, y + 32, 'left', 436);
        y += 44;
        if (i.sentence) paragraph(ctx, `„${i.sentence}“`, 560, y, F('fredoka', 23, '#e9fdff', { style: 'italic' }), 436, 1250 - y, 1.18, 14);
        // Sklo akvária, víko a podstavec
        ctx.save(); ctx.translate(0, 70);
        fill(ctx, linear(ctx, 0, 0, W, 1368 * 0.4, [[0.18, 'rgba(255,255,255,0)'], [0.19, 'rgba(255,255,255,.10)'], [0.25, 'rgba(255,255,255,.04)'], [0.26, 'rgba(255,255,255,0)'], [0.7, 'rgba(255,255,255,0)'], [0.71, 'rgba(255,255,255,.08)'], [0.74, 'rgba(255,255,255,0)']]), 0, 0, W, 1368);
        fill(ctx, 'rgba(180,240,255,.10)', 0, 0, 14, 1368); fill(ctx, 'rgba(180,240,255,.10)', W - 14, 0, 14, 1368);
        for (const [x0, x1] of [[0, 60], [W, W - 60]]) fill(ctx, linear(ctx, x0, 0, x1, 0, [[0, 'rgba(0,30,50,.35)'], [1, 'rgba(0,30,50,0)']]), Math.min(x0, x1), 0, 60, 1368);
        ctx.restore();
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.45)', 14, 0, 6); fill(ctx, linear(ctx, 0, 0, 0, 70, [[0, '#3b4752'], [0.7, '#1d252c'], [1, '#11171c']]), 0, 0, W, 70); ctx.restore();
        const pf = F('fredoka', 24, '#3a2a0c', { weight: 700, spacing: 4.3 });
        const pw = textWidth(ctx, 'MUDRLANT · ŘÍČNÍ AKVÁRIUM', pf) + 44 + 12 + 30;
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.4)', 3, 0, 2); rrect(ctx, 540 - pw / 2, 4, pw, 62, 8, linear(ctx, 0, 4, 0, 66, [[0, '#f1d58e'], [1, '#c99a3c']])); ctx.restore();
        line(ctx, 540 - pw / 2 + 8, 5, 540 + pw / 2 - 8, 5, 'rgba(255,255,255,.7)', 1);
        if (A.logo) contain(ctx, A.logo, 540 - pw / 2 + 8, 8, 44, 54);
        text(ctx, 'MUDRLANT · ŘÍČNÍ AKVÁRIUM', 540 - pw / 2 + 64, 44, pf);
        fill(ctx, linear(ctx, 0, H - 74, 0, H, [[0, '#11171c'], [0.3, '#2b343c'], [1, '#1a2127']]), 0, H - 74, W, 74);
        const bf = F('fredoka', 23, '#cfe6ee', { weight: 600, spacing: 2.8 });
        const gold = { ...bf, color: '#ffd58a' };
        inline(ctx, [{ t: `${i.hatchedWord.toUpperCase()} `, f: bf }, { t: i.date, f: gold }, { t: ` · ${(d.egg || 'vejce').toUpperCase()} · ZNAMENÍ: ${i.signName.toUpperCase()} · `, f: bf }, { t: i.serial, f: gold }], 540, H - 28, 'center', 1020);
    };
    STYLES.akvarium = { name: 'Říční akvárium', fonts: ['fredoka'], draw: drawAquarium, assets: { logo: 'icons/logo.webp' } };

    // ---------- Styl 16: Mráz na skle ----------
    const drawFrost = (ctx, d, A) => {
        const i = info(d);
        ctx.save(); ctx.translate(778, 272); ctx.scale(1, 0.4 * 1512 / (0.6 * 1080));
        ctx.fillStyle = radial(ctx, 0, 0, 0, 1080, [[0, '#4f77b0'], [0.4, '#23477d'], [1, '#0f2547']]); ctx.fillRect(-900, -700, 1900, 1500);
        ctx.restore();
        const R = lcg(13);
        // Krajina venku, rozmazaná
        softLayer(ctx, 6, (c) => {
            c.globalAlpha = 0.9; c.fillStyle = '#f4f1dc'; c.beginPath(); c.arc(800, 250, 70, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
            c.fillStyle = '#8fb0d6'; c.fill(P('M0 860 C 200 790, 380 820, 560 800 S 900 770, 1080 800 V1512 H0Z'));
            c.fillStyle = '#c6dbef'; c.fill(P('M0 940 C 240 900, 420 930, 640 910 S 940 890, 1080 910 V1512 H0Z'));
            c.globalAlpha = 0.9; c.fillStyle = '#1c3a62';
            for (const [x, y, h] of [[90, 830, 140], [190, 850, 100], [880, 800, 160], [990, 820, 120], [760, 830, 90], [300, 860, 70]]) { c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + h * 0.3, y); c.lineTo(x - h * 0.3, y); c.closePath(); c.fill(); }
        });
        for (let k = 0; k < 140; k++) { const x = R() * 1080; const y = R() * 1000; const r = 0.8 + R() * 2.6; ctx.fillStyle = `rgba(255,255,255,${0.35 + R() * 0.5})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        // Námraza: šum, závoj a ledové květy, uprostřed průhled
        const fl = canvas(W, H);
        const fc = fl.getContext('2d');
        fc.fillStyle = fc.createPattern(speckTile([255, 255, 255], 0.55 * 0.45 * 2.2, 23), 'repeat'); fc.fillRect(0, 0, W, H);
        fc.fillStyle = 'rgba(225,240,255,.18)'; fc.fillRect(0, 0, W, H);
        const path = new root.Path2D();
        let segs = 0;
        const grow = (x, y, a, len, depth) => {
            if (depth <= 0 || len < 5 || segs > 9000) return;
            const x2 = x + len * Math.cos(a); const y2 = y + len * Math.sin(a);
            path.moveTo(x, y); path.lineTo(x2, y2); segs++;
            const n = 3 + Math.floor(R() * 3);
            for (let k = 1; k <= n; k++) { const t = k / (n + 1); const side = k % 2 ? 1 : -1; grow(x + (x2 - x) * t, y + (y2 - y) * t, a + side * Math.PI / 3 + (R() - 0.5) * 0.15, len * (0.36 + R() * 0.14) * (1 - t * 0.4), depth - 1); }
            if (R() < 0.5) grow(x2, y2, a + (R() - 0.5) * 0.5, len * 0.6, depth - 1);
        };
        const seeds = [];
        for (let x = 0; x <= 1080; x += 70) { seeds.push([x, 36, Math.PI / 2]); seeds.push([x, 1476, -Math.PI / 2]); }
        for (let y = 0; y <= 1512; y += 70) { seeds.push([36, y, 0]); seeds.push([1044, y, Math.PI]); }
        seeds.forEach(([x, y, a]) => grow(x + (R() - 0.5) * 30, y, a + (R() - 0.5) * 1.1, 110 + R() * 150, 4));
        fc.save(); fc.globalAlpha = 0.7; fc.strokeStyle = '#f2f9ff'; fc.lineWidth = 1.6; fc.lineCap = 'round'; shadow(fc, 'rgba(242,249,255,.9)', 3); fc.stroke(path); fc.restore();
        fc.globalCompositeOperation = 'destination-in';
        fc.save(); fc.translate(540, 520); fc.scale(470 / 520, 1);
        fc.fillStyle = radial(fc, 0, 0, 0, 520, [[0.62, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); fc.fillRect(-1200, -800, 2400, 2000);
        fc.restore();
        ctx.drawImage(fl, 0, 0);
        for (let x = 46; x < 1040; x += 26 + R() * 30) { const L = 20 + R() * 70; const w = 7 + R() * 8; ctx.beginPath(); ctx.moveTo(x, 34); ctx.lineTo(x + w, 34); ctx.lineTo(x + w * 0.55, 34 + L); ctx.closePath(); ctx.fillStyle = 'rgba(225,242,255,.85)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1; ctx.stroke(); }
        // Ledová kra a tvor
        ctx.save(); shadow(ctx, 'rgba(0,10,30,.4)', 24, 0, 16); ctx.fillStyle = radial(ctx, 540, 695, 0, 290, [[0, '#ffffff'], [0.7, '#d4e4f4'], [1, '#a9c3df']]); ctx.beginPath(); ctx.ellipse(540, 708, 260, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); shadow(ctx, 'rgba(200,230,255,.35)', 30); if (A.body) ctx.drawImage(A.body, 250, 190, 580, 580); ctx.restore();
        creature(ctx, A, 250, 190, 580, 580, ['rgba(0,10,30,.45)', 14, 0, 12]);
        // Logo a štítek
        ctx.save(); shadow(ctx, 'rgba(220,240,255,.6)', 20); ctx.fillStyle = radial(ctx, 118, 118, 0, 56, [[0, 'rgba(240,250,255,.9)'], [1, 'rgba(200,225,245,.75)']]); ctx.beginPath(); ctx.arc(118, 118, 56, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(118, 118, 54.5, 0, Math.PI * 2); ctx.stroke();
        if (A.logo) contain(ctx, A.logo, 81, 74, 74, 88);
        const bf = F('comfortaa', 20, '#23477d', { weight: 700, spacing: 3.6 });
        const badge = i.tierWord.toUpperCase();
        const bw = textWidth(ctx, badge, bf) + 36;
        ctx.save(); shadow(ctx, 'rgba(220,240,255,.5)', 18); rrect(ctx, W - 62 - bw, 72, bw, 40, 20, 'rgba(240,250,255,.85)'); ctx.restore();
        text(ctx, badge, W - 62 - bw / 2 + 1.8, 99, bf, 'center');
        // Jméno zářící přes sklo
        const nf = F('dancing', 150, 'rgba(16,40,80,.88)', { weight: 700 });
        const ns = fitSize(ctx, i.name, nf, 960, 60);
        ctx.save();
        for (const [blur, color] of [[26, 'rgba(230,245,255,.6)'], [12, 'rgba(230,245,255,.85)'], [2, 'rgba(255,255,255,.9)']]) { shadow(ctx, color, blur); text(ctx, i.name, 540, 896, { ...nf, size: ns }, 'center'); }
        ctx.restore();
        const sf = F('comfortaa', 29, '#12305a', { weight: 700, spacing: 1.7 });
        ctx.save();
        for (const [blur, color] of [[14, 'rgba(230,245,255,.9)'], [6, 'rgba(255,255,255,.95)']]) { shadow(ctx, color, blur); inline(ctx, [{ t: `${i.species} · `, f: sf }, { t: i.tierWord, f: { ...sf, color: '#2f6db0' } }, { t: ` · ${i.persona}`, f: sf }], 540, 976, 'center', 940); }
        ctx.restore();
        // Ledová deska s údaji
        const plate = new root.Path2D(); plate.roundRect ? plate.roundRect(70, 1010, 940, 410, 22) : plate.rect(70, 1010, 940, 410);
        ctx.save(); shadow(ctx, 'rgba(0,10,30,.45)', 30, 0, 12); ctx.fillStyle = linear(ctx, 70, 1010, 1010, 1420, [[0, 'rgba(240,250,255,.92)'], [1, 'rgba(205,228,245,.86)']]); ctx.fill(plate); ctx.restore();
        if (A.ice) { ctx.save(); ctx.clip(plate); ctx.globalAlpha = 0.14; ctx.globalCompositeOperation = 'multiply'; tile(ctx, A.ice, 70, 1010, 940, 410, 360); ctx.restore(); }
        line(ctx, 92, 1011, 988, 1011, 'rgba(255,255,255,.95)', 2);
        const h4 = F('comfortaa', 21, '#4f78a8', { weight: 700, spacing: 5.5 });
        text(ctx, 'VLASTNOSTI', 98, 1050, h4);
        const flake = (cx, cy, on) => {
            ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = on ? '#2f6db0' : 'rgba(79,120,168,.35)'; ctx.lineWidth = on ? 3 : 2; ctx.lineCap = 'round';
            for (let k = 0; k < 6; k++) { ctx.save(); ctx.rotate(rad(k * 60)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -19); ctx.moveTo(-6, -15); ctx.lineTo(0, -10); ctx.lineTo(6, -15); ctx.moveTo(-4, -7); ctx.lineTo(0, -4); ctx.lineTo(4, -7); ctx.stroke(); ctx.restore(); }
            if (on) { ctx.fillStyle = '#2f6db0'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
        };
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1062 + k * 76;
            text(ctx, TRAIT_NAMES[tr], 98, y + 48, F('comfortaa', 29, '#0f2a4d', { weight: 700 }));
            for (let q = 0; q < 5; q++) flake(528 - 23 - (4 - q) * 49, y + 38, q < d.traits[tr]);
            line(ctx, 98, y + 76, 528, y + 76, 'rgba(79,120,168,.25)', 1.5);
        });
        const rx = 556; const rw = 426;
        text(ctx, 'TALENT A OBOR', rx, 1050, h4);
        let y = 1060;
        const tf = F('comfortaa', 28, '#0f2a4d', { weight: 700 });
        const st = F('comfortaa', 23, '#c08a1a', { weight: 700, spacing: 1 });
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tf }, { t: i.talent.stars, f: st }], rx, y + 28, 'left', rw); const b = paragraph(ctx, i.talent.text, rx, y + 34, F('comfortaa', 23, '#0f2a4d'), rw, 60, 1.25, 15); y += 34 + b.height + 10; }
        inline(ctx, [{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tf }, i.obor ? { t: i.obor.stars, f: st } : null], rx, y + 30, 'left', rw);
        y += 46;
        if (i.sentence) { const b = paragraph(ctx, `„${i.sentence}“`, rx, y, F('caveat', 33, '#23477d', { weight: 500 }), rw, 1340 - y, 1.02, 18); y += b.height + 8; }
        const m = F('comfortaa', 20, '#3e5f86');
        const mb = F('comfortaa', 20, '#3e5f86', { weight: 700 });
        inline(ctx, [{ t: `${i.hatchedWord} `, f: m }, { t: i.date, f: mb }], rx, Math.max(y + 20, 1366), 'left', rw);
        inline(ctx, [{ t: 'Znamení ', f: m }, { t: i.signName, f: mb }, { t: ' · č. ', f: m }, { t: i.serial, f: mb }], rx, Math.max(y + 46, 1392), 'left', rw);
        // Rám okna
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(36, 36, W - 72, H - 72); ctx.clip('evenodd');
        fill(ctx, linear(ctx, 0, 0, W, H, [[0, '#ffffff'], [0.5, '#d7e0e8'], [1, '#aebdca']]));
        ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.rect(36, 36, W - 72, H - 72); ctx.clip();
        ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 14; ctx.strokeRect(36, 36, W - 72, H - 72);
        ctx.strokeStyle = '#b9c6d2'; ctx.lineWidth = 6; ctx.strokeRect(36, 36, W - 72, H - 72);
        for (const [x0, y0, x1, y1] of [[0, 36, 0, 76], [0, H - 36, 0, H - 76]]) fill(ctx, linear(ctx, x0, y0, x1, y1, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]), 36, Math.min(y0, y1), W - 72, 40);
        ctx.restore();
    };
    STYLES.mraz = { name: 'Mráz na skle', fonts: ['comfortaa', 'dancing', 'caveat'], draw: drawFrost, assets: { logo: 'icons/logo.webp', ice: 'icons/vzory/led.webp' } };

    // Voroného buňky (ořezání obdélníku polorovinami), jako v návrhu vitráže a mozaiky
    const clipPoly = (poly, px, py, nx, ny, c) => {
        const out = [];
        for (let k = 0; k < poly.length; k++) {
            const a = poly[k]; const b = poly[(k + 1) % poly.length];
            const da = (a[0] - px) * nx + (a[1] - py) * ny - c; const db = (b[0] - px) * nx + (b[1] - py) * ny - c;
            if (da <= 0) out.push(a);
            if ((da < 0) !== (db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
        }
        return out;
    };
    const voronoi = (pts, box) => pts.map((p, k) => { let poly = box.slice(); pts.forEach((q, j) => { if (k === j || !poly.length) return; const nx = q[0] - p[0]; const ny = q[1] - p[1]; poly = clipPoly(poly, p[0], p[1], nx, ny, (nx * nx + ny * ny) / 2); }); return poly; });
    const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.min(255, (n >> 16) * k) | 0},${Math.min(255, ((n >> 8) & 255) * k) | 0},${Math.min(255, (n & 255) * k) | 0})`; };
    const polyPath = (poly) => { const p = new root.Path2D(); poly.forEach(([x, y], k) => (k ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
    const bbox = (poly) => { const xs = poly.map(p => p[0]); const ys = poly.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    // Šmouhy ve skle (feTurbulence 0,035 × 0,012 přes sklo v režimu screen)
    const streaks = (ctx, clip, alpha, seed) => {
        const el = canvas(36, 120);
        const c = el.getContext('2d');
        const img = c.createImageData(36, 120);
        const R = rng(seed);
        for (let p = 0; p < 36 * 120; p++) { img.data[p * 4] = 255; img.data[p * 4 + 1] = 255; img.data[p * 4 + 2] = 255; img.data[p * 4 + 3] = Math.round(255 * Math.max(0, R() - 0.45) * 1.6); }
        c.putImageData(img, 0, 0);
        ctx.save(); ctx.clip(clip); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'screen'; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(el, 0, 0, W, H); ctx.restore();
    };

    // ---------- Styl 17: Vitráž ----------
    const drawVitraz = (ctx, d, A) => {
        const i = info(d);
        const LEAD = '#1b1b22';
        ctx.save(); ctx.translate(540, 605); ctx.scale(1, 0.5 * 1512 / (0.7 * 1080));
        ctx.fillStyle = radial(ctx, 0, 0, 0, 756, [[0, '#4a4656'], [0.7, '#24222b'], [1, '#17161c']]); ctx.fillRect(-540, -900, 1080, 2000);
        ctx.restore();
        speckle(ctx, [77, 74, 87], 0.4, null, 31);
        const arch = P('M100 1460 L100 640 A560 560 0 0 1 540 96 A560 560 0 0 1 980 640 L980 1460Z');
        softLayer(ctx, 10, (c) => { c.globalAlpha = 0.35; c.fillStyle = '#ffd88a'; c.fill(arch); });
        const outer = P('M72 1488 L72 640 A588 588 0 0 1 540 66 A588 588 0 0 1 1008 640 L1008 1488Z');
        ctx.fillStyle = '#5d5868'; ctx.fill(outer); ctx.strokeStyle = '#2b2832'; ctx.lineWidth = 4; ctx.stroke(outer);
        ctx.save(); ctx.translate(0, -3); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#8a8498'; ctx.lineWidth = 2; ctx.stroke(outer); ctx.restore();
        // Sklo a olovo
        const R = lcg(23);
        const panes = [];
        const pane = (poly, base, lw = 7) => {
            if (poly.length < 3) return;
            const [x0, y0, x1, y1] = bbox(poly);
            const cx = x0 + (x1 - x0) * (0.35 + R() * 0.3); const cy = y0 + (y1 - y0) * (0.3 + R() * 0.3);
            panes.push({ path: polyPath(poly), fill: radial(ctx, cx, cy, 0, Math.max(x1 - x0, y1 - y0) * 0.9, [[0, shade(base, 1.45)], [1, shade(base, 0.78)]]), lw });
        };
        const up = []; for (let k = 0; k < 70; k++) up.push([100 + R() * 880, 90 + R() * 820]);
        const blues = ['#2d4fa8', '#3a62c2', '#253c8c', '#5a3a9c', '#6b44b0', '#1f6f9a', '#8a2b4a', '#2f8a7a'];
        voronoi(up, [[90, 80], [990, 80], [990, 905], [90, 905]]).forEach(poly => pane(poly, blues[Math.floor(R() * blues.length)]));
        const cx = 540; const cy = 640; const r1 = 250; const r2 = 170;
        for (let k = 0; k < 16; k++) { const a0 = k / 16 * Math.PI * 2; const a1 = (k + 1) / 16 * Math.PI * 2; pane([[cx + r2 * Math.cos(a0), cy + r2 * Math.sin(a0)], [cx + r1 * Math.cos(a0), cy + r1 * Math.sin(a0)], [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1)], [cx + r2 * Math.cos(a1), cy + r2 * Math.sin(a1)]], k % 2 ? '#e8b23a' : '#f2c95a'); }
        for (let k = 0; k < 8; k++) { const a0 = k / 8 * Math.PI * 2; const a1 = (k + 1) / 8 * Math.PI * 2; pane([[cx, cy], [cx + r2 * Math.cos(a0), cy + r2 * Math.sin(a0)], [cx + r2 * Math.cos(a1), cy + r2 * Math.sin(a1)]], '#f7e3a0', 4); }
        const rect = (x, y, w, h, c, lw) => pane([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, lw);
        rect(90, 900, 900, 20, '#7a1e2e', 8);
        rect(110, 924, 860, 156, '#f3d79a', 9);
        for (let y = 920; y < 1460; y += 54) { rect(90, y, 22, 54, ['#8a2b4a', '#2d4fa8', '#2f8a7a'][(y / 54 | 0) % 3], 5); rect(968, y, 22, 54, ['#2d4fa8', '#8a2b4a', '#2f8a7a'][(y / 54 | 0) % 3], 5); }
        [116, 330, 544, 758].forEach((x, k) => rect(x, 1090, 206, 156, ['#cfe0ff', '#ffd6cf', '#fff0c2', '#d4f2dc'][k], 9));
        rect(110, 1080, 860, 10, '#5a3a9c', 6);
        rect(110, 1252, 860, 8, '#5a3a9c', 6);
        rect(116, 1262, 412, 196, '#f3e2b0', 9); rect(552, 1262, 412, 196, '#f3e2b0', 9);
        rect(528, 1262, 24, 196, '#7a1e2e', 7);
        ctx.save(); ctx.clip(arch);
        for (const p of panes) { ctx.fillStyle = p.fill; ctx.fill(p.path); }
        streaks(ctx, arch, 0.5, 8);
        ctx.strokeStyle = LEAD; ctx.lineJoin = 'round';
        for (const p of panes) { ctx.lineWidth = p.lw; ctx.stroke(p.path); }
        ctx.restore();
        ctx.strokeStyle = LEAD; ctx.lineWidth = 14; ctx.stroke(arch);
        // Rozeta s logem
        const rx = 540; const ry = 236;
        for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 - Math.PI / 2; ctx.fillStyle = k % 2 ? '#c23a4a' : '#e8b23a'; ctx.beginPath(); ctx.arc(rx + 74 * Math.cos(a), ry + 74 * Math.sin(a), 34, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 7; ctx.stroke(); }
        ctx.fillStyle = '#f7ecd0'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(rx, ry, 56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(rx, ry, 112, 0, Math.PI * 2); ctx.stroke();
        if (A.logo) contain(ctx, A.logo, rx - 36, ry - 46, 72, 90);
        // Tvor se svatozáří
        ctx.save(); shadow(ctx, 'rgba(255,230,160,.55)', 22); if (A.body) ctx.drawImage(A.body, 290, 378, 500, 500); ctx.restore();
        ctx.save(); shadow(ctx, LEAD, 3); if (A.body) { ctx.drawImage(A.body, 290, 378, 500, 500); ctx.drawImage(A.body, 290, 378, 500, 500); } ctx.restore();
        creature(ctx, A, 290, 378, 500, 500);
        // Nápisy na skle
        const glow = (fn) => { ctx.save(); shadow(ctx, 'rgba(42,22,8,.6)', 1); fn(); ctx.restore(); };
        const nf = F('cinzelDeco', 88, '#2a1608', { spacing: 1.8 });
        glow(() => text(ctx, i.name, 540, 1004, { ...nf, size: fitSize(ctx, i.name, nf, 820, 40) }, 'center'));
        const sb = `${i.species} · ${i.tierWord} · povahou ${i.persona}`;
        glow(() => text(ctx, sb, 540, 1060, { ...F('cormorantItalic', 28, '#3a1f0c', { weight: 700 }), size: fitSize(ctx, sb, F('cormorantItalic', 28, '#3a1f0c', { weight: 700 }), 820, 16) }, 'center'));
        const GEM = { m: '#5b9bff', o: '#ff6a5b', h: '#ffc94a', p: '#66d184' };
        TRAIT_ORDER.forEach((tr, k) => {
            const x = [116, 330, 544, 758][k] + 103;
            glow(() => text(ctx, TRAIT_NAMES[tr].toUpperCase(), x, 1134, F('cinzel', 24, '#2a1608', { weight: 700, spacing: 1.4 }), 'center'));
            for (let q = 0; q < 5; q++) {
                rotated(ctx, x + (q - 2) * 35, 1168, 45, () => {
                    if (q < d.traits[tr]) { ctx.save(); shadow(ctx, GEM[tr], 8); ctx.fillStyle = radial(ctx, -4, -4, 0, 18, [[0, '#fff6c8'], [0.6, GEM[tr]], [1, GEM[tr]]]); ctx.fillRect(-14.5, -14.5, 29, 29); ctx.restore(); } else { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-14.5, -14.5, 29, 29); }
                    ctx.strokeStyle = LEAD; ctx.lineWidth = 3; ctx.strokeRect(-13, -13, 26, 26);
                });
            }
            text(ctx, `${d.traits[tr]} z 5 pírek`, x, 1220, F('cormorant', 25, '#2a1608', { weight: 700 }), 'center');
        });
        // Dva panely: talent a obor
        const panel = (x, lines) => {
            const w = 412 - 44;
            const sized = lines.map(([t, f]) => ({ box: fitBox(ctx, t, f, w, f.size * 2.4, 1.15, f.size * 0.6), f }));
            const total = sized.reduce((s, l) => s + l.box.height, 0) + (sized.length - 1) * 6;
            let y = 1262 + (196 - total) / 2;
            for (const l of sized) { l.box.lines.forEach((ln, k) => glow(() => text(ctx, ln, x + 206, y + l.box.size * (0.85 + k * 1.15), { ...l.f, size: l.box.size }, 'center'))); y += l.box.height + 6; }
        };
        const B = F('cinzel', 28, '#2a1608', { weight: 700, spacing: 0.8 });
        const T = F('cormorant', 25, '#2a1608', { weight: 600 });
        const TI = F('cormorantItalic', 25, '#2a1608', { weight: 700 });
        panel(116, [[i.talent ? `${i.talent.name} ${i.talent.stars}` : 'Talent zatím žádný', B], i.talent ? [`talent: ${i.talent.text}`, T] : null, [`${i.hatchedWord.toLowerCase()} ${i.date}`, TI]].filter(Boolean));
        panel(552, [[i.obor ? `Obor ${i.obor.name} ${i.obor.stars}` : 'Obor zatím žádný', B], i.sentence ? [`„${i.sentence}“`, TI] : null, [`znamení ${i.signName} · ${i.serial}`, { ...T, size: 21 }]].filter(Boolean));
    };
    STYLES.vitraz = { name: 'Vitráž', fonts: ['cinzel', 'cinzelDeco', 'cormorant', 'cormorantItalic'], draw: drawVitraz, assets: { logo: 'icons/logo.webp' } };

    // Obrázek z jiné vrstvy omezený tvarem tvora (mask-image z návrhů): vrstva × alfa obrázku
    const masked = (img, w, h, draw) => {
        const el = canvas(w, h);
        const c = el.getContext('2d');
        draw(c);
        if (img) { c.globalCompositeOperation = 'destination-in'; c.drawImage(img, 0, 0, w, h); }
        return el;
    };

    // ---------- Styl 18: Mozaika ----------
    const drawMosaic = (ctx, d, A) => {
        const i = info(d);
        fill(ctx, '#5b544c');
        const R = lcg(5);
        const T = 14;
        const shadeHex = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, v * k)) | 0; return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
        const tess = (x, y, col, s = T - 2.2, rot = 0) => {
            ctx.save(); ctx.translate(x, y); ctx.rotate(rot + (R() - 0.5) * 0.12);
            ctx.fillStyle = shadeHex(col, 0.9 + R() * 0.2);
            const w = s * (0.88 + R() * 0.14); const h = s * (0.88 + R() * 0.14);
            ctx.beginPath(); ctx.moveTo(-w / 2 + R(), -h / 2); ctx.lineTo(w / 2, -h / 2 + R()); ctx.lineTo(w / 2 - R(), h / 2); ctx.lineTo(-w / 2, h / 2 - R()); ctx.closePath(); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-w / 2, -h / 2, w, h * 0.3); ctx.restore();
        };
        const MX = 540; const MY = 475; const MR = 336;
        const nx = Math.floor(W / T); const ny = Math.floor(H / T);
        const ox = (W - nx * T) / 2; const oy = (H - ny * T) / 2;
        const creams = ['#ece0c4', '#e6d6b4', '#efe5cf', '#e1cfa9', '#eadbbb'];
        for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
            const x = ox + k * T + T / 2 + (R() - 0.5) * 1.4; const y = oy + j * T + T / 2 + (R() - 0.5) * 1.4;
            const e = Math.min(k, j, nx - 1 - k, ny - 1 - j);
            if (Math.hypot(x - MX, y - MY) < MR + 6) continue;
            let col;
            if (e < 2) col = '#2b2622'; else if (e === 2 || e === 6) col = '#e9dcc0'; else if (e === 3 || e === 5) col = '#a8452f'; else if (e === 4) col = (k + j) % 2 ? '#2b2622' : '#e9dcc0'; else if (e === 7) col = '#2b2622'; else col = creams[Math.floor(R() * creams.length)];
            tess(x, y, col);
        }
        for (let r = MR; r > 0; r -= T - 1) {
            const n = Math.max(1, Math.round(2 * Math.PI * r / (T - 1))); const off = R() * Math.PI;
            for (let k = 0; k < n; k++) {
                const a = off + k / n * Math.PI * 2;
                let col;
                if (r > MR - 14) col = '#2b2622'; else if (r > MR - 30) col = '#e9dcc0'; else if (r > MR - 58) col = '#2c4a6e'; else if (r > MR - 72) col = '#d9a441';
                else { const t = r / (MR - 72); col = t < 0.35 ? '#f1d58a' : t < 0.6 ? '#e8bf6a' : t < 0.85 ? '#d9a04a' : '#c27a36'; }
                tess(MX + r * Math.cos(a), MY + r * Math.sin(a), col, T - 2.4, a + Math.PI / 2);
            }
        }
        for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; const r = MR - 44 + Math.sin(k * 1.57) * 6; tess(MX + r * Math.cos(a), MY + r * Math.sin(a), '#e9dcc0', T - 3, a); }
        const leaf = ['..X..', '.XXX.', 'XXXXX', 'XXXXX', '.XXX.', '..X..', '..X..'];
        for (const [x0, y0] of [[190, 190], [890, 190], [190, 760], [890, 760]]) leaf.forEach((row, j) => [...row].forEach((ch, k) => { if (ch === 'X') tess(x0 + (k - 2) * T, y0 + (j - 3) * T, j === 6 ? '#6b4a2a' : '#4f7a3f'); }));
        // Jméno z kamínků
        const o = canvas(300, 40);
        const oc = o.getContext('2d');
        const word = i.name.toUpperCase();
        let fs = 11;
        while (fs > 7 && textWidth(oc, word, F('rubik', fs, '#000', { weight: 900 })) > 290) fs -= 1;
        text(oc, word, 2, 24, F('rubik', fs, '#000', { weight: 900 }));
        try {
            const data = oc.getImageData(0, 0, 300, 40).data;
            let x0 = 300; let x1 = 0; let y0 = 40; let y1 = 0;
            for (let j = 0; j < 40; j++) for (let k = 0; k < 300; k++) if (data[(j * 300 + k) * 4 + 3] > 120) { x0 = Math.min(x0, k); x1 = Math.max(x1, k); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
            const s = Math.min(11, 880 / (x1 - x0 + 5));
            const gx = 540 - (x1 - x0 + 1) * s / 2; const gy = 832;
            for (let j = -1; j <= y1 - y0 + 1; j++) for (let k = -2; k <= x1 - x0 + 2; k++) tess(gx + k * s + s / 2, gy + j * s + s / 2, '#efe5cf', s - 2);
            for (let j = y0; j <= y1; j++) for (let k = x0; k <= x1; k++) if (data[(j * 300 + k) * 4 + 3] > 120) tess(gx + (k - x0) * s + s / 2, gy + (j - y0) * s + s / 2, j - y0 > (y1 - y0) * 0.55 ? '#7a2a1c' : '#a8452f', s - 1.8);
        } catch (e) { text(ctx, word, 540, 930, F('rubik', 100, '#a8452f', { weight: 900 }), 'center'); }
        // Tvor z kamínků: obrázek, spáry a lesk jen v jeho tvaru
        creature(ctx, A, 255, 190, 570, 570, ['rgba(40,25,10,.35)', 6, 0, 8]);
        const grid = masked(A.body, 570, 570, (c) => { c.fillStyle = 'rgba(60,45,30,.55)'; for (let p = 0; p < 570; p += 11) { c.fillRect(p, 0, 1.6, 570); c.fillRect(0, p, 570, 1.6); } });
        ctx.save(); ctx.globalAlpha = 0.55; ctx.drawImage(grid, 255, 190); ctx.restore();
        const sheen = masked(A.body, 570, 570, (c) => { for (let y = 5.5; y < 570; y += 11) for (let x = 5.5; x < 570; x += 11) { c.fillStyle = radial(c, x, y, 0, 3, [[0, 'rgba(255,255,255,.18)'], [0.5, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(x - 3, y - 3, 6, 6); } });
        ctx.drawImage(sheen, 255, 190);
        // Mramorový medailon s logem, pás s druhem a dvě desky
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.5)', 8, 0, 4); ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(540, 66, 61, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#2b2622'; ctx.beginPath(); ctx.arc(540, 66, 57, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(540, 66, 52, 0, Math.PI * 2); ctx.clip(); tile(ctx, A.marble, 488, 14, 104, 104, 200); ctx.restore();
        if (A.logo) contain(ctx, A.logo, 507, 26, 66, 80);
        const marble = (x, y, w, h, size) => {
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.4)', 6, 0, 4); fill(ctx, '#e9e2d6', x, y, w, h); ctx.restore();
            ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); tile(ctx, A.marble, x, y, w, h, size);
            ctx.strokeStyle = 'rgba(80,60,40,.25)'; ctx.lineWidth = 22; ctx.strokeRect(x, y, w, h);
            ctx.strokeStyle = 'rgba(80,60,40,.35)'; ctx.lineWidth = 6; ctx.strokeRect(x, y, w, h); ctx.restore();
        };
        const engrave = (fn) => { ctx.save(); shadow(ctx, 'rgba(255,255,255,.7)', 0, 0, 1); fn(); ctx.restore(); };
        marble(140, 996, 800, 44, 300);
        const sub = `${i.species} · ${tierAdj(d)}${d.color ? ` · barva ${i.colorName}` : ''} · ${i.persona}`.toUpperCase();
        text(ctx, sub, 540 + 0.8, 1025, { ...F('cinzel', 20, '#3a2a1e', { weight: 700, spacing: 1.6 }), size: fitSize(ctx, sub, F('cinzel', 20, '#3a2a1e', { weight: 700, spacing: 1.6 }), 780, 12) }, 'center');
        marble(126, 1056, 400, 350, 360);
        marble(552, 1056, 402, 350, 360);
        const h4 = F('cinzel', 22, '#8a3b24', { weight: 700, spacing: 6.6 });
        engrave(() => { text(ctx, 'VLASTNOSTI', 326 + 3.3, 1100, h4, 'center'); text(ctx, 'TALENT A OBOR', 753 + 3.3, 1100, h4, 'center'); });
        const COL = { m: '#3d6fa8', o: '#b5452e', h: '#d9a441', p: '#5c8a4a' };
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1110 + k * 56;
            engrave(() => text(ctx, TRAIT_NAMES[tr].toUpperCase(), 150, y + 37, F('cinzel', 25, '#2f2a26', { weight: 700 })));
            for (let q = 0; q < 5; q++) {
                rotated(ctx, 502 - 13 - (4 - q) * 30, y + 28, q < d.traits[tr] ? (R() - 0.5) * 6 : 0, () => {
                    if (q < d.traits[tr]) { ctx.save(); shadow(ctx, 'rgba(0,0,0,.3)', 1, 0, 1); fill(ctx, COL[tr], -13, -13, 26, 26); ctx.restore(); fill(ctx, linear(ctx, -13, -13, 13, 13, [[0, 'rgba(255,255,255,.35)'], [0.5, 'rgba(255,255,255,0)']]), -13, -13, 26, 26); } else { fill(ctx, 'rgba(120,100,80,.18)', -13, -13, 26, 26); ctx.strokeStyle = 'rgba(80,60,40,.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(-12.25, -12.25, 24.5, 24.5); }
                });
            }
            line(ctx, 150, y + 56, 502, y + 56, 'rgba(80,60,40,.3)', 1.5);
        });
        const mf = F('cormorant', 21, '#2f2a26', { weight: 600 });
        engrave(() => { inline(ctx, [{ t: `${i.hatchedWord} ${i.date} · znamení ${i.signName}`, f: mf }], 150, 1366, 'left', 352); inline(ctx, [{ t: `č. ${i.serial}`, f: mf }], 150, 1392, 'left', 352); });
        const tx = 576; const tw = 354;
        let y = 1112;
        const tf = F('cinzel', 25, '#2f2a26', { weight: 700 });
        const st = F('cormorant', 24, '#a8452f', { weight: 700, spacing: 1 });
        const body = F('cormorant', 24, '#2f2a26', { weight: 600 });
        engrave(() => {
            if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tf }, { t: i.talent.stars, f: st }], tx, y + 24, 'left', tw); const b = paragraph(ctx, i.talent.text, tx, y + 30, body, tw, 58, 1.2, 15); y += 30 + b.height + 12; }
            inline(ctx, [{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tf }, i.obor ? { t: i.obor.stars, f: st } : null], tx, y + 24, 'left', tw);
            if (i.obor) { text(ctx, `nápověda v tréninku ${d.obor.stars}× denně`, tx, y + 54, body); y += 30; }
            y += 40;
            if (i.sentence) paragraph(ctx, `${i.learnedWord}: „${i.sentence}“`, tx, y, F('cormorantItalic', 24, '#4a2a1a', { weight: 700 }), tw, 1396 - y, 1.2, 14);
        });
    };
    STYLES.mozaika = { name: 'Mozaika', fonts: ['cinzel', 'cormorant', 'cormorantItalic', 'rubik'], draw: drawMosaic, assets: { logo: 'icons/logo.webp', marble: 'icons/vzory/mramor.webp' } };

    // Název vzácnosti stylu z jediné tabulky (nest-cards.js), aby nápis na kartě odpovídal zařazení
    const tierLabel = (style) => { const Cards = root.MudrlantNestCards; return Cards ? Cards.tierName(Cards.tierOf(style)) : ''; };
    const COLOR_TIER_WORD = { bezne: 'běžná barva', vzacne: 'vzácná barva', trpytiva: 'třpytivá barva', vzor: 'výjimečný vzor', forma: 'přirozená forma' };

    // ---------- Styl 19: Hologram ----------
    const drawHologram = (ctx, d, A) => {
        const i = info(d);
        const CY = '#6ff3ff'; const VI = '#b98cff';
        ctx.save(); ctx.translate(540, 605); ctx.scale(1, 0.45 * 1512 / (0.7 * 1080));
        ctx.fillStyle = radial(ctx, 0, 0, 0, 756, [[0, '#12305a'], [0.55, '#081a35'], [1, '#040b1a']]); ctx.fillRect(-540, -900, 1080, 2000);
        ctx.restore();
        const R = lcg(19);
        // Perspektivní mřížka podlahy, kužel projekce a disk
        ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = CY; ctx.lineWidth = 1.2;
        for (let k = -12; k <= 12; k++) { ctx.beginPath(); ctx.moveTo(540 + k * 20, 740); ctx.lineTo(540 + k * 160, 1512); ctx.stroke(); }
        for (let k = 1; k < 14; k++) { const y = 740 + Math.pow(k / 14, 2) * 780; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke(); }
        ctx.restore();
        ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = linear(ctx, 0, 736, 0, 120, [[0, 'rgba(111,243,255,.55)'], [1, 'rgba(111,243,255,0)']]); ctx.beginPath(); ctx.moveTo(330, 736); ctx.lineTo(750, 736); ctx.lineTo(900, 120); ctx.lineTo(180, 120); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(540, 738); ctx.scale(1, 40 / 250); ctx.fillStyle = radial(ctx, 0, 0, 0, 250, [[0, '#bffcff'], [0.5, 'rgba(111,243,255,.7)'], [1, 'rgba(111,243,255,0)']]); ctx.beginPath(); ctx.arc(0, 0, 250, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        const glowStroke = (fn, color, lw, dash = null, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); shadow(ctx, color, 6); fn(); ctx.stroke(); ctx.restore(); };
        glowStroke(() => { ctx.beginPath(); ctx.ellipse(540, 738, 230, 34, 0, 0, Math.PI * 2); }, CY, 3);
        glowStroke(() => { ctx.beginPath(); ctx.ellipse(540, 738, 170, 24, 0, 0, Math.PI * 2); }, VI, 2, [10, 8]);
        glowStroke(() => { ctx.beginPath(); ctx.arc(540, 440, 300, 0, Math.PI * 2); }, CY, 1.5, [4, 10], 0.35);
        glowStroke(() => { ctx.beginPath(); ctx.arc(540, 440, 300, Math.atan2(340 - 440, 260 - 540), Math.atan2(180 - 440, 400 - 540)); }, CY, 4, null, 0.8);
        glowStroke(() => { ctx.beginPath(); ctx.arc(540, 440, 300, Math.atan2(540 - 440, 820 - 540), Math.atan2(700 - 440, 680 - 540)); }, VI, 4, null, 0.8);
        for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; const r2 = k % 3 ? 322 : 332; glowStroke(() => { ctx.beginPath(); ctx.moveTo(540 + 316 * Math.cos(a), 440 + 316 * Math.sin(a)); ctx.lineTo(540 + r2 * Math.cos(a), 440 + r2 * Math.sin(a)); }, CY, 2, null, 0.6); }
        for (let k = 0; k < 90; k++) { const x = 300 + R() * 480; const y = 160 + R() * 580; const r = 0.8 + R() * 1.8; ctx.fillStyle = R() < 0.5 ? CY : '#fff'; ctx.globalAlpha = 0.3 + R() * 0.6; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
        // Projekce tvora: barevné posuny, záře a řádkování
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        if (A.holoR) { ctx.globalAlpha = 0.5; ctx.drawImage(A.holoR, 264, 168, 540, 540); }
        if (A.holoB) { ctx.globalAlpha = 0.45; ctx.drawImage(A.holoB, 276, 168, 540, 540); }
        ctx.restore();
        ctx.save(); shadow(ctx, 'rgba(111,243,255,.75)', 18); if (A.body) ctx.drawImage(A.body, 270, 168, 540, 540); ctx.restore();
        creature(ctx, A, 270, 168, 540, 540);
        const scan = masked(A.body, 540, 540, (c) => { c.fillStyle = linear(c, 0, 0, 0, 540, [[0, 'rgba(111,243,255,.25)'], [0.4, 'rgba(111,243,255,0)'], [1, 'rgba(185,140,255,.25)']]); c.fillRect(0, 0, 540, 540); c.fillStyle = 'rgba(4,11,26,.45)'; for (let y = 0; y < 540; y += 6) c.fillRect(0, y, 540, 2); });
        ctx.drawImage(scan, 270, 168);
        // Rámečky a údaje HUD
        ctx.save(); ctx.strokeStyle = CY; ctx.lineWidth = 3; shadow(ctx, CY, 6);
        ctx.beginPath(); ctx.moveTo(201.5, 190); ctx.lineTo(201.5, 151.5); ctx.lineTo(240, 151.5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(840, 151.5); ctx.lineTo(878.5, 151.5); ctx.lineTo(878.5, 190); ctx.stroke();
        ctx.restore();
        const hud = F('jetbrains', 18, CY, { spacing: 1.1 });
        const dim = { ...hud, color: 'rgba(111,243,255,.6)' };
        text(ctx, 'MUDRLANT // HNÍZDO', 60, 84, hud);
        text(ctx, 'PROJEKCE TVORA 3D', 60, 108, dim);
        const colTier = d.color ? COLOR_TIER_WORD[d.color.tier] || '' : 'přirozená barva';
        [`ID   ${i.serial}`, `FÁZE ${(d.phaseName || 'dospělý').toUpperCase()}`, `BARVA ${i.colorName.toUpperCase()}`, colTier.toUpperCase()].forEach((t, k) => text(ctx, t, 60, 281 + k * 28.8, { ...hud, size: fitSize(ctx, t, hud, 200, 11) }));
        [[i.hatchedWord.toUpperCase(), CY], [i.date, CY], ['ZNAMENÍ', CY], [i.signName.toUpperCase(), '#ffe28a']].forEach(([t, c], k) => text(ctx, t, W - 60, 281 + k * 28.8, { ...hud, color: c, size: fitSize(ctx, t, hud, 200, 11) }, 'right'));
        const leg = `${tierLabel('hologram')} HOLOGRAM`.toUpperCase();
        const lf = F('jetbrains', 18, '#040b1a', { weight: 700, spacing: 3.6 });
        const lw = textWidth(ctx, leg, lf) + 36;
        ctx.save(); ctx.beginPath(); ctx.moveTo(W - 60 - lw + 10, 60); ctx.lineTo(W - 60, 60); ctx.lineTo(W - 70, 98); ctx.lineTo(W - 60 - lw, 98); ctx.closePath();
        ctx.fillStyle = linear(ctx, W - 60 - lw, 0, W - 60, 0, [[0, '#6ff3ff'], [0.33, '#b98cff'], [0.66, '#ff8ad8'], [1, '#ffe28a']]); ctx.fill(); ctx.restore();
        text(ctx, leg, W - 60 - lw / 2 + 1.8, 86, lf, 'center');
        // Jméno s barevným posunem
        const name = i.name.toUpperCase();
        const nf = F('chakraBold', 120, '#f2feff', { spacing: 16.8 });
        const ns = fitSize(ctx, name, nf, 960, 50);
        const ny = 774 + 100;
        text(ctx, name, 540 - 3 + 8.4, ny, { ...nf, size: ns, color: 'rgba(255,90,200,.6)' }, 'center');
        text(ctx, name, 540 + 3 + 8.4, ny, { ...nf, size: ns, color: 'rgba(90,240,255,.7)' }, 'center');
        ctx.save(); shadow(ctx, 'rgba(111,243,255,.8)', 24); text(ctx, name, 540 + 8.4, ny, { ...nf, size: ns }, 'center'); ctx.restore();
        const sf = F('chakra', 25, CY, { spacing: 5 });
        inline(ctx, [{ t: `${i.species} · ${tierAdj(d)} · `.toUpperCase(), f: sf }, { t: i.persona.toUpperCase(), f: { ...sf, color: '#ffe28a' } }], 540, 931, 'center', 960);
        // Panely
        const panel = (x, w) => {
            const p = new root.Path2D(); p.moveTo(x, 990); p.lineTo(x + 24, 966); p.lineTo(x + w, 966); p.lineTo(x + w, 1336); p.lineTo(x + w - 24, 1360); p.lineTo(x, 1360); p.closePath();
            ctx.save(); ctx.fillStyle = linear(ctx, x, 966, x + w, 1360, [[0, 'rgba(20,60,110,.55)'], [1, 'rgba(10,30,60,.55)']]); ctx.fill(p);
            ctx.clip(p); ctx.strokeStyle = 'rgba(111,243,255,.07)'; ctx.lineWidth = 12; shadow(ctx, 'rgba(111,243,255,.12)', 20); ctx.stroke(p); ctx.restore();
            ctx.strokeStyle = 'rgba(111,243,255,.35)'; ctx.lineWidth = 1.5; ctx.stroke(p);
        };
        const h4 = F('jetbrains', 18, VI, { weight: 700, spacing: 4 });
        panel(60, 458);
        text(ctx, '> VLASTNOSTI', 84, 1004, h4);
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1016 + k * 76;
            text(ctx, TRAIT_NAMES[tr], 84, y + 28, F('chakra', 26, '#dffcff', { weight: 600 }));
            text(ctx, `${d.traits[tr]}/5`, 494, y + 26, F('jetbrains', 22, CY), 'right');
            for (let q = 0; q < 5; q++) {
                const x = 84 + q * (410 - 24) / 5 + q * 6;
                const w = (410 - 24) / 5;
                ctx.save(); ctx.translate(x + w / 2, y + 50); ctx.transform(1, 0, Math.tan(rad(-20)), 1, 0, 0);
                if (q < d.traits[tr]) { shadow(ctx, 'rgba(111,243,255,.7)', 10); fill(ctx, linear(ctx, -w / 2, 0, w / 2, 0, [[0, CY], [1, '#a8fbff']]), -w / 2, -11, w, 22); noShadow(ctx); ctx.strokeStyle = '#c8fdff'; }
                else { fill(ctx, 'rgba(111,243,255,.12)', -w / 2, -11, w, 22); ctx.strokeStyle = 'rgba(111,243,255,.3)'; }
                ctx.lineWidth = 1; ctx.strokeRect(-w / 2, -11, w, 22); ctx.restore();
            }
        });
        panel(538, 482);
        text(ctx, '> MODULY', 562, 1004, h4);
        let y = 1016;
        const tf = F('chakraBold', 29, '#f2feff');
        const st = F('chakraBold', 29, '#ffe28a', { spacing: 2 });
        const p = F('chakra', 22, '#bfeaf3');
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tf }, { t: i.talent.stars, f: st }], 562, y + 30, 'left', 434); const b = paragraph(ctx, `talent: ${i.talent.text}`, 562, y + 36, p, 434, 56, 1.25, 15); y += 36 + b.height + 10; }
        if (A.topic && i.obor) { ctx.save(); shadow(ctx, 'rgba(111,243,255,.6)', 8); contain(ctx, A.topic, 562, y + 4, 46, 46); ctx.restore(); }
        const ob = i.obor ? i.obor.name : 'Obor zatím žádný';
        text(ctx, ob, i.obor ? 618 : 562, y + 36, { ...tf, size: fitSize(ctx, ob, tf, 378, 16) });
        if (i.obor) text(ctx, i.obor.stars, 618, y + 72, st);
        y += i.obor ? 84 : 50;
        if (i.obor) { const b = paragraph(ctx, `obor na stupni ${d.obor.level}, nápověda v tréninku ${d.obor.stars}× denně`, 562, y, p, 434, 56, 1.25, 15); y += b.height + 10; }
        if (i.sentence) { const b = paragraph(ctx, `ULOŽENO Z KVÍZU: „${i.sentence}“`, 579, y, F('jetbrains', 19, '#dffcff'), 418, 1346 - y, 1.35, 12); fill(ctx, VI, 562, y, 3, b.height); }
        // Pata
        const hex = new root.Path2D(); [[35, 0], [70, 19.5], [70, 58.5], [35, 78], [0, 58.5], [0, 19.5]].forEach(([x, yy], k) => (k ? hex.lineTo(60 + x, 1384 + yy) : hex.moveTo(60 + x, 1384 + yy))); hex.closePath();
        ctx.fillStyle = linear(ctx, 60, 1384, 130, 1462, [[0, 'rgba(111,243,255,.35)'], [1, 'rgba(185,140,255,.35)']]); ctx.fill(hex);
        if (A.logo) contain(ctx, A.logo, 72, 1394, 46, 58);
        const ff = F('jetbrains', 19, CY, { spacing: 1.5 });
        text(ctx, 'MUDRLANT', 140, 1418, ff); text(ctx, 'SBÍRKA KARET', 140, 1442, { ...ff, color: 'rgba(111,243,255,.6)' });
        text(ctx, 'SÉRIOVÉ ČÍSLO', W - 60, 1418, ff, 'right'); text(ctx, i.serial, W - 60, 1442, F('jetbrains', 19, '#ffe28a', { weight: 700, spacing: 1.5 }), 'right');
        // Duhový okraj
        ctx.save();
        const rim = new root.Path2D(); rim.roundRect ? rim.roundRect(0, 0, W, H, 34) : rim.rect(0, 0, W, H);
        const inner = new root.Path2D(); inner.roundRect ? inner.roundRect(14, 14, W - 28, H - 28, 22) : inner.rect(14, 14, W - 28, H - 28);
        const both = new root.Path2D(); both.addPath(rim); both.addPath(inner);
        ctx.clip(both, 'evenodd');
        if (ctx.createConicGradient) { const g = ctx.createConicGradient(rad(210 - 90), 540, 756); ['#6ff3ff', '#b98cff', '#ff8ad8', '#ffe28a', '#8affc1', '#6ff3ff'].forEach((c, k) => g.addColorStop(k / 5, c)); ctx.fillStyle = g; } else ctx.fillStyle = holo(ctx, 0, 0, W, H);
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        ctx.save(); ctx.clip(inner); ctx.strokeStyle = 'rgba(111,243,255,.4)'; ctx.lineWidth = 4; ctx.stroke(inner); shadow(ctx, 'rgba(111,243,255,.18)', 40); ctx.lineWidth = 2; ctx.stroke(inner); ctx.restore();
        // Rohy mimo zaoblení průhledné jako u karty
        ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.fill(rim); ctx.restore();
    };
    STYLES.hologram = {
        name: 'Hologram', fonts: ['chakra', 'chakraBold', 'jetbrains'], draw: drawHologram, assets: { logo: 'icons/logo.webp' },
        prep: (A) => { A.holoR = tone(A.body, [120, 20, 90], [255, 140, 230]); A.holoB = tone(A.body, [10, 90, 130], [140, 250, 255]); }
    };

    // Ražený text: světlý odlesk vpravo dole, tmavý stín vlevo nahoře a pak barva (text-shadow z návrhů)
    const emboss = (ctx, value, x, y, f, align = 'left', light = 'rgba(255,248,210,.9)', dark = 'rgba(100,60,5,.65)') => {
        text(ctx, value, x + 1, y + 1, { ...f, color: light }, align);
        text(ctx, value, x - 1, y - 1, { ...f, color: dark }, align);
        return text(ctx, value, x, y, f, align);
    };
    const bevel = (ctx, x, y, w, h, r, light = 'rgba(255,248,210,.9)', dark = 'rgba(110,70,10,.6)') => {
        ctx.save(); ctx.lineWidth = 3;
        ctx.strokeStyle = dark; roundRect(ctx, x + 1.5, y + 1.5, w, h, r); ctx.stroke();
        ctx.strokeStyle = light; roundRect(ctx, x - 1.5, y - 1.5, w, h, r); ctx.stroke();
        ctx.restore();
    };

    // ---------- Styl 20: Zlatá ražba ----------
    const drawGold = (ctx, d, A) => {
        const i = info(d);
        const ENG = '#6a4608';
        fill(ctx, linear(ctx, 0, 0, W * 0.6, H, [[0, '#f8e08a'], [0.3, '#d9a83a'], [0.52, '#f3d27a'], [0.76, '#b98522'], [1, '#e9c45e']]));
        for (let x = 0; x < W; x += 3) { fill(ctx, 'rgba(255,255,255,.07)', x, 0, 1, H); fill(ctx, 'rgba(0,0,0,.05)', x + 1, 0, 2, H); }
        fill(ctx, linear(ctx, 0, 0, W, H * 0.55, [[0.3, 'rgba(255,255,255,0)'], [0.42, 'rgba(255,250,220,.55)'], [0.52, 'rgba(255,255,255,0)']]));
        if (A.goldTex) { ctx.save(); ctx.globalAlpha = 0.35; ctx.globalCompositeOperation = 'overlay'; tile(ctx, A.goldTex, 0, 0, W, H, 512); ctx.restore(); }
        bevel(ctx, 22, 22, W - 44, H - 44, 30);
        bevel(ctx, 44, 44, W - 88, H - 88, 22);
        // Gilošování dole
        ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = '#8a5c12'; ctx.lineWidth = 1;
        for (let k = 0; k < 26; k++) { ctx.beginPath(); for (let x = 40; x <= 1040; x += 8) { const y = 1460 - k * 3 + Math.sin(x / 30 + k * 0.5) * 10; if (x === 40) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
        ctx.restore();
        // Vavřínový věnec
        const cx = 540; const cy = 500; const rx = 342; const ry = 386;
        for (const side of [-1, 1]) for (let k = 0; k < 15; k++) {
            const t = (k / 15) * Math.PI * 0.9 + 0.12; const a = Math.PI / 2 + side * t;
            const ang = (a + side * Math.PI / 2) * 180 / Math.PI + (side > 0 ? 18 : -18);
            rotated(ctx, cx + rx * Math.cos(a), cy + ry * Math.sin(a), ang, () => {
                ctx.lineWidth = 1.5; ctx.strokeStyle = '#7a5010';
                const l1 = P('M0 0 C 10 -14, 34 -16, 48 -4 C 34 6, 12 8, 0 0Z');
                ctx.save(); shadow(ctx, 'rgba(255,246,208,.8)', 2, -1, -1); ctx.fillStyle = '#d9a83a'; ctx.fill(l1); ctx.restore(); ctx.stroke(l1);
                ctx.save(); ctx.translate(8, 0); ctx.rotate(rad(28)); const l2 = P('M0 0 C 10 14, 34 16, 48 4 C 34 -6, 12 -8, 0 0Z'); ctx.fillStyle = '#c99528'; ctx.fill(l2); ctx.stroke(l2); ctx.restore();
            });
        }
        // Zelený ovál s tvorem
        const ov = new root.Path2D(); ov.ellipse(540, 500, 310, 350, 0, 0, Math.PI * 2);
        ctx.save(); shadow(ctx, 'rgba(80,50,5,.5)', 10, 0, 6); ctx.fillStyle = 'rgba(110,70,10,.55)'; ctx.beginPath(); ctx.ellipse(540, 500, 314, 354, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); ctx.clip(ov);
        ctx.save(); ctx.translate(478, 395); ctx.scale(1, 350 / 372); ctx.fillStyle = radial(ctx, 0, 0, 0, 372, [[0, '#2e8a63'], [0.45, '#145a3e'], [1, '#0a3424']]); ctx.fillRect(-500, -500, 1100, 1100); ctx.restore();
        ctx.fillStyle = 'rgba(255,240,170,.18)'; for (let y = 161; y < 850; y += 22) for (let x = 241; x < 850; x += 22) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill(); }
        rotated(ctx, 230 + 0.4 * 620, 150 + 0.21 * 700, -18, () => { ctx.fillStyle = linear(ctx, 0, -105, 0, 105, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); ctx.beginPath(); ctx.ellipse(0, 0, 186, 105, 0, 0, Math.PI * 2); ctx.fill(); });
        ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 40; shadow(ctx, 'rgba(0,0,0,.5)', 40, 0, 14); ctx.stroke(ov);
        ctx.restore();
        for (const [lw, c] of [[36, '#f8e08a'], [26, '#8a5c12'], [20, '#e9c45e']]) { ctx.save(); ctx.clip(ov); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(ov); ctx.restore(); }
        ctx.save(); shadow(ctx, 'rgba(255,220,120,.55)', 22); if (A.body) ctx.drawImage(A.body, 248, 224, 590, 590); ctx.restore();
        creature(ctx, A, 248, 224, 590, 590, ['rgba(0,0,0,.4)', 10, 0, 10]);
        for (const [x, y, s] of [[360, 330, 20], [740, 300, 26], [800, 620, 16], [300, 700, 18], [610, 230, 12], [880, 860, 14], [190, 900, 12]]) sparkle(ctx, x, y, s, '#fffbe0', 'rgba(255,240,170,1)');
        // Logo a drahokamy v rozích
        ctx.save(); shadow(ctx, 'rgba(80,50,5,.45)', 6, 0, 4); ctx.fillStyle = radial(ctx, 528, 106, 0, 72, [[0, '#fff1b8'], [0.6, '#d9a83a'], [1, '#9a6a18']]); ctx.beginPath(); ctx.arc(540, 124, 60, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.save(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(110,70,10,.6)'; ctx.beginPath(); ctx.arc(541.5, 125.5, 57, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = 'rgba(255,248,210,.9)'; ctx.beginPath(); ctx.arc(538.5, 122.5, 57, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        if (A.logoGold) { ctx.save(); shadow(ctx, 'rgba(255,248,210,.7)', 0, 1, 1); contain(ctx, A.logoGold, 500, 76, 80, 96); ctx.restore(); }
        for (const [x, y] of [[95, 95], [W - 95, 95], [95, H - 95], [W - 95, H - 95]]) rotated(ctx, x, y, 45, () => {
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.4)', 6, 0, 3); fill(ctx, '#8a5c12', -30, -30, 60, 60); ctx.restore();
            fill(ctx, '#e9c45e', -28, -28, 56, 56);
            fill(ctx, radial(ctx, -7, -9, 0, 30, [[0, '#c8ffe6'], [0.5, '#1fa06a'], [1, '#0b4a30']]), -23, -23, 46, 46);
        });
        // Stuha se jménem
        ctx.save(); ctx.translate(120, 846); ctx.scale(840 / 840, 1);
        const ends = P('M0 40 L60 40 L40 75 L60 110 L0 110Z M840 40 L780 40 L800 75 L780 110 L840 110Z'); ctx.fillStyle = '#b98522'; ctx.fill(ends); ctx.strokeStyle = '#8a5c12'; ctx.lineWidth = 2; ctx.stroke(ends);
        ctx.fillStyle = linear(ctx, 0, 14, 0, 136, [[0, '#fbe9a6'], [0.5, '#e2b54a'], [1, '#c08d2a']]); ctx.fillRect(50, 14, 740, 122); ctx.lineWidth = 3; ctx.strokeRect(50, 14, 740, 122);
        ctx.globalAlpha = 0.8; ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2; ctx.strokeRect(62, 26, 716, 98); ctx.globalAlpha = 1;
        const nf = F('cinzelDeco', 92, ENG, { spacing: 5.5 });
        emboss(ctx, i.name, 420 + 2.8, 22 + 78, { ...nf, size: fitSize(ctx, i.name, nf, 680, 40) }, 'center');
        ctx.restore();
        const sub = `${i.species} · ${d.color ? i.colorName : i.tierWord} · ${i.persona}`.toUpperCase();
        emboss(ctx, sub, 540 + 1.8, 1026, { ...F('cinzel', 25, ENG, { weight: 700, spacing: 3.5 }), size: fitSize(ctx, sub, F('cinzel', 25, ENG, { weight: 700, spacing: 3.5 }), 880, 14) }, 'center');
        // Dvě plakety
        const plq = (x) => { ctx.save(); roundRect(ctx, x, 1062, 431, 340, 16); ctx.fillStyle = linear(ctx, x, 1062, x + 431, 1402, [[0, 'rgba(255,240,190,.35)'], [1, 'rgba(150,100,20,.15)']]); ctx.fill(); ctx.restore(); bevel(ctx, x, 1062, 431, 340, 16, 'rgba(110,70,10,.55)', 'rgba(255,248,210,.9)'); };
        plq(96); plq(553);
        const h4 = F('cinzel', 21, ENG, { weight: 700, spacing: 6.3 });
        emboss(ctx, 'VLASTNOSTI', 96 + 215 + 3, 1100, h4, 'center');
        emboss(ctx, 'TALENT A OBOR', 553 + 215 + 3, 1100, h4, 'center');
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1112 + k * 64;
            emboss(ctx, TRAIT_NAMES[tr].toUpperCase(), 120, y + 42, F('cinzel', 26, ENG, { weight: 700 }));
            for (let q = 0; q < 5; q++) {
                const x = 503 - 14 - (4 - q) * 36; const yy = y + 32;
                if (q < d.traits[tr]) { ctx.save(); shadow(ctx, 'rgba(90,55,5,.6)', 2, 1.5, 1.5); ctx.fillStyle = radial(ctx, x - 4, yy - 6, 0, 18, [[0, '#fff6cc'], [0.5, '#e2b03a'], [1, '#8a5c12']]); ctx.beginPath(); ctx.arc(x, yy, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
                else { ctx.save(); ctx.beginPath(); ctx.arc(x, yy, 14, 0, Math.PI * 2); ctx.clip(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(110,70,10,.6)'; ctx.beginPath(); ctx.arc(x + 2, yy + 2, 14, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = 'rgba(255,248,210,.85)'; ctx.beginPath(); ctx.arc(x - 2, yy - 2, 14, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
            }
            line(ctx, 120, y + 64, 503, y + 64, 'rgba(110,70,10,.3)', 1.5);
        });
        const tx = 577; const tw = 383;
        let y = 1112;
        const tf = F('cinzel', 29, ENG, { weight: 700 });
        const st = F('cormorant', 29, '#7a2e10', { weight: 700, spacing: 2 });
        const body = F('cormorant', 27, ENG, { weight: 700 });
        const runE = (runs, yy) => { inline(ctx, runs.map(r => (r ? { ...r, f: { ...r.f, color: 'rgba(255,248,210,.9)' } } : r)), tx + 1, yy + 1, 'left', tw); inline(ctx, runs, tx, yy, 'left', tw); };
        if (i.talent) { runE([{ t: `${i.talent.name} `, f: tf }, { t: i.talent.stars, f: st }], y + 30); const b = paragraph(ctx, i.talent.text, tx, y + 38, body, tw, 66, 1.2, 16); y += 38 + b.height + 14; }
        runE([{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tf }, i.obor ? { t: i.obor.stars, f: st } : null], y + 30);
        y += 50;
        if (i.sentence) { const b = paragraph(ctx, `„${i.sentence}“`, tx, y, F('cormorantItalic', 27, ENG, { weight: 700 }), tw, 1330 - y, 1.2, 15); y += b.height + 14; }
        const m = F('cormorant', 23, ENG, { weight: 700 });
        text(ctx, `Znamení ${i.signName}`, tx, Math.max(y + 18, 1352), { ...m, size: fitSize(ctx, `Znamení ${i.signName}`, m, tw, 14) });
        text(ctx, `${i.hatchedWord.toLowerCase()} ${i.date}`, tx, Math.max(y + 46, 1380), m);
        const foot = `${tierLabel('razba')} ražba · č. ${i.serial} · Mudrlant`.toUpperCase();
        emboss(ctx, foot, 540 + 2.6, 1440, { ...F('cinzel', 20, ENG, { weight: 700, spacing: 5.2 }), size: fitSize(ctx, foot, F('cinzel', 20, ENG, { weight: 700, spacing: 5.2 }), 760, 12) }, 'center');
        ctx.save(); ctx.globalCompositeOperation = 'soft-light'; fill(ctx, linear(ctx, 0, 0, W, H * 0.6, [[0.58, 'rgba(255,255,255,0)'], [0.63, 'rgba(255,255,255,.35)'], [0.68, 'rgba(255,255,255,0)']])); ctx.restore();
    };
    STYLES.razba = {
        name: 'Zlatá ražba', fonts: ['cinzel', 'cinzelDeco', 'cormorant', 'cormorantItalic'], draw: drawGold,
        assets: { logo: 'icons/logo.webp', goldTex: 'icons/textury/textura-zlato.webp' },
        prep: (A) => { A.logoGold = sepiaMix(A.logo, 1); }
    };

    // Odraz tvora na hladině: převrácený, rozmazaný a mizející dolů (scaleY(-1), blur a maska z návrhu)
    const reflection = (ctx, img, x, y, w, h, alpha, fadeTo = 0.45) => {
        if (!img) return;
        const el = canvas(w / 3, h / 3);
        const c = el.getContext('2d');
        c.translate(0, h / 3); c.scale(1, -1); c.drawImage(img, 0, 0, w / 3, h / 3);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'destination-in';
        c.fillStyle = linear(c, 0, 0, 0, h / 3, [[0, 'rgba(0,0,0,1)'], [fadeTo, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, w / 3, h / 3);
        ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(el, x, y, w, h); ctx.restore();
    };
    // Rámeček s duhovým přechodem (border s maskou z návrhů)
    const rimFrame = (ctx, width, stops, x0 = 0, y0 = 0, x1 = W * 0.34, y1 = H, r = 0) => {
        ctx.save();
        const p = new root.Path2D();
        if (r && p.roundRect) { p.roundRect(0, 0, W, H, r); p.roundRect(width, width, W - width * 2, H - width * 2, Math.max(0, r - width)); } else { p.rect(0, 0, W, H); p.rect(width, width, W - width * 2, H - width * 2); }
        ctx.clip(p, 'evenodd');
        fill(ctx, linear(ctx, x0, y0, x1, y1, stops));
        ctx.restore();
    };
    const tierTag = (ctx, label, y, f, stops, glow) => {
        const w = textWidth(ctx, label, f) + 52;
        ctx.save(); shadow(ctx, glow, 24); rrect(ctx, 540 - w / 2, y, w, 40, 20, linear(ctx, 540 - w / 2, 0, 540 + w / 2, 0, stops)); ctx.restore();
        text(ctx, label, 540 + (f.spacing || 0) / 2, y + 28, f, 'center');
    };

    // ---------- Styl 26: Polární záře ----------
    const drawAurora = (ctx, d, A, live = false) => {
        const i = info(d);
        fill(ctx, linear(ctx, 0, 0, 0, H, [[0, '#020611'], [0.4, '#06142b'], [0.62, '#0b2442'], [1, '#071225']]));
        const R = lcg(29);
        for (let k = 0; k < 260; k++) { const x = R() * 1080; const y = R() * 900; const r = 0.6 + R() * 1.8; ctx.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        // Záře: dvě rozmazané plochy a svislé paprsky závěsu (v okně se vlní, viz live)
        if (!live) {
            softLayer(ctx, 14, (c) => { c.fillStyle = linear(c, 0, 760, 0, 260, [[0, 'rgba(125,255,201,.95)'], [0.45, 'rgba(63,224,168,.5)'], [1, 'rgba(179,125,255,0)']]); c.fill(P('M-60 760 C 160 620, 300 820, 520 640 S 860 560, 1140 700 L1140 300 C 900 180, 700 360, 520 260 S 120 200, -60 360Z')); }, 1, 'screen');
            softLayer(ctx, 14, (c) => { c.fillStyle = linear(c, 0, 560, 0, 120, [[0, 'rgba(79,209,255,.9)'], [0.5, 'rgba(179,125,255,.5)'], [1, 'rgba(255,125,200,0)']]); c.fill(P('M-60 560 C 200 480, 380 640, 600 520 S 900 420, 1140 520 L1140 140 C 900 60, 700 220, 540 120 S 160 60, -60 200Z')); }, 0.85, 'screen');
            for (const [col, yb, alpha] of [['154,255,214', 620, 0.8], ['201,162,255', 500, 0.7]]) softLayer(ctx, 9, (c) => { for (let x = -20; x < 1100; x += 9 + R() * 14) { const y0 = yb + Math.sin(x / 120) * 80 + R() * 30; const h = 140 + R() * 260; c.fillStyle = `rgba(${col},${0.15 + R() * 0.4})`; c.fillRect(x, y0 - h, 3 + R() * 5, h); } }, alpha, 'screen');
        }
        ctx.fillStyle = '#061022';
        ctx.fill(P('M0 900 L60 830 L90 860 L150 760 L200 850 L260 800 L330 880 L400 860 L470 900 L560 880 L640 900 L720 860 L790 880 L850 790 L910 850 L980 770 L1040 840 L1080 820 V940 H0Z'));
        ctx.fillStyle = '#030a17';
        for (let x = -10; x < 1100; x += 22 + R() * 20) { const h = 50 + R() * 90; ctx.beginPath(); ctx.moveTo(x, 935 - h); ctx.lineTo(x + h * 0.22, 935); ctx.lineTo(x - h * 0.22, 935); ctx.closePath(); ctx.fill(); }
        fill(ctx, 'rgba(10,31,58,.85)', 0, 930, 1080, 600);
        ctx.save(); ctx.globalAlpha = 0.35 * 0.6; for (let k = 0; k < 26; k++) fill(ctx, k % 2 ? '#7dffc9' : '#b37dff', R() * 1000, 950 + R() * 100, 40 + R() * 160, 2); ctx.restore();
        ctx.fillStyle = '#14243e'; ctx.fill(P('M300 940 C 320 880, 420 856, 540 856 S 760 880, 780 940Z'));
        ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = '#e8f4ff'; ctx.fill(P('M330 900 C 380 864, 460 852, 540 852 S 700 864, 750 900 C 650 880, 430 880, 330 900Z')); ctx.restore();
        reflection(ctx, A.body, 250, 950, 580, 580, 0.22);
        ctx.save(); shadow(ctx, 'rgba(120,255,200,.35)', 26); if (A.body) ctx.drawImage(A.body, 250, 372, 580, 580); ctx.restore();
        creature(ctx, A, 250, 372, 580, 580, ['rgba(0,0,0,.5)', 14, 0, 14]);
        // Štítek vzácnosti, logo, jméno
        tierTag(ctx, tierLabel('polarni').toUpperCase(), 40, F('comfortaa', 20, '#02111f', { weight: 700, spacing: 6 }), [[0, '#7dffc9'], [0.33, '#4fd1ff'], [0.66, '#b37dff'], [1, '#ff7dc8']], 'rgba(125,255,201,.6)');
        ctx.save(); shadow(ctx, 'rgba(125,255,201,.4)', 24); ctx.fillStyle = 'rgba(10,40,60,.6)'; ctx.beginPath(); ctx.arc(100, 100, 48, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(125,255,201,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(100, 100, 49, 0, Math.PI * 2); ctx.stroke();
        if (A.logo) contain(ctx, A.logo, 69, 62, 62, 76);
        const name = i.name.toUpperCase();
        const nf = F('cinzelDeco', 104, '#fff', { spacing: 6.2 });
        const ns = fitSize(ctx, name, nf, 900, 44);
        const g = linear(ctx, 0, 120, 0, 216, [[0.1, '#ffffff'], [0.45, '#b6ffe1'], [0.7, '#7dd8ff'], [1, '#c9a2ff']]);
        ctx.save(); shadow(ctx, 'rgba(125,255,201,.55)', 18); text(ctx, name, 540 + 3.1, 200, { ...nf, size: ns, color: g }, 'center'); ctx.restore();
        const sub = `${i.species} · ${i.tierWord} · ${i.persona}`.toUpperCase();
        text(ctx, sub, 540 + 1.5, 254, { ...F('comfortaa', 25, '#bfffe6', { weight: 700, spacing: 3 }), size: fitSize(ctx, sub, F('comfortaa', 25, '#bfffe6', { weight: 700, spacing: 3 }), 940, 14) }, 'center');
        // Panel
        const panel = new root.Path2D(); panel.roundRect ? panel.roundRect(60, 1060, 960, 380, 26) : panel.rect(60, 1060, 960, 380);
        blurRegion(ctx, 60, 1060, 960, 380, 4, panel);
        ctx.save(); shadow(ctx, 'rgba(80,255,190,.15)', 40); ctx.fillStyle = linear(ctx, 60, 1060, 1020, 1440, [[0, 'rgba(20,60,80,.62)'], [1, 'rgba(30,20,70,.62)']]); ctx.fill(panel); ctx.restore();
        ctx.strokeStyle = 'rgba(160,255,220,.5)'; ctx.lineWidth = 1.5; ctx.stroke(panel);
        line(ctx, 86, 1061, 994, 1061, 'rgba(255,255,255,.3)', 1);
        const h4 = F('comfortaa', 19, '#8affd0', { weight: 700, spacing: 5 });
        text(ctx, 'VLASTNOSTI', 91, 1100, h4);
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1108 + k * 72;
            text(ctx, TRAIT_NAMES[tr], 91, y + 46, F('comfortaa', 28, '#eafff6', { weight: 700 }));
            for (let q = 0; q < 5; q++) {
                const x = 511 - 20 - (4 - q) * 26;
                ctx.save();
                if (q < d.traits[tr]) { shadow(ctx, 'rgba(125,255,201,.7)', 12); rrect(ctx, x, y + 14, 20, 44, 10, linear(ctx, 0, y + 14, 0, y + 58, [[0, '#c9a2ff'], [0.45, '#4fd1ff'], [1, '#7dffc9']])); } else rrect(ctx, x, y + 14, 20, 44, 10, 'rgba(160,255,220,.12)');
                ctx.restore();
            }
            line(ctx, 91, y + 72, 511, y + 72, 'rgba(160,255,220,.18)', 1);
        });
        const rx = 545; const rw = 445;
        text(ctx, 'TALENT A OBOR', rx, 1100, h4);
        let y = 1108;
        const tf = F('comfortaa', 28, '#fff', { weight: 700 });
        const st = F('comfortaa', 22, '#ffe28a', { weight: 700 });
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tf }, { t: i.talent.stars, f: st }], rx, y + 28, 'left', rw); const b = paragraph(ctx, i.talent.text, rx, y + 34, F('comfortaa', 22, '#cfeee4'), rw, 56, 1.22, 15); y += 34 + b.height + 12; }
        inline(ctx, [{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tf }, i.obor ? { t: i.obor.stars, f: st } : null], rx, y + 28, 'left', rw);
        y += 46;
        if (i.sentence) { const b = paragraph(ctx, `„${i.sentence}“`, rx, y, F('caveat', 33, '#e9fff6', { weight: 500 }), rw, 1370 - y, 1.05, 18); y += b.height + 8; }
        const m = F('comfortaa', 20, '#9fd9c6');
        text(ctx, `${i.hatchedWord} ${i.date} · č. ${i.serial}`, rx, Math.max(y + 18, 1394), { ...m, size: fitSize(ctx, `${i.hatchedWord} ${i.date} · č. ${i.serial}`, m, rw, 13) });
        text(ctx, `Znamení ${i.signName}`, rx, Math.max(y + 44, 1420), m);
        rimFrame(ctx, 12, [[0, '#7dffc9'], [0.3, '#4fd1ff'], [0.6, '#b37dff'], [0.8, '#ff7dc8'], [1, '#7dffc9']]);
        ctx.save(); ctx.beginPath(); ctx.rect(12, 12, W - 24, H - 24); ctx.clip(); ctx.strokeStyle = 'rgba(220,255,240,.5)'; ctx.lineWidth = 2; ctx.strokeRect(13, 13, W - 26, H - 26); shadow(ctx, 'rgba(90,255,190,.18)', 60); ctx.strokeStyle = 'rgba(90,255,190,.1)'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, W - 24, H - 24); ctx.restore();
    };
    STYLES.polarni = { name: 'Polární záře', fonts: ['comfortaa', 'cinzelDeco', 'caveat'], draw: drawAurora, live: 'aurora', assets: { logo: 'icons/logo.webp' } };

    // Vnitřní stín tvaru (box-shadow inset): vyplní se okolí tvaru a jeho stín dopadne dovnitř; volá se uvnitř ořezu tvarem
    const insetShadow = (ctx, path, color, blur, dx = 0, dy = 0) => {
        const out = new root.Path2D(); out.rect(-W, -H, W * 3, H * 3); out.addPath(path);
        ctx.save(); ctx.clip(path); shadow(ctx, color, blur, dx, dy); ctx.fillStyle = color; ctx.fill(out, 'evenodd'); ctx.restore();
    };
    // Oblý tvar s eliptickými rohy (border-radius „a b c d / e f g h“ v procentech)
    const blobRect = (x, y, w, h, [tl, tr, br, bl], [tlv, trv, brv, blv]) => {
        const p = new root.Path2D();
        const rx = [tl, tr, br, bl].map(v => v / 100 * w);
        const ry = [tlv, trv, brv, blv].map(v => v / 100 * h);
        p.moveTo(x + rx[0], y);
        p.lineTo(x + w - rx[1], y);
        p.ellipse(x + w - rx[1], y + ry[1], rx[1], ry[1], 0, -Math.PI / 2, 0);
        p.lineTo(x + w, y + h - ry[2]);
        p.ellipse(x + w - rx[2], y + h - ry[2], rx[2], ry[2], 0, 0, Math.PI / 2);
        p.lineTo(x + rx[3], y + h);
        p.ellipse(x + rx[3], y + h - ry[3], rx[3], ry[3], 0, Math.PI / 2, Math.PI);
        p.lineTo(x, y + ry[0]);
        p.ellipse(x + rx[0], y + ry[0], rx[0], ry[0], 0, Math.PI, Math.PI * 1.5);
        p.closePath();
        return p;
    };

    // ---------- Styl 27: Jantar ----------
    const drawAmber = (ctx, d, A, live = false) => {
        const i = info(d);
        ctx.save(); ctx.translate(540, 575); ctx.scale(1, 0.45 * 1512 / (0.6 * 1080));
        ctx.fillStyle = radial(ctx, 0, 0, 0, 648 * 1.2, [[0, '#ffd36a'], [0.35, '#f29a1c'], [0.65, '#c25e0a'], [1, '#6e2c04']]); ctx.fillRect(-540, -800, 1080, 1700);
        ctx.restore();
        const R = lcg(61);
        ctx.save(); ctx.strokeStyle = 'rgba(255,220,140,.25)'; ctx.lineWidth = 3;
        for (let k = 0; k < 30; k++) { ctx.beginPath(); for (let x = -20; x <= 1100; x += 20) { const y = 40 + k * 50 + Math.sin(x / 140 + k) * 26; if (x < 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
        ctx.restore();
        // Kus jantaru
        const slab = blobRect(70, 70, 940, 960, [48, 52, 44, 56], [40, 46, 54, 60]);
        ctx.save(); shadow(ctx, 'rgba(60,20,0,.6)', 60, 0, 30); ctx.fillStyle = '#c87a1c'; ctx.fill(slab); ctx.restore();
        ctx.save(); ctx.clip(slab);
        ctx.save(); ctx.translate(493, 454); ctx.scale(1, 480 / 517); ctx.fillStyle = radial(ctx, 0, 0, 0, 760, [[0, 'rgba(255,230,140,.95)'], [0.5, 'rgba(244,150,30,.8)'], [1, 'rgba(150,60,5,.9)']]); ctx.fillRect(-600, -700, 1300, 1400); ctx.restore();
        insetShadow(ctx, slab, 'rgba(90,30,0,.7)', 80);
        insetShadow(ctx, slab, 'rgba(255,240,190,.5)', 60, 20, 30);
        softLayer(ctx, 4, (c) => { c.strokeStyle = 'rgba(255,240,180,.18)'; c.lineWidth = 6; for (let k = 0; k < 12; k++) { c.beginPath(); for (let x = 120; x <= 960; x += 16) { const y = 140 + k * 70 + Math.sin(x / 90 + k * 1.3) * 18; if (x === 120) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); } });
        const fern = (x, y, a, s) => rotated(ctx, x, y, a, () => { ctx.scale(s, s); ctx.globalAlpha = 0.55; ctx.lineWidth = 3; ctx.strokeStyle = '#6e3004'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.stroke(); ctx.strokeStyle = '#7a3a06'; for (let k = 1; k < 10; k++) { ctx.beginPath(); ctx.moveTo(0, -k * 12); ctx.quadraticCurveTo(18, -k * 12 - 6, 30 - k * 2, -k * 12 - 2); ctx.moveTo(0, -k * 12); ctx.quadraticCurveTo(-18, -k * 12 - 6, -30 + k * 2, -k * 12 - 2); ctx.stroke(); } });
        fern(230, 860, -25, 1.2); fern(860, 360, 30, 1); fern(820, 900, 15, 0.8);
        rotated(ctx, 250, 330, -20, () => {
            ctx.globalAlpha = 0.6; ctx.fillStyle = '#5a2402'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,240,200,.5)'; ctx.beginPath(); ctx.ellipse(4, -10, 16, 5, rad(-30), 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#5a2402'; ctx.lineWidth = 1.5; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-4 + k * 3, 2); ctx.lineTo(-14 + k * 6, 18); ctx.stroke(); }
        });
        ctx.save(); shadow(ctx, 'rgba(255,200,80,.6)', 30); if (A.bodyAmber) { ctx.globalAlpha = 0.95; ctx.drawImage(A.bodyAmber, 190, 190, 680, 680); } ctx.restore();
        if (A.eyesAmber) { ctx.globalAlpha = 0.95; ctx.drawImage(A.eyesAmber, 190, 190, 680, 680); ctx.globalAlpha = 1; }
        ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = radial(ctx, 540, 502, 0, 600, [[0, 'rgba(255,170,40,.18)'], [1, 'rgba(180,80,0,.35)']]); ctx.fill(slab); ctx.restore();
        ctx.restore();
        // Bublinky, praskliny a lesk (v okně se lesk a bublinky pohybují, viz live)
        for (let k = 0; k < 40; k++) { const x = 150 + R() * 780; const y = 130 + R() * 860; const r = 2 + R() * 9; ctx.fillStyle = 'rgba(255,250,220,.25)'; ctx.strokeStyle = 'rgba(255,250,220,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,230,.55)'; ctx.stroke(P('M820 160 l-40 60 l20 20 l-50 70 M780 220 l40 30')); ctx.strokeStyle = 'rgba(255,255,230,.45)'; ctx.stroke(P('M180 700 l50 -30 l10 30 l60 -20')); ctx.restore();
        if (!live) rotated(ctx, 410, 220, -14, () => { ctx.globalAlpha = 0.75; ctx.fillStyle = linear(ctx, 0, -110, 0, 110, [[0, 'rgba(255,255,240,.55)'], [1, 'rgba(255,255,240,0)']]); ctx.beginPath(); ctx.ellipse(0, 0, 260, 110, 0, 0, Math.PI * 2); ctx.fill(); });
        // Štítek, logo, jméno
        const tag = `${tierLabel('jantar')} · Jantar`.toUpperCase();
        const tf = F('cinzel', 20, '#4a1a00', { weight: 700, spacing: 5.6 });
        const tw = textWidth(ctx, tag, tf) + 52;
        ctx.save(); shadow(ctx, 'rgba(60,20,0,.5)', 14, 0, 6); rrect(ctx, 540 - tw / 2, 36, tw, 42, 21, '#7a3a06'); ctx.restore();
        rrect(ctx, 540 - tw / 2 + 2, 38, tw - 4, 38, 19, linear(ctx, 0, 38, 0, 76, [[0, '#fff0b8'], [1, '#e9a93a']]));
        text(ctx, tag, 540 + 2.8, 65, tf, 'center');
        ctx.save(); shadow(ctx, 'rgba(60,20,0,.5)', 12, 0, 6); ctx.fillStyle = '#6e3004'; ctx.beginPath(); ctx.arc(978, 86, 49, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.fillStyle = radial(ctx, 970, 76, 0, 50, [[0, '#fff0b8'], [0.6, '#e09a2a'], [1, '#8a4a08']]); ctx.beginPath(); ctx.arc(978, 86, 46, 0, Math.PI * 2); ctx.fill();
        if (A.logo) contain(ctx, A.logo, 948, 50, 60, 72);
        const name = i.name.toUpperCase();
        const nf = F('cinzelDeco', 96, '#fff4d0', { spacing: 3.8 });
        const ns = fitSize(ctx, name, nf, 960, 40);
        ctx.save(); shadow(ctx, 'rgba(255,200,90,.6)', 30); text(ctx, name, 541.9, 1102, { ...nf, size: ns, color: '#6e3004' }, 'center'); ctx.restore();
        ctx.save(); shadow(ctx, 'rgba(60,20,0,.6)', 24, 0, 10); text(ctx, name, 541.9, 1100, { ...nf, size: ns, color: '#9a4a08' }, 'center'); ctx.restore();
        text(ctx, name, 541.9, 1098, { ...nf, size: ns }, 'center');
        const sub = `${i.species} · ${tierAdj(d)}${d.color ? ` · barva ${i.colorName}` : ''} · ${i.persona}`.toUpperCase();
        ctx.save(); shadow(ctx, 'rgba(60,20,0,.6)', 4, 0, 2); text(ctx, sub, 541.6, 1142, { ...F('cinzel', 23, '#ffe6a8', { weight: 700, spacing: 3.2 }), size: fitSize(ctx, sub, F('cinzel', 23, '#ffe6a8', { weight: 700, spacing: 3.2 }), 940, 13) }, 'center'); ctx.restore();
        // Panel
        ctx.save(); shadow(ctx, 'rgba(40,10,0,.5)', 20, 0, 10); rrect(ctx, 60, 1170, 960, 300, 24, linear(ctx, 60, 1170, 1020, 1470, [[0, 'rgba(70,26,2,.82)'], [1, 'rgba(40,14,0,.86)']])); ctx.restore();
        rrect(ctx, 61, 1171, 958, 298, 24, null, 'rgba(255,200,100,.45)', 2);
        const h4 = F('cinzel', 18, '#ffc861', { weight: 700, spacing: 4.7 });
        text(ctx, 'VLASTNOSTI', 88, 1206, h4);
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1214 + k * 58;
            text(ctx, TRAIT_NAMES[tr], 88, y + 39, F('cormorant', 29, '#fff3d6', { weight: 700 }));
            for (let q = 0; q < 5; q++) {
                const x = 488 - 15 - (4 - q) * 36; const yy = y + 30;
                ctx.save(); ctx.beginPath(); ctx.ellipse(x, yy, 15, 18, 0, 0, Math.PI * 2);
                if (q < d.traits[tr]) { shadow(ctx, 'rgba(255,180,60,.6)', 10); ctx.fillStyle = radial(ctx, x - 5, yy - 7, 0, 22, [[0, '#fff6c8'], [0.45, '#ffb52e'], [1, '#b2560a']]); ctx.fill(); } else { ctx.fillStyle = 'rgba(255,200,100,.14)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,200,100,.4)'; ctx.lineWidth = 1.5; ctx.stroke(); }
                ctx.restore();
            }
            line(ctx, 88, y + 58, 488, y + 58, 'rgba(255,200,100,.2)', 1);
        });
        const rx = 518; const rw = 474;
        text(ctx, 'TALENT A OBOR', rx, 1206, h4);
        let y = 1212;
        const tfn = F('cinzel', 25, '#fff', { weight: 700 });
        const st = F('cormorant', 25, '#ffc861', { weight: 700 });
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tfn }, { t: i.talent.stars, f: st }], rx, y + 26, 'left', rw); const b = paragraph(ctx, i.talent.text, rx, y + 32, F('cormorant', 23, '#f6dcb0', { weight: 600 }), rw, 54, 1.2, 15); y += 32 + b.height + 8; }
        inline(ctx, [{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tfn }, i.obor ? { t: i.obor.stars, f: st } : null], rx, y + 26, 'left', rw);
        y += 40;
        if (i.sentence) { const b = paragraph(ctx, `„${i.sentence}“`, rx, y, F('cormorantItalic', 25, '#fff3d6', { weight: 600 }), rw, 1404 - y, 1.2, 15); y += b.height + 6; }
        const m = F('cormorant', 20, '#e0b880', { weight: 600 });
        text(ctx, `${i.hatchedWord} ${i.date}`, rx, Math.max(y + 18, 1420), m);
        text(ctx, `znamení ${i.signName} · č. ${i.serial}`, rx, Math.max(y + 42, 1444), { ...m, size: fitSize(ctx, `znamení ${i.signName} · č. ${i.serial}`, m, rw, 13) });
    };
    STYLES.jantar = {
        name: 'Jantar', fonts: ['cinzel', 'cinzelDeco', 'cormorant', 'cormorantItalic'], draw: drawAmber, live: 'amber', assets: { logo: 'icons/logo.webp' },
        prep: (A) => { A.bodyAmber = sepiaMix(A.body, 0.45); A.eyesAmber = sepiaMix(A.eyes, 0.45); }
    };

    // Čtyřcípá jiskra (třpyt nad kartou; v okně u nejvzácnějších stylů bliká, viz live)
    const glint = (ctx, x, y, s, glow = '#e9c8ff') => { ctx.save(); shadow(ctx, glow, 8); ctx.fillStyle = '#fff'; starPath(ctx, x, y, s, s * 0.2, 4); ctx.fill(); ctx.restore(); };

    // ---------- Styl 28: Geoda ----------
    const drawGeode = (ctx, d, A, live = false) => {
        const i = info(d);
        ctx.save(); ctx.translate(540, 529); ctx.scale(1, 0.6 * 1512 / (0.8 * 1080));
        ctx.fillStyle = radial(ctx, 0, 0, 0, 864, [[0, '#3a2f3a'], [0.7, '#1d171f'], [1, '#120e14']]); ctx.fillRect(-540, -900, 1080, 2200);
        ctx.restore();
        const R = lcg(37);
        const cx = 540; const cy = 470; const N = 72;
        const rr = Array.from({ length: N }, (_, k) => { const a = k / N * Math.PI * 2; return 1 + 0.05 * Math.sin(2 * a + 1) + 0.035 * Math.sin(3 * a + 2) + 0.02 * Math.sin(5 * a + 0.5); });
        const shape = (s, off = false) => polyPath(rr.map((r, k) => { const a = k / N * Math.PI * 2; const q = s * r + (off ? (R() - 0.5) * 26 : Math.sin(a * 7 + s / 30) * 3); return [cx + q * 1.05 * Math.cos(a), cy + q * Math.sin(a)]; }));
        softLayer(ctx, 10, (c) => { c.globalAlpha = 0.35; c.fillStyle = '#b07cf0'; c.beginPath(); c.arc(540, 470, 420, 0, Math.PI * 2); c.fill(); });
        const outer = shape(440, true);
        ctx.fillStyle = '#a3958c'; ctx.fill(outer);
        ctx.save(); ctx.clip(outer); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = ctx.createPattern(speckTile([60, 50, 45], 0.9, 41), 'repeat'); ctx.fillRect(0, 0, W, 960); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = ctx.createPattern(speckTile([210, 200, 190], 0.5, 43), 'repeat'); ctx.fillRect(0, 0, W, 960); ctx.restore();
        ['#d8cfc8', '#8f7fa0', '#efe6f2', '#6c5a86', '#cbb8e6', '#4e3a6e', '#e8ddf5', '#7a55b0'].forEach((c, k) => { ctx.fillStyle = c; ctx.fill(shape(405 - k * 14)); });
        const cav = shape(292);
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1.05, 1); ctx.fillStyle = radial(ctx, 0, 0, 0, 300, [[0, '#f6e8ff'], [0.45, '#c79cf2'], [1, '#4a1f7a']]); ctx.restore();
        ctx.fill(cav);
        for (let k = 0; k < 150; k++) {
            const a = R() * Math.PI * 2; const r0 = 290 - R() * 20; const L = 50 + R() * 90; const w = 14 + R() * 16;
            const bx = cx + r0 * 1.05 * Math.cos(a); const by = cy + r0 * Math.sin(a);
            const tx = cx + (r0 - L) * 1.05 * Math.cos(a); const ty = cy + (r0 - L) * Math.sin(a);
            const px = -Math.sin(a) * w / 2; const py = Math.cos(a) * w / 2;
            const mx = bx + (tx - bx) * 0.7; const my = by + (ty - by) * 0.7;
            const light = 70 + R() * 25;
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = `hsl(275,70%,${light}%)`; ctx.fill(polyPath([[bx + px, by + py], [mx + px, my + py], [tx, ty], [mx, my]]));
            ctx.fillStyle = `hsl(272,55%,${light - 22}%)`; ctx.fill(polyPath([[bx - px, by - py], [mx - px, my - py], [tx, ty], [mx, my]]));
            ctx.globalAlpha = 1;
        }
        if (!live) for (const [x, y, s] of [[300, 300, 22], [780, 260, 26], [820, 620, 18], [270, 640, 20], [560, 190, 14], [690, 760, 16], [380, 760, 12]]) glint(ctx, x, y, s);
        ctx.save(); shadow(ctx, 'rgba(220,160,255,.6)', 30); if (A.body) ctx.drawImage(A.body, 260, 160, 560, 560); ctx.restore();
        creature(ctx, A, 260, 160, 560, 560, ['rgba(0,0,0,.6)', 16, 0, 16]);
        tierTag(ctx, `${tierLabel('geoda')} · Geoda`.toUpperCase(), 36, F('rubik', 19, '#2a0f3a', { weight: 700, spacing: 5.3 }), [[0, '#e9c8ff'], [0.5, '#b07cf0'], [1, '#e9c8ff']], 'rgba(200,140,255,.6)');
        ctx.save(); shadow(ctx, 'rgba(176,124,240,.5)', 20); ctx.fillStyle = '#b07cf0'; ctx.beginPath(); ctx.arc(98, 86, 49, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.fillStyle = radial(ctx, 98, 86, 0, 46, [[0, '#4a3a52'], [1, '#241a2a']]); ctx.beginPath(); ctx.arc(98, 86, 46, 0, Math.PI * 2); ctx.fill();
        if (A.logo) contain(ctx, A.logo, 68, 50, 60, 72);
        // Břidlicová deska
        const slate = new root.Path2D(); slate.roundRect ? slate.roundRect(50, 960, 980, 500, 26) : slate.rect(50, 960, 980, 500);
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.5)', 24, 0, 12); ctx.fillStyle = linear(ctx, 50, 960, 1030, 1460, [[0, '#2e2a33'], [1, '#1b181f']]); ctx.fill(slate); ctx.restore();
        ctx.save(); ctx.clip(slate); ctx.translate(540, 1210); ctx.rotate(rad(-10)); ctx.fillStyle = 'rgba(255,255,255,.025)'; for (let y = -700; y < 700; y += 9) ctx.fillRect(-800, y, 1600, 3); ctx.restore();
        ctx.strokeStyle = 'rgba(176,124,240,.4)'; ctx.lineWidth = 2; ctx.stroke(slate);
        line(ctx, 76, 961, 1004, 961, 'rgba(255,255,255,.12)', 2);
        const name = i.name.toUpperCase();
        const nf = F('cinzelDeco', 92, '#fff', { spacing: 4.6 });
        const ns = fitSize(ctx, name, nf, 920, 40);
        ctx.save(); shadow(ctx, 'rgba(190,130,255,.6)', 16); text(ctx, name, 540 + 2.3, 1062, { ...nf, size: ns, color: linear(ctx, 0, 990, 0, 1066, [[0, '#ffffff'], [0.4, '#e2c4ff'], [0.75, '#a56ae8'], [1, '#6c3bb0']]) }, 'center'); ctx.restore();
        const sub = `${i.species} · ${tierAdj(d)}${d.color ? ` · barva ${i.colorName}` : ''} · ${i.persona}`.toUpperCase();
        text(ctx, sub, 541.6, 1102, { ...F('rubik', 23, '#d9b8ff', { weight: 600, spacing: 3.2 }), size: fitSize(ctx, sub, F('rubik', 23, '#d9b8ff', { weight: 600, spacing: 3.2 }), 920, 13) }, 'center');
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1122 + k * 66;
            text(ctx, TRAIT_NAMES[tr], 80, y + 43, F('rubik', 28, '#f3e9ff', { weight: 600 }));
            for (let q = 0; q < 5; q++) {
                const x = 500 - 26 - (4 - q) * 32; const top = y + 12;
                const cr = polyPath([[x + 13, top], [x + 26, top + 11.8], [x + 26, top + 42], [x, top + 42], [x, top + 11.8]]);
                ctx.save();
                if (q < d.traits[tr]) { shadow(ctx, 'rgba(200,150,255,.8)', 6); ctx.fillStyle = linear(ctx, x, top, x + 26, top + 4, [[0, '#f4e4ff'], [0.3, '#f4e4ff'], [0.31, '#b07cf0'], [0.65, '#b07cf0'], [0.66, '#6c3bb0'], [1, '#6c3bb0']]); } else ctx.fillStyle = 'rgba(176,124,240,.15)';
                ctx.fill(cr); ctx.restore();
            }
            line(ctx, 80, y + 66, 500, y + 66, 'rgba(176,124,240,.22)', 1);
        });
        const rx = 530; const rw = 470;
        let y = 1122;
        const tf = F('rubik', 27, '#fff', { weight: 700 });
        const st = F('rubik', 24, '#ffd76a', { weight: 600 });
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tf }, { t: i.talent.stars, f: st }], rx, y + 28, 'left', rw); const b = paragraph(ctx, i.talent.text, rx, y + 34, F('rubik', 24, '#dccbee'), rw, 64, 1.25, 15); y += 34 + b.height + 10; }
        inline(ctx, [{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tf }, i.obor ? { t: i.obor.stars, f: st } : null], rx, y + 28, 'left', rw);
        y += 46;
        if (i.sentence) { const b = paragraph(ctx, `„${i.sentence}“`, rx, y, F('rubik', 24, '#f3e9ff', { style: 'italic' }), rw, 1376 - y, 1.25, 15); y += b.height + 10; }
        const m = F('rubik', 19, '#b9a3d4');
        text(ctx, `${i.hatchedWord} ${i.date} · ${i.signName === 'žádné' ? 'bez znamení' : i.signName}`, rx, Math.max(y + 16, 1400), { ...m, size: fitSize(ctx, `${i.hatchedWord} ${i.date} · ${i.signName}`, m, rw, 12) });
        text(ctx, `č. ${i.serial}`, rx, Math.max(y + 40, 1424), m);
    };
    STYLES.geoda = { name: 'Geoda', fonts: ['rubik', 'cinzelDeco'], draw: drawGeode, live: 'geode', assets: { logo: 'icons/logo.webp' } };

    // Fraktální šum (feTurbulence fractalNoise) na malé mřížce: součet oktáv hodnotového šumu 0–1
    const fractal = (w, h, freqX, freqY, octaves, seed) => {
        const R = rng(seed);
        const grids = Array.from({ length: octaves }, (_, o) => { const gx = Math.ceil(w * freqX * (1 << o)) + 2; const gy = Math.ceil(h * freqY * (1 << o)) + 2; return { gx, gy, v: Array.from({ length: gx * gy }, () => R()) }; });
        const out = new Float32Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            let sum = 0; let amp = 0.5; let norm = 0;
            grids.forEach(({ gx, v }, o) => {
                const fx = x * freqX * (1 << o); const fy = y * freqY * (1 << o);
                const x0 = Math.floor(fx); const y0 = Math.floor(fy); const tx = fx - x0; const ty = fy - y0;
                const sx = tx * tx * (3 - 2 * tx); const sy = ty * ty * (3 - 2 * ty);
                const a = v[y0 * gx + x0]; const b = v[y0 * gx + x0 + 1]; const c = v[(y0 + 1) * gx + x0]; const e = v[(y0 + 1) * gx + x0 + 1];
                sum += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + e) * sx * sy); norm += amp; amp /= 2;
            });
            out[y * w + x] = sum / norm;
        }
        return out;
    };
    const goldGrad = (ctx, x0, y0, x1, y1) => linear(ctx, x0, y0, x1, y1, [[0, '#fff4c2'], [0.3, '#e8b84a'], [0.55, '#8a5a12'], [0.75, '#ffe08a'], [1, '#b07a1a']]);

    // ---------- Styl 29: Kosmický klenot ----------
    const drawCosmic = (ctx, d, A, live = false) => {
        const i = info(d);
        fill(ctx, '#03020c');
        // Mlhovina ze tří šumových kanálů (barevná matice z návrhu), v okně se pomalu otáčí
        const sw = 160; const sh = 224;
        const nr = fractal(sw, sh, 0.035, 0.045, 5, 11); const ng = fractal(sw, sh, 0.035, 0.045, 5, 12); const nb = fractal(sw, sh, 0.035, 0.045, 5, 13);
        const neb = canvas(sw, sh);
        const nc = neb.getContext('2d');
        const img = nc.createImageData(sw, sh);
        const cl = (v) => Math.max(0, Math.min(255, v * 255));
        for (let p = 0; p < sw * sh; p++) {
            const r = (nr[p] - 0.5) * 2 + 0.5; const g = (ng[p] - 0.5) * 2 + 0.5; const b = (nb[p] - 0.5) * 2 + 0.5;
            img.data[p * 4] = cl(1.6 * r - 0.35); img.data[p * 4 + 1] = cl(0.6 * g + 0.6 * b - 0.25); img.data[p * 4 + 2] = cl(0.4 * r + 1.8 * b - 0.2); img.data[p * 4 + 3] = 255;
        }
        nc.putImageData(img, 0, 0);
        ctx.save(); ctx.globalAlpha = 0.85; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(neb, -200, -200, 1480, 1950); ctx.restore();
        fill(ctx, 'rgba(10,6,38,.38)');
        softLayer(ctx, 16, (c) => { for (const [x, y, rx, ry, col, a] of [[300, 400, 260, 180, '#ff4fb4', 0.35], [800, 700, 300, 200, '#2fd1ff', 0.3], [700, 250, 220, 160, '#8a5bff', 0.45], [260, 820, 240, 170, '#4f6bff', 0.35]]) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); } });
        const R = lcg(101);
        for (let k = 0; k < 420; k++) { const x = R() * 1080; const y = R() * 1512; const r = R() < 0.92 ? 0.5 + R() * 1.2 : 1.6 + R() * 1.6; ctx.fillStyle = ['#fff', '#cfe0ff', '#ffe8c8'][k % 3]; ctx.globalAlpha = 0.3 + R() * 0.7; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
        fill(ctx, radial(ctx, 540, 560, 0, 330, [[0, 'rgba(255,255,255,.95)'], [0.2, 'rgba(205,184,255,.7)'], [0.55, 'rgba(106,63,208,.25)'], [1, 'rgba(0,0,0,0)']]));
        // Oběžné dráhy s planetami
        const G = goldGrad(ctx, 110, 180, 970, 940);
        const ellipse = (rx, ry, rot, lw, alpha, dash = null) => { ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = G; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.ellipse(540, 560, rx, ry, rad(rot), 0, Math.PI * 2); ctx.stroke(); ctx.restore(); };
        ellipse(430, 150, -18, 5, 0.9); ellipse(380, 380, 0, 2, 0.7, [2, 10]); ellipse(460, 120, 24, 3, 0.75);
        const onEll = (rx, ry, rot, t) => { const a = rad(rot); const x = rx * Math.cos(t); const y = ry * Math.sin(t); return [540 + x * Math.cos(a) - y * Math.sin(a), 560 + x * Math.sin(a) + y * Math.cos(a)]; };
        const planet = (x, y, r, c) => { ctx.save(); ctx.globalAlpha = 0.35; shadow(ctx, c, 3); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.fillStyle = c; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, Math.PI * 2); ctx.fill(); };
        if (!live) {
            for (const [t, r, c] of [[0.3, 18, '#ff4f8b'], [2.2, 14, '#4fd1ff'], [3.9, 22, '#9b6bff']]) planet(...onEll(430, 150, -18, t), r, c);
            for (const [t, r, c] of [[1.2, 12, '#7dffc9'], [4.6, 16, '#ffd36a']]) planet(...onEll(460, 120, 24, t), r, c);
        }
        fill(ctx, radial(ctx, 540, 635, 0, 1080 * 0.7, [[0.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]));
        ctx.save(); shadow(ctx, 'rgba(200,140,255,.45)', 70); if (A.body) ctx.drawImage(A.body, 290, 310, 500, 500); ctx.restore();
        ctx.save(); shadow(ctx, 'rgba(170,190,255,.8)', 30); if (A.body) ctx.drawImage(A.body, 290, 310, 500, 500); ctx.restore();
        creature(ctx, A, 290, 310, 500, 500);
        if (!live) for (const [x, y, s] of [[300, 300, 30], [800, 380, 24], [760, 820, 20], [250, 720, 26], [540, 220, 18], [900, 160, 14], [160, 520, 12]]) glint(ctx, x, y, s, '#cdb8ff');
        ctx.save(); ctx.globalAlpha = 0.25; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; shadow(ctx, '#fff', 3); ctx.beginPath(); ctx.moveTo(540, 230); ctx.lineTo(540, 890); ctx.stroke(); ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.moveTo(230, 560); ctx.lineTo(850, 560); ctx.stroke(); ctx.restore();
        // Zlatý filigránový rám s drahokamy
        const FG = goldGrad(ctx, 0, 0, W, H);
        ctx.strokeStyle = FG; ctx.lineWidth = 14; roundRect(ctx, 18, 18, 1044, 1476, 30); ctx.stroke();
        ctx.lineWidth = 3; roundRect(ctx, 34, 34, 1012, 1444, 22); ctx.stroke();
        ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 1; ctx.setLineDash([1, 7]); roundRect(ctx, 42, 42, 996, 1428, 18); ctx.stroke(); ctx.restore();
        const scroll = (x, y, sx, sy) => { ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.strokeStyle = G; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke(P('M0 0 C 60 0, 110 20, 130 70 C 140 100, 110 120, 92 100 C 78 84, 96 66, 108 78')); ctx.stroke(P('M0 0 C 0 60, 20 110, 70 130 C 100 140, 120 110, 100 92 C 84 78, 66 96, 78 108')); ctx.stroke(P('M20 20 C 50 30, 60 50, 60 60 M20 20 C 30 50, 50 60, 60 60')); ctx.restore(); };
        scroll(40, 40, 1, 1); scroll(1040, 40, -1, 1); scroll(40, 1472, 1, -1); scroll(1040, 1472, -1, -1);
        const cgem = (x, y, r, c) => { ctx.fillStyle = G; ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.4, 0, r * 1.6, [[0, '#fff'], [0.35, c], [1, '#100828']]); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff'; starPath(ctx, x, y, r * 1.8, r * 1.8 * 0.12, 4); ctx.fill(); ctx.restore(); };
        cgem(60, 60, 20, '#9b6bff'); cgem(1020, 60, 20, '#4fd1ff'); cgem(60, 1452, 20, '#ff4f8b'); cgem(1020, 1452, 20, '#7dffc9');
        cgem(540, 1470, 16, '#ffd36a'); cgem(18, 756, 14, '#9b6bff'); cgem(1062, 756, 14, '#9b6bff');
        if (A.logo) contain(ctx, A.logo, 500, 92, 80, 99);
        ctx.strokeStyle = G; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(540, 142, 54, 0, Math.PI * 2); ctx.stroke();
        // Štítek vzácnosti
        const tag = tierLabel('klenot').toUpperCase();
        const tf = F('cinzel', 19, '#2a1600', { weight: 700, spacing: 5.7 });
        const tw = textWidth(ctx, tag, tf) + 60;
        ctx.save(); shadow(ctx, 'rgba(255,210,120,.8)', 12);
        ctx.fillStyle = linear(ctx, 0, 44, 0, 88, [[0, '#fff4c2'], [0.5, '#e8b84a'], [1, '#b07a1a']]);
        ctx.beginPath(); ctx.moveTo(540 - tw / 2 + 14, 44); ctx.lineTo(540 + tw / 2 - 14, 44); ctx.lineTo(540 + tw / 2, 66); ctx.lineTo(540 + tw / 2 - 14, 88); ctx.lineTo(540 - tw / 2 + 14, 88); ctx.lineTo(540 - tw / 2, 66); ctx.closePath(); ctx.fill(); ctx.restore();
        text(ctx, tag, 540 + 2.8, 73, tf, 'center');
        // Jméno ze zlata
        const name = i.name.toUpperCase();
        const nf = F('cinzel', 104, '#fff', { weight: 900, spacing: 5.2 });
        const ns = fitSize(ctx, name, nf, 940, 44);
        const ng2 = linear(ctx, 0, 880, 0, 966, [[0, '#fffbe6'], [0.35, '#ffe08a'], [0.6, '#e0a23a'], [0.8, '#fff1b8'], [1, '#b97a1c']]);
        ctx.save(); shadow(ctx, 'rgba(255,200,110,.7)', 22); text(ctx, name, 542.6, 958, { ...nf, size: ns, color: '#5a3a08' }, 'center'); ctx.restore();
        text(ctx, name, 542.6, 956, { ...nf, size: ns, color: ng2 }, 'center');
        const sub = `${i.species} · ${d.color ? i.color : i.tierWord} · ${i.persona}`.toUpperCase();
        ctx.save(); shadow(ctx, 'rgba(150,130,255,.8)', 10); text(ctx, sub, 541.8, 1006, { ...F('cinzel', 22, '#d9d0ff', { weight: 700, spacing: 3.5 }), size: fitSize(ctx, sub, F('cinzel', 22, '#d9d0ff', { weight: 700, spacing: 3.5 }), 900, 13) }, 'center'); ctx.restore();
        // Dva panely
        const pan = (x, w) => {
            ctx.save(); shadow(ctx, 'rgba(140,110,255,.3)', 30); rrect(ctx, x, 1040, w, 390, 18, linear(ctx, x, 1040, x + w, 1430, [[0, 'rgba(30,20,70,.78)'], [1, 'rgba(10,8,30,.85)']])); ctx.restore();
            rrect(ctx, x + 1, 1041, w - 2, 388, 18, null, 'rgba(255,210,120,.65)', 2);
            rrect(ctx, x + 6.75, 1046.75, w - 13.5, 376.5, 13, null, 'rgba(255,210,120,.35)', 1.5);
        };
        pan(80, 430); pan(530, 470);
        const h4 = F('cinzel', 18, '#ffd27a', { weight: 700, spacing: 5.4 });
        text(ctx, 'VLASTNOSTI', 295 + 2.7, 1078, h4, 'center');
        text(ctx, 'TALENT A OBOR', 765 + 2.7, 1078, h4, 'center');
        const GEM = { m: '#7fb2ff', o: '#ff6f9e', h: '#ffd36a', p: '#7dffc9' };
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1090 + k * 76;
            text(ctx, TRAIT_NAMES[tr].toUpperCase(), 106, y + 46, F('cinzel', 24, '#fff6e0', { weight: 700 }));
            for (let q = 0; q < 5; q++) rotated(ctx, 484 - 15 - (4 - q) * 36, y + 38, 45, () => {
                if (q < d.traits[tr]) {
                    ctx.save(); shadow(ctx, GEM[tr], 14); ctx.fillStyle = '#e8b84a'; ctx.fillRect(-17, -17, 34, 34); ctx.restore();
                    if (ctx.createConicGradient) { const g = ctx.createConicGradient(rad(45 - 90), 0, 0); [['#ffffff', 0], [GEM[tr], 0.25], ['#1a0f40', 0.5], [GEM[tr], 0.75], ['#ffffff', 1]].forEach(([c, at]) => g.addColorStop(at, c)); ctx.fillStyle = g; } else ctx.fillStyle = GEM[tr];
                    ctx.fillRect(-15, -15, 30, 30);
                } else { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(-15, -15, 30, 30); ctx.strokeStyle = 'rgba(255,210,120,.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(-14.25, -14.25, 28.5, 28.5); }
            });
            line(ctx, 106, y + 76, 484, y + 76, 'rgba(255,210,120,.2)', 1);
        });
        const rx = 556; const rw = 418;
        let y = 1088;
        const tfn = F('cinzel', 28, '#fff', { weight: 700 });
        const st = F('cormorant', 28, '#ffd27a', { weight: 700 });
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tfn }, { t: i.talent.stars, f: st }], rx, y + 30, 'left', rw); const b = paragraph(ctx, i.talent.text, rx, y + 38, F('cormorant', 26, '#e4defa', { weight: 600 }), rw, 64, 1.22, 16); y += 38 + b.height + 16; }
        inline(ctx, [{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tfn }, i.obor ? { t: i.obor.stars, f: st } : null], rx, y + 30, 'left', rw);
        y += 52;
        if (i.sentence) { const b = paragraph(ctx, `„${i.sentence}“`, rx, y, F('cormorantItalic', 26, '#fff6e0', { weight: 600 }), rw, 1356 - y, 1.22, 15); y += b.height + 12; }
        const m = F('cormorant', 22, '#b8b0e0', { weight: 600 });
        text(ctx, `${i.hatchedWord} ${i.date} · znamení ${i.signName}`, rx, Math.max(y + 18, 1378), { ...m, size: fitSize(ctx, `${i.hatchedWord} ${i.date} · znamení ${i.signName}`, m, rw, 13) });
        text(ctx, `č. ${i.serial}`, rx, Math.max(y + 44, 1404), m);
    };
    STYLES.klenot = { name: 'Kosmický klenot', fonts: ['cinzel', 'cormorant', 'cormorantItalic'], draw: drawCosmic, live: 'cosmic', assets: { logo: 'icons/logo.webp' } };

    // Paprsky slunce kolem středu (v okně se otáčejí, viz live)
    const sunRays = (ctx, cx, cy, n, L, w, alpha) => {
        for (let k = 0; k < n; k++) rotated(ctx, cx, cy, k / n * 360, () => {
            ctx.globalAlpha = alpha; ctx.fillStyle = linear(ctx, 0, -L, 0, 0, [[0, 'rgba(255,242,176,.9)'], [1, 'rgba(255,154,58,0)']]);
            ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(w, 0); ctx.lineTo(w * 0.25, -L); ctx.lineTo(-w * 0.25, -L); ctx.closePath(); ctx.fill();
        });
    };

    // ---------- Styl 30: Sluneční koruna ----------
    const drawSunCrown = (ctx, d, A, live = false) => {
        const i = info(d);
        ctx.save(); ctx.translate(540, 575); ctx.scale(1, 0.5 * 1512 / (0.7 * 1080));
        ctx.fillStyle = radial(ctx, 0, 0, 0, 756, [[0, '#b8321a'], [0.45, '#6e1010'], [0.8, '#2a0508'], [1, '#150205']]); ctx.fillRect(-540, -900, 1080, 2200);
        ctx.restore();
        const dam = canvas(60, 60); const dc = dam.getContext('2d'); dc.fillStyle = 'rgba(255,176,96,.07)'; dc.fill(P('M30 6 C 40 18, 40 26, 30 30 C 20 26, 20 18, 30 6Z M0 36 C 10 48, 10 56, 0 60 M60 36 C 50 48, 50 56, 60 60'));
        ctx.fillStyle = ctx.createPattern(dam, 'repeat'); ctx.fillRect(0, 0, W, H);
        const cx = 540; const cy = 540;
        if (!live) { sunRays(ctx, cx, cy, 24, 760, 34, 0.35); sunRays(ctx, cx, cy, 36, 560, 16, 0.5); }
        if (!live) softLayer(ctx, 8, (c) => { c.fillStyle = radial(c, cx, cy, 0, 330, [[0, '#fffbe0'], [0.3, '#ffd86a'], [0.6, 'rgba(255,138,42,.7)'], [1, 'rgba(255,74,26,0)']]); c.beginPath(); c.arc(cx, cy, 330, 0, Math.PI * 2); c.fill(); });
        // Zlaté prstence s drahokamy a korunní hroty
        const G = goldGrad(ctx, cx - 350, cy - 350, cx + 350, cy + 350);
        const ring = (r, lw, color = G, dash = null, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); };
        ring(318, 18); ring(318, 2, '#fff2b0', [2, 9], 0.9); ring(296, 4); ring(346, 3, G, null, 0.8);
        const jewel = (x, y, r, kind) => { ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.4, 0, r * 1.6, kind === 'e' ? [[0, '#fff'], [0.3, '#5affb0'], [1, '#00402a']] : [[0, '#fff'], [0.3, '#ff5a6a'], [1, '#5a0010']]); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 - Math.PI / 2; const x = cx + 318 * Math.cos(a); const y = cy + 318 * Math.sin(a); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); jewel(x, y, 15, k % 3 === 0 ? 'e' : 'r'); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x - 5, y - 5, 4, 0, Math.PI * 2); ctx.fill(); }
        for (let k = -3; k <= 3; k++) {
            const a = rad(-90 + k * 14);
            const L = k === 0 ? 96 : (Math.abs(k) % 2 ? 66 : 84);
            const tx = cx + (346 + L) * Math.cos(a); const ty = cy + (346 + L) * Math.sin(a);
            ctx.fillStyle = G; ctx.strokeStyle = '#6e3006'; ctx.lineWidth = 2;
            const sp = polyPath([[cx + 346 * Math.cos(a - 0.09), cy + 346 * Math.sin(a - 0.09)], [tx, ty], [cx + 346 * Math.cos(a + 0.09), cy + 346 * Math.sin(a + 0.09)]]); ctx.fill(sp); ctx.stroke(sp);
            jewel(tx, ty, k === 0 ? 16 : 10, 'r'); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tx, ty, k === 0 ? 16 : 10, 0, Math.PI * 2); ctx.stroke();
        }
        // Fénix v záři
        ctx.save(); shadow(ctx, 'rgba(255,140,40,.6)', 60); if (A.body) ctx.drawImage(A.body, 270, 268, 540, 540); ctx.restore();
        ctx.save(); shadow(ctx, 'rgba(255,220,120,.95)', 24); if (A.body) ctx.drawImage(A.body, 270, 268, 540, 540); ctx.restore();
        creature(ctx, A, 270, 268, 540, 540);
        const R = lcg(73);
        if (!live) for (let k = 0; k < 40; k++) { const x = 150 + R() * 780; const y = 300 + R() * 700; const r = 1.5 + R() * 3.5; ctx.save(); shadow(ctx, '#ffb040', 4); ctx.fillStyle = R() < 0.5 ? '#ffd86a' : '#ff8a3a'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        if (!live) for (const [x, y, s] of [[330, 330, 30], [760, 300, 34], [800, 700, 22], [280, 720, 26]]) glint(ctx, x, y, s, '#ffd86a');
        // Rám s drahokamy a logo
        ctx.strokeStyle = goldGrad(ctx, 0, 0, W, H); ctx.lineWidth = 14; roundRect(ctx, 16, 16, 1048, 1480, 28); ctx.stroke();
        ctx.lineWidth = 3; roundRect(ctx, 34, 34, 1012, 1444, 20); ctx.stroke();
        [[52, 52], [1028, 52], [52, 1460], [1028, 1460]].forEach(([x, y], k) => { ctx.fillStyle = G; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill(); jewel(x, y, 18, k % 2 ? 'e' : 'r'); ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff'; starPath(ctx, x, y, 30, 3, 4); ctx.fill(); ctx.restore(); });
        ctx.fillStyle = goldGrad(ctx, 930, 910, 1030, 1010); ctx.beginPath(); ctx.arc(980, 960, 50, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3a0808'; ctx.beginPath(); ctx.arc(980, 960, 42, 0, Math.PI * 2); ctx.fill();
        if (A.logo) contain(ctx, A.logo, 952, 926, 56, 69);
        // Štítek vzácnosti a jméno
        const tag = tierLabel('koruna').toUpperCase();
        const tf = F('cinzel', 19, '#3a0a00', { weight: 700, spacing: 5.7 });
        const tw = textWidth(ctx, tag, tf) + 60;
        ctx.save(); shadow(ctx, 'rgba(255,200,90,.9)', 14);
        ctx.fillStyle = linear(ctx, 0, 40, 0, 84, [[0, '#fff6cc'], [0.5, '#f2c14e'], [1, '#b8781a']]);
        ctx.beginPath(); ctx.moveTo(540 - tw / 2 + 14, 40); ctx.lineTo(540 + tw / 2 - 14, 40); ctx.lineTo(540 + tw / 2, 62); ctx.lineTo(540 + tw / 2 - 14, 84); ctx.lineTo(540 - tw / 2 + 14, 84); ctx.lineTo(540 - tw / 2, 62); ctx.closePath(); ctx.fill(); ctx.restore();
        text(ctx, tag, 540 + 2.8, 69, tf, 'center');
        const name = i.name.toUpperCase();
        const nf = F('cinzel', 96, '#fff', { weight: 900, spacing: 4.8 });
        const ns = fitSize(ctx, name, nf, 760, 40);
        ctx.save(); shadow(ctx, 'rgba(255,170,60,.8)', 26); text(ctx, name, 542.4, 991, { ...nf, size: ns, color: '#5a1a04' }, 'center'); ctx.restore();
        text(ctx, name, 542.4, 988, { ...nf, size: ns, color: linear(ctx, 0, 916, 0, 994, [[0, '#fffbe6'], [0.3, '#ffe08a'], [0.55, '#e89a2a'], [0.75, '#fff1b8'], [1, '#b8641a']]) }, 'center');
        const sub = `${i.species} · ${d.color ? i.colorName : i.tierWord} · ${i.persona}`.toUpperCase();
        ctx.save(); shadow(ctx, 'rgba(255,140,40,.9)', 10); text(ctx, sub, 541.6, 1042, { ...F('cinzel', 22, '#ffd9a0', { weight: 700, spacing: 3.3 }), size: fitSize(ctx, sub, F('cinzel', 22, '#ffd9a0', { weight: 700, spacing: 3.3 }), 820, 13) }, 'center'); ctx.restore();
        // Panely
        const pan = (x, w) => {
            ctx.save(); shadow(ctx, 'rgba(255,140,40,.35)', 34); rrect(ctx, x, 1070, w, 368, 18, linear(ctx, x, 1070, x + w * 0.2, 1438, [[0, 'rgba(60,8,8,.85)'], [1, 'rgba(24,3,5,.92)']])); ctx.restore();
            rrect(ctx, x + 1, 1071, w - 2, 366, 18, null, '#f2c14e', 2);
            rrect(ctx, x + 7.75, 1077.75, w - 15.5, 352.5, 12, null, 'rgba(242,193,78,.5)', 1.5);
        };
        pan(80, 430); pan(530, 470);
        const h4 = F('cinzel', 18, '#ffcf6a', { weight: 700, spacing: 5.4 });
        text(ctx, 'VLASTNOSTI', 297.7, 1106, h4, 'center');
        text(ctx, 'TALENT A OBOR', 767.7, 1106, h4, 'center');
        const flame = (x, y, on) => {
            ctx.save(); ctx.translate(x, y);
            const p = P('M19 2 C 26 12, 34 20, 34 30 A15 15 0 0 1 4 30 C 4 22, 10 18, 12 10 C 14 16, 16 18, 19 20 C 18 14, 17 8, 19 2Z');
            if (on) { ctx.fillStyle = '#ff9a2a'; ctx.fill(p); }
            ctx.strokeStyle = on ? '#ffe08a' : 'rgba(242,193,78,.4)'; ctx.lineWidth = 2; ctx.stroke(p);
            if (on) { ctx.fillStyle = '#fff2b0'; ctx.fill(P('M19 18 C 23 24, 27 28, 27 33 A8 8 0 0 1 11 33 C 11 28, 15 25, 19 18Z')); }
            ctx.restore();
        };
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1116 + k * 76;
            text(ctx, TRAIT_NAMES[tr].toUpperCase(), 106, y + 46, F('cinzel', 24, '#fff4d8', { weight: 700 }));
            for (let q = 0; q < 5; q++) flame(484 - 38 - (4 - q) * 42, y + 15, q < d.traits[tr]);
            line(ctx, 106, y + 76, 484, y + 76, 'rgba(242,193,78,.22)', 1);
        });
        const rx = 556; const rw = 418;
        let y = 1114;
        const tfn = F('cinzel', 28, '#fff', { weight: 700 });
        const st = F('cormorant', 28, '#ffcf6a', { weight: 700 });
        if (i.talent) { inline(ctx, [{ t: `${i.talent.name} `, f: tfn }, { t: i.talent.stars, f: st }], rx, y + 30, 'left', rw); const b = paragraph(ctx, i.talent.text, rx, y + 38, F('cormorant', 26, '#f6d8c0', { weight: 600 }), rw, 64, 1.2, 16); y += 38 + b.height + 14; }
        inline(ctx, [{ t: i.obor ? `Obor ${i.obor.name} ` : 'Obor zatím žádný', f: tfn }, i.obor ? { t: i.obor.stars, f: st } : null], rx, y + 30, 'left', rw);
        y += 50;
        if (i.sentence) { const b = paragraph(ctx, `„${i.sentence}“`, rx, y, F('cormorantItalic', 26, '#fff4d8', { weight: 600 }), rw, 1370 - y, 1.2, 15); y += b.height + 12; }
        const m = F('cormorant', 21, '#d9a88a', { weight: 600 });
        text(ctx, `${i.hatchedWord} ${i.date} · znamení ${i.signName}`, rx, Math.max(y + 18, 1392), { ...m, size: fitSize(ctx, `${i.hatchedWord} ${i.date} · znamení ${i.signName}`, m, rw, 13) });
        text(ctx, `č. ${i.serial}`, rx, Math.max(y + 42, 1416), m);
    };
    STYLES.koruna = { name: 'Sluneční koruna', fonts: ['cinzel', 'cormorant', 'cormorantItalic'], draw: drawSunCrown, live: 'sun', assets: { logo: 'icons/logo.webp' } };

    // ---------- Styly 21–25 a 46–50: Základní (jedna šablona s deseti scénami) ----------
    const BASIC = {
        les: { c1: '#3f7a4a', c2: '#2b5734', acc: '#e8f1df', sky: ['#dff0d8', '#b9dcb0'] },
        louka: { c1: '#d39a2c', c2: '#a8731a', acc: '#fbf0d2', sky: ['#fff6dc', '#ffe6b0'] },
        nebe: { c1: '#3d6fb0', c2: '#284f86', acc: '#e3eefb', sky: ['#8fc2f0', '#d8ecfb'] },
        drevo: { c1: '#b8642e', c2: '#8a4520', acc: '#fbe7d6', sky: ['#fff', '#fff'] },
        papir: { c1: '#9a2f3f', c2: '#6e1f2c', acc: '#f8e3e6', sky: ['#fff', '#fff'] },
        // Styly 46–50 (6. 12. 2026): další scény stejné šablony
        hory: { c1: '#5a6f8a', c2: '#3c4c63', acc: '#e4ebf3', sky: ['#bcd8f0', '#eef6fc'] },
        more: { c1: '#1f8aa0', c2: '#14606f', acc: '#dff4f7', sky: ['#9fdcf0', '#e8f8fc'] },
        snih: { c1: '#6f8fb8', c2: '#4a6890', acc: '#eaf1fa', sky: ['#cfe0f2', '#f4f8fc'] },
        pole: { c1: '#c9772a', c2: '#94511a', acc: '#fbecd8', sky: ['#ffb27a', '#ffe6b0'] },
        noc: { c1: '#3a3f8a', c2: '#262a63', acc: '#e6e7f7', sky: ['#1c2350', '#3a4688'] },
        // Styly 216–235 (25. 12. 2026): scéna je malovaný podklad okna icons/karty/zaklad-<id>.webp (960 × 760, docs/obrazky/116-nove-karty.md)
        jezero: { c1: '#4f8a9a', c2: '#2f6070', acc: '#e2ecee', sky: ['#e2ecee', '#ffffff'], photo: true },
        reka: { c1: '#5f8f6a', c2: '#3c6648', acc: '#e5ede7', sky: ['#e5ede7', '#ffffff'], photo: true },
        plaz: { c1: '#2f9a9a', c2: '#1c6a70', acc: '#ddeeee', sky: ['#ddeeee', '#ffffff'], photo: true },
        poust: { c1: '#c98a52', c2: '#935c2c', acc: '#f6ece3', sky: ['#f6ece3', '#ffffff'], photo: true },
        ostrov: { c1: '#3f86b0', c2: '#26597c', acc: '#e0ebf2', sky: ['#e0ebf2', '#ffffff'], photo: true },
        zahrada: { c1: '#c0607a', c2: '#8a3c54', acc: '#f4e5e9', sky: ['#f4e5e9', '#ffffff'], photo: true },
        sad: { c1: '#b84a3a', c2: '#7f2f24', acc: '#f3e2df', sky: ['#f3e2df', '#ffffff'], photo: true },
        vinice: { c1: '#7a5a9a', c2: '#523a70', acc: '#e9e4ee', sky: ['#e9e4ee', '#ffffff'], photo: true },
        mokrad: { c1: '#5a7a6a', c2: '#3a5448', acc: '#e4e9e7', sky: ['#e4e9e7', '#ffffff'], photo: true },
        skaly: { c1: '#8a7a62', c2: '#5e5240', acc: '#ece9e5', sky: ['#ece9e5', '#ffffff'], photo: true },
        jeskyne: { c1: '#7a5a3e', c2: '#523a26', acc: '#e9e4e0', sky: ['#e9e4e0', '#ffffff'], photo: true },
        dest: { c1: '#4a6a80', c2: '#2f4858', acc: '#e2e7ea', sky: ['#e2e7ea', '#ffffff'], photo: true },
        duha: { c1: '#7a6ac0', c2: '#524490', acc: '#e9e7f4', sky: ['#e9e7f4', '#ffffff'], photo: true },
        mlha: { c1: '#7a8a88', c2: '#4e5e5c', acc: '#e9eceb', sky: ['#e9eceb', '#ffffff'], photo: true },
        svitani: { c1: '#d0708a', c2: '#96465e', acc: '#f7e8ec', sky: ['#f7e8ec', '#ffffff'], photo: true },
        soumrak: { c1: '#d0603a', c2: '#8f3a22', acc: '#f7e5df', sky: ['#f7e5df', '#ffffff'], photo: true },
        jaro: { c1: '#8a9a3a', c2: '#5c6a20', acc: '#eceedf', sky: ['#eceedf', '#ffffff'], photo: true },
        leto: { c1: '#d09a1a', c2: '#946a0a', acc: '#f7eeda', sky: ['#f7eeda', '#ffffff'], photo: true },
        podzim: { c1: '#b8602a', c2: '#803e16', acc: '#f3e5dc', sky: ['#f3e5dc', '#ffffff'], photo: true },
        zima: { c1: '#6a8aa8', c2: '#445f78', acc: '#e7ecf1', sky: ['#e7ecf1', '#ffffff'], photo: true }
    };
    const basicScene = (ctx, kind, v, A) => {
        // SVG 960 × 680 vyplní okno 960 × 760 (preserveAspectRatio slice)
        const k = 760 / 680;
        ctx.save();
        ctx.translate(-(960 * k - 960) / 2, 0);
        ctx.scale(k, k);
        if (kind !== 'drevo' && kind !== 'papir') fill(ctx, linear(ctx, 0, 0, 0, 680, [[0, v.sky[0]], [1, v.sky[1]]]), 0, 0, 960, 680);
        if (kind === 'les') {
            ctx.globalAlpha = 0.7; ctx.fillStyle = '#7fae7a';
            for (const [x, y, r] of [[90, 420, 110], [230, 400, 90], [760, 410, 120], [900, 430, 100]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
            ctx.globalAlpha = 1; ctx.fillStyle = '#4f8a55';
            ctx.fill(P('M60 560 L130 300 L200 560Z M170 580 L250 340 L330 580Z M700 570 L790 290 L880 570Z M820 590 L890 380 L960 590Z'));
            ctx.fillStyle = '#6c9a4f'; ctx.fill(P('M0 560 C 200 530, 400 560, 560 545 S 860 520, 960 545 V680 H0Z'));
            ctx.fillStyle = '#567f3d'; ctx.fill(P('M0 610 C 260 590, 520 620, 960 600 V680 H0Z'));
        } else if (kind === 'louka') {
            ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(800, 130, 70, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(800, 130, 95, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
            ctx.fillStyle = '#c8d77a'; ctx.fill(P('M0 470 C 220 410, 420 450, 600 430 S 860 400, 960 420 V680 H0Z'));
            ctx.fillStyle = '#9fbf58'; ctx.fill(P('M0 560 C 260 520, 520 560, 960 530 V680 H0Z'));
            let seed = 4;
            const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
            for (let i = 0; i < 40; i++) { const x = rnd() * 960; const y = 480 + rnd() * 190; const r = 4 + rnd() * 4; ctx.fillStyle = ['#fff', '#f6c', '#ffd24a', '#b98cff'][i % 4]; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
        } else if (kind === 'nebe') {
            ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff';
            for (const [x, y, rx, ry] of [[160, 160, 120, 44], [230, 140, 80, 50], [780, 230, 140, 48], [850, 205, 80, 52], [420, 560, 260, 70], [160, 590, 200, 60], [760, 600, 240, 70]]) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
            ctx.globalAlpha = 1;
        } else if (kind === 'drevo') {
            if (A.wood) { const iw = A.wood.naturalWidth || 1; const ih = A.wood.naturalHeight || 1; const s = Math.max(960 / iw, 680 / ih); ctx.drawImage(A.wood, (960 - iw * s) / 2, (680 - ih * s) / 2, iw * s, ih * s); } else fill(ctx, '#a0683a', 0, 0, 960, 680);
            fill(ctx, 'rgba(255,220,170,.18)', 0, 0, 960, 680);
            for (const y of [170, 340, 510]) line(ctx, 0, y, 960, y, 'rgba(60,30,10,.35)', 3);
        } else if (kind === 'hory') {
            ctx.fillStyle = '#9fb3cc'; ctx.fill(P('M0 470 L150 250 L260 380 L380 190 L520 400 L640 230 L780 410 L900 280 L960 330 V680 H0Z'));
            ctx.fillStyle = '#fff'; ctx.fill(P('M150 250 L120 294 L160 290 L185 300Z M380 190 L340 250 L380 240 L415 255Z M640 230 L605 285 L645 275 L675 285Z M900 280 L875 315 L905 310 L930 318Z'));
            ctx.fillStyle = '#6f8f6a'; ctx.fill(P('M0 540 C 220 500, 420 540, 620 515 S 860 500, 960 520 V680 H0Z'));
            ctx.fillStyle = '#577a52'; ctx.fill(P('M0 610 C 260 590, 520 620, 960 600 V680 H0Z'));
        } else if (kind === 'more') {
            ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(760, 150, 60, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#3aa6c0'; ctx.fill(P('M0 440 H960 V680 H0Z'));
            ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
            for (let y = 470; y < 600; y += 34) { ctx.beginPath(); for (let x = 0; x <= 960; x += 8) ctx.lineTo(x, y + Math.sin(x / 40 + y) * 6); ctx.stroke(); }
            ctx.fillStyle = '#f0dca8'; ctx.fill(P('M0 600 C 240 570, 560 610, 960 585 V680 H0Z'));
        } else if (kind === 'snih') {
            ctx.fillStyle = '#ffffff'; ctx.fill(P('M0 520 C 200 470, 420 520, 600 490 S 860 470, 960 500 V680 H0Z'));
            ctx.fillStyle = '#e3ecf7'; ctx.fill(P('M0 600 C 260 570, 520 610, 960 585 V680 H0Z'));
            ctx.fillStyle = '#4f7a6a'; ctx.fill(P('M80 520 L130 360 L180 520Z M760 510 L820 330 L880 510Z M860 530 L900 410 L940 530Z'));
            ctx.fillStyle = '#fff'; ctx.fill(P('M130 360 L112 420 L148 420Z M820 330 L798 400 L842 400Z'));
            let seed = 9;
            const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
            for (let i = 0; i < 70; i++) { ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(rnd() * 960, rnd() * 600, 2 + rnd() * 4, 0, Math.PI * 2); ctx.fill(); }
            ctx.globalAlpha = 1;
        } else if (kind === 'pole') {
            ctx.fillStyle = '#ffd86a'; ctx.beginPath(); ctx.arc(480, 430, 110, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e8b04a'; ctx.fill(P('M0 440 H960 V680 H0Z'));
            ctx.strokeStyle = '#c98a2a'; ctx.lineWidth = 3;
            for (let x = -400; x < 1400; x += 40) { ctx.beginPath(); ctx.moveTo(480, 440); ctx.lineTo(x, 680); ctx.stroke(); }
            ctx.fillStyle = '#b87a2a';
            for (let x = 10; x < 960; x += 22) { ctx.beginPath(); ctx.ellipse(x, 600 + (x % 3) * 6, 5, 14, 0.2, 0, Math.PI * 2); ctx.fill(); }
        } else if (kind === 'noc') {
            let seed = 5;
            const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
            for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`; ctx.beginPath(); ctx.arc(rnd() * 960, rnd() * 460, 1 + rnd() * 2.2, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.arc(780, 140, 62, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = v.sky[0]; ctx.beginPath(); ctx.arc(805, 125, 56, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2a3a52'; ctx.fill(P('M0 540 C 220 500, 420 540, 620 515 S 860 500, 960 520 V680 H0Z'));
            ctx.fillStyle = '#1e2c40'; ctx.fill(P('M0 610 C 260 590, 520 620, 960 600 V680 H0Z'));
        } else {
            fill(ctx, '#f6eedb', 0, 0, 960, 680);
            ctx.fillStyle = v.c1; ctx.globalAlpha = 0.22;
            for (let y = 14; y < 680; y += 28) for (let x = 14; x < 960; x += 28) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); }
            ctx.globalAlpha = 1;
            ctx.save(); ctx.strokeStyle = '#c98d93'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.setLineDash([2, 10]); ctx.beginPath(); ctx.arc(480, 380, 270, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        ctx.restore();
    };
    const drawBasic = (kind) => (ctx, d, A) => {
        const v = BASIC[kind];
        const i = info(d);
        fill(ctx, v.c1);
        rrect(ctx, 15.5, 15.5, W - 31, H - 31, 34, null, v.c2, 3);
        rrect(ctx, 34, 34, W - 68, H - 68, 26, '#fbf8f1');
        rrect(ctx, 36, 36, W - 72, H - 72, 24, null, v.acc, 4);
        // Hlavička: jméno, štítek Základní a logo
        const pillF = F('baloo', 19, '#fff', { weight: 700, spacing: 2.66 });
        const pw = textWidth(ctx, 'ZÁKLADNÍ', pillF) + 28;
        if (A.logo) contain(ctx, A.logo, W - 70 - 62, 77, 62, 62);
        const px = W - 70 - 62 - 10 - pw;
        rrect(ctx, px, 92, pw, 34, 17, v.c1);
        text(ctx, 'ZÁKLADNÍ', px + pw / 2, 116, pillF, 'center');
        const nameF = F('fraunces', 78, v.c2, { weight: 800 });
        text(ctx, i.name, 70, 136, { ...nameF, size: fitSize(ctx, i.name, nameF, px - 90, 40) });
        // Okno se scénou a tvorem
        ctx.save();
        rrect(ctx, 60, 168, 960, 760, 22, v.c1, null);
        ctx.lineWidth = 10; ctx.strokeStyle = v.c1; ctx.stroke();
        roundRect(ctx, 60, 168, 960, 760, 22); ctx.clip();
        ctx.translate(60, 168);
        if (v.photo) { fill(ctx, linear(ctx, 0, 0, 0, 760, [[0, v.sky[0]], [1, v.sky[1]]]), 0, 0, 960, 760); if (A.bg) ctx.drawImage(A.bg, 0, 0, 960, 760); }
        else basicScene(ctx, kind, v, A);
        creature(ctx, A, 150, 50, 660, 660, ['rgba(40,30,20,.3)', 10, 0, 10]);
        ctx.restore();
        // Řádek druhu
        const lf = F('baloo', 31, '#4a4038', { weight: 600 });
        inline(ctx, [{ t: `${i.species} · `, f: lf }, { t: i.tierWord, f: { ...lf, color: v.c2, weight: 800 } }, { t: ` · ${i.persona}`, f: lf }], 540, 990, 'center', 940);
        // Vlastnosti
        TRAIT_ORDER.forEach((tr, k) => {
            const y = 1016 + k * 88;
            text(ctx, TRAIT_NAMES[tr], 70, y + 55, F('baloo', 31, '#2e2a26', { weight: 700 }));
            pips(ctx, d.traits[tr], 70 + 440 - (5 * 34 + 4 * 8), y + 44, 34, 8, v.c1, null, v.c1, 3);
            line(ctx, 70, y + 87, 510, y + 87, v.acc, 2);
        });
        // Talent, obor, věta, znamení
        const rx = 544;
        const rw = W - 70 - rx;
        const base = F('baloo', 27, '#2e2a26', { weight: 400 });
        let y = 1016;
        if (i.talent) {
            inline(ctx, [{ t: `${i.talent.name} `, f: F('baloo', 30, v.c2, { weight: 700 }) }, { t: i.talent.stars, f: F('baloo', 27, '#c9962a', { spacing: 1 }) }], rx, y + 28, 'left', rw);
            const box = para(ctx, [['talent: ' + i.talent.text, base]], rx, y + 36, rw, 100, 1.22, 0.7);
            y += 36 + box.height + 12;
        }
        if (i.obor) {
            if (A.topic) contain(ctx, A.topic, rx, y + 2, 44, 44);
            inline(ctx, [{ t: `Obor ${i.obor.name} `, f: F('baloo', 30, v.c2, { weight: 700 }) }, { t: i.obor.stars, f: F('baloo', 27, '#c9962a', { spacing: 1 }) }], rx + 52, y + 34, 'left', rw - 52);
            y += 54;
        } else { text(ctx, 'Obor zatím žádný', rx, y + 34, F('baloo', 30, v.c2, { weight: 700 })); y += 54; }
        if (i.sentence) { const box = para(ctx, [[`${i.learnedWord}: „${i.sentence}“`, F('baloo', 27, '#4a4038', { style: 'italic' })]], rx, y + 4, rw, 1400 - y - 50, 1.22, 0.6); y += box.height + 16; }
        inline(ctx, [{ t: 'Znamení: ', f: base }, { t: i.signName, f: { ...base, weight: 700 } }], rx, Math.min(y + 24, 1396), 'left', rw);
        // Pata
        line(ctx, 70, 1414, 1010, 1414, v.acc, 2);
        const ff = F('baloo', 23, '#6a5e54', { weight: 600 });
        inline(ctx, [{ t: `${i.hatchedWord} `, f: ff }, { t: i.date, f: { ...ff, color: v.c2, weight: 800 } }], 70, 1452);
        inline(ctx, [{ t: 'Mudrlant · č. ', f: ff }, { t: i.serial, f: { ...ff, color: v.c2, weight: 800 } }], 1010, 1452, 'right');
    };

    // Perforovaná známka (zoubky = půlkruhové výřezy po obvodu): vrací plátno w × h
    const perfStamp = (w, h, r, period, color) => {
        const el = canvas(w, h);
        const c = el.getContext('2d');
        c.fillStyle = color; c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'destination-out';
        const nx = Math.max(1, Math.round(w / period));
        const ny = Math.max(1, Math.round(h / period));
        c.beginPath();
        for (let i = 0; i <= nx; i++) for (const y of [0, h]) { c.moveTo(i * w / nx + r, y); c.arc(i * w / nx, y, r, 0, Math.PI * 2); }
        for (let i = 0; i <= ny; i++) for (const x of [0, w]) { c.moveTo(x + r, i * h / ny); c.arc(x, i * h / ny, r, 0, Math.PI * 2); }
        c.fill();
        return el;
    };
    // Zrnité razítko: kresba na vlastní plátno, pak se náhodně vymažou tečky (feTurbulence z návrhu)
    const stampLayer = (w, h, seed, draw, holes = 900) => {
        const el = canvas(w, h);
        const c = el.getContext('2d');
        draw(c);
        c.globalCompositeOperation = 'destination-out';
        grain(c, seed, holes, 'rgba(0,0,0,.85)', 0, 0, w, h, 1.6);
        return el;
    };

    // ---------- Styl 6: Poštovní známka ----------
    const drawStamp = (ctx, d, A) => {
        const i = info(d);
        const NAVY = '#2c3a52';
        fill(ctx, '#efe7d6');
        fill(ctx, radial(ctx, 540, 605, 0, 760, [[0, 'rgba(255,255,255,.5)'], [0.75, 'rgba(255,255,255,0)']]));
        ctx.save(); ctx.translate(540, 756); ctx.scale(1.4, 1.1);
        ctx.fillStyle = radial(ctx, 0, 0, 0, 760, [[0.62, 'rgba(150,120,70,0)'], [1, 'rgba(150,120,70,.22)']]); ctx.fillRect(-540, -756, 1080, 1512);
        ctx.restore();
        // Vlákna papíru a stromy ve známce ze stejného semínka jako návrh
        let seed = 11;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const trees = [];
        for (let k = 0; k < 26; k++) { const x = rnd() * 712; const h = 70 + rnd() * 90; const y = 455 + rnd() * 70 - (x > 300 && x < 460 ? 10 : 0); trees.push([x, y, h, h * 0.42, k % 3 ? '#6f8f7e' : '#5d7d6c']); }
        ctx.save(); ctx.globalAlpha = 0.25; ctx.lineWidth = 0.9;
        for (let k = 0; k < 160; k++) {
            const x = rnd() * 1080; const y = rnd() * 1512; const a = rnd() * Math.PI; const l = 10 + rnd() * 26;
            ctx.strokeStyle = rnd() < 0.5 ? '#b9a98a' : '#9fb0c4';
            ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2 * Math.cos(a) + 4, y + l / 2 * Math.sin(a) - 3, x + l * Math.cos(a), y + l * Math.sin(a)); ctx.stroke();
        }
        ctx.restore();
        // Letecký okraj obálky
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(30, 30, W - 60, H - 60); ctx.clip('evenodd');
        ctx.translate(540, 756); ctx.rotate(rad(45));
        for (let x = -1400; x < 1400; x += 100) { fill(ctx, '#c2363b', x, -1400, 34, 2800); fill(ctx, '#2d4f9a', x + 50, -1400, 34, 2800); }
        ctx.restore();
        // Velká známka
        rotated(ctx, 540, 485, -2.2, () => {
            ctx.translate(-380, -415);
            shadow(ctx, 'rgba(60,40,20,.28)', 14, 0, 10);
            ctx.drawImage(perfStamp(760, 830, 10, 26, '#fbf8f0'), 0, 0);
            noShadow(ctx);
            ctx.save();
            ctx.translate(34, 34);
            const w = 692; const h = 762;
            ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
            fill(ctx, linear(ctx, 0, 0, 0, h, [[0, '#f6d9a8'], [0.34, '#f3c79a'], [0.62, '#b9c9c4'], [1, '#6f8f7e']]), 0, 0, w, h);
            ctx.save(); ctx.scale(w / 712, h / 792);
            ctx.fillStyle = 'rgba(251,236,204,.95)'; ctx.beginPath(); ctx.arc(560, 200, 70, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(251,236,204,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(560, 200, 98, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#9db3a6'; ctx.fill(P('M0 470 C 120 420, 220 450, 330 430 S 560 400, 712 440 L712 792 L0 792Z'));
            for (const [x, y, th, tw, color] of trees) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - th); ctx.lineTo(x + tw / 2, y); ctx.lineTo(x - tw / 2, y); ctx.closePath(); ctx.fill(); }
            ctx.fillStyle = '#4f6f60'; ctx.fill(P('M0 600 C 150 560, 300 600, 420 585 S 620 560, 712 590 L712 792 L0 792Z'));
            ctx.fillStyle = '#2f4a40'; ctx.fill(P('M0 680 C 180 650, 340 690, 520 660 S 650 650, 712 670 L712 792 L0 792Z'));
            ctx.restore();
            ctx.fillStyle = 'rgba(44,58,82,.10)';
            for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1.5);
            creature(ctx, A, 106, 122, 510, 510, ['rgba(30,40,30,.35)', 10, 0, 12]);
            text(ctx, 'POŠTA HNÍZDA', w / 2, 62, F('oswald', 30, NAVY, { weight: 600, spacing: 9.6 }), 'center');
            text(ctx, 'série Soví les · Mudrlant', w / 2, 96, F('oldStdItalic', 24, '#4a4258', { spacing: 1 }), 'center');
            // Medailon s Mudrlantem
            ctx.save();
            ctx.beginPath(); ctx.ellipse(100, 114, 62, 84, 0, 0, Math.PI * 2);
            ctx.fillStyle = radial(ctx, 100, 89, 0, 100, [[0, '#fbeccc'], [1, '#f0cf98']]); ctx.fill();
            ctx.save(); ctx.clip();
            if (A.logo) { const lw = 118; const lh = lw * (A.logo.height / A.logo.width); ctx.drawImage(A.logo, 100 - lw / 2, 204 - lh, lw, lh); ctx.globalAlpha = 0.35; if (A.logoSepia) ctx.drawImage(A.logoSepia, 100 - lw / 2, 204 - lh, lw, lh); ctx.globalAlpha = 1; }
            ctx.restore();
            ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
            ctx.beginPath(); ctx.ellipse(100, 114, 55.5, 77.5, 0, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.stroke();
            ctx.restore();
            text(ctx, i.year, 100, 249, F('abril', 40, NAVY), 'center');
            text(ctx, 'ROČNÍK', 100, 274, F('oswald', 17, NAVY, { weight: 500, spacing: 3.4 }), 'center');
            const mini = `Č. ${i.serial} · ${i.tierWord.toUpperCase()}`;
            const mf = F('oswald', 17, NAVY, { spacing: 2.4 });
            rotated(ctx, w - 46, 100 + textWidth(ctx, mini, mf), -90, () => text(ctx, mini, 0, 0, mf));
            fill(ctx, NAVY, 0, h - 150, w, 150);
            const nf = F('abril', 76, '#f8efdd', { spacing: 4.5 });
            text(ctx, i.name.toUpperCase(), w / 2, h - 72, { ...nf, size: fitSize(ctx, i.name.toUpperCase(), nf, w - 60, 36) }, 'center');
            const bf = F('oldStd', 27, '#f8efdd', { spacing: 0.5 });
            inline(ctx, [{ t: `${i.species}${i.latin ? ' · ' : ''}`, f: bf }, { t: i.latin, f: F('oldStdItalic', 27, '#f3c79a') }, { t: ` · ${i.tierWord}`, f: bf }], w / 2, h - 20, 'center', w - 50);
            ctx.restore();
            ctx.strokeStyle = NAVY; ctx.lineWidth = 3; ctx.strokeRect(35.5, 35.5, w - 3, h - 3);
            ctx.lineWidth = 1.5; ctx.strokeRect(45, 45, w - 22, h - 22);
        });
        // Razítko s datem vylíhnutí a vlnky
        const INKC = '#3b2a5c';
        const [dd, mm, yy] = [Number(d.hatched.slice(8, 10)), Number(d.hatched.slice(5, 7)), d.hatched.slice(0, 4)];
        const pm = stampLayer(300, 300, 4, (c) => {
            c.strokeStyle = INKC;
            c.lineWidth = 6; c.beginPath(); c.arc(150, 150, 137, 0, Math.PI * 2); c.stroke();
            c.lineWidth = 3; c.beginPath(); c.arc(150, 150, 88, 0, Math.PI * 2); c.stroke();
            arcText(c, 'SOVÍ LES · HNÍZDO', 150, 150, 104, F('oswald', 27, INKC, { weight: 600 }), 'top', 5);
            arcText(c, `★ ${i.hatchedWord.toUpperCase()} ★`, 150, 150, 100, F('oswald', 22, INKC, { weight: 500 }), 'bottom', 4);
            text(c, `${dd}. ${mm}.`, 150, 140, F('oswald', 40, INKC, { weight: 700 }), 'center');
            text(c, yy, 150, 186, F('oswald', 40, INKC, { weight: 700 }), 'center');
        });
        ctx.save(); ctx.globalAlpha = 0.82; ctx.globalCompositeOperation = 'multiply';
        rotated(ctx, 856, 762, -14, () => ctx.drawImage(pm, -150, -150));
        const waves = stampLayer(520, 90, 9, (c) => {
            c.strokeStyle = INKC; c.lineWidth = 5;
            for (const y of [15, 45, 75]) { c.beginPath(); c.moveTo(0, y); for (let x = 0; x < 520; x += 52) { c.quadraticCurveTo(x + 13, y - 7, x + 26, y); c.quadraticCurveTo(x + 39, y + 7, x + 52, y); } c.stroke(); }
        }, 500);
        ctx.globalAlpha = 0.7;
        rotated(ctx, 780, 913, -6, () => ctx.drawImage(waves, -260, -45));
        ctx.restore();
        // Série vlastností: čtyři malé známky
        const COLORS = { m: '#2d4f9a', o: '#b8363b', h: '#c98a1d', p: '#3f7650' };
        const TILT = { m: [-2, 0], o: [1.5, 8], h: [-1, 2], p: [2.4, 10] };
        TRAIT_ORDER.forEach((tr, k) => {
            const x = 66 + k * (218 + 25.33);
            rotated(ctx, x + 109, 948 + 106 + TILT[tr][1], TILT[tr][0], () => {
                ctx.translate(-109, -106);
                shadow(ctx, 'rgba(60,40,20,.25)', 6, 0, 5);
                ctx.drawImage(perfStamp(218, 212, 6, 16, '#fbf8f0'), 0, 0);
                noShadow(ctx);
                fill(ctx, COLORS[tr], 20, 20, 178, 172);
                ctx.strokeStyle = 'rgba(255,248,234,.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(26.75, 26.75, 164.5, 158.5);
                text(ctx, TRAIT_NAMES[tr].toUpperCase(), 109, 62, F('oswald', 24, '#fff8ea', { weight: 600, spacing: 2.9 }), 'center');
                inline(ctx, [{ t: String(d.traits[tr]), f: F('abril', 62, '#fff8ea') }, { t: '/5', f: F('abril', 26, 'rgba(255,248,234,.8)') }], 109, 120, 'center');
                for (let q = 0; q < 5; q++) { const img = q < d.traits[tr] ? A.quill : A.quillOff; if (img) { ctx.save(); if (q < d.traits[tr]) shadow(ctx, 'rgba(0,0,0,.25)', 0, 0, 1); contain(ctx, img, 109 - 72 + q * 29, 130, 28, 28); ctx.restore(); } }
            });
        });
        // Dopis babičce sově
        rotated(ctx, 78, 1196, -1.5, () => {
            const greet = i.sentence ? `dnes jsem se v kvízu ${fem(d, 'naučila', 'naučil')}: ${i.sentence}` : d.favs.length ? `mám se tu dobře, nejradši mám ${d.favs.join(' a ')}.` : 'mám se tu dobře a posílám pozdrav ze Sovího lesa.';
            text(ctx, 'Milá babičko sovo,', 0, 34, F('caveat', 34, '#3c4e86'));
            const box = paragraph(ctx, greet, 0, 44, F('caveat', 39, '#24366e', { weight: 500 }), 520, 170, 1.04, 26);
            text(ctx, `${fem(d, 'Tvoje', 'Tvůj')} ${i.name}`, 500, 44 + box.height + 40, F('caveat', 42, '#24366e', { weight: 500 }), 'right');
        });
        // Adresní řádky: povaha, talent, obor, znamení
        const lab = F('oswald', 18, '#6a6276', { weight: 500, spacing: 2.5 });
        const val = F('oldStdBold', 25, '#2c2a3a');
        const goldF = F('oldStd', 25, '#b07a1e', { spacing: 2 });
        let y = 1180;
        const row = (label, runs) => {
            text(ctx, label.toUpperCase(), 632, y + 42, lab);
            inline(ctx, runs, 632 + 102, y + 42, 'left', 380 - 102);
            line(ctx, 632, y + 50, 1012, y + 50, 'rgba(44,42,58,.45)', 1.5);
            y += 50;
        };
        row('Povaha', [{ t: i.persona, f: val }]);
        row('Talent', i.talent ? [{ t: `${i.talent.name} `, f: val }, { t: i.talent.stars, f: goldF }] : [{ t: 'zatím žádný', f: val }]);
        if (i.talent) { const box = paragraph(ctx, i.talent.text, 632, y + 4, F('oldStdItalic', 20, '#5a5268'), 380, 50, 1.2, 15); y += box.height + 10; }
        row('Obor', i.obor ? [{ img: A.topic, size: 36, lift: 0.78 }, { t: `${i.obor.name} `, f: val }, { t: i.obor.stars, f: goldF }] : [{ t: 'zatím žádný', f: val }]);
        row('Znamení', [{ t: i.signName, f: val }, d.sign ? { t: '  vzácný rys', f: F('oldStdItalic', 21, '#5a5268') } : null]);
        const sf = F('oswald', 17, '#6a6276', { spacing: 3.4 });
        text(ctx, 'MUDRLANTOVA POŠTA', 68, 1480, sf);
        const right = `DRUH: ${i.species.toUpperCase()} · Č. ${i.serial}`;
        text(ctx, right, 1012, 1480, { ...sf, size: fitSize(ctx, right, sf, 560, 11) }, 'right');
    };

    const BASIC_FONTS = ['baloo', 'fraunces'];
    C.addStyles({
        ...STYLES,
        znamka: {
            name: 'Poštovní známka', fonts: ['oldStd', 'oldStdBold', 'oldStdItalic', 'oswald', 'abril', 'caveat'], draw: drawStamp,
            assets: { logo: 'icons/logo.webp', quill: 'icons/hnizdo/pericko.webp' },
            prep: (A) => { A.quillOff = A.quill ? recolor(A.quill, (l, a) => [255, 255, 255, a * 0.32]) : null; A.logoSepia = A.logo ? recolor(A.logo, (l, a) => [Math.min(255, 70 + 200 * l), Math.min(255, 50 + 185 * l), Math.min(255, 30 + 150 * l), a]) : null; }
        },
        sesit: {
            name: 'Sešit s pastelkami', fonts: ['shantell', 'patrick', 'kalamBold', 'oswald'], draw: drawNotebook,
            assets: { logo: 'icons/logo.webp' }, prep: (A) => { A.logoInk = A.logo ? ink(A.logo, [106, 63, 160], 0.9) : null; }
        },
        les: { name: 'Základní · Les', fonts: BASIC_FONTS, draw: drawBasic('les'), assets: { logo: 'icons/logo.webp' } },
        louka: { name: 'Základní · Louka', fonts: BASIC_FONTS, draw: drawBasic('louka'), assets: { logo: 'icons/logo.webp' } },
        nebe: { name: 'Základní · Nebe', fonts: BASIC_FONTS, draw: drawBasic('nebe'), assets: { logo: 'icons/logo.webp' } },
        drevo: { name: 'Základní · Dřevo', fonts: BASIC_FONTS, draw: drawBasic('drevo'), assets: { logo: 'icons/logo.webp', wood: 'icons/hnizdo/textura-drevo.webp' } },
        papir: { name: 'Základní · Papír', fonts: BASIC_FONTS, draw: drawBasic('papir'), assets: { logo: 'icons/logo.webp' } },
        hory: { name: 'Základní · Hory', fonts: BASIC_FONTS, draw: drawBasic('hory'), assets: { logo: 'icons/logo.webp' } },
        more: { name: 'Základní · Moře', fonts: BASIC_FONTS, draw: drawBasic('more'), assets: { logo: 'icons/logo.webp' } },
        snih: { name: 'Základní · Sníh', fonts: BASIC_FONTS, draw: drawBasic('snih'), assets: { logo: 'icons/logo.webp' } },
        pole: { name: 'Základní · Pole', fonts: BASIC_FONTS, draw: drawBasic('pole'), assets: { logo: 'icons/logo.webp' } },
        noc: { name: 'Základní · Noc', fonts: BASIC_FONTS, draw: drawBasic('noc'), assets: { logo: 'icons/logo.webp' } },
        jezero: { name: 'Základní · Jezero', fonts: BASIC_FONTS, draw: drawBasic('jezero'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-jezero.webp' } },
        reka: { name: 'Základní · Řeka', fonts: BASIC_FONTS, draw: drawBasic('reka'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-reka.webp' } },
        plaz: { name: 'Základní · Pláž', fonts: BASIC_FONTS, draw: drawBasic('plaz'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-plaz.webp' } },
        poust: { name: 'Základní · Poušť', fonts: BASIC_FONTS, draw: drawBasic('poust'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-poust.webp' } },
        ostrov: { name: 'Základní · Ostrov', fonts: BASIC_FONTS, draw: drawBasic('ostrov'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-ostrov.webp' } },
        zahrada: { name: 'Základní · Zahrada', fonts: BASIC_FONTS, draw: drawBasic('zahrada'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-zahrada.webp' } },
        sad: { name: 'Základní · Jabloňový sad', fonts: BASIC_FONTS, draw: drawBasic('sad'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-sad.webp' } },
        vinice: { name: 'Základní · Vinice', fonts: BASIC_FONTS, draw: drawBasic('vinice'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-vinice.webp' } },
        mokrad: { name: 'Základní · Mokřad', fonts: BASIC_FONTS, draw: drawBasic('mokrad'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-mokrad.webp' } },
        skaly: { name: 'Základní · Skalní město', fonts: BASIC_FONTS, draw: drawBasic('skaly'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-skaly.webp' } },
        jeskyne: { name: 'Základní · Jeskyně', fonts: BASIC_FONTS, draw: drawBasic('jeskyne'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-jeskyne.webp' } },
        dest: { name: 'Základní · Déšť', fonts: BASIC_FONTS, draw: drawBasic('dest'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-dest.webp' } },
        duha: { name: 'Základní · Duha', fonts: BASIC_FONTS, draw: drawBasic('duha'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-duha.webp' } },
        mlha: { name: 'Základní · Mlha', fonts: BASIC_FONTS, draw: drawBasic('mlha'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-mlha.webp' } },
        svitani: { name: 'Základní · Svítání', fonts: BASIC_FONTS, draw: drawBasic('svitani'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-svitani.webp' } },
        soumrak: { name: 'Základní · Soumrak', fonts: BASIC_FONTS, draw: drawBasic('soumrak'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-soumrak.webp' } },
        jaro: { name: 'Základní · Jaro', fonts: BASIC_FONTS, draw: drawBasic('jaro'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-jaro.webp' } },
        leto: { name: 'Základní · Léto', fonts: BASIC_FONTS, draw: drawBasic('leto'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-leto.webp' } },
        podzim: { name: 'Základní · Podzim', fonts: BASIC_FONTS, draw: drawBasic('podzim'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-podzim.webp' } },
        zima: { name: 'Základní · Zima', fonts: BASIC_FONTS, draw: drawBasic('zima'), assets: { logo: 'icons/logo.webp', bg: 'icons/karty/zaklad-zima.webp' } },
        noviny: {
            name: 'Mimořádné vydání', fonts: ['oldStd', 'oldStdBold', 'oldStdItalic', 'oswald', 'fraktur', 'bebas', 'playfair', 'playfairItalic', 'abril'], draw: drawNews,
            assets: { logo: 'icons/logo.webp' },
            prep: (A) => { A.logoGray = grayFull(A.logo, 1.2); A.topicGray = grayFull(A.topic, 1.3); A.bodyGray = grayFull(A.body, 1.15, 0.92); A.eyesGray = grayFull(A.eyes, 1.15, 0.92); }
        }
    });
})(typeof self !== 'undefined' ? self : this);
