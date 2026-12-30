// Karetní duel: dlaždice na záložce Soupeři, okno Novinka a načtení hry až při otevření (docs/sovicka/85-karetni-duel.md, oddíly 85.28 a 85.39).
// Při startu aplikace se načte jen tenhle malý soubor. Ostatní skripty duelu (SCRIPTS) se vloží do stránky na pozadí, jakmile je dlaždice
// vidět (nejpozději po klepnutí), a obrázky (icons/duel) se stahují, až jsou potřeba. Skripty má service worker v precache (DUEL_OPEN
// v sw.js se mění spolu s OPEN, hlídá test), obrázky ukládá až po prvním použití.
// Hnízdo (záložka Duel v profilu, Do duelu v albu, nest-duel-ui.js) potřebuje jen karty: loadCards načte začátek SCRIPTS (CARDS).
// OPEN je jediný vypínač duelu pro všechny (oddíl 85.35), zapnutý od 23. 12. 2026: kdo hru vidí i odměny za ni (XP, Odvaha, odpovědi do
// zbytku hry). S false je duel jen pro vývojářský účet, nic se nezapisuje a odměny jsou jen jako náhled.
// Hra proti lidem (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.21 a 98.31) má vlastní skripty LIDE. Načtou se, až když server po otevření
// duelu řekne, že ji účet smí hrát (duel_home). Od 25. 12. 2026 ji smí každý přihlášený (PEOPLE), proto jsou i v precache.
// Nový skript duelu: přidat do SCRIPTS (závislosti dřív), do .github/workflows/pages.yml a obrazovky do tailwind.config.js
// (hlídá tests/duel-nacteni.test.js).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelNacteni = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const OPEN = true;
    const KEY = 'mudrlant.duel';
    const XP_KEY = 'mudrlant.duelXp'; // dnešní XP z duelů a vyplacené hry (duel-odmeny.js)
    const PARKED = 'mudrlant.duelUcty'; // odložená uložení duelu ostatních účtů v zařízení { účet: uložení }
    const KNOWN = 'mudrlant.duelUcet'; // účet, o kterém server v tomhle zařízení řekl, že je vývojářský
    const SCRIPTS = ['duel-katalog.js', 'duel-okruhy.js', 'duel.js', 'duel-balicek.js', 'duel-hnizdo.js',
        'duel-karta-alba-ui.js', 'duel-texty.js', 'duel-skorapky-ui.js', 'duel-symboly.js', 'duel-karta-ui.js', 'duel-profil-ui.js', 'duel-losovani.js', 'duel-boti.js', 'duel-odmeny.js', 'duel-hnizdo-ui.js', 'duel-portrety.js', 'duel-portret-ui.js', 'duel-mrizka-ui.js', 'duel-hrdina-ui.js', 'duel-odmeny-ui.js', 'duel-deska-ui.js', 'duel-kroky.js', 'duel-zaznam-ui.js', 'duel-efekty-ui.js', 'duel-pohyb-ui.js', 'duel-tahani-ui.js', 'duel-nahled-ui.js', 'duel-otazka-ui.js', 'duel-navod-ui.js', 'duel-lekce.js', 'duel-lekce-ui.js', 'duel-sestava-ui.js', 'duel-vejce-ui.js', 'duel-vyber-ui.js', 'duel-predem.js', 'duel-ui.js'];

    // Hra proti lidem: spojení se serverem, pozvánky a hra. duel-server.js je i v telefonu kvůli zprávám a časům
    const LIDE = ['duel-verze.js', 'duel-server.js', 'duel-lide.js', 'duel-pauza-ui.js', 'duel-lide-hra-ui.js', 'duel-lide-odveta-ui.js', 'duel-lide-michani.js', 'duel-lide-michani-ui.js', 'duel-hledani.js', 'duel-hledani-ui.js', 'duel-lide-ui.js'];
    // Hra proti lidem je otevřená všem (na serveru duel_settings pristup = "vsichni"): kdo je přihlášený, vidí hned záložku Proti lidem a na
    // dlaždici pozvánky. S false jen účty, kterým ji server už někdy otevřel (LIDE_KEY)
    const PEOPLE = true;
    const LIDE_KEY = 'mudrlant.duelLide'; // účet, kterému v tomhle zařízení server hru proti lidem otevřel
    const KEEP_MS = 60 * 60000; // do kdy se telefon do rozehrané hry vrací sám
    const NEWS_WAIT = 2500; // jak dlouho okno Nová pravidla počká na odpověď serveru, jestli nečeká hra s člověkem
    const LIDE_ASK = 15000; // jak často se dlaždice ptá na pozvánky (jen u LIDE_KEY)

    const CARDS = SCRIPTS.slice(0, SCRIPTS.indexOf('duel-profil-ui.js') + 1);

    // Skripty se stahují souběžně a spouštějí v pořadí SCRIPTS (async = false), protože si každý při načtení bere předchozí z window.
    // Když se některý nestáhne, příště se načte znovu on i všechny za ním (ty už mohly běžet bez něj)
    const loaded = new Set();
    const loadScript = (src, doc) => new Promise((resolve, reject) => {
        const el = doc.createElement('script');
        el.async = false;
        el.src = src;
        el.onload = () => { loaded.add(src); resolve(); };
        el.onerror = () => { el.remove(); reject(new Error(`Skript ${src} se nenačetl`)); };
        doc.head.appendChild(el);
    });
    let line = Promise.resolve(); // načítání jdou po sobě, takže nic se nevloží dvakrát ani v jiném pořadí
    const loadList = (files, doc) => {
        const job = line.then(async () => {
            const wanted = files.filter(src => !loaded.has(src));
            const results = await Promise.allSettled(wanted.map(src => loadScript(src, doc)));
            const bad = results.findIndex(r => r.status === 'rejected');
            if (bad < 0) return;
            wanted.slice(bad).forEach(src => loaded.delete(src));
            throw results[bad].reason;
        });
        line = job.catch(() => {});
        return job;
    };
    const load = (doc = root.document) => loadList(SCRIPTS, doc).then(() => root.MudrlantDuelUI);
    const loadCards = (doc = root.document) => loadList(CARDS, doc).then(() => root.MudrlantDuelProfil);
    // Obrázky hry potom taky (duel-predem.js, oddíl 85.42), jednou za spuštění
    const images = () => { if (root.MudrlantDuelPredem) root.MudrlantDuelPredem.start(); };
    // Předem na pozadí, jakmile je dlaždice vidět, ať se hra po klepnutí otevře hned. Bez sítě se nic nestane, načte se po klepnutí
    let warmed = false;
    const warm = () => {
        if (warmed || !root.document) return;
        warmed = true;
        const run = () => { load().then(images).catch(() => { warmed = false; }); };
        if (root.requestIdleCallback) root.requestIdleCallback(run, { timeout: 1500 }); else setTimeout(run, 300);
    };

    // Text na dlaždici podle uložené hry (duel-ui.js parseSave ji pak ověří celou)
    // Hrdina zvolený jen pro duel (85.38) v uložení duelu: stejné pole hero čte a píše ovladač (duel-ui.js parseSave, SAVE_V hlídá test)
    const SAVE_V = 1;
    const isMine = (raw, uid) => Boolean(raw) && raw.v === SAVE_V && raw.uid === uid;
    const heroOf = (raw, uid) => (isMine(raw, uid) && typeof raw.hero === 'string' ? raw.hero : '');
    const withHero = (raw, uid, hero) => ({ ...(isMine(raw, uid) ? raw : { v: SAVE_V, uid }), hero });
    // idle = liga duelu, když ji hráč má (duel-liga-ui.js)
    const tileText = (raw, uid, idle = '') => (raw && raw.uid === uid && raw.game ? 'Máš rozehranou hru' : idle || 'Karetní hra s tvory');

    // --- Okno Novinka: Duel proti lidem (98.31), dřív Karetní duel (85.39) ---
    // Ukáže ho jednou každému app.js (openNews): na hlavní obrazovce chvíli po otevření aplikace, až nic jiného neběží. Že ho hráč viděl,
    // jde do stavu Hnízda (Nest.seeHint HINT), a tím do účtu. signed = přihlášený hráč
    const NEWS = { ID: 'duel-lide-2026-12', HINT: 'novinkaLide', TITLE: 'Novinka: Duel proti lidem' };
    NEWS.lines = (signed) => [
        'V\u00a0Karetním duelu teď hraješ i\u00a0proti lidem.',
        ...(signed ? ['Pozvi přítele, nebo si nech najít soupeře.', 'Máš vlastní ligu a\u00a0za ni rámečky profilu.'] : ['K\u00a0hraní proti lidem se přihlas.']),
        'Duel najdeš v\u00a0záložce Soupeři.'
    ];
    // Úplně nový hráč: ještě nic nehrál, nebo hrál poprvé až dnes. Aplikaci teprve poznává, okno počká na další den
    NEWS.newcomer = ({ xp = 0, counters = {} } = {}, today = '') => !xp || ((counters.days || 0) <= 1 && counters.lastDay === today);
    NEWS.html = ({ signed, primary, secondary }) => `
        <div id="news-dialog" data-news="${NEWS.ID}" class="flex flex-col gap-3">
            <div class="flex items-end justify-center gap-1 rounded-2xl bg-gradient-to-b from-gold-100 to-emerald-100 px-3 pt-3 pb-2 dark:from-brand-900 dark:to-emerald-950">
                <img src="icons/duel/souper-veverka.webp" alt="" class="h-20 w-20 object-contain" draggable="false">
                <img src="icons/duel/dlazdice.webp" alt="" class="h-28 w-28 object-contain drop-shadow-md" draggable="false">
                <img src="icons/duel/souper-liska.webp" alt="" class="h-20 w-20 object-contain" draggable="false">
            </div>
            <ul class="flex flex-col gap-1.5">
                ${NEWS.lines(signed).map(line => `<li class="flex items-start gap-2 text-sm font-semibold leading-snug text-slate-700 dark:text-slate-200"><i data-lucide="check" class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"></i><span class="min-w-0 flex-1">${line}</span></li>`).join('')}
            </ul>
            <button type="button" data-news-go class="${primary}">Zahrát si</button>
            <button type="button" data-close class="${secondary}">Teď ne</button>
        </div>`;

    // --- Uložení duelu podle účtu (85.39) ---
    // Pod KEY leží uložení toho, kdo hrál naposledy. Než ho jiný účet na stejném zařízení přepíše, odloží se pod PARKED a po návratu
    // se zase vezme: rozehraná hra, hrdina ani nevyplacená odměna tak nezmizí a nikomu jinému nepřijdou. Po odhlášení se hraje dál za
    // poslední účet (postup-ucty.js owner). Duel z telefonu, kde ještě žádný účet nebyl (uid ''), přejde tomu, kdo se přihlásí, stejně
    // jako XP a Kvíz dne. Má-li ten vlastní rozehranou hru, počká, až ji dohraje. store: { read(klíč), write(klíč, hodnota), uid() = čí duel je }
    const PARKED_MAX = 4;
    const GUEST = 'host'; // hra bez účtu začatá tlačítkem Hraje tu někdo jiný (postup-ucty.js)
    const NEXT = '+'; // účet+ = jeho druhá rozehraná hra, počká, až dohraje tu svou
    const live = (save) => Boolean(save && (save.game || save.due));
    const adopt = (mine, guest, uid) => (!mine ? { ...guest, uid } : {
        ...mine, ...(live(guest) ? { game: guest.game || null, prep: guest.prep || null, ...(guest.due ? { due: guest.due } : {}) } : {}),
        ...(mine.nest || guest.nest ? { nest: [...(mine.nest || []), ...(guest.nest || [])] } : {}),
        last: mine.last || guest.last, tips: { ...guest.tips, ...mine.tips }, hero: mine.hero || guest.hero
    });
    const createSaves = ({ read, write, uid }) => {
        const ok = (save) => Boolean(save) && typeof save === 'object' && save.v === SAVE_V && typeof save.uid === 'string';
        const parked = () => { const all = read(PARKED); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; };
        // Do počtu účtů se nepočítá hra bez účtu ani druhá rozehraná hra
        const extra = (id) => !id || id === GUEST || id.endsWith(NEXT);
        const park = (all) => { const accounts = Object.keys(all).filter(id => !extra(id)).slice(-PARKED_MAX); return write(PARKED, Object.fromEntries(Object.entries(all).filter(([id]) => extra(id) || accounts.includes(id)))); };
        // taken = uložení pod KEY si value právě vzala celé, takže se neodkládá: kdyby se aplikace zavřela uprostřed, dostal by ho ještě další účet
        const put = (value, taken = false) => {
            const raw = read(KEY);
            const all = parked();
            const other = ok(raw) && raw.uid !== value.uid && !(taken && raw.uid === '') ? raw : null;
            // Nejdřív odložit, pak přepsat a nakonec uklidit vlastní odložené: kdyby se aplikace zavřela uprostřed, nic se neztratí
            if (other) { delete all[other.uid]; all[other.uid] = other; if (write(PARKED, all) === false) return false; }
            if (write(KEY, value) === false) return false;
            const { [value.uid]: old, ...rest } = all;
            return !(other || old) || park(rest) !== false;
        };
        const own = (id) => { const raw = read(KEY); const all = parked(); return ok(raw) && raw.uid === id ? raw : ok(all[id]) ? all[id] : null; };
        // Uložení pryč, ať je pod KEY, nebo odložené
        const drop = (id) => { const { [id]: gone, ...rest } = parked(); return (!gone || park(rest) !== false) && (!own(id) || write(KEY, null) !== false); };
        const look = (me = uid()) => {
            const mine = own(me);
            const guest = me ? own('') || own(me + NEXT) : null;
            return !guest || (live(guest) && live(mine)) ? { save: mine } : { save: adopt(mine, guest, me), joined: guest.uid };
        };
        const get = (me = uid()) => {
            const { save, joined } = look(me);
            if (joined !== undefined && put(save, true)) drop(joined);
            return save;
        };
        // --- Střídání hráčů na telefonu (postup-zapojeni.js) ---
        // leave(id): hráč jde z řady. Duel, který ještě nikomu nepatří, je jeho, i kdyby musel počkat (NEXT), ať ho nedostane nikdo další
        const leave = (id) => {
            get(id);
            const loose = own('');
            if (!loose) return true;
            return !own(id + NEXT) && park({ ...parked(), [id + NEXT]: { ...loose, uid: id + NEXT } }) !== false && drop('');
        };
        // Hra bez účtu: release = dostane ji účet, který se přihlásí jako první, forget = pryč, kept = je v ní něco rozehraného
        const release = () => { const save = own(GUEST); return !save || (put({ ...save, uid: '' }) && drop(GUEST)); };
        // peek = totéž bez zápisu (export dat, který jde otevřít i nad duelem)
        return { read: () => get(), peek: () => look().save, write: (value) => put(value), leave, release, forget: () => drop(GUEST), kept: () => live(own(GUEST)) };
    };

    // deps: { uid() ('' = nepřihlášený), holder() = čí duel v telefonu je (po odhlášení pořád poslední účet), bez něj uid, isAdmin() → Promise<boolean>, repaint(), read(), write(uložení), toast(text), busy(on), controller() → deps pro
    //   duel-ui.js, here() = hráč je pořád na záložce, kde klepnul, known() a know(uid) = přečíst a uložit KNOWN, opened = OPEN (jen testy),
    //   onOpen() = hráč se do duelu dostal (okno Novinka už nepotřebuje),
    //   people = hra proti lidem, bez ní je duel jen proti botům: { home() → odpověď duel_home, known() a know(uid) = přečíst a uložit LIDE_KEY, idle() = text dlaždice, když se nic neděje,
    //     app() → napojení pro duel-lide-ui.js },
    //   stale() = stránku už převzala nová verze a čeká se na obnovení: nic dalšího se nenačítá, ať se nepotkají staré a nové skripty }
    const create = (deps) => {
        const opened = deps.opened === undefined ? OPEN : deps.opened;
        const holder = deps.holder || deps.uid;
        let who = { uid: '', yes: false, asked: false };
        let ctl = null;
        let opening = false;
        const fresh = (files) => !(deps.stale && deps.stale()) || files.every(src => loaded.has(src));
        // Server řekne, jestli je účet vývojářský (dev_admins). Dokud neodpoví nebo když řekne ne, dlaždice není a otevřít nejde
        let answer = Promise.resolve();
        const check = () => {
            const uid = deps.uid();
            if (!uid || (who.uid === uid && who.asked)) return;
            who = { uid, yes: false, asked: true };
            answer = Promise.resolve().then(() => deps.isAdmin()).then(yes => {
                if (who.uid !== uid) return;
                who.yes = yes === true;
                if (deps.know && (who.yes || deps.known() === uid)) deps.know(who.yes ? uid : '');
                if (who.yes) deps.repaint();
            }).catch(() => { if (who.uid === uid) who.asked = false; });
        };
        const allowed = () => { const uid = deps.uid(); return opened || (Boolean(uid) && who.uid === uid && who.yes); };
        // Hnízdo (nest-duel-ui.js): stejná podmínka, ale serveru se ptá, jen když pro tenhle účet už někdy řekl ano (dlaždice v Soupeřích),
        // nebo když má účet v zařízení uložený duel (hrál ho dřív, než si zařízení začalo účet pamatovat).
        // Ostatním hráčům tak Hnízdo kvůli duelu nic neposílá ani nestahuje. start = načíst karty na pozadí, lib = duel-profil-ui.js,
        // nebo null, dokud duel hráč nemá nebo karty nejsou načtené. start vrátí true, když se karty právě načetly
        let cards = null;
        const start = async () => {
            const uid = deps.uid();
            if (!opened) {
                if (!uid || !deps.known) return false;
                const played = deps.read();
                if (deps.known() !== uid && !(played && played.uid === uid)) return false;
                check();
                await answer;
            }
            if (!allowed() || cards || !fresh(CARDS)) return false;
            cards = await loadCards().catch(() => null); // bez sítě znovu při příštím příchodu
            return Boolean(cards);
        };
        const lib = () => (allowed() ? cards : null);
        // --- Hra proti lidem ---
        // Smí ji tenhle účet hrát? Serveru se telefon zeptá jednou za spuštění, a to až při otevření duelu. Chyba spojení se nepamatuje
        const { people } = deps;
        let access = { uid: '', answer: null };
        let denied = ''; // účet, kterému server hru proti lidem odmítl
        const asks = () => { const uid = deps.uid(); return Boolean(people && uid) && denied !== uid && (PEOPLE || people.known() === uid); };
        let latest = null; // poslední odpověď serveru, starší už o rozehrané hře nic neříká
        const askHome = () => {
            const uid = deps.uid();
            if (access.uid === uid && access.answer) return access.answer;
            const answer = Promise.resolve().then(() => people.home()).then(home => {
                const yes = Boolean(home && home.pristup === true);
                latest = home;
                denied = yes ? '' : uid;
                if (yes || people.known() === uid) people.know(yes ? uid : '');
                return yes ? home : null;
            });
            access = { uid, answer };
            answer.catch(() => { if (access.answer === answer) access.answer = null; });
            return answer;
        };
        const joinPeople = async () => {
            const uid = deps.uid();
            if (!people || !uid || !fresh(LIDE)) return null;
            const first = await askHome();
            if (!first || deps.uid() !== uid) return null;
            await loadList(LIDE, root.document);
            if (deps.uid() !== uid) return null;
            let made = false;
            const lide = ctl.joinPeople(ui => { made = true; return root.MudrlantDuelLideUi.create({ ui, app: people.app(), first }); });
            await lide.resume(made && first === latest);
            return lide;
        };
        // Dlaždice u účtu, který ji hrát smí, ukáže pozvánku. Ptá se, jen dokud je vidět
        let invited = '';
        let invitedTo = ''; // čí ta pozvánka je
        let askedAt = 0;
        let again = 0;
        const peek = () => {
            if (!asks() || Date.now() - askedAt < LIDE_ASK) return;
            askedAt = Date.now();
            const uid = deps.uid();
            Promise.resolve().then(() => people.home()).then(home => {
                const x = home && home.pristup === true && uid === deps.uid() ? (home.zvou || [])[0] : null;
                latest = null;
                if (home && home.pristup === false) denied = uid;
                const running = home && home.pristup === true && uid === deps.uid() && home.hra;
                const text = running ? (running.stav === 'ceka' ? 'Našel se soupeř' : 'Máš rozehranou hru') : x && x.od ? `${x.od.display_name || 'Hráč'} tě zve do hry` : '';
                if (text !== invited || invitedTo !== uid) { const changed = Boolean(text || (invited && invitedTo === uid)); invited = text; invitedTo = uid; if (changed) deps.repaint(); }
            }).catch(() => {});
            clearTimeout(again);
            if (root.document) again = setTimeout(() => { if (deps.here() && !root.document.hidden && root.document.getElementById('duel-tile')) peek(); }, LIDE_ASK + 200);
        };
        const tile = () => {
            if (!opened) check();
            if (!allowed()) return null;
            if (fresh(SCRIPTS)) warm();
            peek();
            return { text: (asks() && invitedTo === deps.uid() && invited) || tileText(deps.read(), holder(), people && people.idle ? people.idle() : '') };
        };
        let joining = Promise.resolve(null);
        let soon = false; // účet hru proti lidem má (asks) a čeká se na server: výběr soupeře ukáže záložku Proti lidem hned
        // invite = otevírá ho odkaz z pozvánky, takže nic jiného neukazuje
        const open = async (invite) => {
            if (opening || !allowed() || !fresh(SCRIPTS)) return false;
            opening = true;
            deps.busy(true);
            try {
                const Ui = await load();
                if (!allowed() || !deps.here()) return false;
                if (!ctl) ctl = Ui.createController({ ...deps.controller(), peopleSoon: () => soon });
                soon = asks() && fresh(LIDE);
                ctl.open();
                images();
                joining = joinPeople().catch(() => null).then(lide => {
                    const waited = soon;
                    soon = false;
                    if (waited && !lide) ctl.noPeople();
                    return lide;
                });
                // Nová pravidla (85.44) až po něm: hra s člověkem i její okna mají přednost. Na pomalou síť se nečeká
                Promise.race([joining, new Promise(done => setTimeout(done, NEWS_WAIT))]).then(() => { if (invite !== true && ctl.news) ctl.news(); });
                if (deps.onOpen) deps.onOpen();
                return true;
            } catch (error) {
                deps.toast('Karetní duel se nenačetl. Zkontroluj připojení k\u00a0internetu a\u00a0zkus to znovu.');
                return false;
            } finally {
                opening = false;
                deps.busy(false);
            }
        };
        // Odkaz z pozvánky (./?tab=multi&duel=<id>): duel, záložka Lidé a rovnou příprava balíčku
        const openInvite = async (id) => {
            if (!people || !(await open(true))) return false;
            const lide = await joining;
            if (!lide) { deps.toast('Pozvánka už neplatí.'); return false; }
            if (lide.waiting() || ctl.withHuman()) return false; // vrací se do rozehrané hry
            ctl.showPeople();
            await lide.openInvite(id);
            return true;
        };
        // Stránka se během hry proti člověku obnovila nebo aplikace zavřela: po přihlášení rovnou zpátky do hry. Déle hra netrvá
        const resume = () => {
            const kept = people && people.app().marked();
            return kept && !kept.left && kept.uid === deps.uid() && Date.now() - kept.at < KEEP_MS && people.known() === kept.uid ? open() : Promise.resolve(false);
        };
        // Hra proti člověku, ze které hráč odešel: kdo je soupeř, nebo null. Kdo se deset minut nevrátí, tomu už mezitím skončila
        const running = () => {
            const kept = people && people.app().marked();
            return kept && kept.uid === deps.uid() && kept.friend && Date.now() - kept.at < 10 * 60000 && allowed() ? kept.friend : null;
        };
        return { tile, open, openInvite, resume, running, allowed, nest: { start, lib, rewards: () => opened, hero: () => heroOf(deps.read(), holder()), setHero: (id) => deps.write(withHero(deps.read(), holder(), id)) }, ctl: () => ctl };
    };

    return { OPEN, KEY, XP_KEY, PARKED, KNOWN, SCRIPTS, LIDE, PEOPLE, LIDE_KEY, CARDS, load, loadCards, tileText, heroOf, withHero, NEWS, createSaves, create };
});
