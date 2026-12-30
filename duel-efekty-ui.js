// Karetní duel: stavebnice animací (docs/sovicka/85-karetni-duel.md, oddíl 85.30): hodiny s pauzou a přeskočením, let karty obloukem,
// šipka útoku, jiskry od příčiny k cíli, vyskakující čísla, vlna světla, prach při dopadu a pruh přes plochu.
// Kdy se co stane, rozhoduje duel-pohyb-ui.js, tady je jen to, jak to vypadá.
// - Hýbe se jen transform a opacity (Element.animate). Při omezení pohybu zůstanou z každé animace jen prolnutí.
// - Všechno jde přes createClock: pause() zastaví běžící animace i čekání, skip() je hned dokončí. soft = doznívání (čísla, pírka),
//   na které se nečeká a které se při přeskočení jen zrychlí.
// - Efekty leží ve vrstvě [data-du-fx] nad plochou, takže je překreslení karet nesmaže.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta);
    if (isNode) module.exports = api;
    else root.MudrlantDuelEfekty = api;
})(typeof self !== 'undefined' ? self : this, (Karta) => {
    'use strict';
    const { ART, esc, img } = Karta;

    // --- Hodiny: čekání a animace, které jdou pozastavit a přeskočit ---
    const createClock = (speed, { now = () => performance.now(), set = (fn, n) => setTimeout(fn, n), clear = (id) => clearTimeout(id) } = {}) => {
        const waits = new Set();
        const moves = new Set();
        let paused = false;
        let fast = false;
        const done = (w) => { if (!waits.delete(w)) return; clear(w.id); w.resolve(); };
        const arm = (w) => { w.at = now(); w.id = set(() => done(w), w.left); };
        const wait = (n) => new Promise(resolve => {
            const left = n * speed();
            if (fast || !(left > 0)) { resolve(); return; }
            const w = { left, resolve };
            waits.add(w);
            if (!paused) arm(w);
        });
        const track = (a, soft = false) => {
            const m = { a, soft };
            moves.add(m);
            a.finished.catch(() => {}).then(() => moves.delete(m));
            if (fast) { if (soft) a.updatePlaybackRate(2.5); else a.finish(); } else if (paused) a.pause();
            return a;
        };
        const pause = (on) => {
            if (paused === on) return;
            paused = on;
            for (const w of waits) { if (on) { clear(w.id); w.left = Math.max(0, w.left - (now() - w.at)); } else arm(w); }
            for (const m of moves) { try { if (on) m.a.pause(); else m.a.play(); } catch (error) { /* prvek už zmizel */ } }
        };
        // Dokončí krok: čekání i pohyby skončí hned a do next() už žádné nové nezačnou
        const skip = () => {
            pause(false);
            fast = true;
            for (const w of [...waits]) done(w);
            for (const m of [...moves]) { try { if (m.soft) m.a.updatePlaybackRate(2.5); else m.a.finish(); } catch (error) { /* prvek už zmizel */ } }
        };
        const next = () => { fast = false; };
        return { wait, track, pause, skip, next, isPaused: () => paused, isFast: () => fast };
    };

    // --- Dráhy ---
    // Bod na oblouku z a do b, bow = vychýlení do strany jako podíl délky (kladné doleva od směru letu)
    const curve = (a, b, bow = 0.18) => {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const cx = (a.x + b.x) / 2 + dy * bow;
        const cy = (a.y + b.y) / 2 - dx * bow;
        return (t) => {
            const u = 1 - t;
            return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y, r: Math.atan2(2 * u * (cy - a.y) + 2 * t * (b.y - cy), 2 * u * (cx - a.x) + 2 * t * (b.x - cx)) * 180 / Math.PI };
        };
    };
    const smooth = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
    const px = (n) => `${n.toFixed(1)}px`;

    // Prach a lístky při dopadu podle Prostředí, jinak listí z mýtiny
    const DUST = { jezirko: 'voda', kra: 'led', sopka: 'zar', louka: 'kvet', svitani: 'zar', cesta: 'zar' };
    const LEAVES = ['list-dub', 'list-javor', 'list-briza', 'list-buk'];
    const PIECES = { sova: ['pirko-rezave', 'pirko-sede', 'pirko-bile'], ptak: ['pirko-bile', 'pirko-sede', 'pirko-zlate'], other: LEAVES };

    // ctx: { board, reduced(), speed(), sound }
    const create = (ctx) => {
        const clock = createClock(() => ctx.speed());
        const wait = clock.wait;
        // side = 1: karta soupeře, zní tišeji z druhé strany stolu (zvuky.js FAR)
        const sound = (name, side = 0) => { try { if (ctx.sound && ctx.sound.play) ctx.sound.play(name, side === 1 ? { far: true } : undefined); } catch (error) { /* zvuk není nutný */ } };
        const buzz = (name) => { try { if (ctx.sound && ctx.sound.vibrate) ctx.sound.vibrate(name); } catch (error) { /* bez vibrací */ } };
        const run = (el, frames, { ms = 300, delay = 0, easing = 'cubic-bezier(.2,.8,.3,1)', fill = 'none', soft = false } = {}) => {
            if (!el || !el.animate) return Promise.resolve();
            let list = frames;
            if (ctx.reduced()) {
                if (!frames.some(f => f.opacity !== undefined)) return Promise.resolve();
                list = frames.map(f => { const { transform, ...rest } = f; return rest; });
            }
            const a = el.animate(list, { duration: ms * ctx.speed(), delay: delay * ctx.speed(), easing, fill });
            clock.track(a, soft);
            return a.finished.catch(() => {});
        };
        const layer = () => ctx.board.fx();
        const stage = () => { const fx = layer(); return fx ? { w: fx.clientWidth, h: fx.clientHeight } : { w: 0, h: 0 }; };
        const boxOf = (el) => {
            const fx = layer();
            if (!el || !fx) return null;
            const a = el.getBoundingClientRect();
            const b = fx.getBoundingClientRect();
            return a.width ? { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, w: a.width, h: a.height } : null;
        };
        const add = (html, cls, at = null, vars = {}) => {
            const fx = layer();
            if (!fx) return null;
            const el = document.createElement('div');
            el.className = cls;
            el.innerHTML = Karta.glueHtml(html);
            if (at) { el.style.setProperty('left', px(at.x)); el.style.setProperty('top', px(at.y)); }
            for (const [key, value] of Object.entries(vars)) el.style.setProperty(key, value);
            fx.appendChild(el);
            if (html.includes('data-lucide') && ctx.renderIcons) ctx.renderIcons(el);
            return el;
        };
        const drop = (el) => { if (el) el.remove(); };
        const fadeOut = (el, ms = 180, soft = false) => run(el, [{ opacity: 1 }, { opacity: 0 }], { ms, fill: 'forwards', soft }).then(() => drop(el));
        const popIn = (el, ms = 240, from = 0.7) => run(el, [{ transform: `translate(-50%, -50%) scale(${from})`, opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1.05)', opacity: 1, offset: 0.65 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { ms });

        // --- Let karty: prvek leží v cíli a přiletí obloukem z místa from, cestou se nakloní a nese pod sebou stín ---
        // flip: let začíná rubem a uprostřed se karta otočí lícem nahoru (nebo naopak, když back = 'end')
        // touch: zavolá se těsně před dosednutím, lead = o kolik ms dřív (zvuk má nejdřív šustnutí a teprve pak ťuknutí o stůl)
        const flight = async (el, from, { ms = 380, bow = 0.16, turn = 0, spring = true, flip = null, fade = false, shadow = true, touch = null, lead = 35 } = {}) => {
            const to = boxOf(el);
            if (!to || !from) return;
            if (ctx.reduced()) { if (touch) touch(); await run(el, [{ opacity: 0 }, { opacity: 1 }], { ms: 160 }); return; }
            if (touch) wait(Math.max(0, ms * (spring ? 0.86 : 0.97) - lead / ctx.speed())).then(touch);
            const path = curve(from, to, bow);
            const size = from.w / to.w;
            const tilt = Math.max(-16, Math.min(16, (to.x - from.x) / 9)) || 6;
            const steps = 12;
            const at = (t, more) => {
                const e = smooth(t);
                const p = path(e);
                const lift = Math.sin(Math.PI * t);
                const s = size + (1 - size) * e + lift * 0.07;
                const squeeze = flip ? Math.max(0.04, Math.abs(Math.cos(Math.PI * Math.min(1, t * 1.35)))) : 1;
                return { transform: `translate(${px(p.x - to.x)}, ${px(p.y - to.y)}) rotate(${((1 - e) * turn + lift * tilt).toFixed(1)}deg) scale(${(s * squeeze).toFixed(3)}, ${s.toFixed(3)})`, ...more(t, lift) };
            };
            const frames = [];
            for (let i = 0; i <= steps; i++) frames.push(at(i / steps, (t) => ({ offset: (i / steps) * (spring ? 0.82 : 1), ...(fade ? { opacity: Math.min(1, t * 4) } : {}) })));
            if (spring) frames.push({ transform: 'translate(0, 0) scale(.94, .95)', offset: 0.9 }, { transform: 'translate(0, 0) scale(1.02)', offset: 0.96 }, { transform: 'translate(0, 0) scale(1)', offset: 1 });
            let dark = null;
            if (shadow) {
                dark = add('', 'du-shadow', to, { width: px(to.w), height: px(to.h) });
                layer().insertBefore(dark, layer().firstChild);
                run(dark, Array.from({ length: 9 }, (x, i) => { const t = i / 8; const p = path(smooth(t)); const lift = Math.sin(Math.PI * t); const s = size + (1 - size) * smooth(t); return { transform: `translate(-50%, -50%) translate(${px(p.x - to.x + lift * 14)}, ${px(p.y - to.y + 6 + lift * 26)}) scale(${(s * (1 - lift * 0.08)).toFixed(3)})`, opacity: t === 1 ? 0 : 0.18 + 0.27 * (1 - lift) }; }), { ms: ms * 0.82, easing: 'linear', fill: 'forwards' });
            }
            if (flip) run(flip, [{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0, offset: 0.31 }, { opacity: 0 }], { ms, easing: 'linear', fill: 'forwards' });
            await run(el, frames, { ms, easing: 'linear' });
            drop(dark);
        };

        // --- Šipka: články se kreslí postupně od útočníka k cíli ---
        const arrow = (a, b, { ms = 420, tone = 'hit' } = {}) => {
            if (!a || !b) return { gone: () => Promise.resolve() };
            const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            const cut = (box, x, y) => Math.min(box.w / 2 / Math.max(0.01, Math.abs(x)), box.h / 2 / Math.max(0.01, Math.abs(y)));
            const dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
            const out = Math.min(cut(a, dir.x, dir.y) * 0.8, len * 0.4);
            const from = { x: a.x + dir.x * out, y: a.y + dir.y * out };
            const path = curve(from, b, b.x >= a.x ? 0.12 : -0.12);
            const n = Math.max(4, Math.min(16, Math.round((len - out) / 17)));
            const box = add('', `du-arrow du-arrow-${tone}`);
            for (let i = 0; i <= n; i++) {
                const p = path(0.02 + (i / n) * 0.96);
                const seg = document.createElement('i');
                seg.className = i === n ? 'du-arrow-head' : 'du-arrow-seg';
                const base = `translate(${px(p.x)}, ${px(p.y)}) translate(-50%, -50%) rotate(${p.r.toFixed(0)}deg)`;
                seg.style.setProperty('transform', base);
                box.appendChild(seg);
                const delay = (i / n) * ms * 0.75;
                run(seg, [{ transform: `${base} scale(.2)`, opacity: 0 }, { transform: `${base} scale(1.35)`, opacity: 1, offset: 0.6 }, { transform: `${base} scale(1)`, opacity: 1 }], { ms: ms * 0.4, delay, fill: 'backwards' });
            }
            return { gone: () => fadeOut(box, 140) };
        };

        // Šipka, kterou vede prst: to(bod, čas, drží na cíli) ji přesměruje, články po ní běží k cíli. Mění se jen transform a opacity
        const AIM = 18;
        const aimLine = (a, tone = 'hit') => {
            const box = add('', `du-arrow du-arrow-live du-arrow-${tone}`);
            const segs = Array.from({ length: AIM }, () => { const seg = document.createElement('i'); seg.className = 'du-arrow-seg'; box.appendChild(seg); return seg; });
            const head = document.createElement('i');
            head.className = 'du-arrow-head';
            box.appendChild(head);
            const put = (seg, p, s, o) => { seg.style.setProperty('transform', `translate(${px(p.x)}, ${px(p.y)}) translate(-50%, -50%) rotate(${p.r.toFixed(0)}deg) scale(${s.toFixed(2)})`); seg.style.setProperty('opacity', o.toFixed(2)); };
            const to = (b, now, locked) => {
                const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
                const start = Math.min(a.h * 0.32, len * 0.4) / len;
                const path = curve(a, b, b.x >= a.x ? 0.12 : -0.12);
                const n = Math.max(1, Math.min(AIM, Math.round((len * (1 - start)) / 18)));
                const phase = ctx.reduced() ? 0 : (now / 420) % 1;
                segs.forEach((seg, i) => {
                    if (i >= n) { seg.style.setProperty('opacity', '0'); return; }
                    const t = (i + phase) / n;
                    put(seg, path(start + (1 - start) * t * 0.93), locked ? 1.12 : 1, Math.min(1, t * 5, (1 - t) * 6 + 0.25));
                });
                put(head, path(0.99), locked ? 1.25 : 1, 1);
            };
            return { to, gone: () => fadeOut(box, 140, true) };
        };

        // --- Jiskry od příčiny k cíli, na konci záblesk ---
        const stream = async (a, b, { tone = 'buff', ms = 380, n = 11, bow = 0.2 } = {}) => {
            if (!a || !b || ctx.reduced()) return;
            const jobs = [];
            for (let i = 0; i < n; i++) {
                const path = curve(a, b, bow * (i % 2 ? 1 : 0.4) * (i % 3 ? 1 : -1));
                const spark = add('', `du-spark du-spark-${tone}`);
                const frames = Array.from({ length: 7 }, (x, k) => { const t = k / 6; const p = path(smooth(t)); return { transform: `translate(${px(p.x)}, ${px(p.y)}) translate(-50%, -50%) scale(${(0.5 + Math.sin(Math.PI * t) * (0.7 + (i % 3) * 0.25)).toFixed(2)})`, opacity: k === 0 ? 0 : k === 6 ? 0.4 : 1 }; });
                jobs.push(run(spark, frames, { ms: ms * 0.68, delay: (i / n) * ms * 0.32, easing: 'linear', fill: 'both' }).then(() => drop(spark)));
            }
            await Promise.all(jobs);
        };
        const flash = (box, art = 'efekt-zablesk', size = 130, ms = 420) => {
            if (!box || ctx.reduced()) return;
            const el = add(img(`${ART}/${art}.webp`), 'du-boom', box, { '--size': `${Math.round(size)}px` });
            run(el, [{ transform: 'translate(-50%, -50%) scale(.4) rotate(-12deg)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, -50%) scale(1.18) rotate(6deg)', opacity: 0 }], { ms, soft: true }).then(() => drop(el));
        };

        // --- Změna u cíle: popisky pod sebou vyskočí, chvíli stojí a doznějí ---
        // Nový popisek na stejném místě vystřídá ten starší, ať se nepřekrývají
        const pops = new Map();
        // Číslo je velké a slovo za ním malé. fit = nejvyšší šířka (nad tvorem šířka karty), ať sousední popisky nenarazí do sebe
        const big = (text) => { const m = /^([+−]?\d+) (.+)$/.exec(text); return m ? `${esc(m[1])} <i>${esc(m[2])}</i>` : esc(text); };
        const pop = (box, lines, { up = 0, ms = 1500, key = '', fit = 0 } = {}) => {
            if (!box || !lines.length) return;
            const place = key || `${Math.round(box.x)}|${Math.round(box.y)}`;
            if (pops.has(place)) fadeOut(pops.get(place), 110, true);
            const html = lines.map(line => `<span class="du-num du-num-${line.tone}"><b>${big(line.text)}</b>${line.sub ? `<small>${esc(line.sub)}</small>` : ''}</span>`).join('');
            const el = add(html, `du-pop${fit ? ' du-pop-fit' : ''}`, { x: box.x, y: box.y - up }, fit ? { '--pop-w': px(fit) } : {});
            if (!el) return;
            pops.set(place, el);
            const { w } = stage();
            if (fit && el.offsetWidth > fit) el.style.setProperty('--k', Math.max(0.65, fit / el.offsetWidth).toFixed(3));
            // Do okraje se počítá i zvětšení při naskočení (1,22) a obrys písma
            const half = el.offsetWidth * 0.61 + 5;
            el.style.setProperty('left', px(Math.max(half, Math.min(w - half, box.x))));
            const art = lines.map(line => line.art).find(Boolean);
            if (art) flash(box, art, Math.min(165, Math.max(box.w, 80) * 1.5), 620);
            run(el, [{ transform: 'translate(-50%, -20%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%, -58%) scale(1.22)', opacity: 1, offset: 0.13 }, { transform: 'translate(-50%, -52%) scale(.96)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%, -54%) scale(1)', opacity: 1, offset: 0.26 }, { transform: 'translate(-50%, -66%) scale(1)', opacity: 1, offset: 0.82 }, { transform: 'translate(-50%, -96%) scale(.96)', opacity: 0 }], { ms, easing: 'linear', soft: true }).then(() => { drop(el); if (pops.get(place) === el) pops.delete(place); });
        };
        // Popisky nad tvory zmizí dřív, než se řada posune. Jinak by chvíli stály nad sousedem, kterému se nic nestalo
        const hush = () => Promise.all([...pops].filter(([place]) => place[0] === 't').map(([place, el]) => { pops.delete(place); return fadeOut(el, 100); }));
        // Štít praskne: dvě půlky se rozletí
        const crack = (box) => {
            if (!box || ctx.reduced()) return;
            for (const side of [-1, 1]) {
                const el = add(img(`${ART}/efekt-stit.webp`), `du-boom ${side < 0 ? 'du-half-l' : 'du-half-r'}`, box, { '--size': `${Math.round(Math.max(box.w, 80) * 1.35)}px` });
                run(el, [{ transform: 'translate(-50%, -50%) scale(.7)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.4 }, { transform: `translate(calc(-50% + ${side * 34}px), calc(-50% + 26px)) rotate(${side * 28}deg) scale(.95)`, opacity: 0 }], { ms: 700, soft: true }).then(() => drop(el));
            }
        };
        const shake = (el, force = 5, ms = 300) => run(el, [0, -1, 1, -0.7, 0.45, 0].map(k => ({ transform: `translate(${px(k * force)}, ${px(Math.abs(k) * force * 0.25)}) rotate(${(k * force * 0.12).toFixed(2)}deg)` })), { ms, easing: 'linear', soft: true });
        const quake = (force = 4, ms = 260) => shake(ctx.board.q('[data-du-wrap]'), force, ms);

        // --- Dopad karty: vlna světla v barvě vzácnosti a prach nebo lístky. Legendární tvor má delší záři a otřese polem ---
        const wave = (box, tone, size = 1.7, ms = 460, delay = 0) => {
            if (!box || ctx.reduced()) return;
            const el = add('', `du-wave du-wave-${tone}`, box, { width: px(box.w), height: px(box.h) });
            run(el, [{ transform: 'translate(-50%, -50%) scale(.75)', opacity: 0.95 }, { transform: `translate(-50%, -50%) scale(${size})`, opacity: 0 }], { ms, delay, fill: 'backwards', soft: true }).then(() => drop(el));
        };
        const scatter = (box, pool, { n = 7, reach = 30, ms = 820, low = false, dots = '' } = {}) => {
            if (!box || ctx.reduced()) return;
            for (let i = 0; i < n; i++) {
                const k = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
                const at = { x: box.x + k * box.w * (low ? 0.42 : 0.2), y: low ? box.y + box.h * 0.46 : box.y };
                const el = add(dots ? '' : img(`${ART}/${pool[i % pool.length]}.webp`), dots ? `du-dust du-dust-${dots}` : 'du-piece', at);
                const dx = k * (reach + (i % 3) * 11);
                const top = low ? 8 + (i % 3) * 7 : 34 + (i % 3) * 15;
                run(el, [{ transform: 'translate(-50%, -50%) rotate(0deg) scale(.5)', opacity: 0 }, { transform: `translate(calc(-50% + ${px(dx * 0.7)}), calc(-50% - ${px(top)})) rotate(${(dx * 3).toFixed(0)}deg) scale(1)`, opacity: 1, offset: 0.35 }, { transform: `translate(calc(-50% + ${px(dx * 1.5)}), calc(-50% + ${px(low ? 14 : 42)})) rotate(${(dx * 8).toFixed(0)}deg) scale(.8)`, opacity: 0 }], { ms: ms + (i % 3) * 90, soft: true }).then(() => drop(el));
            }
        };
        // Příchod legendárního tvora: les kolem ztmavne, za kartou se otevřou zlaté paprsky a karta poskočí
        const glory = (box, el) => {
            if (!box || ctx.reduced()) return;
            const dark = add('', 'du-glory', null, { '--gx': px(box.x), '--gy': px(box.y) });
            run(dark, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], { ms: 900, soft: true }).then(() => drop(dark));
            for (const side of [1, -1]) {
                const rays = add('', `du-rays${side < 0 ? ' du-rays-2' : ''}`, box, { '--size': px(box.w * 4.4) });
                run(rays, [{ transform: `translate(-50%, -50%) rotate(0deg) scale(.25)`, opacity: 0 }, { transform: `translate(-50%, -50%) rotate(${side * 16}deg) scale(1)`, opacity: 1, offset: 0.3 }, { transform: `translate(-50%, -50%) rotate(${side * 30}deg) scale(1.08)`, opacity: 1, offset: 0.62 }, { transform: `translate(-50%, -50%) rotate(${side * 44}deg) scale(1.25)`, opacity: 0 }], { ms: 900, easing: 'ease-out', soft: true }).then(() => drop(rays));
            }
            run(el, [{ transform: 'scale(.94)' }, { transform: 'scale(1.16)', offset: 0.28 }, { transform: 'scale(1.1)', offset: 0.6 }, { transform: 'scale(1)' }], { ms: 760, soft: true });
        };
        const land = (box, tier, env, el = null) => {
            if (tier === 'L') glory(box, el);
            const dust = DUST[env];
            scatter(box, LEAVES, { n: tier === 'L' ? 11 : 7, low: true, reach: tier === 'L' ? 54 : 32, dots: dust || '' });
            wave(box, tier || 'B', tier === 'L' ? 2.3 : 1.6, tier === 'L' ? 760 : 460);
            if (tier === 'L') { wave(box, 'L', 1.8, 700, 160); flash(box, 'efekt-jiskry', box.w * 2.6, 760); quake(6, 420); }
            else if (tier === 'S') flash(box, 'efekt-jiskry', box.w * 1.9, 560);
        };
        const leave = (box, group) => scatter(box, PIECES[group] || PIECES.other, { n: 9, reach: 42, ms: 900 });

        // --- Zvýraznění příčiny: světelný rámeček, který drží nad kartou, i když se karta překreslí ---
        const ring = (box, tone = 'cause') => {
            if (!box) return { gone: () => Promise.resolve() };
            const el = add('', `du-ring du-ring-${tone}`, box, { width: px(box.w), height: px(box.h) });
            run(el, [{ transform: 'translate(-50%, -50%) scale(1.35)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(.97)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { ms: 260 });
            return { gone: () => fadeOut(el, 160) };
        };
        // Bublina s popisem vedle příčiny: nad vlastní kartou, pod soupeřovou, vždy celá na ploše
        const caption = (box, { name, text }, below) => {
            if (!box || !(name || text)) return { gone: () => Promise.resolve() };
            const el = add(`<b>${esc(name)}</b>${text ? `<span>${esc(text)}</span>` : ''}`, `du-cap${below ? ' du-cap-below' : ''}`, { x: box.x, y: below ? box.y + box.h / 2 + 8 : box.y - box.h / 2 - 8 });
            const { w } = stage();
            const half = el.offsetWidth / 2 + 6;
            const x = Math.max(half, Math.min(w - half, box.x));
            el.style.setProperty('left', px(x));
            el.style.setProperty('--tip', px(Math.max(-half + 22, Math.min(half - 22, box.x - x))));
            const y = below ? '0' : '-100%';
            run(el, [{ transform: `translate(-50%, ${y}) scale(.7)`, opacity: 0 }, { transform: `translate(-50%, ${y}) scale(1.04)`, opacity: 1, offset: 0.7 }, { transform: `translate(-50%, ${y}) scale(1)`, opacity: 1 }], { ms: 220 });
            return { gone: () => fadeOut(el, 160) };
        };

        // Pruh a hlášky sedí na pařezu mezi oběma poli, ať nezakrývají tvory
        const middle = () => { const box = boxOf(ctx.board.el('stred')); return box ? px(box.y) : '47%'; };
        // --- Pruh přes plochu: kdo je na tahu ---
        const banner = async (html, cls, hold) => {
            const el = add(`<div class="du-banner-in">${html}</div>`, `du-banner ${cls}`);
            if (!el) return;
            el.style.setProperty('top', middle());
            const inner = el.firstElementChild;
            run(el, [{ transform: 'translateY(-50%) scaleY(0)', opacity: 0 }, { transform: 'translateY(-50%) scaleY(1.08)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-50%) scaleY(1)', opacity: 1 }], { ms: 240 });
            await run(inner, [{ transform: 'translateX(-60%)', opacity: 0 }, { transform: 'translateX(2.5%)', opacity: 1, offset: 0.75 }, { transform: 'translateX(0)', opacity: 1 }], { ms: 380 });
            await wait(hold);
            run(inner, [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(45%)', opacity: 0 }], { ms: 220, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' });
            await run(el, [{ transform: 'translateY(-50%) scaleY(1)', opacity: 1 }, { transform: 'translateY(-50%) scaleY(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-50%) scaleY(0)', opacity: 0 }], { ms: 260, fill: 'forwards' });
            drop(el);
        };
        // Uklidit vrstvu (odchod ze hry, vzdání): nic nezůstane viset
        const clear = () => { clock.skip(); const fx = layer(); if (fx) fx.innerHTML = ''; };

        return { clock, wait, run, sound, buzz, boxOf, add, drop, fadeOut, popIn, flight, arrow, aimLine, stream, flash, pop, hush, crack, shake, quake, wave, land, leave, ring, caption, banner, middle, stage, clear };
    };

    return { createClock, curve, DUST, PIECES, create };
});
