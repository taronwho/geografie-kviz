// Hraje tu někdo jiný (docs/sovicka/113-postup-podle-uctu.md), část app.js: odhlášený telefon, na kterém leží postup účtu, začne hru bez
// účtu. Řádek na záložce Já a okno, které předem řekne, co bude s postupem účtu a kde se hra najde příště. Střídá postup-ucty.js (offer, guest).
// Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPostupJinyUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const TITLE = 'Hraje tu někdo jiný';
    // Dva hráči do dlaždice řádku (app.js jaSymbol)
    const SYMBOL = '<circle class="fill-white" cx="9" cy="8.2" r="3"/><path class="fill-white/25" d="M3.2 19c.4-3.7 2.8-5.6 5.8-5.6s5.4 1.9 5.8 5.6z"/><path d="M3.2 19c.4-3.7 2.8-5.6 5.8-5.6s5.4 1.9 5.8 5.6zM15.4 5.4a3 3 0 0 1 0 5.6M17.3 13.9c2 .8 3.3 2.5 3.6 5.1"/>';
    // offer() a guest(načisto) = postup-ucty.js, name() = přezdívka účtu, jehož postup je na řadě ('' = neví se), level(xp), formatDay(den),
    // ready() = hraje se bez účtu, uvítání se už nezeptá, wait() = stránka se načte až po připojení k internetu, ostatní z app.js
    const create = ({ offer, guest, name, level, formatDay, ready, wait, showDialog, closeDialog, openChild, backButton, showToast, escapeHtml, styles }) => {
        const note = (text, attr) => `<p ${attr} class="text-[14px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${text}</p>`;
        // V čem se dá pokračovat: úroveň a kdy se hrálo
        const known = ({ xp, day }) => escapeHtml(`úroveň ${level(xp)}${day ? `, naposledy ${formatDay(day).replace(/ /g, '\u00a0')}` : ''}`);
        const go = (clean) => {
            const later = wait();
            if (!guest(clean)) { showToast('Teď to nejde, zkus to za chvíli.'); return; }
            ready();
            closeDialog();
            if (later) showToast('Hráči se vystřídají, až se telefon připojí k internetu.');
        };
        // Dřívější hra bez účtu se smaže až po druhém potvrzení
        const openClean = () => {
            const can = offer();
            if (!can || !can.back) return;
            showDialog('Začít načisto?', `
                ${note(`Dřívější hra bez účtu (${known(can)}) se smaže i\u00a0s\u00a0Hnízdem. Nejde to vrátit.`, 'data-jiny-varovani')}
                <button type="button" data-jiny-smazat class="${styles.confirm} mt-3">Smazat a začít načisto</button>
                ${backButton('mt-2')}`, { onClick: (event) => { if (event.target.closest('[data-jiny-smazat]')) go(true); } });
        };
        const open = () => {
            const can = offer();
            if (!can) return;
            const who = name();
            showDialog(TITLE, `
                ${note(`Postup ${who ? `účtu ${escapeHtml(who)}` : 'posledního účtu'} zůstane uložený a\u00a0vrátí se po přihlášení. Co se zahraje teď, zůstane mimo něj a\u00a0najde se zase přes tohle tlačítko. Když se tu ale přihlásí účet, který tu ještě nehrál, hra přejde na něj.`, 'data-jiny-text')}
                ${can.back ? `
                <p data-jiny-drive class="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-[13px] font-semibold leading-snug text-slate-700 dark:bg-slate-800 dark:text-slate-200"><span class="font-black">Čeká tu hra bez účtu:</span> ${known(can)}</p>
                <button type="button" data-jiny-dal class="${styles.primary} mt-3">Pokračovat v ní</button>
                <button type="button" data-jiny-znovu class="${styles.danger} mt-2">Začít načisto</button>` : `
                <button type="button" data-jiny-dal class="${styles.primary} mt-3">Začít načisto</button>
                <button type="button" data-close class="${styles.secondary} mt-2">Zpět</button>`}`, { onClick: (event) => {
                if (event.target.closest('[data-jiny-dal]')) go(false);
                else if (event.target.closest('[data-jiny-znovu]')) openChild('Zpět', open, openClean);
            } });
        };
        // Řádek na záložce Já, null = nenabízí se
        const row = () => {
            const can = offer();
            return can && { attrs: 'data-ja="jiny"', title: TITLE, text: can.back ? 'Pokračovat ve hře bez účtu' : 'Začne načisto, postup účtu zůstane' };
        };
        return { row, open };
    };
    return { SYMBOL, create };
});
