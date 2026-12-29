// Vánoční dárek od Mudrlanta (docs/sovicka/101-vanocni-darek.md): dárek ve Vánočním obalu (nest-obaly.js, obal 'vanoce') nepřijde
// v obyčejném okně, ale ve scéně štědrovečerní noci se stromečkem a sněhem. Modul má dvě použití:
//   okno na Dnes (gift-notice.js, popupHtml a playPopup): přes celou obrazovku přiletí Mudrlant v červené čepici a shodí dárek pod stromeček,
//   rozbalení po Přijmout (nest-rozbaleni-ui.js): unwrapHtml, plan a mount. Pořadí kroků (data-unwrap na okně): fly (přílet, jen
//     jednou za spuštění aplikace, i když ho hráč viděl v okně na Dnes), shut (víko poskakuje a zpod něj prosvítá světlo), loose
//     (nádech), burst (víko odletí, světlo vyšlehne ke hvězdě na stromečku), small (peříčka a předměty vyletí z krabice jeden po
//     druhém), hero (velké věci po jedné od nejmenší po největší: pomůcky, balíčky karet, karty, tvorové a nakonec vejce) a open
//     (panel s celým obsahem a Hotovo kreslí nest-rozbaleni-ui.js). Klepnutí přeskočí vždy na další krok.
// Druh tvora ve vejci ani barvu dospělého scéna neprozradí. Bez pohybu (prefers-reduced-motion): scéna v klidu a rovnou obsah.
// Obrázky icons/darky/ (docs/obrazky/110-vanocni-darek.md) nejsou v precache: když se nenačtou, zůstane barevné pozadí a obrázek obalu.
// Sníh, jiskry a prach kreslí jeden canvas, pohyb dělá Web Animations API a CSS (.vd-* v src/input.css). Žádné inline styly (CSP).
// Čisté funkce (popupHtml, unwrapHtml, beatsOf, plan) testuje tests/vanocni-darek.test.js.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantVanocniDarek = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const WRAP = 'vanoce';
    const ART = { night: 'icons/darky/vanocni-noc.webp', owl: 'icons/darky/mudrlant-vanocni-leti.webp', box: 'icons/darky/vanocni-krabice.webp', lid: 'icons/darky/vanocni-viko.webp' };
    const KICKER = 'Krásné Vánoce';
    const LIGHTS = 18;
    // Délky kroků v ms; small roste s počtem věcí, poslední velká věc (vejce) má víc času
    const TIMES = { fly: 2900, shut: 1900, loose: 420, burst: 1450, small: 1250, item: 150, hero: 1650, last: 2900 };
    // Jak dlouho se čeká na obrázky scény, než se rozběhne
    const WAIT = 1600;
    const HATCH = 'Co se z něj vylíhne, ukáže až líhnutí.';
    // Přílet už hráč v tomhle spuštění aplikace viděl (okno na Dnes nebo první rozbalení)
    let flown = false;

    const is = (wrap) => wrap === WRAP;

    // ----- HTML scény -----
    // Obrázek scény: pozadí, světýlka, hvězda, kužel světla, dárek (krabice, víko a pod nimi obrázek obalu pro případ, že se nenačtou)
    // a letící Mudrlant. wrapImg = HTML obrázku obalu (nest-obaly.js wrapArt)
    const sceneHtml = (wrapImg) => `<div class="vd-back" aria-hidden="true"></div>
            <div data-vd-scene class="vd-scene">
                <img src="${ART.night}" alt="" class="vd-night" data-vd-art="night">
                <span class="vd-lights" aria-hidden="true">${'<i></i>'.repeat(LIGHTS)}</span>
                <span class="vd-treeglow" aria-hidden="true"></span>
                <span class="vd-star" aria-hidden="true"></span>
                <span class="vd-dim" aria-hidden="true"></span>
                <span class="vd-beam" aria-hidden="true"></span>
                <span class="vd-shadow" aria-hidden="true"></span>
                <span data-vd-gift class="vd-gift"><span class="vd-halo" aria-hidden="true"></span>${wrapImg}<img src="${ART.box}" alt="" class="vd-part vd-box" data-vd-art="box"><img src="${ART.lid}" alt="" class="vd-part vd-lid" data-vd-art="lid"></span>
                <span data-vd-owl class="vd-owl"><img src="${ART.owl}" alt="" data-vd-art="owl"></span>
            </div>
            <canvas class="vd-fx" data-vd-fx aria-hidden="true"></canvas>`;

    // Scéna v okně s dárkem na Dnes: art = obrázek obalu, badge = HTML štítku s počtem dárků
    const popupHtml = (esc, art, badge = '') => `<div data-vd="popup" class="vd">${sceneHtml(`<img src="${esc(art)}" alt="" data-gift-popup-art class="vd-wrap">`)}${badge}</div>`;

    // Celé okno rozbalení: scéna, místo pro věci z krabice, karta dole (od koho, poznámka) a místo pro panel s obsahem.
    // h = { esc, img, Nest }; u = { wrap, head, from, note } jako stageHtml v nest-rozbaleni-ui.js
    const unwrapHtml = (h, u) => {
        const { esc, img, Nest } = h;
        const wrap = Nest.cleanWrap(u.wrap);
        const from = u.from ? `<p data-unwrap-from class="hn-ink-2 wrap-anywhere text-[12.5px] font-bold leading-snug">Od: ${esc(u.from)}</p>` : '';
        const note = u.note ? `<p data-unwrap-note class="hn-ink-2 wrap-anywhere text-[13px] font-semibold italic leading-snug">„${esc(u.note)}“</p>` : '';
        return `<div data-vd="full" data-unwrap-gift="${esc(wrap)}" class="vd absolute inset-0">${sceneHtml(img(Nest.wrapArt(wrap), 'vd-wrap hn-wrap-art', `${Nest.WRAPS[wrap].name} obal`))}</div>
            <ul data-vd-small class="vd-small" aria-hidden="true"></ul>
            <div data-vd-hero class="vd-hero" aria-live="polite"></div>
            <div data-unwrap-head class="vd-head hn-unwrap-card hn-panel rounded-2xl px-3 py-2 text-center">
                <p class="vd-kicker leading-tight">${KICKER}</p>
                <p id="nest-unwrap-title" class="hn-ink wrap-anywhere text-[16px] font-black leading-tight">${esc(u.head || 'Dárek')}</p>
                ${from}${note}
            </div>
            <div data-unwrap-stage class="relative grid min-h-0 w-full max-w-sm flex-1 place-items-center">
                <div data-unwrap-reveal class="hn-unwrap-reveal col-start-1 row-start-1 w-full" aria-live="polite"></div>
            </div>
            <span class="vd-flash pointer-events-none absolute inset-0" aria-hidden="true"></span>`;
    };

    // ----- Co a v jakém pořadí z krabice vyletí -----
    // Vzácnost vejce pro barvu paprsků: legend | super | ''
    const rareOf = (Nest, c) => (Nest.isLegendEgg && Nest.isLegendEgg(c.eg) ? 'legend' : Nest.isSuperEgg && Nest.isSuperEgg(c.eg) ? 'super' : '');
    const RANK = { '': 0, super: 1, legend: 2 };
    // Víc věcí stejného druhu než max se ukáže naráz (group = název skupiny)
    const beatsFrom = (list, max, group) => (list.length > max ? [{ pics: list.flatMap(b => b.pics), title: group(list.length), sub: '', rare: list.reduce((r, b) => (RANK[b.rare] > RANK[r] ? b.rare : r), '') }] : list);
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const eggBeat = (h, c) => ({ kind: 'egg', pics: [h.thumb(c, 'vd-pic')], title: h.Nest.eggTierName(c), sub: HATCH, rare: rareOf(h.Nest, c) });
    // Dospělý tvor i mládě: jméno, druh a fáze (barvu mláděte v dospělosti neprozradí, je to překvapení)
    const beingBeat = (h, raw) => {
        const { Nest } = h;
        const c = h.BalickyUi && h.BalickyUi.beingLook ? h.BalickyUi.beingLook(Nest, raw) : raw;
        const sp = Nest.SPECIES[c.sp];
        return { kind: 'being', pics: [h.thumb(c, 'vd-pic')], title: c.name || (sp ? sp.short : ''), sub: [c.name && sp ? sp.short : '', Nest.phaseNames(c.sp)[Nest.phaseOf(c)]].filter(Boolean).join(' · '), rare: '' };
    };
    const cardBeat = (h, key, card) => ({ kind: 'card', pics: [h.cardThumb ? h.cardThumb(key, card, 'vd-card') : ''], title: `Karta: ${h.Nest.SPECIES[card.sp] ? h.Nest.SPECIES[card.sp].short : ''}`, sub: h.Nest.Cards.tierName(h.Nest.Cards.tierOf(card.s)), rare: '' });
    // u = co se rozbaluje (nest-rozbaleni-ui.js revealHtml). Vrací { small: [{ art, n }], heroes: [{ kind, pics, title, sub, rare }] }
    const beatsOf = (h, u) => {
        const { Nest } = h;
        if (u.kind === 'karta' && u.card) return { small: [], heroes: [cardBeat(h, u.cardKey || '', u.card)] };
        if (u.kind !== 'balicek') return { small: [], heroes: u.c ? [u.c.hatched ? beingBeat(h, u.c) : eggBeat(h, u.c)] : [] };
        const got = u.got || {};
        const small = [
            ...(got.f ? [{ art: h.feather('vd-item-art'), n: got.f }] : []),
            ...Object.entries(got.i || {}).filter(([id, n]) => Nest.ITEMS[id] && n > 0).map(([id, n]) => ({ art: h.img(Nest.itemArt(id), 'vd-item-art'), n }))
        ];
        const tools = Nest.POMUCKA_IDS.filter(id => got.u && got.u[id] > 0);
        const toolPic = (id) => `<span class="vd-count">${h.img(Nest.pomuckaArt(id), 'vd-pic')}${got.u[id] > 1 ? `<b>${got.u[id]}×</b>` : ''}</span>`;
        const toolBeat = !tools.length ? [] : [tools.length === 1
            ? { kind: 'tool', pics: [toolPic(tools[0])], title: Nest.POMUCKY[tools[0]].name, sub: Nest.POMUCKY[tools[0]].what, rare: '' }
            : { kind: 'tool', pics: tools.map(toolPic), title: 'Pomůcky do her', sub: tools.map(id => Nest.POMUCKY[id].name).join(', '), rare: '' }];
        const packs = (got.p || []).map(p => ({ kind: 'pack', pics: [h.BalickyUi.thumbHtml(p.t, 'vd-card')], title: Nest.packTypeName(p.t), sub: Nest.packTypeText(p.t), rare: '' }));
        const cards = (got.k || []).map(k => cardBeat(h, k.key, k.card));
        const beings = (got.t || []).filter(x => x && x.c).map(x => beingBeat(h, x.c));
        const eggs = (got.e || []).filter(e => e && e.c).map(e => eggBeat(h, e.c)).sort((a, b) => RANK[a.rare] - RANK[b.rare]);
        return {
            small,
            heroes: [...toolBeat, ...beatsFrom(packs, 2, n => plural(n, 'balíček karet', 'balíčky karet', 'balíčků karet')), ...beatsFrom(cards, 2, n => plural(n, 'karta', 'karty', 'karet')),
                ...beings, ...eggs]
        };
    };
    const itemHtml = (x) => `<li class="vd-item"><span class="vd-disc">${x.art}</span><b>${x.n}×</b></li>`;
    const heroHtml = (h, b) => `<span class="vd-rays" aria-hidden="true"></span><span class="vd-aura" aria-hidden="true"></span>
            <div class="vd-hero-pics" data-vd-n="${Math.min(b.pics.length, 6)}">${b.pics.join('')}</div>
            <div class="vd-hero-text"><p data-vd-title class="vd-hero-title wrap-anywhere">${h.esc(b.title)}</p>${b.sub ? `<p data-vd-sub class="vd-hero-sub wrap-anywhere">${h.esc(b.sub)}</p>` : ''}</div>`;

    // Kroky rozbalení: [{ phase, ms, hero }]. fly = s příletem (výchozí podle toho, jestli ho hráč už viděl), still = bez pohybu
    const plan = (h, u, { still = false, fly = !flown } = {}) => {
        const beats = beatsOf(h, u);
        if (still) return { beats, steps: [{ phase: 'shut', ms: 900 }] };
        const steps = [...(fly ? [{ phase: 'fly', ms: TIMES.fly }] : []), { phase: 'shut', ms: TIMES.shut }, { phase: 'loose', ms: TIMES.loose }, { phase: 'burst', ms: TIMES.burst }];
        if (beats.small.length) steps.push({ phase: 'small', ms: TIMES.small + beats.small.length * TIMES.item });
        beats.heroes.forEach((b, i) => steps.push({ phase: 'hero', ms: i === beats.heroes.length - 1 ? TIMES.last : TIMES.hero, hero: i }));
        return { beats, steps };
    };
    // Kam skočí klepnutí: z příletu na stojící dárek, z čekání rovnou na otevření, jinak na další krok
    const skipTo = (steps, i) => {
        const now = steps[i];
        if (now && (now.phase === 'shut' || now.phase === 'loose')) { const b = steps.findIndex(s => s.phase === 'burst'); return b < 0 ? steps.length : b; }
        return i + 1;
    };

    // ----- Canvas: sníh, jiskry, prach a kometa ke hvězdě -----
    const rand = (a, b) => a + Math.random() * (b - a);
    const GOLD = ['#fff6d8', '#ffe08a', '#f6c453', '#ffffff'];
    const RARE = { '': GOLD, super: ['#ffffff', '#e9d5ff', '#c4a3ff', '#ffe08a'], legend: ['#ffffff', '#ffe08a', '#ffb347', '#ff8a5c'] };
    const makeFx = (canvas) => {
        const g = canvas && canvas.getContext ? canvas.getContext('2d') : null;
        let W = 0;
        let H = 0;
        let raf = 0;
        let last = 0;
        let dead = false;
        let flakes = [];
        let parts = [];
        const size = () => {
            if (!g) return;
            const dpr = Math.min(2, root.devicePixelRatio || 1);
            W = canvas.clientWidth || 360;
            H = canvas.clientHeight || 640;
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        const flake = (top) => { const near = Math.random() ** 2; return { x: rand(-10, W + 10), y: top ? -8 : rand(-10, H), r: 0.8 + near * 3, v: 16 + near * 46, sway: rand(6, 20), f: rand(0.3, 0.9), p: rand(0, 6.3), a: 0.35 + near * 0.55 }; };
        const star = (x, y, r, rot) => {
            g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
            for (let k = 0; k < 8; k += 1) { const q = k % 2 ? r * 0.32 : r; const t = (k * Math.PI) / 4; g[k ? 'lineTo' : 'moveTo'](Math.cos(t) * q, Math.sin(t) * q); }
            g.closePath(); g.fill(); g.restore();
        };
        const crystal = (x, y, r, rot) => {
            g.save(); g.translate(x, y); g.rotate(rot); g.lineWidth = Math.max(0.8, r * 0.18); g.beginPath();
            for (let k = 0; k < 6; k += 1) { const t = (k * Math.PI) / 3; const c = Math.cos(t); const s = Math.sin(t); g.moveTo(0, 0); g.lineTo(c * r, s * r); for (const d of [-0.5, 0.5]) { g.moveTo(c * r * 0.58, s * r * 0.58); g.lineTo(c * r * 0.58 + Math.cos(t + d) * r * 0.36, s * r * 0.58 + Math.sin(t + d) * r * 0.36); } }
            g.stroke(); g.restore();
        };
        const draw = (dt, t) => {
            g.clearRect(0, 0, W, H);
            g.fillStyle = '#fff';
            flakes = flakes.map((f) => { f.y += f.v * dt; return f.y > H + 8 ? flake(true) : f; });
            for (const f of flakes) { g.globalAlpha = f.a; g.beginPath(); g.arc(f.x + Math.sin(t * f.f + f.p) * f.sway, f.y, f.r, 0, 6.3); g.fill(); }
            parts = parts.filter((p) => { p.t += dt; return p.t < p.life; });
            for (const p of parts) {
                if (p.t < 0) continue;
                p.vx *= 1 - p.drag * dt; p.vy = p.vy * (1 - p.drag * dt) + p.gr * dt;
                p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
                const k = p.t / p.life;
                g.globalAlpha = Math.max(0, Math.min(1, k < 0.12 ? k / 0.12 : (1 - k) / 0.55)) * p.a;
                g.fillStyle = p.c; g.strokeStyle = p.c;
                const r = p.r * (p.twinkle ? 0.7 + 0.45 * Math.sin(p.t * 14 + p.rot) : 1);
                if (p.kind === 'star') star(p.x, p.y, r, p.rot);
                else if (p.kind === 'crystal') crystal(p.x, p.y, r, p.rot);
                else { g.beginPath(); g.arc(p.x, p.y, r, 0, 6.3); g.fill(); }
            }
            g.globalAlpha = 1;
        };
        const frame = (now) => {
            raf = 0;
            if (dead || !canvas.isConnected) return;
            const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
            last = now;
            draw(dt, now / 1000);
            raf = root.requestAnimationFrame(frame);
        };
        const add = (p) => { if (parts.length < 420) parts.push({ x: 0, y: 0, vx: 0, vy: 0, gr: 90, drag: 1.4, r: 4, rot: rand(0, 6.3), spin: rand(-3, 3), c: '#fff', a: 1, t: 0, life: 1.2, kind: 'dot', twinkle: false, ...p }); };
        return {
            start: () => { if (!g || !root.requestAnimationFrame) return; size(); flakes = Array.from({ length: Math.round(Math.min(110, 26 + (W * H) / 5200)) }, () => flake(false)); if (!raf) raf = root.requestAnimationFrame(frame); },
            // Klid bez pohybu: jeden nakreslený snímek sněhu
            still: () => { if (!g) return; size(); flakes = Array.from({ length: 46 }, () => flake(false)); draw(0, 0); },
            size,
            // Sníh rozvířený dopadem dárku
            puff: (x, y, w) => { for (let i = 0; i < 46; i += 1) { const a = rand(Math.PI * 1.02, Math.PI * 1.98); const v = rand(40, 190); add({ x: x + rand(-w, w) * 0.4, y: y + rand(-4, 3), vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * 0.7, gr: 210, drag: 2.2, r: rand(1.6, 5.5), a: 0.85, life: rand(0.5, 1.1) }); } },
            // Výbuch jisker z krabice (up = hlavně nahoru)
            burst: (x, y, n, power, colors = GOLD, up = false) => {
                for (let i = 0; i < n; i += 1) {
                    const a = up ? rand(-Math.PI * 0.86, -Math.PI * 0.14) : rand(0, Math.PI * 2);
                    const v = power * (0.35 + Math.random() * 0.95);
                    const kind = i % 5 === 0 ? 'crystal' : i % 2 ? 'star' : 'dot';
                    add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: up ? 190 : 70, drag: 1.5, r: kind === 'crystal' ? rand(6, 11) : kind === 'star' ? rand(4, 9) : rand(1.5, 3.4), c: kind === 'crystal' ? '#f2f8ff' : colors[i % colors.length], life: rand(1, 2.1), kind, twinkle: kind === 'star' });
                }
            },
            // Kometa: jiskry se spirálou stáčí z krabice ke hvězdě na stromečku
            comet: (x0, y0, x1, y1, ms) => {
                for (let i = 0; i < 120; i += 1) {
                    const k = i / 120;
                    const w = Math.sin(k * Math.PI * 4 + (i % 2 ? Math.PI : 0)) * (1 - k) * Math.abs(y0 - y1) * 0.2;
                    add({ x: x0 + (x1 - x0) * k + w + rand(-4, 4), y: y0 + (y1 - y0) * k + rand(-4, 4), vx: rand(-10, 10), vy: rand(-12, 16), gr: 26, drag: 0.6, r: rand(2, 6.5), c: GOLD[i % GOLD.length], t: -k * (ms / 1000), life: rand(0.5, 1.1), kind: i % 3 ? 'star' : 'dot', twinkle: true });
                }
            },
            // Zlatý prach nad otevřenou krabicí
            dust: (x, y, w) => { for (let i = 0; i < 5; i += 1) add({ x: x + rand(-w, w) * 0.5, y: y + rand(-6, 6), vx: rand(-14, 14), vy: rand(-110, -50), gr: -10, drag: 0.4, r: rand(1.4, 4.4), c: GOLD[i % GOLD.length], life: rand(0.9, 1.9), kind: i % 2 ? 'star' : 'dot', twinkle: true, a: 0.9 }); },
            stop: () => { dead = true; if (raf && root.cancelAnimationFrame) root.cancelAnimationFrame(raf); raf = 0; }
        };
    };

    // ----- Pohyb -----
    let kept = null;
    // Obrázky scény do mezipaměti předem (dárek ve Vánočním obalu čeká)
    const preload = () => {
        if (kept || typeof root.Image !== 'function') return;
        kept = Object.values(ART).map((src) => { const im = new root.Image(); im.decoding = 'async'; im.src = src; return im; });
    };

    // el = prvek se scénou (.vd nebo okno, které ji obsahuje); still = bez pohybu; sound(jméno)
    // Vrací { ready (Promise), enter(krok, { beats, h }), finish(), stop() }
    const mount = (el, { still = false, sound = null } = {}) => {
        const q = (sel) => el.querySelector(sel);
        const scene = q('[data-vd-scene]');
        const holder = q('[data-vd]') || el;
        const gift = q('[data-vd-gift]');
        const owl = q('[data-vd-owl]');
        const fx = makeFx(q('[data-vd-fx]'));
        const popup = holder.dataset.vd === 'popup';
        let anims = [];
        let timers = [];
        let duster = 0;
        const say = (name) => { if (sound) sound(name); };
        const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
        const play = (node, frames, opts) => { if (!node || !node.animate || still) return null; const a = node.animate(frames, { fill: 'backwards', ...opts }); anims.push(a); return a; };
        const finish = () => { timers.forEach(clearTimeout); timers = []; anims.forEach((a) => { try { a.finish(); } catch (e) { /* nekonečná animace */ } }); anims = []; };
        // Poloha uvnitř canvasu (px): kde stojí krabice, její otvor a hvězda
        const spot = () => {
            const base = holder.getBoundingClientRect();
            const s = scene.getBoundingClientRect();
            return { W: s.width, x: s.left + s.width / 2 - base.left, ground: s.top + gift.offsetTop + gift.offsetHeight - base.top,
                gift: s.width * 0.44, starX: s.left + s.width * 0.497 - base.left, starY: s.top + s.height * 0.2 - base.top, left: base.left, top: base.top };
        };
        // Dárek stojí nad kartou s poznámkou, ať je celý vidět i s dlouhou poznámkou
        const layout = () => {
            const head = popup ? el.querySelector('[data-dialog-head]') : q('[data-unwrap-head]');
            if (!head) return;
            const s = scene.getBoundingClientRect();
            if (!s.height) return;
            const at = ((head.getBoundingClientRect().top - 8 - s.top) / s.height) * 100;
            scene.style.setProperty('--vd-ground', `${Math.max(56, Math.min(77, at)).toFixed(2)}%`);
        };
        const resize = () => { if (!holder.isConnected) { stop(); return; } layout(); fx.size(); };
        const arts = [...el.querySelectorAll('[data-vd-art]')];
        const loaded = (im) => (im.complete ? Promise.resolve(im.naturalWidth > 0) : new Promise((done) => { im.addEventListener('load', () => done(true), { once: true }); im.addEventListener('error', () => done(false), { once: true }); }));
        const ready = Promise.race([Promise.all(arts.map(loaded)), new Promise(done => setTimeout(() => done(null), WAIT))]).then(() => {
            const has = (name) => { const im = q(`[data-vd-art="${name}"]`); return Boolean(im && im.complete && im.naturalWidth > 0); };
            // Krabice s víkem jen když se načetly obě části, jinak zůstane obrázek obalu
            if (has('box') && has('lid')) holder.dataset.vdParts = '1';
            holder.dataset.vdReady = '1';
        });
        layout();
        if (root.addEventListener) root.addEventListener('resize', resize);
        if (still) fx.still(); else fx.start();

        // Přílet: Mudrlant přiletí zleva s dárkem, nad pasekou ho pustí a odletí, dárek dopadne do sněhu
        const fly = () => {
            flown = true;
            const p = spot();
            const { W } = p;
            // Nízko nad zemí (dlouhá poznámka, malý displej) letí níž, ať je Mudrlant celý vidět
            const lift = Math.max(0.35, Math.min(1, ((p.ground + p.top) / W - 0.5) / 0.93));
            const oy = (k) => -W * k * lift;
            const ms = TIMES.fly;
            // Souřadnice Mudrlanta vůči místu, kde dárek stojí (0, 0 = střed dole u dárku)
            const side = Math.max(1, (el.clientWidth / 2) / W + 0.4);
            const path = [[-side, 1.02, -3], [-0.45, 0.93, 1], [0, 0.88, 3], [0.42, 1.0, -8], [side, 1.3, -14]];
            const at = [0, 0.24, 0.45, 0.66, 1];
            play(owl, path.map(([x, y, r], i) => ({ offset: at[i], transform: `translate(${(x * W).toFixed(1)}px, ${oy(y).toFixed(1)}px) rotate(${r}deg)`, opacity: 1 })), { duration: ms, easing: 'linear', fill: 'both' });
            const hold = (i) => `translate(${((path[i][0] - 0.02) * W).toFixed(1)}px, ${(oy(path[i][1]) + W * 0.2).toFixed(1)}px) scale(0.52) rotate(${path[i][2]}deg)`;
            play(gift, [
                { offset: 0, transform: hold(0) }, { offset: 0.24, transform: hold(1) }, { offset: 0.45, transform: hold(2), easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
                { offset: 0.66, transform: 'translate(0, 0) scale(1.02, 0.98) rotate(0deg)' }, { offset: 0.7, transform: 'translate(0, 0) scale(1.12, 0.86)' },
                { offset: 0.78, transform: `translate(0, ${(-W * 0.045).toFixed(1)}px) scale(0.97, 1.05)` }, { offset: 0.86, transform: 'translate(0, 0) scale(1.04, 0.95)' }, { offset: 0.93, transform: 'none' }, { offset: 1, transform: 'none' }
            ], { duration: ms, easing: 'linear' });
            play(q('.vd-shadow'), [{ offset: 0, opacity: 0 }, { offset: 0.45, opacity: 0, transform: 'translateX(-50%) scale(0.4)' }, { offset: 0.66, opacity: 1, transform: 'translateX(-50%) scale(1)' }, { offset: 1, opacity: 1, transform: 'translateX(-50%) scale(1)' }], { duration: ms });
            later(() => { const s = spot(); fx.puff(s.x, s.ground, s.gift); say('darek-padak'); }, ms * 0.67);
        };
        // Otevření: víko odletí, světlo vyšlehne ke hvězdě
        const burst = () => {
            const p = spot();
            const mouth = p.ground - p.gift * 0.72;
            play(q('.vd-lid'), [{ transform: 'none', opacity: 1 }, { offset: 0.35, transform: 'translate(16%, -125%) rotate(24deg)', opacity: 1 }, { offset: 0.75, transform: 'translate(62%, -190%) rotate(70deg) scale(0.9)', opacity: 1 }, { transform: 'translate(95%, -150%) rotate(118deg) scale(0.8)', opacity: 0 }], { duration: 1150, easing: 'cubic-bezier(0.15, 0.75, 0.4, 1)', fill: 'both' });
            play(gift, [{ transform: 'scale(1.1, 0.86)' }, { offset: 0.2, transform: 'scale(0.93, 1.12)' }, { offset: 0.5, transform: 'scale(1.04, 0.97)' }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
            fx.burst(p.x, mouth, 90, p.W * 1.25, GOLD, true);
            fx.comet(p.x, mouth, p.starX, p.starY, 620);
            later(() => { const s = spot(); fx.burst(s.starX, s.starY, 54, s.W * 0.55); }, 640);
            say('gold');
            if (!duster) duster = setInterval(() => { if (!holder.isConnected) { clearInterval(duster); return; } const s = spot(); fx.dust(s.x, s.ground - s.gift * 0.7, s.gift * 0.7); }, 150);
        };
        // Věci vyletí z krabice obloukem na svá místa
        const small = (beats) => {
            const box = q('[data-vd-small]');
            if (!box) return;
            box.innerHTML = beats.small.map(itemHtml).join('');
            const p = spot();
            const from = { x: p.left + p.x, y: p.top + p.ground - p.gift * 0.62 };
            [...box.children].forEach((li, i) => {
                const r = li.getBoundingClientRect();
                const dx = from.x - (r.left + r.width / 2);
                const dy = from.y - (r.top + r.height / 2);
                play(li, [
                    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.1) rotate(-90deg)`, opacity: 0, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' },
                    { offset: 0.12, opacity: 1 },
                    { offset: 0.62, transform: `translate(${(dx * 0.12).toFixed(1)}px, ${(-r.height * 0.3).toFixed(1)}px) scale(1.28) rotate(8deg)`, opacity: 1, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
                    { transform: 'none', opacity: 1 }
                ], { duration: 760, delay: i * TIMES.item });
                later(() => { const s = spot(); fx.burst(s.x, s.ground - s.gift * 0.68, 7, s.W * 0.7, GOLD, true); }, i * TIMES.item);
            });
        };
        // Velká věc: vyletí z krabice doprostřed, zazáří a dostane jméno. Poslední s ohňostrojem jisker
        const hero = (beats, i, h) => {
            const box = q('[data-vd-hero]');
            const b = beats.heroes[i];
            if (!box || !b) return;
            const top = i === beats.heroes.length - 1;
            box.dataset.vdRare = b.rare;
            box.dataset.vdTop = top ? '1' : '';
            box.innerHTML = heroHtml(h, b);
            if (h.paint) h.paint(box);
            const pics = box.querySelector('.vd-hero-pics');
            const p = spot();
            const r = pics.getBoundingClientRect();
            const dy = p.top + p.ground - p.gift * 0.6 - (r.top + r.height / 2);
            const ms = top ? 1050 : 760;
            play(pics, [
                { transform: `translateY(${dy.toFixed(1)}px) scale(0.08)`, opacity: 0, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' }, { offset: 0.1, opacity: 1 },
                { offset: 0.6, transform: `translateY(-8%) scale(${top ? 1.22 : 1.12})`, opacity: 1, easing: 'ease-in-out' }, { offset: 0.82, transform: 'scale(0.97)' }, { transform: 'none', opacity: 1 }
            ], { duration: ms });
            const colors = RARE[b.rare] || GOLD;
            const mid = { x: r.left + r.width / 2 - p.left, y: r.top + r.height / 2 - p.top };
            fx.burst(p.x, p.ground - p.gift * 0.68, top ? 46 : 22, p.W * 1.1, colors, true);
            later(() => { fx.burst(mid.x, mid.y, top ? 90 : 36, p.W * (top ? 1.15 : 0.8), colors); say(top ? 'record' : 'darek-rozbal'); }, ms * 0.5);
            if (top) for (const [t, x, y] of [[1250, 0.2, 0.16], [1600, 0.82, 0.22], [1950, 0.5, 0.1]]) later(() => fx.burst(p.x - p.W / 2 + p.W * x, (p.starY || 0) + p.W * y * 0.6, 44, p.W * 0.62, colors), t);
        };
        const enter = (step, { beats, h } = {}) => {
            finish();
            if (still || !step) return;
            if (step.phase === 'fly') fly();
            else if (step.phase === 'shut') { if (!popup) say('nestNotes'); }
            else if (step.phase === 'burst') burst();
            else if (step.phase === 'small') small(beats);
            else if (step.phase === 'hero') hero(beats, step.hero, h);
        };
        const stop = () => { finish(); if (duster) clearInterval(duster); fx.stop(); if (root.removeEventListener) root.removeEventListener('resize', resize); };
        return { ready, enter, finish, stop };
    };

    // Okno s dárkem na Dnes: přílet, pak dárek stojí pod stromečkem. overlay = okno s popupHtml. Scéna se zastaví sama, až okno zmizí
    const playPopup = (overlay, { still = false } = {}) => {
        const box = overlay && overlay.querySelector('[data-vd="popup"]');
        const head = overlay && overlay.querySelector('[data-dialog-head]');
        if (!box || !head) return null;
        const kicker = document.createElement('p');
        kicker.className = 'vd-kicker';
        kicker.textContent = KICKER;
        head.prepend(kicker);
        const m = mount(overlay, { still });
        box.dataset.unwrap = still ? 'shut' : 'wait';
        if (still) return m;
        m.ready.then(() => {
            if (!box.isConnected) { m.stop(); return; }
            box.dataset.unwrap = 'fly';
            m.enter({ phase: 'fly' });
            setTimeout(() => { if (box.isConnected) box.dataset.unwrap = 'shut'; else m.stop(); }, TIMES.fly);
        });
        return m;
    };

    return { WRAP, ART, KICKER, TIMES, HATCH, is, sceneHtml, popupHtml, unwrapHtml, beatsOf, heroHtml, itemHtml, plan, skipTo, preload, mount, playPopup, seenFlight: () => flown, resetFlight: () => { flown = false; } };
});
