// Řetězovka: obrazovky „Mudrlantova kovárna“ (úvod, skládání řetězu, hra se všemi stavy otázky). Výsledek, okno článku, cesta a pořadí dne
// jsou v chain-vysledek-ui.js, pravidla, generátor a ovladač v chain.js. Jen HTML bez stavu a bez DOMu; vzhled je v src/input.css (oddíl
// „Řetězovka: Mudrlantova kovárna“, třídy ret-*). Popis: docs/sovicka/142-retezovka-vzhled.md, testy: tests/chain.test.js, tests/e2e-chain.test.js.
//
// Řetěz (stripHtml) jsou malované články provlečené do sebe, stav řekne barva: 'done' zlatý, 'rescued' tyrkysový, 'broken' prasklý, 'current'
// rozžhavený, 'todo' tmavé železo, při dohrání nanečisto (chain-nanecisto.js) 'trial-right' ocelový a 'trial-wrong' ocelový prasklý. Kolikátý
// článek je na řadě, říká text nad řetězem. Jeden článek u řádků cesty a pravidel (linkHtml) je kreslený zepředu (RING) s ikonou uvnitř.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantChainUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // ctx = { ART, LINKS, MAX_SCORE, formatDay, pointsWord, summaryOf, nextLink, iconFor }
    const create = (ctx) => {
        const { ART, LINKS, MAX_SCORE, formatDay, pointsWord, summaryOf, nextLink, iconFor } = ctx;
        const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
        const PRIMARY = 'flex w-full items-center justify-center gap-2 rounded-2xl btn-3d bg-brand-700 px-4 py-3 text-base font-black text-white disabled:opacity-50';
        const SECONDARY = 'flex min-w-0 items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-2 py-2.5 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100';
        const EXTRA_ICON = 'shield-plus';
        const icon = (name, cls = 'h-4 w-4') => `<i data-lucide="${name}" class="${cls} shrink-0"></i>`;

        // --- Řetěz ---
        // Článek zepředu: tmavý obrys, tělo, stín dole a odlesk nahoře (barvy podle stavu jsou v CSS). Prasklý má mezeru vpravo nahoře.
        const RING = '<svg class="ret-ring" viewBox="0 0 52 42" aria-hidden="true" focusable="false"><path class="ret-ring-obrys" d="M20.5 6.5h11a14.5 14.5 0 0 1 0 29h-11a14.5 14.5 0 0 1 0-29z"/><path class="ret-ring-telo" d="M20.5 6.5h11a14.5 14.5 0 0 1 0 29h-11a14.5 14.5 0 0 1 0-29z"/><path class="ret-ring-stin" d="M7.6 27.4a14.5 14.5 0 0 0 12.9 8.1h11a14.5 14.5 0 0 0 12.9-8.1"/><path class="ret-ring-lesk" d="M9 14.6a13.4 13.4 0 0 1 11.5-6.9h8"/></svg>';
        const RING_BROKEN = '<svg class="ret-ring" viewBox="0 0 52 42" aria-hidden="true" focusable="false"><path class="ret-ring-obrys" d="M30 7.5h-9.5a13.5 13.5 0 0 0 0 28h11a14 14 0 0 0 12.4-8.2"/><path class="ret-ring-telo" d="M30 7.5h-9.5a13.5 13.5 0 0 0 0 28h11a14 14 0 0 0 12.4-8.2"/><path class="ret-ring-lesk" d="M9.4 15.4a12.6 12.6 0 0 1 11.1-6.7h7"/><path class="ret-ring-jiskra" d="M36.5 11.5l3.2-7.5M41.5 15.5l7-5M44 20.5l6.5-.6"/></svg>';
        const linkInner = (state, n, kind) => {
            if (kind === null) return '';
            if (state === 'done' || state === 'rescued' || state === 'trial-right') return icon(iconFor(kind), 'ret-ikona');
            if (state === 'broken' || state === 'trial-wrong') return icon('x', 'ret-ikona');
            return `<span class="ret-cislo">${n}</span>`;
        };
        // Jeden článek, kind null = bez ikony (řádky výsledku a cesty mají stejný jako pás nahoře)
        const linkHtml = (state, n, kind) => `${state === 'broken' ? RING_BROKEN : RING}<span class="ret-stred">${linkInner(state, n, kind)}</span>${state === 'rescued' ? `<span class="ret-stitek">${icon('shield-check', 'ret-stitek-ikona')}</span>` : ''}`;
        // Celý řetěz: malované články opravdu provlečené do sebe (přání uživatele 27. 12. 2026, původní zlatý řetěz se vrátil). Liché články
        // mají velký otvor (icons/retez/celem), sudé jsou tenké články z boku (bokem), které otvory sousedů procházejí. Kreslí se tenké, přes
        // ně velké a nakonec ještě jednou bližší (spodní) polovina každého tenkého, takže horní hrana vede za obručí a spodní před ní.
        // Prasklý článek je stejně velký a provlečený jako ostatní (hlášení hráče 27. 12. 2026): velký prasknuty (jiskry a úlomky přesahují
        // vpravo, proto dx), tenký bokem-prasknuty je přelomený uprostřed. Ostatní stavy obarví CSS. Obrázky vyrábí scripts/chain-links.py z branding/ikony/clanek*.png.
        // fresh = index článku, který právě zacvakl
        const PITCH = 25; // vzdálenost středů sousedních článků
        const PAINTED = {
            ring: { href: 'icons/retez/celem.webp', w: 40, h: 40 * 102 / 160 }, bar: { href: 'icons/retez/bokem.webp', w: 44, h: 44 / 5 },
            broken: { href: 'icons/retez/prasknuty.webp', w: 40 * 187 / 160, h: 40 * 98 / 160, dx: 20 * 27 / 160 }, brokenBar: { href: 'icons/retez/bokem-prasknuty.webp', w: 44, h: 44 * 87 / 176 }
        };
        const stripHtml = (states, { fresh = -1, label = '', cls = '' } = {}) => {
            const near = `ret-blize-${fresh + 1}-${states.join('-')}`; // výřez bližší poloviny (stejný řetěz = stejný výřez)
            const width = 12 + (states.length - 1) * PITCH + PAINTED.ring.w;
            const image = (art, cx, more = '') => `<image href="${art.href}" x="${(cx + (art.dx || 0) - art.w / 2).toFixed(2)}" y="${(16 - art.h / 2).toFixed(2)}" width="${art.w}" height="${art.h.toFixed(2)}" preserveAspectRatio="none"${more}/>`;
            const bars = [], rings = [], fronts = [];
            states.forEach((state, i) => {
                const cx = 6 + PAINTED.ring.w / 2 + i * PITCH;
                const bar = i % 2 === 1;
                const broken = state === 'broken' || state === 'trial-wrong';
                const group = (art, more = '') => `<g class="ret-oko ret-oko-${state}${i === fresh ? ' ret-novy' : ''}" data-link="${i + 1}" data-state="${state}">${image(art, cx, more)}</g>`;
                if (!bar) rings.push(group(broken ? PAINTED.broken : PAINTED.ring));
                else {
                    const art = broken ? PAINTED.brokenBar : PAINTED.bar;
                    bars.push(group(art));
                    fronts.push(`<g class="ret-oko ret-oko-${state}${i === fresh ? ' ret-novy' : ''}" data-front="${i + 1}">${image(art, cx, ` clip-path="url(#${near})"`)}</g>`);
                }
            });
            return `<svg class="ret-rada${cls ? ` ${cls}` : ''}" viewBox="0 0 ${width} 32"${label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"'} focusable="false"><defs><clipPath id="${near}"><rect x="0" y="16" width="${width}" height="16"/></clipPath></defs>${bars.join('')}${rings.join('')}${fronts.join('')}</svg>`;
        };
        const stripStates = (attempt, { phase = 'ask' } = {}) => Array.from({ length: LINKS }, (_, i) => {
            const row = attempt.results.find(entry => entry.k === i + 1);
            if (row) return row.correct ? (row.rescued ? 'rescued' : 'done') : 'broken';
            if (attempt.pending && attempt.pending.k === i + 1 && phase !== 'ask' && phase !== 'right') return 'broken';
            return !attempt.done && nextLink(attempt) === i + 1 ? (phase === 'right' ? 'todo' : 'current') : 'todo';
        });
        const stripLabel = (attempt) => {
            const summary = summaryOf(attempt);
            return `Řetěz: ${summary.links} z ${LINKS} článků${attempt.results.some(row => !row.correct) ? ', přetržený' : ''}`;
        };
        const attemptStrip = (attempt, options = {}) => stripHtml(stripStates(attempt, options), { label: stripLabel(attempt), ...options });

        // --- Scéna kovárny: zeď a výheň (CSS), sova za kovadlinou, na kovadlině článek (obrázek icons/retez) ---
        const KOV = 'M4 9c20 2 34 3 44 3V6h112c5 0 9 3 9 8v7c0 5-3 8-9 8h-22c-13 0-20 7-20 17v3c0 7 5 10 14 11 4 0 6 3 6 6v4H40v-4c0-3 2-5 6-6 9-1 14-4 14-11v-3C60 33 38 30 26 25 15 20 7 15 4 9z';
        const ANVIL = `<svg class="ret-kovadlina" viewBox="0 0 176 92" aria-hidden="true" focusable="false"><defs><clipPath id="ret-kov-tvar"><path d="${KOV}"/></clipPath></defs><path class="ret-spalek" d="M50 68h78l6 24H44z"/><path class="ret-spalek-lem" d="M47.5 78h83"/><path class="ret-kov-obrys" d="${KOV}"/><g clip-path="url(#ret-kov-tvar)"><path class="ret-kov-stin" d="${KOV}"/><path class="ret-kov" d="${KOV}" transform="translate(-6 -6)"/><path class="ret-kov-hrana" d="M2 6h168v6H50C34 12 18 11 2 9z"/></g></svg>`;
        const sceneHtml = (h, { owl = ART.intro, link = 'celem', cls = '' } = {}) => `<div class="ret-scena${cls ? ` ${cls}` : ''}" aria-hidden="true"><span class="ret-vyhen"></span>${h.uiArt(owl, 'ret-sova')}${ANVIL}<img src="icons/retez/${link}.webp" alt="" class="ret-zhavy ret-zhavy-${link}"></div>`;

        // --- Úvod: scéna, dnešní stav, tři řádky pravidel, jedno hlavní tlačítko, cvičná řetězovka a minulé dny ---
        // view = { day, status ('new' | 'progress' | 'done'), step, summary, rank, streak, attempt (rozehraný nebo dohraný), archive (jde otevřít) }
        const rule = (glyph, text) => `<li class="ret-pravidlo"><span class="ret-pravidlo-znak" aria-hidden="true">${glyph}</span><span>${text}</span></li>`;
        const small = (state, inner) => `<span class="ret-clanek ret-${state} ret-maly">${RING}<span class="ret-stred">${inner}</span></span>`;
        // note = dovětek pod pravidly (cvičná řetězovka)
        const rulesHtml = (note = '') => `<ul data-chain-rules class="ret-pravidla">
                    ${rule(small('done', icon('check', 'ret-ikona')), `Řetěz má ${LINKS} článků. U každého vybíráš ze čtyř možností a čas neběží.`)}
                    ${rule(small('current', `<span class="ret-cislo">${LINKS}</span>`), `Článek dá tolik bodů, kolikátý je. Celý řetěz jich má\u00a0${MAX_SCORE}.`)}
                    ${rule(small('rescued', icon('shield-check', 'ret-ikona')), 'Chyba řetěz přetrhne. Jednou tě podrží Záchrana: jiná otázka, ale bez bodů.')}
                </ul>${note ? `<p class="mt-2.5 text-[13.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(note)}</p>` : ''}`;
        const introHtml = ({ day, status = 'new', step = 1, summary = null, rank = null, streak = 0, attempt = null, archive = false }, h) => {
            const states = attempt ? stripStates(attempt, { phase: status === 'done' ? 'result' : 'ask' }) : Array.from({ length: LINKS }, (_, i) => (status !== 'done' || !summary ? (i ? 'todo' : 'current') : i < summary.links ? 'done' : i === summary.links ? 'broken' : 'todo'));
            const state = status === 'done' && summary ? `<b>${esc(pointsWord(summary.score))}</b> · ${summary.links} ze ${LINKS} článků${rank ? ` · ${rank}. místo` : ''}`
                : status === 'progress' ? `<b>Rozehráno</b> · na řadě je článek ${step} ze ${LINKS}` : `<b>Dnes ještě nehráno</b> · stejný řetěz pro všechny`;
            const action = status === 'done' ? ['list-ordered', 'Ukázat výsledek'] : status === 'progress' ? ['play', 'Hrát dál'] : ['play', 'Začít řetěz'];
            return `
            <div id="chain-intro" data-chain-status="${status}" class="fade-in flex min-h-full w-full flex-col gap-2.5 bg-slate-50 p-3 short:gap-2 dark:bg-slate-900">
                <section class="ret-kovarna ret-uvod" aria-labelledby="chain-intro-title">
                    ${sceneHtml(h)}
                    <div class="ret-uvod-text">
                        <p class="ret-kdy">${esc(formatDay(day, true))}</p>
                        <h1 id="chain-intro-title" class="ret-nadpis">Řetězovka dne</h1>
                        <p class="ret-podtitul">Odpověď je začátkem další otázky</p>
                        ${streak > 1 ? `<p data-chain-streak class="ret-serie"><img src="icons/topics/serie.webp" alt="" class="h-5 w-5 object-contain"> ${esc(streakText(streak))}</p>` : ''}
                    </div>
                    ${stripHtml(states, { label: attempt ? stripLabel(attempt) : `Řetěz: ${LINKS} článků` })}
                    <p data-chain-today class="ret-dnes-stav">${state}</p>
                </section>
                ${rulesHtml()}
                <div class="mt-auto flex flex-col gap-2 pt-1">
                    <button type="button" data-action="${status === 'done' ? 'chain-result' : 'chain-start'}" class="${PRIMARY}">${icon(action[0], 'h-5 w-5')} ${action[1]}</button>
                    <div class="grid ${archive ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                        <button type="button" data-action="chain-practice" class="${SECONDARY} min-h-[2.75rem]">${icon('repeat')} Cvičná řetězovka</button>
                        ${archive ? `<button type="button" data-action="archiv-open" data-archiv-game="chain" class="${SECONDARY} min-h-[2.75rem]">${icon('calendar-range')} Minulé dny</button>` : ''}
                    </div>
                </div>
            </div>`;
        };
        const streakText = (count) => `${count} ${count >= 2 && count <= 4 ? 'dny' : 'dní'} v řadě`;

        // Skládání řetězu (data témat a výpočet): články se postupně rozžhaví
        const loadingHtml = (h, text = 'Skládám dnešní řetěz') => `
            <div id="chain-loading" class="flex min-h-full w-full flex-col items-center justify-center gap-3 bg-slate-50 p-3 dark:bg-slate-900">
                <div class="ret-kovarna ret-skladam w-full">
                    ${sceneHtml(h)}
                    ${stripHtml(Array.from({ length: LINKS }, () => 'done'), { cls: 'ret-rada-nacitani' })}
                </div>
                <p role="status" class="text-sm font-bold text-slate-600 dark:text-slate-300">${esc(text)}</p>
            </div>`;

        // --- Hra ---
        // view = { practice, attempt, ask (otázka na obrazovce: { k, question, rescue }), phase ('ask' | 'right' | 'decide' | 'broken'),
        // marks { chosen, right, reveal } (po odpovědi: zvolená možnost, jestli byla správná, a správná možnost, když ji jde ukázat),
        // fresh (index článku, který zacvakl), subject { image, text } (fotka a úvod předchozí odpovědi), extraReady (hráč má pomůcku Záchrana navíc a jde ji použít),
        // offer (po přetržení se nabídne dohrání nanečisto), trial (dohrává se nanečisto: { states, done }, fáze 'ask' | 'right' | 'miss') }
        const sourceOf = (view) => (view.ask ? view.ask.rescue || view.ask.question : null);
        const isExtra = (view) => Boolean(view.attempt.pending && view.attempt.pending.extra);

        // Horní pás: kolikátý článek, body, celý řetěz; klepnutí na řetěz otevře cestu od začátku
        const headHtml = (view) => {
            const { attempt, ask, phase } = view;
            const summary = summaryOf(attempt);
            const k = ask ? ask.k : Math.min(LINKS, summary.links + 1);
            const rescue = Boolean(ask && ask.rescue);
            const { trial } = view;
            const worth = trial ? (phase === 'right' ? 'správně' : phase === 'miss' ? 'vedle' : '') : phase === 'right' ? (rescue ? 'zachráněný' : 'drží') : phase === 'broken' ? 'přetržený' : phase === 'decide' ? 'praská'
                : rescue ? (isExtra(view) ? 'Záchrana navíc' : view.practice ? 'Záchrana' : 'Záchrana, bez bodů') : view.practice ? '' : `za ${pointsWord(k)}`;
            return `
                <header class="ret-kovarna ret-hlava">
                    <div class="ret-hlava-radek">
                        <p data-chain-place class="ret-misto">Článek ${k} <span class="ret-misto-z">ze ${LINKS}</span>${worth ? ` <span data-chain-worth class="ret-za${rescue ? ' ret-za-zachrana' : ''}${phase === 'broken' || phase === 'decide' || phase === 'miss' ? ' ret-za-praska' : ''}">${esc(worth)}</span>` : ''}</p>
                        ${trial ? '<p data-chain-status class="ret-plaketa ret-plaketa-zkus">Nanečisto</p>' : view.practice ? '<p data-chain-status class="ret-plaketa ret-plaketa-cvicna">Cvičná</p>' : `<p data-chain-status class="ret-plaketa${phase === 'right' && !rescue ? ' ret-plaketa-nova' : ''}"><span class="sr-only">Zatím </span>${esc(pointsWord(summary.score))}</p>`}
                    </div>
                    <button type="button" data-action="chain-path" data-chain-strip class="ret-pas" aria-label="${esc(`${stripLabel(attempt)}${trial ? ', dohráváš nanečisto' : ''}. Zobrazit celou cestu`)}">${trial ? stripHtml(trial.states, { fresh: view.fresh ?? -1 }) : attemptStrip(attempt, { phase, fresh: view.fresh ?? -1, label: '' })}</button>
                </header>`;
        };

        // Zpráva v horní části karty po odpovědi (místo „Jdeme od“): co se stalo a čím spolu věci souvisejí
        const messageOf = (view) => {
            const { attempt, ask, phase, practice } = view;
            const source = sourceOf(view);
            const explain = source && source.explain ? source.explain : '';
            if (view.trial) {
                if (phase === 'right') return { tone: 'dobre', mark: 'check', title: 'Správně', explain, text: explain ? '' : 'Správná odpověď svítí zeleně.' };
                if (phase === 'miss') return { tone: 'spatne', mark: 'x', title: view.trial.done ? 'Vedle' : 'Vedle, ale jde se dál', explain, text: explain ? '' : 'Správná odpověď svítí zeleně.' };
                return null;
            }
            if (phase === 'right') {
                const title = attempt.done ? 'Celý řetěz drží' : ask.rescue ? 'Zachráněno, řetěz drží' : practice ? 'Správně, článek drží' : `Správně, máš ${pointsWord(ask.k)}`;
                return { tone: 'dobre', mark: ask.rescue ? 'shield-check' : 'check', title, explain, text: explain ? '' : 'Tahle odpověď je začátkem další otázky.' };
            }
            if (phase === 'broken') return { tone: 'spatne', mark: 'x', title: `Řetěz se přetrhl na ${ask.k}. článku`, explain, text: explain ? '' : 'Správná odpověď svítí zeleně.' };
            if (phase === 'decide') {
                const extra = isExtra(view);
                const hidden = !revealable(ask.question);
                return { tone: 'praska', mark: 'x', title: 'Vedle, článek praská', explain: '', decide: true, extra,
                    text: `${extra ? 'Záchrana už je použitá, ale máš Záchranu navíc' : 'Můžeš použít Záchranu'}: dostaneš jinou otázku na stejný článek. Když ji dáš, řetěz drží${practice ? ' dál' : ', jen bez bodů'}.${hidden ? ' Správnou odpověď uvidíš až potom.' : ''}` };
            }
            return null;
        };
        // Správná odpověď se smí ukázat hned po chybě, jen když se Záchrana ptá na jinou (jinak by ji prozradila)
        const revealable = (question) => Boolean(question && question.rescue && !question.rescue.same);
        const messageHtml = (view) => {
            const message = messageOf(view);
            if (!message) return '';
            const attrs = message.decide ? ` data-chain-decide${message.extra ? ' data-chain-decide-extra' : ''}` : view.phase === 'broken' ? ' data-chain-broken' : view.phase === 'miss' ? ' data-chain-miss' : ' data-chain-right';
            return `<div${attrs} role="${view.phase === 'right' ? 'status' : 'alert'}" class="ret-zprava ret-zprava-${message.tone}">
                        <span class="ret-zprava-znak" aria-hidden="true">${icon(message.mark, 'h-5 w-5')}</span>
                        <div class="min-w-0 flex-1">
                            <p class="ret-zprava-titul">${esc(message.title)}</p>
                            ${message.explain ? `<p data-chain-explain class="ret-zprava-text">${esc(message.explain)}</p>` : ''}
                            ${message.text ? `<p class="ret-zprava-text">${esc(message.text)}</p>` : ''}
                        </div>
                    </div>`;
        };
        // Odkud jdeme: malá fotka (bez ní ikona druhu), jméno a knížka s krátkým úvodem z Wikipedie
        const fromHtml = (view) => {
            const { from } = sourceOf(view);
            const subject = view.subject || {};
            const photo = subject.image
                ? `<div class="chain-photo ret-foto"><img data-chain-photo src="${esc(subject.image)}" data-name="${esc(from.name)}" alt="" class="h-full w-full object-cover" decoding="async"></div>`
                : `<div data-chain-kind class="ret-foto ret-foto-druh" aria-hidden="true">${icon(iconFor(from.kind), 'ret-foto-ikona')}</div>`;
            return `<div data-chain-subject class="ret-odkud">${photo}
                        <div class="min-w-0 flex-1"><p class="ret-odkud-kdo">Jdeme od</p><p data-chain-from class="ret-odkud-jmeno">${esc(from.name)}</p></div>
                        ${subject.text ? `<button type="button" data-action="chain-about" class="ret-vic" aria-label="Víc o tom, odkud jdeme" title="Víc o tom, odkud jdeme">${icon('book-open', 'h-5 w-5')}</button>` : ''}
                    </div>`;
        };
        // Karta otázky (vykreslí se i znovu sama, když dorazí fotka a úvod)
        const cardHtml = (view) => {
            const source = sourceOf(view);
            const message = messageHtml(view);
            const long = source && source.text.length > 60;
            return `<section id="chain-question" class="ret-karta${view.ask && view.ask.rescue ? ' ret-karta-zachrana' : view.trial ? ' ret-karta-zkus' : ''}${view.shake ? ' chain-shake' : ''}">
                    ${source ? message || fromHtml(view) : ''}
                    <div class="ret-otazka"><h2 data-chain-text class="ret-otazka-text${long ? ' ret-otazka-dlouha' : ''}">${esc(source ? source.text : '')}</h2></div>
                </section>`;
        };
        // Čtyři možnosti zůstávají i po odpovědi: správná zelená s fajfkou, zvolená špatná červená s křížkem, ostatní ustoupí
        const optionsHtml = (view) => {
            const source = sourceOf(view);
            if (!source) return '';
            const marks = view.marks || null;
            return source.options.map((option, index) => {
                let state = '';
                if (marks) state = option.id === marks.chosen ? (marks.right ? 'right' : 'wrong') : marks.reveal && option.id === marks.reveal ? 'right' : 'dim';
                const note = state === 'right' ? (marks.right ? 'správně, tvoje odpověď' : 'správná odpověď') : state === 'wrong' ? 'tvoje odpověď, špatně' : '';
                return `<button type="button" data-action="chain-choice" data-id="${esc(option.id)}" data-index="${index}"${marks ? ' disabled' : ''}${state ? ` data-chain-mark="${state}"` : ''} class="chain-option ret-moznost btn-3d-light bg-white dark:bg-slate-800${state ? ` chain-${state}` : ''}">${state === 'right' || state === 'wrong' ? `<span class="ret-moznost-znak" aria-hidden="true">${icon(state === 'right' ? 'check' : 'x', 'h-4 w-4')}</span>` : ''}<span class="ret-moznost-text">${esc(option.name)}</span>${note ? `<span class="sr-only">, ${note}</span>` : ''}</button>`;
            }).join('');
        };
        // Spodní pruh: při otázce jak je na tom Záchrana, po odpovědi jedno tlačítko dál, u praskajícího článku Ukončit a Záchrana
        const rescueNote = (view) => {
            const { attempt, ask } = view;
            if (ask && ask.rescue) return { kind: 'now', icon: isExtra(view) ? EXTRA_ICON : 'shield-check', text: 'Uspěješ a řetěz drží dál. Další chyba ho přetrhne.' };
            if (!attempt.rescueUsed) return view.extraReady ? { kind: 'ready', extra: true, icon: 'shield-check', text: 'Podrží tě Záchrana a pak i Záchrana navíc' } : { kind: 'ready', icon: 'shield-check', text: 'Po chybě tě jednou podrží Záchrana' };
            if (view.extraReady) return { kind: 'extra', icon: EXTRA_ICON, text: 'Záchrana je použitá, máš ještě Záchranu navíc' };
            return { kind: 'used', icon: 'zap', text: 'Záchrana je použitá, další chyba řetěz přetrhne' };
        };
        const panelHtml = (view) => {
            const { attempt, ask, phase, practice } = view;
            const toResult = practice ? 'Prohlédnout celý řetěz' : 'Ukázat výsledek';
            const onward = () => `<button type="button" data-action="chain-next" class="${PRIMARY}">Dál na ${ask.k + 1}. článek ${icon('arrow-right', 'h-5 w-5')}</button>`;
            if (view.trial) {
                if (phase !== 'ask') return view.trial.done ? `<button type="button" data-action="chain-result" class="${PRIMARY}">${icon('list-ordered', 'h-5 w-5')} ${toResult}</button>` : onward();
                return `<p data-chain-trial-now class="ret-pojistka ret-pojistka-zkus">${icon('flag', 'h-4 w-4')}<span>Hraješ nanečisto, výsledek se nemění a chyba nevadí</span></p>
                    <button type="button" data-action="chain-result" class="${SECONDARY} ret-ven shrink-0 !px-3">${practice ? 'Celý řetěz' : 'Výsledek'}</button>`;
            }
            if (phase === 'right') {
                return attempt.done ? `<button type="button" data-action="chain-result" class="${PRIMARY}">${icon('trophy', 'h-5 w-5')} ${toResult}</button>` : onward();
            }
            // Výsledek už je zapsaný: dotaz na dohrání nanečisto je jen nabídka, hlavní tlačítko vede na výsledek
            if (phase === 'broken' && view.offer) {
                return `<div data-chain-offer class="ret-nabidka">
                    <p class="ret-dotaz"><b>Chceš dohrát nanečisto?</b> Výsledek se nezmění.</p>
                    <div class="ret-nabidka-volba">
                        <button type="button" data-action="chain-trial" class="${SECONDARY}">${icon('play')} Dohrát nanečisto</button>
                        <button type="button" data-action="chain-result" class="${PRIMARY.replace('px-4 py-3 text-base', 'px-2 py-2 text-sm')}">${icon('list-ordered')} ${practice ? 'Celý řetěz' : 'Ukázat výsledek'}</button>
                    </div>
                </div>`;
            }
            if (phase === 'broken') return `<button type="button" data-action="chain-result" class="${PRIMARY}">${icon('list-ordered', 'h-5 w-5')} ${toResult}</button>`;
            if (phase === 'decide') {
                const extra = isExtra(view);
                const summary = summaryOf(attempt);
                return `<div class="ret-volba">
                    <button type="button" data-action="chain-giveup" class="ret-volba-konec btn-3d-light bg-white dark:bg-slate-800"><b>Ukončit</b><span>${practice ? 'ukáže celý řetěz' : `zůstane ti ${esc(pointsWord(summary.score))}`}</span></button>
                    <button type="button" data-action="chain-rescue"${extra ? ' data-chain-extra-use' : ''} class="ret-volba-zachrana btn-3d">${extra ? '<img src="icons/topics/zachrana-navic.webp" alt="" class="-my-1 h-10 w-10 shrink-0 object-contain">' : icon('shield-check', 'h-6 w-6')}<span class="ret-volba-text"><b>${extra ? 'Záchrana navíc' : 'Použít Záchranu'}</b><span>${extra ? 'dá novou otázku' : 'nová otázka'}</span></span></button>
                </div>`;
            }
            const note = rescueNote(view);
            return `<p data-chain-rescue="${note.kind}"${note.extra ? ' data-chain-extra="ready"' : ''} class="ret-pojistka ret-pojistka-${note.kind}">${icon(note.icon, 'h-4 w-4')}<span>${esc(note.text)}</span></p>
                <button type="button" data-action="chain-intro" class="ret-otaznik" aria-label="Jak se hraje" title="Jak se hraje">${icon('circle-help', 'h-5 w-5')}</button>`;
        };
        const playHtml = (view) => `
            <div id="chain-screen" data-chain-phase="${esc(view.phase)}" data-chain-k="${view.ask ? view.ask.k : ''}" ${view.trial ? ' data-chain-trial' : ''} class="ret-hra${view.trial ? ' ret-hra-zkus' : ''} bg-slate-50 dark:bg-slate-900">
                <h1 class="sr-only">${view.practice ? 'Cvičná řetězovka' : view.attempt.archive ? `Řetězovka, Archiv · ${esc(formatDay(view.attempt.day))}` : 'Řetězovka'}${view.trial ? ', dohrání nanečisto' : ''}</h1>
                ${headHtml(view)}
                ${cardHtml(view)}
                <div id="chain-options" class="ret-moznosti">${optionsHtml(view)}</div>
                <div id="chain-panel" class="ret-spodek">${panelHtml(view)}</div>
            </div>`;

        return { esc, icon, PRIMARY, SECONDARY, EXTRA_ICON, RING, linkHtml, stripHtml, stripStates, stripLabel, attemptStrip, sceneHtml, rulesHtml, introHtml, streakText, loadingHtml, revealable, cardHtml, optionsHtml, panelHtml, playHtml };
    };
    return { create };
});
