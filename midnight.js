// Půlnoční výzva (docs/sovicka/21 a 149): silvestrovský kvíz. Hraje se jen od 31. 12. 18:00 do 1. 1. 23:59 (pražský čas), den předem
// a 31. 12. do 18:00 ukáže záložka Dnes jen upoutávku s pravidly, jindy nic. Dvanáct otázek, co se ptá, vybírá pulnoc-vyber.js. Kdo
// odpoví správně aspoň na PASS, dostane jednou za Silvestr Novoroční vejce do Hnízda (nest.js midnightReward) a hrát jde znovu,
// kolikrát chce (o rekord a XP se stropem za Silvestr). Rozehraná hra počká do konce výzvy (bezi).
// Čistá logika bez DOMu a sítě (časové okno, XP, uložený stav, texty karty a obrazovek jako HTML); hru a okna má pulnoc-ui.js, otázky
// a kartu odpovědi app.js v oddílu Bleskovka a Přežití (druh režimu 'midnight', modes.js MODES.midnight).
// Stav jen v zařízení (mudrlant.pulnoc, každý účet svůj): rekord, XP, co se už ptalo a rozehraná hra. Vejce hlídá Hnízdo pod klíčem
// odměny pulnoc|<rok>, takže jen jednou i na více zařízeních.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantMidnight = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.pulnoc';
    const QUESTIONS = 12;
    const PASS = 8;
    const OPEN_HOUR = 18;
    // Kolik už položených otázek si hra pamatuje, než se smějí vrátit (pulnoc-vyber.js videne)
    const SEEN_MAX = 3000;
    // XP: za každou správnou odpověď, za Silvestr nejvýš XP_CAP (bez bonusu), bonus za první splněnou výzvu
    const XP_PER = 4;
    const XP_CAP = 150;
    const PASS_XP = 50;
    // Obrázek karty a režimu (icons/topics, docs/OBRAZKY.md č. 1526): budík na půlnoc s ohňostrojem
    const ART_FINAL = 'pulnocni-vyzva';
    const ART = ART_FINAL;

    // --- Pražský čas ---
    const pragueNow = (now = Date.now()) => {
        const date = new Date(now);
        try {
            const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
            const get = (type) => (parts.find(part => part.type === type) || {}).value;
            const out = { day: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) % 24, minute: Number(get('minute')) };
            if (/^\d{4}-\d{2}-\d{2}$/.test(out.day) && Number.isFinite(out.hour)) return out;
        } catch (error) { /* bez Intl se vezme UTC + 1 */ }
        const shifted = new Date(now + 3600000);
        return { day: shifted.toISOString().slice(0, 10), hour: shifted.getUTCHours(), minute: shifted.getUTCMinutes() };
    };
    // Okno výzvy: { phase: 'open' | 'soon' (31. 12. do 18:00) | 'zitra' (30. 12.) | '', season: rok Silvestra, day }. force = vývojářský režim (otevřeno kdykoli; Silvestr
    // podle data: od července letošní, jinak loňský)
    const windowOf = (now = Date.now(), { force = false } = {}) => {
        const { day, hour } = pragueNow(now);
        const year = Number(day.slice(0, 4));
        const md = day.slice(5);
        if (md === '12-31') return { phase: hour >= OPEN_HOUR || force ? 'open' : 'soon', season: year, day };
        if (md === '01-01') return { phase: 'open', season: year - 1, day };
        if (md === '12-30' && !force) return { phase: 'zitra', season: year, day };
        if (force) return { phase: 'open', season: Number(md.slice(0, 2)) >= 7 ? year : year - 1, day };
        return { phase: '', season: 0, day };
    };
    const isOpen = (now, opts) => windowOf(now, opts).phase === 'open';

    // --- Splnění a XP ---
    const passed = ({ score = 0, asked = 0 } = {}) => asked >= QUESTIONS && score >= PASS;
    const plural = (count, one, few, many) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;

    // --- Uložený stav: { v: 1, seasons: { '2026': { plays, best, xp, passed } }, videne: [klíče otázek od nejstarší], bezi: rozehraná hra } ---
    const count = (value, max = 100000) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);
    const texts = (value, max) => (Array.isArray(value) ? value.filter(entry => typeof entry === 'string' && entry && entry.length <= 80).slice(-max) : []);
    // Rozehraná hra: { season, plan, klice, zneni, asked, score, missed, data (poslední ukázaná otázka), answered }. Poškozená se zahodí
    const parseRunning = (raw) => {
        if (!raw || typeof raw !== 'object' || !/^\d{4}$/.test(String(raw.season)) || !Array.isArray(raw.plan) || raw.plan.length !== QUESTIONS) return null;
        if (!raw.plan.every(slot => slot && typeof slot.druh === 'string' && typeof slot.topic === 'string')) return null;
        const asked = count(raw.asked, QUESTIONS);
        const choices = raw.data && raw.data.question && raw.data.question.choices;
        if (!asked || (!raw.answered && !Array.isArray(choices))) return null;
        return { season: Number(raw.season), plan: raw.plan, klice: texts(raw.klice, QUESTIONS), zneni: texts(raw.zneni, QUESTIONS), asked, score: count(raw.score, asked),
            missed: Array.isArray(raw.missed) ? raw.missed.filter(miss => miss && typeof miss === 'object').slice(0, QUESTIONS) : [], data: raw.answered ? null : raw.data, answered: raw.answered === true };
    };
    const parse = (raw) => {
        const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        const seasons = {};
        const list = data.seasons && typeof data.seasons === 'object' ? data.seasons : {};
        for (const [season, row] of Object.entries(list)) {
            if (!/^\d{4}$/.test(season) || !row || typeof row !== 'object') continue;
            seasons[season] = { plays: count(row.plays), best: count(row.best, QUESTIONS), xp: count(row.xp, 100000), passed: row.passed === true };
        }
        const videne = texts(data.videne, SEEN_MAX);
        const bezi = parseRunning(data.bezi);
        return { v: 1, seasons, ...(videne.length ? { videne } : {}), ...(bezi ? { bezi } : {}) };
    };
    const seasonOf = (state, season) => state.seasons[String(season)] || { plays: 0, best: 0, xp: 0, passed: false };
    // Položená otázka jde v paměti na konec (nejnovější); rozehraná hra téhle výzvy, nebo null
    const see = (state, key) => ({ ...state, videne: [...(state.videne || []).filter(entry => entry !== key), key].slice(-SEEN_MAX) });
    const running = (state, season) => (state.bezi && state.bezi.season === season ? state.bezi : null);
    const run = (state, bezi) => { const { bezi: old, ...rest } = state; return bezi ? { ...rest, bezi } : rest; };
    // Konec hry: zapíše rekord, pokusy a XP. Vrací { state, row, before, pass, firstPass, record, xp: { total, parts, note } }
    const finish = (state, season, { score = 0, asked = 0 } = {}) => {
        const before = seasonOf(state, season);
        const points = Math.min(QUESTIONS, count(score, QUESTIONS));
        const pass = passed({ score: points, asked });
        const firstPass = pass && !before.passed;
        const earned = points * XP_PER;
        const paid = Math.min(earned, Math.max(0, XP_CAP - before.xp));
        const parts = [];
        if (paid > 0) parts.push({ label: `za ${plural(points, 'správnou odpověď', 'správné odpovědi', 'správných odpovědí')}`, xp: paid });
        if (firstPass) parts.push({ label: 'za splněnou Půlnoční výzvu', xp: PASS_XP });
        const note = earned > paid ? `Strop ${XP_CAP} XP za Půlnoční výzvu je ${paid > 0 ? 'naplněný' : 'vyčerpaný'}, rekord se počítá dál.` : '';
        const row = { plays: before.plays + 1, best: Math.max(before.best, points), xp: before.xp + paid, passed: before.passed || pass };
        const next = run({ ...state, seasons: { ...state.seasons, [String(season)]: row } }, null);
        return { state: next, row, before, pass, firstPass, record: before.plays > 0 && points > before.best, xp: { total: paid + (firstPass ? PASS_XP : 0), parts, note } };
    };

    // --- Texty a HTML (escape v modulu; app.js dodá obrázky přes helpers) ---
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const EGG_LINE = `Za ${PASS} správných odpovědí dostaneš Novoroční vejce. Jinde ho nezískáš.`;
    const TIME_LINE = '31.\u00a012. od 18:00 do konce 1.\u00a0ledna';
    const rules = () => [
        { icon: 'calendar', text: `Hraje se ${TIME_LINE}.` },
        { icon: 'layers', text: `${QUESTIONS} otázek z různých témat, některé o Silvestru a Novém roce. Na začátku jsou lehké, ke konci těžší.` },
        { icon: 'repeat', text: 'Pokusů máš, kolik chceš, a otázky jsou pokaždé jiné. Vejce dostaneš jen jednou.' },
        { icon: 'clock', text: 'Bez nápověd, zato bez časového limitu.' }
    ];
    const rulesHtml = () => `
                <ul data-midnight-rules class="flex flex-col gap-2.5 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200/70 short:gap-2 short:p-3 dark:bg-slate-800 dark:ring-slate-700/70">
                    ${rules().map(rule => `<li class="flex items-center gap-2.5 text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200"><i data-lucide="${rule.icon}" class="h-5 w-5 shrink-0 text-gold-600 dark:text-gold-300"></i><span>${esc(rule.text)}</span></li>`).join('')}
                </ul>`;
    const skyHtml = ({ art, title, sub, tag = 'h2' }) => `
                <div class="midnight-sky relative flex items-center gap-3 overflow-hidden rounded-2xl p-3.5 text-white shadow-md ring-1 ring-gold-400/60 short:p-3">
                    <span aria-hidden="true" class="midnight-stars absolute inset-0"></span>
                    <span class="relative shrink-0">${art('h-16 w-16 short:h-14 short:w-14')}</span>
                    <div class="relative min-w-0">
                        <${tag} class="text-2xl font-black leading-tight">${esc(title)}</${tag}>
                        <p class="text-[13px] font-semibold leading-snug text-gold-100">${esc(sub)}</p>
                    </div>
                </div>`;
    const GOLD_BOX = 'bg-gold-100 text-gold-900 dark:bg-gold-900/40 dark:text-gold-100';
    const GREEN_BOX = 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200';
    // Karta na záložce Dnes (text se musí vejít na jeden řádek i na 360 px): { title, text, cta, done, status, count } podle okna a stavu (egg = Novoroční vejce letos už je, beh = rozehraná
    // hra). Do hotových her dne (count) se počítá až získané vejce, takže výzva ani upoutávka nikomu nebrání mít den hotový
    const homeTile = ({ phase, best = 0, plays = 0, egg = false, beh = null } = {}) => {
        const tile = (status, text, cta, done = false) => ({ status, title: 'Půlnoční výzva', text, cta, done, count: done });
        if (phase === 'zitra') return tile('zitra', `Silvestr · zítra od ${OPEN_HOUR}:00`, 'Pravidla');
        if (phase === 'soon') return tile('soon', `Silvestr · dnes od ${OPEN_HOUR}:00`, 'Pravidla');
        if (phase !== 'open') return null;
        if (beh) return tile('bezi', `Rozehráno · otázka ${Math.min(QUESTIONS, beh.asked + (beh.answered ? 1 : 0))} z ${QUESTIONS}`, 'Hrát dál', egg);
        if (egg) return tile('done', `Vejce máš · nejlépe ${best} z ${QUESTIONS}`, 'Znovu', true);
        if (plays) return tile('played', `Nejlépe ${best} z ${QUESTIONS} · stačí ${PASS}`, 'Znovu');
        return tile('new', `${PASS} z ${QUESTIONS} = Novoroční vejce`, 'Hrát');
    };
    // Okno s pravidly z upoutávky (30. 12. a 31. 12. do 18:00)
    const teaserTitle = (phase) => (phase === 'zitra' ? 'Zítra od 18:00' : 'Dnes od 18:00');
    const teaserHtml = ({ phase = 'soon', art = () => '', season = 0 } = {}) => `
            <div data-midnight-teaser="${phase}" class="flex flex-col gap-3 short:gap-2">
                ${skyHtml({ art, title: teaserTitle(phase), sub: `Silvestrovský kvíz ${season}`, tag: 'p' })}
                <p class="rounded-2xl px-3 py-2 text-[13px] font-bold leading-snug ${GOLD_BOX}">${esc(EGG_LINE)}</p>
                ${rulesHtml()}
            </div>`;
    // Horní řádek hry jako proužek nočního nebe: kolikátá otázka, tečky (hotové zlatě, právě hraná větší a světlá) a počet správných
    const dotsHtml = (asked) => `<span class="relative flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1" aria-hidden="true">${Array.from({ length: QUESTIONS }, (_, i) => `<span class="h-2 w-2 shrink-0 rounded-full ${i < asked - 1 ? 'bg-gold-400' : i === asked - 1 ? 'bg-white ring-2 ring-gold-400' : 'bg-white/30'}"></span>`).join('')}</span>`;
    const statusHtml = (asked, score) => `
            <div data-midnight-status="${asked}" class="midnight-sky relative flex items-center gap-2 overflow-hidden rounded-2xl p-1.5 shadow-sm ring-1 ring-gold-400/60">
                <span aria-hidden="true" class="midnight-stars absolute inset-0"></span>
                <span class="relative shrink-0 px-1.5 py-1.5 text-[14px] font-black tabular-nums leading-none text-gold-200" aria-label="Otázka ${Math.max(1, asked)} z ${QUESTIONS}">${Math.max(1, asked)} z ${QUESTIONS}</span>
                ${dotsHtml(asked)}
                <span class="relative flex shrink-0 items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1 text-lg font-black tabular-nums leading-none text-emerald-800" aria-label="Správně: ${score}"><i data-lucide="check" class="h-4 w-4"></i>${score}</span>
            </div>`;
    const noteHtml = (text) => (text ? `<p data-midnight-note class="flex items-center justify-center gap-1.5 rounded-xl bg-gold-100 px-3 py-1.5 text-center text-[12px] font-bold leading-snug text-gold-900 dark:bg-gold-900/40 dark:text-gold-100"><i data-lucide="calendar" class="h-4 w-4 shrink-0"></i><span>${esc(text)}</span></p>` : '');
    // Silvestrovská otázka: místo popisu noční nebe se samotnou otázkou, po odpovědi vysvětlení a zajímavost
    const festiveHtml = (data, art = () => '') => `
            <section data-pulnoc-otazka class="midnight-sky relative flex max-h-[21rem] min-h-[9rem] flex-1 flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl p-4 text-center text-white shadow-md ring-1 ring-gold-400/60 short:gap-1.5 short:p-3">
                <span aria-hidden="true" class="midnight-stars absolute inset-0"></span>
                <span class="relative shrink-0">${art('h-20 w-20 short:h-14 short:w-14')}</span>
                <h2 class="relative text-balance text-[22px] font-black leading-tight tracking-tight short:text-[19px]">${esc(data.question.title)}</h2>
            </section>`;
    const festiveAnswerHtml = (data) => `
            <section data-pulnoc-odpoved class="flex max-h-[21rem] min-h-[9rem] flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/70">
                <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5">
                    <p data-answer-name class="text-lg font-black leading-tight text-slate-800 dark:text-slate-50">${esc(data.name)}</p>
                    <p class="mt-1.5 text-[14px] font-medium leading-snug text-slate-700 dark:text-slate-200">${esc(data.vysvetleni)}</p>
                    ${data.zajimavost ? `<p class="mt-2.5 flex items-start gap-2 rounded-xl px-2.5 py-2 text-[13px] font-semibold leading-snug ${GOLD_BOX}"><i data-lucide="sparkles" class="mt-px h-4 w-4 shrink-0"></i><span>${esc(data.zajimavost)}</span></p>` : ''}
                </div>
            </section>`;
    // Úvod: noční nebe, odměna (nebo rekord, když vejce už je), pravidla a tlačítka; beh = rozehraná hra
    const introHtml = ({ art = () => '', egg = false, best = 0, plays = 0, season = 0, beh = null } = {}) => {
        const reward = egg ? `Novoroční vejce už máš. Teď jde o co nejlepší výsledek${best ? `, zatím ${best} z ${QUESTIONS}` : ''}.` : `${EGG_LINE}${plays ? ` Zatím nejlépe ${best} z ${QUESTIONS}.` : ''}`;
        const primary = 'btn-3d flex w-full items-center justify-center gap-2 rounded-[1.2rem] bg-brand-700 py-3.5 text-lg font-black text-white shadow-lg transition-all active:scale-95 short:py-3';
        const link = 'flex min-h-[2.75rem] items-center gap-1 px-3 text-sm font-bold text-slate-600 dark:text-slate-300';
        return `
            <div data-midnight-intro class="fade-in flex min-h-full w-full flex-col gap-3 bg-slate-50 p-4 short:gap-2 short:p-3 dark:bg-slate-900">
                ${skyHtml({ art, title: 'Půlnoční výzva', sub: `Silvestrovský kvíz ${season} · ${QUESTIONS} otázek jako 12 úderů půlnoci` })}
                <p data-midnight-egg="${egg ? 1 : 0}" class="rounded-2xl px-3 py-2 text-[14px] font-bold leading-snug ${egg ? GREEN_BOX : GOLD_BOX}">${esc(reward)}</p>
                ${rulesHtml()}
                <p class="text-xs font-semibold leading-snug text-slate-500 dark:text-slate-400">Navíc ${XP_PER} XP za správnou odpověď (za Silvestr nejvýš ${XP_CAP} XP) a ${PASS_XP} XP za první splnění.</p>
                <div class="mt-auto flex flex-col gap-1">
                    ${beh ? `<p data-midnight-running class="text-center text-[13px] font-bold text-slate-700 dark:text-slate-200">Rozehráno: otázka ${Math.min(QUESTIONS, beh.asked + (beh.answered ? 1 : 0))} z ${QUESTIONS}, správně ${beh.score}</p>
                    <button type="button" data-action="midnight-resume" class="${primary}"><i data-lucide="play" class="h-5 w-5"></i> Pokračovat</button>`
                    : `<button type="button" data-action="mode-start" class="${primary}"><i data-lucide="play" class="h-5 w-5"></i> Hrát</button>`}
                    <div class="flex items-center justify-center gap-2">
                        <button type="button" data-action="mode-home" class="${link}"><i data-lucide="chevron-left" class="h-4 w-4"></i> Zpět na úvod</button>
                        ${beh ? `<button type="button" data-action="mode-start" class="${link}"><i data-lucide="repeat" class="h-4 w-4"></i> Začít znovu</button>` : ''}
                    </div>
                </div>
            </div>`;
    };
    // Věta ve výsledku podle výsledku a vejce (reward: { place: 'nest' | místo | 'sklad', where } nebo null, had = vejce už bylo dřív,
    // open = ještě jde hrát znovu). Novoroční vejce se zahřívá na Čtyřlístkové louce (oddíl 186): where z nest-ui.js („na čtyřlístkové louce“)
    const verdictText = ({ score, reward = null, had = false, open = true }) => {
        if (score < PASS) {
            const cheer = score >= PASS - 1 ? 'Tak blízko!' : score >= PASS - 3 ? 'Pěkná hra!' : 'Nevadí, začátek je za tebou.';
            const next = !open ? 'Půlnoční výzva už letos skončila.' : 'Zkus to hned znovu, přijdou jiné otázky.';
            return had ? `${cheer} Novoroční vejce už máš, teď jde jen o co nejlepší výsledek.`
                : `${cheer} Na Novoroční vejce chybí ${plural(PASS - score, 'správná odpověď', 'správné odpovědi', 'správných odpovědí')}. ${next}`;
        }
        if (reward && reward.place && reward.place !== 'sklad') return `Šťastný nový rok! Novoroční vejce je ${reward.where || 'v hnízdě'} a Mudrlant k němu přidal 2 dečky na zahřátí.`;
        if (reward) return 'Šťastný nový rok! Novoroční vejce čeká ve skladu v Hnízdě a nikdy nevychladne.';
        return had ? 'Šťastný nový rok! Novoroční vejce už máš, teď jde jen o co nejlepší výsledek.' : 'Šťastný nový rok!';
    };

    return {
        KEY, QUESTIONS, PASS, OPEN_HOUR, SEEN_MAX, XP_PER, XP_CAP, PASS_XP, ART, ART_FINAL, EGG_LINE, TIME_LINE,
        pragueNow, windowOf, isOpen, passed, parse, seasonOf, see, running, run, finish, rules, homeTile, teaserHtml, statusHtml, noteHtml, festiveHtml, festiveAnswerHtml,
        introHtml, verdictText
    };
});
