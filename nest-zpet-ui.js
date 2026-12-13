// Hnízdo: tlačítko Zpět v telefonu o jeden krok v oknech Hnízda (přání hráče 13. 12. 2026, docs/sovicka/45-prani-13-12.md).
// Okna Hnízda se kreslí do jednoho společného okna app.js (showDialog). Každé vykreslení okna Hnízda (nest-ui.js dialog) ohlásí
// svůj krok: klíč (co je vidět: okno, záložka, vybraná karta či věc) a jak ho znovu otevřít (reopen). Když se v témže okně ukáže
// jiný krok, předchozí se uloží do zásobníku; Zpět v telefonu (app.js goBack) pak znovu otevře předchozí krok místo zavření všeho.
// Krok bez reopen se do zásobníku neukládá (Zpět z něj vede o krok dřív). Překreslení téhož kroku zásobník nemění; když okno
// samo vede na krok, který je na vrcholu zásobníku (tlačítko Zpět v okně), vezme se ze zásobníku, ať se Zpět netočí v kruhu.
// Nové okno (předchozí se zavřelo) začíná s prázdným zásobníkem. Čistá logika nad předaným oknem, DOM jen přes getOverlay.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestZpetUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const MAX = 40;
    // getOverlay() = právě otevřené okno (element) nebo null
    const create = ({ getOverlay }) => {
        let stack = [];
        let cur = null; // { key, reopen, overlay }
        let restoring = false;
        // Vykreslení kroku v okně overlay. Krok bez reopen je „měkký“ (okno bez ohlášeného kroku, nest-ui.js dialog ho hlásí podle
        // nadpisu); ohlásí-li se hned po něm skutečný krok (step), měkký se zapomene, jako by nebyl (before = stav před ním)
        const apply = (next) => {
            if (!cur || cur.overlay !== next.overlay) { stack = []; cur = next; return; }
            if (cur.key === next.key) { cur = { ...next, reopen: next.reopen || cur.reopen }; return; }
            const top = stack[stack.length - 1];
            if (top && top.key === next.key) { stack.pop(); cur = next; return; }
            if (cur.reopen) stack.push(cur);
            if (stack.length > MAX) stack.shift();
            cur = next;
        };
        const view = (overlay, key, reopen = null) => {
            if (!overlay) return;
            const next = { key: String(key || ''), reopen: typeof reopen === 'function' ? reopen : null, overlay };
            if (restoring) { cur = next; return; }
            if (cur && cur.before && next.reopen) { const b = cur.before; stack = b.stack; cur = b.cur; }
            if (!next.reopen) next.before = { stack: stack.slice(), cur };
            apply(next);
        };
        // Krok zpět: true = předchozí krok je zase vidět, false = není kam (app.js okno zavře nebo udělá svůj krok)
        const back = () => {
            const overlay = getOverlay();
            if (!overlay || !cur || cur.overlay !== overlay) { stack = []; cur = null; return false; }
            const prev = stack.pop();
            if (!prev) return false;
            restoring = true;
            try { prev.reopen(); } finally { restoring = false; }
            // Krok se nevykreslil (tvor mezitím odešel, okno se zavřelo): Zpět se aspoň neztratí
            return true;
        };
        const depth = () => stack.length;
        const reset = () => { stack = []; cur = null; };
        const key = () => (cur ? cur.key : '');
        return { view, back, depth, reset, key, overlay: getOverlay };
    };
    return { create, MAX };
});
