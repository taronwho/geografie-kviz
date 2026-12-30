// Karetní duel proti lidem: záložka Lidé, pozvánka a čekání na druhého (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.5 až 98.7 a 98.21).
// Načte se jen účtu, kterému server hru proti lidem otevřel (duel-nacteni.js LIDE). Hra samotná je v duel-lide-hra-ui.js.
// Průběh: kamarád nebo pozvánka → balíček (stejná obrazovka jako proti botům, nabídku karet losuje server) → server balíček ověří →
// zvoucí čeká na odpověď, pozvaný rovnou hraje. Pozvánka žije, dokud se zvoucí ptá serveru (duel_home), po zavření aplikace do 45 s zanikne.
// Náhodného soupeře hledá duel-hledani-ui.js (98.23), odtud má záložku, balíček a vstup do hry.
// Míchání balíčků před Odvetou má duel-lide-michani-ui.js (98.26).
// Příprava v duel-ui.js má u hry s kamarádem foe HUMAN, friend = kdo je soupeř, invite = číslo jeho pozvánky (jen u pozvaného), random = náhodný soupeř.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-odmeny.js') : root.MudrlantDuelOdmeny,
        isNode ? require('./duel-odmeny-ui.js') : root.MudrlantDuelOdmenyUi,
        isNode ? require('./duel-hrdina-ui.js') : root.MudrlantDuelHrdina,
        isNode ? require('./duel-verze.js') : root.MudrlantDuelVerze,
        isNode ? require('./duel-lide.js') : root.MudrlantDuelLide,
        isNode ? require('./duel-lide-hra-ui.js') : root.MudrlantDuelLideHra,
        isNode ? require('./duel-lide-odveta-ui.js') : root.MudrlantDuelLideOdveta,
        isNode ? require('./duel-hledani-ui.js') : root.MudrlantDuelHledaniUi,
        isNode ? require('./duel-lide-michani-ui.js') : root.MudrlantDuelLideMichaniUi
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelLideUi = api;
})(typeof self !== 'undefined' ? self : this, (Karta, Odmeny, OdmenyUi, Hrdina, Verze, Lide, Hra, Odveta, HledaniUi, MichaniUi) => {
    'use strict';
    const { esc } = Karta;
    const { HUMAN } = Odmeny;
    const AVATAR = 'h-10 w-10 text-xl';
    const BIG = 'h-16 w-16 text-3xl';
    const nameOf = (person) => String((person && person.display_name) || 'Hráč').trim();
    // Kolik kamarádů se vejde bez posouvání: výška okna bez hlavičky, hrdiny, záložek a nadpisů, řádek má 62 px, pozvánka 122 px.
    // rows = řádky nad kamarády (náhodný soupeř, rozehraná hra s botem)
    const roomFor = (height, blocks, rows = 0) => height - 356 - blocks * 122 - rows * 66;
    const pageSize = (height, blocks, wide = true, rows = 0) => Math.max(rows ? 1 : 2, Math.floor(roomFor(height, blocks, rows) / 62)) * (wide ? 2 : 1);
    // Pruh ligy (duel-liga-ui.js, 98.24) ukážeme, jen když pod ním zbude aspoň jeden řádek kamarádů. Pozvánka má přednost
    const STRIP = 66;
    // Ukazatel výher do Hnízda nad seznamem (duel-hnizdo-ui.js weekHtml). Na nízkém telefonu se místo něj schová text o odměnách
    const WEEK = 59;
    // Pozvánka od hráče s jinou verzí karet se přijmout nedá
    const VERSION = { moje_stara: 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.', jeho_stara: 'Čeká se, až si tvůj přítel aktualizuje aplikaci.' };
    const VERSION_MS = 60000; // jak často se ptát, co je právě na stránce
    const FRIENDS_MS = 60000; // po jaké době načíst přátele znovu
    // newest = telefon má stejnou verzi jako stránka, takže starou má ten druhý
    const versionText = (verze, newest) => VERSION[verze === 'moje_stara' && newest ? 'jeho_stara' : verze] || '';
    // Obrazovka po odeslání pozvánky podle stavu na serveru: { title, text, dots = pořád se čeká, again = jde pozvat znovu }
    const KEEP = 'Nech aplikaci otevřenou. Když ji zavřeš, pozvánka do minuty zanikne.';
    const waitText = (stav, name) => ({
        balicek: { title: 'Kontroluje se balíček', text: 'Server ho porovnává s tvým Hnízdem.', dots: true },
        ceka: { title: `${name} má tvoji pozvánku`, text: KEEP, dots: true },
        pripravuje: { title: `${name} si chystá balíček`, text: KEEP, dots: true },
        prijata: { title: 'Hra začíná', text: `Hraješ proti hráči ${name}.`, dots: true },
        navrat: { title: 'Vracíš se do hry', text: `Hraješ proti hráči ${name}.`, dots: true },
        odmitnuta: { title: `${name} teď hrát nechce`, text: 'Zkus to později nebo pozvi někoho jiného.', dots: false },
        vyprsela: { title: 'Pozvánka vypršela', text: `${name} na ni neodpovídá.`, dots: false, again: true }
    })[stav] || null;

    // ui = napojení z duel-ui.js (joinPeople), app = napojení aplikace: { connect: { auth, config, fetch }, friends() → řádky přátel, avatar(hráč,
    //   velikost) → HTML, activity(čas) → { level, text }, dot(level) → HTML, saveNest() → slib true, device(), vibrate(název),
    //   marked() a mark({ uid, id, friend, kept, at } | null) = rozehraná hra zapamatovaná v zařízení,
    //   noteHome(odpověď duel_home), liga = liga duelu (duel-liga-ui.js people), nebo nic }
    const create = ({ ui, app, first = null }) => {
        const uid = ui.uid();
        const conn = Lide.connect(app.connect);
        let home = first; // poslední odpověď duel_home
        let friends = null; // null = ještě se nenačetli, false = nejde to
        let loadedAt = 0, strangers = ''; // kdy se načetli naposledy a pozvánky od hráčů, kteří v seznamu nebyli
        let page = 0;
        let wait = null; // čekání { friend, stav, deck, choice }
        let shown = ''; // co je na obrazovce: lide, soupere, balicek, cekani
        let working = false;
        let entering = '';
        let net = null;
        let promised = 0; // do kdy platí zmáčknutá Odveta: hráč, který mezitím odešel k přátelům, se do nové hry vrátí sám
        const later = (fn, ms) => setTimeout(fn, ms);
        const cancel = (timer) => clearTimeout(timer);
        // Odměny za hry, i za ty, u kterých hráč okno výsledku neviděl
        const claims = Odmeny.createClaims({
            rpc: (id) => conn.rpc('duel_claim', { p_game: id }), read: () => ui.owed(), write: (value) => ui.owed(value), odmeny: ui.odmeny,
            late: (prize) => ui.toast(OdmenyUi.lateText(prize))
        });
        const payLate = () => claims.payLate((home && home.odmeny) || []);

        const lobby = Lide.createLobby({
            rpc: conn.rpc, call: conn.call, motor: Verze.MOTOR, priprava: Verze.PRIPRAVA, later, cancel, now: ui.now, saveNest: app.saveNest,
            onChange: (next) => {
                home = next;
                if (app.noteHome) app.noteHome(next);
                if (ui.playing()) return;
                if (!ui.here()) { leaveWait(); lobby.stop(); return; }
                if (!home.pristup) { lobby.stop(); return; }
                payLate();
                checkVersion();
                if (home.hra && home.hra.stav === 'ceka') hledani.pick(home.hra.id);
                if (wait) { watchInvite(); return; }
                if (home.hra && !home.hra.potvrdit && promised > ui.now()) { promised = 0; again(home.hra.id, home.hra.souper, true); return; }
                const prep = ui.getPrep() || {};
                if (prep.invite && shown === 'balicek' && !working && !invites().some(x => x.id === prep.invite)) { ui.toast('Pozvánka už neplatí.'); toPeople(); return; }
                // Zve ho někdo, kdo v seznamu ještě není (přátelé jsou spolu teprve chvíli)
                const fresh = shown === 'lide' && friends ? invites().filter(x => x.od && !personOf(x.od.id)).map(x => x.id).join() : '';
                if (fresh && fresh !== strangers) { strangers = fresh; loadFriends(); }
                if (shown === 'lide' || shown === 'soupere') repaint();
            }
        });
        // Po návratu do aplikace nebo po výpadku sítě se telefon na pozvánky zeptá hned
        const wake = () => { if (!document.hidden) lobby.wake(); };
        document.addEventListener('visibilitychange', wake);
        window.addEventListener('online', wake);
        const fail = (error) => ui.toast(error && error.message && error.kod ? error.message : Lide.BAD_LINK);
        const invites = () => ((home && home.zvou) || []);
        const invited = (id) => invites().find(x => x.id === id);
        // Databáze pozná starší verzi podle toho, která na server přišla dřív. Hned po vydání nových karet tu novou ještě nezná a radila by
        // aktualizovat hráči, který už ji má. Telefon se proto zeptá, co je právě na stránce: kdo ji má stejnou, ten čeká na přítele
        let newest = false, askedAt = 0;
        const adviceOf = (x) => versionText(x.verze, newest);
        const checkVersion = () => {
            if (newest || ui.now() - askedAt < VERSION_MS || !invites().some(x => x.verze === 'moje_stara')) return;
            askedAt = ui.now();
            conn.call({ co: 'probud' }).then(r => { if (r && r.motor && r.motor === Verze.MOTOR) { newest = true; repaint(); } }).catch(() => {});
        };
        const personOf = (id) => (friends || []).find(x => x.id === id) || null;

        // --- Záložka Lidé ---
        const loadFriends = async () => {
            loadedAt = ui.now();
            const rows = await app.friends().catch(() => null);
            friends = rows ? rows.filter(x => x.status === 'accepted') : friends || false;
            repaint();
        };
        let painted = '';
        const repaint = () => { const next = `${shown}|${shown === 'lide' ? html() : `${invites().length}${newest}`}`; if (next === painted || !ui.here() || ui.playing()) return; ui.render(); };
        const personHtml = (person, note, dot = '') => `<span class="dx-av">${app.avatar(person, AVATAR)}${dot}</span><span class="dx-name"><b>${esc(nameOf(person))}</b>${note ? `<small>${esc(note)}</small>` : ''}</span>`;
        const button = (act, text, { id = '', cls = '', icon = '', off = false } = {}) => `<button type="button" class="dv-go${cls}" data-duel-act="${act}"${id ? ` data-id="${esc(id)}"` : ''}${off ? ' disabled' : ''}>${icon ? `<i data-lucide="${icon}"></i>` : ''}${text}</button>`;
        const running = () => Boolean(home && home.hra && home.hra.stav !== 'ceka');
        const gameHtml = () => (running() ? `<div class="dx-card" data-dx-game><div class="dx-person">${personHtml(home.hra.souper, 'Máte rozehranou hru')}</div><div class="dx-row">${button('lide-zpet-do-hry', 'Vrátit se do hry', { icon: 'swords', off: working })}</div></div>` : '');
        const inviteHtml = (x) => `<div class="dx-card" data-dx-invite="${esc(x.id)}"><div class="dx-person">${personHtml(x.od, adviceOf(x) || 'Zve tě do hry')}</div><div class="dx-row">${adviceOf(x) ? '' : button('lide-prijmout', 'Hrát', { id: x.id, icon: 'play', off: working })}${button('lide-odmitnout', 'Odmítnout', { id: x.id, cls: ' dv-go-light', off: working })}</div></div>`;
        const emptyHtml = (title, text, more = '') => `<div class="dx-empty"><p><b>${title}</b>${text}</p>${more}</div>`;
        const html = () => {
            const blocks = [gameHtml(), ...invites().slice(0, 1).map(inviteHtml)].filter(Boolean);
            const inner = typeof window === 'undefined' ? 640 : window.innerHeight;
            const height = inner > 700 && ui.odmeny.nestView() ? inner - WEEK : inner;
            const league = (rows) => (app.liga && roomFor(height - STRIP, blocks.length, rows) >= 62 ? app.liga.strip(home && home.ja) : '');
            // Server do konce měsíce další hry nezakládá
            if (home && home.plno && !running()) return `${league(0)}${emptyHtml('Hry proti lidem mají plno', 'Další půjdou hrát od nového měsíce. S botem hrát můžeš dál.')}`;
            const rows = running() ? [] : hledani.rows();
            const strip = league(rows.length);
            const head = `${blocks.length || rows.length ? `<div class="dx-cards">${blocks.join('')}${rows.join('')}</div>` : ''}${strip}`;
            if (running()) return head;
            if (friends === null) return `${head}${emptyHtml('Načítají se přátelé', '')}`;
            if (friends === false) return `${head}${emptyHtml('Přátelé se nenačetli', 'Zkontroluj připojení k internetu.', button('lide-znovu', 'Zkusit znovu', { cls: ' dv-go-light' }))}`;
            if (!friends.length) return `${head}${emptyHtml('Zatím nemáš žádné přátele', 'Přidáš je na záložce Soupeři.')}`;
            // Kdo hráče zrovna zve, má nahoře pozvánku a v seznamu podruhé není. Zvou-li ho dva, druhý je první v seznamu
            const first = invites()[0];
            const calls = (x) => invites().find(y => y !== first && y.od && y.od.id === x.id);
            const rest = friends.filter(x => !first || !first.od || first.od.id !== x.id).sort((x, y) => Boolean(calls(y)) - Boolean(calls(x)));
            if (!rest.length) return head;
            const size = pageSize(strip ? height - STRIP : height, blocks.length, true, rows.length);
            const pages = Math.ceil(rest.length / size);
            page = Math.min(page, pages - 1);
            const list = rest.slice(page * size, (page + 1) * size);
            return `${head}<div class="dx-friends">${list.map(x => { const a = app.activity(x.last_seen); return `<button type="button" class="dx-friend" data-duel-act="lide-pozvat" data-id="${esc(x.id)}"${working ? ' disabled' : ''}>${personHtml(x, calls(x) ? adviceOf(calls(x)) || 'Zve tě do hry' : a.text, app.dot(a.level))}</button>`; }).join('')}</div>
                ${pages > 1 ? `<div class="dx-pages"><button type="button" class="dv-link" data-duel-act="lide-strana" data-id="-1" aria-label="Předchozí přátelé"${page ? '' : ' disabled'}><i data-lucide="chevron-left"></i></button><span>${page + 1} z ${pages}</span><button type="button" class="dv-link" data-duel-act="lide-strana" data-id="1" aria-label="Další přátelé"${page < pages - 1 ? '' : ' disabled'}><i data-lucide="chevron-right"></i></button></div>` : ''}`;
        };

        // --- Příprava hry s kamarádem ---
        // Dokud se čeká na server, jsou tlačítka vypnutá, ať klepnutí neudělá totéž dvakrát
        const job = async (run) => {
            if (working) return;
            working = true;
            repaint();
            try { await run(); } catch (error) { fail(error); } finally { working = false; repaint(); }
        };
        const prepare = (friend, invite = '') => job(async () => {
            conn.call({ co: 'probud' }).catch(() => {}); // probuzení funkce, než si hráč balíček prohlédne (98.16)
            const offer = await michani.offer();
            if (!ui.here() || ui.playing()) return;
            if (invite) lobby.preparing(invite);
            ui.newPrep({ ...offer, foe: HUMAN, friend, invite, step: 'prehled' });
            shown = 'balicek';
            ui.render();
        });
        const firstHtml = (act, id = '') => `<h2>Hraješ poprvé?</h2><p class="du-box-note">Krátká lekce ti ukáže, jak se hraje.</p>${button('lekce', 'Lekce Základy', { id: 'zaklady', icon: 'graduation-cap' })}${button(act, 'Hrát hned', { id, cls: ' dv-go-light' })}`;
        const choose = (id) => {
            const friend = personOf(id);
            if (!friend) return;
            const call = invites().find(x => x.od && x.od.id === id && !adviceOf(x));
            if (call) { prepare(friend, call.id); return; }
            if (ui.played()) { prepare(friend); return; }
            ui.openBox(firstHtml('lide-hrat-hned', id), 'První hra');
        };
        const toPeople = () => { wait = null; painted = ''; ui.newPrep({}); ui.showTab('lide'); ui.render(); };
        const choiceOf = (prep, plan) => ({ pick: Array.isArray(prep.pick) ? prep.pick : null, picks: prep.picks || [], others: plan.others, looks: prep.looks || {}, hero: plan.hero.ref || '' });
        const start = ({ prep, plan, deck }) => {
            if (michani.active()) { michani.ready(); return; }
            if (wait) return;
            michani.chosen({ prep, plan });
            if (prep.random) { hledani.start({ choice: choiceOf(prep, plan), deck, hero: plan.hero }); return; }
            hledani.leave();
            wait = { friend: prep.friend, invite: prep.invite || '', stav: 'balicek', deck, choice: choiceOf(prep, plan) };
            ui.render();
            send();
        };
        const send = async () => {
            const mine = wait;
            mine.stav = 'balicek';
            draw();
            try {
                await lobby.deck(mine.choice);
                if (wait !== mine) return;
                const r = mine.invite ? await lobby.accept(mine.invite) : await lobby.invite(mine.friend.id);
                if (wait !== mine) { lobby.cancel(); return; }
                if (r.hra) { mine.stav = 'prijata'; draw(); enter(r.hra, mine); return; }
                mine.stav = 'ceka';
                draw();
            } catch (error) {
                if (wait !== mine) return;
                wait = null;
                fail(error);
                if (error.kod === 'pryc' || error.kod === 'pritel') toPeople(); else { shown = 'balicek'; ui.render(); }
            }
        };
        const watchInvite = () => {
            const x = lobby.mine();
            if (!wait || !x || ['prijata', 'navrat', 'balicek'].includes(wait.stav)) return;
            if (x.hra) { wait.stav = 'prijata'; draw(); enter(x.hra, wait); return; }
            if (x.stav === 'zrusena') { toPeople(); return; }
            if (x.stav !== wait.stav && waitText(x.stav, '')) { wait.stav = x.stav; draw(); }
        };
        const leaveWait = () => { if (!wait) return; if (['balicek', 'ceka', 'pripravuje'].includes(wait.stav)) lobby.cancel(); wait = null; };

        // --- Čekání na druhého ---
        const waitHtml = () => {
            const name = nameOf(wait.friend);
            const t = waitText(wait.stav, name);
            const { hero } = ui.plan();
            return `<section class="dv dx-lobby" data-duel="cekani" data-stav="${wait.stav}">
                <div class="dx-pair"><div class="dv-side">${Hrdina.portraitHtml(hero)}<b>${esc(hero.name)}</b><small>tvůj hrdina</small></div>
                    <span class="dv-vs" aria-label="proti"><i data-lucide="swords"></i></span>
                    <div class="dv-side"><span class="dx-av dx-av-big${t.dots ? ' dx-pulse' : ''}">${app.avatar(wait.friend, BIG)}</span><b>${esc(name)}</b><small>soupeř</small></div></div>
                <div class="dx-state" role="status"><h2>${esc(t.title)}</h2><p>${esc(t.text)}</p>${t.dots ? '<span class="dx-dots" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</div>
                <div class="dv-actions">${t.again ? button('lide-pozvat-znovu', 'Pozvat znovu', { icon: 'send' }) : ''}${['prijata', 'navrat'].includes(wait.stav) ? '' : t.dots ? button('lide-zrusit', wait.invite ? 'Zpátky' : 'Zrušit pozvánku', { cls: ' dv-go-light' }) : button('lide-zpet', 'Zpátky k přátelům', { cls: t.again ? ' dv-go-light' : '' })}</div>
            </section>`;
        };
        const draw = () => { if (wait && ui.here() && !ui.playing()) { shown = 'cekani'; painted = ''; ui.draw(waitHtml()); } };

        // --- Vstup do hry ---
        // Obnovená stránka nebo zavřená aplikace: podle značky v zařízení se hráč vrátí rovnou do hry (98.6). Konec hry ji smaže. Kdo ze hry
        // odejde sám (left), má ji v řádku Čeká na tebe a sama se mu neotevře
        const mark = (id, friend, kept) => app.mark(id ? { uid, id, friend: { id: friend.id, display_name: nameOf(friend), avatar: friend.avatar, color: friend.color }, kept, at: Date.now() } : null);
        const back = (text) => { if (text) ui.toast(text); net = null; ui.endGame(); if (ui.here()) toPeople(); };
        // Hru převzalo jiné zařízení: tady jde jen převzít zpátky
        let away = null;
        const elsewhere = (id, friend) => {
            away = { id, friend };
            back('');
            if (ui.here()) ui.openBox(`<h2>Hraješ na jiném zařízení</h2><p class="du-box-note">Soupeř je ${esc(nameOf(friend))}. Hra běží dál.</p>${button('lide-tady', 'Pokračovat tady', { icon: 'swords' })}<button type="button" class="dv-go dv-go-light" data-duel-act="close">Zavřít</button>`, 'Hraješ na jiném zařízení');
        };
        const again = (id, friend, take) => { wait = { friend, stav: 'navrat', deck: [] }; draw(); return enter(id, { friend, take }); };
        // take = převzít hru, i když běží na jiném zařízení: hraje ten, kdo ji otevře naposledy
        const enter = async (id, { friend, deck = [], take = true }) => {
            if (entering === id) return;
            entering = id;
            lobby.stop();
            const game = Lide.createGame({
                id, device: app.device(), call: conn.call, rpc: conn.rpc, now: ui.now, later, cancel, ask: home && home.davka ? { davka: home.davka } : {},
                key: () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`), hidden: () => document.hidden,
                onNews: () => { if (net) net.news(); }, onFix: (x) => { if (net) net.fix(x); }, onLink: () => { if (net) net.link(); }, onGone: (kod, text) => { if (net) net.gone(kod, text); }
            });
            let r = await game.enter();
            if (take && r.chyba && r.chyba.kod === 'jinde') r = await conn.rpc('duel_pulse', { p_game: id, p_ver: 0, p_device: app.device(), p_take: true }).then(() => game.enter(), () => r);
            for (let n = 0; n < 10 && r.stav === 'ceka' && ui.here(); n++) { await new Promise(done => later(done, 1000)); r = await game.enter(); }
            entering = '';
            if (!ui.here() || ui.playing()) { game.close(); wait = null; return; }
            if (!r.msg && r.chyba && r.chyba.kod === 'jinde') { game.close(); elsewhere(id, friend); return; }
            if (!r.msg) { game.close(); if (r.chyba && r.chyba.kod !== 'server') mark(''); back(r.chyba ? r.chyba.text : Lide.BAD_LINK); return; }
            const name = nameOf(friend);
            const kept = app.marked();
            const old = kept && kept.uid === uid && kept.id === id && kept.kept ? kept.kept : {};
            mark(id, friend, old);
            if (deck.length) michani.bind(id);
            wait = null;
            shown = 'hra';
            net = Hra.create({
                game, name, avatar: app.avatar(friend, 'h-9 w-9 text-lg'), question: ui.question, showImage: ui.showImage, claim: (result) => claims.claim(id, result),
                reward: (result, late) => { const prize = claims.reward(id, result); if (late && prize) ui.toast(OdmenyUi.lateText(prize)); return prize; }, sound: (what, how) => ui.sound.play(what, how), vibrate: app.vibrate, now: ui.now, speed: ui.speed, liga: app.liga,
                gone: (kod, text) => (kod === 'jinde' ? elsewhere(id, friend) : back(text)), closed: (over) => { const now = app.marked(); if (over) mark(''); else if (now && now.id === id) app.mark({ ...now, left: true, at: Date.now() }); }, remember: (now) => mark(id, friend, now),
                rematch: ({ live }) => Odveta.create({
                    id, device: app.device(), rpc: conn.rpc, now: ui.now, later, cancel, live, toast: ui.toast, sound: (what) => ui.sound.play(what), wants: (until) => { promised = until; },
                    mix: (r) => { promised = 0; net = null; michani.open({ id, friend, deck, r }); },
                    start: (hra) => { promised = 0; net = null; ui.endGame(); if (ui.here()) { wait = { friend, stav: 'prijata', deck }; draw(); enter(hra, { friend, deck }); } }
                })
            });
            ui.openNet({ net, foe: { human: true, id: friend.id, name, person: friend, hero: r.msg.view.p[1].hero }, view: r.msg.view, deck, kept: old });
        };

        // --- Náhodný soupeř ---
        const prepareRandom = () => job(async () => {
            conn.call({ co: 'probud' }).catch(() => {});
            const offer = await michani.offer();
            if (!ui.here() || ui.playing()) return;
            ui.newPrep({ ...offer, foe: HUMAN, friend: null, invite: '', random: true, step: 'prehled' });
            shown = 'balicek';
            ui.render();
        });
        const hledani = HledaniUi.create({
            ui, app, conn, motor: Verze.MOTOR, lobby,
            host: {
                toPeople, fail, nameOf, blocked: (x) => Boolean(adviceOf(x)), prepare: prepareRandom, toDeck: () => { shown = 'balicek'; ui.render(); },
                begin: (id, friend, deck) => { wait = { friend, stav: 'prijata', deck }; draw(); enter(id, wait); }
            }
        });

        // --- Míchání balíčků před Odvetou ---
        const michani = MichaniUi.create({
            ui, app, conn, lobby, uid, choiceOf, big: BIG,
            host: { toPeople, nameOf, screen: (name) => { shown = name; painted = ''; }, toDeck: () => { lobby.stop(); shown = 'balicek'; ui.render(); }, begin: (id, friend, deck) => { wait = { friend, stav: 'prijata', deck }; draw(); enter(id, wait); } }
        });

        const actions = {
            ...hledani.actions,
            ...michani.actions,
            'hledani-nahodny': () => {
                if (ui.played()) { prepareRandom(); return; }
                ui.openBox(firstHtml('hledani-hrat-hned'), 'První hra');
            },
            'hledani-hrat-hned': () => { ui.closeBox(); prepareRandom(); },
            'lide-pozvat': (el) => choose(el.dataset.id),
            liga: () => app.liga.open(),
            'lide-hrat-hned': (el) => { const friend = personOf(el.dataset.id); ui.closeBox(); if (friend) prepare(friend); },
            'lide-prijmout': (el) => { const x = invited(el.dataset.id); if (x) prepare(x.od, x.id); },
            'lide-odmitnout': (el) => { const { id } = el.dataset; if (home) home = { ...home, zvou: invites().filter(x => x.id !== id) }; lobby.refuse(id); repaint(); },
            'lide-zpet-do-hry': () => { const { hra } = home || {}; if (hra) again(hra.id, hra.souper, true); },
            'lide-tady': () => { ui.closeBox(); if (away) again(away.id, away.friend, true); },
            'lide-strana': (el) => { page = Math.max(0, page + Number(el.dataset.id)); repaint(); },
            'lide-znovu': () => { friends = null; repaint(); loadFriends(); },
            'lide-zrusit': () => { const { invite, friend } = wait; leaveWait(); if (invite) { ui.newPrep({ ...ui.getPrep(), foe: HUMAN, friend, invite, step: 'prehled' }); ui.render(); } else toPeople(); },
            'lide-zpet': () => toPeople(),
            'lide-pozvat-znovu': () => { if (wait) send(); }
        };

        return {
            uid, HUMAN, actions, start, html,
            badge: () => invites().length,
            waiting: () => Boolean(wait) || michani.waiting() || hledani.shown(), draw: () => { if (wait) draw(); else if (michani.waiting()) michani.draw(); else hledani.draw(); },
            // Míchání před Odvetou: běží, čas uprostřed přehledu balíčku a čas nad oknem, které se právě otevřelo
            mixing: michani.running, versus: michani.versus, clock: michani.clock,
            // Okno výzvy nad hrou: zpět ho zavře, nebo nic neudělá. askSaved = nová hra s botem by přepsala rozehranou
            over: hledani.over, askSaved: hledani.askSaved,
            // Strana soupeře na přehledu balíčku a text tlačítka pod ním
            side: (prep) => (prep.random ? hledani.side() : `<div class="dv-side dv-side-foe"><span class="dx-av dx-av-big">${app.avatar(prep.friend, BIG)}</span><b>${esc(nameOf(prep.friend))}</b>${michani.foeNote() || '<small>soupeř</small>'}</div>`),
            startText: (prep) => (michani.active() ? 'Hrát' : prep.random ? 'Najít soupeře' : prep.invite ? 'Hrát' : 'Pozvat do hry'),
            // Obrazovky před hrou řeknou, co je vidět. Dokud na nich hráč je, ptá se telefon serveru na pozvánky
            shown: (what) => {
                shown = what;
                michani.clock();
                painted = `${shown}|${shown === 'lide' ? html() : invites().length}`;
                if (app.liga) app.liga.mountStrip(document.querySelector('.dx-people'));
                // Seznam se po minutě načte znovu potichu, ať sedí noví přátelé i to, kdo je zrovna aktivní
                if (what === 'lide' && (friends === null || ui.now() - loadedAt > FRIENDS_MS)) loadFriends();
                const prep = ui.getPrep() || {};
                if (!michani.active() && (['lide', 'soupere'].includes(what) || prep.foe === HUMAN)) lobby.start(); else lobby.stop();
            },
            // Zpět: z čekání zruší pozvánku, z balíčku na přátele
            back: () => {
                const prep = ui.getPrep() || {};
                if (wait) { if (!['prijata', 'navrat'].includes(wait.stav)) actions['lide-zrusit'](); return true; }
                if (michani.active()) return michani.back();
                if (hledani.back()) return true;
                if (prep.foe !== HUMAN || prep.step === 'vlastni') return false;
                toPeople();
                return true;
            },
            // Po otevření duelu: rozehraná hra proti člověku má přednost, její čas běží. Hra s botem zůstane uložená. known = home je čerstvé.
            // Hra zapamatovaná v zařízení se otevře, i když mezitím skončila: hráč uvidí výsledek. Jinému zařízení ji ale sama nevezme
            resume: async (known) => {
                if (!known) { try { await lobby.load(); } catch (error) { return false; } }
                const kept = app.marked();
                const { hra } = home || {};
                if (!ui.here() || wait || net || michani.active() || !home.pristup) return false;
                if (kept && kept.michani && kept.uid === uid && kept.friend && !hra) return michani.resume(kept);
                const mine = kept && kept.uid === uid && kept.friend && (!hra || hra.id === kept.id) ? kept : null;
                // Nalezený soupeř z minulého spuštění čeká na potvrzení: okno se ukáže nad tím, co je otevřené
                if (!mine && hra && hra.stav === 'ceka') { hledani.pick(hra.id); return false; }
                if (!mine && !hra) return false;
                ui.park();
                ui.newPrep({});
                again(mine ? mine.id : hra.id, mine ? mine.friend : hra.souper, !mine);
                return true;
            },
            // Odkaz ./?tab=multi&duel=<id> z upozornění: číslo pozvánky
            openInvite: async (id) => {
                try { await lobby.load(); } catch (error) { fail(error); return; }
                const x = invited(id);
                if (!x) ui.toast('Pozvánka už neplatí.'); else if (adviceOf(x)) ui.toast(adviceOf(x)); else if (home.hra) ui.toast('Nejdřív dohraj rozehranou hru.'); else prepare(x.od, x.id);
            },
            close: () => { michani.close(); hledani.close(); leaveWait(); lobby.stop(); }
        };
    };

    return { HUMAN, VERSION, versionText, nameOf, pageSize, waitText, create };
});
