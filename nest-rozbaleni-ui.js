// Hnízdo: rozbalení dárku (oddíl 34c, docs/sovicka/34c-rozbaleni-darku.md), část ovladače nest-ui.js. Po Přijmout v Burze › Kamarádi ›
// Dárky (dárek od Mudrlanta v obalu, který vybral správce, dárek od přítele v Obyčejném) a po koupi či vyhrané dražbě balíčku z Burzy
// se přes celou obrazovku v barvách obalu dárek rozvrtí (čím dál víc), mašle povolí, blikne světlo a vyletí konfety v barvách obalu;
// dárek zmizí a postupně se ukáže obsah: balíček věc po věci (peříčka, předměty, vejce, karty, balíčky karet), vejce se září a větou,
// co se z něj vylíhne (i barvou dospělého, když ji Mudrlant vybral), tvor, karta. Klepnutí kamkoli rozbalení urychlí či přeskočí,
// na konci Hotovo (vrátí Burzu). Bez pohybu, když si to hráč přeje (prefers-reduced-motion): jen prolnutí. Žádné inline styly (CSP):
// barvy obalu jsou třídy .hn-wrap-<id>, rozlet konfet a pořadí věcí dělá CSS přes :nth-child (src/input.css).
// Vánoční obal má místo toho vlastní scénu s příletem Mudrlanta a odhalením věc po věci (vanocni-darek.js, oddíl 101).
// Čisté funkce stageHtml a revealHtml vracejí HTML (testuje tests/nest-rozbaleni-ui.test.js); create(ctx).show(u, done) kreslí okno.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestRozbaleniUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Vanoce = typeof module === 'object' && module.exports ? require('./vanocni-darek.js') : root.MudrlantVanocniDarek;
    const CONFETTI = 28;
    // Délky fází v ms (vrtění, povolení mašle, záblesk s konfetami); bez pohybu jen krátké zastavení a prolnutí
    const TIMES = { shut: 2100, loose: 420, burst: 520, calm: 900 };

    // Věta o vejci: co se vylíhne (druh známý jen u super vejce nebo když ho vybral Mudrlant). Barvu dospělého (Nest.presetCol)
    // okno neprozradí: i když ji Mudrlant určil, je to pro hráče překvapení až v dospělosti (přání hráče 14. 12. 2026)
    const HATCH_TEXT = 'Co se z něj vylíhne, ukáže až líhnutí.';

    // Obrázek obalu (img.hn-wrap-art) se nenačetl, třeba bez sítě (obaly nejsou v precache): Obyčejný obal, a když chybí i ten,
    // dárek od sovy (je v precache sw.js). Bez inline obsluhy (CSP), posluchač se přidá po vykreslení.
    const FALLBACK = ['icons/hnizdo/darek-mudrlant.webp', 'icons/hnizdo/darek-od-sovy.webp'];
    const fallback = (el) => {
        if (!el || !el.querySelectorAll) return;
        el.querySelectorAll('img.hn-wrap-art').forEach((im) => {
            if (im.dataset.wrapWatch) return;
            im.dataset.wrapWatch = '1';
            const next = () => {
                let step = Number(im.dataset.wrapStep || 0);
                while (step < FALLBACK.length && im.getAttribute('src') === FALLBACK[step]) step += 1;
                if (step >= FALLBACK.length) return;
                im.dataset.wrapStep = String(step + 1);
                im.setAttribute('src', FALLBACK[step]);
            };
            im.addEventListener('error', next);
            if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) next();
        });
    };

    // Zavřený dárek v obalu: obrázek obalu se září, konfety (rozletí se až při záblesku), od koho a poznámka
    // h = { esc, img, Nest }; u = { wrap, head, from (jméno kamaráda, bez skloňování jako Od: v Dárcích), note }
    const stageHtml = (h, u) => {
        const { esc, img, Nest } = h;
        const wrap = Nest.cleanWrap(u.wrap);
        const from = u.from ? `<p data-unwrap-from class="hn-ink-2 wrap-anywhere text-[12.5px] font-bold leading-snug">Od: ${esc(u.from)}</p>` : '';
        const note = u.note ? `<p data-unwrap-note class="hn-ink-2 wrap-anywhere text-[12.5px] font-semibold italic leading-snug">„${esc(u.note)}“</p>` : '';
        return `<div class="hn-unwrap-bg absolute inset-0" aria-hidden="true"></div>
            <div data-unwrap-stage class="relative grid min-h-0 w-full max-w-sm flex-1 place-items-center">
                <div class="hn-unwrap-closed col-start-1 row-start-1 flex w-full flex-col items-center gap-3">
                    <div data-unwrap-gift="${esc(wrap)}" class="relative flex h-52 w-52 shrink-0 items-center justify-center">
                        <span class="hn-unwrap-glow absolute inset-0 rounded-full" aria-hidden="true"></span>
                        ${img(Nest.wrapArt(wrap), 'hn-unwrap-box hn-wrap-art relative h-48 w-48 object-contain', `${Nest.WRAPS[wrap].name} obal`)}
                        <span class="hn-unwrap-confetti pointer-events-none absolute inset-0" aria-hidden="true">${'<i></i>'.repeat(CONFETTI)}</span>
                    </div>
                    <div data-unwrap-head class="hn-unwrap-card hn-panel w-full rounded-2xl px-3 py-2 text-center">
                        <p id="nest-unwrap-title" class="hn-ink wrap-anywhere text-[16px] font-black leading-tight">${esc(u.head || 'Dárek')}</p>
                        ${from}${note}
                    </div>
                </div>
                <div data-unwrap-reveal class="hn-unwrap-reveal col-start-1 row-start-1 w-full" aria-live="polite"></div>
            </div>
            <span class="hn-unwrap-flash pointer-events-none absolute inset-0" aria-hidden="true"></span>`;
    };

    // Obsah po rozbalení: balíček (dlaždice z nest-balicek-ui.js), vejce, tvor či karta, kde to je, Hotovo.
    // h = { esc, img, feather, BTN, Nest, BalicekUi, BalickyUi, PomuckyUi, thumb, cardThumb (key, card, cls), styleName };
    // u = { kind: balicek | egg | tvor | mlady | karta, got, box (balíček), left (pomůcky, které se nevešly), c (tvor či vejce), card, cardKey, where }
    const revealHtml = (h, u) => {
        const { esc, Nest } = h;
        const done = `<button type="button" data-unwrap-done class="hn-unwrap-done ${h.BTN} w-full"><i data-lucide="check" class="h-4 w-4"></i>Hotovo</button>`;
        const where = (text) => (text ? `<p data-unwrap-where class="hn-unwrap-line hn-ink-2 px-1 text-center text-[12px] font-semibold leading-snug">${esc(text)}</p>` : '');
        const panel = (body) => `<div data-unwrap-open="${esc(u.kind)}" class="hn-unwrap-card hn-panel flex w-full flex-col gap-2 rounded-2xl p-2.5">${body}${done}</div>`;
        const solo = u.kind === 'balicek' && h.BalickyUi ? h.BalickyUi.soloPack(u.got) : null;
        // Samotná ochrana série či pomůcka (nest-pomucky-ui.js): velký obrázek jako u balíčku karet
        const tool = u.kind === 'balicek' && h.PomuckyUi ? Nest.soloPomucka(u.got) : null;
        if (tool) return panel(`${h.PomuckyUi.soloHtml(h, tool.id, tool.n)}${where(h.BalickyUi.whereText(Nest, u.got, false))}${h.PomuckyUi.leftHtml(h, u.left)}`);
        if (u.kind === 'balicek' && !solo) return panel(h.BalicekUi.revealHtml(h, { box: u.box, got: u.got, left: u.left }));
        const line = (text, attr) => (text ? `<p ${attr} class="hn-unwrap-line hn-ink-2 text-center text-[12.5px] font-semibold leading-snug">${esc(text)}</p>` : '');
        const title = (text) => `<p data-unwrap-what class="hn-unwrap-line hn-ink wrap-anywhere text-center text-[16px] font-black leading-tight">${esc(text)}</p>`;
        if (solo) {
            return panel(`<div data-box-tile="pack" data-box-pack="${esc(solo.key)}" class="hn-unwrap-pop flex justify-center">${h.BalickyUi.thumbHtml(solo.t, 'h-40 w-[7.15rem]')}</div>
                ${title(Nest.packTypeName(solo.t))}${line(Nest.packTypeText(solo.t), 'data-unwrap-sub')}${where(h.BalickyUi.whereText(Nest, u.got, false))}`);
        }
        if (u.kind === 'karta' && u.card) {
            const pic = h.cardThumb ? h.cardThumb(u.cardKey || '', u.card, 'h-40 w-[7.15rem]') : '';
            const sub = `${Nest.Cards.tierName(Nest.Cards.tierOf(u.card.s))} · ${h.styleName ? h.styleName(u.card.s) : u.card.s}${u.card.c && Nest.COLORS[u.card.c] ? ` · ${Nest.COLORS[u.card.c].name}` : ''}`;
            return panel(`<div class="hn-unwrap-pop flex justify-center">${pic}</div>${title(`Karta: ${Nest.SPECIES[u.card.sp] ? Nest.SPECIES[u.card.sp].short : u.card.sp}`)}${line(sub, 'data-unwrap-sub')}${where(u.where)}`);
        }
        const c = u.c;
        if (!c) return panel(where(u.where));
        if (!c.hatched) {
            return panel(`<div class="hn-unwrap-pop relative mx-auto flex h-36 w-36 items-center justify-center"><span class="hn-unwrap-eggglow absolute inset-0 rounded-full" aria-hidden="true"></span>${h.thumb(c, 'relative h-32 w-32')}</div>
                ${title(Nest.eggName(c))}${line(HATCH_TEXT, 'data-unwrap-hatch')}${where(u.where)}`);
        }
        const sp = Nest.SPECIES[c.sp];
        const phase = Nest.phaseOf(c);
        const info = Nest.isAdult(c) ? Nest.colorInfo(c) : null;
        const color = info && info.col && info.col !== 'puvodni' ? ` · ${info.name}` : '';
        const sub = `${sp ? sp.short : ''} · ${Nest.phaseNames(c.sp)[phase]}${color}`;
        return panel(`<div class="hn-unwrap-pop flex justify-center">${h.thumb(c, 'h-36 w-36')}</div>${title(c.name || (sp ? sp.name : ''))}${line(sub, 'data-unwrap-sub')}${where(u.where)}`);
    };

    // ctx = { Nest, esc, img, feather, BTN, BalicekUi, BalickyUi, thumb, cardThumb, styleName, KartaUi, calm, sound, renderIcons, tint }
    const create = (ctx) => {
        let open = null; // { el, u, done, phase, timers, onKey } a u vánoční scény { scene, steps, step, beats }
        const clear = (o) => { o.timers.forEach(t => clearTimeout(t)); o.timers = []; };
        const later = (o, ms, fn) => { o.timers.push(setTimeout(fn, ms)); };
        const close = () => {
            const o = open;
            if (!o) return;
            clear(o);
            if (o.scene) o.scene.stop();
            document.removeEventListener('keydown', o.onKey, true);
            o.el.remove();
            open = null;
            if (o.back && o.back.focus) { try { o.back.focus({ preventScroll: true }); } catch (e) { /* okno pod ním zmizelo */ } }
            if (o.done) o.done();
        };
        const setPhase = (o, phase) => { o.phase = phase; o.el.dataset.unwrap = phase; };
        // Obsah: dlaždice a obrázky vyskočí postupně (CSS); karta se nakreslí, ikony doplní lucide, fokus na Hotovo
        const reveal = (o) => {
            clear(o);
            if (o.scene) { o.scene.finish(); o.el.querySelectorAll('[data-vd-small], [data-vd-hero]').forEach((box) => { box.innerHTML = ''; }); }
            setPhase(o, 'open');
            const box = o.el.querySelector('[data-unwrap-reveal]');
            box.innerHTML = revealHtml(ctx, o.u);
            // Vánoční scéna: přání nad panelem (jen okrasa, stejné už bylo v kartě u dárku)
            if (o.scene) box.firstElementChild.insertAdjacentHTML('beforebegin', `<div class="relative" aria-hidden="true"><p class="vd-kicker vd-wish">${Vanoce.KICKER}</p></div>`);
            // Karta jde zvětšit jako v Burze (nest-burza-karta-ui.js): zvětšení se přidá do tohoto okna, nad obsah
            if (ctx.KartaUi && ctx.KartaUi.paint) ctx.KartaUi.paint(o.el);
            // Barva namalovaného vejce (vrstvy s maskou, nest-ui.js tint)
            if (ctx.tint) ctx.tint(box);
            if (ctx.renderIcons) ctx.renderIcons(box);
            const btn = box.querySelector('[data-unwrap-done]');
            if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) { /* bez fokusu */ } }
        };
        const burst = (o) => {
            clear(o);
            setPhase(o, 'burst');
            if (ctx.sound) ctx.sound('darek-rozbal');
            later(o, TIMES.burst, () => reveal(o));
        };
        // Vánoční scéna (vanocni-darek.js): kroky z plan() jeden po druhém, po posledním panel s celým obsahem
        const step = (o, i) => {
            clear(o);
            const s = o.steps[i];
            if (!s) { reveal(o); return; }
            o.step = i;
            setPhase(o, s.phase);
            o.scene.enter(s, { beats: o.beats, h: o.h });
            later(o, s.ms, () => step(o, i + 1));
        };
        const loose = (o) => { clear(o); setPhase(o, 'loose'); later(o, TIMES.loose, () => burst(o)); };
        // Klepnutí kamkoli: vrtění rovnou otevře, záblesk rovnou ukáže obsah, postupné vyskakování dokončí naráz
        const skip = (o) => {
            if (o.scene && o.phase !== 'open') { if (o.steps) step(o, Vanoce.skipTo(o.steps, o.step)); return; }
            if (o.phase === 'shut' || o.phase === 'loose') { if (o.still) reveal(o); else burst(o); return; }
            if (o.phase === 'burst') { reveal(o); return; }
            if (o.phase === 'open') o.el.dataset.unwrapNow = '1';
        };
        // u = { wrap, head, from, note, kind, got, box, c, card, cardKey, where }; done = po Hotovo (okno zmizí)
        const show = (u, done) => {
            if (open) close();
            const el = document.createElement('div');
            el.id = 'nest-unwrap';
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-modal', 'true');
            el.setAttribute('aria-labelledby', 'nest-unwrap-title');
            el.tabIndex = -1;
            el.className = `hn-unwrap hn-wrap-${ctx.Nest.cleanWrap(u.wrap)} fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden px-4 py-4`;
            const o = { el, u, done, phase: 'shut', timers: [], still: Boolean(ctx.calm && ctx.calm()), back: document.activeElement };
            if (o.still) el.dataset.unwrapStill = '1';
            const xmas = Boolean(Vanoce && Vanoce.is(ctx.Nest.cleanWrap(u.wrap)));
            el.innerHTML = xmas ? Vanoce.unwrapHtml(ctx, u) : stageHtml(ctx, u);
            fallback(el);
            setPhase(o, xmas ? 'wait' : 'shut');
            el.addEventListener('click', (event) => {
                if (event.target.closest('[data-unwrap-done]')) { close(); return; }
                skip(o);
            });
            o.onKey = (event) => {
                // Zvětšenou kartu zavře Escape v ní (nest-burza-karta-ui.js), rozbalení zůstane
                if (open !== o || el.querySelector('[data-kn-zoom]')) return;
                if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (o.phase === 'open') close(); else reveal(o); return; }
                // Fokus zůstane v okně (Tab jen na Hotovo)
                if (event.key === 'Tab') { event.preventDefault(); const btn = el.querySelector('[data-unwrap-done]'); (btn || el).focus({ preventScroll: true }); }
            };
            document.addEventListener('keydown', o.onKey, true);
            document.body.appendChild(el);
            open = o;
            try { el.focus({ preventScroll: true }); } catch (e) { /* bez fokusu */ }
            if (xmas) {
                // Karta v okně se kreslí stejně jako po rozbalení (nest-burza-karta-ui.js)
                o.h = { ...ctx, paint: (box) => { if (ctx.tint) ctx.tint(box); if (ctx.KartaUi && ctx.KartaUi.paint) ctx.KartaUi.paint(el); } };
                o.scene = Vanoce.mount(el, { still: o.still, sound: ctx.sound });
                o.scene.ready.then(() => {
                    if (open !== o || o.phase !== 'wait') return;
                    const p = Vanoce.plan(o.h, u, { still: o.still });
                    o.beats = p.beats;
                    o.steps = p.steps;
                    step(o, 0);
                });
                return;
            }
            later(o, o.still ? TIMES.calm : TIMES.shut, () => (o.still ? reveal(o) : loose(o)));
        };
        return { show, close, isOpen: () => Boolean(open) };
    };
    return { CONFETTI, TIMES, FALLBACK, HATCH_TEXT, fallback, stageHtml, revealHtml, create };
});
