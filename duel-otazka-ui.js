// Karetní duel: výběr okruhu, otázka a rada parťáka (docs/sovicka/85-karetni-duel.md, oddíly 85.6, 85.20, 85.22 a 85.28).
// Jen kreslí a ukazuje čas. Kdy čas běží, co je správně a co se uloží, řídí ovladač (duel-ui.js), otázku dodá aplikace
// (app.js duelQuestion) jako čistá data:
//   { topic, id, title, text, facts: [{ label, value }], clue: [{ label, value }], image: { url, label } | null,
//     choices: [{ label, correct }] }
// Rada (adviceFor, stejná jako Přivolat parťáka v tréninku: Nest.advise): { type, text, picks: [čísla možností], out, conf, mark }.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-hnizdo.js') : root.MudrlantDuelHnizdo,
        isNode ? require('./nest.js') : root.MudrlantNest
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelOtazka = api;
})(typeof self !== 'undefined' ? self : this, (K, Karta, Hnizdo, Nest) => {
    'use strict';
    const { ART, esc, img } = Karta;
    const R = K.RULES;
    const secondsLeft = (ms) => Math.max(0, Math.ceil(ms / 1000));

    // Proč je okruh v nabídce: obor parťáka (jak dobře ho zná, říkají hvězdičky oboru v Hnízdě), obor tvora v balíčku, oblíbené téma
    // hráče, nebo náhoda. who = jméno tvora, nebo druh
    const KNOWS = ['', 'Trochu to zná', 'Dobře to zná', 'Výborně to zná'];
    const reasonOf = (opt, heroName) => (opt.src === 'partak' ? `${KNOWS[Math.max(1, Math.min(3, opt.stars || 1))]} ${heroName}`
        : opt.src === 'tvor' ? `Zná to ${K.SPECIES[opt.who] ? Karta.nameOf(opt.who) : opt.who} z balíčku` : opt.src === 'oblibene' ? 'Tvoje oblíbené téma' : 'Vybráno náhodně');

    // Délka možností rozhodne o rozložení: krátké dvě a dvě, dlouhé pod sebou
    const layoutOf = (choices) => (choices.some(c => String(c.label).length > 34) ? 'list' : 'grid');
    const MARK_TEXT = { sure: 'Určitě tahle', lean: 'Asi tahle', guess: 'Jen tip', out: 'Tahle ne' };

    // hero = hrdina ze začátku hry. Dokud u hráče žije, radí podle Hnízda (Moudrost, obory i otázky, ve kterých se jako parťák spletl a
    // zapamatoval si je), ať je to parťák, nebo tvor zvolený jen pro duel
    const adviceFor = (state, today, { hero, topic, question, seed }) => {
        const key = `${question.topic}:${question.id}`;
        const c = hero.ref && state && state.c ? state.c[hero.ref] : null;
        const info = Hnizdo.isLiving(c) ? Nest.advisorInfo(state, topic, key, today, hero.ref)
            : { name: hero.m >= 1 ? hero.name : 'Mudrlant', fem: c ? !Nest.isMasc(c, state, hero.ref) : false, m: hero.m >= 1 ? hero.m : K.RULES.ADVICE_NO_PARTNER_M, accuracy: Hnizdo.adviceAccuracy(hero, topic) };
        const advice = Nest.advise(info, question.choices, { seed, key });
        return advice ? { type: advice.type, text: advice.text, picks: advice.picks, out: advice.out, mark: advice.mark, hit: advice.hit } : { type: 'N', text: 'Tohle nevím. Zkus si tipnout.', picks: [], out: -1, mark: '' };
    };

    const timeHtml = (total) => `<span class="du-time" data-du-time aria-label="Zbývající čas"><b>${total}</b></span>`;
    const barHtml = '<div class="du-timebar" aria-hidden="true"><i data-du-bar></i></div>';

    // ctx: { topicOf(id) → { title, art: html }, showImage(el, url, když se nenačte), renderIcons }
    const create = (ctx) => {
        const topicTile = (opt, i, heroName) => {
            const topic = ctx.topicOf(opt.t);
            return `<button type="button" class="du-topic" data-duel-act="topic" data-i="${i}">
                <span class="du-topic-art">${topic.art}</span>
                <span class="du-topic-text"><b>${esc(opt.n)}</b><small>${esc(topic.title === opt.n ? reasonOf(opt, heroName) : `${topic.title} · ${reasonOf(opt, heroName)}`)}</small></span></button>`;
        };
        const topicsHtml = ({ opts, heroName, atk = 0 }) => `
            <div class="du-sheet du-sheet-topic" data-du="okruhy" role="dialog" aria-label="Vyber si okruh otázky">
                <div class="du-sheet-head">${img(`${ART}/mudrlant-otazka.webp`, 'du-sheet-owl')}<div><h2>Vyber si okruh otázky</h2><p>Za správnou odpověď dostaneš v tomhle tahu 1 lucernu navíc${atk ? ` a tvoji tvorové na poli útok o ${atk} vyšší` : ''}.</p></div>${timeHtml(R.TOPIC_SECONDS)}</div>
                ${barHtml}
                <div class="du-topics">${opts.map((opt, i) => topicTile(opt, i, heroName)).join('')}</div>
            </div>`;

        const factList = (facts, cls) => (facts && facts.length ? `<dl class="du-facts ${cls}">${facts.map(f => `<div><dt>${esc(f.label)}</dt> <dd>${esc(f.value)}</dd></div>`).join('')}</dl>` : '');
        const choiceHtml = (choice, i, q) => {
            const picked = q.pick === i;
            const done = q.pick !== undefined && q.pick !== null;
            const tone = !done ? '' : choice.correct ? ' du-ans-ok' : picked ? ' du-ans-bad' : ' du-ans-off';
            const picks = (q.adv && q.adv.picks) || [];
            const adv = q.adv && !done ? (q.adv.out === i ? 'out' : picks.includes(i) ? q.adv.mark || 'lean' : '') : '';
            return `<button type="button" class="du-ans${tone}${adv ? ` du-ans-${adv}` : ''}" data-duel-act="answer" data-i="${i}"${done ? ' disabled' : ''}><span>${esc(choice.label)}</span>${adv ? `<em>${picks.length > 1 ? 'Jedna z těch dvou' : MARK_TEXT[adv] || MARK_TEXT.lean}</em>` : ''}</button>`;
        };
        // hero = { name, art, face } (kdo radí, face = hotový portrét z duel-portret-ui.js), left = zbývající rady, thinking = parťák zrovna přemýšlí, canAsk = ještě smí radit
        const adviceHtml = (q, { hero, left, thinking, canAsk }) => {
            const face = hero.face || `<span class="du-adv-face">${img(hero.art)}</span>`;
            if (thinking) return `<div class="du-adv du-adv-say">${face}<p><span class="du-dots"><i></i><i></i><i></i></span><span class="sr-only">${esc(hero.name)} přemýšlí</span></p></div>`;
            if (q.adv) return `<div class="du-adv du-adv-say">${face}<p><b>${esc(hero.name)}:</b> ${esc(q.adv.text)}</p></div>`;
            const why = left <= 0 ? 'Žádná rada už nezbývá' : canAsk ? '' : 'Na radu už není čas';
            return `<button type="button" class="du-adv du-adv-ask" data-duel-act="advice" data-du="rada"${why ? ' disabled' : ''}>${face}<span><b>${why ? esc(why) : 'Zeptat se na radu'}</b><small>${why ? esc(hero.name) : `Poradí ti ${esc(hero.name)}. ${left === 1 ? 'Zbývá 1 rada' : left < 5 ? `Zbývají ${left} rady` : `Zbývá ${left} rad`}.`}</small></span></button>`;
        };
        const questionHtml = ({ q, opt, advice, atk = 0 }) => {
            const topic = ctx.topicOf(opt.t);
            const data = q.data;
            const done = q.pick !== undefined && q.pick !== null;
            const ok = done && q.pick >= 0 && data.choices[q.pick].correct;
            const verdict = !done ? '' : `<div class="du-verdict ${ok ? 'du-verdict-ok' : 'du-verdict-bad'}" data-du-verdict="${ok ? 'ok' : 'bad'}"><b>${ok ? 'Správně!' : q.pick < 0 ? 'Čas vypršel' : 'Špatná odpověď'}</b> <span>${ok ? `V tomhle tahu máš o 1 lucernu víc${atk ? `, tvoji tvorové na poli mají útok o ${atk} vyšší` : ''} a platí bonusy za správnou odpověď na tvých kartách.` : 'V tomhle tahu nemáš lucernu navíc a bonusy za správnou odpověď neplatí.'}</span></div>`;
            return `
            <div class="du-sheet du-sheet-q" data-du="otazka" data-duel-q="${esc(`${data.topic}:${data.id}`)}" role="dialog" aria-label="Otázka">
                <div class="du-sheet-head"><span class="du-topic-art">${topic.art}</span><div><p class="du-q-okruh">${esc(opt.n)}</p><h2>${esc(data.title)}</h2></div>${timeHtml(R.ANSWER_SECONDS)}</div>
                ${barHtml}
                <div class="du-q-body${data.image ? ' du-q-photo' : ''}${String(data.text || '').length > 190 ? ' du-q-long' : ''}">
                    ${data.image ? `<div class="du-photo" data-du-photo role="img" aria-label="${esc(data.image.label || 'Obrázek k otázce')}"></div>` : data.text ? `<p class="du-q-text">„${esc(data.text)}“</p>` : ''}
                    ${factList(data.clue, 'du-facts-clue')}${factList(data.facts, '')}
                </div>
                <div class="du-answers du-answers-${layoutOf(data.choices)}" data-du="odpovedi">${data.choices.map((c, i) => choiceHtml(c, i, q)).join('')}</div>
                ${done ? verdict : adviceHtml(q, advice)}
            </div>`;
        };
        const waitHtml = (opt) => `
            <div class="du-sheet du-sheet-wait" data-du="otazka" data-duel-wait role="status">
                ${img(`${ART}/mudrlant-otazka.webp`, 'du-sheet-owl')}<p><b>${esc(opt.n)}</b><br>Otázka se načítá</p>
            </div>`;
        // other = jde vybrat jiný okruh (hra proti botovi, 85.46): bez internetu nemají otázku hlavně okruhy s obrázky
        const failHtml = ({ other = false } = {}) => `
            <div class="du-sheet du-sheet-wait" data-duel-fail role="alert">
                ${img(`${ART}/mudrlant-otazka.webp`, 'du-sheet-owl')}<p><b>Otázka se nenačetla</b><br>Zkontroluj připojení k internetu a zkus to znovu${other ? ', nebo si vyber jiný okruh' : ''}.</p>
                <button type="button" class="du-btn" data-duel-act="question-retry">Zkusit znovu</button>${other ? '<button type="button" class="du-btn" data-duel-act="question-other">Vybrat jiný okruh</button>' : ''}
            </div>`;

        // Obrázek otázky: aplikace ho umí načíst i mimo Commons cache (PhotoBlob), sem dá pozadí prvku
        const attachImage = (rootEl, data) => {
            const el = rootEl && rootEl.querySelector('[data-du-photo]');
            if (el && data.image && ctx.showImage) ctx.showImage(el, data.image.url, () => { if (!el.childElementCount) el.innerHTML = '<p>Obrázek se nenačetl. Zkontroluj připojení k internetu.</p>'; });
        };
        // Čas: číslo a pruh (jen transform). left a total v milisekundách, paused = čas stojí (parťák přemýšlí)
        const tick = (rootEl, left, total, paused = false) => {
            if (!rootEl) return 0;
            const sec = secondsLeft(left);
            const time = rootEl.querySelector('[data-du-time]');
            const bar = rootEl.querySelector('[data-du-bar]');
            if (time) {
                const b = time.firstElementChild;
                if (b.textContent !== String(sec)) b.textContent = String(sec);
                time.dataset.low = sec <= 5 ? '1' : '';
                time.dataset.paused = paused ? '1' : '';
            }
            if (bar) bar.style.setProperty('--p', String(Math.max(0, Math.min(1, left / total))));
            return sec;
        };
        return { topicsHtml, questionHtml, waitHtml, failHtml, attachImage, tick };
    };

    return { secondsLeft, reasonOf, layoutOf, adviceFor, MARK_TEXT, create };
});
