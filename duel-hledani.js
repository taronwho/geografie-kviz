// Karetní duel proti lidem: hledání náhodného soupeře (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.2, 98.20 a 98.23).
// Čistá logika bez DOMu, síť a čas dostane zvenčí, takže ji testy pouští v Node (tests/duel-hledani.test.js). Obrazovky jsou v duel-hledani-ui.js.
// - Hledá se tím, že se telefon opakovaně ptá (duel_queue_join). Kdo se 30 s neozve, toho server přestane nabízet. Skrytou úroveň server
//   nikdy neposílá a okno rozdílu si rozšiřuje sám, telefon o ní nic neví a nic o ní neříká.
// - free() = hráč kouká na obrazovku hledání: nalezená hra začne hned. Jinak (hra s botem, aplikace na pozadí) ji musí do 20 s potvrdit.
// - Stavy (stav): nic, hleda, potvrdit (našel se soupeř a rozhoduje hráč), ceka (rozhoduje ten druhý), zacina (hra už je na serveru), konec
//   (hledání skončilo samo, kod a text říkají proč). minula = jde jen o nalezenou hru z minulého spuštění. zprava = co se mezitím stalo: nepotvrdil (soupeř hru nepotvrdil), odesel (přestal hledat).
// - Rozhoduje vždycky server. Vypršelý odpočet telefon jen ukáže a zeptá se, jak to dopadlo.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./duel-lide.js') : root.MudrlantDuelLide);
    if (isNode) module.exports = api;
    else root.MudrlantDuelHledani = api;
})(typeof self !== 'undefined' ? self : this, (Lide) => {
    'use strict';
    const { AGAIN, CALL_MS, BAD_LINK } = Lide;
    const ASK = 3000; // jak často se ptát, než to řekne server (duel_settings ptej)
    const WATCH = 1500; // totéž, když se čeká na potvrzení
    const HOME = 10000; // jak často se podívat, jestli hráče nezve přítel
    const VERSION = 300000; // jak často ověřit, že mezitím nevyšly nové karty
    const HIDDEN = 120000; // aplikace na pozadí se po téhle době přestane ptát, soupeř by na ni jen marně čekal
    const AWAY = 600000; // po takhle dlouhé pauze (uspaný telefon) se hledání samo neobnoví
    const OFFER = 30000; // kdy nabídnout hru s botem
    const STOPS = ['prihlas', 'zavreno', 'plno', 'pauza', 'verze']; // odpovědi serveru, po kterých nemá smysl hledat dál
    const RUNS = ['nova', 'hraje'];
    const NEW_CARDS = 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.';

    // env: { rpc, call, motor, now(), later(fn, ms), cancel(id), free(), hidden(), deck() → slib: balíček znovu ověřený serverem,
    //   onChange(stav), onGame({ id, souper }) = hra je na serveru a jde do ní vstoupit, onLost() = nalezená hra z minula nezačala }
    const create = (env) => {
        const blank = () => ({ stav: 'nic', od: 0, spojeni: true, hra: '', konci: 0, posila: false, zvou: [], kod: '', text: '', zprava: '', minula: false });
        let s = blank();
        let timer = 0;
        let no = 0; // číslo dotazu: odpověď na starší už nic nezmění
        let flight = Promise.resolve(); // dotazy, které jsou právě na cestě
        let bad = 0, heard = 0, homeAt = 0, versionAt = 0, hiddenAt = 0, checked = false;
        let only = false; // hledá se jen konkrétní hra z minulého spuštění, žádná další
        const refused = new Set(); // hry, které hráč odmítl nebo nestihl

        const now = () => env.now();
        const within = (promise, ms = CALL_MS) => new Promise((resolve, reject) => {
            const late = env.later(() => reject(Object.assign(new Error(BAD_LINK), { kod: 'server' })), ms);
            promise.then(x => { env.cancel(late); resolve(x); }, e => { env.cancel(late); reject(e); });
        });
        const rpc = (name, args = {}) => within(env.rpc(name, args));
        const active = () => ['hleda', 'potvrdit', 'ceka'].includes(s.stav);
        const change = (next = {}) => { Object.assign(s, next); env.onChange(s); };
        const plan = (ms) => { env.cancel(timer); timer = env.later(beat, Math.max(0, ms)); };
        const reset = () => { env.cancel(timer); no += 1; s = blank(); bad = 0; };
        const linked = () => { bad = 0; heard = now(); s.spojeni = true; };
        // Co se musí na serveru uklidit i přes výpadek: zkusí se třikrát
        const surely = async (go) => { for (let n = 0; ; n++) { try { return await go(); } catch (e) { if (n >= 2) return null; await new Promise(done => env.later(done, AGAIN[n])); } } };
        const leave = () => surely(() => rpc('duel_queue_leave'));
        const refuseGame = (id) => { refused.add(id); return surely(() => rpc('duel_confirm', { p_game: id, p_yes: false })); };
        const end = (kod, text = '') => { env.cancel(timer); no += 1; s = { ...blank(), stav: 'konec', kod, text }; env.onChange(s); };

        // --- Dotazy ---
        const beat = () => {
            env.cancel(timer);
            if (!active() || s.posila) return;
            const mine = (no += 1);
            const old = () => mine !== no;
            const asked = (s.hra ? watch(old) : search(old)).catch(error => { if (!old()) return trouble(error, old); });
            flight = Promise.all([flight, asked]);
        };
        const search = async (old) => {
            hiddenAt = env.hidden() ? hiddenAt || now() : 0;
            if (hiddenAt && now() - hiddenAt > HIDDEN) { plan(HOME); return; }
            if (now() - heard > AWAY) { end('dlouho'); return; }
            const r = await rpc('duel_queue_join', { p_motor: env.motor, p_waiting: !env.free() || env.hidden() });
            if (old()) return;
            linked();
            checked = false;
            if (r.stav === 'hra') { s.hra = r.hra; await watch(old); return; }
            change();
            plan(Math.min(HOME, r.pristi || ASK));
            await aside(old);
        };
        // Občas vedle hledání: zve mě přítel? Nevyšly nové karty? Když se to nepovede, zkusí se to příště
        const aside = async (old) => {
            if (now() - homeAt >= HOME) {
                homeAt = now();
                const home = await rpc('duel_home', { p_motor: env.motor }).catch(() => null);
                if (old() || !home) return;
                change({ zvou: home.zvou || [] });
            }
            if (now() - versionAt >= VERSION) {
                versionAt = now();
                const live = await within(env.call({ co: 'probud' })).catch(() => null);
                if (old() || !live || !live.motor || live.motor === env.motor) return;
                end('verze', NEW_CARDS);
                leave();
            }
        };
        // Našla se hra: čeká se na potvrzení, nebo už běží
        const watch = async (old) => {
            const r = await rpc('duel_pulse', { p_game: s.hra, p_ver: 0, p_device: null, p_take: false, p_background: env.hidden() });
            if (old()) return;
            linked();
            if (r.stav === 'ceka' && r.do > 0) {
                change({ stav: r.potvrdit ? 'potvrdit' : 'ceka', konci: now() + r.do, zprava: '' });
                plan(Math.min(WATCH, r.do + 200));
                return;
            }
            if (RUNS.includes(r.stav)) { await begin(old); return; }
            if (s.stav === 'potvrdit' && now() >= s.konci - 500) { missed(); return; }
            if (r.stav === 'ceka' && r.potvrdit) { missed(); return; }
            lost();
        };
        // Hráč hru včas nepotvrdil: server ho z hledání vyřadí a ten druhý hledá dál
        const missed = () => { const id = s.hra; end('nepotvrzeno'); refuseGame(id); };
        // Hra zmizela dřív, než začala. Hledá se dál
        const lost = () => {
            if (only) { stop(); if (env.onLost) env.onLost(); return; }
            change({ stav: 'hleda', hra: '', konci: 0, zprava: s.stav === 'ceka' ? 'nepotvrdil' : s.stav === 'potvrdit' ? 'odesel' : s.zprava });
            plan(300);
        };
        const begin = async (old) => {
            const id = s.hra;
            change({ stav: 'zacina', konci: 0, zprava: '' });
            for (let n = 0; n < 3; n++) {
                const home = await rpc('duel_home', { p_motor: env.motor }).catch(() => null);
                if (old()) return;
                if (home && home.hra && home.hra.id === id) { env.onGame({ id, souper: home.hra.souper }); return; }
                if (home) { s.stav = 'hleda'; lost(); return; } // hra mezitím zmizela
                await new Promise(done => env.later(done, AGAIN[n]));
                if (old()) return;
            }
            env.onGame({ id, souper: null });
        };
        const trouble = async (error, old) => {
            const kod = error.kod || 'server';
            if (STOPS.includes(kod)) { end(kod, error.message); return; }
            // Balíček platí na serveru hodinu, při delším hledání se ověří znovu
            if (kod === 'balicek') {
                if (checked) { end('balicek', error.message); return; }
                checked = true;
                try { await env.deck(); } catch (e) {
                    if (old()) return;
                    if (e.kod && e.kod !== 'server') { end(STOPS.includes(e.kod) ? e.kod : 'balicek', e.message); return; }
                    checked = false;
                }
                if (!old()) plan(ASK);
                return;
            }
            bad += 1;
            if (s.stav === 'potvrdit' && now() >= s.konci) { missed(); return; }
            if (s.stav === 'ceka' && now() >= s.konci) Object.assign(s, { stav: 'hleda', hra: '', zprava: '' });
            if (bad > 1) s.spojeni = false;
            change();
            const again = AGAIN[Math.min(bad, AGAIN.length) - 1];
            plan(s.konci > now() ? Math.min(again, s.konci - now() + 200) : again);
        };

        // --- Co udělá hráč ---
        // hra = nalezená hra z minulého spuštění, která ještě čeká na potvrzení (duel_home). Když nezačne, dál se nehledá
        const start = ({ hra = '' } = {}) => {
            if (hra && refused.has(hra)) return;
            reset();
            const t = now();
            heard = t; homeAt = t; versionAt = t; hiddenAt = 0; checked = false; only = Boolean(hra);
            change({ stav: 'hleda', od: t, hra, minula: only });
            beat();
        };
        const confirm = async () => {
            if (s.stav !== 'potvrdit' || s.posila) return;
            env.cancel(timer);
            const mine = (no += 1);
            const old = () => mine !== no;
            change({ posila: true });
            let r = null;
            try { r = await rpc('duel_confirm', { p_game: s.hra, p_yes: true }); } catch (error) { r = null; }
            if (old()) return;
            s.posila = false;
            // Odpověď se ztratila: jak to dopadlo, řekne další dotaz
            if (!r) { bad += 1; s.spojeni = false; change(); plan(AGAIN[0]); return; }
            linked();
            if (RUNS.includes(r.stav)) { await begin(old); return; }
            if (r.stav === 'ceka') { change({ stav: 'ceka' }); plan(WATCH); return; }
            lost();
        };
        const refuse = () => { const id = s.hra; reset(); env.onChange(s); return id ? refuseGame(id) : Promise.resolve(null); };
        // Hráč mezitím přijal pozvánku přítele: go → slib { hra }. Když se to nepovede, hledá se dál a slib skončí chybou
        const take = async (go, souper) => {
            if (s.stav !== 'hleda' || s.posila) return;
            env.cancel(timer);
            const mine = (no += 1);
            change({ posila: true });
            try {
                const { hra } = await go();
                if (mine !== no) return;
                change({ stav: 'zacina', posila: false });
                env.onGame({ id: hra, souper });
            } catch (error) {
                if (mine !== no) return;
                change({ posila: false, zvou: [] });
                homeAt = 0;
                plan(0);
                throw error;
            }
        };
        // Konec hledání. Druhý hráč mohl hru založit těsně předtím: pak slib vrátí { id, souper } a hra běží, i když se hledání ruší
        const cancel = async () => {
            if (!active()) { reset(); env.onChange(s); return null; }
            const waits = flight;
            const { hra } = s;
            reset();
            env.onChange(s);
            const mine = no;
            await waits; // dotaz na cestě by hráče mohl do hledání zase vrátit
            if (hra) await refuseGame(hra);
            if (mine !== no) return null;
            await leave();
            const home = await surely(() => rpc('duel_home', { p_motor: env.motor }));
            const game = home && home.hra;
            if (mine !== no || !game) return null;
            if (RUNS.includes(game.stav)) return { id: game.id, souper: game.souper };
            await refuseGame(game.id);
            return null;
        };
        // Hra už začala jinudy (přijatá pozvánka), nebo hráč zprávu viděl
        const stop = () => { reset(); env.onChange(s); };
        const seen = () => { if (s.stav === 'konec') stop(); else change({ zprava: '' }); };
        return { start, confirm, refuse, take, cancel, stop, seen, active, state: () => s, wake: () => { if (active()) beat(); } };
    };

    return { ASK, WATCH, HOME, VERSION, HIDDEN, AWAY, OFFER, NEW_CARDS, create };
});
