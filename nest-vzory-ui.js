// Hnízdo: okno Vzory na vejce, část ovladače nest-ui.js (docs/sovicka/195-vzory-na-vejce.md). Sbírka vzorů: Moje, Koupit a Odměny (vzory
// témat za 4. hvězdičku Mistrovství a vzory z truhel). Otevírá se z Tržnice (záložka Vejce) a z okna Přemalovat vejce: odtud se vzory
// ukazují přímo na tom vejci a vybraný vzor se vrátí do přemalování. Logika je v nest-vzory.js (Nest.*). Všechny záložky jsou stejně
// vysoké a mřížka se posouvá. Žádné inline styly (CSP), okno se vejde na 360 × 640 i 390 × 780.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestVzoryUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const TABS = [['moje', 'Moje'], ['koupit', 'Koupit'], ['odmeny', 'Odměny']];
    const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, dialog, eggImg, esc, feather, load, Nest, plural, save, sound, tint, today } = ctx;
        const { PATTERNS, PATTERN_IDS, TOPIC_KNOWN } = Nest.Vzory;
        const shapes = Nest.repaintShapes();
        const shapeOf = (id) => shapes[PATTERN_IDS.indexOf(id)];
        const nameOf = (id) => cap(Nest.eggPatternName(shapeOf(id)));
        const feathersText = (n) => plural(n, 'peříčko', 'peříčka', 'peříček');
        const price = (n) => `${feather('h-3.5 w-3.5 -my-0.5')}<span class="tabular-nums">${n}</span>`;
        const knownIn = (topic) => Math.min(TOPIC_KNOWN, (deps.topicKnown && deps.topicKnown(topic)) || 0);
        const topicTitle = (topic) => (deps.topicName && deps.topicName(topic)) || topic;
        const inTab = (state, tab) => PATTERN_IDS.filter(id => (tab === 'moje' ? Nest.ownsPattern(state, id) : tab === 'koupit' ? PATTERNS[id].price : ['tema', 'truhla'].includes(PATTERNS[id].from)));
        // Vejce, na kterém se vzory ukazují: z přemalování to vejce (egg) a jeho vybraná barva, z Tržnice obecné vejce
        const lookOf = (view, id) => (view.egg ? Nest.eggLook(view.egg, { s: shapeOf(id), c: view.color }) : { s: shapeOf(id), c: view.color, n: 1 });
        const note = (state, id) => {
            const p = PATTERNS[id];
            if (Nest.ownsPattern(state, id)) return '<span class="hn-moss-text">Máš</span>';
            if (p.price) return `<span class="flex items-center justify-center gap-0.5 text-gold-700 dark:text-gold-300">${price(p.price)}</span>`;
            return `<span class="hn-ink-2 tabular-nums">${p.from === 'truhla' ? 'Z truhly' : `${knownIn(p.topic)} z ${TOPIC_KNOWN}`}</span>`;
        };
        const tile = (state, view, id) => {
            const p = PATTERNS[id];
            const owned = Nest.ownsPattern(state, id);
            const how = owned ? 'máš ho' : p.price ? `za ${feathersText(p.price)}` : p.from === 'truhla' ? 'padá z truhel' : `téma ${topicTitle(p.topic)}, poznáno ${knownIn(p.topic)} z ${TOPIC_KNOWN} položek`;
            return `<button type="button" data-vzor="${id}" aria-label="${esc(`${nameOf(id)}: ${how}`)}" class="hn-re-tile flex min-w-0 flex-col items-center gap-0.5 rounded-2xl px-0.5 pb-1 pt-0.5${p.lux ? ' hn-vzor-lux' : ''}">
                <span class="relative block h-14 w-14 short:h-12 short:w-12">${eggImg(lookOf(view, id), 'absolute inset-0 h-full w-full origin-[50%_78%] scale-[1.4]')}</span>
                <span class="hn-ink block w-full hyphens-auto wrap-anywhere text-center text-[10px] font-black leading-[1.1]" lang="cs">${esc(p.topic && view.tab === 'odmeny' ? topicTitle(p.topic) : nameOf(id))}</span>
                <span class="block text-[10.5px] font-black leading-tight">${note(state, id)}</span></button>`;
        };
        const HINTS = {
            moje: (view) => (view.pick ? 'Klepni na vzor, kterým chceš vejce přemalovat.' : 'Vzor použiješ v profilu vejce: Další, pak Přemalovat vejce.'),
            koupit: () => 'Vzor koupíš jednou a zůstane ti napořád pro všechna vejce.',
            odmeny: () => `Vzor tématu dostaneš za ${TOPIC_KNOWN} poznaných položek. Čtyři vzory padají z truhel.`
        };
        const listHtml = (state, view) => `<div data-vzory="${view.tab}" class="flex flex-col gap-2">
                <div class="flex items-center gap-2"><div role="tablist" class="hn-tabs grid min-w-0 flex-1 grid-cols-3 gap-1 rounded-2xl p-1">${TABS.map(([id, label]) => `<button type="button" role="tab" data-vzory-tab="${id}" aria-selected="${view.tab === id}" class="${view.tab === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.4rem] min-w-0 rounded-xl px-0.5 text-[12px] font-black leading-tight">${label}</button>`).join('')}</div>
                <span class="hn-chip flex shrink-0 items-center gap-0.5 rounded-full px-2 py-1 text-[12.5px] font-black">${feather('h-5 w-5 -my-1')}<span data-vzory-feathers class="tabular-nums">${Nest.balance(state).feathers}</span></span></div>
                <div data-vzory-list class="hn-list grid h-[22rem] grid-cols-4 content-start gap-1.5 short:h-[17.5rem] short:gap-1">${inTab(state, view.tab).map(id => tile(state, view, id)).join('')}</div>
                <p class="hn-ink-2 min-h-[2.1rem] text-center text-[11.5px] font-semibold leading-snug">${esc(HINTS[view.tab](view))}</p>
                <button type="button" ${view.back ? 'data-vzory-back' : 'data-close'} class="${BTN_SOFT} w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
            </div>`;
        const howText = (state, id) => {
            const p = PATTERNS[id];
            if (Nest.ownsPattern(state, id)) return 'Vzor je tvůj napořád a jde použít na všechna tvoje vejce.';
            if (p.price) return 'Koupíš ho jednou. Zůstane ti napořád a použiješ ho na všechna svá vejce.';
            if (p.from === 'truhla') return 'Koupit nejde. Občas se najde v Truhle Mudrlanta nebo ve Zlaté truhle.';
            return `Koupit nejde. Dostaneš ho za 4. hvězdičku Mistrovství tématu ${topicTitle(p.topic)}. Poznáno máš ${knownIn(p.topic)} z ${TOPIC_KNOWN} položek.`;
        };
        const swatch = (col, on) => `<button type="button" role="radio" aria-checked="${on}" aria-label="${esc(Nest.EGG_COLORS[col])}" data-vzor-color="${col}" class="hn-re-chip flex h-9 w-full items-center justify-center rounded-full" data-fx-color="${esc(Nest.EGG_TINTS[col][0])}"></button>`;
        const detailHtml = (state, view, id) => {
            const p = PATTERNS[id];
            const owned = Nest.ownsPattern(state, id);
            const have = Nest.balance(state).feathers;
            const can = have >= (p.price || 0);
            const main = owned ? (view.pick ? `<button type="button" data-vzor-use class="${BTN}">Vybrat</button>` : '')
                : p.price ? `<button type="button" data-vzor-buy ${can ? '' : 'aria-disabled="true"'} class="${BTN}${can ? '' : ' opacity-50'}">Koupit ${feather('h-4 w-4 -my-0.5')}<span class="tabular-nums">${p.price}</span></button>` : '';
            return `<div data-vzor-detail="${id}" class="flex flex-col items-center gap-2 text-center">
                <span class="relative block h-40 w-40 short:h-32 short:w-32">${eggImg(lookOf(view, id), 'absolute inset-0 h-full w-full origin-[50%_78%] scale-[1.4] drop-shadow-lg')}</span>
                <p class="hn-ink text-[13px] font-semibold leading-snug">${esc(howText(state, id))}</p>
                <div role="radiogroup" aria-label="Ukázat v barvě" class="grid w-full grid-cols-8 gap-1">${Object.keys(Nest.EGG_COLORS).map(col => swatch(col, col === view.color)).join('')}</div>
                <p class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Barvu vejce si vybereš při přemalování.${!owned && p.price ? ` Máš ${esc(feathersText(have))}.` : ''}</p>
                <div class="grid w-full ${main ? 'grid-cols-2' : 'grid-cols-1'} gap-2"><button type="button" data-vzor-list class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>${main}</div>
            </div>`;
        };
        const finish = (box) => { tint(box); deps.renderIcons(box); };
        // Otevře sbírku. from: { tab, egg, color, pick(tvar), back() }; pick a back jen z přemalování
        const open = (from = {}) => {
            const view = { tab: 'moje', color: 'kremova', egg: null, pick: null, back: null, top: {}, ...from };
            const list = () => {
                const shown = dialog('Vzory na vejce', listHtml(load(), view), (event) => {
                    const box = event.target.closest('[data-vzory]');
                    if (!box) return;
                    if (event.target.closest('[data-vzory-back]')) { view.back(); return; }
                    const scroller = box.querySelector('[data-vzory-list]');
                    view.top[view.tab] = scroller ? scroller.scrollTop : 0;
                    const tab = event.target.closest('[data-vzory-tab]');
                    if (tab) { view.tab = tab.dataset.vzoryTab; list(); return; }
                    const one = event.target.closest('[data-vzor]');
                    if (!one) return;
                    const id = one.dataset.vzor;
                    if (view.pick && view.tab === 'moje') { view.pick(shapeOf(id)); return; }
                    detail(id);
                }, '', [`vzory:${view.tab}`, list]);
                finish(shown);
                const scroller = shown && shown.querySelector('[data-vzory-list]');
                if (scroller) scroller.scrollTop = view.top[view.tab] || 0;
            };
            const detail = (id) => {
                const shown = dialog(nameOf(id), detailHtml(load(), view, id), (event) => {
                    if (!event.target.closest('[data-vzor-detail]')) return;
                    if (event.target.closest('[data-vzor-list]')) { list(); return; }
                    const col = event.target.closest('[data-vzor-color]');
                    if (col) { view.color = col.dataset.vzorColor; detail(id); return; }
                    if (event.target.closest('[data-vzor-use]')) { view.pick(shapeOf(id), view.color); return; }
                    const buy = event.target.closest('[data-vzor-buy]');
                    if (!buy || buy.getAttribute('aria-disabled') === 'true') return;
                    const result = Nest.buyPattern(load(), id, today());
                    if (!result.ok) { deps.showToast(result.reason); return; }
                    save(result.state);
                    sound('vejce-nater');
                    deps.showToast(`Vzor je tvůj. −${feathersText(result.price)}`);
                    if (ctx.render) ctx.render();
                    detail(id);
                }, '', [`vzor:${id}`, () => detail(id)]);
                finish(shown);
            };
            list();
        };
        return { open, nameOf, shapeOf };
    };
    return { create, TABS };
});
