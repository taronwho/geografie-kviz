// Hnízdo: cesta ke skladu vajec (docs/sovicka/209-sklad-vajec-v-hnizde.md), část ovladače nest-ui.js.
// Dokud ve skladu něco čeká, je ve scéně každého hnízda vlevo dole nad cestou ven tlačítko s přepravkou a počtem vajec. Nové vejce, které
// hráč ve skladu ještě neviděl, ohlásí zlatá kulička. Zhasne, až hráč sklad otevře; tam má vejce značku Nové až do odchodu.
// Která vejce už hráč viděl, je jen v telefonu (mudrlant.nestSklad); vejce vrácené z hnízda, kde už bylo v péči, nové není.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestSkladUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.nestSklad';
    const list = (value) => (Array.isArray(value) ? value.filter(id => typeof id === 'string') : []);
    const waiting = (Nest, state) => [...Object.keys(state.c).filter(id => state.c[id].w === 'wait'), ...Nest.stored(state)];
    const cared = (c) => Object.keys(c.done || {}).length > 0;
    // Nová vejce: leží ve skladu, ještě o ně nikdo nepečoval a hráč je tam neviděl
    const fresh = (Nest, state, seen) => Nest.stored(state).filter(id => !seen.includes(id) && !state.c[id].hatched && !cared(state.c[id]));

    const create = ({ deps, Nest, ART, img, plural, load }) => {
        let shown = new Set(); // vejce, která byla nová při otevření skladu (značka Nové do odchodu)
        const seen = () => list((deps.readJson(KEY) || {}).seen);
        const news = (state) => fresh(Nest, state, seen());
        const button = () => {
            const state = load();
            const count = waiting(Nest, state).length;
            if (!count) return '';
            const fresh1 = news(state).length;
            const label = `Sklad vajec: ${plural(count, 'vejce', 'vejce', 'vajec')}${fresh1 ? `, ${fresh1 === 1 ? 'nové' : 'nová'}: ${fresh1}` : ''}`;
            return `<button type="button" data-action="nest-sklad" data-sklad-count="${count}" aria-label="${label}" title="Sklad vajec" class="hn-plaque hn-sklad absolute bottom-[3.75rem] left-2 z-10 flex h-11 w-11 items-center justify-center rounded-xl p-1">${img(`${ART}/ikona-sklad.webp`, 'h-9 w-9 object-contain')}<span aria-hidden="true" class="hn-badge absolute -bottom-1 -right-1 min-w-[1.15rem] rounded-full px-1 text-center text-[11px] font-black leading-[1.15rem] tabular-nums">${count}</span>${fresh1 ? '<span aria-hidden="true" data-sklad-new class="hn-due hn-sklad-new absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full"></span>' : ''}</button>`;
        };
        // Otevřený sklad: co je teď nové, dostane značku a do paměti; paměť drží jen vejce, která ve skladu ještě leží
        const look = (state) => {
            const now = news(state);
            now.forEach(id => shown.add(id));
            const ids = Nest.stored(state);
            if (now.length || seen().some(id => !ids.includes(id))) deps.writeJson(KEY, { seen: ids });
        };
        const leave = () => { shown = new Set(); };
        const tag = (id) => (shown.has(id) ? '<span data-sklad-tag class="hn-sklad-tag ml-1.5 inline-block rounded-full px-1.5 align-middle text-[10px] font-black uppercase leading-[1.1rem]">Nové</span>' : '');
        const dot = (state) => (news(state).length ? '<span aria-hidden="true" class="hn-due absolute right-1 top-1 h-2.5 w-2.5 rounded-full"></span>' : '');
        return { button, dot, leave, look, news, tag };
    };
    return { create, fresh, KEY };
});
