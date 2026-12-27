// Sdílení výsledků: text (navigator.share, jinak schránka) a obrázek PNG nakreslený na plátno (sova v barvě obleku hráče, skóre, mřížka
// otázek, datum a adresa hry). Obrázek se sdílí jako soubor přes navigator.share({ files }), kde to prohlížeč umí, jinak se stáhne.
// Plátno kreslí jen obrázky z vlastního původu (icons/…), takže není „zašpiněné“ a jde z něj vyrobit PNG. Používá ho Kvíz dne,
// výsledek dnešní otázky, vyhraná výzva, Bleskovka a Přežití, diplom za mistrovství tématu, umístění ve skončeném turnaji a výsledek souboje
// s Bossem týdne (app.js). Čistá část (rozložení karty, názvy obrázků, text) se testuje v tests/share-card.test.js.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantShareCard = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const SIZE = 1080;
    const PAD = 72;
    const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
    const ROBES = ['vinova', 'zelena', 'modra', 'ruzova', 'fialova', 'cerna', 'zlata', 'bila'];
    const POSES = ['vitez', 'oslava', 'radost', 'premysleni', 'smutek', 'prohra', 'serie', 'vitej', 'vyzva'];
    // Barvy aplikace: zlatá (gold-300), krémová (cream), správně / špatně (emerald-400, rose-400)
    const COLORS = { gold: '#efc55c', cream: '#fee2b0', right: '#34d399', wrong: '#fb7185', empty: 'rgba(255,255,255,0.22)' };
    // Výchozí vínové téma (brand-600 a brand-900 v src/input.css), když se barvy tématu nedají přečíst
    const BRAND = { top: 'rgb(159, 50, 86)', bottom: 'rgb(92, 26, 47)' };
    // Pruh scény hry nahoře (docs/sovicka/68-pohyb-otazky.md, oddíl „Sdílený obrázek se scénou“): scény z úvodů her (icons/uvody, 960 × 407).
    // Karta se scénou je 1080 × 1350 (4 : 5 jako diplom): hlavička stejná, pod ní scéna, zbytek karty o SCENE_SHIFT níž beze změny.
    // Neznámá scéna nebo obrázek, který se nenačte: čtvercová karta bez scény.
    const SCENES = ['bleskovka', 'preziti', 'kviz-dne'];
    const SCENE_SHIFT = 270;
    const SCENE_BOX = { x: 56, y: 166, width: 968, height: 290, radius: 34, focus: 0.35 };

    // --- Text ---
    // Jedno sdílení textu pro celou aplikaci: systémové sdílení, při jeho nedostupnosti (nebo chybě) zkopírování do schránky s hláškou.
    // Vrací 'shared', 'aborted' (hráč sdílení zavřel), 'copied' nebo 'failed'.
    const shareText = async ({ title = '', text = '', url = '' }, { toast = () => {}, copied = 'Zkopírováno do schránky', failed = 'Sdílení se nepodařilo', clipboardText = '' } = {}) => {
        const nav = root.navigator;
        if (nav && typeof nav.share === 'function') {
            try {
                await nav.share({ ...(title ? { title } : {}), text, ...(url ? { url } : {}) });
                return 'shared';
            } catch (error) {
                if (error && error.name === 'AbortError') return 'aborted';
                // jiná chyba (prohlížeč sdílení odmítl): zkusí se schránka
            }
        }
        try {
            await nav.clipboard.writeText(clipboardText || [text, url].filter(Boolean).join('\n'));
            toast(copied);
            return 'copied';
        } catch (error) {
            toast(failed);
            return 'failed';
        }
    };

    // --- Obrázek: čistá část ---
    const robeOf = (robe) => (ROBES.includes(robe) ? robe : 'vinova');
    const suffix = (robe) => (robeOf(robe) === 'vinova' ? '' : `-${robeOf(robe)}`);
    // Sova v barvě obleku (předpřipravené varianty, scripts/owl-robes.py) a logo
    const owlSrc = (pose, robe) => `icons/topics/sova-${POSES.includes(pose) ? pose : 'radost'}${suffix(robe)}.webp`;
    const logoSrc = (robe) => `icons/logo${suffix(robe)}.webp`;
    // „8. 11. 2026“
    const formatDay = (day) => { const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || '')); return match ? `${Number(match[3])}. ${Number(match[2])}. ${match[1]}` : ''; };
    // Adresa bez https:// a koncového lomítka (na obrázku se nedá klepnout, má se dát přečíst)
    const shortUrl = (url) => String(url || '').replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\/(index\.html)?$/, '');
    // Mřížka otázek: čtverce v jedné řadě (do 10), jinak ve dvou; velikost tak, aby se vešly do šířky karty
    const gridLayout = (count, width = SIZE - 2 * PAD) => {
        if (!count) return null;
        const rows = count > 10 ? 2 : 1;
        const perRow = Math.ceil(count / rows);
        const gap = 14;
        const size = Math.min(80, Math.floor((width - gap * (perRow - 1)) / perRow));
        return { rows, perRow, gap, size, width: perRow * size + (perRow - 1) * gap, height: rows * size + (rows - 1) * gap };
    };
    // Řetězovka: malované články jako v aplikaci (chain-ui.js stripHtml): velký zepředu, tenký z boku a oba prasklé. Přebarvení podle stavu je
    // matice 3 × 3 pro barvy obrázku (jako filtry ret-oko-* v src/input.css, filtr plátna neumí každý prohlížeč), null = beze změny
    const LINK_ART = { ring: 'icons/retez/celem.webp', bar: 'icons/retez/bokem.webp', broken: 'icons/retez/prasknuty.webp', brokenBar: 'icons/retez/bokem-prasknuty.webp' };
    const LINK_TINT = {
        done: null, broken: null,
        rescued: [-0.27, 0.49, 0.84, 0.43, 0.74, -0.12, -0.31, 1.61, -0.26],
        todo: [0.13, 0.44, 0.045, 0.13, 0.44, 0.045, 0.13, 0.44, 0.045]
    };
    const LINK_ROW = 132;
    // Co se na kartu nakreslí: input = { kicker, headline, detail, note, grid (true/false/null po otázkách nebo null), day, robe, pose, url, appName,
    // scene (jedna ze SCENES, jinak bez scény), links (Řetězovka: stavy článků LINK_TINT, místo čtverců mřížky se nakreslí řetěz) }
    const cardModel = (input) => ({
        appName: String(input.appName || 'Mudrlant'),
        kicker: String(input.kicker || '').toUpperCase(),
        headline: String(input.headline || ''),
        detail: String(input.detail || ''),
        note: String(input.note || ''),
        date: formatDay(input.day),
        grid: Array.isArray(input.grid) && input.grid.length ? input.grid.map(bit => (bit === true ? 'right' : bit === false ? 'wrong' : 'empty')) : null,
        layout: gridLayout(Array.isArray(input.grid) ? input.grid.length : 0),
        links: Array.isArray(input.links) && input.links.length > 1 && input.links.length <= 10 && input.links.every(state => state in LINK_TINT) ? input.links.slice() : null,
        owl: owlSrc(input.pose, input.robe),
        logo: logoSrc(input.robe),
        url: shortUrl(input.url),
        footer: input.url ? `Zahraj si taky: ${shortUrl(input.url)}` : '',
        scene: SCENES.includes(input.scene) ? `icons/uvody/${input.scene}.webp` : ''
    });
    const fileName = (kind, day) => `mudrlant-${String(kind || 'vysledek').replace(/[^a-z0-9-]/g, '')}${day ? `-${day}` : ''}.png`;

    // --- Obrázek: kreslení (jen v prohlížeči) ---
    // Sova ve vlastní barvě obleku (robe-color.js) se před kreslením přebarví z vínové (ROBES vlastní barvu nezná, takže adresa je vínová)
    const loadImage = (src) => new Promise(resolve => {
        const image = new root.Image();
        image.decoding = 'async';
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        const tinted = root.MudrlantRobeColor && root.MudrlantRobeColor.forShare ? root.MudrlantRobeColor.forShare(src) : Promise.resolve(src);
        tinted.then(url => { image.src = url || src; }, () => { image.src = src; });
    });
    // Barvy tématu hráče (data-theme na <html>, proměnné --brand-600 a --brand-900)
    const brandColors = () => {
        try {
            const style = root.getComputedStyle(root.document.documentElement);
            const read = (name) => { const value = style.getPropertyValue(name).trim(); return /^\d{1,3}\s+\d{1,3}\s+\d{1,3}$/.test(value) ? `rgb(${value.split(/\s+/).join(', ')})` : null; };
            return { top: read('--brand-600') || BRAND.top, bottom: read('--brand-900') || BRAND.bottom };
        } catch (error) { return BRAND; }
    };
    const roundRect = (ctx, x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    };
    // Písmo se zmenší, dokud se text nevejde do šířky
    const fitFont = (ctx, text, weight, size, maxWidth, min = 24) => {
        let current = size;
        ctx.font = `${weight} ${current}px ${FONT}`;
        while (current > min && ctx.measureText(text).width > maxWidth) {
            current -= 4;
            ctx.font = `${weight} ${current}px ${FONT}`;
        }
        return current;
    };
    // Scéna jako object-fit: cover s polohou focus (35 % výšky jako .hra-hero: celá čepice Mudrlanta), v zaobleném rámečku
    const drawScene = (ctx, image) => {
        const { x, y, width, height, radius, focus } = SCENE_BOX;
        const scale = Math.max(width / image.width, height / image.height) || 1;
        const sw = width / scale;
        const sh = height / scale;
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = COLORS.cream;
        roundRect(ctx, x - 6, y - 6, width + 12, height + 12, radius + 6);
        ctx.fill();
        ctx.restore();
        ctx.save();
        roundRect(ctx, x, y, width, height, radius);
        ctx.clip();
        ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) * focus, sw, sh, x, y, width, height);
        ctx.restore();
    };
    // Obrázek článku přebarvený podle stavu (plátno, nebo původní obrázek)
    const tintLink = (image, state) => {
        const m = LINK_TINT[state];
        if (!m) return image;
        const canvas = root.document.createElement('canvas');
        canvas.width = image.naturalWidth || image.width;
        canvas.height = image.naturalHeight || image.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = pixels.data;
        for (let i = 0; i < d.length; i += 4) {
            const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
            for (let c = 0; c < 3; c++) d[i + c] = m[c * 3] * r + m[c * 3 + 1] * g + m[c * 3 + 2] * b;
        }
        ctx.putImageData(pixels, 0, 0);
        return canvas;
    };
    // Řetěz sedmi článků v tmavém pásu (Řetězovka), provlečený jako v aplikaci: tenké články, přes ně velké, navrch bližší polovina tenkých
    // (i prasklých, stejně velkých a provlečených). art = { ring, bar, broken, brokenBar }, null = nenačetly se, zůstane jen text
    const paintLinks = (ctx, links, art, x0, width, cy) => {
        const unit = width / ((links.length - 1) * 25 + 40);
        const center = (i) => x0 + unit * (20 + 25 * i);
        const put = (image, i, w, h, dx = 0) => ctx.drawImage(image, center(i) + unit * (dx - w / 2), cy - unit * h / 2, unit * w, unit * h);
        const painted = links.map((state, i) => (state === 'broken' ? (i % 2 ? art.brokenBar : art.broken) : tintLink(i % 2 ? art.bar : art.ring, state)));
        const bars = () => links.forEach((state, i) => { if (i % 2) put(painted[i], i, 44, state === 'broken' ? 44 * 87 / 176 : 44 / 5); });
        bars();
        links.forEach((state, i) => {
            if (i % 2) return;
            if (state === 'broken') put(painted[i], i, 40 * 187 / 160, 40 * 98 / 160, 20 * 27 / 160);
            else put(painted[i], i, 40, 40 * 102 / 160);
        });
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0 - 12, cy, width + 24, unit * 20);
        ctx.clip();
        bars();
        ctx.restore();
    };
    const drawLinks = (ctx, links, top, art) => {
        if (!art) return;
        const x0 = PAD - 16;
        const width = SIZE - 2 * PAD + 32;
        ctx.fillStyle = 'rgba(28, 10, 6, 0.55)';
        roundRect(ctx, x0, top, width, LINK_ROW, 40);
        ctx.fill();
        paintLinks(ctx, links, art, x0 + 12, width - 24, top + LINK_ROW / 2);
    };
    // Všechny čtyři obrázky článků, null = některý se nenačetl (řetěz se pak nekreslí)
    const loadLinkArt = async () => {
        const parts = await Promise.all(Object.values(LINK_ART).map(loadImage));
        return parts.every(Boolean) ? Object.fromEntries(Object.keys(LINK_ART).map((name, i) => [name, parts[i]])) : null;
    };
    // Malovaný řetěz do plátna v okně (Přehled dne); bez obrázků zůstane plátno prázdné
    const paintChain = async (canvas, cells) => {
        const art = await loadLinkArt();
        if (art) paintLinks(canvas.getContext('2d'), cells, art, 2, canvas.width - 4, canvas.height / 2);
    };
    const draw = (canvas, model, images, colors) => {
        const ctx = canvas.getContext('2d');
        const H = canvas.height || SIZE;
        const shift = images.scene ? SCENE_SHIFT : 0;
        // Pozadí: přechod barvy tématu (jako karta výsledku v aplikaci) a jemné tečky jako pozadí aplikace
        const gradient = ctx.createLinearGradient(0, 0, SIZE, H);
        gradient.addColorStop(0, colors.top);
        gradient.addColorStop(1, colors.bottom);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, SIZE, H);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        for (let y = 18; y < H; y += 36) for (let x = 18; x < SIZE; x += 36) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
        // Záře za sovou
        const glow = ctx.createRadialGradient(290, 470 + shift, 40, 290, 470 + shift, 330);
        glow.addColorStop(0, 'rgba(239, 197, 92, 0.35)');
        glow.addColorStop(1, 'rgba(239, 197, 92, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 140 + shift, 640, 660);

        ctx.textBaseline = 'alphabetic';
        // Hlavička: logo, název hry, datum
        if (images.logo) ctx.drawImage(images.logo, PAD - 6, PAD - 14, 84, 84 * (images.logo.height / images.logo.width || 1));
        ctx.fillStyle = COLORS.cream;
        ctx.textAlign = 'left';
        ctx.font = `900 60px ${FONT}`;
        ctx.fillText(model.appName, PAD + 92, PAD + 52);
        if (model.date) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.textAlign = 'right';
            ctx.font = `700 40px ${FONT}`;
            ctx.fillText(model.date, SIZE - PAD, PAD + 48);
        }
        // Scéna hry pod hlavičkou, zbytek karty (sova, skóre, mřížka, poznámka) o SCENE_SHIFT níž
        if (images.scene) drawScene(ctx, images.scene);
        ctx.save();
        ctx.translate(0, shift);

        // Sova vlevo, skóre vpravo
        const owlBox = 440;
        if (images.owl) {
            const ratio = images.owl.width / images.owl.height || 1;
            const w = ratio >= 1 ? owlBox : owlBox * ratio;
            const h = ratio >= 1 ? owlBox / ratio : owlBox;
            ctx.drawImage(images.owl, PAD - 10 + (owlBox - w) / 2, 210 + (owlBox - h) / 2, w, h);
        }
        const textX = PAD + owlBox + 24;
        const textWidth = SIZE - PAD - textX;
        ctx.textAlign = 'left';
        ctx.fillStyle = COLORS.gold;
        fitFont(ctx, model.kicker, 900, 46, textWidth);
        ctx.fillText(model.kicker, textX, 330);
        ctx.fillStyle = '#ffffff';
        const headlineSize = fitFont(ctx, model.headline, 900, 200, textWidth, 60);
        ctx.fillText(model.headline, textX, 330 + 30 + headlineSize * 0.8);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        fitFont(ctx, model.detail, 700, 46, textWidth);
        ctx.fillText(model.detail, textX, 330 + 30 + headlineSize * 0.8 + 76);

        // Mřížka otázek pod tím, uprostřed
        let y = 700;
        if (model.links) {
            drawLinks(ctx, model.links, y - 24, images.links);
            y += LINK_ROW + 42;
        } else if (model.grid && model.layout) {
            const { perRow, gap, size, width } = model.layout;
            const left = (SIZE - width) / 2;
            model.grid.forEach((tone, index) => {
                const row = Math.floor(index / perRow);
                const col = index % perRow;
                ctx.fillStyle = COLORS[tone];
                roundRect(ctx, left + col * (size + gap), y + row * (size + gap), size, size, Math.round(size / 5));
                ctx.fill();
            });
            y += model.layout.height + 64;
        } else y += 40;
        if (model.note) {
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            fitFont(ctx, model.note, 700, 42, SIZE - 2 * PAD);
            ctx.fillText(model.note, SIZE / 2, y);
        }
        ctx.restore();

        // Pata: kde se dá hrát
        if (model.footer) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
            roundRect(ctx, PAD - 16, H - PAD - 76, SIZE - 2 * PAD + 32, 92, 30);
            ctx.fill();
            ctx.textAlign = 'center';
            ctx.fillStyle = COLORS.cream;
            fitFont(ctx, model.footer, 700, 36, SIZE - 2 * PAD - 20);
            ctx.fillText(model.footer, SIZE / 2, H - PAD - 18);
        }
    };
    // --- Diplom za mistrovství tématu (kind: 'diploma'): krémový list 1080 × 1350 (4 : 5) s rámem v barvě tématu, ikona tématu,
    // „Mistr zeměpisu“, jméno hráče, sova v barvě obleku, pečeť a datum ---
    const DIPLOMA = { width: 1080, height: 1350 };
    // Barvy témat (Tailwind 700 a 900 podle topic.color)
    const TOPIC_COLORS = {
        emerald: ['#047857', '#064e3b'], blue: ['#1d4ed8', '#1e3a8a'], amber: ['#b45309', '#78350f'], indigo: ['#4338ca', '#312e81'], lime: ['#4d7c0f', '#365314'],
        yellow: ['#a16207', '#713f12'], sky: ['#0369a1', '#0c4a6e'], violet: ['#6d28d9', '#4c1d95'], orange: ['#c2410c', '#7c2d12'], stone: ['#57534e', '#292524'], cyan: ['#0e7490', '#164e63'],
        pink: ['#be185d', '#831843'], teal: ['#0f766e', '#134e4a'], rose: ['#be123c', '#881337'], red: ['#b91c1c', '#7f1d1d'],
        fuchsia: ['#a21caf', '#701a75']
    };
    const TOPIC_ID = /^[a-z0-9-]{1,30}$/;
    // input = { kind: 'diploma', topic: { id, title, color }, title ('Mistr zeměpisu'), name, day, known (počet položek), robe, url, appName }
    const diplomaModel = (input) => {
        const topic = input.topic || {};
        const [main, dark] = TOPIC_COLORS[topic.color] || TOPIC_COLORS.emerald;
        return {
            kind: 'diploma', appName: String(input.appName || 'Mudrlant'), title: String(input.title || 'Mistr oboru'),
            name: String(input.name || '').trim().slice(0, 30) || 'Hráč Mudrlanta', topicTitle: String(topic.title || ''),
            detail: input.known ? `${Number(input.known).toLocaleString('cs-CZ')} poznaných položek` : 'Plné mistrovství tématu',
            date: formatDay(input.day), main, dark,
            icon: TOPIC_ID.test(String(topic.id || '')) ? `icons/topics/${topic.id}.webp` : null,
            owl: owlSrc('vitez', input.robe), logo: logoSrc(input.robe),
            footer: input.url ? shortUrl(input.url) : ''
        };
    };
    const star = (ctx, x, y, r) => {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const angle = -Math.PI / 2 + i * Math.PI / 5;
            const radius = i % 2 ? r * 0.45 : r;
            ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        }
        ctx.closePath();
        ctx.fill();
    };
    const drawDiploma = (canvas, model, images) => {
        const { width: W, height: H } = DIPLOMA;
        const ctx = canvas.getContext('2d');
        // List: krémový papír s jemným přechodem
        const paper = ctx.createLinearGradient(0, 0, 0, H);
        paper.addColorStop(0, '#fffaf0');
        paper.addColorStop(1, '#fbecc8');
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, W, H);
        // Rám: silný v barvě tématu, uvnitř tenký zlatý, v rozích zlaté kosočtverce
        ctx.lineJoin = 'round';
        ctx.strokeStyle = model.main;
        ctx.lineWidth = 26;
        roundRect(ctx, 34, 34, W - 68, H - 68, 36);
        ctx.stroke();
        ctx.strokeStyle = '#d69725';
        ctx.lineWidth = 6;
        roundRect(ctx, 66, 66, W - 132, H - 132, 24);
        ctx.stroke();
        ctx.fillStyle = '#d69725';
        for (const [x, y] of [[66, 66], [W - 66, 66], [66, H - 66], [W - 66, H - 66]]) {
            ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + 22, y); ctx.lineTo(x, y + 22); ctx.lineTo(x - 22, y); ctx.closePath(); ctx.fill();
        }
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'center';
        // Hlavička: logo a název hry, nápis DIPLOM
        if (images.logo) ctx.drawImage(images.logo, W / 2 - 46, 104, 92, 92 * (images.logo.height / images.logo.width || 1));
        ctx.fillStyle = model.dark;
        ctx.font = `800 34px ${FONT}`;
        ctx.fillText(model.appName.toUpperCase().split('').join(' '), W / 2, 238);
        ctx.fillStyle = '#94571a';
        ctx.font = `900 110px Georgia, "Times New Roman", serif`;
        ctx.fillText('DIPLOM', W / 2, 360);
        ctx.fillStyle = '#5c4a32';
        ctx.font = `600 36px ${FONT}`;
        ctx.fillText(`za mistrovství tématu ${model.topicTitle}`.trim(), W / 2, 418);
        // Ikona tématu v kruhu barvy tématu
        const cy = 560;
        ctx.fillStyle = model.main;
        ctx.beginPath(); ctx.arc(W / 2, cy, 104, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#efc55c';
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(W / 2, cy, 104, 0, Math.PI * 2); ctx.stroke();
        if (images.icon) {
            const ratio = images.icon.width / images.icon.height || 1;
            const box = 150;
            const w = ratio >= 1 ? box : box * ratio;
            const h = ratio >= 1 ? box / ratio : box;
            ctx.drawImage(images.icon, W / 2 - w / 2, cy - h / 2, w, h);
        }
        // Hvězdičky mistrovství
        ctx.fillStyle = '#d69725';
        for (let i = 0; i < 5; i++) star(ctx, W / 2 + (i - 2) * 64, 718, 24);
        // Titul a jméno
        ctx.fillStyle = model.main;
        fitFont(ctx, model.title, 900, 96, W - 220, 48);
        ctx.fillText(model.title, W / 2, 850);
        ctx.fillStyle = '#5c4a32';
        ctx.font = `600 34px ${FONT}`;
        ctx.fillText('Tento diplom získává', W / 2, 920);
        ctx.fillStyle = '#2d3034';
        fitFont(ctx, model.name, 800, 76, W - 240, 36);
        ctx.fillText(model.name, W / 2, 1006);
        ctx.strokeStyle = 'rgba(148, 87, 26, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(250, 1032); ctx.lineTo(W - 250, 1032); ctx.stroke();
        ctx.fillStyle = '#5c4a32';
        // Detail jen ve středním sloupci, ať se nepotká se sovou vlevo a pečetí vpravo
        fitFont(ctx, model.detail, 600, 28, 470, 18);
        ctx.fillText(model.detail, W / 2, 1080);
        // Sova vlevo dole, pečeť vpravo dole, datum a adresa uprostřed
        if (images.owl) {
            const ratio = images.owl.width / images.owl.height || 1;
            const box = 200;
            const w = ratio >= 1 ? box : box * ratio;
            const h = ratio >= 1 ? box / ratio : box;
            ctx.drawImage(images.owl, 92 + (box - w) / 2, H - 92 - h, w, h);
        }
        const sx = W - 186;
        const sy = H - 196;
        ctx.fillStyle = '#d69725';
        for (let i = 0; i < 24; i++) {
            const angle = i * Math.PI / 12;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(angle) * 70, sy + Math.sin(angle) * 70, 12, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.beginPath(); ctx.arc(sx, sy, 72, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#efc55c';
        ctx.beginPath(); ctx.arc(sx, sy, 55, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94571a';
        star(ctx, sx, sy - 3, 34);
        ctx.fillStyle = '#5c4a32';
        ctx.font = `700 34px ${FONT}`;
        if (model.date) ctx.fillText(model.date, W / 2, H - 170);
        if (model.footer) {
            ctx.fillStyle = 'rgba(92, 74, 50, 0.75)';
            ctx.font = `600 28px ${FONT}`;
            ctx.fillText(model.footer, W / 2, H - 124);
        }
    };
    // --- Umístění v turnaji (kind: 'tournament'): 1080 × 1350 (4 : 5) v barvě tématu jako karta výsledku. Nahoře logo a datum, obrázek turnaje
    // s názvem turnaje a týdnem (u speciálního tématem), uprostřed sova podle výsledku (u 1.–4. místa ve vavřínovém věnci), velké umístění
    // v barvě medaile, kolo, přezdívka, dvě políčka (hráčů v turnaji, vyhraných zápasů) a adresa hry ---
    const TOURNAMENT = { width: 1080, height: 1350 };
    // Barva umístění: zlatá, stříbrná, bronzová, jinak bílá
    const TIER_COLORS = { gold: '#efc55c', silver: '#e2e8f0', bronze: '#f3a96b', good: '#ffffff', other: '#ffffff' };
    const TIER_POSES = { gold: 'vitez', silver: 'oslava', bronze: 'oslava', good: 'radost', other: 'vyzva' };
    // input = { kind: 'tournament', kicker, subtitle, headline, stage, tier, pose, name, players, playersLabel, wins, winsLabel, day, robe, url, appName }
    // (tournament.js shareCard)
    const tournamentModel = (input) => {
        const tier = Object.prototype.hasOwnProperty.call(TIER_COLORS, input.tier) ? input.tier : 'other';
        const count = (value) => Math.max(0, Math.floor(Number(value) || 0));
        return {
            kind: 'tournament', appName: String(input.appName || 'Mudrlant'),
            kicker: String(input.kicker || 'Turnaj').toUpperCase(), subtitle: String(input.subtitle || ''),
            headline: String(input.headline || ''), stage: String(input.stage || ''), tier, color: TIER_COLORS[tier],
            laurel: ['gold', 'silver', 'bronze', 'good'].includes(tier) && /^[1-4]\./.test(String(input.headline || '')),
            name: String(input.name || '').trim().slice(0, 30) || 'Hráč Mudrlanta',
            stats: [
                { value: String(count(input.players)), label: String(input.playersLabel || 'hráčů') },
                { value: String(count(input.wins)), label: String(input.winsLabel || 'vyhraných zápasů') }
            ],
            date: formatDay(input.day),
            owl: owlSrc(POSES.includes(input.pose) ? input.pose : TIER_POSES[tier], input.robe), logo: logoSrc(input.robe),
            art: 'icons/topics/turnaj.webp', wreath: 'icons/topics/vavrin.webp',
            footer: input.url ? `Zahraj si taky: ${shortUrl(input.url)}` : ''
        };
    };
    // Obrázek do čtverce box × box se středem v (cx, cy)
    const drawContained = (ctx, image, cx, cy, box) => {
        const ratio = image.width / image.height || 1;
        const w = ratio >= 1 ? box : box * ratio;
        const h = ratio >= 1 ? box / ratio : box;
        ctx.drawImage(image, cx - w / 2, cy - h / 2, w, h);
    };
    const drawTournament = (canvas, model, images, colors) => {
        const { width: W, height: H } = TOURNAMENT;
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, W, H);
        gradient.addColorStop(0, colors.top);
        gradient.addColorStop(1, colors.bottom);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        for (let y = 18; y < H; y += 36) for (let x = 18; x < W; x += 36) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
        ctx.textBaseline = 'alphabetic';
        // Hlavička: logo, název hry, datum
        if (images.logo) ctx.drawImage(images.logo, PAD - 6, PAD - 14, 84, 84 * (images.logo.height / images.logo.width || 1));
        ctx.fillStyle = COLORS.cream;
        ctx.textAlign = 'left';
        ctx.font = `900 60px ${FONT}`;
        ctx.fillText(model.appName, PAD + 92, PAD + 52);
        if (model.date) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.textAlign = 'right';
            ctx.font = `700 40px ${FONT}`;
            ctx.fillText(model.date, W - PAD, PAD + 48);
        }
        // Turnaj: obrázek turnaje vlevo od názvu (oba uprostřed), pod tím týden nebo téma
        const artBox = 92;
        const kickerSize = fitFont(ctx, model.kicker, 900, 50, W - 2 * PAD - artBox - 20, 30);
        const kickerWidth = ctx.measureText(model.kicker).width;
        const groupLeft = (W - (images.art ? artBox + 18 : 0) - kickerWidth) / 2;
        if (images.art) drawContained(ctx, images.art, groupLeft + artBox / 2, 222 - kickerSize * 0.35, artBox);
        ctx.fillStyle = COLORS.gold;
        ctx.textAlign = 'left';
        ctx.fillText(model.kicker, groupLeft + (images.art ? artBox + 18 : 0), 222);
        if (model.subtitle) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            ctx.textAlign = 'center';
            fitFont(ctx, model.subtitle, 700, 40, W - 2 * PAD, 26);
            ctx.fillText(model.subtitle, W / 2, 282);
        }
        // Sova uprostřed: záře, u 1.–4. místa vavřínový věnec za ní
        const cx = W / 2;
        const cy = 540;
        const glow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 330);
        glow.addColorStop(0, 'rgba(239, 197, 92, 0.38)');
        glow.addColorStop(1, 'rgba(239, 197, 92, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - 340, cy - 340, 680, 680);
        if (model.laurel && images.wreath) drawContained(ctx, images.wreath, cx, cy + 6, 450);
        if (images.owl) drawContained(ctx, images.owl, cx, cy, model.laurel ? 310 : 360);
        // Umístění v barvě medaile, pod ním kolo
        ctx.textAlign = 'center';
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = model.color;
        fitFont(ctx, model.headline, 900, 150, W - 2 * PAD, 72);
        ctx.fillText(model.headline, cx, 880);
        ctx.restore();
        if (model.stage) {
            ctx.fillStyle = COLORS.cream;
            fitFont(ctx, model.stage, 800, 50, W - 2 * PAD, 28);
            ctx.fillText(model.stage, cx, 948);
        }
        // Přezdívka hráče
        ctx.fillStyle = '#ffffff';
        fitFont(ctx, model.name, 800, 56, W - 2 * PAD, 30);
        ctx.fillText(model.name, cx, 1024);
        // Dvě políčka: číslo zlatě, popisek pod ním
        const gap = 28;
        const boxW = (W - 2 * PAD - gap) / 2;
        const boxH = 108;
        const top = 1056;
        model.stats.forEach((stat, index) => {
            const x = PAD + index * (boxW + gap);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            roundRect(ctx, x, top, boxW, boxH, 28);
            ctx.fill();
            ctx.fillStyle = COLORS.gold;
            ctx.font = `900 54px ${FONT}`;
            ctx.fillText(stat.value, x + boxW / 2, top + 56);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            fitFont(ctx, stat.label, 700, 30, boxW - 32, 20);
            ctx.fillText(stat.label, x + boxW / 2, top + 92);
        });
        // Pata: kde se dá hrát
        if (model.footer) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
            roundRect(ctx, PAD - 16, H - PAD - 76, W - 2 * PAD + 32, 92, 30);
            ctx.fill();
            ctx.fillStyle = COLORS.cream;
            fitFont(ctx, model.footer, 700, 36, W - 2 * PAD - 20);
            ctx.fillText(model.footer, cx, H - PAD - 18);
        }
    };
    // Výsledek souboje s Bossem týdne (kind: 'boss', 1080 × 1350): část share-card-boss.js (v index.html se načte před tímto souborem)
    const BossPart = root.MudrlantShareCardBoss || (typeof module === 'object' && module.exports && typeof require === 'function' ? require('./share-card-boss.js') : null);
    const bossCard = BossPart ? BossPart.create({ root, PAD, FONT, COLORS, roundRect, fitFont, drawContained, loadImage, logoSrc, shortUrl, formatDay }) : null;
    // Přehled dne (kind: 'den', 1080 × 1920): část share-card-den.js (v index.html se načte před tímto souborem)
    const DenPart = root.MudrlantShareCardDen || (typeof module === 'object' && module.exports && typeof require === 'function' ? require('./share-card-den.js') : null);
    const denCard = DenPart ? DenPart.create({ root, roundRect, drawContained, loadImage, owlSrc, logoSrc, shortUrl, brandColors, linkArt: loadLinkArt, paintLinks }) : null;
    // Nakreslí kartu a vrátí plátno (1080 × 1080; diplom, umístění v turnaji a Boss týdne 1080 × 1350)
    const render = async (input) => {
        if (input && input.kind === 'boss' && bossCard) return bossCard.render(input);
        if (input && input.kind === 'den' && denCard) return denCard.render(input);
        if (input && input.kind === 'tournament') {
            const model = tournamentModel(input);
            const [owl, logo, art, wreath] = await Promise.all([loadImage(model.owl), loadImage(model.logo), loadImage(model.art), model.laurel ? loadImage(model.wreath) : Promise.resolve(null)]);
            const canvas = root.document.createElement('canvas');
            canvas.width = TOURNAMENT.width;
            canvas.height = TOURNAMENT.height;
            drawTournament(canvas, model, { owl, logo, art, wreath }, brandColors());
            canvas.dataset.owl = owl ? model.owl : '';
            canvas.dataset.logo = logo ? model.logo : '';
            return canvas;
        }
        if (input && input.kind === 'diploma') {
            const model = diplomaModel(input);
            const [owl, logo, icon] = await Promise.all([loadImage(model.owl), loadImage(model.logo), model.icon ? loadImage(model.icon) : Promise.resolve(null)]);
            const canvas = root.document.createElement('canvas');
            canvas.width = DIPLOMA.width;
            canvas.height = DIPLOMA.height;
            drawDiploma(canvas, model, { owl, logo, icon });
            canvas.dataset.owl = owl ? model.owl : '';
            canvas.dataset.icon = icon ? model.icon : '';
            return canvas;
        }
        const model = cardModel(input);
        const [owl, logo, scene, linkArt] = await Promise.all([loadImage(model.owl), loadImage(model.logo), model.scene ? loadImage(model.scene) : Promise.resolve(null),
            model.links ? loadLinkArt() : Promise.resolve(null)]);
        const canvas = root.document.createElement('canvas');
        canvas.width = SIZE;
        canvas.height = scene ? SIZE + SCENE_SHIFT : SIZE;
        draw(canvas, model, { owl, logo, scene, links: linkArt }, brandColors());
        // Které obrázky se opravdu nakreslily (kontrola v testech; obrázek, který se nenačetl, na kartě prostě chybí)
        canvas.dataset.owl = owl ? model.owl : '';
        canvas.dataset.logo = logo ? model.logo : '';
        canvas.dataset.scene = scene ? model.scene : '';
        canvas.dataset.links = linkArt ? model.links.join(' ') : '';
        return canvas;
    };
    const toBlob = (canvas) => new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('PNG se nepodařilo vytvořit'))), 'image/png'));
    const download = (blob, name) => {
        const url = root.URL.createObjectURL(blob);
        const link = root.document.createElement('a');
        link.href = url;
        link.download = name;
        root.document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => root.URL.revokeObjectURL(url), 4000);
    };
    // Obrázek se připraví dopředu (při zobrazení výsledku), aby klepnutí na „Sdílet obrázek“ mohlo sdílet hned:
    // některé prohlížeče (Safari) sdílení povolí jen bezprostředně po klepnutí
    const prepared = new Map();
    const prepare = (input, name) => {
        const key = `${name}\u0000${JSON.stringify(input)}`;
        if (!prepared.has(key)) {
            const entry = { blob: null, file: null, promise: null };
            entry.promise = render(input).then(toBlob).then(blob => {
                entry.blob = blob;
                try { entry.file = new root.File([blob], name, { type: 'image/png' }); } catch (error) { entry.file = null; }
                return entry;
            });
            entry.promise.catch(() => prepared.delete(key));
            prepared.set(key, entry);
            if (prepared.size > 6) prepared.delete(prepared.keys().next().value);
        }
        return prepared.get(key);
    };
    // Sdílení obrázku: soubor přes systémové sdílení (canShare), jinak stažení; vrací 'shared', 'aborted', 'downloaded' nebo 'failed'
    const shareImage = async (input, { name = fileName('vysledek', input.day), title = '', text = '', toast = () => {} } = {}) => {
        const entry = prepare(input, name);
        try {
            if (!entry.blob) await entry.promise;
        } catch (error) {
            toast('Obrázek se nepodařilo vytvořit');
            return 'failed';
        }
        const nav = root.navigator;
        const files = entry.file ? [entry.file] : null;
        if (files && nav && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files })) {
            try {
                await nav.share({ files, ...(title ? { title } : {}), ...(text ? { text } : {}) });
                return 'shared';
            } catch (error) {
                if (error && error.name === 'AbortError') return 'aborted';
                // sdílení souboru odmítnuto (třeba po vypršení klepnutí): obrázek se stáhne
            }
        }
        try {
            download(entry.blob, name);
            toast('Obrázek je uložený ve stažených souborech');
            return 'downloaded';
        } catch (error) {
            toast('Obrázek se nepodařilo uložit');
            return 'failed';
        }
    };

    // Jen stažení obrázku (tlačítko Stáhnout u diplomu): 'downloaded' nebo 'failed'
    const saveImage = async (input, { name = fileName('vysledek', input.day), toast = () => {} } = {}) => {
        try {
            const entry = prepare(input, name);
            if (!entry.blob) await entry.promise;
            download(entry.blob, name);
            toast('Obrázek je uložený ve stažených souborech');
            return 'downloaded';
        } catch (error) {
            toast('Obrázek se nepodařilo uložit');
            return 'failed';
        }
    };

    return { paintChain, SIZE, SCENES, SCENE_SHIFT, SCENE_BOX, DIPLOMA, TOURNAMENT, TIER_COLORS, TOPIC_COLORS, diplomaModel, tournamentModel, saveImage, ROBES, POSES, COLORS, shareText, robeOf, owlSrc, logoSrc, formatDay, shortUrl, gridLayout, cardModel, fileName, render, prepare, shareImage,
        boss: bossCard, den: denCard };
});
