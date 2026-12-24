// Karetní duel: jak vypadá odměna (docs/sovicka/85-karetni-duel.md, oddíl 85.35). Pás v okně výsledku, řádek a štítky před hrou a věta
// o odměně, která se vyplatila až později. Jen HTML a pohyb, kolik XP to je počítá duel-odmeny.js. Odměny do Hnízda kreslí
// duel-hnizdo-ui.js (oddíl 114).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-portret-ui.js') : root.MudrlantDuelPortret,
        isNode ? require('./duel-odmeny.js') : root.MudrlantDuelOdmeny,
        isNode ? require('./duel-hnizdo-ui.js') : root.MudrlantDuelHnizdoUi
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelOdmenyUi = api;
})(typeof self !== 'undefined' ? self : this, (Nest, Karta, Portret, Odmeny, HnizdoUi) => {
    'use strict';
    const { esc } = Karta;
    const TRIAL = 'Zkouška, nic se nepřičte';
    const FOR = { win: 'za výhru', draw: 'za remízu', loss: 'za dohrání' };
    const CAP = Odmeny.DAILY_CAP;
    const FULL = `Dnes už máš ${CAP} XP z duelů`;

    // --- Okno výsledku ---
    // Mladý tvor doma a vlastnost, která mu dnes roste. nest = stav Hnízda (kvůli podobě tvora)
    const sparkHtml = (spark, nest) => {
        const c = spark && nest && nest.c ? nest.c[spark.id] : null;
        if (!c) return '';
        const face = Portret.meFace({ sp: c.sp, look: Nest.lookOf(c), phase: Nest.phaseOf(c) }, 'du-mini');
        return `<div class="du-prize-spark" data-duel-spark="${spark.trait}">${face}<p><b>${esc(Nest.TRAIT_INFO[spark.trait].name)} ${spark.grown ? 'roste' : 'poroste'}</b><small>${esc(spark.grown ? spark.name : 'až dokončíš péči')}</small></p></div>`;
    };
    // view = Hnízdo po odměně (duel-odmeny.js nestView)
    const prizeHtml = (prize, nest, view = null) => {
        if (!prize) return '';
        const full = !prize.xp;
        return `<div class="du-prize${prize.trial ? ' du-prize-trial' : ''}" data-duel-prize="${prize.xp}">${prize.trial ? `<em class="du-prize-note">${TRIAL}</em>` : ''}
            <div class="du-prize-xp">${full ? `<p><b>${FULL}</b><small>Další XP získáš zítra</small></p>`
                : `<p><b><i data-prize-count="${prize.xp}">${prize.xp}</i> XP</b> <span>${FOR[prize.result]}</span></p><span class="du-prize-bar" aria-hidden="true"><i data-prize-bar></i></span><small>dnes ${prize.now} ze ${prize.cap} XP</small>`}</div>
            ${sparkHtml(prize.spark, nest)}${HnizdoUi.rowHtml(prize.nest, view)}
        </div>`;
    };
    // Číslo naskočí a proužek se dolije, bez pohybu je obojí hned na konci
    const mount = (root, prize, { calm = false } = {}) => {
        HnizdoUi.mount(root);
        const bar = root && root.querySelector('[data-prize-bar]');
        if (!bar) return;
        const number = root.querySelector('[data-prize-count]');
        const show = (part) => {
            bar.style.setProperty('--p', String((prize.had + (prize.now - prize.had) * part) / prize.cap));
            number.textContent = String(Math.round(prize.xp * part));
        };
        if (calm) { show(1); return; }
        const [delay, time] = [350, 700];
        const from = performance.now() + delay;
        const frame = (t) => {
            if (!bar.isConnected) return;
            const part = Math.max(0, Math.min(1, (t - from) / time));
            show(1 - (1 - part) ** 3);
            if (part < 1) requestAnimationFrame(frame);
        };
        show(0);
        requestAnimationFrame(frame);
    };
    const speech = (prize, view = null) => (!prize ? '' : prize.trial ? ` ${TRIAL}.` : `${prize.xp ? ` ${prize.xp} XP ${FOR[prize.result]}.` : ` ${FULL}.`}${HnizdoUi.speech(prize.nest, view)}`);

    // --- Před hrou ---
    const badge = (xp) => (xp > 0 ? `<span class="dv-foe-xp"><i data-lucide="trophy"></i><span class="sr-only">výhra </span>${xp} XP</span>` : '');
    const restText = (odmeny) => (odmeny.left() > 0 ? `Dnes můžeš získat ještě ${odmeny.left()} XP.` : `${FULL}. Další XP získáš zítra.`);
    const lossXp = (odmeny) => `${Math.min(odmeny.left(), Odmeny.LOSS_XP)} XP.`;
    const dayText = (odmeny) => `${odmeny.left() > 0 ? `Prohra dá ${lossXp(odmeny)} ` : ''}${restText(odmeny)}`;
    // Proti botům má výhru u sebe každý soupeř (win null). Proti lidem je výhra stejná, stojí tu proto celá. view = nestView.
    // S ukazatelem výher je dnešní zbytek XP proti lidem v jeho okně a na nízkém telefonu se schová všechno kromě výhry (dv-xp-opt)
    const todayHtml = (odmeny, win = null, view = null) => {
        const left = odmeny.left();
        const opt = (html) => (view ? `<span class="dv-xp-opt">${html}</span>` : html);
        const text = win === null ? `${dayText(odmeny)}${view ? `<br>${HnizdoUi.moreLine(view)}` : ''}`
            : win > 0 ? `Výhra dá ${win} XP${view && view.offers.hard ? ` a ${HnizdoUi.winText(view.offers.hard)}` : ''}, prohra ${lossXp(odmeny)}${opt(`<br>${view ? HnizdoUi.moreLine(view) : restText(odmeny)}`)}`
                : view ? `${opt(`${restText(odmeny)}<br>`)}${HnizdoUi.moreLine(view, true)}` : restText(odmeny);
        return `<p class="dv-xp${view && win === null && left > 0 ? ' dv-xp-opt' : ''}" data-duel-xp="${left}">${odmeny.open ? '' : `<b>${TRIAL}.</b><br>`}${text}</p>${HnizdoUi.weekHtml(view)}`;
    };
    const winLine = (xp, offer = null) => (xp > 0 || offer ? `<small>výhra${xp > 0 ? ` ${xp} XP` : ''}${HnizdoUi.winMark(offer)}</small>` : '');

    // Odměna za hru, u které hráč okno výsledku neviděl
    const LATE = { win: 'Vyhraný duel ti dal', draw: 'Remíza v duelu ti dala', loss: 'Dohraný duel ti dal' };
    const lateXp = (prize) => (prize.xp ? `${LATE[prize.result]} ${prize.xp} XP.` : prize.past ? `Za duel z minulého dne už XP nejsou, za jeden den jde z duelů získat nejvýš ${CAP} XP.` : `${FULL}.`);
    // big = milníky z Hnízda ukáže velké odhalení, věta o nich mlčí
    const lateText = (prize, { big = false } = {}) => (prize && !prize.trial ? [lateXp(prize), HnizdoUi.lateText(prize.nest, { big })].filter(Boolean).join(' ') : '');

    return { TRIAL, prizeHtml, mount, speech, badge, dayText, todayHtml, winLine, lateText };
});
