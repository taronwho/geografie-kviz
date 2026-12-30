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
            : { title: 'Rozsviť dnešní hvězdu', text: 'Stačí jedna správná odpověď.' });
    // Zpráva po rozsvícení hvězdy ve hře
    const starNews = (name, n, all) => (n >= all ? `${name}: svítí všech ${all} hvězd. Vejce se líhne, najdeš ho v Hnízdě.` : `${name}: nová hvězda. Svítí ${n} z ${all}.`);

    // Souhvězdí v panelu: 21 bodů v obdélníku 340 × 100 v pořadí, jak se hvězdy rozsvěcují. Části = čára se mezi nimi přeruší.
    // Vejce chaosu má řeku světla, Sluneční vejce paprsky vycházejícího slunce a Lazuritové vejce hřebeny dun
    const round = (n) => Math.round(n * 10) / 10;
    const arc = (count, rx, ry) => Array.from({ length: count }, (_, i) => { const a = Math.PI * (1 - i / (count - 1)); return [round(170 + rx * Math.cos(a)), round(88 - ry * Math.sin(a))]; });
    const river = (row) => Array.from({ length: 7 }, (_, i) => { const k = row === 1 ? 6 - i : i; return [round(26 + k * 48), round(16 + row * 34 + 6 * Math.sin(k * 1.05 + row))]; });
    const SKIES = {
        bozske1: [[...river(0), ...river(1), ...river(2)]],
        bozske2: [arc(10, 156, 76), arc(7, 102, 48), arc(4, 48, 20)],
        bozske3: [Array.from({ length: 21 }, (_, i) => [round(14 + i * 15.6), [84, 50, 16, 50][i % 4]])]
    };
    const skyOf = (shape) => SKIES[shape] || SKIES.bozske1;
    const ART = 'icons/hvezdy';

    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, dialog, esc, img, load, Nest, save, today: day } = ctx;
        const ALL = Nest.DIVINE_STARS;
        // Obloha se souhvězdím: matná čára celého tvaru, svítící část po poslední rozsvícenou hvězdu a hvězdy. Dnešní hvězda pomalu dýchá
        const skyHtml = (shape, n, lit) => {
            let at = 0;
            const lines = [];
            const stars = [];
            const star = (x, y, size, art, cls) => `<image href="${ART}/hvezda-${art}.webp" x="${round(x - size / 2)}" y="${round(y - size / 2)}" width="${size}" height="${size}"${cls ? ` class="${cls}"` : ''}/>`;
            for (const part of skyOf(shape)) {
                const pts = (list) => list.map(p => p.join(',')).join(' ');
                lines.push(`<polyline class="hn-bz-line" points="${pts(part)}"/>`);
                const on = part.slice(0, Math.max(0, n - at));
                if (on.length > 1) lines.push(`<polyline class="hn-bz-line-on" points="${pts(on)}"/>`);
                for (const [x, y] of part) {
                    if (at < n) stars.push(`<circle class="hn-bz-halo hn-bz-tw${at % 5}" cx="${x}" cy="${y}" r="19" fill="url(#hn-bz-glow)"/>${star(x, y, at === n - 1 && lit ? 30 : 25, shape)}`);
                    else if (at === n && !lit) stars.push(`<circle class="hn-bz-now" cx="${x}" cy="${y}" r="20" fill="url(#hn-bz-glow)"/>${star(x, y, 26, 'zhasnuta')}${star(x, y, 26, shape, 'hn-bz-now')}`);
                    else stars.push(star(x, y, 21, 'zhasnuta', 'hn-bz-off'));
                    at++;
                }
            }
            return `<svg viewBox="0 0 340 100" role="img" aria-label="Svítí ${n} ${starWord(n)} z ${ALL}" class="hn-bz-sky min-h-0 w-full flex-1"><defs><radialGradient id="hn-bz-glow"><stop offset="0" stop-color="#fff3c4" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ffd873" stop-opacity="0.38"/><stop offset="1" stop-color="#ffd873" stop-opacity="0"/></radialGradient></defs>${lines.join('')}${stars.join('')}</svg>`;
        };
        // Panel pod scénou místo zásoby (stejně vysoký, scéna neskočí)
        const panelHtml = (v) => {
            const n = Nest.starsOf(v.c);
            const lit = v.c.grown.includes(day());
            const now = today(n, ALL, lit);
            const shape = SKIES[v.c.eg.s] ? v.c.eg.s : 'bozske1';
            return `
                <section data-nest-stars="${n}" aria-label="Hvězdy na vejci" class="hn-panel hn-bz${n >= ALL ? ' hn-bz-full' : ''} relative flex h-[11.45rem] shrink-0 flex-col overflow-hidden rounded-2xl px-3 py-2 short:h-[10.5rem]">
                    <img src="${ART}/obloha-${shape}.webp" alt="" class="hn-bz-bg absolute inset-0 h-full w-full object-cover object-bottom" draggable="false">
                    <div class="relative flex items-start justify-between gap-2">
                        <p class="min-w-0"><b data-star-today class="hn-bz-title block text-[15px] font-black leading-tight">${now.title}</b><span class="hn-bz-text block text-[12.5px] font-semibold leading-snug">${now.text}</span></p>
                        <span class="hn-bz-count shrink-0 rounded-full px-2 py-0.5 text-[12.5px] font-black tabular-nums">${n} z ${ALL}</span>
                    </div>
                    ${skyHtml(shape, n, lit)}
                    <p class="hn-bz-text relative text-center text-[11.5px] font-semibold leading-tight">Každý den jedna hvězda. Vynechaný den nic nebere.</p>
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
                    <p class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${c.w === 'sklad' ? 'Vejce čeká ve skladu a hvězdy sbírá i tam. Vylíhnout se může, až se uvolní jeho domov.' : `Najdeš ho ${esc(Nest.whereOf(c.w))}.`}</p>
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
    return { create, SKIES, starNews, starWord, today };
});
