// Řetězovka: výsledek s celým řetězem, okno článku, okno s cestou, okno „odkud jdeme“ a pořadí dne. Doplněk chain-ui.js (stejný vzhled
// „Mudrlantova kovárna“, třídy ret-* v src/input.css), pravidla a ovladač jsou v chain.js. Jen HTML bez stavu a bez DOMu.
// Popis: docs/sovicka/142-retezovka-vzhled.md, testy: tests/chain.test.js, tests/e2e-chain.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantChainVysledekUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // ctx = { ui (chain-ui.js), ART, LINKS, KIND_LABEL, formatDay, pointsWord, linksWord, playersWord, summaryOf, poseFor, triangle, iconFor, Medaile }
    const create = (ctx) => {
        const { ui, ART, LINKS, KIND_LABEL, formatDay, pointsWord, linksWord, playersWord, summaryOf, poseFor, triangle, Medaile } = ctx;
        const { esc, icon, PRIMARY, SECONDARY, linkHtml, stripStates, attemptStrip, sceneHtml } = ui;
        const kindLabel = (kind) => KIND_LABEL[kind] || '';
        const saved = (row) => (row && row.extra ? 'Záchrana navíc' : 'Záchrana');

        const triedRow = (trial, k) => (trial ? trial.results.find(row => row.k === k) || null : null);
        const ofWord = (n) => ([2, 3, 4, 6, 7].includes(n) ? 'ze' : 'z');

        // Celý řetěz pod sebou: začátek, pak ke každému článku věta, čím je spojený s předchozím (starší řetězy bez vět mají otázku), jméno,
        // druh a body. count = kolik článků ukázat (cesta ve hře jen dosavadní), tap = řádky otevírají okno článku,
        // trial = dohrání nanečisto (chain-nanecisto.js): u článků za přetržením jen drobná poznámka, stav článku se nemění
        const rowsHtml = (attempt, { count = LINKS, tap = true, trial = null } = {}) => {
            const states = stripStates(attempt, { phase: 'result' });
            const rows = attempt.chain.questions.slice(0, count).map((question, i) => {
                const k = i + 1;
                const row = attempt.results.find(entry => entry.k === k);
                const state = row ? states[i] : 'todo';
                const tried = row ? null : triedRow(trial, k);
                const mark = state === 'done' ? (attempt.practice ? '' : pointsWord(row.points)) : state === 'rescued' ? saved(row) : state === 'broken' ? 'přetrženo' : '';
                const label = `${k}. článek: ${question.to.name}${state === 'broken' ? ', tady se řetěz přetrhl' : state === 'todo' ? `, nedohráno${tried ? `, nanečisto ${tried.correct ? 'správně' : 'vedle'}` : ''}` : state === 'rescued' ? `, ${saved(row)}` : attempt.practice ? '' : `, ${pointsWord(row.points)}`}`;
                const inner = `<span class="ret-krok-spoj">${esc(question.explain || question.text)}</span>
                    <span class="ret-krok-vec"><span class="ret-clanek ret-${state === 'todo' ? 'zbyva' : state}" aria-hidden="true">${linkHtml(state === 'todo' ? 'done' : state, k, question.to.kind)}</span>
                        <span class="min-w-0 flex-1"><b class="ret-krok-jmeno">${esc(question.to.name)}</b><span class="ret-krok-druh">${esc(kindLabel(question.to.kind))}</span></span>
                        ${mark ? `<span class="ret-krok-body ret-krok-body-${state}">${esc(mark)}</span>` : tried ? `<span data-chain-tried="${tried.correct ? 'right' : 'wrong'}" class="ret-krok-body ret-krok-body-zkus">${icon(tried.correct ? 'check' : 'x', 'h-3.5 w-3.5')} nanečisto</span>` : ''}</span>`;
                return `<li class="ret-krok ret-krok-${state}" data-k="${k}">${tap ? `<button type="button" data-action="chain-step" data-k="${k}" aria-label="${esc(label)}" class="ret-krok-tlacitko">${inner}</button>` : `<div class="ret-krok-tlacitko">${inner}</div>`}</li>`;
            });
            const { start } = attempt.chain;
            return `<ol data-chain-rows class="ret-kroky">
                <li class="ret-krok ret-krok-start"><div class="ret-krok-tlacitko"><span class="ret-krok-vec"><span class="ret-hak" aria-hidden="true">${icon(ctx.iconFor(start.kind), 'ret-ikona')}</span><span class="min-w-0 flex-1"><b class="ret-krok-jmeno">${esc(start.name)}</b><span class="ret-krok-druh">${esc([kindLabel(start.kind), 'začátek řetězu'].filter(Boolean).join(', '))}</span></span></span></div></li>
                ${rows.join('')}
            </ol>`;
        };

        // Pořadí dne: stats = null (načítá se), false (nedostupné), { players, full_pct, best, me } – podrobné pořadí v okně (chain-ranking).
        // archive = minulý den z archivu: jen jak hráli ostatní (výsledek z archivu se do pořadí nepočítá)
        const statsHtml = ({ stats, guest, canLogin, archive = false }) => {
            const quiet = (text, attrs = '') => `<p${attrs} class="ret-poradi-text">${text}</p>`;
            let body;
            if (guest) {
                body = `${quiet(canLogin ? (archive ? 'Po přihlášení uvidíš, jak ten den hráli ostatní.' : 'Po přihlášení uvidíš své pořadí dne a kolik hráčů dalo celý řetěz.') : 'Pořadí dne je jen pro přihlášené hráče.')}${canLogin ? `<button type="button" data-action="chain-login" class="${SECONDARY} min-h-[2.5rem] shrink-0 !px-3">${icon('log-in')} Přihlásit se</button>` : ''}`;
            } else if (stats === null || stats === undefined) body = quiet('Načítám pořadí dne');
            else if (stats === false) body = quiet('Pořadí dne teď není k dispozici.');
            else if (archive && !stats.players) body = quiet('Ten den nikdo z hráčů nehrál.', ' data-chain-community');
            else {
                const me = stats.me && stats.me.rank ? `<b>${stats.me.rank}. místo</b> z ${stats.players}` : `<b>${esc(playersWord(stats.players))}</b>`;
                body = `${quiet(`${me} · celý řetěz dalo ${stats.full_pct} % · nejlepší ${esc(pointsWord(stats.best))}`, ' data-chain-community')}
                    <button type="button" data-action="chain-ranking" class="${SECONDARY} min-h-[2.5rem] shrink-0 !px-3">${icon('list-ordered')} Pořadí</button>`;
            }
            return `<section id="chain-stats" class="ret-poradi" aria-label="Pořadí dne">${icon('trophy', 'ret-poradi-znak h-5 w-5')}${body}</section>`;
        };

        // Dohrání nanečisto je jen poznámka u řetězu, nahoře zůstává platný výsledek
        const trialNote = (trial) => {
            const total = trial ? trial.results.length : 0;
            return total ? `<p data-chain-trial-note class="ret-cely-pozn"><b>Nanečisto správně ${trial.results.filter(row => row.correct).length} ${ofWord(total)} ${total}</b>, do výsledku se to nepočítá.</p>` : '';
        };
        // Výsledek: view = { attempt, practice, xp, stats, guest, canLogin, pending (výsledek čeká na odeslání), streak,
        // trial (dohrání nanečisto, jen poznámka) }
        const resultHtml = (view, h) => {
            const { attempt } = view;
            const summary = summaryOf(attempt);
            const kicker = view.practice ? 'Cvičná řetězovka' : attempt.archive ? `Archiv · ${formatDay(attempt.day)}` : `Řetězovka dne · ${formatDay(attempt.day)}`;
            const headline = view.practice ? `${summary.links} ze ${LINKS} článků` : pointsWord(summary.score);
            const rescues = summary.rescued ? (summary.extra ? ', dvě Záchrany' : ', jedna Záchrana') : '';
            const detail = view.practice ? (summary.full ? 'Celý řetěz drží!' : 'Řetěz se přetrhl') : `${summary.full ? 'Celý řetěz' : `${summary.links} ze ${LINKS} článků`}${rescues}`;
            const share = (action, name, label) => `<button type="button" data-action="${action}" aria-label="${label}" title="${label}" class="ret-sdilet">${icon(name, 'h-[1.15rem] w-[1.15rem]')}</button>`;
            const owl = summary.full ? ART.full : summary.links >= 3 ? `sova-${poseFor(summary)}` : ART.broken;
            return `
            <div id="chain-result" data-chain-full="${summary.full}" class="fade-in ret-vysledek bg-slate-50 dark:bg-slate-900">
                <section class="ret-kovarna ret-vysledek-hlava">
                    ${sceneHtml(h, { owl, link: summary.full ? 'celem' : 'prasknuty', cls: 'ret-scena-mala' })}
                    <div class="ret-vysledek-text">
                        <p class="ret-kdy">${esc(kicker)}</p>
                        <h1 data-chain-score class="ret-skore${view.practice ? ' ret-skore-cvicna' : ''}">${esc(headline)}</h1>
                        <p data-chain-detail class="ret-podtitul">${esc(detail)}</p>
                        ${view.streak > 1 ? `<p data-chain-streak class="ret-serie"><img src="icons/topics/serie.webp" alt="" class="h-5 w-5 object-contain"> ${esc(ui.streakText(view.streak))}</p>` : ''}
                    </div>
                    ${view.practice || attempt.archive ? '' : `<div class="ret-sdileni">${share('chain-share', 'share-2', 'Sdílet výsledek')}${share('chain-share-image', 'image', 'Sdílet obrázek')}</div>`}
                    <div data-chain-strip class="ret-vysledek-pas">${attemptStrip(attempt, { phase: 'result' })}</div>
                    ${view.xp ? `<div class="ret-xp">${h.xpLine(view.xp)}</div>` : ''}
                    ${attempt.archive && view.xp && view.xp.note ? `<p data-archiv-note class="ret-pozn">${esc(view.xp.note)}</p>` : ''}
                    ${view.pending ? '<p class="ret-pozn">Výsledek čeká na odeslání, zkusím to znovu.</p>' : ''}
                </section>
                ${view.practice ? '' : statsHtml({ ...view, archive: Boolean(attempt.archive) })}
                <section class="ret-karta ret-cely" aria-label="Celý řetěz">
                    <h2 class="ret-cely-nadpis">Jak na sebe články navazují</h2>
                    ${trialNote(view.trial)}
                    ${rowsHtml(attempt, { trial: view.trial })}
                </section>
                <div class="ret-dole">
                    ${attempt.archive ? `<button type="button" data-action="archiv-back" data-archiv-day="${esc(attempt.day)}" class="${SECONDARY} min-h-[3rem]">${icon('calendar-range')} Archiv</button>`
                        : `<button type="button" data-action="chain-practice" class="${SECONDARY} min-h-[3rem]">${icon('repeat')} ${view.practice ? 'Další cvičná' : 'Cvičná řetězovka'}</button>`}
                    <button type="button" data-action="chain-home" class="${PRIMARY.replace('px-4 py-3 text-base', 'min-h-[3rem] px-2 py-2 text-sm')}">${icon('house')} Zpět domů</button>
                </div>
            </div>`;
        };

        // Okno článku (klepnutí na řádek výsledku): otázka, možnosti s vyznačenou odpovědí, věta o spojení a jak článek dopadl.
        // Zavírá se křížkem v nadpisu okna
        const stepHtml = (attempt, k, trial = null) => {
            const question = attempt.chain.questions[k - 1];
            const row = attempt.results.find(entry => entry.k === k);
            if (!question) return '';
            const correct = question.options[question.answer];
            const pending = attempt.pending && attempt.pending.k === k ? attempt.pending.chosen : '';
            const tried = row ? null : triedRow(trial, k);
            const chosen = row && !row.rescued ? row.chosen : tried ? tried.chosen : pending;
            const option = (item) => {
                const state = item.id === correct.id ? 'right' : chosen && item.id === chosen ? 'wrong' : 'dim';
                return `<li class="ret-radek-moznost chain-${state}">${state === 'dim' ? '' : `<span class="ret-moznost-znak" aria-hidden="true">${icon(state === 'right' ? 'check' : 'x', 'h-4 w-4')}</span>`}<span class="ret-moznost-text">${esc(item.name)}</span>${state === 'dim' ? '' : `<span class="sr-only">, ${state === 'right' ? 'správná odpověď' : 'tvoje odpověď, špatně'}</span>`}</li>`;
            };
            const verdict = tried ? `Nanečisto ${tried.correct ? 'správně' : 'vedle'}, do výsledku se to nepočítá.` : !row ? 'Na tenhle článek už nedošlo.' : row.rescued ? (row.correct ? `Zachránila ho ${saved(row)}, takže je bez bodů.` : `${saved(row)} nevyšla, tady se řetěz přetrhl.`)
                : row.correct ? (attempt.practice ? 'Správně, článek drží.' : `Správně, ${pointsWord(row.points)}.`) : 'Tady se řetěz přetrhl.';
            const tone = !row ? 'zbyva' : row.correct ? (row.rescued ? 'rescued' : 'done') : 'broken';
            return `
            <div data-chain-step="${k}" class="ret-okno">
                <p class="ret-okno-od">Od: <b>${esc(question.from.name)}</b></p>
                <p class="ret-otazka-text">${esc(question.text)}</p>
                <ul class="ret-okno-moznosti">${question.options.map(option).join('')}</ul>
                ${question.explain ? `<p data-chain-explain class="ret-okno-veta">${esc(question.explain)}</p>` : ''}
                <p class="ret-okno-verdikt ret-okno-verdikt-${tone}">${esc(verdict)}</p>
            </div>`;
        };
        // Okno s cestou (klepnutí na řetěz ve hře): od začátku k místu, odkud se jde dál
        const pathHtml = (attempt, trial = null) => {
            const links = trial ? trial.from - 1 + trial.results.length : summaryOf(attempt).links;
            return `<div data-chain-path class="ret-okno">${links ? '' : '<p class="ret-okno-od">Tady řetěz začíná. Každá správná odpověď přidá další článek.</p>'}${rowsHtml(attempt, { count: links, tap: false, trial })}</div>`;
        };
        // Okno s krátkým úvodem o tom, odkud jdeme (Wikipedie, zakryté odpovědi)
        const aboutHtml = (from, text) => `<div data-chain-about class="ret-okno"><p class="ret-okno-od">${icon(ctx.iconFor(from.kind))} ${esc(kindLabel(from.kind))}</p><p data-chain-intro class="ret-okno-text">${esc(text)}</p><p class="ret-okno-zdroj">Úvod z Wikipedie. Co by napovědělo odpověď, je zakryté.</p></div>`;

        // Okno s pořadím dne (nejlepší hráči a moje místo, 1. až 3. místo s medailí z medaile.js)
        const rankingHtml = (stats, h) => {
            if (!stats || !Array.isArray(stats.top)) return '<p class="text-sm font-semibold text-slate-500 dark:text-slate-400">Pořadí se nepodařilo načíst.</p>';
            const mini = (entry) => `<span class="ret-mini" aria-hidden="true">${Array.from({ length: LINKS }, (_, i) => `<span${i < (entry.links || 0) ? ' class="ret-mini-ma"' : ''}></span>`).join('')}</span>`;
            const row = (entry) => { const lost = Math.max(0, triangle(entry.links || 0) - (entry.score || 0)); return `<li data-chain-row="${esc(entry.id)}" class="ret-hrac${entry.me ? ' ret-hrac-ja' : ''}"><span class="w-6 shrink-0 text-center text-[12px] font-black text-slate-500 dark:text-slate-400">${Medaile ? Medaile.html(entry.rank, { me: entry.me }) : `${entry.rank}.`}</span>${h.avatarHtml ? h.avatarHtml(entry, 'h-8 w-8 text-sm', !entry.me) : ''}<span class="flex min-w-0 flex-1 flex-col gap-0.5"><span data-player-name class="wrap-anywhere text-[13.5px] font-bold leading-tight text-slate-800 dark:text-slate-100">${esc(entry.display_name || 'Hráč')}${entry.me ? ' (ty)' : ''}</span>${mini(entry)}<span data-chain-links class="wrap-anywhere text-[11.5px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${esc(`${linksWord(entry.links)} z ${LINKS}`)}${lost > 0 ? ' · se Záchranou' : ''}</span></span><span class="ret-hrac-body">${esc(pointsWord(entry.score))}</span></li>`; };
            const mine = stats.me && stats.me.rank && !stats.top.some(entry => entry.me) ? `<li aria-hidden="true" class="text-center text-sm font-black leading-none text-slate-400">⋯</li>${row({ ...stats.me, ...(h.meRow || {}), me: true })}` : '';
            return `
            <div data-chain-ranking class="flex flex-col gap-2">
                <p class="text-[13px] font-semibold text-slate-600 dark:text-slate-300">${esc(playersWord(stats.players))} · celý řetěz ${stats.full_pct} % · nejlepší ${esc(pointsWord(stats.best))}</p>
                ${stats.top.length ? `<ol class="flex flex-col gap-1.5">${stats.top.map(row).join('')}${mine}</ol>` : '<p class="text-sm font-semibold text-slate-500 dark:text-slate-400">Zatím nikdo nedohrál.</p>'}
            </div>`;
        };

        return { rowsHtml, statsHtml, resultHtml, stepHtml, pathHtml, aboutHtml, rankingHtml };
    };
    return { create };
});
