// Hnízdo: božské vejce na obrazovce, část ovladače nest-ui.js (docs/sovicka/180-bozska-vejce.md). Místo zásoby má panel s 21 hvězdami
// (kolik jich svítí a jestli už je dnešní), za splněný cíl okno s vejcem a při nové hvězdě krátkou zprávu. Kdo je uvnitř, se neříká.
// Čistá logika je v nest-bozske.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBozskeUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const starWord = (n) => (n === 1 ? 'hvězda' : n >= 2 && n <= 4 ? 'hvězdy' : 'hvězd');
    // Stav dneška nad hvězdami: { title, text }
    const today = (n, all, lit) => (n >= all ? { title: 'Všechny hvězdy svítí', text: 'Vejce se líhne. Klepni na něj.' }
        : lit ? { title: 'Dnešní hvězda už svítí', text: 'Další se může rozsvítit zítra.' }
            : { title: 'Rozsviť dnešní hvězdu', text: 'Stačí jedna správná odpověď v kterékoli hře.' });
    // Zpráva po rozsvícení hvězdy ve hře
    const starNews = (name, n, all) => (n >= all ? `${name}: svítí všech ${all} hvězd. Vejce se líhne, najdeš ho v Hnízdě.` : `${name}: nová hvězda. Svítí ${n} z ${all}.`);

    const STAR = 'M12 2.2l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17.2l-6 3.3 1.3-6.7-5-4.6 6.8-.8z';
    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, dialog, esc, img, load, Nest, save, today: day } = ctx;
        const ALL = Nest.DIVINE_STARS;
        const starSvg = (on, now) => `<svg viewBox="0 0 24 24" class="hn-bz-star${on ? ' hn-bz-on' : ''}${now ? ' hn-bz-now' : ''}" aria-hidden="true"><path d="${STAR}"/></svg>`;
        // Panel pod scénou místo zásoby (stejně vysoký, scéna neskočí)
        const panelHtml = (v) => {
            const n = Nest.starsOf(v.c);
            const lit = v.c.grown.includes(day());
            const now = today(n, ALL, lit);
            return `
                <section data-nest-stars="${n}" aria-label="Hvězdy na vejci" class="hn-panel hn-bz flex h-[11.45rem] shrink-0 flex-col justify-between rounded-2xl px-3 py-2 short:h-[10.5rem]">
                    <div class="flex items-start justify-between gap-2">
                        <p class="min-w-0"><b data-star-today class="hn-ink block text-[15px] font-black leading-tight">${now.title}</b><span class="hn-ink-2 block text-[12.5px] font-semibold leading-snug">${now.text}</span></p>
                        <span class="hn-chip shrink-0 rounded-full px-2 py-0.5 text-[12.5px] font-black tabular-nums">${n} z ${ALL}</span>
                    </div>
                    <div role="img" aria-label="Svítí ${n} ${starWord(n)} z ${ALL}" class="hn-bz-sky grid grid-cols-7 place-items-center">${Array.from({ length: ALL }, (_, i) => starSvg(i < n, i === n && !lit)).join('')}</div>
                    <p class="hn-ink-2 text-center text-[11.5px] font-semibold leading-snug">Za každý den se správnou odpovědí se rozsvítí jedna hvězda. Vynechaný den nic nebere.</p>
                </section>`;
        };
        // Okno za splněný cíl: vejce, za co je a jak se o něj starat. Zapíše, že ho hráč viděl (Nest.seeHint), i na dalších zařízeních
        const openGot = (id, more, onClick) => {
            const state = load();
            const c = state.c[id];
            const goal = Nest.divineGoals(state).find(x => x.id === id);
            if (!c || !goal) return;
            const seen = Nest.seeHint(state, id, day());
            if (seen.ok) save(seen.state);
            dialog('Máš božské vejce!', `
                <div data-divine-got="${esc(id)}" class="flex flex-col items-center gap-2 text-center">
                    <span class="hn-bz-show relative flex h-40 w-40 items-center justify-center short:h-32 short:w-32"><span class="hn-bz-rays absolute inset-0" aria-hidden="true"></span>${img(Nest.lookArt(Nest.eggLook(c)), 'relative h-full w-full object-contain')}</span>
                    <p class="font-display text-xl font-bold text-slate-900 dark:text-white">${esc(Nest.EGG_SHAPES[c.eg.s].name)}</p>
                    <p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Splněný cíl: ${esc(goal.done)}</p>
                    <p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Tohle vejce se nezahřívá. ${esc(Nest.DIVINE_TEXTS.care)}</p>
                    <p class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${c.w === 'sklad' ? 'Vejce čeká ve skladu a hvězdy sbírá i tam. Vylíhnout se může v Tajemném hnízdě.' : 'Najdeš ho v Tajemném hnízdě.'}</p>
                    <button type="button" ${more ? 'data-event-next' : 'data-close'} class="${BTN} w-full">${more ? 'Dál' : 'Rozumím'}</button>
                </div>`, onClick);
        };
        // Správná odpověď v kterékoli hře (app.js): jednou denně rozsvítí hvězdu. Vrací text zprávy, nebo ''
        const star = () => {
            const state = load();
            const result = Nest.divineStar(state, day());
            if (!result.ids.length) return '';
            save(result.state);
            const text = result.ids.map(id => starNews(Nest.eggName(result.state.c[id]), Nest.starsOf(result.state.c[id]), ALL)).join(' ');
            if (deps.showToast) deps.showToast(text);
            return text;
        };
        // Cíl a postup v Atlasu vajec (nest-atlas-ui.js) u vejce, které hráč ještě nemá
        const goalHtml = (goal) => `
            <div data-divine-goal="${esc(goal.id)}" class="flex flex-col gap-1">
                <p class="hn-at-text">${esc(goal.goal)}</p>
                <p class="hn-at-text"><b class="tabular-nums">Splněno ${goal.have} z ${goal.need}</b></p>
                <span class="hn-bz-steps" aria-hidden="true">${Array.from({ length: goal.need }, (_, i) => `<i${i < goal.have ? ' class="hn-bz-step-on"' : ''}></i>`).join('')}</span>
                <p class="hn-at-text hn-at-soft">Počítají se tvorové, kteří dospěli u tebe, i ti dřívější.</p>
            </div>`;
        return { goalHtml, openGot, panelHtml, star };
    };
    return { create, starNews, starWord, today };
});
