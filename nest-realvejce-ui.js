// Hnízdo: realistická vejce, část ovladače nest-ui.js (docs/sovicka/82-realisticka-vejce.md). Logika je v nest-realvejce.js (Nest.*).
// Okno převzetí: nové vejce (Tržnice, odměna, truhla, balíček, vejce od páru) se ukáže velké jako skutečné vejce a hráč ho nechá
// přírodní, nebo vybere jeden ze 3 nátěrů (zdarma). Ukáže se hned po koupi v Tržnici a jinak při příchodu do Hnízda, jednou: že ho hráč
// viděl, se zapíše hned při ukázání (Nest.realSeen), takže zavřené okno = přírodní vejce. Víc vajec jde po jednom.
// Okno přemalování (z profilu vejce, Další › Přemalovat vejce): barva za peříčka, vzor ze sbírky hráče a umytí zpět na přírodní zdarma.
// Další vzory otevřou sbírku (nest-vzory-ui.js) s tímhle vejcem.
// Atlas vajec má vlastní modul nest-atlas-ui.js (docs/sovicka/94-atlas-vajec.md).
// Druh se před vylíhnutím nikde nenapíše (ani v aria-label); je jen v cestě obrázku přírodního vejce. Žádné inline styly (CSP):
// barvy přes data-fx-color a tint() z nest-ui.js. Okna se vejdou bez posouvání na 360 × 640 a 390 × 780.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestRealVejceUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Prodleva po příchodu do Hnízda: po průvodci (1,3 s) a novince Burzy (1,6 s), ať mají přednost
    const DELAY = 1900;
    // Vejce, které právě přibylo do hnízda na obrazovce: jen chvilka, ať je vidět, jak dopadne do mechu
    const DELAY_PLACED = 900;
    // Vrstvy, které mají přednost (jako u průvodce Hnízdem a novinky)
    const BLOCKERS = ['dialog-overlay', 'settings-overlay', 'play-chooser', 'photo-zoom', 'photo-source', 'place-info', 'fact-overlay', 'celebration', 'tutorial', 'account-welcome', 'nest-pruvodce'];
    // Proč okno převzetí teď ne ('' = může): žádné vejce nečeká, průvodce, tutoriál, zkušební stav, jiné okno
    const blocked = ({ pending, guide, tutorial, layer }) => (!pending ? 'stav' : guide ? 'pruvodce' : tutorial ? 'tutorial' : layer ? 'okno' : '');
    const TILE_NAMES = ['Přírodní', 'Nátěr 1', 'Nátěr 2', 'Nátěr 3'];

    const api = { DELAY, DELAY_PLACED, BLOCKERS, blocked, TILE_NAMES };
    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, dialog, eggImg, esc, feather, here, img, isHome, load, Nest, plural, prepareSound, pruvodce, save, sound, step, tint, today } = ctx;
        const doc = root.document;
        let timer = 0;
        const wrapEl = () => deps.appContent && deps.appContent.firstElementChild;
        const tutorialOn = () => Boolean(root.MudrlantTutorial && root.MudrlantTutorial.isBusy && root.MudrlantTutorial.isBusy());
        const layer = () => BLOCKERS.some(id => doc.getElementById(id)) || Boolean(doc.querySelector('body > [aria-modal="true"]'));
        const reason = (withLayer) => blocked({ pending: Nest.realPending(load()).length, guide: pruvodce.pending(), tutorial: tutorialOn(), layer: withLayer && layer() });
        const overlay = () => doc.getElementById('dialog-overlay');
        const refresh = (scope) => { tint(scope); deps.renderIcons(scope); };
        const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
        const featherPrice = (n) => `${feather('h-4 w-4 -my-0.5')}<b class="tabular-nums">${n}</b>`;

        // ----- Okno převzetí -----
        // look = vzhled pro eggImg: přírodní, nebo nátěr z návrhu na témže vejci (druh je jen v cestě obrázku)
        const plainLook = (c) => ({ s: c.eg.s, c: c.eg.c, r: c.re.s });
        const lookOf = (c, pick, offers) => (pick === -1 ? plainLook(c) : Nest.eggLook(c, offers[pick]));
        const sayOf = (c, pick) => (pick === -1 ? `${Nest.REAL_TEXTS.natural} ${Nest.realFact(c)}` : Nest.REAL_TEXTS.paint);
        const tileHtml = (c, offers, i, on) => {
            const pick = i - 1;
            const look = lookOf(c, pick, offers);
            const rare = pick >= 0 && offers[pick].rare;
            const label = pick === -1 ? 'Přírodní vzhled' : `${TILE_NAMES[i]}: ${Nest.EGG_COLORS[look.c]}${rare ? ', vzácnější' : ''}`;
            return `<button type="button" role="radio" aria-checked="${on}" aria-label="${esc(label)}" data-real-pick="${pick}" class="hn-re-tile relative flex min-h-[4.75rem] min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1 short:min-h-[4.25rem]">
                <span class="relative block h-11 w-11 short:h-10 short:w-10">${eggImg(look, 'absolute inset-0 h-full w-full')}</span>
                <span class="hn-ink block break-words text-[11px] font-black leading-tight">${esc(pick === -1 ? 'Přírodní' : Nest.EGG_COLORS[look.c])}</span>
                ${rare ? '<span class="hn-re-star absolute right-1 top-0.5" aria-hidden="true">✦</span>' : ''}
            </button>`;
        };
        const takeHtml = (state, id, pick, more) => {
            const c = state.c[id];
            const offers = Nest.realOffers(state, id);
            const tier = Nest.eggTier(c);
            return `<div data-real-take="${esc(id)}" data-real-on="${pick}" class="flex flex-col items-center gap-2 text-center">
                <div class="relative flex h-44 w-44 items-center justify-center short:h-32 short:w-32">
                    ${tier === 'vzacne' ? '<span class="hn-re-glow pointer-events-none absolute inset-0" aria-hidden="true"></span>' : ''}
                    <span data-real-big class="hn-re-grow relative block h-full w-full">${eggImg(lookOf(c, pick, offers), 'absolute inset-0 h-full w-full drop-shadow-lg')}</span>
                </div>
                <p class="hn-ink text-[13.5px] font-black leading-tight">${esc(`${Nest.EGG_TIERS[tier]}. Jak bude vypadat?`)}</p>
                <p data-real-say class="hn-ink-2 min-h-[3.2rem] text-[12px] font-semibold leading-snug short:min-h-[2.8rem]">${esc(sayOf(c, pick))}</p>
                <div role="radiogroup" aria-label="Vzhled vejce" class="grid w-full grid-cols-4 gap-1.5">${[0, 1, 2, 3].map(i => tileHtml(c, offers, i, i - 1 === pick)).join('')}</div>
                <button type="button" data-real-save class="${BTN} w-full"><i data-lucide="check" class="h-4 w-4"></i>Uložit</button>
                <p class="hn-ink-2 text-[11px] font-semibold leading-snug">První nátěr je zdarma. Najdeš ho i v profilu vejce.</p>
                ${Nest.homeWanted(state, c) ? `<button type="button" data-real-build class="hn-panel flex min-h-[2.75rem] w-full items-center gap-2 rounded-xl px-2 py-1 text-left">
                    ${img(Nest.itemArt('proutky'), 'h-8 w-8 shrink-0 object-contain')}
                    <span class="min-w-0 flex-1"><span class="hn-ink block text-[12.5px] font-black leading-tight">Patří ${esc(Nest.SITE_INFO[Nest.CROWN].to)}</span><span class="hn-ink-2 block text-[11.5px] font-semibold leading-tight">${esc(c.w === 'sklad' ? 'Zatím čeká ve skladu.' : `Zatím je mu dobře ${c.w === 'nest' ? 'v dubu' : Nest.whereOf(c.w)}.`)}</span></span>
                    <span class="hn-accent shrink-0 text-[12.5px] font-black">Postavit</span>
                </button>` : ''}
                ${more ? `<p data-real-more class="hn-ink-2 text-[11px] font-bold">Další nové vejce: ještě ${more}</p>` : ''}
            </div>`;
        };
        // Klepnutí na dlaždici: vejce a věta se prolnou na nový vzhled (bez nového okna)
        const choose = (box, state, id, pick) => {
            const c = state.c[id];
            const offers = Nest.realOffers(state, id);
            box.dataset.realOn = String(pick);
            box.querySelectorAll('[data-real-pick]').forEach(el => el.setAttribute('aria-checked', String(Number(el.dataset.realPick) === pick)));
            const big = box.querySelector('[data-real-big]');
            big.classList.remove('hn-re-grow', 'hn-re-swap');
            void big.offsetWidth;
            big.innerHTML = eggImg(lookOf(c, pick, offers), 'absolute inset-0 h-full w-full drop-shadow-lg');
            big.classList.add('hn-re-swap');
            box.querySelector('[data-real-say]').textContent = sayOf(c, pick);
            refresh(box);
        };
        // Zavřel hráč okno převzetí sám? Vejce se pak zapíše jako viděné (zůstane přírodní). Když okno zmizelo jinak (obnovení
        // aplikace, jiné okno přes něj), zůstane nevyřízené a nabídne se znovu.
        let watcher = null;
        const stopWatch = () => { if (watcher) watcher.disconnect(); watcher = null; };
        const markSeen = (id) => { const seen = Nest.realSeen(load(), id); if (seen.ok && !seen.same) save(seen.state); return seen.ok; };
        const watchClose = (id) => {
            stopWatch();
            if (!root.MutationObserver || !doc || !doc.body) { markSeen(id); return; }
            watcher = new root.MutationObserver(() => {
                const box = overlay();
                if (box && box.querySelector(`[data-real-take="${id}"]`)) return;
                stopWatch();
                if (box) return;
                markSeen(id);
                // Překreslení po zavření: ukáže se karta vejce, která na okno převzetí čekala (nest-sbirka-ui.js revealCards)
                root.setTimeout(() => { const wrap = wrapEl(); if (wrap && isHome(wrap.dataset.nestScreen || '') && !layer() && !(ctx.busy && ctx.busy()) && ctx.render) ctx.render(); }, 60);
            });
            watcher.observe(doc.body, { childList: true, subtree: true });
        };
        // Otevře okno převzetí pro vejce id: samo první čekající (nejdřív to v tomhle hnízdě), z profilu kterékoli, které ještě nemá
        // nátěr (první je zdarma, Nest.realFree). back = kam vede konec okna z profilu
        const openTake = (want = '', back = null) => {
            const state = load();
            const pending = Nest.realPending(state);
            const id = want && Nest.realFree(state.c[want]) ? want : pending.find(key => state.c[key].w === here()) || pending[0];
            if (!id) return false;
            const more = pending.filter(key => key !== id).length;
            prepareSound('vejce');
            const shown = dialog('Nové vejce', takeHtml(state, id, -1, back ? 0 : more), (event) => {
                const box = event.target.closest('[data-real-take]');
                if (!box) return;
                const tile = event.target.closest('[data-real-pick]');
                if (tile) { choose(box, load(), id, Number(tile.dataset.realPick)); return; }
                const build = event.target.closest('[data-real-build]');
                if (!build && !event.target.closest('[data-real-save]')) return;
                const pick = Number(box.dataset.realOn);
                const result = Nest.realPick(load(), id, pick);
                if (!result.ok) { deps.showToast(result.reason); return; }
                stopWatch();
                save(result.state);
                sound(pick === -1 ? 'vejce-tuk' : 'vejce-nater');
                // Stavba hnízda ve větvích: vybraný vzhled se uloží a otevře se okno stavby
                if (build) { deps.closeDialog(); if (ctx.render) ctx.render(); ctx.openHome(Nest.CROWN, id); return; }
                if (back) back(); else deps.closeDialog();
                if (ctx.render) ctx.render();
                if (!back && Nest.realPending(result.state).length) root.setTimeout(() => { if (!layer()) openTake(); }, 350);
            }, '', back ? [`natrit:${id}`, () => openTake(id, back)] : null);
            refresh(shown);
            watchClose(id);
            return true;
        };
        // Volá nest-ui.js paint při příchodu na obrazovku hnízda či krmítka (po průvodci a novince) a po překreslení téže obrazovky
        // (placed): to jen kvůli vejci, které v tomhle hnízdě právě přibylo
        const maybeStart = (name, placed = false) => {
            const wants = () => { const state = load(); return Nest.realPending(state).some(id => state.c[id].w === name); };
            if (placed && (timer || !wants())) return false;
            root.clearTimeout(timer);
            timer = 0;
            if (reason(false)) return false;
            timer = root.setTimeout(() => {
                timer = 0;
                const wrap = wrapEl();
                if (!wrap || !isHome(wrap.dataset.nestScreen || '') || wrap.dataset.nestScreen !== name || here() !== name || (ctx.busy && ctx.busy())) return;
                if (reason(true)) return;
                openTake();
            }, placed ? DELAY_PLACED : DELAY);
            return true;
        };
        const finish = () => { root.clearTimeout(timer); timer = 0; };

        // ----- Okno přemalování -----
        const swatch = (id, on, label) => `<button type="button" role="radio" aria-checked="${on}" aria-label="${esc(label)}" data-real-color="${esc(id)}" class="hn-re-chip relative flex h-9 w-full items-center justify-center rounded-full"${id ? ` data-fx-color="${esc(Nest.EGG_TINTS[id][0])}"` : ''}>${id ? '' : '<i data-lucide="droplets" class="h-4 w-4"></i>'}</button>`;
        // Vzory jsou na tomhle vejci (jeho obrys) ve vybrané barvě: tvar se nátěrem nemění
        const shapeBtn = (look, on) => `<button type="button" role="radio" aria-checked="${on}" aria-label="${esc(cap(Nest.eggPatternName(look.s)))}" data-real-shape="${esc(look.s)}" class="hn-re-shape relative flex h-16 min-w-0 items-center justify-center rounded-xl short:h-[3.2rem]"><span class="relative block h-14 w-14 short:h-12 short:w-12">${eggImg(look, 'absolute inset-0 h-full w-full origin-[50%_72%] scale-[1.35]')}</span></button>`;
        const repaintHtml = (state, id, pick, hasBack = false) => {
            const c = state.c[id];
            const t = Nest.eggTier(c);
            const wash = pick.n === 0;
            const look = wash ? plainLook(c) : Nest.eggLook(c, pick);
            const cost = Nest.repaintPrice(c, wash ? { n: 0 } : look);
            const have = Nest.balance(state).feathers;
            const can = !cost.same && have >= cost.price;
            const label = cost.same ? 'Vejce už tak vypadá' : wash ? 'Umýt zdarma' : 'Přemalovat';
            return `<div data-real-repaint="${esc(id)}" data-real-n="${wash ? 0 : 1}" data-real-s="${esc(look.s)}" data-real-c="${esc(look.c)}" class="flex flex-col gap-2">
                <div class="flex items-center gap-3">
                    <span data-real-big class="relative block h-24 w-24 shrink-0 short:h-20 short:w-20">${eggImg(look, 'absolute inset-0 h-full w-full drop-shadow-lg')}</span>
                    <div class="min-w-0 flex-1 text-left">
                        <p class="hn-ink text-[13px] font-black leading-snug">Nová barva stojí ${Nest.REPAINT_PRICE[t]} peříček. Vzor ze své sbírky a umytí máš zdarma.</p>
                        <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Nový nátěr ovlivní barvu tvora jen napůl, pokud jeho druh barvy má.</p>
                    </div>
                </div>
                <p class="hn-ink-2 text-[11.5px] font-bold">Barva</p>
                <div role="radiogroup" aria-label="Barva vejce" class="grid grid-cols-9 gap-1">${swatch('', wash, 'Přírodní, umýt')}${Object.keys(Nest.EGG_COLORS).map(col => swatch(col, !wash && look.c === col, Nest.EGG_COLORS[col])).join('')}</div>
                <p class="hn-ink-2 text-[11.5px] font-bold">Vzor${wash ? ' (po výběru barvy)' : ''}</p>
                <div role="radiogroup" aria-label="Vzor vejce" class="hn-list grid h-[8.9rem] grid-cols-5 content-start gap-1 short:h-[7.2rem]">${Nest.repaintShapes().filter(s => Nest.patternFree(state, c, s)).map(s => shapeBtn(Nest.eggLook(c, { s, c: look.c }), !wash && Nest.Nater.samePattern(look.s, s))).join('')}<button type="button" data-real-more-patterns class="hn-re-shape col-span-2 flex h-16 min-w-0 items-center justify-center gap-1 rounded-xl px-1 text-[12px] font-black leading-tight hn-ink short:h-[3.2rem]"><i data-lucide="plus" class="h-4 w-4"></i>Další vzory</button></div>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" ${hasBack ? 'data-real-back' : 'data-close'} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
                    <button type="button" data-real-do ${can ? '' : 'aria-disabled="true"'} class="${BTN}${can ? '' : ' opacity-50'}">${esc(label)}${cost.price ? ` ${featherPrice(cost.price)}` : ''}</button>
                </div>
                ${!cost.same && have < cost.price ? `<p class="hn-ink-2 text-center text-[11.5px] font-bold">Máš ${esc(plural(have, 'peříčko', 'peříčka', 'peříček'))}.</p>` : ''}
            </div>`;
        };
        // start = výchozí výběr (návrat ze sbírky vzorů)
        const openRepaint = (id, back = null, start = null) => {
            const state = load();
            const c = state.c[id];
            if (!c || !c.re || c.hatched) return;
            let pick = start || (c.re.n ? { s: c.eg.s, c: c.eg.c } : { n: 0 });
            // Přírodní vejce začíná hladké, když vzor svého původního nátěru hráč nemá
            const firstShape = (egg) => (Nest.patternFree(load(), egg, egg.eg.s) ? egg.eg.s : 'ovalne-hladke');
            const draw = (box) => {
                const holder = doc.createElement('div');
                holder.innerHTML = repaintHtml(load(), id, pick, Boolean(back));
                const list = box.querySelector('.hn-list');
                const top = list ? list.scrollTop : 0;
                box.replaceWith(holder.firstElementChild);
                const fresh = overlay().querySelector('[data-real-repaint]');
                fresh.querySelector('.hn-list').scrollTop = top;
                refresh(fresh);
            };
            prepareSound('vejce');
            const shown = dialog('Přemalovat vejce', repaintHtml(state, id, pick, Boolean(back)), (event) => {
                const box = event.target.closest('[data-real-repaint]');
                if (!box) return;
                if (event.target.closest('[data-real-back]')) { back(); return; }
                const now = load().c[id];
                const col = event.target.closest('[data-real-color]');
                if (col) { pick = col.dataset.realColor ? { s: pick.n === 0 ? firstShape(now) : pick.s, c: col.dataset.realColor } : { n: 0 }; draw(box); return; }
                const shape = event.target.closest('[data-real-shape]');
                if (shape) { pick = { s: shape.dataset.realShape, c: pick.n === 0 ? now.eg.c : pick.c }; draw(box); return; }
                if (event.target.closest('[data-real-more-patterns]')) {
                    const color = pick.n === 0 ? now.eg.c : pick.c;
                    const again = pick;
                    ctx.openPatterns({ tab: 'koupit', egg: now, color, pick: (s, col = color) => openRepaint(id, back, { s, c: col }), back: () => openRepaint(id, back, again) });
                    return;
                }
                const go = event.target.closest('[data-real-do]');
                if (!go || go.getAttribute('aria-disabled') === 'true') return;
                const result = Nest.realRepaint(load(), id, pick);
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound(pick.n === 0 ? 'hnizdo-koupel' : 'vejce-nater');
                deps.showToast(pick.n === 0 ? 'Vejce je zase přírodní.' : `Vejce je přemalované. −${plural(result.price, 'peříčko', 'peříčka', 'peříček')}`);
                if (back) back(); else deps.closeDialog();
                if (ctx.render) ctx.render();
            }, '', [`prebarvit:${id}`, () => openRepaint(id, back)]);
            refresh(shown);
            const on = shown && shown.querySelector('.hn-re-shape[aria-checked="true"]');
            if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
        };

        return { maybeStart, finish, openTake, openRepaint, pending: () => Boolean(timer) };
    };
    api.create = create;
    return api;
});
