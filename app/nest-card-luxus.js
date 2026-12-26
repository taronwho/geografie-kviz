// Luxusní styly sběratelské karty 76–85 a 236–240 (docs/SOVICKA.md oddíl 24, přání hráče 6. 12. 2026): nová nejvyšší skupina Luxusní s deseti
// materiály (černý chrom, zlato, stříbro, platina, obsidián, perleť, růžové zlato, karbon, mramor se zlatem, titan). Střídmé
// a minimalistické: materiál přes celou kartu, vlasové linky, hodně volného místa, žádné postavy ani ornamenty. Materiál je malovaný
// podklad z ElevenLabs (icons/karty/luxus-*.webp, prompty docs/OBRAZKY.md oddíl 64, načte se, až když se styl kreslí); tvora a texty
// kreslí plátno 1080 × 1512 ze skutečných dat tvora jako u ostatních stylů. Bez podkladu zůstane přechod v barvách materiálu.
// Pohyb v okně karty (live) je jen pomalý kovový odlesk (nest-cards-ui.js LIVE lux, src/input.css .hn-live-lux); ve sdíleném PNG stojí.
(function (root) {
    'use strict';
    const C = root && root.MudrlantNestCard;
    if (!C) return;
    const { W, H, fam, text, textWidth, fitSize, paragraph, roundRect, shadow, noShadow, linear, radial, TRAIT_ORDER, TRAIT_NAMES, starText, textsOf } = C.helpers;
    const F = (key, size, color, extra = {}) => {
        const def = C.FONTS[key];
        return { family: fam(key, 'serif'), weight: Number(String(def.weight).split(' ')[0]) || 400, style: def.style, size, color, ...extra };
    };
    const fill = (ctx, style, x = 0, y = 0, w = W, h = H) => { ctx.fillStyle = style; ctx.fillRect(x, y, w, h); };
    const inline = (ctx, runs, x, y, maxW, align = 'left') => {
        const list = runs.filter(r => r && r.t);
        const total = list.reduce((s, r) => s + textWidth(ctx, r.t, r.f), 0);
        const k = total > maxW ? maxW / total : 1;
        let at = align === 'center' ? x - total * k / 2 : x;
        for (const r of list) at += text(ctx, r.t, at, y, { ...r.f, size: r.f.size * k, spacing: (r.f.spacing || 0) * k });
    };
    // Kovy vlasových linek a jména
    const METAL = {
        gold: [[0, '#f8e7b0'], [0.35, '#c9a24a'], [0.6, '#8a6a1e'], [0.85, '#f0d68a'], [1, '#b08a32']],
        silver: [[0, '#ffffff'], [0.35, '#c9cfd8'], [0.6, '#7d8592'], [0.85, '#eef1f5'], [1, '#a9b0bb']],
        rose: [[0, '#ffe2d6'], [0.35, '#d99a86'], [0.6, '#9a5a48'], [0.85, '#f4c6b4'], [1, '#b8786a']],
        graphite: [[0, '#5a6270'], [0.5, '#1c2026'], [1, '#4a525e']],
        bronze: [[0, '#6a4a10'], [0.5, '#3a2604'], [1, '#5a3e0c']],
        cocoa: [[0, '#7a3a2a'], [0.5, '#3e1a12'], [1, '#6a3022']]
    };
    // M: bg (záložní přechod), dark (tmavý materiál = světlé písmo), ink, ink2, metal (linky), nameMetal, panel (jemná podložka textů)
    const MATERIALS = {
        chrom: { name: 'Černý chrom', bg: [[0, '#2a2c30'], [0.5, '#0a0b0d'], [1, '#3a3d42']], dark: true, ink: '#f3f4f6', ink2: '#b8bcc4', metal: 'silver', nameMetal: 'silver', panel: 'rgba(8,9,11,.42)' },
        zlato: { name: 'Zlato', bg: [[0, '#f0d27a'], [0.5, '#b8862a'], [1, '#e8c060']], dark: false, ink: '#2a1c04', ink2: '#4a3610', metal: 'bronze', nameMetal: 'bronze', panel: 'rgba(255,240,200,.28)' },
        stribro: { name: 'Stříbro', bg: [[0, '#f4f6f8'], [0.5, '#b8bec8'], [1, '#e8ebef']], dark: false, ink: '#181c22', ink2: '#3c434e', metal: 'graphite', nameMetal: 'graphite', panel: 'rgba(255,255,255,.34)' },
        platina: { name: 'Platina', bg: [[0, '#e6e9ee'], [1, '#c4c9d1']], dark: false, ink: '#1a2028', ink2: '#3e4652', metal: 'graphite', nameMetal: 'graphite', panel: 'rgba(255,255,255,.3)' },
        obsidian: { name: 'Obsidián', bg: [[0, '#1a1e1c'], [0.5, '#050606'], [1, '#202624']], dark: true, ink: '#f0f1ee', ink2: '#b6bab4', metal: 'gold', nameMetal: 'gold', panel: 'rgba(4,5,5,.5)' },
        perlet: { name: 'Perleť', bg: [[0, '#fbf6ef'], [0.4, '#eee6f0'], [0.7, '#e4f2ee'], [1, '#f6efe6']], dark: false, ink: '#2a2530', ink2: '#4e4656', metal: 'rose', nameMetal: 'rose', panel: 'rgba(255,252,248,.5)' },
        ruzovezlato: { name: 'Růžové zlato', bg: [[0, '#f2c2b0'], [0.5, '#b87a66'], [1, '#e8b4a0']], dark: false, ink: '#30140e', ink2: '#52281e', metal: 'cocoa', nameMetal: 'cocoa', panel: 'rgba(255,232,222,.3)' },
        karbon: { name: 'Karbon', bg: [[0, '#2a2c2e'], [0.5, '#0e0f10'], [1, '#26282a']], dark: true, ink: '#f2f3f4', ink2: '#b4b8bc', metal: 'silver', nameMetal: 'silver', panel: 'rgba(6,7,8,.55)' },
        mramor: { name: 'Mramor se zlatem', bg: [[0, '#fafafa'], [1, '#e4e4e2']], dark: false, ink: '#1c1c1c', ink2: '#45423c', metal: 'gold', nameMetal: 'gold', panel: 'rgba(255,255,255,.55)' },
        titan: { name: 'Titan', bg: [[0, '#5a6068'], [0.5, '#2a2e34'], [1, '#4a5058']], dark: true, ink: '#eef1f5', ink2: '#b4bcc6', metal: 'silver', nameMetal: 'silver', panel: 'rgba(14,16,20,.45)' },
        // Styly 236–240 (25. 12. 2026)
        diamant: { name: 'Diamant', bg: [[0, '#f4f7fa'], [0.5, '#d2dae2'], [1, '#eef2f6']], dark: false, ink: '#18202a', ink2: '#3a4654', metal: 'graphite', nameMetal: 'graphite', panel: 'rgba(255,255,255,.5)' },
        lapis: { name: 'Lapis lazuli', bg: [[0, '#1c3a9a'], [0.5, '#0a1e6a'], [1, '#16308a']], dark: true, ink: '#f4f2ea', ink2: '#c6cbe2', metal: 'gold', nameMetal: 'gold', panel: 'rgba(4,10,44,.45)' },
        damasek: { name: 'Damašková ocel', bg: [[0, '#4a4c50'], [0.5, '#1c1d20'], [1, '#3a3c40']], dark: true, ink: '#f4f5f6', ink2: '#c2c6cc', metal: 'silver', nameMetal: 'silver', panel: 'rgba(8,9,11,.68)' },
        cernaperla: { name: 'Černá perleť', bg: [[0, '#2a3034'], [0.5, '#0c0e12'], [1, '#2a2430']], dark: true, ink: '#f6f3f4', ink2: '#c8c4cc', metal: 'rose', nameMetal: 'rose', panel: 'rgba(8,8,12,.6)' },
        nefrit: { name: 'Císařský nefrit', bg: [[0, '#1a7a52'], [0.5, '#0a4a30'], [1, '#166a46']], dark: true, ink: '#f4f6ee', ink2: '#c6dccc', metal: 'gold', nameMetal: 'gold', panel: 'rgba(2,26,16,.48)' }
    };
    const metal = (ctx, kind, x0, y0, x1, y1) => linear(ctx, x0, y0, x1, y1, METAL[kind]);
    const hair = (ctx, M, x0, y0, x1, y1, lw = 2) => { ctx.strokeStyle = metal(ctx, M.metal, x0, y0, x1 || x0 + 1, y1 || y0 + 1); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
    const diamond = (ctx, x, y, s, style) => { ctx.fillStyle = style; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); ctx.fill(); };

    const drawLuxus = (id) => (ctx, d, A, live = false) => {
        const M = MATERIALS[id];
        const t = textsOf(d);
        // Materiál přes celou kartu (podklad 5 : 7), jemná vinětace
        fill(ctx, linear(ctx, 0, 0, W, H, M.bg));
        if (A.bg) ctx.drawImage(A.bg, 0, 0, W, H);
        fill(ctx, radial(ctx, 540, 700, 380, 1000, [[0, 'rgba(0,0,0,0)'], [1, M.dark ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.12)']]));
        // Ve sdíleném PNG jeden klidný šikmý odlesk (v okně ho dělá pohyblivá vrstva)
        if (!live) {
            ctx.save(); ctx.globalCompositeOperation = M.dark ? 'screen' : 'soft-light'; ctx.translate(540, 756); ctx.rotate(-0.42);
            fill(ctx, linear(ctx, -260, 0, 260, 0, [[0, 'rgba(255,255,255,0)'], [0.5, M.dark ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]), -260, -1200, 520, 2400);
            ctx.restore();
        }
        // Dvojitý vlasový rám s malými kosočtverci v rozích
        ctx.save();
        ctx.strokeStyle = metal(ctx, M.metal, 0, 0, W, H); ctx.lineWidth = 3; ctx.strokeRect(46, 46, W - 92, H - 92);
        ctx.lineWidth = 1.2; ctx.strokeRect(60, 60, W - 120, H - 120);
        for (const [x, y] of [[46, 46], [W - 46, 46], [46, H - 46], [W - 46, H - 46]]) diamond(ctx, x, y, 9, metal(ctx, M.metal, x - 9, y - 9, x + 9, y + 9));
        ctx.restore();
        // Hlavička: LUXUSNÍ a materiál, tenké linky do stran
        const head = 'LUXUSNÍ';
        const hf = F('cinzel', 26, metal(ctx, M.metal, 400, 100, 680, 140), { weight: 700, spacing: 14 });
        const hw = textWidth(ctx, head, hf);
        text(ctx, head, 540 + 7, 130, hf, 'center');
        hair(ctx, M, 120, 121, 540 - hw / 2 - 30, 121, 1.5);
        hair(ctx, M, 540 + hw / 2 + 30, 121, W - 120, 121, 1.5);
        // Jemná světelná či stínová aura: drobné písmo zůstane čitelné i přes odlesk materiálu
        ctx.save(); shadow(ctx, M.dark ? 'rgba(0,0,0,.9)' : 'rgba(255,255,255,.9)', 9);
        text(ctx, M.name.toUpperCase(), 540 + 3, 172, F('cinzel', 20, M.ink, { weight: 400, spacing: 6 }), 'center');
        ctx.restore();
        // Tvor: střídmě, jen měkký stín pod ním a velmi jemná záře
        const s = 520;
        const x = 540 - s / 2;
        const y = 250;
        ctx.save(); ctx.globalAlpha = M.dark ? 0.55 : 0.3; ctx.fillStyle = radial(ctx, 540, y + s * 0.96, 0, s * 0.4, [[0, 'rgba(0,0,0,.8)'], [1, 'rgba(0,0,0,0)']]); ctx.beginPath(); ctx.ellipse(540, y + s * 0.96, s * 0.4, s * 0.07, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        if (A.body) {
            if (M.dark) { ctx.save(); shadow(ctx, 'rgba(255,255,255,.18)', 40); ctx.drawImage(A.body, x, y, s, s); ctx.restore(); }
            ctx.save(); shadow(ctx, 'rgba(0,0,0,.35)', 18, 0, 10); ctx.drawImage(A.body, x, y, s, s); ctx.restore();
        }
        // Jméno v kovu, tenká linka s kosočtvercem, podtitul
        const ny = 900;
        const name = String(d.name);
        const nf = F('cormorant', 110, '#fff', { weight: 600, spacing: 4 });
        const ns = fitSize(ctx, name, nf, 860, 48);
        ctx.save(); shadow(ctx, M.dark ? 'rgba(0,0,0,.85)' : 'rgba(255,255,255,.8)', 16, 0, 2); text(ctx, name, 540, ny, { ...nf, size: ns, color: metal(ctx, M.nameMetal, 0, ny - ns * 0.8, 0, ny + 8) }, 'center'); ctx.restore();
        hair(ctx, M, 400, ny + 36, 520, ny + 36, 1.5); hair(ctx, M, 560, ny + 36, 680, ny + 36, 1.5);
        diamond(ctx, 540, ny + 36, 7, metal(ctx, M.metal, 533, ny + 29, 547, ny + 43));
        const sub = `${d.species} · ${d.color ? t.color : t.tier} · ${d.personality || 'zatím tajemství'}`.toUpperCase();
        const sf = F('cinzel', 21, M.ink, { weight: 400, spacing: 4 });
        // Jemná světelná či stínová aura: drobné písmo zůstane čitelné i přes odlesk materiálu
        ctx.save(); shadow(ctx, M.dark ? 'rgba(0,0,0,.9)' : 'rgba(255,255,255,.9)', 9);
        text(ctx, sub, 540 + 2, ny + 82, { ...sf, size: fitSize(ctx, sub, sf, 880, 12) }, 'center');
        ctx.restore();
        // Údaje bez krabic: jemná podložka a dva sloupce s vlasovou linkou mezi nimi
        const y0 = 1030;
        const ph = 336;
        ctx.save(); roundRect(ctx, 96, y0, W - 192, ph, 6); ctx.fillStyle = M.panel; ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalAlpha = 0.8; ctx.strokeStyle = metal(ctx, M.metal, 96, y0, W - 96, y0 + ph); ctx.lineWidth = 1.2; roundRect(ctx, 96, y0, W - 192, ph, 6); ctx.stroke(); ctx.restore();
        hair(ctx, M, 520, y0 + 30, 520, y0 + ph - 30, 1.2);
        const lab = F('cinzel', 18, M.ink2, { weight: 700, spacing: 5 });
        text(ctx, 'VLASTNOSTI', 136, y0 + 48, lab);
        TRAIT_ORDER.forEach((tr, k) => {
            const ry = y0 + 74 + k * 64;
            const lf = F('cormorant', 30, M.ink, { weight: 600 });
            text(ctx, TRAIT_NAMES[tr], 136, ry + 34, { ...lf, size: fitSize(ctx, TRAIT_NAMES[tr], lf, 170, 18) });
            for (let q = 0; q < 5; q++) {
                const cx = 330 + q * 34;
                if (q < d.traits[tr]) diamond(ctx, cx, ry + 24, 10, metal(ctx, M.metal, cx - 10, ry + 14, cx + 10, ry + 34));
                else { ctx.save(); ctx.globalAlpha = 0.45; ctx.strokeStyle = M.ink2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx, ry + 15); ctx.lineTo(cx + 9, ry + 24); ctx.lineTo(cx, ry + 33); ctx.lineTo(cx - 9, ry + 24); ctx.closePath(); ctx.stroke(); ctx.restore(); }
            }
        });
        const rx = 556;
        const rw = 388;
        text(ctx, 'TALENT A OBOR', rx, y0 + 48, lab);
        let ty = y0 + 70;
        const tf = F('cormorant', 30, M.ink, { weight: 700 });
        const st = F('cormorant', 24, M.ink2, { weight: 600 });
        if (d.talent) {
            inline(ctx, [{ t: `${d.talent.name} `, f: tf }, { t: starText(d.talent.stars || 1), f: st }], rx, ty + 26, rw);
            const b = paragraph(ctx, d.talent.text, rx, ty + 36, F('cormorantItalic', 25, M.ink2, { weight: 500 }), rw, 84, 1.15, 15);
            ty += 36 + b.height + 12;
        }
        inline(ctx, [{ t: d.obor ? `Obor ${d.obor.name} ` : 'Obor zatím žádný', f: tf }, d.obor ? { t: starText(d.obor.stars), f: st } : null], rx, ty + 26, rw);
        ty += 44;
        if (t.sentence) paragraph(ctx, `„${t.sentence}“`, rx, ty, F('cormorantItalic', 24, M.ink, { weight: 500 }), rw, y0 + ph - 24 - ty, 1.15, 14);
        // Pata: datum, znamení a číslo
        const foot = `${t.hatchedWord} ${t.date} · znamení ${d.sign ? d.sign.name : 'žádné'} · č. ${d.serial}`.toUpperCase();
        const ff = F('cinzel', 17, M.ink, { weight: 400, spacing: 3 });
        // Jemná světelná či stínová aura: drobné písmo zůstane čitelné i přes odlesk materiálu
        ctx.save(); shadow(ctx, M.dark ? 'rgba(0,0,0,.9)' : 'rgba(255,255,255,.9)', 9);
        text(ctx, foot, 540 + 1.5, 1418, { ...ff, size: fitSize(ctx, foot, ff, 860, 11) }, 'center');
        ctx.restore();
        noShadow(ctx);
    };
    const STYLES = {};
    for (const id of Object.keys(MATERIALS)) {
        STYLES[id] = { name: MATERIALS[id].name, fonts: ['cinzel', 'cormorant', 'cormorantItalic'], live: 'lux', assets: { bg: `icons/karty/luxus-${id}.webp` }, draw: drawLuxus(id) };
    }
    C.addStyles(STYLES);
})(typeof self !== 'undefined' ? self : this);
