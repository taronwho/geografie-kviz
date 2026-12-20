// Dárek pro tebe, část app.js (docs/sovicka/34b-mudrlant.md): nevyzvednuté dárky v Hnízdě (od Mudrlanta i od kamaráda) jako řádek
// na záložce Dnes (zlatý, s tlačítkem Ukázat) a čip, když se řádky nevejdou. Stav drží server (nest_gift_inbox); poslední známý
// počet se pamatuje v zařízení pro přihlášený účet (mudrlant.giftNotice), ať řádek nečeká na síť. Ověřuje se po přihlášení
// a při návratu do aplikace nejvýš jednou za 3 minuty a po každém načtení dárků v Burze. Upozornění na telefon posílá server
// (blok 63, nest_gift_push_items, odkaz ./?hnizdo=dary). app.js volá create(ctx); načítá se v index.html před app.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantGiftNotice = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.giftNotice';
    const CHECK_MS = 3 * 60 * 1000;
    const ART = 'icons/hnizdo/darek-od-sovy.webp';
    const plural = (n) => (n === 1 ? 'dárek' : n >= 2 && n <= 4 ? 'dárky' : 'dárků');
    const time = (row) => { const at = Date.parse(row && row.created_at); return Number.isFinite(at) ? at : 0; };
    // Čekající dárky z odpovědi nest_gift_inbox (in = došlé, status sent = zatím nepřijaté ani neodmítnuté), nejnovější první
    const waiting = (data) => (data && Array.isArray(data.in) ? data.in.filter(row => row && row.status === 'sent') : []).sort((a, b) => time(b) - time(a));
    const summary = (data) => {
        const list = waiting(data);
        if (!list.length) return { n: 0, from: '', system: false, ids: [] };
        const top = list[0];
        return { n: list.length, from: top.system === true ? 'Mudrlant' : String(top.from || '').slice(0, 40) || 'kamarád', system: top.system === true, ids: list.slice(0, 20).map(row => String(row.id)) };
    };
    // Texty řádku a čipu (bez HTML); null = nic nečeká
    const view = (s) => {
        if (!s || !(s.n > 0)) return null;
        const one = s.n === 1;
        return {
            title: one ? 'Dárek pro tebe' : `${s.n} ${plural(s.n)} pro tebe`,
            text: one ? `Od: ${s.from} · čeká v Burze` : `Nejnovější od: ${s.from} · čekají v Burze`,
            chip: one ? (s.system ? 'Dárek od Mudrlanta' : 'Dárek pro tebe') : `${s.n} ${plural(s.n)}`
        };
    };
    // ctx: inbox() (Social.nestGiftInbox), userId(), live() (výměny běží a hráč je přihlášený), changed() (překreslit Dnes),
    // readJson, writeJson, escapeHtml, actionRow, ROW_ART, CHIP_ART, HOME_CHIP, now()
    const create = (ctx) => {
        const now = () => (ctx.now ? ctx.now() : Date.now());
        let busy = null;
        let last = 0;
        const load = () => {
            const uid = ctx.userId();
            const saved = uid ? ctx.readJson(KEY) : null;
            return saved && typeof saved === 'object' && saved.u === uid && Number.isInteger(saved.n) ? saved : null;
        };
        const feed = (data) => {
            const uid = ctx.userId();
            if (!uid || !data || typeof data !== 'object') return;
            const before = load();
            const next = { u: uid, ...summary(data) };
            ctx.writeJson(KEY, next);
            last = now();
            if (!before || before.n !== next.n || before.from !== next.from || before.system !== next.system) ctx.changed();
        };
        const check = (force = false) => {
            if (!ctx.live() || !ctx.userId()) return Promise.resolve();
            if (busy) return busy;
            if (!force && now() - last < CHECK_MS) return Promise.resolve();
            last = now();
            busy = Promise.resolve().then(() => ctx.inbox()).then(feed).catch(() => { /* bez spojení zůstane poslední známý stav */ }).then(() => { busy = null; });
            return busy;
        };
        // Přijatý nebo odmítnutý dárek: hned pryč z řádku (server se ověří při dalším načtení)
        const done = (id) => {
            const s = load();
            if (!s || !s.ids.includes(String(id))) return;
            const ids = s.ids.filter(item => item !== String(id));
            const n = Math.max(0, s.n - 1);
            ctx.writeJson(KEY, { ...s, n, ids, ...(n ? {} : { from: '', system: false }) });
            ctx.changed();
        };
        const count = () => { const s = ctx.live() ? load() : null; return s ? s.n : 0; };
        // Položka na Dnes: celý řádek (okno Co dnes čeká), čip a popis pro čip na banneru Hnízda (reward, dnes-ui.js)
        const item = () => {
            const s = ctx.live() ? load() : null;
            const v = view(s);
            if (!v) return null;
            const esc = ctx.escapeHtml;
            const art = (cls) => `<img src="${ART}" alt="" class="${cls} shrink-0 object-contain drop-shadow-sm">`;
            return {
                strip: ctx.actionRow({ id: 'gift-row', attrs: `data-action="nest-gifts" data-gift-count="${s.n}"`, art: art(ctx.ROW_ART), title: esc(v.title), text: esc(v.text), cta: 'Ukázat', icon: 'chevron-right', gold: true }),
                chip: `<button type="button" data-action="nest-gifts" data-gift-chip class="${ctx.HOME_CHIP}">${art(ctx.CHIP_ART)}<span class="wrap-anywhere">${esc(v.chip)}</span><span aria-hidden="true" class="h-2 w-2 shrink-0 rounded-full bg-gold-500"></span></button>`,
                reward: { id: 'gift-row', attrs: `data-action="nest-gifts" data-gift-chip data-gift-count="${s.n}"`, art, chip: s.n === 1 ? 'Dárek' : `${s.n} ${plural(s.n)}`, title: v.title, text: v.text, cta: 'Ukázat', gold: true }
            };
        };
        return { feed, check, done, count, item };
    };
    return { KEY, CHECK_MS, ART, plural, waiting, summary, view, create };
});
