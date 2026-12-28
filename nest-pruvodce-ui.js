// Hnízdo: krátký průvodce při první návštěvě (přání hráče 11. 12. 2026), část ovladače nest-ui.js (docs/sovicka/42-tipy-hnizdo.md).
// Tři bubliny postupně, jednou za život: Co dnes potřebuje (lišta péče), Mazlení (tvor ve scéně), u vejce místo nich Zahřej vejce
// a Kdy se vylíhne (nadpis), a Tržnice, Burza a Víc (záhlaví a tlačítko Víc; Burza jen se zapnutými výměnami). Vzhled jako tutoriál aplikace (tutorial.js): zbytek
// obrazovky ztlumený, cíl ve zlatém rámečku, bublina s Mudrlantem, Krok N z M, Přeskočit a Dál. Klepnutí mimo, Přeskočit
// i Escape průvodce ukončí natrvalo; klepnutí na zvýrazněný cíl je jako Dál. Že ho hráč viděl, se zapíše do stavu Hnízda hned
// při ukázání (Nest.seeHint 'pruvodce', synchronizuje se přes účet), takže se neukáže znovu ani na druhém zařízení.
// Kdy ne: tipy Mudrlanta vypnuté, běží tutoriál aplikace, zkušební (vývojářský) stav Hnízda, otevřené okno či jiná vrstva, proměna
// tvora, a když stavová podmínka Nest.guideFor neplatí (dospělý tvor, už se mazlil, hlídání, nic na místě). V den průvodce se
// bublina „Podrž na mně prst.“ ani naučená věta neukáže (nest-ui.js paint). Při „omezit pohyb“ rámeček nepulzuje.
// Čistá část (stepsFor, blocked) se testuje v Node (tests/nest-pruvodce.test.js). Žádné inline styly (CSP): poloha přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPruvodceUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const HINT = 'pruvodce';
    // Prodleva po příchodu do Hnízda: nejdřív se ukážou okna událostí (showEvents) a scéna se usadí
    const DELAY = 1300;
    const TRZNICE = '[data-action="nest-market"][aria-label="Tržnice"]';
    const BURZA = '[data-nest-burza-chip]';
    const VIC = '[data-action="nest-menu"]';
    // Vrstvy, které mají přednost (stejné jako u nabídky upozornění v app.js)
    const BLOCKERS = ['dialog-overlay', 'settings-overlay', 'play-chooser', 'photo-zoom', 'photo-source', 'place-info', 'fact-overlay', 'celebration', 'tutorial', 'account-welcome', 'nest-pruvodce'];

    // Kroky podle toho, co je na místě: guide = Nest.guideFor (egg = vejce), trade = zapnuté výměny (Burza v záhlaví).
    // targets = skupiny cílů (každá skupina jeden rámeček), main = skupina, ke které se bublina přiloží
    const stepsFor = (guide, trade) => {
        if (!guide) return [];
        const care = guide.egg
            ? [{ id: 'pece', targets: [['[data-nest-inv]']], title: 'Zahřej vejce', text: 'Klepni na věc v rámečku, nebo ji přetáhni na vejce. Stačí jednou za den.' },
                { id: 'lihnuti', targets: [['[data-nest-title]']], title: 'Kdy se vylíhne', text: 'Tady vidíš, za kolik dní se z vejce vylíhne tvor. Počítají se jen dny, kdy vejce zahřeješ.' }]
            : [{ id: 'pece', targets: [['[data-nest-inv]']], title: 'Co dnes potřebuje', text: 'V rámečku vidíš, co tvor dnes potřebuje. Klepni na věc, nebo ji přetáhni na tvora.' },
                { id: 'mazleni', targets: [['[data-nest-creature="owl"]']], title: 'Mazlení', text: 'Podrž na tvorovi prst a pohladíš ho. Když ho hladíš každý den, sílí vaše Pouto.' }];
        return [
            ...care,
            {
                id: 'vic', targets: [trade ? [TRZNICE, BURZA] : [TRZNICE], [VIC]], main: 1,
                title: trade ? 'Tržnice, Burza a Víc' : 'Tržnice a Víc',
                text: `V Tržnici kupuješ věci za peříčka, která dostáváš za hraní. ${trade ? 'Na Burze obchoduješ s ostatními hráči. ' : ''}Ve Víc najdeš zásobu a album.`
            }
        ];
    };
    // Proč průvodce teď ne ('' = může): stav Hnízda, vypnuté tipy, tutoriál, zkušební stav, jiné okno či vrstva
    const blocked = ({ guide, tipsOff, tutorial, trial, layer }) => (!guide ? 'stav' : tipsOff ? 'tipy' : tutorial ? 'tutorial' : trial ? 'zkouska' : layer ? 'okno' : '');

    const api = { HINT, DELAY, BLOCKERS, stepsFor, blocked };
    const create = (ctx) => {
        const { calm, deps, here, isHome, load, Nest, save, today } = ctx;
        const doc = root.document;
        let timer = 0;
        let run = null;

        const tutorialOn = () => Boolean(root.MudrlantTutorial && root.MudrlantTutorial.isBusy && root.MudrlantTutorial.isBusy());
        const tipsOff = () => { const tips = deps.readJson('mudrlant.tips'); return Boolean(tips && tips.off); };
        const trial = () => Boolean(deps.devTrial && deps.devTrial());
        const layer = () => BLOCKERS.some(id => doc.getElementById(id)) || Boolean(doc.querySelector('body > [aria-modal="true"]'));
        const reason = (place, withLayer) => blocked({ guide: Nest.guideFor(load(), place, today()), tipsOff: tipsOff(), tutorial: tutorialOn(), trial: trial(), layer: withLayer && layer() });

        const visible = (el) => { if (!el || !el.isConnected) return null; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r : null; };
        const wrapEl = () => deps.appContent && deps.appContent.firstElementChild;
        // Obdélník skupiny cílů (sjednocení viditelných prvků) s okrajem; null = nic z ní není vidět
        const boxOf = (group) => {
            const wrap = wrapEl();
            const rects = group.map(sel => visible(wrap && wrap.querySelector(sel))).filter(Boolean);
            if (!rects.length) return null;
            const pad = 4;
            const left = Math.max(0, Math.min(...rects.map(r => r.left)) - pad);
            const top = Math.max(0, Math.min(...rects.map(r => r.top)) - pad);
            const right = Math.min(root.innerWidth, Math.max(...rects.map(r => r.right)) + pad);
            const bottom = Math.min(root.innerHeight, Math.max(...rects.map(r => r.bottom)) + pad);
            return { left, top, width: right - left, height: bottom - top, bottom };
        };
        const place = (el, box) => {
            el.style.setProperty('left', `${Math.round(box.left)}px`);
            el.style.setProperty('top', `${Math.round(box.top)}px`);
            el.style.setProperty('width', `${Math.max(0, Math.round(box.width))}px`);
            el.style.setProperty('height', `${Math.max(0, Math.round(box.height))}px`);
        };

        const build = () => {
            const el = doc.createElement('div');
            el.id = 'nest-pruvodce';
            el.className = 'fixed inset-0 z-[65]';
            el.innerHTML = `
                <svg data-guide-dim class="absolute inset-0 h-full w-full" aria-hidden="true"><defs><mask id="nest-pruvodce-mask"><rect width="100%" height="100%" fill="white"></rect><g data-guide-holes></g></mask></defs><rect width="100%" height="100%" fill="#0f172a" fill-opacity="0.72" mask="url(#nest-pruvodce-mask)"></rect></svg>
                <div data-guide-rings></div>
                <div data-guide-bubble role="dialog" aria-modal="true" aria-label="Průvodce Hnízdem" class="fixed inset-x-3 mx-auto max-w-sm rounded-3xl bg-white p-3 shadow-2xl ring-2 ring-gold-400 dark:bg-slate-800">
                    <div class="flex items-start gap-2">
                        <img src="icons/topics/sova-vitej.webp" alt="" class="-my-2 h-14 w-14 shrink-0 object-contain drop-shadow-md">
                        <div role="status" aria-live="polite" class="min-w-0 flex-1">
                            <p data-guide-count class="text-[10px] font-black uppercase tracking-widest text-gold-700 dark:text-gold-400"></p>
                            <p data-guide-title class="text-base font-black leading-tight text-slate-800 dark:text-slate-100"></p>
                            <p data-guide-text class="mt-0.5 text-[13px] leading-snug text-slate-600 dark:text-slate-300"></p>
                        </div>
                    </div>
                    <div class="mt-2 flex items-center justify-between gap-2">
                        <button type="button" data-guide-skip class="rounded-xl px-3 py-2.5 text-[13px] font-bold text-slate-500 underline underline-offset-2 active:scale-95 dark:text-slate-400">Přeskočit</button>
                        <button type="button" data-guide-next class="min-h-[2.75rem] rounded-xl btn-3d bg-brand-700 px-5 py-2 text-[13px] font-black text-white active:scale-95">Dál</button>
                    </div>
                </div>`;
            doc.body.appendChild(el);
            return el;
        };

        const finish = () => {
            if (!run) return;
            const { el, observer } = run;
            run = null;
            observer.disconnect();
            root.removeEventListener('resize', layout);
            doc.removeEventListener('keydown', onKey, true);
            el.remove();
        };
        const next = () => {
            if (!run) return;
            run.index += 1;
            if (run.index >= run.steps.length) { finish(); return; }
            layout();
            const button = run && run.el.querySelector('[data-guide-next]');
            if (button) button.focus({ preventScroll: true });
        };
        // Vykreslení kroku: díry v ztlumení, zlaté rámečky (klepnutí na ně = Dál) a bublina u hlavního cíle
        const layout = () => {
            if (!run) return;
            const wrap = wrapEl();
            if (!wrap || !isHome(wrap.dataset.nestScreen || '')) { finish(); return; }
            let step = run.steps[run.index];
            let boxes = step.targets.map(boxOf);
            // Cíl chybí (třeba tvor zrovna není vidět): krok se vynechá
            while (!boxes.some(Boolean)) {
                run.index += 1;
                if (run.index >= run.steps.length) { finish(); return; }
                step = run.steps[run.index];
                boxes = step.targets.map(boxOf);
            }
            const { el } = run;
            const holes = el.querySelector('[data-guide-holes]');
            const rings = el.querySelector('[data-guide-rings]');
            holes.innerHTML = '';
            rings.innerHTML = '';
            for (const box of boxes.filter(Boolean)) {
                const hole = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
                [['x', box.left], ['y', box.top], ['width', box.width], ['height', box.height], ['rx', 16]].forEach(([k, v]) => hole.setAttribute(k, String(Math.round(v))));
                hole.setAttribute('fill', 'black');
                holes.appendChild(hole);
                const ring = doc.createElement('button');
                ring.type = 'button';
                ring.dataset.guideRing = '1';
                ring.setAttribute('aria-label', 'Dál');
                ring.className = `fixed rounded-2xl ring-4 ring-gold-400 shadow-[0_0_18px_rgba(239,197,92,0.9)]${calm() ? '' : ' motion-safe:animate-pulse'}`;
                place(ring, box);
                rings.appendChild(ring);
            }
            const shown = run.steps.length;
            el.querySelector('[data-guide-count]').textContent = `Krok ${run.index + 1} z ${shown}`;
            el.querySelector('[data-guide-title]').textContent = step.title;
            // Jednopísmenné předložky a spojky nezůstanou na konci řádku (nezlomitelná mezera, jako glue v nest-ui.js)
            el.querySelector('[data-guide-text]').textContent = step.text.replace(/(?<=^|\s)([vVkKsSzZoOuUaAiI]) /g, '$1\u00a0');
            el.querySelector('[data-guide-next]').textContent = run.index === shown - 1 ? 'Hotovo' : 'Dál';
            el.dataset.step = step.id;
            // Bublina pod hlavním cílem, když se tam vejde, jinak nad ním
            const bubble = el.querySelector('[data-guide-bubble]');
            const main = boxes[step.main || 0] || boxes.find(Boolean);
            const room = bubble.offsetHeight + 12;
            const below = root.innerHeight - main.bottom;
            const top = below >= room || below >= main.top ? Math.min(main.bottom + 8, root.innerHeight - room + 4) : main.top - room + 2;
            bubble.style.setProperty('top', `${Math.max(8, Math.round(top))}px`);
        };
        const onKey = (event) => {
            if (!run || event.key !== 'Escape') return;
            event.stopPropagation();
            event.preventDefault();
            finish();
        };
        const begin = (place) => {
            const state = load();
            const guide = Nest.guideFor(state, place, today());
            if (!guide) return;
            const seen = Nest.seeHint(state, HINT, today());
            if (seen.ok) save(seen.state);
            const el = build();
            run = { el, index: 0, steps: stepsFor(guide, Boolean(wrapEl() && wrapEl().querySelector(BURZA))), observer: new root.MutationObserver(() => root.requestAnimationFrame(layout)) };
            run.observer.observe(deps.appContent, { childList: true });
            root.addEventListener('resize', layout);
            doc.addEventListener('keydown', onKey, true);
            el.addEventListener('click', (event) => {
                // Dvojklepnutí (event.detail > 1) nepřeskočí celý další krok
                if (event.target.closest('[data-guide-next], [data-guide-ring]')) { if (event.detail <= 1) next(); return; }
                if (event.target.closest('[data-guide-skip]')) { finish(); return; }
                // Klepnutí mimo bublinu průvodce ukončí; uvnitř bubliny (text, sova) nic
                if (!event.target.closest('[data-guide-bubble]')) finish();
            });
            layout();
            const button = run && run.el.querySelector('[data-guide-next]');
            if (button) button.focus({ preventScroll: true });
        };

        // Volá nest-ui.js paint při příchodu na obrazovku hnízda či krmítka. true = průvodce se chystá nebo už dnes byl, takže
        // bublina „Podrž na mně prst.“ a naučená věta počkají (průvodce je v ten den nahradí).
        const maybeStart = (name) => {
            if (run) return true;
            const seen = Nest.hintSeen(load(), HINT);
            if (seen) return seen === today();
            if (reason(name, false)) return false;
            root.clearTimeout(timer);
            timer = root.setTimeout(() => {
                timer = 0;
                const wrap = wrapEl();
                if (run || !wrap || wrap.dataset.nestScreen !== name || here() !== name || (ctx.busy && ctx.busy())) return;
                if (reason(name, true)) return;
                begin(name);
            }, DELAY);
            return true;
        };
        // pending: průvodce se chystá (běží prodleva) nebo právě běží; okno novinky (nest-ohlaseni-ui.js) pak počká
        return { maybeStart, finish, active: () => Boolean(run), pending: () => Boolean(timer || run) };
    };
    api.create = create;
    return api;
});
