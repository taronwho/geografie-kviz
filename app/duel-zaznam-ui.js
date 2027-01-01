// Karetní duel: co se stalo (docs/sovicka/85-karetni-duel.md, oddíl 85.30). Pás vlevo od pařezu ukazuje ikonami poslední tah soupeře
// v pořadí (karta → cíl, útočník → cíl) a klepnutí na něj otevře okno s větami celé hry po tazích, nejnovější nahoře.
// Záznam skládá duel-kroky.js (record, strip), ovladač ho drží v uložené hře (G.log).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelZaznam = api;
})(typeof self !== 'undefined' ? self : this, (K, Karta) => {
    'use strict';
    const { ART, esc, img } = Karta;
    const STRIP_MAX = 4; // víc kroků se nevejde: zbytek je pod číslem

    // Kolečko s tvorem, kartou, portrétem hrdiny nebo rubem Lsti. face(strana) = portrét hrdiny
    const token = (who, face, cls = '') => {
        if (!who) return '';
        if (who.hero !== undefined) return `<span class="du-tok du-tok-hero ${cls}">${face(who.hero)}</span>`;
        if (who.lest) return `<span class="du-tok du-tok-karta ${cls}">${img(`${ART}/rub.webp`)}</span>`;
        const creature = Boolean(K.SPECIES[who.id]);
        return `<span class="du-tok${creature ? '' : ' du-tok-karta'} ${cls}">${img(creature ? Karta.creatureArt(who) : Karta.illustrationOf(who.id))}</span>`;
    };
    const pair = (item, face) => `${token(item.a, face)}${item.t ? `<i class="du-tok-to du-tok-${item.k}"></i>${token(item.t, face, 'du-tok-cil')}` : ''}`;

    // Pás: nejvýš STRIP_MAX kroků, delší tah ukáže první a počet dalších
    const strip = (items, face) => {
        if (!items.length) return '';
        const shown = items.length > STRIP_MAX ? items.slice(0, STRIP_MAX - 1) : items;
        const more = items.length - shown.length;
        return `<button type="button" class="du-strip" data-duel-act="log" data-du="prehled" aria-label="Co udělal soupeř: ${esc(items.map(x => x.s).join(' '))}">
            <span class="du-strip-title">Co se stalo</span><span class="du-strip-row">${shown.map(item => `<span class="du-step">${pair(item, face)}</span>`).join('')}${more ? `<span class="du-step du-step-more">+${more}</span>` : ''}</span></button>`;
    };

    // Okno: tahy od nejnovějšího, u každého věty v pořadí, jak se staly
    const windowHtml = (log, { foeName, face }) => {
        const turns = [...(log || [])].filter(g => g.i.length).reverse();
        const rows = turns.map(g => `<section class="du-log-turn du-log-${g.s ? 'foe' : 'me'}"><h3>${face(g.s)}<span>${g.s ? esc(foeName) : 'Ty'}<small>${g.n}. tah</small></span></h3><ol>${g.i.map(item => `<li>${item.a ? `<span class="du-step">${pair(item, face)}</span>` : ''}<span>${esc(item.s)}</span></li>`).join('')}</ol></section>`).join('');
        return `<div class="du-veil" data-duel-act="close"></div><div class="du-box du-box-log" role="dialog" aria-label="Co se stalo"><h2>Co se stalo</h2><div class="du-log" tabindex="0">${rows || '<p class="du-box-note">Zatím nikdo nic nezahrál.</p>'}</div><button type="button" class="dv-go dv-go-light" data-duel-act="close">Zavřít</button></div>`;
    };

    return { STRIP_MAX, token, strip, windowHtml };
});
