// Dobývání: lobby a opuštění hry (conquest-lobby-ui.js a vykreslení v conquest.js, schéma 108). Společná místa pro boty a pozvané, odebrání
// hráče správcem, zpráva odebranému, Opustit hru pro vyřazeného, kdy hra nedá odměnu, odpočty podle hodin serveru a poškozená otázka bitvy.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../conquest.js');
const LobbyUI = require('../conquest-lobby-ui.js');

const evropa = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'dobyvani-evropa.json'), 'utf8'));
const NOW = Date.parse('2026-12-24T10:00:00Z');
const at = (seconds) => new Date(NOW + seconds * 1000).toISOString();
const seat = (id, name, i, color, extra = {}) => ({ id, display_name: name, seat: i, flag_color: color, emblem: 'lev', score: 1, ready: true, ...extra });
const lobbyGame = (extra = {}, players = null) => ({ id: 'g-1', map: 'evropa', max_players: 4, hours: 24, minutes: 1440, period: 'hour', actions: 3, visibility: 'private', status: 'lobby', code: 'K7M2QX', admin: true, invited: [],
    players: players || [seat('A', 'Jana', 0, 'cervena', { me: true, admin: true }), seat('B', 'Petr', 1, 'modra', { ready: false, can_kick: true })], ...extra });
