// Foťák Hnízda (docs/SOVICKA.md oddíl 22): hezký obrázek tvora ve scéně na sdílení, bez serveru. Plátno 1080 × 1350 (4 : 5):
// dřevěný rámeček Mudrlanta, scéna hnízda (nebo Vánočního krmítka) podle denní doby výřezem jako na obrazovce (object-cover, poloha
// 50 % 60 %, pozadí 1080 × 1912), výzdoba na svých pozicích, tvor ve šťastném výrazu (nohy v 60 % výšky scény, velikost podle fáze
// jako .hn-spot a .hn-scale v src/input.css), přední okraj mechu přes nohy, pod scénou pergamen se jménem, druhem, fází a barvou,
// v rohu Mudrlant a logo. Kreslí se jen obrázky ze stejného původu (plátno se nezamkne), CSP nevadí (plátno a blob:). Sdílí se jako
// soubor přes navigator.share({ files }), kde to prohlížeč umí, jinak se PNG stáhne. layout() je čistá funkce (tests/nest-novinky.test.js).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPhoto = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const W = 1080;
    const H = 1350;
    const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
    // Pozadí scén Hnízda (icons/hnizdo/hnizdo-*.webp, krmitko-*.webp)
    const BG = { w: 1080, h: 1912 };
    // Pozice výzdoby v obrázku pozadí (x, y, šířka, výška; podíl 0–1) pro hnízdo v dubu a Vánoční krmítko. Okraje dutiny (krmítka)
    // mimo tvora (box tvora je uprostřed, nohy v 60 %) a mimo ovládání scény (rohy obrazovky); nest-ui.js je bere odsud.
    const DECO_AT = {
        nest: {
            nahore: [0.25, 0.335, 0.5, 0.08],
            vlevo: [0.075, 0.43, 0.15, 0.085],
            vpravo: [0.775, 0.43, 0.15, 0.085],
            'mech-l': [0.2, 0.57, 0.11, 0.05],
            'mech-r': [0.69, 0.57, 0.11, 0.05]
        },
        krmitko: {
            nahore: [0.25, 0.425, 0.5, 0.08],
            vlevo: [0.04, 0.5, 0.15, 0.085],
            vpravo: [0.81, 0.5, 0.15, 0.085],
            'mech-l': [0.2, 0.655, 0.11, 0.05],
            'mech-r': [0.69, 0.655, 0.11, 0.05]
        }
    };
    // Přední okraj ptačího hnízda v krmítku (stejně jako nest-ui.js KRM_FRONT, pixely pozadí)
    const KRM_FRONT = [330, 1029, 776, 1223];
    const COLORS = { wood: '#5a3a1f', woodDark: '#3a2716', woodLight: '#8a5f36', paper: '#f6ead2', ink: '#3a2716', ink2: '#6b4f35', gold: '#e2b236' };

    // Rozvržení (čisté, bez plátna): kam se kreslí scéna, výřez pozadí, box tvora, výzdoba a texty
    const layout = (model) => {
        const pad = 48;
        const scene = { x: pad, y: pad, w: W - 2 * pad, h: W - 2 * pad };
        // object-cover s polohou 50 % 60 %: pozadí se zvětší tak, aby pokrylo scénu, a posune
        const k = Math.max(scene.w / BG.w, scene.h / BG.h);
        const bw = BG.w * k;
        const bh = BG.h * k;
        const bx = scene.x + (scene.w - bw) * 0.5;
        const by = scene.y + (scene.h - bh) * 0.6;
        const map = ([x, y, w, h]) => ({ x: bx + x * bw, y: by + y * bh, w: w * bw, h: h * bh });
        const place = model.place === 'krmitko' ? 'krmitko' : 'nest';
        // Box tvora: v hnízdě 62 % výšky scény od 5,4 %, v krmítku 52,7 % od 13,62 % (malý ptáček); nohy v 88 % boxu, velikost fáze od nohou
        const boxH = scene.h * (place === 'krmitko' ? 0.527 : 0.62);
        const top = scene.y + scene.h * (place === 'krmitko' ? 0.1362 : 0.054);
        const scale = Math.max(0.3, Math.min(1, Number(model.scale) || 1));
        const size = boxH * scale;
        const feet = top + boxH * 0.88;
        const sink = Math.max(0, Number(model.sink) || 0) * size;
        const creature = { x: scene.x + scene.w / 2 - size / 2, y: feet - size * 0.88 + sink, w: size, h: size };
        const decos = (model.decos || []).filter(d => DECO_AT[place][d.slot]).map(d => ({ ...d, ...map(DECO_AT[place][d.slot]) }));
        const front = place === 'krmitko'
            ? { ...map([KRM_FRONT[0] / BG.w, KRM_FRONT[1] / BG.h, (KRM_FRONT[2] - KRM_FRONT[0]) / BG.w, (KRM_FRONT[3] - KRM_FRONT[1]) / BG.h]), src: KRM_FRONT }
            : (([fx, fy, fw, fh]) => ({ ...map([fx, fy, fw, fh]), src: [fx * BG.w, fy * BG.h, fw * BG.w, fh * BG.h] }))(Array.isArray(model.frontAt) && model.frontAt.length === 4 ? model.frontAt : [0.3, 0.585, 0.4, 0.06]);
        const caption = { x: pad, y: scene.y + scene.h + 28, w: W - 2 * pad, h: H - (scene.y + scene.h + 28) - pad };
        return { W, H, pad, scene, bg: { x: bx, y: by, w: bw, h: bh }, creature, decos, front, caption, place };
    };

    const loadImage = (src) => new Promise(resolve => {
        if (!src || !root.Image) { resolve(null); return; }
        const image = new root.Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
    });
    const roundRect = (ctx, x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    };
    // Text do šířky: zmenší písmo až na min, pak zalomí na dva řádky (nikdy se nezkracuje třemi tečkami)
    const fitLines = (ctx, text, weight, size, maxWidth, min) => {
        let current = size;
        ctx.font = `${weight} ${current}px ${FONT}`;
        while (ctx.measureText(text).width > maxWidth && current > min) { current -= 2; ctx.font = `${weight} ${current}px ${FONT}`; }
        if (ctx.measureText(text).width <= maxWidth) return { lines: [text], size: current };
        const words = String(text).split(' ');
        const lines = [''];
        for (const word of words) {
            const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
            if (ctx.measureText(next).width > maxWidth && lines[lines.length - 1]) lines.push(word);
            else lines[lines.length - 1] = next;
        }
        return { lines, size: current };
    };

    // Jemný třpyt třpytivé barvy, vzoru a Měsíční sovy (na obrazovce .hn-spark v nest-album.js): pět čtyřcípých jiskřiček na stejných
    // místech jako ve scéně (podíl obrázku tvora: x, y, šířka), zlatavé, u Měsíční stříbřitě modrobílé
    const SHINE_AT = [[0.30, 0.28, 0.09], [0.60, 0.40, 0.07], [0.40, 0.58, 0.06], [0.66, 0.66, 0.08], [0.24, 0.46, 0.05]];
    const SHINE_COLORS = { gold: ['rgba(255, 251, 230, 1)', 'rgba(255, 236, 160, 0.9)', 'rgba(255, 214, 110, 0)'], moon: ['rgba(255, 255, 255, 1)', 'rgba(150, 192, 255, 0.95)', 'rgba(110, 160, 255, 0)'] };
    const shine = (ctx, box, kind) => {
        const [c0, c1, c2] = SHINE_COLORS[kind] || SHINE_COLORS.gold;
        ctx.save();
        for (const [x, y, s] of SHINE_AT) {
            const r = (box.w * s) / 2;
            const cx = box.x + x * box.w + r;
            const cy = box.y + y * box.h + r;
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, c0);
            g.addColorStop(0.35, c1);
            g.addColorStop(0.72, c2);
            ctx.fillStyle = g;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
                const a = (k * Math.PI) / 4 - Math.PI / 2;
                const rr = k % 2 ? r * 0.28 : r;
                ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    };
    // Prskavka (Nest.SPARKLER; na obrazovce animovaná, nest-album.js): na fotce záře na hrotu a pár statických jisker do všech stran.
    // Hrot [x, y] v podílu obrázku tvora, velikost jako box .hn-prsk (34 % obrázku); úhly a délky pevné, ať je fotka pokaždé stejná.
    const SPARK_RAYS = [[-8, 0.92], [22, 0.62], [47, 0.85], [76, 0.55], [101, 0.8], [133, 0.66], [158, 0.9], [187, 0.6], [214, 0.84], [242, 0.7], [268, 0.95], [297, 0.58], [322, 0.8]];
    const sparkler = (ctx, box, [x, y]) => {
        const cx = box.x + x * box.w;
        const cy = box.y + y * box.h;
        const r = box.w * 0.17;
        ctx.save();
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 0.42);
        glow.addColorStop(0, 'rgba(255, 253, 240, 1)');
        glow.addColorStop(0.24, 'rgba(255, 232, 160, 0.95)');
        glow.addColorStop(0.56, 'rgba(255, 196, 92, 0.5)');
        glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.42, 0, 2 * Math.PI);
        ctx.fill();
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(255, 200, 90, 0.9)';
        ctx.shadowBlur = r * 0.08;
        SPARK_RAYS.forEach(([deg, len], i) => {
            const a = deg * Math.PI / 180;
            const from = r * (0.3 + 0.25 * len);
            const to = r * len;
            const line = ctx.createLinearGradient(cx + Math.cos(a) * from, cy + Math.sin(a) * from, cx + Math.cos(a) * to, cy + Math.sin(a) * to);
            line.addColorStop(0, 'rgba(255, 214, 110, 0)');
            line.addColorStop(1, i % 3 === 1 ? '#ffffff' : '#ffd86b');
            ctx.strokeStyle = line;
            ctx.lineWidth = Math.max(1.5, r * 0.035);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from);
            ctx.lineTo(cx + Math.cos(a) * to, cy + Math.sin(a) * to);
            ctx.stroke();
        });
        ctx.restore();
    };

    const draw = (canvas, model, images) => {
        const ctx = canvas.getContext('2d');
        const L = layout(model);
        // Dřevěný rámeček (Hnízdo je les): tmavé dřevo s jemnými letokruhy
        const wood = ctx.createLinearGradient(0, 0, W, H);
        wood.addColorStop(0, COLORS.woodLight);
        wood.addColorStop(0.5, COLORS.wood);
        wood.addColorStop(1, COLORS.woodDark);
        ctx.fillStyle = wood;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255, 230, 190, 0.07)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(W / 2, H * 1.4, 260 + i * 70, 120 + i * 60, 0, Math.PI, 2 * Math.PI); ctx.stroke(); }
        // Scéna v rámu se stínem
        const { scene } = L;
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#1e293b';
        roundRect(ctx, scene.x, scene.y, scene.w, scene.h, 40);
        ctx.fill();
        ctx.restore();
        ctx.save();
        roundRect(ctx, scene.x, scene.y, scene.w, scene.h, 40);
        ctx.clip();
        if (images.bg) ctx.drawImage(images.bg, L.bg.x, L.bg.y, L.bg.w, L.bg.h);
        // Výzdoba za tvorem (vepsaná do své pozice se zachovaným poměrem stran, jako object-contain na obrazovce)
        for (const d of L.decos) {
            const image = images.decos[d.slot];
            if (!image) continue;
            const k = Math.min(d.w / (image.naturalWidth || d.w), d.h / (image.naturalHeight || d.h));
            const w = (image.naturalWidth || d.w) * k;
            const h = (image.naturalHeight || d.h) * k;
            ctx.drawImage(image, d.x + (d.w - w) / 2, d.y + (d.h - h) / 2, w, h);
        }
        // Tvor (tělo a šťastné oči) nebo vejce; jemný stín pod nohama
        const c = L.creature;
        ctx.fillStyle = 'rgba(20, 12, 4, 0.28)';
        ctx.beginPath();
        ctx.ellipse(c.x + c.w / 2, c.y + c.h * 0.88, c.w * 0.26, c.w * 0.05, 0, 0, 2 * Math.PI);
        ctx.fill();
        if (images.body) ctx.drawImage(images.body, c.x, c.y, c.w, c.h);
        if (images.eyes) ctx.drawImage(images.eyes, c.x, c.y, c.w, c.h);
        if (images.body && model.shine) shine(ctx, c, model.shine);
        if (images.body && model.sparkler) sparkler(ctx, c, model.sparkler);
        // Přední okraj mechu (hnízdo: pruh pozadí s měkkým horním okrajem) nebo hnízda v krmítku (vlastní vrstva) přes nohy
        if (L.place === 'krmitko') {
            if (images.front) ctx.drawImage(images.front, L.front.x, L.front.y, L.front.w, L.front.h);
        } else if (images.bg && root.document) {
            const strip = root.document.createElement('canvas');
            strip.width = Math.max(1, Math.round(L.front.w));
            strip.height = Math.max(1, Math.round(L.front.h));
            const sctx = strip.getContext('2d');
            const [sx, sy, sw, sh] = L.front.src;
            sctx.drawImage(images.bg, sx, sy, sw, sh, 0, 0, strip.width, strip.height);
            sctx.globalCompositeOperation = 'destination-in';
            const fade = sctx.createLinearGradient(0, 0, 0, strip.height);
            fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
            fade.addColorStop(0.45, 'rgba(0, 0, 0, 1)');
            sctx.fillStyle = fade;
            sctx.fillRect(0, 0, strip.width, strip.height);
            ctx.drawImage(strip, L.front.x, L.front.y, L.front.w, L.front.h);
        }
        ctx.restore();
        // Světlá linka rámu kolem scény
        ctx.strokeStyle = 'rgba(255, 240, 210, 0.55)';
        ctx.lineWidth = 4;
        roundRect(ctx, scene.x, scene.y, scene.w, scene.h, 40);
        ctx.stroke();
        // Pergamen s texty
        const cap = L.caption;
        ctx.fillStyle = COLORS.paper;
        roundRect(ctx, cap.x, cap.y, cap.w, cap.h, 32);
        ctx.fill();
        const mascot = 150;
        const textX = cap.x + 36;
        const textW = cap.w - 72 - mascot;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = COLORS.ink;
        const name = fitLines(ctx, String(model.name || ''), 900, 64, textW, 40);
        let y = cap.y + 18 + name.size;
        ctx.font = `900 ${name.size}px ${FONT}`;
        for (const line of name.lines.slice(0, 2)) { ctx.fillText(line, textX, y); y += name.size * 1.05; }
        ctx.fillStyle = COLORS.ink2;
        for (const text of (model.lines || []).slice(0, 2)) {
            const fit = fitLines(ctx, String(text), 700, 32, textW, 24);
            ctx.font = `700 ${fit.size}px ${FONT}`;
            for (const line of fit.lines.slice(0, 2)) { y += 4; ctx.fillText(line, textX, y); y += fit.size * 1.12; }
        }
        // Barva dospělého tvora: kolečko se vzorkem
        if (model.color && model.color.hex) {
            ctx.fillStyle = model.color.hex;
            ctx.beginPath();
            ctx.arc(textX + 16, Math.min(y + 14, cap.y + cap.h - 30), 14, 0, 2 * Math.PI);
            ctx.fill();
        }
        // Mudrlant v rohu pergamenu a podpis hry
        if (images.mascot) ctx.drawImage(images.mascot, cap.x + cap.w - mascot - 20, cap.y + cap.h - mascot - 14, mascot, mascot);
        ctx.fillStyle = COLORS.ink2;
        ctx.font = `800 26px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(String(model.footer || 'Mudrlant · Hnízdo'), cap.x + cap.w - mascot - 32, cap.y + cap.h - 26);
        ctx.textAlign = 'left';
        if (images.logo) ctx.drawImage(images.logo, scene.x + 22, scene.y + 22, 92, 92);
        return L;
    };

    // Plátno s fotkou; model: { place, bg, body, eyes, front, scale, sink, sparkler, decos: [{ slot, src }], name, lines, color, mascot, logo, footer }
    const render = async (model) => {
        const decoList = (model.decos || []).filter(d => d && d.src);
        const [bg, body, eyes, front, mascot, logo, ...decoImages] = await Promise.all([
            loadImage(model.bg), loadImage(model.body), loadImage(model.eyes), loadImage(model.front), loadImage(model.mascot), loadImage(model.logo),
            ...decoList.map(d => loadImage(d.src))
        ]);
        const decos = {};
        decoList.forEach((d, i) => { decos[d.slot] = decoImages[i]; });
        const canvas = root.document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        draw(canvas, model, { bg, body, eyes, front, mascot, logo, decos });
        // Co se opravdu nakreslilo (kontrola v testech; obrázek, který se nenačetl, na fotce prostě chybí)
        canvas.dataset.bg = bg ? model.bg : '';
        canvas.dataset.body = body ? model.body : '';
        canvas.dataset.decos = String(Object.values(decos).filter(Boolean).length);
        canvas.dataset.sparkler = body && model.sparkler ? '1' : '';
        canvas.dataset.shine = body && model.shine ? model.shine : '';
        return canvas;
    };
    const toBlob = (canvas) => new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('PNG se nepodařilo vytvořit'))), 'image/png'));
    const fileName = (name, day) => `mudrlant-hnizdo-${String(name || 'tvor').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tvor'}${day ? `-${day}` : ''}.png`;
    // Připravená fotka: { blob, file, url } (url pro náhled v okně; po zavření okna revoke)
    const prepare = async (model, name) => {
        const canvas = await render(model);
        const blob = await toBlob(canvas);
        let file = null;
        try { file = new root.File([blob], name, { type: 'image/png' }); } catch (error) { file = null; }
        return { blob, file, name, url: root.URL.createObjectURL(blob), width: canvas.width, height: canvas.height, drawn: { ...canvas.dataset } };
    };
    const download = (photo) => {
        const link = root.document.createElement('a');
        link.href = photo.url;
        link.download = photo.name;
        root.document.body.appendChild(link);
        link.click();
        link.remove();
    };
    // Sdílení: soubor přes systémové sdílení (canShare), jinak stažení; vrací 'shared', 'aborted', 'downloaded' nebo 'failed'
    const share = async (photo, { title = '', text = '' } = {}) => {
        const nav = root.navigator;
        const files = photo.file ? [photo.file] : null;
        if (files && nav && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files })) {
            try {
                await nav.share({ files, ...(title ? { title } : {}), ...(text ? { text } : {}) });
                return 'shared';
            } catch (error) {
                if (error && error.name === 'AbortError') return 'aborted';
            }
        }
        try { download(photo); return 'downloaded'; } catch (error) { return 'failed'; }
    };
    return { W, H, BG, DECO_AT, KRM_FRONT, layout, render, prepare, share, download, fileName };
});
