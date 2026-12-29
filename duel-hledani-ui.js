// Karetní duel proti lidem: obrazovky hledání náhodného soupeře (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.23). Logika je v duel-hledani.js,
// záložku Lidé, balíček a vstup do hry má duel-lide-ui.js, která tenhle modul skládá.
// - Obrazovka hledání: hráč na ní čeká a nalezená hra začne hned.
// - Hledání na pozadí: hráč si mezitím vybírá bota nebo s ním hraje. V hlavičce i ve hře je štítek s časem, klepnutí otevře okno Hledá se soupeř.
//   Nalezeného soupeře pak musí do 20 s potvrdit v okně nad hrou. Hra s botem pod oknem stojí i s časem na otázku. Po přijetí se uloží a jde
//   dohrát ze záložky Lidé, po odmítnutí běží dál.
// - Okna visí přímo v <body>: překreslení obrazovky ani konec přehrávání je nezavřou.
// - Že server hledá podle skryté úrovně, se nikde neříká, ani že má soupeř podobné karty (98.8).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta, isNode ? require('./duel-hrdina-ui.js') : root.MudrlantDuelHrdina, isNode ? require('./duel-hledani.js') : root.MudrlantDuelHledani);
    if (isNode) module.exports = api;
    else root.MudrlantDuelHledaniUi = api;
})(typeof self !== 'undefined' ? self : this, (Karta, Hrdina, Hledani) => {
    'use strict';
    const { esc } = Karta;
    const GUARD = 600; // okno výzvy se objeví samo, klepnutí určené hře pod ním ještě neplatí
    const time = (ms) => { const n = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
    const TITLE = 'Hledá se soupeř';
    const NEWS = { nepotvrdil: 'Soupeř hru nepotvrdil. Hledá se dál.', odesel: 'Soupeř mezitím odešel. Hledá se dál.' };
    // Co říct při hledání: { title, text }. late = půl minuty se nikdo nenašel, bot = hráč si mezitím hraje nebo vybírá bota
    const searchText = (s, { late = false, bot = false } = {}) => ({
        title: TITLE,
        text: !s.spojeni ? 'Spojení vypadlo. Hledá se dál, jakmile se vrátí.' : bot ? 'Až se někdo najde, ukáže se výzva.' : NEWS[s.zprava]
            || (late ? 'Zatím se nikdo nenašel. Zahraj si s botem, hledá se dál.' : 'Hra začne hned, jak se někdo najde. Nech aplikaci otevřenou.')
    });
    // Proč hledání skončilo samo: { title, text, again = jde hledat znovu, bot = nabídnout hru s botem }
    const endText = (s) => ({
        nepotvrzeno: { title: 'Soupeř už nečeká', text: 'Na potvrzení hry bylo 20 sekund. Hledání skončilo.', again: true },
        dlouho: { title: 'Hledání skončilo', text: 'Aplikace byla dlouho na pozadí.', again: true },
        balicek: { title: 'Hledání skončilo', text: s.text, again: true },
        plno: { title: 'Hledání skončilo', text: s.text, bot: true },
        pauza: { title: 'Hledání skončilo', text: s.text, bot: true }
    })[s.kod] || { title: 'Hledání skončilo', text: s.text };

    // ui, app = jako v duel-lide-ui.js, conn = spojení, lobby = pozvánky a ověření balíčku,
    // host = { toPeople(), toDeck(), prepare(), begin(id, soupeř, balíček), fail(chyba), nameOf, blocked(pozvánka) = přijmout nejde }
    const create = ({ ui, app, conn, motor, lobby, host }) => {
        let open = false; // hráč je na obrazovce hledání
        let checking = false; // server ověřuje balíček
        let mine = null; // s čím hráč hledá { choice, deck, hero }
        let box = false; // okno otevřené ze štítku
        let no = 0;
        let ticker = 0;
        let lock = null; // rozsvícený displej
        let painted = '', seen = '', last = '';
        let el = null, chip = null, shownAt = 0;
        let pending = null; // nová hra s botem, která by přepsala rozehranou
        const postponed = new Set(); // pozvánky, na které hráč při hledání odpoví později
        const refused = new Set(); // odmítnuté, i když je server ještě chvíli posílá
        const search = Hledani.create({
            rpc: conn.rpc, call: conn.call, motor, now: ui.now, later: (fn, ms) => setTimeout(fn, ms), cancel: (timer) => clearTimeout(timer),
            free: () => open && !ui.playing(), hidden: () => document.hidden, deck: () => (mine ? lobby.deck(mine.choice) : Promise.reject(Object.assign(new Error('Nejdřív si připrav balíček.'), { kod: 'balicek' }))),
            onChange: () => changed(), onGame: (game) => enter(game), onLost: () => ui.toast('Nalezená hra nezačala.')
        });
        const state = () => search.state();
        const busy = () => checking || search.active();
        const late = () => ui.now() - state().od >= Hledani.OFFER;
        const invite = () => state().zvou.find(x => !host.blocked(x) && !refused.has(x.id)) || null;

        const button = (act, text, { id = '', cls = '', icon = '', off = false } = {}) => `<button type="button" class="dv-go${cls}" data-duel-act="${act}"${id ? ` data-id="${esc(id)}"` : ''}${off ? ' disabled' : ''}>${icon ? `<i data-lucide="${icon}"></i>` : ''}${text}</button>`;
        const LIGHT = ' dv-go-light';
        const inviteRow = (x, off) => `<div class="dx-card" data-dx-invite="${esc(x.id)}"><div class="dx-person"><span class="dx-av">${app.avatar(x.od, 'h-10 w-10 text-xl')}</span><span class="dx-name"><b>${esc(host.nameOf(x.od))}</b><small>Zve tě do hry</small></span></div>
            <div class="dx-row">${button('hledani-prijmout', 'Hrát', { id: x.id, icon: 'play', off })}${button('hledani-odmitnout', 'Odmítnout', { id: x.id, cls: LIGHT, off })}</div></div>`;
        const elapsed = (cls = '') => `<b class="dx-hl-cas${cls}" data-hl-cas>${time(ui.now() - state().od)}</b>`;
        const secondsLeft = () => Math.max(0, Math.ceil((state().konci - ui.now()) / 1000));
        const countdown = () => `<span class="du-time dx-hl-zbyva" role="timer" data-hl-zbyva>${secondsLeft()}</span>`;
        const botButton = (cls = '') => button('hledani-bot', ui.saved() ? 'Dohrát hru s botem' : 'Zahrát si zatím s botem', { icon: 'bot', cls });

        // --- Obrazovka hledání ---
        const unknown = (pulse) => `<span class="dx-av dx-av-big dx-hl-kdo${pulse ? ' dx-pulse' : ''}" aria-hidden="true">?</span>`;
        const screenHtml = () => {
            const s = state();
            const ended = s.stav === 'konec' ? endText(s) : null;
            const guest = s.stav === 'hleda' ? invite() : null;
            const t = checking ? { title: 'Kontroluje se balíček', text: 'Server ho porovnává s tvým Hnízdem.' } : ended || (s.stav === 'zacina' ? { title: 'Hra začíná', text: '' }
                : s.stav === 'ceka' ? { title: 'Soupeř se našel', text: 'Čeká se, až hru potvrdí.' } : searchText(s, { late: late() }));
            const wait = !ended;
            const hero = (mine && mine.hero) || ui.plan().hero;
            return `<section class="dv dx-lobby dx-hledani" data-duel="hledani" data-stav="${checking ? 'balicek' : s.stav}">
                <div class="dx-pair"><div class="dv-side">${Hrdina.portraitHtml(hero)}<b>${esc(hero.name)}</b><small>tvůj hrdina</small></div>
                    <span class="dv-vs" aria-label="proti"><i data-lucide="swords"></i></span>
                    <div class="dv-side">${unknown(wait)}<b>${s.stav === 'ceka' || s.stav === 'zacina' ? 'Soupeř' : 'Kdo to bude?'}</b><small>náhodný soupeř</small></div></div>
                <div class="dx-state" role="status"><h2>${esc(t.title)}</h2>${s.stav === 'ceka' ? countdown() : s.stav === 'hleda' && !checking ? elapsed() : ''}${t.text ? `<p>${esc(t.text)}</p>` : ''}${wait && s.stav !== 'ceka' ? '<span class="dx-dots" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</div>
                ${guest ? inviteRow(guest, s.posila) : ''}
                <div class="dx-hl-akce">${ended && ended.again ? button('hledani-znovu', 'Hledat znovu', { icon: 'search' }) : ''}${(ended && ended.bot) || (s.stav === 'hleda' && !checking && late() && !guest) ? botButton() : ''}${s.stav === 'zacina' ? ''
                    : ended ? button('hledani-zavrit', 'Zpátky', { cls: ended.again || ended.bot ? LIGHT : '' }) : button('hledani-zrusit', 'Zrušit hledání', { cls: LIGHT })}</div>
            </section>`;
        };
        const draw = (force = true) => {
            if (!open || !ui.here() || ui.playing()) return;
            const s = state();
            const next = [checking, s.stav, s.kod, s.spojeni, s.zprava, s.posila, late(), (invite() || {}).id].join('|');
            if (!force && next === painted) return;
            painted = next;
            ui.draw(screenHtml());
        };

        // --- Okno nad hrou a nad výběrem ---
        const kind = () => {
            const s = state();
            if (!ui.here()) return '';
            if (s.stav === 'potvrdit') return 'vyzva';
            if (open || checking) return '';
            if (['ceka', 'zacina', 'konec'].includes(s.stav)) return s.stav;
            if (s.stav !== 'hleda' || s.minula) return '';
            const guest = invite();
            if (guest && !postponed.has(guest.id) && !lobby.running()) return 'pozvanka';
            return box ? 'okno' : '';
        };
        const boxHtml = (what) => {
            const s = state();
            const playing = ui.bot();
            const back = playing ? 'Hrát dál' : 'Zavřít';
            const wrap = (label, html) => `<div class="du-veil" data-duel-act="hledani-vedle"></div><div class="du-box du-box-small dx-hl-box" role="alertdialog" aria-modal="true" tabindex="-1" aria-label="${esc(label)}" data-hl-okno="${what}">${html}</div>`;
            const note = (text) => (text ? `<p class="du-box-note">${esc(text)}</p>` : '');
            if (what === 'vyzva') {
                const text = playing === 'bot' ? 'Hra s botem se uloží a dohraješ ji později.' : playing === 'lekce' ? 'Lekce skončí. Najdeš ji znovu pod tlačítkem Lekce.' : '';
                return wrap('Našel se soupeř', `<h2>Našel se soupeř. Hrát?</h2>${countdown()}${note(text)}${button('hledani-hrat', 'Hrát', { icon: 'swords', off: s.posila })}${button('hledani-ted-ne', 'Teď ne<small>hledání skončí</small>', { cls: LIGHT, off: s.posila })}`);
            }
            if (what === 'ceka') return wrap('Čeká se na soupeře', `<h2>Čeká se na soupeře</h2>${countdown()}${note('I druhý hráč musí hru potvrdit.')}${button('hledani-zrusit', 'Zrušit', { cls: LIGHT })}`);
            if (what === 'zacina') return wrap('Hra začíná', '<h2>Hra začíná</h2><span class="dx-dots" aria-hidden="true"><i></i><i></i><i></i></span>');
            if (what === 'konec') {
                const t = endText(s);
                return wrap(t.title, `<h2>${esc(t.title)}</h2>${note(t.text)}${t.again ? button('hledani-znovu', 'Hledat znovu', { icon: 'search' }) : ''}${button('hledani-zavrit', back, { cls: t.again ? LIGHT : '' })}`);
            }
            const guest = invite();
            if (what === 'pozvanka') return wrap('Pozvánka do hry', `<h2>${esc(host.nameOf(guest.od))} tě zve do hry</h2><span class="dx-av dx-av-big">${app.avatar(guest.od, 'h-16 w-16 text-3xl')}</span>${note(playing === 'bot' ? 'Hra s botem se uloží a dohraješ ji později.' : '')}${button('hledani-prijmout', 'Hrát', { id: guest.id, icon: 'play', off: s.posila })}${button('hledani-odmitnout', 'Odmítnout<small>hledá se dál</small>', { id: guest.id, cls: LIGHT, off: s.posila })}`);
            const t = searchText(s, { bot: true });
            return wrap(TITLE, `<h2>${TITLE}</h2>${elapsed()}${note(t.text)}${guest ? inviteRow(guest, s.posila) : ''}${button('hledani-vedle', back)}${button('hledani-zrusit', 'Zrušit hledání', { cls: LIGHT })}`);
        };
        const paintBox = () => {
            const what = kind();
            if (!what) { if (el) { el.remove(); el = null; seen = ''; ui.freeze(false); } return; }
            const s = state();
            const next = [what, s.kod, s.spojeni, s.posila, ui.bot(), (invite() || {}).id].join('|');
            if (next === seen) return;
            const fresh = !el || seen.split('|')[0] !== what;
            seen = next;
            if (!el) {
                el = document.createElement('div');
                el.className = 'du du-float-box dx-nad';
                el.dataset.duelNad = '1';
                el.addEventListener('click', onTap);
                document.body.appendChild(el);
            }
            if (fresh) shownAt = Date.now();
            el.innerHTML = `<div class="du-wrap"><div class="du-layer du-modal">${Karta.glueHtml(boxHtml(what))}</div></div>`;
            ui.renderIcons(el);
            ui.freeze(true);
            if (fresh) el.querySelector('[role="alertdialog"]').focus({ preventScroll: true });
        };
        const onTap = (event) => {
            const hit = event.target.closest('[data-duel-act]');
            if (hit && !hit.disabled && Date.now() - shownAt >= GUARD) actions[hit.dataset.duelAct](hit);
        };

        // --- Štítek s časem: v hlavičce aplikace, ve hře vedle křížku ---
        const placeChip = () => {
            const s = state();
            const want = ui.here() && !open && s.stav === 'hleda' && !s.minula;
            const place = !want ? null : ui.playing() ? (ui.root() || document).querySelector('.du-wrap') : document.getElementById('header-chips');
            if (!place) { if (chip) { chip.remove(); chip = null; } return; }
            if (!chip) {
                chip = document.createElement('button');
                chip.type = 'button';
                chip.dataset.duelStitek = '1';
                chip.setAttribute('aria-label', `${TITLE}. Otevřít hledání`);
                chip.innerHTML = '<span><i data-lucide="search"></i><small>Hledá se</small><b data-hl-cas></b></span>';
                chip.querySelector('b').textContent = time(ui.now() - s.od);
                ui.renderIcons(chip);
                chip.addEventListener('click', (event) => { event.stopPropagation(); box = true; paintBox(); });
            }
            chip.className = `dx-hl-stitek${ui.playing() ? ' dx-hl-stitek-hra' : ''}`;
            if (ui.playing() ? chip.parentElement !== place : chip.nextElementSibling !== place) { if (ui.playing()) place.appendChild(chip); else place.before(chip); }
        };

        // --- Hodiny ---
        const wakeLock = async () => {
            const want = open && busy() && !document.hidden;
            if (!want) { if (lock) { const old = lock; lock = null; old.release().catch(() => {}); } return; }
            if (lock || !navigator.wakeLock) return;
            try { const next = await navigator.wakeLock.request('screen'); if (lock || !open) next.release().catch(() => {}); else { lock = next; next.addEventListener('release', () => { if (lock === next) lock = null; }); } } catch (error) { /* telefon to nedovolí, hledá se i tak */ }
        };
        const tick = () => {
            if (!ui.here()) { close(); return; } // odchod na jinou obrazovku aplikace
            placeChip();
            paintBox();
            const s = state();
            const texts = [['[data-hl-cas]', time(ui.now() - s.od)], ['[data-hl-zbyva]', String(secondsLeft())]];
            for (const [selector, text] of texts) for (const node of document.querySelectorAll(selector)) if (node.textContent !== text) node.textContent = text;
            draw(false);
        };
        const onWake = () => { search.wake(); wakeLock(); };
        const onKey = (event) => { if (event.key !== 'Escape' || !el) return; event.stopImmediatePropagation(); event.preventDefault(); aside(); };
        const run = (on) => {
            if (on === Boolean(ticker)) return;
            if (on) { ticker = setInterval(tick, 250); document.addEventListener('visibilitychange', onWake); window.addEventListener('online', onWake); window.addEventListener('keydown', onKey, true); return; }
            clearInterval(ticker);
            ticker = 0;
            document.removeEventListener('visibilitychange', onWake);
            window.removeEventListener('online', onWake);
            window.removeEventListener('keydown', onKey, true);
        };
        const changed = () => {
            const s = state();
            if (s.stav !== last) {
                if (s.stav === 'potvrdit' || (s.stav === 'ceka' && last === 'hleda')) { ui.sound.play('duel-nalezeno'); app.vibrate('record'); }
                last = s.stav;
            }
            if (s.zprava && !open) { const text = NEWS[s.zprava]; search.seen(); ui.toast(text); return; }
            run(busy() || s.stav === 'konec' || s.stav === 'zacina');
            if (s.stav !== 'hleda') box = false;
            placeChip();
            paintBox();
            draw(false);
            wakeLock();
        };

        // --- Co udělá hráč ---
        // Z přehledu balíčku: server ho ověří a začne se hledat
        const start = async (info) => {
            mine = info;
            open = true;
            checking = true;
            box = false;
            painted = '';
            lobby.stop();
            const job = (no += 1);
            changed();
            draw();
            try { await lobby.deck(info.choice); } catch (error) {
                if (job !== no) return;
                checking = open = false;
                changed();
                host.fail(error);
                if (ui.here() && !ui.playing()) host.toDeck();
                return;
            }
            if (job !== no) return;
            checking = false;
            search.start();
        };
        // Hra je na serveru. Rozehraná hra s botem se uloží a její čas stojí
        const enter = ({ id, souper }) => {
            const deck = mine ? mine.deck : [];
            open = false;
            if (!ui.here()) { search.stop(); ui.toast('Soupeř se našel. Hra čeká v Karetním duelu.'); return; }
            ui.park();
            search.stop();
            host.begin(id, souper || { id: '', display_name: 'Soupeř' }, deck);
        };
        const cancel = async () => {
            const [was, screen] = [busy(), open];
            no += 1;
            checking = open = box = false;
            const job = search.cancel();
            if (screen && ui.here() && !ui.playing()) host.toPeople(); else if (was) ui.toast('Hledání soupeře skončilo.');
            const game = await job;
            if (!game) return;
            if (ui.here()) ui.toast('Soupeř se našel těsně před zrušením.');
            enter(game);
        };
        const refuse = () => { const screen = open; open = false; search.refuse(); if (screen) host.toPeople(); else ui.toast('Hledání soupeře skončilo.'); };
        const finish = () => { const screen = open; open = false; search.seen(); if (screen) host.toPeople(); };
        const close = () => { open = false; if (busy()) cancel(); else search.stop(); };
        // Klepnutí vedle okna, Escape a šipka zpět: okno hledání a pozvánka se zavřou, na výzvu se musí odpovědět tlačítkem
        const aside = () => { const what = kind(); if (what === 'okno') box = false; else if (what === 'pozvanka') postponed.add(invite().id); else if (what === 'konec') finish(); paintBox(); };
        const resumeBot = () => { lobby.stop(); ui.closeBox(); ui.resumeBot(); };
        const toBot = () => {
            const ended = state().stav === 'konec';
            open = false;
            if (ended) search.stop();
            if (ui.saved()) resumeBot(); else { ui.newPrep({}); ui.showTab('boti'); ui.render(); }
            search.wake();
            placeChip();
        };
        const back = () => { if (state().stav === 'konec') finish(); else if (state().stav !== 'zacina') cancel(); return true; };
        const actions = {
            'hledani-zrusit': () => { cancel(); },
            'hledani-hrat': () => { search.confirm(); },
            'hledani-ted-ne': () => refuse(),
            'hledani-zavrit': () => finish(),
            'hledani-vedle': () => aside(),
            'hledani-znovu': () => { if (!mine || ui.playing()) { again(); return; } search.stop(); start(mine); },
            'hledani-bot': () => toBot(),
            'hledani-ukazat': () => { if (!search.active()) return; open = true; painted = ''; lobby.stop(); draw(); placeChip(); search.wake(); wakeLock(); },
            'hledani-prijmout': (hit) => { const x = state().zvou.find(y => y.id === hit.dataset.id); if (x) search.take(() => lobby.accept(x.id), x.od).catch(host.fail); },
            'hledani-odmitnout': (hit) => { const { id } = hit.dataset; refused.add(id); lobby.refuse(id); changed(); },
            'bot-dohrat': () => { pending = null; resumeBot(); },
            'bot-nova': () => { const go = pending; pending = null; ui.closeBox(); if (go) go(); }
        };
        // Hledat znovu z okna nad hrou s botem: hledá se rovnou na pozadí. Bez balíčku (aplikace se mezitím zavřela) se nejdřív vybere
        const again = () => { if (mine) search.start(); else { finish(); host.prepare(); } };
        // Nová hra s botem by rozehranou přepsala: nejdřív se zeptat
        const askSaved = (go) => {
            pending = go;
            ui.openBox(`<h2>Máš rozehranou hru</h2><p class="du-box-note">Soupeř je ${esc(ui.saved().name)}. Když začneš novou hru s botem, tahle zmizí.</p>${button('bot-dohrat', 'Dohrát ji', { icon: 'play' })}${button('bot-nova', 'Začít novou', { cls: LIGHT })}`, 'Máš rozehranou hru');
        };

        // --- Řádky v záložce Proti lidem ---
        const row = (act, icon, title, text) => `<button type="button" class="dx-friend dx-hl-radek" data-duel-act="${act}"><span class="dx-hl-ikona"><i data-lucide="${icon}"></i></span><span class="dx-name"><b>${esc(title)}</b><small>${esc(text)}</small></span><i data-lucide="chevron-right"></i></button>`;
        const rows = () => {
            const saved = ui.saved();
            return [search.active() ? row('hledani-ukazat', 'search', TITLE, 'Klepnutím se k hledání vrátíš') : row('hledani-nahodny', 'search', 'Náhodný soupeř', 'Zahraješ si s někým, kdo taky hledá'), saved ? row('bot-dohrat', 'bot', 'Rozehraná hra s botem', `Dohrát hru, soupeř je ${saved.name}`) : ''].filter(Boolean);
        };

        return {
            start, actions, rows, askSaved, close, draw,
            shown: () => open,
            back: () => (open ? back() : false),
            // Otevřené okno: zpět ho zavře, nebo nic neudělá
            over: () => { if (!el) return false; aside(); return true; },
            // Přehled balíčku: strana soupeře
            side: () => `<div class="dv-side dv-side-foe">${unknown(false)}<b>Náhodný soupeř</b><small>kdo zrovna hledá</small></div>`,
            // Nalezená hra z minulého spuštění, která ještě čeká na potvrzení
            pick: (hra) => { if (!busy()) search.start({ hra }); },
            // Hra s přítelem začíná jinudy, hledání tím končí
            leave: () => { if (busy()) cancel(); }
        };
    };

    return { GUARD, NEWS, time, searchText, endText, create };
});
