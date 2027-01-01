// Hnízdo: jednorázová okna s novinkou (ohlášení), část ovladače nest-ui.js (docs/sovicka/42-tipy-hnizdo.md, Burza oddíl 34).
// Novinka: Burza (přání správce 11. 12. 2026): okno se samo ukáže jednou každému hráči, kterému se v Hnízdě ukazuje tlačítko Burzy
// (košík s cenovkou v záhlaví, jen se zapnutými výměnami), i tomu, kdo Burzu už otevřel. Že ho hráč viděl, se zapíše hned při ukázání
// do stavu Hnízda (Nest.seeHint 'novinkaBurza', synchronizuje se přes účet, dřívější den vyhrává), takže se neukáže znovu ani na druhém
// zařízení; tip Burza v žárovce se zároveň zapíše jako viděný (deps.tipSeen), ať se neopakuje.
// Novinka: Sklad vajec (přání správce 31. 12. 2026, oddíl 209): stejné okno, jednou každému hráči ve chvíli, kdy v Hnízdě poprvé vidí
// přepravku se skladem vlevo dole (nest-sklad-ui.js). Má přednost před Burzou, v jedné návštěvě se ukáže nejvýš jedna novinka.
// Automatické testy (navigator.webdriver) ho vidí jen s mudrlant.newsTest, ať nepřekáží v ostatních scénářích.
// Kdy ne: průvodce Hnízdem (nest-pruvodce-ui.js) se chystá nebo běží v téže návštěvě (novinka počká na další příchod do Hnízda),
// běží tutoriál aplikace, zkušební (vývojářský) stav Hnízda, otevřené okno či jiná vrstva, proměna tvora.
// Čistá část (blocked, LINES) se testuje v Node (tests/nest-ohlaseni.test.js). Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestOhlaseniUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const HINT = 'novinkaBurza';
    // Prodleva po příchodu do Hnízda: delší než u průvodce (1,3 s), ať okna událostí i průvodce mají přednost
    const DELAY = 1600;
    const TITLE = 'Novinka: Burza';
    const LINES = [
        'Vystavíš vejce, tvora nebo kartu za peříčka, s pevnou cenou nebo v dražbě.',
        'Koupíš, co nabízejí ostatní hráči i Mudrlant.',
        'Burzu otevřeš tlačítkem s košíkem nahoře v Hnízdě i v Tržnici.'
    ];
    const SKLAD = {
        HINT: 'novinkaSklad',
        TITLE: 'Novinka: Sklad vajec',
        LINES: [
            'Vejce, která čekají na volné hnízdo, najdeš v přepravce vlevo dole.',
            'Číslo říká, kolik jich tam je. Zlatá kulička znamená nové vejce.',
            'Klepnutím na přepravku sklad otevřeš.'
        ]
    };
    const BURZA = '[data-nest-burza-chip]';
    const CRATE = '[data-nest-stage] [data-action="nest-sklad"]';
    // Vrstvy, které mají přednost (jako u průvodce Hnízdem)
    const BLOCKERS = ['dialog-overlay', 'settings-overlay', 'play-chooser', 'photo-zoom', 'photo-source', 'place-info', 'fact-overlay', 'celebration', 'tutorial', 'account-welcome', 'nest-pruvodce'];

    // Proč okno teď ne ('' = může): stav (už viděl), Burza není vidět, průvodce v této návštěvě, tutoriál, zkušební stav, jiné okno
    const blocked = ({ news, chip, guide, tutorial, trial, layer }) => (!news ? 'stav' : !chip ? 'burza' : guide ? 'pruvodce' : tutorial ? 'tutorial' : trial ? 'zkouska' : layer ? 'okno' : '');

    const api = { HINT, DELAY, TITLE, LINES, SKLAD, BLOCKERS, blocked };
    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, dialog, here, img, isHome, load, Nest, openBurza, openSklad, pruvodce, save, today } = ctx;
        const doc = root.document;
        let timer = 0;
        // Průvodce běžel (nebo se chystal) v této návštěvě Hnízda: novinka počká na další příchod
        let guideVisit = false;

        const wrapEl = () => deps.appContent && deps.appContent.firstElementChild;
        const tutorialOn = () => Boolean(root.MudrlantTutorial && root.MudrlantTutorial.isBusy && root.MudrlantTutorial.isBusy());
        const layer = () => BLOCKERS.some(id => doc.getElementById(id)) || Boolean(doc.querySelector('body > [aria-modal="true"]'));
        const visible = (sel) => Boolean(wrapEl() && wrapEl().querySelector(sel));
        const quiet = () => { try { return Boolean(root.navigator.webdriver && !root.localStorage.getItem('mudrlant.newsTest')); } catch (error) { return true; } };
        // Která novinka je na řadě: nejdřív sklad (když je vidět přepravka), pak Burza
        const skladTurn = () => !quiet() && !Nest.hintSeen(load(), SKLAD.HINT) && visible(CRATE);
        const reason = (withLayer) => blocked({
            news: skladTurn() || Nest.burzaNewsFor(load()), chip: skladTurn() || visible(BURZA), guide: guideVisit || pruvodce.pending(),
            tutorial: tutorialOn(), trial: Boolean(deps.devTrial && deps.devTrial()), layer: withLayer && layer()
        });

        const html = ({ id, art, lines, go }) => `<div data-nest-novinka="${id}" class="flex flex-col items-center gap-2.5 text-center">
                ${art}
                <ul class="flex w-full flex-col gap-1.5 text-left">
                    ${lines.map(line => `<li class="hn-ink flex items-start gap-2 text-[13.5px] font-semibold leading-snug"><i data-lucide="check" class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"></i><span class="min-w-0 flex-1">${line}</span></li>`).join('')}
                </ul>
                <div class="grid w-full grid-cols-2 gap-2">
                    <button type="button" data-close class="${BTN_SOFT}">Rozumím</button>
                    <button type="button" data-novinka-${id} class="${BTN}">${go}</button>
                </div>
            </div>`;

        const show = () => {
            const sklad = skladTurn();
            const seen = Nest.seeHint(load(), sklad ? SKLAD.HINT : HINT, today());
            if (!seen.ok) return;
            save(seen.state);
            if (!sklad && deps.tipSeen) deps.tipSeen('burza');
            // Obrázek skladu vypadá přesně jako tlačítko ve scéně, jen větší
            const body = sklad ? html({
                id: 'sklad', lines: SKLAD.LINES, go: 'Otevřít sklad',
                art: `<span aria-hidden="true" class="hn-plaque relative flex h-20 w-20 items-center justify-center rounded-2xl p-1.5 short:h-16 short:w-16">${img('icons/hnizdo/ikona-sklad.webp', 'h-full w-full object-contain')}<span class="hn-due hn-sklad-new absolute -right-1 -top-1 h-5 w-5 rounded-full"></span></span>`
            }) : html({
                id: 'burza', lines: LINES, go: `${img('icons/hnizdo/burza-nabidky.webp', 'h-6 w-6 -my-1 object-contain')}Na Burzu`,
                art: img('icons/hnizdo/burza-nabidky.webp', 'h-20 w-20 object-contain drop-shadow-md short:h-16 short:w-16')
            });
            dialog(sklad ? SKLAD.TITLE : TITLE, body, (event) => {
                if (!event.target.closest('[data-novinka-burza], [data-novinka-sklad]')) return;
                deps.closeDialog();
                if (sklad) openSklad(); else openBurza('buy');
            });
            deps.renderIcons(doc.getElementById('dialog-overlay'));
        };

        // Volá nest-ui.js paint při příchodu na obrazovku hnízda či krmítka (po průvodci, ten se rozhoduje první)
        const maybeStart = (name) => {
            root.clearTimeout(timer);
            timer = 0;
            guideVisit = pruvodce.pending();
            if (reason(false)) return false;
            timer = root.setTimeout(() => {
                timer = 0;
                const wrap = wrapEl();
                if (!wrap || !isHome(wrap.dataset.nestScreen || '') || wrap.dataset.nestScreen !== name || here() !== name || (ctx.busy && ctx.busy())) return;
                if (pruvodce.pending()) guideVisit = true;
                if (reason(true)) return;
                show();
            }, DELAY);
            return true;
        };
        const finish = () => { root.clearTimeout(timer); timer = 0; };
        return { maybeStart, finish, pending: () => Boolean(timer) };
    };
    api.create = create;
    return api;
});
