// Dárek pro tebe, část app.js (docs/sovicka/34b-mudrlant.md, Upozornění na dárek): nevyzvednuté dárky v Hnízdě (od Mudrlanta i od kamaráda)
// jako čip na banneru Hnízda na záložce Dnes (vždy první a celý, nikdy se nesloží do +N) a řádek v okně Co dnes čeká. Nový dárek od Mudrlanta,
// který hráč ještě neviděl, navíc jednou sám ukáže na Dnes okno „Mudrlant ti poslal dárek“ (u balíčku „balíček“) s pohoupnutým obalem
// dárku, Ukázat a Později. Stav drží server (nest_gift_inbox), poslední známý stav se pamatuje v zařízení pro přihlášený účet
// (mudrlant.giftNotice), ať čip nečeká na síť. Viděné dárky od Mudrlanta (okno, seznam dárků v Burze) se pamatují zvlášť pro každý účet
// (mudrlant.giftSeen). Ověřuje se po zjištění verze schématu, při přepnutí na Dnes, při návratu do aplikace a během pobytu na Dnes
// nejvýš jednou za minutu, hned po odeslání dárku správcem a po každém načtení dárků v Burze. Upozornění na telefon posílá server (blok 63, nest_gift_push_items, odkaz ./?hnizdo=dary).
// app.js volá create(ctx), načítá se v index.html před app.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantGiftNotice = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.giftNotice';
    const SEEN_KEY = 'mudrlant.giftSeen';
    // Automatické testy (navigator.webdriver) vidí okno s dárkem jen s tímto klíčem, ať nepřekáží v ostatních scénářích (jako Novinka)
    const TEST_KEY = 'mudrlant.giftPopupTest';
    const CHECK_MS = 60 * 1000;
    const ART = 'icons/hnizdo/darek-od-sovy.webp';
    // Kolik dárků od Mudrlanta si stav pamatuje, kolik viděných id na účet a pro kolik účtů v zařízení
    const SYS_MAX = 20;
    const SEEN_MAX = 60;
    const SEEN_USERS = 4;
    // Okno s dárkem: chvíli po vykreslení Dnes, a když něco jiného běží (okno, oslava, tutoriál), zkouší znovu nejvýš 3 minuty
    const OFFER_DELAY = 1200;
    const OFFER_RETRY = 1500;
    const OFFER_TRIES = 120;
    const plural = (n) => (n === 1 ? 'dárek' : n >= 2 && n <= 4 ? 'dárky' : 'dárků');
    const pluralBox = (n) => (n === 1 ? 'balíček' : n >= 2 && n <= 4 ? 'balíčky' : 'balíčků');
    const time = (row) => { const at = Date.parse(row && row.created_at); return Number.isFinite(at) ? at : 0; };
    const clip = (text, max) => String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, max);
    // Dárek s ochranou série či pomůckou, na kterou teď není místo (stuck, schéma 105): čip o něm neříká, jakmile ho hráč viděl (seen =
    // viděná id), nebo když je to zbytek dřívějšího dárku (rest). Až se místo uvolní, čip se ukáže znovu
    const quiet = (row, seen) => row.stuck === true && (row.rest === true || seen.includes(String(row.id)));
    // Čekající dárky z odpovědi nest_gift_inbox (in = došlé, status sent = zatím nepřijaté ani neodmítnuté), nejnovější první
    const waiting = (data, seen = []) => (data && Array.isArray(data.in) ? data.in.filter(row => row && row.status === 'sent' && !quiet(row, seen)) : []).sort((a, b) => time(b) - time(a));
    // Dárky od Mudrlanta pro okno na Dnes: id, druh (k), obal (w) a poznámka. Obsah se nepamatuje, dárek od Mudrlanta je překvapení (oddíl 34c)
    // Zbytek dárku (rest) okno neohlašuje, hráč o něm ví z rozbalení
    const systemOf = (list) => list.filter(row => row.system === true && row.rest !== true).slice(0, SYS_MAX).map(row => ({ id: String(row.id), k: clip(row.kind, 12), w: clip(row.wrap, 24), note: clip(row.note, 200) }));
    const summary = (data, seen = []) => {
        const list = waiting(data, seen);
        if (!list.length) return { n: 0, from: '', system: false, ids: [], sys: [] };
        const top = list[0];
        return { n: list.length, from: top.system === true ? 'Mudrlant' : String(top.from || '').slice(0, 40) || 'kamarád', system: top.system === true, ids: list.slice(0, 20).map(row => String(row.id)), sys: systemOf(list) };
    };
    // Texty řádku a čipu (bez HTML), null = nic nečeká
    const view = (s) => {
        if (!s || !(s.n > 0)) return null;
        const one = s.n === 1;
        return {
            title: one ? 'Dárek pro tebe' : `${s.n} ${plural(s.n)} pro tebe`,
            text: one ? `Od: ${s.from} · čeká na Burze` : `Nejnovější od: ${s.from} · čekají na Burze`,
            chip: one ? (s.system ? 'Dárek od Mudrlanta' : 'Dárek pro tebe') : `${s.n} ${plural(s.n)}`
        };
    };
    // Texty okna s novými dárky od Mudrlanta (list = nejnovější první). Obsah dárku neprozradí, u balíčku řekne jen, že je to balíček.
    // Poznámku od Mudrlanta ukáže u jednoho dárku. null = nic nového
    const popupView = (list) => {
        if (!Array.isArray(list) || !list.length) return null;
        const n = list.length;
        const boxes = list.every(gift => gift.k === 'balicek');
        const title = n === 1 ? `Mudrlant ti poslal ${boxes ? 'balíček' : 'dárek'}` : `Mudrlant ti poslal ${n} ${boxes ? pluralBox(n) : plural(n)}`;
        const text = `${n === 1 ? 'Čeká' : 'Čekají'} na Burze mezi dárky. Co je uvnitř, uvidíš po rozbalení.`;
        return { n, ids: list.map(gift => gift.id), title, text, note: n === 1 ? list[0].note || '' : '', wrap: list[0].w || '', kind: boxes ? 'balicek' : n === 1 ? list[0].k || 'darek' : 'darky' };
    };
    // ctx: inbox() (Social.nestGiftInbox), userId(), live() (čip a okno: výměny běží, hráč je přihlášený a není ve zkoušce vývojáře),
    // ready() (smí se ověřovat na serveru, bez něj live()), changed() (překreslit Dnes), readJson, writeJson, escapeHtml, actionRow,
    // ROW_ART, CHIP_ART, HOME_CHIP, now(). Okno s dárkem: here() (hráč je na Dnes), calm() (nic jiného neběží), allowed() (testy),
    // showDialog, closeDialog, renderIcons, open() (seznam dárků v Burze), wrapArt(obal) → obrázek obalu, PRIMARY_BUTTON,
    // SECONDARY_BUTTON, timer(fn, ms) (místo setTimeout v testech). Bez here a calm se okno neukazuje.
    const create = (ctx) => {
        const now = () => (ctx.now ? ctx.now() : Date.now());
        const later = (fn, ms) => (ctx.timer ? ctx.timer(fn, ms) : setTimeout(fn, ms));
        const ready = () => (ctx.ready ? ctx.ready() : ctx.live());
        let busy = null;
        let last = 0;
        // Účet, pro který server v této relaci stav potvrdil (okno se ukáže až podle serveru, ne podle starého stavu v zařízení)
        let confirmed = '';
        // Co naposledy ukázal čip na Dnes (podpis stavu): odpověď serveru se stejným stavem, jaký už v zařízení byl, Dnes překreslí,
        // když čip zatím chyběl (třeba studený start, kdy se Dnes vykreslila dřív, než byla známá verze schématu)
        let drawn = null;
        let timer = null;
        const sig = (s) => (s && s.n > 0 ? `${s.n}|${s.from}|${s.system}|${(s.ids || []).join(',')}` : '');
        const load = () => {
            const uid = ctx.userId();
            const saved = uid ? ctx.readJson(KEY) : null;
            return saved && typeof saved === 'object' && saved.u === uid && Number.isInteger(saved.n) ? saved : null;
        };
        // Viděné dárky od Mudrlanta: { <účet>: [id, …] }, nejnovější první, nejvýš SEEN_USERS účtů
        const seenStore = () => { const all = ctx.readJson(SEEN_KEY); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; };
        const seenOf = (uid) => { const list = seenStore()[uid]; return Array.isArray(list) ? list.filter(id => typeof id === 'string') : []; };
        const markSeen = (ids) => {
            const uid = ctx.userId();
            const add = (ids || []).map(String).filter(Boolean);
            if (!uid || !add.length) return;
            const had = seenOf(uid);
            if (add.every(id => had.includes(id))) return;
            const all = seenStore();
            delete all[uid];
            ctx.writeJson(SEEN_KEY, Object.fromEntries([...Object.entries(all).slice(-(SEEN_USERS - 1)), [uid, [...new Set([...add, ...had])].slice(0, SEEN_MAX)]]));
        };
        // Čekající dárky od Mudrlanta, které hráč ještě neviděl (jen se stavem potvrzeným serverem v této relaci)
        const fresh = () => {
            const uid = ctx.userId();
            if (!uid || confirmed !== uid || !ctx.live()) return [];
            const s = load();
            if (!s || !Array.isArray(s.sys)) return [];
            const known = new Set(seenOf(uid));
            return s.sys.filter(gift => gift && gift.id && !known.has(gift.id));
        };
        // Hráč dárky viděl (otevřel seznam dárků z čipu, okna či upozornění): okno se pro ně už neukáže
        const seen = () => { const s = load(); if (s && Array.isArray(s.sys)) markSeen(s.sys.map(gift => gift.id)); };
        // Vánoční obal: okno přes celou obrazovku se scénou, ve které Mudrlant s dárkem přiletí (vanocni-darek.js)
        const xmasOf = (v) => (ctx.Vanoce && ctx.Vanoce.is(v.wrap) ? ctx.Vanoce : null);
        const popupHtml = (v, art) => {
            const esc = ctx.escapeHtml;
            const Vanoce = xmasOf(v);
            if (Vanoce) {
                return `
                <div id="gift-popup" data-gift-popup="${v.n}" data-gift-popup-kind="${esc(v.kind)}" class="vd-popup">
                    ${Vanoce.popupHtml(esc, art, v.n > 1 ? `<span aria-hidden="true" class="vd-badge flex h-7 min-w-[1.75rem] items-center justify-center rounded-full bg-gold-400 px-1.5 text-[14px] font-black text-brand-950 shadow ring-2 ring-white">${v.n}</span>` : '')}
                    <div class="vd-foot">
                        ${v.note ? `<p data-gift-popup-note class="wrap-anywhere text-[15px] font-semibold italic leading-snug">„${esc(v.note)}“</p>` : ''}
                        <p data-gift-popup-text class="text-[14px] font-bold leading-snug">${esc(v.text)}</p>
                        <div class="grid grid-cols-[3fr_2fr] gap-2">
                            <button type="button" data-gift-popup-go class="${ctx.PRIMARY_BUTTON}">Ukázat<i data-lucide="chevron-right" class="h-5 w-5"></i></button>
                            <button type="button" data-close data-gift-popup-later class="${ctx.SECONDARY_BUTTON}">Později</button>
                        </div>
                    </div>
                </div>`;
            }
            const badge = v.n > 1 ? `<span aria-hidden="true" class="absolute right-0 top-1 flex h-7 min-w-[1.75rem] items-center justify-center rounded-full bg-gold-400 px-1.5 text-[14px] font-black text-brand-950 shadow ring-2 ring-white dark:ring-slate-900">${v.n}</span>` : '';
            return `
                <div id="gift-popup" data-gift-popup="${v.n}" data-gift-popup-kind="${esc(v.kind)}" class="flex flex-col items-center gap-3 text-center">
                    <div class="relative flex h-32 w-32 items-center justify-center short:h-28 short:w-28">
                        <span aria-hidden="true" class="gift-pop-glow absolute inset-0 rounded-full"></span>
                        <img src="${esc(art)}" alt="" data-gift-popup-art class="gift-pop-art relative h-28 w-28 object-contain drop-shadow-lg short:h-24 short:w-24">
                        ${badge}
                    </div>
                    <p data-gift-popup-text class="text-[15px] font-bold leading-snug text-slate-700 dark:text-slate-200">${esc(v.text)}</p>
                    ${v.note ? `<p data-gift-popup-note class="wrap-anywhere text-sm font-semibold italic leading-snug text-slate-600 dark:text-slate-300">„${esc(v.note)}“</p>` : ''}
                    <button type="button" data-gift-popup-go class="${ctx.PRIMARY_BUTTON}">Ukázat<i data-lucide="chevron-right" class="h-5 w-5"></i></button>
                    <button type="button" data-close data-gift-popup-later class="${ctx.SECONDARY_BUTTON}">Později</button>
                </div>`;
        };
        // Ukáže okno s novými dárky (jedno okno, víc dárků s počtem). Dárky se zapamatují jako viděné hned, okno se pro ně už neukáže.
        const show = (list) => {
            const v = popupView(list);
            if (!v || !ctx.showDialog) return false;
            markSeen(v.ids);
            const art = (v.wrap && ctx.wrapArt ? ctx.wrapArt(v.wrap) : '') || ART;
            ctx.showDialog(v.title, popupHtml(v, art), {
                onClick: (event) => {
                    if (!event.target.closest('[data-gift-popup-go]')) return;
                    if (ctx.closeDialog) ctx.closeDialog();
                    seen();
                    if (ctx.open) ctx.open();
                }
            });
            if (typeof document === 'undefined') return true;
            const popup = document.getElementById('gift-popup');
            const img = popup && popup.querySelector('[data-gift-popup-art]');
            // Obrázek obalu se nenačetl (bez sítě): dárek od sovy
            if (img) img.addEventListener('error', () => { if (!img.src.endsWith(ART)) img.src = ART; }, { once: true });
            if (popup && ctx.renderIcons) ctx.renderIcons(popup);
            if (popup && xmasOf(v)) {
                ctx.Vanoce.playPopup(document.getElementById('dialog-overlay'), { still: Boolean(ctx.still && ctx.still()) });
                // Fokus na Ukázat, ne na křížek přes oblohu
                try { popup.querySelector('[data-gift-popup-go]').focus({ preventScroll: true }); } catch (error) { /* bez fokusu */ }
            }
            return true;
        };
        // Okno s dárkem, až je hráč na Dnes a nic jiného neběží (rozehraná hra, jiné okno, oslava). Odejde-li hráč z Dnes, zkusí se
        // znovu při dalším vykreslení Dnes. true = naplánováno.
        const offer = () => {
            if (timer || !ctx.here || !ctx.calm || !ctx.here()) return false;
            if (ctx.allowed && !ctx.allowed()) return false;
            if (!fresh().length) return false;
            let tries = 0;
            const attempt = () => {
                timer = null;
                if (!ctx.here()) return;
                const list = fresh();
                if (!list.length) return;
                if (!ctx.calm()) {
                    tries += 1;
                    if (tries < OFFER_TRIES) timer = later(attempt, OFFER_RETRY);
                    return;
                }
                show(list);
            };
            timer = later(attempt, OFFER_DELAY);
            return true;
        };
        // Odpověď serveru (ověření i načtení dárků v Burze). seen = hráč má seznam dárků v Burze právě otevřený
        const feed = (data, { seen: shown = false } = {}) => {
            const uid = ctx.userId();
            if (!uid || !data || typeof data !== 'object') return;
            const before = load();
            if (shown) markSeen(summary(data).sys.map(gift => gift.id));
            const next = { u: uid, ...summary(data, seenOf(uid)) };
            ctx.writeJson(KEY, next);
            // Čeká dárek ve Vánočním obalu: obrázky scény se stáhnou předem
            if (ctx.Vanoce && waiting(data).some(row => ctx.Vanoce.is(row.wrap))) ctx.Vanoce.preload();
            last = now();
            confirmed = uid;
            if (sig(before) !== sig(next) || sig(next) !== drawn) ctx.changed();
            offer();
        };
        const check = (force = false) => {
            if (!ready() || !ctx.userId()) return Promise.resolve();
            if (busy) return busy;
            if (!force && now() - last < CHECK_MS) return Promise.resolve();
            last = now();
            busy = Promise.resolve().then(() => ctx.inbox()).then(data => feed(data)).catch(() => { /* bez spojení zůstane poslední známý stav */ }).then(() => { busy = null; });
            return busy;
        };
        // Přijatý nebo odmítnutý dárek: hned pryč z čipu (server se ověří při dalším načtení)
        const done = (id) => {
            const s = load();
            if (!s || !s.ids.includes(String(id))) return;
            const ids = s.ids.filter(item => item !== String(id));
            const n = Math.max(0, s.n - 1);
            const sys = Array.isArray(s.sys) ? s.sys.filter(gift => gift.id !== String(id)) : [];
            ctx.writeJson(KEY, { ...s, n, ids, sys, ...(n ? {} : { from: '', system: false }) });
            ctx.changed();
        };
        const count = () => { const s = ctx.live() ? load() : null; return s ? s.n : 0; };
        // Položka na Dnes: celý řádek, čip a popis pro čip na banneru Hnízda (reward, dnes-ui.js). Čip dárku má přednost (pin):
        // je první, celý a nikdy se nesloží do +N ani do obrázku s počtem. Obrázek dárku se jemně pohoupne (gift-art, src/input.css)
        const item = () => {
            const s = ctx.live() ? load() : null;
            const v = view(s);
            drawn = sig(v ? s : null);
            if (!v) return null;
            const esc = ctx.escapeHtml;
            const art = (cls) => `<img src="${ART}" alt="" class="${cls} gift-art shrink-0 object-contain drop-shadow-sm">`;
            return {
                strip: ctx.actionRow({ id: 'gift-row', attrs: `data-action="nest-gifts" data-gift-count="${s.n}"`, art: art(ctx.ROW_ART), title: esc(v.title), text: esc(v.text), cta: 'Ukázat', icon: 'chevron-right', gold: true }),
                chip: `<button type="button" data-action="nest-gifts" data-gift-chip class="${ctx.HOME_CHIP}">${art(ctx.CHIP_ART)}<span class="wrap-anywhere">${esc(v.chip)}</span><span aria-hidden="true" class="h-2 w-2 shrink-0 rounded-full bg-gold-500"></span></button>`,
                reward: { id: 'gift-row', attrs: `data-action="nest-gifts" data-gift-chip data-gift-count="${s.n}"`, art, chip: s.n === 1 ? 'Dárek' : `${s.n} ${plural(s.n)}`, title: v.title, text: v.text, cta: 'Ukázat', gold: true, pin: true }
            };
        };
        return { feed, check, done, count, item, fresh, seen, offer, show };
    };
    return { KEY, SEEN_KEY, TEST_KEY, CHECK_MS, ART, OFFER_DELAY, OFFER_RETRY, OFFER_TRIES, plural, pluralBox, waiting, summary, view, popupView, create };
});
