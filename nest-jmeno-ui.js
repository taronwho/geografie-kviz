// Hnízdo: okno jména (po vylíhnutí a tužkou v profilu tvora), část ovladače nest-ui.js (docs/sovicka/41-rodne-jmeno.md).
// Mládě se přejmenuje hned. Dospělý si na nové jméno 14 dní zvyká (nest-jmeno.js): okno to řekne jednou větou, během zvykání ukáže
// „Zvyká si na jméno X, ještě N dní.“ s tlačítkem Zrušit nové jméno a jiné jméno začne zvykání znovu. Ve vývojářském režimu jde
// zvykání dokončit hned (zkouška se zálohou Hnízda, app.js devBegin). createController v nest-ui.js volá create(ctx) na místě, kde
// kód dřív byl. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestJmenoUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const daysText = (n) => plural(n, 'den', 'dny', 'dní');
    // Řádek zvykání (okno jména, profil tvora, krátká zpráva po uložení)
    const zvykaText = (next, left) => `Zvyká si na jméno ${next}, ještě ${daysText(left)}.`;
    // Vzácnost vylíhlého mláděte: vždy z údajů o druhu (Nest.rankOf, tier v SPECIES), nikdy podle toho, že to není sova. Dřív okno
    // tvrdilo „Super vzácný tvor“ u každého ptáka, plaza i bezobratlého (hlášení hráče 25. 12. 2026). U běžného druhu nic
    const TIER_TEXT = { bezne: '', vzacne: 'Vzácný druh.', super: 'Super vzácný tvor.', legend: 'Legendární tvor.', bozske: 'Božský tvor.' };
    const tierText = (Nest, c) => TIER_TEXT[Nest.isDivineSp && Nest.isDivineSp(c.sp) ? 'bozske' : Nest.isLegendSp(c.sp) ? 'legend' : Nest.rankOf(c)] || '';
    const tierHtml = (Nest, c) => { const text = tierText(Nest, c); return text ? ` <b data-hatch-tier class="hn-super-text">${text}</b>` : ''; };
    const create = (ctx) => {
        const { BTN, BTN_SOFT, deps, esc, homeArt = () => '', img, load, Nest, now, owlPic, render, save, toast, today } = ctx;
        // sleep: k vylíhnutí Mudrlant přidal lampičku a polštářek na první uspání (Nest.hatch)
        // after = po uložení jména (profil tvora se otevře znovu); jinak se okno zavře
        // home: kde mládě bydlí, dozví se hráč až po vylíhnutí (nest-domovy-ui.js hatchHome: { place, fresh, title, text })
        const openName = (id, fresh, sleep = false, after = null, home = null) => {
            const state = load();
            const c = state.c[id];
            const info = c ? Nest.nameInfo(c, today()) : null;
            // Dospělý s rodným jménem: přejmenování přes zvykání
            const adult = Boolean(info && info.adult) && !fresh;
            const suggestion = info && info.next ? info.next : c && c.name ? c.name : Nest.nameFor(c && c.sp, id);
            // Tlačítko Jiné jméno: další návrh z jmen pro tento druh (Nest.namesFor, sova, pták, plaz nebo vlastní seznam tvora)
            const ideas = Nest.namesFor(c && c.sp);
            const creature = Boolean(c) && Nest.isCreatureSp(c.sp);
            const said = c && c.sp ? Nest.SPECIES[c.sp].say || Nest.SPECIES[c.sp].name.toLowerCase() : '';
            const dev = adult && info.next && deps.dev && deps.dev();
            const done = () => {
                if (after) { render(); after(); return; }
                deps.closeDialog();
                render();
            };
            const zvyka = adult && info.next ? `<div data-name-zvyka="${esc(info.next)}" data-name-left="${info.left}" class="hn-panel flex flex-col gap-2 rounded-2xl px-3 py-2">
                    <p class="hn-ink text-[13px] font-bold leading-snug">${esc(zvykaText(info.next, info.left))}</p>
                    <button type="button" data-name-cancel class="${BTN_SOFT} w-full"><i data-lucide="undo-2" class="h-4 w-4"></i>Zrušit nové jméno</button>
                    ${dev ? `<button type="button" data-name-dev class="min-h-[2.25rem] rounded-lg border-2 border-dashed border-amber-400/70 px-2 text-[11.5px] font-bold text-amber-800 dark:text-amber-300">Vývojář: zvykání hned hotové</button>` : ''}
                </div>` : '';
            const note = !adult ? '' : `<p data-name-note class="hn-ink-2 text-[12px] font-semibold leading-snug">${esc(info.next ? `S jiným jménem začne zvykání znovu, zase na ${daysText(Nest.JMENO_DNY)}.` : `${c.name} si na nové jméno bude ${daysText(Nest.JMENO_DNY)} zvykat a do té doby se bude jmenovat jako teď.`)}</p>`;
            deps.showDialog(fresh ? (creature ? 'Z vejce se vyklubalo mládě!' : 'Vylíhla se sovička!') : (creature ? 'Jméno' : 'Jméno sovičky'), `
                <form data-name-form="${adult ? 'dospely' : 'hned'}" class="flex flex-col gap-3">
                    ${fresh && c ? `<div class="flex items-center gap-3">${owlPic(c.sp, 1, 'stastne', 'h-20 w-20 shrink-0')}<p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Je to <b>${esc(said)}</b>!${tierHtml(Nest, c)} ${esc(Nest.SPECIES[c.sp].fact)}</p></div>` : ''}
                    ${fresh && home ? `<div data-hatch-home="${esc(home.place)}"${home.fresh ? ' data-hatch-new' : ''} class="hn-panel${home.fresh ? ' hn-super-row' : ''} flex items-center gap-2.5 rounded-2xl px-2.5 py-2">${homeArt(home.place)}<span class="min-w-0 flex-1"><b class="hn-ink block text-[13.5px] font-black leading-tight">${esc(home.title)}</b><span class="hn-ink-2 block text-[12px] font-semibold leading-snug">${esc(home.text)}</span></span></div>` : ''}
                    ${fresh && sleep ? `<p data-hatch-sleep class="flex items-center gap-2 text-[12.5px] font-bold leading-snug text-slate-600 dark:text-slate-300"><span class="flex shrink-0">${Nest.SLEEP_ITEMS.map(item => img(Nest.itemArt(item), 'h-8 w-8 object-contain')).join('')}</span>Mudrlant přidal lampičku a polštářek. Na první uspání za den je potřeba jedno z nich.</p>` : ''}
                    ${zvyka}
                    <label class="flex flex-col gap-1 text-[13px] font-bold text-slate-600 dark:text-slate-300">${adult ? 'Nové jméno' : 'Jak se bude jmenovat?'}
                        <span class="flex items-center gap-2">
                            <input id="nest-name" data-autofocus name="name" maxlength="16" autocomplete="off" value="${esc(suggestion)}" class="min-h-[2.75rem] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base font-bold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                            <button type="button" data-name-idea aria-label="Jiné jméno" title="Jiné jméno" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 active:scale-95 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"><i data-lucide="dices" class="h-5 w-5"></i></button>
                        </span>
                    </label>
                    <p data-name-error role="alert" hidden class="text-[13px] font-bold leading-snug text-rose-700 dark:text-rose-300"></p>
                    ${note}
                    <button type="submit" class="${BTN} w-full">Uložit jméno</button>
                </form>`, {
                onSubmit: (event) => {
                    const value = event.target.querySelector('#nest-name').value;
                    const result = Nest.rename(load(), id, value, now(), today());
                    // Sprosté jméno uložit nejde: okno zůstane otevřené a řekne proč. Prázdné jméno okno jen zavře jako dřív
                    if (!result.ok && value.trim()) {
                        const error = event.target.querySelector('[data-name-error]');
                        error.textContent = result.reason;
                        error.hidden = false;
                        return;
                    }
                    if (result.ok) save(result.state);
                    if (result.ok && adult && result.next && !result.same) toast(zvykaText(result.next, result.left));
                    else if (result.ok && result.cancel) toast(`Zůstane jméno ${c.name}.`);
                    done();
                    // Mládě se z hnízda přestěhovalo do svého domova (oddíl 72): řekne se to ještě jednou i se jménem
                    const born = fresh && home ? load().c[id] : null;
                    if (born && born.w === home.place && !Nest.isTajne(born.w)) toast(`${born.name || 'Mládě'} teď bydlí ${Nest.whereOf(born.w)}.`);
                },
                onClick: (event) => {
                    if (event.target.closest('[data-name-idea]')) {
                        const input = event.target.closest('form').querySelector('#nest-name');
                        const at = ideas.indexOf(input.value.trim());
                        input.value = ideas[(at < 0 ? Nest.hash(`${id}:${input.value}`) : at + 1) % ideas.length];
                        return;
                    }
                    if (event.target.closest('[data-name-cancel]')) {
                        const result = Nest.cancelRename(load(), id, now());
                        if (!result.ok) { deps.showToast(result.reason); return; }
                        save(result.state);
                        toast(`Zůstane jméno ${c.name}.`);
                        done();
                        return;
                    }
                    if (event.target.closest('[data-name-dev]')) {
                        // Jako nástroje Vývojáře: první zkouška založí zálohu Hnízda (app.js devBegin), do účtu se nic nesynchronizuje
                        if (deps.devBegin) deps.devBegin();
                        const result = Nest.devNameNow(load(), id, today());
                        if (!result.ok) { deps.showToast(result.reason); return; }
                        const after2 = Nest.settle(result.state, today(), now());
                        save(after2.state);
                        toast(`Jméno je teď ${info.next}.`);
                        done();
                    }
                }
            });
        };
        return { openName };
    };
    return { tierText, create, zvykaText, daysText };
});
