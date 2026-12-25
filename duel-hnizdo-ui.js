// Karetní duel: odměny do Hnízda na obrazovkách duelu (docs/sovicka/114-odmeny-za-duel.md). Řádek Do Hnízda v okně výsledku, co dá výhra
// u soupeře, ukazatel výher s nejbližší odměnou, okno se všemi odměnami za výhry a velké odhalení milníku. Kolik čeho je, počítá Hnízdo
// (nest-duel-odmeny.js), sem přijde hotové z duel-odmeny.js. Žádné inline styly (CSP): zpoždění naskočení přes style.setProperty.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./nest-pack.js') : root.MudrlantNestPack
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelHnizdoUi = api;
})(typeof self !== 'undefined' ? self : this, (Nest, Karta, Pack) => {
    'use strict';
    const { esc } = Karta;
    const ART = 'icons/hnizdo';
    const FEATHER = `${ART}/pericko.webp`;
    const img = (src, cls = '') => `<img src="${esc(src)}" alt="" draggable="false"${cls ? ` class="${cls}"` : ''}>`;
    const many = (n, one, few, more) => (n === 1 ? one : n > 1 && n < 5 ? few : more);
    const feathers = (n) => `${n} ${many(n, 'peříčko', 'peříčka', 'peříček')}`;
    const things = (n) => `${n} ${many(n, 'věc', 'věci', 'věcí')}`;
    const pieces = (n) => `${n} ${many(n, 'kus', 'kusy', 'kusů')} na stavbu`;
    const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} a ${list[list.length - 1]}` : list[0] || '');

    // --- Milníky: jméno, co odměna je a za co je. Obrázky nic neprozradí: posilovač je jeden ze tří, vejce a obaly jsou stejné pro všechny ---
    const GOALS = {
        posilovac: { name: 'Posilovač', what: 'posilovač', text: '3 výhry za týden' },
        balicek: { name: 'Balíček karet', what: 'balíček karet', text: '7 výher za týden' },
        vejce: { name: 'Vzácné vejce', what: 'vzácné vejce', text: '20 výher za měsíc' },
        velky: { name: 'Balíček s vejcem', what: 'balíček s vejcem', text: '75 výher za čtvrtletí' }
    };
    const BOOSTERS = ['zlaty-pamlsek', 'vitaminy', 'teply-kamen'];
    const goalArt = (id) => {
        const inside = id === 'posilovac' ? BOOSTERS.map(item => img(Nest.itemArt(item))).join('')
            : id === 'vejce' ? img(`${ART}/vejce-perite.webp`) : Pack ? Pack.packIcon(id === 'balicek' ? 'duel' : 'duelq', 'dg-pack') : '';
        return `<span class="dg-art dg-art-${id}" aria-hidden="true">${inside}</span>`;
    };
    const PER = { tyden: 'Výhry tento týden', mesic: 'Výhry tento měsíc', ctvrtleti: 'Výhry toto čtvrtletí' };
    const score = (goal) => `${goal.wins} ${goal.pre} ${goal.need}`;
    const bar = (goal) => `<span class="dg-bar" data-dg-part="${(goal.done ? 1 : goal.wins / goal.need).toFixed(3)}" aria-hidden="true"><i></i></span>`;
    // Proužky a zpoždění naskočení (volá se po vložení do stránky)
    const mount = (root) => {
        if (!root) return;
        root.querySelectorAll('[data-dg-part]').forEach(el => el.style.setProperty('--p', el.dataset.dgPart));
        root.querySelectorAll('[data-dg-i]').forEach(el => el.style.setProperty('--dg-delay', `${0.5 + Number(el.dataset.dgI) * 0.12}s`));
    };

    // --- Okno výsledku ---
    const NONE = 'Výhry nosí i věci do Hnízda. První vejce ti do něj přinese Mudrlant na záložce Dnes.';
    const NONE_LATER = 'Výhry nosí i věci do Hnízda. Začneš ho vejcem od Mudrlanta, čeká na záložce Hrát.';
    const WAITS = 'Odměna do Hnízda dorazí, až se Hnízdo načte z účtu.'; // stejně Dobývání (conquest-odmena.js NEST_WHY.ceka)
    const LIMIT = 'Do Hnízda se počítají nejvýš 3 hry se stejným soupeřem za 7 dní.';
    const FULL = 'Dnešní odměny do Hnízda už máš všechny.';
    const LOSSES = 'Do Hnízda už dnes něco dá jen výhra nebo remíza.';
    const came = (nest) => Boolean(nest) && !nest.none && !nest.limit && !nest.waits; // odměna opravdu přišla (klidně prázdná)
    const empty = (nest) => !nest.f && !(nest.items || []).length;
    // Proč do Hnízda nic nešlo ('' = něco šlo). view = Hnízdo po odměně (duel-odmeny.js nestView)
    const why = (nest, view) => (nest.waits ? WAITS : nest.none ? (nest.later ? NONE_LATER : NONE) : nest.limit ? LIMIT : !empty(nest) ? '' : view && view.left > 0 ? LOSSES : FULL);
    const rowHtml = (nest, view = null) => {
        if (!nest) return '';
        const note = why(nest, view);
        if (note) return `<p class="dg-row dg-row-note" data-duel-nest="${nest.waits ? 'waits' : nest.none ? 'none' : nest.limit ? 'limit' : 'full'}">${esc(note)}</p>`;
        const list = [...(nest.f ? [{ src: FEATHER, n: nest.f, name: many(nest.f, 'peříčko', 'peříčka', 'peříček'), plain: true }] : []), ...nest.items.map(x => ({ src: x.art, n: x.n, name: x.name }))];
        const next = view && view.next;
        return `<div class="dg-row" data-duel-nest="${nest.f}"><p><b>Do Hnízda</b>${next && next.wins ? `<small>${PER[next.per].toLowerCase()} ${score(next)}</small>` : ''}</p>
            <ul class="dg-gains">${list.map((x, i) => `<li class="dg-gain" data-dg-i="${i}" title="${esc(x.name)}">${img(x.src)}${x.plain ? `<b>${x.n}</b>` : x.n > 1 ? `<b>×${x.n}</b>` : ''}<span class="sr-only"> ${esc(x.name)}</span></li>`).join('')}</ul></div>`;
    };
    const gainText = (nest) => join([...(nest.f ? [feathers(nest.f)] : []), ...((nest.items || []).length ? [things(nest.items.reduce((sum, x) => sum + x.n, 0))] : [])]);
    const goalsText = (goals) => {
        const got = goals.filter(goal => !goal.waits).map(goal => goal.title);
        return [got.length ? `Za výhry v duelu máš navíc: ${join(got)}.` : '', goals.some(goal => goal.waits) ? Nest.duelWaitText : ''].filter(Boolean).join(' ');
    };
    const speech = (nest, view = null) => (!nest ? '' : ` ${why(nest, view) || `Do Hnízda ${join([...(nest.f ? [feathers(nest.f)] : []), ...nest.items.map(x => (x.n > 1 ? `${x.name} ×${x.n}` : x.name))])}.`}`);
    // Víc odměn najednou (hry, které čekaly na Hnízdo účtu)
    const sum = (list) => {
        const got = list.filter(came);
        return got.length ? { f: got.reduce((all, nest) => all + nest.f, 0), items: got.flatMap(nest => nest.items), goals: got.flatMap(nest => nest.goals) } : null;
    };
    // Odměna, u které hráč okno výsledku neviděl: jen co opravdu přišlo. big = milníky ukáže velké odhalení
    const lateText = (nest, { big = false, lead = 'K tomu máš do Hnízda' } = {}) => (!came(nest) ? '' : [empty(nest) ? '' : `${lead} ${gainText(nest)}.`, big || !nest.goals.length ? '' : goalsText(nest.goals)].filter(Boolean).join(' '));

    // --- Před hrou ---
    const badge = (offer) => (offer ? `<span class="dv-foe-nest" role="img" aria-label="výhra ${feathers(offer.f)} do Hnízda">${img(FEATHER)}${offer.f}</span>` : '');
    // Kromě peříček dá výhra u všech soupeřů totéž. view = nestView
    const gives = (offer) => [...(offer.mats ? [pieces(offer.mats)] : []), ...(offer.items ? [things(offer.items)] : [])];
    // all = i s peříčky (záložka Lidé po dnešním stropu XP, kde je jinak nic neříká)
    const moreLine = (view, all = false) => {
        const offer = view && view.offers.hard;
        if (!offer) return view ? FULL : '';
        return `Výhra dá ${all ? join([feathers(offer.f), ...gives(offer)]) : `i ${join(gives(offer))}`} do Hnízda.`;
    };
    // Peříčka za výhru v tlačítku Hrát
    const winMark = (offer) => (offer ? ` <span class="dv-win-nest" role="img" aria-label="a ${feathers(offer.f)} do Hnízda">${img(FEATHER)}${offer.f}</span>` : '');
    const winText = (offer) => (offer ? feathers(offer.f) : '');
    // Ukazatel výher na úvodní obrazovce duelu: milník, který je na řadě
    const weekHtml = (view) => {
        if (!view) return '';
        const goal = view.next || view.goals[view.goals.length - 1];
        const text = view.next ? `<b>${PER[goal.per]} ${score(goal)}</b><small>Další odměna: ${GOALS[goal.id].what}</small>` : '<b>Všechny odměny za výhry máš</b><small>Další přijdou s novým týdnem</small>';
        return `<button type="button" class="dg-week" data-duel-act="vyhry" data-duel-week="${view.next ? goal.id : 'vse'}">${goalArt(goal.id)}<span class="dg-week-text">${text}${bar(goal)}</span><i data-lucide="chevron-right"></i></button>`;
    };
    // Okno se všemi odměnami za výhry
    // day = kolik XP dnes z duelů ještě jde získat (duel-odmeny-ui.js dayText)
    const goalsHtml = (view, day = '') => `<h2>Odměny za výhry v duelu</h2>
        <ul class="dg-goals">${view.goals.map(goal => `<li class="dg-goal${goal.done ? ' dg-goal-done' : ''}" data-duel-goal="${goal.id}">${goalArt(goal.id)}<div><p><b>${GOALS[goal.id].name}</b><em>${goal.waits ? 'čeká na místo' : goal.done ? '<i data-lucide="check"></i>máš' : score(goal)}</em></p><small>${GOALS[goal.id].text}</small>${bar(goal)}</div></li>`).join('')}</ul>
        <p class="du-box-note">${view.offers.hard ? `Výhra dá do Hnízda ${join(['peříčka podle soupeře', ...gives(view.offers.hard)])}. Počítá se nejvýš ${view.cap} her za den, dnes ještě ${view.left}.` : `${FULL} Počítá se nejvýš ${view.cap} her za den.`}${day ? `<br>${day}` : ''}</p>
        <button type="button" class="dv-go" data-duel-act="close">Zavřít</button>`;

    // --- Odhalení milníku ---
    const revealHtml = (goal) => `<div class="du-veil" data-duel-act="close"></div><div class="du-box dg-reveal" data-duel-milnik="${goal.id}" role="dialog" aria-label="${esc(goal.title)}">
        <span class="dg-reveal-art" aria-hidden="true"><i class="dg-reveal-glow"></i>${goal.art}</span><h2>${esc(goal.title)}</h2><p class="du-box-note">${esc(goal.text)}</p>
        <button type="button" class="dv-go" data-duel-act="close">Dál</button></div>`;
    // deps: { show(html), hide(), shown() = okno odhalení je na obrazovce, ready() = 1 teď jde ukázat, 0 za chvíli, -1 už ne, sound(), toast(text) }.
    // Milníky jdou jeden po druhém. Když hráč odejde dřív, než se okno ukáže, řekne to krátká zpráva. hold() = milník právě přišel: oslavy
    // aplikace (nová úroveň) počkají, až se odhalí (busy)
    const HOLD_MS = 6000;
    const createReveal = (deps) => {
        let queue = [];
        let timer = 0;
        let open = false;
        let held = 0;
        const step = () => {
            const goal = queue.shift();
            open = Boolean(goal);
            if (!goal) { held = 0; deps.hide(); return; }
            deps.show(revealHtml(goal));
            deps.sound();
        };
        const flush = () => {
            clearTimeout(timer);
            timer = 0;
            open = false;
            held = 0;
            const left = queue;
            queue = [];
            if (left.length) deps.toast(goalsText(left));
        };
        const wait = (ms) => {
            timer = setTimeout(() => {
                timer = 0;
                const now = deps.ready();
                if (now > 0) step(); else if (now < 0) flush(); else wait(500);
            }, ms);
        };
        const plan = (goals, ms) => {
            if (!goals || !goals.length) return;
            queue.push(...goals);
            clearTimeout(timer);
            wait(ms);
        };
        // Zavření okna (tlačítko, klepnutí vedle, Zpět): true = okno bylo odhalení a jde se dál
        const next = () => { if (!open || !deps.shown()) return false; step(); return true; };
        return { plan, next, flush, hold: () => { held = Date.now(); }, busy: () => Boolean(timer || (open && deps.shown()) || (held && Date.now() - held < HOLD_MS)) };
    };

    return { NONE, NONE_LATER, WAITS, LIMIT, FULL, LOSSES, GOALS, mount, rowHtml, speech, sum, lateText, goalsText, badge, moreLine, winMark, winText, weekHtml, goalsHtml, revealHtml, createReveal };
});
