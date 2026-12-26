// Napojení postupu podle účtu (postup-ucty.js, docs/sovicka/113-postup-podle-uctu.md) na aplikaci, část app.js: srovnání částí s vlastním
// oddělením (Hnízdo, ochrany série, počítadla), spojení hosta s účtem přes moduly aplikace a hlídání změny účtu za běhu.
// Načítá se v index.html před app.js.
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(node ? require('./postup-ucty.js') : root.MudrlantPostupUcty, node ? require('./postup-klice.js') : root.MudrlantPostupKlice);
    if (node) module.exports = api;
    else root.MudrlantPostupZapojeni = api;
})(typeof self !== 'undefined' ? self : this, (Ucty, Klice) => {
    'use strict';
    const { GUEST } = Klice;
    const parse = (raw) => { try { return raw === null ? null : JSON.parse(raw); } catch (error) { return null; } };
    const FULL = {
        title: 'Málo místa v zařízení',
        text: 'Postup přihlášeného účtu se sem už nevejde, proto se teď nic neposílá. Co se tu nahrálo, zůstalo. Hraj na jiném zařízení. Jestli tu předtím hrál jiný účet, stačí se přihlásit jím.'
    };
    // Příprava postupu skončila chybou (postup-ucty.js halt)
    const HALTED = { title: 'Postup se nenačetl', text: 'Nic se nesmazalo. Zatím se hraje za účet, který tu hrál naposledy, a\u00a0nic se neposílá. Zavři aplikaci a\u00a0otevři ji znovu.' };
    // Hraje tu někdo jiný (postup-ucty.js offer): na hru bez účtu nezbylo místo
    const DENIED = { title: 'Málo místa v zařízení', text: 'Další hráč se sem už nevejde. Nic se nesmazalo a\u00a0dál se hraje za účet, který tu hrál naposledy.' };
    // storage() = localStorage, uid() = účet z uloženého přihlášení ('' = nikdo), frozen() = běží zkouška vývojáře, reload() = načíst znovu, today() = dnešní den,
    // nest = Hnízdo podle účtu (nest-ucty.js), duel = uložení duelu podle účtu (duel-nacteni.js createSaves), counters(účet) = počítadla účtu na řadu (bonus-sync.js swap),
    // parts() = části postupu v účtu { id: { key, parse } } (jako v bonus-sync.js), Sync = bonus-sync.js, Rewards = rewards.js,
    // Season = season.js, Ochrana = ochrana-serie.js (moduly můžou chybět)
    const create = ({ storage, uid, frozen, reload, today, nest = null, duel = null, counters = () => {}, parts = () => ({}), Sync = null, Rewards = null, Season = null, Ochrana = null }) => {
        let ucty = null;
        const read = (key) => parse(ucty.read(key));
        const write = (key, value) => ucty.write(key, value === null ? null : JSON.stringify(value));
        const synced = () => (Sync ? (read(Sync.META_KEY) || {}).user || '' : '');
        // Části s vlastním oddělením, ať v telefonu patří účtu id. Pořadí jako po přihlášení (app.js): čí bylo Hnízdo a ochrany ve starší verzi,
        // se pozná podle posledního sloučeného účtu, a toho počítadla přepíšou
        const settle = (id) => {
            // Hra bez účtu počítadla ani ochrany s vlastním oddělením nemá, všechny leží mezi klíči postupu
            if (id === GUEST) { if (nest) nest.use(GUEST); return !nest || nest.owner() === GUEST; }
            // Hnízdo hry bez účtu na řadě účtu: střídání se přerušilo, nebo se nevešlo
            if (nest) nest.use(nest.owner() === GUEST ? id : undefined);
            let ok = true;
            if (Rewards && Ochrana) ok = Ochrana.create({ rewards: Rewards, load: () => Rewards.parse(read(Rewards.KEY)), save: (state) => write(Rewards.KEY, state), read, write, account: () => id, known: synced, off: frozen }).use() !== false;
            counters(id);
            return ok && (!synced() || synced() === id);
        };
        // Kdo jde z řady, odnese si i Hnízdo a duel, které se na telefonu založily po jeho odhlášení
        const depart = (id) => { if (nest && !nest.owner()) nest.use(id); return !duel || duel.leave(id); };
        const guest = {
            out: () => { if (nest) nest.use(GUEST); return !nest || nest.owner() === GUEST; },
            clean: () => { if (nest) nest.forget(); if (duel) duel.forget(); },
            take: () => { if (nest) nest.release(); if (duel) duel.release(); },
            kept: () => Boolean((nest && nest.kept()) || (duel && duel.kept()))
        };
        // Sbírky a počítadla hosta k účtu: přes parse modulů, výsledek zpátky pod klíče
        const bonus = (mine, guest) => {
            if (!Sync) return {};
            const list = Object.entries(parts());
            const states = (values) => Object.fromEntries(list.map(([id, part]) => [id, part.parse(values[part.key] === undefined ? null : values[part.key])]));
            const [local, other] = [states(mine), states(guest)];
            const joined = Sync.join(local, other);
            const paid = (state) => (state.duel ? state.duel.paid : []);
            if (joined.duel) joined.duel = { ...joined.duel, paid: [...new Set([...paid(other), ...paid(local)])] };
            return Object.fromEntries(list.filter(([id]) => joined[id]).map(([id, part]) => [part.key, joined[id]]));
        };
        const moved = (rewards, xp) => (Season && xp > 0 ? Season.shift(Rewards.parse(rewards), xp) : Rewards.parse(rewards));
        ucty = Ucty.create({ storage, uid, frozen, settle, depart, guest, bonus, rewards: Rewards ? (mine, guest, xp) => Rewards.merge(moved(mine, xp.mine), moved(guest, xp.other)) : null, today, reload });
        return {
            ...ucty,
            // Změna účtu mimo přihlášení v téhle kartě: jiná karta postup vystřídala, nebo se stránka vrátila z mezipaměti prohlížeče
            watch: (win) => {
                win.addEventListener('storage', event => { if (event.key === Klice.OWNER || event.key === null) ucty.check(); });
                win.addEventListener('pageshow', event => { if (event.persisted) ucty.check(); });
                win.document.addEventListener('visibilitychange', () => { if (win.document.visibilityState === 'visible') ucty.check(); });
            }
        };
    };
    return { FULL, HALTED, DENIED, create };
});
