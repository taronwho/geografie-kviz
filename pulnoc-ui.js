// Půlnoční výzva v aplikaci (docs/sovicka/21 a 149): karta na Dnes, upoutávka s pravidly, úvod, výběr otázek (pulnoc-vyber.js), rozehraná
// hra, která počká, a výsledek s Novoročním vejcem. Pravidla, texty a uložený stav má midnight.js, obrazovku otázky a kartu odpovědi app.js
// (oddíl Bleskovka a Přežití, druh režimu 'midnight'). Silvestrovské otázky (data/pulnoc.json) se načtou až při otevření výzvy.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantPulnocUi = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        appContent, awardModeXp, closeDialog, createRoundData, devApply, devOn, escapeHtml, fetchJson, isKnownRef, isTime, loadTimeIndex, loadTopic, Midnight, Modes, modeStat, nestNote, now,
        openModeIntro, questionPanel, answerPanel, readJson, rememberPlayed, renderHome, renderIcons, renderModeScreen, renderTabbedPanel, resultPanes, reviewEnabled, roundWeakness,
        showCelebration, showDialog, showToast, Sound, specialTile, startModeGame, TimeQ, TOPICS, uiArt, wikiPaused, writeJson, xpLine
    } = ctx;
    const Vyber = window.MudrlantPulnocVyber;
    const Denni = window.MudrlantDenniVyber;
    const DEV = 'mudrlant.dev.pulnoc';
    const DATA = 'data/pulnoc.json';
    const CLOSED = `Půlnoční výzva se hraje ${Midnight.TIME_LINE}`;
    const art = (cls) => uiArt(Midnight.ART, cls);

    // --- Okno výzvy a stav ---
    const forced = () => { try { return devOn() && localStorage.getItem(DEV) === '1'; } catch (e) { return false; } };
    const force = (on) => { try { if (on) localStorage.setItem(DEV, '1'); else localStorage.removeItem(DEV); } catch (e) { /* bez úložiště nic */ } };
    // Čas opravený o posunuté hodiny telefonu (cas-serveru.js)
    const windowNow = () => Midnight.windowOf(now(), { force: forced() });
    const isOpen = () => windowNow().phase === 'open';
    const load = () => Midnight.parse(readJson(Midnight.KEY));
    const save = (state) => writeJson(Midnight.KEY, state);
    const egg = (season) => Boolean(ctx.nest && ctx.nest.midnightDone && ctx.nest.midnightDone(season));
    const view = () => {
        const win = windowNow();
        const state = load();
        const row = Midnight.seasonOf(state, win.season);
        return { ...win, best: row.best, plays: row.plays, egg: egg(win.season), beh: win.phase === 'open' ? Midnight.running(state, win.season) : null };
    };

    // --- Karta na Dnes a upoutávka s pravidly ---
    let shown = null; // fáze, se kterou je karta vykreslená (čas se při startu ještě číst nesmí, účet není připravený)
    const homeTile = () => {
        const state = view();
        shown = state.phase;
        const tile = Midnight.homeTile(state);
        return !tile ? '' : specialTile({ id: 'midnight-card', action: 'midnight-open', art: Midnight.ART, title: tile.title, text: tile.text, cta: tile.cta, done: tile.done, count: tile.count,
            label: `${tile.title}: ${tile.text}`, attrs: `data-midnight-status="${tile.status}"`, doneIcon: 'circle-check' });
    };
    const openTeaser = (win) => {
        showDialog('Půlnoční výzva', `${Midnight.teaserHtml({ phase: win.phase, season: win.season, art })}
            <button type="button" data-midnight-ok data-autofocus class="btn-3d mt-3 flex w-full items-center justify-center rounded-[1.2rem] bg-brand-700 py-3 text-base font-black text-white shadow-lg active:scale-95">Rozumím</button>`,
        { onClick: (event) => { if (event.target.closest('[data-midnight-ok]')) closeDialog(); } });
        renderIcons(document.getElementById('dialog-overlay'));
    };
    const open = () => {
        const win = windowNow();
        if (win.phase === 'soon' || win.phase === 'zitra') { openTeaser(win); return; }
        if (win.phase !== 'open') { showToast(CLOSED); return; }
        loadData();
        openModeIntro('midnight', { kind: 'mix' });
    };
    const renderIntro = () => { appContent.innerHTML = Midnight.introHtml({ ...view(), art }); };
    // Aplikace nechaná otevřená: karta na Dnes se změní sama o půlnoci na 31. 12., v 18:00 i na konci výzvy
    const watch = () => {
        if (shown === null || document.visibilityState !== 'visible') return;
        const { phase } = windowNow();
        if (phase === shown) return;
        shown = phase;
        if (ctx.screen === 'home') renderHome();
    };
    document.addEventListener('visibilitychange', watch);
    setInterval(watch, 30000);
    // Silvestrovská půlnoc s otevřenou aplikací: hodiny odbijí přesně, časovač se nastaví v poslední minutě (Praha má půlnoc v celou hodinu UTC)
    let strike = 0;
    const clock = () => {
        const at = now();
        if (!Sound || strike || Midnight.windowOf(at).phase !== 'open') return;
        Sound.prepare('pulnoc');
        if (!Midnight.windowOf(at).day.endsWith('-12-31') || !Midnight.windowOf(at + 45000).day.endsWith('-01-01')) return;
        strike = setTimeout(() => { strike = 0; Sound.follow('pulnoc-hodiny'); }, 3600000 - at % 3600000);
    };
    setInterval(clock, 30000);

    // --- Hra: plán, výběr otázek a rozehraná hra ---
    let loading = null;
    const loadData = () => {
        loading = loading || fetchJson(DATA).then(data => (data && Array.isArray(data.otazky) && data.otazky.length ? data : null)).catch(() => null)
            .then(data => { if (!data) loading = null; return data; });
        return loading;
    };
    const topicIds = () => TOPICS.map(topic => topic.id);
    // Nová hra, nebo rozehraná (beh); klice a zneni = položené i připravené otázky podle pořadí
    const begin = (beh = null) => {
        if (!beh) save(Midnight.run(load(), null));
        return beh ? { ...beh, lives: 1, wrong: beh.asked - beh.score } : { plan: Vyber.plan(topicIds()), season: windowNow().season, klice: [], zneni: [], lives: 1 };
    };
    const keep = (game, data, answered) => {
        const bezi = { season: game.season, plan: game.plan, klice: game.klice.slice(0, game.asked), zneni: game.zneni.slice(0, game.asked), asked: game.asked, score: game.score, missed: game.missed,
            data: answered ? null : data, answered };
        save(Midnight.run(Midnight.see(load(), game.klice[game.asked - 1] || ''), bezi));
    };
    const resume = () => {
        const win = windowNow();
        const beh = win.phase === 'open' ? Midnight.running(load(), win.season) : null;
        if (beh) startModeGame('midnight', { kind: 'mix' }, beh);
        else open();
    };

    // Znění otázky na název: podruhé v téže hře jinými slovy („Poznáš podle popisu, který film to je?“)
    const vary = (data, repeated) => {
        const { question } = data;
        const title = String(question.title || '');
        const how = data.questionImage && data.questionImage.url ? 'obrázku' : data.questionText ? 'popisu' : '';
        if (!repeated || !how || question.type !== 'name' || !/^(Kdo|Co|Čí|Kter[ýáé]) [^.]*\?$/.test(title)) return data;
        return { ...data, question: { ...question, title: `Poznáš podle ${how}, ${title.charAt(0).toLowerCase()}${title.slice(1)}` } };
    };
    // Náhradní otázka, když se téma nepovedlo (nebo silvestrovské otázky bez připojení nejsou): jiné volné téma, druh jiný než sousední
    const spare = (game, slot) => {
        const taken = new Set(game.plan.map(entry => entry.topic));
        const near = [game.plan[slot - 1], game.plan[slot + 1]].map(entry => entry && entry.druh);
        const kinds = (slot < Vyber.EASY_TO ? ['popis', 'obraz'] : ['udaj', 'popis', 'obraz']).filter(kind => !near.includes(kind));
        for (const druh of kinds.length ? kinds : ['popis']) {
            const topic = Vyber.TOPICS_OF[druh].filter(id => !taken.has(id) && topicIds().includes(id)).sort(() => Math.random() - 0.5)[0];
            if (topic) return { druh, topic, uroven: Vyber.levelAt(slot) };
        }
        return { druh: 'popis', topic: game.plan.map(entry => entry.topic).find(Boolean) || topicIds()[0], uroven: Vyber.levelAt(slot) };
    };
    const day = (game) => `${game.season}-12-31`;
    const fromTopic = async (game, slot, entry, lenient = false) => {
        const topicCtx = await loadTopic(entry.topic);
        const id = topicCtx.topic.id;
        if (entry.druh === 'cas' && !(await loadTimeIndex())) return null;
        const pool = topicCtx.items.filter(item => !item.nq && Denni.levelOf(id, item.q) > 0);
        const known = (topic, q) => Denni.levelOf(topic, q) > 0;
        const makeTime = (item) => {
            const planned = TimeQ.plan({ ctx: topicCtx, item, pool, rng: Math.random, force: true, known, types: Denni.TIME_TYPES });
            return planned && (planned.subject === item.q || (planned.ids || []).includes(item.q)) && Vyber.fairTime(id, planned, TimeQ.index.people) ? planned : null;
        };
        const klice = game.klice.slice(0, slot);
        const zneni = game.zneni.slice(0, slot);
        const jubilees = klice.filter(key => Vyber.jubilee(key.split(':')[0], key.split(':')[1], game.season)).length;
        const list = Vyber.candidates(topicCtx, entry, { day: day(game), season: game.season, videne: [...(load().videne || []), ...klice], jubilees, zneni, makeTime });
        let best = null;
        for (const candidate of list) {
            const data = candidate.cas ? TimeQ.buildRound(candidate.cas, topicCtx)
                : await createRoundData(candidate.item, topicCtx, Math.random, { mode: 'midnight', day: day(game), kind: 'name', otazka: candidate.otazka || null });
            if (!Modes.playable(data)) continue;
            const weak = roundWeakness(data);
            // Nejlepší je jednoznačná otázka s oporou, chtěného druhu a s obrázkem, který se načetl
            const { question } = data;
            const unfair = question.type !== 'name' && !candidate.cas && !Vyber.fairFact(id, candidate.item, question.title, question.answerLabel);
            // Otázka podle popisu, ke které se popis nenašel, by se ptala na pojem z fotky (strach, slitina): radši jiné téma
            const vague = entry.druh === 'popis' && Boolean(data.questionImage) && !lenient;
            const cost = (data.ambiguous || data.choiceConflict || unfair || vague ? 8 : 0) + weak + (entry.druh !== 'udaj' && !candidate.cas && question.type !== 'name' ? 2 : 0)
                + (data.questionImage && !data.questionImage.url ? 3 : 0) + (Vyber.fitsWording(Vyber.wording(data), zneni) ? 0 : 2);
            if (!best || cost < best.cost) best = { cost, data, item: candidate.item };
            if (!cost || (cost < 3 && wikiPaused())) break;
        }
        // Nejednoznačnou otázku radši nahradí jiné téma
        if (!best || best.cost >= 8) return null;
        rememberPlayed(best.item);
        const zneno = Vyber.wording(best.data);
        const key = Vyber.itemKey(id, best.item.q);
        return { key, zneni: zneno, data: { ...vary(best.data, zneni.includes(zneno)), midnightNote: Vyber.jubileeText(id, best.item.q, game.season) } };
    };
    const festive = async (game, slot) => {
        const pack = await loadData();
        if (!pack) return null;
        const used = game.klice.slice(0, slot).filter(key => key.startsWith('s:')).map(key => key.slice(2));
        const question = Vyber.festive(pack.otazky, { slot, season: game.season, videne: load().videne || [], used });
        if (!question) return null;
        const key = Vyber.festiveKey(question.id);
        return { key, zneni: key, data: Vyber.festiveRound(question, pack.okruhy) };
    };
    // Připraví otázku, která přijde na řadu (pořadí = kolik už jich bylo); chyba spojení se ukáže a Zkusit znovu ji připraví znovu
    const prepare = async (game) => {
        const slot = game.asked;
        let failure = null;
        for (let attempt = 0; attempt < 4; attempt++) {
            const entry = game.plan[slot];
            let made = null;
            try {
                made = entry.druh === 'svatecni' ? await festive(game, slot) : await fromTopic(game, slot, entry, attempt === 3);
            } catch (error) { if (failure) throw error; failure = error; }
            if (made) {
                game.klice[slot] = made.key;
                game.zneni[slot] = made.zneni;
                return made.data;
            }
            game.plan[slot] = spare(game, slot);
        }
        throw failure || new Error('Není z čeho vybírat');
    };

    // --- Obrazovka otázky: panel a karta odpovědi (volá app.js renderModeQuestion) ---
    const panel = (data, reading) => {
        if (data.svatecni) return reading ? Midnight.festiveAnswerHtml(data) : Midnight.festiveHtml(data, art);
        // Výzva je bez nápověd, takže věta o tom, co ukáže nápověda, tu nemá co dělat
        if (isTime(data) && !reading) return questionPanel(data).replace(/\s*[^.<>]*ukáže nápověda\./g, '');
        if (isTime(data)) {
            const explain = { key: 'about', label: 'Vysvětlení', icon: TimeQ.ICON, html: `<div class="absolute inset-0 overflow-y-auto overscroll-contain p-2">${TimeQ.explainHtml(data)}</div>` };
            return renderTabbedPanel([explain, ...resultPanes(data)], ctx.round.resultTab || 'about', 'result-tab', 'fill');
        }
        return reading ? answerPanel(data) : questionPanel(data);
    };

    // --- Odchod a konec hry ---
    // Rozehraná hra počká, proto odchod nic nestojí
    const confirmLeave = (leave) => {
        showDialog('Odejít ze hry?', `
            <div id="leave-mode" class="flex flex-col gap-3">
                <p class="text-sm font-semibold leading-snug text-slate-600 dark:text-slate-300">Rozehraná Půlnoční výzva počká. Dokončit ji můžeš do konce 1. ledna.</p>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-leave-mode="stay" data-autofocus class="${ctx.SECONDARY_BUTTON}">Hrát dál</button>
                    <button type="button" data-leave-mode="go" class="${ctx.PRIMARY_BUTTON}">Odejít</button>
                </div>
            </div>`, { onClick: (event) => {
            const pick = event.target.closest('[data-leave-mode]');
            if (!pick) return;
            closeDialog();
            if (pick.dataset.leaveMode === 'go') leave();
        } });
    };
    // Konec hry: rekord a XP (midnight.js), při splnění Novoroční vejce do Hnízda (jednou za Silvestr) s oslavou
    const finish = (game) => {
        const outcome = Midnight.finish(load(), game.season, { score: game.score, asked: game.asked });
        save(outcome.state);
        nestNote('odvaha');
        Object.assign(game, { outcome, phase: 'result', had: egg(game.season), reward: null });
        if (outcome.pass && !game.had && ctx.nest && ctx.nest.midnight) {
            if (forced()) devApply('nest');
            game.reward = ctx.nest.midnight({ season: game.season });
        }
        if ((outcome.pass || outcome.record) && Sound) { Sound.play(outcome.record ? 'vysledky-rekord' : 'record'); Sound.vibrate('record'); }
        game.xp = awardModeXp(outcome.xp, game);
        renderModeScreen();
        if (game.reward) showCelebration('vitez', 'Novoroční vejce!', game.reward.where ? `Je ${game.reward.where}, Mudrlant k němu přidal 2 dečky. Šťastný nový rok!` : 'Čeká ve skladu v Hnízdě a nikdy nevychladne. Šťastný nový rok!', null, game.reward.art);
    };
    const renderResult = (game) => {
        const { outcome } = game;
        const Q = Midnight.QUESTIONS;
        const pass = outcome.pass;
        const again = isOpen();
        const text = Midnight.verdictText({ score: game.score, reward: game.reward, had: game.had, open: again });
        const missed = game.missed.filter(isKnownRef);
        appContent.innerHTML = `
            <div data-mode-result="midnight" data-midnight-pass="${pass ? 1 : 0}" class="fade-in flex min-h-full w-full flex-col bg-slate-50 dark:bg-slate-900">
                <div class="flex flex-grow flex-col gap-3 p-4 short:gap-2.5 short:p-3">
                    <div data-verdict tabindex="-1" class="midnight-sky relative flex items-center gap-3 overflow-hidden rounded-2xl p-3 text-white shadow-md outline-none ring-1 ring-gold-400/60">
                        <span aria-hidden="true" class="midnight-stars absolute inset-0"></span>
                        <span class="relative flex shrink-0">${game.reward ? game.reward.art : uiArt(pass ? Midnight.ART : 'sova-premysleni', 'h-20 w-20 -my-2')}</span>
                        <div class="relative min-w-0 flex-1">
                            <p class="text-[11px] font-black uppercase tracking-widest text-gold-200">Půlnoční výzva · Silvestr ${escapeHtml(game.season)}</p>
                            <p class="mt-1 flex items-baseline gap-2"><span data-mode-score class="text-5xl font-black tabular-nums leading-none">${game.score}</span><span class="text-sm font-bold leading-tight text-gold-100">z ${Q} správně</span></p>
                            ${outcome.record ? '<p data-mode-new-record class="mode-pop mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-3 py-1 text-sm font-black text-brand-950 shadow"><i data-lucide="trophy" class="h-4 w-4"></i> Nový rekord!</p>' : ''}
                        </div>
                    </div>
                    <p data-midnight-verdict class="rounded-2xl px-3 py-2 text-[14px] font-bold leading-snug ${pass ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200' : 'bg-gold-100 text-gold-900 dark:bg-gold-900/40 dark:text-gold-100'}">${escapeHtml(text)}</p>
                    <div class="grid grid-cols-3 gap-2">
                        ${modeStat('Nejlépe', `${outcome.row.best}/${Q}`)}
                        ${modeStat('Pokusů', outcome.row.plays)}
                        ${modeStat('Na vejce', `${Midnight.PASS}/${Q}`)}
                    </div>
                    ${game.xp && (game.xp.total || game.xp.note) ? `<div data-mode-xp class="rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/70">${xpLine(game.xp, 'text-slate-700 dark:text-slate-200')}${game.xp.note ? `<p class="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(game.xp.note)}</p>` : ''}</div>` : ''}
                    ${missed.length ? `<p class="text-xs font-semibold leading-snug text-slate-500 dark:text-slate-400">${escapeHtml(`Co ti uteklo (${missed.length}): ${reviewEnabled() ? 'vrátí se ti v procvičování chyb' : 'najdeš v Mých chybách v Učení'}.`)}</p>` : ''}
                </div>
                <div class="sticky bottom-0 z-20 flex gap-2 border-t border-slate-200/70 bg-slate-50/95 px-4 pb-4 pt-3 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
                    <button type="button" data-action="mode-home" class="flex ${again ? 'shrink-0' : 'flex-1'} items-center justify-center gap-1.5 rounded-[1.2rem] bg-slate-200 px-4 py-3.5 text-base font-bold text-slate-700 transition-all active:scale-95 dark:bg-slate-800 dark:text-slate-200"><i data-lucide="house" class="h-5 w-5"></i> Úvod</button>
                    ${again ? `<button type="button" data-action="mode-again" class="btn-3d flex min-w-0 flex-1 items-center justify-center gap-2 rounded-[1.2rem] bg-brand-700 py-3.5 text-lg font-bold text-white shadow-lg transition-all active:scale-95 max-[389px]:text-base"><i data-lucide="repeat" class="h-5 w-5 shrink-0"></i> ${pass || game.had ? 'Hrát znovu' : 'Zkusit znovu'}</button>` : ''}
                </div>
            </div>`;
        const verdict = appContent.querySelector('[data-verdict]');
        if (verdict) verdict.focus({ preventScroll: true });
    };

    return { CLOSED, forced, force, windowNow, isOpen, load, egg, homeTile, open, resume, renderIntro, begin, prepare, keep, panel, confirmLeave, finish, renderResult };
});
