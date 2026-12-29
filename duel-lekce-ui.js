// Karetní duel: vedení hranou lekcí (docs/sovicka/85-karetni-duel.md, oddíl 85.24). Kroky, texty a připravenou hru má duel-lekce.js,
// hru samu vede ovladač (duel-ui.js openGuided). Tady je jen to, co je nad hrou, ve stejném duchu jako tutorial.js:
// - ztlumené okolí s dírou, cíl ve zlatém rámečku, bublina s Mudrlantem jako rozhodčím, Krok N z M, Přeskočit a Dál.
// - U zahrání karty je díra kolem celé cesty od karty do pole, jinak má každý prvek svoji. Při tažení ztlumení zmizí, takže jde
//   táhnout prstem i klepat.
// - Když běží animace, hraje soupeř nebo je otevřený detail karty, bublina se schová a zůstane jen tlačítko Přeskočit pod křížkem.
// - Escape, Zpět a Přeskočit lekci ukončí. Nic se neukládá, jen značka, že ji hráč viděl (ovladač, Nest.seeHint).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-lekce.js') : root.MudrlantDuelLekce,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelLekceUi = api;
})(typeof self !== 'undefined' ? self : this, (Lekce, Karta, Texty) => {
    'use strict';
    const { ART, img } = Karta;
    const PAD = 5; // o kolik je rámeček větší než prvek
    const GAP = 10; // mezera mezi dírou a bublinou
    const TAP_MS = 350; // rychlé dvojité klepnutí na Dál nesmí přeskočit celý krok
    // Jména míst z kroků na prvky plochy. Ostatní jména jsou data-du nebo tvor a karta podle čísla (board.el)
    const PLACES = { 'lest-soupere': '[data-duel-act="secret"][data-side="1"]' };
    // Když je nad hrou okno aplikace, lekce počká (stejná okna jako tutoriál)
    const EXTERNAL = '#fact-overlay, #settings-overlay, #dialog-overlay, #photo-zoom, #place-info, #play-chooser';

    const boxOf = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
    const around = (list) => ({ left: Math.min(...list.map(b => b.left)), top: Math.min(...list.map(b => b.top)), right: Math.max(...list.map(b => b.right)), bottom: Math.max(...list.map(b => b.bottom)) });
    const grow = (b, pad, w, h) => ({ left: Math.max(2, b.left - pad), top: Math.max(2, b.top - pad), right: Math.min(w - 2, b.right + pad), bottom: Math.min(h - 2, b.bottom + pad) });
    const cross = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    // Díry, které se překrývají, se spojí do jedné (překryv dvou děr by zůstal tmavý)
    const merge = (list) => { const out = []; for (let box of list) { for (let i = 0; i < out.length; i++) if (cross(out[i], box)) { box = around([out[i], box]); out.splice(i, 1); i = -1; } out.push(box); } return out; };
    // Kam s bublinou: do největšího volného pruhu nad dírami, mezi nimi nebo pod nimi, co nejblíž k díře. Vrací top
    const bubbleTop = (holes, size, h) => {
        const list = [...holes].sort((a, b) => a.top - b.top);
        const gaps = [];
        let from = 0;
        for (const b of list) { gaps.push([from, b.top]); from = Math.max(from, b.bottom); }
        gaps.push([from, h]);
        const best = gaps.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
        const top = best[0] === 0 ? best[1] - GAP - size : best[1] === h ? best[0] + GAP : (best[0] + best[1] - size) / 2;
        return Math.max(8, Math.min(h - 8 - size, top));
    };
    const roundRect = ({ left, top, right, bottom }, r) => `M${left + r} ${top}H${right - r}a${r} ${r} 0 0 1 ${r} ${r}V${bottom - r}a${r} ${r} 0 0 1 ${-r} ${r}H${left + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${top + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

    const overlayHtml = (title) => `
        <svg class="dl-dim" data-dl-dim aria-hidden="true"><path fill-rule="evenodd"/></svg>
        <div class="dl-cover" data-dl-cover></div>
        <div data-dl-rings aria-hidden="true"></div>
        <button type="button" class="dl-chip" data-dl-skip>Přeskočit</button>
        <div class="dl-bubble" data-dl-bubble role="dialog" tabindex="-1" aria-label="Lekce ${title}">
            <div class="dl-say">${img(`${ART}/mudrlant-rozhodci.webp`, 'dl-owl')}<div role="status" aria-live="polite"><p class="dl-count" data-dl-count></p><p class="dl-title" data-dl-title></p><p class="dl-text" data-dl-text></p></div></div>
            <button type="button" class="dl-next" data-dl-next>Dál</button><button type="button" class="dl-skip" data-dl-skip>Přeskočit</button>
        </div>`;
    const endHtml = (lesson) => `
        <div class="du-sheet du-sheet-end du-end-win" data-duel-lekce-konec="${lesson.id}" role="dialog" aria-label="Konec lekce">
            <span class="du-end-glow" aria-hidden="true"></span>${img(`${ART}/vysledek-vyhra.webp`, 'du-end-art')}
            <h2>Výhra</h2><p>${{ zaklady: 'Základy už znáš. Teď si můžeš zahrát opravdovou hru.', taktika: 'Taktiku už znáš. Teď ji můžeš vyzkoušet v opravdové hře.' }[lesson.id]}</p>
            <div class="du-end-actions"><button type="button" class="dv-go" data-duel-act="lekce-konec"><i data-lucide="swords"></i>Vybrat soupeře</button><button type="button" class="dv-go dv-go-light" data-duel-act="lekce" data-id="${lesson.id}">Zopakovat lekci</button></div>
        </div>`;

    // Prvek (nebo list, ve kterém je) ještě dojíždí na místo: rámeček na něj počká
    const moving = (el) => document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.contains(el) && a.effect.getComputedTiming().iterations !== Infinity);

    // Nabídka Taktiky v okně výsledku, jednou po první skutečné hře
    const offerHtml = `<button type="button" class="du-end-lesson" data-duel-act="lekce" data-id="taktika">${img(`${ART}/mudrlant-rozhodci.webp`)}<span><b>Lekce Taktika</b><small>Hlídka, Lsti a rada v krátké hře</small></span><i data-lucide="chevron-right"></i></button>`;

    // ctx: { open({ state, foe, guide }) → { board, state(), step(), showDrag(u) }, hero() = hrdina hráče, seen(značka), layer(html),
    //   watch() = prvek, ve kterém se hra kreslí, here() = lekce je na obrazovce, over() = hra skončila, windowOpen() = okno nad hrou,
    //   idle() = neběží animace, nic není v prstech a není otevřené okno, leave() = konec lekce, sound(jméno), reduced() }
    const create = (ctx) => {
        let lesson = null;
        let game = null;
        let ui = null;
        let observer = null;
        let frame = 0;
        let painted = '';
        let paintedAt = 0;
        let demoTimer = 0;
        let again = 0;

        // Řádek luceren je široký přes celou plochu, v rámečku mají být jen lucerny s číslem
        const boxAt = (el) => (el.dataset.du === 'lucerny' ? around([...el.children].filter(visible).map(boxOf)) : boxOf(el));
        const nodeOf = ({ name, u }) => { const root = game.board.root(); return !root ? null : PLACES[name] ? root.querySelector(PLACES[name]) : game.board.el(name, u); };
        const visible = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
        const hide = (el, on) => el.classList.toggle('hidden', on);

        const build = () => {
            const el = document.createElement('div');
            el.id = 'duel-lekce';
            el.className = 'dl';
            if (ctx.reduced()) el.dataset.calm = '1';
            el.innerHTML = Texty.glueHtml(overlayHtml(lesson.title));
            document.body.appendChild(el);
            const q = (name) => el.querySelector(`[data-dl-${name}]`);
            ui = { root: el, dim: q('dim'), path: el.querySelector('path'), cover: q('cover'), rings: q('rings'), chip: el.querySelector('.dl-chip'), bubble: q('bubble'), count: q('count'), title: q('title'), text: q('text'), next: q('next'), skip: el.querySelector('.dl-skip') };
            for (const button of [ui.chip, ui.skip]) button.addEventListener('click', () => ctx.leave());
            ui.next.addEventListener('click', () => { if (!lesson || Date.now() - paintedAt < TAP_MS || !lesson.next(game.state())) return; ctx.sound('duel-rada'); game.step(); layout(); });
        };

        const paint = (view, nodes) => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            const boxes = nodes.map(el => grow(boxAt(el), PAD, w, h));
            const act = Boolean(view.act);
            const extra = view.room.map(nodeOf).filter(el => el && visible(el)).map(boxOf);
            const holes = view.act === 'play' && !view.on ? [around([...boxes, ...extra])] : merge([...boxes, ...extra]);
            ui.path.setAttribute('d', `M0 0H${w}V${h}H0Z${holes.map(b => roundRect(b, 14)).join('')}`);
            while (ui.rings.children.length < boxes.length) { const ring = document.createElement('div'); ring.className = 'dl-ring'; ui.rings.appendChild(ring); }
            [...ui.rings.children].forEach((ring, i) => {
                const b = boxes[i];
                hide(ring, !b);
                if (b) for (const [key, value] of [['left', b.left], ['top', b.top], ['width', b.right - b.left], ['height', b.bottom - b.top]]) ring.style.setProperty(key, `${value.toFixed(1)}px`);
            });
            ui.root.dataset.free = '';
            hide(ui.dim, false);
            hide(ui.rings, false);
            // U vysvětlení se do hry klepat nedá, jen kartu jde podržet a přečíst
            hide(ui.cover, act || view.touch);
            hide(ui.next, act);
            hide(ui.chip, true);
            hide(ui.bubble, false);
            const key = `${view.id}|${view.text}`;
            const fresh = painted !== key;
            if (fresh) {
                painted = key;
                paintedAt = Date.now();
                ui.root.dataset.step = view.id;
                ui.count.textContent = Texty.glue(`${lesson.title}, krok ${view.n} z ${view.total}`);
                ui.title.textContent = Texty.glue(view.title);
                ui.text.textContent = Texty.glue(view.text);
            }
            ui.bubble.style.setProperty('top', `${bubbleTop(holes, ui.bubble.offsetHeight, h).toFixed(1)}px`);
            if (fresh) (act ? ui.bubble : ui.next).focus({ preventScroll: true });
            if (fresh && view.demo) { clearTimeout(demoTimer); demoTimer = setTimeout(() => { if (lesson && painted === key && ctx.idle() && !document.querySelector('.du-sel')) game.showDrag(view.demo); }, 500); }
        };
        // Není co ukazovat: hraje soupeř, běží animace, karta je v prstech nebo je otevřený její detail
        const rest = (free) => {
            painted = '';
            ui.root.dataset.free = free ? '1' : '';
            delete ui.root.dataset.step;
            for (const el of [ui.dim, ui.rings, ui.cover, ui.bubble]) hide(el, true);
            hide(ui.chip, ctx.over());
        };
        const layout = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            if (!lesson || !ui || !game) return;
            if (!ctx.here()) { close(); return; }
            hide(ui.root, Boolean(document.querySelector(EXTERNAL)));
            const idle = ctx.idle();
            const view = idle ? lesson.view(game.state()) : null;
            const nodes = view ? view.show.map(nodeOf).filter(el => el && visible(el)) : [];
            if (nodes.some(moving)) { clearTimeout(again); again = setTimeout(refresh, 60); if (painted.startsWith(`${view.id}|`)) return; }
            if (nodes.length && !nodes.some(moving)) paint(view, nodes); else rest(idle && !view);
        };
        const refresh = () => { if (lesson && !frame) frame = requestAnimationFrame(layout); };

        const onKey = (event) => {
            if (event.key !== 'Escape' || !lesson || document.querySelector(EXTERNAL) || ctx.windowOpen()) return;
            event.stopPropagation();
            ctx.leave();
        };
        const events = (on) => {
            const go = on ? 'addEventListener' : 'removeEventListener';
            document[go]('keydown', onKey, true);
            for (const name of ['resize', 'orientationchange']) window[go](name, refresh);
            document[go]('visibilitychange', refresh);
        };

        const start = (id) => {
            close();
            lesson = Lekce.create(id, { hero: ctx.hero() });
            ctx.seen(lesson.hint);
            build();
            const { hold, allow, opponent, question, advice, turn } = lesson;
            const guide = {
                lesson: id, timers: false, hold, allow, opponent, question, advice, turn,
                after: (list, st, action) => { if (lesson && action) lesson.after(action); refresh(); },
                done: () => { ctx.sound('duel-odmena'); ctx.layer(endHtml(lesson)); layout(); }
            };
            game = ctx.open({ state: lesson.state, foe: lesson.foe, guide });
            game.board.root().dataset.lekce = '1';
            events(true);
            observer = new MutationObserver(refresh);
            observer.observe(ctx.watch(), { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'disabled', 'data-tah', 'data-sel', 'data-locked', 'data-on'] });
            observer.observe(document.body, { childList: true });
            layout();
        };
        const close = () => {
            if (!lesson) return;
            events(false);
            clearTimeout(demoTimer);
            clearTimeout(again);
            cancelAnimationFrame(frame);
            frame = 0;
            if (observer) observer.disconnect();
            if (ui) ui.root.remove();
            lesson = null;
            game = null;
            ui = null;
            observer = null;
            painted = '';
        };
        return { start, close, active: () => (lesson ? lesson.id : '') };
    };

    return { merge, bubbleTop, overlayHtml, endHtml, offerHtml, create };
});
