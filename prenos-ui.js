// Převod hry na novou adresu, obrazovky a napojení (docs/sovicka/158-prevod-na-novou-adresu.md, logika prenos.js).
// - before(window): na úplném začátku app.js. Převod má vlastní stránku a hra při něm neběží, takže se úložiště nemění pod rukama. Vrátí true,
//   když stránku převodu ukázal (app.js pak skončí). Stará adresa: kód a čekání na převzetí, po převzetí „Tvoje hra je teď na mudrlant.eu“.
//   Nová adresa: kód z odkazu nebo opsaný, náhled hry, volba mezi dvěma hrami, zápis a co dál.
// - create(ctx): karta na Dnes, řádek na Já, denní nabídka, odkaz v uvítání, hlídání převzetí a přihlášení stejným účtem.
// Zapíná se v config.js (prenos.stupen: vypnuto, zkouska, vsem). Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPrenosUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const PRIMARY = 'flex w-full items-center justify-center gap-2 rounded-2xl btn-3d bg-brand-700 px-4 py-3 text-base font-black text-white disabled:opacity-50';
    const LIGHT = 'flex w-full items-center justify-center gap-2 rounded-2xl btn-3d-light bg-white px-4 py-3 text-base font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100';
    const DANGER = 'flex w-full items-center justify-center gap-2 rounded-2xl btn-3d bg-rose-700 px-4 py-3 text-base font-black text-white disabled:opacity-50';
    const QUIET = 'mx-auto min-h-[2.75rem] rounded-xl px-3 text-[14px] font-bold text-slate-600 underline decoration-slate-400 underline-offset-4 dark:text-slate-300 dark:decoration-slate-500';
    const TEXT = 'text-[15px] font-semibold leading-snug text-slate-700 dark:text-slate-200';
    const SMALL = 'text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300';
    const PANEL = 'rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800 dark:ring-slate-700/70';
    const NB = '\u00a0';
    const DAY = 86400000;

    const esc = (value) => String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
    const parse = (raw) => { try { return JSON.parse(raw); } catch (error) { return null; } };
    const plural = (n, one, few, many) => `${n.toLocaleString('cs-CZ')}${NB}${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    // Adresa pro lidi: jen jméno webu (mudrlant.eu), odtud se na /app/ přesměruje sama
    const site = (url) => url.replace(/^https?:\/\//, '').split('/')[0];
    // „dnes ve 14:05“, „zítra v 9:30“, „30. 12. ve 14:05“
    const when = (time, now = Date.now()) => {
        const date = new Date(time);
        const midnight = (value) => { const day = new Date(value); day.setHours(0, 0, 0, 0); return day.getTime(); };
        const days = Math.round((midnight(time) - midnight(now)) / DAY);
        const hour = date.getHours();
        const clock = `${[2, 3, 4, 12, 13, 14].includes(hour) || hour >= 20 ? 've' : 'v'}${NB}${hour}:${String(date.getMinutes()).padStart(2, '0')}`;
        return `${days === 0 ? 'dnes' : days === 1 ? 'zítra' : days === -1 ? 'včera' : `${date.getDate()}.${NB}${date.getMonth() + 1}.`} ${clock}`;
    };
    const lastDay = (day) => { const [y, m, d] = day.split('-').map(Number); return `${d}.${NB}${m}.${NB}${y}`; };

    // --- Prostředí ---
    const phoneOf = (win) => {
        const nav = win.navigator || {};
        const agent = String(nav.userAgent || '');
        return /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && nav.maxTouchPoints > 1) ? 'iphone' : /Android/.test(agent) ? 'android' : '';
    };
    const isIcon = (win) => Boolean((win.matchMedia && win.matchMedia('(display-mode: standalone)').matches) || (win.navigator && win.navigator.standalone === true));
    const setup = (win) => {
        const Prenos = win.MudrlantPrenos;
        if (!Prenos) return null;
        let storage = null;
        try { storage = win.localStorage; storage.getItem(Prenos.KEY); } catch (error) { return null; }
        const where = Prenos.configOf(win.MUDRLANT_CONFIG);
        const role = Prenos.roleOf(win.location.href, where);
        if (!role) return null;
        const get = (key) => { try { return storage.getItem(key); } catch (error) { return null; } };
        const on = where.stage === 'vsem' || (where.stage === 'zkouska' && (get('mudrlant.dev') === '1' || get(Prenos.TRIAL) === '1'));
        return { Prenos, storage, where, role, on };
    };
    const stateOf = ({ storage, Prenos }) => { let raw = null; try { raw = parse(storage.getItem(Prenos.KEY)); } catch (error) { raw = null; } return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; };
    // Uloží změny stavu, prázdné hodnoty se vynechají. Vrací nový stav
    const patch = (env, changes) => {
        const next = Object.fromEntries(Object.entries({ v: 1, ...stateOf(env), ...changes }).filter(([, value]) => value));
        try { env.storage.setItem(env.Prenos.KEY, JSON.stringify(next)); } catch (error) { /* bez místa se stav nezapamatuje, hra na něm nestojí */ }
        return next;
    };
    const serverOf = (win, { Prenos }) => { const config = win.MUDRLANT_CONFIG || {}; return Prenos.server({ url: config.supabaseUrl || '', key: config.supabaseAnonKey || '', fetch: win.fetch.bind(win) }); };
    const trialRuns = ({ storage }) => { try { return storage.getItem('mudrlant.dev.backup') !== null; } catch (error) { return false; } };
    const today = (win) => win.MudrlantCore.getDayKey();
    const levelOf = (win) => (xp) => win.MudrlantCore.levelProgress(xp).level;
    const summaryOf = (win, env, keys) => env.Prenos.summary(keys, { levelOf: levelOf(win) });
    const signedId = ({ storage }) => { const auth = parse(storage.getItem('mudrlant.auth')); return auth && auth.user && typeof auth.user.id === 'string' ? auth.user.id : ''; };
    const subscription = async (win) => {
        try {
            const registration = await win.navigator.serviceWorker.getRegistration();
            return registration && registration.pushManager ? await registration.pushManager.getSubscription() : null;
        } catch (error) { return null; }
    };

    // Zabalí hru na staré adrese a uloží ji pod kódem na server. Vrací { taken } nebo { until }
    const putPack = async (win, env, api, code) => {
        const { Prenos, storage } = env;
        const Sync = win.MudrlantBonusSync;
        if (Sync && Sync.makeDevice) { const raw = Prenos.named(storage.getItem(Prenos.META), Sync.makeDevice); if (raw) try { storage.setItem(Prenos.META, raw); } catch (error) { /* bez místa zůstane bez čísla */ } }
        const keys = Prenos.picked(Prenos.snapshot(storage));
        const auth = parse(storage.getItem('mudrlant.auth'));
        const push = await subscription(win);
        const info = { ...(push ? { push: 1, odber: push.endpoint } : {}), ...(auth && auth.user && auth.user.email && auth.user.id === Prenos.ownerOf(keys) ? { mail: String(auth.user.email) } : {}) };
        const { key, id } = await Prenos.derive(code);
        const answer = await api.save(id, await Prenos.seal({ v: 1, at: Date.now(), keys, info }, key));
        if (!answer.taken) patch(env, { kod: code, id, at: Date.now(), do: answer.until, otisk: Prenos.printOf(keys), ceka: 1 });
        return answer;
    };
    // Hru převzala nová adresa: stará už neposílá upozornění, ať nechodí dvakrát (řádek na serveru smaže nová adresa po přihlášení)
    const taken = (win, env) => {
        patch(env, { prevzato: Date.now(), ceka: 0, kod: '', tady: '' });
        subscription(win).then(push => (push ? push.unsubscribe() : null)).catch(() => {});
    };

    // --- Kousky obrazovek ---
    const codeHtml = (code) => `<p data-prenos-kod class="select-all rounded-xl bg-slate-100 px-2 py-2 text-center font-mono text-[22px] font-black tracking-wide text-slate-900 dark:bg-slate-900 dark:text-slate-50">${esc(code)}</p>`;
    const copyHtml = '<button type="button" data-prenos="kopirovat" class="mx-auto mt-1 flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl px-4 text-[14px] font-black text-brand-700 dark:text-cream"><i data-lucide="copy" class="h-4 w-4"></i><span>Zkopírovat kód</span></button>';
    const stepsHtml = (steps) => `<ol class="flex flex-col gap-2">${steps.map((text, index) => `<li class="flex items-start gap-2.5"><span aria-hidden="true" class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[13px] font-black text-white">${index + 1}</span><span class="min-w-0 flex-1 ${TEXT}">${text}</span></li>`).join('')}</ol>`;
    // Co hra obsahuje: úroveň, XP, dny hraní, tvorové
    const factsHtml = (sum) => [['Úroveň', sum.level.toLocaleString('cs-CZ')], ['XP', sum.xp.toLocaleString('cs-CZ')], ['Dnů hraní', sum.days.toLocaleString('cs-CZ')], ['Tvorů', sum.animals.toLocaleString('cs-CZ')]]
        .map(([label, value]) => `<div class="flex items-baseline justify-between gap-2"><dt class="${SMALL}">${label}</dt><dd class="text-[16px] font-black tabular-nums text-slate-900 dark:text-slate-50">${value}</dd></div>`).join('');
    const line = (sum) => `úroveň${NB}${sum.level}, ${sum.xp.toLocaleString('cs-CZ')}${NB}XP a${NB}${plural(sum.days, 'den', 'dny', 'dnů')} hraní`;
    // Rada s ikonou na ploše: stejná na stránce převodu i v okně hry
    const OLD_ICON = (to) => `<p class="${SMALL}">Starou ikonu potom smaž. Poznáš ji podle toho, že po otevření ukáže větu <b>Tvoje hra je teď na${NB}${esc(site(to))}</b>.</p>`;
    const deskHtml = ({ phone, prompt, code, until, to }) => {
        if (prompt) return `<p class="${TEXT}">Hru pak otevřeš jedním klepnutím jako každou jinou aplikaci.</p>${OLD_ICON(to)}`;
        if (phone === 'iphone') return `${stepsHtml([
            'Klepni na Sdílet (čtvereček se šipkou nahoru) a vyber <b>Přidat na plochu</b>.',
            ...(code ? [`Otevři hru z nové ikony a klepni na <b>Převést hru ze staré adresy</b>.<span class="mt-0.5 block text-[13px] text-slate-600 dark:text-slate-300">Ikona na iPhonu začíná s prázdnou hrou.</span>`, 'Vlož tenhle kód:'] : [])])}
            ${code ? `<div>${codeHtml(code)}${copyHtml}<p class="${SMALL} text-center">Kód platí do: ${esc(when(until))}</p></div>` : ''}${OLD_ICON(to)}`;
        return `${stepsHtml(['Klepni v prohlížeči vpravo nahoře na tři tečky.', 'Vyber <b>Přidat na plochu</b> nebo <b>Nainstalovat aplikaci</b>.'])}
            <p class="${SMALL}">Když tam ta volba není, vyber nejdřív Otevřít v${NB}Chromu.</p>${OLD_ICON(to)}`;
    };
    const copy = async (win, button, text) => {
        const label = button.querySelector('span');
        let done = false;
        try { await win.navigator.clipboard.writeText(text); done = true; } catch (error) { done = false; }
        if (!label) return;
        label.textContent = done ? 'Zkopírováno' : 'Podrž na kódu prst a zkopíruj ho';
        win.setTimeout(() => { if (label.isConnected) label.textContent = 'Zkopírovat kód'; }, 3000);
    };
    // Vysvětlení chyb: co se stalo, co se nestalo a co má hráč udělat
    const errorOf = (kind, old) => ({
        sit: ['Teď to nejde, chybí internet', 'Zkontroluj připojení a zkus to znovu. O nic se nepřišlo.'],
        chybi: ['Převod ještě není zapnutý', 'Zkus to prosím později. O nic se nepřišlo.'],
        plno: ['Zrovna převádí hru moc lidí', 'Zkus to znovu za pár hodin. Tvoje hra zůstává tady.'],
        casto: ['Tenhle kód už nejde použít', 'Klepni na Zkusit znovu, připraví se nový.'],
        velke: ['Hra je na převod moc velká', 'Zatím hraj dál tady. O nic se nepřišlo.'],
        sifra: ['Tenhle prohlížeč převod neumí', 'Aktualizuj prohlížeč nebo celý telefon a zkus to znovu. O nic se nepřišlo.'],
        stary: ['Tenhle prohlížeč převod neumí', 'Aktualizuj prohlížeč nebo celý telefon a zkus to znovu. O nic se nepřišlo.'],
        kod: ['Pod tímhle kódem nic není', 'Zkontroluj, jestli je kód opsaný přesně. Platí 48 hodin. Když je starší, vytvoř ve staré hře nový.'],
        poskozeny: ['Hra se nenačetla celá', 'Otevři starou hru, připrav převod znovu a použij nový kód. Tady se nic nezměnilo.'],
        novejsi: ['Tahle aplikace je starší než ta druhá', 'Zavři ji, otevři znovu a zkus to ještě jednou. O nic se nepřišlo.'],
        misto: ['V telefonu není dost místa', 'Uvolni místo a zkus to znovu. Hra tady i na staré adrese zůstala, jak byla.'],
        zkouska: ['Běží zkouška vývojáře', 'Nejdřív v Nastavení klepni na Vrátit můj postup. Převádí se jen skutečná hra.']
    })[kind] || ['Převod se teď nepovedl', `Zkus to znovu za chvíli. ${old ? 'O nic se nepřišlo.' : 'Na staré adrese hra zůstává.'}`];

    // --- Stránka převodu místo hry ---
    const page = (win, env) => {
        const { document: doc } = win;
        const { Prenos, storage, where, role } = env;
        const api = serverOf(win, env);
        const old = role === 'stara';
        const phone = phoneOf(win);
        let actions = {};
        let prompt = null;
        let repaint = null; // obrazovka, která se má překreslit, když prohlížeč nabídne instalaci
        const shell = doc.getElementById('app-shell');
        if (shell) { const loading = doc.getElementById('start-nacitam'); if (loading) loading.remove(); shell.classList.add('hidden'); }
        const box = doc.createElement('main');
        box.id = 'prenos';
        box.className = 'fixed inset-0 z-40 overflow-y-auto bg-slate-50 dark:bg-slate-900';
        doc.body.appendChild(box);
        const show = ({ step, art = 'sova-pozvanka', small = false, title, body = '', busy = false, on = {}, input = null }) => {
            actions = on;
            repaint = null;
            box.dataset.krok = step;
            box.innerHTML = `
                <div class="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-3 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
                    <div class="text-center">
                        <img src="icons/topics/${art}.webp" alt="" draggable="false" class="${busy ? 'bob ' : ''}mx-auto ${small ? 'h-16 w-16 short:h-14 short:w-14' : 'h-28 w-28 short:h-20 short:w-20'} object-contain drop-shadow-lg">
                        <h1 id="prenos-nadpis" tabindex="-1" class="mt-1 text-[22px] font-black leading-tight text-slate-800 outline-none dark:text-slate-50">${title}</h1>
                    </div>
                    ${body}
                </div>`;
            box.setAttribute('aria-labelledby', 'prenos-nadpis');
            box.querySelectorAll('i[data-lucide]').forEach(icon => paintIcon(win, icon));
            box.scrollTop = 0;
            const target = input ? box.querySelector(input) : box.querySelector('h1');
            if (target) target.focus({ preventScroll: true });
        };
        box.addEventListener('click', (event) => {
            const button = event.target.closest('[data-prenos]');
            if (!button || button.disabled) return;
            const run = actions[button.dataset.prenos];
            if (run) run(button);
        });
        box.addEventListener('submit', (event) => { event.preventDefault(); if (actions.odeslat) actions.odeslat(); });
        const p = (text, cls = TEXT) => `<p class="${cls} text-center">${text}</p>`;
        const button = (action, text, cls = PRIMARY, icon = '') => `<button type="button" data-prenos="${action}" class="${cls}">${icon ? `<i data-lucide="${icon}" class="h-5 w-5"></i> ` : ''}${text}</button>`;
        const buttons = (...list) => `<div class="flex flex-col gap-2">${list.filter(Boolean).join('')}</div>`;
        const busy = (step, title, text) => show({ step, art: 'sova-ceka', busy: true, title, body: `<div role="status">${p(text)}</div>` });
        const forget = () => { try { win.sessionStorage.removeItem(Prenos.TICKET); } catch (error) { /* bez úložiště nic nezůstalo */ } };
        // Pryč ze stránky převodu do hry (kód z odkazu se zapomene, jinak by se po načtení hledal znovu)
        const play = () => { forget(); win.location.reload(); };
        const fail = (error, again) => {
            const kind = error && error.kind;
            if (!kind && win.console) win.console.error(error);
            const [title, text] = errorOf(kind, old);
            show({ step: `chyba-${kind || 'jina'}`, art: kind === 'sit' ? 'sova-bez-signalu' : 'sova-smutek', title, body: `<div role="alert">${p(text)}</div>${buttons(again && kind !== 'zkouska' && button('znovu', 'Zkusit znovu'), button('zpet', 'Zpět do hry', again && kind !== 'zkouska' ? LIGHT : PRIMARY))}`, on: { znovu: again, zpet: play } });
        };

        // --- Stará adresa ---
        let watching = 0;
        const stopWatch = () => { watching++; };
        // Hlídá, jestli si nová adresa hru převzala (každé 4 s a hned po návratu do okna)
        const watch = (id) => {
            const mine = ++watching;
            const ask = async () => {
                if (mine !== watching) return;
                if (doc.visibilityState !== 'hidden') {
                    let state = null;
                    try { state = await api.state(id); } catch (error) { state = undefined; }
                    if (mine !== watching) return;
                    if (state && state.taken) { taken(win, env); done(true); return; }
                    if (state === null || (state && !state.valid)) { stopWatch(); patch(env, { ceka: 0, kod: '' }); expired(); return; }
                }
                win.setTimeout(ask, 4000);
            };
            win.setTimeout(ask, 1500);
        };
        const expired = () => show({ step: 'vyprselo', art: 'sova-ceka', title: 'Kód už neplatí', body: `${p('Platí 48 hodin. Hra zůstává tady, stačí vytvořit nový kód.')}${buttons(button('znovu', 'Vytvořit nový kód'), button('zpet', 'Zpět do hry', LIGHT))}`, on: { znovu: () => prepare(true), zpet: play } });
        const ready = (code, until) => {
            const pretty = Prenos.formatCode(code);
            const link = Prenos.linkTo(where.to, code);
            const wait = `<p role="status" class="flex items-center justify-center gap-1.5 ${SMALL}"><i data-lucide="hourglass" class="h-4 w-4 shrink-0"></i> Čekám, až hru na nové adrese převezmeš</p>`;
            const secret = `<p class="${SMALL} text-center">Kód platí do: ${esc(when(until))}. Nikomu ho nedávej, otevírá tvoji hru.</p>`;
            const on = { kopirovat: (el) => copy(win, el, pretty), zpet: play };
            const icon = isIcon(win);
            if (phone === 'iphone') {
                show({ step: 'kod', small: true, title: 'Hra je připravená', on, body: `
                    <div class="${PANEL}">${codeHtml(pretty)}${copyHtml}</div>
                    ${stepsHtml(['Zkopíruj si kód.', icon ? `Otevři Safari a napiš do adresy <b>${esc(site(where.to))}</b>.` : `V${NB}Safari otevři <a href="${esc(where.to)}" class="font-black text-brand-700 underline underline-offset-2 dark:text-cream">${esc(site(where.to))}</a>.`,
                        `Klepni na Sdílet a vyber <b>Přidat na plochu</b>.`, `Otevři hru z${NB}nové ikony, klepni na <b>Převést hru ze staré adresy</b> a kód vlož.`])}
                    ${secret}${wait}${buttons(button('zpet', 'Zpět do hry', LIGHT))}` });
            } else {
                show({ step: 'kod', small: true, title: 'Hra je připravená', on, body: `
                    ${p(`Klepni na tlačítko. Hra se otevře na nové adrese a${NB}tam ji potvrdíš.`)}
                    <a href="${esc(link)}" target="_blank" rel="noopener" data-prenos-odkaz class="${PRIMARY}"><i data-lucide="external-link" class="h-5 w-5"></i> Otevřít ${esc(site(where.to))}</a>
                    <div class="${PANEL}"><p class="${SMALL} mb-2 text-center">Kdyby si nová adresa řekla o${NB}kód, napiš tam tenhle:</p>${codeHtml(pretty)}${copyHtml}</div>
                    ${secret}${wait}${buttons(button('zpet', 'Zpět do hry', LIGHT))}` });
            }
            watch(stateOf(env).id);
        };
        // Připraví převod. fresh = nový kód, jinak se do platného kódu uloží dnešní stav
        const prepare = async (fresh = false) => {
            stopWatch();
            if (trialRuns(env)) { fail({ kind: 'zkouska' }); return; }
            busy('baleni', 'Připravuji tvoji hru', 'Trvá to jen chvilku. Nech aplikaci otevřenou.');
            try {
                const state = stateOf(env);
                const keep = !fresh && state.ceka && state.kod && state.do > Date.now() + 3600000;
                let code = keep ? state.kod : Prenos.newCode();
                let answer = null;
                try { answer = await putPack(win, env, api, code); } catch (error) { if (error.kind !== 'casto') throw error; code = Prenos.newCode(); answer = await putPack(win, env, api, code); }
                if (answer.taken) { taken(win, env); done(true); return; }
                ready(code, answer.until);
            } catch (error) { fail(error, () => prepare(fresh)); }
        };
        // Hru už má nová adresa
        const done = (now = false) => {
            stopWatch();
            const signed = Boolean(signedId(env));
            show({ step: 'prevzato', art: now ? 'sova-oslava' : 'sova-radost', title: `Tvoje hra je teď na${NB}${esc(site(where.to))}`, body: `
                ${p(phone === 'iphone' ? `Otevírej ji z${NB}nové ikony na ploše. Starou ikonu můžeš smazat.` : `Hraj tam, máš tam všechno. Tahle stará adresa se časem vypne a${NB}starou ikonu můžeš smazat.`)}
                ${buttons(phone === 'iphone' && isIcon(win) ? '' : `<a href="${esc(where.to)}" data-prenos-odkaz class="${PRIMARY}"><i data-lucide="arrow-right" class="h-5 w-5"></i> Otevřít hru</a>`, button('znovu', 'Převést znovu', LIGHT))}
                <div class="mt-1 border-t border-slate-200 pt-3 text-center dark:border-slate-700"><p class="${SMALL}">${signed ? `Hraj jen na jedné adrese, ať se ti hra nerozdělí.` : `Co zahraješ tady, se na novou adresu samo nepřenese.`}</p>${button('tady', 'Hrát dnes ještě tady', QUIET)}</div>`,
            on: { znovu: () => prepare(true), tady: () => { patch(env, { tady: today(win) }); play(); } } });
        };

        // --- Nová adresa ---
        const enter = (typed = '', message = '') => {
            show({ step: 'zadat', art: 'sova-pozvanka', small: true, title: 'Převést hru ze staré adresy', input: '#prenos-kod', body: `
                ${p('Napiš nebo vlož kód, který ti ukázala stará hra.')}
                <form class="flex flex-col gap-2" novalidate>
                    <label for="prenos-kod" class="sr-only">Kód ze staré hry</label>
                    <input id="prenos-kod" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="200" placeholder="XXXX-XXXX-XXXX" value="${esc(typed)}" aria-describedby="prenos-zprava" class="w-full rounded-2xl border-2 border-slate-300 bg-white px-3 py-3 text-center font-mono text-[20px] font-black uppercase tracking-wide text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-50 dark:placeholder:text-slate-500">
                    <p id="prenos-zprava" role="alert" class="min-h-[1.25rem] text-center text-[14px] font-bold text-rose-700 dark:text-rose-400">${esc(message)}</p>
                    <button type="submit" class="${PRIMARY}">Najít moji hru</button>
                    ${button('zpet', 'Zpět', LIGHT)}
                </form>
                <div class="${PANEL}"><p class="${SMALL}"><b>Kde kód najdu?</b> Otevři hru na staré adrese, dole klepni na Já a${NB}pak na Převést hru na${NB}${esc(site(where.to))}.</p></div>`,
            on: { zpet: play, odeslat: () => {
                const field = box.querySelector('#prenos-kod');
                const read = Prenos.readCode(field.value);
                if (read.code) { field.blur(); find(read.code); return; }
                say(read, true);
                field.focus();
            } } });
            const say = (read, all) => { box.querySelector('#prenos-zprava').textContent = read.code ? '' : codeError(read, all); };
            box.querySelector('#prenos-kod').addEventListener('input', (event) => say(Prenos.readCode(event.target.value), false));
        };
        const codeError = ({ error, char, left }, all) => (error === 'znak' ? `Znak ${char} v${NB}kódu nikdy není. Podívej se ještě jednou.`
            : error === 'delka' && left < 0 ? 'Kód má jen 12 znaků, tady jich je víc.'
                : !all ? '' : error === 'delka' ? `Kód má 12 znaků, chybí ještě ${plural(left, 'znak', 'znaky', 'znaků')}.` : 'Nejdřív napiš kód.');
        const find = async (code) => {
            if (trialRuns(env)) { forget(); fail({ kind: 'zkouska' }); return; }
            try { win.sessionStorage.setItem(Prenos.TICKET, code); } catch (error) { /* po obnovení stránky se kód zadá znovu */ }
            busy('hledam', 'Hledám tvoji hru', 'Trvá to jen chvilku. Nech aplikaci otevřenou.');
            try {
                const { key, id } = await Prenos.derive(code);
                const found = await api.load(id);
                if (!found) { forget(); lost(code); return; }
                const content = await Prenos.open(found.pack, key);
                const here = Prenos.picked(Prenos.snapshot(storage));
                const game = { code, key, id, found, content, sum: summaryOf(win, env, content.keys), mine: Prenos.used(here) ? summaryOf(win, env, here) : null };
                const state = stateOf(env);
                if (state.prijato && state.id === id && game.mine) again(game, state);
                else if (game.mine) choose(game);
                else preview(game);
            } catch (error) { fail(error, () => find(code)); }
        };
        const lost = (code) => { const [title, text] = errorOf('kod'); show({ step: 'chyba-kod', art: 'sova-dalekohled', title, body: `<div role="alert">${p(text)}</div>${buttons(button('opravit', 'Opravit kód'), button('zpet', 'Zpět do hry', LIGHT))}`, on: { opravit: () => enter(Prenos.formatCode(code)), zpet: play } }); };
        const ownerText = (sum) => (sum.uid ? `Patří účtu${sum.name ? ` ${esc(sum.name)}` : ''}.` : 'Hraje se bez účtu.');
        const card = (sum, { title, extra = '', attr = '' }) => `<div ${attr} class="${PANEL} min-w-0 flex-1"><h2 class="mb-1 text-[14px] font-black leading-tight text-brand-700 dark:text-cream">${title}</h2><dl>${factsHtml(sum)}</dl>${extra}</div>`;
        // Komu se hra připíše, když je tu někdo přihlášený
        const accountNote = ({ sum }) => {
            const signed = signedId(env);
            if (!signed || signed === sum.uid) return '';
            return p(sum.uid ? 'Teď tu máš přihlášený jiný účet. Převod ho odhlásí.' : 'Hra se připíše k účtu, který tu máš přihlášený.', `${SMALL}`);
        };
        const othersNote = ({ sum }) => (sum.others ? p(`Převede se i odložená hra: ${plural(sum.others, 'další hráč', 'další hráči', 'dalších hráčů')} z tohohle telefonu.`, SMALL) : '');
        const preview = (game) => {
            const { sum, content } = game;
            show({ step: 'nahled', art: 'sova-radost', small: true, title: 'Je tohle tvoje hra?', body: `
                <div class="flex">${card(sum, { title: ownerText(sum), attr: 'data-prenos-hra="stara"', extra: `<p class="${SMALL} mt-1.5">Uložená ${esc(when(content.at))}${sum.last ? `, naposledy hraná ${lastDay(sum.last)}` : ''}.</p>` })}</div>
                ${othersNote(game)}${accountNote(game)}
                ${buttons(button('prevest', 'Ano, převést ji sem'), button('zpet', 'Ne, zpět', LIGHT))}`, on: { prevest: () => take(game), zpet: play } });
        };
        // Na nové adrese už se hrálo: obě hry vedle sebe, přepis až po druhém potvrzení
        const choose = (game) => {
            const { sum, mine } = game;
            show({ step: 'volba', art: 'sova-premysleni', small: true, title: 'Kterou hru si necháš?', body: `
                ${p(`Na${NB}${esc(site(where.to))} už se hrálo. Zůstat může jen jedna hra.`)}
                <div class="flex gap-2">${card(sum, { title: 'Ze staré adresy', attr: 'data-prenos-hra="stara"', extra: `<p class="${SMALL} mt-1.5">${ownerText(sum)}</p>` })}${card(mine, { title: `Z${NB}${esc(site(where.to))}`, attr: 'data-prenos-hra="nova"', extra: `<p class="${SMALL} mt-1.5">${ownerText(mine)}</p>` })}</div>
                ${othersNote(game)}${accountNote(game)}
                ${buttons(button('stara', 'Nechat hru ze staré adresy'), button('nova', `Nechat hru z${NB}${esc(site(where.to))}`, LIGHT))}`, on: { stara: () => confirm(game, () => choose(game)), nova: play } });
        };
        const again = (game, state) => show({ step: 'uz', art: 'sova-radost', title: 'Tuhle hru už tady máš', body: `
            ${p(`Převedla se ${esc(when(state.prijato))}. Klidně hraj dál.`)}
            ${buttons(button('hrat', 'Otevřít hru'), button('znovu', 'Převést ji znovu', LIGHT))}`, on: { hrat: play, znovu: () => confirm(game, () => again(game, state)) } });
        const confirm = (game, back) => {
            const { sum, mine } = game;
            show({ step: 'potvrdit', art: 'sova-premysleni', title: `Smazat hru z${NB}${esc(site(where.to))}?`, body: `
                <div role="alert" class="${PANEL}"><p class="${TEXT}"><b>Smaže se:</b> ${line(mine)}${mine.others ? `, i${NB}s${NB}odloženou hrou dalších hráčů` : ''}. Nejde to vrátit.</p>
                <p class="${TEXT} mt-2"><b>Místo ní tu bude:</b> ${line(sum)}.</p></div>
                ${buttons(button('smazat', 'Smazat ji a převést', DANGER), button('zpet', 'Zpět', LIGHT))}`, on: { smazat: () => take(game), zpet: back } });
        };
        const take = async ({ code, key, id, found, content, sum }) => {
            busy('zapis', 'Převádím tvoji hru', 'Nezavírej aplikaci, hned to bude.');
            const { info } = content;
            const text = (value) => (typeof value === 'string' ? value.slice(0, 1000) : '');
            const state = Object.fromEntries(Object.entries({ v: 1, prijato: Date.now(), id, potvrdit: 1, uid: sum.uid, jmeno: sum.name, mail: sum.uid ? text(info.mail) : '', push: info.push ? 1 : 0, odber: sum.uid ? text(info.odber) : '',
                ...(phone === 'iphone' && !isIcon(win) ? { kod: code, do: found.until } : {}) }).filter(([, value]) => value));
            try { await Prenos.take(storage, { pack: found.pack, key, state }); } catch (error) { fail(error, () => find(code)); return; }
            forget();
            api.confirm(id).then(() => patch(env, { potvrdit: 0 })).catch(() => {}); // jinak to dokončí hra (create)
            finished(sum);
        };
        // Převod je hotový: co se přeneslo a co zbývá
        const finished = (sum) => {
            const state = stateOf(env);
            const icon = isIcon(win);
            // V Safari na iPhonu se přihlašuje až v ikoně na ploše, ta má hru i přihlášení zvlášť
            const login = Boolean(state.uid) && signedId(env) !== state.uid && !(phone === 'iphone' && !icon);
            const last = () => icon || (!phone && !prompt);
            show({ step: 'hotovo', art: 'sova-oslava', title: 'Hotovo, hra je tady', body: `
                <div class="flex">${card(sum, { title: 'Převedlo se všechno', attr: 'data-prenos-hra="stara"' })}</div>
                ${login ? `<div data-prenos-ucet class="rounded-2xl bg-gold-400/20 p-3 ring-1 ring-gold-500/60"><p class="${TEXT}"><b>Ještě se přihlas</b> ${accountName(state)}. Hra se pak dál ukládá do účtu.</p></div>` : ''}
                ${icon ? p('Starou ikonu z plochy už můžeš smazat.', SMALL) : ''}
                ${login ? buttons(button('prihlasit', 'Přihlásit se přes Google', PRIMARY, 'log-in'), button('dal', 'Teď ne', LIGHT)) : buttons(button('dal', last() ? 'Začít hrát' : 'Dál'))}`,
            on: { prihlasit: () => win.MudrlantAuth.login(), dal: () => (last() ? play() : desk()) } });
        };
        const desk = () => {
            const state = stateOf(env);
            const paint = () => {
                if (!prompt && !phone) { play(); return; }
                show({ step: 'plocha', art: 'sova-tip', small: true, title: 'Přidej si hru na plochu', body: `
                    <div class="flex flex-col gap-3">${deskHtml({ phone, prompt, code: state.kod ? Prenos.formatCode(state.kod) : '', until: state.do, to: where.to })}</div>
                    ${buttons(prompt && button('pridat', 'Přidat na plochu', PRIMARY, 'plus'), button('hrat', phone === 'iphone' && state.kod ? 'Hrát zatím tady v prohlížeči' : 'Začít hrát', prompt || (phone === 'iphone' && state.kod) ? LIGHT : PRIMARY))}`,
                on: { kopirovat: (el) => copy(win, el, Prenos.formatCode(state.kod)), hrat: () => { patch(env, { plocha: 1 }); play(); }, pridat: async () => {
                    const event = prompt;
                    prompt = null;
                    try { await event.prompt(); const { outcome } = await event.userChoice; if (outcome === 'accepted') { patch(env, { plocha: 1 }); installed(); return; } } catch (error) { /* prohlížeč instalaci odmítl, zůstane návod */ }
                    paint();
                } } });
                repaint = paint;
            };
            paint();
        };
        const installed = () => show({ step: 'na-plose', art: 'sova-oslava', title: 'Hra je na ploše', body: `${p('Příště ji otevři z nové ikony.')}<div class="text-center">${OLD_ICON(where.to)}</div>${buttons(button('hrat', 'Začít hrát'))}`, on: { hrat: play } });
        win.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); prompt = event; if (repaint) repaint(); });
        // Zápis přerušený zavřením aplikace se dokončí
        const resume = async () => {
            busy('zapis', 'Dokončuji převod hry', 'Nezavírej aplikaci, hned to bude.');
            try {
                const content = await Prenos.resume(storage);
                const state = stateOf(env);
                if (state.id) api.confirm(state.id).then(() => patch(env, { potvrdit: 0 })).catch(() => {});
                finished(summaryOf(win, env, content.keys));
            } catch (error) { fail(error); }
        };
        return { prepare, done, enter, find, resume, box };
    };
    const accountName = ({ jmeno, mail }) => (jmeno || mail ? `účtem <b class="wrap-anywhere">${esc(jmeno || mail)}</b>${jmeno && mail ? ` <span class="wrap-anywhere">(${esc(mail)})</span>` : ''}` : 'stejným účtem jako na staré adrese');
    // Ikona z icons.js (hra při převodu neběží, takže renderIcons z app.js není)
    const paintIcon = (win, icon) => {
        const node = (win.MUDRLANT_ICONS || {})[icon.dataset.lucide];
        if (!node) return;
        const NS = 'http://www.w3.org/2000/svg';
        const svg = win.document.createElementNS(NS, 'svg');
        for (const [name, value] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: icon.className })) svg.setAttribute(name, value);
        for (const [tag, attributes] of node) { const child = win.document.createElementNS(NS, tag); for (const [name, value] of Object.entries(attributes)) child.setAttribute(name, value); svg.appendChild(child); }
        icon.replaceWith(svg);
    };

    const before = (win) => {
        const env = setup(win);
        if (!env) return false;
        const { Prenos, storage, where, role } = env;
        const { location, history } = win;
        const clean = (search = location.search) => { try { history.replaceState(history.state, '', location.pathname + search); } catch (error) { /* adresa zůstane */ } };
        // Kód z adresy hned zmizí, ať nezůstane v historii, na snímku obrazovky ani v hlášení chyb
        const hash = Prenos.readHash(location.hash);
        if (hash) clean();
        // ?prevod=zkouska: vyzkoušení na skutečném telefonu bez vývojářského režimu
        const params = new win.URLSearchParams(location.search);
        if (params.has('prevod')) {
            if (params.get('prevod') === 'zkouska' && where.stage === 'zkouska') { try { storage.setItem(Prenos.TRIAL, '1'); env.on = true; } catch (error) { /* bez úložiště není co zkoušet */ } }
            params.delete('prevod');
            clean(String(params) ? `?${params}` : '');
        }
        if (role === 'nova' && Prenos.pending(storage)) { page(win, env).resume(); return true; }
        if (where.stage === 'vypnuto') return false;
        const state = stateOf(env);
        if (role === 'nova') {
            let ticket = '';
            try { ticket = win.sessionStorage.getItem(Prenos.TICKET) || ''; } catch (error) { ticket = ''; }
            const read = hash || (ticket ? Prenos.readCode(ticket) : null);
            if (!read) return false;
            const screen = page(win, env);
            if (read.code) screen.find(read.code);
            else screen.enter();
            return true;
        }
        if (state.prevzato) {
            // Výzva, pozvánka nebo klepnutí na upozornění: převedený hráč pokračuje rovnou na nové adrese. Kdo dnes hraje tady, jen s pozvánkou
            const here = state.tady === today(win);
            const next = Prenos.forward(location.search, where.to);
            if (next && !(here && !['vyzva', 'skupina', 'dobyvani', 'pritel'].some(name => params.has(name)))) { location.replace(next); return true; }
            if (here && !hash) return false;
            page(win, env).done();
            return true;
        }
        if (hash && env.on) { page(win, env).prepare(); return true; }
        return false;
    };

    // --- Napojení na hru ---
    // ctx: showDialog, closeDialog, showToast, user() = přihlášený hráč, calm() = nic jiného neběží, flush() = odeslat, co čeká do účtu,
    // paint() = překreslit Dnes a Já, uiArt, offerPush(), dropPush(adresa odběru), logout()
    const create = (ctx) => {
        const win = ctx.win;
        const env = setup(win);
        if (!env) return null;
        const { Prenos, storage, where, role } = env;
        const old = role === 'stara';
        const icon = isIcon(win);
        // Do ikony na ploše se parametr z adresy nedostane, takže ve zkoušce na nové adrese stačí, že hra běží z ikony
        const on = env.on || (!old && where.stage === 'zkouska' && icon);
        const api = serverOf(win, env);
        const state = () => stateOf(env);
        const to = site(where.to);
        let ready = false; // databáze převod umí
        let prompt = null;
        const later = (work, ms) => win.setTimeout(work, ms);
        // Počká na klid ve hře (nejdéle 3 minuty, pak až při dalším otevření)
        const whenCalm = (work) => {
            const until = Date.now() + 180000;
            const attempt = () => { if (ctx.calm()) work(); else if (Date.now() < until) later(attempt, 2000); };
            later(attempt, 1200);
        };
        let some = false; // jednou zjištěná hra už nezmizí, celé úložiště se nečte při každém překreslení
        const played = () => { some = some || Prenos.used(Prenos.picked(Prenos.snapshot(storage))); return some; };
        const go = () => { try { win.history.replaceState(win.history.state, '', win.location.pathname + win.location.search + Prenos.HASH); } catch (error) { win.location.hash = Prenos.HASH; } win.location.reload(); };
        // Zavřené okno se ještě vrací v historii prohlížeče (app.js), hned odeslaný přechod na jinou adresu by tím zrušilo
        const settled = () => new Promise(resolve => later(resolve, 300));
        // Otevře stránku převodu. Na staré adrese se nejdřív odešle, co čeká do účtu
        const open = async () => {
            await settled();
            if (old && !played()) { win.location.assign(where.to); return; }
            if (old) { ctx.showToast('Ukládám hru'); await Promise.race([Promise.resolve(ctx.flush()).catch(() => {}), new Promise(resolve => later(resolve, 4000))]); }
            go();
        };
        const offers = () => on && ready && (old || !state().prijato || icon);
        const row = () => {
            if (!offers()) return null;
            if (old && !played()) return { title: `Otevřít ${esc(to)}`, text: 'Hra se stěhuje na novou adresu' };
            return old ? { title: `Převést hru na${NB}${esc(to)}`, text: state().ceka ? 'Kód je připravený, čeká na novou adresu' : 'Hra se stěhuje na novou adresu' } : { title: 'Převést hru ze staré adresy', text: 'Kód ti ukáže stará hra na záložce Já' };
        };
        // Převedený hráč se ještě nepřihlásil účtem, kterému hra patří
        const waitsForLogin = () => { const { prijato, uid } = state(); return !old && Boolean(prijato && uid); };
        // Stará adresa: velká zlatá karta s tlačítkem přes celou šířku (přání uživatele 30. 12. 2026, ať si jí všimne každý hráč)
        const bigCard = ({ text, cta }) => `
            <button type="button" id="prenos-karta" data-action="prenos" class="prenos-velka">
                <span class="flex items-center gap-3">${ctx.uiArt('sova-pozvanka', 'h-16 w-16 shrink-0 short:h-12 short:w-12')}<span class="min-w-0 flex-1 text-left"><span class="block text-[20px] font-black leading-tight short:text-[18px]">Hra se stěhuje</span><span class="sr-only">: </span><span class="block text-[15px] font-semibold leading-snug">${text}</span></span></span>
                <span class="prenos-velka-tlacitko"><span>${cta}</span><i data-lucide="arrow-right" class="h-5 w-5"></i></span>
            </button>`;
        // Stálá karta nahoře na Dnes (dnes-ui.js notice), null = nic
        const card = () => {
            const base = { id: 'prenos-karta', attrs: 'data-action="prenos"', art: 'sova-pozvanka', gold: true };
            if (old) return offers() ? { html: bigCard(played() ? { text: `Převeď si ji na${NB}<b>${esc(to)}</b>`, cta: 'Převést hru' } : { text: `Začni rovnou na${NB}<b>${esc(to)}</b>`, cta: 'Otevřít novou adresu' }) } : null;
            const { jmeno, jiny } = state();
            // Kdo si vybral zůstat v jiném účtu, toho karta dál neruší. Po odhlášení se zase ukáže
            if (!waitsForLogin() || (jiny && ctx.user() && ctx.user().id === jiny)) return null;
            return { ...base, title: 'Přihlas se', text: jmeno ? `Převedená hra patří účtu ${esc(jmeno)}` : 'Převedená hra se pak ukládá do účtu', cta: 'Přihlásit', icon: 'log-in' };
        };
        const lead = (art, html) => `<div class="flex items-center gap-3">${ctx.uiArt(art, 'h-20 w-20 -my-1')}<p class="min-w-0 ${TEXT}">${html}</p></div>`;
        const offerWindow = () => {
            patch(env, { okno: today(win) });
            const fresh = !played();
            ctx.showDialog('Mudrlant se stěhuje', `<div id="prenos-nabidka" class="flex flex-col gap-3">
                ${lead('sova-pozvanka', fresh ? `Nová adresa je <b>${esc(to)}</b>. Začni hrát rovnou tam, tahle stará se časem vypne.` : `Nová adresa je <b>${esc(to)}</b>. Tvoje hra se tam sama nepřenese, převeď si ji. Trvá to chvilku a${NB}o${NB}nic nepřijdeš.`)}
                <button type="button" data-prenos-ano data-autofocus class="${PRIMARY}">${fresh ? `Otevřít ${esc(to)}` : 'Převést hru'}</button>
                <button type="button" data-close class="${LIGHT}">Teď ne</button>
                <p class="${SMALL} text-center">Kdykoli později to najdeš na záložce Já.</p></div>`, { onClick: (event) => { if (event.target.closest('[data-prenos-ano]')) { ctx.closeDialog(); open(); } } });
        };
        const loginWindow = () => {
            const user = ctx.user();
            const info = state();
            ctx.showDialog(user ? 'Tohle je jiný účet' : 'Přihlas se stejným účtem', `<div id="prenos-prihlaseni" class="flex flex-col gap-3">
                ${lead(user ? 'sova-premysleni' : 'sova-vitej', user ? `Převedená hra patří jinému účtu. Je uložená v${NB}telefonu a${NB}ukáže se, až se přihlásíš ${accountName(info)}.` : `Převedená hra patří účtu, proto se přihlas ${accountName(info)}. Hra se pak dál ukládá do účtu.`)}
                <button type="button" data-prenos-login data-autofocus class="${PRIMARY}">${user ? 'Odhlásit se a změnit účet' : 'Přihlásit se přes Google'}</button>
                <button type="button" ${user ? 'data-prenos-zustat' : 'data-close'} class="${LIGHT}">${user ? 'Zůstat v tomhle účtu' : 'Teď ne'}</button></div>`, { onClick: (event) => {
                if (event.target.closest('[data-prenos-zustat]')) { patch(env, { jiny: user.id }); ctx.closeDialog(); ctx.paint(); return; }
                if (!event.target.closest('[data-prenos-login]')) return;
                ctx.closeDialog();
                Promise.all([settled(), user ? ctx.logout() : null]).then(() => win.MudrlantAuth.login());
            } });
        };
        const deskWindow = () => {
            const phone = phoneOf(win);
            if (icon || (!phone && !prompt)) return false;
            patch(env, { plocha: 1 });
            ctx.showDialog('Přidej si hru na plochu', `<div id="prenos-plocha" class="flex flex-col gap-3">${deskHtml({ phone, prompt, code: '', to: where.to })}
                ${prompt ? `<button type="button" data-prenos-pridat data-autofocus class="${PRIMARY}">Přidat na plochu</button>` : ''}<button type="button" data-close class="${prompt ? LIGHT : PRIMARY}">${prompt ? 'Teď ne' : 'Rozumím'}</button></div>`, { onClick: (event) => {
                if (!event.target.closest('[data-prenos-pridat]') || !prompt) return;
                const ask = prompt;
                prompt = null;
                ctx.closeDialog();
                ask.prompt().catch(() => {});
            } });
            return true;
        };
        const action = () => { if (waitsForLogin()) loginWindow(); else open(); };

        // Stará adresa: čekající balík. Převzatý → obrazovka místo hry, nepřevzatý se po hraní doplní, ať nová adresa dostane dnešní stav
        const checkTaken = async () => {
            const { ceka, id, kod } = state();
            if (!ceka || !id) return false;
            let answer = null;
            try { answer = await api.state(id); } catch (error) { return false; }
            if (answer && answer.taken) { taken(win, env); whenCalm(() => win.location.reload()); return true; }
            if (!answer || !answer.valid) { patch(env, { ceka: 0, kod: '' }); ctx.paint(); return true; }
            return !kod;
        };
        const refresh = async () => {
            const { ceka, kod, otisk } = state();
            if (!ceka || !kod || trialRuns(env) || win.document.visibilityState === 'hidden') return;
            if (Prenos.printOf(Prenos.picked(Prenos.snapshot(storage))) === otisk) return;
            try { const answer = await putPack(win, env, api, kod); if (answer.taken) checkTaken(); } catch (error) { /* balík na serveru zůstane, jak byl */ }
        };
        const checkReady = async () => { if (ready || !on) return; try { ready = await api.ready(); } catch (error) { return; } if (ready) { ctx.paint(); if (old && where.stage === 'vsem' && state().okno !== today(win) && !state().ceka) whenCalm(offerWindow); } };
        // Nová adresa: server se dozví o převzetí, i když to napoprvé nevyšlo
        const confirm = async () => {
            const { potvrdit, id } = state();
            if (!potvrdit || !id) return;
            try { await api.confirm(id); patch(env, { potvrdit: 0 }); } catch (error) { later(confirm, 60000); }
        };
        // Po změně přihlášení: správný účet = zbytek převodu (starý odběr upozornění pryč, plocha, upozornění), jiný účet = vysvětlení
        let told = '';
        const account = () => {
            if (!waitsForLogin()) return;
            const user = ctx.user();
            if (!user) return;
            const { uid, push, odber, plocha, jiny } = state();
            if (user.id !== uid) { if (told !== user.id && jiny !== user.id) { told = user.id; whenCalm(() => { if (ctx.user() && ctx.user().id === user.id && waitsForLogin()) loginWindow(); }); } return; }
            patch(env, { uid: '', jmeno: '', mail: '', odber: '', push: 0, jiny: '' });
            if (odber) Promise.resolve(ctx.dropPush(odber)).catch(() => {});
            ctx.paint();
            whenCalm(() => {
                if (!plocha && deskWindow()) { if (push) whenCalm(() => ctx.offerPush()); return; }
                if (push) ctx.offerPush();
            });
        };
        const start = () => {
            const { document: doc } = win;
            if (old) {
                if (where.stage === 'vypnuto') return;
                checkTaken().then(over => { if (!over) { later(refresh, 20000); win.setInterval(refresh, 300000); } });
                doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'visible') { checkTaken(); checkReady(); } });
            } else {
                const now = state();
                if (now.do && now.do < Date.now()) patch(env, { kod: '', do: 0 });
                win.addEventListener('beforeinstallprompt', (event) => { if (state().prijato && !state().plocha) { event.preventDefault(); prompt = event; } });
                // Hru převzala jiná karta prohlížeče: tahle má v paměti tu starou, proto se načte znovu
                win.addEventListener('storage', (event) => { if (event.key !== Prenos.KEY || !event.newValue) return; const next = parse(event.newValue); if (next && next.prijato && next.prijato !== now.prijato) win.location.reload(); });
                confirm();
            }
            checkReady();
        };
        // Uvítání nového hráče na nové adrese: kdo hrál na staré, tam nesmí začít znovu
        const welcome = () => (on && !old ? `<button type="button" data-action="prenos" id="prenos-uvitani" class="mt-1 min-h-[2.75rem] rounded-xl px-3 text-sm font-black text-brand-700 underline underline-offset-4 dark:text-cream">Převést hru ze staré adresy</button>` : '');
        return { row, card, welcome, start, account, action, open };
    };
    return { before, create, when, phoneOf, errorOf };
});
