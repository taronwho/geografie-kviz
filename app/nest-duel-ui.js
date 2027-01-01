// Hnízdo: Karetní duel (docs/sovicka/85-karetni-duel.md, oddíl 85.33), část ovladače nest-ui.js. Kde se v Hnízdě ukáže, jak je tvor
// silný v duelu: záložka Duel v profilu tvora (i s výchovou, oddíl 135), tlačítko Karta v duelu u zvětšené karty v albu, řádek síly u karty
// na Burze, řádek V duelu v okně Moudrost a tlačítko Karetní duel v okně Víc. Obsah skládá duel-profil-ui.js.
// Od 23. 12. 2026 pro všechny. Dokud se karty nenačtou (deps.duel.lib() vrací null, třeba bez sítě), nebo kdyby se vypínač OPEN
// v duel-nacteni.js vrátil, vrátí odsud všechno prázdno a Hnízdo vypadá jako bez duelu.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDuelUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const node = typeof module === 'object' && module.exports;
    const Nest = node ? require('./nest.js') : root.MudrlantNest;
    const VychovaUi = node ? require('./nest-vychova-ui.js') : root.MudrlantNestVychovaUi;
    // ctl: { deps, calm, BTN_SOFT, ROW }; deps.duel: { start() → Promise (zjistí, jestli duel smí být, a načte karty, true = právě načteno),
    //   lib() → duel-profil-ui.js, nebo null (duel není nebo se ještě nenačetl), play() = otevře duel v záložce Soupeři,
    //   rewards() = dohraný duel dává odměny (85.35), hero() a setHero(id) = hrdina zvolený jen pro duel v uložení duelu (85.38) }
    const create = (ctl) => {
        const { deps, calm, BTN_SOFT, ROW } = ctl;
        const api = deps.duel || null;
        const lib = () => (api ? api.lib() : null);
        // Při příchodu do Hnízda, ať je záložka v profilu hned. ready() = karty se právě načetly (otevřený profil si záložku doplní)
        const start = (ready) => { if (api) Promise.resolve(api.start()).then(fresh => { if (fresh === true && ready) ready(); }); };
        const play = () => { if (api) api.play(); };

        // --- Profil tvora ---
        // HTML záložky Duel, nebo null (duel není, vejce). ro = profil jen pro čtení (Burza): výchova bez volby
        const tab = (state, id, today, ro = false) => {
            const L = lib();
            const card = L ? L.ofCreature(state, id, today) : null;
            // Bylinka zapomnění (oddíl 138): tlačítko u hotové výchovy, jen když ji hráč má
            const herb = ro ? null : Nest.forgetInfo(state, id);
            return card ? L.tabHtml(card, Nest.vychovaOf(state.c[id], id), { ro, forget: Boolean(herb && herb.have), masc: Nest.isMasc(state.c[id], state, id) }) : null;
        };
        // Věty o výchově pro druh (co tělo a schopnost dělají, které tělo se hodí), null = karty duelu se ještě nenačetly
        const vychovaTexts = (sp, masc = null) => { const L = lib(); return L ? L.vychovaTexts(sp, masc) : null; };
        // Karta na záložce se dokreslí (stejná jako v duelu)
        const paintTab = (state, id, today) => { const L = lib(); const card = L ? L.ofCreature(state, id, today) : null; if (card) L.prepare([card], { first: true }); };
        // Klepnutí v profilu: true = patřilo duelu. show(prvek) = položit vrstvu přes okno profilu (celé vysvětlení karty jako ve hře)
        const onTab = (event, state, id, today, show) => {
            if (event.target.closest('[data-duel-play]')) { play(); return true; }
            const skill = event.target.closest('[data-vychova-skill]');
            if (skill) { VychovaUi.tapSkill(skill, Nest.vychovaOf(state.c[id], id), vychovaTexts(state.c[id].sp, Nest.isMasc(state.c[id], state, id)) || VychovaUi.PLAIN); return true; }
            if (!event.target.closest('[data-duel-detail-open]')) return false;
            const L = lib();
            const card = L ? L.ofCreature(state, id, today) : null;
            const holder = document.createElement('div');
            holder.innerHTML = card ? L.detailHtml(card) : '';
            const el = holder.firstElementChild;
            if (el && show(el)) L.mountDetail(el, card, { calm: calm() });
            return true;
        };
        // Tlačítko Za hrdinu na záložce Duel: je tenhle tvor hrdina? Klepnutí volbu uloží a vrátí větu pro hráče ('' = duel není)
        const isHero = (state, id) => { const L = lib(); return Boolean(L) && L.heroOn(state, id, api.hero()); };
        const tapHero = (state, id) => { const L = lib(); if (!L) return ''; const { pick, text } = L.heroTap(state, id, api.hero()); api.setHero(pick); return text; };
        // Řádky do okna schopnosti (nest-schopnost-ui.js): Moudrost a Odvaha
        const skillRows = (state, id, today, what) => {
            const L = lib();
            const text = !L ? '' : what === 'm' ? L.adviceRow(state, id, today)
                : what === 'o' && api.rewards && api.rewards() ? L.courageRow(state, id, today) : '';
            return text ? [{ k: 'duel', icon: 'swords', label: 'V duelu', text }] : [];
        };

        // --- Album: zvětšená karta se tlačítkem otočí na duelovou stranu ---
        const cardOf = (item, state, today) => { const L = lib(); return !L || item.ck ? null : item.sb ? L.ofCollection(state, item.sb, today) : L.ofCreature(state, item.id, today); };
        const zoomHtml = (item, state, today) => (cardOf(item, state, today)
            ? `<button type="button" data-zoom-act="duel" aria-pressed="false" class="${BTN_SOFT} w-full"><span data-duel-ico="front"><i data-lucide="swords" class="h-4 w-4"></i></span><span data-duel-ico="back" class="hidden"><i data-lucide="undo-2" class="h-4 w-4"></i></span><span data-duel-turn>Karta v duelu</span></button>` : '');
        const onZoom = (item, state, today, zoomEl, tilt) => {
            const card = cardOf(item, state, today);
            const back = zoomEl.querySelector('.hn-spin-back');
            if (!card || !tilt || !back) return;
            const button = zoomEl.querySelector('[data-zoom-act="duel"]');
            if (!back.querySelector('[data-duel-back]')) {
                back.innerHTML = lib().backHtml(card, item.sb ? null : lib().raisedOf(state, item.id));
                lib().prepare([card], { first: true });
                tilt.onSide(side => {
                    const duel = side === 'back';
                    button.setAttribute('aria-pressed', String(duel));
                    button.querySelector('[data-duel-turn]').textContent = duel ? 'Otočit zpět' : 'Karta v duelu';
                    button.querySelectorAll('[data-duel-ico]').forEach(ico => ico.classList.toggle('hidden', ico.dataset.duelIco !== side));
                    if (duel) back.removeAttribute('aria-hidden'); else back.setAttribute('aria-hidden', 'true');
                });
            }
            tilt.flip();
        };

        // --- Burza a okno Víc ---
        const cardLine = (sp) => { const L = lib(); return L ? L.lineHtml(sp) : ''; };
        const menuHtml = () => (lib() ? `<button type="button" data-menu="duel" class="${ROW} !min-h-[2.75rem] !gap-2.5 !py-1 !pl-2"><img src="icons/duel/dlazdice.webp" alt="" class="h-9 w-9 shrink-0 object-contain" draggable="false"><span class="min-w-0 flex-1"><span class="hn-ink block text-[14px] font-black leading-tight">Karetní duel</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">Karetní hra s tvory v záložce Soupeři</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>` : '');

        return { start, play, tab, paintTab, onTab, isHero, tapHero, skillRows, vychovaTexts, zoomHtml, onZoom, cardLine, menuHtml };
    };
    return { create };
});
