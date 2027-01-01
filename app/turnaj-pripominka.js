// Připomínka neodehraného zápasu turnaje přímo ve hře (docs/sovicka/192-pripominka-turnaje.md, přání hráče 30. 12. 2026): okno se
// jménem soupeře a tlačítkem Hrát vyskočí na úvodu třikrát denně, vždy aspoň po hodině, a od 19:00 ještě jednou, dokud hráč zápas
// neodehraje. Kdy už bylo, si pamatuje telefon (KEY: zápas, den, počet, čas, večer), nový zápas nebo den začíná znovu.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantTurnajPripominka = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.turnajPripominka';
    const TIMES = 3;
    const GAP = 60 * 60 * 1000;
    const EVENING = 19;
    const pragueHour = (now) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(new Date(now)));

    // Má se okno teď ukázat? mid = zápas (bez něj se bere naposledy připomínaný: rychlá otázka, jestli má cenu ptát se serveru)
    const due = (saved, { mid = null, day, now }) => {
        const s = saved && typeof saved === 'object' ? saved : {};
        if (!s.mid || s.d !== day || (mid && s.mid !== mid)) return true;
        const evening = pragueHour(now) >= EVENING;
        return Math.abs(now - (Number(s.t) || 0)) >= GAP && ((Number(s.n) || 0) < TIMES || (evening && !s.v));
    };
    const mark = (saved, { mid, day, now }) => {
        const same = saved && saved.mid === mid && saved.d === day;
        const v = pragueHour(now) >= EVENING || Boolean(same && saved.v);
        return { mid, d: day, n: (same ? Number(saved.n) || 0 : 0) + 1, t: now, ...(v ? { v: 1 } : {}) };
    };
    // Zápas, který hráč může hned hrát (nebo dohrát): první z běžících turnajů
    const waiting = (views) => (views || []).find(view => view && view.state && (view.state.step === 'play' || view.state.step === 'resume')) || null;

    // parts: { round, name, avatar (HTML), until (konec kola speciálního turnaje, jinak ''), resume, primary, secondary (třídy tlačítek) }; esc = escapeHtml
    const html = (parts, esc) => `<div data-tour-remind class="flex flex-col items-center gap-3 text-center">
            ${parts.avatar || '<img src="icons/topics/turnaj.webp" alt="" class="h-16 w-16 object-contain">'}
            <p class="text-base font-bold leading-snug text-slate-600 dark:text-slate-300">${parts.name ? `${parts.resume ? 'Máš rozehraný zápas proti:' : 'Dnes hraješ proti:'}<br><b data-tour-remind-foe class="wrap-anywhere text-xl font-black text-slate-800 dark:text-slate-100">${esc(parts.name)}</b>` : `<b class="text-slate-800 dark:text-slate-100">${parts.resume ? 'Máš rozehraný zápas turnaje.' : 'Dnes hraješ zápas turnaje.'}</b>`}</p>
            <p class="text-sm font-semibold leading-snug text-slate-600 dark:text-slate-300">${parts.round ? `${esc(parts.round)}. ` : ''}${parts.until ? `Kolo končí ${esc(parts.until)}.` : 'Kolo končí o půlnoci.'}<br>Kdo zápas neodehraje, prohrává.</p>
            <div class="grid w-full grid-cols-2 gap-2"><button type="button" data-close class="${parts.secondary}">Později</button><button type="button" data-tour-remind-play class="${parts.primary}">${parts.resume ? 'Hrát dál' : 'Hrát'}</button></div>
        </div>`;
    return { KEY, TIMES, GAP, EVENING, due, mark, waiting, html };
});
