// Otázky Víkendového kvízu od 1. 1. 2027 (docs/sovicka/148-vikendovy-kviz-zname-veci.md): z řádku plánu (vikend-vyber.js) udělá otázku,
// kterou hra umí zobrazit, a vykreslí ručně psanou otázku i její výsledek. Ručně psaná otázka nemá popis z Wikipedie: hráč vidí otázku,
// čtyři možnosti a jednu nápovědu, po odpovědi vysvětlení a odkaz na věc, které se týká. Řady (Seřaď) vykreslí numeric-questions.js.
// Čistá logika a HTML (h = pomocné funkce a třídy z app.js). Testy: tests/vikend-vyber.test.js, tests/e2e-weekend-quiz.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = isNode ? factory(require('./quiz-core.js'), require('./denni-vyber.js')) : factory(root.MudrlantCore, root.MudrlantDenniVyber);
    if (isNode) module.exports = api;
    else root.MudrlantVikendOtazka = api;
})(typeof self !== 'undefined' ? self : this, (core, DenniVyber) => {
    'use strict';
    // Značka v uložené otázce. Server drží otázku toho, kdo ji uložil první, a to může být i starší verze aplikace s jiným výběrem.
    // Otázka bez značky se proto od 1. 1. 2027 nebere a hraje se ta z plánu (weekend-quiz-ui.js)
    const VERSION = 2;
    const mark = (data, own = false) => ({ ...data, vk: { v: VERSION, own } });
    const marked = (data) => Boolean(data && data.vk && data.vk.v === VERSION);
    const isOwn = (data) => Boolean(marked(data) && data.vk.own);

    const base = (entry, ctx, okruh) => {
        const item = entry.q ? ctx.byId.get(entry.q) : null;
        const category = item ? item.c : ctx.topic.categories[0].key;
        return {
            topic: ctx.topic.id, id: item ? item.q : `vk-${entry.key}`, title: item ? item.t || item.n : '', name: item ? item.n : okruh.label, category, known: true, typeLabel: okruh.label,
            questionText: '', textOrigin: 'vikend', photoUrl: null, questionImage: null, photoMasks: null, visual: null, resultVisual: null, resultFacts: [], hints: [],
            // Okruh vidí jen starší verze aplikace, která ručně psanou otázku neumí a hledala by popis
            leadFacts: [{ label: 'Okruh', value: okruh.label }], subtitle: '', coords: null, isCzech: false, description: '', thin: false, funFacts: []
        };
    };
    // Ručně psaná otázka: možnosti zamíchá semínko otázky, nápověda je jedna věta
    const ownRound = (entry, ctx, okruh, rng) => {
        const row = entry.own;
        const choices = core.shuffle(row.o.map((label, index) => ({ id: (row.c && row.c[index]) || '', label, correct: index === 0 })), rng);
        return mark({
            ...base(entry, ctx, okruh), description: row.v, answerText: row.v,
            question: { type: `vk-${okruh.key}-${row.i}`.slice(0, 24), title: row.t, showName: false, choicesOnly: true, choices, accepted: [], placeholder: '', answerLabel: row.o[0] },
            hints: [{ key: 'vk', kind: 'facts', label: 'Indicie', icon: 'lightbulb', facts: [{ label: 'Indicie', value: row.n }] }]
        }, true);
    };
    // Ručně psané Seřaď: řádky jsou v datech ve správném pořadí, hráč je dostane zamíchané (nikdy správně ani přesně obráceně)
    const radaRound = (entry, ctx, okruh, rng) => {
        const row = entry.own;
        const base4 = [0, 1, 2, 3];
        let shown = base4;
        for (let i = 0; i < 20 && ['0123', '3210'].includes(shown.join('')); i++) shown = core.shuffle([...base4], rng);
        const items = shown.map(rank => { const [name, label, q] = row.r[rank]; const item = q ? ctx.byId.get(q) : null; return { id: item ? item.q : '', name, title: item ? item.t || item.n : name, value: rank, label, detail: '', photo: null, known: true }; });
        const order = base4.map(rank => shown.indexOf(rank));
        const round = base(entry, ctx, okruh);
        const category = ctx.topic.categories.find(one => one.key === round.category) || {};
        return mark({
            ...round, name: row.t, typeLabel: 'Seřaď', question: { type: 'order', title: row.t, answerLabel: row.r.map(([name, label]) => `${name} (${label})`).join(', ') },
            numeric: { kind: 'order', spec: 'vikend', dir: 'asc', title: row.t, detail: row.d, categoryLabel: okruh.label, categoryIcon: category.icon || 'hash', items, order }
        });
    };
    // Zvláštní druh otázky tématu (autor, režisér, stát): téma druh losuje samo, zkouší se proto semínka, dokud nevyjde ten z plánu.
    // Platí stejná pravidla jako v Kvízu dne (denni-vyber.js adjust). null = otázka na název
    const specialQuestion = (kind, item, ctx, seed, day) => {
        for (let turn = 0; turn < 60; turn++) {
            const rng = core.createSeededRandom(`${seed}:druh:${turn}`);
            const question = (turn === 0 && ctx.topic.kindQuestion ? ctx.topic.kindQuestion(kind, item, ctx, rng) : null) || (ctx.topic.specialQuestion ? ctx.topic.specialQuestion(item, ctx, rng) : null);
            if (question && question.type === kind) return DenniVyber.adjust(question, item, day);
        }
        return null;
    };

    // Nesprávné možnosti otázky na název jen ze známých věcí (ruční seznam denni-zname.js), když jich kategorie má dost
    const knownCtx = (ctx, item) => {
        const fits = (other) => other === item || other.c !== item.c || DenniVyber.levelOf(ctx.topic.id, other.q) > 0;
        return ctx.items.filter(other => other.c === item.c && fits(other)).length < 8 ? ctx : { ...ctx, items: ctx.items.filter(fits) };
    };

    // --- Vykreslení (h = { esc, art, card, cardTitle, style, wikiUrl, report, known(ref) }) ---
    // Panel otázky: obrázek tématu a po odemčení nápověda
    const panelHtml = (data, h, hint) => `
        <section data-vikend-panel class="${h.card} flex min-h-[7rem] flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
            ${h.art(data.topic, hint ? 'h-14 w-14 short:h-10 short:w-10' : 'h-24 w-24 short:h-16 short:w-16')}
            ${hint ? `<p data-vikend-hint class="flex items-start gap-2 rounded-2xl bg-gold-50 px-3 py-2.5 text-left text-[15px] font-semibold leading-snug text-gold-900 ring-1 ring-gold-200 dark:bg-gold-950/40 dark:text-gold-100 dark:ring-gold-800/60"><i data-lucide="lightbulb" class="mt-0.5 h-4 w-4 shrink-0"></i><span class="min-w-0">${h.esc(data.hints[0].facts[0].value)}</span></p>` : ''}
        </section>`;
    // Výsledek pod verdiktem: otázka se správnou odpovědí, vysvětlení a věc, které se týká
    const resultHtml = (data, h) => {
        const ref = data.title ? { topic: data.topic, id: data.id } : null;
        return `
                    <section data-vikend-answer class="${h.card} p-4">
                        <p data-result-question class="text-[15px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${h.esc(data.question.title)}</p>
                        <h1 class="mt-1 text-2xl font-black leading-tight tracking-tight text-slate-800 dark:text-slate-50">${h.esc(data.question.answerLabel)}</h1>
                        <p data-answer-text class="mt-2 text-[15px] font-medium leading-relaxed text-slate-700 dark:text-slate-200">${h.esc(data.answerText || data.description)}</p>
                        ${ref && h.known(ref) ? `<button type="button" data-action="item-info" data-topic="${h.esc(ref.topic)}" data-id="${h.esc(ref.id)}" class="mt-3 inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700 dark:border-slate-600 dark:bg-slate-700/60 dark:text-slate-100"><i data-lucide="info" class="h-4 w-4 shrink-0 ${h.style.text}"></i> <span class="min-w-0 wrap-anywhere">Víc o tom: ${h.esc(data.name)}</span></button>` : ''}
                    </section>`;
    };

    return { VERSION, mark, marked, isOwn, ownRound, radaRound, specialQuestion, knownCtx, panelHtml, resultHtml };
});
