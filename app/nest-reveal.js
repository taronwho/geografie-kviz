// Hnízdo: fáze odhalení nové karty (docs/SOVICKA.md oddíl 24, přání hráče 1. 12. 2026). HTML dává nest-cards-ui.js revealHtml,
// pohyb src/input.css (.hn-reveal, jen transform a opacity). Tady jen časování: přílet rubem (fly), třes a sílící záře v barvě
// vzácnosti (charge), otočení (flip, data-flipped) a hotovo (done). Od 6. 12. 2026 rub po příletu čeká a pulzuje (wait), dokud na něj
// hráč neklepne; klepnutí spustí záři a otočení, další klepnutí během záře kartu hned otočí, během otočení ho zrychlí. Při „omezit pohyb“ bez příletu a třesu: chvíli rub, pak se rub a líc prolnou. Karta se nikdy
// neotočí bez nakresleného líce: rub dál pulzuje (data-hold) a otočí se sám, jakmile líc je. Zápis a zvuk (onFlip) počkají AFTER_FLIP,
// ať první snímky otočení nic nezdrží (docs/sovicka/118-odhaleni-plynule.md). Navazuje na proměnu tvora (nest-promena.js): nest-ui.js odhalí kartu až po ní.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestReveal = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const ORDER = ['zakladni', 'obycejna', 'neobvykla', 'vzacna', 'epicka', 'legendarni', 'extremni', 'neuveritelna', 'mega', 'luxus'];
    // Délky fází v ms podle vzácnosti: vyšší vzácnost = delší napětí a pomalejší otočení (stejné hodnoty má src/input.css)
    const timing = (tier, calm = false) => {
        const at = Math.max(0, ORDER.indexOf(tier));
        if (calm) return { fly: 0, charge: 650, flip: 450, rain: 0 };
        const high = at >= 5;
        return { fly: 650, charge: high ? 2100 : at >= 3 ? 1600 : 1200, flip: high ? 1500 : 850, rain: at >= 6 ? 1 : 0 };
    };
    const AFTER_FLIP = 60;
    // box = [data-card-reveal], ready = Promise (líc nakreslený), onFlip = zavolá se jednou při otočení
    const run = (box, { tier, calm = false, ready = Promise.resolve(), onFlip = () => {}, onDone = () => {} } = {}) => {
        const flipEl = box && box.querySelector('[data-reveal-flip]');
        if (!flipEl) return null;
        const t = timing(tier, calm);
        const timers = [];
        let phase = '';
        let front = false;
        let wanted = false;
        const later = (fn, ms) => timers.push(setTimeout(() => { if (box.isConnected) fn(); }, ms));
        const set = (name) => { phase = name; box.dataset.phase = name; flipEl.dataset.phase = name; };
        const finish = () => { set('done'); try { onDone(); } catch (e) { /* nic */ } };
        const flip = () => {
            if (phase === 'flip' || phase === 'done') return;
            timers.forEach(clearTimeout);
            delete box.dataset.hold;
            set('flip');
            flipEl.dataset.flipped = '1';
            box.dataset.open = '1';
            setTimeout(() => { try { onFlip(); } catch (e) { /* okno už je pryč */ } }, AFTER_FLIP);
            later(finish, t.flip);
        };
        // Otočení po záři, ale jen s nakresleným lícem
        const auto = () => { wanted = true; if (front) flip(); else if (phase === 'charge') box.dataset.hold = '1'; };
        Promise.resolve(ready).then(() => { front = true; if (wanted) flip(); }, () => { front = true; if (wanted) flip(); });
        // Klepnutí na čekající rub: třes a sílící záře, pak otočení
        const charge = () => {
            if (phase !== 'wait' && phase !== 'fly') return;
            timers.forEach(clearTimeout);
            set('charge');
            later(auto, t.charge);
        };
        // Po příletu rub čeká a jemně pulzuje (wait), otočí se až na klepnutí hráče
        set(calm ? 'wait' : 'fly');
        if (calm) box.dataset.calm = '1';
        if (!calm) later(() => set('wait'), t.fly);
        // Klepnutí: čekající rub roztřese a otočí, během záře hned otočí, během otočení ho zrychlí
        const tap = () => {
            if (phase === 'fly' || phase === 'wait') { charge(); return true; }
            if (phase === 'charge') { auto(); return true; }
            if (phase === 'flip') { flipEl.dataset.fast = '1'; timers.forEach(clearTimeout); later(finish, 300); return true; }
            return false;
        };
        return { tap, flip, phase: () => phase, timing: t, stop: () => timers.forEach(clearTimeout) };
    };
    return { run, timing, ORDER, AFTER_FLIP };
});
