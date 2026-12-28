// Karetní duel proti lidem: pauza, na které se shodnou oba (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.32).
// O pauze rozhoduje server (duel-server.js), její stav je v game.pz (duel-lide.js). Tady je jen to, co hráč vidí:
// - Tlačítko v nabídce hry (menuHtml). Když ji teď navrhnout nejde, tlačítko říká proč.
// - Lístek v hlavičce soupeře (data-dpz-listek): návrh s Ano a Ne, čekání na odpověď a jak to dopadlo. Křížek, hrdinu ani pole nezakrývá.
// - Obrazovka pauzy přes celou plochu (data-dpz-okno). Karty nejsou vidět, jinak by pauza byla čas navíc na rozmyšlenou.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-server.js') : root.MudrlantDuelServer
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelPauza = api;
})(typeof self !== 'undefined' ? self : this, (Karta, Server) => {
    'use strict';
    const { esc } = Karta;
    const { T } = Server;
    const MINUTES = T.PAUSE / 60000;
    const NOTE = 4500; // jak dlouho je vidět, jak návrh dopadl
    const WAIT = 6000; // nejdéle tak dlouho čeká obrazovka pauzy na dohrání animace
    const LONG = 16; // delší jméno je v návrhu menším písmem, ať se vejde na jeden řádek a lístek nesahá na pole soupeře
    const ART = 'icons/duel';

    const secs = (ms) => Math.max(0, Math.ceil(ms / 1000));
    const clockText = (ms) => { const s = secs(ms); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

    // Proč teď pauzu navrhnout nejde, nebo prázdný text
    const blockedText = (p, now) => (p.faze === 'ano' ? 'Začne hned po odpovědi na otázku' : p.faze === 'navrh' ? 'Čeká se na odpověď soupeře' : p.pauz < 1 ? 'Obě pauzy už v téhle hře byly'
        : p.navrhu < 1 ? `Všechny ${Server.PAUSE_ASKS} návrhy už máš za sebou` : p.znovu > now ? `Znovu to půjde za ${secs(p.znovu - now)} s` : '');
    const menuHtml = (p, now) => {
        if (p.faze === 'navrh' && !p.moje) return '<button type="button" class="dv-go dv-go-light dpz-navrh" data-duel-act="net-pauza-ano"><i data-lucide="coffee"></i><span>Souhlasit s pauzou</span></button>';
        const why = blockedText(p, now);
        return `<button type="button" class="dv-go dv-go-light dpz-navrh" data-duel-act="net-pauza"${why ? ' disabled' : ''}><i data-lucide="coffee"></i><span>Navrhnout pauzu<small>${why || `${MINUTES} minut, soupeř musí souhlasit`}</small></span></button>`;
    };
    // Lístek: ptam = soupeř navrhl pauzu, cekam = čeká se na jeho odpověď, po = uvidí ji až po otázce, ano = domluveno, vysledek = jak to dopadlo
    const slipHtml = (kind, { name, text = '' }) => (kind === 'ptam'
        ? `<p><b class="dpz-jmeno${name.length > LONG ? ' dpz-jmeno-dlouhe' : ''}">${esc(name)}</b> chce pauzu na ${MINUTES} minut.</p><div class="dpz-volba"><button type="button" class="dpz-ano" data-duel-act="net-pauza-ano">Ano</button><button type="button" class="dpz-ne" data-duel-act="net-pauza-ne">Ne</button><span class="dpz-sec" data-dpz-sec role="timer"></span></div>`
        : `<p>${esc(kind === 'cekam' ? `Pauza navržená. Teď odpovídá ${name}.` : kind === 'po' ? `Návrh pauzy uvidí ${name} hned po otázce.` : kind === 'ano' ? 'Pauza začne hned po odpovědi na otázku.' : text)}</p>`);
    const outcomeText = (odp, name) => (odp === 'ne' ? `${name} teď pauzu nechce.` : `${name} na návrh pauzy neodpovídá.`);
    const faceHtml = (me, foe, { name, avatar }) => `<div class="dpz-kdo"><p data-chce="${me ? 1 : 0}"><span class="dpz-ja">Ty</span><b>${me ? 'Chceš pokračovat' : 'Máš pauzu'}</b></p><p data-chce="${foe ? 1 : 0}">${avatar}<b>${esc(name)}${foe ? ' už chce pokračovat' : ' má pauzu'}</b></p></div>`;
    const pauseHtml = ({ me, foe, name, avatar }) => `<div class="du-box du-box-small dpz-box">
            <img class="dpz-sova" src="${ART}/mudrlant-rozhodci.webp" alt="">
            <h2>Hra je pozastavená</h2>
            <p class="dpz-cas" role="timer" aria-label="Zbývající čas pauzy"><b data-dpz-cas></b></p>
            ${faceHtml(me, foe, { name, avatar })}
            <p class="du-box-note">${me ? 'Hra se rozjede, jakmile bude chtít pokračovat i soupeř, nejpozději na konci pauzy.' : 'Hra se rozjede, jakmile klepnete oba, jinak na konci pauzy. Kdo do té doby neklepne, prohraje už po jednom tahu bez hraní.'}</p>
            ${me ? '' : '<button type="button" class="dv-go" data-duel-act="net-pauza-dal"><i data-lucide="play"></i>Chci pokračovat</button>'}
            <button type="button" class="du-textbtn du-textbtn-warn" data-duel-act="concede">Vzdát se</button></div>`;
    const startHtml = () => '<div class="dpz-start"><p>Hra pokračuje za</p><b data-dpz-cas></b></div>';

    // env: { game (createGame z duel-lide.js), name, avatar (HTML), now() }. attach(ctx) = stejné háčky ovladače jako duel-lide-hra-ui.js
    const create = ({ game, name, avatar, now }) => {
        let ctx = null;
        let sending = ''; // akce, na kterou server ještě neodpověděl
        let offered = false; // můj návrh čekal na odpověď, takže má smysl říct, jak dopadl
        let note = { text: '', until: 0 };
        let asked = 0; // do kdy mám odpovědět na návrh soupeře, 0 = žádný na obrazovce není
        let since = 0; // odkdy pauza čeká na dohrání animace
        let shown = false; // obrazovka pauzy je vidět
        let said = ''; // co už zaznělo pro čtečku
        const el = (selector) => { const root = ctx && ctx.root(); return root ? root.querySelector(selector) : null; };
        const say = (key, text) => { if (said !== key) { said = key; if (text) ctx.live(text); } };
        // Lístek a obrazovka vzniknou, až když jsou poprvé potřeba. on = má být vidět, jinak se jen schová
        const part = (attr, cls, on) => {
            let x = el(`[${attr}]`);
            const wrap = on && !x && el('[data-du-wrap]');
            if (wrap) {
                x = document.createElement('section');
                x.className = cls;
                x.setAttribute(attr, '');
                x.setAttribute('data-dpz', '');
                wrap.appendChild(x);
            }
            if (x && x.hidden === on) x.hidden = !on;
            return on ? x : null;
        };
        const phase = () => (game.pz && !game.over ? game.pz.faze : '');
        const act = async (co, more) => {
            if (sending || !game.pz) return;
            sending = co;
            if (co === 'navrh') ctx.modal('');
            asked = 0;
            tick();
            const { error } = await game.pause(co, more);
            sending = '';
            if (error) note = { text: error, until: now() + NOTE };
            tick();
        };

        // --- Lístek v hlavičce ---
        const slip = () => {
            const p = game.pz;
            const faze = phase();
            const mine = Boolean(faze && p.moje);
            if (offered && !mine && !sending) { offered = false; if (!game.over && p && faze === '' && p.odp) note = { text: outcomeText(p.odp, name), until: now() + NOTE }; }
            if (mine && faze === 'navrh') offered = true;
            let kind = '';
            if (faze === 'navrh' && !p.moje && !sending) kind = 'ptam';
            else if (faze === 'ano') kind = 'ano';
            else if (sending === 'navrh' || (mine && faze === 'navrh')) kind = mine && !p.until ? 'po' : 'cekam';
            else if (note.until > now() && faze !== 'pauza' && !game.over) kind = 'vysledek';
            const box = part('data-dpz-listek', 'dpz-listek', Boolean(kind));
            if (kind !== 'ptam') asked = 0;
            if (!box) { if (['ptam', 'cekam', 'po', 'ano'].includes(said)) said = ''; return; }
            box.dataset.stav = kind;
            ctx.setHtml(box, slipHtml(kind, { name, text: note.text }));
            say(kind === 'vysledek' ? `vysledek ${note.until}` : kind, kind === 'ptam' ? `${name} chce pauzu na ${MINUTES} minut. Vyber Ano, nebo Ne.` : box.textContent);
            if (kind !== 'ptam') return;
            // Na odpověď je 15 sekund od chvíle, kdy hráč návrh opravdu vidí, nejdéle ale do lhůty serveru
            if (!asked && !document.hidden) asked = Math.min(now() + T.PAUSE_ASK, p.until || Infinity);
            const left = asked ? asked - now() : T.PAUSE_ASK;
            const sec = box.querySelector('[data-dpz-sec]');
            const text = `${secs(left)}\u00a0s`;
            if (sec && sec.textContent !== text) sec.textContent = text;
            if (left <= 0) act('ne', { cas: true });
        };

        // --- Obrazovka pauzy ---
        const screen = (playing) => {
            const p = game.pz;
            const paused = phase() === 'pauza';
            const starting = Boolean(p && !game.over && !paused && p.start > now());
            if (!paused) since = 0;
            else if (!since) since = now();
            // Nejdřív doběhne, co se právě přehrává (vyhodnocená odpověď, zahraná karta)
            const on = starting || (paused && (shown || !(playing || ctx.busy()) || now() - since > WAIT));
            const box = part('data-dpz-okno', 'dpz-okno', on);
            if (!box) { shown = false; if (said.startsWith('pauza')) said = ''; return; }
            const fresh = !shown;
            shown = true;
            const me = Boolean(p.chci || sending === 'dal');
            const foe = Boolean(p.souper);
            box.setAttribute('aria-label', paused ? 'Hra je pozastavená' : 'Hra pokračuje');
            box.dataset.stav = paused ? 'pauza' : 'start';
            if (fresh) { ctx.modal(''); ctx.calm(); }
            ctx.setHtml(box, paused ? pauseHtml({ me, foe, name, avatar }) : startHtml());
            const left = (paused ? p.until : p.start) - now();
            const time = box.querySelector('[data-dpz-cas]');
            const text = paused ? clockText(left) : String(Math.max(1, secs(left)));
            if (time.textContent !== text) time.textContent = text;
            if (paused) say(`pauza ${foe}`, foe ? `${name} už chce pokračovat.` : `Hra je pozastavená na ${MINUTES} minut.`);
            else say('pauza konec', 'Hra pokračuje.');
        };
        const menu = () => { const box = el('[data-dpz-menu]'); if (box) ctx.setHtml(box, inMenu()); };
        const inMenu = () => (phase() === 'pauza' || !game.pz || game.over || ctx.state().phase === 'mulligan' ? '' : menuHtml(game.pz, now()));
        const tick = (playing = false) => { if (!ctx || !ctx.root()) return; slip(); screen(playing); menu(); };
        return {
            attach: (hooks) => { ctx = hooks; }, tick, act: (co) => act(co),
            paused: () => phase() === 'pauza',
            // Tlačítko do nabídky hry. V obalu, ať se odpočet do dalšího návrhu mění i v otevřené nabídce
            menuHtml: () => { const html = inMenu(); return html ? `<div data-dpz-menu>${html}</div>` : ''; }
        };
    };
    return { NOTE, WAIT, clockText, blockedText, menuHtml, slipHtml, outcomeText, pauseHtml, create };
});
