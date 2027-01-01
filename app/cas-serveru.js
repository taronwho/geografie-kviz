// Čas serveru: pozná, že má zařízení špatné datum (docs/sovicka/107-hlidani-sklad-datum.md). Nic se kvůli tomu nestahuje: čas serveru přijde
// s odpověďmi, které aplikace stejně dostává (hlavička Date v social.js, čas vydání tokenu v auth.js). Rozdíl do dne je v pořádku (časové
// pásmo na cestách, ručně posunuté hodiny). Větší rozdíl = špatné datum a Hnízdo přihlášeného hráče jede podle serveru (app.js nestDay).
// Bez měření platí čas zařízení. Naměřený rozdíl se pamatuje i po zavření aplikace, dokud se hodiny neposunou:
//   hodiny napřed: posun zpátky je vidět (teď je dřív než při měření) a měření se zahodí,
//   hodiny pozadu: oprava je skok o víc než den dopředu, proto měření platí jen den.
// Načítá se v index.html před app.js; v prohlížeči window.MudrlantCas, v testech create(). app.js z něj bere čas Hnízda (hnizdo) a hlášku
// pro hráče (createNotice).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else {
        const read = () => { try { return JSON.parse(root.localStorage.getItem(api.KEY)); } catch (error) { return null; } };
        const write = (value) => { try { if (value) root.localStorage.setItem(api.KEY, JSON.stringify(value)); else root.localStorage.removeItem(api.KEY); } catch (error) { /* bez úložiště jen do zavření */ } };
        root.MudrlantCas = { ...api, ...api.create({ read, write }) };
    }
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.cas';
    const TOLD_KEY = 'mudrlant.casRekl';
    const DAY = 86400000;
    // Dřív než tahle verze aplikace server být nemůže (nesmyslný čas z cizí odpovědi)
    const FROM = Date.parse('2026-12-24T00:00:00Z');
    const create = ({ now = () => Date.now(), read = () => null, write = () => {} } = {}) => {
        const clean = (raw) => (raw && Number.isFinite(raw.off) && Number.isFinite(raw.at) && Math.abs(raw.off) > DAY ? { off: raw.off, at: raw.at } : null);
        let ref = clean(read()); // { off: o kolik je server napřed proti zařízení (ms), at: čas zařízení při měření }
        let kept = Boolean(ref); // v zařízení je uložené měření
        let changed = () => {};
        // Měření ještě platí? sure = z posledního dne a hodiny se od něj nevrátily
        const passed = () => (ref ? now() - ref.at : -1);
        const sure = () => passed() >= 0 && passed() < DAY;
        // O kolik posunout čas zařízení (0 = datum je v pořádku, nebo ho není podle čeho poznat)
        const skew = () => (ref && Math.abs(ref.off) > DAY && passed() >= 0 && (ref.off < 0 || passed() < DAY) ? ref.off : 0);
        // Čas serveru v ms (z hlavičky Date nebo z tokenu); neznámý se přeskočí
        const note = (ms) => {
            if (!Number.isFinite(ms) || ms < FROM) return;
            const before = skew();
            const at = now();
            ref = { off: ms - at, at };
            const wrong = clean(ref);
            if (wrong || kept) write(wrong);
            kept = Boolean(wrong);
            changed(Math.abs(before - skew()) > 60000);
        };
        return {
            note, skew, sure,
            // Odpověď serveru (fetch Response) a přístupový token (JWT, iat = čas vydání v sekundách)
            fromResponse: (response) => { try { note(Date.parse(response.headers.get('date'))); } catch (error) { /* bez hlavičky platí čas zařízení */ } },
            fromToken: (token) => { try { note(JSON.parse(atob(String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).iat * 1000); } catch (error) { /* není JWT */ } },
            // Po každém měření: fn(moved), moved = posun se změnil (překreslit Hnízdo)
            onChange: (fn) => { changed = fn; }
        };
    };
    // Čas a den Hnízda (app.js): s účtem a špatným datem v zařízení podle serveru, jinak podle zařízení. account() = id přihlášeného účtu,
    // getDayKey() = dnešek podle zařízení, pragueDay(date) = pražský den daného času. sure() = skutečný den je jistý
    const hnizdo = ({ cas, account, getDayKey, pragueDay, now = () => Date.now() }) => {
        const skew = () => (cas && cas.skew() && account() ? cas.skew() : 0);
        return { skew, now: () => now() + skew(), day: () => (skew() ? pragueDay(new Date(now() + skew())) : getDayKey()), sure: () => Boolean(cas && cas.sure() && account()) };
    };
    // Hláška hráči: jednou, dokud se datum nespraví. clock = hnizdo(), calm() = nic jiného na obrazovce neběží, show(text), told a tell =
    // jestli už to hráč ví (přežije zavření aplikace)
    const createNotice = ({ clock, getDayKey, calm, show, told, tell, later = (fn, ms) => setTimeout(fn, ms) }) => {
        let waiting = false;
        const check = () => {
            if (!clock.skew()) { if (clock.sure() && told()) tell(false); return; }
            if (told() || waiting) return;
            if (!calm()) { waiting = true; later(() => { waiting = false; check(); }, 1000); return; }
            tell(true);
            show(noticeText(getDayKey(), clock.day()));
        };
        return check;
    };
    // Den slovy pro hlášku: 5. 1. 2027
    const longDay = (day) => { const [y, m, d] = String(day).split('-').map(Number); return `${d}. ${m}. ${y}`; };
    const NOTICE_TITLE = 'Telefon má špatné datum';
    const noticeText = (phone, real) => `V telefonu je ${longDay(phone)}, ve skutečnosti je ${longDay(real)}. Hnízdo se řídí skutečným datem, takže se v něm kvůli tomu nic nezhorší.`;
    const NOTICE_HOW = 'Datum opravíš v nastavení telefonu, nejlépe zapnutím automatického data a času.';
    return { KEY, DAY, NOTICE_HOW, NOTICE_TITLE, TOLD_KEY, create, createNotice, hnizdo, noticeText };
});
