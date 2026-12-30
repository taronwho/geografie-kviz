// Karetní duel proti lidem: obrazovka míchání před odvetou (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.26). Logika je v duel-lide-michani.js,
// skládá ji duel-lide-ui.js.
// - Míchá se na stejné obrazovce jako před hrou (duel-vyber-ui.js). Místo mečů je na ní čas a pod soupeřem, co zrovna dělá. Na změně tvorů a
//   nad každým oknem je čas ve štítku, takže je vidět pořád. Posledních 10 s je červený a větší.
// - Kdo dá Hrát, čeká na soupeře. Že soupeř balíček změnil, se nikde neukáže.
// - Karty, které hráč poslal do poslední hry proti člověku, si zařízení pamatuje (ui.sent): { hra, seed, choice } a next = upravený balíček z
//   odvety, která nezačala. Ten se nabídne v příští hře proti člověku i s půjčenými kartami.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta, isNode ? require('./duel-odmeny.js') : root.MudrlantDuelOdmeny,
        isNode ? require('./duel-hrdina-ui.js') : root.MudrlantDuelHrdina, isNode ? require('./duel-lide.js') : root.MudrlantDuelLide,
        isNode ? require('./duel-lide-michani.js') : root.MudrlantDuelLideMichani
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelLideMichaniUi = api;
})(typeof self !== 'undefined' ? self : this, (Karta, Odmeny, Hrdina, Lide, Michani) => {
    'use strict';
    const { esc } = Karta;
    const { HUMAN } = Odmeny;
    const NEWS = 4000; // jak dlouho je ve štítku vidět, že soupeř odvetu přijal
    const RECENT = 3 * 60000; // starší rozdělaná odveta už po otevření aplikace nikoho nezajímá
    // Zbývající čas: 0:42, posledních 10 s jen číslo
    const clock = (ms) => { const n = Math.ceil(Math.max(0, ms) / 1000); return n <= Michani.LOW / 1000 ? String(n) : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
    const OLD = { overeni: 'Nový balíček se nepodařilo ověřit. Hraješ s minulým.', cas: 'Nový balíček se nestihl ověřit. Hraješ s minulým.', verze: 'Vyšly nové karty. Hraješ s minulým balíčkem.' };
    // Co dělá soupeř, pod jeho jménem na balíčku
    const foeText = (s) => (s.faze === 'ceka' ? 'čeká se na odpověď' : s.souper ? 'má hotovo' : 'míchá balíček');
    // Obrazovka po Hrát a po konci odvety: { title, text, time = zbývající čas, dots = pořád se čeká, end = konec }
    const waitText = (s, { left = 1, note = '', edited = false } = {}) => {
        if (s.stav === 'konec') {
            const none = 'Hra nezačala a nic se nezapočítalo.';
            return { end: true, ...({
                odesel: { title: 'Soupeř odešel', text: none }, neprijal: { title: 'Soupeř odvetu nepřijal', text: edited ? 'Upravený balíček ti zůstane na příště.' : none },
                jinde: { title: 'Hraješ na jiném zařízení', text: 'Odveta pokračuje tam.' }
            }[s.kod] || { title: 'Odveta skončila', text: none }) };
        }
        if (s.stav === 'zacina' || (s.faze === 'micha' && !s.overuje && (s.souper || left <= 0) && s.spojeni)) return { title: 'Hra začíná', text: note, dots: true };
        if (!s.spojeni) return { title: 'Spojení vypadlo', text: 'Zkouší se znovu.', time: left > 0, dots: true };
        if (s.overuje) return { title: 'Kontroluje se balíček', text: 'Server ho porovnává s tvým Hnízdem.', time: left > 0, dots: true };
        if (s.faze === 'ceka') return { title: 'Čeká se na soupeře', text: note || 'Hra začne, až odvetu přijme a dá Hrát.', time: true, dots: true };
        return { title: 'Soupeř ještě míchá', text: note || 'Hra začne, až dá Hrát nebo až doběhne čas.', time: true, dots: true };
    };

    // ui, app, conn, lobby jako v duel-lide-ui.js, uid = účet, choiceOf(příprava, plán) → volba pro server, big = velikost obrázku soupeře,
    // host = { toDeck(), toPeople(), begin(hra, soupeř, balíček), screen(název), nameOf(hráč) }
    const create = ({ ui, app, conn, lobby, uid, choiceOf, big, host }) => {
        let mix = null; // duel-lide-michani.js, null = nemíchá se
        let info = null; // { id, friend, deck, first = volba při otevření, edited = hráč ji změnil }
        let opening = false;
        let note = '';
        let painted = '';
        let ticker = 0;
        let chip = null;
        const state = () => mix.state();
        const waiting = () => Boolean(mix) && (state().hotovo || state().stav !== 'bezi');
        const choice = () => { const now = ui.current(); return choiceOf(now.prep, now.plan); };
        const fields = (x) => ({ pick: x.pick || null, picks: x.picks || [], others: x.others || [], looks: x.looks || {} });
        const same = (a, b) => Lide.canon(a) === Lide.canon(b);
        const later = (fn, ms) => setTimeout(fn, ms);

        // --- Co hráč poslal do hry a co mu zbylo na příště ---
        const sent = () => ui.sent() || {};
        const chosen = ({ prep, plan }) => ui.sent({ hra: '', seed: prep.seed, choice: choiceOf(prep, plan) });
        const bind = (id) => { const last = sent(); if (last.choice && !last.hra) ui.sent({ ...last, hra: id }); };
        // Nabídka na příští hru. Upravený balíček z odvety, která nezačala, platí jen se svou nabídkou půjčených karet
        const offer = async () => {
            const { next } = sent();
            if (next) { const kept = await lobby.offer(false); if (kept.seminko === next.seed) return { seed: next.seed, ...fields(next.choice) }; }
            return { seed: (await lobby.offer()).seminko };
        };
        const keep = () => { const { next, ...last } = sent(); const now = choice(); info.edited = !same(now, info.first); ui.sent(info.edited ? { ...last, next: { seed: ui.getPrep().seed, choice: now } } : last); };

        // --- Čas ---
        const timeHtml = () => `<b data-dx-cas>${clock(mix.left())}</b>`;
        const versus = () => (mix ? `<span class="dx-mich-cas" data-dx-hodiny role="timer" aria-label="Zbývající čas">${timeHtml()}<small data-dx-popis>${state().faze === 'ceka' ? 'na přijetí' : 'do hry'}</small></span>` : '');
        const put = (el, text) => { const next = Karta.glue(text); if (el && el.textContent !== next) el.textContent = next; };
        // Štítek je tam, kde čas jinak není: v hlavičce při změně tvorů a nahoře nad otevřeným oknem
        const placeChip = () => {
            const box = document.querySelector('[data-duel-float] .du-wrap');
            const place = !mix || state().stav !== 'bezi' ? null : box || (document.querySelector('[data-duel] [data-dx-hodiny]') ? null : document.getElementById('header-chips'));
            if (!place) { if (chip) { chip.remove(); chip = null; } return; }
            if (!chip) {
                chip = document.createElement('span');
                chip.setAttribute('role', 'timer');
                chip.setAttribute('aria-label', 'Zbývající čas');
                chip.dataset.dxHodiny = 'stitek';
                chip.innerHTML = `<i data-lucide="timer"></i><span data-dx-nove role="status"></span>${timeHtml()}`;
                ui.renderIcons(chip);
            }
            chip.className = `dx-mich-stitek${box ? ' dx-mich-nad' : ''}`;
            if (box ? chip.parentElement !== box : chip.nextElementSibling !== place) { if (box) box.appendChild(chip); else place.before(chip); }
        };
        // Soupeř přijal. Hláška aplikace by štítek s časem zakryla, proto to tam na chvíli řekne sám
        const accepted = () => {
            ui.sound.play('duel-nalezeno');
            app.vibrate('record');
            const mine = chip;
            if (!mine) { ui.toast('Soupeř přijal odvetu. Hra začne, až dáte Hrát oba.'); return; }
            const say = (text) => { mine.querySelector('[data-dx-nove]').textContent = text; mine.dataset.nove = text && '1'; };
            say('Soupeř přijal');
            later(() => say(''), NEWS);
        };
        const paintTime = () => {
            placeChip();
            const left = mix.left();
            document.querySelectorAll('[data-dx-cas]').forEach(el => put(el, clock(left)));
            document.querySelectorAll('[data-dx-hodiny]').forEach(el => { el.dataset.low = left <= Michani.LOW ? '1' : ''; });
            put(document.querySelector('[data-dx-popis]'), state().faze === 'ceka' ? 'na přijetí' : 'do hry');
            put(document.querySelector('[data-dx-souper]'), foeText(state()));
        };

        // --- Obrazovka po Hrát ---
        const button = (act, text, cls = '') => `<button type="button" class="dv-go${cls}" data-duel-act="${act}">${text}</button>`;
        const html = (t) => {
            const { hero } = ui.plan();
            return `<section class="dv dx-lobby" data-duel="odveta" data-stav="${t.end ? state().kod : t.time ? 'ceka' : 'zacina'}">
                <div class="dx-pair"><div class="dv-side">${Hrdina.portraitHtml(hero)}<b>${esc(hero.name)}</b><small>tvůj hrdina</small></div>
                    <span class="dv-vs" aria-label="proti"><i data-lucide="swords"></i></span>
                    <div class="dv-side"><span class="dx-av dx-av-big${t.dots ? ' dx-pulse' : ''}">${app.avatar(info.friend, big)}</span><b>${esc(host.nameOf(info.friend))}</b><small>soupeř</small></div></div>
                <div class="dx-state" role="status"><h2>${esc(t.title)}</h2>${t.time ? `<span class="dx-mich-zbyva" data-dx-hodiny role="timer" aria-live="off">Zbývá ${timeHtml()}</span>` : ''}${t.text ? `<p>${esc(t.text)}</p>` : ''}${t.dots ? '<span class="dx-dots" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</div>
                <div class="dv-actions">${t.end ? button('odveta-zpet', 'Zpátky k přátelům') : state().stav === 'zacina' ? '' : button('odveta-odejit', 'Odejít', ' dv-go-light')}</div>
            </section>`;
        };
        const draw = (force = true) => {
            if (!mix || !ui.here() || ui.playing()) return;
            const t = waitText(state(), { left: mix.left(), note, edited: info.edited });
            const next = JSON.stringify(t);
            if (!force && next === painted) return;
            painted = next;
            host.screen('cekani');
            ui.draw(html(t));
            paintTime();
        };
        const changed = () => { if (!mix) return; if (waiting()) draw(false); else paintTime(); };

        // --- Hodiny, pozadí a odchod jinam ---
        const tick = () => {
            if (!mix) return;
            if (!ui.here()) { if (state().stav === 'konec') finish(); else leave(true); return; }
            if (waiting()) draw(false);
            paintTime();
        };
        const onWake = () => { if (!mix) return; if (document.hidden) mix.hide(); else mix.wake(); };
        const run = (on) => {
            clearInterval(ticker);
            ticker = on ? setInterval(tick, 200) : 0;
            const listen = on ? 'addEventListener' : 'removeEventListener';
            document[listen]('visibilitychange', onWake);
            window[listen]('online', onWake);
        };
        const finish = () => { if (mix) mix.close(); mix = null; painted = ''; run(false); placeChip(); };

        // Odveta začíná: r = odpověď serveru. again = po obnovení stránky, rozdělaný výběr zůstal v přípravě
        const open = async ({ id, friend, deck = [], r, again = false }) => {
            if (mix || opening) return;
            const last = sent();
            const known = last.hra === id && last.choice ? last : null;
            let seed = known ? known.seed : '';
            // Hru rozehrálo jiné zařízení: minulý balíček telefon nezná, složí doporučený ze stejné nabídky a server ho ověří
            if (!known) { opening = true; try { seed = (await lobby.offer(false)).seminko; } catch (error) { /* ověření se nepovede a hraje se s minulým */ } opening = false; }
            const old = ui.getPrep() || {};
            ui.endGame();
            const from = again && old.odveta === id && old.seed === seed ? old : known ? known.choice : { pick: old.pick, looks: old.looks };
            ui.newPrep({ ...(seed ? { seed } : {}), foe: HUMAN, friend, invite: '', odveta: id, step: 'prehled', ...fields(from) });
            note = '';
            info = { id, friend, deck, first: known ? known.choice : choice() };
            mix = Michani.create({
                id, device: app.device(), rpc: conn.rpc, verify: (x) => lobby.deck(x), now: ui.now, later, cancel: (timer) => clearTimeout(timer), base: known && known.choice, choice,
                onChange: changed, onMix: accepted,
                onAuto: () => { ui.closeBox(); ui.newPrep({ ...ui.getPrep(), step: 'prehled' }); }, onOld: (why) => { note = OLD[why]; },
                onGame: begin, onEnd: () => { ui.closeBox(); app.mark(null); keep(); draw(); }
            });
            app.mark({ uid, id, friend: { id: friend.id, display_name: host.nameOf(friend), avatar: friend.avatar, color: friend.color }, michani: true, at: Date.now() });
            conn.call({ co: 'probud' }).catch(() => {});
            run(true);
            mix.take(r);
            if (!mix || !mix.live()) return;
            mix.start();
            if (!waiting()) host.toDeck();
        };
        // used = volba, se kterou server hru založil. Když ji telefon neví, minulý balíček zapomene a v příští odvetě ho nechá ověřit
        const begin = (hra, used) => {
            const now = ui.current();
            const { friend } = info;
            ui.sent(used ? { hra, seed: ui.getPrep().seed, choice: used } : null);
            const { deck } = used && same(used, choice()) ? now : info;
            finish();
            ui.closeBox();
            if (note) ui.toast(note);
            host.begin(hra, friend, deck || []);
        };
        // away = hráč otevřel jinou obrazovku aplikace
        const leave = (away = false) => {
            const { friend } = info;
            const job = mix.leave();
            keep();
            finish();
            app.mark(null);
            if (away) ui.toast('Odveta skončila.'); else { ui.closeBox(); host.toPeople(); }
            job.then(hra => {
                if (!hra) return;
                if (ui.here() && !ui.playing()) { ui.toast('Odveta už mezitím začala.'); host.begin(hra, friend, []); return; }
                app.mark({ uid, id: hra, friend, left: true, at: Date.now() });
                ui.toast('Odveta už začala. Hra čeká v Karetním duelu.');
            });
        };
        const askLeave = () => ui.openBox(`<h2>Odejít z odvety?</h2><p class="du-box-note">Hra nezačne a nic se nezapočítá.</p>${button('close', 'Zůstat')}${button('odveta-odejit', 'Odejít', ' dv-go-light')}`, 'Odejít z odvety');

        const actions = { 'odveta-odejit': () => leave(), 'odveta-zpet': () => { finish(); host.toPeople(); } };

        return {
            active: () => Boolean(mix) || opening, running: () => opening || Boolean(mix && mix.live()), waiting, draw, versus, open, chosen, bind, offer, clock: () => { if (mix) paintTime(); },
            ready: () => { ui.closeBox(); mix.ready(); },
            foeNote: () => (mix ? `<small data-dx-souper>${foeText(state())}</small>` : ''),
            // Zpět: ze změny tvorů na balíček, z balíčku ven. Když už míchají oba, hra o soupeře přijde, proto se telefon zeptá
            back: () => {
                if (!mix) return opening;
                if (state().stav === 'konec') actions['odveta-zpet']();
                else if (state().stav === 'bezi') { if (!waiting() && (ui.getPrep() || {}).step === 'vlastni') return false; if (state().faze === 'micha') askLeave(); else leave(); }
                return true;
            },
            // Po obnovení stránky: kept = značka v zařízení. Vrací true, když se odveta nebo její výsledek otevřely
            resume: async (kept) => {
                const r = Date.now() - kept.at < RECENT ? await conn.rpc('duel_pulse', { p_game: kept.id, p_ver: 1000000, p_device: app.device(), p_take: false, p_background: false }).catch(() => null) : null;
                const o = r && !r.jinde && r.odveta;
                if (!o || !(o.ja || o.odesel || o.hra)) { app.mark(null); return false; }
                ui.park();
                await open({ id: kept.id, friend: kept.friend, r: o, again: true });
                return true;
            },
            actions,
            close: () => { if (!mix) return; if (state().stav === 'bezi') leave(true); else finish(); }
        };
    };

    return { RECENT, OLD, clock, foeText, waitText, create };
});
