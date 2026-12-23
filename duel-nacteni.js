// Karetní duel: dlaždice v záložce Soupeři a načtení hry až při otevření (docs/sovicka/85-karetni-duel.md, oddíl 85.28).
// Hra je zatím jen pro vývojářský účet, proto v aplikaci pro všechny je jen tenhle malý soubor. Ostatní skripty duelu (SCRIPTS) se
// vloží do stránky na pozadí, jakmile je dlaždice vidět (nejpozději po klepnutí), a obrázky (icons/duel) se stahují, až jsou potřeba.
// Service worker je pak uloží (skripty networkFirst, obrázky imageFirst), takže po prvním otevření jde duel i bez internetu, ale
// v precache (APP_SHELL) nejsou. S otevřeným duelem tam patří: DUEL_OPEN v sw.js se zapíná spolu s OPEN (oddíl 85.39, hlídá test).
// Hnízdo (záložka Duel v profilu, Do duelu v albu, nest-duel-ui.js) potřebuje jen karty: loadCards načte začátek SCRIPTS (CARDS).
// OPEN je jediný vypínač duelu pro všechny (oddíl 85.35): kdo hru vidí i odměny za ni (XP, Odvaha, odpovědi do zbytku hry). Dokud je
// false, nic se nezapisuje a vývojářský účet vidí odměny jen jako náhled.
// Nový skript duelu: přidat do SCRIPTS (závislosti dřív), do .github/workflows/pages.yml a obrazovky do tailwind.config.js
// (hlídá tests/duel-nacteni.test.js).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelNacteni = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const OPEN = false;
    const KEY = 'mudrlant.duel';
    const XP_KEY = 'mudrlant.duelXp'; // dnešní XP z duelů a vyplacené hry (duel-odmeny.js)
    const PARKED = 'mudrlant.duelUcty'; // odložená uložení duelu ostatních účtů v zařízení { účet: uložení }
    const KNOWN = 'mudrlant.duelUcet'; // účet, o kterém server v tomhle zařízení řekl, že je vývojářský
    const SCRIPTS = ['duel-katalog.js', 'duel-okruhy.js', 'duel.js', 'duel-balicek.js', 'duel-hnizdo.js',
        'duel-karta-alba-ui.js', 'duel-texty.js', 'duel-skorapky-ui.js', 'duel-symboly.js', 'duel-karta-ui.js', 'duel-profil-ui.js', 'duel-boti.js', 'duel-odmeny.js', 'duel-portrety.js', 'duel-portret-ui.js', 'duel-mrizka-ui.js', 'duel-hrdina-ui.js', 'duel-odmeny-ui.js', 'duel-deska-ui.js', 'duel-kroky.js', 'duel-zaznam-ui.js', 'duel-efekty-ui.js', 'duel-pohyb-ui.js', 'duel-tahani-ui.js', 'duel-nahled-ui.js', 'duel-otazka-ui.js', 'duel-navod-ui.js', 'duel-lekce.js', 'duel-lekce-ui.js', 'duel-sestava-ui.js', 'duel-vejce-ui.js', 'duel-vyber-ui.js', 'duel-ui.js'];

    const CARDS = SCRIPTS.slice(0, SCRIPTS.indexOf('duel-profil-ui.js') + 1);

    // Skripty se stahují souběžně a spouštějí v pořadí SCRIPTS (async = false), protože si každý při načtení bere předchozí z window.
    // Když se některý nestáhne, příště se načte znovu on i všechny za ním (ty už mohly běžet bez něj)
    const loaded = new Set();
    const loadScript = (src, doc) => new Promise((resolve, reject) => {
        const el = doc.createElement('script');
        el.async = false;
        el.src = src;
        el.onload = () => { loaded.add(src); resolve(); };
        el.onerror = () => { el.remove(); reject(new Error(`Skript ${src} se nenačetl`)); };
        doc.head.appendChild(el);
    });
    let line = Promise.resolve(); // načítání jdou po sobě, takže nic se nevloží dvakrát ani v jiném pořadí
    const loadList = (files, doc) => {
        const job = line.then(async () => {
            const wanted = files.filter(src => !loaded.has(src));
            const results = await Promise.allSettled(wanted.map(src => loadScript(src, doc)));
            const bad = results.findIndex(r => r.status === 'rejected');
            if (bad < 0) return;
            wanted.slice(bad).forEach(src => loaded.delete(src));
            throw results[bad].reason;
        });
        line = job.catch(() => {});
        return job;
    };
    const load = (doc = root.document) => loadList(SCRIPTS, doc).then(() => root.MudrlantDuelUI);
    const loadCards = (doc = root.document) => loadList(CARDS, doc).then(() => root.MudrlantDuelProfil);
    // Předem na pozadí, jakmile je dlaždice vidět, ať se hra po klepnutí otevře hned. Bez sítě se nic nestane, načte se po klepnutí
    let warmed = false;
    const warm = () => {
        if (warmed || !root.document) return;
        warmed = true;
        const run = () => { load().catch(() => { warmed = false; }); };
        if (root.requestIdleCallback) root.requestIdleCallback(run, { timeout: 1500 }); else setTimeout(run, 300);
    };

    // Text na dlaždici podle uložené hry (duel-ui.js parseSave ji pak ověří celou)
    // Hrdina zvolený jen pro duel (85.38) v uložení duelu: stejné pole hero čte a píše ovladač (duel-ui.js parseSave, SAVE_V hlídá test)
    const SAVE_V = 1;
    const isMine = (raw, uid) => Boolean(raw) && raw.v === SAVE_V && raw.uid === uid;
    const heroOf = (raw, uid) => (isMine(raw, uid) && typeof raw.hero === 'string' ? raw.hero : '');
    const withHero = (raw, uid, hero) => ({ ...(isMine(raw, uid) ? raw : { v: SAVE_V, uid }), hero });
    const tileText = (raw, uid) => (raw && raw.uid === uid && raw.game ? 'Máš rozehranou hru' : 'Karetní hra s tvými tvory');

    // --- Uložení duelu podle účtu (85.39) ---
    // Pod KEY leží uložení toho, kdo hrál naposledy. Než ho jiný účet na stejném zařízení přepíše, odloží se pod PARKED a po návratu
    // se zase vezme: rozehraná hra, hrdina ani nevyplacená odměna tak nezmizí a nikomu jinému nepřijdou. Duel nepřihlášeného hráče
    // (uid '') přejde tomu, kdo se přihlásí, stejně jako XP a Kvíz dne. Má-li ten vlastní rozehranou hru, počká duel nepřihlášeného,
    // až ji dohraje. store: { read(klíč), write(klíč, hodnota), uid() }
    const PARKED_MAX = 4;
    const live = (save) => Boolean(save && (save.game || save.due));
    const adopt = (mine, guest, uid) => (!mine ? { ...guest, uid } : {
        ...mine, ...(live(guest) ? { game: guest.game || null, prep: guest.prep || null, ...(guest.due ? { due: guest.due } : {}) } : {}),
        last: mine.last || guest.last, tips: { ...guest.tips, ...mine.tips }, hero: mine.hero || guest.hero
    });
    const createSaves = ({ read, write, uid }) => {
        const ok = (save) => Boolean(save) && typeof save === 'object' && save.v === SAVE_V && typeof save.uid === 'string';
        const parked = () => { const all = read(PARKED); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; };
        const park = (all) => write(PARKED, Object.fromEntries(Object.entries(all).slice(-PARKED_MAX)));
        const put = (value) => {
            const raw = read(KEY);
            const { [value.uid]: old, ...rest } = parked();
            const other = ok(raw) && raw.uid !== value.uid ? raw : null;
            if (other) delete rest[other.uid];
            // Nejdřív odložit, pak přepsat: kdyby se aplikace zavřela uprostřed, nic se neztratí
            if (other || old) park(other ? { ...rest, [other.uid]: other } : rest);
            write(KEY, value);
        };
        const look = () => {
            const me = uid();
            const raw = read(KEY);
            const all = parked();
            const own = (id) => (ok(raw) && raw.uid === id ? raw : ok(all[id]) ? all[id] : null);
            const mine = own(me);
            const guest = me ? own('') : null;
            return !guest || (live(guest) && live(mine)) ? { save: mine } : { save: adopt(mine, guest, me), joined: true };
        };
        const get = () => {
            const { save, joined } = look();
            if (!joined) return save;
            put(save);
            const { '': gone, ...rest } = parked();
            if (gone) park(rest);
            return save;
        };
        // peek = totéž bez zápisu (export dat, který jde otevřít i nad duelem)
        return { read: get, peek: () => look().save, write: put };
    };

    // deps: { uid() ('' = nepřihlášený), isAdmin() → Promise<boolean>, repaint(), read(), write(uložení), toast(text), busy(on), controller() → deps pro
    //   duel-ui.js, here() = hráč je pořád na záložce, kde klepnul, known() a know(uid) = přečíst a uložit KNOWN, opened = OPEN (jen testy),
    //   stale() = stránku už převzala nová verze a čeká se na obnovení: nic dalšího se nenačítá, ať se nepotkají staré a nové skripty }
    const create = (deps) => {
        const opened = deps.opened === undefined ? OPEN : deps.opened;
        let who = { uid: '', yes: false, asked: false };
        let ctl = null;
        let opening = false;
        const fresh = (files) => !(deps.stale && deps.stale()) || files.every(src => loaded.has(src));
        // Server řekne, jestli je účet vývojářský (dev_admins). Dokud neodpoví nebo když řekne ne, dlaždice není a otevřít nejde
        let answer = Promise.resolve();
        const check = () => {
            const uid = deps.uid();
            if (!uid || (who.uid === uid && who.asked)) return;
            who = { uid, yes: false, asked: true };
            answer = Promise.resolve().then(() => deps.isAdmin()).then(yes => {
                if (who.uid !== uid) return;
                who.yes = yes === true;
                if (deps.know && (who.yes || deps.known() === uid)) deps.know(who.yes ? uid : '');
                if (who.yes) deps.repaint();
            }).catch(() => { if (who.uid === uid) who.asked = false; });
        };
        const allowed = () => { const uid = deps.uid(); return opened || (Boolean(uid) && who.uid === uid && who.yes); };
        // Hnízdo (nest-duel-ui.js): stejná podmínka, ale serveru se ptá, jen když pro tenhle účet už někdy řekl ano (dlaždice v Soupeřích),
        // nebo když má účet v zařízení uložený duel (hrál ho dřív, než si zařízení začalo účet pamatovat).
        // Ostatním hráčům tak Hnízdo kvůli duelu nic neposílá ani nestahuje. start = načíst karty na pozadí, lib = duel-profil-ui.js,
        // nebo null, dokud duel hráč nemá nebo karty nejsou načtené. start vrátí true, když se karty právě načetly
        let cards = null;
        const start = async () => {
            const uid = deps.uid();
            if (!opened) {
                if (!uid || !deps.known) return false;
                const played = deps.read();
                if (deps.known() !== uid && !(played && played.uid === uid)) return false;
                check();
                await answer;
            }
            if (!allowed() || cards || !fresh(CARDS)) return false;
            cards = await loadCards().catch(() => null); // bez sítě znovu při příštím příchodu
            return Boolean(cards);
        };
        const lib = () => (allowed() ? cards : null);
        const tile = () => { if (!opened) check(); if (!allowed()) return null; if (fresh(SCRIPTS)) warm(); return { text: tileText(deps.read(), deps.uid()) }; };
        const open = async () => {
            if (opening || !allowed() || !fresh(SCRIPTS)) return false;
            opening = true;
            deps.busy(true);
            try {
                const Ui = await load();
                if (!allowed() || !deps.here()) return false;
                if (!ctl) ctl = Ui.createController(deps.controller());
                ctl.open();
                return true;
            } catch (error) {
                deps.toast('Karetní duel se nenačetl. Zkontroluj připojení k\u00a0internetu a\u00a0zkus to znovu.');
                return false;
            } finally {
                opening = false;
                deps.busy(false);
            }
        };
        return { tile, open, allowed, nest: { start, lib, rewards: () => opened, hero: () => heroOf(deps.read(), deps.uid()), setHero: (id) => deps.write(withHero(deps.read(), deps.uid(), id)) }, ctl: () => ctl };
    };

    return { OPEN, KEY, XP_KEY, PARKED, KNOWN, SCRIPTS, CARDS, load, loadCards, tileText, heroOf, withHero, createSaves, create };
});
