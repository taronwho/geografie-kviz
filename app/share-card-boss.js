// Obrázek výsledku souboje s Bossem týdne ke sdílení (část share-card.js, kind 'boss'; docs/sovicka/68-pohyb-otazky.md, oddíl „Sdílený
// výsledek Bosse týdne“): 1080 × 1350 (4 : 5) jako obrazovka výsledku (boss.js resultHtml), jen zjednodušená. Pozadí je aréna bosse jako
// na obrazovce, nahoře logo a týden, pod tím obrázek bosse (u výhry poražený, jinak podle stupně) a verdikt (BOSS PORAŽEN, Vítězství!,
// „Kapitán Mudrlant padl!“; u prohry pokus, Boss odolal a zbývající životy), hláška bosse v bublině, lišta životů, dlaždice Poškození,
// Správně a Srdce, u výhry emblém s titulem, dole jméno hráče a adresa hry. Bez tlačítek, společné lišty a XP. Vstup skládá boss.js
// shareCard, barvy bosse (--boss, --boss-2) se čtou z CSS třídy boss-theme-<id>. Kreslí jen obrázky z vlastního původu (icons/…).
// share-card.js volá create(h) se svými pomocníky a render(input) při kind 'boss'. Čistá část (model, rozložení, řádky): tests/share-card.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantShareCardBoss = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // h = { root, PAD, FONT, COLORS, roundRect, fitFont, drawContained, loadImage, logoSrc, shortUrl, formatDay } ze share-card.js
    const create = (h) => {
        const { root, PAD, FONT, COLORS, roundRect, fitFont, drawContained, loadImage, logoSrc, shortUrl, formatDay } = h;
        // Výšky bloků; obrázek bosse (hero) roste s volným místem až na heroMax (prohra bez emblému, krátká hláška)
        const BOSS_CARD = { width: 1080, height: 1350, top: 160, hero: 360, heroMax: 440, tail: 30, bubblePad: 26, gap: 28, hp: 46, hpGap: 18, tiles: 132, emblemGap: 24, emblem: 112 };
        // Písmo hlášky a věty pod verdiktem: největší, se kterým se text vejde do tří řádků
        const BOSS_LINE_SIZES = [40, 36, 32];
        const BOSS_DETAIL_SIZES = [38, 34, 30];
        const BOSS_MAX_LINES = 3;
        const lineHeight = (size) => Math.round(size * 1.25);
        // Rozložení (čistá část): bloky pod sebou uprostřed místa mezi hlavičkou a jménem hráče (bez jména patou); lines = řádky hlášky.
        // Polovina volného místa (nejvýš do heroMax) zvětší obrázek bosse, zbytek se rozdělí nad a pod bloky.
        const bossLayout = ({ won = false, lines = 1, lineSize = BOSS_LINE_SIZES[0], name = false } = {}) => {
            const C = BOSS_CARD;
            const footer = C.height - PAD - 76;
            const nameBase = footer - 28;
            const bottom = name ? nameBase - 50 : footer - 30;
            const bubble = lines > 0 ? 2 * C.bubblePad + lines * lineHeight(lineSize) : 0;
            const rest = (bubble ? C.tail + bubble : 0) + C.gap + C.hp + C.hpGap + C.tiles + (won ? C.emblemGap + C.emblem : 0);
            const heroSize = C.hero + Math.max(0, Math.min(C.heroMax - C.hero, Math.round((bottom - C.top - C.hero - rest) / 2)));
            let y = C.top + Math.max(0, Math.round((bottom - C.top - heroSize - rest) / 2));
            const block = (h, after) => { const box = { y, h }; y += h + after; return box; };
            const hero = block(heroSize, bubble ? C.tail : C.gap);
            const bubbleBox = bubble ? block(bubble, C.gap) : null;
            const hp = block(C.hp, C.hpGap);
            const tiles = block(C.tiles, won ? C.emblemGap : 0);
            const emblem = won ? block(C.emblem, 0) : null;
            const last = emblem || tiles;
            return { hero, bubble: bubbleBox, hp, tiles, emblem, name: name ? nameBase : null, footer, bottom, end: last.y + last.h };
        };
        const BOSS_ID = /^[a-z]{1,20}$/;
        const ART_NAME = /^[a-z0-9-]{1,40}$/;
        const topicImage = (name) => (ART_NAME.test(String(name || '')) ? `icons/topics/${name}.webp` : '');
        const count = (value, max) => Math.max(0, Math.min(max, Math.floor(Number(value) || 0)));
        // input = boss.js shareCard: { kind: 'boss', boss, won, kicker, headline, detail, line, name, hp, max, damage, correct, answered, hearts,
        // heartsMax, title, art, emblem, arena, weekText, day, robe, url, appName }
        const bossModel = (input) => {
            const won = Boolean(input.won);
            const max = Math.max(1, count(input.max, 100000)) || 1;
            const hp = won ? 0 : Math.min(max, count(input.hp, max));
            const heartsMax = Math.max(1, Math.min(6, count(input.heartsMax, 6) || 3));
            const hearts = Math.min(heartsMax, count(input.hearts, heartsMax));
            const title = won ? String(input.title || '') : '';
            return {
                kind: 'boss', appName: String(input.appName || 'Mudrlant'), boss: BOSS_ID.test(String(input.boss || '')) ? input.boss : '', won,
                kicker: String(input.kicker || (won ? 'Boss poražen' : 'Boss týdne')).toUpperCase(),
                headline: String(input.headline || (won ? 'Vítězství!' : 'Boss odolal')),
                detail: String(input.detail || ''), line: String(input.line || ''),
                hp, max, percent: Math.round(100 * hp / max),
                stats: [
                    { label: 'Poškození', value: String(count(input.damage, 100000)) },
                    { label: 'Správně', value: `${count(input.correct, 99)}/${count(input.answered, 99)}` },
                    { label: 'Srdce', hearts, heartsMax }
                ],
                title, emblem: title ? topicImage(input.emblem) : '', art: topicImage(input.art), arena: topicImage(input.arena),
                date: String(input.weekText || '') || formatDay(input.day), name: String(input.name || '').trim().slice(0, 30),
                logo: logoSrc(input.robe), footer: input.url ? `Zahraj si taky: ${shortUrl(input.url)}` : ''
            };
        };
        // Slova do řádků (bez dělení slov); jednopísmenná předložka a spojka zůstane se slovem za ní, znak % s číslem před ním
        const wrapWords = (text, measure, maxWidth) => {
            const words = [];
            String(text || '').split(/\s+/).filter(Boolean).forEach(word => {
                const last = words.length - 1;
                if (last >= 0 && (/^[a-zA-ZáčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]$/.test(words[last]) || /^%/.test(word))) words[last] = `${words[last]}\u00a0${word}`;
                else words.push(word);
            });
            const lines = [];
            let current = '';
            for (const word of words) {
                const next = current ? `${current} ${word}` : word;
                if (current && measure(next) > maxWidth) { lines.push(current); current = word; } else current = next;
            }
            if (current) lines.push(current);
            return lines;
        };
        // Největší písmo ze sizes, se kterým se text vejde do maxLines řádků (jinak nejmenší): { size, lines }
        const fitLines = (text, measureAt, sizes, maxWidth, maxLines) => {
            let best = { size: sizes[sizes.length - 1], lines: [] };
            for (const size of sizes) {
                best = { size, lines: wrapWords(text, (part) => measureAt(part, size), maxWidth) };
                if (best.lines.length <= maxLines) break;
            }
            return best;
        };
        const rgba = (c, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
        const BOSS_COLORS = { main: [251, 113, 133], dark: [76, 12, 35] };
        // Barvy bosse z CSS (src/input.css .boss-theme-<id>: --boss a --boss-2 jako „R G B“), jinak výchozí růžová
        const bossColors = (id) => {
            try {
                const doc = root.document;
                const probe = doc.createElement('div');
                probe.className = `boss-arena boss-theme-${id}`;
                probe.hidden = true;
                doc.body.appendChild(probe);
                const style = root.getComputedStyle(probe);
                const read = (name) => { const parts = style.getPropertyValue(name).trim().split(/\s+/).map(Number); return parts.length === 3 && parts.every(Number.isFinite) ? parts : null; };
                const colors = { main: read('--boss') || BOSS_COLORS.main, dark: read('--boss-2') || BOSS_COLORS.dark };
                probe.remove();
                return colors;
            } catch (error) { return BOSS_COLORS; }
        };
        // Proložení písmen (kde ho plátno umí)
        const spacing = (ctx, px) => { if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`; };
        // Srdce jako na obrazovce (boss.js HEART_PATH, 24 × 24) do čtverce size s levým horním rohem (x, y)
        const heartPath = (ctx, x, y, size) => {
            const s = size / 24;
            const p = (px, py) => [x + px * s, y + py * s];
            ctx.beginPath();
            ctx.moveTo(...p(12, 21));
            ctx.bezierCurveTo(...p(12, 21), ...p(4.5, 16.4), ...p(2.4, 11.8));
            ctx.bezierCurveTo(...p(0.9, 8.4), ...p(2.9, 4.5), ...p(6.6, 4.5));
            ctx.bezierCurveTo(...p(8.7, 4.5), ...p(10.2, 5.7), ...p(12, 7.7));
            ctx.bezierCurveTo(...p(13.8, 5.7), ...p(15.3, 4.5), ...p(17.4, 4.5));
            ctx.bezierCurveTo(...p(21.1, 4.5), ...p(23.1, 8.4), ...p(21.6, 11.8));
            ctx.bezierCurveTo(...p(19.5, 16.4), ...p(12, 21), ...p(12, 21));
            ctx.closePath();
        };
        // Čtyřcípá hvězdička (✦ nad poraženým bossem)
        const sparkle = (ctx, x, y, r) => {
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const angle = -Math.PI / 2 + i * Math.PI / 4;
                const radius = i % 2 ? r * 0.32 : r;
                ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
            }
            ctx.closePath();
            ctx.fill();
        };
        // Obrázek přes celou plochu jako object-fit: cover
        const drawCover = (ctx, image, x, y, w, h) => {
            const scale = Math.max(w / image.width, h / image.height) || 1;
            const sw = w / scale;
            const sh = h / scale;
            ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
        };
        // Konfety výhry (jako .boss-confetti, jen stojí): [x, y, natočení, barva]; jen nahoře pod hlavičkou a po krajích, ne přes text
        const CONFETTI = [[150, 186, 30, '#f43f5e'], [352, 150, -40, '#a3e635'], [505, 158, 22, '#fde68a'], [626, 196, -16, '#c084fc'], [735, 150, 38, '#fb923c'],
            [852, 182, -30, '#34d399'], [970, 156, 18, '#fbbf24'], [1046, 330, -12, '#f472b6'], [1040, 560, 26, '#60a5fa'], [36, 300, -24, '#fbbf24'], [30, 560, 40, '#facc15'], [1050, 760, -20, '#38bdf8']];
        const drawBoss = (canvas, model, images, colors) => {
            const { width: W, height: H } = BOSS_CARD;
            const ctx = canvas.getContext('2d');
            const measureAt = (weight) => (text, size) => { ctx.font = `${weight} ${size}px ${FONT}`; return ctx.measureText(text).width; };
            const bubbleText = model.line ? fitLines(model.line, measureAt(700), BOSS_LINE_SIZES, W - 2 * PAD - 72, BOSS_MAX_LINES) : { size: BOSS_LINE_SIZES[0], lines: [] };
            const L = bossLayout({ won: model.won, lines: bubbleText.lines.length, lineSize: bubbleText.size, name: Boolean(model.name) });

            // Pozadí jako .boss-arena: přechod barvy bosse do tmavé, záře bosse zespodu, reflektor shora, ztmavené okraje; přes ně obrázek arény (70 %)
            ctx.fillStyle = '#120a10';
            ctx.fillRect(0, 0, W, H);
            const base = ctx.createLinearGradient(0, 0, 0, H);
            base.addColorStop(0, rgba(colors.dark));
            base.addColorStop(0.58, '#1b0e17');
            base.addColorStop(1, '#0b0609');
            ctx.fillStyle = base;
            ctx.fillRect(0, 0, W, H);
            if (images.arena) {
                ctx.save();
                ctx.globalAlpha = 0.7;
                drawCover(ctx, images.arena, 0, 0, W, H);
                ctx.restore();
            }
            const glow = ctx.createRadialGradient(W / 2, H * 1.12, 0, W / 2, H * 1.12, W * 0.8);
            glow.addColorStop(0, rgba(colors.main, 0.38));
            glow.addColorStop(0.7, rgba(colors.main, 0));
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, W, H);
            const spot = ctx.createRadialGradient(W / 2, -H * 0.06, 0, W / 2, -H * 0.06, W * 0.62);
            spot.addColorStop(0, 'rgba(255, 238, 204, 0.3)');
            spot.addColorStop(0.72, 'rgba(255, 238, 204, 0)');
            ctx.fillStyle = spot;
            ctx.fillRect(0, 0, W, H);
            // Čitelnost hlavičky a paty i na světlejší aréně
            const shadeTop = ctx.createLinearGradient(0, 0, 0, 260);
            shadeTop.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
            shadeTop.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = shadeTop;
            ctx.fillRect(0, 0, W, 260);
            const shadeBottom = ctx.createLinearGradient(0, H - 340, 0, H);
            shadeBottom.addColorStop(0, 'rgba(0, 0, 0, 0)');
            shadeBottom.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
            ctx.fillStyle = shadeBottom;
            ctx.fillRect(0, H - 340, W, 340);
            if (model.won) {
                CONFETTI.forEach(([x, y, angle, color]) => {
                    ctx.save();
                    ctx.translate(x, y);
                    ctx.rotate(angle * Math.PI / 180);
                    ctx.fillStyle = color;
                    ctx.globalAlpha = 0.9;
                    roundRect(ctx, -11, -18, 22, 36, 5);
                    ctx.fill();
                    ctx.restore();
                });
            }

            ctx.textBaseline = 'alphabetic';
            // Hlavička: logo, název hry, týden
            if (images.logo) ctx.drawImage(images.logo, PAD - 6, PAD - 14, 84, 84 * (images.logo.height / images.logo.width || 1));
            ctx.fillStyle = COLORS.cream;
            ctx.textAlign = 'left';
            ctx.font = `900 60px ${FONT}`;
            ctx.fillText(model.appName, PAD + 92, PAD + 52);
            if (model.date) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.textAlign = 'right';
                fitFont(ctx, model.date, 700, 40, W - 2 * PAD - 420, 28);
                ctx.fillText(model.date, W - PAD, PAD + 48);
            }

            // Boss vlevo: záře v barvě bosse, stín na zemi, obrázek (u výhry hvězdičky nad hlavou)
            const box = L.hero.h;
            const px = PAD - 16;
            const py = L.hero.y;
            const cx = px + box / 2;
            const cy = py + box / 2;
            const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, box * 0.46);
            halo.addColorStop(0, rgba(colors.main, 0.55));
            halo.addColorStop(0.62, rgba(colors.main, 0.18));
            halo.addColorStop(1, rgba(colors.main, 0));
            ctx.fillStyle = halo;
            ctx.fillRect(px, py, box, box);
            ctx.save();
            ctx.translate(cx, py + box * 0.92);
            ctx.scale(1, 0.16 / 0.76);
            const floor = ctx.createRadialGradient(0, 0, 0, 0, 0, box * 0.38);
            floor.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
            floor.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = floor;
            ctx.fillRect(-box * 0.38, -box * 0.38, box * 0.76, box * 0.76);
            ctx.restore();
            if (images.art) {
                ctx.save();
                ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
                ctx.shadowBlur = 20;
                ctx.shadowOffsetY = 12;
                drawContained(ctx, images.art, cx, cy, box);
                ctx.restore();
            }
            if (model.won) {
                ctx.save();
                ctx.fillStyle = '#fde047';
                ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
                ctx.shadowBlur = 18;
                [[-0.36, 0.16, 26], [0.16, 0.06, 22], [-0.07, 0, 18]].forEach(([dx, dy, r]) => sparkle(ctx, cx + dx * box, py + dy * box + 24, r));
                ctx.restore();
            }

            // Verdikt vpravo od bosse, svisle uprostřed obrázku
            const tx = px + box + 26;
            const tw = W - PAD - tx;
            spacing(ctx, 4);
            const kickerSize = fitFont(ctx, model.kicker, 900, 32, tw, 20);
            spacing(ctx, 0);
            const headlineSize = fitFont(ctx, model.headline, 900, 124, tw, 56);
            const detail = model.detail ? fitLines(model.detail, measureAt(700), BOSS_DETAIL_SIZES, tw, BOSS_MAX_LINES) : { size: BOSS_DETAIL_SIZES[0], lines: [] };
            const kickerBase = kickerSize * 0.78;
            const headlineBase = kickerBase + 22 + headlineSize * 0.76;
            const detailBase = headlineBase + 26 + detail.size * 0.95;
            const blockH = (detail.lines.length ? detailBase + (detail.lines.length - 1) * lineHeight(detail.size) + detail.size * 0.25 : headlineBase + headlineSize * 0.2);
            const top = cy - blockH / 2;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#f5dc93';
            spacing(ctx, 4);
            ctx.font = `900 ${kickerSize}px ${FONT}`;
            ctx.fillText(model.kicker, tx, top + kickerBase);
            spacing(ctx, 0);
            ctx.font = `900 ${headlineSize}px ${FONT}`;
            const hy = top + headlineBase;
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
            ctx.shadowOffsetY = 5;
            ctx.shadowBlur = 6;
            if (model.won) {
                const gold = ctx.createLinearGradient(0, hy - headlineSize * 0.76, 0, hy);
                gold.addColorStop(0, '#fff7c2');
                gold.addColorStop(0.55, '#fbbf24');
                gold.addColorStop(1, '#d97706');
                ctx.fillStyle = gold;
                ctx.fillText(model.headline, tx, hy);
                ctx.shadowColor = 'rgba(250, 204, 21, 0.6)';
                ctx.shadowOffsetY = 0;
                ctx.shadowBlur = 28;
            } else ctx.fillStyle = '#ffffff';
            ctx.fillText(model.headline, tx, hy);
            ctx.restore();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.font = `700 ${detail.size}px ${FONT}`;
            detail.lines.forEach((line, index) => ctx.fillText(line, tx, top + detailBase + index * lineHeight(detail.size)));

            // Hláška bosse v bílé bublině s ocáskem k bossovi
            if (L.bubble) {
                const b = L.bubble;
                ctx.save();
                ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
                ctx.shadowBlur = 24;
                ctx.shadowOffsetY = 8;
                ctx.fillStyle = '#ffffff';
                roundRect(ctx, PAD, b.y, W - 2 * PAD, b.h, 34);
                ctx.fill();
                ctx.restore();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(cx - 26, b.y + 2);
                ctx.lineTo(cx, b.y - 22);
                ctx.lineTo(cx + 26, b.y + 2);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#212326';
                ctx.textAlign = 'left';
                ctx.font = `700 ${bubbleText.size}px ${FONT}`;
                bubbleText.lines.forEach((line, index) => ctx.fillText(line, PAD + 36, b.y + BOSS_CARD.bubblePad + index * lineHeight(bubbleText.size) + bubbleText.size * 0.93));
            }

            // Lišta životů: tmavá dráha, výplň podle zbývajících životů, ❤ životy / maximum
            const bar = L.hp;
            const bw = W - 2 * PAD;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            roundRect(ctx, PAD, bar.y, bw, bar.h, bar.h / 2);
            ctx.fill();
            if (model.hp > 0) {
                const fw = Math.max(bar.h, bw * model.hp / model.max);
                const fill = ctx.createLinearGradient(PAD, 0, PAD + bw, 0);
                fill.addColorStop(0, '#be123c');
                fill.addColorStop(0.6, '#f43f5e');
                fill.addColorStop(1, '#fb923c');
                ctx.fillStyle = fill;
                roundRect(ctx, PAD, bar.y, fw, bar.h, bar.h / 2);
                ctx.fill();
                const gloss = ctx.createLinearGradient(0, bar.y, 0, bar.y + bar.h);
                gloss.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
                gloss.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = gloss;
                roundRect(ctx, PAD, bar.y, fw, bar.h, bar.h / 2);
                ctx.fill();
            }
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.lineWidth = 2;
            roundRect(ctx, PAD, bar.y, bw, bar.h, bar.h / 2);
            ctx.stroke();
            const hpText = `${model.hp} / ${model.max}`;
            ctx.font = `900 30px ${FONT}`;
            const hpWidth = 30 + 10 + ctx.measureText(hpText).width;
            const hx = W / 2 - hpWidth / 2;
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
            ctx.shadowBlur = 4;
            ctx.shadowOffsetY = 1;
            ctx.fillStyle = '#ffffff';
            heartPath(ctx, hx, bar.y + bar.h / 2 - 15, 30);
            ctx.fill();
            ctx.textAlign = 'left';
            ctx.fillText(hpText, hx + 40, bar.y + bar.h / 2 + 11);
            ctx.restore();

            // Tři dlaždice: Poškození, Správně, Srdce
            const gap = 20;
            const tileW = (bw - 2 * gap) / 3;
            const tile = L.tiles;
            model.stats.forEach((stat, index) => {
                const x = PAD + index * (tileW + gap);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
                roundRect(ctx, x, tile.y, tileW, tile.h, 28);
                ctx.fill();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.textAlign = 'center';
                ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
                spacing(ctx, 3);
                fitFont(ctx, stat.label.toUpperCase(), 900, 25, tileW - 24, 18);
                ctx.fillText(stat.label.toUpperCase(), x + tileW / 2, tile.y + 44);
                spacing(ctx, 0);
                if (stat.heartsMax) {
                    const size = 46;
                    const step = size + 6;
                    const total = stat.heartsMax;
                    const left = x + tileW / 2 - (total * step - 6) / 2;
                    for (let i = 0; i < total; i++) {
                        heartPath(ctx, left + i * step, tile.y + 66, size);
                        if (i < stat.hearts) {
                            ctx.save();
                            ctx.shadowColor = 'rgba(244, 63, 94, 0.8)';
                            ctx.shadowBlur = 10;
                            ctx.fillStyle = '#f43f5e';
                            ctx.fill();
                            ctx.restore();
                            ctx.strokeStyle = '#fff1f2';
                            ctx.lineWidth = 2;
                        } else {
                            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
                            ctx.lineWidth = 3.5;
                        }
                        ctx.stroke();
                    }
                } else {
                    ctx.fillStyle = '#ffffff';
                    fitFont(ctx, stat.value, 900, 60, tileW - 24, 32);
                    ctx.fillText(stat.value, x + tileW / 2, tile.y + 110);
                }
            });

            // Výhra: zlatá karta s emblémem (portrét bosse v kulatém rámu v barvě bosse) a titulem
            if (L.emblem && model.title) {
                const e = L.emblem;
                ctx.save();
                ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
                ctx.shadowBlur = 20;
                ctx.shadowOffsetY = 8;
                const goldCard = ctx.createLinearGradient(PAD, e.y, PAD + bw, e.y + e.h);
                goldCard.addColorStop(0, '#efc55c');
                goldCard.addColorStop(1, '#d69725');
                ctx.fillStyle = goldCard;
                roundRect(ctx, PAD, e.y, bw, e.h, 32);
                ctx.fill();
                ctx.restore();
                ctx.strokeStyle = '#f5dc93';
                ctx.lineWidth = 4;
                roundRect(ctx, PAD, e.y, bw, e.h, 32);
                ctx.stroke();
                const r = 44;
                const ex = PAD + 26 + r;
                const ey = e.y + e.h / 2;
                ctx.fillStyle = '#fde68a';
                ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#b9771b';
                ctx.lineWidth = 3;
                ctx.stroke();
                const inner = r * 0.84;
                ctx.save();
                ctx.beginPath(); ctx.arc(ex, ey, inner, 0, Math.PI * 2); ctx.clip();
                const face = ctx.createLinearGradient(ex - inner, ey - inner, ex + inner * 0.4, ey + inner);
                face.addColorStop(0, rgba(colors.main));
                face.addColorStop(1, rgba(colors.dark));
                ctx.fillStyle = face;
                ctx.fillRect(ex - inner, ey - inner, inner * 2, inner * 2);
                if (images.emblem) {
                    // Jako emblém v aplikaci (medalHtml): obrázek zvětšený 1,5× kolem bodu ve 22 % výšky (obličej)
                    const d = inner * 2;
                    ctx.drawImage(images.emblem, ex - d * 0.75, ey - inner - d * 0.11, d * 1.5, d * 1.5);
                }
                ctx.restore();
                const textX = ex + r + 24;
                const textW = PAD + bw - 28 - textX;
                ctx.textAlign = 'left';
                ctx.fillStyle = 'rgba(59, 30, 10, 0.8)';
                spacing(ctx, 3);
                fitFont(ctx, 'EMBLÉM A TITUL', 900, 24, textW, 18);
                ctx.fillText('EMBLÉM A TITUL', textX, e.y + 44);
                spacing(ctx, 0);
                ctx.fillStyle = '#3b1e0a';
                fitFont(ctx, model.title, 900, 42, textW, 24);
                ctx.fillText(model.title, textX, e.y + 90);
            }

            // Jméno hráče a pata: kde se dá hrát
            ctx.textAlign = 'center';
            if (L.name) {
                ctx.save();
                ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
                ctx.shadowBlur = 8;
                ctx.fillStyle = '#ffffff';
                fitFont(ctx, model.name, 800, 40, W - 2 * PAD, 24);
                ctx.fillText(model.name, W / 2, L.name);
                ctx.restore();
            }
            if (model.footer) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                roundRect(ctx, PAD - 16, L.footer, W - 2 * PAD + 32, 92, 30);
                ctx.fill();
                ctx.fillStyle = COLORS.cream;
                fitFont(ctx, model.footer, 700, 36, W - 2 * PAD - 20);
                ctx.fillText(model.footer, W / 2, L.footer + 58);
            }
            return L;
        };

        // Nakreslí kartu (plátno 1080 × 1350); dataset říká, které obrázky se opravdu nakreslily (kontrola v testech)
        const render = async (input) => {
            const model = bossModel(input);
            const load = (src) => (src ? loadImage(src) : Promise.resolve(null));
            const [logo, art, arena, emblem] = await Promise.all([load(model.logo), load(model.art), load(model.arena), load(model.emblem)]);
            const canvas = root.document.createElement('canvas');
            canvas.width = BOSS_CARD.width;
            canvas.height = BOSS_CARD.height;
            drawBoss(canvas, model, { logo, art, arena, emblem }, bossColors(model.boss));
            canvas.dataset.art = art ? model.art : '';
            canvas.dataset.arena = arena ? model.arena : '';
            canvas.dataset.emblem = emblem ? model.emblem : '';
            return canvas;
        };
        return { BOSS_CARD, BOSS_LINE_SIZES, BOSS_DETAIL_SIZES, BOSS_MAX_LINES, bossModel, bossLayout, wrapWords, fitLines, render };
    };
    return { create };
});
