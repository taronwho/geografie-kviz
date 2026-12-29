// Karetní duel proti lidem: samotná hra (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.6, 98.8 a 98.21).
// Ovládání, plochu a přehrávání má duel-ui.js, tady je to, co je proti člověku jinak. Ovladač volá G.net místo enginu a bota:
// - Akce jdou přes spojení (duel-lide.js createGame). Co je jisté, platí hned, na ostatní se čeká (reply).
// - Zprávy ze serveru se přehrají popořadě stejnými animacemi (play), i několik najednou po výpadku.
// - Hodiny řídí server. Vypršelý čas telefon jen ukáže a počká na zprávu, sám nic nerozhodne.
// - Panel čekajícího (98.8): otázka soupeře je v nízkém tmavém panelu nahoře, možnosti jsou obyčejný text a panel říká, že hráč čeká.
//   Vlastní otázka zůstává velké světlé okno s tlačítky, takže se nedají splést.
// - Pauza (98.32) má vlastní soubor duel-pauza-ui.js, tady se jen zastaví hra: zavře se okruh i panel čekajícího a nic se nedá hrát.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-server.js') : root.MudrlantDuelServer,
        isNode ? require('./duel-lide.js') : root.MudrlantDuelLide,
        isNode ? require('./duel-pauza-ui.js') : root.MudrlantDuelPauza
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelLideHra = api;
})(typeof self !== 'undefined' ? self : this, (Karta, Server, Lide, Pauza) => {
    'use strict';
    const { esc } = Karta;
    const { T } = Server;
    const [ME, FOE] = [0, 1];
    const TICK = 250;
    const STUCK = 15000; // tak dlouho nečeká zpráva na obrazovku nikdy, leda by se přehrávání zaseklo
    // Po téhle době bez ozvání hráč uvidí, že soupeř není připojený. Kdo je na tahu a přemýšlí, ozve se jednou za 15 s a čekající se ptá po 3 s,
    // takže kratší čas by tvrdil, že je odpojený někdo, kdo jen přemýšlí (hlídá test)
    const SILENT = 22000;
    const SLOW = 900; // kdy se ukáže, že se čeká na server
    const SHOW = 2600; // jak dlouho je vidět soupeřova odpověď
    const SHOW_NEW = 4200; // totéž, když hráč otázku skoro neviděl
    const CLAIM_MS = 3000; // jak dlouho okno výsledku počká na odměnu
    const LONG = 12; // delší přezdívka je v panelu jen jednou, ať na otázku zbyde místo
    const SERVER_WAIT = 'Čeká se na server';

    const secs = (ms) => Math.max(0, Math.ceil(ms / 1000));
    const clockText = (ms) => { const s = secs(ms); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

    // --- Texty panelu čekajícího ---
    // Tvary nesmí záviset na rodu soupeře, ten hra nezná
    const headOf = (faze, q, name) => (faze === 'mulligan' ? `${name} si vybírá karty` : faze === 'topic' ? `${name} vybírá okruh` : faze === 'question' ? `Odpovídá ${name}` : `Hraje ${name}`);
    // Výsledek soupeřovy odpovědi { ok, first, second }: co vybral a co z toho je
    const resultOf = (q, name) => {
        const label = (i) => { const c = q && q.data && q.data.choices[i]; return c ? c.label : ''; };
        const right = q ? label(q.spravna) : '';
        const picked = q ? label(q.pick) : '';
        if (!picked) return { ok: false, first: 'Čas vypršel.', bold: '', second: right ? 'Správná odpověď je ' : '', right };
        return q.pick === q.spravna ? { ok: true, first: `${name} odpovídá `, bold: picked, second: 'Správně, má lucernu navíc.', right: '' }
            : { ok: false, first: `${name} odpovídá `, bold: picked, second: 'Špatně, správná odpověď je ', right };
    };
    const resultText = (r) => `${r.first}${r.bold ? `${r.bold}.` : ''}${r.second ? ` ${r.second}${r.right ? `${r.right}.` : ''}` : ''}`;
    // Kdo se neozývá: jeho tah doběhne sám, po druhém prázdném tahu prohrává
    const silentText = (clock, q, now) => (Lide.lastChance(clock) ? `Soupeř není připojený. Když se neozve do ${secs(Math.max(0, (clock.end || clock.until) - now))} sekund, vyhráváš.`
        : `Soupeř není připojený. Jeho tah skončí za ${clockText(Lide.turnLeft(clock, q, now))}.`);
    const WHY = {
        concede: (win, name) => (win ? `${name} vzdává hru.` : 'Vzdaná hra je prohra bez odměny.'),
        // Kdo se nevrátil z pauzy, má za sebou prázdný jen jeden tah
        idle: (win, name, after) => (after ? (win ? `${name} se po pauze do hry nevrací.` : 'Po pauze uplynul tvůj tah bez hraní. Taková prohra je bez odměny.') : win ? 'Dva tahy soupeře za sebou uplynuly bez hraní.' : 'Dva tvoje tahy za sebou uplynuly bez hraní. Taková prohra je bez odměny.'),
        zrusena: () => 'Deset minut se nikdo neozval.'
    };

    // --- Panel čekajícího ---
    const factsText = (facts) => (facts || []).map(f => `${f.label}: ${f.value}`).join(' · ');
    const waitHtml = ({ faze, q, name, avatar }) => {
        const full = faze === 'question' && q && q.data;
        const data = full ? q.data : null;
        const facts = data ? [factsText(data.clue), factsText(data.facts)].filter(Boolean).join(' · ') : '';
        return `<div class="dx-head">${avatar}<p class="dx-who"><b>${esc(headOf(faze, q, name))}</b><strong>Teď čekáš</strong></p>
                <p class="dx-time"><small>${name.length > LONG ? '' : `${esc(name)} `}má ještě</small><b data-dx-sec></b></p></div>
            ${faze === 'question' && !full ? '<p class="dx-note">Otázka se načítá</p>' : ''}
            ${data ? `<div class="dx-q">${data.image ? `<button type="button" class="dx-photo" data-duel-act="net-photo" data-dx-photo aria-label="Zvětšit obrázek otázky"><i data-lucide="search"></i></button>` : ''}
                <div class="dx-q-text"><p class="dx-title">${esc(data.title)}</p>${data.text ? `<p>„${esc(data.text)}“</p>` : ''}${facts ? `<p>${esc(facts)}</p>` : ''}
                <p class="dx-opts">${data.choices.map(c => `<span>${esc(c.label)}</span>`).join('')}</p></div></div>` : ''}
            <p class="dx-note dx-silent" data-dx-silent hidden></p>`;
    };
    const resultHtml = ({ q, name, avatar }) => {
        const r = resultOf(q, name);
        return `<div class="dx-head">${avatar}<p class="dx-who"><b>${esc(headOf('question', q, name))}</b><strong>Teď čekáš</strong></p></div>
            ${q && q.data ? `<p class="dx-title">${esc(q.data.title)}</p>` : ''}
            <p class="dx-result" data-dx-result="${r.ok ? 'ok' : 'bad'}"><i data-lucide="${r.ok ? 'check' : 'x'}"></i><span>${esc(r.first)}${r.bold ? `<b>${esc(r.bold)}</b>.` : ''}${r.second ? `<br>${esc(r.second)}${r.right ? `<b>${esc(r.right)}</b>.` : ''}` : ''}</span></p>`;
    };
    const sayOf = (faze, q, name) => {
        const head = `${headOf(faze, q, name)}. Ty teď čekáš.`;
        if (faze !== 'question' || !q || !q.data) return head;
        const d = q.data;
        return [head, `Otázka: ${d.title}`, d.text, factsText(d.clue), factsText(d.facts), d.image ? d.image.label : '', `Možnosti: ${d.choices.map(c => c.label).join(', ')}.`].filter(Boolean).join(' ');
    };

    // Server nebere v odkazu závorky ani apostrofy. Má je každý pátý soubor z Commons, zapsané kódem vedou na tentýž obrázek
    const sendable = (data) => (data.image ? { ...data, image: { ...data.image, url: data.image.url.replace(/['()]/g, c => `%${c.charCodeAt(0).toString(16)}`) } } : data);

    // env: { game (createGame), name = přezdívka soupeře, avatar = jeho obrázek (HTML), question(okruh) = otázka z aplikace, showImage(el, url),
    //   claim() → odměna a změna v lize ze serveru, liga = liga duelu (duel-liga-ui.js people), nebo nic, reward(výsledek, pozdě) → co ukázat v okně výsledku (pozdě = okno už na ni nečeká), sound(název), vibrate(název), now(), speed(),
    //   gone(kod, text) = ve hře už pokračovat nejde, closed(skončila) = hra skončila (true) nebo z ní hráč odešel (false), rematch({ live }) = Odveta (duel-lide-odveta-ui.js),
    //   remember({ count, log, seen }) = počet správných odpovědí, záznam posledních tahů a položené otázky, ať je hráč má i po obnovení stránky }
    // attach(ctx) dodá ovladač: { root(), busy(), lock(zap), state(), set(stav), play(kroky, { view, jump }) → false = hráč odešel, step(), fix() =
    //   překreslit po opravě, dropQuestion() = zahodit otázku i s oknem, question() = G.q, skip(fn | null), say(text, ms), hush(), live(text),
    //   modal(html) → prvek, calm() = zrušit výběr a tažení karty, topic(i), swapDone(), renderIcons(el), setHtml(el, html) }
    const create = (env) => {
        const { game, name } = env;
        const now = () => env.now();
        const wait = (n) => new Promise(done => setTimeout(done, n * env.speed()));
        let ctx = null;
        let playing = false; // přehrává se zpráva ze serveru
        let asking = false; // čeká se na odpověď serveru
        let locked = false; // čas na karty vypršel, čeká se na zprávu. Zámek je v ovladači (busy), takže ho musí otevřít tenhle soubor
        let stuck = 0; // odkdy zpráva čeká, i když se nic nepřehrává
        let ended = false;
        let closed = false;
        let expired = ''; // tah a fáze, ve které hráči vypršel čas
        let touched = -1; // tah, ve kterém se hráč opravdu dotkl plochy
        let turnSaid = -1;
        let shown = { key: '', at: 0 }; // jaká otázka soupeře je v panelu a odkdy
        let lastSec = -1;
        let ticker = 0;
        let claiming = null;
        const pauza = Pauza.create({ game, name, avatar: env.avatar, now });
        let owed = false; // odměna v okně výsledku chybí, server se neozval

        const el = (selector) => { const root = ctx && ctx.root(); return root ? root.querySelector(selector) : null; };
        const keyOf = (st) => `${st.turn}|${st.phase}`;
        const hidden = () => document.hidden;
        const mineIn = (st) => (st.phase === 'mulligan' ? !st.p[ME].mul : st.cur === ME);

        // --- Panel ---
        const mount = () => {
            const wrap = el('[data-du-wrap]');
            if (!wrap || el('[data-dx]')) return;
            const add = (tag, cls, attr, parent) => { const x = document.createElement(tag); x.className = cls; x.setAttribute(attr, ''); x.hidden = true; parent.appendChild(x); return x; };
            add('section', 'dx', 'data-dx', wrap).setAttribute('aria-label', 'Soupeř je na tahu');
            add('p', 'dx-strip', 'data-dx-strip', wrap).setAttribute('role', 'status');
            for (const side of [ME, FOE]) add('span', `dx-chip dx-chip-${side === ME ? 'me' : 'foe'}`, `data-dx-chip-${side}`, el('.du-mid')).setAttribute('role', 'timer');
            wrap.addEventListener('pointerdown', () => { const st = ctx && ctx.state(); if (st && mineIn(st)) touched = st.turn; }, true);
        };
        // Panel se vejde nejvýš do třetiny výšky: nejdřív se zmenší písmo, teprve potom se jeho obsah posouvá
        const fit = (panel) => {
            const max = Math.floor(ctx.root().clientHeight / 3);
            panel.style.setProperty('max-height', `${max}px`);
            for (let size = 13.5; size >= 10.5; size -= 0.5) { panel.style.setProperty('--dx-fs', `${size}px`); if (panel.scrollHeight <= panel.clientHeight) return; }
        };
        const show = (html, stav, key) => {
            mount();
            const panel = el('[data-dx]');
            if (!panel) return null;
            panel.hidden = false;
            panel.dataset.stav = stav;
            if (ctx.setHtml(panel, html)) {
                panel.scrollTop = 0;
                fit(panel);
                const photo = panel.querySelector('[data-dx-photo]');
                if (photo) env.showImage(photo, game.q.data.image.url);
            }
            if (shown.key !== key) shown = { key, at: now() };
            return panel;
        };
        // Zvětšený obrázek patří k otázce: jakmile soupeř odpoví, zavře se s ní
        const closePhoto = () => { if (el('[data-dx-big]')) ctx.modal(''); };
        const hide = () => { const panel = el('[data-dx]'); if (panel) panel.hidden = true; shown = { key: '', at: 0 }; closePhoto(); };
        // Soupeř je na tahu: co dělá a co má hráč čekat. Když hraje karty, je vidět jen plocha a jeho čas
        const waitPanel = () => {
            const st = ctx.state();
            const { q } = game;
            const faze = st.phase;
            const silent = silence() >= SILENT;
            if (faze === 'main' && !silent) { hide(); return; }
            const key = `${st.turn}|${faze}|${q && q.data ? q.data.id : ''}`;
            game.startClock();
            const isNew = shown.key !== key;
            show(waitHtml({ faze, q, name, avatar: env.avatar }), faze, key);
            tick();
            if (isNew) ctx.live(sayOf(faze, q, name));
        };
        const showResult = async (q, turn) => {
            closePhoto();
            const seen = q && q.data && shown.key === `${turn}|question|${q.data.id}` && now() - shown.at > 1500;
            show(resultHtml({ q, name, avatar: env.avatar }), 'hotovo', `${turn}|hotovo`);
            const r = resultOf(q, name);
            env.sound(r.ok ? 'kviz-spravne' : 'kviz-spatne', { far: true });
            ctx.live(resultText(r));
            await Promise.race([wait(seen || !q || !q.data ? SHOW : SHOW_NEW), new Promise(done => ctx.skip(done))]);
            if (closed) return;
            ctx.skip(null);
            hide();
        };

        // --- Čas ---
        const silence = () => (game.quiet ? game.quiet.ms + now() - game.quiet.at : 0);
        const chip = (side, ms) => {
            const x = el(`[data-dx-chip-${side}]`);
            if (!x) return;
            x.hidden = ms === null;
            if (ms === null) return;
            const text = clockText(ms);
            if (x.textContent !== text) x.textContent = text;
            x.dataset.low = secs(ms) <= 10 ? '1' : '';
            x.setAttribute('aria-label', `${side === ME ? 'Tvůj zbývající čas' : 'Soupeřův zbývající čas'} ${text}`);
        };
        // Čas na karty vypršel a hráč je pořád na tahu: jen tehdy smí být plocha zamčená
        const timeUp = () => { const c = game.clock; const st = ctx.state(); return Boolean(c && !game.over && c.faze === 'main' && c.moje && st.phase === 'main' && mineIn(st) && c.end !== undefined && c.end - now() < 1000); };
        const unlock = () => { if (locked) { locked = false; ctx.lock(false); } };
        // Pojistka: co přišlo ze serveru, se ukáže vždycky, i když to chvíle, kdy to přišlo, nedovolila
        const rescue = () => {
            if (playing) { stuck = 0; return; }
            if (locked && !game.waiting() && !timeUp()) { unlock(); ctx.fix(); }
            if (!game.waiting() || hidden()) { stuck = 0; return; }
            if (locked || !ctx.busy()) { stuck = 0; news(); return; }
            if (!stuck) stuck = now();
            else if (now() - stuck > STUCK) { stuck = 0; ctx.lock(false); news(); }
        };
        const tick = () => {
            if (closed || !ctx || !ctx.root()) return;
            rescue();
            pauza.tick(playing);
            const st = ctx.state();
            const c = game.clock;
            const left = c && c.end !== undefined ? Math.max(0, c.end - now()) : null;
            const mine = mineIn(st);
            const strip = el('[data-dx-strip]');
            if (strip) { strip.hidden = game.link || Boolean(game.over); if (!strip.hidden) ctx.setHtml(strip, 'Spojení vypadlo. Hra běží dál.'); }
            const main = Boolean(c && !game.over && st.phase === 'main' && c.faze === 'main' && left !== null);
            chip(ME, main && mine && c.moje ? left : null);
            chip(FOE, main && !mine && !c.moje ? left : null);
            const swap = el('[data-dx-swap] b');
            if (swap && c && c.faze === 'mulligan' && left !== null) {
                swap.textContent = String(secs(left));
                swap.parentElement.dataset.low = secs(left) <= 5 ? '1' : '';
                if (left <= 0 && !ctx.busy() && expired !== keyOf(st)) { expired = keyOf(st); ctx.swapDone(); }
            }
            const panel = el('[data-dx]');
            if (panel && !panel.hidden && panel.dataset.stav !== 'hotovo' && c && !mine) {
                const sec = panel.querySelector('[data-dx-sec]');
                const text = left === null ? '' : `${secs(left)}\u00a0s`;
                if (sec && sec.textContent !== text) sec.textContent = text;
                const line = panel.querySelector('[data-dx-silent]');
                const off = silence() >= SILENT;
                if (line) {
                    if (off) { const words = Karta.glue(silentText(c, game.q, now())); if (line.textContent !== words) line.textContent = words; }
                    // Věta říká vlastní zbývající čas (i s dobou, po kterou server ještě čeká), druhé číslo by mátlo
                    if (line.hidden === off) { line.hidden = !off; panel.querySelector('.dx-time').hidden = off; fit(panel); }
                }
                if (st.phase === 'main' && !off) hide();
            } else if (!playing && !ctx.busy() && !game.over && c && !mine && st.phase === 'main' && silence() >= SILENT) waitPanel();
            // Poslední vteřiny na karty jsou slyšet, po konci času už se nehraje a čeká se na server
            if (!main || !mine || !c.moje) { lastSec = -1; return; }
            const s = secs(left);
            if (s !== lastSec && s <= 5 && s > 0 && lastSec > 0) env.sound(s === 1 ? 'kviz-konec' : 'kviz-odpocet');
            lastSec = s;
            if (left <= 0 && !locked && !ctx.busy()) { locked = true; ctx.lock(true); ctx.say('Čas na tah vypršel.', 4000); }
        };
        // Hodiny otázky a okruhu pro okno v duel-ui.js. Dřív z obou konců: vlastní odpočet, nebo server
        const term = (faze, ms) => {
            const c = game.startClock();
            return c && c.faze === faze && c.moje && !(faze === 'question' && game.q && game.q.stav === 'nacita') ? { until: c.end, ms: Math.max(c.ms, ms) } : { until: now() + ms, ms };
        };
        const sync = (q) => {
            const c = game.clock;
            const faze = String(q.key || '').split('|')[1];
            if (!q.pause && c && c.moje && c.end !== undefined && c.faze === faze && !(faze === 'question' && (!game.q || game.q.stav !== 'odpovida'))) q.until = Math.min(q.until, c.end);
        };

        // --- Zprávy ze serveru ---
        const answerAt = (msg) => (msg.jump ? -1 : msg.steps.findIndex(s => s.events.some(e => e.type === 'answer' && e.side === FOE)));
        const play = async () => {
            playing = true;
            game.hold(true);
            let ok = true;
            while (ok && !closed && game.waiting()) {
                const msg = game.take();
                const st = ctx.state();
                const mineEnded = mineIn(st) && st.cur === ME && !msg.view.win && msg.view.cur === FOE;
                unlock();
                expired = '';
                ctx.hush();
                // Vlastní výměna karet na začátku zůstává otevřená, ta na soupeři nezávisí
                if (!(st.phase === 'mulligan' && mineIn(st) && msg.view.phase === 'mulligan')) ctx.dropQuestion();
                if (msg.over && msg.over.pocita) claim(msg.over);
                try {
                    const at = answerAt(msg);
                    if (at >= 0) {
                        if (at > 0) ok = await ctx.play(msg.steps.slice(0, at), { view: msg.steps[at - 1].state });
                        if (ok && !closed) await showResult(msg.q, ctx.state().turn);
                        if (ok && !closed) ok = await ctx.play(msg.steps.slice(at), { view: msg.view });
                    } else {
                        if (msg.steps.some(s => s.events.some(e => ['play', 'attack', 'end', 'secret-set'].includes(e.type)))) hide();
                        ok = await ctx.play(msg.steps, { view: msg.view, jump: msg.jump });
                    }
                } catch (error) {
                    // Chyba v přehrávání nesmí hru zastavit: ukáže se hotový stav
                    console.error(error);
                    if (closed) return;
                    ctx.skip(null);
                    hide();
                    ok = await ctx.play([], { view: msg.view, jump: true });
                }
                if (ok && mineEnded && !msg.over) ctx.say('Čas na tah vypršel.', 1600);
            }
            playing = false;
            if (!ok || closed) return;
            game.hold(false);
            ctx.step();
        };
        // Zamčená plocha se musí odemknout dřív, než se zavolá ovladač: jeho step se zámkem nic nedělá a zpráva by zůstala ležet (24. 12. 2026)
        const news = () => {
            if (!ctx || closed || playing) return;
            if (game.waiting()) unlock();
            if (!ctx.busy()) ctx.step();
        };
        const fix = ({ state, text, ask }) => {
            if (!ctx || closed) return;
            ctx.set(state);
            if (ask) ctx.dropQuestion();
            if (text) ctx.say(text, 2600);
            if (locked && !timeUp()) unlock();
            if (locked || !ctx.busy()) ctx.fix();
        };
        // Na odpověď serveru se čeká: vrací kroky k přehrání, nebo null (akce neplatí a stav je srovnaný)
        const reply = async (promise) => {
            asking = true;
            const slow = setTimeout(() => ctx.say(SERVER_WAIT, 60000), SLOW);
            const r = await promise;
            clearTimeout(slow);
            asking = false;
            if (closed) return null;
            ctx.hush();
            if (!r.error && !r.jump && r.state) return r.steps;
            if (r.state) ctx.set(r.state);
            if (r.error) ctx.say(r.error, 2600);
            return null;
        };

        // true = ovladač teď nic nedělá (hraje soupeř, čeká se nebo se přehrává)
        const step = () => {
            if (closed || playing || !ctx) return true;
            mount();
            if (game.waiting()) { play(); return true; }
            if (game.over) {
                if (ended) return true;
                ended = true;
                env.closed(true);
                hide();
                tick();
                return false;
            }
            const st = ctx.state();
            // V pauze se nehraje ani nečeká na tah. Po ní se hráč na tahu dozví, že hraje, stejně jako na začátku tahu
            if (pauza.paused()) { ctx.dropQuestion(); hide(); turnSaid = -1; tick(); return true; }
            if (!mineIn(st)) { ctx.dropQuestion(); waitPanel(); tick(); return true; }
            if (expired === keyOf(st)) return true;
            hide();
            game.startClock();
            if (st.phase !== 'mulligan' && turnSaid !== st.turn) { turnSaid = st.turn; env.vibrate('bossHit'); }
            tick();
            return false;
        };

        // --- Vlastní otázka ---
        const visible = () => new Promise(done => {
            const look = () => { if (closed || !hidden()) { document.removeEventListener('visibilitychange', look); done(); } };
            document.addEventListener('visibilitychange', look);
        });
        // Otázku vybírá telefon hráče na tahu, server ji ověří a pošle i soupeři. Po návratu do hry ji pošle server.
        // Kdo se tahu ani nedotkl a aplikaci nemá před sebou, tomu ji telefon neposílá: jinak by jeho tah nebyl prázdný (98.6)
        const ask = async (want, opt, seen) => {
            const flag = (data, correct) => ({ ...data, choices: data.choices.map((c, i) => ({ label: c.label, ...(correct === null ? {} : { correct: i === correct }) })) });
            const turn = ctx.state().turn;
            if (touched !== turn && hidden()) await visible();
            const known = game.asked();
            if (known) return flag(known.data, known.correct);
            const used = [...seen];
            for (let n = 0; n < 3; n++) {
                const data = await env.question({ ...want, seen: used });
                if (closed || !data) return null;
                const right = data.choices.findIndex(c => c.correct);
                const clean = Server.cleanQuestion(sendable(data), right, { t: want.topic });
                if (clean) { if (keyOf(ctx.state()) === `${turn}|question` && !game.waiting()) game.question(clean.data, right); return flag({ ...clean.data, image: data.image }, right); } // obrázek pod původním odkazem už telefon má stažený
                used.push(`${data.topic}:${data.id}`);
            }
            return null;
        };
        const answer = (i, choices) => {
            if (i < 0) { expired = keyOf(ctx.state()); return { late: true, steps: [], events: [] }; }
            const known = choices.some(c => c.correct);
            const r = game.act({ type: 'answer', i, ...(known ? { correct: Boolean(choices[i].correct) } : {}) });
            return { events: [], ...r };
        };
        const advice = async () => {
            const r = game.act({ type: 'advice' });
            if (r.error) { ctx.say(r.error, 1800); return null; }
            const steps = r.wait ? await reply(r.wait) : r.steps;
            if (!steps) return null;
            ctx.set(game.view);
            return (game.q && game.q.rada && game.q.rada.type && game.q.rada) || null;
        };
        const late = (faze) => {
            const st = ctx.state();
            if (faze !== 'topic' || touched === st.turn) return false;
            expired = keyOf(st);
            ctx.dropQuestion();
            ctx.say('Čas vypršel. Okruh se vybere za tebe.', 5000);
            return true;
        };

        // --- Konec ---
        // Odměnu potvrdí server jednou za hru (duel_claim). Když odpověď nepřijde včas, okno výsledku na ni nečeká a přičte se dodatečně
        const claim = (o) => { if (!claiming) claiming = env.claim(o.pocita && o.xp > 0 ? o.vysledek : '').catch(() => null); return claiming; };
        // V odpovědi je i změna v lize duelu (98.24), ta přijde i po prohře bez odměny. league: undefined = server se zatím neozval
        let league;
        const prize = async () => {
            const o = game.over;
            if (!o || !o.pocita) return null;
            let done = false;
            const mine = claim(o).then(r => {
                if (!r) return undefined;
                league = r.liga || null;
                if (done) lateLeague();
                return o.xp > 0 && r.claimed_now ? env.reward(o.vysledek, done) : null;
            });
            const got = await Promise.race([mine, new Promise(go => setTimeout(() => go(undefined), CLAIM_MS))]);
            done = true;
            owed = got === undefined && o.xp > 0; // null = odměna už je vyzvednutá, třeba na jiném zařízení
            return got || null;
        };
        const mountLeague = (root, calm = false) => { if (env.liga) env.liga.mountEnd(root, game.over, league, { calm }); };
        const endSpeech = () => (env.liga ? env.liga.endSpeech(game.over, league, owed) : '');
        const lateLeague = () => {
            const root = ctx.root();
            const note = env.liga && root && root.querySelector('[data-liga-konec]');
            if (!note) return;
            note.insertAdjacentHTML('afterend', env.liga.endHtml(game.over, league));
            note.remove();
            mountLeague(root);
        };
        // Odveta (98.6): zrušená hra ji nemá. Stav se zjistí zároveň s odměnou, okno výsledku na něj čeká nejvýš CLAIM_MS
        let rematch = null;
        const prizeAndRematch = async () => {
            if (game.over && game.over.proc !== 'zrusena' && !rematch) rematch = env.rematch({ live: ctx.live });
            const asked = rematch ? Promise.race([rematch.ask(), new Promise(go => setTimeout(go, CLAIM_MS))]) : null;
            const got = await prize();
            await asked;
            return got;
        };
        const endActions = () => (rematch ? rematch.actionsHtml() : '<button type="button" class="dv-go" data-duel-act="net-back"><i data-lucide="users"></i>Zpátky k přátelům</button><button type="button" class="du-textbtn" data-duel-act="leave">Zavřít duel</button>');
        const endNote = () => {
            const o = game.over;
            if (env.liga) return env.liga.endHtml(o, league, owed);
            if (owed) return '<p class="dx-end-note">Odměna se přičte, až se ozve server.</p>';
            if (!o || o.pocita || o.proc === 'zrusena' || (o.vysledek === 'loss' && ['concede', 'idle'].includes(o.proc))) return '';
            return `<p class="dx-end-note">Odměna je jen za hru, ve které oba odehrají aspoň ${Server.MIN_TURNS} tahy.</p>`;
        };
        const concede = async () => {
            const r = await game.concede();
            if (!game.over) return { error: r.error || Lide.BAD_LINK };
            ended = true;
            env.closed(true);
            hide();
            pauza.tick();
            return { state: game.view };
        };
        const photo = () => {
            const { q } = game;
            if (!q || !q.data || !q.data.image) return;
            const box = ctx.modal(`<div class="du-veil" data-duel-act="close"></div><div class="du-box dx-photo-box" role="dialog" aria-label="Obrázek otázky"><p class="du-box-note">Tuhle otázku má ${esc(name)}. Teď čekáš.</p><div class="dx-photo-big" data-dx-big role="img" aria-label="${esc(q.data.image.label || 'Obrázek k otázce')}"></div><button type="button" class="dv-go dv-go-light" data-duel-act="close">Zavřít</button></div>`);
            const big = box && box.querySelector('[data-dx-big]');
            if (big) env.showImage(big, q.data.image.url);
        };
        const resize = () => { const panel = el('[data-dx]'); if (panel && !panel.hidden) fit(panel); };
        const wake = () => { if (!closed && !hidden()) { game.wake(); tick(); } };
        const close = () => {
            if (closed) return;
            closed = true;
            if (rematch) rematch.close();
            clearInterval(ticker);
            if (!ended) env.closed(false);
            document.removeEventListener('visibilitychange', wake);
            window.removeEventListener('online', wake);
            window.removeEventListener('resize', resize);
            game.close();
        };
        const attach = (hooks) => {
            ctx = hooks;
            pauza.attach(hooks);
            ticker = setInterval(tick, TICK);
            document.addEventListener('visibilitychange', wake);
            window.addEventListener('online', wake);
            window.addEventListener('resize', resize);
        };
        const heroName = () => { const hero = ctx.state().p[FOE].hero; return hero && hero.name ? `<p class="du-box-note">Hrdina se jmenuje ${esc(hero.name)}.</p>` : ''; };

        return {
            attach, close, step, reply, term, sync, ask, answer, advice, late, concede, photo, prize: prizeAndRematch, endNote, endSpeech, endActions, news, fix,
            endShown: (root, calm) => { mountLeague(root, calm); if (rematch) rematch.mount(root); },
            rematch: () => { if (rematch) rematch.press(); },
            link: () => tick(),
            gone: (kod, text) => { if (!closed && !ended) env.gone(kod, text); },
            act: (action) => game.act(action),
            asking: () => asking,
            remember: (now) => { if (!closed && !ended) env.remember(now); },
            right: () => (game.q && Number.isInteger(game.q.spravna) ? game.q.spravna : -1),
            view: () => game.view,
            over: () => (game.over && (ended || !game.waiting()) ? game.over : null),
            why: () => { const o = game.over; const text = o && WHY[o.proc]; return text ? text(o.vysledek === 'win', name, o.poPauze === true) : ''; },
            heroLine: () => heroName(),
            pause: (co) => pauza.act(co), paused: () => pauza.paused(), pauseMenu: () => pauza.menuHtml(),
            get swapTime() { const c = game.startClock(); return `<span class="du-time" data-dx-swap role="timer" aria-label="Zbývající čas"><b>${c && c.end !== undefined ? secs(c.end - now()) : secs(T.MULLIGAN)}</b></span>`; }
        };
    };

    return { SILENT, sendable, headOf, resultOf, resultText, silentText, waitHtml, resultHtml, sayOf, clockText, create };
});
