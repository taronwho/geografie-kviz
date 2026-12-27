// Obrázek Přehled dne ke sdílení (část share-card.js, kind 'den'; docs/sovicka/145-prehled-dne.md): 1080 × 1920 (9 : 16, příběhy).
// Nahoře scéna hráčova Hnízda s jeho tvorem a Mudrlantem a nadpis, pod ní list papíru s řádkem pro každou hru dne: obrázek hry, název,
// kresba výsledku (čtverečky, články řetězu, nápovědy, lišta), výsledek slovy a vpravo moje místo mezi hráči. Bez odpovědí a bez jmen.
// Vstup skládá prehled-dne-ui.js: { kind: 'den', view (MudrlantPrehledDne.overview), scene, creature, robe, pose, url, appName }.
// share-card.js volá create(h) se svými pomocníky a render(input). Čistá část layout(): tests/prehled-dne.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantShareCardDen = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const W = 1080;
    const H = 1920;
    const SHEET = 640; // horní okraj listu s výsledky
    const FOOT = 116; // pata s adresou hry
    const HEAD = 150; // stupně vítězů na listu
    const MARGIN = 44;
    const GAP = 12;
    const ROW_MAX = 116;
    const ROW_MIN = 70;
    // Rozložení řádků (čistá část): všechny se vejdou mezi stupně vítězů a patu, při málo hrách jsou vyšší a na střed
    const layout = (n, medals = true) => {
        const top = SHEET + (medals ? HEAD : 40);
        const bottom = H - FOOT - 18;
        const count = Math.max(1, n);
        const h = Math.max(ROW_MIN, Math.min(ROW_MAX, Math.floor((bottom - top - GAP * (count - 1)) / count)));
        const used = h * count + GAP * (count - 1);
        const y = top + Math.max(0, Math.round((bottom - top - used) / 2));
        return { top, bottom, h, rows: Array.from({ length: n }, (_, i) => y + i * (h + GAP)) };
    };
    const INK = '#4a1626';
    const SOFT = '#8a6a5c';
    const OK = '#22a06b';
    const KO = '#e2647c';
    const NO = '#dccfbf';
    const MEDALS = [null, ['#f7cf5e', '#c98a1a', '#5a3700'], ['#e3e9f0', '#94a3b8', '#334155'], ['#f0b184', '#b8703a', '#5a2d0c']];

    const create = (h) => {
        const { root, roundRect, drawContained, loadImage, owlSrc, logoSrc, shortUrl, brandColors, linkArt, paintLinks } = h;
        // Písmo karet Baloo 2 (nest-card.js loadFonts), bez něj systémové
        const FAMILY = '"Baloo 2", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
        const font = (ctx, size, weight = 800) => { ctx.font = `${weight} ${size}px ${FAMILY}`; };
        const fit = (ctx, text, size, max, weight = 800, min = 18) => { let now = size; font(ctx, now, weight); while (now > min && ctx.measureText(text).width > max) { now -= 1; font(ctx, now, weight); } return now; };
        const fillRound = (ctx, x, y, w, hh, r, color) => { ctx.fillStyle = color; roundRect(ctx, x, y, w, hh, Math.min(r, w / 2, hh / 2)); ctx.fill(); };

        const drawMedal = (ctx, cx, cy, r, medal, text) => {
            const [light, dark, ink] = MEDALS[medal] || ['#fffaf0', '#cbb9a4', INK];
            ctx.save();
            ctx.shadowColor = 'rgba(74, 22, 38, 0.28)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 4;
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fillStyle = dark; ctx.fill();
            ctx.restore();
            const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
            g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, light); g.addColorStop(1, light);
            ctx.beginPath(); ctx.arc(cx, cy, r * 0.86, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill();
            ctx.fillStyle = ink;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            fit(ctx, text, Math.round(r * 1.12), r * 1.5);
            ctx.fillText(text, cx, cy + r * 0.1);
            ctx.textBaseline = 'alphabetic';
        };
        // Kresba výsledku do pruhu [x, y (střed), šířka, výška]
        const drawVis = (ctx, vis, x, cy, w, hh, colors, links) => {
            if (!vis) return;
            const tone = (cell) => (cell === 'ok' ? OK : cell === 'ko' ? KO : NO);
            if (vis.kind === 'cells') {
                const n = vis.cells.length;
                const gap = n > 10 ? 4 : 6;
                const size = Math.min(hh, (w - gap * (n - 1)) / Math.max(n, 1));
                // Špatná odpověď je dutý čtvereček, ať se od správné liší i bez barvy
                vis.cells.forEach((cell, i) => {
                    const cx = x + i * (size + gap);
                    if (cell !== 'ko') { fillRound(ctx, cx, cy - size / 2, size, size, size * 0.28, tone(cell)); return; }
                    const line = Math.max(3, size * 0.16);
                    ctx.strokeStyle = KO; ctx.lineWidth = line;
                    roundRect(ctx, cx + line / 2, cy - size / 2 + line / 2, size - line, size - line, size * 0.24); ctx.stroke();
                });
            } else if (vis.kind === 'links') {
                // Malované články jako v Řetězovce (share-card.js paintLinks); bez obrázků kroužky
                if (links) paintLinks(ctx, vis.cells, links, x - 2, Math.min(w, hh * 11), cy + 1);
                else vis.cells.forEach((cell, i) => fillRound(ctx, x + i * (hh + 6), cy - hh / 2, hh, hh, hh / 2, cell === 'done' ? '#d99a1f' : cell === 'rescued' ? '#94a3b8' : cell === 'broken' ? KO : NO));
            } else if (vis.kind === 'clues') {
                const gap = 6;
                const size = Math.min(hh, (w - gap * (vis.n - 1)) / vis.n);
                for (let i = 0; i < vis.n; i++) {
                    const at = i + 1 === vis.at;
                    fillRound(ctx, x + i * (size + gap), cy - size / 2, size, size, size / 2, at ? (vis.won ? OK : KO) : i + 1 < vis.at ? '#b9a3d8' : NO);
                }
            } else if (vis.kind === 'bar') {
                const bar = hh * 0.62;
                fillRound(ctx, x, cy - bar / 2, w, bar, bar / 2, NO);
                const fill = Math.max(vis.part > 0 ? bar : 0, w * Math.min(1, vis.part));
                if (fill) fillRound(ctx, x, cy - bar / 2, fill, bar, bar / 2, vis.tone === 'boss' ? KO : vis.tone === 'won' ? '#e0a32a' : OK);
            } else if (vis.kind === 'scale') {
                // Váha: vahadlo nakloněné podle odchylky (5 % a víc = nejvíc), uprostřed opěra
                const mid = x + w * 0.36;
                const tilt = Math.min(1, vis.dev / 0.05) * 0.2 * (vis.dev > 0.002 ? 1 : 0);
                const arm = w * 0.34;
                ctx.save();
                ctx.fillStyle = colors.bottom;
                ctx.beginPath(); ctx.moveTo(mid, cy - 1); ctx.lineTo(mid - 13, cy + hh * 0.52); ctx.lineTo(mid + 13, cy + hh * 0.52); ctx.closePath(); ctx.fill();
                ctx.translate(mid, cy - 2);
                ctx.rotate(tilt);
                fillRound(ctx, -arm, -4, 2 * arm, 8, 4, vis.dev <= 0.02 ? OK : '#d99a1f');
                fillRound(ctx, -arm, -hh * 0.52, 30, hh * 0.42, 6, '#d99a1f');
                fillRound(ctx, arm - 30, -hh * 0.52, 30, hh * 0.42, 6, '#d99a1f');
                ctx.restore();
            }
        };
        const drawRow = (ctx, row, y, rowH, icon, colors, { compared = true, links = null } = {}) => {
            const x = MARGIN;
            const w = W - 2 * MARGIN;
            const cy = y + rowH / 2;
            ctx.save();
            ctx.shadowColor = 'rgba(74, 22, 38, 0.14)';
            ctx.shadowBlur = 12;
            ctx.shadowOffsetY = 4;
            fillRound(ctx, x, y, w, rowH, 26, '#ffffff');
            ctx.restore();
            const box = Math.min(rowH - 12, 88);
            if (icon) drawContained(ctx, icon, x + 14 + box / 2, cy, box);
            const left = x + 14 + 88 + 16;
            ctx.textAlign = 'left';
            ctx.fillStyle = INK;
            const size = fit(ctx, row.title, rowH > 88 ? 37 : 33, 330);
            const visH = rowH > 88 ? 27 : 22;
            ctx.fillText(row.title, left, row.vis ? cy - 5 : cy + size * 0.33);
            drawVis(ctx, row.vis, left, cy + visH / 2 + 11, 318, visH, colors, links);
            // Výsledek slovy
            const right = compared ? x + 700 : x + w - 32; // bez srovnání výsledek až u kraje
            ctx.textAlign = 'right';
            ctx.fillStyle = INK;
            fit(ctx, row.result, rowH > 88 ? 38 : 34, 225);
            ctx.fillText(row.result, right, row.sub ? cy + 3 : cy + 12);
            if (row.sub) { ctx.fillStyle = SOFT; fit(ctx, row.sub, rowH > 88 ? 26 : 24, 225, 600); ctx.fillText(row.sub, right, cy + (rowH > 88 ? 34 : 30)); }
            // Srovnání s ostatními
            const cx = x + 730;
            const cw = w - 730 - 22;
            const cmp = row.cmp;
            if (!cmp && !compared) return;
            ctx.fillStyle = '#eadfce';
            ctx.fillRect(cx - 8, y + 16, 2, rowH - 32);
            // Hra bez pořadí (Dnešní otázky) nebo pořadí, které se nepodařilo načíst
            if (!cmp) {
                ctx.fillStyle = SOFT; ctx.textAlign = 'center';
                font(ctx, 25, 600);
                ctx.fillText('bez pořadí', cx + cw / 2 + 6, cy + 9);
                return;
            }
            if (cmp.kind === 'solo') {
                ctx.fillStyle = SOFT; ctx.textAlign = 'center';
                font(ctx, 25, 600);
                ctx.fillText('zatím jediný', cx + cw / 2 + 6, cy - 4); ctx.fillText('výsledek', cx + cw / 2 + 6, cy + 25);
                return;
            }
            const track = cy + rowH * 0.27;
            const tx = cx + 12;
            const tw = cw - 14;
            if (cmp.kind === 'rank') {
                const r = Math.min(31, rowH * 0.3);
                drawMedal(ctx, tx + r, cy - rowH * 0.13, r, row.medal, `${cmp.rank}.`);
                ctx.textAlign = 'left'; ctx.fillStyle = INK;
                const label = `místo z ${cmp.total}`;
                fit(ctx, label, 29, tw - 2 * r - 12, 700);
                ctx.fillText(label, tx + 2 * r + 12, cy - rowH * 0.13 + 10);
            } else {
                ctx.textAlign = 'left'; ctx.fillStyle = INK;
                fit(ctx, `${cmp.got} z ${cmp.total}`, 33, tw, 800);
                ctx.fillText(`${cmp.got} z ${cmp.total}`, tx, cy + 1);
                const own = ctx.measureText(`${cmp.got} z ${cmp.total} `).width;
                ctx.fillStyle = SOFT; fit(ctx, cmp.word, 25, tw - own - 4, 600);
                ctx.fillText(cmp.word, tx + own + 4, cy + 1);
            }
            // Lišta pole hráčů: vpravo první, jezdec = moje místo; u podílu kolik hráčů to zvládlo
            fillRound(ctx, tx, track - 5, tw, 10, 5, NO);
            if (cmp.kind === 'rank') {
                const g = ctx.createLinearGradient(tx, 0, tx + tw, 0);
                g.addColorStop(0, '#f3d9a4'); g.addColorStop(1, '#e0a32a');
                const px = tx + 9 + (tw - 18) * row.place;
                fillRound(ctx, tx, track - 5, Math.max(10, px - tx), 10, 5, g);
                ctx.beginPath(); ctx.arc(px, track, 11, 0, 2 * Math.PI); ctx.fillStyle = colors.top; ctx.fill();
                ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
            } else if (row.place > 0) fillRound(ctx, tx, track - 5, Math.max(10, tw * row.place), 10, 5, '#b9a3d8');
        };
        const drawHero = (ctx, images, view, colors, layoutScene) => {
            const g = ctx.createLinearGradient(0, 0, 0, SHEET + 60);
            g.addColorStop(0, colors.top); g.addColorStop(1, colors.bottom);
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, SHEET + 60);
            const ground = SHEET - 58; // kde stojí nohy
            if (images.scene) {
                const k = W / images.scene.width;
                const sh = images.scene.height * k;
                ctx.drawImage(images.scene, 0, ground - sh * layoutScene.feet, W, sh);
            }
            // Závoj nahoře, ať je nadpis čitelný na každé scéně
            const veil = ctx.createLinearGradient(0, 0, 0, SHEET);
            veil.addColorStop(0, 'rgba(38, 10, 22, 0.78)'); veil.addColorStop(0.55, 'rgba(38, 10, 22, 0.42)'); veil.addColorStop(1, 'rgba(38, 10, 22, 0.02)');
            ctx.fillStyle = veil; ctx.fillRect(0, 0, W, SHEET + 60);
            const stand = (image, cx, size, feet, sink = 0) => {
                if (!image) return;
                ctx.save();
                ctx.fillStyle = 'rgba(20, 12, 4, 0.3)';
                ctx.beginPath(); ctx.ellipse(cx, ground, size * 0.27, size * 0.045, 0, 0, 2 * Math.PI); ctx.fill();
                ctx.restore();
                ctx.drawImage(image, cx - size / 2, ground - size * (feet - sink), size, size);
            };
            const both = images.creature && images.owl;
            stand(images.creature, both ? 345 : W / 2, 400 * layoutScene.scale, 0.88, layoutScene.sink);
            if (images.creature && images.eyes) { const size = 400 * layoutScene.scale; ctx.drawImage(images.eyes, (both ? 345 : W / 2) - size / 2, ground - size * (0.88 - layoutScene.sink), size, size); }
            stand(images.owl, both ? 760 : W / 2, 350, 0.95);
        };
        const drawTitle = (ctx, images, view, model) => {
            if (images.logo) drawContained(ctx, images.logo, 100, 96, 88);
            ctx.textAlign = 'left';
            ctx.fillStyle = '#ffffff';
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
            font(ctx, 40, 800); ctx.fillText(`Můj den s ${model.withName}`, images.logo ? 162 : 56, 88);
            ctx.fillStyle = '#fee2b0'; font(ctx, 33, 700); ctx.fillText(view.date, images.logo ? 162 : 56, 128);
            ctx.fillStyle = '#ffffff';
            const size = fit(ctx, view.headline, 104, W - 112);
            ctx.fillText(view.headline, 56, 168 + size * 0.72);
            ctx.restore();
        };
        // Stupně vítězů: tři medaile s počtem a věta
        const drawMedals = (ctx, view) => {
            const y = SHEET + 78;
            let x = MARGIN + 40;
            view.medals.forEach((n, i) => {
                ctx.globalAlpha = n ? 1 : 0.4;
                drawMedal(ctx, x, y, 38, i + 1, `${i + 1}.`);
                ctx.textAlign = 'left'; ctx.fillStyle = INK; font(ctx, 46, 800);
                ctx.fillText(`${n}×`, x + 50, y + 16);
                ctx.globalAlpha = 1;
                x += 178;
            });
            ctx.textAlign = 'right'; ctx.fillStyle = SOFT;
            const top = view.best;
            const line = top ? `Nejlépe ${top.title}` : view.summary;
            const width = W - MARGIN - x + 20;
            fit(ctx, line, 34, width, 700);
            ctx.fillText(line, W - MARGIN - 8, top ? y - 4 : y + 12);
            if (top) { ctx.fillStyle = INK; fit(ctx, top.cmpText, 38, width); ctx.fillText(top.cmpText, W - MARGIN - 8, y + 36); }
        };
        const model = (input) => ({
            withName: 'Mudrlantem', view: input.view, logo: logoSrc(input.robe), owl: owlSrc(input.pose || 'oslava', input.robe), scene: String(input.scene || ''),
            creature: input.creature && input.creature.art ? input.creature : null, footer: input.url ? `Zahraj si taky: ${shortUrl(input.url)}` : String(input.appName || '')
        });
        const render = async (input) => {
            const m = model(input);
            const Card = root.MudrlantNestCard;
            const [scene, creature, eyes, owl, logo, icons, links] = await Promise.all([
                m.scene ? loadImage(m.scene) : null, m.creature ? loadImage(m.creature.art) : null, m.creature && m.creature.eyes ? loadImage(m.creature.eyes) : null,
                loadImage(m.owl), loadImage(m.logo), Promise.all(m.view.rows.map(row => (row.art ? loadImage(row.art) : null))),
                linkArt && m.view.rows.some(row => row.vis && row.vis.kind === 'links') ? linkArt() : null,
                Card && Card.loadFonts ? Card.loadFonts(['fredoka']).catch(() => false) : null
            ]);
            const canvas = root.document.createElement('canvas');
            canvas.width = W; canvas.height = H;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            const colors = brandColors();
            const medals = m.view.compared;
            const box = layout(m.view.rows.length, medals);
            drawHero(ctx, { scene, creature, eyes, owl }, m.view, colors, { feet: input.feet || 0.6, scale: m.creature ? m.creature.scale || 1 : 1, sink: m.creature ? m.creature.sink || 0 : 0 });
            drawTitle(ctx, { logo }, m.view, m);
            // List papíru
            ctx.save();
            ctx.shadowColor = 'rgba(38, 10, 22, 0.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = -6;
            fillRound(ctx, 0, SHEET, W, H - SHEET + 60, 52, '#fdf4e3');
            ctx.restore();
            if (medals) drawMedals(ctx, m.view);
            m.view.rows.forEach((row, i) => drawRow(ctx, row, box.rows[i], box.h, icons[i], colors, { compared: medals, links }));
            const foot = ctx.createLinearGradient(0, H - FOOT, 0, H);
            foot.addColorStop(0, colors.top); foot.addColorStop(1, colors.bottom);
            ctx.fillStyle = foot; ctx.fillRect(0, H - FOOT, W, FOOT);
            ctx.textAlign = 'center'; ctx.fillStyle = '#fee2b0';
            fit(ctx, m.footer, 40, W - 100, 700);
            ctx.fillText(m.footer, W / 2, H - FOOT / 2 + 14);
            canvas.dataset.scene = scene ? m.scene : '';
            canvas.dataset.creature = creature ? m.creature.art : '';
            canvas.dataset.icons = String(icons.filter(Boolean).length);
            canvas.dataset.links = links ? '1' : '';
            return canvas;
        };
        return { render, model, W, H };
    };
    return { create, layout, W, H, SHEET, FOOT };
});
