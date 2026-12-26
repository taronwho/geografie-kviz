// Další Mega vzácné styly sběratelské karty 115–126 a 241–243 (docs/sovicka/24-styly-karet.md, přání uživatele 25. 12. 2026): Dračí poklad,
// Létající ostrovy, Ztracená Atlantida, Stroj času, Houbový hvozd, Kouzelná knihovna, Noc třešňových květů, Alchymická dílna,
// Chrám slunce, Cukrové království, Brána světů a Noční karneval. Pozadí s rámem jsou malované podklady (icons/karty/mega-*.webp,
// prompty docs/obrazky/114-dalsi-mega-karty.md, načtou se, až když se styl kreslí), tvora, jméno, vlastnosti, talent a obor kreslí
// plátno ve společné kostře nest-card-mega.js (C.MEGA_KIT.drawMega). Pohyb v okně karty jsou vrstvy .hn-live-* v src/input.css
// (počty v nest-cards-ui.js LIVE), sdílený obrázek je bez pohybu a místo něj má nakreslené jiskry a záři (scene).
(function (root) {
    'use strict';
    const C = root && root.MudrlantNestCard;
    if (!C || !C.MEGA_KIT) return;
    const { W, H, starPath, sparkle, shadow, noShadow, radial } = C.helpers;
    const { drawMega, glow } = C.MEGA_KIT;

    // Scéna: záře za tvorem vždy, ve sdíleném obrázku navíc rozsvícená místa [x %, y %, poloměr, barva] a jiskry [x %, y %, velikost]
    const scene = ({ back, lights = [], sparks = [], tint }) => (ctx, live) => {
        glow(ctx, 540, 600, 380, back);
        if (live) return;
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        for (const [x, y, r, c] of lights) glow(ctx, W * x / 100, H * y / 100, r, c, 0.75);
        ctx.restore();
        for (const [x, y, size] of sparks) sparkle(ctx, W * x / 100, H * y / 100, size, '#ffffff', tint);
    };

    // ---------- Vlastní značky vlastností: rozsvícená v barvě vlastnosti, zhasnutá jen obrys ----------
    const pip = (shape, { rim = '#fff3d0', dark = 'rgba(255,255,255,.1)', off = 'rgba(255,255,255,.42)', detail } = {}) => (ctx, x, y, on, c) => {
        ctx.save(); ctx.translate(x, y);
        ctx.beginPath(); shape(ctx);
        if (on) {
            shadow(ctx, c, 13); ctx.fillStyle = radial(ctx, -5, -6, 1, 24, [[0, '#ffffff'], [0.45, c], [1, c]]); ctx.fill(); noShadow(ctx);
            ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke();
            if (detail) detail(ctx, c);
        } else { ctx.fillStyle = dark; ctx.fill(); ctx.strokeStyle = off; ctx.lineWidth = 1.5; ctx.stroke(); }
        ctx.restore();
    };
    const circle = (r) => (ctx) => ctx.arc(0, 0, r, 0, Math.PI * 2);
    const PIP = {
        // Mince s vyraženou hvězdou
        coin: pip(circle(16), { rim: '#ffe9a6', detail: (ctx) => { ctx.strokeStyle = 'rgba(60,30,0,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = 'rgba(60,30,0,.55)'; starPath(ctx, 0, 0, 7, 3, 5); ctx.fill(); } }),
        // Obláček
        cloud: pip((ctx) => { ctx.moveTo(-14, 10); ctx.arc(-9, 3, 8, Math.PI * 0.7, Math.PI * 1.5); ctx.arc(1, -4, 10, Math.PI * 1.1, Math.PI * 1.85); ctx.arc(11, 3, 8, Math.PI * 1.4, Math.PI * 0.45); ctx.closePath(); }, { rim: '#ffffff' }),
        // Lastura
        shell: pip((ctx) => { ctx.moveTo(0, 15); ctx.lineTo(-17, -1); ctx.arc(0, -1, 17, Math.PI, 0); ctx.closePath(); }, { rim: '#fff0f5', detail: (ctx) => { ctx.strokeStyle = 'rgba(20,50,60,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) { ctx.moveTo(0, 13); ctx.lineTo(Math.sin(a) * 16, -Math.cos(a) * 15); } ctx.stroke(); } }),
        // Ozubené kolo
        gear: pip((ctx) => { for (let k = 0; k < 32; k++) { const r = k % 4 < 2 ? 17 : 12.5; const a = k / 32 * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }, { rim: '#ffe2a8', detail: (ctx) => { ctx.fillStyle = '#2a1908'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); } }),
        // Houba
        shroom: pip((ctx) => { ctx.moveTo(-17, 2); ctx.quadraticCurveTo(-15, -17, 0, -17); ctx.quadraticCurveTo(15, -17, 17, 2); ctx.lineTo(6, 2); ctx.lineTo(7, 16); ctx.lineTo(-7, 16); ctx.lineTo(-6, 2); ctx.closePath(); }, { rim: '#eafcff', detail: (ctx) => { ctx.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, r] of [[-7, -6, 2.6], [2, -11, 2.4], [8, -4, 2.8]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); } } }),
        // Zavřená kniha
        book: pip((ctx) => ctx.rect(-13, -16, 26, 32), { rim: '#ffe6ac', detail: (ctx) => { ctx.fillStyle = 'rgba(40,20,0,.45)'; ctx.fillRect(-9, -16, 2.5, 32); ctx.fillStyle = 'rgba(255,250,225,.9)'; ctx.fillRect(-3, -9, 12, 7); } }),
        // Třešňový květ
        blossom: pip((ctx) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; const p = (da, r) => [Math.cos(a + da) * r, Math.sin(a + da) * r]; if (!k) ctx.moveTo(...p(-0.62, 6)); ctx.quadraticCurveTo(...p(-0.6, 17), ...p(-0.14, 18)); ctx.lineTo(...p(0, 14)); ctx.lineTo(...p(0.14, 18)); ctx.quadraticCurveTo(...p(0.6, 17), ...p(0.62, 6)); } ctx.closePath(); }, { rim: '#fff0f6', detail: (ctx) => { ctx.fillStyle = '#ffe28a'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill(); } }),
        // Baňka s lektvarem
        flask: pip((ctx) => { ctx.moveTo(-5, -17); ctx.lineTo(5, -17); ctx.lineTo(5, -6); ctx.arc(0, 4, 13, -Math.PI * 0.32, Math.PI * 1.32); ctx.lineTo(-5, -6); ctx.closePath(); }, { rim: '#e9ffe9', detail: (ctx) => { ctx.fillStyle = '#b8763a'; ctx.fillRect(-6, -19, 12, 5); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(5, 2, 2.4, 0, Math.PI * 2); ctx.arc(2, 8, 1.7, 0, Math.PI * 2); ctx.fill(); } }),
        // Slunce s paprsky
        sun: pip((ctx) => { for (let k = 0; k < 24; k++) { const r = k % 2 ? 11 : 18; const a = k / 24 * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }, { rim: '#ffe9a8' }),
        // Lízátko se spirálou
        candy: pip(circle(16), { rim: '#ffffff', detail: (ctx) => { ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k <= 40; k++) { const a = k * 0.29; const r = 1 + k * 0.32; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); } }),
        // Krystal
        crystal: pip((ctx) => { ctx.moveTo(0, -19); ctx.lineTo(11, -7); ctx.lineTo(8, 13); ctx.lineTo(0, 19); ctx.lineTo(-8, 13); ctx.lineTo(-11, -7); ctx.closePath(); }, { rim: '#ffffff', detail: (ctx) => { ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(0, 19); ctx.moveTo(-11, -7); ctx.lineTo(0, -2); ctx.lineTo(11, -7); ctx.stroke(); } }),
        // Pěticípá hvězda z pouti
        star5: pip((ctx) => { for (let k = 0; k < 10; k++) { const r = k % 2 ? 8 : 19; const a = k / 10 * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }, { rim: '#fff0b8' })
    };

    const corners = (x, y, r, c, x2 = 100 - x, y2 = 100 - y) => [[x, y, r, c], [x2, y, r, c], [x, y2, r, c], [x2, y2, r, c]];
    const cornerSparks = (x, y, size, y2 = 100 - y) => [[x, y, size], [100 - x, y, size], [x, y2, size], [100 - x, y2, size]];
    const GEMS = { m: '#7ab0ff', o: '#ff6f86', h: '#ffd24a', p: '#5fe69c' };
    const PASTEL = { m: '#a9c9ff', o: '#ffa6c6', h: '#ffe08a', p: '#a0f0c4' };
    const style = (id, name, live, fonts, T) => ({
        name, fonts: [...new Set(Object.values(fonts))], live, assets: { bg: `icons/karty/mega-${id}.webp` }, draw: drawMega({ fonts, ...T }, id)
    });
    const ANTIQUA = { body: 'cormorant', italic: 'cormorantItalic' };

    C.addStyles({
        poklad: style('poklad', 'Dračí poklad', 'dragon', { tag: 'cinzel', name: 'fraunces', head: 'cinzel', ...ANTIQUA }, {
            bg: [[0, '#1a0806'], [0.5, '#3b1a08'], [1, '#0c0504']], inset: 92, shade: 'rgba(16,6,3,.72)',
            scene: scene({ back: 'rgba(255,170,70,.32)', lights: [...corners(12, 9, 110, 'rgba(255,90,40,.7)'), [28, 45, 80, 'rgba(255,160,60,.6)'], [72, 45, 80, 'rgba(255,160,60,.6)']], sparks: [[20, 50, 14], [34, 57, 12], [66, 56, 13], [82, 47, 15], [50, 56, 12], [24, 58, 10]], tint: 'rgba(255,200,90,1)' }),
            creature: { y: 412, size: 480, halo: 'rgba(255,190,90,.32)', glow: 'rgba(255,170,70,.8)', ground: true },
            nameSize: 100, nameWeight: 900, name: [[0, '#fff6cf'], [0.4, '#ffd257'], [0.65, '#e07a1e'], [0.8, '#ffe08a'], [1, '#c4451c']], nameUnder: '#2a0a04', nameShadow: 'rgba(255,120,40,.8)', sub: '#ffe0ae',
            panel: 'rgba(28,9,6,.84)', stroke: 'rgba(255,180,80,.8)', head: '#ffc766', ink: '#fff3e2', ink2: '#e6c5a4', pip: PIP.coin, pipColors: GEMS
        }),
        ostrovy: style('ostrovy', 'Létající ostrovy', 'isles', { tag: 'comfortaa', name: 'comfortaa', head: 'comfortaa', body: 'comfortaa', italic: 'comfortaa' }, {
            bg: [[0, '#8fd6e8'], [0.45, '#ffc3a6'], [1, '#3d4680']], inset: 92, shade: 'rgba(34,40,92,.6)',
            scene: scene({ back: 'rgba(255,240,200,.4)', lights: corners(10, 7, 90, 'rgba(120,210,255,.7)'), sparks: [[14, 27, 12], [23, 47, 12], [86, 46, 13], [30, 15, 12], [68, 22, 11], [58, 12, 9], [40, 30, 9]], tint: 'rgba(255,236,190,1)' }),
            creature: { y: 392, size: 480, halo: 'rgba(255,250,225,.42)', glow: 'rgba(255,255,255,.85)', ground: true },
            nameSize: 92, name: [[0, '#ffffff'], [0.45, '#ffe9c2'], [0.75, '#ffb9a8'], [1, '#a8e6ff']], nameUnder: '#232a63', nameShadow: 'rgba(40,40,110,.95)', sub: '#fff1dc',
            panel: 'rgba(38,46,104,.8)', stroke: 'rgba(255,232,190,.85)', head: '#ffdca0', ink: '#ffffff', ink2: '#cfd8ff', pip: PIP.cloud, pipColors: PASTEL
        }),
        atlantida: style('atlantida', 'Ztracená Atlantida', 'sunken', { tag: 'cinzel', name: 'cinzel', head: 'cinzel', ...ANTIQUA }, {
            bg: [[0, '#37b9bd'], [0.5, '#0d5c74'], [1, '#0a1f3a']], inset: 108, shade: 'rgba(4,26,48,.66)',
            scene: scene({ back: 'rgba(170,255,250,.28)', lights: corners(9, 7, 80, 'rgba(255,240,250,.6)'), sparks: [[24, 26, 11], [72, 30, 12], [28, 41, 10], [77, 45, 11], [38, 15, 12], [60, 13, 10], [68, 52, 9]], tint: 'rgba(180,255,250,1)' }),
            creature: { y: 472, size: 470, halo: 'rgba(200,255,250,.3)', glow: 'rgba(170,255,250,.8)', ground: true },
            nameSize: 92, nameY: 1003, nameWeight: 900, name: [[0, '#ffffff'], [0.4, '#c8fff4'], [0.7, '#5fd3cc'], [1, '#e8fff8']], nameUnder: '#04283a', nameShadow: 'rgba(0,30,50,.95)', sub: '#dcfff8',
            panel: 'rgba(5,38,58,.84)', stroke: 'rgba(150,225,205,.8)', head: '#a5f0dc', ink: '#f0fffc', ink2: '#b4dcdc', pip: PIP.shell, pipColors: PASTEL
        }),
        hodinar: style('hodinar', 'Stroj času', 'clock', { tag: 'oswald', name: 'abril', head: 'oswald', body: 'oldStdBold', italic: 'oldStdItalic' }, {
            bg: [[0, '#4a2c12'], [0.5, '#6b4620'], [1, '#1a1008']], inset: 92, shade: 'rgba(20,11,4,.6)',
            scene: scene({ back: 'rgba(255,214,130,.3)', lights: corners(10, 6.8, 90, 'rgba(90,180,255,.7)'), sparks: [[31, 30, 11], [69, 24, 12], [66, 46, 11], [36, 45, 10], [50, 16, 14], [72, 21, 9]], tint: 'rgba(130,205,255,1)' }),
            creature: { y: 396, size: 480, halo: 'rgba(255,224,150,.32)', glow: 'rgba(255,205,110,.85)', ground: true },
            nameSize: 98, nameY: 985, name: [[0, '#fff4d2'], [0.4, '#f0be62'], [0.6, '#a8692a'], [0.8, '#ffe2a0'], [1, '#c98a3c']], nameUnder: '#1c0f04', nameShadow: 'rgba(0,0,0,.9)', sub: '#ffe3b4',
            panel: 'rgba(32,19,8,.86)', stroke: 'rgba(230,170,90,.85)', head: '#8fd0ff', ink: '#fff2dc', ink2: '#e0c29a', pip: PIP.gear, pipColors: GEMS
        }),
        houby: style('houby', 'Houbový hvozd', 'shroom', { tag: 'fredoka', name: 'lilita', head: 'fredoka', body: 'fredoka', italic: 'fredoka' }, {
            bg: [[0, '#0a1a38'], [0.5, '#1c4a86'], [1, '#081422']], inset: 112, shade: 'rgba(5,18,34,.68)',
            scene: scene({ back: 'rgba(120,210,255,.3)', lights: [[22, 22, 200, 'rgba(80,240,240,.45)'], [80, 22, 200, 'rgba(240,110,255,.45)'], ...corners(10, 7, 100, 'rgba(110,220,255,.5)', 90, 89)], sparks: [[43, 17, 10], [58, 26, 12], [41, 29, 10], [62, 36, 9], [36, 42, 9], [55, 43, 10]], tint: 'rgba(255,240,150,1)' }),
            creature: { y: 370, size: 475, halo: 'rgba(150,230,255,.32)', glow: 'rgba(120,235,255,.85)', ground: true },
            nameSize: 100, nameY: 1000, name: [[0, '#eaffff'], [0.45, '#7ff0f0'], [0.75, '#a48cff'], [1, '#f08cff']], nameUnder: '#08162e', nameShadow: 'rgba(70,220,255,.85)', sub: '#d6f8ff',
            panel: 'rgba(8,24,44,.86)', stroke: 'rgba(110,230,240,.75)', head: '#e2a6ff', ink: '#f0fdff', ink2: '#b2d3e4', pip: PIP.shroom, pipColors: { m: '#6fb4ff', o: '#ff86d0', h: '#ffe27a', p: '#6ff0b4' }
        }),
        knihovna: style('knihovna', 'Kouzelná knihovna', 'library', { tag: 'playfair', name: 'playfairItalic', head: 'playfair', ...ANTIQUA }, {
            bg: [[0, '#3a2210'], [0.5, '#7a5228'], [1, '#1c1510']], inset: 92, shade: 'rgba(20,13,9,.68)',
            scene: scene({ back: 'rgba(255,220,140,.36)', lights: [[50, 21, 150, 'rgba(255,225,150,.5)'], [35, 17, 60, 'rgba(255,200,100,.7)'], [68, 12, 60, 'rgba(255,200,100,.7)'], [46, 36, 50, 'rgba(255,200,100,.6)'], ...corners(11, 4.5, 60, 'rgba(80,255,160,.7)', 89, 88)], sparks: [[42, 24, 9], [60, 28, 9], [30, 40, 10], [72, 44, 9], [55, 44, 8]], tint: 'rgba(255,214,120,1)' }),
            creature: { y: 356, size: 480, halo: 'rgba(255,230,160,.36)', glow: 'rgba(255,215,130,.85)', ground: true },
            nameSize: 104, nameY: 990, upper: false, nameSpacing: 1, name: [[0, '#fffbe8'], [0.45, '#ffdf94'], [0.75, '#d99a3e'], [1, '#ffe9b4']], nameUnder: '#1c0e04', nameShadow: 'rgba(0,0,0,.9)', sub: '#ffeecb',
            panel: 'rgba(30,19,12,.86)', stroke: 'rgba(224,178,92,.85)', head: '#7fe6ac', ink: '#fff6e4', ink2: '#dcc9a6', pip: PIP.book, pipColors: GEMS
        }),
        tresne: style('tresne', 'Noc třešňových květů', 'sakura', { tag: 'playfair', name: 'dancing', head: 'playfair', ...ANTIQUA }, {
            bg: [[0, '#2a1a4e'], [0.5, '#5b3f8c'], [1, '#241c46']], inset: 92, shade: 'rgba(24,16,56,.62)',
            scene: scene({ back: 'rgba(240,215,255,.3)', lights: [[50, 21, 230, 'rgba(240,230,255,.35)'], [12, 34, 70, 'rgba(255,180,90,.7)'], [88, 33, 70, 'rgba(255,180,90,.7)'], [11.5, 75, 60, 'rgba(255,180,90,.6)'], ...corners(10, 7, 90, 'rgba(255,150,200,.6)')], sparks: [[25, 30, 10], [72, 14, 12], [80, 25, 10], [18, 46, 10], [60, 42, 8], [34, 12, 8]], tint: 'rgba(255,190,225,1)' }),
            creature: { y: 464, size: 470, halo: 'rgba(255,225,245,.32)', glow: 'rgba(255,190,225,.85)', ground: true },
            nameSize: 108, nameY: 1007, nameSpacing: 0, upper: false, name: [[0, '#ffffff'], [0.45, '#ffd0e4'], [0.8, '#ff9cc6'], [1, '#ffe2b0']], nameUnder: '#2a1040', nameShadow: 'rgba(40,10,60,.95)', sub: '#ffe6f2',
            panel: 'rgba(40,22,70,.84)', stroke: 'rgba(255,196,130,.8)', head: '#ffc0da', ink: '#fff5fb', ink2: '#dcc8ea', pip: PIP.blossom, pipColors: PASTEL
        }),
        alchymie: style('alchymie', 'Alchymická dílna', 'alchemy', { tag: 'cinzel', name: 'pirata', head: 'cinzel', ...ANTIQUA }, {
            bg: [[0, '#0d1a12'], [0.5, '#2f5a40'], [1, '#0a120e']], inset: 96, shade: 'rgba(5,16,11,.72)',
            scene: scene({ back: 'rgba(140,255,170,.26)', lights: [...corners(11, 8, 110, 'rgba(60,255,130,.6)'), [28, 28, 150, 'rgba(90,255,140,.3)'], [74, 26, 150, 'rgba(190,90,255,.35)'], [16, 47, 90, 'rgba(255,180,80,.4)']], sparks: [[30, 20, 10], [70, 18, 10], [33, 44, 10], [78, 40, 10], [62, 48, 9]], tint: 'rgba(150,255,170,1)' }),
            creature: { y: 428, size: 478, halo: 'rgba(170,255,190,.3)', glow: 'rgba(120,255,160,.8)', ground: true },
            nameSize: 126, nameY: 1000, nameWeight: 400, upper: false, nameSpacing: 1, name: [[0, '#f2ffe8'], [0.4, '#9dffae'], [0.7, '#3ecf78'], [1, '#c79bff']], nameUnder: '#04140a', nameShadow: 'rgba(60,255,130,.75)', sub: '#dcffe2',
            panel: 'rgba(8,22,16,.86)', stroke: 'rgba(214,138,80,.85)', head: '#8dffb0', ink: '#f2fff4', ink2: '#b9d6c2', pip: PIP.flask, pipColors: { m: '#6fc0ff', o: '#ff7fb4', h: '#ffd84a', p: '#4af08c' }
        }),
        chram: style('chram', 'Chrám slunce', 'temple', { tag: 'cinzel', name: 'cinzelDeco', head: 'cinzel', ...ANTIQUA }, {
            bg: [[0, '#6b4420'], [0.45, '#e0a650'], [1, '#141c30']], inset: 86, shade: 'rgba(12,18,38,.6)',
            scene: scene({ back: 'rgba(255,240,180,.4)', lights: [[50, 34, 260, 'rgba(255,224,140,.4)'], ...corners(7.5, 5.2, 80, 'rgba(80,130,255,.75)')], sparks: [[24, 30, 9], [36, 42, 10], [66, 40, 9], [78, 28, 10], [60, 18, 8], [30, 54, 9], [72, 53, 9]], tint: 'rgba(255,220,130,1)' }),
            creature: { y: 462, size: 478, halo: 'rgba(255,244,200,.36)', glow: 'rgba(255,214,110,.9)', ground: true },
            nameSize: 92, nameY: 1003, nameWeight: 900, name: [[0, '#fffbe0'], [0.35, '#ffd95c'], [0.6, '#d08a1c'], [0.8, '#fff0a8'], [1, '#c47a14']], nameUnder: '#0e1530', nameShadow: 'rgba(0,0,0,.9)', sub: '#ffeec2',
            panel: 'rgba(14,24,54,.86)', stroke: 'rgba(255,206,96,.88)', head: '#7fe0dc', ink: '#fff8e4', ink2: '#cfd2e0', pip: PIP.sun, pipColors: { m: '#6fa8ff', o: '#ff8a6a', h: '#ffd23e', p: '#4fe0c0' }
        }),
        cukrarna: style('cukrarna', 'Cukrové království', 'candy', { tag: 'baloo', name: 'baloo', head: 'baloo', body: 'baloo', italic: 'baloo' }, {
            bg: [[0, '#bdf0e0'], [0.45, '#ffc4dc'], [1, '#3a1a22']], inset: 92, shade: 'rgba(48,16,28,.6)',
            scene: scene({ back: 'rgba(255,255,255,.4)', lights: corners(12, 7, 90, 'rgba(255,220,240,.5)', 88, 88), sparks: [[30, 14, 13], [44, 20, 11], [62, 12, 14], [70, 22, 11], [52, 30, 10], [34, 28, 11], [24, 82, 10], [77, 82, 10]], tint: 'rgba(255,255,255,1)' }),
            creature: { y: 378, size: 470, halo: 'rgba(255,250,252,.42)', glow: 'rgba(255,255,255,.9)', ground: true },
            nameSize: 110, nameY: 985, nameWeight: 800, name: [[0, '#ffffff'], [0.45, '#ffd3e6'], [0.75, '#ff8fbf'], [1, '#b8ffe2']], nameUnder: '#4a0e2c', nameShadow: 'rgba(80,10,46,.95)', sub: '#ffe8f2',
            panel: 'rgba(74,22,44,.84)', stroke: 'rgba(255,190,220,.9)', head: '#b4f5dc', ink: '#fff6fa', ink2: '#f0c6d8', pip: PIP.candy, pipColors: { m: '#5fa6ff', o: '#ff5f9e', h: '#ffb52e', p: '#3fcf92' }
        }),
        portal: style('portal', 'Brána světů', 'portal', { tag: 'chakraBold', name: 'chakraBold', head: 'chakraBold', body: 'rubik', italic: 'rubik' }, {
            bg: [[0, '#27506e'], [0.45, '#8f8ad8'], [1, '#1c1412']], inset: 118, shade: 'rgba(10,12,20,.6)',
            scene: scene({ back: 'rgba(230,240,255,.3)', lights: [[8.5, 7, 90, 'rgba(90,200,255,.65)'], [91.5, 7, 90, 'rgba(255,140,60,.65)'], [8.5, 92, 90, 'rgba(90,200,255,.65)'], [91.5, 92, 90, 'rgba(255,140,60,.65)'], [9, 63, 120, 'rgba(90,200,255,.5)'], [92, 63, 120, 'rgba(255,130,40,.55)']], sparks: [[50, 39, 16], [42, 28, 10], [59, 50, 10], [57, 27, 9], [41, 49, 9], [18, 20, 10], [82, 38, 10]], tint: 'rgba(200,220,255,1)' }),
            creature: { y: 471, size: 465, halo: 'rgba(240,240,255,.36)', glow: 'rgba(210,225,255,.9)', ground: true },
            nameSize: 98, nameY: 1008, nameSpacing: 4, name: [[0, '#ffffff'], [0.4, '#a6f0ff'], [0.7, '#c9a6ff'], [1, '#ffb070']], nameUnder: '#0a0e1a', nameShadow: 'rgba(0,0,0,.95)', sub: '#eaf2ff',
            panel: 'rgba(14,16,26,.86)', stroke: 'rgba(200,190,255,.75)', head: '#ffbe84', ink: '#f5f7ff', ink2: '#c0c8dc', pip: PIP.crystal, pipColors: { m: '#5fd0ff', o: '#ff7a5a', h: '#ffc13e', p: '#8f9cff' }
        }),
        karneval: style('karneval', 'Noční karneval', 'fair', { tag: 'oswald', name: 'alfa', head: 'oswald', body: 'rubik', italic: 'rubik' }, {
            bg: [[0, '#5a1022'], [0.4, '#2b2a7c'], [1, '#1c2048']], inset: 92, shade: 'rgba(18,18,56,.6)',
            scene: scene({ back: 'rgba(255,225,190,.28)', lights: [...corners(7.5, 5.5, 80, 'rgba(255,220,130,.6)'), [17, 20, 70, 'rgba(70,240,220,.5)'], [27, 18.5, 60, 'rgba(255,80,140,.5)'], [36, 15, 60, 'rgba(255,210,100,.5)'], [64, 15, 60, 'rgba(70,240,220,.5)'], [73, 18.5, 60, 'rgba(255,80,140,.5)'], [83, 20, 60, 'rgba(255,210,100,.5)'], [17.5, 37.5, 130, 'rgba(255,200,230,.35)']], sparks: [...cornerSparks(7.5, 5.5, 15), [40, 23, 10], [62, 24, 10], [56, 14, 9], [80, 27, 9]], tint: 'rgba(255,224,140,1)' }),
            creature: { y: 422, size: 478, halo: 'rgba(255,235,200,.32)', glow: 'rgba(255,214,140,.85)', ground: true },
            nameSize: 92, nameY: 1000, nameWeight: 400, name: [[0, '#fffbe0'], [0.45, '#ffd76a'], [0.75, '#ff8f5a'], [1, '#ff6f9e']], nameUnder: '#1c0a30', nameShadow: 'rgba(20,10,50,.95)', sub: '#ffeccb',
            panel: 'rgba(26,22,66,.86)', stroke: 'rgba(255,208,110,.88)', head: '#ffd36a', ink: '#fff8ee', ink2: '#cfc8ec', pip: PIP.star5, pipColors: { m: '#5fc0ff', o: '#ff5f8a', h: '#ffd23e', p: '#4fe6c4' }
        }),
        // 241–243 (25. 12. 2026)
        klenotnice: style('klenotnice', 'Královská klenotnice', 'obr-gold', { tag: 'cinzel', name: 'cinzelDeco', head: 'cinzel', ...ANTIQUA }, {
            bg: [[0, '#3a1030'], [0.5, '#7a3a4a'], [1, '#1c0a1c']], inset: 118, shade: 'rgba(28,8,26,.68)',
            scene: scene({ back: 'rgba(255,220,150,.32)', lights: corners(9, 6.5, 90, 'rgba(255,215,120,.6)'), sparks: [[26, 46, 12], [74, 47, 12], [32, 42, 9], [69, 43, 10], [40, 20, 9], [60, 26, 8]], tint: 'rgba(255,220,130,1)' }),
            creature: { y: 408, size: 465, halo: 'rgba(255,230,170,.34)', glow: 'rgba(255,205,110,.9)', ground: true },
            nameSize: 88, nameY: 990, nameWeight: 900, name: [[0, '#fff8d8'], [0.4, '#ffd866'], [0.65, '#c4862a'], [0.85, '#fff0b0'], [1, '#d4923a']], nameUnder: '#240818', nameShadow: 'rgba(0,0,0,.9)', sub: '#ffe9c4',
            panel: 'rgba(40,10,34,.86)', stroke: 'rgba(255,208,110,.9)', head: '#ffd37a', ink: '#fff6ec', ink2: '#e8c8d0', pip: PIP.crystal, pipColors: GEMS
        }),
        mesicnipalac: style('mesicnipalac', 'Měsíční palác', 'obr-stars', { tag: 'cinzel', name: 'cinzel', head: 'cinzel', ...ANTIQUA }, {
            bg: [[0, '#0c1636'], [0.5, '#5a7ab0'], [1, '#0c1430']], inset: 100, shade: 'rgba(10,18,46,.6)',
            scene: scene({ back: 'rgba(225,238,255,.3)', lights: corners(9, 6.5, 90, 'rgba(210,230,255,.65)'), sparks: [[24, 24, 10], [72, 14, 11], [34, 14, 9], [78, 32, 10], [20, 40, 9]], tint: 'rgba(200,225,255,1)' }),
            creature: { y: 396, size: 460, halo: 'rgba(235,244,255,.36)', glow: 'rgba(200,225,255,.9)', ground: true },
            nameSize: 92, nameY: 992, nameWeight: 900, name: [[0, '#ffffff'], [0.45, '#d5e6ff'], [0.75, '#8fb0e6'], [1, '#f2f7ff']], nameUnder: '#0a1230', nameShadow: 'rgba(0,4,30,.95)', sub: '#e4eeff',
            panel: 'rgba(14,24,56,.84)', stroke: 'rgba(205,224,255,.85)', head: '#bcd6ff', ink: '#f6f9ff', ink2: '#bccbe6', pip: PIP.star5, pipColors: PASTEL
        }),
        zivly: style('zivly', 'Chrám živlů', 'obr-elements', { tag: 'cinzel', name: 'cinzelDeco', head: 'cinzel', ...ANTIQUA }, {
            bg: [[0, '#4a3a3a'], [0.5, '#b8a48c'], [1, '#22242c']], inset: 100, shade: 'rgba(20,22,32,.7)',
            scene: scene({ back: 'rgba(255,250,235,.3)', lights: [[9, 6.5, 100, 'rgba(255,110,40,.8)'], [90, 6.5, 100, 'rgba(235,240,255,.6)'], [9, 94, 100, 'rgba(80,170,255,.8)'], [90, 94, 100, 'rgba(110,240,110,.7)']], sparks: [[30, 22, 10], [70, 26, 10], [28, 44, 9], [74, 44, 9]], tint: 'rgba(255,236,190,1)' }),
            creature: { y: 446, size: 470, halo: 'rgba(255,250,230,.34)', glow: 'rgba(255,240,200,.85)', ground: true },
            nameSize: 88, nameY: 1000, nameWeight: 900, name: [[0, '#ff9a5c'], [0.35, '#ffffff'], [0.65, '#8fd0ff'], [1, '#8ff09a']], nameUnder: '#14161e', nameShadow: 'rgba(0,0,0,.95)', sub: '#fff4de',
            panel: 'rgba(24,26,38,.86)', stroke: 'rgba(255,214,140,.85)', head: '#ffd79a', ink: '#ffffff', ink2: '#d2d4e0', pip: PIP.sun, pipColors: { m: '#5fb4ff', o: '#ff6a3a', h: '#e8eefc', p: '#5fe06a' }
        })
    });
    C.MEGA_DALSI = ['poklad', 'ostrovy', 'atlantida', 'hodinar', 'houby', 'knihovna', 'tresne', 'alchymie', 'chram', 'cukrarna', 'portal', 'karneval', 'klenotnice', 'mesicnipalac', 'zivly'];
})(typeof self !== 'undefined' ? self : this);
