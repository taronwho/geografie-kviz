// Oblečení Mudrlanta v účtu: na všech zařízeních vypadá stejně (docs/sovicka/214-obleceni-v-uctu.md). Poslední volba taláru, jeho barvy
// a doplňků se drží i s časem v KEY, posílá se s postupem v účtu (bonus-sync.js, část obleceni) a platí ta novější.
// Čistá logika bez DOMu: app.js zavolá noted() po změně a wear(), když z účtu přišla novější podoba.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantLookUcet = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.lookUcet';
    const LOOK = 'mudrlant.look';
    const ID = /^[a-z0-9-]{1,40}$/;
    const MAX_SLOTS = 12;
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const text = (value, pattern) => (typeof value === 'string' && pattern.test(value) ? value : '');
    const cleanAcc = (raw) => {
        const acc = {};
        for (const slot of Object.keys(isObject(raw) ? raw : {}).filter(key => ID.test(key)).sort().slice(0, MAX_SLOTS)) {
            const entry = raw[slot];
            const id = isObject(entry) ? text(entry.id, ID) : '';
            if (!id) continue;
            const color = text(entry.color, /^[a-z0-9.#-]{1,24}$/i);
            const flag = text(entry.flag, /^[a-z0-9-]{1,24}$/i);
            acc[slot] = { id, ...(color ? { color } : {}), ...(flag ? { flag } : {}) };
        }
        return acc;
    };
    // { at, robe, robeColor, acc }, nebo undefined (nic se nezvolilo). Co v aplikaci není nebo je zamčené, řeší až look.js
    const clean = (raw) => {
        if (!isObject(raw) || !Number.isSafeInteger(raw.at) || raw.at < 1) return undefined;
        const color = text(raw.robeColor, /^\d{1,3}\.-?\d{1,2}$/);
        return { at: raw.at, robe: text(raw.robe, ID) || 'vinova', ...(color ? { robeColor: color } : {}), acc: cleanAcc(raw.acc) };
    };
    // Novější volba platí celá; při stejném čase vždy stejná z obou, ať se zařízení nepřetahují
    const merge = (a, b) => {
        const [x, y] = [clean(a), clean(b)];
        if (!x || !y) return x || y;
        if (x.at !== y.at) return x.at > y.at ? x : y;
        return JSON.stringify(x) >= JSON.stringify(y) ? x : y;
    };
    // Oblečení z doby před ukládáním do účtu: čas jen 1 + počet kousků, takže ho každá nová volba přebije a z dvou starých platí bohatší
    const old = (look) => {
        const it = clean({ ...(isObject(look) ? look : {}), at: 1 });
        const pieces = Object.keys(it.acc).length + (it.robe === 'vinova' ? 0 : 1);
        return pieces ? { ...it, at: 1 + pieces } : undefined;
    };
    // read(klíč) → hodnota, write(klíč, hodnota)
    const create = ({ read, write, now = () => Date.now() }) => {
        const state = () => clean(read(KEY)) || old(read(LOOK)) || null;
        // Hráč změnil oblečení. Čas vždy poroste, i když má některé zařízení hodiny napřed
        const noted = () => {
            const before = state();
            write(KEY, clean({ ...(read(LOOK) || {}), at: Math.max(now(), before ? before.at + 1 : 1) }));
        };
        const dress = (it) => {
            const look = isObject(read(LOOK)) ? read(LOOK) : {};
            const same = clean({ ...look, at: it.at });
            if (same.robe === it.robe && (!it.robeColor || same.robeColor === it.robeColor) && JSON.stringify(same.acc) === JSON.stringify(it.acc)) return false;
            write(LOOK, { ...look, robe: it.robe, ...(it.robeColor ? { robeColor: it.robeColor } : {}), acc: it.acc });
            return true;
        };
        // Podoba z účtu se oblékne: ostatní volby vzhledu (motiv, rámeček, titul) zůstanou, jak na zařízení jsou
        const wear = (next) => {
            const it = clean(next);
            if (!it) return false;
            const before = state();
            write(KEY, it);
            if (before && JSON.stringify(before) === JSON.stringify(it)) return false;
            return dress(it);
        };
        // Po startu: po sloučení s hrou bez účtu může být poslední volba jiná, než co je oblečené
        const settle = () => { const it = clean(read(KEY)); return it ? dress(it) : false; };
        // Zvolil už na tomhle zařízení (nebo z účtu přišlo) něco hráč, třeba i nic na sobě?
        const chosen = () => Boolean(clean(read(KEY)));
        return { state, noted, wear, settle, chosen };
    };
    return { KEY, clean, merge, old, create };
});
