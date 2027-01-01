// Malované styly sběratelské karty 127–215 (docs/sovicka/24-styly-karet.md, přání uživatele 25. 12. 2026): Extrémně vzácné 127–133,
// Neuvěřitelně vzácné 134–146, Legendární 147–158, Epické 159–170, Vzácné 171–180, Neobvyklé 181–195 a Obyčejné 196–215. Pozadí je
// malovaný podklad icons/karty/obraz-<id>.webp (prompty docs/obrazky/116-nove-karty.md, načte se, až když se styl kreslí), všechno
// ostatní kreslí plátno. Tři kostry, ať je vzácnost poznat na první pohled:
// - vrchol (Legendární, Extrémně, Neuvěřitelně vzácná): kostra Mega karet (C.MEGA_KIT.drawMega) se svítícím rámem v barvě vzácnosti,
// - řádek (Neobvyklá, Vzácná, Epická): jeden široký panel, vlastnosti vedle sebe a pod nimi talent a obor,
// - papírky (Obyčejná): dva lehce pootočené papírky a jméno na proužku papíru.
// Další malované styly jsou jinde: Základní 216–235 (nest-card-styles.js, drawBasic), Luxusní 236–240 (nest-card-luxus.js) a Mega
// 241–243 (nest-card-mega-dalsi.js). Pohyb v okně karty: vrstvy hn-live-obr-* v src/input.css (nest-cards-ui.js LIVE).
(function (root) {
    'use strict';
    const C = root && root.MudrlantNestCard;
    if (!C || !C.MEGA_KIT) return;
    const { W, H, fam, text, textWidth, fitSize, paragraph, roundRect, sparkle, starPath, shadow, noShadow, linear, radial, TRAIT_ORDER, TRAIT_NAMES, starText, textsOf } = C.helpers;
    const { drawMega, glow } = C.MEGA_KIT;
    const Cards = root.MudrlantNestCards || (typeof module === 'object' && module.exports ? require('./nest-cards.js') : null);
    const F = (key, size, color, extra = {}) => {
        const def = C.FONTS[key];
        return { family: fam(key, 'sans'), weight: Number(String(def.weight).split(' ')[0]) || 400, style: def.style, size, color, ...extra };
    };
    const rgba = (rgb, a) => `rgba(${rgb},${a})`;
    const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');

    // Sady písem: jméno, nadpisy, text, kurziva (upper = jméno verzálkami)
    const FONT = {
        rim: { name: 'cinzelDeco', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic', size: 88, upper: true },
        kap: { name: 'cinzel', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic', size: 92, upper: true },
        ele: { name: 'playfairItalic', head: 'playfair', body: 'cormorant', italic: 'cormorantItalic', size: 100 },
        ant: { name: 'playfair', head: 'playfair', body: 'cormorant', italic: 'cormorantItalic', size: 98 },
        obl: { name: 'comfortaa', head: 'comfortaa', body: 'comfortaa', italic: 'comfortaa', size: 88 },
        buc: { name: 'baloo', head: 'baloo', body: 'baloo', italic: 'baloo', size: 106 },
        psa: { name: 'dancing', head: 'baloo', body: 'baloo', italic: 'baloo', size: 106 },
        pla: { name: 'bebas', head: 'oswald', body: 'rubik', italic: 'rubik', size: 118, upper: true },
        tec: { name: 'chakraBold', head: 'chakraBold', body: 'chakra', italic: 'chakra', size: 88, upper: true },
        lom: { name: 'pirata', head: 'cinzel', body: 'cormorant', italic: 'cormorantItalic', size: 122 },
        abr: { name: 'abril', head: 'oswald', body: 'oldStdBold', italic: 'oldStdItalic', size: 98 },
        fra: { name: 'fraunces', head: 'oswald', body: 'baloo', italic: 'baloo', size: 96 },
        rup: { name: 'kalamBold', head: 'oswald', body: 'patrick', italic: 'patrick', size: 92 },
        cav: { name: 'caveat', head: 'patrick', body: 'patrick', italic: 'patrick', size: 118 },
        str: { name: 'courierBold', head: 'courierBold', body: 'courier', italic: 'courier', size: 84 },
        alf: { name: 'alfa', head: 'oswald', body: 'baloo', italic: 'baloo', size: 78 },
        sha: { name: 'shantell', head: 'shantell', body: 'shantell', italic: 'shantell', size: 86 }
    };
    const fontList = (key) => { const f = FONT[key]; return [...new Set([f.name, f.head, f.body, f.italic])]; };

    // Značky vlastností: tvar cesty se středem v nule, poloměr asi 16
    const poly = (n, r, r2 = r) => (ctx) => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 - Math.PI / 2; const q = k % 2 ? r2 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); };
    const SHAPE = {
        kruh: (ctx) => ctx.arc(0, 0, 14, 0, Math.PI * 2),
        hvezda: poly(10, 18, 8),
        jiskra: poly(8, 19, 7),
        kosoctverec: poly(4, 18),
        ctverec: (ctx) => ctx.rect(-13, -13, 26, 26),
        sest: poly(6, 17),
        slunce: poly(20, 18, 12),
        kapka: (ctx) => { ctx.moveTo(0, -18); ctx.bezierCurveTo(5, -8, 13, -2, 13, 6); ctx.arc(0, 6, 13, 0, Math.PI); ctx.bezierCurveTo(-13, -2, -5, -8, 0, -18); ctx.closePath(); },
        list: (ctx) => { ctx.moveTo(0, -18); ctx.quadraticCurveTo(18, -4, 0, 18); ctx.quadraticCurveTo(-18, -4, 0, -18); ctx.closePath(); },
        srdce: (ctx) => { ctx.moveTo(0, 15); ctx.bezierCurveTo(-22, 0, -15, -18, -2, -10); ctx.lineTo(0, -8); ctx.lineTo(2, -10); ctx.bezierCurveTo(15, -18, 22, 0, 0, 15); ctx.closePath(); },
        kvet: (ctx) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; ctx.moveTo(Math.cos(a) * 9 + 7.5, Math.sin(a) * 9); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 7.5, 0, Math.PI * 2); } },
        stit: (ctx) => { ctx.moveTo(-14, -15); ctx.lineTo(14, -15); ctx.lineTo(14, 2); ctx.quadraticCurveTo(12, 14, 0, 18); ctx.quadraticCurveTo(-12, 14, -14, 2); ctx.closePath(); }
    };
    const mark = (shape, { rim = 'rgba(255,255,255,.9)', off = 'rgba(255,255,255,.4)', dark = 'rgba(255,255,255,.08)', glowing = true, k = 1 } = {}) => (ctx, x, y, on, c) => {
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.beginPath(); SHAPE[shape](ctx);
        if (on) {
            if (glowing) shadow(ctx, c, 12);
            ctx.fillStyle = glowing ? radial(ctx, -4, -5, 1, 22, [[0, '#ffffff'], [0.45, c], [1, c]]) : c; ctx.fill(); noShadow(ctx);
            ctx.strokeStyle = rim; ctx.lineWidth = glowing ? 1.8 : 1.2; ctx.stroke();
        } else { ctx.fillStyle = dark; ctx.fill(); ctx.strokeStyle = off; ctx.lineWidth = 1.6; ctx.stroke(); }
        ctx.restore();
    };
    const GEMS = { m: '#7ab0ff', o: '#ff7f96', h: '#ffd24a', p: '#5fe69c' };
    const inline = (ctx, runs, x, y, maxW, align = 'left') => {
        const list = runs.filter(r => r && r.t);
        const total = list.reduce((s, r) => s + textWidth(ctx, r.t, r.f), 0);
        const k = Math.min(1, maxW / Math.max(1, total));
        let at = align === 'center' ? x - total * k / 2 : x;
        for (const r of list) at += text(ctx, r.t, at, y, { ...r.f, size: r.f.size * k, spacing: (r.f.spacing || 0) * k });
    };
    const drawBg = (ctx, A, base) => { ctx.fillStyle = base; ctx.fillRect(0, 0, W, H); if (A.bg) ctx.drawImage(A.bg, 0, 0, W, H); };
    // Tvor stojí patou na místě podkladu (foot = podíl výšky karty), nejvýš po proužek jména v karetním duelu
    const topOf = (foot, size) => Math.min(foot * H - size * 0.95, 936 - size);
    const drawBody = (ctx, A, foot, size, halo, haloA, ground) => {
        const y = topOf(foot, size);
        const x = 540 - size / 2;
        if (ground) { ctx.save(); ctx.globalAlpha = ground; ctx.fillStyle = radial(ctx, 540, y + size * 0.95, 0, size * 0.4, [[0, 'rgba(0,0,0,.7)'], [1, 'rgba(0,0,0,0)']]); ctx.beginPath(); ctx.ellipse(540, y + size * 0.95, size * 0.4, size * 0.08, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        if (halo) glow(ctx, 540, y + size * 0.5, size * 0.62, halo, haloA);
        if (A.body) { ctx.save(); shadow(ctx, 'rgba(0,0,0,.4)', 18, 0, 8); ctx.drawImage(A.body, x, y, size, size); ctx.restore(); }
    };
    const TAG = {
        obycejna: { stops: [[0, '#ffffff'], [1, '#dfe5ec']], ink: '#22262c' },
        neobvykla: { stops: [[0, '#c9f5d2'], [1, '#4cc26a']], ink: '#06230f' },
        vzacna: { stops: [[0, '#d3e6ff'], [1, '#4f9bff']], ink: '#051a38' },
        epicka: { stops: [[0, '#e6d6ff'], [1, '#b07cff']], ink: '#1b0f2e' },
        legendarni: { stops: [[0, '#fff1b8'], [0.5, '#ffc23d'], [1, '#e8a01a']], ink: '#2a1a04', color: '#ffc23d' },
        extremni: { stops: [[0, '#ffd9ea'], [1, '#ff6fb5']], ink: '#2a0a1a', color: '#ff8fc6' },
        neuveritelna: { stops: [[0, '#d6fff9'], [1, '#36e0d0']], ink: '#04201e', color: '#5ff0e0' }
    };
    const tagOf = (id) => TAG[Cards.tierOf(id)];
    const tierLabel = (id) => Cards.tierName(Cards.tierOf(id)).toUpperCase();

    // ---------- Vrchol: rám v barvě vzácnosti, uvnitř kostra Mega karet ----------
    const frame = (ctx, tier, color, live) => {
        const line = (inset, r, lw, a, blur) => { ctx.save(); ctx.globalAlpha = a; if (blur) shadow(ctx, color, blur); roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, r); ctx.strokeStyle = linear(ctx, 0, 0, W, H, [[0, '#ffffff'], [0.25, color], [0.5, '#ffffff'], [0.75, color], [1, '#ffffff']]); ctx.lineWidth = lw; ctx.stroke(); ctx.restore(); };
        line(30, 30, 6, 1, 26); line(44, 20, 1.6, 0.85, 0);
        const corners = [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]];
        for (const [x, y] of corners) {
            ctx.save(); ctx.translate(x + (x < 540 ? 18 : -18), y + (y < 756 ? 18 : -18)); shadow(ctx, color, 22);
            ctx.fillStyle = radial(ctx, -4, -5, 1, 26, [[0, '#ffffff'], [0.5, color], [1, color]]); ctx.beginPath();
            if (tier === 'legendarni') poly(16, 24, 15)(ctx); else if (tier === 'extremni') poly(4, 26)(ctx); else poly(8, 30, 12)(ctx);
            ctx.fill(); noShadow(ctx); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
        }
        // Neuvěřitelně vzácná má navíc drahokamy uprostřed stran
        if (tier === 'neuveritelna') for (const [x, y] of [[540, 30], [30, 640], [W - 30, 640], [540, H - 30]]) { ctx.save(); ctx.translate(x, y); shadow(ctx, color, 18); ctx.fillStyle = color; ctx.beginPath(); poly(4, 17)(ctx); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
        if (!live) for (const [x, y, s] of [[150, 220, 13], [930, 300, 15], [210, 560, 11], [880, 640, 12], [330, 180, 9], [760, 210, 10]]) sparkle(ctx, x, y, s, '#ffffff', rgba(hex(color), 1));
    };
    // [jméno, písma, barva tmavého panelu r,g,b, zvýraznění, přechod jména (3 barvy), pata tvora, značka, živá vrstva, velikost tvora]
    const TOP = {
        gejzir: ['Duhový pramen', 'obl', '8,42,52', '#ffd27a', ['#ffffff', '#8df0e0', '#ffb35c'], 0.56, 'kapka', 'steam'],
        kanon: ['Vlnitý kaňon', 'ele', '58,18,22', '#ffb27a', ['#fff4dc', '#ffb067', '#ff6f4a'], 0.545, 'slunce', 'dust'],
        zrcadleni: ['Nebeské zrcadlo', 'psa', '34,30,86', '#ffc2dc', ['#ffffff', '#ffd0e4', '#b9b4ff'], 0.515, 'kruh', 'stars'],
        levandule: ['Levandulový soumrak', 'psa', '40,22,64', '#e2c0ff', ['#fff6dc', '#ffd08a', '#d9a6ff'], 0.5, 'kvet', 'motes'],
        javor: ['Javorový oheň', 'ant', '52,16,10', '#ffc27a', ['#fff3d0', '#ffa24a', '#f0482c'], 0.6, 'list', 'leaves'],
        fjord: ['Půlnoční slunce', 'kap', '14,24,48', '#ffd58a', ['#fffbe8', '#ffd483', '#ff9d8a'], 0.61, 'slunce', 'stars'],
        priliv: ['Zářící příliv', 'obl', '6,28,66', '#8fe6ff', ['#ffffff', '#8fe9ff', '#3aa6ff'], 0.56, 'kapka', 'stars'],

        svetlusky: ['Světluščí les', 'psa', '6,40,34', '#ffe88a', ['#fffde0', '#ffe77a', '#7df0b0'], 0.575, 'jiskra', 'motes'],
        kristaly: ['Křišťálová jeskyně', 'rim', '46,20,72', '#ffc2f0', ['#ffffff', '#f3c4ff', '#9ff0e6'], 0.6, 'sest', 'stars'],
        palac: ['Ledový palác', 'rim', '12,32,86', '#bfe6ff', ['#ffffff', '#cdeeff', '#8fb6ff'], 0.62, 'jiskra', 'snow'],
        orchideje: ['Skleník orchidejí', 'ele', '14,44,26', '#ffb6e2', ['#ffffff', '#ffc4e8', '#f27cc0'], 0.585, 'kvet', 'petals'],
        lastura: ['Srdce lastury', 'ele', '16,58,66', '#ffd2e2', ['#ffffff', '#ffe0ec', '#9fe6e0'], 0.555, 'kruh', 'bubbles'],
        oaza: ['Oáza pod hvězdami', 'kap', '6,40,58', '#ffd58a', ['#fff8dc', '#ffd98e', '#6fd9d0'], 0.535, 'hvezda', 'stars'],
        zlatyles: ['Zlatý les', 'rim', '48,32,12', '#ffdc84', ['#fffbe0', '#ffd663', '#c98a2a'], 0.62, 'list', 'gold'],
        snezitko: ['Sněžítko', 'buc', '20,36,74', '#cfe8ff', ['#ffffff', '#d8efff', '#93bcff'], 0.62, 'jiskra', 'snow'],
        bubliny: ['Mýdlové bubliny', 'buc', '44,44,104', '#ffc6ee', ['#ffffff', '#ffd2f2', '#a6dcff'], 0.55, 'kruh', 'bubbles'],
        balony: ['Balónové ráno', 'buc', '30,30,72', '#ffd08a', ['#fffbe6', '#ffc46a', '#ff8f6a'], 0.6, 'kapka', 'dust'],
        duhovymost: ['Duhový most', 'obl', '32,24,92', '#ffd9f4', ['#ffffff', '#ffe08a', '#ff9cd8'], 0.62, 'hvezda', 'stars'],
        ohnivekvety: ['Ohnivé květy', 'rim', '40,10,8', '#ffb45c', ['#fff4c4', '#ffa23a', '#ff4a2a'], 0.595, 'kvet', 'embers'],
        vlna: ['Skleněná vlna', 'obl', '6,46,74', '#a6f4ea', ['#ffffff', '#a8f6ec', '#4fc0e8'], 0.585, 'kapka', 'bubbles'],

        avalon: ['Mystický ostrov', 'lom', '26,38,52', '#e6d6a0', ['#ffffff', '#dfe6ee', '#b8c8a0'], 0.56, 'stit', 'glint'],
        pirati: ['Pirátský poklad', 'lom', '8,40,46', '#ffcf7a', ['#fff2cc', '#ffbe5c', '#e07a2a'], 0.555, 'kruh', 'glint'],
        hrad: ['Rytířský hrad', 'lom', '34,22,20', '#ffca7a', ['#fff6dc', '#ffcc74', '#d8503c'], 0.62, 'stit', 'glint'],
        pyramida: ['Zapomenutá pyramida', 'rim', '14,44,34', '#d8f09a', ['#fbffe0', '#c9ee8a', '#4fc08a'], 0.565, 'list', 'glint'],
        vikingove: ['Vikinská loď', 'pla', '14,34,44', '#a6f0dc', ['#ffffff', '#c4f2e6', '#e07a6a'], 0.59, 'stit', 'glint'],
        zapad: ['Divoký západ', 'alf', '56,18,16', '#ffc07a', ['#fff0d0', '#ffb45c', '#f06a3a'], 0.53, 'hvezda', 'glint'],
        olymp: ['Olymp', 'rim', '44,60,92', '#ffe49a', ['#ffffff', '#ffe9a6', '#f0b63c'], 0.595, 'slunce', 'glint'],
        tisicnoci: ['Tisíc a jedna noc', 'ele', '38,22,84', '#ffd27a', ['#fff6d8', '#ffd166', '#ff9ad0'], 0.62, 'jiskra', 'glint'],
        kamennykruh: ['Kamenný kruh', 'kap', '24,34,30', '#ffd88a', ['#fffbe0', '#ffd77a', '#b69cff'], 0.5, 'slunce', 'glint'],
        ponorka: ['Kapitánova ponorka', 'abr', '20,26,48', '#ffc986', ['#fff3d6', '#eebb74', '#c07a3a'], 0.605, 'sest', 'glint'],
        expres: ['Noční expres', 'abr', '16,28,58', '#ffd692', ['#ffffff', '#ffe2a8', '#ffb65c'], 0.62, 'hvezda', 'glint'],
        pravek: ['Ztracený pravěk', 'pla', '38,34,14', '#ffd27a', ['#fff8d0', '#f0c65a', '#b8c85a'], 0.605, 'list', 'glint']
    };
    const drawTop = (id) => {
        const [, fk, panel, accent, name, foot, shape, , size = 540] = TOP[id];
        const f = FONT[fk];
        const tier = Cards.tierOf(id);
        const tag = tagOf(id);
        return drawMega({
            fonts: { tag: f.head, ...f }, bg: [[0, rgba(panel, 1)], [1, rgba(panel, 1)]], inset: 48, shade: rgba(panel, 0.66), tag: tag.stops, tagInk: tag.ink,
            scene: (ctx, live) => { glow(ctx, 540, 600, 380, 'rgba(255,255,255,.22)'); frame(ctx, tier, tag.color, live); },
            creature: { y: topOf(foot, size), size, halo: 'rgba(255,255,255,.26)', glow: rgba(hex(name[1]), 0.75), ground: true },
            nameSize: f.size, nameY: fk === 'psa' ? 984 : 992, nameSpacing: f.upper ? 3 : 0, upper: Boolean(f.upper), nameWeight: Number(String(C.FONTS[f.name].weight).split(' ').pop()),
            name: [[0, name[0]], [0.5, name[1]], [1, name[2]]], nameUnder: rgba(panel, 1), nameShadow: rgba(panel, 0.95), sub: '#ffffff',
            panel: rgba(panel, 0.8), stroke: accent, stroke2: 'rgba(255,255,255,.22)', head: accent, ink: '#ffffff', ink2: '#e4e2ec', pip: mark(shape), pipColors: GEMS
        }, id);
    };

    // ---------- Řádek: Neobvyklá, Vzácná a Epická ----------
    // [jméno, písma, světlý (1) nebo tmavý (0) panel, barva panelu r,g,b, zvýraznění, barva jména, pata, značka, velikost]
    const ROW = {
        carodej: ['Čarodějova věž', 'lom', 0, '34,14,58', '#d9a6ff', '#f3deff', 0.615, 'hvezda'],
        stanice: ['Vesmírná stanice', 'tec', 0, '12,20,44', '#7feaff', '#dffaff', 0.555, 'sest'],
        vzducholod: ['Vzducholoď', 'abr', 0, '46,20,52', '#ffc27a', '#ffe6bc', 0.61, 'kruh'],
        stinohra: ['Stínohra', 'ele', 0, '30,8,20', '#ff9a6a', '#ffd9b4', 0.57, 'list'],
        sklarna: ['Sklárna', 'fra', 0, '36,16,30', '#ffb05c', '#ffe2b4', 0.555, 'kapka'],
        observator: ['Hvězdárna', 'kap', 0, '28,16,58', '#c9b0ff', '#efe4ff', 0.61, 'jiskra'],
        benatky: ['Noc v Benátkách', 'ele', 0, '22,18,60', '#ffcf7a', '#ffeec4', 0.61, 'kosoctverec'],
        korunystromu: ['Vesnice v korunách', 'buc', 0, '34,24,44', '#ffc47a', '#ffeccc', 0.62, 'list'],
        labyrint: ['Růžový labyrint', 'ele', 0, '14,28,56', '#c6b4ff', '#eee8ff', 0.5, 'kvet'],
        vily: ['Vílí mýtina', 'psa', 0, '24,30,24', '#ffa6dc', '#ffe0f4', 0.52, 'kvet'],
        dul: ['Trpasličí důl', 'lom', 0, '28,18,48', '#ffcf6a', '#ffeebc', 0.545, 'sest'],
        zenzahrada: ['Zenová zahrada', 'obl', 0, '40,20,62', '#ff9a9a', '#ffe6f0', 0.62, 'kruh'],

        divadlo: ['Staré divadlo', 'ele', 0, '58,10,22', '#ffcf7a', '#ffeabf', 0.61, 'hvezda'],
        tus: ['Kresba tuší', 'ant', 1, '250,248,242', '#b23a34', '#24242a', 0.615, 'kruh'],
        herbar: ['Zlatý herbář', 'ele', 0, '16,38,26', '#e6c878', '#fbe9b8', 0.61, 'list'],
        lekniny: ['Leknínové jezírko', 'psa', 0, '22,32,70', '#ffb9dc', '#ffe6f2', 0.62, 'kvet'],
        kintsugi: ['Zlatě spravené', 'kap', 0, '8,34,38', '#f0c25a', '#ffe6a4', 0.61, 'kosoctverec'],
        secese: ['Secesní zahrada', 'ele', 1, '248,240,222', '#a8553a', '#3c4a34', 0.61, 'kvet'],
        freska: ['Antická freska', 'kap', 1, '244,226,196', '#a63a24', '#4a1c12', 0.62, 'slunce'],
        astrolab: ['Astroláb', 'rim', 0, '14,20,42', '#e8bf6a', '#ffebb8', 0.6, 'jiskra'],
        terarium: ['Terárium', 'fra', 0, '18,36,24', '#bfe69a', '#f0ffe0', 0.62, 'list'],
        hracistrojek: ['Hrací strojek', 'ele', 0, '52,22,18', '#ffc9a6', '#ffe6d4', 0.6, 'srdce'],

        keramika: ['Glazovaná keramika', 'fra', 0, '8,58,62', '#ffcf9a', '#f2fffb', 0.61, 'kapka'],
        kuze: ['Ražená kůže', 'alf', 0, '54,24,10', '#f0c07a', '#ffe4bc', 0.61, 'kruh'],
        prouti: ['Proutěný košík', 'rup', 1, '255,246,222', '#a8641c', '#4a2a0c', 0.61, 'kvet'],
        macrame: ['Macramé', 'ele', 1, '252,247,236', '#5f7f68', '#384a3e', 0.61, 'kosoctverec'],
        kovani: ['Kované železo', 'lom', 0, '22,22,26', '#ff9a4a', '#ffe0c4', 0.61, 'stit'],
        kachle: ['Kachlová kamna', 'fra', 0, '24,42,22', '#ffbe6a', '#f6ffe2', 0.61, 'ctverec'],
        pernik: ['Zdobený perník', 'buc', 0, '66,30,12', '#ffd9d0', '#ffffff', 0.61, 'srdce'],
        batika: ['Batika', 'sha', 0, '32,28,72', '#ffb06a', '#fff0e2', 0.61, 'slunce'],
        plst: ['Plstěná krajina', 'buc', 1, '255,250,236', '#d0603a', '#2f5a3c', 0.61, 'list'],
        oblazky: ['Říční oblázky', 'fra', 0, '36,44,54', '#ffc9a0', '#f4f8ff', 0.61, 'kruh'],
        vosk: ['Včelí vosk', 'ant', 0, '62,36,6', '#ffd676', '#fff0c0', 0.61, 'sest'],
        quilling: ['Papírové spirály', 'psa', 1, '255,253,246', '#c8447a', '#2c5a62', 0.61, 'kvet'],
        pisek: ['Barevný písek', 'sha', 0, '74,30,16', '#7fe0d4', '#fff0dc', 0.61, 'slunce'],
        rezba: ['Lidová řezba', 'fra', 0, '56,32,12', '#ffd08a', '#fff0d2', 0.61, 'list'],
        smalt: ['Smaltovaná cedule', 'pla', 0, '10,20,72', '#ffd84a', '#ffffff', 0.61, 'hvezda']
    };
    const drawRow = (id) => (ctx, d, A) => {
        const [, fk, light, panel, accent, nameColor, foot, shape, size = 490] = ROW[id];
        const f = FONT[fk];
        const t = textsOf(d);
        const tag = tagOf(id);
        const tier = Cards.tierOf(id);
        const ink = light ? '#2a2622' : '#ffffff';
        const ink2 = light ? '#574e46' : '#e2dfe8';
        drawBg(ctx, A, rgba(panel, 1));
        drawBody(ctx, A, foot, size, light ? null : 'rgba(255,255,255,.3)', 0.8, light ? 0.3 : 0.45);
        // Panel v barvě materiálu, jméno je jeho hlavička; Vzácná má dvojitou linku, Epická svítící okraj
        const [px, py, pw, ph] = [58, 922, W - 116, 532];
        ctx.save(); shadow(ctx, tier === 'epicka' ? accent : 'rgba(0,0,0,.55)', tier === 'epicka' ? 34 : 26, 0, tier === 'epicka' ? 0 : 8); roundRect(ctx, px, py, pw, ph, 30); ctx.fillStyle = rgba(panel, light ? 0.93 : 0.86); ctx.fill(); ctx.restore();
        ctx.strokeStyle = accent; ctx.lineWidth = tier === 'neobvykla' ? 5 : 3; roundRect(ctx, px + 1, py + 1, pw - 2, ph - 2, 29); ctx.stroke();
        if (tier !== 'neobvykla') { ctx.save(); ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4; roundRect(ctx, px + 10, py + 10, pw - 20, ph - 20, 21); ctx.stroke(); ctx.restore(); }
        // Štítek vzácnosti nahoře uprostřed
        const label = tierLabel(id);
        const tf = F(f.head, 23, tag.ink, { weight: 700, spacing: 4 });
        const tw = textWidth(ctx, label, tf) + 56;
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.4)', 14, 0, 4); roundRect(ctx, 540 - tw / 2, 56, tw, 46, 23); ctx.fillStyle = linear(ctx, 540 - tw / 2, 0, 540 + tw / 2, 0, tag.stops); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; roundRect(ctx, 540 - tw / 2 + 1, 57, tw - 2, 44, 22); ctx.stroke();
        text(ctx, label, 542, 88, tf, 'center');
        // Jméno a podtitul
        const name = f.upper ? String(d.name).toUpperCase() : String(d.name);
        const nf = F(f.name, f.size * 0.82, nameColor, { weight: Number(String(C.FONTS[f.name].weight).split(' ').pop()) });
        const ns = fitSize(ctx, name, nf, 860, 40);
        ctx.save(); if (!light) shadow(ctx, 'rgba(0,0,0,.7)', 10, 0, 3); text(ctx, name, 540, fk === 'psa' || fk === 'cav' ? 998 : 1006, { ...nf, size: ns }, 'center'); ctx.restore();
        const sub = `${d.species} · ${d.color ? t.color : t.tier} · ${d.personality || 'zatím tajemství'}`;
        const sf = F(f.body, 27, ink2, { weight: 700 });
        text(ctx, sub, 540, 1046, { ...sf, size: fitSize(ctx, sub, sf, 880, 15) }, 'center');
        // Čtyři vlastnosti vedle sebe
        const cw = (pw - 48) / 4;
        const pip = mark(shape, { k: 0.86, glowing: !light, rim: light ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.85)', off: light ? 'rgba(60,50,40,.4)' : 'rgba(255,255,255,.42)', dark: light ? 'rgba(60,50,40,.06)' : 'rgba(255,255,255,.07)' });
        TRAIT_ORDER.forEach((tr, k) => {
            const cx = px + 24 + cw * (k + 0.5);
            const lf = F(f.head, 24, light ? accent : ink, { weight: 700, spacing: 1 });
            text(ctx, TRAIT_NAMES[tr], cx, 1096, { ...lf, size: fitSize(ctx, TRAIT_NAMES[tr], lf, cw - 18, 15) }, 'center');
            for (let q = 0; q < 5; q++) pip(ctx, cx + (q - 2) * 36, 1126, q < d.traits[tr], accent);
            if (k) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = accent; ctx.fillRect(px + 24 + cw * k, 1072, 1.6, 74); ctx.restore(); }
        });
        ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = accent; ctx.fillRect(px + 40, 1164, pw - 80, 1.8); ctx.restore();
        // Talent vlevo, obor a naučená věta vpravo
        const lx = px + 40; const colW = 412; const rx = px + pw - 40 - colW;
        const hf = F(f.body, 33, light ? accent : nameColor, { weight: 700 });
        const st = F('baloo', 27, accent, { weight: 700 });
        const pf = F(f.italic, 30, ink2, { weight: 600 });
        if (d.talent) {
            inline(ctx, [{ t: `${d.talent.name} `, f: hf }, { t: starText(d.talent.stars || 1), f: st }], lx, 1208, colW);
            paragraph(ctx, d.talent.text, lx, 1220, pf, colW, 172, 1.22, 16);
        } else text(ctx, 'Talent zatím žádný', lx, 1208, hf);
        inline(ctx, [{ t: d.obor ? `Obor ${d.obor.name} ` : 'Obor zatím žádný', f: hf }, d.obor ? { t: starText(d.obor.stars), f: st } : null], rx, 1208, colW);
        if (t.sentence) paragraph(ctx, `„${t.sentence}“`, rx, 1220, pf, colW, 172, 1.22, 15);
        // Pata
        const ff = F(f.body, 22, ink2, { weight: 600 });
        const footText = `${t.hatchedWord} ${t.date} · znamení ${d.sign ? d.sign.name : 'žádné'} · č. ${d.serial}`;
        text(ctx, footText, 540, 1428, { ...ff, size: fitSize(ctx, footText, ff, 860, 13) }, 'center');
    };

    // ---------- Papírky: Obyčejná ----------
    // [jméno, písma, barva papíru, inkoust, zvýraznění, pata, značka, uchycení papírku (paska, spendlik, steh, nic), velikost]
    const PAPER = {
        pohlednice: ['Pohlednice', 'cav', '#fffaf0', '#2f3a4c', '#c8423a', 0.592, 'kruh', 'paska'],
        jizdenka: ['Stará jízdenka', 'str', '#f3ecd6', '#23402f', '#2f7a52', 0.592, 'ctverec', 'nic'],
        kalendar: ['Trhací kalendář', 'alf', '#fffaf0', '#33261c', '#c2302a', 0.592, 'slunce', 'nic'],
        recept: ['Rodinný recept', 'cav', '#fff6df', '#4a2c18', '#b8622a', 0.592, 'srdce', 'paska'],
        noty: ['Notový papír', 'ele', '#fbf2dc', '#33261c', '#b2566a', 0.592, 'kruh', 'nic'],
        krizovka: ['Křížovka', 'str', '#fffdf6', '#1c1c1e', '#d0801a', 0.592, 'ctverec', 'nic'],
        obalka: ['Dopis v obálce', 'cav', '#fffaf0', '#3a2418', '#8a2434', 0.592, 'kosoctverec', 'nic'],
        karton: ['Kartonové divadlo', 'rup', '#f2dfc2', '#42301e', '#a8622a', 0.592, 'hvezda', 'paska'],
        nastenka: ['Korková nástěnka', 'rup', '#fff9e0', '#3a2a1a', '#d03a3a', 0.592, 'kruh', 'spendlik'],
        milimetr: ['Milimetrový papír', 'str', '#fff3ea', '#4a2a22', '#d0603a', 0.592, 'kosoctverec', 'nic'],
        negativ: ['Filmový pás', 'pla', '#fbeed4', '#3a2210', '#b0561a', 0.592, 'ctverec', 'nic'],
        fotoalbum: ['Rodinné album', 'ele', '#fbf4e4', '#3a2a20', '#8a5a34', 0.592, 'list', 'paska'],
        samolepky: ['Sešit se samolepkami', 'sha', '#ffffff', '#4a3a6a', '#e85a9a', 0.592, 'srdce', 'paska'],
        krida: ['Křídou na chodníku', 'sha', '#f4f4f0', '#36383c', '#3a8ac0', 0.592, 'hvezda', 'paska'],
        vodovky: ['Vodovky', 'cav', '#ffffff', '#2c3a5c', '#e0507a', 0.592, 'kapka', 'paska'],
        knofliky: ['Krabička knoflíků', 'fra', '#fffaf0', '#4a3222', '#c8443a', 0.592, 'kruh', 'steh'],
        prosivani: ['Prošívaná deka', 'fra', '#fffbf2', '#2c3a58', '#c23a4a', 0.592, 'ctverec', 'steh'],
        dzinovina: ['Džínovina', 'alf', '#fbf3e2', '#1f3558', '#d0782a', 0.592, 'hvezda', 'steh'],
        puzzle: ['Rozsypané puzzle', 'buc', '#fffaf0', '#2f4a34', '#3a8a5a', 0.592, 'ctverec', 'nic'],
        kostky: ['Stavebnice', 'buc', '#ffffff', '#1f2c4a', '#d8342c', 0.592, 'ctverec', 'nic']
    };
    const drawPaper = (id) => (ctx, d, A) => {
        const [, fk, paper, ink, accent, foot, shape, fix, size = 500] = PAPER[id];
        const f = FONT[fk];
        const t = textsOf(d);
        drawBg(ctx, A, paper);
        drawBody(ctx, A, foot, size, null, 0, 0.3);
        // Papírek: stín, plocha, tenká linka a uchycení; kreslí se kolem středu, pootočený
        const slip = (cx, cy, w, h, deg, pin, body) => {
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(deg * Math.PI / 180); ctx.translate(-w / 2, -h / 2);
            ctx.save(); shadow(ctx, 'rgba(30,20,10,.45)', 16, 0, 7); roundRect(ctx, 0, 0, w, h, 8); ctx.fillStyle = paper; ctx.fill(); ctx.restore();
            ctx.strokeStyle = accent; ctx.lineWidth = 2.4; ctx.save(); ctx.globalAlpha = 0.75; if (fix === 'steh') ctx.setLineDash([13, 9]); roundRect(ctx, 10, 10, w - 20, h - 20, 4); ctx.stroke(); ctx.restore();
            body();
            if (pin && fix === 'paska') for (const [x, r] of [[24, -38], [w - 24, 38]]) { ctx.save(); ctx.translate(x, 14); ctx.rotate(r * Math.PI / 180); ctx.globalAlpha = 0.62; ctx.fillStyle = accent; ctx.fillRect(-46, -14, 92, 28); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff'; ctx.fillRect(-46, -14, 92, 9); ctx.restore(); }
            if (pin && fix === 'spendlik') { ctx.save(); ctx.translate(w / 2, 6); shadow(ctx, 'rgba(0,0,0,.5)', 6, 3, 5); ctx.fillStyle = radial(ctx, -5, -5, 1, 17, [[0, '#ffffff'], [0.3, accent], [1, accent]]); ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
            ctx.restore();
        };
        // Štítek vzácnosti
        const label = tierLabel(id);
        const lf = F(f.head, 23, '#ffffff', { weight: 700, spacing: 3 });
        const lw = textWidth(ctx, label, lf) + 52;
        ctx.save(); shadow(ctx, 'rgba(0,0,0,.35)', 10, 0, 4); roundRect(ctx, 540 - lw / 2, 54, lw, 44, 8); ctx.fillStyle = ink; ctx.fill(); ctx.restore();
        text(ctx, label, 541.5, 84, lf, 'center');
        // Dva papírky s údaji
        slip(300, 1270, 456, 392, -1.1, false, () => {
            const hf = F(f.head, 22, accent, { weight: 700, spacing: 3 });
            text(ctx, 'VLASTNOSTI', 34, 58, hf);
            const pip = mark(shape, { k: 0.84, glowing: false, rim: ink, off: ink, dark: 'rgba(0,0,0,.04)' });
            TRAIT_ORDER.forEach((tr, k) => {
                const y = 84 + k * 74;
                const nf = F(f.body, 32, ink, { weight: 700 });
                text(ctx, TRAIT_NAMES[tr], 34, y + 40, { ...nf, size: fitSize(ctx, TRAIT_NAMES[tr], nf, 190, 18) });
                for (let q = 0; q < 5; q++) pip(ctx, 256 + q * 38, y + 30, q < d.traits[tr], accent);
                if (k < 3) { ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = ink; ctx.fillRect(34, y + 60, 388, 1.6); ctx.restore(); }
            });
        });
        slip(782, 1274, 480, 392, 0.9, false, () => {
            const x = 34; const w = 412;
            const hf = F(f.body, 32, ink, { weight: 700 });
            const st = F('baloo', 25, accent, { weight: 700 });
            const pf = F(f.italic, 30, ink, { weight: 500 });
            let y = 24;
            if (d.talent) { inline(ctx, [{ t: `${d.talent.name} `, f: hf }, { t: starText(d.talent.stars || 1), f: st }], x, y + 32, w); const b = paragraph(ctx, d.talent.text, x, y + 42, pf, w, 112, 1.2, 15); y += 42 + b.height + 14; }
            inline(ctx, [{ t: d.obor ? `Obor ${d.obor.name} ` : 'Obor zatím žádný', f: hf }, d.obor ? { t: starText(d.obor.stars), f: st } : null], x, y + 32, w);
            if (t.sentence) paragraph(ctx, `„${t.sentence}“`, x, y + 44, pf, w, 306 - y - 44, 1.2, 14);
            const mf = F(f.body, 22, ink, { weight: 500 });
            const a = `${t.hatchedWord} ${t.date}`;
            text(ctx, a, x, 336, { ...mf, size: fitSize(ctx, a, mf, w, 14) });
            const b = `znamení ${d.sign ? d.sign.name : 'žádné'} · č. ${d.serial}`;
            text(ctx, b, x, 363, { ...mf, size: fitSize(ctx, b, mf, w, 14) });
        });
        // Jméno na proužku papíru přes horní okraj papírků
        const name = f.upper ? String(d.name).toUpperCase() : String(d.name);
        const nf = F(f.name, f.size * 0.86, ink, { weight: Number(String(C.FONTS[f.name].weight).split(' ').pop()) });
        const ns = fitSize(ctx, name, nf, 700, 40);
        const sub = `${d.species} · ${d.color ? t.color : t.tier} · ${d.personality || 'zatím tajemství'}`;
        const sf = F(f.body, 28, ink, { weight: 600 });
        const ss = fitSize(ctx, sub, sf, 800, 15);
        const nw = Math.min(900, Math.max(520, textWidth(ctx, name, { ...nf, size: ns }) + 130, textWidth(ctx, sub, { ...sf, size: ss }) + 90));
        slip(540, 964, nw, 140, 0, true, () => {
            text(ctx, name, nw / 2, 78, { ...nf, size: ns }, 'center');
            text(ctx, sub, nw / 2, 117, { ...sf, size: ss, color: accent }, 'center');
        });
    };

    const DEFS = {};
    const add = (table, draw, live) => {
        for (const [id, def] of Object.entries(table)) DEFS[id] = { name: def[0], fonts: [...new Set([...fontList(def[1]), ...(table === TOP ? [] : ['baloo'])])], live: live(def), assets: { bg: `icons/karty/obraz-${id}.webp` }, draw: draw(id) };
    };
    add(TOP, drawTop, def => (def[7] === 'glint' ? 'glint' : `obr-${def[7]}`));
    add(ROW, drawRow, () => '');
    add(PAPER, drawPaper, () => '');
    C.addStyles(DEFS);
    C.OBRAZY_STYLES = Object.keys(DEFS);
})(typeof self !== 'undefined' ? self : this);
