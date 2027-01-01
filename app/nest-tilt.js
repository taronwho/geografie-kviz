// Hnízdo: velká sběratelská karta jako skutečný předmět (docs/SOVICKA.md oddíl 24, přání hráče 1. 12. 2026: „přidej možnost si
// s kartou jen tak otáčet, aby byl dojem, že je trojrozměrná“). Tažení prstem nebo myší kartu volně otáčí kolem svislé i vodorovné
// osy (otočení je čtveřice, takže se karta točí vždy ve směru prstu, i když je už natočená), po puštění jemně doběhne. Přes 90° je
// vidět rub (stejný jako v odhalení: icons/textury/karta-rub.webp s logem), mezi lícem a rubem tenká hrana z několika vrstev
// (translateZ) a po lícové i rubové straně se posouvá odlesk podle úhlu. Dvojklepnutí nebo tlačítko v rohu vrátí kartu čelem.
// Jen transform a opacity, hodnoty přes style.setProperty (CSP), touch-action: none jen na kartě (listování albem ani posouvání
// stránky se nemění). Při „omezit pohyb“ jen náklon do ±15° přesně za prstem: bez setrvačnosti, bez dobíhání a bez návratu
// animací (dvojklepnutí kartu narovná hned); velké otáčení celé plochy je přesně ten pohyb, který lidem s citlivostí na pohyb vadí.
// Použití: zoom (vyjmutá karta v albu, nest-binder.js), wrap (okno karty, nest-ui.js openCard), reveal (odhalená karta až po
// dokončení odhalení, nest-ui.js openReveal). Malé karty v kapsách alba se neotáčejí.
// opts.onTap: prosté ťuknutí bez tažení (ne dvojklepnutí) zavolá tuhle funkci navíc; používá ji jen profil tvora (nest-ui.js
// openProfile, malý náhled v záložce Karty), kde ťuknutí otevře zvětšené prohlížení karty (hlášení 2. 12. 2026).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestTilt = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const CALM_MAX = 15;
    // Hrana ze čtyř tenkých rámečků (uprostřed průhledné): plná vrstva těsně za lícem se s ním na telefonu prala o hloubku
    // a občas líc karty překryla (hlášení 2. 12. 2026)
    const EDGES = 4;
    const TIP_KEY = 'mudrlant.nestSpinTip';
    const LOGO = 'icons/logo.webp';
    // ----- Čtveřice (w, x, y, z) a matice otočení; souřadnice jako v CSS: x doprava, y dolů, z k divákovi -----
    const mul = (a, b) => [
        a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
        a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
        a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
        a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]
    ];
    const norm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return q.map(v => v / l); };
    const axis = (x, y, z, deg) => { const h = (deg * Math.PI) / 360; const s = Math.sin(h); return [Math.cos(h), x * s, y * s, z * s]; };
    const ONE = [1, 0, 0, 0];
    const BACK = [0, 0, 1, 0]; // rubem k divákovi: půl otáčky kolem svislé osy
    // Tažení o (dx, dy) px: bod karty pod prstem jde za prstem (osa kolmá na směr tažení v rovině obrazovky)
    const drag = (q, dx, dy, perPx) => {
        const len = Math.hypot(dx, dy);
        if (!len) return q;
        return norm(mul(axis(-dy / len, dx / len, 0, len * perPx), q));
    };
    // Náklon při „omezit pohyb“: dva úhly (kolem vodorovné a svislé osy), každý nejvýš ±15°
    const fromTilt = (rx, ry) => norm(mul(axis(1, 0, 0, rx), axis(0, 1, 0, ry)));
    const matrix = (q) => {
        const [w, x, y, z] = q;
        return [
            [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
            [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
            [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]
        ];
    };
    // matrix3d je po sloupcích
    const css = (m) => `matrix3d(${[m[0][0], m[1][0], m[2][0], 0, m[0][1], m[1][1], m[2][1], 0, m[0][2], m[1][2], m[2][2], 0, 0, 0, 0, 1].map(v => (Math.abs(v) < 1e-6 ? 0 : Number(v.toFixed(5)))).join(', ')})`;
    // Úhel mezi kolmicí líce a směrem k divákovi (0 = čelem, 180 = rubem)
    const facing = (m) => (Math.acos(Math.max(-1, Math.min(1, m[2][2]))) * 180) / Math.PI;
    const slerp = (a, b, t) => {
        let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
        const bb = d < 0 ? b.map(v => -v) : b;
        d = Math.abs(d);
        if (d > 0.9995) return norm(a.map((v, i) => v + (bb[i] - v) * t));
        const th = Math.acos(d);
        const s = Math.sin(th);
        return a.map((v, i) => (v * Math.sin((1 - t) * th) + bb[i] * Math.sin(t * th)) / s);
    };

    // ----- Tip pro nováčka: ukáže se, dokud hráč kartou poprvé neotočí -----
    const store = () => { try { return root.localStorage || null; } catch (e) { return null; } };
    const tipSeen = () => { try { const s = store(); return Boolean(s && s.getItem(TIP_KEY)); } catch (e) { return false; } };
    const tipDone = () => { try { const s = store(); if (s) s.setItem(TIP_KEY, '1'); } catch (e) { /* nic */ } };
    const tipText = () => { try { return root.matchMedia && root.matchMedia('(pointer: fine)').matches ? 'Kartou můžeš otáčet myší' : 'Kartou můžeš otáčet prstem'; } catch (e) { return 'Kartou můžeš otáčet prstem'; } };
    const RESET_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';

    const make = (tag, cls, html = '') => { const el = root.document.createElement(tag); el.className = cls; if (html) el.innerHTML = html; return el; };
    // Poloha prvku vůči předkovi host (offsety nepočítají s transformací, takže nevadí ani rozletěná karta)
    const offset = (el, host) => {
        let x = 0;
        let y = 0;
        let node = el;
        while (node && node !== host) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
        if (node !== host) { const a = el.getBoundingClientRect(); const b = host.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top }; }
        return { x, y };
    };
    const controllers = new WeakMap();

    // ----- Jádro: card = otáčený prvek, layer = prostor líce a rubu (sem přijde hrana), front = líc, back = existující rub (jinak se
    // vytvoří), dir = na kterou stranu od líce leží rub v souřadnicích layer (-1 běžně, +1 u odhalení, kde je obal otočený o 180°),
    // host = prvek s position: relative pro tlačítko a tip, frame = prvek s rozměry karty uvnitř host (bez otáčení) -----
    const attach = (card, opts = {}) => {
        if (!card || controllers.has(card)) return controllers.get(card) || null;
        const calm = Boolean(opts.calm);
        const layer = opts.layer || card;
        const host = opts.host || card.parentElement;
        const frame = opts.frame || card;
        const dir = opts.dir === 1 ? 1 : -1;
        const front = opts.front || null;
        let q = ONE;
        let rest = ONE; // klidová poloha, do které kartu vrátí dvojklepnutí a tlačítko: líc, po flip() rub
        let sides = null; // onSide: která strana je vidět
        let tilt = { rx: 0, ry: 0 };
        let frameId = 0;
        let anim = null;
        let thick = 4;
        card.classList.add('hn-spin-card');
        card.dataset.spin = calm ? 'calm' : '1';
        if (front) front.classList.add('hn-spin-front');
        if (front) card.style.setProperty('--hn-spin-r', root.getComputedStyle(front).borderRadius || '');
        // Hrana: několik tenkých vrstev mezi lícem a rubem
        const edges = Array.from({ length: EDGES }, () => layer.appendChild(make('span', 'hn-spin-edge')));
        edges.forEach(el => el.setAttribute('aria-hidden', 'true'));
        let back = opts.back || null;
        // Rub podle vzácnosti karty (Cards.backOf, stejný rub jako při odhalení): vzácnost z data-tier karty nebo ze stylu náhledu
        const syncBack = () => {
            const Cards = root.MudrlantNestCards;
            if (!back || !Cards || !Cards.backOf) return;
            const tierEl = card.closest('[data-tier]') || host.querySelector('[data-tier]');
            const styleEl = host.querySelector('[data-style]');
            const tier = (tierEl && tierEl.dataset.tier) || (styleEl && Cards.tierOf ? Cards.tierOf(styleEl.dataset.style) : '');
            const cls = tier ? Cards.backOf(tier).cls : 'hn-card-back';
            if (back.dataset.backCls !== cls) { back.dataset.backCls = cls; back.className = `hn-spin-back ${cls}`; }
        };
        const own = !back;
        if (own) {
            back = make('span', 'hn-spin-back hn-card-back', `<img src="${LOGO}" alt="" data-keep class="hn-card-back-logo" draggable="false">`);
            back.setAttribute('aria-hidden', 'true');
            layer.appendChild(back);
            syncBack();
        }
        const shine = make('span', 'hn-spin-shine', '<i></i>');
        const shineBack = make('span', 'hn-spin-shine hn-spin-shine-back', '<i></i>');
        shine.setAttribute('aria-hidden', 'true');
        shineBack.setAttribute('aria-hidden', 'true');
        layer.appendChild(shine);
        layer.appendChild(shineBack);
        host.classList.add('hn-spin-host');
        const reset = make('button', 'hn-spin-reset', RESET_SVG);
        reset.type = 'button';
        reset.dataset.spinReset = '';
        reset.setAttribute('aria-label', 'Otočit kartu čelem');
        reset.tabIndex = -1;
        host.appendChild(reset);
        let tip = null;
        if (!tipSeen() && opts.tip !== false) {
            tip = make('span', 'hn-spin-tip');
            tip.dataset.spinTip = '';
            tip.textContent = tipText();
            host.appendChild(tip);
        }
        // Tloušťka podle šířky karty (skutečná karta je tenčí, tady je o kousek přehnaná, ať je hrana vidět)
        const measure = () => {
            const w = frame.offsetWidth || 240;
            thick = Math.max(3, Math.min(7, Math.round(w * 0.016)));
            edges.forEach((el, k) => el.style.setProperty('transform', `translateZ(${((dir * thick * (k + 1)) / (EDGES + 1)).toFixed(2)}px)`));
            if (own) { syncBack(); back.style.setProperty('transform', `translateZ(${dir * thick}px) rotateY(180deg)`); }
            else if (!calm) back.style.setProperty('transform', `translateZ(${dir * thick}px)`);
            shine.style.setProperty('transform', `${dir > 0 ? 'rotateY(180deg) ' : ''}translateZ(0.6px)`);
            shineBack.style.setProperty('transform', `translateZ(${dir * thick}px) ${dir < 0 ? 'rotateY(180deg) ' : ''}translateZ(0.6px)`);
            const at = offset(frame, host);
            const fw = frame.offsetWidth;
            const fh = frame.offsetHeight;
            reset.style.setProperty('left', `${Math.round(at.x + fw - 50)}px`);
            reset.style.setProperty('top', `${Math.round(at.y + fh - 50)}px`);
            if (tip) { tip.style.setProperty('left', `${Math.round(at.x + fw / 2)}px`); tip.style.setProperty('top', `${Math.round(at.y + fh - 10)}px`); }
        };
        // Vykreslení: otočení karty, odlesk podle úhlu, která strana je vidět, tlačítko zpět čelem
        const paint = () => {
            frameId = 0;
            const m = matrix(q);
            card.style.setProperty('transform', css(m));
            const deg = facing(m);
            const nx = m[0][2];
            const ny = m[1][2];
            const side = m[2][2] < 0 ? 'back' : 'front';
            const lean = Math.min(1, Math.hypot(nx, ny));
            const glare = (el, sx) => {
                const i = el.firstElementChild;
                i.style.setProperty('transform', `translate(${(sx * -nx * 42).toFixed(1)}%, ${(-ny * 42).toFixed(1)}%)`);
                el.style.setProperty('opacity', (0.18 + 0.62 * lean).toFixed(3));
            };
            glare(shine, 1);
            glare(shineBack, -1);
            if (sides && card.dataset.spinSide !== side) sides(side);
            card.dataset.spinSide = side;
            card.dataset.spinDeg = String(Math.round(deg));
            const turned = (rest === ONE ? deg : 180 - deg) > (calm ? 6 : 20);
            host.classList.toggle('hn-spin-turned', turned);
            // Při natočení se schovají živé vrstvy nejvzácnějších stylů (prolínání barev v 3D telefon nestíhal: líc karty občas zmizel)
            // S hysterezí (schová se nad 4°, vrátí pod 1°) a CSS prolnutím: dřív se vrstvy kolem 1° přepínaly sem a tam a karta blikala
            const tilted = host.classList.contains('hn-spin-tilted') ? deg > 1 : deg > 4;
            host.classList.toggle('hn-spin-tilted', tilted);
            reset.tabIndex = turned ? 0 : -1;
            if (turned) reset.removeAttribute('aria-hidden'); else reset.setAttribute('aria-hidden', 'true');
        };
        const draw = () => { if (!frameId) frameId = root.requestAnimationFrame(paint); };
        const stop = () => { if (anim) { root.cancelAnimationFrame(anim.id); anim = null; card.dataset.spinMoving = ''; } };
        // Setrvačnost: po puštění se karta otáčí dál a zpomaluje (rychlost v px/ms jako tažení)
        const coast = (vx, vy) => {
            stop();
            if (calm || Math.hypot(vx, vy) < 0.05) return;
            const per = perPx();
            let last = 0;
            const step = (t) => {
                if (!card.isConnected) { stop(); return; }
                const dt = last ? Math.min(40, t - last) : 16;
                last = t;
                q = drag(q, vx * dt, vy * dt, per);
                const k = Math.pow(0.93, dt / 16.7);
                vx *= k;
                vy *= k;
                paint();
                if (Math.hypot(vx, vy) < 0.012) { stop(); return; }
                anim.id = root.requestAnimationFrame(step);
            };
            anim = { id: root.requestAnimationFrame(step) };
            card.dataset.spinMoving = '1';
        };
        // Zpět čelem: plynule (čtveřice se prolne s klidovou polohou), při „omezit pohyb“ hned
        const home = () => {
            stop();
            tilt = { rx: 0, ry: 0 };
            const to = rest;
            if (calm) { q = to; paint(); return; }
            const from = q;
            const start = root.performance.now();
            const step = (t) => {
                if (!card.isConnected) { stop(); return; }
                const p = Math.min(1, (t - start) / 520);
                q = slerp(from, to, 1 - Math.pow(1 - p, 3));
                paint();
                if (p >= 1) { q = to; paint(); stop(); return; }
                anim.id = root.requestAnimationFrame(step);
            };
            anim = { id: root.requestAnimationFrame(step) };
            card.dataset.spinMoving = '1';
        };
        // Přes celou šířku karty asi o 180°
        const perPx = () => 180 / Math.max(160, frame.offsetWidth || 240);
        let down = null;
        let lastTap = null;
        const onDown = (event) => {
            if (event.button && event.button !== 0) return;
            stop();
            down = { id: event.pointerId, x: event.clientX, y: event.clientY, lx: event.clientX, ly: event.clientY, t: event.timeStamp, vx: 0, vy: 0, moved: false };
            try { card.setPointerCapture(event.pointerId); } catch (e) { /* nic */ }
            if (event.pointerType === 'mouse') event.preventDefault();
        };
        const onMove = (event) => {
            if (!down || event.pointerId !== down.id) return;
            const dx = event.clientX - down.lx;
            const dy = event.clientY - down.ly;
            const dt = Math.max(1, event.timeStamp - down.t);
            if (!down.moved && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 5) return;
            if (!down.moved) {
                down.moved = true;
                card.dataset.spinDragged = '1';
                if (tip) { tip.classList.add('hn-spin-tip-off'); tipDone(); }
            }
            down.vx = down.vx * 0.5 + (dx / dt) * 0.5;
            down.vy = down.vy * 0.5 + (dy / dt) * 0.5;
            down.lx = event.clientX;
            down.ly = event.clientY;
            down.t = event.timeStamp;
            if (calm) {
                const per = perPx();
                tilt = { rx: Math.max(-CALM_MAX, Math.min(CALM_MAX, tilt.rx - dy * per)), ry: Math.max(-CALM_MAX, Math.min(CALM_MAX, tilt.ry + dx * per)) };
                q = mul(fromTilt(tilt.rx, tilt.ry), rest);
            } else q = drag(q, dx, dy, perPx());
            draw();
        };
        const onUp = (event) => {
            if (!down || event.pointerId !== down.id) return;
            const was = down;
            down = null;
            try { card.releasePointerCapture(event.pointerId); } catch (e) { /* nic */ }
            if (was.moved) {
                lastTap = null;
                // Prst se před puštěním zastavil: bez dobíhání
                const still = event.timeStamp - was.t > 90;
                coast(still ? 0 : Math.max(-3, Math.min(3, was.vx)), still ? 0 : Math.max(-3, Math.min(3, was.vy)));
                return;
            }
            // Dvojklepnutí vrátí kartu čelem
            if (lastTap && event.timeStamp - lastTap.t < 380 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 30) { lastTap = null; home(); return; }
            lastTap = { t: event.timeStamp, x: event.clientX, y: event.clientY };
            // Prosté ťuknutí bez tažení (opts.onTap, zatím jen profil tvora): otevře zvětšené prohlížení karty (hlášení 2. 12. 2026)
            if (opts.onTap) opts.onTap();
        };
        const onCancel = () => { down = null; };
        card.addEventListener('pointerdown', (event) => { if (own) syncBack(); onDown(event); });
        card.addEventListener('pointermove', onMove);
        card.addEventListener('pointerup', onUp);
        card.addEventListener('pointercancel', onCancel);
        card.addEventListener('lostpointercapture', onCancel);
        card.addEventListener('dragstart', (event) => event.preventDefault());
        reset.addEventListener('click', (event) => { event.stopPropagation(); home(); });
        const resize = () => { if (!card.isConnected) { root.removeEventListener('resize', resize); return; } measure(); };
        root.addEventListener('resize', resize);
        measure();
        paint();
        const api = {
            home,
            // Otočit na druhou stranu, než je vidět, a nechat ji tak (Do duelu v albu). Při „omezit pohyb“ hned, naklánět jde pak rub
            flip: () => { rest = card.dataset.spinSide === 'back' ? ONE : BACK; reset.setAttribute('aria-label', rest === ONE ? 'Otočit kartu čelem' : 'Srovnat kartu'); if (tip) tip.classList.add('hn-spin-tip-off'); home(); },
            onSide: (fn) => { sides = fn; },
            // Pro testy a ovládání z kódu: natočit na úhly kolem svislé a vodorovné osy (od polohy čelem, bez animace)
            turn: (ry, rx = 0) => { stop(); q = calm ? fromTilt(Math.max(-CALM_MAX, Math.min(CALM_MAX, rx)), Math.max(-CALM_MAX, Math.min(CALM_MAX, ry))) : fromTilt(rx, ry); paint(); },
            state: () => ({ side: card.dataset.spinSide, deg: Number(card.dataset.spinDeg), calm, thick, moving: Boolean(anim) }),
            stop
        };
        controllers.set(card, api);
        return api;
    };

    // Vyjmutá karta v albu (nest-binder.js zoomHtml): .hn-zoom-card s lícem [data-zoom-box] ve .hn-zoom-stage
    const zoom = (card, opts = {}) => (card ? attach(card, { ...opts, front: card.querySelector('[data-zoom-box]'), host: card.parentElement, frame: card }) : null);
    // Okno karty (nest-ui.js openCard): náhled [data-card-box] se obalí scénou a otáčeným obalem, náhled sám je líc (jeho obsah
    // se může dál měnit přes innerHTML, obal zůstane)
    const wrap = (box, opts = {}) => {
        if (!box || !box.parentElement) return null;
        if (box.parentElement.classList.contains('hn-spin-card')) return controllers.get(box.parentElement) || null;
        const stage = make('span', 'hn-spin-stage');
        const card = make('span', 'hn-spin-wrap');
        box.replaceWith(stage);
        stage.appendChild(card);
        card.appendChild(box);
        return attach(card, { ...opts, front: box, host: stage, frame: card });
    };
    // Odhalená karta (nest-cards-ui.js revealHtml, fáze řídí nest-reveal.js): otáčet jde až po dokončení odhalení (data-phase="done"),
    // ať nic neruší přílet, záři ani otočení. Otáčí se .hn-reveal-fly, líc a rub už v odhalení jsou (rub s logem a rámečkem vzácnosti).
    const reveal = (box, opts = {}) => {
        if (!box) return;
        const go = () => {
            const flyEl = box.querySelector('.hn-reveal-fly');
            const stage = box.querySelector('.hn-reveal');
            const inner = box.querySelector('.hn-reveal-inner');
            const host = box.querySelector('.hn-card-clip') || (stage && stage.parentElement);
            if (!flyEl || !stage || !inner || !host) return;
            stage.classList.add('hn-spin-reveal');
            // Při „omezit pohyb“ se líc a rub jen prolnuly (obal není otočený), jinak je obal otočený o 180° a rub leží na druhé straně
            attach(flyEl, { ...opts, layer: inner, front: box.querySelector('.hn-reveal-front'), back: opts.calm ? null : box.querySelector('.hn-reveal-back'), dir: opts.calm ? -1 : 1, host, frame: stage });
        };
        if (box.dataset.phase === 'done') { go(); return; }
        if (typeof root.MutationObserver !== 'function') return;
        const watch = new root.MutationObserver(() => {
            if (!box.isConnected) { watch.disconnect(); return; }
            if (box.dataset.phase === 'done') { watch.disconnect(); go(); }
        });
        watch.observe(box, { attributes: true, attributeFilter: ['data-phase'] });
    };
    const get = (card) => controllers.get(card) || null;
    return { attach, zoom, wrap, reveal, get, drag, fromTilt, matrix, facing, slerp, CALM_MAX, TIP_KEY };
});
