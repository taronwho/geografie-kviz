// Hnízdo: proměna tvora do další fáze (docs/SOVICKA.md oddíl 26). Když tvor od posledního pohledu hráče povyrostl (Nest.growStep:
// c.ps < fáze), ve scéně (hnízdo, lípa, skála, krmítko) se nejdřív ukáže ve staré podobě (stará fáze i nádech), zahalí se do světla
// s točícími se jiskrami, zmenší a natáhne, a vynoří se v nové podobě; lístky a jiskry se rozletí a nad tvorem se ukáže krátká
// hláška („Povyrostl!“, v dospělosti „Je z něj Kostlivý dráček!“). Povyrostl-li o víc fází, mezikroky proběhnou rychle za sebou.
// Klepnutí na scénu proměnu přeskočí. Jen transform a opacity (Web Animations); při „omezit pohyb“ jen prolnutí a hláška.
// Logiku (které fáze, uložení, že ji hráč viděl) má nest.js, okno dospělosti a kartu otevře nest-ui.js až po proměně.
// Bez inline stylů (CSP style-src 'self'): velikost staré podoby a masku scény nastaví JS přes style.setProperty (CSSOM).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPromena = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const img = (src, cls) => `<img src="${esc(src)}" alt="" class="${cls}" draggable="false" decoding="async">`;
    const kindWord = (c) => (c && Nest.isCreatureSp(c.sp) ? Nest.SPECIES[c.sp].say || Nest.SPECIES[c.sp].short.toLowerCase() : 'sova');
    // Jméno barvy jako přídavné jméno k tvorovi: „Kostlivá“ → „Kostlivý“ (dráček), „Zlatá třpytivá“ → „Zlatý třpytivý“; měkká (Půlnoční) zůstanou
    const colorAdj = (col, masc) => (masc ? Nest.COLORS[col].name.replace(/á(?=\s|$)/g, 'ý') : Nest.COLORS[col].name);

    // Hláška nad tvorem: { title, sub }. Dospělost s barvou: „Je z něj Kostlivý dráček!“, bez barvy „Je z ní dospělá sova!“.
    // Zájmeno (z něj / z ní) a „Povyrostl!“ podle pohlaví tvora, přídavné jméno před názvem druhu podle rodu druhu („Je z něj dospělá sova!“)
    const sayOf = (c, to) => {
        const masc = Nest.isMasc(c);
        if (to >= 5) {
            const nounM = Nest.nounMasc(c);
            const col = c && Nest.hasColors(c.sp) ? c.col || '' : '';
            const adj = col && col !== 'puvodni' ? colorAdj(col, nounM) : nounM ? 'dospělý' : 'dospělá';
            // Sova (oddíl 27): „Je z ní Rezavá sova!“ s podtitulem „Přirozená barevná forma“, Měsíční „Super vzácné“
            const tier = col && col !== 'puvodni' ? Nest.COLORS[col].tier : 'bezne';
            // Vzor s celým jménem (COLORS[…].noun, Hvězdný jezdec): „Je z něj Hvězdný jezdec!“ bez druhu za ním
            const who = col && col !== 'puvodni' && Nest.COLORS[col].noun ? Nest.COLORS[col].name : `${adj} ${kindWord(c)}`;
            // Pták ze vzácného vejce (oddíl 29): barva je pohádková, ne skutečná forma, a hláška to řekne
            const fairy = col && col !== 'puvodni' && Nest.isPaintSp && Nest.isPaintSp(c.sp);
            return { title: `Je z ${masc ? 'něj' : 'ní'} ${who}!`, sub: tier === 'bezne' ? (fairy ? 'Pohádková barva' : '') : tier === 'vzacne' ? (fairy ? 'Vzácná pohádková barva' : 'Vzácná barva') : tier === 'forma' ? 'Přirozená barevná forma' : fairy ? 'Super vzácná pohádková barva' : 'Super vzácné' };
        }
        const sub = Nest.phaseNamesOf ? Nest.phaseNamesOf(c)[to] : '';
        if (sub === 'Kukla') return { title: masc ? 'Zakuklil se!' : 'Zakuklila se!', sub };
        return { title: masc ? 'Povyrostl!' : 'Povyrostla!', sub };
    };

    // Stará podoba tvora (fáze p, nádech té fáze) ve scéně: maska scény, světlo denní doby (.hn-shade, .hn-rim jako nest-ui.js cut)
    // a posun dolů u tvora s dlouhým ocasem a do strany u tvora mimo střed obrázku (Nest.placeCls).
    // Velikost podle konce té fáze (--hn-morph-k vůči měřítku nové podoby).
    const layerHtml = (c, p, first) => {
        const look = Nest.lookOf(c, p);
        const mask = Nest.maskArt(Nest.owlArt(look, p));
        return `<span data-morph-layer="${p}" class="hn-morph-layer absolute inset-0 block${first ? '' : ' opacity-0'}">
            <span class="hn-cut${Nest.placeCls(look, p)} absolute inset-0 block" data-cut="${esc(mask)}">${img(Nest.owlArt(look, p), 'absolute inset-0 h-full w-full object-contain')}<span class="hn-shade absolute inset-0"></span><span class="hn-rim absolute inset-0"></span></span>
        </span>`;
    };
    // Vrstvy staré podoby (a mezikroků) do .hn-scale tvora; steps = Nest.growStep(…).steps (poslední je nová podoba = tvor sám)
    const oldHtml = (c, steps) => `<span data-morph-old aria-hidden="true" class="hn-morph-old pointer-events-none absolute inset-0 block">${steps.slice(0, -1).map((p, i) => layerHtml(c, p, i === 0)).join('')}</span>`;
    // Světlo, jiskry a lístky přes tvora (v boxu tvora, nad ním hláška)
    const RING = 10;
    const LEAVES = 8;
    const fxHtml = () => `<span data-morph-fx aria-hidden="true" class="hn-morph-fx pointer-events-none absolute inset-0">
            <span class="hn-morph-glow absolute opacity-0"></span>
            <span class="hn-morph-ring absolute opacity-0">${Array.from({ length: RING }, (_, i) => `<span class="hn-morph-star hn-ms${i} absolute">✦</span>`).join('')}</span>
            <span class="hn-morph-cocoon absolute opacity-0"></span>
            ${Array.from({ length: LEAVES }, (_, i) => `<span class="hn-morph-leaf hn-ml${i} absolute opacity-0"></span>`).join('')}
        </span>`;
    const sayHtml = (say) => `<span data-morph-say role="status" class="hn-morph-say pointer-events-none absolute left-1/2 z-20 flex max-w-[92%] -translate-x-1/2 flex-col items-center rounded-2xl px-3 py-1.5 text-center opacity-0">
            <span class="block text-[15px] font-black leading-tight">${esc(say.title)}</span>${say.sub ? `<span class="block text-[11.5px] font-bold leading-tight">${esc(say.sub)}</span>` : ''}
        </span>`;

    // Průběh jednoho kroku (ms, násobí se rychlostí f): světlo naroste, stará podoba se zmenší a natáhne, ve záři zmizí, nová se vynoří
    const T = { glow: 700, shrink: 1350, swap: 1500, grow: 2450, end: 2700 };
    const EASE = 'cubic-bezier(0.4, 0, 0.3, 1)';
    const anim = (el, frames, ms, delay = 0, easing = EASE) => (el && el.animate ? el.animate(frames, { duration: Math.max(1, ms), delay, easing, fill: 'both' }) : null);

    // Spustí proměnu ve scéně: spot = [data-nest-creature] s vrstvami oldHtml, stage = scéna (klepnutí přeskočí). Vrací { skip }.
    // opts: { c, steps, scales: měřítka konců fází, scale: měřítko nové podoby, calm, sound, done }
    const run = (spot, stage, opts) => {
        const { c, steps, calm, done } = opts;
        const scaleEl = spot.querySelector('.hn-scale');
        const act = spot.querySelector('.hn-act');
        const old = spot.querySelector('[data-morph-old]');
        const layers = old ? [...old.querySelectorAll('[data-morph-layer]')] : [];
        const say = sayOf(c, steps[steps.length - 1]);
        if (!scaleEl || !act || !layers.length) { spot.classList.remove('hn-morph-pre'); done(); return { skip: () => {} }; }
        // Stará podoba je velká jako na konci své fáze (relativně k nové); mezikroky stejně
        layers.forEach(layer => {
            const p = Number(layer.dataset.morphLayer);
            const k = (opts.scales[Math.min(5, p + 1)] || 1) / (opts.scale || 1);
            layer.style.setProperty('--hn-morph-k', String(Math.round(k * 1000) / 1000));
            const cut = layer.querySelector('[data-cut]');
            if (cut) cut.style.setProperty('--hn-cut', `url("${cut.dataset.cut}")`);
        });
        scaleEl.insertAdjacentHTML('beforeend', fxHtml());
        const sayHost = stage || spot;
        sayHost.insertAdjacentHTML('beforeend', sayHtml(say));
        const fx = scaleEl.querySelector('[data-morph-fx]');
        const bubble = sayHost.querySelector('[data-morph-say]');
        // Hláška nad hlavou tvora: horní okraj zmenšeného tvora (měřítko od 88 % výšky boxu, src/input.css .hn-scale), nad něj bublina
        if (bubble && stage) {
            const s = stage.getBoundingClientRect();
            const b = spot.getBoundingClientRect();
            const head = (b.top - s.top) + b.height * 0.88 * (1 - (opts.scale || 1)) + b.height * 0.08;
            const top = s.height ? Math.max(6, Math.min(s.height - bubble.offsetHeight - 6, head - bubble.offsetHeight - 4)) : 8;
            bubble.style.setProperty('--hn-say-y', `${Math.round(top)}px`);
        }
        spot.classList.add('hn-morphing');
        spot.classList.remove('hn-morph-pre');
        const running = [];
        const timers = [];
        let over = false;
        const play = (...list) => list.forEach(a => { if (a) running.push(a); });
        const finish = (tapped = false) => {
            if (over) return;
            over = true;
            timers.forEach(clearTimeout);
            running.forEach(a => { try { a.cancel(); } catch (e) { /* hotovo */ } });
            if (old) old.remove();
            if (fx) fx.remove();
            spot.classList.remove('hn-morphing');
            // Klepnutí, které proměnu přeskočilo, tvora nepohladí (click přijde až po pointerdown)
            if (stage) {
                stage.removeEventListener('pointerdown', onTap, true);
                if (tapped === true) setTimeout(() => stage.removeEventListener('click', eat, true), 450);
                else stage.removeEventListener('click', eat, true);
            }
            // Hláška ještě chvíli zůstane a sama zmizí (i po přeskočení)
            if (bubble) {
                const fade = anim(bubble, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], 2200);
                if (fade) fade.finished.then(() => bubble.remove(), () => bubble.remove()); else setTimeout(() => bubble.remove(), 2200);
            }
            done();
        };
        const onTap = (event) => { event.preventDefault(); event.stopPropagation(); finish(true); };
        const eat = (event) => { event.preventDefault(); event.stopPropagation(); };
        if (stage) { stage.addEventListener('pointerdown', onTap, true); stage.addEventListener('click', eat, true); }
        const at = (ms, fn) => timers.push(setTimeout(() => { if (!over) fn(); }, ms));
        if (opts.sound) opts.sound();

        if (calm) {
            // Omezit pohyb: stará podoba se prolne do nové (mezikroky přeskočí), jemná záře jen mění průhlednost
            const glow = fx && fx.querySelector('.hn-morph-glow');
            play(anim(glow, [{ opacity: 0 }, { opacity: 0.8, offset: 0.45 }, { opacity: 0 }], 1400),
                anim(layers[0], [{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], 1100),
                anim(act, [{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], 1100));
            at(900, () => { if (bubble) anim(bubble, [{ opacity: 0 }, { opacity: 1 }], 300); });
            at(2400, finish);
            return { skip: () => finish() };
        }

        // Kroky: každá vrstva se promění v další (poslední v tvora samotného); mezikroky rychle, poslední v plné délce
        let t0 = 0;
        const glow = fx.querySelector('.hn-morph-glow');
        const ring = fx.querySelector('.hn-morph-ring');
        const cocoon = fx.querySelector('.hn-morph-cocoon');
        const leaves = [...fx.querySelectorAll('.hn-morph-leaf')];
        const size = (scaleEl.getBoundingClientRect().width || 200);
        play(anim(act, [{ opacity: 0 }, { opacity: 0 }], 10));
        const total = layers.length;
        layers.forEach((from, i) => {
            const last = i === total - 1;
            const to = last ? act : layers[i + 1];
            const f = last ? 1 : 0.45;
            const d = (ms) => ms * f;
            const start = t0;
            at(start, () => {
                // Záře a točící se jiskry naběhnou, stará podoba se nadechne, zmenší a natáhne vzhůru a ve světle zmizí
                play(anim(glow, [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 0.9, transform: 'scale(1)', offset: T.glow / T.end }, { opacity: 1, transform: 'scale(1.08)', offset: T.swap / T.end }, { opacity: 0, transform: 'scale(1.25)' }], d(T.end)),
                    anim(ring, [{ opacity: 0, transform: 'rotate(0deg) scale(0.55)' }, { opacity: 1, transform: 'rotate(160deg) scale(0.9)', offset: T.glow / T.end }, { opacity: 1, transform: 'rotate(420deg) scale(0.62)', offset: T.swap / T.end }, { opacity: 0, transform: 'rotate(600deg) scale(1.5)' }], d(T.end), 0, 'linear'),
                    anim(cocoon, [{ opacity: 0, transform: 'scale(0.7)' }, { opacity: 0.35, transform: 'scale(0.85)', offset: T.glow / T.end }, { opacity: 1, transform: 'scale(1)', offset: T.shrink / T.end }, { opacity: 1, transform: 'scale(1.04)', offset: T.swap / T.end }, { opacity: 0, transform: 'scale(1.12)', offset: T.grow / T.end }, { opacity: 0, transform: 'scale(1.12)' }], d(T.end)),
                    anim(from, [{ opacity: 1, transform: 'scale(1, 1)' }, { opacity: 1, transform: 'scale(1.05, 0.95)', offset: 0.25 }, { opacity: 1, transform: 'scale(0.8, 1.16)', offset: 0.6 }, { opacity: 1, transform: 'scale(0.42, 0.62)', offset: 0.9 }, { opacity: 0, transform: 'scale(0.3, 0.5)' }], d(T.swap)),
                    anim(to, [{ opacity: 0, transform: 'scale(0.45, 0.6)' }, { opacity: 1, transform: 'scale(0.62, 0.78)', offset: 0.18 }, { opacity: 1, transform: 'scale(1.12, 0.92)', offset: 0.5 }, { opacity: 1, transform: 'scale(0.96, 1.05)', offset: 0.75 }, { opacity: 1, transform: 'scale(1, 1)' }], d(T.end - T.swap), d(T.swap)));
                // Při vynoření se rozletí lístky a jiskry (jen poslední krok)
                // (dráha v pixelech podle velikosti boxu tvora: lístky vyletí do stran a snesou se dolů)
                if (last) leaves.forEach((leaf, n) => {
                    const a = n * 0.785 + 0.3;
                    const px = (x, y) => `translate(${Math.round(x * size)}px, ${Math.round(y * size)}px)`;
                    play(anim(leaf, [{ opacity: 0, transform: `${px(0, 0)} rotate(0deg) scale(0.4)` }, { opacity: 1, transform: `${px(Math.cos(a) * 0.3, Math.sin(a) * 0.24 - 0.1)} rotate(${120 + n * 40}deg) scale(1)`, offset: 0.35 }, { opacity: 0, transform: `${px(Math.cos(a) * 0.5, Math.sin(a) * 0.3 + 0.16)} rotate(${260 + n * 50}deg) scale(0.8)` }], d(1300), d(T.swap) + n * 25, 'cubic-bezier(0.2, 0.7, 0.4, 1)'));
                });
            });
            t0 += d(T.end) - (last ? 0 : d(T.end - T.grow) + 120);
        });
        // Hláška, když se nová podoba vynoří; po chvíli proměna skončí (hláška zůstane a sama zmizí)
        at(t0 - T.end + T.grow - 250, () => { if (bubble) play(anim(bubble, [{ opacity: 0, transform: 'translate(-50%, 12px) scale(0.85)' }, { opacity: 1, transform: 'translate(-50%, -2px) scale(1.04)', offset: 0.6 }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)' }], 420, 0, 'cubic-bezier(0.3, 0.7, 0.4, 1.2)')); });
        at(t0 + 900, finish);
        return { skip: () => finish() };
    };

    return { sayOf, colorAdj, oldHtml, layerHtml, fxHtml, sayHtml, run, T };
});
