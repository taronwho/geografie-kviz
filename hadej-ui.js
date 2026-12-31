// Hádej: společné části obrazovek her Hádej, co jsem (hadej-co-ui.js) a Hádej, kde jsem (hadej-kde-ui.js). Úvod s hrou dne a volnou
// hrou (scéna s Mudrlantem v roli nahoře jako stánek ve Vahách), řádek s tipem a našeptávačem (seznam nad polem, šipky a Enter, klepnutí
// vyplní pole, Tipnout pošle), fotka věci z Commons s náhradou při chybě, počítadlo a zlaté jiskry při skvělém výsledku.
// Jen HTML a malé pomocníky bez stavu hry; ovladače her jsou v hadej-co-ui.js a hadej-kde-ui.js. Vzhled: src/input.css (oddíl Hádej).
// Testy v Node: tests/hadej-ui.test.js. Popis: docs/sovicka/66-hadej.md, obrázky docs/obrazky/84-hadej.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./hadej.js') : root.MudrlantHadej);
    if (isNode) module.exports = api;
    else root.MudrlantHadejUi = api;
})(typeof self !== 'undefined' ? self : this, (H) => {
    'use strict';
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const ICONS = 'icons/hadej/';
    const SUGGEST_LIMIT = 6;
    const calmOf = (deps) => Boolean(deps && deps.reducedMotion ? deps.reducedMotion() : (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
    const dayLabel = (day) => `${Number(day.slice(8, 10))}. ${Number(day.slice(5, 7))}.`;

    // --- Úvod ---
    // game: { id (hadej-co), title, lead, art, hero (obrázek scény), heroClass, dailyNote, rules: [[ikona, text]] nebo rules(ui) podle dne, unit(n) },
    // state z hadej.js make (parse), ui: { uiArt, style, card, cardTitle, day, archive, doneText, playing }
    const introHtml = (game, state, ui) => {
        const done = state.daily[ui.day] || null;
        const playing = state.play && state.play.mode === 'daily' && state.play.day === ui.day && !done;
        const practice = state.play && state.play.mode === 'practice' ? state.play : null;
        const streak = ui.streak || 0;
        const level = state.last.level;
        const left = ui.xpLeft;
        return `
        <div data-hadej="intro" data-hadej-game="${game.id}" class="fade-in flex min-h-full w-full flex-col gap-2.5 bg-slate-50 p-3 short:gap-2 dark:bg-slate-900">
            <div class="flex items-center gap-3">
                ${ui.uiArt(game.art, 'h-12 w-12 -my-1')}
                <div class="min-w-0">
                    <h1 class="text-2xl font-black leading-tight tracking-tight text-slate-800 dark:text-slate-50">${esc(game.title)}</h1>
                    <p class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(game.lead)}</p>
                </div>
            </div>
            <section class="${ui.card} shrink-0 overflow-hidden p-3" aria-labelledby="${game.id}-daily-title">
                <img src="${ICONS}${game.hero}.webp" alt="" class="hadej-hero ${game.heroClass || ''}" draggable="false">
                <div class="flex items-center gap-3">
                    <div class="min-w-0 flex-1">
                        <h2 id="${game.id}-daily-title" class="${ui.cardTitle}"><i data-lucide="calendar-days" class="h-4 w-4 ${ui.style.text}"></i> Hádanka dne${streak > 1 ? ` <span class="rounded-md bg-gold-100 px-1.5 py-0.5 text-[10px] text-gold-800 dark:bg-gold-900/50 dark:text-gold-200">série ${streak}</span>` : ''}</h2>
                        <p class="mt-0.5 text-[15px] font-bold leading-tight text-slate-800 dark:text-slate-100">${esc(done ? (done.won ? `Vyřešeno · ${game.unit(done.points)}` : 'Tentokrát nevyřešeno') : game.dailyNote)}</p>
                        <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">${done ? `${Math.max(1, Math.round(done.ms / 1000))} s · stejné pro všechny` : 'Stejná hádanka pro všechny · méně je lépe'}</p>
                        ${ui.archive ? `<button type="button" data-action="archiv-open" data-archiv-game="${game.id}" class="-mb-1.5 -ml-1 mt-0.5 flex min-h-[2rem] items-center gap-1 rounded-lg px-1 text-[13px] font-bold text-slate-600 underline-offset-2 hover:underline dark:text-slate-300"><i data-lucide="calendar-range" class="h-4 w-4"></i> Minulé dny</button>` : ''}
                    </div>
                    <button type="button" data-action="${game.id}-daily" class="${done ? 'btn-3d-light bg-white text-slate-700 dark:bg-slate-700 dark:text-slate-100' : `btn-3d text-white ${ui.style.button}`} flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-2xl px-4 text-sm font-black">
                        <i data-lucide="${done ? 'check' : 'play'}" class="h-4 w-4"></i> ${done ? 'Ukázat' : playing ? 'Pokračovat' : 'Hrát'}
                    </button>
                </div>
            </section>
            <section class="${ui.card} flex shrink-0 flex-col gap-2 p-3 short:gap-1.5 short:py-2.5" aria-labelledby="${game.id}-free-title">
                <h2 id="${game.id}-free-title" class="${ui.cardTitle}"><i data-lucide="shuffle" class="h-4 w-4 ${ui.style.text}"></i> Volná hra</h2>
                <div role="group" aria-label="Obtížnost" class="grid grid-cols-3 gap-1.5">
                    ${H.LEVEL_IDS.map(id => `<button type="button" data-action="${game.id}-level" data-level="${id}" aria-pressed="${level === id}" class="flex min-h-[2.75rem] flex-col items-center justify-center rounded-xl border-2 px-1 py-1 text-center ${level === id ? ui.style.on : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'}"><span class="text-sm font-black leading-tight">${esc(game.levels[id].title)}</span><span class="text-[11px] font-semibold leading-tight opacity-80">${esc(game.levelNotes[id])}</span></button>`).join('')}
                </div>
                <div class="flex gap-2">
                    ${practice ? `<button type="button" data-action="${game.id}-resume" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-3 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="undo-2" class="h-5 w-5"></i> Rozehraná</button>` : ''}
                    <button type="button" data-action="${game.id}-start" class="btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="play" class="h-5 w-5"></i> Hrát</button>
                </div>
            </section>
            <section class="${ui.card} shrink-0 p-3 short:py-2" aria-label="Jak se hraje">
                <ul class="flex flex-col gap-1.5 short:gap-1">${(typeof game.rules === 'function' ? game.rules(ui) : game.rules).map(([icon, text]) => `<li class="flex items-start gap-2 text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300"><i data-lucide="${icon}" class="mt-px h-4 w-4 shrink-0 ${ui.style.text}"></i><span>${esc(text)}</span></li>`).join('')}</ul>
            </section>
            <p class="uvod-drobne text-center text-[11px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${left > 0 ? `Hádanka dne ${game.xp.daily} XP, za skvělý výsledek +${game.xp.bonus} XP · volná hra dnes ještě až ${left} XP` : `Dnešní strop ${game.xp.cap} XP za volnou hru je vyčerpaný, hádanka dne XP dá.`}</p>
        </div>`;
    };
    const loadingHtml = (game, ui, text) => `
        <div data-hadej="loading" data-hadej-game="${game.id}" class="flex min-h-full w-full flex-col items-center justify-center gap-3 bg-slate-50 p-6 dark:bg-slate-900">
            <img src="${ICONS}${game.loadingArt}.webp" alt="" class="bob h-24 w-auto" draggable="false">
            <p class="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">${esc(text)}</p>
        </div>`;
    const errorHtml = (game, ui) => `
        <div data-hadej="error" data-hadej-game="${game.id}" class="fade-in flex min-h-full flex-col items-center justify-center gap-2 bg-slate-50 p-8 text-center dark:bg-slate-900">
            <i data-lucide="wifi-off" class="mb-2 h-14 w-14 text-slate-300 dark:text-slate-600"></i>
            <h2 class="text-xl font-bold text-slate-700 dark:text-slate-200">Hádanku se nepodařilo připravit</h2>
            <p class="mb-3 text-slate-500 dark:text-slate-400">Zkontroluj připojení k internetu a zkus to znovu.</p>
            <button type="button" data-action="${game.id}-intro" class="btn-3d rounded-2xl px-6 py-3 font-bold text-white ${ui.style.button}">Zpět na výběr</button>
        </div>`;

    // Hlavička hry: Mudrlant v medailonu (game.headArt, detektiv nebo cestovatel), název, pod ním štítek režimu (hra dne, archiv,
    // obtížnost) a stav hry (extra), počítadlo bodů a Vzdát. Pruh pracovny nebo cestovatelského stolu za ní dělá CSS (hadej-head-co,
    // hadej-head-kde, docs/obrazky/88-hadej-vzhled.md); na úzkém displeji zůstane z Vzdát jen ikona (popis v aria-label).
    // help = malé kulaté tlačítko s otazníkem vedle počítadla, znovu otevře okno s pravidly (Hádej, co jsem, data-action <hra>-pravidla)
    const headHtml = (game, round, { counter, counterLabel, giveUp = false, confirm = false, extra = '', help = false }) => {
        const tag = round.archive ? `<span data-archiv-day class="font-bold text-sky-700 dark:text-sky-300">archiv ${dayLabel(round.day)}</span>`
            : round.mode === 'daily' ? 'hádanka dne' : esc(game.levels[round.level].title);
        return `
        <div data-hadej-head class="hadej-head ${game.id.replace('hadej-', 'hadej-head-')} flex shrink-0 items-center gap-2">
            ${game.headArt ? `<span class="hadej-avatar" aria-hidden="true"><img src="${ICONS}${game.headArt}.webp" alt="" draggable="false"></span>` : ''}
            <div class="min-w-0 flex-1">
                <h2 class="text-lg font-black leading-tight tracking-tight text-slate-800 dark:text-slate-50">${esc(game.title)}</h2>
                <p data-hadej-tag class="text-[12.5px] font-semibold leading-tight text-slate-500 dark:text-slate-400">${tag}${extra ? ` · ${extra}` : ''}</p>
            </div>
            ${help ? `<button type="button" data-action="${game.id}-pravidla" aria-label="Pravidla hry" title="Pravidla hry" class="hadej-help flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 ring-1 ring-slate-300 dark:text-slate-300 dark:ring-slate-600"><i data-lucide="circle-help" class="h-5 w-5"></i></button>` : ''}
            <span data-hadej-counter aria-label="${esc(counterLabel)}" class="hadej-counter flex h-9 shrink-0 items-center gap-1 rounded-full bg-gold-100 px-2.5 text-[15px] font-black text-gold-900 ring-1 ring-gold-300 dark:bg-gold-900/50 dark:text-gold-100 dark:ring-gold-700">${counter}</span>
            ${giveUp ? `<button type="button" data-action="${game.id}-giveup" aria-label="${confirm ? 'Opravdu vzdát? Klepni znovu' : 'Vzdát hádanku'}" class="flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-[13px] font-bold ${confirm ? 'bg-rose-600 text-white' : 'text-slate-600 ring-1 ring-slate-300 dark:text-slate-300 dark:ring-slate-600'}"><i data-lucide="flag" class="h-4 w-4"></i> ${confirm ? 'Opravdu?' : 'Vzdát'}</button>` : ''}
        </div>`;
    };
    // Nabídka s posouváním: dokud je pod okrajem další obsah, spodek se ztratí do průhledna (třída hadej-more)
    const watchMore = (el) => {
        if (!el) return;
        const check = () => el.classList.toggle('hadej-more', el.scrollHeight - el.clientHeight - el.scrollTop > 4);
        check();
        el.addEventListener('scroll', check, { passive: true });
        // Otevření a zavření klávesnice změní velikost: přeměřit, ať vyblednutí nezůstane i tam, kde už není co posouvat
        if (typeof ResizeObserver === 'function') new ResizeObserver(check).observe(el);
    };

    // Překreslení rozehrané hry bez řádku s tipem: políčko zůstane v dokumentu i s fokusem a rozepsaným textem, takže klávesnice telefonu
    // po tipu neposkočí a obrazovka nezabliká (hlášení hráče 24. 12. 2026). keepScroll = seznamy zůstanou posunuté (Vzdát a jeho konec),
    // jinak začnou nahoře u nejnovější nápovědy nebo stopy. Vrací false, když na obrazovce rozehraná hra není: kreslí se celá
    const SCROLLERS = '[data-hadej-hints], [data-hadej-clues], [data-hadej-guesses]';
    const swapPlay = (host, html, { keepScroll = false } = {}) => {
        const wrap = host && host.firstElementChild;
        if (!wrap || wrap.dataset.hadej !== 'play' || typeof document === 'undefined') return false;
        const holder = document.createElement('div');
        holder.innerHTML = html;
        const next = holder.firstElementChild;
        const form = wrap.querySelector(':scope > [data-hadej-form]');
        const fresh = next && next.querySelector(':scope > [data-hadej-form]');
        if (!form || !fresh || next.dataset.hadejGame !== wrap.dataset.hadejGame) return false;
        const scrolls = keepScroll ? [...wrap.querySelectorAll(SCROLLERS)].map(el => [el.scrollTop, el.scrollLeft]) : [];
        [...wrap.children].forEach(el => { if (el !== form) el.remove(); });
        let after = false;
        [...next.children].forEach(el => {
            if (el === fresh) after = true;
            else if (after) wrap.appendChild(el);
            else wrap.insertBefore(el, form);
        });
        if (keepScroll) wrap.querySelectorAll(SCROLLERS).forEach((el, index) => { if (scrolls[index]) [el.scrollTop, el.scrollLeft] = scrolls[index]; });
        return true;
    };
    // Klepnutí na Tipnout nesmí vzít políčku fokus: klávesnice by zajela a hned zase vyjela
    const holdFocus = (el) => { if (el) ['pointerdown', 'mousedown'].forEach(name => el.addEventListener(name, (event) => event.preventDefault())); };

    // Název věci nebo místa ve výsledku (spis, pohlednice): dlouhé slovo (Yamoussoukro, RheinEnergieStadion) se neláme uprostřed,
    // písmo se zmenší, až se nejdelší slovo vejde; nejmenší velikost 10 px, pak teprve zalomení kdekoli
    const fitAnswer = (rootEl, min = 10) => {
        const el = rootEl && rootEl.querySelector('[data-hadej-answer]');
        if (!el || !el.clientWidth) return;
        let size = parseFloat(getComputedStyle(el).fontSize) || 17;
        while (el.scrollWidth > el.clientWidth + 1 && size > min) {
            size -= 1;
            el.style.setProperty('font-size', `${size}px`);
        }
        if (el.scrollWidth > el.clientWidth + 1) el.classList.add('wrap-anywhere');
    };

    // --- Tip s našeptávačem (suggest: false = bez našeptávače, Hádej, co jsem od 22. 12. 2026: hra tip pozná sama, attachTyped) ---
    const guessBarHtml = (game, ui, { placeholder, label, suggest = true }) => `
        <form data-hadej-form${suggest ? '' : ' data-hadej-typed'} class="hadej-guess relative flex shrink-0 gap-2" autocomplete="off" novalidate>
            ${suggest ? `<ul data-hadej-suggest id="${game.id}-list" role="listbox" aria-label="Návrhy" class="hadej-suggest hidden"></ul>` : ''}
            <label class="sr-only" for="${game.id}-input">${esc(label)}</label>
            <input id="${game.id}-input" data-hadej-input type="text" inputmode="${suggest ? 'search' : 'text'}" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60"
                ${suggest ? `role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${game.id}-list" ` : ''}placeholder="${esc(placeholder)}"
                class="min-h-[3rem] min-w-0 flex-1 rounded-2xl border-2 border-slate-200 bg-white px-3 text-[16px] font-bold text-slate-800 placeholder:font-semibold placeholder:text-slate-400 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500">
            <button type="submit" data-hadej-submit class="btn-3d flex min-h-[3rem] shrink-0 items-center gap-1.5 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="${game.guessIcon}" class="h-5 w-5"></i> Tipnout</button>
        </form>`;
    const suggestItemsHtml = (list, active) => list.map((entry, index) => `<li id="hadej-opt-${index}" role="option" aria-selected="${index === active}" data-q="${esc(entry.q)}" class="hadej-option${index === active ? ' hadej-option-on' : ''}"><b>${esc(entry.n)}</b>${entry.label ? `<span>${esc(entry.label)}</span>` : ''}</li>`).join('');

    // Řádek s tipem v prohlížeči: getIndex() → index našeptávače, skip() → Set už tipnutých q, said() → Set klíčů už napsaných tipů
    // mimo data hry (H.textKeys), onGuess(q), onText(text) = napsaný tip mimo data hry (špatný tip), onReject(text).
    // unknown(text) → zpráva, když napsané jméno hra vůbec nezná a tip tím nepadne (jen Hádej, kde jsem): text v políčku zůstane
    // k opravě a fokus (klávesnice) taky
    const attachGuess = (form, { getIndex, skip, said = () => new Set(), onGuess, onText, onReject, unknown = () => '', calm }) => {
        if (!form) return { focus: () => {}, clear: () => {} };
        const input = form.querySelector('[data-hadej-input]');
        const list = form.querySelector('[data-hadej-suggest]');
        let items = [];
        let active = -1;
        let picked = null;
        const close = () => {
            items = [];
            active = -1;
            list.innerHTML = '';
            list.classList.add('hidden');
            input.setAttribute('aria-expanded', 'false');
            input.removeAttribute('aria-activedescendant');
        };
        const draw = () => {
            if (!items.length) { close(); return; }
            list.innerHTML = suggestItemsHtml(items, active);
            list.classList.remove('hidden');
            input.setAttribute('aria-expanded', 'true');
            if (active >= 0) input.setAttribute('aria-activedescendant', `hadej-opt-${active}`);
            else input.removeAttribute('aria-activedescendant');
        };
        const refresh = () => { items = input.value.trim() ? H.suggest(getIndex(), input.value, SUGGEST_LIMIT, skip()) : []; active = -1; draw(); };
        const choose = (entry) => {
            if (!entry) return;
            picked = entry;
            input.value = entry.n;
            close();
            const submit = form.querySelector('[data-hadej-submit]');
            if (submit && !calm()) { submit.classList.remove('hadej-ready'); void submit.offsetWidth; submit.classList.add('hadej-ready'); }
        };
        const shake = () => {
            if (calm()) return;
            input.classList.remove('hadej-shake');
            void input.offsetWidth;
            input.classList.add('hadej-shake');
        };
        input.addEventListener('input', () => { picked = null; refresh(); });
        input.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                if (!items.length) return;
                event.preventDefault();
                active = event.key === 'ArrowDown' ? (active + 1) % items.length : active <= 0 ? items.length - 1 : active - 1;
                draw();
            } else if (event.key === 'Enter' && active >= 0 && items[active]) {
                event.preventDefault();
                choose(items[active]);
            } else if (event.key === 'Escape' && items.length) {
                event.preventDefault();
                close();
            }
        });
        input.addEventListener('blur', () => setTimeout(() => { if (typeof document === 'undefined' || document.activeElement !== input) close(); }, 150));
        input.addEventListener('focus', () => { if (input.value.trim() && !picked) refresh(); });
        // Klepnutí do seznamu nesmí vzít poli fokus (klávesnice telefonu by zajela)
        holdFocus(list);
        holdFocus(form.querySelector('[data-hadej-submit]'));
        list.addEventListener('click', (event) => {
            const option = event.target.closest('[data-q]');
            if (option) choose(items.find(entry => entry.q === option.dataset.q));
        });
        // Odeslání: známá věc je tip, rozepsané jméno nebo překlep se doplní z nabídky (nic nestojí), text mimo data hry je špatný tip
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const tip = picked && picked.n === input.value ? { entry: picked } : H.readGuess(getIndex(), input.value, skip(), said());
            if (!tip) { shake(); onReject('Napiš tip, při psaní ti pomůže nabídka.'); return; }
            if (tip.pick) {
                if (!items.length) refresh();
                shake();
                onReject('Vyber tip z nabídky.');
                return;
            }
            if (tip.used || (tip.entry && skip().has(tip.entry.q))) { shake(); onReject('Tenhle tip už padl.'); return; }
            const refused = tip.entry ? '' : unknown(tip.text);
            if (refused) { shake(); onReject(refused); return; }
            picked = null;
            input.value = '';
            close();
            if (tip.entry) onGuess(tip.entry.q);
            else if (onText) onText(tip.text);
        });
        return {
            focus: () => input.focus({ preventScroll: true }),
            clear: () => { picked = null; input.value = ''; close(); },
            debug: () => ({ items, active, picked })
        };
    };

    // Řádek s tipem bez našeptávače: read(text) → { q } (věc z dat hry), { text } (tip mimo data hry, špatný tip) nebo
    // { reject: zpráva } (nic nestojí: prázdný tip, tip už padl, hodně blízko), onGuess(q, tip) (tip = celý výsledek read, např.
    // genus u rodového jména v Hádej, co jsem), onText(text), onReject(zpráva)
    const attachTyped = (form, { read, onGuess, onText, onReject, calm }) => {
        if (!form) return { focus: () => {}, clear: () => {} };
        const input = form.querySelector('[data-hadej-input]');
        const shake = () => {
            if (calm()) return;
            input.classList.remove('hadej-shake');
            void input.offsetWidth;
            input.classList.add('hadej-shake');
        };
        holdFocus(form.querySelector('[data-hadej-submit]'));
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const tip = read(input.value);
            if (!tip || tip.reject) { shake(); onReject(tip ? tip.reject : ''); return; }
            input.value = '';
            if (tip.q) onGuess(tip.q, tip);
            else onText(tip.text);
        });
        return {
            focus: () => input.focus({ preventScroll: true }),
            clear: () => { input.value = ''; },
            debug: () => ({ typed: true, value: input.value })
        };
    };

    // --- Odkaz na český článek ve výsledku. Data her mají jen číslo položky Wikidat, stránka Wikidat z něj přesměruje rovnou na článek ---
    const wikiHtml = (item) => (item && /^Q\d+$/.test(item.q || '')
        ? `<a data-hadej-wiki href="https://www.wikidata.org/wiki/Special:GoToLinkedPage/cswiki/${item.q}" target="_blank" rel="noopener noreferrer" aria-label="${esc(item.n)} na Wikipedii" class="hadej-mapa-btn btn-3d-light"><i data-lucide="book-open" class="h-4 w-4 shrink-0"></i> Wikipedie</a>` : '');

    // --- Fotka z Commons: náhled, při chybě původní soubor, pak nic (rámeček zůstane s obrázkem hry) ---
    const photoHtml = (item, core, { cls = '', width = 500, alt = '' } = {}) => (item && item.im && item.ih && core && core.commonsPhotoUrl
        ? `<img data-hadej-photo src="${esc(core.commonsPhotoUrl(item.im, item.ih, width))}" data-alt-src="${esc(core.commonsFileUrl(item.im, item.ih))}" alt="${esc(alt)}" class="${cls}" decoding="async" draggable="false">` : '');
    // „i“ (zdroj obrázku, photo-source.js) na fotce jako papírový štítek vpravo dole: ukáže se s načtenou fotkou. Fotky jsou jen ve
    // výsledku (hádanka je rozhodnutá), okno proto ukáže autora, licenci i odkaz hned. info: false = „i“ si hra napojí sama (pohlednice
    // v Hádej, kde jsem má jedno „i“ pro fotku, vlajku i znak)
    const mountSource = (box, img) => {
        const Source = typeof self !== 'undefined' ? self.MudrlantPhotoSource : null;
        if (!Source || !Source.attach || !box || box.querySelector(':scope > [data-photo-info]')) return;
        Source.attach(box, () => [{ url: img.getAttribute('src'), label: `Fotka: ${img.getAttribute('alt') || ''}` }], { secret: false, place: 'br', tone: 'paper', small: true });
    };
    const wirePhotos = (rootEl, { info = true } = {}) => {
        if (!rootEl) return;
        rootEl.querySelectorAll('img[data-hadej-photo]').forEach(img => {
            const box = img.closest('[data-hadej-photo-box]');
            const settle = () => { img.classList.add('hadej-loaded'); if (box) { box.classList.add('hadej-has-photo'); if (info) mountSource(box, img); } };
            if (img.complete && img.naturalWidth) settle();
            img.addEventListener('load', settle);
            img.addEventListener('error', () => {
                const next = img.dataset.altSrc;
                if (next) { img.dataset.altSrc = ''; img.src = next; return; }
                img.remove();
                if (box) box.classList.add('hadej-no-photo');
            });
        });
    };

    // --- Počítadlo (vzdálenost): skutečný text zůstává v HTML (čtečka, testy), jen se po dobu běhu skryje (opacity) a přes něj
    // doběhne překryv aria-hidden z nuly do konečné hodnoty (ms, ease-out), pak zmizí. Při omezeném pohybu nic.
    const countUp = (el, to, { ms = 750, format = (n) => String(Math.round(n)), calm = false } = {}) => {
        if (!el || calm || typeof requestAnimationFrame !== 'function' || typeof document === 'undefined' || !el.parentNode) return;
        const run = document.createElement('span');
        run.setAttribute('aria-hidden', 'true');
        run.className = 'hadej-count-run';
        run.textContent = format(0);
        el.classList.add('hadej-counting');
        el.parentNode.insertBefore(run, el.nextSibling);
        let start = 0;
        const frame = (now) => {
            if (!start) start = now;
            const t = Math.min(1, (now - start) / ms);
            run.textContent = format(to * (1 - Math.pow(1 - t, 3)));
            if (t < 1 && run.isConnected) { requestAnimationFrame(frame); return; }
            run.remove();
            el.classList.remove('hadej-counting');
        };
        requestAnimationFrame(frame);
    };

    // --- Zlaté jiskry (třídy vahy-sparks a vahy-spark z Vah, jednotný pohyb v aplikaci) ---
    const sparks = (box, calm) => {
        if (!box || calm) return;
        box.innerHTML = Array.from({ length: 18 }, () => '<i class="vahy-spark"></i>').join('');
        box.querySelectorAll('.vahy-spark').forEach((el, index) => {
            const angle = (index / 18) * Math.PI * 2 + Math.random() * 0.3;
            const dist = 50 + Math.random() * 55;
            el.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
            el.style.setProperty('--dy', `${Math.sin(angle) * dist - 30}px`);
            el.style.setProperty('animation-delay', `${Math.round(Math.random() * 160)}ms`);
        });
    };

    // XP pod výsledkem (jako ve Vahách)
    const xpHtmlOf = (deps, xp) => deps.xpLine(xp, 'text-emerald-800 dark:text-emerald-300') + (xp && xp.note ? `<p class="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">${esc(xp.note)}</p>` : '');

    // Data hry (data/hadej-co.json, data/hadej-kde.json): stáhne se jednou, při chybě se zkusí znovu příště
    const dataLoader = (load, prepare) => {
        let ready = null;
        return () => {
            if (!ready) ready = Promise.resolve().then(load).then(prepare).catch(error => { ready = null; throw error; });
            return ready;
        };
    };

    return { ICONS, SUGGEST_LIMIT, esc, calmOf, dayLabel, introHtml, loadingHtml, errorHtml, headHtml, watchMore, swapPlay, fitAnswer, guessBarHtml, suggestItemsHtml, attachGuess, attachTyped, wikiHtml, photoHtml, wirePhotos, countUp, sparks, xpHtmlOf, dataLoader };
});
