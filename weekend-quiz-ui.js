// Víkendový kvíz: ovladač v aplikaci (docs/sovicka/54-vikendovy-kviz.md). Logika a vykreslení jsou ve weekend-quiz.js, tady je napojení
// na hru (runRound, mód 'vikend'), uložení v zařízení (mudrlant.weekendQuiz), server (social.js weekendQuiz*, schéma 73) a obrazovky
// 'vikend' (úvod) a 'vikend-done' (výsledek s pořadím). Postup jako Kvíz dne v app.js: přihlášenému drží pokus i server (každá odpověď
// se hned uloží, pokus nejde začít znovu, čas běží dál), host hraje jen v zařízení a po přihlášení se jeho výsledek zapíše na účet.
// Otázky jsou zamrzlé (semínko mudrlant-vikend-<pátek>:otazka:<i>): platí ta, kterou server uložil první, stejná pro všechny.
// app.js volá create(ctx) s pomocnými funkcemi a gettery stavu hry (mode, screen, round, current, isLoading).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantWeekendQuizUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const create = (ctx) => {
        const W = window.MudrlantWeekendQuiz;
        const Weekend = window.MudrlantWeekend;
        const Vyber = window.MudrlantVikendVyber; // okruhy a výběr od 1. 1. 2027
        const Otazka = window.MudrlantVikendOtazka;
        const known = (friday) => Boolean(Vyber && Otazka && Vyber.applies(friday));
        const LOGIN_KEY = 'mudrlant.weekendLogin';
        let attempt = null; // hraný pokus (attempt jako u Kvízu dne, day = pátek víkendu)
        let index = 0; // otázka, která se právě hraje
        let view = null; // obrazovka výsledku: { friday, tab, board, friends } – null = načítá se, false = nedostupné
        let server = null; // poslední stav ze serveru { userId, friday, state (null = databáze Víkendový kvíz nemá) }
        let serverAt = 0;
        let opening = false;
        let prepared = null; // { key: 'pátek:index', promise → data | null }
        let sync = Promise.resolve(true);
        let retryTimer = null;
        let retryTries = 0;

        const ranked = () => Boolean(W && ctx.Social && ctx.Social.weekendQuizState && ctx.Auth && ctx.Auth.isConfigured() && ctx.signedUser());
        const weekendNow = () => (W ? W.active(new Date()) : null);
        const loadState = (friday) => W.rollover(W.parseState(ctx.readJson(W.KEY)), friday);
        const store = (a = attempt) => { const state = loadState(a ? a.day : (weekendNow() || {}).friday); if (a) state.attempt = a; ctx.writeJson(W.KEY, state); return state; };
        const serverState = (friday) => { const user = ctx.signedUser(); return user && server && server.userId === user.id && server.state && server.state.friday === friday ? server.state : null; };
        const fromServer = (state) => ({ answered: state.answered, correct: state.correct, score: state.score, time_ms: state.time_ms, bitmap: state.bitmap });
        // Okruh víkendu: klíč kategorie, její název (Hrady a zámky) a název tématu
        const okruhOf = (friday, topic) => {
            const def = ctx.TOPIC_BY_ID[topic];
            if (known(friday)) return { ...Vyber.okruhOf(friday, topic), topicTitle: def ? def.title : '' };
            const key = W.okruhOf(friday, topic);
            const category = def && Array.isArray(def.categories) ? def.categories.find(entry => entry.key === key) : null;
            return { key, label: category ? category.label : '', topicTitle: def ? def.title : '' };
        };
        const weekendOf = (friday) => {
            const topic = Weekend.topicOf(friday);
            const okruh = okruhOf(friday, topic);
            return { friday, topic, title: Weekend.titleOf(topic), okruh, topicTitle: okruh.topicTitle };
        };

        // --- Server ---
        // Server platí: odpovědi, které má jinak (jiné zařízení), přepíšou místní; místní za nimi zůstanou a dopošlou se
        const applyServer = (a, state) => {
            const user = ctx.signedUser();
            if (user) { server = { userId: user.id, friday: state.friday, state }; serverAt = Date.now(); }
            if (state.friday !== a.day) return false;
            const bits = W.bitsOf(state.bitmap, state.answered);
            for (let i = 0; i < state.answered; i++) if (!a.results[i] || a.results[i].correct !== bits[i]) a.results[i] = { correct: bits[i], points: null, ms: 0 };
            if (a.open && a.open.index < state.answered) a.open = null;
            a.server = fromServer(state);
            a.synced = state.answered;
            if (state.finished) a.done = true;
            if (a === attempt) store(a);
            return true;
        };
        // Pokus víkendu pro tohoto hráče: hostovi patří pokus zařízení, přihlášenému jeho (nebo hostovský, který si tím převezme)
        const reconcile = (a, srv, friday) => {
            const user = ctx.signedUser();
            if (!user) return a;
            let own = a && (a.owner === user.id || a.owner === 'host') ? a : null;
            if (own) own.owner = user.id;
            if (!srv) return own;
            if (srv.started) {
                if (!own) own = W.newAttempt(friday, user.id);
                applyServer(own, srv);
                return own;
            }
            if (own) own.synced = -1;
            return own;
        };
        // Odesílání odpovědí po sobě; true = server má vše, false = nepodařilo se, null = databáze Víkendový kvíz nemá
        const push = async (a) => {
            const user = ctx.signedUser();
            if (!a || !ranked() || a.owner !== user.id) return false;
            // Každou odpověď posílá jen ten, komu patří: přihlásí-li se mezitím v jiné kartě jiný účet, zbytek počká na návrat prvního
            const mine = () => { const now = ctx.signedUser(); return ranked() && Boolean(now) && now.id === user.id; };
            let retried = false;
            for (;;) {
                try {
                    if (!mine()) return false;
                    if (a.synced < 0) {
                        const state = await ctx.Social.weekendQuizStart();
                        if (!state) return null;
                        if (!applyServer(a, state)) return false;
                    }
                    while (a.synced < a.results.length) {
                        if (!mine()) return false;
                        const i = a.synced;
                        const state = await ctx.Social.weekendQuizAnswer(a.day, i, a.results[i]);
                        if (!state) return null;
                        if (!applyServer(a, state) || a.synced <= i) return false;
                    }
                    return true;
                } catch (error) {
                    // Server odpověď odmítl (má jinou, chybí mu předchozí): načte se jeho stav a zbytek se dopošle; podruhé už se nezkouší
                    if (retried || !error || !(error.status >= 400 && error.status < 500) || error.status === 401 || !mine()) return false;
                    retried = true;
                    const state = await ctx.Social.weekendQuizState().catch(() => null);
                    if (!state || !applyServer(a, state)) return false;
                    if (!state.started) a.synced = -1;
                }
            }
        };
        const syncNow = (a = attempt) => { sync = sync.then(() => ctx.flushPendingSnapshots()).then(() => push(a)).catch(() => false); return sync; };
        // Neodeslané odpovědi se dopošlou samy: po přihlášení, obnovení spojení, návratu do aplikace a dál s rostoucím odstupem
        const flush = async () => {
            clearTimeout(retryTimer);
            retryTimer = null;
            if (!ranked()) return;
            const now = weekendNow();
            if (!now) return;
            const user = ctx.signedUser();
            if (!attempt || attempt.day !== now.friday) {
                const stored = loadState(now.friday).attempt;
                if (!stored || stored.day !== now.friday) return;
                attempt = stored;
            }
            const a = attempt;
            if (!W.unsentAttempt(a, user.id, now.friday)) { retryTries = 0; return; }
            if (a.owner === 'host') { a.owner = user.id; a.synced = -1; store(a); }
            const done = await syncNow(a);
            if (done === true || done === null) {
                retryTries = 0;
                if (a.done && a === attempt && ctx.screen === 'vikend-done') renderResult();
                if (ctx.mainShown()) ctx.paintHome();
                return;
            }
            if (a !== attempt || !weekendNow()) return;
            retryTimer = setTimeout(flush, W.retryDelay(retryTries));
            retryTries += 1;
        };
        // Stav serveru pro řádek na úvodu (nejvýš jednou za 5 minut)
        const refresh = async (force = false) => {
            const now = weekendNow();
            if (!now || !ranked()) return;
            const user = ctx.signedUser();
            if (!force && server && server.userId === user.id && server.friday === now.friday && Date.now() - serverAt < 5 * 60000) return;
            serverAt = Date.now();
            try {
                const state = await ctx.Social.weekendQuizState();
                server = { userId: user.id, friday: state && state.friday ? state.friday : now.friday, state };
            } catch (error) { serverAt = 0; return; }
            if (ctx.mainShown()) ctx.paintHome();
        };

        // --- Řádek mezi Dnešními výzvami (jen o víkendu s Víkendovým kvízem) ---
        const homeView = (friday) => {
            const state = loadState(friday);
            const user = ctx.signedUser();
            const a = state.attempt && state.attempt.day === friday && (!user || state.attempt.owner === 'host' || state.attempt.owner === user.id) ? state.attempt : null;
            const srv = serverState(friday);
            let summary = a ? W.attemptSummary(a) : null;
            let done = Boolean(a && a.done);
            if (srv && srv.started && (!summary || srv.answered >= summary.answered)) { summary = fromServer(srv); done = done || srv.finished; }
            const status = done ? 'done' : (summary && summary.answered) || (a && a.open) ? 'progress' : 'new';
            return { status, answered: summary ? summary.answered : 0, summary, rank: a && a.rank ? a.rank.rank : null };
        };
        // Pro Přehled dne: dnešní stav i s pátkem víkendu, null = kvíz teď neběží
        const dayView = () => { const now = weekendNow(); return now ? { friday: now.friday, ...homeView(now.friday) } : null; };
        const homeTile = () => {
            const now = weekendNow();
            if (!now) return '';
            const homeState = homeView(now.friday);
            const tile = W.homeTile({ ...homeState, okruh: okruhOf(now.friday, now.topic).label });
            return ctx.specialTile({
                id: 'weekend-quiz-card', key: 'weekend-quiz', action: 'vikend-open', art: 'vikend', artHtml: tile.artHtml, badge: '2× XP', title: 'Víkendový kvíz', text: tile.text, label: tile.label, dot: tile.fresh ? 'data-weekend-new' : '',
                attrs: `data-weekend-status="${homeState.status}"`, done: homeState.status === 'done', cta: homeState.status === 'progress' ? 'Hrát dál' : 'Hrát'
            });
        };

        // --- Úvod ---
        const open = async () => {
            if (!W || opening || ctx.isLoading) return;
            opening = true;
            try {
                let friday = (weekendNow() || {}).friday || null;
                let srv;
                if (ranked()) {
                    ctx.screen = 'vikend';
                    ctx.renderLoading('Načítám Víkendový kvíz');
                    ctx.updateControlsUI();
                    srv = await ctx.within(ctx.Social.weekendQuizState().catch(() => undefined), 6000);
                    const user = ctx.signedUser();
                    if (srv) { server = { userId: user.id, friday: srv.friday || friday, state: srv }; serverAt = Date.now(); }
                    if (srv === null) server = { userId: user.id, friday, state: null };
                    // Víkend určuje server (telefon může mít jiný čas)
                    if (srv) friday = srv.friday;
                }
                if (!friday || !W.ORDER[Weekend.topicOf(friday)]) {
                    ctx.showToast('Víkendový kvíz teď neběží. Další přijde o příštím tematickém víkendu.');
                    ctx.renderHome();
                    return;
                }
                const state = loadState(friday);
                const local = state.attempt && state.attempt.day === friday ? state.attempt : null;
                attempt = reconcile(local, srv, friday);
                if (attempt) store(attempt);
                // Všech deset otázek zodpovězených v tomto zařízení bez připsaných XP (aplikace se zavřela před „Dokončit“): dokončí se teď
                const playedHere = Boolean(attempt) && attempt.results.length === W.QUESTIONS && attempt.results.every(row => row.points !== null);
                if (attempt && playedHere && !attempt.xp) { finish(); return; }
                if (attempt && (attempt.done || W.nextIndex(attempt) < 0)) { if (attempt.done) showResult(); else finish(); return; }
                renderIntro(friday, srv === null);
            } finally {
                opening = false;
            }
        };
        const renderIntro = (friday, offline = false) => {
            ctx.screen = 'vikend';
            ctx.closePlaceInfo();
            const w = weekendOf(friday);
            ctx.appContent.innerHTML = W.introHtml({
                friday, title: w.title, okruh: w.okruh.label, topic: w.topic, topicTitle: w.topicTitle, answered: attempt ? attempt.results.length : 0, open: Boolean(attempt && attempt.open),
                guest: !ranked() && Boolean(ctx.Auth && ctx.Auth.isConfigured()), offline: offline && ranked()
            });
            ctx.renderIcons(ctx.appContent);
            ctx.appContent.scrollTo(0, 0);
            ctx.updateControlsUI();
            // Scéna v úvodu (hra-hero) jen, když se úvod s ní vejde bez posouvání
            if (ctx.fitHero) ctx.fitHero(document.getElementById('weekend-intro'));
            // První (další) otázka se připraví, zatímco hráč čte pravidla
            const a = attempt || W.newAttempt(friday, 'host');
            const next = W.nextIndex(a);
            setTimeout(() => { if (ctx.screen === 'vikend' && next >= 0) prepare(a, next); }, 300);
        };
        const start = () => {
            if (!W || ctx.isLoading) return;
            const user = ctx.signedUser();
            const now = weekendNow();
            // Víkend ze serveru (načtený před chvílí) má přednost před časem telefonu
            const fresh = user && server && server.userId === user.id && server.state && Date.now() - serverAt < 10 * 60000 ? server.state.friday : undefined;
            const friday = fresh !== undefined ? fresh : now ? now.friday : null;
            if (!friday) { attempt = null; ctx.showToast('Víkendový kvíz už skončil.'); ctx.renderHome(); return; }
            if (!attempt || attempt.day !== friday) attempt = W.newAttempt(friday, user ? user.id : 'host');
            if (attempt.done) { showResult(); return; }
            store(attempt);
            // Přihlášený: server založí pokus (a začne měřit čas) hned, ještě během načítání první otázky
            if (ranked() && attempt.owner === user.id) syncNow(attempt);
            play(W.nextIndex(attempt));
        };

        // --- Otázky ---
        // Otázka index: uložená na serveru (zamrzlá, stejná pro všechny), jinak položka z plánu víkendu (u rozehraného pokusu uložená)
        const build = async (a, i) => {
            const seed = W.questionSeed(a.day, i);
            const frozen = (await ctx.timed('zamrzle', ctx.frozenQuestions([seed])))[seed];
            if (frozen && (!known(a.day) || Otazka.marked(frozen))) {
                await ctx.loadTopic(frozen.topic).catch(() => null);
                return { data: ctx.playableSnapshot(frozen) ? ctx.upgradeRoundData(frozen) : null, late: null };
            }
            const topic = Weekend.topicOf(a.day);
            if (!ctx.TOPIC_BY_ID[topic]) return { data: null, late: null };
            const topicCtx = ctx.ctxAsOf(await ctx.timed('temata', ctx.loadTopic(topic)), a.day);
            if (known(a.day)) return buildKnown(a.day, i, topicCtx, seed);
            const full = W.planFor(a.day, topic, topicCtx.items);
            const saved = a.plan[i];
            let item = saved && saved.topic === topic ? topicCtx.byId.get(saved.q) : null;
            if (!item) {
                const entry = full.plan[i];
                item = entry ? topicCtx.byId.get(entry.q) : null;
            }
            if (!item) return { data: null, late: null };
            const kind = kindAt(a.day, full, topicCtx, i);
            // Seřaď: čtyři známé položky okruhu podle čísla z dat (u hradů rok vzniku); otázka patří položce slotu (je mezi čtyřmi)
            const ordered = kind === 'order' ? orderRound(item, topicCtx, full.category, seed) : null;
            const built = ordered || await ctx.timed('sestaveni', ctx.createRoundData(item, topicCtx, ctx.createSeededRandom(seed),
                { mode: 'vikend', stableChoices: true, day: a.day, ...(kind === 'map' ? { map: true } : kind && kind !== 'order' ? { kind } : {}) }));
            return ctx.timed('ulozeni-otazky', ctx.settleSnapshot(seed, built));
        };
        // Víkendy od 1. 1. 2027: plán z vlastních otázek okruhu a z dat (vikend-vyber.js), bez věcí, které má v okolních dnech Kvíz dne nebo
        // Dnešní otázky. Otázku bez značky (vikend-otazka.js mark) uložila starší verze aplikace s jiným výběrem: nehraje se
        const planKnown = async (friday, topicCtx) => {
            const topic = topicCtx.topic.id;
            const bank = await ctx.loadBank(topic);
            return Vyber.planFor(friday, topic, bank, ctx.DailyQuiz.around(friday, topic, ctx.quizGroups(), { items: topicCtx.items }, Vyber.APART, Vyber.APART));
        };
        const roundOf = async (friday, i, topicCtx, seed) => {
            const { okruh, plan } = await planKnown(friday, topicCtx);
            const entry = plan[i];
            if (!entry) return null;
            const rng = ctx.createSeededRandom(seed);
            if (entry.own) return entry.kind === 'rada' ? Otazka.radaRound(entry, topicCtx, okruh, rng) : Otazka.ownRound(entry, topicCtx, okruh, rng);
            const item = topicCtx.byId.get(entry.q);
            if (!item) return null;
            const special = entry.kind === 'mapa' || entry.kind === 'nazev' ? null : Otazka.specialQuestion(entry.kind, item, Otazka.knownCtx(topicCtx, item), seed, friday);
            return Otazka.mark(await ctx.timed('sestaveni', ctx.createRoundData(item, Otazka.knownCtx(topicCtx, item), rng, { mode: 'vikend', stableChoices: true, day: friday, kind: 'name', map: entry.kind === 'mapa', question: special })));
        };
        const buildKnown = async (friday, i, topicCtx, seed) => {
            const data = await roundOf(friday, i, topicCtx, seed);
            if (!data) return { data: null, late: null };
            const out = await ctx.timed('ulozeni-otazky', ctx.settleSnapshot(seed, data));
            const ours = (outcome) => (outcome && !outcome.error && !Otazka.marked(outcome.stored) ? { stored: null } : outcome);
            return { data: Otazka.marked(out.data) ? out.data : data, late: out.late ? out.late.then(ours) : null };
        };
        // Druh otázky slotu i (weekend-quiz.js kindsFor): z toho, na co se jde zeptat u položek celého plánu víkendu (mapa, Seřaď, druhy
        // tématu); u víkendů před W.VARIETY_FROM '' (jako dřív)
        const orderPool = (topicCtx, category) => topicCtx.items.filter(other => other.c === category && other.k === 1 && !other.nq);
        const orderFits = (item, topicCtx, pool) => Boolean(ctx.Numeric) && ctx.Numeric.specsFor(topicCtx.topic.id)
            .some(spec => spec.order && ctx.Numeric.isEligible(spec, item) && pool.filter(other => ctx.Numeric.isEligible(spec, other)).length >= 4);
        const kindOptions = (item, topicCtx, pool) => [
            ...(ctx.MapQuestion && ctx.MapQuestion.candidate(item, topicCtx) ? ['map'] : []),
            ...(orderFits(item, topicCtx, pool) ? ['order'] : []),
            ...(topicCtx.topic.weekendKinds ? topicCtx.topic.weekendKinds(item, topicCtx) : [])
        ];
        const kindAt = (friday, full, topicCtx, i) => {
            if (friday < W.VARIETY_FROM) return '';
            const pool = orderPool(topicCtx, full.category);
            return W.kindsFor(friday, full.plan.map(entry => { const one = topicCtx.byId.get(entry.q); return one ? kindOptions(one, topicCtx, pool) : []; }))[i] || '';
        };
        const orderRound = (item, topicCtx, category, seed) => {
            if (!ctx.Numeric) return null;
            const planned = ctx.Numeric.plan({ topic: topicCtx.topic, item, pool: orderPool(topicCtx, category), rng: ctx.createSeededRandom(`${seed}:cisla`), force: 'order' });
            const data = planned && planned.ids.includes(item.q) ? ctx.Numeric.buildRound(planned, topicCtx) : null;
            return data ? { ...data, id: item.q, title: item.t || item.n } : null;
        };
        // Další otázka se připraví dopředu, zatímco hráč odpovídá (stejný výběr i semínko jako po klepnutí, jen dřív)
        const prepare = (a, i) => {
            if (!a || i < 0 || i >= W.QUESTIONS || a.results.length > i) return;
            if (attempt && attempt.day === a.day && ctx.mode === 'vikend' && index >= i && (ctx.isLoading || ctx.screen === 'round')) return;
            const key = `${a.day}:${i}`;
            if (prepared && prepared.key === key) return;
            const promise = build(a, i).then(out => out.data).catch(error => { console.error(error); return null; });
            prepared = { key, promise };
        };
        const takePrepared = (a, i) => {
            const entry = prepared && prepared.key === `${a.day}:${i}` ? prepared : null;
            prepared = null;
            return entry ? entry.promise : null;
        };
        const play = (i) => {
            if (!attempt) return;
            if (i < 0) { finish(); return; }
            const a = attempt;
            index = i;
            ctx.mode = 'vikend';
            ctx.runRound(async () => {
                const ready = await takePrepared(a, i);
                if (ready) return { prepared: ready };
                const out = await build(a, i);
                return out.data ? { prepared: out.data, late: out.late, snapshotSeed: W.questionSeed(a.day, i) } : { item: null };
            }, ctx.TOPIC_BY_ID[Weekend.topicOf(a.day)] || null);
        };
        // Otázka je na obrazovce: vždy výběr z možností, čas od prvního zobrazení (po návratu běží dál), nápovědy jako před zavřením
        const roundReady = () => {
            const round = ctx.round;
            const current = ctx.current;
            if (!attempt || !round || !current) return;
            round.variant = 'choices';
            const openNow = attempt.open && attempt.open.index === index ? attempt.open : { index, at: Date.now(), hint: 1 };
            round.timerStart = openNow.at;
            round.hintLevel = Math.min(Math.max(1, openNow.hint || 1), ctx.getLevelCount(current));
            attempt.open = openNow;
            if (!attempt.plan[index] || attempt.plan[index].topic !== current.topic || attempt.plan[index].q !== current.id) attempt.plan[index] = { topic: current.topic, q: current.id };
            store(attempt);
            const a = attempt;
            const next = index + 1;
            setTimeout(() => { if (attempt === a) prepare(a, next); }, 300);
        };
        // Otázka se upravila podle serveru (jiný hráč ji uložil dřív): nápovědy k předchozí verzi se nepočítají
        const lateReset = () => {
            if (attempt && attempt.open && attempt.open.index === index) attempt.open.hint = 1;
            roundReady();
        };
        // Při každém překreslení otázky: použité nápovědy do uloženého stavu (zavření aplikace je nevrátí)
        const keepOpen = () => {
            const round = ctx.round;
            if (!attempt || !round || round.answered || !attempt.open || attempt.open.index !== index || attempt.open.hint === round.hintLevel) return;
            attempt.open.hint = round.hintLevel;
            store(attempt);
        };
        const record = () => {
            const round = ctx.round;
            if (!attempt || !round || attempt.results.length !== index) return;
            const ms = Math.max(0, Date.now() - (round.timerStart || Date.now()));
            const details = ctx.answerDetails();
            attempt.results.push({ correct: Boolean(round.correct), points: round.correct ? Math.min(W.MAX_POINTS, round.points) : 0, ms: Math.min(ms, 3600000),
                ...(details.answer ? { answer: details.answer } : {}), hints: details.hints });
            attempt.open = null;
            store(attempt);
        };
        const answered = () => { if (attempt) syncNow(attempt); };
        // Dílky postupu v hlavičce (denni-vzhled.js) jako v Kvízu dne
        const postup = () => {
            if (!attempt) return null;
            const summary = W.attemptSummary(attempt);
            return { key: `vikend:${attempt.day}`, total: W.QUESTIONS, bits: W.bitsOf(summary.bitmap, summary.answered), now: index };
        };
        const nextLabel = () => (attempt && attempt.results.length < W.QUESTIONS ? `Další otázka (${attempt.results.length + 1}/${W.QUESTIONS})` : 'Dokončit Víkendový kvíz');
        const next = () => { if (attempt) play(W.nextIndex(attempt)); else ctx.renderHome(); };
        const retry = () => { if (attempt) play(index); else ctx.renderHome(); };
        const runningScore = () => (attempt ? Math.max(W.attemptSummary({ ...attempt, server: null }).score, attempt.server ? attempt.server.score || 0 : 0) : null);
        // Místo v horní liště: během otázky téma a pořadí otázky, na úvodu a výsledku víkend
        const place = () => {
            if (ctx.screen === 'round' && ctx.current) {
                const topic = ctx.TOPIC_BY_ID[ctx.current.topic] || null;
                return { icon: topic ? topic.icon : 'calendar-days', text: `Víkendový kvíz · ${index + 1}/${W.QUESTIONS}`, topic };
            }
            const friday = attempt ? attempt.day : (weekendNow() || {}).friday;
            return { icon: 'calendar-days', art: 'vikend', text: `Víkendový kvíz${friday ? ` · ${W.rangeOf(friday)}` : ''}`, topic: null };
        };

        // --- Konec a výsledek ---
        // XP jednou za víkend a zařízení (dohrání, bez chyby), počítadla odznaků a víkendový balíček do Hnízda, pak výsledek s pořadím
        const finish = async () => {
            const a = attempt;
            if (!a) { ctx.renderHome(); return; }
            a.open = null;
            a.done = true;
            store(a);
            view = { friday: a.day, tab: 'all', board: null, friends: null };
            if (ranked() && a.owner === ctx.signedUser().id) {
                renderResult();
                await ctx.within(syncNow(a), 8000);
            }
            award(a);
            showResult();
        };
        const award = (a) => {
            const state = loadState(a.day);
            const summary = W.attemptSummary(a);
            const kept = state.days[a.day] || {};
            state.days[a.day] = { ...summary, done: true, xp: Boolean(kept.xp || a.xp), at: kept.at || Date.now() };
            state.attempt = a;
            if (kept.xp || a.xp) { ctx.writeJson(W.KEY, state); return; }
            a.xp = W.xpFor({ correct: summary.correct });
            state.days[a.day].xp = true;
            ctx.writeJson(W.KEY, state);
            const before = ctx.loadProgress();
            const progress = { ...before, xp: before.xp + a.xp.total };
            ctx.chronicleLog({ xp: a.xp.total });
            const perfect = summary.correct >= W.QUESTIONS;
            progress.counters.weekendDone = (progress.counters.weekendDone || 0) + 1;
            if (perfect) progress.counters.weekendPerfect = (progress.counters.weekendPerfect || 0) + 1;
            ctx.nestGame('vikend', { friday: a.day, perfect });
            const titles = ctx.grantBadges(progress);
            ctx.saveProgress(progress);
            ctx.announce(ctx.levelProgress(before.xp).level, ctx.levelProgress(progress.xp).level, titles);
            ctx.settleGoals();
            ctx.applyLook();
            ctx.syncProgress();
        };
        const showResult = () => {
            if (!attempt) return;
            if (!view || view.friday !== attempt.day) view = { friday: attempt.day, tab: 'all', board: null, friends: null };
            // Víkend do záznamu zařízení i u pokusu, který se dohrál jinde (přihlášený na jiném zařízení)
            const state = loadState(attempt.day);
            if (!state.days[attempt.day] || !state.days[attempt.day].done) {
                state.days[attempt.day] = { ...W.attemptSummary(attempt), done: true, xp: Boolean(attempt.xp) };
                state.attempt = attempt;
                ctx.writeJson(W.KEY, state);
            }
            renderResult();
            loadBoard();
        };
        const renderResult = () => {
            if (!attempt) return;
            const keep = ctx.screen === 'vikend-done' ? ctx.appContent.scrollTop : 0;
            ctx.screen = 'vikend-done';
            ctx.closePlaceInfo();
            const user = ctx.signedUser();
            const summary = W.attemptSummary(attempt);
            const ranking = ranked() && attempt.owner === user.id;
            const pending = ranking && Boolean(server) && server.state !== null && (attempt.synced < 0 || attempt.synced < attempt.results.length);
            const w = weekendOf(attempt.day);
            const running = weekendNow();
            const canLogin = Boolean(ctx.Auth && ctx.Auth.isConfigured() && ctx.Social) && !user;
            ctx.appContent.innerHTML = W.resultHtml({
                friday: attempt.day, title: w.title, okruh: w.okruh.label, topic: running && running.topic === w.topic ? w.topic : '', topicTitle: w.topicTitle, summary, xp: attempt.xp,
                guest: !ranking, canLogin, closed: summary.answered < W.QUESTIONS, pending, over: !running || running.friday !== attempt.day,
                ranking: ranking ? { tab: view.tab, board: view.board, friends: view.friends } : null, rank: attempt.rank || null,
                answers: hasAnswers(attempt), next: (cls) => ctx.nextGameButton('weekend-quiz', cls)
            }, ctx.helpers());
            ctx.renderIcons(ctx.appContent);
            ctx.appContent.scrollTo(0, keep);
            ctx.updateControlsUI();
            // Pohyb výsledku (pohyb.js) jako u Kvízu dne: jednou za pokus (víkend a hráč), za 10/10 zlatý déšť
            if (ctx.resultMotion && ctx.Pohyb) {
                ctx.resultMotion(document.querySelector('#weekend-result [data-weekend-card]'), {
                    key: ctx.Pohyb.keyOf('vikend', attempt.day, attempt.owner), score: '[data-weekend-score]', cells: '[data-weekend-grid] > span', gold: summary.correct === W.QUESTIONS
                });
            }
        };
        const paintRanking = () => {
            const section = document.getElementById('weekend-ranking');
            if (!section || ctx.screen !== 'vikend-done' || !view) return;
            section.outerHTML = W.rankingHtml({ tab: view.tab, board: view.board, friends: view.friends }, ctx.helpers());
            ctx.renderIcons(ctx.appContent);
        };
        const loadBoard = async () => {
            const a = attempt;
            const v = view;
            if (!a || !v || !ranked() || a.owner !== ctx.signedUser().id) return;
            // Neodeslané odpovědi nejdřív (jinak by hráč v pořadí chyběl)
            if (a.synced < a.results.length) await ctx.within(syncNow(a), 8000);
            const [board, friends] = await Promise.all([ctx.Social.weekendQuizBoard(a.day).catch(() => false), ctx.Social.weekendQuizFriends(a.day).catch(() => false)]);
            if (view !== v || attempt !== a) return;
            v.board = board || false;
            v.friends = friends || false;
            if (board && board.me) { a.rank = { rank: board.me.rank, total: board.total }; store(a); }
            if (ctx.screen === 'vikend-done') renderResult();
        };
        // Moje odpovědi z karty výsledku: otázku po otázce má jen zařízení, na kterém se hrálo
        const hasAnswers = (a) => a.results.length > 0 && a.results.every(ctx.hasDetails);
        const questionList = async (a) => {
            const seeds = Array.from({ length: W.QUESTIONS }, (_, i) => W.questionSeed(a.day, i));
            const frozen = await ctx.frozenQuestions(seeds);
            return Promise.all(seeds.map(async (seed, i) => {
                try { const data = frozen[seed] && (!known(a.day) || Otazka.marked(frozen[seed])) ? frozen[seed] : (await build(a, i)).data; return data ? ctx.describeSnapshot(data) : null; }
                catch (error) { console.error(error); return null; }
            }));
        };
        const answers = () => {
            if (!attempt || !hasAnswers(attempt)) return;
            const summary = W.attemptSummary(attempt);
            const user = ctx.signedUser();
            const id = user ? user.id : 'host';
            ctx.openBreakdown({
                def: { count: W.QUESTIONS }, alone: true, players: [{ user_id: id, player: { ...ctx.helpers().meRow, id }, correct: summary.correct, points: summary.score, time_ms: summary.time_ms }],
                questions: questionList(attempt), local: attempt.results, load: () => ({})
            });
        };
        const setTab = (tab) => { if (view) { view.tab = tab === 'friends' ? 'friends' : 'all'; paintRanking(); } };
        const share = () => {
            if (!attempt || !ctx.ShareCard) return;
            const summary = W.attemptSummary(attempt);
            ctx.ShareCard.shareText({ text: W.shareText({ appName: ctx.APP_NAME, okruh: weekendOf(attempt.day).okruh.label, summary, url: ctx.appUrl() }) }, { toast: ctx.showToast, copied: 'Výsledek je zkopírovaný ve schránce' });
        };
        // Přihlášení z výsledku: po návratu se výsledek otevře znovu a zapíše na účet (když tam Víkendový kvíz ještě není)
        const login = () => { ctx.writeJson(LOGIN_KEY, attempt ? attempt.day : true); if (ctx.Auth) ctx.startLogin(); };
        const afterLogin = () => {
            flush();
            if (!ctx.readJson(LOGIN_KEY)) return;
            try { localStorage.removeItem(LOGIN_KEY); } catch (e) { /* bez úložiště se nic nepamatuje */ }
            if (ctx.screen === 'home' || ctx.screen === 'vikend-done') open();
        };
        const isScreen = (screen) => screen === 'vikend' || screen === 'vikend-done';
        const home = () => ctx.renderHome();

        // Běží Víkendový kvíz (jeho řádek je na záložce Dnes): app.js pak nevykreslí pruh tematického víkendu
        const live = () => Boolean(weekendNow());
        return { homeTile, dayView, live, refresh, flush, afterLogin, open, start, roundReady, lateReset, keepOpen, record, answered, nextLabel, next, retry, runningScore, place, postup, answers, setTab, share, login, isScreen, home };
    };
    return { create };
});
