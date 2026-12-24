// Karetní duel: jak vypadá odměna (docs/sovicka/85-karetni-duel.md, oddíl 85.35). Pás v okně výsledku, řádek a štítky před hrou a věta
// o odměně, která se vyplatila až později. Jen HTML a pohyb, kolik XP to je počítá duel-odmeny.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./nest.js') : root.MudrlantNest,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-portret-ui.js') : root.MudrlantDuelPortret,
        isNode ? require('./duel-odmeny.js') : root.MudrlantDuelOdmeny
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelOdmenyUi = api;
})(typeof self !== 'undefined' ? self : this, (Nest, Karta, Portret, Odmeny) => {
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
    const prizeHtml = (prize, nest) => {
        if (!prize) return '';
        const full = !prize.xp;
        return `<div class="du-prize${prize.trial ? ' du-prize-trial' : ''}" data-duel-prize="${prize.xp}">${prize.trial ? `<em class="du-prize-note">${TRIAL}</em>` : ''}
            <div class="du-prize-xp">${full ? `<p><b>${FULL}</b><small>Další XP získáš zítra</small></p>`
                : `<p><b><i data-prize-count="${prize.xp}">${prize.xp}</i> XP</b> <span>${FOR[prize.result]}</span></p><span class="du-prize-bar" aria-hidden="true"><i data-prize-bar></i></span><small>dnes ${prize.now} ze ${prize.cap} XP</small>`}</div>
            ${sparkHtml(prize.spark, nest)}
        </div>`;
    };
    // Číslo naskočí a proužek se dolije, bez pohybu je obojí hned na konci
    const mount = (root, prize, { calm = false } = {}) => {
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
    const speech = (prize) => (!prize ? '' : prize.trial ? ` ${TRIAL}.` : prize.xp ? ` ${prize.xp} XP ${FOR[prize.result]}.` : ` ${FULL}.`);

    // --- Před hrou ---
    const badge = (xp) => (xp > 0 ? `<span class="dv-foe-xp"><i data-lucide="trophy"></i><span class="sr-only">výhra </span>${xp} XP</span>` : '');
    // Proti botům má výhru u sebe každý soupeř. win = kolik dá výhra (proti lidem je stejná, stojí tu proto obojí)
    const todayHtml = (odmeny, win = 0) => {
        const left = odmeny.left();
        const loss = Math.min(left, Odmeny.LOSS_XP);
        const text = left > 0 ? `${win ? `Výhra dá ${win} XP, prohra ${loss} XP.<br>` : `Prohra dá ${loss} XP. `}Dnes můžeš získat ještě ${left} XP.` : `${FULL}. Další XP získáš zítra.`;
        return `<p class="dv-xp" data-duel-xp="${left}">${odmeny.open ? '' : `<b>${TRIAL}.</b><br>`}${text}</p>`;
    };
    const winLine = (xp) => (xp > 0 ? `<small>výhra ${xp} XP</small>` : '');

    // Odměna za hru, u které hráč okno výsledku neviděl
    const LATE = { win: 'Vyhraný duel ti dal', draw: 'Remíza v duelu ti dala', loss: 'Dohraný duel ti dal' };
    const lateText = (prize) => (prize && !prize.trial ? (prize.xp ? `${LATE[prize.result]} ${prize.xp} XP.` : prize.past ? `Za duel z minulého dne už XP nejsou, za jeden den jde z duelů získat nejvýš ${CAP} XP.` : `${FULL}.`) : '');

    return { TRIAL, prizeHtml, mount, speech, badge, todayHtml, winLine, lateText };
});
