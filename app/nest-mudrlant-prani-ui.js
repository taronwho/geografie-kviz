// Hnízdo: záložka Přání v okně Od Mudrlanta (docs/sovicka/119-prani-tvoru.md), část okna nest-mudrlant-ui.js, jen pro správce. Přání hráčů
// sečtená podle tvora: kolik hráčů si o něj řeklo a kdo, stav (čeká, chystá se, splněno, nejde), klepnutí na jméno otevře dárek pro
// toho hráče a fajfka splní přání jen jemu. HTML bez stavu: l = { rows (null = načítá se), error, page, busy }. Žádné inline styly (CSP).
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(node ? require('./nest-prani.js') : root.MudrlantNestPrani);
    if (node) module.exports = api;
    else root.MudrlantNestMudrlantPraniUi = api;
})(typeof self !== 'undefined' ? self : this, (Prani) => {
    'use strict';
    const PAGE = 4;
    const NAMES = 3;
    const empty = () => ({ rows: null, error: '', page: 0, busy: false });
    const pagesOf = (rows) => Math.max(1, Math.ceil((rows || []).length / PAGE));
    const html = (h, l) => {
        const { esc } = h;
        if (l.error && !l.rows) return h.note(l.error, 'data-mudr-wish-error role="alert"');
        if (!l.rows) return h.loading('Načítám přání');
        if (!l.rows.length) return h.note('Zatím si nikdo nic nepřál.', 'data-mudr-wish-empty');
        const page = Math.min(l.page, pagesOf(l.rows) - 1);
        const row = (r) => {
            const settle = r.status === 'open' || r.status === 'plan';
            const who = r.who.slice(0, NAMES).map(p => `<span class="hn-soft flex items-stretch rounded-full"><button type="button" data-mudr-wish-who="${esc(p.id)}" data-name="${esc(p.name)}" aria-label="${esc(`Poslat dárek: ${p.name}`)}" class="hn-ink min-h-[2rem] rounded-full px-2 text-[11.5px] font-bold wrap-anywhere">${esc(p.name)}</button>${settle ? `<button type="button" data-mudr-wish-ok="${esc(p.id)}" data-key="${esc(r.key)}" data-from="${r.status}" ${l.busy ? 'disabled' : ''} aria-label="${esc(`Splněno pro hráče ${p.name}: ${r.text}`)}" class="hn-accent flex w-8 items-center justify-center rounded-full"><i data-lucide="check" class="h-4 w-4"></i></button>` : ''}</span>`).join('');
            return `<li data-mudr-wish="${esc(r.key)}" data-status="${r.status}" class="hn-panel flex flex-col gap-1 rounded-2xl p-1.5 pl-2.5"><div class="flex items-center gap-2"><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[13.5px] font-black leading-tight">${esc(r.text)}<span class="hn-ink-2 block text-[11.5px] font-semibold">${h.plural(r.n, 'hráč', 'hráči', 'hráčů')}${h.known && h.known(r.text) ? ' · už ve hře' : ''}</span></span><select id="mudr-wish-${esc(r.key.replace(/ /g, '-'))}-${r.status}" data-mudr-wish-set="${esc(r.key)}" data-from="${r.status}" ${l.busy ? 'disabled' : ''} aria-label="${esc(`Stav přání: ${r.text}`)}" class="${h.INPUT} w-[8.5rem] shrink-0">${Object.entries(Prani.STATUS).map(([id, label]) => `<option value="${id}" ${r.status === id ? 'selected' : ''}>${label}</option>`).join('')}</select></div><div class="flex flex-wrap items-center gap-1">${who}${r.n > NAMES ? `<span class="hn-ink-2 text-[11.5px] font-semibold">a další: ${r.n - NAMES}</span>` : ''}</div></li>`;
        };
        const step = (to, on, label, icon) => `<button type="button" data-mudr-wish-page="${to}" ${on ? '' : 'disabled'} aria-label="${label}" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="${icon}" class="h-5 w-5"></i></button>`;
        const pager = pagesOf(l.rows) > 1 ? `<div class="flex items-center justify-center gap-2">${step(page - 1, page > 0, 'Předchozí stránka', 'chevron-left')}<span class="hn-ink-2 min-w-[3.5rem] text-center text-[12px] font-black tabular-nums">${page + 1} / ${pagesOf(l.rows)}</span>${step(page + 1, page < pagesOf(l.rows) - 1, 'Další stránka', 'chevron-right')}</div>` : '';
        return `${l.error ? h.note(l.error, 'data-mudr-wish-error role="alert"') : ''}<ul data-mudr-wishes class="flex flex-col gap-1">${l.rows.slice(page * PAGE, (page + 1) * PAGE).map(row).join('')}</ul>${pager}<p class="hn-ink-2 px-1 text-[11px] font-semibold leading-snug">Jméno otevře dárek pro hráče, fajfka označí přání za splněné jen jemu.</p>`;
    };
    const known = (Nest, text) => Prani.known(text, Nest.READY_IDS.map(id => Nest.SPECIES[id].name));
    return { empty, html, known, NAMES, PAGE, pagesOf };
});
