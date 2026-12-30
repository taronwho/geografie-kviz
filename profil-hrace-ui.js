// Profil hráče: vzhled okna po klepnutí na obrázek cizího hráče (docs/sovicka/196-profil-hrace.md). Jen skládá HTML z hotových dat,
// načítání a klepnutí řídí app.js (openPlayerProfile).
// - hlavička: obrázek se jménem postavičky, přezdívka, titul, přátelství a poslední aktivita, vpravo nabídka ⋯
// - karta hráče: ligy, tři čísla z výzev a sázky (jeho čísla proti všem)
// - karta vašich zápasů: Ty proti němu, řádek za každou hru
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.ProfilHraceUI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const CARD = 'rounded-2xl bg-white p-2.5 shadow-sm short:p-2 dark:bg-slate-800';
    const SMALL = 'text-[11px] font-semibold leading-tight text-slate-500 dark:text-slate-400';

    // avatar, title, tag a more jsou hotové HTML, ostatní text
    const head = ({ avatar, picture = '', name, title = '', tag = '', status = '', more = '' }) => `
        <div class="flex items-center gap-3 short:gap-2" data-profile-head>
            <div class="flex w-24 shrink-0 flex-col items-center gap-2.5 pt-2 short:w-20 short:pt-1.5">${avatar}${picture ? `<p data-picture-name class="text-balance text-center text-[11px] font-bold leading-tight text-slate-600 dark:text-slate-300">${esc(picture)}</p>` : ''}</div>
            <div class="flex min-w-0 flex-1 flex-col gap-1">
                <p class="wrap-anywhere text-xl font-black leading-tight text-slate-800 short:text-lg short:leading-tight dark:text-slate-100">${esc(name)}</p>
                ${title}${tag ? `<p>${tag}</p>` : ''}
                ${status ? `<p data-profile-status class="${SMALL}">${esc(status)}</p>` : ''}
            </div>
            ${more ? `<div class="shrink-0 self-start">${more}</div>` : ''}
        </div>`;

    const stat = (value, label) => `<div class="px-1 text-center"><p class="text-lg font-black leading-tight text-slate-800 dark:text-slate-100">${esc(value)}</p><p class="${SMALL}">${esc(label)}</p></div>`;
    // leagues a bets jsou hotové HTML
    const stats = (data, { leagues = '', bets = '', hideBets = false } = {}) => {
        const percent = data.answered ? `${Math.round(data.correct / data.answered * 100)} %` : '–';
        const line = 'mt-2 border-t border-slate-200 pt-2 short:mt-1 short:pt-1.5 dark:border-slate-700';
        return `
        <section class="${CARD}" data-player-stats aria-label="Výsledky hráče">
            ${leagues ? `<div class="mb-2 flex justify-center border-b border-slate-200 pb-2 short:mb-1 short:pb-1 dark:border-slate-700">${leagues}</div>` : ''}
            <div class="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-700">${stat(data.games, data.games === 1 ? 'výzva' : data.games >= 2 && data.games <= 4 ? 'výzvy' : 'výzev')}${stat(percent, 'správně')}${stat(data.best ? `${data.best.correct}/${data.best.count}` : '–', 'nejlepší výzva')}</div>
            ${bets ? `<div class="${line}${hideBets ? ' short:hidden' : ''}">${bets}</div>` : ''}
        </section>`;
    };

    // Vzájemné zápasy z pohledu přihlášeného: vlevo moje výhry, vpravo jeho. rows = [{ id, label, wins, draws, losses }]
    const total = (row) => row ? row.wins + row.draws + row.losses : 0;
    const versus = (name, rows, { reaction = '', hidden = false } = {}) => {
        const played = rows.filter(row => total(row));
        const side = (n, more) => `<span class="text-center text-xl font-black leading-tight ${more ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-200'}">${n}</span>`;
        const row = (r) => `<div data-versus-row="${esc(r.id)}" role="img" class="grid grid-cols-[4.5rem_1fr_4.5rem] items-center" aria-label="${esc(`${r.label}: ty ${plural(r.wins, 'výhra', 'výhry', 'výher')}, ${name} ${plural(r.losses, 'výhra', 'výhry', 'výher')}, ${plural(r.draws, 'remíza', 'remízy', 'remíz')}`)}">
                ${side(r.wins, r.wins > r.losses)}<span class="text-center"><span class="block text-[13px] font-black leading-tight text-slate-800 dark:text-slate-100">${esc(r.label)}</span>${r.draws ? `<span class="${SMALL} block">${plural(r.draws, 'remíza', 'remízy', 'remíz')}</span>` : ''}</span>${side(r.losses, r.losses > r.wins)}
            </div>`;
        return `
        <section class="${CARD}${hidden ? ' short:hidden' : ''}" data-versus aria-label="Vaše zápasy">
            ${played.length ? `<div class="grid grid-cols-[4.5rem_1fr_4.5rem] items-end text-center ${SMALL}"><span>Ty</span><span>Vzájemné výhry</span><span class="wrap-anywhere">${esc(name)}</span></div>
            <div class="mt-1 flex flex-col gap-1">${played.map(row).join('')}</div>`
        : `<p class="text-center ${SMALL}">Ještě jste spolu nehráli.</p>`}
            ${reaction ? `<p class="mt-2 border-t border-slate-200 pt-2 text-center short:hidden dark:border-slate-700 ${SMALL}">${reaction}</p>` : ''}
        </section>`;
    };

    return { head, stats, versus };
});
