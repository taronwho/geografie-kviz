// Přivolat parťáka, část app.js (docs/sovicka/47-schopnosti-k-necemu.md): v tréninku a procvičování se asi u každé 6.–8. otázky
// (Nest.summonGap ze semínka hráče, dne a tréninku), nejvýš Nest.SUMMON_MAX× za trénink, pod možnostmi objeví tlačítko s parťákem
// („Šiška: Tohle možná vím!“). Po klepnutí parťák přihopká od kraje obrazovky, v bublině řekne radu (Nest.advise: jistě, myslím, jedna
// ze dvou, vyřazení, tip naslepo, nevím) s tečkami jistoty a označí možnost(i); odpovídá pořád hráč. Odpověď s radou je za bod méně
// (rada „nevím“ bod nebere). Po odpovědi parťák ve výsledku zareaguje (pyšně, omluvně) a odhopká; otázku, ve které se spletl nebo
// kterou nevěděl, si zapamatuje (nestCtl.advisorMiss, c.pz) a příště ji ví jistě. Kde smí být, rozhoduje jen Nest.summonAllowed
// (výčet POVOLENÝCH míst). Bez parťáka se nic neukáže. Animace jen CSS (src/input.css pk-*), při „omezit pohyb“ jen prolnutí;
// žádné inline styly (vzdálenost skoku přes style.setProperty). app.js volá create(ctx); načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPartakRada = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Klíč otázky pro paměť parťáka a semínko rady: téma a položka (stejná otázka týž den = stejná rada)
    const keyOf = (data) => (data && data.topic && data.id ? `${data.topic}:${data.id}` : '');
    // Tečky jistoty v bublině (0–3 plné ze 3)
    const dots = (n) => [0, 1, 2].map(i => `<span class="pk-dot${i < n ? ' pk-dot-on' : ''}"></span>`).join('');
    const CONF_WORD = ['nic neví', 'tipuje', 'myslí si', 'ví jistě'];
    // ctx: Nest, nestCtl(), round(), current(), where() (místo pro Nest.summonAllowed), practiceKey(), isNumeric(data), choicesOnly(data),
    // escapeHtml, renderRound(opts)
    const create = (ctx) => {
        const { Nest } = ctx;
        const esc = ctx.escapeHtml;
        let session = { key: '', n: 0, k: 0, next: 0 };
        let fresh = false; // rada právě přišla: parťák přihopká (jednou)
        let reactFresh = false; // reakce po odpovědi se ukáže jednou
        const ctl = () => (ctx.nestCtl ? ctx.nestCtl() : null);
        const advisor = (data) => { const c = ctl(); return c && c.advisor && data ? c.advisor(data.topic, keyOf(data)) : null; };
        // Odstup mezi nabídkami: ze semínka hráče, dne a tréninku; testy ho mohou pevně nastavit (window.MUDRLANT_PARTAK_GAP)
        const gap = (info, key, k) => {
            const forced = typeof window !== 'undefined' ? Number(window.MUDRLANT_PARTAK_GAP) : NaN;
            return Number.isInteger(forced) && forced >= 1 ? forced : Nest.summonGap(`${info.seed}|${info.day}|${key}`, k);
        };
        // Otázka, ve které rada dává smysl: výběr ze 3 a více možností s jednou správnou, ne psaní, číselná, mapa ani Zlatá otázka
        const eligible = (data, round) => {
            const q = data && data.question;
            if (!q || !Array.isArray(q.choices) || q.type === 'map' || round.gold || ctx.isNumeric(data)) return false;
            if (round.variant === 'typed' && !ctx.choicesOnly(data)) return false;
            return Boolean(keyOf(data)) && q.choices.filter(c => c && c.correct).length === 1 && q.choices.filter(c => c && !c.correct).length >= 2;
        };
        const allowed = () => Boolean(Nest && Nest.summonAllowed && Nest.summonAllowed(ctx.where()));
        // Nové kolo (app.js runRound): počítá otázky tréninku a podle plánu nabídne parťáka (round.partak.offer)
        const newRound = () => {
            const round = ctx.round();
            const data = ctx.current();
            if (!round || !data || !allowed()) return;
            const info = advisor(data);
            if (!info) return;
            const key = ctx.practiceKey();
            if (session.key !== key) session = { key, n: 0, k: 0, next: gap(info, key, 0) };
            session.n += 1;
            if (session.k >= Nest.SUMMON_MAX || session.n < session.next || !eligible(data, round)) return;
            session.k += 1;
            session.next = session.n + gap(info, key, session.k);
            round.partak = { offer: 1 };
        };
        const adviceOf = (round) => (round && round.partak && round.partak.advice) || null;
        // Klepnutí na parťáka: rada k otázce (deterministická ze semínka), parťák přihopká
        const summon = () => {
            const round = ctx.round();
            const data = ctx.current();
            if (!round || round.answered || !round.partak || !round.partak.offer || adviceOf(round) || !data || !allowed() || !eligible(data, round)) return;
            const info = advisor(data);
            if (!info) return;
            const seed = `${info.seed}|${info.day}`;
            const removed = Number.isInteger(round.nestHint) ? round.nestHint : -1;
            const advice = Nest.advise(info, data.question.choices, { seed, key: keyOf(data), removed });
            if (!advice) return;
            round.partak = { offer: 1, advice: { ...advice, id: info.id, name: info.name, fem: info.fem, m: info.m, seed } };
            fresh = true;
            ctx.renderRound({ keepScroll: true });
        };
        // Bod navíc za radu (app.js nestHintPoints); „nevím“ nic nestojí
        const points = () => { const round = ctx.round(); const a = adviceOf(round); return a ? (a.cost === 0 ? 0 : 1) : 0; };
        // Označení možnosti (atributy tlačítka): plné = jistě, čárkované = myslím či jedna ze dvou, tečkované = tip, přeškrtnuté = vyřazená
        const mark = (index) => {
            const round = ctx.round();
            const a = adviceOf(round);
            if (!a || round.answered) return '';
            const kind = (a.picks || []).includes(index) ? a.mark : a.out === index ? 'out' : '';
            return kind ? ` data-pk-mark="${kind}"${fresh ? ' data-pk-fresh' : ''}` : '';
        };
        // Řádek pod možnostmi: nabídka (s malým tlačítkem Škrtnout, když jde použít nápověda parťáka), nebo parťák s bublinou.
        // '' = nic z toho (app.js pak ukáže obvyklou nápovědu parťáka). partner = nestHintInfo (nápověda škrtnutím)
        const row = (data, partner) => {
            const round = ctx.round();
            const p = round && round.partak;
            if (!p || round.answered || !allowed()) return '';
            const info = advisor(data);
            if (!info) return '';
            const a = p.advice;
            if (a) {
                const confText = `${a.name} ${CONF_WORD[a.conf] || ''}`;
                return `<div data-partak-row data-partak-type="${esc(a.type)}" class="pk-row mt-2 flex min-h-[2.75rem] items-center gap-2">
                    <span data-partak-owl class="pk-owl pk-actor${fresh ? ' pk-hop' : ''} relative z-10 flex h-11 w-11 shrink-0 items-end justify-center"><img src="${esc(info.art())}" alt="" class="h-11 w-11 object-contain" draggable="false"></span>
                    <p data-partak-bubble role="status" class="pk-bubble${fresh ? ' pk-pop' : ''} relative min-w-0 flex-1 rounded-xl px-2 py-0.5 text-[11.5px] font-bold leading-[1.15]">
                        <span class="sr-only">${esc(confText)}: </span><span class="pk-say"><span data-partak-conf="${a.conf}" class="pk-dots" aria-hidden="true">${dots(a.conf)}</span><span data-partak-text>${esc(a.text)}</span>${a.cost === 0 ? '<span class="pk-free"> Bod zůstává.</span>' : ''}</span>
                    </p>
                </div>`;
            }
            const strike = partner && !partner.quiz && partner.left > 0 && !Number.isInteger(round.nestHint)
                ? `<button type="button" data-action="nest-hint" aria-label="${esc(`${partner.name} odebere jednu špatnou možnost, o bod méně`)}" class="hn-hint-btn flex min-h-[2.75rem] w-[5.25rem] shrink-0 flex-col items-center justify-center rounded-xl px-1 py-1 text-center leading-tight text-slate-700 ring-1 ring-slate-200 dark:text-slate-200 dark:ring-slate-600"><span class="text-[12px] font-black">Škrtnout</span><span class="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">o bod méně</span></button>`
                : '';
            return `<div data-partak-row class="mt-2 flex gap-2">
                <button type="button" data-action="partak-call" class="pk-call hn-hint-btn flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-1 text-left leading-tight text-slate-700 ring-1 ring-slate-200 dark:text-slate-200 dark:ring-slate-600">
                    <img src="${esc(info.art())}" alt="" class="pk-peek h-8 w-8 shrink-0 object-contain" draggable="false"><span class="min-w-0 flex-1"><span class="block wrap-anywhere text-[12.5px] font-black">${esc(info.name)}: Tohle možná vím!</span><span class="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">Poradí · o bod méně</span></span>
                </button>${strike}
            </div>`;
        };
        // Po vykreslení otázky: odkud parťák přihopká (od pravého kraje obrazovky), pak už se animace neopakuje
        const mount = (root) => {
            const owl = root && root.querySelector('.pk-hop');
            if (owl && typeof window !== 'undefined') {
                const box = owl.getBoundingClientRect();
                const from = Math.max(48, Math.round((window.innerWidth || 360) - box.left));
                owl.style.setProperty('--hop-from', `${from}px`);
            }
            fresh = false;
        };
        // Po odpovědi (app.js submitAnswer): reakce a paměť chyby (spletl se nebo nevěděl → příště ví)
        const answered = () => {
            const round = ctx.round();
            const data = ctx.current();
            const a = adviceOf(round);
            if (!a || !data) return;
            const key = keyOf(data);
            if (!a.hit) { const c = ctl(); if (c && c.advisorMiss) c.advisorMiss(a.id, key); }
            round.partak.reaction = Nest.reactionOf(a, Boolean(round.correct), a.fem, a.seed, key);
            reactFresh = true;
        };
        // Reakce ve výsledku nad tlačítkem Další: pyšná (šťastný obrázek), omluvná (smutný), pak odhopká; jednou po odpovědi
        const reactionHtml = () => {
            const round = ctx.round();
            const r = round && round.partak && round.partak.reaction;
            if (!reactFresh || !r) return '';
            reactFresh = false;
            const info = advisor(ctx.current());
            if (!info) return '';
            const expr = r.mood === 'proud' ? 'stastne' : r.mood === 'sorry' ? 'smutne' : 'base';
            return `<div data-partak-react="${esc(r.mood)}" role="status" class="pk-react pk-actor pk-react-${esc(r.mood)} pointer-events-none absolute bottom-full right-3 mb-1.5 flex max-w-[17rem] items-end gap-1.5">
                <p class="pk-bubble pk-bubble-r min-w-0 rounded-xl px-2 py-1 text-[12px] font-bold leading-tight"><span class="sr-only">${esc(info.name)}: </span>${esc(r.text)}</p>
                <span class="pk-react-owl flex h-12 w-12 shrink-0 items-end justify-center"><img src="${esc(info.art(expr))}" alt="" class="h-12 w-12 object-contain" draggable="false"></span>
            </div>`;
        };
        return { newRound, summon, points, mark, row, mount, answered, reactionHtml, keyOf, session: () => ({ ...session }) };
    };
    return { create, keyOf };
});
