// Karetní duel proti lidem: Odveta v okně výsledku (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.6, 98.21 a 98.26).
// Oba ji vidí 60 s po konci hry. Kdo ji zmáčkne, jde rovnou míchat balíček (duel-lide-michani-ui.js). Novou hru zakládá server
// (duel_rematch), telefon se po konci hry ptá duel_pulse, jestli ji soupeř chce a jestli už vznikla.
// Míchat nejde, když mezitím vyšly nové karty (michat false) nebo server míchání ještě neumí (schéma 102, michat chybí): potom hra začne
// s minulými balíčky, jakmile Odvetu zmáčknou oba.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta, isNode ? require('./duel-lide.js') : root.MudrlantDuelLide);
    if (isNode) module.exports = api;
    else root.MudrlantDuelLideOdveta = api;
})(typeof self !== 'undefined' ? self : this, (Karta, Lide) => {
    'use strict';
    const TIME = 60000;
    const LATE = 1500; // odveta, o které telefon neví, se neztratí: na poslední chvíli se ještě jednou zeptá
    const ASK = 3000;
    const ASK_WAIT = 2000; // kdo čeká na soupeře, ptá se častěji

    // Text tlačítka podle stavu: jde = nikdo nebo jen soupeř, ceka = zmáčknutá, pryc = pozdě nebo soupeř odešel
    const textOf = ({ stav, on, left, odesel = false }) => {
        const s = `${Math.ceil(left / 1000)} s`;
        if (stav === 'pryc') return { title: 'Odveta', note: odesel ? 'Soupeř už odešel.' : 'Čas na ni už vypršel.' };
        if (stav === 'ceka') return { title: 'Čeká se na soupeře', note: `Zbývá ${s}.` };
        return { title: 'Odveta', note: on ? `Soupeř ji chce. Zbývá ${s}.` : `Zbývá na ni ${s}.` };
    };

    // env: { id (číslo dohrané hry), device, rpc, now(), later(fn, ms), cancel(id), start(číslo nové hry), wants(do kdy) = hráč odvetu
    //   zmáčkl, mix(odveta) = jde se míchat balíček, toast(text), sound(název), live(text) }
    const create = (env) => {
        let end = env.now() + TIME;
        let mine = false, on = false, late = false, closed = false, working = false, odesel = false;
        let knows = null; // umí server míchání? null = ještě se neví
        let host = null;
        let askTimer = 0, clockTimer = 0;
        const left = () => Math.max(0, end - env.now());
        const stav = () => (late || (left() <= 0 && !working) ? 'pryc' : mine ? 'ceka' : 'jde');
        const html = () => {
            const s = stav();
            const t = textOf({ stav: s, on, left: left(), odesel });
            return `<button type="button" class="dv-go dx-again${on && s === 'jde' ? ' dx-again-on' : ''}" data-duel-act="net-odveta" data-dx-odveta="${s}"${s === 'jde' ? '' : ' disabled'}><i data-lucide="swords"></i><span><b>${t.title}</b><small>${t.note}</small></span></button>`;
        };
        // Tlačítka pod výsledkem. Odveta drží místo i potom, co na ni vyprší čas, ať se okno neposune pod prstem
        const actionsHtml = () => `${html()}<div class="du-end-row"><button type="button" class="dv-go dv-go-light" data-duel-act="net-back"><i data-lucide="users"></i>K přátelům</button><button type="button" class="dv-go dv-go-light" data-duel-act="leave">Zavřít duel</button></div>`;
        const paint = () => {
            const button = host && host.querySelector('[data-dx-odveta]');
            if (!button) return;
            const s = stav();
            const t = textOf({ stav: s, on, left: left(), odesel });
            const small = button.querySelector('small');
            const note = Karta.glue(t.note);
            if (small.textContent !== note) small.textContent = note;
            if (button.dataset.dxOdveta !== s) { button.dataset.dxOdveta = s; button.disabled = s !== 'jde'; button.querySelector('b').textContent = Karta.glue(t.title); }
            button.classList.toggle('dx-again-on', on && s === 'jde');
        };
        const take = (r) => {
            if (closed || !r) return;
            knows = 'michat' in r;
            if (r.odesel) { odesel = late = true; paint(); return; }
            if (Number.isFinite(r.do)) end = Math.min(end, env.now() + r.do);
            mine = mine || Boolean(r.ja);
            if (r.on && !on) { on = true; if (!mine) { env.sound('duel-odveta'); env.live('Soupeř chce odvetu.'); } }
            if (r.hra) { const { hra } = r; stop(); env.start(hra); return; }
            paint();
            // Hráč ji chce a míchat jde: na druhého se čeká až nad balíčkem
            if (r.ja && r.michat === true && (r.michani || r.do > 0)) { stop(); env.mix(r); }
        };
        const ask = async () => {
            env.cancel(askTimer);
            if (closed) return;
            let wait = mine ? ASK_WAIT : ASK;
            // p_ver je schválně vyšší než každá skutečná verze: zprávy z dohrané hry už telefon nepotřebuje
            try {
                const r = await env.rpc('duel_pulse', { p_game: env.id, p_ver: 1000000, p_device: env.device, p_take: false, p_background: false });
                if (closed) return;
                if (!r || r.jinde || !r.odveta) late = true; else take(r.odveta);
            } catch (error) { wait = ASK_WAIT; }
            if (closed) return;
            paint();
            if (late || env.now() > end + LATE) { late = true; paint(); return; }
            askTimer = env.later(ask, Math.min(wait, Math.max(300, end - env.now() + LATE - 200)));
        };
        const tick = () => { env.cancel(clockTimer); if (closed) return; paint(); if (stav() !== 'pryc') clockTimer = env.later(tick, 500); };
        // Databáze schématu 102 parametr p_michat nezná a odpoví 404
        const call = async () => {
            if (knows !== false) { try { return await env.rpc('duel_rematch', { p_game: env.id, p_michat: true }); } catch (error) { if (error.status !== 404) throw error; knows = false; } }
            return env.rpc('duel_rematch', { p_game: env.id });
        };
        const press = async () => {
            if (closed || working || stav() !== 'jde') return;
            working = true;
            mine = true;
            paint();
            try {
                env.wants(end + 5000);
                take(await call());
                if (!closed) { env.live('Čeká se na soupeře.'); ask(); }
            } catch (error) {
                if (closed) return;
                mine = false;
                env.wants(0);
                if (error.kod === 'pryc' || error.kod === 'zavreno') late = true;
                env.toast(error.kod && error.kod !== 'server' ? error.message : Lide.BAD_LINK);
            } finally { working = false; paint(); }
        };
        // Dotaz ještě před oknem výsledku: kdo se vrátil po obnovení stránky, uvidí rovnou správný čas
        const mount = (root) => { host = root; tick(); };
        const stop = () => { closed = true; env.cancel(askTimer); env.cancel(clockTimer); };
        // Kdo okno výsledku zavřel bez Odvety, ten o ni nestojí: soupeř, který na ni čeká, se to dozví hned
        const close = () => { if (!closed && knows && !mine && !working && stav() === 'jde') env.rpc('duel_rematch_leave', { p_game: env.id }).catch(() => {}); stop(); };
        return { ask, actionsHtml, mount, press, close, state: stav };
    };

    return { TIME, textOf, create };
});
