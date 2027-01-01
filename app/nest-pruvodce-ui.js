// Hnízdo: krátký průvodce při první návštěvě (přání hráče 11. 12. 2026), část ovladače nest-ui.js (docs/sovicka/42-tipy-hnizdo.md).
// Krátké bubliny postupně, jednou za život: Kdy se vylíhne, Tržnice, Stavba dalšího hnízda, Soví les, Zásoba a album, Když nemáš čas,
// Zpátky ke hrám a nakonec Teď zahřej vejce (poslední je to, co má hráč udělat). Po vylíhnutí druhá část: Jak roste, Mazlení a Co dnes
// potřebuje. Kdo začne rovnou s tvorem, má obojí najednou. Je tu i okno s prvním vejcem na Dnes (offerSoon). Vzhled jako tutoriál aplikace (tutorial.js): zbytek
// obrazovky ztlumený, cíl ve zlatém rámečku, bublina s Mudrlantem, Krok N z M, Přeskočit a Dál. Klepnutí mimo, Přeskočit
// i Escape průvodce ukončí natrvalo; klepnutí na zvýrazněný cíl je jako Dál, v posledním kroku věc rovnou použije. Že ho hráč viděl, se zapíše do stavu Hnízda hned
// při ukázání (Nest.seeHint 'pruvodce' a 'pruvodceMlade', synchronizuje se přes účet), takže se neukáže znovu ani na druhém zařízení.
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
    // Druhá část po vylíhnutí a okno s nabídkou prvního vejce (nest-napovedy.js)
    const HINT_YOUNG = 'pruvodceMlade';
    const HINT_EGG = 'prvniVejce';
    // Kdy se okno s prvním vejcem na Dnes otevře: chvíli po vykreslení, a když zrovna něco běží, zkouší se dál
    const EGG_DELAY = 1200;
    const EGG_RETRY = 1500;
    const EGG_TRIES = 120;
    // Prodleva po příchodu do Hnízda: nejdřív se ukážou okna událostí (showEvents) a scéna se usadí
    const DELAY = 1300;
    const TRZNICE = '[data-action="nest-market"][aria-label="Tržnice"]';
    const BURZA = '[data-nest-burza-chip]';
    const VIC = '[data-action="nest-menu"]';
    const DNES = '[data-nav="dnes"]';
    const TITLE = '[data-nest-title]';
    const PIRKA = '[data-nest-feathers]';
    const STAVBA = '[data-action="nest-build"]';
    const LES = '[data-action="nest-forest"]';
    const HLIDANI = '[data-action="nest-tab"][data-tab="hlidani"]';
    const PECE = '[data-nest-inv]';
    // Vrstvy, které mají přednost (stejné jako u nabídky upozornění v app.js)
    const BLOCKERS = ['dialog-overlay', 'settings-overlay', 'play-chooser', 'photo-zoom', 'photo-source', 'place-info', 'fact-overlay', 'celebration', 'tutorial', 'account-welcome', 'nest-pruvodce'];

    // Kroky podle toho, co je na místě: guide = Nest.guideFor (egg = vejce, young = druhá část po vylíhnutí pro toho, kdo první viděl
    // u vejce), trade = zapnuté výměny (Burza v záhlaví). targets = skupiny cílů (každá skupina jeden rámeček), main = skupina, ke
    // které se bublina přiloží. Poslední krok je to, co má hráč udělat: klepnutí na věc v rámečku ji rovnou použije (pass)
    const stepsFor = (guide, trade) => {
        if (!guide) return [];
        const nest = [
            {
                id: 'trznice', targets: [[PIRKA, TRZNICE, ...(trade ? [BURZA] : [])]], title: trade ? 'Tržnice a Burza' : 'Tržnice',
                text: `V Tržnici kupuješ věci za peříčka, která dostáváš za hraní.${trade ? ' Na Burze obchoduješ s ostatními hráči.' : ''}`
            },
            { id: 'stavba', targets: [[STAVBA]], title: 'Stavba dalšího hnízda', text: 'Z větviček, mechu a vlny postavíš hnízdo pro dalšího tvora. Dostáváš je za hraní a péči.' },
            { id: 'les', targets: [[LES]], title: 'Soví les', text: 'Sem můžeš poslat dospělé tvory. Budou ti odtud nosit dárky.' },
            { id: 'vic', targets: [[VIC]], title: 'Zásoba a album', text: 'Ve Víc najdeš svoje věci, sklad vajec a album svých tvorů a karet.' },
            { id: 'hlidani', targets: [[HLIDANI]], title: 'Když nemáš čas', text: 'Když pár dní nebudeš hrát, zapni hlídání. O hnízdo se postará babička sova.' },
            { id: 'zpet', targets: [[DNES]], title: 'Zpátky ke hrám', text: 'Ke hrám se vrátíš klepnutím dole na Dnes. Hnízdu stačí jedna krátká návštěva denně.' }
        ];
        if (guide.egg) {
            return [
                { id: 'lihnuti', targets: [[TITLE]], title: 'Kdy se vylíhne', text: 'Tady vidíš, za kolik dní se z vejce vylíhne tvor. Počítají se jen dny, kdy vejce zahřeješ.' },
                ...nest,
                { id: 'pece', pass: true, targets: [[PECE]], title: 'Teď zahřej vejce', text: 'Klepni na věc v rámečku, nebo ji přetáhni na vejce. Stačí jednou za den.' }
            ];
        }
        return [
            { id: 'rust', targets: [[TITLE]], title: 'Jak roste', text: 'Tvor povyroste každý den, kdy dostane všechno, co potřebuje. Klepnutím na jméno otevřeš jeho profil.' },
            { id: 'mazleni', targets: [['[data-nest-creature="owl"]']], title: 'Mazlení', text: 'Podrž na tvorovi prst a pohladíš ho. Když ho hladíš každý den, sílí vaše Pouto.' },
            ...(guide.young ? [] : nest),
            { id: 'pece', pass: true, targets: [[PECE]], title: 'Co dnes potřebuje', text: 'V každé horní záložce klepni na jednu věc, nebo ji přetáhni na tvora. Zelená fajfka znamená, že je na dnes hotovo.' }
        ];
    };
    // Proč průvodce teď ne ('' = může): stav Hnízda, vypnuté tipy, tutoriál, zkušební stav, jiné okno či vrstva
    const blocked = ({ guide, tipsOff, tutorial, trial, layer }) => (!guide ? 'stav' : tipsOff ? 'tipy' : tutorial ? 'tutorial' : trial ? 'zkouska' : layer ? 'okno' : '');

    const api = { HINT, HINT_YOUNG, HINT_EGG, DELAY, EGG_DELAY, EGG_RETRY, EGG_TRIES, BLOCKERS, stepsFor, blocked };
    const create = (ctx) => {
        const { calm, deps, here, isHome, load, Nest, openOffer, save, today } = ctx;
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
            // Spodní lišta (Dnes) je mimo obsah stránky
            const rects = group.map(sel => visible(sel === DNES ? doc.querySelector(sel) : wrap && wrap.querySelector(sel))).filter(Boolean);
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
            // Co na obrazovce není (stavba po dostavění, hlídání bez babičky), se vynechá a do počtu kroků nepočítá
            const steps = stepsFor(guide, Boolean(wrapEl() && wrapEl().querySelector(BURZA))).filter(step => step.targets.map(boxOf).some(Boolean));
            if (!steps.length) return;
            // Kdo péči o tvora viděl hned napoprvé, druhou část nedostane
            for (const id of guide.young ? [HINT_YOUNG] : guide.egg ? [HINT] : [HINT, HINT_YOUNG]) { const seen = Nest.seeHint(load(), id, today()); if (seen.ok) save(seen.state); }
            const el = build();
            run = { el, index: 0, steps, observer: new root.MutationObserver(() => root.requestAnimationFrame(layout)) };
            run.observer.observe(deps.appContent, { childList: true });
            root.addEventListener('resize', layout);
            doc.addEventListener('keydown', onKey, true);
            el.addEventListener('click', (event) => {
                // Dvojklepnutí (event.detail > 1) nepřeskočí celý další krok
                if (event.target.closest('[data-guide-next], [data-guide-ring]')) {
                    if (event.detail > 1) return;
                    const pass = event.target.closest('[data-guide-ring]') && run.steps[run.index].pass;
                    next();
                    // Klepnutí na věc v posledním kroku ji rovnou použije (rámeček ležel přes ni)
                    const under = pass && event.clientX + event.clientY > 0 && doc.elementFromPoint(event.clientX, event.clientY);
                    const button = under && under.closest('[data-nest-inv] button');
                    if (button) button.click();
                    return;
                }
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
            if (reason(name, false)) return [HINT, HINT_YOUNG].some(id => Nest.hintSeen(load(), id) === today());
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
        // Mudrlant s prvním vejcem: až má hráč něco odehráno (Nest.offerDue), okno s nabídkou se na Dnes jednou otevře samo. Zavřené
        // okno se samo už nevrátí, na Dnes zůstává řádek Mudrlant něco našel. Volá app.js po každém vykreslení Dnes
        let eggTimer = 0;
        const eggDue = () => { const state = load(); return !Nest.hintSeen(state, HINT_EGG) && !state.offer.n && !(deps.unsure && deps.unsure()) && Nest.offerDue(state, today(), deps.played && deps.played()); };
        const offerSoon = () => {
            if (eggTimer || !deps.popupCalm || !(deps.popupAllowed && deps.popupAllowed()) || trial() || !eggDue()) return;
            let tries = 0;
            const attempt = () => {
                eggTimer = 0;
                if (!doc.querySelector('[data-tab-root="dnes"]') || !eggDue()) return;
                if (!deps.popupCalm()) { tries += 1; if (tries < EGG_TRIES) eggTimer = root.setTimeout(attempt, EGG_RETRY); return; }
                save(Nest.seeHint(load(), HINT_EGG, today()).state);
                openOffer();
            };
            eggTimer = root.setTimeout(attempt, EGG_DELAY);
        };
        // pending: průvodce se chystá (běží prodleva) nebo právě běží; okno novinky (nest-ohlaseni-ui.js) pak počká
        return { maybeStart, offerSoon, finish, active: () => Boolean(run), pending: () => Boolean(timer || run) };
    };
    api.create = create;
    return api;
});
