// Hnízdo: komu dárek od Mudrlanta přijde (docs/sovicka/34b-mudrlant.md), část okna nest-mudrlant-ui.js. Seznam Komu má můj účet, přátele
// a hráče, které správce v téhle návštěvě našel. Volba Najít podle přezdívky otevře podokno s hledáním při psaní (search_players v databázi:
// část přezdívky, nejvýš 8 hráčů, bez blokovaných) a klepnutí na hráče ho vybere. Vložené celé id účtu jde použít taky. HTML bez stavu
// (hlídá tests/nest-mudrlant-komu-ui.test.js): find = { q, rows (null = hledá se), error, busy }. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestMudrlantKomuUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const MIN = 2;
    const LIMIT = 8;
    const FOUND_MAX = 20;
    const empty = () => ({ q: '', rows: null, error: '' });
    const idIn = (q) => (UUID.test(String(q || '').trim()) ? String(q).trim().toLowerCase() : '');
    // Co se má hledat ('' = nic: krátký text nebo id účtu)
    const term = (q) => { const text = String(q || '').trim(); return text.length < MIN || idIn(text) ? '' : text; };
    // Nalezení hráči napřed, bez opakování a bez těch, kdo už jsou mezi přáteli
    const remember = (found, player) => [{ id: player.id, display_name: player.display_name }, ...(found || []).filter(p => p.id !== player.id)].slice(0, FOUND_MAX);
    const listed = (found, friends) => (found || []).filter(p => !(friends || []).some(f => f.id === p.id));
    const nameOf = (id, friends, found) => ([...(friends || []), ...(found || [])].find(p => p.id === id) || {}).display_name || 'hráč';
    // h = { opt }: položky seznamu Komu
    const optionsHtml = (h, to, friends, found) => `${h.opt('me', 'Můj účet', to)}${h.opt('find', 'Najít podle přezdívky', to)}${[...listed(found, friends), ...(friends || [])].map(p => h.opt(p.id, p.display_name, to)).join('')}`;
    // Výsledky hledání (jen tahle část se při psaní překresluje, ať pole neztratí kurzor); h = { esc, ROW, avatar }
    const resultsHtml = (h, find, friends) => {
        const line = (text, attrs = '') => `<p ${attrs} class="hn-ink-2 px-1 text-[12.5px] font-semibold leading-snug">${h.esc(text)}</p>`;
        const row = (id, name, sub, pic) => `<button type="button" data-mudr-who="${h.esc(id)}" class="${h.ROW}">${pic}<span class="min-w-0 flex-1"><span class="hn-ink block text-[14px] font-black leading-tight wrap-anywhere">${h.esc(name)}</span>${sub ? `<span class="hn-ink-2 block text-[11.5px] font-semibold leading-snug">${h.esc(sub)}</span>` : ''}</span></button>`;
        const id = idIn(find.q);
        if (id) return row(id, nameOf(id, friends, [{ id, display_name: `Účet ${id.slice(0, 8)}` }]), 'Podle id účtu', '');
        if (!term(find.q)) return line('Napiš aspoň dva znaky z přezdívky.', 'data-mudr-who-hint');
        if (find.error) return line(find.error, 'data-mudr-who-error role="alert"');
        if (!find.rows) return line('Hledám hráče', 'data-mudr-who-wait');
        if (!find.rows.length) return line('Nikdo takový tu není. Zkus jinou část přezdívky.', 'data-mudr-who-none');
        const friend = (p) => (friends || []).some(f => f.id === p.id);
        return `${find.rows.map(p => row(p.id, p.display_name, friend(p) ? 'Přítel' : '', h.avatar ? h.avatar(p) : '')).join('')}${find.rows.length >= LIMIT ? line('Ukazuje se prvních 8 hráčů. Napiš z přezdívky víc.', 'data-mudr-who-more') : ''}`;
    };
    // Podokno: pole nahoře (výsledky zůstanou vidět i nad klávesnicí), pod ním výsledky
    const findHtml = (h, find, friends) => `<input id="mudr-who" data-mudr-who-q type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" value="${h.esc(find.q)}" placeholder="Přezdívka hráče" aria-label="Přezdívka hráče" class="${h.INPUT} !min-h-[2.75rem] w-full !px-3 !text-[16px]">
                <div data-mudr-who-list aria-live="polite" class="flex min-h-[8rem] flex-col gap-1">${resultsHtml(h, find, friends)}</div>`;
    return { empty, findHtml, idIn, listed, LIMIT, nameOf, optionsHtml, remember, resultsHtml, term };
});
