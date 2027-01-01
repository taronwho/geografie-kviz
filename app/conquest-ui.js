// Dobývání v prohlížeči (pravidla a vykreslení jsou v conquest.js): dlaždice a řádek Čeká na tebe na záložce Soupeři, rozcestník (Moje hry s pozvánkami
// od přátel, Lobby, Založit hru s výběrem přátel k pozvání), detail otevřené hry (Chci hrát, Odejít, Pozvat přátele, sdílení odkazu,
// Barva a znak, pozvaní „Pozváno“), obrazovka hry s mapou (posun a přiblížení prsty,
// kolečkem i dvojitým klepnutím), spodní list území, otázka tahu (připraví se už při otevření listu; otázka Mudrlanta s popisem,
// fakty nebo obrázkem přes celou obrazovku hry, ostatní ve spodním listu) a animace výsledku (šipka útoku, rozlití inkoustu z místa útoku,
// zapíchnutí vlaječky, pobourání a stavba opevnění, poklad, zlatý obrys celého regionu, zlomená šipka), kronika tažení, přehrání
// hry a stupně vítězů s odměnou. Pomůcky (blok 30): zásoba v rozcestníku a v okně Pomůcky (klepnutí na počítadlo tahů), Tah navíc
// (nabídka, když tahy dojdou, s potvrzením) a 50/50 (tlačítko ½ u otázky, dvě klepnutí); Ankh vzkříšení (blok 39): okno, když hráči nezbylo
// žádné území, výběr území na mapě (zlatá záře platných, pruh se Zrušit), animace (zlatý ankh, vlny a rozlití barvy) a štít ochrany
// s odpočtem 60 s na mapě i v listu území. Při omezeném pohybu (prefers-reduced-motion)
// jsou čekání krátká a CSS animace vypnuté.
// app.js předá pomocné funkce (createUI) a napojí obrazovku 'conquest', tlačítko Zpět, akce karty a odkaz …?dobyvani=KÓD.
(function (root, factory) {
    // Části (načtou se dřív): odměny a jejich vyplacení, paměť otázek, okna lobby, stránkování seznamů a obrazovka hry
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root, isNode ? require('./conquest-odmena.js') : root.MudrlantConquestOdmena, isNode ? require('./conquest-pamet.js') : root.MudrlantConquestPamet, isNode ? require('./conquest-zvuky.js') : root.MudrlantConquestZvuky,
        isNode ? require('./conquest-lobby-ui.js') : root.MudrlantConquestLobbyUI, isNode ? require('./conquest-strany-ui.js') : root.MudrlantConquestStranyUI,
        isNode ? require('./conquest-deska.js') : root.MudrlantConquestDeska, isNode ? require('./conquest-vzhled.js') : root.MudrlantConquestVzhled);
    if (isNode) module.exports = api;
    else root.MudrlantConquestUI = api;
})(typeof self !== 'undefined' ? self : this, (root, Odmena, Pamet, Zvuky, LobbyUI, StranyUI, Deska, Vzhled) => {
    'use strict';
    const STORE = 'mudrlant.conquest';
    const LINK_PARAM = 'dobyvani';
    const PENDING_KEY = 'mudrlant.pendingConquest';
    // Pozvánky, které už hráč viděl v okně po otevření aplikace ({ id hry: čas }; Později = už se neukáže, zůstane na kartě)
    const SEEN_INVITES_KEY = 'mudrlant.conquestInvitesSeen';
    // Po návratu do aplikace se pozvánky ověří nejvýš jednou za 5 minut
    const INVITE_CHECK_MS = 5 * 60000;
    // Největší přiblížení: i název nejmenšího území (Lucembursko, Trinidad a Tobago, asi 19× na displeji 360 px) se vejde v 7 px
    const MAX_ZOOM = 20;
    const POLL_GAME = 20000;
    // Bitvy o území (blok 25): puls hry každé 3 s, během bitvy (moje nebo otevřená na mapě) každých 1,5 s; čas na odpověď 60 s
    const POLL_PULSE = 3000;
    const POLL_BATTLE = 1500;
    const BATTLE_MS = 60000;
    const POLL_LOBBY = 7000;
    // Tempo tahu (ms): než odejde útok na server (šipka se dokreslí mezitím), jak dlouho svítí vyhodnocená odpověď (u správné není co
    // číst, u špatné je vidět i ta správná) a jak dlouho běží výsledek na mapě. CSS animace v src/input.css mají stejné délky
    const PACE = { attack: 250, build: 80, right: 600, wrong: 1200, burst: 120, chest: 450, ink: 800, breach: 650, fail: 550, buildFail: 400 };
    const CODE_PATTERN = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
    const parseCode = (text) => {
        const raw = String(text || '');
        const fromLink = raw.match(/[?&#]dobyvani=([A-Za-z0-9-]+)/);
        const code = (fromLink ? fromLink[1] : raw).toUpperCase().replace(/[\s-]/g, '');
        return CODE_PATTERN.test(code) ? code : '';
    };

    // deps: Conquest (conquest.js), Social, appContent, signedUser, login, enter (obrazovka 'conquest'), isActive, renderHome, renderIcons,
    // showDialog, closeDialog, showToast, loadMap(id), loadTopics(), roundFor(požadavek otázky Mudrlanta → obsah, conquest.js prepareQuestion),
    // award({ xp, badge, place }), itemGranted(zisk pomůcky z conquest_claim, social.js cleanItemGrant), share(payload), sound(name), touchTip, onCard(),
    // avatarHtml(hráč, třídy) a friends() (přijatí přátelé pro okno Pozvat přátele; null = nenačetli se); canPrompt() = smí se teď ukázat
    // okno s pozvánkou (úvodní obrazovka, žádné jiné okno ani tutoriál), invitesChanged() = počet pozvánek se změnil (odznak záložky)
    const createUI = (deps) => {
        const C = deps.Conquest;
        const Social = deps.Social;
        const app = deps.appContent;
        const doc = root.document;
        const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
        // deps.storage = úložiště podle účtu (app.js accountStorage)
        const storage = () => { try { return deps.storage || root.localStorage; } catch (error) { return null; } };
        const readPrefs = () => { try { const s = storage(); return JSON.parse((s && s.getItem(STORE)) || '{}') || {}; } catch (error) { return {}; } };
        const writePrefs = (patch) => { try { const s = storage(); if (s) s.setItem(STORE, JSON.stringify({ ...readPrefs(), ...patch })); } catch (error) { /* bez úložiště se volba nepamatuje */ } };
        const reduced = () => { try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { return false; } };
        const wait = (ms) => new Promise(resolve => setTimeout(resolve, reduced() ? Math.min(ms, 80) : ms));
        const active = () => deps.isActive();
        const errorText = (error, fallback) => (error && error.message ? error.message : fallback);
        // Vývojářský režim (app.js devOn): lišta s boty v lobby a ve hře
        const devOn = () => Boolean(deps.dev && deps.dev());
        const sound = (name) => { try { if (deps.sound) deps.sound(name); } catch (error) { /* bez zvuku */ } };

        // --- Mapy (data/dobyvani-<mapa>.json, načtou se, až jsou potřeba) ---
        const maps = {};
        const mapLoads = {};
        const ensureMap = (id) => {
            if (maps[id]) return Promise.resolve(maps[id]);
            if (!C.MAP_BY_ID[id]) return Promise.reject(new Error('Neznámá mapa'));
            if (!mapLoads[id]) mapLoads[id] = deps.loadMap(id).then(data => { maps[id] = data; return data; }).catch(error => { delete mapLoads[id]; throw error; });
            return mapLoads[id];
        };
        let topicsLoad = null;
        const topics = () => {
            if (!topicsLoad) topicsLoad = deps.loadTopics().catch(error => { topicsLoad = null; throw error; });
            return topicsLoad;
        };
        // Otázka tahu (conquest.js prepareQuestion): chystá se už při otevření listu území, takže popis z Wikipedie a obrázek
        // (deps.roundFor, app.js) se načítají, než hráč klepne na Zaútočit; po ROUND_TIMEOUT nebo bez sítě místní otázka. Stejné
        // semínko (hra, druh tahu, období, tahy, počet zodpovězených otázek) dá i po znovuotevření stejnou otázku a otázka, kterou hráč viděl
        // a zavřel, na místě čeká (conquest-pamet.js). window.MUDRLANT_CONQUEST_ONLY = jen tato forma otázky (testy)
        // Zvuky hry: začátek, nové kolo, útok, jeho výsledek a vyhlášení (conquest-zvuky.js)
        const zvuky = Zvuky.create({ storage, sound });
        const myTurn = (wait = false) => { if (game && active() && ui.kind === 'game') zvuky.turn(game.state, C.outOfGame(game.view), wait); };
        const memory = Pamet.create({ storage, answerKey: (question) => C.answerKey(question) });
        let prepared = null; // { key, promise }
        // Domovský hrad má otázku aspoň úrovně 1, i bez hradeb
        const prepare = (target, kind) => {
            const info = game.view.owners.get(target) || { level: 0 };
            const budget = game.view.budget || { period: 0, used: 0 };
            const place = Pamet.placeOf(target, info.level, kind);
            const asked = memory.asked(game.id, place);
            const only = typeof root.MUDRLANT_CONQUEST_ONLY === 'string' ? root.MUDRLANT_CONQUEST_ONLY : null;
            const seed = `${game.id}|${kind}|${budget.period}|${budget.used}|${asked.count}`;
            const key = `${target}|${info.level || 0}|${seed}|${only || ''}`;
            if (prepared && prepared.key === key) return prepared.promise;
            const data = game.data;
            const waiting = memory.pinned(game.id, place);
            const promise = waiting ? Promise.resolve(waiting.question) : topics().catch(() => ({})).then(async (loaded) => { await C.warmPools(data, loaded, { slice: 40 }); return loaded; }).then(loaded => C.prepareQuestion({ data, territory: target, level: Math.max(info.level || 0, info.home ? 1 : 0), topics: loaded, seed, avoid: asked, only,
                roundFor: deps.roundFor || null, timeout: C.ROUND_TIMEOUT }));
            // Obrázky otázky (vlajky) se stahují hned jako blob, ať je otázka ukáže bez čekání
            promise.then(question => { const Blob = root.MudrlantPhotoBlob; if (Blob) questionPhotos(question).forEach(photo => Blob.load(photo.url)); }).catch(() => null);
            prepared = { key, promise };
            return promise;
        };

        // --- Lobby a moje hry ---
        let lobby = null; // { open, mine, invites (pozvánky od přátel, blok 24), rewards_left, unclaimed, kicked (schéma 109) }
        let lobbyAt = 0;
        let lobbyLoading = null;
        let lobbyError = '';
        // Databáze Dobývání nezná (404): dlaždice se neukáže. Zkouší se dál (social.js se chvíli neptá), úspěch ji vrátí
        let missing = false;
        // Databáze bez pozvánek (blok 24 chybí, 404): Pozvat přátele se neukáže, zbytek Dobývání běží dál
        let invitesOff = false;
        const loadInvites = () => (!Social.conquestInvitesMine ? Promise.resolve([]) : Social.conquestInvitesMine().then(list => { invitesOff = false; return list; }, error => {
            if (error && error.status === 404) invitesOff = true;
            return (lobby && lobby.invites) || [];
        }));
        // Posun hodin serveru proti zařízení z poslední otevřené hry (zbývající čas v rozcestníku)
        let clockOffset = 0;
        const loadLobby = () => {
            if (lobbyLoading) return lobbyLoading;
            lobbyLoading = (async () => {
                try {
                    const [data, invites] = await Promise.all([Social.conquestLobby(), loadInvites()]);
                    data.invites = invites;
                    lobby = data;
                    fitLooks();
                    lobbyAt = Date.now();
                    lobbyError = '';
                    missing = false;
                    await Promise.all([...new Set([...data.mine, ...data.open, ...invites].map(game => game.map))].map(id => ensureMap(id).catch(() => null)));
                    // Dohrané hry a nevyzvednuté odměny z dřívějška (unclaimed, schéma 109, od nejdřív skončené), pak ty, které čekaly na Hnízdo
                    const ended = data.mine.filter(game => game.status === 'finished' && !game.claimed).sort((a, b) => (Date.parse(a.ends_at) || 0) - (Date.parse(b.ends_at) || 0));
                    new Set([...(data.unclaimed || []), ...ended.map(game => game.id)]).forEach(id => claim(id));
                    nestLate();
                } catch (error) {
                    if (error && error.status === 404) missing = true;
                    lobbyError = errorText(error, 'Hry se nepodařilo načíst.');
                } finally { lobbyLoading = null; }
                return lobby;
            })();
            return lobbyLoading;
        };
        // Výplně území a vzácné znaky (blok 38) a sady hradů (blok 40): looks z lobby (null = databáze bez bloku 38: jen barvy a základní
        // znaky; looks.castles null = databáze bez bloku 40: bez záložky Hrad). Vývojářské „Odemknout úplně vše“ (deps.devAll) nabídne
        // v tomto zařízení všechny výplně, vzácné znaky a sady hradů; server je správci (dev_admins) přijme, ostatním ne. Bez něj i správce
        // vidí jen skutečně odemčené
        const looksNow = () => {
            const looks = (lobby && lobby.looks) || null;
            if (!looks || !deps.devAll || !deps.devAll()) return looks;
            return { ...looks, patterns: C.PATTERNS.map(item => item.id), emblems: C.RARE_EMBLEMS.map(item => item.id),
                ...(C.castlesOn(looks) ? { castles: C.CASTLE_SETS.map(item => item.id) } : {}) };
        };
        // Sada hradů se posílá jen databázi, která sady zná (blok 40), a jen odemčená
        const castleNow = (castle) => (C.castlesOn(looksNow()) && C.castleAllowed(looksNow(), castle) ? castle || null : null);
        // Vybraný vzácný znak, vzor a sada hradů jen odemčené (jinak výchozí), aby server volbu nepřijal se starým zámkem
        const fitLooks = () => {
            if (!lobby) return;
            const looks = looksNow();
            if (!C.emblemAllowed(looks, draft.emblem)) draft.emblem = 'lev';
            if (!looks || !C.patternAllowed(looks, draft.pattern)) draft.pattern = null;
            if (!C.castlesOn(looks) || !C.castleAllowed(looks, draft.castle)) draft.castle = null;
        };
        // Oznámení nově odemčených (oslava v app.js) jednou: server si pamatuje ohlášené do času posledního ukázaného (conquest_looks_seen)
        const announced = new Set();
        const announceLooks = (looks) => {
            if (!looks || !deps.looksUnlocked) return;
            const news = C.lookNews(looks).filter(entry => !announced.has(`${entry.kind}:${entry.id}`));
            if (!news.length) return;
            news.forEach(entry => announced.add(`${entry.kind}:${entry.id}`));
            deps.looksUnlocked(news, { color: draft.color, emblem: draft.emblem });
            const upto = news.map(entry => entry.at).filter(Boolean).sort().pop();
            if (Social.conquestLooksSeen) Social.conquestLooksSeen(upto || null).catch(() => {});
        };
        const findGame = (id) => (lobby ? [...lobby.mine, ...lobby.open].find(game => game.id === id) : null) || null;
        const findInvite = (id) => ((lobby && lobby.invites) || []).find(invite => invite.id === id) || null;
        const dropInvite = (id) => { if (lobby && lobby.invites) lobby.invites = lobby.invites.filter(invite => invite.id !== id); };
        const upsertMine = (game) => {
            if (!game || !lobby) return;
            const known = lobby.mine.find(item => item.id === game.id);
            lobby.mine = known ? lobby.mine.map(item => (item.id === game.id ? { ...item, ...game } : item)) : [game, ...lobby.mine];
            lobby.open = lobby.open.filter(item => item.id !== game.id);
        };

        // Záložka Soupeři: dlaždice Dobývání (stav a odznak) a karta mezi tím, co čeká (běžící hra s tlačítkem Hrát, pozvánka s Přidat se).
        // Karta čeká jen s pozvánkou nebo s běžící hrou, ve které má hráč ještě tahy; jinak stačí dlaždice.
        const homeInput = () => ({ now: Date.now() + clockOffset, games: lobby ? lobby.mine : null, invites: lobby ? lobby.invites : [], maps, loading: Boolean(lobbyLoading), avatar: deps.avatarHtml });
        const tile = () => (deps.signedUser() && !missing ? C.homeTile(homeInput()) : null);
        const cardHtml = () => (deps.signedUser() && !missing ? C.homeCardHtml(homeInput()) : '');
        const waitRows = () => {
            const info = tile();
            if (!info || !info.waits) return [];
            // Běžící hra bez tahů se do karty nedává: karta ukazuje první běžící hru, tak ať je to ta, ve které se dá hrát
            const input = homeInput();
            const playable = (input.games || []).filter(game => game.status !== 'running' || C.movesLeft(game) > 0);
            return [C.homeCardHtml({ ...input, games: playable }).replace('id="conquest-card"', 'id="conquest-wait"')];
        };
        const paintCard = () => { if (deps.paintHome) deps.paintHome(); };
        const refresh = async (force = false) => {
            if (!deps.signedUser()) return;
            if (!force && lobby && Date.now() - lobbyAt < 60000) { paintCard(); promptInvites(); return; }
            const before = inviteCount();
            await loadLobby();
            paintCard();
            if (active() && ui.kind !== 'game') renderHub({ quiet: true });
            if (inviteCount() !== before && deps.invitesChanged) deps.invitesChanged();
            if (!promptInvites()) rooms.kicked();
        };

        // --- Pozvánka po otevření aplikace (i bez upozornění) ---
        // Přihlášenému hráči s čekající pozvánkou se na úvodní obrazovce ukáže okno: kdo zve a kam, Přijmout / Odmítnout / Později.
        // Každá pozvánka jen jednou (pamatuje se v zařízení), pak zůstane na kartě Dobývání a v Mých hrách. Ověřuje se při otevření
        // aplikace a po návratu do ní (nejvýš jednou za INVITE_CHECK_MS).
        const inviteCount = () => ((lobby && lobby.invites) || []).length;
        const seenInvites = () => { try { const s = storage(); const value = s ? JSON.parse(s.getItem(SEEN_INVITES_KEY) || '{}') : {}; return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; } catch (error) { return {}; } };
        const markSeen = (id) => {
            try {
                const s = storage();
                if (!s) return;
                const keep = Object.entries({ ...seenInvites(), [id]: Date.now() }).sort((a, b) => b[1] - a[1]).slice(0, 50);
                s.setItem(SEEN_INVITES_KEY, JSON.stringify(Object.fromEntries(keep)));
            } catch (error) { /* bez úložiště se okno může ukázat znovu */ }
        };
        const PROMPT_TITLE = 'Pozvánka do Dobývání';
        const promptInvites = () => {
            if (!deps.signedUser() || missing || !lobby || !deps.showDialog || (deps.canPrompt && !deps.canPrompt())) return false;
            const seen = seenInvites();
            const invite = (lobby.invites || []).find(entry => entry && entry.id && !seen[entry.id]);
            if (!invite) return false;
            markSeen(invite.id);
            deps.showDialog(PROMPT_TITLE, C.invitePromptHtml(invite, { maps, avatar: deps.avatarHtml }), {
                onClick: (event) => {
                    const button = event.target.closest('[data-cq-prompt]');
                    if (!button || button.disabled) return;
                    const choice = button.dataset.cqPrompt;
                    deps.closeDialog();
                    if (choice === 'accept') openInvite(invite.id);
                    else if (choice === 'decline') declineInvite(invite.id).then(() => { if (deps.invitesChanged) deps.invitesChanged(); });
                }
            });
            return true;
        };
        // Otevření aplikace a návrat do ní (app.js): pozvánky ze serveru nejvýš jednou za INVITE_CHECK_MS, okno s novou pozvánkou hned
        const checkInvites = async () => {
            if (!deps.signedUser()) return;
            if (lobby && Date.now() - lobbyAt < INVITE_CHECK_MS) { if (!promptInvites()) rooms.kicked(); return; }
            await refresh(true);
        };
        const reset = () => { lobby = null; lobbyAt = 0; missing = false; invitesOff = false; game = null; ui.kind = 'hub'; ui.tab = 'mine'; ui.invites = []; };

        // --- Rozcestník ---
        const prefs = readPrefs();
        // invites = přátelé vybraní ve formuláři Založit hru (pozvou se hned po založení; jen v paměti, ne v úložišti)
        const ui = { kind: 'hub', tab: 'mine', gameId: null, busy: false, error: '', invites: [] };
        const strany = StranyUI.create({ app, C, rowsFit: Deska.rowsFit });
        const draft = {
            map: 'evropa', minutes: C.TEMPOS[0].minutes, players: 4, actions: C.TEMPOS[0].actions, period: C.TEMPOS[0].period, visibility: 'public', // kdo si tempo ještě nevybral, začíná krátkou hrou
            ...(prefs.draft || {}),
            color: C.COLOR_BY_ID[prefs.color] ? prefs.color : 'cervena', emblem: C.EMBLEM_BY_ID[prefs.emblem] || C.RARE_EMBLEM_BY_ID[prefs.emblem] ? prefs.emblem : 'lev',
            // Výplň území (vzor, blok 38); vzácný znak i výplň platí, jen když je hráč podle serveru má (fitLooks po načtení lobby)
            pattern: C.PATTERN_BY_ID[prefs.pattern] ? prefs.pattern : null,
            // Sada hradů (blok 40), platí jen odemčená (fitLooks)
            castle: C.CASTLE_SET_BY_ID[prefs.castle] ? prefs.castle : null
        };
        // Boti do nové hry (blok 42): počty podle obtížnosti, přidají se hned po založení
        draft.bots = C.botCounts(draft.bots);
        if (!C.MAP_BY_ID[draft.map]) draft.map = 'evropa';
        // Tempo: délka kola a hry v minutách (dřívější volba v hodinách se převede); neplatná kombinace = výchozí délka pro to kolo
        if (!C.PERIODS.includes(draft.period)) draft.period = C.TEMPOS[0].period;
        draft.minutes = Number(draft.minutes) || Number(draft.hours) * 60 || C.TEMPOS[0].minutes;
        if (!C.LENGTHS[draft.period].includes(draft.minutes)) draft.minutes = C.defaultMinutes(draft.period);
        draft.custom = Boolean(draft.custom);
        const saveDraft = () => writePrefs({ draft: { map: draft.map, minutes: draft.minutes, players: draft.players, actions: draft.actions, period: draft.period, visibility: draft.visibility, custom: draft.custom, bots: draft.bots } });
        // Boti a pozvaní přátelé se vejdou nejvýš do míst bez zakladatele; přednost mají pozvaní, boti ustoupí (od nejslabších)
        const draftSeats = () => { const data = maps[draft.map]; return LobbyUI.seatsOf(draft.players, data ? data.maxPlayers : C.MAX_PLAYERS); };
        const trimSeats = () => {
            const fit = LobbyUI.fitSeats({ seats: draftSeats(), bots: draft.bots, invites: ui.invites });
            draft.bots = fit.bots;
            ui.invites = fit.invites;
        };
        // Databáze bez bloku 42 (404 na conquest_add_bots): Přidat bota se v lobby chvíli neukáže
        let botsOffUntil = Social.conquestAddBots ? 0 : Infinity;
        const noteBotsError = (error) => { if (error && error.status === 404) botsOffUntil = Date.now() + 60000; };

        // quiet = obnovení na pozadí (pravidelné dotazy): stejná obrazovka se nepřekresluje
        const renderHub = ({ quiet = false } = {}) => {
            if (!active() || ui.kind === 'game') return;
            const now = Date.now() + clockOffset;
            const rewardsLeft = lobby && Number.isInteger(lobby.rewards_left) ? lobby.rewards_left : null;
            const invites = lobby ? lobby.invites || [] : [];
            const found = ui.kind === 'lobby' ? findGame(ui.gameId) : null;
            const tab = ui.kind === 'lobby' ? 'mine' : ui.tab;
            if (tab === 'create') trimSeats();
            const body = (per) => {
                if (found) return C.lobbyDetailHtml({ game: found, maps, busy: ui.busy, error: ui.error, dev: devOn(), invitable: !invitesOff, avatar: deps.avatarHtml, botsOn: Date.now() >= botsOffUntil, rewardsLeft });
                if (tab === 'lobby') return C.lobbyHtml({ games: lobby ? lobby.open : null, maps, now, error: lobbyError, per, page: strany.page('lobby') });
                if (tab === 'create') return C.createHtml({ draft, maps, busy: ui.busy, error: ui.error, invites: ui.invites, invitable: !invitesOff, avatar: deps.avatarHtml, rewardsLeft });
                return C.mineHtml({ games: lobby ? lobby.mine : null, invites, maps, now, error: lobbyError, avatar: deps.avatarHtml, items: lobby ? lobby.items : null, rewardsLeft, per, page: strany.page('mine') });
            };
            const keep = app.scrollTop;
            if (strany.paint(per => C.hubHtml({ tab, body: body(per), invites: invites.length, detail: Boolean(found) }), { quiet })) {
                deps.renderIcons(app);
                if (deps.zvukVeHre) deps.zvukVeHre(); // volba zvuku v liště (hudba-ui.js)
                app.scrollTop = keep;
            }
            // Založit hru ukazuje plány všech map: nejdřív vybraná, ostatní se doplní, jak se načtou
            if (tab === 'create') [draft.map, ...C.MAPS.map(item => item.id)].filter((id, i, all) => !maps[id] && !mapLoads[id] && all.indexOf(id) === i)
                .forEach(id => ensureMap(id).then(() => { if (ui.tab === 'create') renderHub({ quiet: true }); }).catch(() => {}));
        };
        const openHub = async (tab = null) => {
            if (!deps.signedUser()) { deps.login(); return; }
            if (deps.touchTip) deps.touchTip('conquest');
            stopGame();
            ui.kind = 'hub';
            if (tab) ui.tab = tab;
            ui.error = '';
            strany.reset();
            deps.enter();
            app.scrollTop = 0;
            renderHub();
            await loadLobby();
            renderHub({ quiet: true });
            paintCard();
            schedule();
            if (active() && ui.kind === 'hub') { announceLooks(looksNow()); rooms.kicked(); }
        };
        const openLobby = (id) => {
            ui.kind = 'lobby';
            ui.gameId = id;
            ui.error = '';
            if (!active()) deps.enter();
            renderHub();
            schedule();
        };

        // Barva, znak, výplň území a sada hradů (okno): obsazené barvy a barevné výplně hry nejdou, zamčený vzácný znak, výplň nebo hrad jen
        // ukáže, jak je získat; onDone({ color, emblem, pattern, castle })
        const pickLook = ({ taken = [], takenPatterns = [], title = 'Barva a znak', onDone }) => {
            const free = C.COLORS.find(color => !taken.includes(color.id));
            const looks = looksNow();
            const state = { color: taken.includes(draft.color) ? (free ? free.id : draft.color) : draft.color, emblem: C.emblemAllowed(looks, draft.emblem) ? draft.emblem : 'lev',
                pattern: looks && C.patternAllowed(looks, draft.pattern) && !takenPatterns.includes(draft.pattern) ? draft.pattern : null,
                castle: C.castlesOn(looks) && C.castleAllowed(looks, draft.castle) ? draft.castle : null, tab: 'color', error: '', info: null };
            const render = () => deps.showDialog(title, C.lookHtml({ ...state, taken, takenPatterns, looks }), {
                onClick: (event) => {
                    const tab = event.target.closest('[data-cq-look-tab]');
                    if (tab) { state.tab = ['emblem', 'pattern', 'castle'].includes(tab.dataset.cqLookTab) ? tab.dataset.cqLookTab : 'color'; state.info = null; render(); return; }
                    const color = event.target.closest('[data-cq-color]');
                    if (color && !color.disabled) { state.color = color.dataset.cqColor; render(); return; }
                    const emblem = event.target.closest('[data-cq-emblem]');
                    if (emblem) {
                        if (emblem.dataset.cqLocked) state.info = { kind: 'emblem', id: emblem.dataset.cqEmblem };
                        else { state.emblem = emblem.dataset.cqEmblem; state.info = null; }
                        render();
                        return;
                    }
                    const pattern = event.target.closest('[data-cq-pattern]');
                    if (pattern && !pattern.disabled) {
                        if (pattern.dataset.cqLocked) state.info = { kind: 'pattern', id: pattern.dataset.cqPattern };
                        else { state.pattern = pattern.dataset.cqPattern || null; state.info = null; }
                        render();
                        return;
                    }
                    const castle = event.target.closest('[data-cq-castle]');
                    if (castle) {
                        if (castle.dataset.cqLocked) state.info = { kind: 'castle', id: castle.dataset.cqCastle };
                        else { state.castle = castle.dataset.cqCastle || null; state.info = null; }
                        render();
                        return;
                    }
                    if (event.target.closest('[data-cq="look-done"]')) {
                        draft.color = state.color;
                        draft.emblem = state.emblem;
                        draft.pattern = state.pattern;
                        draft.castle = state.castle;
                        writePrefs({ color: state.color, emblem: state.emblem, pattern: state.pattern, castle: state.castle });
                        deps.closeDialog();
                        onDone({ color: state.color, emblem: state.emblem, pattern: state.pattern, castle: state.castle });
                    }
                }
            });
            render();
        };
        const takenColors = (found, meId) => (found ? found.players.filter(player => !player.me && player.id !== meId).map(player => player.flag_color) : []);
        // Barevné výplně území, které ve hře má jiný hráč (blok 38: jen jednou ve hře)
        const takenFills = (found) => (found ? found.players.filter(player => !player.me && C.COLORED_PATTERNS.includes(player.pattern)).map(player => player.pattern) : []);

        // Přidání: veřejná hra podle id, soukromá kódem, s pozvánkou od přítele podle id (i soukromá)
        const joinGame = ({ id = null, code = '' }) => {
            const found = id ? findGame(id) || findInvite(id) : null;
            pickLook({
                taken: takenColors(found), takenPatterns: takenFills(found), title: 'Tvoje barva a znak',
                onDone: async ({ color, emblem, pattern, castle }) => {
                    try {
                        const joined = await Social.conquestJoin({ game: id, code, color, emblem, pattern: looksNow() ? pattern : null, castle: castleNow(castle) });
                        dropInvite(joined.id);
                        upsertMine(joined);
                        if (!lobby) await loadLobby();
                        await ensureMap(joined.map).catch(() => null);
                        deps.showToast(joined.status === 'running' ? 'Hra je plná a právě začala!' : 'Jsi ve hře. Počkej na ostatní, nebo klepni na Chci hrát.');
                        if (joined.status === 'running') openGame(joined.id); else openLobby(joined.id);
                        paintCard();
                    } catch (error) {
                        deps.showToast(errorText(error, 'Přidat se do hry se nepodařilo.'));
                        loadLobby().then(() => { renderHub(); paintCard(); });
                    }
                }
            });
        };
        // Pozvánka od přítele: Přidat se (barva a znak, pak do hry; nejdřív se otevře rozcestník, ať je za oknem vidět, kam hráč jde)
        const acceptInvite = (id) => {
            if (game && game.move) return;
            if (!active() || ui.kind !== 'hub') { stopGame(); ui.kind = 'hub'; ui.tab = 'mine'; ui.error = ''; if (!active()) deps.enter(); renderHub(); schedule(); }
            joinGame({ id });
        };
        // Z dlaždice a z řádku Čeká na tebe na záložce Soupeři
        const openInvite = (id) => {
            if (!deps.signedUser()) { deps.login(); return; }
            if (findInvite(id)) { acceptInvite(id); return; }
            openHub('mine');
        };
        const declineInvite = async (id, button) => {
            if (button) button.disabled = true;
            try {
                await Social.conquestDeclineInvite(id);
                dropInvite(id);
                deps.showToast('Pozvánka odmítnuta.');
            } catch (error) {
                deps.showToast(errorText(error, 'Pozvánku se nepodařilo odmítnout.'));
            }
            renderHub();
            paintCard();
        };

        // Okno Pozvat přátele: target = hra v lobby (pozvánky odejdou hned), bez něj výběr do formuláře Založit hru (odejdou po založení)
        const invitesWord = (count) => (count === 1 ? 'Pozvánka je odeslaná.' : `Pozvánky jsou odeslané (${count}).`);
        const PICKER_TITLE = 'Pozvat přátele';
        const openInvitePicker = (targetId = null) => {
            const create = !targetId;
            const state = { friends: null, loading: true, selected: create ? ui.invites.map(friend => friend.id) : [], busy: false, error: '' };
            const target = () => (create ? null : findGame(targetId));
            const limit = () => {
                if (create) return draftSeats();
                const found = target();
                return found ? Math.max(0, found.max_players - found.players.length - (found.invited || []).length) : 0;
            };
            const open = () => { const overlay = doc.getElementById('dialog-overlay'); return Boolean(overlay && overlay.dataset.title === PICKER_TITLE); };
            const render = () => {
                const found = target();
                // Seznam se posouvá uvnitř okna: po překreslení (zaškrtnutí) zůstane na místě
                const list = doc.querySelector('[data-cq-friend-list]');
                const keep = list ? list.scrollTop : 0;
                deps.showDialog(PICKER_TITLE, C.friendsPickerHtml({
                    friends: state.friends, loading: state.loading, selected: state.selected, limit: limit(), avatar: deps.avatarHtml, busy: state.busy, error: state.error, create,
                    joined: found ? found.players.map(player => player.id) : [], invited: found ? (found.invited || []).map(player => player.id) : []
                }), { onClick });
                const fresh = doc.querySelector('[data-cq-friend-list]');
                if (fresh) fresh.scrollTop = keep;
            };
            const send = async () => {
                const found = target();
                if (!found || state.busy || !state.selected.length) return;
                state.busy = true;
                state.error = '';
                render();
                try {
                    const updated = await Social.conquestInvite(found.id, state.selected);
                    upsertMine(updated);
                    if (deps.touchTip) deps.touchTip('conquestInvite');
                    deps.closeDialog();
                    deps.showToast(invitesWord(state.selected.length));
                    if (active() && ui.kind === 'lobby') renderHub();
                } catch (error) {
                    state.busy = false;
                    state.error = errorText(error, 'Pozvánky se nepodařilo poslat.');
                    if (open()) render();
                }
            };
            const onClick = (event) => {
                const row = event.target.closest('[data-cq-friend]');
                if (row && !row.disabled && !state.busy) {
                    const id = row.dataset.cqFriend;
                    state.selected = state.selected.includes(id) ? state.selected.filter(other => other !== id) : [...state.selected, id];
                    state.error = '';
                    render();
                    return;
                }
                if (!event.target.closest('[data-cq="invite-done"]')) return;
                if (!create) { send(); return; }
                ui.invites = (state.friends || []).filter(friend => state.selected.includes(friend.id)).slice(0, draftSeats());
                const before = C.botLevelsOf(draft.bots).length;
                trimSeats();
                const bots = C.botLevelsOf(draft.bots).length;
                saveDraft();
                deps.closeDialog();
                if (bots < before) deps.showToast(bots ? `Přátelé mají přednost, na boty zbývá míst: ${bots}.` : 'Přátelé mají přednost, na boty už místo nezbylo.');
                renderHub();
            };
            render();
            Promise.resolve(deps.friends ? deps.friends() : []).catch(() => null).then(friends => {
                state.friends = Array.isArray(friends) ? friends : null;
                state.loading = false;
                // Vybraní, kteří mezitím přestali být přáteli, z výběru vypadnou
                if (state.friends) state.selected = state.selected.filter(id => state.friends.some(friend => friend.id === id));
                if (open()) render();
            });
        };
        // Okno Boti (blok 42): targetId = hra v lobby (boti se přidají hned, po obtížnostech), bez něj počty do formuláře Založit hru
        const BOTS_TITLE = 'Boti do hry';
        const openBotPicker = (targetId = null) => {
            const create = !targetId;
            const state = { counts: create ? { ...draft.bots } : { easy: 0, medium: 0, hard: 0 }, busy: false, error: '' };
            const target = () => (create ? null : findGame(targetId));
            const max = () => {
                if (create) return Math.max(0, draftSeats() - friends());
                const found = target();
                return found ? Math.max(0, Math.min(found.max_players - found.players.length - friends(), found.max_players - 1 - found.players.filter(player => player.bot).length)) : 0;
            };
            // Místa, která drží pozvaní přátelé
            const friends = () => (create ? ui.invites.length : ((target() || {}).invited || []).length);
            const have = () => (create ? [] : ((target() || {}).players || []).map(player => player.bot).filter(Boolean));
            const open = () => { const overlay = doc.getElementById('dialog-overlay'); return Boolean(overlay && overlay.dataset.title === BOTS_TITLE); };
            const render = () => deps.showDialog(BOTS_TITLE, C.botsDialogHtml({ counts: state.counts, max: max(), have: have(), friends: friends(), lobby: !create, busy: state.busy, error: state.error }), { onClick });
            const add = async () => {
                const found = target();
                if (!found || state.busy) return;
                state.busy = true;
                state.error = '';
                render();
                let updated = null;
                try {
                    for (const level of ['easy', 'medium', 'hard']) {
                        if (state.counts[level] > 0) { updated = await Social.conquestAddBots(found.id, state.counts[level], level); upsertMine(updated); state.counts[level] = 0; }
                        if (updated && updated.status !== 'lobby') break;
                    }
                    deps.closeDialog();
                    if (updated && updated.status === 'running') { deps.showToast('Hra s boty začala!'); openGame(updated.id); return; }
                    deps.showToast('Boti jsou ve hře a chtějí hrát.');
                    if (active() && ui.kind === 'lobby') renderHub();
                } catch (error) {
                    noteBotsError(error);
                    state.busy = false;
                    state.error = errorText(error, 'Bota se nepodařilo přidat.');
                    if (open()) render();
                    if (active() && ui.kind === 'lobby') renderHub();
                }
            };
            const onClick = (event) => {
                const step = event.target.closest('[data-cq-bot-step]');
                if (step && !step.disabled && !state.busy) {
                    const level = step.dataset.cqBotStep;
                    const total = Object.values(state.counts).reduce((sum, count) => sum + count, 0);
                    const delta = Number(step.dataset.delta);
                    if (delta > 0 && total >= max()) return;
                    state.counts[level] = Math.max(0, (state.counts[level] || 0) + delta);
                    state.error = '';
                    render();
                    return;
                }
                if (!event.target.closest('[data-cq-bots-done]')) return;
                if (!create) { add(); return; }
                draft.bots = C.botCounts(state.counts);
                trimSeats();
                saveDraft();
                deps.closeDialog();
                renderHub();
            };
            render();
        };
        const removeBot = async (botId) => {
            const found = findGame(ui.gameId);
            if (!found || ui.busy) return;
            ui.busy = true;
            ui.error = '';
            renderHub();
            try {
                upsertMine(await Social.conquestRemoveBot(found.id, botId));
            } catch (error) { ui.error = errorText(error, 'Bota se nepodařilo odebrat.'); }
            ui.busy = false;
            renderHub();
        };
        // Odebrání hráče, zpráva odebranému a opuštění hry (conquest-lobby-ui.js)
        const rooms = LobbyUI.create({
            C, Social, deps, storage, errorText, findGame, upsertMine, renderHub: () => renderHub(), openHub: (tab) => openHub(tab), paintCard, loadLobby,
            lobby: () => lobby, quiet: () => Boolean(lobby && !(game && ui.kind === 'game' && active()) && !doc.getElementById('dialog-overlay') && (!deps.canPrompt || active() || deps.canPrompt()))
        });
        const openCode = (initial = '', lookup = true) => {
            if (!deps.signedUser()) {
                const saved = parseCode(initial);
                if (saved) { try { const s = storage(); if (s) s.setItem(PENDING_KEY, saved); } catch (error) { /* kód se nezapamatuje */ } }
                deps.showDialog('Dobývání', `<p class="mb-4 text-sm text-slate-600 dark:text-slate-300">Někdo tě zve do hry Dobývání. Přihlas se a hned potom se přidáš.</p>
                    <button type="button" data-cq-login class="flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-xl btn-3d bg-brand-700 px-3 text-base font-black text-white"><i data-lucide="log-in" class="h-5 w-5"></i> Přihlásit se přes Google</button>`,
                { onClick: (event) => { if (event.target.closest('[data-cq-login]')) deps.login(); } });
                return;
            }
            const state = { code: parseCode(initial) || '', error: '' };
            // Hra, kterou hráč už hraje (odkaz z upozornění na útok, vlastní pozvánka): rovnou mapa (nebo lobby), bez okna s kódem a barvou.
            // Rozehraný tah (otázka) se nepřeruší, otevřená hra se jen obnoví. Hra, do které hráče pozval přítel (upozornění „X tě zve do hry“):
            // rovnou Barva a znak a přidání. Kód cizí hry otevře okno s kódem jako dřív.
            if (lookup && state.code) {
                const known = () => (lobby ? lobby.mine.find(found => found.code === state.code) : null);
                const invited = () => ((lobby && lobby.invites) || []).find(invite => invite.code === state.code) || null;
                const go = (found) => {
                    if (game && game.move) return;
                    if (game && game.id === found.id && ui.kind === 'game' && active()) { reloadGame(); return; }
                    openGame(found.id);
                };
                const found = known();
                if (found) { go(found); return; }
                loadLobby().then(() => {
                    const later = known();
                    const invite = later ? null : invited();
                    if (later) go(later);
                    else if (invite) acceptInvite(invite.id);
                    else openCode(state.code, false);
                    paintCard();
                });
                return;
            }
            const render = () => deps.showDialog('Mám kód hry', `<form data-cq-code-form class="flex flex-col gap-3" autocomplete="off">
                    <input id="conquest-code" data-autofocus type="text" inputmode="text" autocapitalize="characters" maxlength="200" placeholder="Např. K7M2QX" value="${esc(state.code)}" aria-label="Kód hry" class="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-3 text-center font-mono text-xl font-black uppercase tracking-widest text-slate-800 focus:border-brand-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                    <button type="submit" class="flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-xl btn-3d bg-brand-700 px-3 text-base font-black text-white"><i data-lucide="user-plus" class="h-5 w-5"></i> Přidat se</button>
                    ${state.error ? `<p class="text-sm font-semibold text-rose-700 dark:text-rose-400" role="status">${esc(state.error)}</p>` : ''}</form>`, {
                onSubmit: () => {
                    const input = doc.getElementById('conquest-code');
                    const code = parseCode(input ? input.value : state.code);
                    if (!code) { state.code = input ? input.value : ''; state.error = 'Kód hry má 6 znaků, třeba K7M2QX. Můžeš vložit i celý odkaz.'; render(); return; }
                    deps.closeDialog();
                    if (!active()) { deps.enter(); renderHub(); }
                    joinGame({ code });
                }
            });
            render();
        };
        const afterLogin = () => {
            let code = '';
            try { const s = storage(); code = s ? parseCode(s.getItem(PENDING_KEY)) : ''; if (s) s.removeItem(PENDING_KEY); } catch (error) { code = ''; }
            if (code) openCode(code);
        };
        // Odkaz …?dobyvani=KÓD: kód se z adresy hned odstraní
        const takeLink = () => {
            const place = root.location;
            if (!place) return '';
            const params = new URLSearchParams(place.search);
            if (!params.has(LINK_PARAM)) return '';
            const code = parseCode(params.get(LINK_PARAM));
            params.delete(LINK_PARAM);
            const query = params.toString();
            try { root.history.replaceState(root.history.state, '', place.pathname + (query ? `?${query}` : '') + place.hash); } catch (error) { /* adresa zůstane */ }
            return code;
        };
        const shareGame = (found) => {
            if (!found || !found.code || !deps.share) return;
            const place = root.location;
            const url = `${place ? `${place.origin}${place.pathname}` : ''}?${LINK_PARAM}=${found.code}`;
            deps.share({ title: 'Dobývání v Mudrlantovi', text: `Pojď si zahrát Dobývání (${C.mapTitle(found.map)}, ${C.minutesLabel(C.gameMinutes(found))}).\nKód hry: ${found.code}`, url });
        };

        const createGame = async () => {
            if (ui.busy) return;
            ui.busy = true;
            ui.error = '';
            renderHub();
            try {
                const data = await ensureMap(draft.map).catch(() => null);
                const players = Math.min(draft.players, data ? data.maxPlayers : C.MAX_PLAYERS);
                // Rychlé hry (kola po 5 a 10 minutách) mají délku v minutách, ostatní v hodinách
                const fast = draft.minutes < 360;
                let created = await Social.conquestCreate({ map: draft.map, players, hours: fast ? null : draft.minutes / 60, minutes: fast ? draft.minutes : null, period: draft.period, actions: draft.actions, visibility: draft.visibility, color: draft.color, emblem: draft.emblem, pattern: looksNow() ? draft.pattern : null, castle: castleNow(draft.castle) });
                // Vybraní přátelé dostanou pozvánku hned po založení; když se to nepovede, hra zůstane a pozvat jde z jejího detailu
                const friends = ui.invites.map(friend => friend.id).slice(0, players - 1);
                let invited = 0;
                let inviteFailed = false;
                if (friends.length) {
                    try {
                        created = (await Social.conquestInvite(created.id, friends)) || created;
                        invited = friends.length;
                        if (deps.touchTip) deps.touchTip('conquestInvite');
                    } catch (error) { inviteFailed = true; }
                }
                ui.invites = [];
                // Boti z formuláře (blok 42): přidají se hned po založení, po obtížnostech; plná hra rovnou začne
                let botsFailed = false;
                for (const level of ['easy', 'medium', 'hard']) {
                    if (!draft.bots[level] || created.status !== 'lobby' || !Social.conquestAddBots) continue;
                    try { created = (await Social.conquestAddBots(created.id, draft.bots[level], level)) || created; } catch (error) { botsFailed = true; noteBotsError(error); }
                }
                ui.busy = false;
                if (!lobby) await loadLobby();
                upsertMine(created);
                if (created.status === 'running') { deps.showToast('Hra s boty začala!'); openGame(created.id); paintCard(); return; }
                if (botsFailed) deps.showToast('Hra je založená, ale boty se nepodařilo přidat. Přidej je v detailu hry.');
                else deps.showToast(inviteFailed ? 'Hra je založená, ale pozvánky se nepodařilo poslat. Pozvi přátele znovu v detailu hry.'
                    : invited ? `Hra je založená. ${invitesWord(invited)}`
                        : draft.visibility === 'private' ? 'Hra je založená. Pošli ostatním kód.' : 'Hra je založená a čeká v Lobby na hráče.');
                openLobby(created.id);
                paintCard();
            } catch (error) {
                ui.busy = false;
                ui.error = errorText(error, 'Hru se nepodařilo založit.');
                renderHub();
            }
        };
        const toggleReady = async () => {
            const found = findGame(ui.gameId);
            const me = found && found.players.find(player => player.me);
            if (!me || ui.busy) return;
            ui.busy = true;
            renderHub();
            try {
                const updated = await Social.conquestReady(found.id, !me.ready);
                ui.busy = false;
                upsertMine(updated);
                if (updated.status === 'running') { deps.showToast('Všichni chtějí hrát. Hra začíná!'); openGame(updated.id); return; }
                renderHub();
            } catch (error) {
                ui.busy = false;
                ui.error = errorText(error, 'Nepodařilo se.');
                renderHub();
            }
        };
        // Odejít z lobby: okno s otázkou (conquest-lobby-ui.js), po potvrzení se místo uvolní
        const leaveLobby = () => rooms.leave(findGame(ui.gameId));
        const changeLook = () => {
            const found = findGame(ui.gameId);
            if (!found) return;
            pickLook({
                taken: takenColors(found), takenPatterns: takenFills(found),
                onDone: async ({ color, emblem, pattern, castle }) => {
                    try { upsertMine(await Social.conquestSetLook(found.id, color, emblem, looksNow() ? pattern : null, Boolean(looksNow()), castleNow(castle), C.castlesOn(looksNow()))); } catch (error) { ui.error = errorText(error, 'Barvu a znak se nepodařilo uložit.'); }
                    renderHub();
                }
            });
        };

        // --- Hra ---
        let game = null; // { id, state, data, view, vb, selected, source, move, rewards }
        // Odměna za dohranou hru (conquest-odmena.js createPayer): výsledek ze serveru se vyplatí jednou, zapíše se do knihy v zařízení a pak
        // se serveru potvrdí. rewards = odměny ukázané ve výsledku hry, claiming = vyřízené (nebo právě vyřizované) hry
        const rewards = new Map();
        const claiming = new Set();
        // Kdy hra skončila (den a pořadí odměny do Hnízda): otevřená hra a Moje hry to vědí, u dřívější nevyzvednuté se zeptá serveru
        const endOf = (known) => { const at = Date.parse((known && known.ends_at) || ''); return at > 0 ? at : 0; };
        const endedAt = async (id) => endOf(game && game.id === id ? game.state : null) || endOf(findGame(id)) || endOf(await Social.conquestState(id).catch(() => null));
        const payer = Odmena.createPayer({
            read: () => { try { const s = storage(); return s ? JSON.parse(s.getItem(Odmena.PAID_KEY) || '{}') : {}; } catch (error) { return {}; } },
            write: (book) => { try { const s = storage(); if (s) s.setItem(Odmena.PAID_KEY, JSON.stringify(book)); } catch (error) { /* bez úložiště platí kniha v paměti */ } },
            userId: () => (deps.signedUser() || {}).id || '', claim: (id) => Social.conquestClaim(id), ack: (id) => Social.conquestClaimAck(id),
            ended: endedAt, nest: deps.nest || null
        });
        // Odměna, která čekala na Hnízdo účtu (nové zařízení), se připíše při dalším otevření
        const nestLate = () => {
            const came = payer.late();
            if (!came) return;
            rewards.clear();
            deps.showToast(`Do Hnízda dorazila odměna z Dobývání: ${Odmena.nestText(came)}.`);
        };
        const payOut = async (id, result, reward) => {
            if (reward.xp || reward.badge) deps.award({ ...reward, place: result.place });
            // Pomůcka 50/50 za výhru (blok 30) a Ankh vzkříšení za započítanou hru s body (blok 39)
            (Array.isArray(result.items) ? result.items : [result.item, result.revive_item]).filter(Boolean).forEach(item => { noteStock(item.kind, item.count); if (deps.itemGranted) deps.itemGranted(item); });
            // Vzory a vzácné znaky odemčené touto hrou (blok 38)
            if (result.looks) { if (lobby) lobby.looks = result.looks; announceLooks(result.looks); }
            if (lobby && Number.isInteger(result.rewards_left)) lobby.rewards_left = result.rewards_left;
            // Roboti (hra s boty): poražení boti se počítají do robotích postaviček (rewards.js noteRobots)
            if (deps.robotsBeaten && result.eligible && result.place) {
                const players = game && game.id === id ? game.state.players : ((await Social.conquestState(id).catch(() => null)) || {}).players;
                const robots = C.defeatedRobots(players, result.place);
                if (robots.length) deps.robotsBeaten(robots);
            }
        };
        // Hry se vyřizují po jedné, od nejdřív skončené: podle pořadí ve dni se počítají peříčka do Hnízda
        let claims = Promise.resolve();
        const claim = (id) => {
            if (claiming.has(id)) return claims;
            claiming.add(id);
            claims = claims.then(() => claimNow(id));
            return claims;
        };
        const claimNow = async (id) => {
            try {
                const { reward, acked } = await payer.settle(id, (result, fresh) => payOut(id, result, fresh));
                if (reward) rewards.set(id, reward);
                if (!acked) claiming.delete(id);
                if (reward && game && game.id === id && game.view.finished && app.querySelector('[data-cq-result]')) showResult();
            } catch (error) { claiming.delete(id); }
        };
        // Výplně území (blok 38): šedý vzor v barvě hráče se předbarví jednou v canvasu (stejné koeficienty jako filtr patternTint) a mapa
        // pak dlaždici bere jako obrázek blob: bez filtru (rychlejší posouvání a přibližování na telefonu). Do hotové dlaždice kreslí mapa
        // vzor filtrem na dlaždici; po předbarvení se mapa překreslí. tiles = { 'vzor|barva': url } (sdílené všemi pohledy)
        const tiles = {};
        const tinting = new Set();
        const TILE = 256;
        const tintTile = async (pattern, colorId) => {
            const img = new root.Image();
            img.src = C.patternUrl(pattern);
            await img.decode();
            const canvas = doc.createElement('canvas');
            canvas.width = TILE;
            canvas.height = TILE;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(img, 0, 0, TILE, TILE);
            const image = ctx.getImageData(0, 0, TILE, TILE);
            const rows = C.patternTintRows(colorId, pattern.pop || 0);
            const px = image.data;
            for (let i = 0; i < px.length; i += 4) {
                const t = px[i] / 255;
                for (let k = 0; k < 3; k++) px[i + k] = Math.max(0, Math.min(255, Math.round((rows[k][0] * t + rows[k][1]) * 255)));
            }
            ctx.putImageData(image, 0, 0);
            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            if (!blob) throw new Error('canvas');
            return root.URL.createObjectURL(blob);
        };
        // Stavby s barvou majitele (střechy a praporky): předbarvený obrázek z canvasu místo SVG filtru na každé stavbě (filtr je na telefonu
        // při přiblížení drahý a s počtem dobytých území roste). Než obrázek vznikne, mapa používá filtr.
        const tintBuilding = async (name, colorId) => {
            const load = async (src) => { const img = new root.Image(); img.src = src; await img.decode(); return img; };
            const [base, layer] = await Promise.all([load(C.buildingUrl(name)), load(C.buildingUrl(name, '-barva'))]);
            const w = base.naturalWidth, h = base.naturalHeight;
            const tint = doc.createElement('canvas');
            tint.width = w; tint.height = h;
            const tctx = tint.getContext('2d', { willReadFrequently: true });
            tctx.drawImage(layer, 0, 0, w, h);
            const data = tctx.getImageData(0, 0, w, h);
            const factors = C.buildingFactors(colorId);
            const px = data.data;
            for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) px[i + k] = Math.max(0, Math.min(255, Math.round(px[i + k] * factors[k])));
            tctx.putImageData(data, 0, 0);
            const out = doc.createElement('canvas');
            out.width = w; out.height = h;
            const octx = out.getContext('2d');
            octx.drawImage(base, 0, 0, w, h);
            octx.drawImage(tint, 0, 0);
            const blob = await new Promise(resolve => out.toBlob(resolve, 'image/png'));
            if (!blob) throw new Error('canvas');
            return root.URL.createObjectURL(blob);
        };
        const ensureBuildingTiles = () => {
            if (!svg || !doc || typeof root.Image !== 'function' || !root.URL || !root.URL.createObjectURL) return;
            svg.querySelectorAll('image.cq-tint').forEach(element => {
                const name = element.getAttribute('data-bb'), color = element.getAttribute('data-bc');
                if (!name || !color) return;
                const key = C.buildingTileKey(name, color);
                if (tiles[key] || tinting.has(key)) return;
                tinting.add(key);
                tintBuilding(name, color).then(url => {
                    tiles[key] = url;
                    // Hotový obrázek se dosadí rovnou do mapy (bez překreslení, které by smazalo např. záři vítěze): základ dostane předbarvený obrázek
                    // a vrstva s filtrem zmizí
                    if (svg && svg.isConnected) {
                        svg.querySelectorAll('image.cq-tint').forEach(layer => {
                            if (layer.getAttribute('data-bb') !== name || layer.getAttribute('data-bc') !== color) return;
                            const base = layer.previousElementSibling;
                            if (base && base.getAttribute('data-b') === name) { base.setAttribute('href', url); layer.remove(); }
                        });
                    }
                }).catch(() => { /* zůstane filtr */ });
            });
        };
        const ensureTiles = (view) => {
            if (!view || !doc || typeof root.Image !== 'function' || !root.URL || !root.URL.createObjectURL) return;
            for (const player of view.players) {
                const pattern = C.patternOf(player.pattern);
                if (!pattern || !pattern.art || pattern.colored) continue;
                const key = C.tileKey(pattern.id, player.flag_color);
                if (tiles[key] || tinting.has(key)) continue;
                tinting.add(key);
                tintTile(pattern, player.flag_color).then(url => {
                    tiles[key] = url;
                    // Mapa se překreslí, jen když se zrovna nehraje tah (otázka, bitva); jinak dlaždici vezme příští překreslení
                    if (game && ui.kind === 'game' && !game.move && active()) repaintMap();
                }).catch(() => { /* zůstane filtr na dlaždici */ });
            }
        };
        // offset = čas serveru − čas zařízení (ochrana po Ankhu vzkříšení, blok 39, je v čase serveru)
        const viewFor = (state, data, offset = game ? game.offset : 0) => {
            const view = C.viewOf(state, data, (deps.signedUser() || {}).id);
            view.tiles = tiles;
            view.offset = offset || 0;
            ensureTiles(view);
            return view;
        };
        const openGame = async (id) => {
            if (!deps.signedUser()) { deps.login(); return; }
            stopGame();
            // Mapa se stahuje zároveň se stavem hry, ne až po něm
            const listed = findGame(id);
            if (listed) ensureMap(listed.map).catch(() => null);
            ui.kind = 'game';
            ui.gameId = id;
            deps.enter();
            app.innerHTML = `<div class="flex min-h-full flex-col items-center justify-center gap-3 p-6 text-center"><img src="icons/topics/${esc(C.ART.card)}.webp" alt="" class="bob h-20 w-20 object-contain"><p class="text-sm font-bold text-slate-600 dark:text-slate-300">Rozbaluji mapu</p></div>`;
            try {
                const sentAt = Date.now();
                const state = await Social.conquestState(id);
                const served = Date.parse(state.now || '');
                const offset = Number.isFinite(served) ? served - (sentAt + Date.now()) / 2 : 0;
                clockOffset = offset;
                const data = await ensureMap(state.map);
                if (!active() || ui.kind !== 'game' || ui.gameId !== id) return;
                if (state.status === 'lobby') { upsertMine(state); openLobby(id); return; }
                game = { id, state, data, view: viewFor(state, data, offset), vb: null, selected: null, source: null, move: null,
                    offset, version: state.version || '', loadedAt: Date.now(), siegeKey: siegeKey(state.sieges), revive: null,
                    // Bitvy, o kterých hráč už ví (při otevření hry ty, co už běží), a výsledky, které už viděl
                    seenSieges: new Set((state.sieges || []).map(siege => siege.id)), seenResults: new Set(),
                    // Kola, jejichž okno Další kolo hráč zavřel (dá se otevřít štítkem na mapě)
                    roundHidden: new Set(),
                    // Kolo rychlé hry, jehož okno Další kolo hráč otevřel štítkem (samo se v ní neotevírá, schéma 129)
                    roundOpen: null };
                renderGame();
                if (penaltyNews(state)) deps.showToast(C.PENALTY_TEXT);
                // Témata a zásoby otázek pro mapu se připraví hned, po kouscích, ať se mapa nezasekne (první otázka pak na nic nečeká)
                topics().then(loaded => (game && game.data === data ? C.warmPools(data, loaded, { alive: () => Boolean(game && game.data === data) }) : null)).catch(() => null);
                if (game.view.finished) { if (!state.claimed) claim(id); finale(); }
                else { checkRevive(); myTurn(); }
                schedule();
            } catch (error) {
                deps.showToast(errorText(error, 'Hru se nepodařilo načíst.'));
                if (active()) openHub('mine');
            }
        };
        const stopGame = () => { stopFit(); if (game && game.move) clearFx(); clearTimeout(waitTimer); replaying = 0; game = null; };
        // Ztracený hrad (budget.penalty): o tahu méně řekne toast jednou za období hry (po otevření hry, nebo se začátkem období)
        const penaltySeen = new Set();
        const penaltyNews = (state) => {
            const budget = state && state.budget;
            const key = budget ? `${state.id}:${budget.period}` : '';
            if (!budget || !budget.penalty || penaltySeen.has(key)) return false;
            penaltySeen.add(key);
            return true;
        };

        // Vykreslení obrazovky hry (přiblížení zůstane)
        const renderGame = () => {
            if (!game || !active()) return;
            app.innerHTML = C.gameScreenHtml(game.view, { dev: devOn() });
            app.scrollTop = 0;
            deps.renderIcons(app);
            const wrap = app.querySelector('[data-cq-wrap]');
            if (wrap) wrap.style.aspectRatio = `${game.data.w} / ${game.data.h}`;
            strany.fitRecent();
            mountMap();
            if (game.selected) showSheet(game.selected);
            paintChips();
            paintRound();
            paintRevive();
            startClock();
            if (deps.zvukVeHre) deps.zvukVeHre(); // volba zvuku na mapě (hudba-ui.js)
        };
        // Jen mapa a čísla (po tahu, při obnovení), bez přestavby celé obrazovky
        const repaintMap = () => {
            const holder = app.querySelector('[data-cq-map]');
            if (!holder || !game) { renderGame(); return; }
            // Během gesta nebo plynulého přiblížení se mapa nepřekresluje (překreslení by gesto zastavilo a mapa by skočila); počká na konec
            if (gesture || fitting) { pendingRepaint = true; return; }
            pendingRepaint = false;
            // Stejná mapa (třeba jen nové číslo v pořadí): SVG se nepřestaví – přestavba je drahá (maska, ořezy, vzory, obrázky staveb)
            const markup = C.mapSvg(game.data, game.view);
            if (holder.cqMarkup !== markup || !holder.firstElementChild) { holder.innerHTML = markup; holder.cqMarkup = markup; markNodes = null; }
            const players = app.querySelector('[data-cq-players]');
            if (players) players.innerHTML = C.playersStripHtml(game.view, { now: Date.now() });
            const recent = app.querySelector('[data-cq-recent]');
            if (recent) recent.innerHTML = C.recentHtml(game.view, { now: Date.now() });
            paintNow();
            const budget = app.querySelector('[data-cq-budget]');
            if (budget && game.view.budget) { budget.innerHTML = C.budgetInnerHtml(game.view.budget); budget.title = C.budgetTitle(game.view.budget); }
            deps.renderIcons(app.querySelector('[data-cq-panel]') || app);
            strany.fitRecent();
            mountMap();
            highlight();
            paintChips();
            paintRevive();
        };
        // Řádek pod mapou: co má hráč teď udělat (conquest-deska.js nowHtml); přepíše se, jen když se změní
        const paintNow = () => {
            const holder = app.querySelector('[data-cq-now]');
            const html = holder && game ? C.nowHtml(game.view) : '';
            if (!holder || holder.cqHtml === html) return;
            holder.cqHtml = html;
            holder.innerHTML = html;
            deps.renderIcons(holder);
        };
        const setState = (state) => {
            game.state = state;
            game.view = viewFor(state, game.data);
            // (Záchrana navíc do Řetězovky, blok 37, zůstane v zásobě rozcestníku: okno Pomůcky ji ukazuje mimo hru)
            if (state.items && lobby) lobby.items = { ...(lobby.items || {}), extra_move: state.items.extra_move, fifty: state.items.fifty,
                ...(typeof state.items.chain_rescue === 'number' ? { chain_rescue: state.items.chain_rescue } : {}),
                ...(typeof state.items.revive === 'number' ? { revive: state.items.revive } : {}), max: state.items.max };
            // Výběr území pro Ankh vzkříšení: platná území podle nového stavu; kdo už území má (třeba z jiného zařízení), výběr končí
            if (game.revive) {
                if (!C.reviveOn(game.view) || !C.outOfGame(game.view) || !state.items.can_revive) game.revive = null;
                else game.revive = { targets: C.reviveTargets(game.view) };
            }
            paintRound();
            const me = state.players.find(player => player.me);
            if (lobby && me) upsertMine({ ...state, budget: state.budget, owners: Object.fromEntries((state.territories || []).filter(row => row.o).map(row => [row.t, (state.players.find(p => p.id === row.o) || {}).seat])) });
        };

        // --- Mapa: posun, přiblížení, klepnutí ---
        let svg = null;
        let gesture = null;
        let lastTap = null;
        const mountMap = () => {
            svg = app.querySelector('[data-cq-map] svg');
            if (!svg || !game) return;
            if (!game.vb) game.vb = { x: 0, y: 0, w: game.data.w, h: game.data.h };
            applyView();
            ensureBuildingTiles();
            const holder = svg.parentElement;
            if (holder.dataset.bound) return;
            holder.dataset.bound = '1';
            holder.addEventListener('pointerdown', onPointerDown);
            holder.addEventListener('pointermove', onPointerMove);
            holder.addEventListener('pointerup', onPointerUp);
            holder.addEventListener('pointercancel', onPointerUp);
            holder.addEventListener('wheel', onWheel, { passive: false });
        };
        const zoomOf = () => (game ? game.data.w / game.vb.w : 1);
        const clampView = () => {
            const { w, h } = game.data;
            const vb = game.vb;
            vb.w = Math.min(w, Math.max(w / MAX_ZOOM, vb.w));
            vb.h = vb.w * h / w;
            // Vysoká mapa v širokém rámečku (Amerika) má po stranách volné místo a přiblížená ho vyplní (CSS .cq-svg overflow). Meze posunu proto
            // počítají s tím, co je opravdu vidět: kde se mapa do rámečku vejde celá, zůstane uprostřed, jinak nevyjede za okraj
            const rect = svg ? mapRect() : null;
            const { ox, oy, k } = rect && rect.width ? fitOf(vb, rect) : { ox: 0, oy: 0, k: 1 };
            const keep = (at, size, full, gap) => (size + 2 * gap >= full - 0.5 ? (full - size) / 2 : Math.min(full - size - gap, Math.max(gap, at)));
            vb.x = keep(vb.x, vb.w, w, ox / k);
            vb.y = keep(vb.y, vb.h, h, oy / k);
        };
        // Přiblížení a posun během gesta (prsty, kolečko, plynulé přiblížení k území): výřez se zapisuje do viewBox nejvýš jednou za snímek
        // (previewView). Dřív se SVG během gesta zvětšovalo transformací jako jedna vrstva s mapou i mimo výřez – na telefonu to přeteklo
        // paměť grafiky (barevné čtverečky, černá obrazovka). Během gesta má mapa třídu cq-gesture, která vypne drahé efekty (maska
        // akvarelu, násobení barev, šrafy), takže překreslení výřezu je levné; po gestu (applyView) se efekty vrátí a značky a popisky
        // dostanou své měřítko. Překreslení mapy po změně stavu (tahy ostatních a botů) počká na konec gesta (repaintMap, pendingRepaint).
        let previewFrame = 0;
        let wheelTimer = null;
        let pendingRepaint = false;
        const mapRect = () => (svg.parentElement || svg).getBoundingClientRect();
        // Měřítko a odsazení výřezu v rámečku (preserveAspectRatio meet)
        const fitOf = (vb, rect) => { const k = Math.min(rect.width / vb.w, rect.height / vb.h) || 1; return { k, ox: (rect.width - vb.w * k) / 2, oy: (rect.height - vb.h * k) / 2 }; };
        const cancelPreview = () => { if (previewFrame) { root.cancelAnimationFrame(previewFrame); previewFrame = 0; } clearTimeout(wheelTimer); wheelTimer = null; };
        const writeViewBox = () => {
            clampView();
            const vb = game.vb;
            svg.setAttribute('viewBox', `${vb.x.toFixed(2)} ${vb.y.toFixed(2)} ${vb.w.toFixed(2)} ${vb.h.toFixed(2)}`);
        };
        const applyView = () => {
            if (!svg || !game) return;
            cancelPreview();
            writeViewBox();
            svg.classList.remove('cq-gesture', 'cq-lite');
            const reset = app.querySelector('[data-cq="zoom-reset"]');
            if (reset) { reset.classList.toggle('hidden', zoomOf() < 1.05); reset.classList.toggle('flex', zoomOf() >= 1.05); }
            updateDetail();
            // Stav hry se mezitím změnil: mapa se překreslí až teď (ne uprostřed gesta)
            if (pendingRepaint && !gesture && !fitting) { pendingRepaint = false; root.setTimeout(() => { if (!gesture && !fitting) repaintMap(); else pendingRepaint = true; }, 0); }
        };
        // Přizpůsobení slabému telefonu: když se mapa během gesta vykresluje pomalu (průměr posledních snímků nad 32 ms), vypne se i textura moře
        // (na rychlém telefonu zůstává); volba se pamatuje v zařízení
        const LITE_KEY = 'mudrlant.cq.lite';
        let lite = false;
        try { lite = root.localStorage && root.localStorage.getItem(LITE_KEY) === '1'; } catch (error) { /* bez úložiště */ }
        let lastPaintAt = 0;
        const paintGaps = [];
        const watchSpeed = () => {
            const now = root.performance && root.performance.now ? root.performance.now() : Date.now();
            const gap = now - lastPaintAt;
            lastPaintAt = now;
            // Přestávka v gestu se do průměru nepočítá
            if (gap > 250) { paintGaps.length = 0; return; }
            paintGaps.push(gap);
            if (paintGaps.length > 8) paintGaps.shift();
            if (!lite && paintGaps.length >= 6 && paintGaps.reduce((sum, value) => sum + value, 0) / paintGaps.length > 32) {
                lite = true;
                try { root.localStorage.setItem(LITE_KEY, '1'); } catch (error) { /* bez úložiště */ }
            }
        };
        const paintPreview = () => {
            previewFrame = 0;
            if (!svg || !game) return;
            watchSpeed();
            svg.classList.toggle('cq-lite', lite);
            svg.classList.add('cq-gesture');
            writeViewBox();
            // Vlaječky a ikony drží na displeji stálou velikost i během gesta (jen měřítko skupin, popisky počkají na konec)
            updateMarks();
        };
        const previewView = () => {
            if (!svg || !game) return;
            clampView();
            if (!root.requestAnimationFrame) { applyView(); return; }
            if (!previewFrame) previewFrame = root.requestAnimationFrame(paintPreview);
        };
        const unitsPerPixel = () => (svg && game ? 1 / fitOf(game.vb, mapRect()).k : 1);
        const toSvg = (clientX, clientY) => {
            const rect = mapRect();
            const vb = game.vb;
            const { k, ox, oy } = fitOf(vb, rect);
            return { x: vb.x + (clientX - rect.left - ox) / k, y: vb.y + (clientY - rect.top - oy) / k };
        };
        // Vlaječky a ikony mají na displeji skoro stálou velikost, popisky se ukážou, až se vejdou
        let markNodes = null;
        let markFit = new Map(); // { území: měřítko značky }, ať se značky nepřekrývají (arrangeMarks)
        // Hrad a stavba na malém území: menší a o kus níž, ať z dálky neleží v sousedním státě (Vzhled.seat). Vlaječka má výšku stavby 0
        const seatOf = (id, tall) => { const item = Number(tall) > 0 ? game.view.index.byId.get(id) : null; return Vzhled.seat(tall, item ? item.r : 0); };
        const updateMarks = () => {
            const upp = unitsPerPixel();
            const markScale = (13 * Math.pow(zoomOf(), 0.35) * upp) / 16.5;
            if (!markNodes || !markNodes.length || !markNodes[0].isConnected) markNodes = [...svg.querySelectorAll('.cq-mark-scale')];
            markNodes.forEach(element => {
                const { mark, tall } = element.parentNode.dataset;
                const scale = markScale * (markFit.get(mark) || 1);
                const { k, down } = seatOf(mark, tall * scale);
                element.setAttribute('transform', `${down ? `translate(0 ${down.toFixed(2)}) ` : ''}scale(${(scale * k).toFixed(3)})`);
            });
            return upp;
        };
        // Značky se rozmístí bez překrývání (conquest-vzhled.js declutter): přednost mají bitvy, hrady a stavby, vlaječka na malém území se
        // schová (majitele říká barva) a po přiblížení se ukáže. Počítá se jen po gestu a po překreslení, ne v každém snímku
        const MARK_RANK = { siege: 0, home: 1, build: 3, flag: 5 };
        const arrangeMarks = () => {
            const upp = unitsPerPixel();
            const k = 13 * Math.pow(zoomOf(), 0.35) / 16.5;
            const marks = [];
            svg.querySelectorAll('.cq-mark').forEach(element => {
                const { mark: id, kind } = element.dataset;
                if (!kind) return;
                const item = game.view.index.byId.get(id);
                const mine = 'mine' in element.dataset;
                const seat = seatOf(id, element.dataset.tall * k * upp);
                marks.push({ id, x: item.a[0] / upp, y: (item.a[1] + seat.down) / upp, w: element.dataset.w * k * seat.k, h: element.dataset.h * k * seat.k, size: item.r || 0, flag: kind === 'flag', rank: id === game.won ? -2 : id === game.selected ? -1 : MARK_RANK[kind] - (mine ? 0.5 : 0) });
            });
            markFit = Vzhled.declutter(marks);
            svg.querySelectorAll('.cq-mark').forEach(element => element.classList.toggle('cq-mark-out', markFit.get(element.dataset.mark) === 0));
        };
        const updateDetail = () => {
            if (!svg || !game) return;
            arrangeMarks();
            const upp = updateMarks();
            // Od 2,5× bez textury akvarelu (maska je při velkém přiblížení drahá a textura se stejně roztáhne na velké skvrny)
            svg.classList.toggle('cq-zoomed', zoomOf() > 2.5);
            // Název jen u vybraného území (ostatní názvy by napovídaly)
            svg.querySelectorAll('.cq-label').forEach(element => {
                const hide = element.dataset.label !== game.selected;
                element.classList.toggle('cq-hide', hide);
                if (hide) return;
                const item = game.view.index.byId.get(element.dataset.label);
                if (item) placeLabel(element, item, upp);
            });
        };
        // Název uprostřed území, co největší, ale celý uvnitř (conquest.js labelAt), na displeji 7–18 px; území, do kterého se
        // nevejde ani 7 px, ho má na stejném místě v 7 px (po přiblížení se vejde). Šířka textu se změří jednou, místo pro velikost
        // se pamatuje (velikost po 4 %, při přibližování se nepočítá každý snímek)
        const LABEL_MIN_PX = 7, LABEL_MAX_PX = 18;
        const labelFits = new Map();
        const placeLabel = (element, item, upp) => {
            const markGroup = svg.querySelector(`.cq-mark[data-mark="${item.id}"] .cq-mark-scale`);
            const marked = Boolean(markGroup && markGroup.childElementCount);
            let entry = labelFits.get(item.id);
            if (!entry || entry.data !== game.data) {
                const probe = 20;
                element.setAttribute('font-size', String(probe));
                let ratio = 0;
                try { ratio = element.getComputedTextLength() / probe; } catch (e) { ratio = 0; }
                if (!(ratio > 0)) ratio = String(item.n || '').length * 0.56;
                const rings = C.parseRings(item.d);
                entry = { data: game.data, ratio, rings, max: C.labelMax(item, rings, ratio), spots: new Map() };
                labelFits.set(item.id, entry);
            }
            const wanted = Math.max(LABEL_MIN_PX * upp, Math.min(LABEL_MAX_PX * upp, entry.max));
            const size = wanted <= entry.max ? Math.min(entry.max, Math.exp(Math.floor(Math.log(wanted) * 25) / 25)) : Math.exp(Math.round(Math.log(wanted) * 25) / 25);
            const key = `${size.toFixed(3)}|${marked ? 1 : 0}`;
            if (!entry.spots.has(key)) entry.spots.set(key, C.labelAt(item, entry.rings, entry.ratio, size, entry.max, marked));
            const spot = entry.spots.get(key);
            element.setAttribute('font-size', spot.size.toFixed(2));
            element.setAttribute('x', spot.x.toFixed(2));
            element.setAttribute('y', spot.y.toFixed(2));
        };
        // Malé území (Lucembursko, Slovinsko): když se po klepnutí jeho název nevejde ani v 7 px, mapa se plynule přiblíží tak, aby se
        // vešel – jen tolik, kolik je potřeba (nejvýš MAX_ZOOM), se středem území uprostřed volné části mapy nad spodním listem.
        // Nikdy neoddálí, neběží během tahu, bitvy ani přehrávání a skončí, jakmile hráč sám mapu posune nebo přiblíží (prsty, kolečko,
        // tlačítko Celá mapa). Při omezeném pohybu bez animace.
        const FIT_MS = 420;
        let fitting = null;
        const stopFit = () => { if (fitting) { root.cancelAnimationFrame(fitting.frame); fitting = null; if (svg && game && svg.classList.contains('cq-gesture')) applyView(); } };
        // Výřez mapy (w = šířka v jednotkách mapy), ve kterém je bod mapy point na displeji v bodě screen (preserveAspectRatio meet)
        const viewWith = (point, screen, w) => {
            const rect = mapRect();
            const h = w * game.data.h / game.data.w;
            const scale = Math.min(rect.width / w, rect.height / h);
            const offX = (rect.width - w * scale) / 2, offY = (rect.height - h * scale) / 2;
            return { x: point.x - (screen.x - rect.left - offX) / scale, y: point.y - (screen.y - rect.top - offY) / scale, w, h };
        };
        const fitLabel = (id) => {
            stopFit();
            if (!svg || !game || game.move || replaying || gesture || !root.requestAnimationFrame) return;
            const item = game.view.index.byId.get(id);
            const entry = labelFits.get(id);
            if (!item || !entry || entry.data !== game.data || !(entry.max > 0)) return;
            const need = LABEL_MIN_PX * unitsPerPixel();
            if (entry.max >= need) return;
            const from = { ...game.vb };
            // O 4 % víc: velikost písma se zaokrouhluje po 4 % (placeLabel)
            const w = Math.max(game.data.w / MAX_ZOOM, from.w * (entry.max / need) / 1.04);
            if (w >= from.w * 0.99) return;
            // Střed: místo, kam se název v největší velikosti, která se vejde, položí (u území bez místa jeho střed)
            const spot = C.labelAt(item, entry.rings, entry.ratio, entry.max, entry.max);
            const point = { x: spot.x, y: spot.y - spot.size * 0.25 };
            const map = mapRect();
            const holder = sheet();
            const sheetTop = holder && holder.childElementCount ? holder.getBoundingClientRect().top : map.bottom;
            const bottom = Math.min(map.bottom, sheetTop);
            const screen = { x: (map.left + map.right) / 2, y: bottom - map.top > 80 ? (map.top + bottom) / 2 : (map.top + map.bottom) / 2 };
            const fit = fitOf(game.vb, map);
            const start = { x: map.left + fit.ox + (point.x - game.vb.x) * fit.k, y: map.top + fit.oy + (point.y - game.vb.y) * fit.k };
            const step = (t) => {
                // Šířka výřezu se mění plynule v logaritmu (stejně rychlé přibližování), bod území jde po přímce do středu
                const e = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3);
                const width = Math.exp(Math.log(from.w) + (Math.log(w) - Math.log(from.w)) * e);
                game.vb = viewWith(point, { x: start.x + (screen.x - start.x) * e, y: start.y + (screen.y - start.y) * e }, width);
                if (t >= 1) applyView(); else previewView();
            };
            if (reduced()) { step(1); return; }
            const began = root.performance && root.performance.now ? root.performance.now() : Date.now();
            const tick = (now) => {
                if (!fitting || !game || !svg || game.move) { fitting = null; if (game && svg) applyView(); return; }
                const t = Math.min(1, (now - began) / FIT_MS);
                step(t);
                if (t < 1) fitting.frame = root.requestAnimationFrame(tick);
                else fitting = null;
            };
            fitting = { frame: root.requestAnimationFrame(tick) };
        };
        const zoomAt = (point, factor, preview = false) => {
            const vb = game.vb;
            const w = Math.min(game.data.w, Math.max(game.data.w / MAX_ZOOM, vb.w / factor));
            const real = vb.w / w;
            vb.x = point.x - (point.x - vb.x) / real;
            vb.y = point.y - (point.y - vb.y) / real;
            vb.w = w;
            if (preview) previewView(); else applyView();
        };
        // Kolečko: náhled v každém snímku, výřez se zapíše, až se kolečko na chvíli zastaví
        const onWheel = (event) => {
            if (!game || !svg) return;
            event.preventDefault();
            stopFit();
            zoomAt(toSvg(event.clientX, event.clientY), Math.exp(-event.deltaY * 0.0015), true);
            clearTimeout(wheelTimer);
            wheelTimer = setTimeout(() => { wheelTimer = null; if (!gesture) applyView(); }, 160);
        };
        const onPointerDown = (event) => {
            if (!game || !svg) return;
            stopFit();
            if (!gesture) gesture = { pointers: new Map(), moved: 0, start: event.timeStamp, multi: false };
            gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, x0: event.clientX, y0: event.clientY });
            try { event.currentTarget.setPointerCapture(event.pointerId); } catch (error) { /* bez zachycení */ }
            gesture.vb0 = { ...game.vb };
            gesture.upp = unitsPerPixel();
            if (gesture.pointers.size === 2) {
                gesture.multi = true;
                const [a, b] = [...gesture.pointers.values()];
                gesture.dist0 = Math.hypot(a.x - b.x, a.y - b.y) || 1;
                gesture.mid0 = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2);
            } else gesture.origin = { x: event.clientX, y: event.clientY };
        };
        const onPointerMove = (event) => {
            if (!gesture || !gesture.pointers.has(event.pointerId) || !game) return;
            const pointer = gesture.pointers.get(event.pointerId);
            pointer.x = event.clientX;
            pointer.y = event.clientY;
            gesture.moved = Math.max(gesture.moved, Math.hypot(pointer.x - pointer.x0, pointer.y - pointer.y0));
            if (gesture.pointers.size >= 2) {
                const [a, b] = [...gesture.pointers.values()];
                const factor = Math.hypot(a.x - b.x, a.y - b.y) / gesture.dist0;
                game.vb = { ...gesture.vb0, w: gesture.vb0.w / factor };
                clampView();
                const mid = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2);
                game.vb.x += gesture.mid0.x - mid.x;
                game.vb.y += gesture.mid0.y - mid.y;
                previewView();
            } else if (!gesture.multi && gesture.moved > 6 && zoomOf() > 1.02) {
                game.vb = { ...gesture.vb0, x: gesture.vb0.x - (pointer.x - gesture.origin.x) * gesture.upp, y: gesture.vb0.y - (pointer.y - gesture.origin.y) * gesture.upp };
                previewView();
            }
        };
        const onPointerUp = (event) => {
            if (!gesture || !game) return;
            const pointer = gesture.pointers.get(event.pointerId);
            gesture.pointers.delete(event.pointerId);
            if (gesture.pointers.size) { gesture.vb0 = { ...game.vb }; const rest = [...gesture.pointers.values()][0]; gesture.origin = { x: rest.x, y: rest.y }; rest.x0 = rest.x; rest.y0 = rest.y; return; }
            const tap = !gesture.multi && gesture.moved < 8 && event.timeStamp - gesture.start < 600 && event.type === 'pointerup';
            gesture = null;
            if (svg && (previewFrame || svg.classList.contains('cq-gesture') || pendingRepaint)) applyView();
            if (!tap || !pointer) return;
            const now = event.timeStamp;
            if (lastTap && now - lastTap.at < 330 && Math.hypot(lastTap.x - pointer.x, lastTap.y - pointer.y) < 30) {
                lastTap = null;
                // Dvojité klepnutí: přiblížit, z největšího přiblížení zpět na celou mapu
                if (zoomOf() >= MAX_ZOOM * 0.8) { game.vb = { x: 0, y: 0, w: game.data.w, h: game.data.h }; applyView(); } else zoomAt(toSvg(pointer.x, pointer.y), 2.4);
                return;
            }
            lastTap = { at: now, x: pointer.x, y: pointer.y };
            const hit = doc.elementFromPoint(pointer.x, pointer.y);
            const territory = hit && hit.closest ? hit.closest('[data-t]') : null;
            // Výběr území pro Ankh vzkříšení: klepnutí na území ho rovnou vybere (list území se neotevře)
            if (territory && game.revive && !game.move) { reviveTap(territory.dataset.t); return; }
            if (territory && !(game.move && game.move.phase !== 'idle')) { selectTerritory(territory.dataset.t); fitLabel(territory.dataset.t); }
        };

        // --- Výběr území a spodní list ---
        const highlight = () => {
            const layer = svg && svg.querySelector('.cq-select');
            if (!layer || !game) return;
            const item = game.selected ? game.view.index.byId.get(game.selected) : null;
            // Vybrané území a pod ním jemně obrys celého jeho regionu (celý region = +1 tah za období a body navíc)
            const region = item ? game.view.index.regionById.get(item.reg) : null;
            const outline = region && region.d && region.t.length > 1 ? `<path class="cq-select-region-halo" d="${region.d}"/><path class="cq-select-region" d="${region.d}"/>` : '';
            layer.innerHTML = item ? `${outline}<path class="cq-select-item" d="${item.d}"/>` : '';
            updateDetail();
        };
        const sheet = () => app.querySelector('[data-cq-sheet]');
        // Obsah spodního listu; full = otázka Mudrlanta přes celou obrazovku hry (list sahá až nahoru)
        const fillSheet = (html, full = false) => {
            const holder = sheet();
            if (!holder) return null;
            // Otázka Mudrlanta: list smí sahat až nahoru, ale je vysoký podle obsahu (prázdné místo nad ním propouští klepnutí na mapu)
            ['top-0', 'flex', 'flex-col', 'justify-end', 'pointer-events-none'].forEach(name => holder.classList.toggle(name, Boolean(full)));
            holder.innerHTML = html;
            if (html) deps.renderIcons(holder);
            return holder;
        };
        const selectTerritory = (id) => {
            if (!game) return;
            game.selected = id;
            game.source = null;
            highlight();
            showSheet(id);
        };
        const showSheet = (id) => {
            if (!sheet() || !game) return;
            fillSheet(C.sheetHtml(game.view, id, { source: game.source, offset: game.offset, now: Date.now() }));
            // Otázka tahu se chystá hned (popis a obrázek se načítají, než hráč klepne na Zaútočit nebo Opevnit)
            const actions = C.actionsFor(game.view, id);
            if (actions.attack || actions.fortify || actions.build) prepare(id, actions.attack ? 'attack' : 'fortify');
        };
        const closeSheet = () => {
            fillSheet('');
            clearFinale();
            if (game) { game.selected = null; game.source = null; }
            highlight();
        };

        // --- Efekty na mapě (vrstva .cq-fx nad mapou) ---
        const fx = () => svg && svg.querySelector('.cq-fx');
        const defsOf = () => svg && svg.querySelector('defs');
        const clearFx = () => {
            const layer = fx();
            if (layer) layer.innerHTML = '';
            if (svg) svg.querySelectorAll('[data-cq-temp]').forEach(element => element.remove());
        };
        const curve = (from, to) => {
            const [ax, ay] = from, [bx, by] = to;
            const dx = bx - ax, dy = by - ay;
            const control = [(ax + bx) / 2 - dy * 0.22, (ay + by) / 2 + dx * 0.22];
            return { a: from, c: control, b: to, d: `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${control[0].toFixed(1)} ${control[1].toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}` };
        };
        const pointOn = (q, t) => [0, 1].map(i => (1 - t) * (1 - t) * q.a[i] + 2 * (1 - t) * t * q.c[i] + t * t * q.b[i]);
        // Místo dopadu: první bod šipky uvnitř cílového území
        const impactPoint = (q, target) => {
            const hit = svg.querySelector(`.cq-hit[data-t="${target}"]`);
            if (hit && hit.isPointInFill && root.DOMPoint) {
                for (let t = 0.3; t <= 1; t += 0.035) {
                    const [x, y] = pointOn(q, t);
                    try { if (hit.isPointInFill(new root.DOMPoint(x, y))) return [x, y]; } catch (error) { break; }
                }
            }
            return q.b;
        };
        const arrowHead = (q, size) => {
            const [bx, by] = q.b;
            const angle = Math.atan2(by - q.c[1], bx - q.c[0]);
            const point = (a, r) => [bx + Math.cos(a) * r, by + Math.sin(a) * r];
            const [lx, ly] = point(angle + Math.PI * 0.82, size), [rx, ry] = point(angle - Math.PI * 0.82, size);
            return `M${bx.toFixed(1)} ${by.toFixed(1)}L${lx.toFixed(1)} ${ly.toFixed(1)}L${rx.toFixed(1)} ${ry.toFixed(1)}Z`;
        };
        // Tah začíná: mapa ztmavne, cíl (a zdroj) se rozsvítí, u útoku se nakreslí čárkovaná šipka
        const showMoveFx = (move) => {
            const layer = fx();
            if (!layer) return;
            const { w, h } = game.data;
            const target = game.view.index.byId.get(move.target);
            const source = move.source ? game.view.index.byId.get(move.source) : null;
            let html = `<rect class="cq-dimmer cq-dimmer-in" x="${-w}" y="${-h}" width="${w * 3}" height="${h * 3}"/>`;
            if (source) html += `<path class="cq-focus-line" d="${source.d}"/>`;
            html += `<path class="cq-focus-line" d="${target.d}"/>`;
            if (source) {
                const q = curve(source.a, target.a);
                move.curve = q;
                const head = 16 / Math.sqrt(zoomOf());
                const defs = defsOf();
                if (defs) defs.insertAdjacentHTML('beforeend', `<mask id="cq-arrow-mask" data-cq-temp maskUnits="userSpaceOnUse" x="${-w}" y="${-h}" width="${w * 3}" height="${h * 3}"><path class="cq-arrow-draw" d="${q.d}" fill="none" stroke="#fff" stroke-width="${(head * 2).toFixed(1)}" pathLength="100" stroke-dasharray="100 100"/></mask>`);
                html += `<g data-cq-arrow mask="url(#cq-arrow-mask)"><path class="cq-arrow" d="${q.d}"/><path class="cq-arrow-head" d="${arrowHead(q, head)}"/></g>`;
            }
            layer.innerHTML = html;
        };
        const burstAt = ([x, y]) => {
            const layer = fx();
            if (!layer) return;
            const r = 22 / Math.sqrt(zoomOf());
            const rays = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path class="cq-burst-ray" d="M${(Math.cos(a) * r * 0.5).toFixed(1)} ${(Math.sin(a) * r * 0.5).toFixed(1)}L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}"/>`; }).join('');
            layer.insertAdjacentHTML('beforeend', `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="cq-burst cq-burst-ring" r="${r.toFixed(1)}"/><g class="cq-burst-rays">${rays}</g></g>`);
        };
        // Barva nového majitele se rozlije z místa dopadu (maska s rostoucím kruhem)
        const inkSpread = (id, [x, y], player) => {
            const layer = fx();
            const defs = defsOf();
            if (!layer || !defs) return;
            const item = game.view.index.byId.get(id);
            const [x0, y0, x1, y1] = item.b;
            const r = Math.max(...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([cx, cy]) => Math.hypot(cx - x, cy - y))) + 4;
            defs.insertAdjacentHTML('beforeend', `<mask id="cq-ink-mask" data-cq-temp maskUnits="userSpaceOnUse" x="${x0 - 10}" y="${y0 - 10}" width="${x1 - x0 + 20}" height="${y1 - y0 + 20}"><circle class="cq-ink-grow" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff"/></mask>`);
            if (!defs.querySelector(`#cq-hatch-${player.seat}`)) defs.insertAdjacentHTML('beforeend', C.hatchPattern(player.seat, player.flag_color));
            layer.insertAdjacentHTML('beforeend', `<g mask="url(#cq-ink-mask)"><path d="${item.d}" fill="${player.color.hex}" fill-opacity="0.7"/><path d="${item.d}" fill="url(#cq-hatch-${player.seat})"/><path d="${item.d}" fill="none" stroke="${C.inkOf(player.flag_color)}" stroke-width="2.4" vector-effect="non-scaling-stroke"/></g>`);
        };
        const breakArrow = (move) => {
            const layer = fx();
            const arrow = layer && layer.querySelector('[data-cq-arrow]');
            if (!arrow || !move.curve) return;
            const q = move.curve;
            // Šipka se zlomí v polovině: dvě poloviny křivky (de Casteljau) odpadnou
            const m = pointOn(q, 0.5);
            const c1 = [(q.a[0] + q.c[0]) / 2, (q.a[1] + q.c[1]) / 2], c2 = [(q.c[0] + q.b[0]) / 2, (q.c[1] + q.b[1]) / 2];
            const part = (a, c, b) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
            arrow.outerHTML = `<g><path class="cq-arrow cq-arrow-break-a" d="${part(q.a, c1, m)}"/><g class="cq-arrow-break-b"><path class="cq-arrow" d="${part(m, c2, q.b)}"/><path class="cq-arrow-head" d="${arrowHead(q, 16 / Math.sqrt(zoomOf()))}"/></g></g>`;
        };
        const shakeTerritory = (id) => {
            const layer = fx();
            const item = game.view.index.byId.get(id);
            if (layer && item) layer.insertAdjacentHTML('beforeend', `<path class="cq-focus-line cq-shake" d="${item.d}" stroke="#b42318"/>`);
            const mark = svg && svg.querySelector(`[data-mark="${id}"]`);
            if (mark) mark.classList.add('cq-shake');
        };
        const crumbleIcon = (id) => {
            const icon = svg && svg.querySelector(`[data-mark="${id}"] .cq-icon:not(.cq-treasure)`);
            if (!icon) return;
            icon.insertAdjacentHTML('beforeend', '<path class="cq-crack cq-crack-in" d="M12 3L10 9L14 13L11 19M14 13L18 15"/>');
            icon.classList.add('cq-crumble');
        };
        const openChest = (id) => {
            const chest = svg && svg.querySelector(`[data-mark="${id}"] .cq-treasure`);
            if (!chest) return;
            // Kresba truhly má víko, které se odklopí; obrázek truhly (č. 263) jen poskočí. Jiskry vyletí v obou případech
            const lid = C.iconMarkup('treasure').match(/<path d="M3 11c[^>]*\/>/);
            chest.insertAdjacentHTML('beforeend', `${lid ? `<g class="cq-lid-open">${lid[0]}</g>` : ''}${Array.from({ length: 6 }, (_, i) => `<circle class="cq-sparkle cq-sparkle-fly" cx="${6 + i * 2.4}" cy="8" r="1.3"/>`).join('')}`);
            if (!lid) chest.classList.add('cq-chest-pop');
            chest.querySelectorAll('.cq-sparkle-fly').forEach((spark, i) => { spark.style.setProperty('--dx', `${(i - 2.5) * 3}px`); spark.style.setProperty('--dy', `${-10 - (i % 3) * 4}px`); });
        };
        // Po překreslení: vlaječka se zapíchne, opevnění vyroste s obláčkem prachu
        // Prach pod praporcem a stavbou
        const puff = (mark) => { const scale = mark && mark.querySelector('.cq-mark-scale'); if (scale) scale.insertAdjacentHTML('beforeend', [[-12, 0], [-4, 2], [6, 2], [14, 0]].map(([x, y]) => `<circle class="cq-dust cq-dust-puff" cx="${x}" cy="${y}" r="5"/>`).join('')); };
        const dropPin = (id) => { const pin = svg && svg.querySelector(`[data-pin="${id}"]`); if (!pin) return; pin.classList.add('cq-pin-drop'); puff(pin.closest('.cq-mark')); };
        const riseIcon = (id) => {
            const mark = svg && svg.querySelector(`[data-mark="${id}"]`);
            const icon = mark && mark.querySelector('.cq-icon:not(.cq-treasure)');
            if (!icon) return;
            icon.classList.add('cq-rise');
            puff(mark);
        };
        const banner = (text, icon = 'sparkles') => {
            const holder = app.querySelector('[data-cq-banner]');
            if (!holder) return;
            holder.innerHTML = `<div class="cq-banner cq-banner-in flex max-w-full items-center gap-1.5 rounded-xl px-3 py-1.5 text-[14px]" role="status"><i data-lucide="${icon}" class="h-4 w-4 shrink-0"></i><span class="min-w-0">${esc(text)}</span></div>`;
            deps.renderIcons(holder);
            // Zmizí jen tahle zpráva: novější na jejím místě má vlastní čas
            const shown = holder.firstElementChild;
            setTimeout(() => { if (shown) shown.remove(); }, reduced() ? 2400 : 2700);
        };

        // --- Tah: otázka a výsledek ---
        const startMove = async (kind, source) => {
            if (!game || !game.selected || game.move) return;
            stopFit();
            const target = game.selected;
            const move = { kind, target, source: kind === 'attack' ? (source || C.sourcesFor(game.view, target)[0] || null) : null, phase: 'loading', answered: null };
            game.move = move;
            fillSheet('<div class="cq-sheet rounded-t-2xl p-4 text-center text-sm font-bold text-slate-600 dark:text-slate-300" role="status">Připravuji otázku</div>');
            let question = null;
            // Stavby (blok 41: strážní věž, důl) dostanou stejnou otázku jako opevnění, chystá se už při otevření listu
            try { question = await prepare(target, kind === 'attack' ? 'attack' : 'fortify'); } catch (error) { question = null; }
            if (!game || game.move !== move) return;
            prepared = null;
            move.question = question;
            if (!move.question) { game.move = null; deps.showToast('Otázku se nepodařilo připravit. Zkus jiné území.'); showSheet(target); return; }
            const battle = kind === 'attack' && battlesOn();
            move.phase = battle ? 'loading' : 'question';
            move.place = Pamet.placeOf(target, (game.view.owners.get(target) || {}).level, kind);
            // Otázka, kterou hráč teď uvidí, na tomhle místě čeká, i když ji zavře (bitva se zapíše, až ji server založí)
            if (!battle) {
                const waiting = memory.pinned(game.id, move.place);
                if (waiting && waiting.removed) move.removed = waiting.removed;
                memory.pin(game.id, move.place, move.question, move.removed || null);
            }
            showMoveFx(move);
            if (!battle) fillSheet('');
            await wait(kind === 'attack' ? PACE.attack : PACE.build);
            if (!game || game.move !== move) return;
            // Bitva: otázka se ukáže, až server obléhání založí (od té chvíle běží 60 s)
            if (battle) { beginBattle(move); return; }
            renderQuestion();
        };
        // Obrázky otázky (vlajky a znaky v možnostech, obrázek otázky Mudrlanta) jako blob: (photo-blob.js): adresa z Commons nese
        // název souboru (Flag of Serbia.svg), tedy odpověď, a do stránky nesmí. Hotový blob jde rovnou do HTML (překreslení po odpovědi
        // nebliká), jinak se obrázek doplní po stažení; náhled, který Commons nevrátí, nahradí původní soubor. Bez photo-blob.js obyčejně.
        const questionPhotos = (question) => {
            const list = [];
            if (question && question.content && question.content.image) list.push({ key: 'content', url: String(question.content.image), fallback: '' });
            if (question && question.images) question.choices.forEach((choice, i) => { if (choice && choice.image) list.push({ key: String(i), url: String(choice.image), fallback: String(choice.fallback || '') }); });
            return list;
        };
        const readyPhotos = (question) => {
            const Blob = root.MudrlantPhotoBlob;
            const ready = {};
            if (Blob) questionPhotos(question).forEach(photo => {
                const done = Blob.resultFor(photo.url) || (photo.fallback ? Blob.resultFor(photo.fallback) : null);
                if (done && done.hidden) ready[photo.key] = done.src;
            });
            return ready;
        };
        const mountPhotos = (holder, question) => {
            const Blob = root.MudrlantPhotoBlob;
            questionPhotos(question).forEach(photo => {
                const img = holder.querySelector(`img[data-cq-img="${photo.key}"]`);
                if (!img) return;
                const show = (src) => { if (src && img.isConnected) { img.src = src; img.classList.remove('invisible'); } };
                const ready = img.getAttribute('src');
                if (ready) { if (Blob) Blob.hold(ready, img); return; }
                if (!Blob) {
                    if (photo.fallback) img.addEventListener('error', () => { if (img.src !== photo.fallback) img.src = photo.fallback; }, { once: true });
                    show(photo.url);
                    return;
                }
                Blob.attach(photo.url, img).then(shown => shown || (photo.fallback ? Blob.attach(photo.fallback, img) : null)).then(shown => show(shown && shown.src), () => {});
            });
        };
        // „i“ (zdroj obrázku, photo-source.js) u obrázku otázky Mudrlanta (vlevo dole) a u vlajek či znaků v možnostech (jedno „i“
        // v záhlaví listu, conquest.js SOURCE_SLOT). Dokud hráč neodpověděl a správná možnost není známá (v bitvě ji pošle až server),
        // okno ukáže jen licenci: název souboru (Flag of Serbia.svg) je odpovědí
        const mountSources = (holder, move) => {
            const Source = root.MudrlantPhotoSource;
            const question = move && move.question;
            if (!Source || !Source.attach || !question) return;
            const known = () => (move.correctIndex !== null && move.correctIndex !== undefined) || question.choices.some(choice => choice && choice.correct === true);
            const secret = () => !(game && game.move === move && move.answered !== null && known());
            const image = question.content && question.content.image;
            const box = image ? holder.querySelector('.cq-qimg') : null;
            if (box) Source.showWith(Source.attach(box, [String(image)], { secret, hidden: true }), box.querySelector('img[data-cq-img="content"]'));
            const slot = question.images ? holder.querySelector('[data-cq-source]') : null;
            if (slot) Source.attach(slot, question.choices.map(choice => ({ url: String((choice && choice.image) || ''), label: (choice && choice.label) || '' })), { secret, place: 'inline', tone: 'light' });
        };
        // Otázka tahu: ve spodním listu, otázka Mudrlanta (popis, fakta, obrázek) přes celou obrazovku hry; záhlaví „Útok na Francii“
        // nebo „Opevnění Francie“ (v bitvě „Bitva o Francii“) s hvězdami obtížnosti
        const questionTitle = (move, item) => (move.battle ? `Bitva o ${C.accusativeOf(item)}` : C.moveTitle(move.kind, item));
        const renderQuestion = () => {
            const move = game && game.move;
            if (!sheet() || !move || !move.question) return;
            const item = game.view.index.byId.get(move.target);
            const battle = move.battle ? { deadline: move.deadline, now: Date.now(), fighters: move.fighters || [] } : null;
            // Čekání v bitvě: krátce ve spodním listu (moje odpověď a kdo ještě odpovídá), i u otázky Mudrlanta
            const footer = move.battle && move.phase === 'waiting' && move.siege ? C.battleWaitHtml(game.view, move.siege, { ...(move.mine || {}), offset: game.offset, now: Date.now() }) : '';
            const holder = fillSheet(C.questionHtml(move.question, { title: questionTitle(move, item), item, data: game.data, answered: move.answered, kind: move.kind,
                correctIndex: move.correctIndex ?? null, battle, view: game.view, footer, compact: Boolean(footer),
                fifty: { state: fiftyState(move), items: game.state.items }, removed: move.removed || null, fresh: Boolean(move.removedFresh), photos: readyPhotos(move.question) }), C.isFullQuestion(move.question) && !footer);
            move.removedFresh = false;
            if (!holder) return;
            // List vyjede jen poprvé; po odpovědi (a v bitvě při čekání) se jen překreslí
            if (move.shown) { const panel = holder.firstElementChild; if (panel) panel.classList.remove('cq-sheet-in'); }
            move.shown = true;
            if (battle) battleClock();
            mountPhotos(holder, move.question);
            mountSources(holder, move);
        };
        const answer = async (index) => {
            const move = game && game.move;
            if (!move || move.phase !== 'question' || !move.question.choices[index]) return;
            if (move.battle) { answerBattle(index); return; }
            const correct = Boolean(move.question.choices[index].correct);
            memory.remember(game.id, move.question, move.place);
            move.answered = index;
            move.phase = 'sending';
            renderQuestion();
            sound(correct ? 'correct' : 'wrong');
            if (deps.answered) deps.answered(move.question.topic, correct);
            const before = game.view;
            let result = null;
            let failure = null;
            // Slabý signál: po 3 s hráč ví, že se tah ukládá, a ne že hra visí
            const slow = setTimeout(() => { if (game && game.move === move) deps.showToast('Ukládám tah. Spojení je teď pomalé.'); }, 3000);
            await Promise.all([
                Social.conquestMove(game.id, move.target, move.kind, correct, move.source).then(state => { result = state; }, error => { failure = error; }),
                wait(correct ? PACE.right : PACE.wrong)
            ]);
            clearTimeout(slow);
            if (!game || game.move !== move) return;
            fillSheet('');
            game.selected = null;
            highlight();
            if ((failure || !result) && lost(failure)) result = await savedMove(before, move);
            if (!game || game.move !== move) return;
            if (!result) {
                clearFx();
                game.move = null;
                deps.showToast(errorText(failure, 'Tah se nepodařilo uložit.'));
                reloadGame();
                return;
            }
            await playResult(before, result, move);
        };
        // Výpadek spojení: požadavek na server dorazit mohl, jen se nevrátila odpověď. Místo „nepodařilo se“ se proto napřed ověří stav hry
        const lost = (error) => !error || !error.status || error.status >= 500;
        // Stavba po ztracené odpovědi: server ji zapsal, když v tomhle kole přibyl použitý tah. Vrací stav hry i s výsledkem tahu, jinak null
        const savedMove = async (before, move) => {
            let state = null;
            try { state = await Social.conquestState(game.id); } catch (error) { return null; }
            const was = before.budget, now = state.budget;
            if (!was || !now || was.period !== now.period || !(now.used > was.used)) return null;
            const row = (state.territories || []).find(item => item.t === move.target) || {};
            const info = before.owners.get(move.target) || {};
            const built = (row.l || 0) > (info.level || 0) || (row.b || null) !== (info.building || null);
            return { ...state, move: built ? { r: 'fortify', l: row.l || 0, b: row.b || null } : { r: 'fail' } };
        };
        const playResult = async (before, state, move) => {
            const done = state.move || { r: 'fail' };
            const meId = before.me ? before.me.id : null;
            const target = move.target;
            const info = before.owners.get(target) || {};
            // Výsledek zazní s dopadem útoku. Prohraná obrana: co se s územím stalo, řekne záznam tahů
            const fighters = move.siegeResult ? move.siegeResult.participants : [];
            const heard = zvuky.result(Zvuky.ownOutcome(done, info, { attack: move.kind === 'attack', defend: Boolean(move.defend), taken: fighters.some(player => player.winner && !player.me) })
                || (move.defend ? Zvuky.outcome(before.state.moves, state.moves, meId, (t) => Boolean((before.owners.get(t) || {}).home)) : ''));
            const impact = move.curve ? impactPoint(move.curve, target) : game.view.index.byId.get(target).a;
            if (done.r === 'capture') {
                burstAt(impact);
                if (info.treasure) openChest(target);
                if (info.home) crumbleIcon(target);
                await wait(info.home || info.treasure ? PACE.chest : PACE.burst);
                inkSpread(target, impact, before.me);
                await wait(PACE.ink);
            } else if (done.r === 'breach') {
                burstAt(impact);
                crumbleIcon(target);
                await wait(PACE.breach);
            } else if ((done.r === 'fail' || done.r === 'outrun') && move.kind === 'attack' && !move.defend) {
                breakArrow(move);
                shakeTerritory(target);
                await wait(PACE.fail);
            } else if (done.r === 'fail') {
                shakeTerritory(target);
                await wait(PACE.buildFail);
            }
            clearFx();
            setState(state);
            game.won = done.r === 'capture' ? target : null; // praporec na právě dobytém území se ukáže vždy
            repaintMap();
            const name = game.view.index.byId.get(target).n;
            if (done.r === 'capture') {
                dropPin(target);
                const regionsBefore = new Set(before.regionsOf(meId));
                const fresh = game.view.regionsOf(meId).filter(id => !regionsBefore.has(id));
                if (fresh.length) {
                    const region = game.view.index.regionById.get(fresh[0]);
                    const glow = svg && svg.querySelector(`[data-region="${fresh[0]}"]`);
                    if (glow) glow.classList.add('cq-region-new');
                    banner(`Celý region ${region.n} je tvůj! +1 tah v každém kole a +${C.REGION_POINTS} body`, 'crown');
                } else if (info.treasure) banner('Poklad! Máš o 1 tah víc.', 'gem');
                else if (info.home) banner(`Domovský hrad dobyt! Kořist: +1 tah v příštím kole.`, 'castle');
                else banner(`${name}: ${C.capturedWord(game.view.index.byId.get(target))}`, 'flag');
            } else if (done.r === 'breach') {
                if (done.l > 0) riseIcon(target);
                banner(`${C.LEVELS[done.l + 1].name} pobořena. ${done.l ? `Zbývá ${C.LEVELS[done.l].name}.` : 'Další úspěšný útok území dobude.'}`, 'hammer');
            } else if (done.r === 'fortify') {
                riseIcon(target);
                if (done.b === 'tower') banner(`${name}: Strážní věž postavena`, 'eye');
                else if (done.b === 'mine') { sound('badge'); banner(`${name}: Důl postaven, +1 bod`, 'pickaxe'); }
                else banner(`${name}: ${C.LEVELS[done.l].name}`, 'shield-check');
            } else if (done.r === 'repel') {
                // Obrana strážní věží (blok 41): útok odražen, území i věž zůstávají
                banner('Útok odražen! Území i věž zůstávají tvoje.', 'shield-check');
            } else if (move.battle) {
                // Bitva: kdo vyhrál (rychlejší správná odpověď), nebo proč tah propadl
                const winner = move.siegeResult ? move.siegeResult.participants.find(player => player.winner) : null;
                const who = winner ? (game.view.byId.get(winner.id) || winner).display_name || 'soupeř' : '';
                if (done.r === 'outrun') banner(`Správně, ale rychlejší odpověď: ${who || 'soupeř'}. Tah propadl.`, 'timer');
                else if (who) banner(`Bitvu vyhrává ${who}.`, 'swords');
                else banner(move.answered === -1 ? 'Čas vypršel. Tah propadl.' : info.owner ? 'Útok odražen.' : 'Útok nevyšel.', 'x');
            } else banner(move.kind === 'attack' ? (info.owner ? 'Útok odražen.' : 'Útok nevyšel.') : move.kind === 'fortify' ? 'Opevnění se nepovedlo.' : 'Stavba se nepovedla.', 'x');
            game.move = null;
            paintCard();
            // Poslední kolo dohráli všichni (blok 42): hra skončila hned, výsledek jako po čase (až doběhne nápis tahu)
            if (!before.finished && game.view.finished) {
                const id = game.id;
                setTimeout(() => { if (game && game.id === id && !game.move) { game.revive = null; renderGame(); claim(id); finale(); } }, reduced() ? 50 : 1100);
                return;
            }
            // Poslední tah kola: okno Další kolo (až skončí animace tahu)
            myTurn(heard);
            setTimeout(() => { if (game && !game.move) { paintRound(); paintChips(); } }, reduced() ? 50 : 1100);
        };

        // --- Pomůcky (blok 30): okno Pomůcky, Tah navíc s potvrzením, 50/50 u otázky ---
        // Zásoba pomůcek: ve hře z conquest_state (items: i co jde použít teď), v rozcestníku z lobby
        const itemsNow = () => (game && ui.kind === 'game' ? game.state.items : lobby ? lobby.items : null) || null;
        // Nová zásoba (po zisku nebo použití) v rozcestníku i ve hře
        const noteStock = (kind, count) => {
            if (lobby && lobby.items && kind in lobby.items) lobby.items = { ...lobby.items, [kind]: count };
            if (game && game.state.items && kind in game.state.items) game.state = { ...game.state, items: { ...game.state.items, [kind]: count } };
        };
        const ITEMS_TITLE = 'Pomůcky';
        const openItems = () => {
            let shown = null;
            const render = () => deps.showDialog(ITEMS_TITLE, C.itemsDialogHtml(itemsNow(), { game: Boolean(game && ui.kind === 'game' && game.view.running), tab: shown }), {
                onClick: (event) => {
                    const pick = event.target.closest('[data-cq-item-tab]');
                    if (pick) { shown = pick.dataset.cqItemTab; render(); return; }
                    if (event.target.closest('[data-cq="extra-use"]')) confirmExtra();
                    else if (event.target.closest('[data-cq="revive-use"]')) { deps.closeDialog(); startRevive(); }
                }
            });
            render();
            // V rozcestníku čerstvá zásoba ze serveru (pomůcka mohla přibýt jinde, třeba za Bosse týdne)
            if (!(game && ui.kind === 'game') && Social.playerItemsMine && !(Social.conquestItemsMissing && Social.conquestItemsMissing())) {
                Social.playerItemsMine().then(items => {
                    if (!items || !lobby) return;
                    lobby.items = items;
                    const overlay = doc.getElementById('dialog-overlay');
                    if (overlay && overlay.dataset.title === ITEMS_TITLE) render();
                    if (active() && ui.kind === 'hub') renderHub();
                }).catch(() => null);
            }
        };
        // Tah navíc: potvrzení v okně (vzácná pomůcka), pak server; tah navíc se ukáže v počítadle a v kronice
        let extraBusy = false;
        const confirmExtra = () => {
            if (!game || game.move || !C.extraReady(game.view)) return;
            deps.showDialog('Tah navíc', C.extraConfirmHtml(game.state.items), {
                onClick: (event) => {
                    if (event.target.closest('[data-cq="extra-cancel"]')) { deps.closeDialog(); return; }
                    if (event.target.closest('[data-cq="extra-confirm"]')) { deps.closeDialog(); useExtra(); }
                }
            });
        };
        const useExtra = async () => {
            if (!game || extraBusy || game.move) return;
            extraBusy = true;
            const id = game.id;
            try {
                const state = await Social.conquestUseExtra(id);
                if (!game || game.id !== id || !state) return;
                game.version = state.version || game.version;
                game.loadedAt = Date.now();
                setState(state);
                repaintMap();
                paintChips();
                if (game.selected) showSheet(game.selected);
                const chip = app.querySelector('[data-cq-budget]');
                if (chip) { chip.classList.remove('cq-budget-boost'); void chip.getBoundingClientRect(); chip.classList.add('cq-budget-boost'); }
                sound('badge');
                banner('Tah navíc: v tomto kole máš o 1 tah víc!', C.ITEMS.extra_move.icon);
                paintCard();
            } catch (error) {
                deps.showToast(errorText(error, 'Tah navíc se nepodařilo použít.'));
                reloadGame();
            } finally { extraBusy = false; }
        };
        // --- Ankh vzkříšení (blok 39): hráči nezbylo žádné území ---
        // Okno se ukáže samo jednou po každé ztrátě posledního území (klíč = tah, kterým padlo; při otevření hry i bez něj), jen když
        // neběží tah, výběr ani jiné okno. S Ankhem vzkříšení Použít → výběr území na mapě, bez něj jak ho získat. Pak zůstane štítek dole na mapě.
        const reviveSeen = new Set();
        const reviveKey = (view) => {
            const lost = [...(view.state.moves || [])].reverse().find(entry => view.me && entry.v === view.me.id && ['capture', 'respawn'].includes(entry.r));
            return `${view.state.id}:${lost ? lost.id : 0}`;
        };
        const checkRevive = () => {
            if (!game || game.move || game.revive || replaying || !active() || ui.kind !== 'game' || !C.reviveOn(game.view) || !C.outOfGame(game.view)) return;
            const key = reviveKey(game.view);
            if (reviveSeen.has(key) || doc.getElementById('dialog-overlay')) return;
            reviveSeen.add(key);
            openReviveOffer();
        };
        const REVIVE_TITLE = 'Ankh vzkříšení';
        const openReviveOffer = () => {
            if (!game || !C.reviveOn(game.view)) return;
            deps.showDialog(REVIVE_TITLE, C.reviveOfferHtml(game.state.items, { quit: Boolean(game.state.can_quit), battle: [...(game.view.sieges || new Map()).values()].some(siege => siege.mine) }), {
                onClick: (event) => {
                    if (event.target.closest('[data-cq="quit"]')) { rooms.quit(game && game.state); return; }
                    if (event.target.closest('[data-cq="revive-start"]')) { deps.closeDialog(); startRevive(); }
                    else if (event.target.closest('[data-cq="revive-later"]')) deps.closeDialog();
                }
            });
        };
        // Výběr území: mapa ztmavne, platná území zlatě září, nahoře pruh se Zrušit; klepnutí na území (reviveTap) ho vybere
        const startRevive = () => {
            if (!game || game.move || !C.reviveOn(game.view) || !game.state.items.can_revive) { if (game && C.reviveOn(game.view)) openReviveOffer(); return; }
            stopFit();
            closeSheet();
            game.revive = { targets: C.reviveTargets(game.view) };
            paintRevive();
            paintChips();
            sound('tick');
        };
        const stopRevive = () => { if (!game || !game.revive) return; game.revive = null; paintRevive(); paintChips(); };
        const paintRevive = () => {
            const bar = app.querySelector('[data-cq-revive]');
            const layer = fx();
            if (layer) layer.querySelectorAll('[data-cq-revive-layer], [data-cq-revive-target]').forEach(element => element.remove());
            if (!bar || !game) return;
            if (!game.revive || game.move) { bar.innerHTML = ''; return; }
            bar.innerHTML = C.reviveBarHtml(game.revive.targets.size);
            deps.renderIcons(bar);
            if (layer) layer.insertAdjacentHTML('afterbegin', C.reviveLayerHtml(game.view, game.revive.targets));
        };
        const reviveTap = (id) => {
            if (!game || !game.revive) return;
            const why = C.reviveWhy(game.view, id);
            if (why) { deps.showToast(why); shakeTerritory(id); setTimeout(() => { if (game && !game.move) { const layer = fx(); if (layer) layer.querySelectorAll('.cq-shake').forEach(element => element.remove()); } }, 700); return; }
            useRevive(id);
        };
        let reviveBusy = false;
        const useRevive = async (target) => {
            if (!game || reviveBusy || game.move) return;
            reviveBusy = true;
            const id = game.id;
            const me = game.view.me;
            try {
                const state = await serverCall(() => Social.conquestUseRevive(id, target));
                if (!game || game.id !== id || !state) return;
                game.revive = null;
                paintRevive();
                // Animace (tah běží: obnovování a oslavy počkají): zlatý ankh vystoupá, vlny a barva hráče se rozlije
                game.move = { phase: 'revive', kind: 'revive', target };
                paintChips();
                await reviveFx(target, me);
                clearFx();
                game.move = null;
                game.version = state.version || game.version;
                game.loadedAt = Date.now();
                setState(state);
                repaintMap();
                updateClock();
                dropPin(target);
                const shield = svg && svg.querySelector(`[data-shield="${target}"] .cq-shield-pop`);
                if (shield) shield.classList.add('cq-shield-in');
                sound('record');
                banner(`Ankh vzkříšení! ${game.view.index.byId.get(target).n} je tvoje, 60 s chráněné.`, C.ITEMS.revive.icon);
                paintCard();
            } catch (error) {
                if (game) game.move = null;
                deps.showToast(errorText(error, 'Ankh vzkříšení se nepodařilo použít.'));
                reloadGame();
            } finally { reviveBusy = false; }
        };
        // Zlatý ankh nad územím vystoupá a rozzáří se, kolem běží tři vlny a pak se území přebarví barvou hráče (inkSpread)
        const ANKH = '<ellipse cx="0" cy="-7" rx="4.2" ry="5.2"/><path d="M-8.5 0.5H8.5M0 -1.6V13"/>';
        const reviveFx = async (id, player) => {
            const layer = fx();
            const item = game.view.index.byId.get(id);
            if (!layer || !item) return;
            const { w, h } = game.data;
            const [x, y] = item.a;
            // Ankh asi 48 px na displeji při každém přiblížení
            const size = 48 * unitsPerPixel();
            const [x0, y0, x1, y1] = item.b;
            const reach = Math.max(size * 1.6, Math.min(Math.hypot(x1 - x0, y1 - y0) / 2, size * 4));
            layer.insertAdjacentHTML('beforeend', `<rect class="cq-dimmer cq-dimmer-in" x="${-w}" y="${-h}" width="${w * 3}" height="${h * 3}"/><path class="cq-focus-line cq-revive-focus" d="${item.d}"/>`
                + [0, 1, 2].map(i => `<circle class="cq-revive-ripple" data-ripple="${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${reach.toFixed(1)}"/>`).join('')
                + `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size / 24).toFixed(3)})"><g class="cq-ankh-rise"><circle class="cq-ankh-glow" r="15"/><g class="cq-ankh-line">${ANKH}</g><g class="cq-ankh-gold">${ANKH}</g></g></g>`);
            layer.querySelectorAll('.cq-revive-ripple').forEach((ring, i) => ring.style.setProperty('animation-delay', `${i * 0.28}s`));
            await wait(650);
            inkSpread(id, [x, y], player);
            await wait(1250);
        };
        // V bitvě vybere server dvě nesprávné možnosti (správnou aplikace nezná); jinak je vybere aplikace a server jen zapíše použití.
        const fiftyState = (move) => {
            if (!move || !move.question) return null;
            if (move.removed) return 'used';
            const items = game && game.state.items;
            if (!items || items.fifty < 1 || items.fifty_used || move.answered !== null || move.phase !== 'question' || !C.fiftyAllowed(move.question)) return null;
            if (move.battle ? !move.siege : !C.fiftyPick(move.question)) return null;
            return move.fiftyConfirm ? 'confirm' : 'offer';
        };
        let fiftyTimer = 0;
        const fiftyTap = async () => {
            const move = game && game.move;
            const state = fiftyState(move);
            if (!state || state === 'used' || move.fiftyBusy) return;
            // První klepnutí: „Opravdu?“ (3,5 s), druhé použije
            if (state === 'offer') {
                move.fiftyConfirm = true;
                renderQuestion();
                clearTimeout(fiftyTimer);
                fiftyTimer = setTimeout(() => { if (game && game.move === move && move.fiftyConfirm && !move.removed) { move.fiftyConfirm = false; renderQuestion(); } }, 3500);
                return;
            }
            move.fiftyBusy = true;
            clearTimeout(fiftyTimer);
            const id = game.id;
            try {
                const picks = move.battle ? null : C.fiftyPick(move.question);
                const res = await Social.conquestUseFifty(id, move.battle ? { siege: move.siege.id } : { target: move.target });
                if (!game || game.id !== id || game.move !== move) return;
                const removed = move.battle ? res.removed : picks;
                if (!removed || move.answered !== null) return;
                move.removed = removed;
                move.removedFresh = true;
                if (!move.battle) memory.pin(game.id, move.place, move.question, removed);
                if (res.items) noteStock('fifty', res.items.fifty);
                game.state = { ...game.state, items: { ...(game.state.items || {}), ...(res.items || {}), fifty_used: true } };
                sound('badge');
                renderQuestion();
            } catch (error) {
                move.fiftyConfirm = false;
                if (game && game.move === move && move.phase === 'question') renderQuestion();
                deps.showToast(errorText(error, '50/50 se nepodařilo použít.'));
            } finally { move.fiftyBusy = false; }
        };

        // --- Bitvy o území (blok 25): obléhání, přidání, odpočet 60 s, čekání na ostatní a výsledek ---
        // Databáze bitvy umí (conquest_state vrací sieges) a puls nehlásí, že blok 25 chybí; jinak útok postaru (conquestMove)
        const battlesOn = () => Boolean(game && game.view.battles && Social.conquestPulse && !(Social.conquestSiegesMissing && Social.conquestSiegesMissing()));
        const siegeKey = (sieges) => JSON.stringify((sieges || []).map(siege => [siege.id, siege.participants ? siege.participants.length : 0, Boolean(siege.can_join), Boolean(siege.answered),
            (siege.participants || []).filter(player => player.fifty).map(player => player.id)]));
        // Posun hodin serveru proti zařízení (odhad ze středu dotazu); všechny termíny bitev jsou serverové
        const SLOW_CALL_MS = 3000;
        let lastSlowNote = 0;
        const serverCall = async (work) => {
            const sentAt = Date.now();
            const result = await work();
            const took = Date.now() - sentAt;
            // Pomalá odpověď serveru (odeslání odpovědi, stav bitvy): hráč uvidí, že se čeká na server, a ne že aplikace visí (nejvýš jednou za 30 s)
            if (took >= SLOW_CALL_MS && sentAt - lastSlowNote > 30000 && active()) { lastSlowNote = sentAt; deps.showToast(`Server odpověděl až za ${Math.round(took / 100) / 10} s. Zkontroluj připojení.`); }
            const time = Date.parse((result && result.now) || '');
            if (game && Number.isFinite(time)) { game.offset = time - (sentAt + Date.now()) / 2; game.view.offset = game.offset; clockOffset = game.offset; }
            return result;
        };
        const applyBudget = (budget) => {
            if (!game || !budget) return;
            game.state = { ...game.state, budget };
            game.view = viewFor(game.state, game.data);
            const chip = app.querySelector('[data-cq-budget]');
            if (chip) { chip.innerHTML = C.budgetInnerHtml(budget); chip.title = C.budgetTitle(budget); deps.renderIcons(chip); }
        };
        const failBattle = (move, error, fallback) => {
            if (!game || game.move !== move) return;
            clearFx();
            game.move = null;
            deps.showToast(errorText(error, fallback));
            pulse().then(() => { if (game && game.selected) showSheet(game.selected); });
        };
        // Ztracená odpověď na začátek bitvy: když bitva na serveru běží a jsem v ní, otázka se ukáže (čas už běží), jinak false
        const backToBattle = async (move, error) => {
            if (!lost(error) || !game || game.move !== move) return false;
            let state = null;
            try { state = await Social.conquestState(game.id); } catch (failure) { return false; }
            if (!game || game.move !== move || !(state.sieges || []).some(siege => siege.territory === move.target && siege.mine && !siege.answered)) return false;
            if (move.question && !move.asked) { move.asked = true; memory.remember(game.id, move.question, move.place); }
            clearFx();
            game.move = null;
            setState(state);
            await resumeBattle(move.target);
            return true;
        };
        // Útočník: obléhání začne a hned se ukáže otázka
        const beginBattle = async (move) => {
            let res;
            try { res = await serverCall(() => Social.conquestSiegeBegin(game.id, move.target, move.question, null, move.source)); } catch (error) { if (!(await backToBattle(move, error))) failBattle(move, error, 'Útok se nepodařilo zahájit.'); return; }
            if (!game || game.move !== move) return;
            memory.remember(game.id, move.question, move.place);
            move.asked = true;
            enterBattle(move, res);
        };
        // Přidání do bitvy: šipka z vlastního sousedního území, otázka od serveru (stejná pro všechny, bez správné odpovědi)
        const joinBattle = async () => {
            if (!game || !game.selected || game.move) return;
            const target = game.selected;
            const siege = game.view.sieges.get(target);
            if (!siege) return;
            // Obránce (strážní věž, blok 41): vlastní území, bez šipky odjinud
            const defend = Boolean(siege.can_defend);
            const move = { kind: 'attack', target, source: defend ? null : C.sourcesFor(game.view, target)[0] || null, phase: 'loading', answered: null, battle: true, defend };
            game.move = move;
            fillSheet(`<div class="cq-sheet rounded-t-2xl p-4 text-center text-sm font-bold text-slate-600 dark:text-slate-300" role="status">${defend ? 'Bráníš území' : 'Vstupuješ do bitvy'}</div>`);
            showMoveFx(move);
            // Bitva bota (blok 42) zatím otázku nemá: kdo se přidá první, pošle ji (připraví se jako u útoku na to území)
            let question = null;
            if (siege.needs_question) {
                try { question = await prepare(target, 'attack'); } catch (error) { question = null; }
                if (!game || game.move !== move) return;
                prepared = null;
                if (!question) { failBattle(move, null, 'Otázku k bitvě se nepodařilo připravit.'); return; }
            }
            let res;
            try { res = await serverCall(() => Social.conquestSiegeJoin(siege.id, move.source, question)); } catch (error) { if (!(await backToBattle(move, error))) failBattle(move, error, defend ? 'Bránit se nepodařilo.' : 'Přidat se do bitvy se nepodařilo.'); return; }
            if (!game || game.move !== move) return;
            if (!res || !res.question || !Array.isArray(res.question.choices)) { failBattle(move, null, 'Otázku k bitvě se nepodařilo načíst.'); return; }
            move.question = res.question;
            if (question) { memory.remember(game.id, question); move.asked = true; }
            sound('bossHit');
            enterBattle(move, res);
        };
        // Návrat do rozehrané bitvy (zavřená aplikace, jiná obrazovka): otázka a zbývající čas od serveru
        const resumeBattle = async (territory) => {
            if (!game || game.move) return;
            const siege = game.view.sieges.get(territory);
            if (!siege) return;
            game.selected = territory;
            highlight();
            const mineRow = siege.participants.find(player => player.me) || {};
            const move = { kind: 'attack', target: territory, source: mineRow.source || C.sourcesFor(game.view, territory)[0] || null, phase: 'loading', answered: null, battle: true };
            game.move = move;
            fillSheet('<div class="cq-sheet rounded-t-2xl p-4 text-center text-sm font-bold text-slate-600 dark:text-slate-300" role="status">Vracíš se do bitvy</div>');
            showMoveFx(move);
            let res;
            try { res = await serverCall(() => Social.conquestSiegeStatus(siege.id)); } catch (error) { failBattle(move, error, 'Bitvu se nepodařilo načíst.'); return; }
            if (!game || game.move !== move) return;
            if (!res || !res.question) { failBattle(move, null, 'Bitva už skončila.'); return; }
            move.question = res.question;
            if (Array.isArray(res.removed) && res.removed.length === 2) move.removed = res.removed;
            if (res.status === 'resolved' || res.answer) {
                move.correctIndex = Number.isInteger(res.correct_choice) ? res.correct_choice : null;
                move.answered = res.answer && Number.isInteger(res.answer.choice) ? res.answer.choice : -1;
                move.mine = res.answer ? { correct: res.answer.correct === true, answerMs: res.answer.answer_ms ?? null, late: res.answer.late === true } : { correct: false };
                move.siege = res;
                move.fighters = res.participants;
                move.deadline = C.localTime(res.deadline, game.offset) ?? Date.now();
                if (res.status === 'resolved') { settleBattle(move, res); return; }
                move.phase = 'waiting';
                renderQuestion();
                waitBattle(move);
                return;
            }
            enterBattle(move, res);
        };
        const enterBattle = (move, res) => {
            move.battle = true;
            move.siege = res;
            move.fighters = res.participants || [];
            move.deadline = C.localTime(res.deadline, game.offset) ?? Date.now() + BATTLE_MS;
            move.phase = 'question';
            applyBudget(res.budget);
            renderQuestion();
            startClock();
        };
        // Kdo se k mé bitvě přidal: vyskakovací zpráva nad otázkou, zvuk a praporek mezi účastníky
        const noteJoins = (move, participants) => {
            if (!move || !Array.isArray(participants)) return;
            const known = new Set((move.fighters || []).map(player => player.id));
            const fresh = participants.filter(player => !known.has(player.id) && !player.me);
            // 50/50 (blok 30): u toho, kdo ji použil, přibude „½“
            const halves = (list) => (list || []).filter(player => player.fifty).map(player => player.id).join();
            const halvesChanged = halves(move.fighters) !== halves(participants);
            move.fighters = participants;
            if ((!fresh.length && !halvesChanged) || !game || game.move !== move) return;
            const row = app.querySelector('[data-cq-fighters]');
            if (row) { row.innerHTML = C.fightersHtml(game.view, participants); deps.renderIcons(row); }
            if (!fresh.length) return;
            const holder = app.querySelector('[data-cq-joined]');
            if (holder) {
                holder.innerHTML = C.joinedHtml(game.view, fresh[fresh.length - 1]);
                deps.renderIcons(holder);
                const shown = holder.firstElementChild;
                setTimeout(() => { if (shown && shown.isConnected) shown.remove(); }, reduced() ? 2500 : 3200);
            }
            sound('bossHit');
            try { if (root.navigator && root.navigator.vibrate) root.navigator.vibrate(60); } catch (error) { /* bez vibrace */ }
        };
        // Odpověď v bitvě (index, nebo null po vypršení času): vyhodnotí server; pak čekání na ostatní, nebo rovnou výsledek
        const answerBattle = async (index) => {
            const move = game && game.move;
            if (!move || !move.battle || move.phase !== 'question') return;
            move.answered = index === null ? -1 : index;
            move.phase = 'sending';
            renderQuestion();
            let res;
            try { res = await serverCall(() => Social.conquestSiegeAnswer(move.siege.id, index)); } catch (error) {
                if (!game || game.move !== move) return;
                // Před koncem času jde odpověď poslat znovu; po něm rozhodne server bez ní (výsledek přijde s pulsem)
                if (Date.now() < move.deadline - 500) { move.phase = 'question'; move.answered = null; renderQuestion(); deps.showToast(errorText(error, 'Odpověď se nepodařilo odeslat.')); return; }
                move.mine = { correct: false };
                move.phase = 'waiting';
                renderQuestion();
                waitBattle(move);
                return;
            }
            if (!game || game.move !== move) return;
            // Opakované odeslání po výpadku: platí odpověď, kterou server dostal první
            const saved = res.siege && res.siege.answer;
            if (index !== null && saved && Number.isInteger(saved.choice)) move.answered = saved.choice;
            move.correctIndex = res.correct_choice;
            move.mine = { correct: res.correct, answerMs: res.answer_ms, late: res.late && index !== null };
            if (index !== null) { sound(res.correct ? 'correct' : 'wrong'); if (deps.answered) deps.answered(move.question.topic, res.correct === true); }
            if (res.siege) { noteJoins(move, res.siege.participants); move.siege = res.siege; }
            if (res.status === 'resolved' && res.state) {
                renderQuestion();
                await wait(res.correct ? PACE.right : PACE.wrong);
                if (!game || game.move !== move) return;
                finishBattle(move, res.siege, res.move, res.state);
                return;
            }
            move.phase = 'waiting';
            renderQuestion();
            waitBattle(move);
        };
        // Čekání na ostatní: stav bitvy každých 1,5 s (kdo už odpověděl), po vyhodnocení výsledek
        let waitTimer = 0;
        const waitBattle = (move) => {
            clearTimeout(waitTimer);
            const step = async () => {
                if (!game || game.move !== move || move.phase !== 'waiting') return;
                try {
                    const siege = await serverCall(() => Social.conquestSiegeStatus(move.siege.id));
                    if (!game || game.move !== move) return;
                    noteJoins(move, siege.participants);
                    move.siege = siege;
                    if (siege.status === 'resolved') { settleBattle(move, siege); return; }
                    const box = app.querySelector('[data-cq-wait]');
                    if (box) { box.outerHTML = C.battleWaitHtml(game.view, siege, { ...(move.mine || {}), offset: game.offset, now: Date.now() }); deps.renderIcons(sheet()); }
                } catch (error) { /* další pokus */ }
                waitTimer = setTimeout(step, POLL_BATTLE);
            };
            waitTimer = setTimeout(step, POLL_BATTLE);
        };
        // Bitva skončila, když jsem čekal: čerstvý stav hry a výsledek
        const settleBattle = async (move, siege) => {
            let state = null;
            try { state = await Social.conquestState(game.id); } catch (error) { state = null; }
            if (!game || game.move !== move) return;
            if (!state) { clearFx(); game.move = null; closeSheet(); reloadGame(); return; }
            finishBattle(move, siege, siege.move, state);
        };
        const finishBattle = async (move, siege, myMove, state) => {
            clearTimeout(waitTimer);
            if (siege) game.seenResults.add(siege.id);
            move.siegeResult = siege;
            // Otázka cizí bitvy: správnou odpověď server prozradí až teď, od té chvíle se ve hře neopakuje
            const right = siege && Number.isInteger(siege.correct_choice) ? siege.correct_choice : move.correctIndex;
            if (!move.asked && move.question && Number.isInteger(right)) {
                move.asked = true;
                memory.remember(game.id, { ...move.question, choices: move.question.choices.map((choice, i) => ({ ...choice, correct: i === right })) });
            }
            const before = game.view;
            fillSheet('');
            game.selected = null;
            highlight();
            game.version = state.version || game.version;
            game.siegeKey = siegeKey(state.sieges);
            game.loadedAt = Date.now();
            await playResult(before, { ...state, move: myMove || { r: 'fail' } }, move);
            if (game && siege && siege.participants.length > 1) showBattleResult(siege);
        };
        const showBattleResult = (siege) => {
            if (!sheet() || !game || game.move) return;
            fillSheet(C.battleResultHtml(game.view, siege));
        };
        // Zavřít čekání: bitva běží dál, výsledek přijde s pulsem (results)
        const hideBattle = () => {
            const move = game && game.move;
            if (!move || !move.battle || move.phase !== 'waiting') return;
            clearTimeout(waitTimer);
            clearFx();
            game.move = null;
            closeSheet();
        };
        // Štítky bitev dole na mapě (Přidat se / Vrátit se do bitvy)
        const paintChips = () => {
            const holder = app.querySelector('[data-cq-chips]');
            if (!holder || !game) return;
            const round = game.state.round;
            const html = game.move ? '' : C.siegeChipsHtml(game.view, { offset: game.offset, now: Date.now() })
                + (round && (round.auto || game.roundHidden.has(round.period)) ? C.roundChipHtml(game.view, round) : '') + C.extraChipHtml(game.view)
                + (game.revive ? '' : C.reviveChipHtml(game.view));
            if (holder.dataset.html === html) return;
            holder.dataset.html = html;
            holder.innerHTML = html;
            deps.renderIcons(holder);
        };
        // Hodiny bitev: pruh odpočtu v otázce (posledních 5 s tiká), odpočty u štítků a v oknech (data-cq-until); konec času = odpověď null
        let clockTimer = 0;
        const startClock = () => { if (!clockTimer) clockTimer = setInterval(uiClock, 250); };
        const battleClock = () => {
            const move = game && game.move;
            if (!move || !move.battle || !move.deadline) return;
            const left = move.deadline - Date.now();
            const fill = app.querySelector('[data-cq-timer]');
            if (fill) { fill.style.transform = `translateX(${(Math.max(0, Math.min(1, left / BATTLE_MS)) * 100 - 100).toFixed(2)}%)`; fill.classList.toggle('cq-timer-low', left < 10000); }
            const text = app.querySelector('[data-cq-timer-text]');
            if (text) text.textContent = move.phase === 'question' ? C.clockText(left) : '';
            if (move.phase !== 'question') return;
            const secs = Math.ceil(left / 1000);
            if (secs >= 1 && secs <= 5 && secs !== move.lastTick) { move.lastTick = secs; sound(secs === 1 ? 'tickLast' : 'tick'); }
            if (left <= 0) answerBattle(null);
        };
        const uiClock = () => {
            if (!game || !active() || ui.kind !== 'game') { clearInterval(clockTimer); clockTimer = 0; return; }
            battleClock();
            const now = Date.now();
            let expired = false;
            app.querySelectorAll('[data-cq-until]').forEach(element => {
                const left = Number(element.dataset.cqUntil) - now;
                element.textContent = C.clockText(left);
                if (left <= 0) expired = true;
            });
            if (expired && !game.move) paintChips();
            // Ochrana po Ankhu vzkříšení (blok 39): sekundy na štítu a v listu území; po konci se mapa překreslí (štít zmizí, útok jde)
            let unshielded = false;
            app.querySelectorAll('[data-cq-shield-at]').forEach(element => {
                const left = Number(element.dataset.cqShieldAt) - now;
                const text = `${C.shieldSeconds(left)} s`;
                if (element.textContent !== text) element.textContent = text;
                if (left <= 0) unshielded = true;
            });
            if (unshielded && !game.move) { repaintMap(); if (game.selected) showSheet(game.selected); }
            countdownTick();
            // Rychlé hry: odpočet do dalšího kola po sekundách
            if (C.fastPeriod(game.state.period) && now - (game.clockAt || 0) >= 1000) { game.clockAt = now; updateClock(); }
        };

        // --- Další kolo (blok 26): okno, když všichni odehráli tahy (fajfky u hráčů), Chci další kolo a odpočet 5 s ---
        const roundsOn = () => Boolean(game && game.state.round && Social.conquestRoundReady && !(Social.conquestRoundsMissing && Social.conquestRoundsMissing()));
        const paintRound = () => {
            const holder = app.querySelector('[data-cq-round]');
            if (!holder || !game) return;
            const round = roundsOn() ? game.state.round : null;
            const counting = Boolean(round && C.localTime(round.next_at, game.offset) !== null);
            // V posledním kole další kolo nejde (hra skončí podle času)
            // Odpočet v rychlé hře začne sám, takže počká, až hráč zavře výsledek svého tahu (nové kolo na to nečeká)
            const show = Boolean(round && !round.last && !game.view.finished && !(game.move && (round.auto || !counting))
                && (counting || (round.auto ? game.roundOpen === round.period && (round.can_ready || C.roundAutoOpen(game.view, round)) : round.done && !game.roundHidden.has(round.period))));
            const key = show ? JSON.stringify([round.period, round.ready, round.next_at, round.auto && game.view.budget ? game.view.budget.left : null]) : '';
            if (holder.dataset.key === key) return;
            const mode = show ? `${round.period}:${counting}` : '';
            const again = holder.dataset.mode === mode;
            holder.dataset.key = key;
            holder.dataset.mode = mode;
            holder.classList.toggle('hidden', !show);
            holder.classList.toggle('pointer-events-none', !show);
            if (!show) { holder.innerHTML = ''; return; }
            holder.innerHTML = `<div class="cq-round-backdrop absolute inset-0 flex items-center justify-center p-3">${C.roundHtml(game.view, round, { avatar: deps.avatarHtml, now: Date.now(), offset: game.offset })}</div>`;
            // Stejné okno jen s novou fajfkou nevyjede znovu
            if (again) { const card = holder.querySelector('.cq-round-in'); if (card) card.classList.remove('cq-round-in'); }
            else if (!counting) sound('badge');
            deps.renderIcons(holder);
            countdownTick(true);
        };
        // Odpočet: číslo poskočí a kruh se vybije každou sekundu, poslední tři sekundy tikají výš; na nule se načte nové kolo
        const restart = (element) => { if (!element) return; element.classList.remove('cq-count-go'); void element.getBoundingClientRect(); element.classList.add('cq-count-go'); };
        const countdownTick = (fresh = false) => {
            const count = app.querySelector('[data-cq-count]');
            if (!count || !game) return;
            const left = Math.max(0, Math.ceil((Number(count.dataset.cqCountAt) - Date.now()) / 1000));
            if (!fresh && String(left) === count.textContent) return;
            count.textContent = String(Math.min(C.ROUND_COUNTDOWN, left));
            restart(count);
            restart(app.querySelector('[data-cq-count-ring]'));
            if (left > 0) sound(left <= 3 ? 'tickLast' : 'tick');
            else if (!game.roundStarting) {
                game.roundStarting = true;
                setTimeout(() => { if (game) { game.roundStarting = false; reloadGame(); } }, 400);
            }
        };
        const roundReady = async (ready) => {
            if (!game || !Social.conquestRoundReady) return;
            const id = game.id;
            try {
                const round = await Social.conquestRoundReady(id, ready);
                if (!game || game.id !== id || !round) return;
                game.state = { ...game.state, round };
                game.view = viewFor(game.state, game.data);
                if (round.auto) game.roundOpen = null;
                paintRound();
                paintChips();
                paintNow();
            } catch (error) { deps.showToast(errorText(error, 'Nepodařilo se. Zkus to znovu.')); }
        };
        // Puls hry: nové bitvy (upozornění, štítky, značky na mapě), kdo se přidal k mé bitvě, výsledky mých bitev a změny hry (version)
        // Puls běží, když databáze umí bitvy (blok 25) nebo další kolo (blok 26)
        const pulseOn = () => battlesOn() || roundsOn();
        const pulse = async () => {
            if (!game || !pulseOn()) return;
            const id = game.id;
            let res;
            try { res = await serverCall(() => Social.conquestPulse(id)); } catch (error) { return; }
            if (!game || game.id !== id) return;
            const move = game.move;
            const meId = game.view.me ? game.view.me.id : null;
            if (move && move.battle && move.siege) {
                const mine = res.sieges.find(siege => siege.id === move.siege.id);
                if (mine) noteJoins(move, mine.participants);
            }
            const fresh = res.sieges.filter(siege => !game.seenSieges.has(siege.id));
            fresh.forEach(siege => game.seenSieges.add(siege.id));
            const key = siegeKey(res.sieges);
            if (key !== game.siegeKey) {
                game.siegeKey = key;
                game.state = { ...game.state, sieges: res.sieges };
                game.view = viewFor(game.state, game.data);
                if (!move) { repaintMap(); if (game.selected) showSheet(game.selected); }
            }
            if (!move) {
                let attacked = false;
                for (const siege of fresh) {
                    if (siege.started_by === meId || siege.mine) continue;
                    const item = game.view.index.byId.get(siege.territory);
                    if (!item) continue;
                    if (game.view.ownerOf(siege.territory) === meId && siege.can_defend) { banner('Útok na tvé území, braň ho!', 'shield-check'); attacked = true; }
                    else if (game.view.ownerOf(siege.territory) === meId) { banner(`${item.n}: tvoje území je obléhané!`, 'swords'); attacked = true; }
                    else if (siege.can_join) { banner(`Bitva o ${C.accusativeOf(item)}: můžeš se přidat!`, 'swords'); attacked = true; }
                }
                if (attacked) zvuky.attack();
            }
            // Výsledky mých bitev, na které jsem nečekal v listu (zavřené čekání, návrat do hry)
            const results = res.results.filter(siege => !game.seenResults.has(siege.id) && !(move && move.siege && move.siege.id === siege.id));
            if (!move) results.forEach(siege => game.seenResults.add(siege.id));
            // Další kolo: fajfky a odpočet hned; nové kolo (jiné období) = celý stav hry
            let periodChanged = false;
            if (res.round && game.state.round) {
                periodChanged = res.round.period !== game.state.round.period;
                if (!periodChanged && JSON.stringify(res.round) !== JSON.stringify(game.state.round)) { game.state = { ...game.state, round: res.round }; paintRound(); paintChips(); }
            }
            // Nová verze se zapíše až s novým stavem hry (reloadGame): během tahu se mapa nenačítá a po něm by zůstala stará
            const changed = (res.version && res.version !== game.version) || periodChanged;
            game.pulseVersion = res.version || '';
            if (!move && (changed || results.length || (res.status === 'finished' && !game.view.finished))) {
                await reloadGame(true);
                const last = results[results.length - 1];
                if (last && game && !game.move && !(sheet() && sheet().innerHTML)) showBattleResult(last);
            }
        };
        const reloadGame = async () => {
            if (!game) return;
            const id = game.id;
            try {
                const state = await Social.conquestState(id);
                if (!game || game.id !== id || game.move) return;
                game.loadedAt = Date.now();
                game.version = state.version || game.pulseVersion || game.version;
                game.siegeKey = siegeKey(state.sieges);
                const changed = JSON.stringify([state.status, state.territories, (state.moves || []).slice(-1), state.budget, state.sieges]) !== JSON.stringify([game.state.status, game.state.territories, (game.state.moves || []).slice(-1), game.state.budget, game.state.sieges]);
                const finishedNow = state.status === 'finished' && !game.view.finished;
                const newPeriod = state.budget && game.state.budget && state.budget.period !== game.state.budget.period;
                const before = game.view;
                // Útoky, které skončily mezitím (na moje území, nebo moje po zavření čekání)
                const heard = zvuky.result(Zvuky.outcome(game.state.moves, state.moves, before.me ? before.me.id : null, (t) => Boolean((before.owners.get(t) || {}).home)));
                setState(state);
                if (finishedNow) { game.revive = null; renderGame(); claim(id); finale(); return; }
                if (changed) repaintMap();
                else paintRevive();
                updateClock();
                checkRevive();
                myTurn(heard);
                // Hra zůstala otevřená do dalšího období: nové tahy (a po ztrátě hradu o tah méně)
                if (newPeriod) { penaltyNews(state); deps.showToast(C.periodStartText(state)); }
            } catch (error) { /* další pokus při příštím obnovení */ }
        };
        const updateClock = () => {
            const clock = app.querySelector('[data-cq-clock]');
            if (!clock || !game) return;
            const end = Date.parse(game.state.ends_at || '');
            clock.textContent = game.view.finished ? 'Hra skončila' : Number.isFinite(end) ? `zbývá ${C.timeLeft(end - Date.now() - game.offset)}` : '';
            const next = app.querySelector('[data-cq-next]');
            if (next) next.textContent = C.periodLine(game.view, Date.now());
            const rounds = app.querySelector('[data-cq-rounds]');
            if (rounds) {
                const info = C.roundsInfo(game.state);
                rounds.textContent = C.roundsText(game.state);
                rounds.classList.toggle('hidden', !info);
                rounds.classList.toggle('cq-rounds-last', Boolean(info && info.last));
            }
        };

        // --- Konec hry: stupně vítězů, odměna, přehrání ---
        const showResult = () => {
            const holder = sheet();
            if (!holder || !game) return;
            holder.classList.remove('top-0');
            holder.innerHTML = `<div class="cq-sheet cq-result-sheet cq-sheet-in max-h-[86vh] overflow-y-auto short:max-h-[90vh] short:pb-2 rounded-t-2xl p-2.5 pb-3" role="dialog" aria-label="Výsledky">
                <div class="flex items-start gap-1"><span class="w-11 shrink-0"></span>
                <div class="flex min-w-0 flex-1 justify-center"><div class="cq-cartouche-art aspect-[29/10] h-[4.5rem] short:h-16 max-w-full px-[15%] pt-[4px] flex min-w-0 flex-col items-center justify-center text-center"><h2 class="cq-cartouche-title max-w-full wrap-anywhere">Konec tažení</h2><span class="max-w-full wrap-anywhere text-[11px] font-bold leading-3 text-amber-900/80">${esc(C.mapTitle(game.state.map))}</span></div></div>
                <button type="button" data-cq="sheet-close" class="cq-stage-x -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" aria-label="Zavřít"><i data-lucide="x" class="h-5 w-5"></i></button></div>
                ${C.resultHtml(game.view, { reward: rewards.get(game.id) || payer.paid(game.id), item: deps.nestItem })}</div>`;
            deps.renderIcons(holder);
        };
        // Konec hry (poprvé): celá mapa, ostatní území zešednou a území vítěze se postupně rozzáří, přes mapu se rozvine kartuše
        // s vítězem (při vítězství sova s praporcem) a jiskry, pak vyjede list výsledků. Napodruhé (a při omezeném pohybu) hned list.
        const FINALE_KEY = 'mudrlant.conquestFinale';
        const finaleSeen = (id) => { try { const s = storage(); const list = s ? JSON.parse(s.getItem(FINALE_KEY) || '[]') : []; return Array.isArray(list) && list.includes(id); } catch (error) { return false; } };
        const markFinale = (id) => { try { const s = storage(); if (!s) return; const list = JSON.parse(s.getItem(FINALE_KEY) || '[]'); s.setItem(FINALE_KEY, JSON.stringify([id, ...(Array.isArray(list) ? list : []).filter(other => other !== id)].slice(0, 30))); } catch (error) { /* příště znovu */ } };
        const clearFinale = () => {
            const wrap = app.querySelector('[data-cq-wrap]');
            if (wrap) { wrap.classList.remove('cq-finale'); wrap.querySelectorAll('[data-cq-finale]').forEach(element => element.remove()); }
            const layer = fx();
            if (layer) layer.querySelectorAll('.cq-win-glow').forEach(element => element.remove());
        };
        const finale = async () => {
            if (!game) return;
            const id = game.id;
            const winner = game.view.ranking[0];
            zvuky.end(id, finaleSeen(id));
            if (!winner || finaleSeen(id) || reduced()) { showResult(); return; }
            markFinale(id);
            game.vb = { x: 0, y: 0, w: game.data.w, h: game.data.h };
            applyView();
            const wrap = app.querySelector('[data-cq-wrap]');
            const layer = fx();
            if (!wrap || !layer) { showResult(); return; }
            const winners = game.view.ranking.filter(player => player.place === 1);
            const ids = winners.flatMap(player => game.view.territoriesOf(player.id).map(tid => [tid, player]));
            wrap.classList.add('cq-finale');
            layer.insertAdjacentHTML('beforeend', ids.map(([tid, player]) => `<path class="cq-win-glow" d="${game.view.index.byId.get(tid).d}" fill="${player.color.hex}"/>`).join(''));
            layer.querySelectorAll('.cq-win-glow').forEach((element, i) => { element.style.animationDelay = `${Math.min(i * 70, 1400)}ms`; });
            await wait(1100);
            if (!game || game.id !== id || !wrap.isConnected) return;
            const me = winners.some(player => player.me);
            const title = me ? 'Vítězství!' : winners.length > 1 ? 'Vítězové tažení' : 'Vítěz tažení';
            const names = winners.map(player => (player.me ? 'Ty' : player.display_name || 'Hráč')).join(', ');
            wrap.insertAdjacentHTML('beforeend', `<div data-cq-finale class="cq-finale-banner pointer-events-none absolute inset-x-0 top-[12%] flex flex-col items-center px-3" role="status">
                ${me ? `<img src="icons/topics/${C.ART.victory || 'sova-vitez'}.webp" alt="" class="cq-finale-owl h-24 w-24 object-contain">` : `<span class="cq-finale-flag relative flex h-20 w-24 items-center justify-center">${C.ART.laurel ? `<img src="icons/topics/${C.ART.laurel}.webp" alt="" class="absolute inset-0 h-full w-full object-contain">` : ''}<span class="relative -mt-2">${C.pennantSvg(winner.flag_color, winner.emblem, 'h-10 w-[3.4rem]')}</span></span>`}
                <div class="cq-finale-scroll cq-cartouche-art aspect-[29/10] h-20 max-w-full px-[15%] pt-[4px] flex flex-col items-center justify-center text-center"><span class="cq-cartouche-title cq-cartouche-big">${esc(title)}</span><span class="max-w-full wrap-anywhere text-[11px] font-bold leading-[1.2] text-amber-900/85">${esc(names)} · ${esc(C.pointsWord(winner.score))}</span></div>
                ${Array.from({ length: 10 }, () => '<i class="cq-finale-spark" aria-hidden="true"></i>').join('')}</div>`);
            wrap.querySelectorAll('.cq-finale-spark').forEach((spark, i) => {
                const angle = (i / 10) * Math.PI * 2;
                spark.style.left = `${50 + Math.cos(angle) * (30 + (i % 3) * 8)}%`;
                spark.style.top = `${32 + Math.sin(angle) * (16 + (i % 2) * 6)}%`;
                spark.style.animationDelay = `${(i % 5) * 120}ms`;
            });
            // Klepnutí na mapu závěr přeskočí
            await Promise.race([wait(2300), new Promise(resolve => wrap.addEventListener('pointerup', resolve, { once: true }))]);
            if (!game || game.id !== id || !wrap.isConnected) return;
            wrap.querySelectorAll('[data-cq-finale]').forEach(element => element.classList.add('cq-finale-out'));
            showResult();
        };
        // replaying = číslo běžícího přehrání (0 = neběží). Po dohrání, přerušení i odchodu ze hry se vrací na nulu: jinak by se další otevřená
        // hra přestala obnovovat a tlačítko Zpět telefonu by nic nedělalo
        let replaying = 0;
        let replayed = 0;
        const replay = async () => {
            if (!game || !game.state.history || replaying) return;
            const token = ++replayed;
            replaying = token;
            try { await replayRun(token); } finally { if (replaying === token) replaying = 0; }
        };
        const replayRun = async (token) => {
            const steps = C.replaySteps(game.state.history);
            fillSheet('');
            const final = game.state;
            const owners = {};
            const unit = C.fastPeriod(final.period) ? 'Kolo' : final.period === 'hour' ? 'Hodina' : 'Den';
            for (const step of steps) {
                if (!game || replaying !== token || !active()) return;
                const changed = [];
                for (const change of step.changes) { owners[change.t] = change.owner; changed.push(change.t); }
                game.view = viewFor({ ...final, status: 'finished', territories: game.data.t.map(item => ({ t: item.id, o: owners[item.id] || null, l: 0, h: false, p: false })) }, game.data);
                repaintMap();
                changed.forEach(id => { const wash = svg && svg.querySelector(`[data-wash="${id}"]`); if (wash) wash.classList.add('cq-replay-flash'); });
                banner(`${unit} ${step.period + 1}`, 'repeat');
                await wait(steps.length > 30 ? 450 : 750);
            }
            if (!game || replaying !== token) return;
            setState(final);
            repaintMap();
            showResult();
        };

        // --- Vývojář (vývojářský režim, účet v dev_admins): boti do lobby, jejich tahy hned, skok na další období ---
        // Server pustí jen účet z dev_admins a jen do hry, kterou sám hraje; boti pak hrají i sami (rozloží si tahy do období)
        let devBusy = false;
        const devRun = async (work) => {
            if (devBusy) return;
            devBusy = true;
            const buttons = [...app.querySelectorAll('[data-cq-dev] button')];
            buttons.forEach(button => { button.disabled = true; });
            try { await work(); } catch (error) { deps.showToast(errorText(error, 'Nepodařilo se.')); } finally {
                devBusy = false;
                buttons.forEach(button => { button.disabled = false; });
            }
        };
        const devAddBots = (count) => devRun(async () => {
            const found = findGame(ui.gameId);
            if (!found) return;
            const before = found.players.length;
            const updated = await Social.devConquestAddBots(found.id, count);
            upsertMine(updated);
            if (updated.status === 'running') { deps.showToast('Hra s boty začala!'); openGame(updated.id); return; }
            const added = updated.players.length - before;
            deps.showToast(added === 1 ? 'Bot je ve hře a chce hrát. Hra začne, až klepneš na Chci hrát.' : `Boti jsou ve hře (${added}) a chtějí hrát. Hra začne, až klepneš na Chci hrát.`);
            if (active() && ui.kind === 'lobby') renderHub();
        });
        const devBotsPlay = () => devRun(async () => {
            if (!game) return;
            const made = await Social.devConquestBotsPlay(game.id);
            deps.showToast(made ? `Boti odehráli ${C.movesWord(made)}.` : 'Boti už v tomhle kole žádné tahy nemají.');
            await reloadGame();
        });
        const devNextPeriod = () => devRun(async () => {
            if (!game) return;
            const state = await Social.devConquestNextPeriod(game.id);
            if (!game || !state || game.id !== state.id) return;
            const finishedNow = state.status === 'finished' && !game.view.finished;
            setState(state);
            renderGame();
            if (finishedNow) { claim(state.id); finale(); return; }
            penaltyNews(state);
            myTurn();
            deps.showToast(C.periodStartText(state));
        });

        // Jak se hraje: okno se záložkami (Základy, Útok, Regiony, Konec), přepínají se klepnutím i tlačítkem Dál
        const openHelp = (tab) => deps.showDialog('Jak se hraje Dobývání', C.helpHtml(tab), {
            onClick: (event) => { const next = event.target.closest('[data-cq-help-tab]'); if (next) openHelp(next.dataset.cqHelpTab); }
        });

        // --- Klepnutí (rozcestník i hra) ---
        const onClick = (event) => {
            if (!active()) return;
            const target = event.target;
            const tab = target.closest('[data-cq-tab]');
            if (tab) { ui.kind = 'hub'; ui.tab = tab.dataset.cqTab; ui.error = ''; strany.setPage(ui.tab, 0); renderHub(); if (ui.tab !== 'create') loadLobby().then(() => renderHub({ quiet: true })); return; }
            const turn = target.closest('[data-cq-page]');
            if (turn && !turn.disabled) { strany.setPage(ui.tab, turn.dataset.cqPage); renderHub(); return; }
            const play = target.closest('[data-cq-play]');
            if (play) { openGame(play.dataset.cqPlay); return; }
            const join = target.closest('[data-cq-join]');
            if (join) { joinGame({ id: join.dataset.cqJoin }); return; }
            // Pozvánka od přítele (Moje hry): Přidat se, nebo Odmítnout
            const accept = target.closest('[data-cq-accept]');
            if (accept) { acceptInvite(accept.dataset.cqAccept); return; }
            const decline = target.closest('[data-cq-decline]');
            if (decline && !decline.disabled) { declineInvite(decline.dataset.cqDecline, decline); return; }
            const open = target.closest('[data-cq-lobby]');
            if (open) { openLobby(open.dataset.cqLobby); return; }
            const set = target.closest('[data-cq-set]');
            if (set && !set.disabled) {
                const key = set.dataset.cqSet;
                draft[key] = ['minutes', 'players'].includes(key) ? Number(set.dataset.value) : set.dataset.value;
                if (key === 'map') { const data = maps[draft.map]; if (data) draft.players = Math.min(draft.players, data.maxPlayers); }
                // Jiná délka kola: délka hry z nabídky pro to kolo (blíž původní, jinak výchozí)
                if (key === 'period' && !C.LENGTHS[draft.period].includes(draft.minutes)) draft.minutes = C.defaultMinutes(draft.period);
                saveDraft();
                renderHub();
                return;
            }
            // Tempo: předvolba (Blesk, Rychlovka, Odpoledne, Tažení) nastaví kolo, délku hry a tahy
            const tempo = target.closest('[data-cq-tempo]');
            if (tempo) {
                const preset = C.TEMPOS.find(item => item.id === tempo.dataset.cqTempo);
                if (preset) Object.assign(draft, { period: preset.period, minutes: preset.minutes, actions: preset.actions, custom: false });
                saveDraft();
                renderHub();
                return;
            }
            const step = target.closest('[data-cq-step]');
            if (step && !step.disabled) {
                const key = step.dataset.cqStep;
                const data = maps[draft.map];
                const max = key === 'players' ? (data ? data.maxPlayers : C.MAX_PLAYERS) : C.MAX_ACTIONS;
                const min = key === 'players' ? C.MIN_PLAYERS : 1;
                draft[key] = Math.min(max, Math.max(min, Number(draft[key]) + Number(step.dataset.delta)));
                saveDraft();
                renderHub();
                return;
            }
            const chip = target.closest('[data-cq-siege-open]');
            if (chip && game && !game.move) {
                const siege = game.view.sieges.get(chip.dataset.cqSiegeOpen);
                if (siege && siege.mine && !siege.answered) resumeBattle(siege.territory); else selectTerritory(chip.dataset.cqSiegeOpen);
                return;
            }
            const source = target.closest('[data-cq-source]');
            if (source && game) { game.source = source.dataset.cqSource; showSheet(game.selected); return; }
            const answerButton = target.closest('[data-cq-answer]');
            if (answerButton && !answerButton.disabled) { answer(Number(answerButton.dataset.cqAnswer)); return; }
            const action = target.closest('[data-cq]');
            if (!action) return;
            const name = action.dataset.cq;
            if (name === 'help') openHelp('zaklady');
            else if (name === 'code') openCode();
            else if (name === 'tempo-custom') { draft.custom = !draft.custom; if (!draft.custom && !C.tempoOf(draft.period, draft.minutes)) Object.assign(draft, { period: C.TEMPOS[0].period, minutes: C.TEMPOS[0].minutes }); saveDraft(); renderHub(); }
            else if (name === 'look') { if (ui.kind === 'lobby') changeLook(); else pickLook({ onDone: () => renderHub() }); }
            else if (name === 'invite-pick') openInvitePicker(ui.kind === 'lobby' ? ui.gameId : null);
            else if (name === 'bots-pick') openBotPicker(null);
            else if (name === 'bot-add') openBotPicker(ui.gameId);
            else if (name === 'bot-remove' && action.dataset.bot) removeBot(action.dataset.bot);
            else if (name === 'player-kick' && action.dataset.player) rooms.kick(ui.gameId, action.dataset.player);
            else if (name === 'quit') rooms.quit(action.dataset.game ? findGame(action.dataset.game) : game && game.state);
            else if (name === 'ready') toggleReady();
            else if (name === 'leave') leaveLobby();
            else if (name === 'share') shareGame(findGame(ui.gameId));
            else if (name === 'exit') { const back = doc.getElementById('btn-home'); if (back) back.click(); }
            else if (name === 'hub') openHub('mine');
            else if (name === 'feed' && game) deps.showDialog('Kronika tažení', C.feedHtml(C.feedItems(game.state.moves || [], game.view)));
            else if (name === 'items') openItems();
            else if (name === 'results' && game && game.view.finished && !replaying) showResult();
            else if (name === 'extra-use') confirmExtra();
            else if (name === 'revive-use' || name === 'revive-how') openReviveOffer();
            else if (name === 'revive-cancel') stopRevive();
            else if (name === 'fifty') fiftyTap();
            else if (name === 'zoom-reset' && game) { stopFit(); game.vb = { x: 0, y: 0, w: game.data.w, h: game.data.h }; applyView(); }
            else if (name === 'sheet-close') closeSheet();
            else if (name === 'attack') startMove('attack', action.dataset.source || game.source);
            else if (name === 'fortify') startMove('fortify');
            else if (name === 'build') startMove(['fortify', 'tower', 'mine'].includes(action.dataset.build) ? action.dataset.build : 'fortify');
            else if (name === 'siege-join') joinBattle();
            else if (name === 'siege-resume' && game && game.selected) resumeBattle(game.selected);
            else if (name === 'battle-hide') hideBattle();
            else if (name === 'round-ready') roundReady(true);
            else if (name === 'round-unready') roundReady(false);
            else if (name === 'round-close' && game && game.state.round) { game.roundHidden.add(game.state.round.period); game.roundOpen = null; paintRound(); paintChips(); }
            else if (name === 'round-open' && game && game.state.round) { game.roundHidden.delete(game.state.round.period); game.roundOpen = game.state.round.period; paintRound(); paintChips(); }
            else if (name === 'replay') replay();
            else if (name === 'dev-bot') devAddBots(1);
            else if (name === 'dev-bots-full') { const found = findGame(ui.gameId); if (found) devAddBots(found.max_players - found.players.length); }
            else if (name === 'dev-play') devBotsPlay();
            else if (name === 'dev-period') devNextPeriod();
        };
        const onSubmit = (event) => {
            if (!active() || !event.target.closest('[data-cq-form]')) return;
            event.preventDefault();
            createGame();
        };
        app.addEventListener('click', onClick);
        app.addEventListener('submit', onSubmit);
        if (root.ResizeObserver) new root.ResizeObserver(() => {
            if (!active()) return;
            if (ui.kind === 'game') { if (game && svg) { updateDetail(); strany.fitRecent(); } } else if (strany.resized()) renderHub();
        }).observe(app);

        // Obnovování: rozehraná hra a čekající lobby (jen viditelná obrazovka)
        let timer = 0;
        const schedule = () => {
            clearTimeout(timer);
            if (!active()) return;
            const battling = game && (game.move ? game.move.battle : game.view.sieges.size > 0 || Boolean(game.state.round && game.state.round.done));
            const delay = ui.kind === 'game' ? (pulseOn() ? (battling ? POLL_BATTLE : POLL_PULSE) : POLL_GAME) : ui.kind === 'lobby' ? POLL_LOBBY : 30000;
            timer = setTimeout(tick, delay);
        };
        const tick = async () => {
            if (!active()) return;
            if (!doc.hidden) {
                if (ui.kind === 'game' && game && !replaying && pulseOn()) {
                    await pulse();
                    // Pojistka: celý stav aspoň jednou za minutu
                    if (game && !game.move && Date.now() - (game.loadedAt || 0) > 60000) await reloadGame();
                } else if (ui.kind === 'game' && game && !game.move && !replaying) await reloadGame();
                else if (ui.kind === 'lobby' && ui.gameId) {
                    try {
                        const id = ui.gameId;
                        // Hra, ze které mě mezitím odebral správce: souhrn beze mě, nebo odmítnutí serveru (ne výpadek sítě)
                        const state = await Social.conquestState(id).catch(error => { if (error && [400, 403].includes(error.status)) return null; throw error; });
                        if (rooms.left(state)) {
                            await loadLobby();
                            if (active() && ui.kind === 'lobby' && ui.gameId === id && !(lobby && lobby.mine.some(row => row.id === id))) {
                                openHub('mine');
                                paintCard();
                                if (!rooms.kicked()) deps.showToast('V téhle hře už nejsi.');
                                return;
                            }
                            schedule();
                            return;
                        }
                        if (state.status === 'running') { upsertMine(state); deps.showToast('Hra začala!'); openGame(state.id); return; }
                        const before = JSON.stringify(findGame(ui.gameId));
                        upsertMine(state);
                        if (JSON.stringify(findGame(ui.gameId)) !== before && active() && ui.kind === 'lobby') renderHub();
                    } catch (error) { /* další pokus později */ }
                } else if (ui.kind === 'hub') { await loadLobby(); renderHub({ quiet: true }); }
            }
            updateClock();
            schedule();
        };

        // Zpět (tlačítko telefonu, app.js goBack): list → mapa → rozcestník → úvod
        const back = () => {
            // Okno Další kolo jde zavřít (během odpočtu ne)
            const roundBox = app.querySelector('[data-cq-round]');
            if (game && game.state.round && roundBox && !roundBox.classList.contains('hidden')) {
                if (!game.state.round.next_at) { game.roundHidden.add(game.state.round.period); game.roundOpen = null; paintRound(); paintChips(); }
                return true;
            }
            if (game && game.move && game.move.battle) {
                // Bitva běží na serveru: otázku nejde zahodit (tah je rezervovaný), čekání jde zavřít
                if (game.move.phase === 'waiting') hideBattle(); else if (game.move.phase === 'question') deps.showToast('Bitva běží: odpověz, než vyprší čas.');
                return true;
            }
            if (game && game.move) { if (game.move.phase === 'sending') return true; clearFx(); game.move = null; closeSheet(); return true; }
            // Přerušené přehrání: zpátky konečná mapa a výsledky
            if (replaying && game) { replaying = 0; setState(game.state); repaintMap(); showResult(); return true; }
            if (game && game.revive) { stopRevive(); return true; }
            if (game && sheet() && sheet().innerHTML) { closeSheet(); return true; }
            if (ui.kind === 'game' || ui.kind === 'lobby') { openHub('mine'); return true; }
            clearTimeout(timer);
            return false;
        };
        // Probíhá tah (oslavy z app.js počkají)
        const busy = () => Boolean(game && game.move);

        return { cardHtml, tile, waitRows, paintCard, refresh, reset, openHub, openGame, openCode, openInvite, afterLogin, takeLink, back, busy, playing: () => Boolean(game && ui.kind === 'game' && game.view.running), parseCode, checkInvites, promptInvites, inviteCount };
    };

    return { createUI, STORE, LINK_PARAM, PENDING_KEY, SEEN_INVITES_KEY, INVITE_CHECK_MS, parseCode };
});