const clean = (html, name = '') => { assert.doesNotMatch(html, /\sstyle="/, name); assert.doesNotMatch(html, /…|\.\.\./, name); assert.doesNotMatch(html.replace(/<[^>]+>|&\w+;/g, ''), /;/, `${name}: bez středníků`); };
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('místa: pozvaní přátelé a boti se dělí o stejná místa, přednost mají pozvaní a z botů odejdou nejdřív nejslabší', () => {
    assert.equal(LobbyUI.seatsOf(6, 4), 3, 'mapa pro čtyři');
    const friends = ['a', 'b', 'c'].map(id => ({ id }));
    const fit = (seats, bots, invites) => { const got = LobbyUI.fitSeats({ seats, bots, invites }); return [got.bots, got.invites.length]; };
    assert.deepEqual(fit(3, { easy: 1, medium: 1, hard: 1 }, []), [{ easy: 1, medium: 1, hard: 1 }, 0]);
    assert.deepEqual(fit(3, { easy: 1, medium: 1, hard: 1 }, friends.slice(0, 2)), [{ easy: 0, medium: 0, hard: 1 }, 2], 'dřív se součet přes místa vešel a pozvaný se do hry nedostal');
    assert.deepEqual(fit(2, { easy: 0, medium: 2, hard: 0 }, friends), [{ easy: 0, medium: 0, hard: 0 }, 2]);
    assert.deepEqual(fit(1, {}, []), [{ easy: 0, medium: 0, hard: 0 }, 0]);
    // Okno botů řekne, kolik míst drží pozvaní
    assert.match(plain(C.botsDialogHtml({ counts: { medium: 1 }, max: 2, friends: 1 })), /Místa pro boty: 1\/2, pozvaní: 1/);
    assert.match(plain(C.botsDialogHtml({ counts: {}, max: 0, friends: 3 })), /Volná místa čekají na pozvané přátele\./);
});

test('lobby: správce odebere jen hráče, u kterého to server dovolí (can_kick), ostatní křížek nemají', () => {
    const html = C.lobbyDetailHtml({ game: lobbyGame() });
    assert.match(html, /data-cq="player-kick" data-player="B"[^>]*aria-label="Odebrat ze hry: Petr"/);
    assert.equal((html.match(/player-kick/g) || []).length, 1);
    assert.doesNotMatch(C.lobbyDetailHtml({ game: lobbyGame({}, [seat('A', 'Jana', 0, 'cervena', { me: true, admin: true }), seat('B', 'Petr', 1, 'modra')]) }), /player-kick/, 'kdo chce hrát, zůstane; starší databáze can_kick nepošle');
    const bot = C.lobbyDetailHtml({ game: lobbyGame({}, [seat('A', 'Jana', 0, 'cervena', { me: true, admin: true }), seat('B', 'Bot', 1, 'modra', { bot: 'easy', can_kick: true })]), botsOn: true });
    assert.doesNotMatch(bot, /player-kick/, 'bot má vlastní odebrání');
    clean(html);
});

test('lobby a zakládání: řádek, kdy hra odměnu nedá, místo podílu XP „Bez odměny“', () => {
    const duo = [seat('A', 'Jana', 0, 'cervena', { me: true, admin: true }), seat('B', 'Petr', 1, 'modra')];
    const html = C.lobbyDetailHtml({ game: lobbyGame({ max_players: 2, rewards_left: 3, reward_rule: 'aspon20' }, duo) });
    assert.match(html, /data-cq-reward-note="info"[^]*Ve dvou je odměna, jen když hra potrvá aspoň 20 minut\./);
    const limit = C.lobbyDetailHtml({ game: lobbyGame({ hours: 1, minutes: 60, rewards_left: 0, reward_rule: 'ok' }), botsOn: true });
    assert.match(limit, /data-cq-reward-note="warn"[^]*Dnes už máš odměnu za 3 hry/);
    assert.doesNotMatch(limit, /XP za hru/, 'podíl XP neslibuje, co hra nedá');
    const plainGame = C.lobbyDetailHtml({ game: lobbyGame({ rewards_left: 3, reward_rule: 'ok' }), botsOn: true });
    assert.doesNotMatch(plainGame, /data-cq-reward-note/, 'běžná hra nic navíc');
    assert.match(plainGame, /XP za hru: 100 %/);
    // Kdo není správce, vidí podíl XP hry s boty také
    const guest = C.lobbyDetailHtml({ game: lobbyGame({ admin: false }, [seat('A', 'Jana', 0, 'cervena', { me: true }), seat('X', 'Petr', 1, 'modra', { admin: true }), seat('B', 'Bot', 2, 'bila', { bot: 'hard' }), seat('D', 'Bot 2', 3, 'zelena', { bot: 'easy' })]), botsOn: true });
    assert.match(guest, /data-cq-lobby-xp>XP za hru: 60 %/);
    const draft = { map: 'evropa', preset: 'blesk', tempo: 'blesk', players: 2, vis: 'private', bots: { easy: 0, medium: 0, hard: 0 }, period: 'min5', minutes: 20, actions: 3 };
    const form = (rewardsLeft, extra = {}) => C.createHtml({ draft: { ...draft, ...extra }, maps: { evropa }, rewardsLeft });
    assert.match(form(3), /data-cq-reward-note="info"/);
    assert.match(form(null), /data-cq-reward-note="warn"[^]*Ve dvou je odměna, jen když je hra aspoň na den\./, 'starší databáze má starší pravidlo');
    assert.match(form(null), /data-cq-xp-share>Bez odměny</);
    assert.match(form(0, { players: 4 }), /data-cq-xp-share>Bez odměny</);
    assert.doesNotMatch(form(3, { players: 4 }), /data-cq-reward-note/);
    for (const part of [html, limit, guest, form(3), form(null)]) clean(part);
});

test('Opustit hru: jen kde to server dovolí (can_quit), v Mých hrách i v okně po ztrátě všech území', () => {
    const row = (extra) => C.mineHtml({ games: [{ ...lobbyGame({ status: 'running', admin: false, started_at: at(-60), ends_at: at(3600), budget: { left: 0, total: 3 } }), ...extra }], now: NOW });
    assert.match(row({ can_quit: true }), /data-cq="quit" data-game="g-1"[^>]*aria-label="Opustit hru Evropa"/);
    assert.doesNotMatch(row({}), /data-cq="quit"/);
    const items = { revive: 1, can_revive: true, max: { revive: 3 } };
    for (const have of [items, { ...items, revive: 0, can_revive: false }]) {
        assert.match(C.reviveOfferHtml(have, { quit: true }), /data-cq="quit"[^]*Opustit hru/);
        assert.doesNotMatch(C.reviveOfferHtml(have), /data-cq="quit"/);
        clean(C.reviveOfferHtml(have, { quit: true }));
    }
});

test('okna: odebrání, opuštění a zpráva odebranému jsou bez rodu, středníků a vložených stylů, cizí jméno se vypíše jako text', () => {
    const kick = LobbyUI.kickHtml({ display_name: '<img src=x>' });
    assert.match(kick, /&lt;img src=x&gt;/);
    assert.match(plain(LobbyUI.quitHtml({ map: 'Evropa', revive: true })), /Vrátit se Ankhem vzkříšení už pak nepůjde\. Pokud máš na odměnu nárok, dostaneš ji, až hra skončí\./);
    assert.doesNotMatch(LobbyUI.quitHtml({ map: 'Evropa' }), /Ankh/);
    assert.match(plain(LobbyUI.kickedHtml('Evropa')), /jen na pozvání/);
    for (const html of [kick, LobbyUI.quitHtml({ map: 'Evropa', revive: true }), LobbyUI.kickedHtml('Evropa')]) { clean(html); assert.doesNotMatch(plain(html), /\b(byl|byla|odešel|odešla|chtěl|chtěla)\b/); }
});

// Ovladač oken s podvrženým oknem a serverem
const controller = ({ fail = null, quiet = true, mine = [lobbyGame({ status: 'running', can_quit: true })], kicked = [] } = {}) => {
    const log = [];
    const data = {};
    const box = { dialog: null, lobby: { mine, kicked, items: { revive: 1 } }, quiet };
    const storage = { getItem: (key) => (key in data ? data[key] : null), setItem: (key, value) => { data[key] = String(value); } };
    const server = (name) => async (...args) => { log.push([name, ...args]); if (fail) throw fail; return name === 'kick' ? lobbyGame({}, [seat('A', 'Jana', 0, 'cervena', { me: true, admin: true })]) : null; };
    const open = () => LobbyUI.create({ C, Social: { conquestKick: server('kick'), conquestQuit: server('quit') }, storage: () => storage, lobby: () => box.lobby, findGame: (id) => box.lobby.mine.find(game => game.id === id),
        upsertMine: (game) => log.push(['upsert', game.players.length]), renderHub: () => log.push(['render']), openHub: (tab) => log.push(['hub', tab]), paintCard: () => {}, loadLobby: async () => { log.push(['load']); }, errorText: (error, text) => error.message || text, quiet: () => box.quiet,
        deps: { showDialog: (title, html, options) => { box.dialog = { title, html, ...options }; }, closeDialog: () => { box.dialog = null; }, showToast: (text) => log.push(['toast', text]) } });
    const click = (attribute) => box.dialog.onClick({ target: { closest: (selector) => (selector === `[${attribute}]` ? { disabled: false } : null) } });
    return { log, box, open, click, ui: open() };
};

test('odebrání hráče: okno s potvrzením, server a nový stav lobby; Zpět nic nepošle, chyba se ukáže a lobby se načte znovu', async () => {
    const { log, box, click, ui } = controller({ mine: [lobbyGame()] });
    ui.kick('g-1', 'A');
    assert.equal(box.dialog, null, 'bez can_kick okno není');
    ui.kick('g-1', 'B');
    assert.equal(box.dialog.title, 'Odebrat hráče');
    click('data-cq-ask-no');
    assert.deepEqual([box.dialog, log], [null, []]);
    ui.kick('g-1', 'B');
    await click('data-cq-ask-yes');
    assert.deepEqual(log.slice(0, 2), [['kick', 'g-1', 'B'], ['upsert', 1]]);
    assert.equal(box.dialog, null);
    const late = controller({ mine: [lobbyGame()], fail: new Error('Hráč už chce hrát, odebrat ho nejde.') });
    late.ui.kick('g-1', 'B');
    await late.click('data-cq-ask-yes');
    assert.deepEqual(late.log.slice(1, 3), [['toast', 'Hráč už chce hrát, odebrat ho nejde.'], ['load']]);
});

test('opuštění hry: potvrzení, hra zmizí z Mých her a místo je volné', async () => {
    const { log, box, click, ui } = controller();
    ui.quit({ id: 'g-1', map: 'evropa' });
    assert.equal(box.dialog, null, 'bez can_quit nic');
    ui.quit(box.lobby.mine[0]);
    assert.match(box.dialog.html, /Vrátit se Ankhem vzkříšení už pak nepůjde/);
    await click('data-cq-ask-yes');
    assert.deepEqual(log, [['quit', 'g-1'], ['toast', 'Hra je opuštěná, místo máš volné.'], ['hub', 'mine']]);
    assert.deepEqual(box.lobby.mine, []);
});

test('zpráva odebranému: jednou za odebrání, i po novém otevření; přes jiné okno nepřijde a počká', () => {
    const { log, box, click, ui, open } = controller({ quiet: false, kicked: [{ id: 'g-9', map: 'evropa', at: at(0) }] });
    assert.equal(ui.kicked(), false);
    box.quiet = true;
    assert.equal(ui.kicked(), true);
    assert.equal(box.dialog.title, 'Odebrání ze hry');
    click('data-cq-ask-yes');
    assert.deepEqual([box.dialog, log], [null, [['hub', 'lobby']]]);
    assert.equal(ui.kicked(), false);
    assert.equal(open().kicked(), false, 'pamatuje si to zařízení');
    box.lobby.kicked = [{ id: 'g-9', map: 'evropa', at: at(60) }];
    assert.equal(ui.kicked(), true, 'nové odebrání je nová zpráva');
    // Otevřené lobby, ve kterém už nejsem
    assert.equal(ui.left(null), true);
    assert.equal(ui.left(lobbyGame({}, [seat('B', 'Petr', 1, 'modra')])), true);
    assert.equal(ui.left(lobbyGame()), false);
    assert.equal(ui.left({ ...lobbyGame({}, [seat('B', 'Petr', 1, 'modra')]), status: 'running' }), false);
});

const running = (extra = {}) => ({ ...lobbyGame({ status: 'running', started_at: at(-300), ends_at: at(900), minutes: 20, period: 'min5' }), territories: [{ t: 'Q213', o: 'A', l: 0, h: true, p: false }], moves: [],
    budget: { period: 1, base: 3, used: 1, total: 3, left: 2, period_ends_at: at(150) }, round: { no: 2, ends_at: at(150), ready: [], done: false, last: false }, ...extra });
test('odpočty kola, konce hry a stáří tahu jdou podle hodin serveru (telefon napřed i pozadu)', () => {
    for (const drift of [0, 120000, -120000]) {
        // Zařízení ukazuje NOW − posun; offset = čas serveru − čas zařízení
        const view = C.viewOf(running({ moves: [{ id: 1, u: 'B', k: 'attack', t: 'Q214', r: 'capture', ok: true, v: null, n: 1, l: 0, at: at(-180) }] }), evropa, 'A');
        view.offset = drift;
        const device = NOW - drift;
        assert.equal(C.periodLine(view, device), 'Další kolo za 2:30', `posun ${drift}`);
        const screen = plain(C.gameScreenHtml(view, { now: device }));
        assert.match(screen, /zbývá 15 min/, `posun ${drift}`);
        assert.match(plain(C.recentHtml(view, device)), /před 3 min/, `posun ${drift}`);
    }
    // Dohrané poslední kolo čeká na Ankh vyřazeného hráče
    const wait = C.viewOf(running({ round: { no: 1, ready: [], done: true, last: true, wait_until: at(45) } }), evropa, 'A');
    assert.equal(C.periodLine(wait, NOW), 'Konec, když se nikdo nevrátí · 0:45');
});

test('otázka bitvy od jiného hráče: popisky mapy se vypíšou jako text, chybný tvar nic neshodí', () => {
    const item = evropa.t.find(t => t.id === 'Q213');
    const base = { title: 'Bitva o Česko', item, data: evropa };
    const points = (label) => [[1, 2], [3, 4], [5, 6], [7, 8]].map((point, i) => ({ label: i ? String(i) : label, point }));
    const evil = C.questionHtml({ kind: 'map', prompt: 'Kde v Česku leží Brno?', choices: points('</text><img src=x onerror=alert(1)>'), answerLabel: 'Brno' }, base);
    assert.doesNotMatch(evil, /<img src=x/);
    const broken = [
        { kind: 'map', prompt: 'Kde?', choices: [{ label: 'A' }, { label: 'B', point: ['x', null] }, null, 'D'] },
        { kind: 'map', prompt: 'Kde?', choices: null },
        { kind: 'mudrlant', prompt: 'Co?', choices: ['A', null, 3, { label: 'D' }], content: { facts: 'nesmysl', clue: [null], text: 'Popis' } },
        { kind: 'mudrlant', prompt: 'Co?', choices: ['A', 'B'], content: { facts: [null, { label: 'Rok', value: 1900 }, { label: 'X', value: { a: 1 } }] } },
        { kind: 'mudrlant', prompt: 'Co?', choices: ['A', 'B'], content: 'text' },
        { prompt: null, choices: [{ label: { a: 1 } }, {}] }
    ];
    for (const question of broken) {
        for (const answered of [null, 0, -1]) {
            const html = C.questionHtml(question, { ...base, answered });
            assert.match(html, /role="dialog"|data-cq-full/, JSON.stringify(question));
            assert.doesNotMatch(html, /undefined|NaN/, JSON.stringify(question));
        }
    }
    assert.match(C.questionHtml(broken[3], base), /1900/);
});

test('čekání v bitvě: bez botů nikdo další přijít nemůže, text to neslibuje', () => {
    const view = C.viewOf(running(), evropa, 'A');
    const siege = { id: 's', territory: 'Q213', status: 'open', started_at: at(-4), join_until: at(6), ends_at: at(56), participants: [{ id: 'A', display_name: 'Jana', me: true, answered: true, flag_color: 'cervena', emblem: 'lev', seat: 0 }] };
    assert.doesNotMatch(plain(C.battleWaitHtml(view, siege, { correct: true, now: NOW })), /přidat/);
});
