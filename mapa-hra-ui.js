// Na mapě: obrazovky výpravy (úvod s okruhy, otázka, výsledek místa, závěr) a jejich ovládání. Logika je v mapa-hra.js, mapa a body
// v question-map.js, otázku losuje, vyhodnocuje a počítá app.js jako každou jinou (XP, chyby, odznaky, historie). Vzhled ladí
// s Hádej, kde jsem (obrázky icons/hadej, třídy hadej-head a hadej-counter; vlastní třídy mapa-* v src/input.css). Otázky na mapě
// v ostatních hrách tenhle vzhled nemají. Testy: tests/e2e-mapa-hra.test.js. Popis: docs/sovicka/122-na-mape.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./mapa-hra.js') : root.MudrlantMapaHra, isNode ? require('./question-map.js') : root.MudrlantMapQuestion,
        isNode ? require('./hadej-ui.js') : root.MudrlantHadejUi, isNode ? require('./quiz-core.js') : root.MudrlantCore);
    if (isNode) module.exports = api;
    else root.MudrlantMapaHraUi = api;
})(typeof self !== 'undefined' ? self : this, (Logic, MapQuestion, U, core) => {
    'use strict';

    const SCREEN = 'mapa-hra';
    const ART = 'rezim-mapa';
    const ICONS = 'icons/hadej/';
    const esc = core.escapeHtml;
    const { formatPoints } = core;
    const RULES = [
        ['crosshair', 'Klepni do mapy tam, kde místo leží, a potvrď.'],
        ['target', 'Čím blíž, tím víc bodů. Plné jen za přesnou trefu.'],
        ['footprints', `Výprava má ${Logic.PLACES} míst a žádné se neopakuje.`]
    ];
    const capital = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
    const lineEnd = (row) => (row.e === 'okraj' && row.km > 0 ? ' od okraje' : row.e === 'reka' ? ' od řeky' : '');
    const toneOf = (row) => (row.p >= row.m ? 'full' : row.p > 0 ? 'near' : 'miss');
    const TONE_TEXT = { full: 'plné body', near: 'část bodů', miss: 'bez bodů' };

    // Deset teček výpravy: zelená plné body, zlatá část, červená nic, kroužek místo na řadě
    const stepsHtml = (trip, open) => `<span class="mapa-steps" aria-hidden="true">${Array.from({ length: Logic.PLACES }, (_, i) => {
        const row = trip.log[i];
        return `<i class="mapa-step${row ? ` mapa-step-${toneOf(row)}` : open && i === trip.log.length ? ' mapa-step-now' : ''}"></i>`;
    }).join('')}</span>`;
    const headHtml = (trip, { open = false, extra = '' } = {}) => {
        const { points } = Logic.summary(trip);
        const place = Math.min(Logic.PLACES, trip.log.length + (open ? 1 : 0));
        return `
        <div data-mapa-head class="hadej-head hadej-head-kde flex shrink-0 items-center gap-2">
            <span class="hadej-avatar" aria-hidden="true"><img src="${ICONS}sova-cestovatel-hlava.webp" alt="" draggable="false"></span>
            <div class="min-w-0 flex-1">
                <p data-mapa-step class="text-[15px] font-black leading-tight tracking-tight text-slate-800 dark:text-slate-50">Místo ${place} / ${Logic.PLACES}</p>
                ${stepsHtml(trip, open)}
            </div>
            <span data-mapa-points aria-label="Body výpravy: ${points}" class="hadej-counter relative flex h-9 shrink-0 items-center text-[15px] font-black tabular-nums"><b data-mapa-total>${points}</b></span>
            ${extra}
        </div>`;
    };

    // --- Úvod ---
    const introHtml = (view, ui) => {
        const { groups, trip, best, message } = view;
        const all = Logic.isAll(groups);
        const playing = trip && !trip.done;
        const waiting = trip && trip.done && !trip.seen;
        const tile = (attrs, on, icon, text) => `<button type="button" ${attrs} aria-pressed="${on}" class="mapa-okruh${on ? ' mapa-okruh-on' : ''}"><i data-lucide="${icon}" class="h-5 w-5 shrink-0"></i><span>${esc(text)}</span></button>`;
        const main = 'btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-3 text-base font-black text-white';
        const light = 'btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-3 text-sm font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100';
        return `
        <div data-mapa-hra="intro" class="flex min-h-full w-full flex-col gap-2.5 bg-slate-50 p-3 short:gap-2 dark:bg-slate-900">
            <div class="flex shrink-0 items-center gap-3">
                ${ui.uiArt(ART, 'h-12 w-12 -my-1')}
                <div class="min-w-0">
                    <h1 class="text-2xl font-black leading-tight tracking-tight text-slate-800 dark:text-slate-50">Na mapě</h1>
                    <p class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Výprava s Mudrlantem po ${Logic.PLACES} místech</p>
                </div>
            </div>
            <section class="${ui.card} shrink-0 overflow-hidden p-3" aria-labelledby="mapa-okruhy-title">
                <img src="${ICONS}cestovatel.webp" alt="" class="hadej-hero hadej-hero-kde" draggable="false">
                <div class="flex items-center justify-between gap-2">
                    <h2 id="mapa-okruhy-title" class="${ui.cardTitle}"><i data-lucide="layers" class="h-4 w-4 ${ui.style.text}"></i> Okruhy</h2>
                    <p data-mapa-msg aria-live="polite" class="text-right text-[12px] font-semibold leading-tight text-slate-500 dark:text-slate-400">${esc(message || Logic.groupsText(groups))}</p>
                </div>
                <div role="group" aria-label="Co hledat na mapě" class="mapa-okruhy mt-2">
                    ${tile('data-action="mapa-vse"', all, 'globe', 'Vše')}
                    ${Logic.GROUPS.map(group => tile(`data-action="mapa-okruh" data-group="${group.id}" title="${esc(group.label)}"`, !all && groups.includes(group.id), group.icon, group.title)).join('')}
                </div>
            </section>
            <div class="flex shrink-0 gap-2">
                ${waiting ? `<button type="button" data-action="mapa-start" class="${light}"><i data-lucide="play" class="h-4 w-4"></i> Nová</button>
                <button type="button" data-action="mapa-zaver" class="${main} ${ui.style.button}"><i data-lucide="trophy" class="h-5 w-5"></i> Závěr výpravy</button>`
                : playing ? `<button type="button" data-action="mapa-start" class="${light}"><i data-lucide="play" class="h-4 w-4"></i> Nová</button>
                <button type="button" data-action="mapa-pokracovat" class="${main} ${ui.style.button}"><i data-lucide="map-pin" class="h-5 w-5"></i> Pokračovat · ${Math.min(Logic.PLACES, trip.log.length + 1)} / ${Logic.PLACES}</button>`
                : `<button type="button" data-action="mapa-start" class="${main} ${ui.style.button}"><i data-lucide="play" class="h-5 w-5"></i> Hrát</button>`}
            </div>
            <section class="${ui.card} shrink-0 p-3 short:py-2" aria-label="Jak se hraje">
                <ul class="flex flex-col gap-1.5 short:gap-1">${RULES.map(([icon, text]) => `<li class="flex items-start gap-2 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300"><i data-lucide="${icon}" class="mt-px h-4 w-4 shrink-0 ${ui.style.text}"></i><span>${esc(text)}</span></li>`).join('')}</ul>
            </section>
            ${best ? `<p data-mapa-best class="flex items-center justify-center gap-1.5 text-center text-[12px] font-bold leading-snug text-slate-600 dark:text-slate-300"><i data-lucide="award" class="h-4 w-4 shrink-0 text-gold-600 dark:text-gold-400"></i> Tvůj rekord ${best.points} z ${best.max} bodů</p>` : ''}
        </div>`;
    };

    // --- Otázka --- (háčky mapy jako MapQuestion.questionScreen, oživí je MapQuestion.mountQuestion)
    const questionHtml = (data, trip, ui) => {
        const parts = MapQuestion.questionParts(data, { typed: ui.typed });
        const placed = Boolean(ui.guess);
        return `
        <div data-mapa-hra="play" class="${ui.fresh ? 'fade-in ' : ''}flex min-h-full w-full flex-col gap-2 bg-slate-50 p-3 short:gap-1.5 short:py-2 dark:bg-slate-900">
            ${headHtml(trip, { open: true, extra: ui.report })}
            <div class="mapa-listek${ui.fresh ? ' mapa-listek-in' : ''} shrink-0">
                <h2 class="text-[20px] font-black leading-tight tracking-tight text-[#3f2a14]">${esc(data.question.title)}</h2>
                <div class="flex flex-wrap items-center justify-center gap-x-1.5">
                    <span data-header-label class="inline-flex items-center gap-1 text-[11px] font-bold leading-tight text-[#6b4a26]"><i data-lucide="${esc(ui.categoryIcon)}" class="h-3.5 w-3.5 shrink-0"></i>${esc(capital(data.question.map.label || data.typeLabel))}</span>
                    <button type="button" data-map-tiers-toggle aria-expanded="false" aria-controls="map-tiers" class="inline-flex min-h-[1.5rem] items-center gap-1 rounded-lg px-1 text-[11.5px] font-bold text-[#6b4a26]"><i data-lucide="target" class="h-3.5 w-3.5 shrink-0"></i> ${esc(parts.fullText)} <i data-lucide="chevron-down" class="h-3.5 w-3.5 shrink-0"></i></button>
                </div>
                <div id="map-tiers" data-map-tiers hidden><p class="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[11.5px] font-semibold text-[#6b4a26]">${parts.tiers.map(text => `<span class="whitespace-nowrap">${esc(text)}</span>`).join('')}</p></div>
            </div>
            <div class="mapa-ram flex min-h-[13rem] flex-1 flex-col">
                <section class="relative flex-1 overflow-hidden ${parts.frameClass}">
                    <div data-map-question tabindex="0" role="application" aria-label="${esc(parts.ariaLabel)}" class="absolute inset-0 overflow-hidden"></div>
                    ${parts.zoomButtons}
                    ${parts.badge ? `<span data-map-badge class="mapa-cedulka pointer-events-none absolute bottom-1.5 left-1.5">${esc(parts.badge)}</span>` : ''}
                </section>
            </div>
            <div class="flex shrink-0 gap-2">
                <button type="button" data-action="give-up" aria-label="Nevím, ukázat odpověď" class="btn-3d-light flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-3 text-sm font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="eye" class="h-4 w-4"></i> Nevím</button>
                <button type="button" data-action="map-confirm" ${placed ? '' : 'disabled'} class="btn-3d flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-3 text-base font-black text-white transition-all disabled:cursor-not-allowed disabled:opacity-50 ${ui.style.button}">
                    <i data-lucide="check" class="h-5 w-5 shrink-0"></i> <span data-map-confirm-label>${esc(parts.confirmLabel(placed))}</span>
                </button>
            </div>
        </div>`;
    };

    // --- Výsledek místa --- (zbytek obrazovky výsledku je společný, renderResult v app.js)
    const verdictHtml = (data, round, trip, ui) => {
        const result = round.map || null;
        const row = trip.log.find(entry => entry.q === data.id) || Logic.rowOf(data, round, ui.typed);
        const tone = toneOf(row);
        const end = row.e === 'okraj' ? ' od okraje' : row.e === 'reka' ? ' od řeky' : '';
        const km = result ? `${MapQuestion.formatKm(result.km)}${end}` : '';
        const heading = !result ? 'Bez tipu' : tone === 'full' ? 'Trefa!' : tone === 'near' ? 'Blízko!' : 'Tentokrát vedle';
        const detail = !result ? 'Místo je na mapě zeleně'
            : tone === 'full' ? (row.e === 'okraj' && result.km === 0 ? 'Tip je přímo uvnitř' : result.km < 1 ? 'Přesně na kilometr' : `Vedle jen o ${km}`)
            : `Vedle o ${km} · ${tone === 'near' ? `plné body do ${MapQuestion.formatKm(data.question.map.full)}` : `body jen do ${MapQuestion.formatKm(data.question.map.zero)}`}`;
        const text = tone === 'miss' ? 'text-rose-800 dark:text-rose-300' : tone === 'full' ? 'text-emerald-800 dark:text-emerald-300' : 'text-gold-900 dark:text-gold-200';
        return `
        <div data-mapa-hra="result" class="flex shrink-0 flex-col gap-2">
            ${headHtml(trip)}
            <div data-verdict tabindex="-1" class="mapa-verdikt mapa-verdikt-${tone} outline-none${ui.fresh ? ' mapa-verdikt-in' : ''}">
                ${ui.uiArt(tone === 'miss' ? 'sova-smutek' : 'sova-radost', 'h-[4.25rem] w-[4.25rem] -my-2')}
                <div class="min-w-0 flex-1">
                    <p class="text-lg font-black leading-tight ${text}">${heading}</p>
                    <p class="text-[13px] font-semibold leading-snug ${text}">${esc(detail)}</p>
                    ${ui.xpLine(round.xp, text)}
                </div>
                <span class="mapa-zeton mapa-zeton-${tone}" aria-label="${formatPoints(row.p)}"><b>${row.p > 0 ? `+${row.p}` : '0'}</b></span>
            </div>
        </div>`;
    };
    const frameHtml = (panel) => (panel ? `<div class="mapa-ram mapa-ram-vysledek">${panel}</div>` : '');

    // --- Závěr výpravy ---
    const praise = ({ points, max }) => {
        const share = max ? points / max : 0;
        return share >= 0.9 ? 'Mistr kartograf!' : share >= 0.7 ? 'Skvělá výprava!' : share >= 0.45 ? 'Dobrá výprava!' : share >= 0.2 ? 'Cesta pokračuje' : 'Příště to bude lepší';
    };
    const doneHtml = (state, trip, ui) => {
        const sum = Logic.summary(trip);
        const best = state.best;
        return `
        <div data-mapa-hra="done" class="${ui.fresh ? 'fade-in ' : ''}flex min-h-full w-full flex-col bg-slate-50 dark:bg-slate-900">
            <div class="flex flex-1 flex-col gap-2.5 p-3 short:gap-2">
                <section class="mapa-zaver relative shrink-0 overflow-hidden" aria-labelledby="mapa-zaver-title">
                    <span class="hadej-avatar mapa-zaver-sova" aria-hidden="true"><img src="${ICONS}sova-cestovatel-hlava.webp" alt="" draggable="false"></span>
                    <div class="min-w-0 flex-1">
                        <h1 id="mapa-zaver-title" class="text-xl font-black leading-tight tracking-tight">${praise(sum)}</h1>
                        <p data-mapa-score class="relative mt-0.5 font-black leading-none tabular-nums"><b data-mapa-sum class="text-[2.4rem]">${sum.points}</b> <span class="text-base">z ${sum.max} bodů</span></p>
                        ${trip.record ? '<p data-mapa-record class="mapa-stuha"><i data-lucide="trophy" class="h-3.5 w-3.5"></i> Nový rekord</p>' : best && sum.places >= Logic.PLACES ? `<p data-mapa-best class="mt-1 text-[12px] font-bold leading-tight">Rekord ${best.points} z ${best.max} bodů</p>` : ''}
                    </div>
                    <div class="vahy-sparks" data-mapa-sparks></div>
                </section>
                <div class="grid shrink-0 grid-cols-2 gap-2">
                    ${[['map-pin', `${sum.hits} z ${sum.places}`, 'míst s body'], ['target', String(sum.exact), 'přesných tref']].map(([icon, value, label]) => `<div class="${ui.card} flex items-center gap-2 px-3 py-2"><i data-lucide="${icon}" class="h-5 w-5 shrink-0 ${ui.style.text}"></i><p class="text-[12px] font-semibold leading-tight text-slate-600 dark:text-slate-300"><b class="block text-lg font-black leading-tight text-slate-800 dark:text-slate-50">${value}</b>${label}</p></div>`).join('')}
                </div>
                <section class="${ui.card} shrink-0 px-3 py-2" aria-label="Místa výpravy">
                    <ol class="mapa-seznam">
                        ${trip.log.map(row => `<li data-mapa-row><i class="mapa-step mapa-step-${toneOf(row)}" title="${TONE_TEXT[toneOf(row)]}"></i>
                            <span class="min-w-0 flex-1 wrap-anywhere text-[13.5px] font-bold leading-tight text-slate-800 dark:text-slate-100">${esc(row.n)}</span>
                            <span class="shrink-0 text-right text-[12px] font-semibold tabular-nums leading-tight text-slate-600 dark:text-slate-300">${esc(Logic.distanceText(row))}${lineEnd(row) ? `<span class="sr-only">${lineEnd(row)}</span>` : ''}</span>
                            <b class="w-7 shrink-0 text-right text-[13.5px] font-black tabular-nums text-slate-800 dark:text-slate-100" aria-label="${formatPoints(row.p)}">${row.p > 0 ? `+${row.p}` : '0'}</b></li>`).join('')}
                    </ol>
                </section>
            </div>
            <div class="sticky bottom-0 z-20 flex gap-2 border-t border-slate-200/70 bg-slate-50/95 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/95">
                <button type="button" data-action="mapa-okruhy" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="layers" class="h-5 w-5"></i> Okruhy</button>
                <button type="button" data-action="mapa-dalsi" class="btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-3 text-base font-black text-white ${ui.style.button}"><i data-lucide="compass" class="h-5 w-5"></i> Další výprava</button>
            </div>
        </div>`;
    };

    // deps: appContent, setScreen, goPlay (záložka Hrát), goHome (záložka, ze které hráč přišel), renderIcons, updateControlsUI, closePlaceInfo, uiArt, xpLine, readJson, writeJson,
    // getDayKey, reducedMotion, showToast, style, card, cardTitle, sound, version (verze uložené otázky), typed() (psaní místo výběru),
    // play(pool) = další otázka, playing() = { trip, answered } právě rozehrané otázky na mapě, nebo null, showRound(pool) = ukázat ji,
    // restoreRound(data, round, pool) = vrátit uloženou otázku (false, když nejde)
    const createController = (deps) => {
        let view = 'intro';
        // Volba okruhů na této obrazovce: { groups, temporary } – z okna Co hrát (téma) a ze závěru se neukládá, dokud ji hráč nezmění
        let choice = null;
        let message = '';

        const load = () => Logic.parse(deps.readJson(Logic.KEY));
        const save = (state) => deps.writeJson(Logic.KEY, state);
        const ui = (extra = {}) => ({ uiArt: deps.uiArt, xpLine: deps.xpLine, style: deps.style, card: deps.card, cardTitle: deps.cardTitle, ...extra });
        const unfinished = (state) => (state.play && !state.play.done ? state.play : null);
        const chosen = (state) => (choice ? choice.groups : (unfinished(state) || state).groups);

        const paint = (html, { keepScroll = false } = {}) => {
            deps.closePlaceInfo();
            deps.setScreen(SCREEN);
            deps.appContent.innerHTML = html;
            deps.renderIcons(deps.appContent);
            if (!keepScroll) deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
        };
        const renderIntro = (options) => {
            const state = load();
            view = 'intro';
            paint(introHtml({ groups: chosen(state), trip: state.play, best: state.best, message }, ui()), options);
            message = '';
        };
        const open = ({ topic = null, groups = null, note = '' } = {}) => {
            choice = topic ? { groups: Logic.groupsOfTopic(topic) } : groups ? { groups: Logic.cleanGroups(groups) } : null;
            message = note;
            renderIntro();
        };
        const choose = (groups, focus) => {
            const state = load();
            if (!groups) message = 'Aspoň jeden okruh zůstává';
            else {
                choice = { groups };
                const play = unfinished(state);
                save({ ...state, groups, ...(play ? { play: { ...play, groups } } : {}) });
            }
            renderIntro({ keepScroll: true });
            const button = deps.appContent.querySelector(focus);
            if (button) button.focus({ preventScroll: true });
        };

        const start = (groups) => {
            const trip = Logic.newTrip(groups);
            const state = load();
            save({ ...state, play: trip, open: null });
            deps.play(Logic.poolOf(trip));
        };
        const resume = () => {
            const state = load();
            const trip = unfinished(state);
            if (!trip) { start(chosen(state)); return; }
            // Okruhy ukázané v úvodu platí pro další místa rozehrané výpravy
            const groups = chosen(state);
            const kept = { ...trip, groups };
            save({ ...state, play: kept });
            const now = deps.playing();
            if (now && now.trip === trip.id && !now.answered) { deps.showRound(Logic.poolOf(kept)); return; }
            if (state.open && state.open.version === deps.version && MapQuestion.playableMap(state.open.data.question)
                && !kept.log.some(row => row.q === state.open.data.id) && deps.restoreRound(state.open.data, state.open.round, Logic.poolOf(kept))) return;
            deps.play(Logic.poolOf(kept));
        };
        const showDone = ({ fresh = true } = {}) => {
            const state = load();
            const trip = state.play;
            if (!trip || !trip.done || !trip.log.length) { open(); return; }
            const first = fresh && !trip.seen;
            view = 'done';
            choice = null;
            save({ ...state, play: { ...trip, seen: true }, open: null });
            paint(doneHtml(state, trip, ui({ fresh })));
            if (!first) return;
            const calm = deps.reducedMotion();
            const sum = Logic.summary(trip);
            U.countUp(deps.appContent.querySelector('[data-mapa-sum]'), sum.points, { calm });
            if (trip.record || sum.points >= sum.max * 0.7) {
                U.sparks(deps.appContent.querySelector('[data-mapa-sparks]'), calm);
                if (deps.sound) deps.sound.play('record');
            }
        };

        // --- Napojení na otázky v app.js ---
        // Hra na mapě z aplikace: starší uložená hra bez výpravy dostane výpravu (Logic.tripFor)
        const poolFor = (pool) => {
            const state = load();
            const trip = Logic.tripFor(pool, state);
            if (!state.play || state.play.id !== trip.id) save({ ...state, play: trip, open: null });
            return Logic.poolOf(trip);
        };
        const pick = (pool, options) => Logic.pickPlace(pool.trip, options);
        // V okruzích už žádné nehrané místo není: výprava skončí dřív, bez jediného místa zpět do úvodu
        const runOut = (pool) => {
            const state = load();
            if (!pool.trip.log.length) {
                save({ ...state, play: null, open: null });
                open({ groups: pool.trip.groups, note: 'Tady teď žádné místo není' });
                return;
            }
            save(Logic.saveTrip(state, { ...pool.trip, done: true }, deps.getDayKey()));
            deps.showToast('Další místa už v těchto okruzích nejsou');
            showDone();
        };
        // Rozehraná otázka do vlastního uložení (běžnou relaci může přepsat jiná hra)
        const keep = (pool, data, round) => {
            const state = load();
            if (!state.play || state.play.done || state.play.id !== pool.trip.id || round.answered) return;
            save({ ...state, open: { trip: pool.trip.id, version: deps.version, data, round } });
        };
        const answered = (pool, data, round) => {
            const trip = Logic.addRow(pool.trip, Logic.rowOf(data, round, deps.typed()));
            const state = Logic.saveTrip(load(), trip, deps.getDayKey());
            save(state);
            return { ...pool, trip: state.play };
        };
        const nextLabel = (pool) => (pool.trip.done ? 'Závěr výpravy' : 'Další místo');
        // Klepnutí na Další po výsledku: true = závěr výpravy je na obrazovce
        const next = (pool) => {
            if (!pool.trip.done) return false;
            showDone();
            return true;
        };
        const placeText = (pool, answeredNow) => `Na mapě · ${Math.min(Logic.PLACES, pool.trip.log.length + (answeredNow ? 0 : 1))}/${Logic.PLACES}`;

        const back = () => { if (view === 'done') open(); else { choice = null; deps.goPlay(); } };
        const actions = {
            'map-tile': () => open(),
            'mapa-vse': () => choose(Logic.cleanGroups(null), '[data-action="mapa-vse"]'),
            'mapa-okruh': (button) => choose(Logic.toggleGroup(chosen(load()), button.dataset.group), `[data-action="mapa-okruh"][data-group="${button.dataset.group}"]`),
            'mapa-start': () => start(chosen(load())),
            'mapa-pokracovat': () => resume(),
            'mapa-zaver': () => showDone(),
            'mapa-dalsi': () => { const { play, groups } = load(); start(play ? play.groups : groups); },
            'mapa-okruhy': () => { const { play } = load(); open({ groups: play ? play.groups : null }); }
        };
        return {
            actions, open, back, leave: () => { choice = null; deps.goHome(); }, place: () => ({ icon: 'map-pin', art: ART, text: 'Na mapě' }),
            poolFor, pick, runOut, keep, answered, nextLabel, next, showDone, placeText,
            questionHtml: (pool, data, extra) => questionHtml(data, pool.trip, ui({ typed: deps.typed(), ...extra })),
            verdictHtml: (pool, data, round, fresh) => verdictHtml(data, round, pool.trip, ui({ typed: deps.typed(), fresh })), frameHtml
        };
    };

    return { SCREEN, ART, introHtml, questionHtml, verdictHtml, doneHtml, frameHtml, createController };
});
