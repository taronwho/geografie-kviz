// Půlnoční výzva (docs/SOVICKA.md oddíl 21): silvestrovský kvíz „12 úderů půlnoci“. Hraje se jen od 31. 12. 18:00 do 1. 1. 23:59
// (pražský čas); 31. 12. dopoledne a odpoledne ukáže záložka Dnes jen upoutávku, jindy nic. Dvanáct otázek z dvanácti různých témat
// (každé téma jednou, pořadí náhodné v každém pokusu), prvních osm ze známých položek, poslední čtyři údery i z méně známých; tři údery
// (VYROCI) dají přednost položce, která má v roce Silvestra kulaté výročí (50, 100, 150… let) jasné události: vznik stavby, premiéra,
// vydání díla, bitva a historická událost, vynález, založení (EVENTS), u osobností narození nebo úmrtí (f.born, f.died). Kdo dohraje
// všech 12 a odpoví správně aspoň na PASS, dostane jednou za Silvestr Novoroční vejce do Hnízda (nest.js midnightReward: do prázdného
// hnízda, jinak do skladu i nad limit) a hrát jde znovu, kolikrát chce (o rekord a XP se stropem za Silvestr).
// Čistá logika bez DOMu a sítě (časové okno, výběr témat, výročí, laťka, XP, uložený stav, texty karty a obrazovek jako HTML);
// hru (otázky, karta odpovědi) má app.js v oddílu Bleskovka a Přežití (druh režimu 'midnight', modes.js MODES.midnight).
// Stav jen v zařízení (mudrlant.pulnoc): rekord a XP. Vejce hlídá Hnízdo pod klíčem odměny pulnoc|<rok>, takže jen jednou i na více zařízeních.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantMidnight = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.pulnoc';
    const QUESTIONS = 12;
    const PASS = 6;
    const OPEN_HOUR = 18;
    // Údery (od 0) s kulatým výročím a od kterého úderu se berou i méně známé položky
    const VYROCI = [3, 7, 10];
    const HARD_FROM = 8;
    const ANNIVERSARY_STEP = 50;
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
    // Okno výzvy: { phase: 'open' | 'soon' | '', season: rok Silvestra, day }. force = vývojářský režim (otevřeno kdykoli; Silvestr
    // podle data: od července letošní, jinak loňský)
    const windowOf = (now = Date.now(), { force = false } = {}) => {
        const { day, hour } = pragueNow(now);
        const year = Number(day.slice(0, 4));
        const md = day.slice(5);
        if (md === '12-31') return { phase: hour >= OPEN_HOUR || force ? 'open' : 'soon', season: year, day };
        if (md === '01-01') return { phase: 'open', season: year - 1, day };
        if (force) return { phase: 'open', season: Number(md.slice(0, 2)) >= 7 ? year : year - 1, day };
        return { phase: '', season: 0, day };
    };
    const isOpen = (now, opts) => windowOf(now, opts).phase === 'open';

    // --- Náhoda (Math.random, nebo řada čísel v testech) ---
    const shuffle = (list, rng = Math.random) => {
        const out = [...list];
        for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
        return out;
    };
    // Témata pro 12 úderů: každé jednou (je-li témat méně, další kolo v novém pořadí)
    const topicsFor = (ids, rng = Math.random) => {
        const list = [...new Set(ids)].filter(Boolean);
        const out = [];
        while (list.length && out.length < QUESTIONS) out.push(...shuffle(list, rng));
        return out.slice(0, QUESTIONS);
    };
    // Obtížnost úderu (quiz-core filterItems): 'known' (známé), poslední údery 'all'
    const tierOf = (slot) => (slot >= HARD_FROM ? 'all' : 'known');
    const isAnniversarySlot = (slot) => VYROCI.includes(slot);
    // Co rok položky (data f.y) znamená, podle tématu a kategorie: jen kategorie, kde je to jasná událost. Jinde (sloh, postava, auto,
    // osobnost s rokem nástupu či vrcholu kariéry) se f.y nebere; osobnosti mají výročí narození a úmrtí (f.born, f.died), když je data mají.
    const EVENTS = {
        architektura: { stavby: 'vznik stavby', mrakodrapy: 'vznik stavby', hrady: 'vznik stavby', mosty: 'vznik stavby' },
        film: { filmy: 'premiéra', animovane: 'premiéra', serialy: 'premiéra', vecernicky: 'premiéra', komiksy: 'vydání' },
        fyzika: { vynalezy: 'vynález' },
        historie: { bitva: 'bitva', udalosti: 'historická událost', organizace: 'založení' },
        hudba: { opery: 'premiéra', kapely: 'založení' },
        literatura: { dila: 'vydání', hry: 'vznik hry' },
        sport: { kluby: 'založení', souteze: 'první ročník' },
        technika: { vynalezy: 'vynález', firmy: 'založení', stavby: 'vznik stavby', software: 'vydání' },
        umeni: { obrazy: 'vznik díla', sochy: 'vznik díla' }
    };
    const roundYears = (year, y) => {
        if (!Number.isInteger(y) || !Number.isInteger(year)) return 0;
        const diff = year - y;
        return diff >= ANNIVERSARY_STEP && diff % ANNIVERSARY_STEP === 0 ? diff : 0;
    };
    // Kulaté výročí položky v roce year: { years, what } (událost, narození, úmrtí), nebo null
    const anniversary = (item, year, topicId = '') => {
        const f = item && item.f;
        if (!f) return null;
        const what = (EVENTS[topicId] || {})[item.c];
        if (what && roundYears(year, f.y)) return { years: roundYears(year, f.y), what };
        if (roundYears(year, f.born)) return { years: roundYears(year, f.born), what: 'narození' };
        if (roundYears(year, f.died)) return { years: roundYears(year, f.died), what: 'úmrtí' };
        return null;
    };
    // Štítek na kartě odpovědi: „Před 100 lety: premiéra“, „Před 150 lety: narození“ (rodově neutrálně)
    const anniversaryText = (item, year, topicId = '') => {
        const hit = anniversary(item, year, topicId);
        return hit ? `Před ${hit.years} lety: ${hit.what}` : '';
    };

    // --- Laťka a XP ---
    const passed = ({ score = 0, asked = 0 } = {}) => asked >= QUESTIONS && score >= PASS;
    const plural = (count, one, few, many) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;

    // --- Uložený stav: { v: 1, seasons: { '2026': { plays, best, xp, passed } } } ---
    const count = (value, max = 100000) => (Number.isFinite(value) && value > 0 ? Math.min(max, Math.floor(value)) : 0);
    const parse = (raw) => {
        const data = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        const seasons = {};
        const list = data.seasons && typeof data.seasons === 'object' ? data.seasons : {};
        for (const [season, row] of Object.entries(list)) {
            if (!/^\d{4}$/.test(season) || !row || typeof row !== 'object') continue;
            seasons[season] = { plays: count(row.plays), best: count(row.best, QUESTIONS), xp: count(row.xp, 100000), passed: row.passed === true };
        }
        return { v: 1, seasons };
    };
    const seasonOf = (state, season) => state.seasons[String(season)] || { plays: 0, best: 0, xp: 0, passed: false };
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
        const next = { ...state, seasons: { ...state.seasons, [String(season)]: row } };
        return { state: next, row, before, pass, firstPass, record: before.plays > 0 && points > before.best, xp: { total: paid + (firstPass ? PASS_XP : 0), parts, note } };
    };

    // --- Texty a HTML (escape v modulu; app.js dodá obrázky přes helpers) ---
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const rules = () => [
        { icon: 'clock', text: `${QUESTIONS} úderů půlnoci: ${QUESTIONS} otázek, každá z jiného tématu` },
        { icon: 'sparkles', text: `Aspoň ${PASS} správně a Mudrlant ti dá Novoroční vejce do Hnízda` },
        { icon: 'calendar', text: 'Některé údery připomenou kulatá výročí: před 50, 100 i více lety' },
        { icon: 'repeat', text: 'Bez spěchu a bez nápověd, hrát jde znovu, kolikrát chceš' }
    ];
    // Karta na záložce Dnes: { title, text, cta, done, status } podle okna a stavu (egg = Novoroční vejce letos už je)
    const homeTile = ({ phase, best = 0, plays = 0, egg = false } = {}) => {
        if (phase === 'soon') return { status: 'soon', title: 'Půlnoční výzva', text: `Dnes od ${OPEN_HOUR}:00 · ${QUESTIONS} úderů půlnoci`, cta: `V ${OPEN_HOUR}:00`, done: false };
        if (phase !== 'open') return null;
        if (egg) return { status: 'done', title: 'Půlnoční výzva', text: `Novoroční vejce máš · nejlépe ${best}/${QUESTIONS}`, cta: 'Znovu', done: true };
        if (plays) return { status: 'played', title: 'Půlnoční výzva', text: `Nejlépe ${best}/${QUESTIONS} · na vejce stačí ${PASS}`, cta: 'Znovu', done: false };
        return { status: 'new', title: 'Půlnoční výzva', text: `Aspoň ${PASS}/${QUESTIONS} = Novoroční vejce`, cta: 'Hrát', done: false };
    };
    // Úder N z 12: tečky (hotové zlatě, právě hraný bíle) pro horní řádek hry
    const dotsHtml = (asked) => `<span class="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1" role="img" aria-label="Úder ${Math.max(1, asked)} z ${QUESTIONS}">${Array.from({ length: QUESTIONS }, (_, i) => `<span class="h-2 w-2 shrink-0 rounded-full ${i < asked - 1 ? 'bg-gold-400' : i === asked - 1 ? 'bg-brand-700 ring-2 ring-gold-300 dark:bg-cream' : 'bg-slate-300 dark:bg-slate-600'}"></span>`).join('')}</span>`;
    const statusHtml = (asked, score) => `
            <div data-midnight-status="${asked}" class="flex items-center gap-2">
                <span class="shrink-0 rounded-xl bg-indigo-950 px-2.5 py-1.5 text-[13px] font-black tabular-nums leading-none text-gold-200 shadow-sm ring-1 ring-gold-400/50">Úder ${Math.max(1, asked)}/${QUESTIONS}</span>
                ${dotsHtml(asked)}
                <span class="flex shrink-0 items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-lg font-black tabular-nums leading-none text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:ring-emerald-800" aria-label="Správně: ${score}"><i data-lucide="check" class="h-4 w-4"></i>${score}</span>
            </div>`;
    const noteHtml = (text) => (text ? `<p data-midnight-note class="flex items-center justify-center gap-1.5 rounded-xl bg-gold-100 px-3 py-1.5 text-center text-[12px] font-bold leading-snug text-gold-900 dark:bg-gold-900/40 dark:text-gold-100"><i data-lucide="calendar" class="h-4 w-4 shrink-0"></i><span>${esc(text)}</span></p>` : '');
    // Úvod: noční nebe, pravidla, stav vejce a rekord; helpers: { art(cls) → HTML, egg: bool, best, plays, until }
    const introHtml = ({ art = () => '', egg = false, best = 0, plays = 0, season = 0 } = {}) => `
            <div data-midnight-intro class="fade-in flex min-h-full w-full flex-col gap-3 bg-slate-50 p-4 short:gap-2 short:p-3 dark:bg-slate-900">
                <div class="midnight-sky relative flex items-center gap-3 overflow-hidden rounded-2xl p-3.5 text-white shadow-md short:p-3">
                    <span aria-hidden="true" class="midnight-stars absolute inset-0"></span>
                    <span class="relative shrink-0">${art('h-16 w-16 short:h-14 short:w-14')}</span>
                    <div class="relative min-w-0">
                        <h2 class="text-2xl font-black leading-tight">Půlnoční výzva</h2>
                        <p class="text-[13px] font-semibold leading-snug text-gold-100">Silvestr ${esc(season)} · ${QUESTIONS} úderů půlnoci</p>
                    </div>
                </div>
                <ul class="flex flex-col gap-2.5 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200/70 short:gap-2 short:p-3 dark:bg-slate-800 dark:ring-slate-700/70">
                    ${rules().map(rule => `<li class="flex items-center gap-2.5 text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200"><i data-lucide="${rule.icon}" class="h-5 w-5 shrink-0 text-gold-600 dark:text-gold-300"></i><span>${esc(rule.text)}</span></li>`).join('')}
                </ul>
                <p data-midnight-egg="${egg ? 1 : 0}" class="rounded-2xl px-3 py-2 text-[13px] font-bold leading-snug ${egg ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200' : 'bg-gold-100 text-gold-900 dark:bg-gold-900/40 dark:text-gold-100'}">${egg
                    ? `Novoroční vejce už máš. Teď už jen o rekord${best ? ` (zatím ${best}/${QUESTIONS})` : ''}.`
                    : `Odměna: Novoroční vejce, jednou za Silvestr.${plays ? ` Zatím nejlépe ${best}/${QUESTIONS}.` : ''}`}</p>
                <p class="text-xs font-semibold leading-snug text-slate-500 dark:text-slate-400">+${XP_PER} XP za každou správnou odpověď (za Silvestr nejvýš ${XP_CAP} XP) a +${PASS_XP} XP za první splněnou výzvu. Hrát jde do 1. 1. 23:59.</p>
                <div class="mt-auto flex flex-col gap-1">
                    <button type="button" data-action="mode-start" class="btn-3d flex w-full items-center justify-center gap-2 rounded-[1.2rem] bg-brand-700 py-3.5 text-lg font-black text-white shadow-lg transition-all active:scale-95 short:py-3"><i data-lucide="play" class="h-5 w-5"></i> Start</button>
                    <button type="button" data-action="mode-home" class="mx-auto flex min-h-[2.75rem] items-center gap-1 px-3 text-sm font-bold text-slate-600 dark:text-slate-300"><i data-lucide="chevron-left" class="h-4 w-4"></i> Zpět na úvod</button>
                </div>
            </div>`;
    // Věta ve výsledku podle výsledku a vejce (reward: { place: 'nest' | domov | 'sklad', where } nebo null, had = vejce už bylo dřív).
    // Od 21. 12. 2026 jde želvičí Novoroční vejce do domova (oddíl 72): where z nest-ui.js („na písečné pláži“), sklad jen bez místa
    const verdictText = ({ score, asked, reward = null, had = false }) => {
        if (asked < QUESTIONS) return `Výzva skončila před půlnocí (${asked}/${QUESTIONS} úderů). Na vejce je potřeba dohrát všech ${QUESTIONS}.`;
        if (score < PASS) return `Na Novoroční vejce chybí ${plural(PASS - score, 'správná odpověď', 'správné odpovědi', 'správných odpovědí')}. Zkus to znovu, do 1. 1. to jde kolikrát chceš.`;
        if (reward && reward.place && reward.place !== 'sklad') return `Šťastný nový rok! Novoroční vejce je ${reward.where || 'v hnízdě'} a Mudrlant k němu přidal 2 dečky na zahřátí.`;
        if (reward) return 'Šťastný nový rok! Novoroční vejce čeká ve skladu v Hnízdě a nikdy nevychladne.';
        return had ? 'Šťastný nový rok! Novoroční vejce už letos máš, tohle byl pokus o rekord.' : 'Šťastný nový rok!';
    };

    return {
        KEY, QUESTIONS, PASS, OPEN_HOUR, VYROCI, HARD_FROM, ANNIVERSARY_STEP, EVENTS, XP_PER, XP_CAP, PASS_XP, ART, ART_FINAL,
        pragueNow, windowOf, isOpen, shuffle, topicsFor, tierOf, isAnniversarySlot, anniversary, anniversaryText, passed,
        parse, seasonOf, finish, rules, homeTile, statusHtml, noteHtml, introHtml, verdictText
    };
});
