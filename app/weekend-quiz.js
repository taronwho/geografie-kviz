// Víkendový kvíz (docs/sovicka/54-vikendovy-kviz.md): o tematickém víkendu (weekend.js, od pátku 18:00 do neděle 24:00 pražského času)
// deset otázek z užšího okruhu tématu víkendu (kategorie, např. u architektury hrady a zámky), stejných pro všechny, od snadnějších
// po těžší, jeden pokus a pořadí víkendu. Okruh se střídá: kolikátý víkend svého tématu to je, ten okruh v pořadí ORDER.
// Čistá logika bez DOMu a sítě (víkend, okruh, výběr otázek, XP, text ke sdílení, uložený stav) a vykreslení obrazovek jako HTML;
// app.js a weekend-quiz-ui.js jen napojí hru (runRound), server (social.js, schéma 73) a klepnutí. Testy: tests/weekend-quiz.test.js.
// Stav pokusu, součty a mřížka jsou stejné jako u Kvízu dne (daily-quiz.js), den pokusu je pátek víkendu.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./weekend.js') : root.MudrlantWeekend, isNode ? require('./daily-quiz.js') : root.MudrlantDailyQuiz);
    if (isNode) module.exports = api;
    else root.MudrlantWeekendQuiz = api;
})(typeof self !== 'undefined' ? self : this, (Weekend, DailyQuiz) => {
    'use strict';
    const QUESTIONS = DailyQuiz.QUESTIONS;
    const MAX_POINTS = DailyQuiz.MAX_POINTS;
    // Obtížnost jako Kvíz dne: 3 snadnější, 4 střední, 3 těžší
    const DIFFICULTY = DailyQuiz.DIFFICULTY;
    // První Víkendový kvíz: víkend architektury 18.–20. 12. 2026
    const FIRST = '2026-12-18';
    const MIN_KNOWN = 30;
    // XP za dohraný kvíz (odpovědi mají své XP jako jinde, o tematickém víkendu dvojnásobek) a bonus bez chyby
    const COMPLETE_XP = 40;
    const PERFECT_XP = 40;
    const KEY = 'mudrlant.weekendQuiz';
    // Okruhy (klíče kategorií z topics/*.js) podle tématu, v pořadí, jak se o víkendech tématu střídají; každý má aspoň MIN_KNOWN známých položek
    const ORDER = {
        architektura: ['hrady', 'mrakodrapy', 'architekti', 'mosty', 'stavby'],
        geologie: ['nerosty', 'utvary', 'horniny'],
        sport: ['kluby', 'sportoviste', 'sporty', 'videohry', 'souteze', 'olympiady', 'sportovci'],
        jidlo: ['pokrmy', 'sladkosti', 'alkohol', 'ovoce', 'zelenina', 'napoje', 'koreni', 'syry'],
        technika: ['auta', 'letadla', 'lode', 'vlaky', 'stavby', 'vynalezci', 'software', 'vynalezy', 'elektronika', 'firmy'],
        historie: ['panovnik', 'bitva', 'rise', 'statnik', 'udalosti', 'archeologie', 'tradice', 'organizace', 'osobnost'],
        zemepis: ['stat', 'mesto', 'hora', 'reka', 'ostrov', 'jezero', 'priroda', 'stavba', 'dedictvi'],
        biologie: ['savci', 'ptaci', 'rostliny', 'plazi', 'hmyz', 'ryby', 'plemena', 'telo', 'houby', 'bezobratli', 'nemoci', 'lekarstvi', 'psychologie', 'pravek', 'lekari'],
        umeni: ['obrazy', 'umelci', 'fotografove', 'sochy', 'smery'],
        fyzika: ['vesmir', 'fyzici', 'astronomove', 'mise', 'pojmy', 'astronomie', 'vynalezy', 'jednotky', 'veliciny'],
        literatura: ['dila', 'spisovatele', 'postavy', 'jazyky', 'hry', 'filozofove'],
        vlajky: ['vlajka', 'cesko', 'regiony', 'mesta', 'meny', 'historie'],
        hudba: ['kapely', 'skladatele', 'opery', 'dila', 'hudebnici', 'tance'],
        chemie: ['prvky', 'latky', 'chemici', 'materialy', 'reakce', 'pojmy'],
        film: ['filmy', 'animovane', 'serialy', 'herci', 'reziseri', 'komiksy', 'porady'],
        mytologie: ['recka', 'bytosti', 'nabozenstvi', 'svetci']
    };
    const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
    const isDay = (day) => DAY.test(String(day || '')) && Number.isFinite(Date.parse(`${day}T00:00:00Z`));
    const addDays = DailyQuiz.addDays;
    const hash32 = DailyQuiz.hash32;
    const pointsWord = DailyQuiz.pointsWord;
    const formatTime = DailyQuiz.formatTime;

    // --- Víkend a okruh ---
    // Běžící víkend s Víkendovým kvízem: { friday, topic, title, endsDay, state } nebo null (všední den, víkend bez tématu, pátek před 18:00)
    const active = (now = new Date()) => {
        const weekend = Weekend.active(now);
        return weekend && weekend.friday >= FIRST && ORDER[weekend.topic] ? weekend : null;
    };
    // Kolikátý tematický víkend svého tématu je pátek friday od FIRST (0 = první); od 25. 12. 2026 má téma každý víkend (weekend.js EVERY_FROM)
    const roundOf = (friday, topic = Weekend.topicOf(friday)) => {
        let count = 0;
        for (let day = FIRST, guard = 0; day < friday && guard < 4000; day = addDays(day, 7), guard++) if (Weekend.topicOf(day) === topic) count += 1;
        return count;
    };
    // Okruh (klíč kategorie) víkendu friday; known = počty známých položek podle kategorie (jen při výběru otázek): okruh, který jich
    // v datech nemá aspoň QUESTIONS (kategorie se zmenšila), přeskočí na další v pořadí
    const okruhOf = (friday, topic = Weekend.topicOf(friday), known = null) => {
        const order = ORDER[topic];
        if (!order || !isDay(friday)) return null;
        const start = roundOf(friday, topic) % order.length;
        for (let k = 0; k < order.length; k++) {
            const key = order[(start + k) % order.length];
            if (!known || (known[key] || 0) >= QUESTIONS) return key;
        }
        return order[start];
    };
    const seedFor = (friday) => `mudrlant-vikend-${friday}`;
    const questionSeed = (friday, index) => `${seedFor(friday)}:otazka:${index}`;

    // --- Výběr otázek ---
    // Známé položky okruhu (data témat jsou v kategorii seřazená podle známosti) rozdělené na třetiny: 0 snadnější, 1 střední, 2 těžší.
    // Otázka i má obtížnost DIFFICULTY[i]; z položek té třetiny se vezme nepoužitá s nejmenším otiskem (semínko víkendu + id), takže
    // nová položka v datech změní výběr jen tam, kde sama vyhraje. Prázdná třetina: nejbližší jiná. items = položky tématu (k, nq, c, q).
    const knownCounts = (items) => {
        const counts = {};
        for (const item of items || []) if (item.k === 1 && !item.nq) counts[item.c] = (counts[item.c] || 0) + 1;
        return counts;
    };
    const NEAR = [[0, 1, 2], [1, 0, 2], [2, 1, 0]];
    const planFor = (friday, topic, items) => {
        const list = items || [];
        const category = okruhOf(friday, topic, knownCounts(list));
        if (!category) return { category: null, plan: [] };
        const known = list.filter(item => item.c === category && item.k === 1 && !item.nq);
        const pool = known.length >= QUESTIONS ? known : list.filter(item => item.c === category && !item.nq);
        const tierOf = new Map(pool.map((item, index) => [item.q, Math.min(2, Math.floor(3 * index / pool.length))]));
        const seed = seedFor(friday);
        const used = new Set();
        const plan = [];
        for (let i = 0; i < QUESTIONS; i++) {
            let best = null;
            let bestHash = Infinity;
            for (const tier of NEAR[DIFFICULTY[i]]) {
                for (const item of pool) {
                    if (used.has(item.q) || tierOf.get(item.q) !== tier) continue;
                    const value = hash32(`${seed}|${item.q}`);
                    if (value < bestHash || (value === bestHash && String(item.q) < String(best.q))) { best = item; bestHash = value; }
                }
                if (best) break;
            }
            if (!best) break;
            used.add(best.q);
            plan.push({ slot: i, topic, tier: tierOf.get(best.q), q: best.q });
        }
        return { category, plan };
    };

    // --- Druhy otázek (pestrost) ---
    // Hlášení hráče 19. 12. 2026: Víkendový kvíz Hrady a zámky byl skoro jen „Který hrad to je?“ a „Jaký je to sloh?“. Od VARIETY_FROM
    // (víkendy od 25. 12. 2026; ten první, 18.–20. 12., zůstává, jak se hrál) dostane každý slot druh otázky: 'map' (klepnutí na mapu,
    // question-map.js), 'order' (Seřaď podle čísla z dat, numeric-questions.js), druh tématu (topic.weekendKinds a topic.kindQuestion,
    // např. u staveb sloh, architekt a stát) nebo 'name' (otázka na název). '' = jako dřív (téma druh losuje samo, specialQuestion).
    // options[i] = druhy, na které se jde u položky slotu i zeptat. Na mapě nejvýš MAP_MAX otázek (přednostně jedna v každé třetině
    // obtížnosti), Seřaď nejvýš ORDER_MAX (přednostně ve střední třetině), každý druh tématu nejvýš KIND_MAX; zbylé sloty dostanou
    // druh tématu nebo název, co je zatím nejméně (název má o jednu otázku přednost). Rozhoduje otisk semínka víkendu, takže je to
    // pro všechny stejné; otázky jsou navíc zamrzlé na serveru.
    const VARIETY_FROM = '2026-12-25';
    const MAP_MAX = 3;
    const ORDER_MAX = 1;
    const KIND_MAX = 2;
    const SHARED_KINDS = ['map', 'order'];
    const kindsFor = (friday, options) => {
        const list = Array.isArray(options) ? options.map(entry => (Array.isArray(entry) ? entry : [])) : [];
        if (!isDay(friday) || friday < VARIETY_FROM) return list.map(() => '');
        const seed = `${seedFor(friday)}:druhy`;
        const rank = (slot, kind = '') => hash32(`${seed}|${slot}|${kind}`);
        const out = list.map(() => null);
        const bandOf = (slot) => DIFFICULTY[slot] ?? 1;
        // Sdílený druh (mapa, Seřaď): nejdřív po jednom v pořadí třetin bands, pak další podle otisku
        const place = (kind, max, bands) => {
            const free = list.map((entry, slot) => slot).filter(slot => out[slot] === null && list[slot].includes(kind)).sort((a, b) => rank(a, kind) - rank(b, kind));
            let taken = 0;
            for (const band of bands) {
                const slot = free.find(one => out[one] === null && bandOf(one) === band);
                if (slot !== undefined && taken < max) { out[slot] = kind; taken += 1; }
            }
            for (const slot of free) if (taken < max && out[slot] === null) { out[slot] = kind; taken += 1; }
        };
        place('map', MAP_MAX, [0, 1, 2]);
        place('order', ORDER_MAX, [1, 2, 0]);
        const counts = { name: 0 };
        const rest = list.map((entry, slot) => slot).filter(slot => out[slot] === null).sort((a, b) => rank(a) - rank(b));
        for (const slot of rest) {
            const own = [...new Set(list[slot].filter(kind => !SHARED_KINDS.includes(kind)))];
            if (!own.length) { out[slot] = ''; continue; }
            const open = own.filter(kind => (counts[kind] || 0) < KIND_MAX);
            const weight = (kind) => (kind === 'name' ? counts.name - 1 : counts[kind] || 0);
            const pick = [...open, 'name'].sort((a, b) => weight(a) - weight(b) || rank(slot, a) - rank(slot, b))[0];
            counts[pick] = (counts[pick] || 0) + 1;
            out[slot] = pick;
        }
        return out;
    };

    // --- Výsledek a XP ---
    const xpFor = ({ correct }) => {
        const parts = [{ label: 'za dokončený Víkendový kvíz', xp: COMPLETE_XP }];
        if (correct >= QUESTIONS) parts.push({ label: 'za Víkendový kvíz bez chyby', xp: PERFECT_XP });
        return { total: parts.reduce((sum, part) => sum + part.xp, 0), parts };
    };
    // „Mudrlant · Víkendový kvíz · Hrady a zámky · 8 bodů · 8/10 🟩🟥 · https://…“
    const shareText = ({ appName = 'Mudrlant', okruh = '', summary, url = '' }) => [
        `${appName} · Víkendový kvíz${okruh ? ` · ${okruh}` : ''}`,
        `${pointsWord(summary.score)} · ${summary.correct}/${QUESTIONS} ${DailyQuiz.emojiGrid(DailyQuiz.bitsOf(summary.bitmap, summary.answered))}`,
        url
    ].filter(Boolean).join(' · ');

    // --- Uložený stav v zařízení (mudrlant.weekendQuiz) ---
    // Stejný tvar jako Kvíz dne (daily-quiz.js parseState): days = odehrané víkendy podle pátku { answered, correct, score, time_ms, bitmap,
    // done, xp, at }, attempt = pokus běžícího víkendu (day = pátek víkendu). Po konci víkendu se pokus uzavře, jak stál.
    const parseState = (raw) => DailyQuiz.parseState(raw);
    const rollover = (state, friday) => DailyQuiz.rollover(state, friday || 'konec');
    const newAttempt = (friday, owner) => DailyQuiz.newAttempt(friday, owner);
    const attemptSummary = DailyQuiz.attemptSummary;
    const nextIndex = DailyQuiz.nextIndex;
    const unsentAttempt = DailyQuiz.unsentAttempt;
    const retryDelay = DailyQuiz.retryDelay;
    const bitsOf = DailyQuiz.bitsOf;
    // Rozsah víkendu pro nadpis: „18.–20. 12.“, přes konec měsíce „30. 4.–2. 5.“
    const rangeOf = (friday) => {
        if (!isDay(friday)) return '';
        const [, fm, fd] = friday.split('-').map(Number);
        const [, sm, sd] = addDays(friday, 2).split('-').map(Number);
        return fm === sm ? `${fd}.–${sd}. ${sm}.` : `${fd}. ${fm}.–${sd}. ${sm}.`;
    };

    // --- Vykreslení (HTML; h = pomocné funkce z app.js: avatarHtml, xpLine, meRow) ---
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const art = (name, cls) => `<img src="icons/topics/${name}.webp" alt="" class="${cls} shrink-0 object-contain drop-shadow-sm">`;
    const PRIMARY = 'flex w-full items-center justify-center gap-2 rounded-2xl btn-3d bg-brand-700 px-4 py-3 text-base font-black text-white disabled:opacity-50';
    const SECONDARY = 'flex min-w-0 items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-2 py-2.5 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100';
    const LABEL = 'text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400';
    const plural = (count, one, few, many) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;

    // Řádek mezi Dnešními výzvami (vykreslí app.js specialTile): stav pod názvem, celý v popisku pro čtečku. Řádek zastoupí i pruh
    // tematického víkendu (app.js ho o víkendu s kvízem nevykreslí): štítek 2× XP na obrázku, trénink tématu je na úvodu i ve výsledku
    const homeTile = ({ status = 'new', answered = 0, summary = null, rank = null, okruh = '' }) => {
        const done = status === 'done' && summary;
        const progress = status === 'progress';
        const text = done ? (rank ? `${rank}. místo · ${summary.correct}/${QUESTIONS}` : `${summary.correct}/${QUESTIONS} · ${pointsWord(summary.score)}`)
            : progress ? `Otázka ${Math.min(answered + 1, QUESTIONS)}/${QUESTIONS}` : `${okruh} · do neděle`;
        const label = done ? `Víkendový kvíz ${okruh}: ${pointsWord(summary.score)} · ${summary.correct}/${QUESTIONS}${rank ? ` · ${rank}. místo` : ''}`
            : progress ? `Víkendový kvíz ${okruh}: rozehráno, otázka ${Math.min(answered + 1, QUESTIONS)} z ${QUESTIONS}`
                : `Víkendový kvíz: ${okruh}, ${QUESTIONS} otázek pro všechny, pořadí do neděle 24:00`;
        const artHtml = `${art('vikend', 'h-10 w-10 short:h-9 short:w-9 tiny:h-8 tiny:w-8')}<span aria-hidden="true" data-weekend-double class="pointer-events-none absolute -bottom-1 -right-1.5 rounded-md bg-gold-400 px-1 text-[9px] font-black leading-tight text-brand-950 shadow">2× XP</span>`;
        return { text, label: `${label}. Tematický víkend: 2× XP`, fresh: !done && !progress, artHtml };
    };

    // Hlavička úvodu: obrázek víkendu, víkend, okruh. Na vysokém displeji nahoře v kartě scéna (třída hra-hero,
    // docs/sovicka/70-pohyb-vysledku.md): Mudrlant na víkendové pouti se zvonkem, místo obrázku víkendu
    const HERO = 'icons/uvody/vikend.webp';
    const head = ({ friday, title, okruh }, inner) => `
                <div data-intro-card class="shrink-0 overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-brand-600 to-brand-900 px-4 pb-3 pt-3 text-center text-white shadow-lg short:pt-2">
                    <img src="${HERO}" alt="" class="hra-hero [--hero-x:1rem]" draggable="false">
                    ${art('vikend', 'hra-hero-alt mx-auto h-14 w-14 short:h-10 short:w-10 tiny:hidden')}
                    <p class="mt-1 text-[11px] font-black uppercase tracking-widest text-gold-300">${esc(title)} · ${esc(rangeOf(friday))}</p>
                    <h1 data-weekend-okruh class="mt-0.5 text-2xl font-black leading-tight max-[389px]:text-xl">${esc(okruh)}</h1>
                    ${inner}
                </div>`;

    // Úvod: okruh, pravidla, odměny a Začít / Pokračovat; pod tím trénink celého tématu s dvojnásobkem XP
    const introHtml = ({ friday, title, okruh, topic, topicTitle = '', answered = 0, open = false, guest = false, offline = false }) => {
        const resume = answered > 0 || open;
        const rule = (icon, text) => `<li class="flex items-start gap-2.5 rounded-2xl bg-white px-3 py-2 short:py-1.5 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700/70"><i data-lucide="${icon}" class="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-300"></i><span class="text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${text}</span></li>`;
        return `
            <div id="weekend-intro" class="fade-in flex min-h-full w-full shrink-0 flex-col gap-2.5 bg-slate-50 p-4 short:gap-2 short:p-3 dark:bg-slate-900">
                ${head({ friday, title, okruh }, `<p class="mt-0.5 text-[13px] font-bold text-white/90 short:text-[12px]">Stejných ${QUESTIONS} otázek pro všechny, do neděle 24:00</p>`)}
                <ul class="flex flex-col gap-1.5">
                    ${rule('target', `Otázky jsou jen z tohoto okruhu tématu víkendu, od snadnějších po těžší.`)}
                    ${rule('trophy', 'Pořadí rozhodují body (nápověda bod ubere), při shodě rychlejší čas.')}
                    ${rule('timer', 'Jeden pokus za víkend. Když kvíz přerušíš, dokončíš ho později, čas ale běží dál.')}
                    ${rule('award', `XP: 2× za odpovědi, ${COMPLETE_XP} za dohrání, ${PERFECT_XP} navíc bez chyby. Balíček do Hnízda a odznaky.`)}
                </ul>
                ${guest ? '<p data-weekend-guest class="rounded-2xl bg-gold-50 px-3 py-2 text-[12px] font-bold leading-snug text-gold-800 ring-1 ring-gold-200 dark:bg-gold-950/40 dark:text-gold-200 dark:ring-gold-800/60">Hraješ bez přihlášení: výsledek můžeš sdílet, do pořadí se ale nezapíše.</p>' : ''}
                ${offline ? '<p class="rounded-2xl bg-slate-100 px-3 py-2 text-[12px] font-bold leading-snug text-slate-600 dark:bg-slate-800 dark:text-slate-300">Pořadí teď není dostupné. Výsledek se uloží v zařízení a odešle, až to půjde.</p>' : ''}
                <div class="${DailyQuiz.INTRO_FOOT}">
                    <button type="button" data-action="vikend-start" class="${PRIMARY}"><i data-lucide="play" class="h-5 w-5"></i> ${resume ? `Pokračovat · otázka ${Math.min(answered + 1, QUESTIONS)}/${QUESTIONS}` : 'Začít kvíz'}</button>
                    ${topic ? `<button type="button" data-action="weekend-play" data-topic="${esc(topic)}" class="${SECONDARY} w-full"><i data-lucide="zap" class="h-4 w-4 shrink-0"></i> ${esc(topicTitle ? `Trénink: ${topicTitle}` : 'Trénink tématu')} · 2× XP</button>` : ''}
                </div>
            </div>`;
    };

    // Řádek pořadí: místo (1. až 3. medaile, stejně jako Kvíz dne), obrázek, přezdívka, body a pod nimi správně a čas
    const rowHtml = (row, h) => `
        <li data-weekend-row="${esc(row.id)}" class="flex items-center gap-2.5 rounded-2xl bg-white p-2 shadow-sm dark:bg-slate-800 ${row.me ? 'ring-2 ring-brand-600 dark:ring-brand-400' : ''}">
            <span data-place="${row.rank}" class="w-7 shrink-0 text-center text-[13px] font-black text-slate-500 dark:text-slate-400">${DailyQuiz.placeHtml(row)}</span>
            ${h.avatarHtml(row, 'h-8 w-8 text-base', !row.me)}
            <span data-player-name class="min-w-0 flex-1 wrap-anywhere text-sm font-bold text-slate-800 dark:text-slate-100">${esc(row.display_name || 'Hráč')}${row.me ? ' (ty)' : ''}</span>
            <span class="shrink-0 text-right"><span class="block text-sm font-black text-slate-800 dark:text-slate-100">${esc(pointsWord(row.score))}</span><span class="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">${row.correct}/${QUESTIONS} · ${esc(formatTime(row.time_ms))}</span></span>
        </li>`;
    // Pořadí víkendu (top + moje místo, když jsem mimo) nebo přátelé; board/friends null = načítá se, false = nedostupné
    const rankingHtml = ({ tab = 'all', board, friends }, h) => {
        const toggle = (id, label) => `<button type="button" role="tab" data-action="vikend-tab" data-tab="${id}" aria-selected="${tab === id}" class="flex min-h-[2.5rem] flex-1 items-center justify-center rounded-xl px-2 text-[13px] font-black ${tab === id ? 'btn-3d bg-brand-700 text-white' : 'text-slate-600 dark:text-slate-300'}">${label}</button>`;
        const note = (text) => `<p class="rounded-2xl bg-white px-3 py-3 text-center text-sm font-semibold text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-400">${esc(text)}</p>`;
        let body;
        if (tab === 'friends') {
            if (friends === null || friends === undefined) body = note('Načítám přátele');
            else if (friends === false) body = note('Přátele se teď nepodařilo načíst.');
            else if (!friends.friends) body = note('Zatím nemáš přátele. Najdeš je na záložce Soupeři: u Přátel klepni na plus.');
            else if (!friends.rows.some(row => !row.me)) body = `${friends.rows.length ? `<ol class="flex flex-col gap-1.5">${friends.rows.map(row => rowHtml(row, h)).join('')}</ol>` : ''}${note('Z přátel tenhle víkend ještě nikdo nehrál.')}`;
            else body = `<ol class="flex flex-col gap-1.5">${friends.rows.map(row => rowHtml(row, h)).join('')}</ol>`;
        } else if (board === null || board === undefined) body = note('Načítám pořadí');
        else if (board === false) body = note('Pořadí se teď nepodařilo načíst.');
        else if (!board.top.length) body = note('Zatím nikdo nedohrál. Budeš první!');
        else {
            const mine = board.me && !board.top.some(row => row.me)
                ? `<li aria-hidden="true" class="text-center text-sm font-black leading-none text-slate-400 dark:text-slate-500">⋯</li>${rowHtml({ ...board.me, ...h.meRow, me: true }, h)}` : '';
            body = `<ol class="flex flex-col gap-1.5">${board.top.map(row => rowHtml(row, h)).join('')}${mine}</ol>`;
        }
        const total = board && board.total ? ` · ${plural(board.total, 'hráč', 'hráči', 'hráčů')}` : '';
        return `
            <section id="weekend-ranking" class="flex flex-col gap-2">
                <div class="flex items-center justify-between gap-2 px-1"><h2 class="${LABEL}">Pořadí víkendu${tab === 'all' ? esc(total) : ''}</h2></div>
                <div role="tablist" class="flex gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">${toggle('all', 'Všichni')}${toggle('friends', 'Přátelé')}</div>
                <div data-weekend-list>${body}</div>
            </section>`;
    };

    // Výsledek: sova, skóre, mřížka otázek, XP, sdílení, pořadí (přihlášený) nebo pozvánka k přihlášení (host); Zpět domů lepkavě dole
    const resultHtml = ({ friday, title, okruh, topic = '', topicTitle = '', summary, xp = null, guest = false, canLogin = false, ranking = null, closed = false, pending = false }, h) => {
        const bits = DailyQuiz.bitsOf(summary.bitmap, summary.answered);
        const grid = bits.map((bit, index) => `<span class="h-5 w-5 rounded-md ${bit === true ? 'bg-emerald-400' : bit === false ? 'bg-rose-400' : 'bg-white/25'}" title="${index + 1}. otázka: ${bit === true ? 'správně' : bit === false ? 'špatně' : 'bez odpovědi'}"></span>`).join('');
        const right = bits.map((bit, index) => (bit ? index + 1 : null)).filter(Boolean);
        const gridLabel = `Správně: ${right.length ? `${right.join(', ')}. otázka` : 'žádná otázka'}`;
        return `
            <div id="weekend-result" class="fade-in flex min-h-full w-full flex-col gap-3 bg-slate-50 p-4 pb-6 dark:bg-slate-900">
                <div data-weekend-card class="rounded-[1.5rem] bg-gradient-to-br from-brand-600 to-brand-900 p-4 text-center text-white shadow-lg">
                    ${art(`sova-${DailyQuiz.poseFor(summary.correct)}`, 'mx-auto -mt-1 h-20 w-20')}
                    <p class="mt-1 text-xs font-black uppercase tracking-widest text-white/80">Víkendový kvíz · ${esc(title)} · ${esc(rangeOf(friday))}</p>
                    <p data-weekend-okruh class="mt-0.5 text-base font-black text-gold-300">${esc(okruh)}</p>
                    <p data-weekend-score class="mt-0.5 text-4xl font-black tabular-nums">${esc(pointsWord(summary.score))}</p>
                    <p data-weekend-correct class="mt-0.5 text-sm font-bold text-white/90">${summary.correct}/${QUESTIONS} správně · čas ${esc(formatTime(summary.time_ms))}</p>
                    <div data-weekend-grid role="img" aria-label="${esc(gridLabel)}" class="mt-2.5 flex justify-center gap-1">${grid}</div>
                    ${closed ? '<p class="mt-2 text-[12px] font-semibold text-white/85">Kvíz nebyl dohraný, počítá se, jak stál.</p>' : ''}
                    ${pending ? '<p class="mt-2 text-[12px] font-semibold text-white/85">Výsledek čeká na odeslání, zkusím to znovu.</p>' : ''}
                    ${xp && h.xpLine ? h.xpLine(xp) : ''}
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-action="vikend-share" class="${SECONDARY}${topic ? '' : ' col-span-2'}"><i data-lucide="share-2" class="h-4 w-4 shrink-0"></i> Sdílet výsledek</button>
                    ${topic ? `<button type="button" data-action="weekend-play" data-topic="${esc(topic)}" class="${SECONDARY}"><i data-lucide="zap" class="h-4 w-4 shrink-0"></i> <span class="min-w-0 wrap-anywhere">${esc(topicTitle || 'Téma')} · 2× XP</span></button>` : ''}
                </div>
                ${guest ? `
                    <div data-weekend-login class="flex flex-col items-center gap-2 rounded-[1.4rem] bg-white p-4 text-center shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700/70">
                        ${art('sova-vyzva', 'h-16 w-16')}
                        <p class="text-base font-black text-slate-800 dark:text-slate-100">Přihlas se a uvidíš se v pořadí</p>
                        <p class="text-sm leading-snug text-slate-600 dark:text-slate-300">${canLogin ? 'Po přihlášení se výsledek zapíše do pořadí víkendu (když ho účet ještě nemá) a porovnáš se s přáteli.' : 'Pořadí je jen pro přihlášené hráče.'}</p>
                        ${canLogin ? `<button type="button" data-action="vikend-login" class="${PRIMARY}"><i data-lucide="log-in" class="h-5 w-5"></i> Přihlásit se přes Google</button>` : ''}
                    </div>` : ranking ? rankingHtml(ranking, h) : ''}
                <div class="sticky bottom-0 z-10 -mx-4 -mb-6 bg-slate-50/95 px-4 pb-6 pt-2 backdrop-blur dark:bg-slate-900/95"><button type="button" data-action="vikend-home" class="${guest && canLogin ? SECONDARY.replace('px-2 py-2.5 text-sm', 'w-full px-4 py-3 text-base') : PRIMARY}"><i data-lucide="house" class="h-5 w-5"></i> Zpět domů</button></div>
            </div>`;
    };

    return {
        QUESTIONS, MAX_POINTS, DIFFICULTY, FIRST, MIN_KNOWN, COMPLETE_XP, PERFECT_XP, KEY, ORDER, VARIETY_FROM, MAP_MAX, ORDER_MAX, KIND_MAX,
        active, roundOf, okruhOf, seedFor, questionSeed, knownCounts, planFor, kindsFor, xpFor, shareText, rangeOf,
        parseState, rollover, newAttempt, attemptSummary, nextIndex, unsentAttempt, retryDelay, bitsOf,
        homeTile, introHtml, rankingHtml, resultHtml
    };
});
