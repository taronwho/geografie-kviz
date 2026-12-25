// Hnízdo: okno Přání pro Mudrlanta (docs/sovicka/119-prani-tvoru.md): hráč napíše až tři tvory, které by v Hnízdě uvítal, a vidí, co se
// s nimi děje. Okno se otevírá z Víc › Přání a samo jako pozvánka při každém příchodu do Hnízda, dokud hráč nemá tři přání. Pravidla jsou
// v nest-prani.js, správcovská záložka v nest-mudrlant-prani-ui.js. Žádné inline styly (CSP).
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(root, node ? require('./nest-prani.js') : root.MudrlantNestPrani);
    if (node) module.exports = api;
    else root.MudrlantNestPraniUi = api;
})(typeof self !== 'undefined' ? self : this, (root, Prani) => {
    'use strict';
    const TITLE = 'Přání pro Mudrlanta';
    // Déle než průvodce, Novinka: Burza a převzetí vejce, ať mají přednost
    const DELAY = 2600;
    const CHIP = { open: 'hn-soft hn-ink-2', plan: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100', done: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100', no: 'hn-soft hn-ink-2' };
    const chipHtml = (status) => `<span data-wish-status="${status}" class="${CHIP[status]} shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black">${Prani.STATUS[status]}</span>`;

    // Obsah okna (čistá funkce): w = { data (null = načítá se), error, message, text, busy }
    const html = (h, w) => {
        const { esc } = h;
        const items = w.data ? w.data.items : [];
        const closed = Boolean(w.data && w.data.open === false);
        const room = closed ? 0 : Prani.MAX - Prani.active(items).length;
        const row = (item) => `<li data-wish="${item.id}" class="hn-panel flex min-h-[2.5rem] items-center gap-2 rounded-2xl py-1 pl-3 pr-1"><span class="hn-ink min-w-0 flex-1 wrap-anywhere text-[14px] font-black leading-tight">${esc(item.text)}</span>${chipHtml(item.status)}${closed || item.status === 'done' ? '<span class="w-1"></span>' : `<button type="button" data-wish-remove="${item.id}" ${w.busy ? 'disabled' : ''} aria-label="${esc(`Smazat přání: ${item.text}`)}" class="hn-ink-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"><i data-lucide="x" class="h-4 w-4"></i></button>`}</li>`;
        // Z těch, která nejdou, jen poslední dvě, ať se okno vejde na malý telefon
        const shown = [...Prani.active(items), ...items.filter(item => item.status === 'no').slice(-2)];
        const field = room > 0 ? `<form data-wish-form class="flex flex-col gap-1.5">
                <label for="wish-text" class="hn-ink px-1 text-[12.5px] font-black">${room === Prani.MAX ? 'Tvoje první přání' : room === 2 ? 'Tvoje druhé přání' : 'Tvoje třetí přání'}</label>
                <div class="flex gap-1.5"><input id="wish-text" data-wish-text type="text" maxlength="${Prani.TEXT_MAX}" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${esc(w.text)}" placeholder="Třeba krab nebo fénix" class="hn-soft hn-ink min-h-[2.75rem] min-w-0 flex-1 rounded-xl px-3 text-[16px] font-bold"><button type="submit" data-wish-add ${w.busy ? 'disabled' : ''} class="${h.BTN} !w-auto shrink-0 !px-4">Přidat</button></div>
                <div data-wish-suggest class="flex flex-wrap gap-1.5"></div>
            </form>` : `<p data-wish-full class="hn-ink-2 px-1 text-[12.5px] font-semibold leading-snug">${closed ? 'Přání se psala do 30. prosince 23:59.' : 'Všechna tři přání máš napsaná. Do 30. prosince 23:59 je můžeš smazat a napsat jiná.'}</p>`;
        return `<div data-nest-prani class="flex flex-col gap-2">
            <div class="flex items-center gap-2.5">${h.img('icons/topics/sova-premysleni.webp', 'h-14 w-14 shrink-0 object-contain')}<p class="hn-ink min-w-0 flex-1 text-[13.5px] font-semibold leading-snug">${closed ? 'Děkuju za všechna přání. Splnit jde jen některá a slíbit to nemůžu.' : 'Máš tři přání. Napiš mi, které tvory opravdu chceš do Hnízda. Splním nejspíš jen jedno a slíbit to nemůžu.'}</p></div>
            <p class="hn-ink-2 flex items-start gap-1.5 px-1 text-[12px] font-semibold leading-snug"><i data-lucide="egg" class="hn-accent mt-0.5 h-4 w-4 shrink-0"></i><span>Musí se líhnout z vejce: třeba pták, plaz, ryba, hmyz, dinosaurus nebo bájný tvor.</span></p>
            ${closed ? '' : '<p data-wish-until class="hn-ink flex items-center gap-1.5 px-1 text-[12.5px] font-black leading-snug"><i data-lucide="clock" class="hn-accent h-4 w-4 shrink-0"></i><span>Přání můžeš psát do 30. prosince 23:59.</span></p>'}
            ${w.data ? `${shown.length ? `<ul class="flex flex-col gap-1.5">${shown.map(row).join('')}</ul>` : ''}${field}` : w.error ? '' : '<p data-wish-loading class="hn-ink-2 py-4 text-center text-[13px] font-semibold">Načítám tvoje přání</p>'}
            <p data-wish-message role="${w.error ? 'alert' : 'status'}" class="min-h-[1.1rem] px-1 text-[12.5px] font-bold leading-snug ${w.error ? 'text-red-700 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}">${esc(w.error || w.message || '')}</p>
        </div>`;
    };
    // Nic k napovězení: ať nevypadá, že jiné jméno napsat nejde
    const suggestHtml = (esc, names, text = '') => (!names.length && Prani.fold(text).length > 2 ? '<p data-wish-own class="hn-ink-2 px-1 text-[12px] font-semibold leading-snug">Přidat můžeš i tvora, který v nápovědě není.</p>' : '') + names.map(name => `<button type="button" data-wish-pick="${esc(name)}" class="hn-panel hn-ink min-h-[2.25rem] rounded-full px-3 text-[12.5px] font-black">${esc(name)}</button>`).join('');

    const create = (ctx) => {
        const { BTN, busy, deps, dialog, esc, here, img, isHome, Nest, pruvodce, blockers } = ctx;
        const doc = root.document;
        const wishes = () => (deps.trade && deps.trade.signed && deps.trade.signed() && deps.trade.wishes) || null;
        let win = null;
        let list = [];
        let timer = 0;
        const shown = () => Boolean(doc.querySelector('#dialog-overlay [data-nest-prani]'));
        const rules = () => ({ list, have: Nest.READY_IDS.map(id => Nest.SPECIES[id].name), mine: win && win.data ? win.data.items : [] });
        const paintSuggest = () => {
            const box = doc.querySelector('#dialog-overlay [data-wish-suggest]');
            if (box && win) box.innerHTML = suggestHtml(esc, Prani.suggest(win.text, rules()), Prani.problem(win.text, rules()) ? '' : win.text);
        };
        const draw = () => {
            const overlay = dialog(TITLE, html({ BTN, esc, img }, win), onClick);
            const form = overlay && overlay.querySelector('[data-wish-form]');
            if (form) {
                form.addEventListener('submit', (event) => { event.preventDefault(); add(); });
                form.addEventListener('input', (event) => { if (!win) return; win.text = event.target.value; win.error = ''; const note = doc.querySelector('#dialog-overlay [data-wish-message]'); if (note) note.textContent = ''; paintSuggest(); });
            }
            paintSuggest();
            deps.renderIcons(overlay);
        };
        // Volání serveru: výsledek je vždy celý seznam přání; okno zavřené mezitím se neotevře znovu
        const call = async (run, message) => {
            const w = win;
            const api = wishes();
            if (!w || w.busy || !api) return;
            w.busy = true; w.error = ''; w.message = '';
            try { w.data = await run(api); w.message = message; } catch (error) { w.error = (error && error.message) || 'Nepodařilo se to uložit. Zkus to znovu.'; }
            w.busy = false;
            if (!w.error && message) w.text = '';
            if (win === w && shown()) draw();
        };
        const add = () => {
            if (!win || win.busy || !win.data) return;
            const text = Prani.clean(win.text);
            const bad = Prani.problem(text, rules());
            if (bad) { win.error = bad; win.message = ''; draw(); return; }
            call(api => api.add(text), 'Přání má Mudrlant u sebe.');
        };
        const onClick = (event) => {
            const pick = event.target.closest('[data-wish-pick]');
            if (pick && win) { win.text = pick.dataset.wishPick; add(); return; }
            const remove = event.target.closest('[data-wish-remove]');
            if (remove) call(api => api.remove(Number(remove.dataset.wishRemove)), 'Přání je smazané.');
        };
        const open = async (data = null) => {
            const api = wishes();
            if (!api) { deps.showToast('Přání se píšou po přihlášení.'); return; }
            const w = { data, error: '', message: '', text: '', busy: false };
            win = w;
            draw();
            // Zvířata na nápovědu a kontrolu se stáhnou až tady; bez nich přání projde a rozhodne správce
            if (!list.length) Promise.resolve(api.animals()).then(items => { list = Prani.animals(items); if (win === w && shown()) paintSuggest(); }).catch(() => {});
            if (data) return;
            try { w.data = await api.mine(); } catch (error) { w.error = (error && error.message) || 'Přání se nepodařilo načíst. Zkus to znovu.'; }
            if (win === w && shown()) draw();
        };
        // Pozvánka: při každém příchodu do Hnízda (přání uživatele 25. 12. 2026), dokud hráč nemá tři přání nebo neskončí uzávěrka, i když
        // má zatím jen vejce. Při přecházení mezi hnízdy se v téže návštěvě neopakuje (asked, vynuluje ho odchod). Počká, až neběží průvodce, jiné okno ani proměna
        const ready = (name) => {
            const wrap = deps.appContent && deps.appContent.firstElementChild;
            return Boolean(wrap && isHome(wrap.dataset.nestScreen || '') && wrap.dataset.nestScreen === name && here() === name && !busy() && !pruvodce.pending() && !(deps.devTrial && deps.devTrial())
                && !blockers.some(id => doc.getElementById(id)) && !doc.querySelector('body > [aria-modal="true"]'));
        };
        let asked = false;
        const maybeStart = (name, first = false) => {
            root.clearTimeout(timer);
            if (asked || first || !wishes() || pruvodce.pending()) return false;
            timer = root.setTimeout(async () => {
                if (!ready(name)) return;
                let data = null;
                try { data = await wishes().mine(); } catch (error) { return; }
                if (!data || !ready(name)) return;
                asked = true;
                if (data.open !== false && Prani.active(data.items).length < Prani.MAX) open(data);
            }, DELAY);
            return true;
        };
        const menuHtml = (wide) => (!wishes() ? '' : wide
            ? `<button type="button" data-menu="prani" class="${ctx.ROW}"><i data-lucide="feather" class="h-6 w-6 shrink-0"></i><span class="hn-ink min-w-0 flex-1 text-[14px] font-black">Přání pro Mudrlanta</span></button>`
            : '<button type="button" data-menu="prani" aria-label="Přání: napiš Mudrlantovi, jaké tvory má přidat" class="hn-panel hn-ink flex w-[4.25rem] shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5"><i data-lucide="feather" class="h-5 w-5"></i><span class="text-[11px] font-black leading-tight">Přání</span></button>');
        return { finish: () => { root.clearTimeout(timer); timer = 0; asked = false; }, maybeStart, menuHtml, open };
    };
    return { chipHtml, create, DELAY, html, suggestHtml, TITLE };
});
