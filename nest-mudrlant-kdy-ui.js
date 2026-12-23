// Hnízdo: kdy dárek od Mudrlanta přijde (docs/sovicka/34b-mudrlant.md, schéma 104), část okna nest-mudrlant-ui.js. Správce vybere Hned,
// nebo den a čas; hráč do té doby o dárku neví. Den a čas jsou vždy v pražském čase jako text RRRR-MM-DDTHH:MM (server je převede sám,
// na pásmu telefonu nezáleží). Čisté funkce bez stavu (hlídá tests/nest-mudrlant-kdy-ui.test.js): kontrola před odesláním (server ji
// opakuje), text „24. 12. v 18:00“ a řádek Kdy s poli telefonu pro datum a čas. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestMudrlantKdyUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const FORMAT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
    // Teď v Praze jako RRRR-MM-DDTHH:MM (řetězce v tomhle tvaru jdou porovnávat)
    const pragueNow = (ms = Date.now()) => {
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
        return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
    };
    // Předvyplněný den a čas: nejbližší celá hodina, do které zbývá aspoň půl hodiny
    const suggest = (ms = Date.now()) => { const [d, t] = pragueNow(ms + 90 * 60000).split('T'); return { d, t: `${t.slice(0, 2)}:00` }; };
    const join = (plan) => (plan && plan.d && plan.t ? `${plan.d}T${String(plan.t).slice(0, 5)}` : '');
    // „24. 12. v 18:00“, ve dvě, tři, čtyři, dvanáct až čtrnáct a od dvaceti „ve“; rok jen když není letošní
    const text = (when, now = pragueNow()) => {
        const m = FORMAT.exec(when || '');
        if (!m) return '';
        const h = Number(m[4]);
        const year = m[1] === now.slice(0, 4) ? '' : ` ${m[1]}`;
        return `${Number(m[3])}. ${Number(m[2])}.${year} ${[2, 3, 4, 12, 13, 14].includes(h) || h >= 20 ? 've' : 'v'} ${h}:${m[5]}`;
    };
    // Co je na dni a čase špatně ('' = v pořádku); nejvýš rok dopředu jako server
    const problem = (when, now = pragueNow()) => {
        const m = FORMAT.exec(when || '');
        const day = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
        if (!m || day.getUTCMonth() !== +m[2] - 1 || +m[4] > 23 || +m[5] > 59) return 'Vyber den a čas, kdy má dárek přijít.';
        if (when <= now) return 'Vybraný den a čas už byl. Vyber pozdější, nebo dárek pošli hned.';
        if (when > `${Number(now.slice(0, 4)) + 1}${now.slice(4)}`) return 'Dárek jde naplánovat nejvýš rok dopředu.';
        return '';
    };
    // Řádek Kdy: Hned, nebo Den a čas s poli. plan = null (hned) nebo { d, t }; h = { esc, INPUT }
    const rowHtml = (h, plan, now = pragueNow()) => {
        const tab = (id, label, on) => `<button type="button" data-mudr-when="${id}" aria-pressed="${on}" class="${on ? 'hn-tab-on' : 'hn-tab'} min-h-[2rem] rounded-lg px-1.5 text-[11.5px] font-black">${label}</button>`;
        const max = `${Number(now.slice(0, 4)) + 1}${now.slice(4, 10)}`;
        const fields = plan ? `<input id="mudr-when-d" data-mudr-when-d type="date" min="${now.slice(0, 10)}" max="${max}" value="${h.esc(plan.d)}" aria-label="Den, kdy dárek přijde" class="${h.INPUT} hn-mudr-sel hn-mudr-date min-w-0 flex-1"><input id="mudr-when-t" data-mudr-when-t type="time" value="${h.esc(plan.t)}" aria-label="Čas, kdy dárek přijde" class="${h.INPUT} hn-mudr-sel hn-mudr-date shrink-0">`
            : '<span class="hn-ink-2 min-w-0 flex-1 text-[11.5px] font-semibold leading-tight">Přijde hned po odeslání</span>';
        return `<div data-mudr-when-row class="flex items-center gap-1"><div role="group" aria-label="Kdy dárek přijde" class="hn-tabs grid shrink-0 grid-cols-2 gap-0.5 rounded-xl p-0.5">${tab('hned', 'Hned', !plan)}${tab('cas', 'Den a čas', Boolean(plan))}</div>${fields}</div>`;
    };
    return { join, pragueNow, problem, rowHtml, suggest, text };
});
