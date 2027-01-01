// Moje odpovědi u Bosse týdne (přání hráče 22. 12. 2026: „U boss souboje by bylo dobré, kdyby si po dohrání mohl hráč prohlédnout
// všechny svoje odpovědi souboje“). Při každé odpovědi v souboji se do zařízení (mudrlant.bossOdpovedi) uloží krátký záznam otázky:
// téma a položka (okno s popisem), zadání, začátek zakrytého popisu (celé věty), obrázek otázky, správná a moje odpověď, správně
// nebo špatně, čas, psaná odpověď, vypršený čas a Dvojitý úder. Drží se jen týden posledního souboje (po pokusech), schéma databáze
// se nemění. Přehled ukáže otázky dohraného pokusu v pořadí s poškozením bossovi nebo ztraceným srdcem; vzhled je jako Rozpis otázek
// po výzvě (app.js renderBreakdown): číslo otázky, zadání, správná odpověď, klepnutím okno s popisem, pod tím buňka s mou odpovědí.
// Čistá logika a HTML bez DOMu, napojení v app.js (tlačítko Moje odpovědi na výsledku souboje a na úvodu). Testy: tests/boss-odpovedi.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./boss.js') : root.MudrlantBoss);
    if (isNode) module.exports = api;
    else root.MudrlantBossOdpovedi = api;
})(typeof self !== 'undefined' ? self : this, (Boss) => {
    'use strict';
    const KEY = 'mudrlant.bossOdpovedi';
    // Pokusů v týdnu je nejvýš čtyři (tři a Další pokus); rezerva pro případ, že by jich zařízení zapsalo víc
    const ATTEMPTS_MAX = 6;
    const TEXT_MAX = 240;
    const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
    const IMAGE_PATTERN = /^(https:\/\/upload\.wikimedia\.org\/|icons\/)[^\s"'<>]+$/;

    const whole = (value, max) => (Number.isFinite(Number(value)) ? Math.max(0, Math.min(max, Math.floor(Number(value)))) : 0);
    const text = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

    // Začátek popisu otázky celými větami (nejvýš TEXT_MAX znaků): text se nikdy nezkracuje uprostřed věty ani třemi tečkami;
    // když se nevejde ani první věta, popis se neukáže. Konec věty = . ! ? a za mezerou velké písmeno, uvozovka nebo zakrytí [***]
    const SENTENCE_END = /[.!?](?=\s+(?:\[\*\*\*\]|[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ„"]))/g;
    const leadOf = (value, max = TEXT_MAX) => {
        const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
        if (clean.length <= max) return clean;
        let end = 0;
        SENTENCE_END.lastIndex = 0;
        for (let match = SENTENCE_END.exec(clean); match && match.index < max; match = SENTENCE_END.exec(clean)) end = match.index + 1;
        return end ? clean.slice(0, end) : '';
    };

    // Záznam otázky z dat otázky (app.js createRoundData) a odpovědi ({ correct, ms, typed, timeout, answer, x2 } jako boss.js addResult)
    const rowOf = (data, result = {}) => {
        const question = (data && data.question) || {};
        const right = question.answerLabel || ((Array.isArray(question.choices) ? question.choices : []).find(choice => choice && choice.correct) || {}).label || (data && data.name) || '';
        const image = data && data.questionImage && typeof data.questionImage.url === 'string' ? data.questionImage.url : '';
        return cleanRow({
            topic: data && data.topic, id: data && data.id, title: question.title, name: question.showName ? data.name : '', text: leadOf(data && data.questionText),
            right, img: image, answer: result.answer, correct: result.correct, ms: result.ms, typed: result.typed, timeout: result.timeout, x2: result.x2
        });
    };
    const cleanRow = (row) => {
        if (!row || typeof row !== 'object') return null;
        const clean = {
            topic: text(row.topic, 40), id: text(String(row.id ?? ''), 80), title: text(row.title, 160), right: text(row.right, 120),
            correct: Boolean(row.correct), ms: whole(row.ms, 3600000)
        };
        const name = text(row.name, 120);
        const lead = text(row.text, TEXT_MAX);
        const answer = text(row.answer, 120);
        const img = typeof row.img === 'string' && IMAGE_PATTERN.test(row.img) ? row.img.slice(0, 600) : '';
        return { ...clean, ...(name ? { name } : {}), ...(lead ? { text: lead } : {}), ...(img ? { img } : {}), ...(answer ? { answer } : {}),
            ...(row.typed ? { typed: true } : {}), ...(row.timeout ? { timeout: true } : {}), ...(row.x2 ? { x2: true } : {}) };
    };

    // Uložený stav: { v, week, attempts: { číslo pokusu: [záznam otázky podle pořadí, null = neuložila se] } }; jiný týden = prázdný
    const empty = (week = '') => ({ v: 1, week, attempts: {} });
    const parse = (raw, week) => {
        if (!raw || typeof raw !== 'object' || raw.week !== week || !DAY_PATTERN.test(String(week || ''))) return empty(week);
        const attempts = {};
        Object.keys(raw.attempts && typeof raw.attempts === 'object' ? raw.attempts : {})
            .filter(key => /^[1-9]$/.test(key)).sort().slice(0, ATTEMPTS_MAX).forEach(key => {
                const rows = Array.isArray(raw.attempts[key]) ? raw.attempts[key].slice(0, Boss.QUESTIONS).map(cleanRow) : [];
                if (rows.some(Boolean)) attempts[key] = rows;
            });
        return { v: 1, week, attempts };
    };
    // Odpověď na otázku slot v pokusu n (při odpovědi v souboji); nový týden začne s prázdným záznamem, první otázka pokusu
    // začne pokus znovu (kdyby se číslo pokusu v zařízení opakovalo, nesmíchají se odpovědi dvou soubojů)
    const record = (store, { week, n, slot, row }) => {
        const base = store && store.week === week ? store : empty(week);
        const clean = cleanRow(row);
        if (!clean || !Number.isInteger(n) || n < 1 || n > 9 || !Number.isInteger(slot) || slot < 0 || slot >= Boss.QUESTIONS) return base;
        const rows = slot === 0 ? [] : [...(base.attempts[String(n)] || [])];
        while (rows.length < slot) rows.push(null);
        rows[slot] = clean;
        return { ...base, attempts: { ...base.attempts, [String(n)]: rows } };
    };
    // Pokusy s uloženými odpověďmi; finished = čísla dohraných pokusů (boss.js weekEntry().attempts), rozehraný souboj se neukazuje
    const attemptsOf = (store, finished = null) => Object.keys((store && store.attempts) || {}).map(Number)
        .filter(n => (store.attempts[String(n)] || []).some(Boolean) && (!finished || finished.includes(n))).sort((a, b) => a - b);

    // Průběh pokusu po otázkách: poškození každé správné odpovědi (80 + bonus za rychlost, Dvojitý úder ×2, nejvýš zbývající životy
    // bosse jako v souboji) a ztracené srdce u chyby; součty pro hlavičku přehledu
    const reviewOf = (rows, week) => {
        const max = Boss.hpForWeek(week);
        let hp = max;
        const items = (rows || []).map((row, index) => {
            if (!row) return { index, row: null };
            if (!row.correct) return { index, row, damage: 0, heart: true };
            const bonus = Boss.speedBonus(row.ms);
            const full = Boss.damageFor(true, row.ms, row.x2);
            const damage = Math.min(hp, full);
            hp -= damage;
            return { index, row, damage, full, base: Boss.BASE_DAMAGE, bonus, last: damage < full, heart: false };
        });
        const answered = items.filter(item => item.row);
        return { items, max, hp, damage: max - hp, won: hp <= 0, correct: answered.filter(item => item.row.correct).length, answered: answered.length,
            hearts: answered.filter(item => item.heart).length, missing: items.length - answered.length };
    };

    // --- HTML (vzhled jako Rozpis otázek: bílé karty otázek, číslo, zadání malým písmem, správná odpověď tučně, buňky odpovědí) ---
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    // Čas na otázku jako v Rozpisu otázek (app.js formatQuestionTime): 0:07
    const timeText = (ms) => { const seconds = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; };
    const fact = (icon, label, title = '') => `<span class="inline-flex items-center gap-0.5"${title ? ` title="${esc(title)}"` : ''}>${icon ? `<i data-lucide="${icon}" class="h-3 w-3"></i>` : ''}${label}</span>`;
    // Moje odpověď: zvolená možnost nebo napsaný text, „Nevím“, „Čas vypršel“; pod ní čas a psaná odpověď
    const mineCell = (row) => {
        const tone = row.correct ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-100' : 'bg-rose-50 text-rose-900 dark:bg-rose-900/30 dark:text-rose-100';
        const label = row.answer || (row.timeout ? 'Čas vypršel' : row.correct ? row.right : 'Nevím');
        const facts = [fact('timer', `${esc(timeText(row.ms))}<span class="sr-only"> na odpověď</span>`, 'Čas na otázku')];
        if (row.typed) facts.push(fact('pencil', 'psaná'));
        return `<div data-boss-answer-mine="${row.correct ? 'ok' : 'bad'}" class="min-w-0 rounded-xl px-2 py-1 ${tone}">
                <p class="flex items-center gap-1 text-[12.5px] font-bold leading-tight"><span class="sr-only">Moje odpověď: </span><i data-lucide="${row.correct ? 'check' : 'x'}" class="h-3.5 w-3.5 shrink-0"></i><span class="wrap-anywhere break-words">${esc(label)}</span><span class="sr-only">${row.correct ? ' (správně)' : ' (špatně)'}</span></p>
                <p class="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10.5px] font-semibold tabular-nums opacity-80">${facts.join('')}</p>
            </div>`;
    };
    // Co odpověď udělala: zásah bossovi (80 + bonus za rychlost, ×2, poslední rána) nebo ztracené srdce
    const effectCell = (item) => {
        if (item.heart) {
            return `<div data-boss-answer-effect="heart" class="min-w-0 rounded-xl bg-slate-100 px-2 py-1 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200">
                <p class="flex items-center gap-1 text-[12.5px] font-bold leading-tight"><i data-lucide="heart" class="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"></i>Srdce −1</p>
                <p class="mt-0.5 text-[10.5px] font-semibold opacity-80">bez zásahu</p>
            </div>`;
        }
        const facts = item.last ? ['poslední rána'] : [item.bonus ? `${item.base} + ${item.bonus} za rychlost` : `${item.base}, bez bonusu za rychlost`];
        if (item.row.x2) facts.push('Dvojitý úder ×2');
        return `<div data-boss-answer-effect="hit" class="min-w-0 rounded-xl bg-amber-50 px-2 py-1 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
                <p class="flex items-center gap-1 text-[12.5px] font-bold leading-tight tabular-nums"><i data-lucide="swords" class="h-3.5 w-3.5 shrink-0"></i>Zásah −${item.damage}<span class="sr-only"> životů bosse</span></p>
                <p class="mt-0.5 flex flex-wrap gap-x-2 text-[10.5px] font-semibold tabular-nums opacity-80">${facts.map(item => `<span>${esc(item)}</span>`).join('')}</p>
            </div>`;
    };
    // Řádek otázky; h.known(topic, id) = položku jde ukázat v okně s popisem (app.js isKnownRef)
    const rowHtml = (item, h = {}) => {
        const number = `<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-black text-slate-600 dark:bg-slate-700 dark:text-slate-200">${item.index + 1}</span>`;
        if (!item.row) {
            return `<li data-boss-answer="${item.index}" data-correct="none" class="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-sm dark:bg-slate-800">${number}<span class="text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Tahle odpověď se v zařízení neuložila.</span></li>`;
        }
        const row = item.row;
        const head = `${number}
                <span class="min-w-0 flex-1">
                    <span data-boss-answer-title class="block wrap-anywhere text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(`${row.title || `Otázka ${item.index + 1}`}${row.name ? ` · ${row.name}` : ''}`)}</span>
                    ${row.text ? `<span data-boss-answer-text class="mt-0.5 block wrap-anywhere text-[12px] font-medium italic leading-snug text-slate-600 dark:text-slate-300">„${esc(row.text)}“</span>` : ''}
                    <span class="mt-0.5 block wrap-anywhere break-words text-[13px] font-black leading-tight text-slate-800 dark:text-slate-100"><span class="sr-only">Správná odpověď: </span>${esc(row.right)}</span>
                </span>
                ${row.img ? `<img src="${esc(row.img)}" alt="" loading="lazy" data-boss-answer-img class="h-12 w-12 shrink-0 rounded-lg bg-slate-100 object-cover dark:bg-slate-700">` : ''}`;
        const known = row.topic && row.id && (!h.known || h.known(row.topic, row.id));
        return `<li data-boss-answer="${item.index}" data-correct="${row.correct}" class="rounded-2xl bg-white p-2 shadow-sm dark:bg-slate-800">
                ${known ? `<button type="button" data-boss-answer-info data-topic="${esc(row.topic)}" data-id="${esc(row.id)}" class="flex w-full items-start gap-2 rounded-xl text-left" aria-label="${esc(`Otázka ${item.index + 1}: ${row.right} – popis`)}">${head}<i data-lucide="info" class="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"></i></button>`
                    : `<div class="flex items-start gap-2">${head}</div>`}
                <div class="mt-1.5 grid grid-cols-2 gap-1.5">${mineCell(row)}${effectCell(item)}</div>
            </li>`;
    };
    // Okno Moje odpovědi. view = { week, n (vybraný pokus), attempts (čísla pokusů s odpověďmi), rows (záznamy vybraného pokusu),
    // outcome ({ damage, correct, answered, defeated } z uloženého pokusu, když je; jinak se spočítá z odpovědí) }
    const listHtml = (view, h = {}) => {
        const { week, n, attempts = [], rows = [] } = view;
        const review = reviewOf(rows, week);
        const outcome = view.outcome || null;
        const won = outcome ? Boolean(outcome.defeated) : review.won;
        const damage = outcome ? outcome.damage : review.damage;
        const correct = outcome ? outcome.correct : review.correct;
        const answered = Math.max(review.answered + review.missing, outcome && Number.isFinite(outcome.answered) ? outcome.answered : 0);
        const picker = attempts.length > 1 ? `<div role="group" aria-label="Pokus" class="flex gap-1.5 overflow-x-auto pb-1">${attempts.map(number => `<button type="button" data-boss-answers-attempt="${number}" aria-pressed="${number === n}" class="flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[12px] font-bold leading-tight ${number === n ? 'bg-brand-700 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}">${number}. pokus</button>`).join('')}</div>` : '';
        // Pokus je v hlavičce jednou: s přepínačem ho ukazuje vybrané tlačítko, jinak tučně na začátku shrnutí
        const summary = `<p data-boss-answers-summary class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                ${picker ? '' : `<b class="font-black text-slate-800 dark:text-slate-100">${n}. pokus</b>`}
                <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-black ${won ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}"><i data-lucide="${won ? 'trophy' : 'shield'}" class="h-3 w-3"></i>${won ? 'Boss poražen' : 'Boss odolal'}</span>
                <span>${correct}/${answered} správně</span> <span>${damage} poškození</span>
            </p>`;
        const notes = [];
        if (review.missing) notes.push('Některé odpovědi tohoto pokusu se v zařízení neuložily (pokus začal ve starší verzi aplikace).');
        const known = review.items.some(item => item.row && item.row.topic && item.row.id && (!h.known || h.known(item.row.topic, item.row.id)));
        return `<div data-boss-answers class="flex flex-col gap-2">
                <div class="sticky top-11 z-10 -mx-1 flex flex-col gap-1 bg-slate-50 px-1 py-1.5 dark:bg-slate-900">${picker}${summary}</div>
                <ol data-boss-answers-list class="flex flex-col gap-1.5">${review.items.map(item => rowHtml(item, h)).join('')}</ol>
                ${notes.map(note => `<p data-boss-answers-note class="text-xs font-semibold leading-snug text-slate-500 dark:text-slate-400">${esc(note)}</p>`).join('')}
                ${known ? '<p class="text-[11px] leading-snug text-slate-500 dark:text-slate-400">Klepnutím na otázku se ukáže popis odpovědi.</p>' : ''}
            </div>`;
    };
    return { KEY, ATTEMPTS_MAX, TEXT_MAX, leadOf, rowOf, cleanRow, empty, parse, record, attemptsOf, reviewOf, timeText, listHtml };
});
