// Karetní duel proti lidem: spojení telefonu se serverem (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.17, 98.20 a 98.21).
// Čistá logika bez DOMu, síť, čas a náhodu dostane zvenčí, takže ji testy pouští v Node (tests/duel-lide.test.js).
// Obrazovky jsou v duel-lide-ui.js (pozvánky) a duel-lide-hra-ui.js (hra). Načítá se jen účtu, kterému to server dovolí (duel-nacteni.js LIDE).
// - connect: volání databáze (rpc) a Edge Function duel (call) pod přihlášením hráče.
// - createLobby: kdo mě zve, koho zvu, ověření balíčku. Dotaz duel_home drží vlastní pozvánku živou, po zavření aplikace do 45 s zanikne.
// - createGame: jedna rozehraná hra. Akci, u které nic nerozhoduje náhoda ani skrytá karta soupeře, telefon spočítá sám a ukáže hned,
//   na server ji pošle v dávce. Na ostatní čeká. Platí vždycky server: když vrátí něco jiného, obrazovka se srovná podle něj.
// - Ztracená nebo pomalá odpověď: totéž volání se stejným klíčem znovu, server ho podruhé neprovede. Zpráva s verzí, kterou telefon už zná,
//   se zahodí. Kód posun znamená, že hra je dál: přijde hotový stav a neodeslané akce propadnou.
// - Pauza (98.32): její akce jdou vždycky samostatným voláním a smí je poslat i ten, kdo není na tahu. Zprávu, ve které se nezměnilo nic než
//   návrh pauzy (hv není novější než verze, kterou telefon zná), hra nepřehrává a rozehrané karty kvůli ní nepropadnou, jen se pošlou znovu.
// - Vypršelý termín nikdy nerozhoduje telefon. Po rezervě na síť zavolá funkci (co: hra) a ta ho dořeší.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-server.js') : root.MudrlantDuelServer
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelLide = api;
})(typeof self !== 'undefined' ? self : this, (Duel, Server) => {
    'use strict';
    const { T } = Server;
    const [ME, FOE] = [0, 1];
    // Jak často se ptát, než to řekne server (duel_settings ptej a davka)
    const ASK = { ceka: 3000, tah: 15000, pozadi: 10000, domu: 5000, davka: 8000 };
    const CALL_MS = 12000; // po téhle době se odpověď bere jako ztracená
    const AGAIN = [600, 1500, 3000, 5000]; // za jak dlouho zkusit nepovedené volání znovu, poslední číslo platí dál
    const TOPIC_WAIT = 2500; // jak dlouho okruh počká na otázku, ať jdou oba jedním voláním
    const EDGE = 1500; // neodeslané karty odejdou nejpozději takhle dlouho před koncem času
    const LATE = T.NET + 250; // kdy po konci času se ptát serveru, jak to dopadlo
    const PAUSE_BEAT = 5000; // jak často se ptát v pauze, soupeřovo Chci pokračovat je tak vidět do pár sekund
    const PAUSE_TRIES = 6; // kolikrát poslat akci pauzy znovu, když je hra mezitím dál
    const KOD = /^[a-z]{3,12}$/;
    const BAD_LINK = 'Spojení se serverem nejde. Zkus to za chvíli.';

    const fail = (kod, text, status = 0) => Object.assign(new Error(text), { kod, status });
    // Volání, které se neozve do ms, se bere jako nepovedené: ztracený dotaz jinak hru zastaví
    const within = (env, promise, ms = CALL_MS) => new Promise((resolve, reject) => {
        const timer = env.later(() => reject(fail('server', BAD_LINK)), ms);
        promise.then(x => { env.cancel(timer); resolve(x); }, e => { env.cancel(timer); reject(e); });
    });

    // --- Spojení ---
    // auth() = přihlášení aplikace (accessToken), config() = adresa a klíč, fetch = síť
    const connect = ({ auth, config, fetch }) => {
        const post = async (path, body, again = false) => {
            const token = await auth().accessToken(again);
            if (!token) throw fail('prihlas', 'Přihlas se.', 401);
            const response = await fetch(`${String(config().supabaseUrl || '').replace(/\/+$/, '')}/${path}`, {
                method: 'POST', headers: { apikey: config().supabaseAnonKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {})
            });
            // Vypršelé přihlášení se jednou obnoví, stejně jako v social.js
            if (response.status === 401 && !again) return post(path, body, true);
            const text = await response.text();
            let data = null;
            try { data = text ? JSON.parse(text) : null; } catch (e) { data = undefined; }
            return { ok: response.ok, status: response.status, data };
        };
        return {
            // Funkce databáze. Chyba pro hráče má krátký kód v details, ostatní dostanou obecnou větu
            rpc: async (name, args) => {
                const r = await post(`rest/v1/rpc/${name}`, args);
                if (r.ok && r.data !== undefined) return r.data;
                const { message, details } = r.data || {};
                const known = typeof details === 'string' && KOD.test(details);
                throw fail(known ? details : r.status === 401 ? 'prihlas' : 'server', known && message ? message : BAD_LINK, r.status);
            },
            // Edge Function duel. Vrací celou odpověď, i s chybou. Výjimka = spojení se nepovedlo
            call: async (body) => {
                const r = await post('functions/v1/duel', body);
                if (r.data && typeof r.data === 'object' && 'ok' in r.data) return r.data;
                throw fail('server', BAD_LINK, r.status);
            }
        };
    };

    // --- Porovnání stavu z telefonu se stavem ze serveru ---
    // Databáze pořadí klíčů mění, proto vlastní zápis se seřazenými klíči
    const canon = (x) => {
        if (Array.isArray(x)) return `[${x.map(v => canon(v === undefined ? null : v)).join(',')}]`;
        if (x && typeof x === 'object') return `{${Object.keys(x).filter(key => x[key] !== undefined).sort().map(key => `${key}:${canon(x[key])}`).join(',')}}`;
        return x === undefined ? 'null' : JSON.stringify(x);
    };
    // Co telefon ze skrytých věcí vědět nemusí: náhoda, ruka a balíček soupeře (karta vrácená z pole zůstane v telefonu vidět), odkazy do Hnízda
    const bare = (view) => ({
        ...view, seed: '', rn: 0,
        p: view.p.map((p, side) => (side === ME ? p : {
            ...p, hand: p.hand.length, deck: p.deck.length, topics: [], bs: '',
            board: p.board.map(c => { if (!c.card) return c; const card = { ...c.card }; delete card.ref; delete card.ob; return { ...c, card }; })
        }))
    });
    const same = (a, b) => canon(bare(a)) === canon(bare(b));

    // --- Výpočet akce v telefonu ---
    // Vrací { error } (akce nejde), { sure: true, step } (výsledek je jistý a jde ukázat hned), nebo { sure: false } (rozhodne server)
    const SERVER_ONLY = ['end', 'mulligan', 'advice', 'concede'];
    const SECRET = ['draw', 'burn', 'hatch']; // co přijde z balíčku nebo z náhody
    const predict = (view, action) => {
        // Po návratu do hry telefon správnou možnost nezná (server ji pošle až po odpovědi), výsledek proto řekne server
        if (SERVER_ONLY.includes(action.type) || (action.type === 'answer' && typeof action.correct !== 'boolean')) return { sure: false };
        let r;
        // Skrytá karta v pohledu nemá jméno, engine na ní může spadnout: pak rozhodne server
        try { r = Duel.apply(view, action, { trace: true }); } catch (e) { return { sure: false }; }
        if (r.error) return { sure: false, error: r.error };
        // Zakrytou Lest soupeře může spustit útok i zahraná karta. Vlastní Lest a Čtyřlístek nic nespustí
        const trap = view.p[FOE].secrets.some(x => !x.open) && (action.type === 'attack' || (action.type === 'play' && !r.events.some(e => e.type === 'secret-set')));
        if (trap || r.state.rn !== view.rn || r.state.phase === 'over' || r.events.some(e => SECRET.includes(e.type))) return { sure: false };
        return { sure: true, step: { events: r.events, frames: r.frames, state: r.state } };
    };

    // Pauza ze zprávy, časy v hodinách telefonu. Hra staršího enginu ji nemá, pak je null a aplikace pauzu nenabízí
    const openPause = (p, at) => (p ? { ...p, until: Number.isFinite(p.zbyva) ? at + p.zbyva : 0, znovu: p.znovu > 0 ? at + p.znovu : 0, start: p.start > 0 ? at + p.start : 0 } : null);
    // Zpráva ze serveru připravená pro obrazovku: každý krok má i stav po sobě. at = kdy na serveru vznikla, v hodinách telefonu
    const openMessage = (raw, ver, at) => {
        const msg = Server.unpack(raw);
        const last = msg.steps.length - 1;
        let prev = null;
        const steps = msg.steps.map((s, i) => { const state = i === last ? msg.view : s.frames[s.frames.length - 1] || prev || msg.view; prev = state; return { events: s.events, frames: s.frames, state }; });
        const c = msg.clock;
        // until = termín serveru, ms = kolik má hráč podle pravidel, watch = odpočet začne, až doběhne přehrávání soupeřova tahu
        const clock = c ? { faze: c.faze, moje: c.moje, until: at + c.zbyva, celkem: c.celkem, ms: c.celkem - (c.prehrava ? T.WATCH : 0), watch: c.prehrava === true } : null;
        if (clock && !clock.watch) clock.end = clock.until;
        return { ver, view: msg.view, steps, q: msg.q, clock, pz: openPause(msg.pz, at), over: msg.over };
    };
    // Za jak dlouho nejpozději skončí tah soupeře, který se neozývá: zbytek téhle části a všechny další (98.6)
    const turnLeft = (clock, q, now) => {
        const left = Math.max(0, clock.until - now) + T.NET;
        if (clock.faze === 'topic') return left + T.LOAD + T.NET + T.MAIN_IDLE + T.NET;
        // Kdo poslal otázku, ten se v tomhle tahu ozval a na karty má celých 60 sekund
        if (clock.faze === 'question') return left + (q && q.stav === 'nacita' ? T.MAIN_IDLE : T.MAIN) + T.NET;
        return left;
    };
    // Soupeř má za sebou prázdný tah, takže další je prohra: server mu dává 15 sekund místo 10
    const lastChance = (clock) => clock.faze === 'topic' && clock.ms >= T.BACK;

    // --- Hra ---
    // env: { id (číslo hry), device, call, rpc, now(), later(fn, ms), cancel(id), key() = nové číslo volání, hidden() = aplikace je na pozadí, ask,
    //   onNews() = v zásobě je nová zpráva, onFix({ state, text, ask }) = server hru srovnal jinak, než telefon ukázal, onLink(true/false),
    //   onGone(kod, text) = v téhle hře už telefon pokračovat nemůže }
    const createGame = (env) => {
        const ask = { ...ASK, ...env.ask };
        const cardsWait = ask.davka > 0 ? ask.davka : Infinity; // 0 = karty odejdou, až když rozhoduje server nebo končí čas
        const now = () => env.now();
        // Co obrazovka právě ukazuje: view i s akcemi, které server ještě nepotvrdil
        const g = { id: env.id, view: null, q: null, clock: null, pz: null, over: null, quiet: null, link: true };
        let queue = []; // zprávy, které obrazovka ještě neukázala
        let wait = []; // akce, které server ještě nemá: { a, step (telefon ji už ukázal), done (obrazovka na ni čeká), silent (nemá vlastní krok), pauza (akce pauzy, její heard dostane { error }) }
        let batch = null; // odeslaná dávka { klic, ver, items, tries }
        let got = 0; // nejnovější verze hry, kterou telefon dostal
        let own = null; // otázka, kterou telefon poslal, i se správnou možností { data, correct }
        let closed = false;
        let held = false; // obrazovka přehrává: dotazy počkají
        let sendTimer = 0, sendAt = 0, pulseTimer = 0, lateTimer = 0, pauseTimer = 0, pulseNo = 0, asking = false, bad = 0;

        const close = () => { closed = true; pulseNo += 1; for (const t of [sendTimer, pulseTimer, lateTimer, pauseTimer]) env.cancel(t); };
        const gone = (kod, text) => { if (closed) return; const lost = [...(batch ? batch.items : []), ...wait]; close(); lost.forEach(x => { if (x.pauza) x.heard({ error: '' }); else if (x.done) x.done({ steps: [], state: g.view, error: text || BAD_LINK }); }); if (env.onGone) env.onGone(kod, text); };
        const link = (ok) => { bad = ok ? 0 : bad + 1; const next = ok || bad < 2; if (next !== g.link) { g.link = next; if (env.onLink) env.onLink(next); } };
        const news = () => { if (!closed && queue.length && env.onNews) env.onNews(); };
        const meta = (msg) => { g.q = msg.q; g.clock = msg.clock; g.over = msg.over; watchOwn(); };
        const mineNow = () => Boolean(g.clock && g.clock.moje);

        // Vlastní termín: po rezervě na síť se telefon zeptá serveru, jak to dopadlo
        const watchOwn = () => {
            env.cancel(lateTimer);
            if (closed || g.over || !mineNow()) return;
            lateTimer = env.later(() => { if (wait.length) flush(); else if (!batch && !queue.length) resolve(); watchOwn(); }, Math.max(2000, g.clock.until + LATE - now()));
        };
        const startClock = () => { const c = g.clock; if (c && c.end === undefined) c.end = Math.min(c.until, now() + c.ms); return c; };

        // --- Pauza ---
        // Platí vždycky ta z nejnovější zprávy, na přehrávání nečeká. Její konec a propadlý vlastní návrh dořeší server, telefon ho o to jen požádá
        const paused = () => Boolean(g.pz && g.pz.faze === 'pauza');
        const offering = () => Boolean(g.pz && g.pz.moje && g.pz.faze === 'navrh');
        const setPause = (pz) => {
            g.pz = pz;
            env.cancel(pauseTimer);
            if (closed || !pz || !pz.until || !(paused() || offering())) return;
            pauseTimer = env.later(() => { if (!batch && !wait.length) resolve(); setPause(g.pz); }, Math.max(2000, pz.until + LATE - now()));
        };
        // Za jak dlouho se zeptat znovu: v pauze řídčeji než ten, kdo čeká na tah, a kdo čeká na odpověď soupeře, ten častěji než jindy na tahu
        const rhythm = (ms) => {
            if (!ms || !g.pz || !g.pz.faze || (env.hidden && env.hidden())) return ms;
            if (paused()) return Math.max(g.pz.chci ? ask.ceka : PAUSE_BEAT, g.view && g.view.cur === ME ? 0 : ms);
            return g.pz.moje ? Math.min(ms, ask.ceka) : ms;
        };
        // co: navrh, ano, ne, dal. Vrací slib s { error }
        const pause = (co, more) => new Promise(heard => {
            if (closed || g.over) { heard({ error: '' }); return; }
            wait.push({ a: { type: 'pauza', co, ...more }, step: null, silent: true, pauza: true, tries: 0, heard });
            flush();
        });

        // Nová zpráva do zásoby. Starší nebo známá verze se zahodí. Akce, které server do té doby nedostal, už neplatí
        const receive = (raw, ver, stari = 0) => {
            if (closed || !raw || ver <= got) return false;
            const quiet = raw.hv !== undefined && raw.hv <= got;
            got = ver;
            const msg = openMessage(raw, ver, now() - stari);
            setPause(msg.pz);
            if (quiet) return true;
            if (wait.some(x => !x.pauza)) { drop(paused() ? '' : 'Čas na tah už vypršel.'); msg.jump = true; }
            if (!msg.steps.length) msg.jump = true;
            queue.push(msg);
            return true;
        };
        // Neodeslané akce propadnou. Vzdát se ale jde vždycky, to se pošle, i když je hra mezitím dál
        const drop = (text) => {
            const stays = (x) => x.a.type === 'concede' || x.pauza;
            const lost = wait.filter(x => !stays(x));
            wait = wait.filter(stays);
            env.cancel(sendTimer);
            sendTimer = 0;
            lost.forEach(x => x.done && x.done({ steps: [], state: null, jump: true, error: text }));
        };
        const take = () => { const msg = queue.shift() || null; if (msg) { g.view = msg.view; meta(msg); } return msg; };

        // --- Akce hráče ---
        // Když soupeř může každou chvíli potvrdit pauzu, jdou karty na server hned, ať se do ní nestihnou ztratit
        const cardsSoon = () => (offering() ? 0 : cardsWait);
        const planSend = (ms) => {
            const at = Math.min(now() + ms, g.clock ? Math.max(now(), g.clock.until - EDGE) : Infinity);
            if (sendTimer && sendAt <= at) return;
            env.cancel(sendTimer);
            sendTimer = 0;
            if (at === Infinity) return;
            sendAt = at;
            sendTimer = env.later(() => { sendTimer = 0; flush(); }, Math.max(0, at - now()));
        };
        // Vrací { error } (nejde), { steps, state } (platí hned), nebo { wait: slib s { steps, state, jump, error } } (rozhodne server).
        // jump = stav se má ukázat bez přehrávání
        const act = (action) => {
            if (closed || g.over || queue.length || wait.some(x => x.done) || (batch && batch.items.some(x => x.done))) return { error: 'Počkej, než server odpoví.' };
            if (paused()) return { error: 'Hra je pozastavená.' };
            // Domluvená pauza začne hned po odpovědi, na karty už nedojde
            if (g.pz && g.pz.faze === 'ano' && action.type !== 'answer' && action.type !== 'advice') return { error: 'Pauza právě začíná.' };
            const p = predict(g.view, action);
            if (p.error) return { error: p.error };
            // Kdo se ozval až při hraní karet, má zase celých 60 sekund (duel-server.js one)
            const c = g.clock;
            if (c && c.moje && c.faze === 'main' && c.celkem < T.MAIN) { c.until += T.MAIN - c.celkem; c.end = c.until; c.celkem = T.MAIN; c.ms = T.MAIN; watchOwn(); }
            if (!p.sure) return { wait: new Promise(done => { wait.push({ a: action, step: null, done }); flush(); }) };
            g.view = p.step.state;
            wait.push({ a: action, step: p.step });
            // Na odpověď soupeř kouká, tak odejde hned. Okruh chvíli počká na otázku, karty na další karty
            if (action.type === 'answer') flush(); else planSend(action.type === 'topic' ? TOPIC_WAIT : cardsSoon());
            return { steps: [p.step], state: g.view };
        };
        // Otázka k vybranému okruhu: když okruh ještě neodešel, jdou jedním voláním
        const question = (data, correct) => {
            own = { data, correct };
            const last = wait[wait.length - 1];
            if (last && last.a.type === 'topic' && last.step) last.a = { ...last.a, data, correct };
            else wait.push({ a: { type: 'question', data, correct }, step: null, silent: true });
            flush();
        };
        // Otázka, na kterou se právě odpovídá: { data, correct }. correct null = správnou možnost zná jen server (po návratu do hry).
        // Vrací null, když server žádnou nemá a telefon ji musí vybrat a poslat
        const asked = () => {
            const sending = own && [...(batch ? batch.items : []), ...wait].some(x => x.a.data === own.data);
            if (sending) return own;
            if (!g.q || g.q.ceka || !g.q.data) return null;
            return own && own.data.id === g.q.data.id && own.data.topic === g.q.data.topic ? { data: g.q.data, correct: own.correct } : { data: g.q.data, correct: null };
        };
        const flush = () => {
            env.cancel(sendTimer);
            sendTimer = 0;
            if (closed || batch) return;
            if (g.over) wait = wait.filter(x => { if (x.pauza) x.heard({ error: '' }); return !x.pauza; });
            if (!wait.length) return;
            const first = wait.findIndex(x => x.pauza);
            batch = { klic: env.key(), ver: got, items: wait.splice(0, first === 0 ? 1 : first > 0 ? Math.min(first, Server.ACTS_MAX) : Server.ACTS_MAX), tries: 0, shifts: 0 };
            pulseNo += 1; // odpověď na dotaz, který je na cestě, už bude stará
            env.cancel(pulseTimer);
            send();
        };
        const send = () => {
            const mine = batch;
            let open = true;
            mine.tries += 1;
            const again = () => {
                if (!open || batch !== mine || closed) return;
                open = false;
                env.cancel(slow);
                link(false);
                env.later(() => { if (batch === mine && !closed) send(); }, AGAIN[Math.min(mine.tries, AGAIN.length) - 1]);
            };
            const slow = env.later(again, CALL_MS);
            env.call({ co: 'tah', hra: env.id, ver: mine.ver, akce: mine.items.map(x => x.a), klic: mine.klic, zarizeni: env.device }).then(reply => {
                // I odpověď, kterou telefon už vzdal, platí, dokud nepřišla jiná
                if (batch !== mine || closed) return;
                const kod = reply.chyba ? reply.chyba.kod : '';
                if (!reply.zprava && (!kod || kod === 'server')) { again(); return; }
                open = false;
                env.cancel(slow);
                link(true);
                if (!reply.zprava) { gone(kod, reply.chyba.text); return; }
                // Od odeslání se nezměnilo nic než návrh pauzy: tytéž akce platí dál, jen k nové verzi
                if (kod === 'posun' && reply.zprava.hv <= mine.ver && reply.ver > mine.ver && mine.shifts < PAUSE_TRIES) {
                    if (reply.ver > got) { got = reply.ver; setPause(openPause(reply.zprava.pz, now())); }
                    mine.ver = got;
                    mine.tries = 0;
                    mine.shifts += 1;
                    send();
                    return;
                }
                batch = null;
                if (mine.items[0].pauza) settlePause(mine.items[0], reply);
                else settle(mine.items, reply);
            }, again);
        };
        // Odpověď na akci pauzy. Když se hra mezitím pohnula, telefon si nejdřív stáhne, co se stalo (i s animacemi), a pak akci pošle znovu
        const settlePause = async (x, reply) => {
            if (reply.chyba && reply.chyba.kod === 'posun') {
                x.tries += 1;
                await pulse(true);
                if (closed || g.over || queue.some(m => m.over)) { x.heard({ error: '' }); return; }
                if (x.tries >= PAUSE_TRIES) { x.heard({ error: BAD_LINK }); return; }
                wait.unshift(x);
                flush();
                return;
            }
            if (reply.ver > got) receive(reply.zprava, reply.ver);
            else if (reply.ver === got) setPause(openPause(reply.zprava.pz, now()));
            x.heard({ error: reply.chyba ? reply.chyba.text : '' });
            if (wait.length) { if (wait.some(y => y.done || y.silent)) flush(); else planSend(cardsSoon()); }
            beat(mineNow() ? ask.tah : ask.ceka);
            news();
        };
        // Odpověď na dávku: co telefon ukázal, se porovná, zbytek se přehraje
        const settle = (items, reply) => {
            const msg = openMessage(reply.zprava, reply.ver, now());
            const shown = items.filter(x => x.step);
            const moves = items.filter(x => !x.silent).length;
            const asked = items.find(x => x.done);
            if (reply.ver >= got) setPause(msg.pz);
            got = Math.max(got, reply.ver);
            meta(msg);
            const clean = reply.ok && !reply.opakovane && msg.steps.length === moves && shown.every((x, i) => canon(x.step.events) === canon(msg.steps[i].events));
            const rest = clean ? msg.steps.slice(shown.length) : [];
            const guess = shown.length && !asked ? same(shown[shown.length - 1].step.state, msg.view) : false;
            // Akce, které hráč mezitím udělal dál, se spočítají znovu nad stavem ze serveru
            let ok = asked ? clean : guess || (!shown.length && (clean || !reply.chyba));
            let view = msg.view;
            for (const x of ok ? wait : []) {
                if (!x.step) continue;
                const p = predict(view, x.a);
                if (!p.sure) { ok = false; break; }
                x.step = p.step;
                view = p.step.state;
            }
            const text = reply.chyba ? reply.chyba.text : '';
            if (!ok) { drop(text); view = msg.view; }
            g.view = view;
            if (asked) asked.done(ok ? { steps: rest, state: msg.view } : { steps: [], state: msg.view, jump: true, error: reply.opakovane ? '' : text });
            else if (!ok && env.onFix) env.onFix({ state: view, text: reply.chyba && reply.chyba.kod === 'posun' ? '' : text });
            else if (reply.chyba && msg.q && msg.q.stav === 'nacita' && env.onFix) env.onFix({ state: view, text: '', ask: true });
            if (wait.length) { if (wait.some(x => x.done || x.silent)) flush(); else planSend(cardsSoon()); }
            beat(mineNow() ? ask.tah : ask.ceka);
        };

        // --- Je něco nového? ---
        const beat = (ms) => { env.cancel(pulseTimer); if (!closed && !g.over) pulseTimer = env.later(() => pulse(), rhythm(ms)); };
        const pulse = async (force = false) => {
            if (closed || batch || (held && !force)) return; // po odpovědi a po přehrání se dotaz naplánuje znovu
            const mine = (pulseNo += 1);
            let r;
            try { r = await within(env, env.rpc('duel_pulse', { p_game: env.id, p_ver: got, p_device: env.device, p_take: false, p_background: Boolean(env.hidden && env.hidden()) })); } catch (error) {
                if (mine !== pulseNo || closed) return;
                if (error.kod === 'prihlas') { gone('prihlas', error.message); return; }
                link(false);
                beat(Math.max(AGAIN[Math.min(bad, AGAIN.length) - 1], 1000));
                return;
            }
            if (mine !== pulseNo || closed) return;
            link(true);
            if (!r || r.stav === 'neni') { gone('neni', 'Tahle hra už neexistuje.'); return; }
            if (r.jinde) { gone('jinde', 'Hraješ na jiném zařízení.'); return; }
            g.quiet = Number.isFinite(r.ticho) ? { ms: r.ticho, at: now() } : null;
            for (const x of r.zpravy || []) receive(x.m, x.ver, x.stari);
            beat(r.pristi || (mineNow() ? ask.tah : ask.ceka));
            news();
            if (r.pozde && !queue.length) resolve();
        };
        // Termín vypršel: funkce na serveru ho dořeší a vrátí, co se stalo
        const resolve = async () => {
            if (closed || asking || batch) return;
            asking = true;
            try {
                const reply = await within(env, env.call({ co: 'hra', hra: env.id, zarizeni: env.device }));
                if (closed) return;
                link(true);
                if (reply.zprava) receive(reply.zprava, reply.ver); else if (reply.chyba && !['server', 'ceka'].includes(reply.chyba.kod)) gone(reply.chyba.kod, reply.chyba.text);
            } catch (e) { link(false); } finally { asking = false; }
            news();
        };
        // Vstup do hry (první z hráčů ji tím založí). Vrací { stav, msg } nebo { chyba: { kod, text } }
        const enter = async () => {
            for (let n = 0; n < 4 && !closed; n++) {
                let reply = null;
                try { reply = await within(env, env.call({ co: 'hra', hra: env.id, zarizeni: env.device })); } catch (e) { reply = null; }
                if (closed) break;
                if (reply && reply.zprava) { receive(reply.zprava, reply.ver); const msg = take(); beat(ask.ceka); return { stav: reply.stav, msg }; }
                if (reply && reply.stav === 'ceka') return { stav: 'ceka' };
                if (reply && reply.chyba && reply.chyba.kod !== 'server') return { chyba: reply.chyba };
                await new Promise(done => env.later(done, AGAIN[n]));
            }
            return { chyba: { kod: 'server', text: BAD_LINK } };
        };
        // Vzdát se jde kdykoli, i když je na tahu soupeř. Co server ještě nedostal, propadne
        const concede = () => new Promise(done => { drop(''); wait = wait.filter(x => { if (x.pauza) x.heard({ error: '' }); return !x.pauza; }); wait.push({ a: { type: 'concede' }, step: null, done }); flush(); });

        return Object.assign(g, {
            act, question, asked, take, enter, concede, pause, paused, close, startClock, flush, resolve,
            // Obrazovka přehrává: dotazy počkají. Po dohrání se telefon hned zeptá, když na tahu není
            hold: (on) => { const was = held; held = on; if (was && !on && !batch) beat(mineNow() ? ask.tah : 0); },
            // Aplikace se vrátila do popředí nebo se vrátila síť
            wake: () => { if (!held && !batch) beat(0); },
            waiting: () => queue.length > 0,
            pending: () => Boolean(batch) || wait.length > 0,
            closed: () => closed
        });
    };

    // --- Pozvánky ---
    // env: { rpc, call, motor, priprava, later, cancel, now(), saveNest() → slib true, když je Hnízdo v účtu, onChange(home), again = zkusit nepovedené volání znovu }
    const createLobby = (env) => {
        let home = null;
        let timer = 0;
        let on = false;
        let no = 0;
        let invited = null; // pozvánka, na kterou se čeká { id }
        const load = async () => {
            const mine = (no += 1);
            const r = await within(env, env.rpc('duel_home', { p_motor: env.motor || null }));
            if (mine !== no) return home;
            home = r && r.pristup === true ? r : { pristup: false };
            if (env.onChange) env.onChange(home);
            return home;
        };
        // Dokud je obrazovka s kamarády nebo čekání otevřené, ptá se pořád dokola. Výpadek nic nezmění, další dotaz ho dožene
        const loop = async () => {
            env.cancel(timer);
            if (!on) return;
            try { await load(); } catch (e) { if (e.kod === 'prihlas') return; }
            if (on) { env.cancel(timer); timer = env.later(loop, (home && home.pristi) || ASK.domu); }
        };
        const start = () => { if (on) return; on = true; loop(); };
        const stop = () => { on = false; no += 1; env.cancel(timer); };
        // Ověření balíčku může server po delší době budit, proto má víc času
        const twice = async (go, ms = CALL_MS) => { const run = () => within(env, go(), ms); try { return await run(); } catch (e) { if (e.kod && e.kod !== 'server') throw e; await new Promise(done => env.later(done, AGAIN[0])); return run(); } };
        // Nabídka karet na příští hru. Semínko dává server, jinak by si hráč nabídku mohl vybrat. fresh = false: nabídka z minulé hry (98.26)
        const offer = (fresh = true) => twice(() => env.rpc('duel_offer', { p_new: fresh }));
        // Balíček ověří server podle Hnízda v účtu, proto se Hnízdo nejdřív uloží
        const deck = async (choice) => {
            if (!env.motor) throw fail('verze', 'Hra proti lidem se teď připravuje. Zkus to později.');
            if (!(await env.saveNest())) throw fail('hnizdo', 'Hnízdo se ještě neuložilo do účtu. Zkus to za chvíli.');
            const r = await twice(() => env.call({ co: 'balicek', motor: env.motor, priprava: env.priprava || '', volba: choice }), 2 * CALL_MS);
            if (!r.ok) throw fail(r.chyba.kod, r.chyba.text);
        };
        // Vrací { hra } (ten druhý mezitím pozval mě, hraje se hned), nebo { ceka: true }
        const invite = async (friend) => {
            const r = await twice(() => env.rpc('duel_invite', { p_friend: friend, p_motor: env.motor }));
            if (r.stav === 'zve_te') return accept(r.id);
            invited = { id: r.id };
            on = false;
            start();
            return { ceka: true };
        };
        const accept = async (id) => { const r = await twice(() => env.rpc('duel_invite_answer', { p_id: id, p_answer: 'ano', p_motor: env.motor })); return { hra: r.hra }; };
        // Pozvaný si připravuje balíček, ten druhý to uvidí. Když se to nepovede, nic se neděje
        const preparing = (id) => env.rpc('duel_invite_answer', { p_id: id, p_answer: 'pripravuje', p_motor: env.motor }).catch(() => null);
        const refuse = (id) => env.rpc('duel_invite_answer', { p_id: id, p_answer: 'ne', p_motor: env.motor }).catch(() => null);
        const cancelInvite = () => { const mine = invited; invited = null; return mine ? env.rpc('duel_invite_cancel', { p_id: mine.id }).catch(() => null) : Promise.resolve(null); };
        // Jak je na tom moje pozvánka: stav ze serveru, dokud patří k té, na kterou se čeká
        const mine = () => (invited && home && home.pozval && home.pozval.id === invited.id ? home.pozval : null);
        return { load, start, stop, offer, deck, invite, accept, preparing, refuse, cancel: cancelInvite, mine, home: () => home, wake: () => { if (on) loop(); }, running: () => on };
    };

    return { ASK, CALL_MS, AGAIN, TOPIC_WAIT, EDGE, LATE, BAD_LINK, connect, canon, same, predict, openMessage, turnLeft, lastChance, createGame, createLobby };
});
