// Karetní duel proti lidem: míchání balíčků před Odvetou (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.6, 98.25 a 98.26).
// Čistá logika bez DOMu, síť a čas dostane zvenčí, takže ji testy pouští v Node (tests/duel-lide-michani.test.js). Obrazovku má
// duel-lide-michani-ui.js.
// - faze 'ceka' = soupeř Odvetu ještě nepřijal (čas na přijetí), 'micha' = přijali ji oba a běží společný čas.
// - hotovo = hráč dal Hrát. Změněný balíček nejdřív ověří server (verify), potom telefon pošle duel_rematch_ready. Beze změny nebo po
//   nepovedeném ověření se hraje s minulým balíčkem (novy = false).
// - Pár sekund před koncem (SEND) pošle telefon výběr sám. Hru zakládá vždycky server, telefon se jen ptá, jestli už vznikla.
// - Balíček ověřený po dohrané hře server použije, i když telefon Hrát poslat nestihl. Když jde aplikace na pozadí, kde ji telefon může uspat,
//   změněný balíček se proto ověří hned (hide).
// - stav 'konec': kod 'odesel' (soupeř odešel), 'neprijal' (nepřijal ji včas), 'pryc' (server hráče vyřadil nebo se po uplynutí času neozval),
//   'jinde' (hráč pokračuje na jiném zařízení).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./duel-lide.js') : root.MudrlantDuelLide);
    if (isNode) module.exports = api;
    else root.MudrlantDuelLideMichani = api;
})(typeof self !== 'undefined' ? self : this, (Lide) => {
    'use strict';
    const { AGAIN, CALL_MS, BAD_LINK, canon } = Lide;
    const TIME = 60000;
    const LOW = 10000; // od téhle chvíle je čas vidět zřetelně
    const SEND = 3000; // kolik před koncem se výběr pošle sám. Server na něj po konci ještě 5 s počká
    const ASK = 2000;
    const LATE = 15000; // jak dlouho po konci času se telefon ještě ptá, jestli hra vznikla

    // env: { id (číslo dohrané hry), device, rpc, verify(volba) → slib, now(), later(fn, ms), cancel(id), base = volba z minulé hry nebo null,
    //   choice() → volba, kterou má hráč právě na obrazovce, onChange(stav), onMix() = soupeř přijal a hráč ještě míchá,
    //   onAuto() = čas dochází a výběr se posílá, onOld(důvod) = hraje se s minulým balíčkem ('overeni', 'cas' nebo 'verze'),
    //   onGame(číslo hry, balicek) = hra je na serveru, balicek = volba, se kterou ji server založil, null = telefon to neví, onEnd(kod) }
    const create = (env) => {
        const s = { faze: 'ceka', konci: env.now() + TIME, souper: false, hotovo: false, overuje: false, zmena: false, novy: false, stav: 'bezi', kod: '', spojeni: true };
        const base = env.base ? canon(env.base) : '';
        let saved = null; // poslední ověřená volba
        let asked = null; // volba poslaná k ověření naposledy
        let lost = false; // odpověď na ověření nepřišla, server ho ale udělat mohl
        let back = false; // hotovo z doby před obnovením stránky
        let askTimer = 0, clockTimer = 0, bad = 0, no = 0;
        let sent = false, sending = false; // server ví, že má hráč hotovo
        let waited = false; // na soupeře se čekalo, jeho přijetí je novinka
        let told = false; // hráč už ví, že se hraje s minulým balíčkem
        const live = () => s.stav === 'bezi';
        const left = () => Math.max(0, s.konci - env.now());
        const change = (next = {}) => { Object.assign(s, next); env.onChange(s); };
        const within = (promise, ms = CALL_MS) => new Promise((resolve, reject) => {
            const timer = env.later(() => reject(Object.assign(new Error(BAD_LINK), { kod: 'server' })), ms);
            promise.then(x => { env.cancel(timer); resolve(x); }, e => { env.cancel(timer); reject(e); });
        });
        const rpc = (name, args = {}) => within(env.rpc(name, { p_game: env.id, ...args }));
        const stop = () => { no += 1; env.cancel(askTimer); env.cancel(clockTimer); };
        const oldDeck = (why) => { if (!told) { told = true; env.onOld(why); } };
        // Má hráč na obrazovce něco jiného než minule? Když telefon minulý balíček nezná (jiné zařízení), ověří se vždycky
        const differs = (choice) => !base || canon(choice) !== base;
        const end = (kod) => { stop(); change({ stav: 'konec', kod }); env.onEnd(kod); };

        // Se kterým balíčkem server hru založil. Ví to on sám (novy), bez něj to telefon odhadne jen tehdy, když mu žádná odpověď nechybí
        const usedDeck = (r, shown) => {
            const old = env.base || null;
            if (typeof r.novy === 'boolean') return r.novy ? asked || shown : old;
            if (r.michat === false || (sent && !back && !s.novy)) return old;
            return back || lost ? null : saved || old;
        };

        // --- Odpověď serveru ---
        const take = (r) => {
            if (!live() || !r) return;
            if (r.hra) {
                stop();
                const shown = env.choice();
                const used = usedDeck(r, shown);
                if (differs(shown) && (used ? canon(used) !== canon(shown) : !back)) oldDeck(r.michat === false ? 'verze' : 'cas');
                change({ stav: 'zacina' });
                env.onGame(r.hra, used);
                return;
            }
            if (r.odesel) { end('odesel'); return; }
            const m = r.michani;
            if (!m && r.do <= 0) { end(r.ja ? 'neprijal' : 'pryc'); return; }
            const fresh = Boolean(m) && s.faze === 'ceka';
            const until = env.now() + (m || r).do;
            Object.assign(s, { faze: m ? 'micha' : s.faze, konci: fresh ? until : Math.min(s.konci, until), souper: Boolean(m && m.on) });
            // Hotovo z doby před obnovením stránky
            if (m && m.ja && !s.hotovo) { sent = back = true; s.hotovo = true; s.novy = true; }
            // Mezitím vyšly nové karty: míchat nejde, hraje se se stejnými balíčky
            if (r.michat === false && !sent && (!s.hotovo || s.novy)) { if (s.hotovo ? s.zmena : differs(env.choice())) oldDeck('verze'); Object.assign(s, { hotovo: true, overuje: false, novy: false }); }
            change();
            if (fresh && !s.hotovo && waited) env.onMix();
            waited = true;
            clock(); // podle posledního času ze serveru
            push();
        };

        // --- Dotazy ---
        const plan = (ms) => { env.cancel(askTimer); askTimer = env.later(beat, ms); };
        const beat = async () => {
            env.cancel(askTimer);
            if (!live()) return;
            const mine = (no += 1);
            try {
                // p_ver je schválně vyšší než každá skutečná verze: zprávy z dohrané hry už telefon nepotřebuje
                const r = await rpc('duel_pulse', { p_ver: 1000000, p_device: env.device, p_take: false, p_background: false });
                if (mine !== no || !live()) return;
                bad = 0;
                s.spojeni = true;
                if (!r || r.jinde || !r.odveta) { end(r && r.jinde ? 'jinde' : 'pryc'); return; }
                take(r.odveta);
            } catch (error) {
                if (mine !== no || !live()) return;
                bad += 1;
                if (bad > 1 && s.spojeni) change({ spojeni: false });
            }
            if (!live()) return;
            if (env.now() > s.konci + LATE) { end('pryc'); return; }
            plan(ASK);
        };
        // Hotovo. Když se volání nepovede, pošle se znovu po dalším dotazu
        const push = async () => {
            if (sending || sent || !live() || !s.hotovo || s.overuje) return;
            sending = true;
            const { novy } = s;
            try {
                const r = await rpc('duel_rematch_ready', { p_novy: novy });
                if (novy === s.novy) sent = true;
                sending = false;
                take(r);
            } catch (error) { sending = false; }
        };
        const check = async (choice) => {
            asked = choice;
            lost = true;
            try { await env.verify(choice); if (asked === choice) { saved = choice; lost = false; } return ''; } catch (error) { return error.kod === 'verze' ? 'verze' : 'overeni'; }
        };

        // --- Co udělá hráč ---
        const ready = async () => {
            if (!live() || s.hotovo) return;
            const choice = env.choice();
            const zmena = differs(choice);
            const known = !lost && Boolean(saved) && canon(choice) === canon(saved);
            change({ hotovo: true, zmena, novy: zmena, overuje: zmena && !known });
            if (zmena && !known) {
                const problem = await check(choice);
                if (!live() || !s.overuje) return;
                if (problem) oldDeck(problem);
                change({ overuje: false, novy: !problem });
            }
            push();
        };
        // Hodiny: chvíli před koncem společného času se výběr pošle sám
        const clock = () => {
            env.cancel(clockTimer);
            if (!live() || s.faze !== 'micha' || s.hotovo) return;
            const wait = left() - SEND;
            if (wait > 0) { clockTimer = env.later(clock, wait); return; }
            env.onAuto();
            ready();
        };
        // Na pozadí může telefon aplikaci uspat a hra by začala s minulým balíčkem
        const hide = () => {
            if (!live() || s.hotovo) return;
            const choice = env.choice();
            const there = saved || env.base; // co by server použil, kdyby se telefon už neozval
            if (lost || !there || canon(choice) !== canon(there)) check(choice);
        };
        // Odejít. Server to musí vědět i přes krátký výpadek, ať soupeř nečeká. Vrací číslo hry, když už mezitím vznikla
        const leave = async () => {
            if (!live()) return null;
            stop();
            s.stav = 'konec';
            for (let n = 0; ; n++) {
                try { const r = await rpc('duel_rematch_leave'); return (r && r.hra) || null; } catch (error) {
                    if (n >= 2 || (error.kod && error.kod !== 'server')) return null;
                    await new Promise(done => env.later(done, AGAIN[n]));
                }
            }
        };

        return {
            take, ready, leave, hide, left, live, state: () => s,
            start: () => plan(ASK),
            // Aplikace se vrátila do popředí nebo se vrátila síť: zeptat se hned a dohnat hodiny, které na pozadí stály
            wake: () => { if (!live()) return; clock(); plan(0); },
            close: () => { stop(); s.stav = 'konec'; }
        };
    };

    return { TIME, LOW, SEND, ASK, LATE, create };
});
