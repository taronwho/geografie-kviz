// Tutorial (přání uživatele 28. 12. 2026, docs/sovicka/151-zacatek-a-tutorial.md): nováček si nejdřív zahraje první otázku (Nápověda,
// Odpověď, Výsledek), hned po ní dostane první vejce a teprve potom mu sova nabídne prohlídku celé hry. Prohlídka jde po krátkých
// krocích: na záložce Dnes zvýrazní, o čem mluví, a záložky Hrát, Soupeři, Postup a Já opravdu otevře. Tlačítko Tutoriál (záložka Já
// a Nastavení) spustí prohlídku kdykoli znovu a na jejím konci nabídne zkusit otázku.
// Běžící tutoriál se ukládá po každém kroku, takže přežije obnovení stránky, hraní i Hnízdo mezi kroky; zmizí jen po Přeskočit, Teď ne
// nebo po posledním kroku. Čistá logika kroků a uloženého stavu je nahoře a testuje se v Node (tests/tutorial.test.js); vykreslení
// a napojení na stránku je dole a běží jen v prohlížeči. Co tutoriál po aplikaci chce (přepnout záložku, spustit otázku, nabídnout
// vejce), mu dá app.js přes setup().
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantTutorial = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const KEY = 'mudrlant.tutorial';
    // Hráč, který už hrál (před vznikem tutoriálu), ho při prvním otevření nové verze nedostane
    const PLAYED_KEYS = ['mudrlant.stats', 'mudrlant.progress', 'mudrlant.history'];
    // Jak dlouho se čeká na otázku nebo výsledek, než bublina nabídne Přeskočit krok
    const WAIT_MS = 8000;
    // Krátká prodleva po klepnutí: obrazovka se ještě přepíná, nesmí se hned vracet
    const GRACE_MS = 900;

    // part = díl tutoriálu (start = uvítání a nabídka prohlídky, try = otázka, tour = prohlídka); počítadlo Krok N z M jde po dílech.
    // mode: 'card' = karta uprostřed bez zvýraznění, 'info' = jen vysvětlení a Dál, 'tap' = klepnutí na prvek posune dál (i s tlačítkem),
    // 'quiet' = tutoriál mlčí (hráč je v okně s vejcem nebo v Hnízdě) a čeká, až bude zase na záložce Dnes.
    // target = zvýrazněné prvky (víc selektorů = jeden rámeček kolem všech), alt = náhradní prvek; area 'parent' = celý rodič (mřížka
    // odpovědí); hit = na co se klepne; tab = záložka, na které krok je; skippable = chybí-li prvek, krok se vynechá a nepočítá.
    // next, skip = popisky tlačítek; signed, typed = jiný text přihlášenému hráči a při psaní odpovědi
    const QUESTION_LOST = 'Otázka se nenačetla. Zkus to znovu, nebo tento krok přeskoč.';
    const HOME = '[data-tab-root="dnes"]';
    const STEPS = [
        { id: 'hello', part: 'start', mode: 'card', tab: 'dnes', owl: 'sova-vitej', title: 'Ahoj, jsem Mudrlant!', text: 'Zahraj si první otázku. Hned po ní dostaneš dárek.', next: 'Hrát', skip: 'Přeskočit' },
        { id: 'hint', part: 'try', mode: 'tap', owl: 'sova-premysleni', skippable: true, target: ['[data-action="hint"]'], title: 'Nápověda', text: 'Když nevíš, klepni na Nápovědu. Každá ti ubere bod.', next: 'Vím to', wait: 'Načítám otázku', waitLong: QUESTION_LOST },
        { id: 'choice', part: 'try', mode: 'tap', bare: true, owl: 'sova-premysleni', skippable: true, target: ['[data-action="choice"], #answer-form'], area: 'parent', hit: '[data-action="choice"], #answer-form button[type="submit"]', title: 'Odpověď', text: 'Klepni na odpověď, která je podle tebe správná.', typed: 'Napiš odpověď a potvrď ji.', wait: 'Načítám otázku', waitLong: QUESTION_LOST },
        { id: 'result', part: 'try', mode: 'info', owl: 'sova-radost', target: ['[data-verdict]'], title: 'Výsledek', text: 'Tady vidíš, jak to dopadlo a kolik XP dostáváš.', next: 'Dál', wait: 'Načítám výsledek', waitLong: 'Výsledek se neukázal. Odpověz na otázku, nebo tento krok přeskoč.' },
        { id: 'egg', part: 'start', mode: 'quiet', tab: 'dnes' },
        { id: 'offer', part: 'start', mode: 'card', tab: 'dnes', owl: 'sova-vitej', title: 'Ukázat ti celou hru?', text: 'Krátká prohlídka ti ukáže, kde co najdeš.', next: 'Ukázat', skip: 'Teď ne' },
        { id: 'badge', part: 'tour', mode: 'info', tab: 'dnes', owl: 'sova-vitej', target: ['#status-badge'], title: 'Úroveň a XP', text: 'Za hraní dostáváš XP a postupuješ na vyšší úroveň. Klepnutím na sovu otevřeš zajímavost dne.' },
        { id: 'streak', part: 'tour', mode: 'info', tab: 'dnes', owl: 'sova-vitej', skippable: true, target: ['#streak-chip'], title: 'Série a ochrana', text: 'Plamínek počítá, kolik dní v řadě hraješ Kvíz dne nebo Dnešní otázky. Štít zachrání sérii, když den vynecháš.' },
        { id: 'quiz', part: 'tour', mode: 'info', tab: 'dnes', owl: 'sova-vitej', skippable: true, target: ['#home-specials'], title: 'Soutěž dne', text: 'Tyhle hry mají všichni hráči stejné. Boss týdne se mění každé pondělí, ostatní každý den.' },
        { id: 'games', part: 'tour', mode: 'info', tab: 'dnes', owl: 'sova-vitej', target: ['#dnes-hry', '#dnes-all'], title: 'Hry dne', text: 'Krátké hry, každý den nové. Pod tlačítkem Všechny hry najdeš i ty dohrané a hry z minulých dnů.' },
        { id: 'nest', part: 'tour', mode: 'info', tab: 'dnes', owl: 'sova-vitej', skippable: true, target: ['#nest-row'], alt: '[data-nest-chip]', title: 'Hnízdo', text: 'Odtud se dostaneš ke svému vejci a tvorům. Starej se o ně, stačí jedna krátká návštěva denně.' },
        { id: 'play', part: 'tour', mode: 'info', tab: 'hrat', bare: true, owl: 'sova-vitej', target: ['[data-nav="hrat"]'], title: 'Záložka Hrát', text: 'Tady hraješ, kolik chceš: mix všech témat, jedno téma, nebo některý z režimů pod nimi.' },
        { id: 'multi', part: 'tour', mode: 'info', tab: 'souperi', bare: true, owl: 'sova-vyzva', skippable: true, target: ['[data-nav="souperi"]'], title: 'Záložka Soupeři', text: 'Karetní duel s boty si zahraješ hned. Hry proti jiným hráčům se otevřou, když se přihlásíš přes Google.', signed: 'Tady hraješ proti ostatním: Výzvy, Dobývání, Turnaje a Karetní duel. Duel a Dobývání jdou hrát i s boty.' },
        { id: 'progress', part: 'tour', mode: 'info', tab: 'postup', bare: true, owl: 'sova-vitej', target: ['[data-nav="postup"]'], title: 'Záložka Postup', text: 'Tady najdeš svou úroveň, odznaky a sbírky. Za cíle týdne a stupně sezóny dostáváš odměny.' },
        { id: 'me', part: 'tour', mode: 'info', tab: 'ja', bare: true, owl: 'sova-vitej', target: ['[data-nav="ja"]'], title: 'Záložka Já', text: 'Přihlas se tady, jinak se postup uloží jen v tomhle zařízení. Najdeš tu i nastavení hry a oblékání Mudrlanta.', signed: 'Tady upravíš svůj profil, oblékneš Mudrlanta a změníš nastavení hry.' },
        { id: 'end', part: 'tour', mode: 'tap', tab: 'dnes', owl: 'sova-radost', target: ['#home-specials [data-special-tile]'], alt: '#dnes-all', title: 'To je všechno', text: 'Začni třeba zvýrazněnou hrou. Tutoriál najdeš kdykoli na záložce Já úplně dole.', next: 'Hotovo' }
    ];
    const BY_ID = Object.fromEntries(STEPS.map(step => [step.id, step]));
    const idsOf = (part) => STEPS.filter(step => step.part === part).map(step => step.id);
    // Průchody: first = nováček (otázka, vejce, nabídka prohlídky, prohlídka), full = tlačítko Tutoriál (jen prohlídka), question = otázka
    // na zkoušku z konce prohlídky
    const FLOWS = {
        first: ['hello', ...idsOf('try'), 'egg', 'offer', ...idsOf('tour')],
        full: idsOf('tour'),
        question: idsOf('try')
    };
    const flowSteps = (flow) => (FLOWS[flow] || FLOWS.first).map(id => BY_ID[id]);

    // Uložený stav: {how:'running', v:2, flow, at: id kroku, off: [vynechané kroky prohlídky]} = běží, {how:'done'|'skipped'} = hotovo.
    // Běžící tutoriál ze starší verze (číslo kroku) pokračuje nabídkou prohlídky, nebo od začátku, když hráč ještě nehrál.
    // Úložiště může chybět nebo házet výjimky
    const read = (storage) => {
        try { return storage ? storage.getItem(KEY) : null; } catch (e) { return null; }
    };
    const hasPlayed = (storage) => {
        try { return PLAYED_KEYS.some(key => storage && storage.getItem(key)); } catch (e) { return false; }
    };
    const parse = (storage) => {
        const raw = read(storage);
        if (!raw) return null;
        let value = null;
        try { value = JSON.parse(raw); } catch (e) { /* starý či cizí zápis: bráno jako hotovo */ }
        if (value && value.how === 'running') {
            const flow = FLOWS[value.flow] ? value.flow : 'first';
            const at = value.v === 2 && FLOWS[flow].includes(value.at) ? value.at : hasPlayed(storage) ? 'offer' : 'hello';
            const known = FLOWS[flow].includes(at);
            return { how: 'running', flow: known ? flow : 'first', at, off: Array.isArray(value.off) ? value.off.filter(id => BY_ID[id] && BY_ID[id].skippable) : [] };
        }
        return { how: value && value.how === 'skipped' ? 'skipped' : 'done' };
    };
    const isRunning = (storage) => { const saved = parse(storage); return Boolean(saved) && saved.how === 'running'; };
    const isDone = (storage) => { const saved = parse(storage); return Boolean(saved) && saved.how !== 'running'; };
    // Běžící tutoriál pokračuje, i když hráč mezitím hrál; nový se ukáže jen tomu, kdo ještě nehrál
    const shouldStart = (storage) => isRunning(storage) || (!isDone(storage) && !hasPlayed(storage));
    const write = (storage, value) => {
        try { if (storage) storage.setItem(KEY, JSON.stringify(value)); } catch (e) { /* bez úložiště se tutoriál ukáže znovu */ }
    };
    const markRunning = (storage, { flow, at, off = [] }) => write(storage, { how: 'running', v: 2, flow, at, ...(off.length ? { off } : {}) });
    const markDone = (storage, how) => write(storage, { how: how === 'skipped' ? 'skipped' : 'done' });
    const reset = (storage) => {
        try { if (storage) storage.removeItem(KEY); } catch (e) { /* nic */ }
    };

    // Který krok je na řadě. present(krok) říká, jestli jeho cílový prvek je na obrazovce. Chybí-li prvek, čeká se na něj;
    // jen nepovinné kroky (skippable) se vynechají, když je vidět některý z dalších. Po posledním kroku konec.
    const plan = (steps, index, present) => {
        if (index >= steps.length) return { state: 'finished', index: steps.length };
        if (present(steps[index])) return { state: 'show', index };
        if (steps[index].skippable) {
            for (let next = index + 1; next < steps.length; next += 1) {
                if (present(steps[next])) return { state: 'show', index: next };
                if (!steps[next].skippable) break;
            }
        }
        return { state: 'wait', index };
    };
    // Kolikátý krok svého dílu z kolika (závěr se nepočítá); off = kroky prohlídky, které tenhle hráč nemá (třeba Hnízdo bez vejce)
    const position = (id, off = []) => {
        const step = BY_ID[id];
        if (!step || step.part === 'start' || id === 'end') return null;
        const active = idsOf(step.part).filter(other => other !== 'end' && !off.includes(other));
        const at = active.indexOf(id);
        return at < 0 ? null : { n: at + 1, total: active.length };
    };
    const textFor = (step, { signed = false, typed = false } = {}) => (signed && step.signed) || (typed && step.typed) || step.text;

    const api = { KEY, STEPS, FLOWS, WAIT_MS, GRACE_MS, flowSteps, parse, isDone, isRunning, hasPlayed, shouldStart, markRunning, markDone, reset, plan, position, textFor };
    if (!root || !root.document) return api;

    // --- Prohlížeč ---
    const doc = root.document;
    // Přes co se tutoriál neukazuje: otevřené okno, oslava, průvodce Hnízdem a otázka na mapě (nemá nápovědu ani možnosti, tutoriál
    // se vrátí u výsledku; první otázku proto app.js vybírá bez mapy, nextDailyTopic)
    const EXTERNAL = '#fact-overlay, #settings-overlay, #dialog-overlay, #photo-zoom, #place-info, #play-chooser, #celebration, #account-welcome, #nest-pruvodce, [data-map-question], body > [aria-modal="true"]';
    const PANEL = 'pointer-events-auto fixed bg-slate-900/70 dark:bg-black/75';
    // Napojení na aplikaci (app.js setup): tab() = zobrazená záložka ('' mimo hlavní obrazovky), goTab(id), play() spustí dnešní otázku
    // a vrátí, jestli to šlo, canPlay(), answered() = hráč už odpověděl aspoň na jednu otázku, egg() vrátí na Dnes a nabídne první vejce,
    // signed(), toast(text), hush() schová právě ukázané oznámení (leželo by přes zvýrazněnou hlavičku)
    let app = { tab: () => (doc.querySelector(HOME) ? 'dnes' : ''), goTab() {}, play: () => false, canPlay: () => false, answered: () => hasPlayed(root.localStorage), egg() {}, signed: () => false, toast() {}, hush() {} };
    let ui = null;
    let observer = null;
    let state = null;
    let frame = 0;
    let waitTimer = 0;

    const setBox = (el, left, top, width, height) => {
        el.style.left = `${Math.round(left)}px`;
        el.style.top = `${Math.round(top)}px`;
        el.style.width = `${Math.max(0, Math.round(width))}px`;
        el.style.height = `${Math.max(0, Math.round(height))}px`;
    };
    const rectOf = (selector, area) => {
        const el = doc.querySelector(selector);
        const base = el && area === 'parent' ? el.parentElement : el;
        if (!base || !base.isConnected) return null;
        const box = base.getBoundingClientRect();
        return box.width > 0 && box.height > 0 ? { el: base, left: box.left, top: box.top, right: box.right, bottom: box.bottom } : null;
    };
    // Rámeček kroku: sjednocení viditelných cílů, jinak náhradní prvek; null = nic z toho není vidět
    const holeOf = (step) => {
        if (!step.target) return null;
        const list = step.target.map(selector => rectOf(selector, step.area)).filter(Boolean);
        if (!list.length && step.alt) { const spare = rectOf(step.alt); if (spare) list.push(spare); }
        if (!list.length) return null;
        return { els: list.map(item => item.el), left: Math.min(...list.map(b => b.left)), top: Math.min(...list.map(b => b.top)), right: Math.max(...list.map(b => b.right)), bottom: Math.max(...list.map(b => b.bottom)) };
    };
    const present = (step) => (step.mode === 'card' ? app.tab() === step.tab : Boolean(holeOf(step)));
    const external = () => Boolean(doc.querySelector(EXTERNAL));
    const steps = () => flowSteps(state.flow);
    const current = () => steps()[state.index];
    const indexOf = (id) => FLOWS[state.flow].indexOf(id);

    const build = () => {
        const el = doc.createElement('div');
        el.id = 'tutorial';
        el.className = 'pointer-events-none fixed inset-0 z-[65] hidden';
        el.innerHTML = `
            <div data-tut-panels>
                <div data-tut-panel class="${PANEL}"></div><div data-tut-panel class="${PANEL}"></div><div data-tut-panel class="${PANEL}"></div><div data-tut-panel class="${PANEL}"></div>
                <div data-tut-cover class="pointer-events-auto fixed"></div>
                <div data-tut-ring class="pointer-events-none fixed rounded-2xl ring-4 ring-gold-400 shadow-[0_0_18px_rgba(239,197,92,0.9)] motion-safe:animate-pulse"></div>
            </div>
            <div data-tut-bubble role="dialog" aria-label="Tutoriál" class="pointer-events-auto fixed inset-x-3 mx-auto max-w-sm rounded-3xl bg-white p-3 shadow-2xl ring-2 ring-gold-400 dark:bg-slate-800">
                <div data-tut-body class="flex items-start gap-2">
                    <img data-tut-owl src="icons/topics/sova-vitej.webp" alt="" class="-my-2 h-16 w-16 shrink-0 object-contain drop-shadow-md">
                    <div role="status" aria-live="polite" class="min-w-0 flex-1">
                        <p data-tut-count class="text-[10px] font-black uppercase tracking-widest text-gold-700 dark:text-gold-400"></p>
                        <p data-tut-title class="text-base font-black leading-tight text-slate-800 dark:text-slate-100"></p>
                        <p data-tut-text class="mt-0.5 text-[13.5px] font-medium leading-snug text-slate-700 dark:text-slate-200"></p>
                    </div>
                </div>
                <div class="mt-2 flex items-center justify-between gap-2">
                    <button type="button" data-tut-skip class="min-h-[2.75rem] rounded-xl px-3 text-[13px] font-bold text-slate-600 underline underline-offset-2 active:scale-95 dark:text-slate-300">Přeskočit</button>
                    <button type="button" data-tut-skipstep class="hidden min-h-[2.75rem] rounded-xl btn-3d bg-slate-200 px-4 text-[13px] font-black text-slate-700 active:scale-95 dark:bg-slate-700 dark:text-slate-100">Přeskočit krok</button>
                    <button type="button" data-tut-next class="hidden min-h-[2.75rem] rounded-xl btn-3d bg-brand-700 px-5 text-[14px] font-black text-white active:scale-95">Dál</button>
                </div>
            </div>`;
        doc.body.appendChild(el);
        const q = (selector) => el.querySelector(selector);
        ui = { root: el, panels: [...el.querySelectorAll('[data-tut-panel]')], cover: q('[data-tut-cover]'), ring: q('[data-tut-ring]'), group: q('[data-tut-panels]'), bubble: q('[data-tut-bubble]'), body: q('[data-tut-body]'), owl: q('[data-tut-owl]'), count: q('[data-tut-count]'), title: q('[data-tut-title]'), text: q('[data-tut-text]'), skip: q('[data-tut-skip]'), skipStep: q('[data-tut-skipstep]'), next: q('[data-tut-next]') };
        ui.skip.addEventListener('click', () => { if (state) skip(); });
        ui.next.addEventListener('click', () => {
            // Rychlé dvojité klepnutí nesmí přeskočit celý další krok
            if (!state || state.painted === null || Date.now() - state.paintedAt < 350) return;
            confirm(current());
        });
        // Otázka nebo výsledek se nenačetly: zkoušení otázky končí, pokračuje se tím, co je po něm
        ui.skipStep.addEventListener('click', () => { if (state) afterQuestion(); });
    };

    const placeBubble = (box) => {
        const height = root.innerHeight;
        const bubble = ui.bubble;
        if (!box) { bubble.style.setProperty('top', '4.75rem'); return; }
        const room = bubble.offsetHeight + 12;
        const below = height - box.bottom;
        const above = box.top;
        const top = box.card ? (height - bubble.offsetHeight) / 2 : below >= room || below >= above ? Math.min(box.bottom + 10, height - room + 4) : above - room + 2;
        bubble.style.setProperty('top', `${Math.max(8, Math.round(top))}px`);
    };

    // Jednopísmenné předložky a spojky nezůstanou na konci řádku (nezlomitelná mezera)
    const glue = (text) => String(text).replace(/(?<=^|\s)([vVkKsSzZoOuUaAiI]) /g, '$1\u00a0');
    const owl = (name) => { const wanted = `icons/topics/${name}.webp`; if (!ui.owl.src.endsWith(wanted)) ui.owl.src = wanted; };
    const fill = (step, text) => {
        const place = position(step.id, state.off);
        const card = step.mode === 'card';
        ui.count.textContent = place ? `Krok ${place.n} z ${place.total}` : '';
        ui.count.classList.toggle('hidden', !place);
        ui.title.textContent = step.title;
        ui.text.textContent = glue(text);
        ui.root.dataset.step = step.id;
        // Karta uprostřed (uvítání, nabídka prohlídky): velká sova nad textem
        ['flex-col', 'items-center', 'text-center', 'pt-2'].forEach(name => ui.body.classList.toggle(name, card));
        ui.body.classList.toggle('items-start', !card);
        ['h-28', 'w-28'].forEach(name => ui.owl.classList.toggle(name, card));
        ['h-16', 'w-16', '-my-2'].forEach(name => ui.owl.classList.toggle(name, !card));
        ['text-xl'].forEach(name => ui.title.classList.toggle(name, card));
        ui.title.classList.toggle('text-base', !card);
    };

    // Čekání na otázku nebo výsledek: ztlumení se skryje (hráč může stránku ovládat), bublina říká, na co se čeká
    const paintWaiting = (step) => {
        const long = Date.now() - state.waitSince >= WAIT_MS;
        ui.group.classList.add('hidden');
        ui.next.classList.add('hidden');
        ui.skip.classList.remove('hidden');
        ui.skip.textContent = 'Přeskočit';
        ui.skipStep.classList.toggle('hidden', !long);
        owl('sova-premysleni');
        fill(step, long ? step.waitLong : step.wait);
        placeBubble(null);
    };

    const paint = (step, hole) => {
        const card = step.mode === 'card';
        const canTry = step.id === 'end' && state.flow === 'full' && app.canPlay();
        ui.group.classList.remove('hidden');
        ui.skipStep.classList.add('hidden');
        ui.next.classList.toggle('hidden', step.id === 'choice');
        ui.next.textContent = step.next || 'Dál';
        // Závěr: vlevo místo Přeskočit nabídka zkusit otázku (jen z tlačítka Tutoriál), jinak nic
        ui.skip.textContent = canTry ? 'Zkusit otázku' : step.skip || 'Přeskočit';
        ui.skip.classList.toggle('hidden', step.id === 'end' && !canTry);
        ui.next.classList.toggle('ml-auto', ui.skip.classList.contains('hidden'));
        owl(step.owl);
        fill(step, textFor(step, { signed: app.signed(), typed: Boolean(doc.querySelector('#answer-form')) }));
        // bare = nic se neztlumí: záložka je celá vidět (klepnout do ní nejde), při odpovídání jde na otázku i sahat
        ui.panels.forEach(panel => {
            panel.classList.toggle('opacity-0', Boolean(step.bare));
            panel.classList.toggle('opacity-40', step.id === 'hint');
            panel.classList.toggle('pointer-events-auto', step.part !== 'try' || step.id === 'result');
            panel.classList.toggle('pointer-events-none', step.part === 'try' && step.id !== 'result');
        });
        const pad = 4;
        const width = root.innerWidth;
        const height = root.innerHeight;
        const box = card ? { left: 0, top: height, right: width, bottom: height }
            : { left: Math.max(0, hole.left - pad), top: Math.max(0, hole.top - pad), right: Math.min(width, hole.right + pad), bottom: Math.min(height, hole.bottom + pad) };
        const [up, down, side, other] = ui.panels;
        setBox(up, 0, 0, width, box.top);
        setBox(down, 0, box.bottom, width, height - box.bottom);
        setBox(side, 0, box.top, box.left, box.bottom - box.top);
        setBox(other, box.right, box.top, width - box.right, box.bottom - box.top);
        setBox(ui.ring, box.left, box.top, box.right - box.left, box.bottom - box.top);
        setBox(ui.cover, box.left, box.top, box.right - box.left, box.bottom - box.top);
        ui.ring.classList.toggle('hidden', card);
        ui.cover.classList.toggle('hidden', step.mode !== 'info');
        placeBubble(card ? { card: true } : box);
    };

    const persist = () => { if (state) markRunning(root.localStorage, { flow: state.flow, at: current().id, off: state.off }); };
    const hide = () => { ui.root.classList.add('hidden'); state.painted = null; state.waitSince = 0; };

    const layout = () => {
        frame = 0;
        if (!state || !ui) return;
        const step = current();
        const shown = app.tab();
        const covered = external();
        if (step.mode === 'quiet') {
            // Okno s vejcem i Hnízdo jsou za hráčem, je zase na záložce Dnes. Do té doby tutoriál na stránce vůbec není (průvodce Hnízdem
            // a okna v něm čekají, dokud je na stránce jiná vrstva)
            if (!covered && shown === 'dnes' && state.graceUntil <= Date.now()) { move(state.index + 1); return; }
            hide();
            ui.root.remove();
            return;
        }
        if (!ui.root.isConnected) doc.body.appendChild(ui.root);
        if (covered) { ui.root.classList.add('hidden'); return; }
        if (step.part !== 'try') {
            // Uvítání, nabídka a prohlídka: jen na hlavních obrazovkách, záložku kroku si tutoriál otevře sám
            if (!shown) { hide(); return; }
            // Uvítání jen tomu, kdo ještě nehrál: na novém zařízení mezitím mohl přijít postup z účtu (tutoriál končí), nebo hráč
            // zkušební otázku přece jen dohrál (pokračuje vejcem a nabídkou prohlídky)
            if (step.id === 'hello' && app.answered()) { if (state.tried) afterQuestion(); else finish('done'); return; }
            if (shown !== step.tab) { app.goTab(step.tab); refresh(); return; }
            // Co hráč na záložce Dnes nemá (Hnízdo bez vejce, dohraná Soutěž dne), se do kroků prohlídky nepočítá
            if (step.id === 'badge' && state.painted === null) {
                state.off = STEPS.filter(item => item.part === 'tour' && item.skippable && !present(item)).map(item => item.id);
                persist();
            }
        } else if (shown && state.graceUntil <= Date.now()) {
            // Uprostřed zkoušení otázky zase na hlavní obrazovce: kdo odpověděl, jde dál, bez odpovědi se začne znovu od uvítání
            if (state.flow !== 'first' || app.answered()) afterQuestion();
            else move(indexOf('hello'));
            return;
        }
        const result = plan(steps(), state.index, present);
        ui.root.classList.remove('hidden');
        if (result.index !== state.index) { state.index = result.index; persist(); }
        const now = current();
        if (now !== step && now.part === 'tour' && now.tab !== shown) { refresh(); return; }
        if (result.state === 'wait') {
            if (now.part !== 'try') { hide(); return; }
            if (state.painted !== null || !state.waitSince) { state.painted = null; state.waitSince = Date.now(); }
            root.clearTimeout(waitTimer);
            const left = WAIT_MS - (Date.now() - state.waitSince);
            if (left > 0) waitTimer = root.setTimeout(refresh, left + 50);
            paintWaiting(now);
            return;
        }
        root.clearTimeout(waitTimer);
        state.waitSince = 0;
        const hole = holeOf(now);
        const fresh = state.painted !== state.index;
        if (fresh) {
            state.painted = state.index;
            state.paintedAt = Date.now();
            state.tapped = -1;
            app.hush();
            const first = hole && hole.els[0];
            if (first && first.scrollIntoView) first.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
        paint(now, hole);
        if (fresh) { root.setTimeout(refresh, 500); root.setTimeout(refresh, 1200); }
        if (fresh) (ui.next.classList.contains('hidden') ? ui.skip : ui.next).focus({ preventScroll: true });
    };
    const refresh = () => { if (state && !frame) frame = root.requestAnimationFrame(layout); };

    const move = (index) => {
        state.index = index;
        state.painted = null;
        state.waitSince = 0;
        state.graceUntil = Date.now() + GRACE_MS;
        if (index >= steps().length) { finish('done'); return; }
        persist();
        root.setTimeout(refresh, GRACE_MS + 50);
        refresh();
    };
    // Posun o krok dál (from = krok, ze kterého se jde; opožděné či zdvojené klepnutí tak nic nepřeskočí)
    const advance = (from) => { if (state && from === state.index) move(state.index + 1); };
    // Tlačítko vpravo: podle kroku spustí otázku, nabídne vejce, nebo jen jde dál
    const confirm = (step) => {
        if (step.id === 'hello') { play(); return; }
        if (step.id === 'result') { afterQuestion(); return; }
        if (step.id === 'end') { finish('done'); return; }
        advance(state.index);
    };
    // První otázka; když dnes žádná nezbývá, pokračuje se rovnou vejcem a nabídkou prohlídky
    const play = () => {
        state.tried = true;
        move(indexOf('hint'));
        if (!app.play()) afterQuestion();
    };
    const afterQuestion = () => {
        if (state.flow !== 'first') { finish('done'); return; }
        move(indexOf('egg'));
        app.egg();
    };
    const skip = () => {
        const step = current();
        if (step.id === 'end') { state.flow = 'question'; move(0); if (!app.play()) finish('done'); return; }
        const tell = step.id !== 'result';
        finish(step.id === 'offer' || step.part === 'tour' ? 'done' : 'skipped');
        if (tell) app.toast('Tutoriál najdeš kdykoli na záložce Já úplně dole.');
    };

    const finish = (how) => {
        if (!state) return;
        markDone(root.localStorage, how);
        state = null;
        root.clearTimeout(waitTimer);
        if (observer) { observer.disconnect(); observer = null; }
        doc.removeEventListener('click', onClick, true);
        doc.removeEventListener('keydown', onKey, true);
        root.removeEventListener('resize', refresh);
        root.removeEventListener('orientationchange', refresh);
        doc.removeEventListener('scroll', refresh, true);
        doc.removeEventListener('animationend', refresh, true);
        doc.removeEventListener('transitionend', refresh, true);
        if (ui) { ui.root.remove(); ui = null; }
    };

    // Klepnutí na zvýrazněný prvek proběhne normálně (nic nezastavujeme) a po něm se jde na další krok
    const onClick = (event) => {
        if (!state || !ui || ui.root.classList.contains('hidden') || state.painted === null) return;
        const step = current();
        if (step.mode !== 'tap' || !event.target.closest || ui.root.contains(event.target)) return;
        if (state.tapped === state.index) return;
        const hole = holeOf(step);
        const hit = event.target.closest(step.hit || step.target.join(', '));
        if (!hit || !hole || !hole.els.some(el => el.contains(hit))) return;
        const from = state.index;
        state.tapped = from;
        root.setTimeout(() => { if (state && step.id === 'end') finish('done'); else advance(from); }, 0);
    };
    const onKey = (event) => {
        if (event.key !== 'Escape' || !state || !ui || ui.root.classList.contains('hidden') || external()) return;
        event.stopPropagation();
        finish('skipped');
    };

    const begin = (saved) => {
        if (state || !doc.body) return;
        const flow = saved.flow;
        state = { flow, index: Math.max(0, FLOWS[flow].indexOf(saved.at)), off: saved.off || [], painted: null, paintedAt: 0, tapped: -1, graceUntil: 0, waitSince: 0, tried: saved.at !== 'hello' };
        if (!ui) build();
        persist();
        doc.addEventListener('click', onClick, true);
        doc.addEventListener('keydown', onKey, true);
        root.addEventListener('resize', refresh);
        root.addEventListener('orientationchange', refresh);
        doc.addEventListener('scroll', refresh, true);
        // Prvky se při objevení pohybují (animace): rámeček se přeměří, až skončí
        doc.addEventListener('animationend', refresh, true);
        doc.addEventListener('transitionend', refresh, true);
        const content = doc.getElementById('app-content');
        observer = new root.MutationObserver(refresh);
        if (content) observer.observe(content, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'disabled'] });
        observer.observe(doc.body, { childList: true });
        const header = doc.getElementById('app-header');
        if (header) observer.observe(header, { attributes: true, childList: true, subtree: true, attributeFilter: ['class'] });
        refresh();
    };

    // Napojení na aplikaci, volá app.js jednou při startu
    api.setup = (deps) => { app = { ...app, ...deps }; };
    // Spuštění po zobrazení úvodu (nebo po načtení aplikace): běžící tutoriál pokračuje od uloženého kroku, nový se ukáže jen
    // tomu, kdo ještě nehrál
    api.maybeStart = () => {
        if (state || !shouldStart(root.localStorage)) return;
        const saved = parse(root.localStorage);
        if (saved) begin(saved);
        else if (app.tab() === 'dnes') begin({ flow: 'first', at: 'hello' });
    };
    // Tlačítko Tutoriál (záložka Já, Nastavení): prohlídka celé hry od začátku
    api.restart = () => {
        if (state) finish('skipped');
        begin({ flow: 'full', at: 'badge' });
    };
    api.isActive = () => Boolean(state);
    // Má okno či průvodce v Hnízdě počkat? Tutoriál běží (nebo čeká na načtení úvodu) a zrovna nemlčí: nováčka u prvního vejce
    // Hnízdem provede jeho vlastní průvodce (nest-pruvodce-ui.js)
    api.isBusy = () => (state ? current().mode !== 'quiet' : isRunning(root.localStorage));
    api.skip = () => finish('skipped');
    return api;
});
