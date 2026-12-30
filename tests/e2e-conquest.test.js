// Dobývání v prohlížeči s falešným Supabase v paměti (jako tests/e2e-groups.test.js): dlaždice na záložce Soupeři, rozcestník (Moje hry,
// Lobby s Rychlými hrami, Založit hru), okno Barva a znak (obsazená barva nejde), založení soukromé hry, detail lobby (kód, Chci hrát,
// začátek hry), obrazovka hry (mapa se vejde na 360×640 bez posouvání, klepnutí na území, spodní list, otázka, dobytí, opevnění,
// odražený útok, přiblížení, kronika tažení), konec hry (stupně vítězů, odměna jen jednou, přehrání), pomůcky (zásoba v rozcestníku,
// okno Pomůcky, 50/50 u otázky i v bitvě s „½“ u účastníků, Tah navíc z listu území, štítku i okna Kolo dohráno s potvrzením,
// „+1“ u tahů a záznam v kronice), Ankh vzkříšení (blok 39: okno po ztrátě všech území, výběr území na mapě, animace, štít ochrany s odpočtem,
// zašedlý útok u soupeře, kronika u obou; bez pomůcky Mimo hru; starší databáze Návrat do hry), Amerika (celé pořadí pod vysokou mapou,
// kolo v kartuši, spoje Karibiku, Grónsko a Francouzská Guyana, plynulé přiblížení: PERF=1 vypíše odstup snímků), CSP bez chyb, tmavý režim.
// SCREENSHOT_DIR=/cesta uloží snímky (dobyvani-*.png). Potřebuje Playwright (viz tests/e2e.test.js), jinak se přeskočí.
const test = require('node:test');
const assert = require('node:assert/strict');
const nav = require('./nav.js');
const Nest = require('../nest.js');
const fs = require('node:fs');
const path = require('node:path');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://geo.test';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const CONFIG = 'window.MUDRLANT_CONFIG = { supabaseUrl: "https://proj.supabase.co", supabaseAnonKey: "anon-key" };';
const SHOTS = process.env.SCREENSHOT_DIR || '';
// Jména botů ze schématu (conquest_bot_names, blok 42): v lobby a v pořadí se na 360 px nesmí zkracovat
const BOT_NAMES = (() => {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
    const body = sql.slice(sql.indexOf('function public.conquest_bot_names'), sql.indexOf('function public.conquest_bot_hash'));
    const pick = (re) => [...re.exec(body)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
    return { easy: pick(/when 'easy' then array\[([^\]]*)\]/), hard: pick(/when 'hard' then array\[([^\]]*)\]/), medium: pick(/else array\[([^\]]*)\]/) };
})();
const MAPS = Object.fromEntries(['evropa', 'cesko', 'amerika'].map(id => [id, JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `dobyvani-${id}.json`), 'utf8'))]));

const serveFile = (pathname) => {
    const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, headers: {}, body: '' };
    const headers = { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' };
    if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
    return { status: 200, headers, body: fs.readFileSync(file) };
};
const USERS = { 'tok-u1': { id: 'u-1', name: 'Jana Nováková' }, 'tok-u2': { id: 'u-2', name: 'Petr Svoboda' } };
const login = (token) => ({ 'mudrlant.auth': JSON.stringify({ access_token: token, refresh_token: 'r', expires_at: 4102444800, user: { id: USERS[token].id, email: 'x@example.com', name: USERS[token].name } }) });
const player = (id, name, avatar, extra = {}) => ({ id, display_name: name, avatar, color: 'sky', frame: null, title_pref: null, owl: null, ...extra });
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

// Falešný server Dobývání: hry, hráči, území, tahy; výsledek tahu určuje fronta force (jinak podle odpovědi)
const newDb = () => ({
    calls: [], force: [], seq: 10,
    profiles: { 'u-1': player('u-1', 'Jana Nováková', '🦊', { color: 'emerald' }), 'u-2': player('u-2', 'Petr Svoboda', '🐼'), 'u-3': player('u-3', 'Eva Mistr', '🦉') },
    games: [
        { id: uuid(1), map: 'evropa', max_players: 6, hours: 72, period: 'day', actions: 5, visibility: 'public', code: 'EVR234', preset: 'evropa-3d', status: 'lobby', created_at: '2026-11-11T08:00:00Z', players: [{ user: 'u-3', seat: 0, flag_color: 'zelena', emblem: 'drak', ready: true }] },
        { id: uuid(2), map: 'cesko', max_players: 4, hours: 12, period: 'hour', actions: 3, visibility: 'public', code: 'CES234', preset: 'cesko-12h', status: 'lobby', created_at: '2026-11-11T08:00:00Z', players: [] }
    ]
});
const HOMES = { evropa: ['Q213', 'Q20', 'Q29', 'Q41'], cesko: ['Q192697', 'Q191091', 'Q193307', 'Q46070'] };
const NOW = '2026-11-11T10:00:00Z';
// Konec ochrany po Ankhu vzkříšení (blok 39): 60 s po NOW (čas stránky stojí na NOW)
const SHIELD_UNTIL = '2026-11-11T10:01:00Z';

const backend = async (context, db) => {
    await context.route('**/config.js', route => route.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await context.route('https://proj.supabase.co/**', route => {
        const request = route.request();
        const url = new URL(request.url());
        const me = USERS[(request.headers().authorization || '').replace('Bearer ', '')];
        const json = (body, status = 200) => route.fulfill({ status, json: body });
        if (url.pathname.startsWith('/auth/')) return json({});
        if (!me) return json({ message: 'no token' }, 401);
        const body = request.postData() ? JSON.parse(request.postData()) : null;
        const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(url.pathname);
        const name = rpc ? rpc[1] : '';
        if (url.pathname === '/rest/v1/profiles') { const pid = (url.searchParams.get('id') || '').replace('eq.', ''); return json(db.profiles[pid] ? [db.profiles[pid]] : []); }
        // Přátelé (db.friends: hráč → id přátel); bez nich nikdo
        if (name === 'friends_list') return json(((db.friends || {})[me.id] || []).map(fid => ({ ...db.profiles[fid], rating: 1000, last_seen: NOW, status: 'accepted', direction: 'out', since: NOW, wins: 0, losses: 0, draws: 0 })));
        if (!name.startsWith('conquest_') && !name.startsWith('dev_conquest_') && !name.startsWith('player_items')) return json(/^(friends_list|reactions|my_groups)$/.test(name) ? [] : {});
        db.calls.push({ name, body });
        const fail = (message, status = 400) => json({ code: 'P0001', message }, status);
        // Funkce, kterou databáze nezná (PostgREST)
        const absent = () => json({ code: 'PGRST202', message: `Could not find the function public.${name} in the schema cache` }, 404);
        if (db.off && name === 'conquest_lobby') return absent();
        const find = (id) => db.games.find(g => g.id === id);
        const mapOf = (g) => MAPS[g.map];
        // Správce lobby (schéma 43): zakladatel, jinak člověk, který je v lobby nejdéle (pořadí v g.players); bot nikdy
        const adminOf = (g) => { const humans = g.players.filter(p => !p.bot && !p.user.startsWith('bot-')); return (humans.find(p => p.user === g.creator) || humans[0] || {}).user || null; };
        const players = (g) => g.players.map(p => ({ ...db.profiles[p.user], seat: p.seat, flag_color: p.flag_color, emblem: p.emblem, pattern: p.pattern || null, castle: p.castle || null, ready: p.ready, score: p.score || 0, score_at: p.score_at || null, place: p.place || null, me: p.user === me.id, bot: p.bot || null,
            admin: g.status === 'lobby' && p.user === adminOf(g), ...(db.v109 ? { quit: Boolean(p.quit), can_kick: g.status === 'lobby' && adminOf(g) === me.id && p.user !== me.id && !p.bot && !p.ready } : {}) }));
        // Pozvánky (blok 24): db.invites = [{ game, user, by, declined }]; čekající pozvané vidí jen hráči hry v lobby
        const waiting = (g) => (db.invites || []).filter(i => i.game === g.id && !i.declined && !g.players.some(p => p.user === i.user));
        const summary = (g) => ({ id: g.id, map: g.map, max_players: g.max_players, hours: g.hours, ...(g.minutes ? { minutes: g.minutes } : {}), period: g.period, actions: g.actions, visibility: g.visibility, preset: g.preset, status: g.status,
            created_at: g.created_at, started_at: g.started_at || null, ends_at: g.ends_at || null, mine: g.players.some(p => p.user === me.id), creator: g.creator === me.id, admin: g.status === 'lobby' && adminOf(g) === me.id, code: g.code, players: players(g),
            invited: g.status === 'lobby' && g.players.some(p => p.user === me.id) ? waiting(g).map(i => ({ ...db.profiles[i.user], by_me: i.by === me.id })) : null,
            xp_share: shareOf(g), ...(db.v109 ? { reward_rule: g.players.length > 2 || (g.players.length < 2 && g.max_players > 2) ? 'ok' : (g.minutes || g.hours * 60) < 20 ? 'kratka' : 'aspon20', rewards_left: left(), can_quit: g.status === 'running' && Boolean(mine(g)) && !g.territories.some(t => t.o === me.id) } : {}) });
        const mine = (g) => g.players.find(p => p.user === me.id);
        // XP s boty podle průměru jejich obtížností; db.v109 = schéma 109 (odměna s potvrzením, strop, odebrání a opuštění), db.rewardsLeft = zbývá dnes
        const shareOf = (g) => { const bots = g.players.filter(p => p.bot).map(p => ({ easy: 20, medium: 50, hard: 100 })[p.bot]); return bots.length ? Math.round(bots.reduce((a, b) => a + b, 0) / bots.length) : 100; };
        const left = () => (db.rewardsLeft ?? 3);
        // penalty: v období g.penaltyPeriod hráč kvůli ztracenému hradu o tah méně (schéma 23)
        // extra: v tomto období použitý Tah navíc (blok 30, tah druhu 'extra')
        const extraOf = (g, uid) => ((g.moves || []).some(m => m.u === uid && m.k === 'extra' && (m.n || 0) === (g.periodNo || 0)) ? 1 : 0);
        const budget = (g) => { const used = (g.moves || []).filter(m => m.u === me.id && ['attack', 'fortify'].includes(m.k) && (m.n || 0) === (g.periodNo || 0)).length
            + (g.sieges || []).filter(s => s.status === 'open' && s.participants.some(p => p.user === me.id)).length; const penalty = g.penaltyPeriod !== undefined && g.penaltyPeriod === (g.periodNo || 0) ? 1 : 0;
            const extra = extraOf(g, me.id); return { period: g.periodNo || 0, base: g.actions, regions: 0, treasures: 0, loot: 0, penalty, extra, used, total: g.actions - penalty + extra, left: Math.max(0, g.actions - penalty + extra - used), period_ends_at: '2026-11-12T10:00:00Z' }; };
        // Pomůcky (blok 30), jen s db.items = { hráč: { extra_move, fifty } }: zásoba, co jde v této hře použít
        // Ankh vzkříšení (blok 39) jen s db.revive: zásoba revive, ve hře can_revive / revive_block / revive_used
        const stock = () => (db.items ? { extra_move: 0, fifty: 0, chain_rescue: 0, ...(db.revive ? { revive: 0 } : {}), ...(db.items[me.id] || {}),
            max: { extra_move: 1, fifty: 2, chain_rescue: 1, ...(db.revive ? { revive: 3 } : {}) } } : null);
        const reviveInfo = (g, items) => {
            if (!db.revive) return {};
            const out = !g.territories.some(t => t.o === me.id);
            const block = g.status !== 'running' ? 'Hra neběží.' : !out ? 'Ankh vzkříšení jde použít, jen když ti nezbylo žádné území.' : (items.revive || 0) < 1 ? 'Ankh vzkříšení teď nemáš.' : null;
            return { can_revive: block === null, revive_block: block, revive_used: (g.moves || []).filter(m => m.u === me.id && m.k === 'revive').length };
        };
        const gameItems = (g) => {
            if (!db.items) return {};
            const items = stock();
            const extraUsed = (g.moves || []).some(m => m.u === me.id && m.k === 'extra');
            const last = Boolean(g.round && g.round.last);
            const block = g.status !== 'running' ? 'Hra neběží.' : extraUsed ? 'Tah navíc jde v jedné hře použít jen jednou.' : items.extra_move < 1 ? 'Tah navíc teď nemáš.'
                : last ? 'V posledním kole hry Tah navíc použít nejde.' : null;
            return { items: { ...items, extra_used: extraUsed, fifty_used: Boolean((g.fiftyUsed || {})[me.id]), can_extra: block === null, extra_block: block, ...reviveInfo(g, items) } };
        };
        const rescore = (g) => g.players.forEach(p => { const score = g.territories.filter(t => t.o === p.user).length + g.territories.filter(t => t.o === p.user && t.b === 'mine').length; if (score !== p.score) { p.score = score; p.score_at = NOW; } });
        const start = (g) => {
            g.status = 'running'; g.started_at = NOW; g.ends_at = '2026-11-14T10:00:00Z';
            g.territories = mapOf(g).t.map(t => ({ t: t.id, o: null, l: 0, h: false, p: false }));
            g.moves = [];
            g.players.forEach((p, i) => { const home = g.territories.find(t => t.t === HOMES[g.map][i]); home.o = p.user; home.h = true; g.moves.push({ id: db.seq++, u: p.user, k: 'home', t: home.t, r: 'home', n: 0, at: NOW }); });
            const treasure = g.territories.find(t => !t.o && t.t === (g.map === 'cesko' ? 'Q193317' : 'Q40'));
            if (treasure) treasure.p = true;
            rescore(g);
        };
        // Bitvy o území (blok 25), jen s db.battles: stav hry má sieges a version. g.sieges = [{ id, territory, started_by, question, correct, status,
        // participants: [{ user, source, answered, picked, correct, answer_ms, result, move }], winner, outcome }]; čas stojí (NOW), termíny NOW + 50 s
        const LATER = '2026-11-11T10:00:50Z';
        const siegeJson = (g, s) => {
            const t = g.territories.find(x => x.t === s.territory);
            const mineP = s.participants.find(p => p.user === me.id);
            const done = s.status === 'resolved';
            return { id: s.id, game: g.id, territory: s.territory, status: s.status, started_by: s.started_by, started_at: NOW, join_until: LATER, ends_at: LATER, defend_until: ['min5', 'min10'].includes(g.period) ? '2026-11-11T10:00:15Z' : '2026-11-11T10:00:30Z', needs_question: Boolean(s.needsQuestion), resolved_at: done ? NOW : null,
                winner: s.winner || null, outcome: s.outcome || null, mine: Boolean(mineP), answered: Boolean(mineP && mineP.answered), joined_at: mineP ? NOW : null, deadline: mineP ? LATER : null,
                can_join: !done && !mineP && (t.o !== me.id || t.b === 'tower'), can_defend: !done && !mineP && t.o === me.id && t.b === 'tower',
                participants: s.participants.map(p => { const gp = g.players.find(x => x.user === p.user); return { ...db.profiles[p.user], seat: gp.seat, flag_color: gp.flag_color, emblem: gp.emblem, source: p.source || null, defender: Boolean(p.defender), joined_at: NOW, deadline: LATER, answered: Boolean(p.answered), fifty: Boolean(p.fifty), me: p.user === me.id,
                    ...(done ? { correct: Boolean(p.correct), answer_ms: p.answered ? p.answer_ms : null, result: p.result, winner: s.winner === p.user, move: p.move } : {}) }; }) };
        };
        const siegeView = (g, s) => {
            const mineP = s.participants.find(p => p.user === me.id);
            return { ...siegeJson(g, s), now: NOW, ...(mineP ? { question: s.question, removed: mineP.fifty || null, answer: mineP.answered ? { choice: mineP.picked, correct: Boolean(mineP.correct), answer_ms: mineP.answer_ms, late: false } : null,
                correct_choice: mineP.answered || s.status === 'resolved' ? s.correct : null, result: mineP.result || null, move: mineP.move || null } : {}) };
        };
        const battles = (g) => (db.battles && g.status !== 'lobby' ? { sieges: (g.sieges || []).filter(s => s.status === 'open').map(s => siegeJson(g, s)), version: `${g.moves.length}.${g.siegeRev || 0}.${g.status}` } : {});
        // Další kolo (blok 26), jen s db.rounds: stav hry a puls mají round (g.round řídí test); db.now = čas serveru (jinak NOW)
        const rounds = (g) => (db.rounds && g.round ? { round: g.round } : {});
        const state = (g) => ({ ...summary(g), now: db.now || NOW, ...rounds(g), ...(g.status === 'lobby' ? {} : { ...gameItems(g), territories: g.territories, budget: g.status === 'running' ? budget(g) : null, moves: g.moves.slice(-150), claimed: Boolean(mine(g) && mine(g).claimed),
            history: g.status === 'finished' ? g.moves.filter(m => ['home', 'respawn', 'capture'].includes(m.r)) : null, ...battles(g),
            // Tahy všech hráčů v tomto kole (schéma 27)
            budgets: g.status === 'running' ? Object.fromEntries(g.players.map(p => { const used = g.moves.filter(m => m.u === p.user && ['attack', 'fortify'].includes(m.k) && (m.n || 0) === (g.periodNo || 0)).length; const extra = extraOf(g, p.user); return [p.user, { left: Math.max(0, g.actions + extra - used), total: g.actions + extra, extra }]; })) : null }) });
        // Vyhodnocení bitvy: vítěz = správně s nejkratším časem (dobude, nebo pobourá), ostatní fail / outrun
        const resolveSiege = (g, s) => {
            const t = g.territories.find(x => x.t === s.territory);
            const win = s.participants.filter(p => p.correct).sort((a, b) => a.answer_ms - b.answer_ms)[0] || null;
            for (const p of s.participants.filter(x => x !== win)) {
                const move = { id: db.seq++, u: p.user, k: p.defender ? 'defend' : 'attack', t: t.t, s: p.source || null, ok: Boolean(p.correct), v: p.defender ? null : t.o, n: 0, at: NOW, p: false, h: false, l: t.l, r: p.correct ? 'outrun' : 'fail', b: p.defender ? 'tower' : null };
                g.moves.push(move); p.result = move.r; p.move = move;
            }
            if (win && win.defender) {
                // Obránce odpověděl správně a nejrychleji: útok odražen, území i věž zůstávají
                const move = { id: db.seq++, u: win.user, k: 'defend', t: t.t, s: null, ok: true, v: null, n: 0, at: NOW, p: false, h: false, l: t.l, r: 'repel', b: 'tower' };
                g.moves.push(move); win.result = move.r; win.move = move;
            } else if (win) {
                const move = { id: db.seq++, u: win.user, k: 'attack', t: t.t, s: win.source || null, ok: true, v: t.o, n: 0, at: NOW, p: false, h: false, l: t.l };
                if (t.l > 0) { t.l -= 1; move.r = 'breach'; } else { move.p = t.p; move.h = t.h && Boolean(t.o); move.b = ['tower', 'mine'].includes(t.b) ? t.b : null; Object.assign(t, { o: win.user, l: 0, h: false, p: false, b: t.b === 'mine' ? 'mine' : null }); move.r = 'capture'; }
                move.l = t.l; g.moves.push(move); win.result = move.r; win.move = move;
            }
            Object.assign(s, { status: 'resolved', winner: win ? win.user : null, outcome: win ? win.result : 'fail' });
            if (t.l === 0 && t.b === 'wall') t.b = null;
            g.siegeRev = (g.siegeRev || 0) + 1;
            rescore(g);
        };
        const siegeOf = (id) => { for (const g of db.games) { const s = (g.sieges || []).find(x => x.id === id); if (s) return { g, s }; } return {}; };
        // Boti pro všechny (blok 42): správce lobby (schéma 43) přidá boty dané obtížnosti a odebere bota; jména z nabídky schématu, ve hře bez opakování
        if (name === 'conquest_add_bots') {
            const g = find(body.game);
            if (!g || adminOf(g) !== me.id) return fail('Boty může přidat a odebrat jen správce lobby: kdo hru založil, v Rychlé hře kdo je v lobby nejdéle.', 403);
            const colours = ['bila', 'nebeska', 'hneda', 'zelena', 'zluta', 'fialova', 'oranzova', 'tyrkysova', 'ruzova', 'cerna'].filter(c => !g.players.some(p => p.flag_color === c));
            const names = BOT_NAMES[body.difficulty].filter(n => !g.players.some(p => db.profiles[p.user].display_name === n));
            const count = Math.min(body.how_many, g.max_players - g.players.length);
            for (let i = 0; i < count; i++) {
                const bot = `bot-${db.seq++}`;
                db.profiles[bot] = player(bot, names[i], '🤖');
                g.players.push({ user: bot, seat: g.players.length, flag_color: colours[i], emblem: 'drak', ready: true, bot: body.difficulty });
            }
            if (g.players.length >= g.max_players) start(g);
            return json(summary(g));
        }
        if (name === 'conquest_remove_bot') {
            const g = find(body.game);
            if (!g || adminOf(g) !== me.id) return fail('Boty může přidat a odebrat jen správce lobby: kdo hru založil, v Rychlé hře kdo je v lobby nejdéle.', 403);
            g.players = g.players.filter(p => !(p.user === body.bot && p.bot));
            return json(summary(g));
        }
        // Vývojářští boti (blok 22): do lobby (chtějí hrát, plná hra začne), jejich tahy hned (každý bot dobude jedno volné území), další období
        if (name === 'dev_conquest_add_bots') {
            const g = find(body.game);
            const colours = ['bila', 'nebeska', 'hneda', 'zelena', 'zluta', 'fialova', 'oranzova', 'tyrkysova', 'ruzova', 'cerna'].filter(c => !g.players.some(p => p.flag_color === c));
            const count = Math.min(body.how_many, g.max_players - g.players.length);
            for (let i = 0; i < count; i++) {
                const bot = `bot-${db.seq++}`;
                db.profiles[bot] = player(bot, `Bot ${['Adam', 'Dana', 'Emil'][(g.players.length - 1) % 3]}`, '🤖');
                g.players.push({ user: bot, seat: g.players.length, flag_color: colours[i], emblem: 'drak', ready: true });
            }
            if (g.players.length >= g.max_players) start(g);
            return json(summary(g));
        }
        if (name === 'dev_conquest_bots_play') {
            const g = find(body.game);
            let made = 0;
            g.players.filter(p => p.user.startsWith('bot-')).forEach(p => {
                const free = g.territories.find(t => !t.o && !t.p);
                if (!free) return;
                free.o = p.user;
                g.moves.push({ id: db.seq++, u: p.user, k: 'attack', t: free.t, s: null, ok: true, r: 'capture', v: null, n: g.periodNo || 0, at: NOW, p: false, h: false, l: 0 });
                made += 1;
            });
            rescore(g);
            return json(made);
        }
        if (name === 'dev_conquest_next_period') {
            const g = find(body.game);
            g.periodNo = (g.periodNo || 0) + 1;
            if (db.loseHome) g.penaltyPeriod = g.periodNo;
            return json(state(g));
        }
        // Pomůcky (blok 30)
        if (name.startsWith('player_items') || name === 'conquest_use_extra' || name === 'conquest_use_fifty' || name === 'conquest_use_revive') {
            if (!db.items) return absent();
            const items = db.items[me.id] = { extra_move: 0, fifty: 0, chain_rescue: 0, ...(db.items[me.id] || {}) };
            if (name === 'player_items_mine') return json(stock());
            // Sezóna (5. stupeň 50/50, 12. Záchrana navíc, 15. Tah navíc), truhla a Zlatá truhla (db.chestLucky = los vyšel; Zlatá truhla
            // dává Záchranu navíc, blok 37); plná zásoba nic nepřidá
            if (name === 'player_items_claim') {
                const kind = body.source === 'season' ? (/:15$/.test(body.key) ? 'extra_move' : /:12$/.test(body.key) ? 'chain_rescue' : 'fifty') : body.source === 'gold' ? 'chain_rescue' : 'fifty';
                // Truhla se vzácným vzorem Duha (blok 38, db.chestPattern): los 100–129, tedy jen bez pomůcky
                if ((body.source === 'chest' || body.source === 'gold') && !db.chestLucky) return json({ kind, granted: false, full: false, already: false, lucky: false, ...(body.source === 'chest' && db.chestPattern ? { pattern: 'duha' } : {}), items: stock() });
                const max = kind === 'fifty' ? 2 : 1;
                if (items[kind] >= max) return json({ kind, granted: false, full: true, already: false, count: items[kind], max, items: stock() });
                items[kind] += 1;
                return json({ kind, granted: true, full: false, already: false, count: items[kind], max, ...(body.source !== 'season' ? { lucky: true } : {}), items: stock() });
            }
            const g = find(body.game);
            // Ankh vzkříšení: jen bez území a se zásobou; cíl neutrální nebo cizí neopevněné, ne domovský hrad ani chráněné; ochrana do NOW + 60 s
            if (name === 'conquest_use_revive') {
                if (!db.revive) return absent();
                const info = gameItems(g).items;
                if (!info.can_revive) return fail(info.revive_block);
                const t = g.territories.find(x => x.t === body.target);
                if (!t) return fail('Tohle území na mapě není.');
                if (t.o && t.h) return fail('Domovský hrad Ankhem vzkříšení vzít nejde. Vyber volné nebo neopevněné území.');
                if (t.o && t.l > 0) return fail('Opevněné území Ankhem vzkříšení vzít nejde. Vyber volné nebo neopevněné území.');
                if (t.o && t.s) return fail('Území je chráněné po vzkříšení ještě 60 s.');
                const victim = t.o;
                g.moves.push({ id: db.seq++, u: me.id, k: 'revive', t: t.t, s: null, ok: true, r: 'respawn', v: victim, n: g.periodNo || 0, at: NOW, p: Boolean(t.p && !victim), h: false, l: 0 });
                Object.assign(t, { o: me.id, l: 0, h: false, p: false, s: SHIELD_UNTIL });
                items.revive -= 1;
                rescore(g);
                return json({ ...state(g), used: 'revive', territory: t.t, shield_until: SHIELD_UNTIL });
            }
            if (name === 'conquest_use_extra') {
                const info = gameItems(g).items;
                if (!info.can_extra) return fail(info.extra_block);
                items.extra_move -= 1;
                g.moves.push({ id: db.seq++, u: me.id, k: 'extra', t: null, s: null, ok: true, r: 'extra', v: null, n: g.periodNo || 0, at: NOW, p: false, h: false, l: 0 });
                // Kolo už není dohrané (hráč má zase tah) a jeho „Chci další kolo“ zmizí
                if (g.round) g.round = { ...g.round, done: false, can_ready: false, ready: g.round.ready.filter(uid => uid !== me.id) };
                return json({ ...state(g), used: 'extra_move' });
            }
            if ((g.fiftyUsed || {})[me.id]) return fail('50/50 jde v jedné hře použít jen jednou.');
            if (items.fifty < 1) return fail('50/50 teď nemáš.');
            let removed = null;
            if (body.siege) {
                const { s } = siegeOf(body.siege);
                const p = s.participants.find(x => x.user === me.id);
                removed = [0, 1, 2, 3].filter(i => i !== s.correct).slice(1, 3);
                p.fifty = removed;
                g.siegeRev = (g.siegeRev || 0) + 1;
            }
            items.fifty -= 1;
            g.fiftyUsed = { ...(g.fiftyUsed || {}), [me.id]: true };
            return json({ removed, items: stock(), fifty_used: true });
        }
        if (name === 'conquest_lobby') {
            // Vzory a vzácné znaky (blok 38): db.looks = { patterns, emblems, new, stats }, bez nich starší databáze; s castles i sady hradů (blok 40)
            return json({ ...(db.v109 ? { rewards_left: left(), unclaimed: db.games.filter(g => g.status === 'finished' && mine(g) && !mine(g).claimed).map(g => g.id), kicked: (db.kicked || {})[me.id] || [] } : {}),
                ...(db.items ? { items: stock() } : {}), ...(db.looks ? { looks: db.looks } : {}), open: db.games.filter(g => g.status === 'lobby' && g.visibility === 'public').map(summary),
                mine: db.games.filter(g => mine(g) && !mine(g).quit).map(g => ({ ...summary(g), budget: g.status === 'running' ? budget(g) : null, claimed: Boolean(mine(g).claimed),
                    owners: g.territories ? Object.fromEntries(g.territories.filter(t => t.o).map(t => [t.t, g.players.find(p => p.user === t.o).seat])) : null,
                    ...(db.buildings && g.status === 'finished' ? { monument: (g.territories.find(t => t.h && g.players.some(p => p.user === t.o && p.place === 1)) || {}).t || null } : {}) })) });
        }
        if (name === 'conquest_create') {
            const g = { id: uuid(db.seq++), creator: me.id, map: body.map_id, max_players: body.players, hours: body.hours, ...(body.minutes ? { minutes: body.minutes } : {}), period: body.per, actions: body.actions_per, visibility: body.vis, code: 'NEW234', preset: null, status: 'lobby', created_at: NOW,
                players: [{ user: me.id, seat: 0, flag_color: body.colour, emblem: body.emblem_id, pattern: body.pattern_id || null, castle: body.castle_id || null, ready: false }] };
            db.games.push(g);
            // Druhý hráč se hned přidá a chce hrát
            if (db.autoJoin) g.players.push({ user: 'u-2', seat: 1, flag_color: 'cervena', emblem: 'orel', ready: true });
            return json(summary(g));
        }
        if (name === 'conquest_invite') {
            const g = find(body.game);
            if (!g || !mine(g)) return fail('Tuhle hru nehraješ.');
            if (body.friends.some(fid => !((db.friends || {})[me.id] || []).includes(fid))) return fail('Pozvat můžeš jen své přátele.');
            const fresh = body.friends.filter(fid => !g.players.some(p => p.user === fid) && !waiting(g).some(i => i.user === fid));
            if (waiting(g).length + fresh.length > g.max_players - g.players.length) return fail(`Volná místa ve hře: ${g.max_players - g.players.length - waiting(g).length}. Vyber méně přátel.`);
            db.invites = [...(db.invites || []).filter(i => !(i.game === g.id && fresh.includes(i.user))), ...fresh.map(fid => ({ game: g.id, user: fid, by: me.id, declined: false }))];
            return json(summary(g));
        }
        if (name === 'conquest_invites_mine') {
            return json((db.invites || []).filter(i => i.user === me.id && !i.declined).map(i => ({ invite: i, g: find(i.game) }))
                .filter(({ g }) => g && g.status === 'lobby' && !mine(g) && g.players.length < g.max_players)
                .map(({ invite, g }) => ({ ...summary(g), code: g.code, invited_at: NOW, invited_by: db.profiles[invite.by] })));
        }
        if (name === 'conquest_decline_invite') {
            (db.invites || []).filter(i => i.game === body.game && i.user === me.id).forEach(i => { i.declined = true; });
            return route.fulfill({ status: 204, body: '' });
        }
        if (name === 'conquest_join') {
            const g = body.join_code ? db.games.find(x => x.code === body.join_code) : find(body.game);
            if (!g) return fail('Hra s tímhle kódem není. Zkontroluj ho.');
            // Soukromá hra podle id jen s pozvánkou; přidáním pozvánka zmizí
            if (!body.join_code && g.visibility === 'private' && !(db.invites || []).some(i => i.game === g.id && i.user === me.id && !i.declined)) return fail('Hra s tímhle kódem není. Zkontroluj ho.');
            db.invites = (db.invites || []).filter(i => !(i.game === g.id && i.user === me.id));
            if (g.players.some(p => p.flag_color === body.colour)) return fail('Tuhle barvu už má jiný hráč. Vyber jinou.');
            g.players.push({ user: me.id, seat: g.players.length, flag_color: body.colour, emblem: body.emblem_id, pattern: body.pattern_id || null, castle: body.castle_id || null, ready: false });
            if (g.players.length >= g.max_players) start(g);
            return json(summary(g));
        }
        if (name === 'conquest_ready') {
            const g = find(body.game);
            mine(g).ready = body.is_ready;
            if (g.players.length >= 2 && g.players.every(p => p.ready)) start(g);
            return json(summary(g));
        }
        if (name === 'conquest_set_look') { const g = find(body.game); Object.assign(mine(g), { flag_color: body.colour, emblem: body.emblem_id, ...('pattern_id' in body ? { pattern: body.pattern_id } : {}), ...('castle_id' in body ? { castle: body.castle_id } : {}) }); return json(summary(g)); }
        if (name === 'conquest_looks_seen') { if (db.looks) db.looks = { ...db.looks, new: [] }; return route.fulfill({ status: 204, body: '' }); }
        if (name === 'conquest_leave') { const g = find(body.game); g.players = g.players.filter(p => p.user !== me.id); return route.fulfill({ status: 204, body: '' }); }
        if (name === 'conquest_state') return json(state(find(body.game)));
        if (name === 'conquest_pulse') {
            if (!db.battles && !db.rounds) return absent();
            const g = find(body.game);
            return json({ id: g.id, now: db.now || NOW, status: g.status, ends_at: g.ends_at, ...battles(g), ...rounds(g), results: (g.sieges || []).filter(s => s.status === 'resolved' && s.participants.some(p => p.user === me.id)).map(s => siegeJson(g, s)) });
        }
        if (name === 'conquest_round_ready') {
            if (!db.rounds) return absent();
            const g = find(body.game);
            if (!g.round.done && !g.round.auto) return fail('Další kolo jde chtít, až všichni dohrají své tahy.');
            if (!g.round.next_at) {
                g.round.ready = body.ready === false ? g.round.ready.filter(id => id !== me.id) : [...new Set([...g.round.ready, me.id])];
                if (g.players.every(p => g.round.ready.includes(p.user))) {
                    const next = Date.parse(db.now || NOW) + 5000;
                    g.round.next_at = new Date(next).toISOString();
                    if (g.round.auto) Object.assign(g.round, { done: true, can_ready: false });
                    // Přeskočený zbytek kola se odečte i z konce hry (schéma 28)
                    g.ends_at = new Date(Date.parse(g.ends_at) - Math.max(0, Date.parse(g.round.ends_at) - next)).toISOString();
                }
            }
            return json(g.round);
        }
        if (name === 'conquest_siege_begin') {
            const g = find(body.game);
            if (g.territories.some(x => x.t === body.target && x.s && x.o !== me.id)) return fail('Území je chráněné po vzkříšení ještě 60 s.');
            if ((g.sieges || []).some(s => s.status === 'open' && s.territory === body.target)) return fail('Na území právě probíhá bitva. Můžeš se přidat.');
            const s = { id: uuid(db.seq++), territory: body.target, started_by: me.id, question: body.question, correct: body.correct, status: 'open', participants: [{ user: me.id, source: body.source }] };
            g.sieges = [...(g.sieges || []), s];
            g.siegeRev = (g.siegeRev || 0) + 1;
            return json({ ...siegeView(g, s), budget: budget(g) });
        }
        if (name === 'conquest_siege_join') {
            const { g, s } = siegeOf(body.siege);
            if (s.status !== 'open') return fail('Bitva už skončila.');
            const defender = g.territories.some(x => x.t === s.territory && x.o === me.id && x.b === 'tower');
            if (!s.participants.some(p => p.user === me.id)) s.participants.push({ user: me.id, source: defender ? null : body.source, defender });
            g.siegeRev += 1;
            return json({ ...siegeView(g, s), budget: budget(g) });
        }
        if (name === 'conquest_siege_answer') {
            const { g, s } = siegeOf(body.siege);
            const p = s.participants.find(x => x.user === me.id);
            if (!p.answered && s.status === 'open') {
                Object.assign(p, { answered: true, picked: body.choice, correct: body.choice === s.correct, answer_ms: (db.answerMs || {})[me.id] || 4200 });
                g.siegeRev += 1;
                if (s.participants.every(x => x.answered)) resolveSiege(g, s);
            }
            const done = s.status === 'resolved';
            return json({ correct: Boolean(p.correct), status: done ? 'resolved' : 'waiting', late: false, answer_ms: p.answer_ms, correct_choice: s.correct, siege: siegeView(g, s), now: NOW, ...(done ? { move: p.move, state: state(g) } : {}) });
        }
        if (name === 'conquest_siege_status') {
            const { g, s } = siegeOf(body.siege);
            if (s.status === 'open' && s.participants.every(x => x.answered)) resolveSiege(g, s);
            return json(siegeView(g, s));
        }
        if (name === 'conquest_move') {
            const g = find(body.game);
            const t = g.territories.find(x => x.t === body.target);
            if (body.move_kind === 'attack' && t.s && t.o !== me.id) return fail('Území je chráněné po vzkříšení ještě 60 s.');
            const forced = db.force.shift();
            const correct = forced ? forced !== 'fail' : body.is_correct;
            let r = 'fail';
            const victim = t.o;
            const build = ['tower', 'mine'].includes(body.move_kind);
            const move = { id: db.seq++, u: me.id, k: build ? 'fortify' : body.move_kind, t: t.t, s: body.source, ok: correct, v: victim, n: 0, at: NOW, p: false, h: false, l: t.l, ...(db.buildings ? { b: null } : {}) };
            // Stavby (blok 41, jen s db.buildings): věž a důl na území bez stavby, opevnění mimo domov = 'wall'; dobytím věž padne, důl zůstane
            if (build) { move.b = body.move_kind; if (correct) { t.b = body.move_kind; r = 'fortify'; } }
            else if (body.move_kind === 'fortify') { if (db.buildings && !t.h) move.b = 'wall'; if (correct) { t.l += 1; r = 'fortify'; if (db.buildings && !t.h) t.b = 'wall'; } }
            else if (correct && t.l > 0) { t.l -= 1; r = 'breach'; if (db.buildings && !t.l && !t.h) { move.b = 'wall'; t.b = null; } }
            else if (correct) { move.p = t.p; move.h = t.h && Boolean(t.o); if (db.buildings) move.b = ['tower', 'mine'].includes(t.b) ? t.b : null; Object.assign(t, { o: me.id, l: 0, h: false, p: false, ...(db.buildings ? { b: t.b === 'mine' ? 'mine' : null } : {}) }); r = 'capture'; }
            move.r = r;
            move.l = t.l;
            g.moves.push(move);
            rescore(g);
            if (db.endEarly && budget(g).left === 0) {
                g.status = 'finished';
                g.ends_at = NOW;
                [...g.players].sort((a, b) => (b.score || 0) - (a.score || 0)).forEach((p, i) => { p.place = i + 1; });
            }
            return json({ ...state(g), move });
        }
        if (name === 'conquest_claim_ack') {
            if (!db.v109) return absent();
            if (db.ackFails) return json({ message: 'Bad gateway' }, 502);
            mine(find(body.game)).claimed = true;
            return route.fulfill({ status: 204, body: '' });
        }
        // Správce odebere hráče, který ještě nechce hrát; vyřazený opustí běžící hru (schéma 109)
        if (name === 'conquest_kick') {
            if (!db.v109) return absent();
            const g = find(body.game);
            const p = g.players.find(x => x.user === body.player);
            if (adminOf(g) !== me.id || !p || p.ready) return fail('Odebrat jde jen hráče, který ještě nechce hrát.');
            g.players = g.players.filter(x => x !== p);
            db.kicked = { ...(db.kicked || {}), [p.user]: [{ id: g.id, map: g.map, at: NOW }] };
            return json(summary(g));
        }
        if (name === 'conquest_quit') {
            if (!db.v109) return absent();
            mine(find(body.game)).quit = true;
            return route.fulfill({ status: 204, body: '' });
        }
        if (name === 'conquest_claim') {
            const g = find(body.game);
            const p = mine(g);
            const fresh = !p.claimed;
            if (db.v109) {
                // Stejný výsledek s klíčem až do potvrzení (conquest_claim_ack)
                const reason = db.noReward || '';
                const share = shareOf(g);
                const xp = reason ? 0 : p.place === 1 || (p.place <= 3 && p.place < g.players.length) ? Math.round([150, 100, 50][p.place - 1] * share / 100) : 0;
                if (!body.confirm) p.claimed = true;
                return json({ place: p.place, players: g.players.length, score: p.score, moves: 5, eligible: !reason, claimed_now: fresh, xp_share: share, reward: !reason, reason, xp, items: [], key: fresh ? `dobyvani|${g.id}` : null, rewards_left: left() });
            }
            if ('confirm' in body) return absent();
            p.claimed = true;
            return json({ place: p.place, players: g.players.length, score: p.score, moves: 5, eligible: true, claimed_now: fresh, ...(db.xpShare ? { xp_share: db.xpShare } : {}) });
        }
        return json({});
    });
};

// only = jen tato forma otázky tahu (window.MUDRLANT_CONQUEST_ONLY), wiki = 'article' (úvod článku s názvem položky), 'abort' (bez sítě)
// nebo 'hang' (neodpoví), images = 'abort' (obrázky z Commons nejdou)
const ARTICLE = (title) => `${title} je velmi známé místo nebo osobnost, o které se píše v učebnicích, průvodcích i novinách celého světa. ${title} patří k tomu nejznámějšímu, co území nabízí, a každý rok přibývají další knihy, filmy a výstavy. Popis pokračuje dalšími větami o historii, lidech a místech, aby byl delší než rámeček otázky na malém telefonu a posouval se uvnitř něj, ne celá stránka. Další věta přidává podrobnosti o tom, jak se o něm mluví doma i v cizině, a ještě jedna o tom, proč ho zná skoro každý.`;
const setup = async (browser, { viewport = { width: 360, height: 640 }, colorScheme = 'light', reducedMotion = 'no-preference', storage = {}, only = null, wiki = null, images = null } = {}) => {
    const context = await browser.newContext({ serviceWorkers: 'block', colorScheme, viewport, reducedMotion, deviceScaleFactor: 1 });
    await context.addInitScript(() => { window.MUDRLANT_NUMERIC_RATE = 0; });
    if (only) await context.addInitScript(value => { window.MUDRLANT_CONQUEST_ONLY = value; }, only);
    await context.addInitScript(entries => {
        if (sessionStorage.getItem('test-storage-set')) return;
        sessionStorage.setItem('test-storage-set', '1');
        Object.entries(entries).forEach(([key, value]) => (key.startsWith('session:') ? sessionStorage.setItem(key.slice(8), value) : localStorage.setItem(key, value)));
    }, { 'mudrlant.tutorial': JSON.stringify({ how: 'done' }), 'mudrlant.account': JSON.stringify('host'), 'session:mudrlant.nav': 'souperi', 'mudrlant.tips': JSON.stringify({ off: true }), ...login('tok-u1'), ...storage });
    const tab = await context.newPage();
    const log = { errors: [], csp: [] };
    tab.on('pageerror', error => log.errors.push(error.message));
    tab.on('console', message => { if (/Content Security Policy/i.test(message.text())) log.csp.push(message.text()); });
    await context.route(`${ORIGIN}/**`, route => route.fulfill(serveFile(new URL(route.request().url()).pathname)));
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === ORIGIN || url.hostname === 'proj.supabase.co') return route.fallback();
        if (url.hostname === 'cs.wikipedia.org') {
            if (wiki === 'abort') return route.abort();
            if (wiki === 'hang') return null;
            const title = url.searchParams.get('titles') || '';
            return route.fulfill({ json: { query: { pages: wiki === 'article' ? { 1: { title, extract: ARTICLE(title) } } : {} } } });
        }
        if (url.hostname === 'upload.wikimedia.org' && images === 'abort') return route.abort();
        if (/\.(png|jpe?g|webp)$/i.test(url.pathname)) return route.fulfill({ contentType: 'image/png', body: PNG });
        return route.abort();
    });
    await tab.clock.setFixedTime(new Date(NOW));
    return { context, tab, log };
};
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `dobyvani-${name}.png`) }); };
const fits = (tab) => tab.evaluate(() => {
    const content = document.getElementById('app-content');
    return { vertical: content.scrollHeight - content.clientHeight, page: document.documentElement.scrollWidth - document.documentElement.clientWidth, content: content.scrollWidth - content.clientWidth };
});
// Klepnutí na území: bod popisku (je uvnitř území) převedený na obrazovku
const tapTerritory = async (tab, id) => {
    // Mapa se na začátku tahu ještě usazuje: klepne se, až když se území 200 ms nehnulo (na pomalém stroji jinak klepnutí minulo)
    const at = () => tab.evaluate((territory) => {
        const svg = document.querySelector('[data-cq-map] svg');
        const label = svg.querySelector(`[data-label="${territory}"]`);
        const hit = svg.querySelector(`.cq-hit[data-t="${territory}"]`);
        const data = window.__cqAnchor || null;
        const ctm = svg.getScreenCTM();
        // Bod u středu území: nad výchozím místem popisku, nebo (u už ukázaného, usazeného popisku) uprostřed textu
        const x = Number(label.getAttribute('x'));
        const size = Number(label.getAttribute('font-size') || 10);
        const inside = (py) => { try { return hit.isPointInFill(new DOMPoint(x, py)); } catch (e) { return false; } };
        const y = [Number(label.getAttribute('y')) - size * 1.2, Number(label.getAttribute('y')) - size * 0.25].find(inside) ?? Number(label.getAttribute('y')) - size * 1.2;
        return { x: ctm.a * x + ctm.c * y + ctm.e, y: ctm.b * x + ctm.d * y + ctm.f, ok: Boolean(hit), data };
    }, id);
    let point = await at();
    for (let i = 0; i < 25; i += 1) {
        await tab.waitForTimeout(200);
        const next = await at();
        const still = Math.hypot(next.x - point.x, next.y - point.y) < 0.5;
        point = next;
        if (still) break;
    }
    assert.ok(point.ok);
    await tab.mouse.click(point.x, point.y);
};

// Atributy (i styl) v obsahu stránky, ve kterých je některý z kousků (adresa z Commons, název souboru – často odpověď)
const attributeLeaks = (tab, parts) => tab.evaluate((fragments) => {
    const decoded = (value) => { try { return decodeURIComponent(value); } catch (e) { return value; } };
    return [document.body, ...document.body.querySelectorAll('*')].flatMap(element => [...element.attributes]
        .filter(attribute => fragments.some(part => attribute.value.includes(part) || decoded(attribute.value).includes(part)))
        .map(attribute => `${element.tagName.toLowerCase()}[${attribute.name}]`));
}, parts);
// Šířka výřezu mapy (viewBox) a šířka po doběhnutí přiblížení (beze změny po dva snímky, bez rozpracovaného gesta)
const viewWidth = (tab) => tab.evaluate(() => document.querySelector('[data-cq-map] svg').viewBox.baseVal.width);
// (waitForFunction na Promise nečeká, proto vlastní smyčka s evaluate)
const settledWidth = async (tab) => {
    for (let i = 0; i < 100; i += 1) {
        const steady = await tab.evaluate(() => new Promise(resolve => {
            // Během přiblížení má mapa třídu cq-gesture (bez drahých efektů); hotové přiblížení ji už nemá
            const svg = () => document.querySelector('[data-cq-map] svg');
            const width = () => (svg().classList.contains('cq-gesture') ? -1 : svg().viewBox.baseVal.width);
            const first = width();
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve(first > 0 && width() === first ? first : null))));
        }));
        if (steady !== null) return steady;
    }
    throw new Error('Přiblížení mapy nedoběhlo');
};
// Popisek území: viditelný, velikost na displeji (px) a jestli je celý (bez okrajů písma) uvnitř území
const labelBox = (tab, id) => tab.evaluate((territory) => {
    const svg = document.querySelector('[data-cq-map] svg');
    const text = svg.querySelector(`[data-label="${territory}"]`);
    const hit = svg.querySelector(`.cq-hit[data-t="${territory}"]`);
    const box = text.getBBox();
    const mx = box.width * 0.04, my = box.height * 0.18;
    const corners = [[box.x + mx, box.y + my], [box.x + box.width - mx, box.y + my], [box.x + mx, box.y + box.height - my], [box.x + box.width - mx, box.y + box.height - my]];
    const vb = svg.viewBox.baseVal, rect = svg.getBoundingClientRect();
    const px = Number(text.getAttribute('font-size')) * Math.min(rect.width / vb.width, rect.height / vb.height);
    return { shown: getComputedStyle(text).display !== 'none', inside: corners.every(([x, y]) => hit.isPointInFill(new DOMPoint(x, y))), px };
}, id);

test('Dobývání', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(() => browser.close());
    const start = async (db, options = {}) => {
        const page = await setup(browser, options);
        await backend(page.context, db);
        await page.tab.goto(`${ORIGIN}/`);
        await page.tab.waitForSelector('#conquest-card', { timeout: 30000 });
        return page;
    };

    await t.test('dlaždice na záložce Soupeři, rozcestník, Lobby s Rychlými hrami, založení soukromé hry, Barva a znak, Chci hrát a začátek hry', async () => {
        const db = newDb();
        db.autoJoin = true;
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => /Najdi hru nebo založ vlastní/.test(document.getElementById('conquest-card').textContent));
        // Dlaždice Dobývání je jedna ze čtyř her záložky Soupeři (Výzvy, Dobývání, Turnaje, Karetní duel, pod nimi Skupiny); bez hry a pozvánky nic nečeká
        assert.deepEqual(await tab.$$eval('#souperi-tiles > *', tiles => tiles.map(tile => tile.id)), ['challenges-tile', 'conquest-card', 'tournaments-tile', 'duel-tile', 'groups-tile']);
        assert.equal(await tab.locator('#conquest-wait').count(), 0, 'bez hry na tahu není řádek v Čeká na tebe');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'záložka Soupeři se vejde na 360×640');
        await shot(tab, 'karta-360');
        await tab.click('#conquest-card');
        await tab.waitForSelector('#conquest-hub');
        assert.match(await tab.textContent('#status-text'), /Dobývání/);
        await tab.waitForSelector('#conquest-hub [data-cq-tab="mine"][aria-selected="true"]');
        await tab.waitForFunction(() => /Zatím nehraješ žádnou hru/.test(document.getElementById('conquest-hub').textContent));
        // Jak se hraje: okno se vejde na 360×640
        await tab.click('[data-cq="help"]');
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Jak se hraje Dobývání');
        // Pět záložek (Základy, Útok, Stavby, Body, Pomůcky), souvislé věty; každá se vejde, tlačítko Dál vede na další
        for (const [tabId, pattern] of [['zaklady', /Hra se hraje na kola[\s\S]*Chci další kolo/], ['utok', /Zaútočit můžeš jen na území[\s\S]*nejrychleji/],
            ['stavby', /palisádu, strážní věž, nebo důl[\s\S]*Bránit[\s\S]*2 body místo 1/], ['konec', /dostaneš 1 bod[\s\S]*regionů[\s\S]*Ankh vzkříšení[\s\S]*První tři místa nosí peříčka a věci do Hnízda/],
            ['pomucky', /Tah navíc ti dá[\s\S]*50\/50 odebere[\s\S]*Ankh vzkříšení se nabídne/]]) {
            await tab.waitForSelector(`[data-cq-help="${tabId}"]`);
            assert.match(await tab.textContent('[data-cq-help]'), pattern, tabId);
            const helpFit = await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return { over: box.scrollHeight - box.clientHeight, top: rect.top, bottom: rect.bottom }; });
            await shot(tab, `napoveda-${tabId}-360`);
            assert.ok(helpFit.over <= 0 && helpFit.top >= 0 && helpFit.bottom <= 640, `nápověda ${tabId} se vejde: ${JSON.stringify(helpFit)}`);
            if (tabId !== 'pomucky') await tab.click('[data-cq-help] button[data-cq-help-tab]:not([role="tab"])');
        }
        await tab.click('[data-cq-help-tab="konec"][role="tab"]');
        await tab.waitForSelector('[data-cq-help="konec"]');
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        await tab.click('[role="tab"][data-cq-tab="lobby"]');
        await tab.waitForSelector(`[data-cq-join="${uuid(1)}"]`);
        assert.equal(await tab.locator('[data-cq-join]').count(), 2);
        assert.match((await tab.textContent(`[data-cq-game="${uuid(2)}"]`)).replace(/\s+/g, ' '), /Česko\s*12 h · 3 tahy za hodinu/);
        await tab.waitForFunction(() => document.querySelectorAll('[data-cq-game] .cq-thumb path').length > 10, null, { timeout: 15000 });
        await shot(tab, 'lobby-360');
        // Založit hru: Česko, tempo Blesk ve shrnutí, pak Vlastní: kolo 1 h, hra 12 h, soukromá; barva a znak
        await tab.click('[role="tab"][data-cq-tab="create"]');
        await tab.click('[data-cq-set="map"][data-value="cesko"]');
        await tab.click('[data-cq-tempo="blesk"]');
        assert.match((await tab.textContent('[data-cq-form]')).replace(/\s+/g, ' '), /Česko\s*Blesk\s*Hra 20 min · 4 kola po 5 min\s*5 tahů za kolo/);
        await shot(tab, 'zalozit-tempo-360');
        await tab.click('[data-cq="tempo-custom"]');
        await tab.click('[data-cq-set="period"][data-value="hour"]');
        await tab.click('[data-cq-set="minutes"][data-value="720"]');
        assert.match(await tab.textContent('[data-cq-summary]'), /Hra 12 h · 12 kol po 1 h/);
        await tab.click('[data-cq-set="visibility"][data-value="private"]');
        for (let i = 0; i < 6; i++) await tab.click('[data-cq-step="players"][data-delta="1"]:not([disabled])', { timeout: 1000 }).catch(() => {});
        assert.equal(await tab.textContent('[data-cq-value="players"]'), '6', 'Česko: nejvýš 6 hráčů');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'formulář se vejde na 360×640');
        await shot(tab, 'zalozit-360');
        await tab.click('[data-cq="look"]');
        await tab.waitForSelector('[data-cq-look]');
        await tab.click('[data-cq-color="modra"]');
        await tab.click('[data-cq-look-tab="emblem"]');
        await tab.click('[data-cq-emblem="vlk"]');
        const dialogFit = await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return { over: box.scrollHeight - box.clientHeight, bottom: rect.bottom, top: rect.top }; });
        assert.ok(dialogFit.over <= 0 && dialogFit.top >= 0 && dialogFit.bottom <= 640, `okno Barva a znak se vejde: ${JSON.stringify(dialogFit)}`);
        await shot(tab, 'barva-znak-360');
        await tab.click('[data-cq="look-done"]');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        assert.match(await tab.textContent('[data-cq="look"]'), /Modrá · Vlk/);
        await tab.click('[data-cq-form] button[type="submit"]');
        await tab.waitForSelector('[data-cq-lobby-detail]');
        const create = db.calls.find(call => call.name === 'conquest_create').body;
        assert.deepEqual([create.map_id, create.players, create.hours, create.per, create.actions_per, create.vis, create.colour, create.emblem_id], ['cesko', 6, 12, 'hour', 5, 'private', 'modra', 'vlk']);
        assert.match(await tab.textContent('[data-cq-lobby-detail]'), /NEW234/);
        assert.match((await tab.textContent('[data-cq-lobby-detail]')).replace(/\s+/g, ' '), /Petr Svoboda\s*Chce hrát/);
        await shot(tab, 'lobby-detail-360');
        // Chci hrát: všichni chtějí → hra začne a otevře se mapa
        await tab.click('[data-cq="ready"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.equal(await tab.locator('.cq-hit').count(), 14);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    for (const { width, height, colorScheme } of [{ width: 360, height: 640, colorScheme: 'light' }, { width: 390, height: 780, colorScheme: 'dark' }]) {
        await t.test(`výplně území a vzácné znaky na ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): oslava nově odemčeného, okno se záložkou Výplň a zamčenými, volba se pošle a ukáže; barevná výplň jiného hráče nejde`, async () => {
            const db = newDb();
            // V otevřené Rychlé hře má Eva Mistr Duhu (barevná výplň jen jednou ve hře)
            db.games[0].players[0].pattern = 'duha';
            db.looks = { patterns: ['plameny', 'brokat', 'duha'], emblems: ['sfinga'], new: [{ kind: 'pattern', item: 'brokat', at: NOW }], stats: { games: 3, battles: 12, sea: 7, wins: 10 } };
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.click('#conquest-card');
            await tab.waitForSelector('#conquest-hub');
            // Nově odemčená výplň: oslava se vzorkem území a server ji dostane jako ohlášenou
            await tab.waitForFunction(() => /Nová výplň území/.test((document.getElementById('celebration') || {}).textContent || ''));
            assert.match(await tab.textContent('#celebration'), /Zlatý brokát\. Najdeš ji v okně Barva a znak/);
            assert.ok(await tab.locator('#celebration svg image[href="icons/vzory/brokat.webp"]').count() >= 1, 'vzorek území se vzorem');
            await tab.waitForTimeout(700);
            await shot(tab, `vzor-oslava-${width}-${colorScheme}`);
            await tab.click('#celebration');
            await tab.waitForFunction(() => !document.getElementById('celebration'));
            assert.ok(db.calls.some(call => call.name === 'conquest_looks_seen' && call.body.upto === NOW), 'ohlášeno do času odemčení');
            // Založit hru: okno Barva a znak se třemi záložkami
            await tab.click('[role="tab"][data-cq-tab="create"]');
            await tab.click('[data-cq="look"]');
            await tab.waitForSelector('[data-cq-look]');
            assert.equal(await tab.locator('[data-cq-look-tab]').count(), 3);
            const fit = () => tab.evaluate((h) => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return { over: box.scrollHeight - box.clientHeight, top: rect.top, bottom: rect.bottom, ok: rect.top >= 0 && rect.bottom <= h }; }, height);
            await tab.click('[data-cq-color="modra"]');
            await tab.click('[data-cq-look-tab="emblem"]');
            assert.equal(await tab.locator('[data-cq-rare] [data-cq-emblem]').count(), 12);
            assert.equal(await tab.locator('[data-cq-rare] [data-cq-locked]').count(), 11);
            // Zamčený: jen ukáže, jak ho získat (a postup), výběr se nezmění
            await tab.click('[data-cq-emblem="kraken"]');
            await tab.waitForFunction(() => /Kraken · Dobuď 40 území přes námořní cestu \(7\/40\)/.test(document.querySelector('[data-cq-look-info]').textContent));
            assert.equal(await tab.getAttribute('[data-cq-emblem="kraken"]', 'aria-checked'), 'false');
            await tab.click('[data-cq-emblem="sfinga"]');
            await tab.waitForSelector('[data-cq-emblem="sfinga"][aria-checked="true"]');
            let box = await fit();
            assert.ok(box.over <= 0 && box.ok, `Znak se vejde: ${JSON.stringify(box)}`);
            await shot(tab, `vzor-znaky-${width}-${colorScheme}`);
            await tab.click('[data-cq-look-tab="pattern"]');
            assert.equal(await tab.locator('[data-cq-pattern]').count(), 13);
            await tab.click('[data-cq-pattern="vlnky"]');
            await tab.waitForFunction(() => /Vlnky · Dobuď 15 území přes námořní cestu \(7\/15\)/.test(document.querySelector('[data-cq-look-info]').textContent));
            await tab.click('[data-cq-pattern="plameny"]');
            await tab.waitForSelector('[data-cq-pattern="plameny"][aria-checked="true"]');
            assert.match(await tab.textContent('[data-cq-look] .cq-ledger-title'), /Modrá · Sfinga · Plameny/);
            box = await fit();
            assert.ok(box.over <= 0 && box.ok, `Vzor se vejde: ${JSON.stringify(box)}`);
            assert.equal(await tab.locator('[data-cq-patterns] svg path[d^="M0 0H30"]').count(), 0, 'vzorky území, ne praporky');
            await shot(tab, `vzor-vzory-${width}-${colorScheme}`);
            await tab.click('[data-cq-look-tab="color"]');
            box = await fit();
            assert.ok(box.over <= 0 && box.ok, `Barva se vejde: ${JSON.stringify(box)}`);
            await shot(tab, `vzor-barvy-${width}-${colorScheme}`);
            await tab.click('[data-cq="look-done"]');
            await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
            assert.match(await tab.textContent('[data-cq="look"]'), /Modrá · Sfinga · Plameny/);
            assert.equal(await tab.locator('[data-cq="look"] svg image[href^="icons/vzory/"]').count(), 0, 'praporec bez výplně');
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'formulář se vejde');
            await tab.click('[data-cq-form] button[type="submit"]');
            await tab.waitForSelector('[data-cq-lobby-detail]');
            const create = db.calls.find(call => call.name === 'conquest_create').body;
            assert.deepEqual([create.emblem_id, create.pattern_id, create.colour], ['sfinga', 'plameny', 'modra']);
            assert.equal('castle_id' in create, false, 'databáze bez bloku 40 (looks bez castles): sada se neposílá');
            // Lobby: vlastní praporec se vzácným znakem (výplň je jen na mapě)
            assert.equal(await tab.locator('[data-cq-lobby-detail] svg image[href^="icons/vzory/"]').count(), 0);
            assert.ok(await tab.locator('[data-cq-lobby-detail] svg image[href="icons/znaky/sfinga.webp"]').count() >= 1);
            await shot(tab, `vzor-lobby-${width}-${colorScheme}`);
            // Volba se pamatuje (prefs v zařízení)
            assert.deepEqual(await tab.evaluate(() => { const p = JSON.parse(localStorage.getItem('mudrlant.conquest')); return [p.emblem, p.pattern]; }), ['sfinga', 'plameny']);
            // Přidání do Rychlé hry, kde Duhu má jiný hráč: v okně je zašedlá a nejde vybrat (z hry před začátkem vede zpět šipka)
            await tab.click('[data-cq-lobby-detail] [data-cq="hub"]');
            await tab.click('[role="tab"][data-cq-tab="lobby"]');
            await tab.click(`[data-cq-join="${uuid(1)}"]`);
            await tab.waitForSelector('[data-cq-look]');
            await tab.click('[data-cq-look-tab="pattern"]');
            await tab.waitForSelector('[data-cq-pattern="duha"][disabled][data-cq-taken="pattern"]');
            assert.match(await tab.getAttribute('[data-cq-pattern="duha"]', 'aria-label'), /Duha \(má jiný hráč\)/);
            assert.match(await tab.textContent('[data-cq-look-info]'), /Plameny|Duha už má jiný hráč/);
            await tab.click('[data-cq-pattern="duha"]', { force: true });
            assert.equal(await tab.getAttribute('[data-cq-pattern="duha"]', 'aria-checked'), 'false', 'obsazenou výplň vybrat nejde');
            await shot(tab, `vypln-obsazena-${width}-${colorScheme}`);
            await tab.keyboard.press('Escape');
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    for (const { width, height, colorScheme } of [{ width: 360, height: 640, colorScheme: 'light' }, { width: 390, height: 780, colorScheme: 'dark' }]) {
        await t.test(`sady hradů v okně Barva a znak na ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): oslava nového hradu, záložka Hrad se zamčenými a postupem, volba se pošle, pamatuje a v lobby změní`, async () => {
            const db = newDb();
            db.looks = { patterns: ['plameny'], emblems: [], castles: ['goticky'], new: [{ kind: 'castle', item: 'goticky', at: NOW }], stats: { home_fortress: 10, battles: 12, season15: 1, daily_streak: 41, boss: 3 } };
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.click('#conquest-card');
            await tab.waitForSelector('#conquest-hub');
            // Nově odemčený hrad: oslava s hradem a palisádou v barvě hráče
            await tab.waitForFunction(() => /Nový hrad do Dobývání/.test((document.getElementById('celebration') || {}).textContent || ''));
            assert.match(await tab.textContent('#celebration'), /Gotický hrad\. Najdeš ho v okně Barva a znak na záložce Hrad\./);
            assert.equal(await tab.locator('#celebration svg image[href="icons/stavby/hrad-goticky-0.webp"]').count(), 1);
            assert.equal(await tab.locator('#celebration svg image[href="icons/stavby/opevneni-goticky-1-barva.webp"]').count(), 1);
            await tab.waitForTimeout(700);
            await shot(tab, `hrad-oslava-${width}-${colorScheme}`);
            await tab.click('#celebration');
            await tab.waitForFunction(() => !document.getElementById('celebration'));
            assert.ok(db.calls.some(call => call.name === 'conquest_looks_seen' && call.body.upto === NOW), 'ohlášeno do času odemčení');
            // Založit hru: okno Barva a znak se čtyřmi záložkami, Hrad: Základní a šest sad (blok 41: Perníkový, Parostrojní, Ledový), zamčené se zámkem a postupem
            await tab.click('[role="tab"][data-cq-tab="create"]');
            await tab.click('[data-cq="look"]');
            await tab.waitForSelector('[data-cq-look]');
            assert.equal(await tab.locator('[data-cq-look-tab]').count(), 4);
            const fit = () => tab.evaluate((h) => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return { over: box.scrollHeight - box.clientHeight, top: rect.top, bottom: rect.bottom, ok: rect.top >= 0 && rect.bottom <= h }; }, height);
            await tab.click('[data-cq-color="zelena"]');
            await tab.click('[data-cq-look-tab="castle"]');
            await tab.waitForSelector('[data-cq-castles]');
            assert.equal(await tab.locator('[data-cq-castle]').count(), 7);
            assert.equal(await tab.locator('[data-cq-castle][data-cq-locked="castle"]').count(), 5);
            assert.match(await tab.textContent('[data-cq-castle="pernikovy"]'), /Perníkový hrad\s*41\/100/);
            assert.match(await tab.textContent('[data-cq-castle="parostrojni"]'), /Parostrojní pevnost\s*12\/100/);
            assert.match(await tab.textContent('[data-cq-castle="ledovy"]'), /Ledový palác\s*3\/10/);
            await tab.click('[data-cq-castle="ledovy"]');
            await tab.waitForFunction(() => /Ledový palác · Poraz Bosse týdne 10× \(3\/10\)/.test(document.querySelector('[data-cq-look-info]').textContent));
            assert.equal(await tab.locator('[data-cq-castle="pernikovy"] image[href="icons/stavby/hrad-pernikovy-0.webp"]').count(), 1);
            assert.equal(await tab.getAttribute('[data-cq-castle=""]', 'aria-checked'), 'true', 'výchozí Základní');
            assert.match(await tab.textContent('[data-cq-castle="orientalni"]'), /Orientální palác\s*12\/25/);
            // Zamčený: jen ukáže, jak ho získat (a postup), výběr se nezmění
            await tab.click('[data-cq-castle="orientalni"]');
            await tab.waitForFunction(() => /Orientální palác · Vyhraj 25 bitev o území \(12\/25\)/.test(document.querySelector('[data-cq-look-info]').textContent));
            assert.equal(await tab.getAttribute('[data-cq-castle="orientalni"]', 'aria-checked'), 'false');
            await tab.click('[data-cq-castle="japonsky"]');
            await tab.waitForFunction(() => /Japonský hrad · Sezóna Mudrlanta: 15\. stupeň ve 3 různých sezónách \(1\/3\)/.test(document.querySelector('[data-cq-look-info]').textContent));
            await tab.click('[data-cq-castle="goticky"]');
            await tab.waitForSelector('[data-cq-castle="goticky"][aria-checked="true"]');
            assert.match(await tab.textContent('[data-cq-look-info]'), /Sada Gotický hrad: domovský hrad i opevnění tvých území/);
            // Náhled nahoře: kus území a na něm gotický hrad v barvě hráče; dlaždice s obrázky v barvě hráče (vlastní filtr)
            assert.equal(await tab.locator('[data-cq-look] > div:first-child svg image[href="icons/stavby/hrad-goticky-0.webp"]').count(), 1);
            assert.equal(await tab.locator('[data-cq-castles] image.cq-tint').count(), 14);
            assert.equal(await tab.evaluate(() => [...document.querySelectorAll('[data-cq-castles] image.cq-tint')].every(img => document.querySelector(img.getAttribute('filter').slice(4, -1)))), true, 'filtr barvy existuje');
            let box = await fit();
            assert.ok(box.over <= 0 && box.ok, `Hrad se vejde: ${JSON.stringify(box)}`);
            await shot(tab, `hrad-zalozka-${width}-${colorScheme}`);
            // S výplní: náhled území ve výplni a na něm hrad
            await tab.click('[data-cq-look-tab="pattern"]');
            await tab.click('[data-cq-pattern="plameny"]');
            await tab.click('[data-cq-look-tab="castle"]');
            await tab.waitForSelector('[data-cq-castle="goticky"][aria-checked="true"]');
            assert.equal(await tab.locator('[data-cq-look] > div:first-child svg image[href="icons/vzory/plameny.webp"]').count() + await tab.locator('[data-cq-look] > div:first-child svg image[href^="blob:"]').count(), 1);
            box = await fit();
            assert.ok(box.over <= 0 && box.ok, `Hrad s výplní se vejde: ${JSON.stringify(box)}`);
            await shot(tab, `hrad-zalozka-vypln-${width}-${colorScheme}`);
            for (const tabId of ['color', 'emblem', 'pattern']) {
                await tab.click(`[data-cq-look-tab="${tabId}"]`);
                await shot(tab, `hrad-vyber-${tabId}-${width}-${colorScheme}`);
                box = await fit();
                assert.ok(box.over <= 0 && box.ok, `${tabId} se vejde i se čtyřmi záložkami: ${JSON.stringify(box)}`);
            }
            await tab.click('[data-cq="look-done"]');
            await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
            assert.match(await tab.textContent('[data-cq="look"]'), /Zelená · Lev · Plameny · Gotický hrad/);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'formulář se vejde');
            await tab.click('[data-cq-form] button[type="submit"]');
            await tab.waitForSelector('[data-cq-lobby-detail]');
            const create = db.calls.find(call => call.name === 'conquest_create').body;
            assert.deepEqual([create.colour, create.pattern_id, create.castle_id], ['zelena', 'plameny', 'goticky']);
            assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.conquest')).castle), 'goticky', 'volba se pamatuje');
            // Lobby: změna na Základní pošle castle_id null (databáze sady zná)
            await tab.click('[data-cq-lobby-detail] [data-cq="look"]');
            await tab.waitForSelector('[data-cq-look]');
            await tab.click('[data-cq-look-tab="castle"]');
            await tab.click('[data-cq-castle=""]');
            await tab.waitForSelector('[data-cq-castle=""][aria-checked="true"]');
            await tab.click('[data-cq="look-done"]');
            await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
            const setLook = () => db.calls.filter(call => call.name === 'conquest_set_look').pop();
            for (let i = 0; i < 50 && !setLook(); i++) await tab.waitForTimeout(100);
            assert.deepEqual([setLook().body.castle_id, setLook().body.pattern_id], [null, 'plameny']);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    await t.test('starší databáze bez vzorů: okno Barva a znak jen se dvěma záložkami a základními znaky, uložený vzácný znak a vzor se nepošlou', async () => {
        const db = newDb();
        const { context, tab, log } = await start(db, { storage: { 'mudrlant.conquest': JSON.stringify({ color: 'modra', emblem: 'sfinga', pattern: 'plameny', castle: 'goticky' }) } });
        await tab.click('#conquest-card');
        await tab.waitForSelector('#conquest-hub');
        await tab.waitForFunction(() => /Zatím nehraješ žádnou hru/.test(document.getElementById('conquest-hub').textContent));
        await tab.click('[role="tab"][data-cq-tab="create"]');
        assert.match(await tab.textContent('[data-cq="look"]'), /Modrá · Lev/, 'vzácný znak bez databáze nejde');
        await tab.click('[data-cq="look"]');
        await tab.waitForSelector('[data-cq-look]');
        assert.equal(await tab.locator('[data-cq-look-tab]').count(), 2);
        await tab.click('[data-cq-look-tab="emblem"]');
        assert.equal(await tab.locator('[data-cq-emblem]').count(), 24);
        await tab.click('[data-cq="look-done"]');
        await tab.click('[data-cq-form] button[type="submit"]');
        await tab.waitForSelector('[data-cq-lobby-detail]');
        const create = db.calls.find(call => call.name === 'conquest_create').body;
        assert.equal('pattern_id' in create, false);
        assert.equal('castle_id' in create, false, 'uložená sada hradů se starší databázi nepošle');
        assert.equal(create.emblem_id, 'lev');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('vývojář: boti do lobby (+1 bot, Doplnit boty), plná hra začne; ve hře Boti odehrají tahy a Další kolo; bez vývojářského režimu lišta není', async () => {
        const db = newDb();
        const { context, tab, log } = await start(db, { storage: { 'mudrlant.dev': '1' } });
        await tab.click('#conquest-card');
        await tab.waitForSelector('#conquest-hub');
        await tab.click('[role="tab"][data-cq-tab="create"]');
        await tab.click('[data-cq-set="map"][data-value="evropa"]');
        await tab.waitForSelector('[data-cq-form] button[type="submit"]');
        // Hra na dny (výchozí je Blesk s koly po 5 minutách)
        await tab.click('[data-cq-tempo="tazeni"]');
        while (Number(await tab.textContent('[data-cq-value="players"]')) > 4) await tab.click('[data-cq-step="players"][data-delta="-1"]');
        while (Number(await tab.textContent('[data-cq-value="players"]')) < 4) await tab.click('[data-cq-step="players"][data-delta="1"]');
        await tab.click('[data-cq-form] button[type="submit"]');
        await tab.waitForSelector('[data-cq-lobby-detail] [data-cq-dev]');
        assert.match(await tab.textContent('[data-cq-dev]'), /Vývojář\s*\+1 bot\s*Doplnit boty \(3\)/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'lobby s lištou vývojáře se vejde na 360×640');
        await shot(tab, 'vyvojar-lobby-360');
        await tab.click('[data-cq="dev-bot"]');
        await tab.waitForFunction(() => /Bot je ve hře a chce hrát/.test((document.getElementById('toast') || {}).textContent || ''));
        assert.match((await tab.textContent('[data-cq-lobby-detail]')).replace(/\s+/g, ' '), /Bot Adam\s*Chce hrát/);
        assert.match(await tab.textContent('[data-cq-dev]'), /Doplnit boty \(2\)/);
        await tab.click('[data-cq="dev-bots-full"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.deepEqual(db.calls.filter(call => call.name === 'dev_conquest_add_bots').map(call => call.body.how_many), [1, 2]);
        await tab.waitForSelector('#conquest-game [data-cq-dev]');
        assert.match(await tab.textContent('#conquest-game [data-cq-dev]'), /Boti odehrají tahy\s*Další kolo/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'hra s lištou vývojáře se vejde na 360×640');
        await shot(tab, 'vyvojar-hra-360');
        await tab.click('[data-cq="dev-play"]');
        await tab.waitForFunction(() => /Boti odehráli 3 tahy\./.test((document.getElementById('toast') || {}).textContent || ''));
        await tab.waitForFunction(() => /Bot/.test(document.querySelector('[data-cq-recent]').textContent));
        await tab.click('[data-cq="dev-period"]');
        await tab.waitForFunction(() => /Začal 2\. den hry\./.test((document.getElementById('toast') || {}).textContent || ''));
        assert.ok(db.calls.some(call => call.name === 'dev_conquest_next_period'));
        assert.equal(await tab.locator('[data-cq-penalty]').count(), 0, 'bez ztráty hradu bez −1');
        // Ztracený hrad: v dalším období o tah méně – toast a počítadlo s červeným −1; lišta se vejde na 360×640
        db.loseHome = true;
        await tab.click('[data-cq="dev-period"]');
        await tab.waitForFunction(() => /^Začal 3\. den hry\. Kvůli ztracenému hradu máš o tah méně\.$/.test(((document.getElementById('toast') || {}).textContent || '').trim()));
        await tab.waitForSelector('[data-cq-budget] [data-cq-penalty]');
        assert.equal((await tab.textContent('[data-cq-budget]')).replace(/\s+/g, ' ').trim(), 'Tahy 4/4−1, o 1 méně kvůli ztracenému hradu');
        assert.equal(await tab.getAttribute('[data-cq-budget]', 'title'), 'Tahy v tomto kole (o 1 méně kvůli ztracenému hradu). Klepni pro pomůcky');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'hra s −1 se vejde na 360×640');
        const bar = await tab.evaluate(() => {
            const box = (el) => el.getBoundingClientRect();
            const feed = box(document.querySelector('#conquest-game [data-cq="feed"]'));
            const chip = box(document.querySelector('[data-cq-budget]'));
            const title = document.querySelector('.cq-cartouche-title');
            return { feedRight: feed.right, chipRight: chip.right, feedLeft: feed.left, title: box(title).width, titleFull: title.scrollWidth <= title.clientWidth + 1 };
        });
        assert.ok(bar.feedRight <= 360 && bar.chipRight <= bar.feedLeft && bar.title > 40 && bar.titleFull, `lišta hry: ${JSON.stringify(bar)}`);
        await shot(tab, 'ztraceny-hrad-360');
        // Klepnutí na upozornění na útok (aplikace běží): service worker pošle push-open s kódem hry a hra se otevře rovnou
        const code = db.games.find(g => g.status === 'running').code;
        await tab.click('#conquest-game [data-cq="hub"]');
        await tab.waitForSelector('#conquest-hub');
        await tab.evaluate((value) => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'push-open', tab: '', vyzva: '', dobyvani: value, kind: 'conquest' } })), code);
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.equal(await tab.locator('#dialog-overlay').count(), 0, 'bez okna s kódem a barvou');
        // Kód cizí hry otevře okno Mám kód hry (s vyplněným kódem) jako dřív
        await tab.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'push-open', dobyvani: 'EVR234', kind: 'conquest' } })));
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Mám kód hry');
        assert.equal(await tab.inputValue('#conquest-code'), 'EVR234');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
        // Klepnutí na upozornění, když aplikace neběží: odkaz …?dobyvani=KÓD otevře rovnou hru a toast řekne, že je o tah méně
        const cold = await setup(browser, { storage: { 'mudrlant.dev': '1' } });
        await backend(cold.context, db);
        await cold.tab.goto(`${ORIGIN}/?dobyvani=${code}`);
        await cold.tab.waitForSelector('#conquest-game [data-cq-map] svg', { timeout: 30000 });
        await cold.tab.waitForFunction(() => /Kvůli ztracenému hradu máš v tomto kole o tah méně\./.test((document.getElementById('toast') || {}).textContent || ''));
        assert.equal(await cold.tab.locator('#dialog-overlay').count(), 0);
        assert.doesNotMatch(cold.tab.url(), /dobyvani=/, 'kód z adresy zmizí');
        assert.deepEqual(cold.log.errors, []);
        await cold.context.close();
        // Bez vývojářského režimu žádná lišta
        const plain = newDb();
        plain.autoJoin = true;
        const second = await start(plain);
        await second.tab.click('#conquest-card');
        await second.tab.waitForSelector('#conquest-hub');
        await second.tab.click('[role="tab"][data-cq-tab="create"]');
        await second.tab.click('[data-cq-form] button[type="submit"]');
        await second.tab.waitForSelector('[data-cq-lobby-detail]');
        assert.equal(await second.tab.locator('[data-cq-dev]').count(), 0);
        await second.context.close();
    });

    // Rozehraná hra na Evropě (já Česko, Petr Norsko)
    const running = () => {
        const db = newDb();
        const g = db.games[0];
        g.players.push({ user: 'u-1', seat: 1, flag_color: 'cervena', emblem: 'lev', ready: true });
        g.players.push({ user: 'u-2', seat: 2, flag_color: 'modra', emblem: 'orel', ready: true });
        g.players = g.players.filter(p => p.user !== 'u-3');
        g.players.forEach((p, i) => { p.seat = i; });
        g.status = 'running'; g.started_at = NOW; g.ends_at = '2026-11-14T10:00:00Z';
        g.territories = MAPS.evropa.t.map(item => ({ t: item.id, o: { Q213: 'u-1', Q214: 'u-1', Q20: 'u-2', Q183: 'u-2' }[item.id] || null, l: item.id === 'Q183' ? 2 : 0, h: ['Q213', 'Q20'].includes(item.id), p: item.id === 'Q40' }));
        g.moves = [{ id: 1, u: 'u-1', k: 'home', t: 'Q213', r: 'home', n: 0, at: NOW }, { id: 2, u: 'u-2', k: 'home', t: 'Q20', r: 'home', n: 0, at: NOW }];
        g.players.forEach(p => { p.score = g.territories.filter(x => x.o === p.user).length; p.score_at = NOW; });
        return db;
    };
    // Výplně území (blok 38): hra se třemi hráči a různými výplněmi; snímky do UZEMI_DIR (dobyvani-art/uzemi)
    const UZEMI = process.env.UZEMI_DIR || '';
    const uzemiShot = async (tab, name) => { if (UZEMI) await tab.screenshot({ path: path.join(UZEMI, `${name}.png`) }); };
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [360, 640, 'dark'], [390, 780, 'light'], [390, 780, 'dark']]) {
        await t.test(`výplň území na mapě ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): jeden vzor na hráče, šedé předbarvené (blob:), barevná s lemem, vlaječky jen barva, popisky a značky čitelné`, async () => {
            const db = running();
            const g = db.games[0];
            g.players.push({ user: 'u-3', seat: 2, flag_color: 'zelena', emblem: 'jednorozec', ready: true });
            const fills = { 'u-1': 'plameny', 'u-2': 'duha', 'u-3': 'listi' };
            g.players.forEach(p => { p.pattern = fills[p.user]; });
            g.players[0].emblem = 'sfinga';
            const owners = ['u-1', 'u-2', 'u-3', null];
            g.territories = MAPS.evropa.t.map((item, i) => ({ t: item.id, o: owners[i % 4], l: i % 9 === 0 && owners[i % 4] ? 1 : 0, h: ['Q213', 'Q20', 'Q29'].includes(item.id), p: false }));
            for (const [t, o] of [['Q213', 'u-1'], ['Q20', 'u-2'], ['Q29', 'u-3']]) Object.assign(g.territories.find(x => x.t === t), { o, h: true });
            g.players.forEach(p => { p.score = g.territories.filter(x => x.o === p.user).length; });
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
            await tab.click('#conquest-wait [data-action="conquest-play"]');
            await tab.waitForSelector('#conquest-game [data-cq-map] svg');
            // Tři hráči se vzorem = tři <pattern>; šedé (Plameny, Listí) dostanou předbarvenou dlaždici blob: (bez filtru), Duha jak je
            await tab.waitForFunction(() => [...document.querySelectorAll('[data-cq-map] pattern[id^="cq-fill-"] image')].filter(img => img.getAttribute('href').startsWith('blob:')).length === 2, null, { timeout: 10000 });
            assert.equal(await tab.locator('[data-cq-map] pattern[id^="cq-fill-"]').count(), 3);
            assert.equal(await tab.locator('[data-cq-map] filter[id^="cq-fill-"]').count(), 0, 'bez filtru po předbarvení');
            assert.equal(await tab.locator('[data-cq-map] pattern[id^="cq-fill-"] image[href="icons/vzory/duha.webp"]').count(), 1);
            const owned = g.territories.filter(x => x.o).length;
            assert.equal(await tab.locator('[data-cq-map] .cq-wash-fill').count(), owned, 'každé obsazené území ve výplni');
            assert.equal(await tab.locator('[data-cq-map] .cq-band-strong').count(), g.territories.filter(x => x.o === 'u-2').length, 'Duha s lemem v barvě hráče');
            // Vlaječky na mapě: jen barva a znak (vzácný znak ano), žádná výplň
            assert.equal(await tab.locator('[data-cq-map] .cq-marks image[href^="icons/vzory/"], [data-cq-map] .cq-marks image[href^="blob:"]:not([data-b])').count(), 0);
            assert.ok(await tab.locator('[data-cq-map] .cq-marks image[href="icons/znaky/sfinga.webp"]').count() >= 1);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            await tab.waitForTimeout(300);
            await uzemiShot(tab, `mapa-${width}x${height}-${colorScheme}`);
            // Přiblížení: vzor v měřítku mapy, popisek území nad výplní čitelný
            const map = await tab.$('[data-cq-map]');
            const rect = await map.boundingBox();
            await tab.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.55);
            await tab.mouse.wheel(0, -900);
            await tab.waitForSelector('[data-cq="zoom-reset"].flex');
            await tapTerritory(tab, 'Q183');
            await tab.waitForTimeout(400);
            const label = await labelBox(tab, 'Q183');
            assert.ok(label.shown && label.inside, `popisek Německa ${JSON.stringify(label)}`);
            await uzemiShot(tab, `priblizeni-${width}x${height}-${colorScheme}`);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, [], 'blob: dlaždice projde CSP (img-src blob:)');
            await context.close();
        });
    }

    // Sady hradů (blok 40): domov na stupni 0 a 3, Palisáda a Hradba ostatních území ve stylu sady majitele, hráč bez sady základní stavby
    for (const [width, height, colorScheme, sets] of [[360, 640, 'light', { 'u-1': 'goticky', 'u-2': 'orientalni', 'u-3': null }], [390, 780, 'dark', { 'u-1': 'japonsky', 'u-2': 'goticky', 'u-3': 'orientalni' }]]) {
        await t.test(`sady hradů na mapě ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): domov a opevnění ve stylu sady majitele, bez sady základní, stejná velikost jako základní stavby`, async () => {
            const db = running();
            const g = db.games[0];
            g.players.push({ user: 'u-3', seat: 2, flag_color: 'zelena', emblem: 'jednorozec', ready: true });
            g.players.forEach(p => { p.castle = sets[p.user]; });
            // Jana: domov stupeň 0, Palisáda, Hradba; Petr: domov Pevnost, Palisáda, Hradba; Eva: domov Hradby, Palisáda, Hradba
            const plan = { Q213: ['u-1', 0, true], Q214: ['u-1', 1], Q40: ['u-1', 2], Q183: ['u-2', 3, true], Q36: ['u-2', 1], Q28: ['u-2', 2], Q29: ['u-3', 2, true], Q142: ['u-3', 1], Q38: ['u-3', 2] };
            g.territories = MAPS.evropa.t.map(item => { const [o = null, l = 0, h = false] = plan[item.id] || []; return { t: item.id, o, l, h, p: false }; });
            g.players.forEach(p => { p.score = g.territories.filter(x => x.o === p.user).length; });
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
            await tab.click('#conquest-wait [data-action="conquest-play"]');
            await tab.waitForSelector('#conquest-game [data-cq-map] svg');
            const kind = (set, base) => (set ? `${base}-${set}` : base);
            const expected = {
                Q213: kind(sets['u-1'], 'castle'), Q214: kind(sets['u-1'], 'palisade'), Q40: kind(sets['u-1'], 'wall'),
                Q183: kind(sets['u-2'], 'castle3'), Q36: kind(sets['u-2'], 'palisade'), Q28: kind(sets['u-2'], 'wall'),
                Q29: kind(sets['u-3'], 'castle2'), Q142: kind(sets['u-3'], 'palisade'), Q38: kind(sets['u-3'], 'wall')
            };
            for (const [territory, icon] of Object.entries(expected)) {
                assert.equal(await tab.locator(`[data-mark="${territory}"] [data-icon="${icon}"]`).count(), 1, `${territory}: ${icon}`);
            }
            const files = { Q213: sets['u-1'] ? `hrad-${sets['u-1']}-0` : 'hrad-domov', Q214: sets['u-1'] ? `opevneni-${sets['u-1']}-1` : 'palisada', Q183: sets['u-2'] ? `hrad-${sets['u-2']}-3` : 'hrad-domov-3' };
            for (const [territory, file] of Object.entries(files)) {
                assert.equal(await tab.locator(`[data-mark="${territory}"] image[data-b="${file}"]`).count(), 1, file);
                // Barva majitele: vrstva s filtrem, nebo (po předbarvení v aplikaci) jeden obrázek blob:
                const tinted = await tab.evaluate(([id, name]) => Boolean(document.querySelector(`[data-mark="${id}"] image.cq-tint[data-bb="${name}"]`))
                    || document.querySelector(`[data-mark="${id}"] image[data-b="${name}"]`).getAttribute('href').startsWith('blob:'), [territory, file]);
                assert.ok(tinted, `${file}: barva majitele`);
            }
            // Všechny obrázky staveb na mapě existují
            const missing = await tab.evaluate(async () => {
                const hrefs = [...new Set([...document.querySelectorAll('[data-cq-map] .cq-marks image')].map(img => img.getAttribute('href')).filter(href => href.startsWith('icons/stavby/')))];
                const results = await Promise.all(hrefs.map(href => fetch(href).then(r => (r.ok ? null : href), () => href)));
                return results.filter(Boolean);
            });
            assert.deepEqual(missing, []);
            // Stejná velikost jako základní stavba téhož stupně (měřítko ikony na mapě: domov 1,62 / 1,7 / 1,78, Palisáda 1,16, Hradba 1,18 × 22/24)
            const scales = await tab.evaluate(() => Object.fromEntries(['Q213', 'Q214', 'Q40', 'Q183', 'Q29'].map(id => [id,
                Number(/scale\(([\d.]+)\)/.exec(document.querySelector(`[data-mark="${id}"] .cq-icon`).getAttribute('transform'))[1])])));
            // (nízká japonská hradba je o kus větší: 1,36)
            assert.deepEqual(scales, { Q213: 1.485, Q214: 1.063, Q40: sets['u-1'] === 'japonsky' ? 1.247 : 1.082, Q183: 1.632, Q29: 1.558 });
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            await tab.waitForTimeout(300);
            await shot(tab, `hrady-mapa-${width}-${colorScheme}`);
            // Přiblížení na střed Evropy: stavby čitelné
            const target = await tab.locator('[data-mark="Q213"]').boundingBox();
            await tab.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
            await tab.mouse.wheel(0, -900);
            await tab.waitForSelector('[data-cq="zoom-reset"].flex');
            await settledWidth(tab);
            await tab.waitForTimeout(300);
            await shot(tab, `hrady-priblizeni-${width}-${colorScheme}`);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        await t.test(`hra ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): mapa bez posouvání, útok s otázkou a dobytím, pobourání hradby, opevnění, odražený útok, přiblížení, kronika`, async () => {
            const db = running();
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
            await tab.click('#conquest-wait [data-action="conquest-play"]');
            await tab.waitForSelector('#conquest-game [data-cq-map] svg');
            await tab.waitForTimeout(200);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'obrazovka hry se vejde bez posouvání');
            const box = await tab.evaluate(() => { const map = document.querySelector('[data-cq-wrap]').getBoundingClientRect(); return { height: map.height, width: map.width }; });
            assert.ok(box.height > 200 && box.width > 300, JSON.stringify(box));
            assert.equal(await tab.locator('.cq-hit').count(), 41);
            assert.ok(await tab.locator('[data-pin="Q213"]').count() === 1 && await tab.locator('[data-mark="Q183"] [data-icon="wall"]').count() === 1);
            await shot(tab, `hra-${width}-${colorScheme}`);
            // Útok na Rakousko (neutrální s pokladem): list, otázka, dobytí
            await tapTerritory(tab, 'Q40');
            await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
            assert.match(await tab.textContent('[data-cq-sheet]'), /Rakousko[\s\S]*Neutrální území[\s\S]*Poklad: \+1 tah/);
            assert.equal(await tab.locator('[data-cq-source]').count(), 0, 'odkud útok vede, se nevybírá (na výsledek vliv nemá)');
            assert.match(await tab.textContent('[data-cq-sheet] [data-cq-region]'), /^Region Střední Evropa · /);
            // Název území uprostřed území a celý uvnitř (7–18 px): Rakousko se na celé mapě do 7 px nevejde, mapa se po klepnutí přiblíží
            await settledWidth(tab);
            assert.ok(await viewWidth(tab) < 1000, 'mapa se kvůli názvu přiblížila');
            await shot(tab, `list-${width}-${colorScheme}`);
            const label = await labelBox(tab, 'Q40');
            assert.ok(label.shown && label.px >= 6.8 && label.px <= 18.1, JSON.stringify(label));
            assert.ok(label.inside, `název Rakouska je celý uvnitř území ${JSON.stringify(label)}`);
            db.force.push('capture');
            await tab.click('[data-cq-sheet] [data-cq="attack"]');
            await tab.waitForSelector('[data-cq-answer]', { timeout: 30000 });
            assert.equal(await tab.locator('[data-cq-answer]').count(), 4);
            assert.ok(await tab.locator('[data-cq-arrow]').count() === 1, 'šipka útoku');
            await shot(tab, `otazka-${width}-${colorScheme}`);
            await tab.click('[data-cq-answer="0"]');
            await tab.waitForFunction(() => document.querySelector('[data-wash="Q40"]'), null, { timeout: 15000 });
            await tab.waitForSelector('[data-cq-banner] .cq-banner');
            assert.match(await tab.textContent('[data-cq-banner]'), /Poklad/);
            assert.match(await tab.textContent('[data-cq-budget]'), /4\/5/);
            assert.ok(await tab.locator('[data-pin="Q40"].cq-pin-drop').count() === 1, 'vlaječka se zapíchne');
            await shot(tab, `dobyto-${width}-${colorScheme}`);
            const move = db.calls.filter(call => call.name === 'conquest_move').pop().body;
            assert.equal(move.target, 'Q40');
            assert.equal(move.move_kind, 'attack');
            assert.ok(['Q213', 'Q214'].includes(move.source));
            // Pobourání hradby v Německu
            await tapTerritory(tab, 'Q183');
            await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
            assert.match(await tab.textContent('[data-cq-sheet]'), /Hradba[\s\S]*pobourá/);
            db.force.push('capture');
            await tab.click('[data-cq-sheet] [data-cq="attack"]');
            await tab.waitForSelector('[data-cq-answer]');
            await tab.click('[data-cq-answer="1"]');
            await tab.waitForFunction(() => /pobořena/.test((document.querySelector('[data-cq-banner]') || {}).textContent || ''), null, { timeout: 15000 });
            assert.ok(await tab.locator('[data-mark="Q183"] [data-icon="palisade"]').count() === 1, 'zbyla palisáda');
            // Opevnění domova (Česko)
            await tapTerritory(tab, 'Q213');
            await tab.waitForSelector('[data-cq-sheet] [data-cq="fortify"]');
            assert.match(await tab.textContent('[data-cq-sheet] [data-cq="fortify"]'), /Opevnit na Palisádu/);
            db.force.push('fortify');
            await tab.click('[data-cq-sheet] [data-cq="fortify"]');
            await tab.waitForSelector('[data-cq-answer]');
            await tab.click('[data-cq-answer="2"]');
            await tab.waitForFunction(() => document.querySelector('[data-mark="Q213"] .cq-rise'), null, { timeout: 15000 });
            // Odražený útok na Německo (Petrova palisáda)
            await tapTerritory(tab, 'Q183');
            await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
            db.force.push('fail');
            await tab.click('[data-cq-sheet] [data-cq="attack"]');
            await tab.waitForSelector('[data-cq-answer]');
            await tab.click('[data-cq-answer="3"]');
            await tab.waitForFunction(() => /Útok odražen/.test((document.querySelector('[data-cq-banner]') || {}).textContent || ''), null, { timeout: 15000 });
            assert.match(await tab.textContent('[data-cq-budget]'), /1\/5/);
            // Pořadí ukazuje tahy každého hráče, kronika jméno a za ním praporec
            assert.match((await tab.textContent('[data-cq-players]')).replace(/\s+/g, ' '), /Ty[^]*1\/5[^]*Petr Svoboda[^]*5\/5/);
            assert.equal(await tab.locator('[data-cq-players] .cq-moves').count(), 2);
            // Přiblížení kolečkem a zpět na celou mapu
            const map = await tab.$('[data-cq-map]');
            const rect = await map.boundingBox();
            await tab.mouse.move(rect.x + rect.width * 0.55, rect.y + rect.height * 0.6);
            await tab.mouse.wheel(0, -900);
            await tab.waitForSelector('[data-cq="zoom-reset"].flex');
            // Kolečko chodí po kouscích: počkat, až se výřez zapíše naposledy
            await tab.waitForTimeout(250);
            await settledWidth(tab);
            // Po přiblížení je Rakousko na displeji velké: název je větší a celý uvnitř území
            await tapTerritory(tab, 'Q40');
            await tab.waitForTimeout(300);
            const zoomed = await labelBox(tab, 'Q40');
            assert.ok(zoomed.shown && zoomed.inside && zoomed.px > label.px, `přiblížené Rakousko ${JSON.stringify(zoomed)} (celá mapa ${JSON.stringify(label)})`);
            await shot(tab, `priblizeni-${width}-${colorScheme}`);
            if (await tab.locator('[data-cq-sheet] [data-cq="sheet-close"]').count()) await tab.click('[data-cq-sheet] [data-cq="sheet-close"]');
            await tab.click('[data-cq="zoom-reset"]');
            await tab.waitForSelector('[data-cq="zoom-reset"].hidden', { state: 'attached' });
            // Malé území: název Lucemburska se na celé mapě nevejde ani v 7 px. Po klepnutí se mapa plynule přiblíží jen tolik, aby byl
            // celý uvnitř území (asi 7 px), se středem nad spodním listem; víc přiblížená mapa se neoddálí a kolečko hráče má přednost
            const fullWidth = await viewWidth(tab);
            await tapTerritory(tab, 'Q32');
            await tab.waitForSelector('[data-cq-sheet] [data-cq="sheet-close"]');
            assert.match(await tab.textContent('[data-cq-sheet]'), /Lucembursko/);
            const fitted = await settledWidth(tab);
            assert.ok(fitted < fullWidth / 10, `mapa se přiblížila (výřez ${fitted.toFixed(1)} z ${fullWidth})`);
            assert.ok(fitted >= fullWidth / 20 - 0.01, 'nejvýš MAX_ZOOM');
            const tiny = await labelBox(tab, 'Q32');
            assert.ok(tiny.shown && tiny.inside, `název Lucemburska je celý uvnitř území ${JSON.stringify(tiny)}`);
            assert.ok(tiny.px >= 6.9 && tiny.px <= 7.6, `jen tolik přiblížení, kolik je potřeba: ${tiny.px.toFixed(2)} px`);
            assert.equal(await tab.locator('[data-cq="zoom-reset"].flex').count(), 1, 'tlačítko Celá mapa');
            const placed = await tab.evaluate(() => {
                const label = document.querySelector('[data-label="Q32"]').getBoundingClientRect();
                const map = document.querySelector('[data-cq-wrap]').getBoundingClientRect();
                const sheet = document.querySelector('[data-cq-sheet]').getBoundingClientRect();
                return { inMap: label.left >= map.left && label.right <= map.right && label.top >= map.top, aboveSheet: label.bottom <= Math.min(map.bottom, sheet.top) };
            });
            assert.deepEqual(placed, { inMap: true, aboveSheet: true }, 'název je vidět nad spodním listem');
            await shot(tab, `male-uzemi-${width}-${colorScheme}`);
            // Hráč oddálí kolečkem: mapa zůstane oddálená (přiblížení se neopakuje ani nepokračuje)
            const center = await tab.evaluate(() => { const box = document.querySelector('[data-label="Q32"]').getBoundingClientRect(); return { x: box.left + box.width / 2, y: box.top + box.height / 2 }; });
            await tab.mouse.move(center.x, center.y);
            await tab.mouse.wheel(0, 300);
            const out = await settledWidth(tab);
            assert.ok(out > fitted * 1.3, `kolečko oddálilo (${out.toFixed(1)} > ${fitted.toFixed(1)})`);
            await tab.waitForTimeout(500);
            assert.equal(await viewWidth(tab), out, 'automatické přiblížení se nevrací');
            // Víc přiblížená mapa (kolečkem na maximum) se klepnutím na malé území neoddálí
            await tab.mouse.wheel(0, -3000);
            const deepest = await settledWidth(tab);
            await tapTerritory(tab, 'Q32');
            await tab.waitForTimeout(600);
            assert.ok(Math.abs(await viewWidth(tab) - deepest) < 0.01, 'klepnutí neoddálí');
            await shot(tab, `male-uzemi-max-${width}-${colorScheme}`);
            await tab.click('[data-cq-sheet] [data-cq="sheet-close"]');
            await tab.click('[data-cq="zoom-reset"]');
            await tab.waitForSelector('[data-cq="zoom-reset"].hidden', { state: 'attached' });
            // Kronika tažení
            await tab.click('#conquest-game button[aria-label="Kronika tažení"]');
            await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || {}).dataset && document.getElementById('dialog-overlay').dataset.title === 'Kronika tažení');
            const feed = (await tab.textContent('#dialog-overlay')).replace(/\s+/g, ' ');
            assert.match(feed, /Německo: Útok odražen ty · dosud Petr Svoboda/);
            assert.match(feed, /Rakousko: Dobyto ty · 11\. 11\./);
            assert.match(feed, /Česko: Opevněno na Palisádu/);
            assert.match(feed, /Německo: Hradba pobořena/);
            assert.match(feed, /Rakousko: Dobyto/);
            assert.match(feed, /Rakousko: Poklad nalezen/);
            await shot(tab, `kronika-${width}-${colorScheme}`);
            await tab.keyboard.press('Escape');
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            // Kronika pod mapou: aspoň tři celé události i na 360×640 (na nízkém displeji je událost na jednom řádku a mapa ustoupí)
            const visibleEvents = await tab.evaluate(() => {
                const card = document.querySelector('[data-cq-recent] .cq-feed-list').getBoundingClientRect();
                return [...document.querySelectorAll('[data-cq-recent] .cq-feed-row')].filter(row => { const box = row.getBoundingClientRect(); return box.height > 0 && box.bottom <= card.bottom + 0.5; }).length;
            });
            assert.ok(visibleEvents >= 3, `vidět ${visibleEvents} událostí kroniky`);
            await shot(tab, `kronika-pod-mapou-${width}-${colorScheme}`);
            // Zpět z mapy na Moje hry
            await tab.click('#conquest-game [data-cq="hub"]');
            await tab.waitForSelector('#conquest-hub [data-cq-play]');
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    // Bitvy o území (blok 25): stejný server s db.battles (puls, obléhání, přidání, odpověď, stav bitvy)
    await t.test('bitva o území, útočník na 360×640: odpočet, „Do bitvy vstupuje…“, čekání na ostatní, pomalejší správná odpověď prohrává', async () => {
        const db = running();
        db.battles = true;
        db.answerMs = { 'u-1': 4200, 'u-2': 2100 };
        const g = db.games[0];
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        await tapTerritory(tab, 'Q40');
        await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
        assert.match(await tab.textContent('[data-cq-sheet]'), /Na odpověď máš 60 s\. Kdo s územím sousedí, může se k bitvě přidat/);
        await tab.click('[data-cq-sheet] [data-cq="attack"]');
        await tab.waitForSelector('[data-cq-answer]', { timeout: 30000 });
        const begin = db.calls.find(call => call.name === 'conquest_siege_begin').body;
        assert.equal(begin.target, 'Q40');
        assert.ok(Number.isInteger(begin.correct) && !/"correct"/.test(JSON.stringify(begin.question)), 'správná odpověď jde zvlášť, ne v otázce');
        assert.equal(await tab.textContent('[data-cq-timer-text]'), '0:50');
        assert.match(await tab.textContent('[data-cq-sheet]'), /Bitva o Rakousko/);
        assert.match(await tab.textContent('[data-cq-budget]'), /4\/5/, 'tah je rezervovaný');
        // Petr se přidá: během otázky vyskočí zpráva a jeho praporek přibude mezi účastníky
        const siege = g.sieges[0];
        siege.participants.push({ user: 'u-2', source: 'Q183' });
        g.siegeRev += 1;
        await tab.waitForSelector('[data-cq-joined] .cq-joined', { timeout: 10000 });
        assert.match(await tab.textContent('[data-cq-joined]'), /Do bitvy vstupuje Petr Svoboda!/);
        assert.match(await tab.textContent('[data-cq-fighters]'), /ty[\s\S]*Petr Svoboda/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await shot(tab, 'bitva-otazka-360');
        // Odpovím správně, Petr ještě přemýšlí: čekání s odpočtem
        await tab.click(`[data-cq-answer="${begin.correct}"]`);
        await tab.waitForSelector('[data-cq-wait]');
        assert.ok(await tab.evaluate(() => document.querySelector('[data-cq-wait]').getBoundingClientRect().bottom <= window.innerHeight), 'čekání je celé vidět');
        assert.match((await tab.textContent('[data-cq-wait]')).replace(/\s+/g, ' '), /Čeká se na ostatní[\s\S]*ty\s*správně · 4,2 s[\s\S]*Petr Svoboda\s*přemýšlí · 0:50[\s\S]*Teď rozhoduje čas/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(400);
        await shot(tab, 'bitva-cekani-360');
        // Petr odpoví správně rychleji: území je jeho, můj tah propadl
        Object.assign(siege.participants[1], { answered: true, picked: siege.correct, correct: true, answer_ms: 2100 });
        await tab.waitForFunction(() => /Správně, ale rychlejší odpověď: Petr Svoboda\. Tah propadl\./.test((document.querySelector('[data-cq-banner]') || {}).textContent || ''), null, { timeout: 15000 });
        await tab.waitForSelector('[data-cq-sheet] [aria-label="Výsledek bitvy"]', { timeout: 15000 });
        assert.match((await tab.textContent('[data-cq-sheet]')).replace(/\s+/g, ' '), /Rakousko\s*Vyhrává Petr Svoboda a získává území\.[\s\S]*Petr Svoboda\s*vítězství · 2,1 s[\s\S]*ty\s*správně, pomaleji · 4,2 s/);
        assert.equal(g.territories.find(x => x.t === 'Q40').o, 'u-2');
        assert.match(await tab.textContent('[data-cq-budget]'), /4\/5/);
        assert.equal(await tab.locator('.cq-siege-zone').count(), 0, 'po bitvě už území obléhané není');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(400);
        await shot(tab, 'bitva-vysledek-360');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('bitva o území, kdo se přidá, na 390×780 (tmavý režim): obléhání na mapě a štítek, okno bitvy s varováním, Přidat se, stejná otázka, vítězství', async () => {
        const db = running();
        db.battles = true;
        db.answerMs = { 'u-2': 3100 };
        const g = db.games[0];
        const question = { kind: 'text', family: 'capital', prompt: 'Které město je hlavním městem tohoto státu?', difficulty: 1, choices: ['Vídeň', 'Štýrský Hradec', 'Linec', 'Salcburk'].map(label => ({ label })) };
        g.sieges = [{ id: uuid(77), territory: 'Q40', started_by: 'u-1', question, correct: 0, status: 'open', participants: [{ user: 'u-1', source: 'Q213' }] }];
        g.siegeRev = 1;
        const { context, tab, log } = await start(db, { viewport: { width: 390, height: 780 }, colorScheme: 'dark', storage: login('tok-u2') });
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.equal(await tab.locator('[data-siege-zone="Q40"]').count(), 1, 'obléhané území má rudý lem');
        assert.equal(await tab.locator('[data-mark="Q40"] .cq-siege-badge').count(), 1, 'pečeť se zkříženými meči');
        await tab.waitForSelector('[data-cq-siege-open="Q40"]');
        assert.match(await tab.textContent('[data-cq-siege-open="Q40"]'), /Bitva o Rakousko\s*0:50/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await shot(tab, 'bitva-mapa-390-dark');
        await tab.click('[data-cq-siege-open="Q40"]');
        await tab.waitForSelector('[data-cq-sheet] [data-cq="siege-join"]');
        assert.match((await tab.textContent('[data-cq-sheet]')).replace(/\s+/g, ' '), /Probíhá bitva\s*přidat se: 0:50[\s\S]*Jana Nováková[\s\S]*Riskantní: [\s\S]*nezíská nic a tah ztratí\.[\s\S]*Přidat se do bitvy/);
        assert.equal(await tab.locator('[data-cq-sheet] [data-cq="attack"]').count(), 0, 'zaútočit jinak než přidáním nejde');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(400);
        await shot(tab, 'bitva-pridat-390-dark');
        await tab.click('[data-cq-sheet] [data-cq="siege-join"]');
        await tab.waitForSelector('[data-cq-answer]');
        const join = db.calls.filter(call => call.name === 'conquest_siege_join').pop().body;
        assert.deepEqual([join.siege, join.source], [uuid(77), 'Q183']);
        assert.match(await tab.textContent('[data-cq-sheet]'), /Bitva o Rakousko[\s\S]*Které město je hlavním městem tohoto státu\?[\s\S]*Vídeň/);
        assert.match(await tab.textContent('[data-cq-budget]'), /4\/5/);
        await shot(tab, 'bitva-otazka-390-dark');
        await tab.click('[data-cq-answer="0"]');
        await tab.waitForSelector('[data-cq-wait]');
        assert.match(await tab.textContent('[data-cq-sheet]'), /Tvoje odpověď: Vídeň/, 'při čekání jen moje odpověď (vejde se i seznam účastníků)');
        assert.equal(await tab.locator('[data-cq-answer]').count(), 0);
        // Jana odpoví špatně: vyhrávám, území s pokladem je moje
        Object.assign(g.sieges[0].participants[0], { answered: true, picked: 2, correct: false, answer_ms: 5000 });
        await tab.waitForSelector('[data-cq-sheet] [aria-label="Výsledek bitvy"]', { timeout: 15000 });
        assert.match((await tab.textContent('[data-cq-sheet]')).replace(/\s+/g, ' '), /Vyhráváš a území je tvoje\.[\s\S]*ty\s*vítězství · 3,1 s[\s\S]*Jana Nováková\s*špatně/);
        assert.equal(g.territories.find(x => x.t === 'Q40').o, 'u-2');
        assert.ok(await tab.locator('[data-wash="Q40"]').count() === 1);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(400);
        await shot(tab, 'bitva-vitezstvi-390-dark');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Otázka Mudrlanta přes celou obrazovku hry: vejde se (stránka ani obrazovka hry se neposouvá, popis se posouvá ve svém rámečku)
    const fullFits = (tab, height) => tab.evaluate((h) => {
        const full = document.querySelector('[data-cq-full]');
        const rect = full.getBoundingClientRect();
        const answers = [...full.querySelectorAll('[data-cq-answer]')].map(button => button.getBoundingClientRect());
        const game = document.getElementById('conquest-game');
        return { top: rect.top >= 0, bottom: rect.bottom <= h + 0.5, answers: answers.every(box => box.bottom <= rect.bottom + 0.5 && box.height >= 40), over: full.scrollHeight - full.clientHeight, game: game.scrollHeight - game.clientHeight };
    }, height);
    const openRunning = async (options) => {
        const db = running();
        const page = await start(db, options);
        await page.tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await page.tab.click('#conquest-wait [data-action="conquest-play"]');
        await page.tab.waitForSelector('#conquest-game [data-cq-map] svg');
        return { db, ...page };
    };
    const attackWith = async (tab, db, territory, form) => {
        if (form) await tab.evaluate((value) => { window.MUDRLANT_CONQUEST_ONLY = value; }, form);
        await tapTerritory(tab, territory);
        await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
        db.force.push('capture');
        await tab.click('[data-cq-sheet] [data-cq="attack"]');
    };
    // Území, kde Mudrlant opravdu složí otázku přes celou obrazovku v dané formě. Otázka se chystá už při otevření listu území
    // (conquest-ui prepare), takže se kandidáti zkoušejí bez tahu a zaútočí se na první s plnou otázkou. Kterou položku území dostane,
    // určují data témat: od 23. 11. 2026 (národní parky v Zeměpisu) padne u Rakouska národní park, jehož nesprávné možnosti nejdou
    // rozlišit, a přijde místní otázka. Vrací { territory, right } (right = index správné možnosti)
    const fullAttack = async (tab, db, form, candidates) => {
        await tab.evaluate(() => {
            const C = window.MudrlantConquest;
            if (C.testProbe) return;
            const orig = C.prepareQuestion;
            C.prepareQuestion = (opts) => orig(opts).then((question) => {
                window.cqProbe = { form: question && question.content ? question.form : null, right: question ? question.choices.findIndex(choice => choice && choice.correct === true) : -1 };
                return question;
            });
            C.testProbe = true;
        });
        for (const territory of candidates) {
            await tab.evaluate((value) => { window.MUDRLANT_CONQUEST_ONLY = value; window.cqProbe = null; }, form);
            await tapTerritory(tab, territory);
            await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
            await tab.waitForFunction(() => window.cqProbe, null, { timeout: 20000 });
            const probe = await tab.evaluate(() => window.cqProbe);
            if (probe.form === form) {
                db.force.push('capture');
                await tab.click('[data-cq-sheet] [data-cq="attack"]');
                return { territory, right: probe.right };
            }
            await tab.click('[data-cq-sheet] [data-cq="sheet-close"]');
            await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]', { state: 'detached' });
        }
        throw new Error(`žádné z území ${candidates.join(', ')} nemá otázku Mudrlanta ve formě ${form}`);
    };
    // Odpověď a konec tahu (dobytí: vlaječka se zapíchne, další klepnutí na mapu už jde)
    const answerCapture = async (tab, index, territory) => {
        await tab.click(`[data-cq-answer="${index}"]`);
        await tab.waitForSelector(`[data-pin="${territory}"].cq-pin-drop`, { timeout: 15000 });
        await tab.waitForSelector('[data-cq-banner] .cq-banner');
    };
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        await t.test(`otázka Mudrlanta ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): popis se zakrytým názvem, fakta a obrázek přes celou obrazovku hry, záhlaví „Útok na…“, vejde se bez posouvání, odpověď`, async () => {
            const { db, context, tab, log } = await openRunning({ viewport: { width, height }, colorScheme, only: 'text', wiki: 'article' });
            // Popis, fakta a obrázek na sousedech Česka a Slovenska (neutrální, bez opevnění): území s plnou otázkou v dané formě
            const near = ['Q40', 'Q36', 'Q28', 'Q212'];
            const names = { Q40: 'Rakousko', Q36: 'Polsko', Q28: 'Maďarsko', Q212: 'Ukrajinu' };
            const text = await fullAttack(tab, db, 'text', near);
            await tab.waitForSelector('[data-cq-full] [data-cq-qtext]', { timeout: 20000 });
            assert.equal((await tab.textContent('[data-cq-full] h2')).trim(), `Útok na ${names[text.territory]}`);
            assert.equal(await tab.locator('[data-cq-full] [aria-label="Obtížnost 1 ze 3"]').count(), 1, 'hvězdy obtížnosti');
            assert.match(await tab.textContent('[data-cq-full] [data-cq-qtext]'), /„\[\*\*\*\] je velmi známé místo nebo osobnost/);
            assert.doesNotMatch(await tab.textContent('[data-cq-full] [data-cq-qtext]'), /[^\]] je velmi známé/, 'název je zakrytý');
            assert.equal(await tab.locator('[data-cq-full] [data-cq-answer]').count(), 4);
            assert.match(await tab.textContent('[data-cq-full] p'), /\?$/);
            // Po vyjetí listu (animace cq-sheet-in)
            await tab.waitForTimeout(400);
            await shot(tab, `mudrlant-popis-${width}-${colorScheme}`);
            assert.deepEqual(await fullFits(tab, height), { top: true, bottom: true, answers: true, over: 0, game: 0 }, 'popis se vejde');
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'stránka se neposouvá');
            const scroll = await tab.evaluate(() => { const box = document.querySelector('[data-cq-qtext]'); return getComputedStyle(box).overflowY; });
            assert.equal(scroll, 'auto', 'popis se posouvá ve svém rámečku');
            await answerCapture(tab, 0, text.territory);
            assert.equal(await tab.locator('[data-cq-full]').count(), 0, 'po odpovědi zpět na mapu');
            assert.equal(await tab.evaluate(() => document.querySelector('[data-cq-sheet]').classList.contains('top-0')), false);
            // Fakta
            const facts = await fullAttack(tab, db, 'facts', near.filter(id => id !== text.territory));
            await tab.waitForSelector('[data-cq-full] dl', { timeout: 20000 });
            assert.ok(await tab.locator('[data-cq-full] .cq-fact').count() >= 2, 'aspoň dvě fakta');
            assert.equal((await tab.textContent('[data-cq-full] h2')).trim(), `Útok na ${names[facts.territory]}`);
            await tab.waitForTimeout(400);
            await shot(tab, `mudrlant-fakta-${width}-${colorScheme}`);
            assert.deepEqual(await fullFits(tab, height), { top: true, bottom: true, answers: true, over: 0, game: 0 }, 'fakta se vejdou');
            await answerCapture(tab, 1, facts.territory);
            // Obrázek
            const photo = await fullAttack(tab, db, 'photo', near.filter(id => id !== text.territory && id !== facts.territory));
            await tab.waitForSelector('[data-cq-full] .cq-qimg img[src]', { timeout: 20000 });
            // Obrázek je blob: – adresa z Commons (název souboru bývá odpovědí) není v src ani v žádném jiném atributu, alt je obecný
            assert.match(await tab.getAttribute('[data-cq-full] .cq-qimg img', 'src'), /^blob:/);
            assert.equal(await tab.getAttribute('[data-cq-full] .cq-qimg img', 'alt'), 'Obrázek k otázce');
            assert.equal(await tab.getAttribute('[data-cq-full] .cq-qimg img', 'title'), null);
            assert.deepEqual(await attributeLeaks(tab, ['upload.wikimedia.org']), [], 'adresa z Commons v atributech není');
            assert.ok(await tab.evaluate(() => { const img = document.querySelector('[data-cq-full] .cq-qimg img'); return img.getBoundingClientRect().height > 120; }), 'obrázek je velký');
            await tab.waitForTimeout(400);
            await shot(tab, `mudrlant-obrazek-${width}-${colorScheme}`);
            assert.deepEqual(await fullFits(tab, height), { top: true, bottom: true, answers: true, over: 0, game: 0 }, 'obrázek se vejde');
            await tab.click(`[data-cq-full] [data-cq-answer="${photo.right}"]`);
            await tab.waitForFunction(() => document.querySelector('[data-cq-full] .cq-choice-ok') && /Správně/.test(document.querySelector('[data-cq-full]').textContent), null, { timeout: 5000 });
            await tab.waitForSelector(`[data-pin="${photo.territory}"].cq-pin-drop`, { timeout: 15000 });
            assert.deepEqual(db.calls.filter(call => call.name === 'conquest_move').map(call => call.body.target), [text.territory, facts.territory, photo.territory]);
            // Otázky se v zařízení pamatují podle položky a formy (žádná položka dvakrát)
            const asked = await tab.evaluate(() => Object.values(JSON.parse(localStorage.getItem('mudrlant.conquestAsked')))[0]);
            assert.equal(new Set(asked.a).size, 3);
            assert.deepEqual(asked.f.slice(-3), ['text', 'facts', 'photo']);
            // Vlajky v možnostech: čtyři obrázky jako blob:, název souboru („Flag of Slovenia.svg“ = odpověď) v atributech není
            // (Slovinsko, když už sousedí přes Rakousko či Maďarsko, jinak zbylý soused)
            const flagAt = [text, facts, photo].some(entry => ['Q40', 'Q28'].includes(entry.territory)) ? 'Q215'
                : near.find(id => ![text, facts, photo].some(entry => entry.territory === id));
            await attackWith(tab, db, flagAt, 'flag');
            await tab.waitForFunction(() => document.querySelectorAll('[data-cq-sheet] [data-cq-answer] img[src^="blob:"]:not(.invisible)').length === 4, null, { timeout: 20000 });
            assert.equal(await tab.locator('[data-cq-sheet] [data-cq-answer] img[alt=""]:not([title])').count(), 4, 'bez popisku s názvem');
            assert.deepEqual(await attributeLeaks(tab, ['upload.wikimedia.org', 'Flag_of', 'Flag of', 'Coat_of_arms']), []);
            await tab.waitForTimeout(400);
            await shot(tab, `vlajky-${width}-${colorScheme}`);
            await answerCapture(tab, 0, flagAt);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    await t.test('bez sítě: když Wikipedie a obrázky nejdou, nebo Wikipedie neodpoví do 4 s, přijde místní otázka ve spodním listu', async () => {
        // Obrázky ani Wikipedie nejdou: otázka na obrázek se nesloží a hned přijde místní otázka
        const blocked = await openRunning({ only: 'photo', wiki: 'abort', images: 'abort' });
        const started = Date.now();
        await attackWith(blocked.tab, blocked.db, 'Q40', null);
        await blocked.tab.waitForSelector('[data-cq-answer]', { timeout: 15000 });
        assert.ok(Date.now() - started < 8000, `místní otázka do 8 s (${Date.now() - started} ms)`);
        assert.equal(await blocked.tab.locator('[data-cq-full]').count(), 0, 'místo obrázku místní otázka');
        assert.deepEqual(await fits(blocked.tab), { vertical: 0, page: 0, content: 0 });
        await shot(blocked.tab, 'mudrlant-bez-site-360');
        await answerCapture(blocked.tab, 0, 'Q40');
        assert.deepEqual(blocked.log.errors, []);
        await blocked.context.close();
        // Wikipedie neodpoví: po ROUND_TIMEOUT (4 s) místní otázka, ne čekání na Wikipedii
        const slow = await openRunning({ only: 'text', wiki: 'hang' });
        const begun = Date.now();
        await attackWith(slow.tab, slow.db, 'Q40', null);
        await slow.tab.waitForSelector('[data-cq-answer]', { timeout: 15000 });
        const waited = Date.now() - begun;
        assert.ok(waited >= 3000 && waited < 9000, `místní otázka po asi 4 s (${waited} ms)`);
        assert.equal(await slow.tab.locator('[data-cq-full]').count(), 0);
        assert.deepEqual(slow.log.errors, []);
        assert.deepEqual(slow.log.csp, []);
        await slow.context.close();
    });

    // Další kolo (blok 26): rychlá hra (kola po 5 min); když všichni dohrají, okno s fajfkami, Chci další kolo a odpočet 5 s.
    // Kolo bez auto = hra s koly po hodině a po dni, nebo rychlá hra na starším serveru
    await t.test('další kolo na 360×640: Blesk s koly po 5 min, okno Kolo dohráno s fajfkami, zavřít a otevřít štítkem, Chci další kolo, odpočet, nové kolo', async () => {
        const db = running();
        db.rounds = true;
        const g = db.games[0];
        Object.assign(g, { period: 'min5', minutes: 20, hours: 0, ends_at: '2026-11-11T10:20:00Z' });
        g.round = { period: 0, started_at: NOW, ends_at: '2026-11-11T10:03:00Z', done: false, ready: [], next_at: null, can_ready: false };
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.equal(await tab.textContent('[data-cq-next]'), 'Další kolo za 3:00', 'rychlá kola po sekundách');
        assert.ok(await tab.locator('[data-cq-round]').evaluate(el => el.classList.contains('hidden')), 'dokud všichni nedohrají, okno není');
        // Všichni dohráli: okno s hráči a prázdnými políčky
        Object.assign(g.round, { done: true, can_ready: true });
        await tab.waitForSelector('[data-cq-round] [data-cq="round-ready"]', { timeout: 10000 });
        assert.match((await tab.textContent('[data-cq-round]')).replace(/\s+/g, ' '), /Kolo 1 dohráno[\s\S]*Až budou fajfky u všech, další kolo začne za 5 s\.[\s\S]*Ty[\s\S]*Petr Svoboda[\s\S]*Chci další kolo[\s\S]*Jinak začne samo za 3:00/);
        assert.equal(await tab.locator('[data-cq-round] .cq-tick-on').count(), 0);
        // Zavřít: štítek Další kolo? na mapě, klepnutím zpět
        await tab.click('[data-cq="round-close"]');
        await tab.waitForSelector('[data-cq-chips] [data-cq="round-open"]');
        assert.match(await tab.textContent('[data-cq="round-open"]'), /Další kolo\?\s*0\/2/);
        await tab.click('[data-cq-chips] [data-cq="round-open"]');
        await tab.waitForSelector('[data-cq-round] [data-cq="round-ready"]');
        // Petr chce další kolo: u něj se objeví fajfka
        g.round.ready = ['u-2'];
        await tab.waitForSelector('[data-cq-round-player="u-2"] .cq-tick-on', { timeout: 10000 });
        assert.equal(await tab.locator('[data-cq-round-player="u-1"] .cq-tick-on').count(), 0);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(400);
        await shot(tab, 'dalsi-kolo-360');
        // Chci další kolo: všichni chtějí, server spustí odpočet 5 s
        await tab.click('[data-cq="round-ready"]');
        await tab.waitForSelector('[data-cq-round] [data-cq-count]');
        assert.deepEqual(db.calls.filter(call => call.name === 'conquest_round_ready').pop().body, { game: g.id, ready: true });
        assert.equal(await tab.textContent('[data-cq-count]'), '5');
        assert.match(await tab.textContent('[data-cq-round]'), /Další kolo začíná/);
        assert.equal(await tab.locator('[data-cq-round] .cq-tick-on').count(), 2);
        await tab.waitForTimeout(450);
        await shot(tab, 'dalsi-kolo-odpocet-360');
        // Odpočet běží po sekundách a hodiny kola pod mapou ho nepřepíšou (dřív se do čísla vypsalo „Další kolo za …“)
        db.now = '2026-11-11T10:00:01.200Z';
        await tab.clock.setFixedTime(new Date(db.now));
        await tab.waitForFunction(() => document.querySelector('[data-cq-count]').textContent === '4', null, { timeout: 5000 });
        await tab.waitForTimeout(1300);
        assert.equal(await tab.textContent('[data-cq-count]'), '4');
        assert.match(await tab.textContent('[data-cq-next]'), /^Další kolo za \d:\d\d$/);
        // Po odpočtu nové kolo: okno zmizí, toast Začalo 2. kolo.
        g.periodNo = 1;
        g.round = { period: 1, started_at: '2026-11-11T10:00:10Z', ends_at: '2026-11-11T10:05:10Z', done: false, ready: [], next_at: null, can_ready: false };
        db.now = '2026-11-11T10:00:11Z';
        await tab.clock.setFixedTime(new Date(db.now));
        await tab.waitForFunction(() => document.querySelector('[data-cq-round]').classList.contains('hidden'), null, { timeout: 10000 });
        await tab.waitForFunction(() => /Začalo 2\. kolo\./.test(document.body.textContent), null, { timeout: 10000 });
        assert.match(await tab.textContent('[data-cq-next]'), /^Další kolo za 4:59$/);
        // Přeskočený zbytek kola 1 (2:55) se odečetl z konce hry: místo 20 min hra končí 10:17:05
        assert.equal(g.ends_at, '2026-11-11T10:17:05.000Z');
        assert.equal(await tab.textContent('[data-cq-clock]'), 'zbývá 16 min', 'bez odečtení by bylo 19 min');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Další kolo samo (blok 129): rychlá hra s round.auto; okno se neotevírá samo, štítek je pro toho, kdo se chce vzdát zbylých tahů
    await t.test('další kolo začne samo (schéma 129): štítek až po prvním tahu soupeře, okno se zbylými tahy, Ještě ne, řádek Co teď a odpočet; 360×640', async () => {
        const db = running();
        db.rounds = true;
        const g = db.games[0];
        Object.assign(g, { period: 'min5', minutes: 20, hours: 0, ends_at: '2026-11-11T10:20:00Z' });
        g.round = { period: 0, started_at: NOW, ends_at: '2026-11-11T10:03:00Z', done: false, ready: [], next_at: null, can_ready: true, last: false, auto: true };
        const { context, tab, log } = await start(db);
        const nowLine = async () => (await tab.textContent('[data-cq-now]')).replace(/\s+/g, ' ').trim();
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.equal(await tab.locator('[data-cq="round-open"]').count(), 0, 'na začátku kola štítek není');
        // Soupeř dohrál: štítek ano, okno samo ne
        g.round.ready = ['u-2'];
        await tab.waitForSelector('[data-cq-chips] [data-cq="round-open"]', { timeout: 10000 });
        assert.match(await tab.textContent('[data-cq="round-open"]'), /Další kolo\?\s*1\/2/);
        assert.ok(await tab.locator('[data-cq-round]').evaluate(el => el.classList.contains('hidden')));
        assert.match(await nowLine(), /^Klepni na sousední území a zaútoč/);
        await tab.click('[data-cq="round-open"]');
        await tab.waitForSelector('[data-cq-round] [data-cq="round-ready"]');
        assert.match((await tab.textContent('[data-cq-round]')).replace(/\s+/g, ' '), /Další kolo\? Zbývá ti 5 tahů\. Když už hrát nechceš, klepni na „Chci další kolo“\. Nevyužité tahy propadnou\.[\s\S]*Nejpozději začne za 3:00/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        const inside = () => tab.evaluate(() => { const card = document.querySelector('.cq-round-card').getBoundingClientRect(); return card.left >= 0 && card.top >= 0 && card.right <= innerWidth && card.bottom <= innerHeight; });
        assert.ok(await inside());
        await tab.waitForTimeout(400);
        await shot(tab, 'dalsi-kolo-samo-360');
        // Soupeř si vzal klepnutí zpět: klepnu já, čekám a zbylé tahy smím dál hrát
        g.round.ready = [];
        await tab.waitForSelector('[data-cq-round-player="u-2"] .cq-tick-off', { timeout: 10000 });
        await tab.click('[data-cq="round-ready"]');
        await tab.waitForFunction(() => /^Čekáš na další kolo\. Zbylé tahy můžeš ještě zahrát\./.test(document.querySelector('[data-cq-now]').textContent.trim()), null, { timeout: 10000 });
        assert.ok(await tab.locator('[data-cq-round]').evaluate(el => el.classList.contains('hidden')), 'okno se zavřelo, mapa je volná');
        g.round.can_ready = false;
        await tab.click('[data-cq-chips] [data-cq="round-open"]');
        await tab.waitForSelector('[data-cq="round-unready"]');
        assert.match((await tab.textContent('[data-cq-round]')).replace(/\s+/g, ' '), /Do té doby můžeš ještě hrát: zbývá ti 5 tahů\./);
        await tab.click('[data-cq="round-unready"]');
        await tab.waitForFunction(() => /^Klepni na sousední území/.test(document.querySelector('[data-cq-now]').textContent.trim()), null, { timeout: 10000 });
        // Všichni dohráli: odpočet 5 s začne bez klepnutí
        Object.assign(g.round, { ready: ['u-1', 'u-2'], done: true, can_ready: false, next_at: '2026-11-11T10:00:05Z' });
        await tab.waitForSelector('[data-cq-round] [data-cq-count]', { timeout: 10000 });
        assert.equal(await tab.textContent('[data-cq-count]'), '5');
        assert.ok(await inside());
        await tab.waitForTimeout(400);
        await shot(tab, 'dalsi-kolo-samo-odpocet-360');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Pomůcky (blok 30): stejný server s db.items (zásoba hráčů); 50/50 u otázky bez bitvy, Tah navíc z listu území
    const bodyText = async (tab, selector) => (await tab.textContent(selector)).replace(/\s+/g, ' ');
    await t.test('pomůcky na 360×640: zásoba v rozcestníku a okno Pomůcky; 50/50 (dvě klepnutí, dvě špatné přeškrtnuté); Tah navíc z listu území s potvrzením, „+1“ a kronika', async () => {
        const db = running();
        db.items = { 'u-1': { extra_move: 1, fifty: 2 } };
        const g = db.games[0];
        g.actions = 2;
        const { context, tab, log } = await start(db, { only: 'capital' });
        await tab.waitForFunction(() => /Tahy 2\/2/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        // Rozcestník: pruh se zásobou, klepnutím okno Pomůcky (co dělají a jak je získat)
        await tab.click('#conquest-card');
        await tab.waitForSelector('#conquest-hub [data-cq-items]');
        assert.match(await bodyText(tab, '[data-cq-items]'), /Pomůcky\s*\+1\s*Tah navíc\s*1\/1\s*½\s*50\/50\s*2\/2/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(300);
        await shot(tab, 'pomucky-rozcestnik-360');
        await tab.click('[data-cq-items]');
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Pomůcky');
        const dialog = await bodyText(tab, '#dialog-overlay');
        assert.match(dialog, /Tah navíc\s*Máš 1\/1\s*Co dělá\s*O 1 tah víc v tomto kole\.[\s\S]*Jak získat\s*Poražený Boss týdne[\s\S]*50\/50\s*Máš 2\/2[\s\S]*Jak získat\s*Kvíz dne bez chyby/);
        // Záložky: vidět je jen list vybrané pomůcky; Záchrana navíc do Řetězovky (blok 37) v řadě Do jiných her
        assert.match(dialog, /Do jiných her[\s\S]*Záchrana navíc\s*Máš 0\/1 · Do Řetězovky dne/);
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-cq-item-card]:not([inert])', list => list.map(el => el.dataset.cqItemCard)), ['extra_move']);
        await tab.click('#dialog-overlay [data-cq-item-tab="fifty"]');
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-cq-item-card]:not([inert])', list => list.map(el => el.dataset.cqItemCard)), ['fifty']);
        assert.ok(await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return box.scrollHeight - box.clientHeight <= 0 && rect.top >= 0 && rect.bottom <= 640; }), 'okno Pomůcky se vejde');
        await shot(tab, 'pomucky-okno-360');
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        // Hra: útok na Rakousko, u otázky 50/50 (první klepnutí se ptá, druhé použije)
        await tab.click(`[data-cq-play="${uuid(1)}"]`);
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        await tapTerritory(tab, 'Q40');
        await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
        await tab.click('[data-cq-sheet] [data-cq="attack"]');
        await tab.waitForSelector('[data-cq-answer]', { timeout: 30000 });
        await tab.waitForSelector('[data-cq="fifty"]');
        assert.match(await tab.textContent('[data-cq="fifty"]'), /½\s*50\/50/);
        await tab.click('[data-cq="fifty"]');
        await tab.waitForFunction(() => /Opravdu\?/.test(document.querySelector('[data-cq="fifty"]').textContent));
        assert.equal(db.calls.filter(call => call.name === 'conquest_use_fifty').length, 0, 'první klepnutí jen ptá');
        await tab.click('[data-cq="fifty"]');
        await tab.waitForFunction(() => document.querySelectorAll('[data-cq-answer][data-cq-gone]').length === 2);
        assert.deepEqual(db.calls.filter(call => call.name === 'conquest_use_fifty').pop().body, { game: g.id, siege: null, target: 'Q40' });
        assert.equal(await tab.locator('[data-cq-answer]:not([disabled])').count(), 2, 'zbývají dvě možnosti');
        assert.equal(await tab.locator('[data-cq-fifty-used]').count(), 1);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(900);
        await shot(tab, 'pomucky-pul-na-pul-360');
        // Odebraná je vždy špatná: správná zůstala
        const right = await tab.evaluate(() => [...document.querySelectorAll('[data-cq-answer]:not([disabled])')].map(button => button.textContent.trim()));
        assert.ok(right.includes('Vídeň'), JSON.stringify(right));
        db.force.push('capture');
        await tab.click('[data-cq-answer]:not([disabled])');
        await tab.waitForSelector('[data-pin="Q40"].cq-pin-drop', { timeout: 15000 });
        // Druhý tah (opevnění domova), pak tahy došly: na mapě štítek Tah navíc, v listu území nabídka
        await tapTerritory(tab, 'Q213');
        await tab.waitForSelector('[data-cq-sheet] [data-cq="fortify"]');
        db.force.push('fortify');
        await tab.click('[data-cq-sheet] [data-cq="fortify"]');
        await tab.waitForSelector('[data-cq-answer]');
        assert.equal(await tab.locator('[data-cq="fifty"]').count(), 0, '50/50 jen jednou za hru');
        await tab.click('[data-cq-answer]:not([disabled])');
        await tab.waitForFunction(() => document.querySelector('[data-mark="Q213"] .cq-rise'), null, { timeout: 15000 });
        await tab.waitForSelector('[data-cq-chips] [data-cq="extra-use"]', { timeout: 10000 });
        assert.match(await tab.textContent('[data-cq-budget]'), /0\/2/);
        await tapTerritory(tab, 'Q183');
        await tab.waitForSelector('[data-cq-sheet] [data-cq="extra-use"]');
        assert.match(await bodyText(tab, '[data-cq-sheet]'), /V tomhle kole už nemáš žádný tah\.\s*\+1\s*Použít Tah navíc\s*\+1 tah v tomto kole · máš 1 z 1/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(400);
        await shot(tab, 'pomucky-tah-navic-nabidka-360');
        await tab.click('[data-cq-sheet] [data-cq="extra-use"]');
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Tah navíc');
        assert.match(await bodyText(tab, '#dialog-overlay'), /V tomto kole budeš mít o 1 tah víc\. V jedné hře jde Tah navíc použít jen jednou[\s\S]*Máš 1 z 1\./);
        await shot(tab, 'pomucky-tah-navic-potvrzeni-360');
        assert.equal(db.calls.filter(call => call.name === 'conquest_use_extra').length, 0, 'bez potvrzení nic');
        await tab.click('[data-cq="extra-confirm"]');
        await tab.waitForFunction(() => /1\/3/.test(document.querySelector('[data-cq-budget]').textContent), null, { timeout: 10000 });
        assert.equal(await tab.locator('[data-cq-budget] [data-cq-extra]').count(), 1, '„+1“ u počítadla');
        assert.equal(await tab.locator('[data-cq-players] [data-cq-moves-extra]').count(), 1, '„+1“ u tahů v pořadí');
        await tab.waitForFunction(() => /Tah navíc: v tomto kole máš o 1 tah víc!/.test((document.querySelector('[data-cq-banner]') || {}).textContent || ''));
        assert.equal(await tab.locator('[data-cq-sheet] [data-cq="attack"]').count(), 1, 'list území zase nabízí útok');
        assert.equal(await tab.locator('[data-cq-chips] [data-cq="extra-use"]').count(), 0, 'štítek zmizel');
        // Kronika: Tah navíc s praporcem a jménem hráče
        await tab.click('[data-cq="sheet-close"]');
        assert.match(await bodyText(tab, '[data-cq-recent]'), /Tah navíc\s*\+1 tah v 1\. kole\s*ty/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(2800);
        await shot(tab, 'pomucky-kronika-360');
        await tab.click('#conquest-game button[aria-label="Kronika tažení"]');
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Kronika tažení');
        assert.match(await bodyText(tab, '#dialog-overlay'), /Tah navíc: \+1 tah v 1\. kole ty/);
        await tab.keyboard.press('Escape');
        // Okno Pomůcky ve hře (klepnutí na počítadlo tahů): obojí v této hře použité
        await tab.click('[data-cq-budget]');
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Pomůcky');
        assert.match(await bodyText(tab, '#dialog-overlay'), /Tah navíc\s*Máš 0\/1[\s\S]*V této hře už je použitý\.[\s\S]*50\/50\s*Máš 1\/2[\s\S]*V této hře už je použitá\./);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
    await t.test(`pomůcky v bitvě na ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): „½“ u účastníka, který použil 50/50, server odebere dvě špatné; výsledek bitvy s „½“`, async () => {
        const db = running();
        db.battles = true;
        db.items = { 'u-1': { fifty: 1 } };
        db.answerMs = { 'u-1': 3900, 'u-2': 2100 };
        const g = db.games[0];
        const { context, tab, log } = await start(db, { only: 'capital', viewport: { width, height }, colorScheme });
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        await tapTerritory(tab, 'Q40');
        await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
        await tab.click('[data-cq-sheet] [data-cq="attack"]');
        await tab.waitForSelector('[data-cq="fifty"]', { timeout: 30000 });
        const begin = db.calls.find(call => call.name === 'conquest_siege_begin').body;
        // Petr se přidá s 50/50: u jeho jména „½“
        const siege = g.sieges[0];
        siege.participants.push({ user: 'u-2', source: 'Q183', fifty: [0, 3].filter(i => i !== begin.correct).slice(0, 2) });
        g.siegeRev += 1;
        await tab.waitForSelector('[data-cq-fighters] [data-cq-fighter="u-2"] .cq-half-badge', { timeout: 10000 });
        // Já také: server vybere dvě nesprávné (správnou aplikace útočníka nepošle zpět)
        await tab.click('[data-cq="fifty"]');
        await tab.click('[data-cq="fifty"]');
        await tab.waitForFunction(() => document.querySelectorAll('[data-cq-answer][data-cq-gone]').length === 2);
        assert.deepEqual(db.calls.filter(call => call.name === 'conquest_use_fifty').pop().body, { game: g.id, siege: siege.id, target: null });
        const gone = await tab.evaluate(() => [...document.querySelectorAll('[data-cq-answer][data-cq-gone]')].map(button => Number(button.dataset.cqAnswer)));
        assert.ok(!gone.includes(begin.correct), 'správná zůstala');
        await tab.waitForSelector('[data-cq-fighters] [data-cq-fighter="u-1"] .cq-half-badge', { timeout: 10000 });
        assert.match(await bodyText(tab, '[data-cq-fighters]'), /ty\s*½[\s\S]*Petr Svoboda\s*½/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(900);
        await shot(tab, `pomucky-bitva-${width}-${colorScheme}`);
        await tab.click(`[data-cq-answer="${begin.correct}"]`);
        await tab.waitForSelector('[data-cq-wait]');
        Object.assign(siege.participants[1], { answered: true, picked: begin.correct, correct: true, answer_ms: 2100 });
        await tab.waitForSelector('[data-cq-sheet] [aria-label="Výsledek bitvy"]', { timeout: 15000 });
        assert.equal(await tab.locator('[data-cq-sheet] [data-cq-result-player] .cq-half-badge').count(), 2, '„½“ i ve výsledku bitvy');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(400);
        await shot(tab, `pomucky-bitva-vysledek-${width}-${colorScheme}`);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });
    }

    // Otázka Mudrlanta přes celou obrazovku s tlačítkem ½ v záhlaví: vejde se i s ním a po odebrání dvou možností
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        await t.test(`pomůcky: otázka Mudrlanta ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim) s 50/50 se vejde bez posouvání`, async () => {
            const db = running();
            db.items = { 'u-1': { fifty: 2 } };
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme, only: 'text', wiki: 'article' });
            await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
            await tab.click('#conquest-wait [data-action="conquest-play"]');
            await tab.waitForSelector('#conquest-game [data-cq-map] svg');
            await fullAttack(tab, db, 'text', ['Q40', 'Q36', 'Q28', 'Q212']);
            await tab.waitForSelector('[data-cq-full] [data-cq="fifty"]', { timeout: 30000 });
            // Po vyjetí listu (animace cq-sheet-in)
            await tab.waitForTimeout(400);
            assert.deepEqual(await fullFits(tab, height), { top: true, bottom: true, answers: true, over: 0, game: 0 });
            await tab.click('[data-cq="fifty"]');
            await tab.click('[data-cq="fifty"]');
            await tab.waitForFunction(() => document.querySelectorAll('[data-cq-full] [data-cq-answer][data-cq-gone]').length === 2);
            assert.deepEqual(await fullFits(tab, height), { top: true, bottom: true, answers: true, over: 0, game: 0 });
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            await tab.waitForTimeout(900);
            await shot(tab, `pomucky-otazka-mudrlanta-${width}-${colorScheme}`);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    await t.test('pomůcky: okno Kolo dohráno nabídne Tah navíc tomu, kdo ho má (ne v posledním kole); po použití hraje dál', async () => {
        const db = running();
        db.rounds = true;
        db.items = { 'u-1': { extra_move: 1 } };
        const g = db.games[0];
        Object.assign(g, { period: 'min5', minutes: 20, hours: 0, ends_at: '2026-11-11T10:20:00Z' });
        g.round = { period: 0, started_at: NOW, ends_at: '2026-11-11T10:03:00Z', done: true, ready: ['u-2'], next_at: null, can_ready: true, last: false };
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('[data-cq-round] [data-cq="extra-use"]', { timeout: 10000 });
        assert.match(await bodyText(tab, '[data-cq-round]'), /Kolo 1 dohráno[\s\S]*Chci další kolo\s*\+1\s*Použít Tah navíc\s*\+1 tah v tomto kole · máš 1 z 1/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        assert.ok(await tab.evaluate(() => { const card = document.querySelector('.cq-round-card').getBoundingClientRect(); return card.top >= 0 && card.bottom <= window.innerHeight; }), 'okno kola se vejde');
        await tab.waitForTimeout(500);
        await shot(tab, 'pomucky-kolo-dohrano-360');
        await tab.click('[data-cq-round] [data-cq="extra-use"]');
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Tah navíc');
        await tab.click('[data-cq="extra-confirm"]');
        await tab.waitForFunction(() => document.querySelector('[data-cq-round]').classList.contains('hidden'), null, { timeout: 10000 });
        assert.match(await tab.textContent('[data-cq-budget]'), /6\/6/);
        // Poslední kolo: nabídka není
        g.round = { ...g.round, done: true, can_ready: false, last: true };
        db.items['u-1'].extra_move = 1;
        g.moves = g.moves.filter(m => m.k !== 'extra');
        assert.equal(await tab.locator('[data-cq-round] [data-cq="extra-use"]').count(), 0);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('pomůcky ze Sezóny a z Truhly na 360×640: 5. stupeň s pečetí 50/50 na cestě a obřadem „Nová pomůcka do Dobývání“; v truhle navíc 50/50, ve Zlaté truhle Záchrana navíc', async () => {
        const db = newDb();
        db.items = { 'u-1': { extra_move: 0, fifty: 0 } };
        db.chestLucky = true;
        // Sezóna od 24 300 XP, hráč má 26 000 → 1 700 XP sezóny = stupeň 5; stupně 1–4 už vyzvednuté
        const progress = { xp: 26000, counters: { bestStreak: 5 }, badges: { tyden: '2026-10-01', 'serie-3': '2026-10-01', 'uroven-5': '2026-10-01', 'uroven-10': '2026-10-01', 'uroven-20': '2026-10-01' } };
        const rewards = { season: { id: '2026-11', startXp: 24300, claimed: { 1: 'robes:fialova', 2: 'freeze', 3: 'freeze', 4: 'themes:les' } }, freezes: 2 };
        // Záložka Dnes (pruh sezóny mezi příležitostnými pruhy)
        const { context, tab, log } = await setup(browser, { storage: { 'session:mudrlant.nav': 'dnes', 'mudrlant.progress': JSON.stringify(progress), 'mudrlant.rewards': JSON.stringify(rewards) } });
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        const strip = tab.locator('[data-season-ready]');
        await strip.waitFor({ timeout: 15000 });
        // Čip Sezóna mezi čekajícími odměnami záložky Dnes: celý text má pro čtečku
        assert.match(await strip.getAttribute('aria-label'), /Sezóna Listopad: čeká odměna/);
        await strip.click();
        await tab.waitForSelector('#season-overlay [data-season-go]');
        await tab.click('#season-overlay [data-season-go]');
        await tab.waitForSelector('[data-season-reveal] [data-season-item]', { timeout: 10000 });
        assert.deepEqual(db.calls.filter(call => call.name === 'player_items_claim').map(call => call.body), [{ source: 'season', key: 'season:2026-11:5' }]);
        assert.match((await tab.textContent('[data-season-reveal]')).replace(/\s+/g, ' '), /Nová pomůcka do Dobývání\s*50\/50\s*V otázce v Dobývání odebere dvě špatné odpovědi\./);
        assert.equal(await tab.locator('[data-season-prize] .cq-item-fifty').count(), 1, 'pečeť pomůcky');
        const saved = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.rewards')));
        assert.equal(saved.season.claimed[5], 'pomucka:fifty');
        assert.equal(db.items['u-1'].fifty, 1);
        assert.ok(await tab.evaluate(() => { const card = document.querySelector('#season-overlay [data-season-card]').getBoundingClientRect(); return card.top >= 0 && card.bottom <= window.innerHeight; }), 'obřad se vejde');
        await tab.waitForTimeout(1300);
        await shot(tab, 'pomucky-sezona-360');
        await tab.click('#season-overlay [data-season-close]:not([data-season-x])');
        // Truhla Mudrlanta (cíle týdne splněné): navíc 50/50 (los na serveru vyšel)
        await tab.evaluate(() => {
            const state = JSON.parse(localStorage.getItem('mudrlant.rewards'));
            state.ready = ['2026-11-09'];
            localStorage.setItem('mudrlant.rewards', JSON.stringify(state));
        });
        await tab.reload();
        await tab.waitForSelector('[data-chest-ready]', { timeout: 15000 });
        await tab.click('[data-chest-ready]');
        await tab.waitForSelector('#chest-overlay [data-chest-go]');
        await tab.click('#chest-overlay [data-chest-go]');
        await tab.waitForSelector('#chest-overlay [data-chest-pomucka]', { timeout: 10000 });
        assert.deepEqual(db.calls.filter(call => call.name === 'player_items_claim').pop().body, { source: 'chest', key: 'chest:2026-W46' });
        assert.match(await tab.textContent('[data-chest-pomucka]'), /A navíc pomůcka do Dobývání: 50\/50/);
        assert.equal(db.items['u-1'].fifty, 2);
        await tab.waitForTimeout(1300);
        await shot(tab, 'pomucky-truhla-360');
        await tab.click('#chest-overlay [data-chest-close]');
        // Zlatá truhla: vzácně Záchrana navíc do Řetězovky (blok 37, los na serveru, jednou za týden)
        await tab.evaluate(() => {
            localStorage.setItem('mudrlant.gold', JSON.stringify({ intro: true, ready: 1 }));
            const button = document.createElement('button');
            button.dataset.action = 'gold-chest';
            button.id = 'test-gold-chest';
            document.getElementById('app-content').appendChild(button);
            button.click();
            button.remove();
        });
        await tab.waitForSelector('#chest-overlay [data-chest-go]');
        await tab.click('#chest-overlay [data-chest-go]');
        await tab.waitForSelector('#chest-overlay [data-chest-pomucka]', { timeout: 10000 });
        assert.deepEqual(db.calls.filter(call => call.name === 'player_items_claim').pop().body, { source: 'gold', key: 'gold:2026-W46' });
        assert.match(await tab.textContent('[data-chest-pomucka]'), /A navíc pomůcka do Řetězovky: Záchrana navíc/);
        assert.equal(await tab.locator('[data-chest-pomucka] .cq-item-chain_rescue').count(), 1, 'pečeť Záchrany navíc');
        assert.equal(db.items['u-1'].chain_rescue, 1);
        await tab.waitForTimeout(1300);
        await shot(tab, 'pomucky-zlata-truhla-360');
        await tab.click('#chest-overlay [data-chest-close]');
        // Další Truhla Mudrlanta bez pomůcky, ale se vzácným vzorem praporce Duha (blok 38, los na serveru)
        db.chestLucky = false;
        db.chestPattern = true;
        await tab.evaluate(() => {
            const state = JSON.parse(localStorage.getItem('mudrlant.rewards'));
            // Truhla téhož týdne je už otevřená: vrátíme ji, aby čekala znovu (jinak by ji aplikace při načtení vyřadila)
            delete state.chests['2026-11-09'];
            state.ready = ['2026-11-09'];
            localStorage.setItem('mudrlant.rewards', JSON.stringify(state));
        });
        await tab.reload();
        await tab.waitForSelector('[data-chest-ready]', { timeout: 15000 });
        await tab.click('[data-chest-ready]');
        await tab.waitForSelector('#chest-overlay [data-chest-go]');
        await tab.click('#chest-overlay [data-chest-go]');
        await tab.waitForSelector('#chest-overlay [data-chest-pattern]', { timeout: 10000 });
        assert.match(await tab.textContent('[data-chest-pattern]'), /A navíc vzácná výplň území do Dobývání: Duha/);
        assert.equal(await tab.locator('[data-chest-pattern] svg image[href="icons/vzory/duha.webp"]').count(), 1, 'vzorek území ve výplni Duha');
        assert.equal(await tab.locator('#chest-overlay [data-chest-pomucka]').count(), 0);
        await tab.waitForTimeout(1300);
        assert.ok(await tab.evaluate(() => { const card = document.querySelector('#chest-overlay [data-chest-card]').getBoundingClientRect(); return card.top >= 0 && card.bottom <= window.innerHeight; }), 'truhla se vzorem se vejde');
        await shot(tab, 'vzor-truhla-duha-360');
        await tab.click('#chest-overlay [data-chest-close]');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Ankh vzkříšení (blok 39): Jana (u-1) přišla o Česko (Petr ho drží neopevněné) i o Slovensko (Petr, Palisáda)
    const fallen = ({ revive = 2, schema39 = true } = {}) => {
        const db = running();
        db.items = { 'u-1': { extra_move: 0, fifty: 0, revive } };
        db.revive = schema39;
        const g = db.games[0];
        g.territories.forEach(t => { if (t.t === 'Q213') Object.assign(t, { o: 'u-2', h: false, l: 0 }); if (t.t === 'Q214') Object.assign(t, { o: 'u-2', l: 1 }); });
        g.moves.push({ id: 3, u: 'u-2', k: 'attack', t: 'Q214', r: 'capture', v: 'u-1', n: 0, at: NOW, p: false, h: false, l: 0 },
            { id: 4, u: 'u-2', k: 'attack', t: 'Q213', r: 'capture', v: 'u-1', n: 0, at: NOW, p: false, h: true, l: 0 },
            { id: 5, u: 'u-2', k: 'fortify', t: 'Q214', r: 'fortify', n: 0, at: NOW, p: false, h: false, l: 1 });
        g.players.forEach(p => { p.score = g.territories.filter(x => x.o === p.user).length; p.score_at = NOW; });
        return db;
    };
    const openFromHub = async (tab, id) => {
        await tab.click('#conquest-card');
        await tab.waitForSelector(`[data-cq-play="${id}"]`);
        await tab.click(`[data-cq-play="${id}"]`);
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
    };
    const reviveDialogFits = (tab, height) => tab.evaluate((h) => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return box.scrollHeight - box.clientHeight <= 0 && rect.top >= 0 && rect.bottom <= h; }, height);
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        const mode = colorScheme === 'dark' ? 'tmavy' : 'svetly';
        await t.test(`Ankh vzkříšení na ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): okno po ztrátě všech území, výběr území, animace, štít ochrany, kronika; soupeř vidí chráněné území se zašedlým útokem`, async () => {
            const db = fallen();
            const g = db.games[0];
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            // Rozcestník: hra bez mých území nečeká na tah
            await tab.click('#conquest-card');
            await tab.waitForSelector(`[data-cq-game="${g.id}"]`);
            assert.match(await bodyText(tab, `[data-cq-game="${g.id}"]`), /nemáš žádné území\s*.*Mapa/);
            assert.match(await bodyText(tab, '[data-cq-items]'), /Ankh vzkříšení\s*2\/3/);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            await tab.waitForTimeout(300);
            await shot(tab, `vzkriseni-rozcestnik-${width}-${mode}`);
            await tab.click(`[data-cq-play="${g.id}"]`);
            // Okno se ukáže samo: Všechna tvá území padla, Použít Ankh vzkříšení? Máš 2 ze 3
            await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Ankh vzkříšení', null, { timeout: 15000 });
            const offer = await bodyText(tab, '#dialog-overlay');
            assert.match(offer, /Všechna tvá území padla\.\s*Použít Ankh vzkříšení\? Vybereš si volné nebo neopevněné území \(ne domovský hrad\)[\s\S]*Na 60 s bude chráněné před útoky\. Domovské nebude\.\s*Máš 2 ze 3\.\s*Teď ne\s*Použít/, 'hlavní akce vpravo');
            assert.doesNotMatch(offer, /\b(přišel|přišla)\b/);
            assert.ok(await reviveDialogFits(tab, height), 'okno se vejde');
            await tab.waitForTimeout(350);
            await shot(tab, `vzkriseni-okno-${width}-${mode}`);
            // Teď ne: zůstane štítek Ankh vzkříšení dole na mapě, ten okno otevře znovu
            await tab.click('[data-cq="revive-later"]');
            await tab.waitForSelector('[data-cq-chips] [data-cq="revive-use"]');
            assert.match(await bodyText(tab, '[data-cq-chips]'), /Ankh vzkříšení 2\/3/);
            await tab.click('[data-cq-chips] [data-cq="revive-use"]');
            await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Ankh vzkříšení');
            await tab.click('[data-cq="revive-start"]');
            // Výběr: pruh nahoře, zlatě září jen platná území; domovský hrad ani opevněné nejdou (hláška, bez volání serveru)
            await tab.waitForSelector('[data-cq-revive-bar]');
            assert.match(await bodyText(tab, '[data-cq-revive-bar]'), /Klepni na zářící území\s*\d+ území k výběru\s*Zrušit/);
            const lit = await tab.evaluate(() => [...document.querySelectorAll('[data-cq-revive-target]')].map(path => path.dataset.cqReviveTarget));
            assert.ok(lit.includes('Q213') && lit.includes('Q40') && !lit.includes('Q214') && !lit.includes('Q20') && !lit.includes('Q183'), lit.join(','));
            assert.equal(await tab.locator('[data-cq-chips] [data-cq="revive-use"]').count(), 0, 'štítek během výběru zmizí');
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            await tab.waitForTimeout(400);
            await shot(tab, `vzkriseni-vyber-${width}-${mode}`);
            await tapTerritory(tab, 'Q214');
            await tab.waitForFunction(() => /Opevněné území Ankhem vzkříšení vzít nejde/.test(document.body.textContent));
            assert.equal(db.calls.filter(call => call.name === 'conquest_use_revive').length, 0);
            assert.equal(await tab.locator('[data-cq-sheet] .cq-sheet').count(), 0, 'list území se při výběru neotevře');
            // Česko (neopevněné, drží ho Petr): animace, přebarvení, štít 60 s (pauza, ať druhé klepnutí vedle není dvojité klepnutí)
            await tab.waitForTimeout(450);
            await tapTerritory(tab, 'Q213');
            await tab.waitForSelector('.cq-ankh-rise');
            assert.deepEqual(db.calls.filter(call => call.name === 'conquest_use_revive').pop().body, { game: g.id, target: 'Q213' });
            await tab.waitForTimeout(550);
            await shot(tab, `vzkriseni-animace-${width}-${mode}`);
            await tab.waitForSelector('[data-shield="Q213"]', { timeout: 10000 });
            await tab.waitForFunction(() => /Ankh vzkříšení! Česko je tvoje, 60 s chráněné\./.test((document.querySelector('[data-cq-banner]') || {}).textContent || ''));
            assert.equal((await tab.textContent('[data-shield="Q213"] [data-cq-shield-at]')).trim(), '60 s');
            assert.equal(await tab.locator('[data-cq-revive-bar]').count(), 0, 'výběr skončil');
            assert.equal(await tab.locator('[data-cq-chips] [data-cq="revive-use"]').count(), 0);
            assert.match(await tab.textContent('[data-cq-budget]'), /5\/5/, 'tahy zůstaly');
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            await tab.waitForTimeout(700);
            await shot(tab, `vzkriseni-ochrana-${width}-${mode}`);
            // Kronika: Ankh vzkříšení s praporcem, kdo o území přišel
            assert.match(await bodyText(tab, '[data-cq-recent]'), /Česko\s*Ankh vzkříšení\s*ty/);
            await tab.click('#conquest-game button[aria-label="Kronika tažení"]');
            await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Kronika tažení');
            assert.match(await bodyText(tab, '#dialog-overlay'), /Česko: Ankh vzkříšení ty · dosud Petr Svoboda/);
            await shot(tab, `vzkriseni-kronika-${width}-${mode}`);
            await tab.keyboard.press('Escape');
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
            // Petr (u-2): Česko je chráněné – štít s odpočtem, zašedlé Zaútočit; v kronice „dosud ty“; po 60 s útok jde
            const other = await start(db, { viewport: { width, height }, colorScheme, storage: login('tok-u2') });
            await openFromHub(other.tab, g.id);
            await other.tab.waitForSelector('[data-shield="Q213"]');
            await tapTerritory(other.tab, 'Q213');
            await other.tab.waitForSelector('[data-cq-sheet] [data-cq-shielded]');
            assert.equal(await other.tab.locator('[data-cq-sheet] [data-cq-shielded]').isDisabled(), true);
            assert.match(await bodyText(other.tab, '[data-cq-sheet]'), /Jana Nováková[\s\S]*Zaútočit\s*Území je chráněné po vzkříšení ještě 60 s\. Pak na něj půjde zaútočit\./);
            assert.equal(await other.tab.locator('[data-cq-sheet] [data-cq="attack"]').count(), 0);
            assert.deepEqual(await fits(other.tab), { vertical: 0, page: 0, content: 0 });
            await other.tab.waitForTimeout(400);
            await shot(other.tab, `vzkriseni-chranene-${width}-${mode}`);
            await other.tab.clock.setFixedTime(new Date(Date.parse(NOW) + 45000));
            await other.tab.waitForFunction(() => /ještě 15 s/.test(document.querySelector('[data-cq-sheet]').textContent));
            await other.tab.clock.setFixedTime(new Date(Date.parse(NOW) + 61000));
            await other.tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]', { timeout: 5000 });
            assert.equal(await other.tab.locator('[data-shield="Q213"]').count(), 0, 'štít zmizel');
            await other.tab.click('[data-cq="sheet-close"]');
            await other.tab.click('#conquest-game button[aria-label="Kronika tažení"]');
            await other.tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Kronika tažení');
            assert.match(await bodyText(other.tab, '#dialog-overlay'), /Česko: Ankh vzkříšení Jana Nováková · dosud ty/);
            assert.deepEqual(other.log.errors, []);
            assert.deepEqual(other.log.csp, []);
            await other.context.close();
        });
    }

    await t.test('Ankh vzkříšení: bez pomůcky Mimo hru (okno jak ji získat, štítek), omezený pohyb; starší databáze Návrat do hry bez okna', async () => {
        const db = fallen({ revive: 0 });
        const g = db.games[0];
        const { context, tab, log } = await start(db, { reducedMotion: 'reduce' });
        await openFromHub(tab, g.id);
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Ankh vzkříšení', null, { timeout: 15000 });
        assert.match(await bodyText(tab, '#dialog-overlay'), /Všechna tvá území padla\.\s*Ankh vzkříšení nemáš, hru teď jen sleduješ\. Vrátíš se, když ho ještě získáš\.\s*Jak získat Ankh vzkříšení: Jeden na začátek, dohraná započítaná hra Dobývání s body[\s\S]*Nejvýš 3\.\s*Rozumím/);
        assert.ok(await reviveDialogFits(tab, 640));
        await shot(tab, 'vzkriseni-bez-pomucky-360');
        await tab.click('[data-cq="revive-later"]');
        await tab.waitForSelector('[data-cq-chips] [data-cq="revive-how"]');
        assert.match(await bodyText(tab, '[data-cq-chips]'), /Mimo hru · jak se vrátit/);
        await tapTerritory(tab, 'Q40');
        await tab.waitForSelector('[data-cq-sheet] .cq-sheet');
        assert.match(await bodyText(tab, '[data-cq-sheet]'), /Všechna tvá území padla\. Bez Ankhu vzkříšení hru už jen sleduješ\./);
        assert.equal(await tab.locator('[data-cq-sheet] [data-cq="revive-use"]').count(), 0);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
        // Starší databáze (bez bloku 39): okno ani štítek nejsou, hráč čeká na Návrat do hry
        const old = fallen({ schema39: false });
        const page = await start(old);
        await openFromHub(page.tab, old.games[0].id);
        await tapTerritory(page.tab, 'Q40');
        await page.tab.waitForSelector('[data-cq-sheet] .cq-sheet');
        assert.match(await bodyText(page.tab, '[data-cq-sheet]'), /Nemáš žádné území\. V dalším kole dostaneš nové\./);
        assert.equal(await page.tab.locator('#dialog-overlay').count(), 0);
        assert.equal(await page.tab.locator('[data-cq-chips] [data-cq^="revive"]').count(), 0);
        assert.deepEqual(page.log.errors, []);
        await page.context.close();
    });

    await t.test('Česko na 360×640: mapa krajů, hodinové tahy, otázka o kraji', async () => {
        const db = newDb();
        const g = db.games[1];
        g.players = [{ user: 'u-1', seat: 0, flag_color: 'fialova', emblem: 'sova', ready: true }, { user: 'u-2', seat: 1, flag_color: 'oranzova', emblem: 'medved', ready: true }];
        g.status = 'running'; g.started_at = NOW; g.ends_at = '2026-11-11T22:00:00Z';
        g.territories = MAPS.cesko.t.map(item => ({ t: item.id, o: { Q192697: 'u-1', Q191091: 'u-2' }[item.id] || null, l: 0, h: ['Q192697', 'Q191091'].includes(item.id), p: item.id === 'Q193317' }));
        g.moves = [];
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => /Tahy 3\/3/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        assert.equal(await tab.locator('.cq-abroad').count(), 1, 'kolem Česka cizina, ne moře');
        await tapTerritory(tab, 'Q193307');
        await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
        await tab.click('[data-cq-sheet] [data-cq="attack"]');
        await tab.waitForSelector('[data-cq-answer]', { timeout: 30000 });
        assert.match(await tab.textContent('[data-cq-sheet]'), /Olomouc|Olomouck/);
        await shot(tab, 'cesko-otazka-360');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('konec hry: stupně vítězů, odměna jen jednou (XP a odznak Dobyvatel), přehrání; omezený pohyb', async () => {
        const db = running();
        const g = db.games[0];
        g.status = 'finished';
        g.ends_at = '2026-11-11T09:00:00Z';
        g.players.find(p => p.user === 'u-1').place = 1;
        g.players.find(p => p.user === 'u-2').place = 2;
        g.players.push({ user: 'u-3', seat: 2, flag_color: 'zelena', emblem: 'drak', ready: true, score: 1, place: 3 });
        g.moves.push({ id: 3, u: 'u-1', k: 'attack', t: 'Q40', r: 'capture', n: 1, at: NOW });
        const { context, tab, log } = await start(db, { reducedMotion: 'reduce' });
        // Odměna se vyzvedne už po načtení her (jednou)
        await tab.waitForFunction(() => { const p = JSON.parse(localStorage.getItem('mudrlant.progress') || '{}'); return p.xp >= 150 && p.counters && p.counters.conquestWins === 1; }, null, { timeout: 15000 });
        await tab.click('#conquest-card');
        await tab.waitForSelector(`[data-cq-play="${uuid(1)}"]`);
        assert.match(await tab.textContent(`[data-cq-game="${uuid(1)}"]`), /Konec · 1\. místo/);
        await tab.click(`[data-cq-play="${uuid(1)}"]`);
        await tab.waitForSelector('[data-cq-result]');
        assert.equal(await tab.locator('.cq-podium-step').count(), 3);
        await shot(tab, 'konec-360');
        await tab.click('[data-cq="replay"]');
        await tab.waitForSelector('[data-cq-result]', { timeout: 15000 });
        assert.equal(db.calls.filter(call => call.name === 'conquest_claim' && !call.body.confirm).length, 1, 'odměna jen jednou');
        const progress = await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.progress')));
        assert.equal(progress.counters.conquestWins, 1);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Stavby (blok 41): Jana (u-1) má domov v Česku, Slovensko bez stavby, strážní věž v Rakousku a důl v Polsku a v Maďarsku zříceninu Petrovy
    // věže z tohoto kola; Petr (u-2, Ledový palác) má domov v Norsku, hradbu v Německu a ledovou strážní věž ve Švédsku. Petr obléhá
    // Rakousko (Jana ho může bránit), u obléhaného území stojí tábor v jeho barvě.
    const buildings = () => {
        const db = running();
        db.buildings = true;
        db.battles = true;
        const g = db.games[0];
        g.players.find(p => p.user === 'u-2').castle = 'ledovy';
        const plan = { Q213: ['u-1', 0, true], Q214: ['u-1'], Q40: ['u-1', 0, false, 'tower'], Q36: ['u-1', 0, false, 'mine'], Q28: ['u-1'],
            Q20: ['u-2', 0, true], Q183: ['u-2', 2, false, 'wall'], Q34: ['u-2', 0, false, 'tower'] };
        g.territories = MAPS.evropa.t.map(item => { const [o = null, l = 0, h = false, b = null] = plan[item.id] || []; return { t: item.id, o, l, h, p: false, b }; });
        g.moves.push({ id: 3, u: 'u-1', k: 'attack', t: 'Q28', r: 'capture', n: 0, at: NOW, v: 'u-2', l: 0, b: 'tower' });
        g.players.forEach(p => { p.score = g.territories.filter(x => x.o === p.user).length + g.territories.filter(x => x.o === p.user && x.b === 'mine').length; p.score_at = NOW; });
        const question = { kind: 'text', family: 'capital', prompt: 'Které město je hlavním městem tohoto státu?', difficulty: 1, choices: ['Vídeň', 'Štýrský Hradec', 'Linec', 'Salcburk'].map(label => ({ label })) };
        g.sieges = [{ id: uuid(78), territory: 'Q40', started_by: 'u-2', question, correct: 0, status: 'open', participants: [{ user: 'u-2', source: 'Q183' }] }];
        g.siegeRev = 1;
        return db;
    };
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        await t.test(`stavby na mapě ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): věž, důl, zřícenina, tábor obléhatelů; Postavit se třemi stavbami a 1 tahem, důl +1 bod`, async () => {
            const db = buildings();
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.waitForFunction(() => /Tahy 4\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
            await tab.click('#conquest-wait [data-action="conquest-play"]');
            await tab.waitForSelector('#conquest-game [data-cq-map] svg');
            const marks = { Q40: 'tower', Q36: 'mine', Q28: 'ruins-ledovy', Q34: 'tower-ledovy', Q183: 'wall-ledovy', Q213: 'castle' };
            for (const [territory, icon] of Object.entries(marks)) assert.equal(await tab.locator(`[data-mark="${territory}"] [data-icon="${icon}"]`).count(), 1, `${territory}: ${icon}`);
            assert.equal(await tab.locator('[data-mark="Q40"] [data-icon="camp"]').count(), 1, 'tábor u obléhaného území');
            assert.equal(await tab.locator('[data-mark="Q40"] .cq-siege-badge').count(), 1, 'pečeť bitvy zůstává');
            assert.ok(await tab.evaluate(() => Boolean(document.querySelector('[data-mark="Q40"] [data-icon="camp"] image.cq-tint[filter="url(#cqb-modra)"]'))
                || document.querySelector('[data-mark="Q40"] [data-icon="camp"] image[data-b]').getAttribute('href').startsWith('blob:')), 'praporky tábora v barvě útočníka');
            assert.equal(await tab.locator('[data-mark="Q28"] image.cq-tint').count(), 0, 'zřícenina bez barvy majitele');
            assert.equal(await tab.locator('[data-mark="Q34"] image[data-b="vez-ledovy"]').count(), 1, 'věž ve stylu sady majitele');
            // Stavby stojí na stejné zemi jako ostatní (spodní okraj ikony stejně daleko pod bodem značky)
            const grounds = await tab.evaluate(() => Object.fromEntries(['Q213', 'Q40', 'Q36', 'Q28', 'Q183'].map(id => {
                const icon = document.querySelector(`[data-mark="${id}"] .cq-icon:not(.cq-camp)`);
                const [, ty, k] = /translate\([-\d.]+ ([-\d.]+)\) scale\(([\d.]+)\)/.exec(icon.getAttribute('transform')).map(Number);
                return [id, Math.round((ty + 24 * k) * 10) / 10];
            })));
            assert.equal(new Set(Object.values(grounds)).size, 1, JSON.stringify(grounds));
            const missing = await tab.evaluate(async () => {
                const hrefs = [...new Set([...document.querySelectorAll('[data-cq-map] .cq-marks image')].map(img => img.getAttribute('href')).filter(href => href.startsWith('icons/stavby/')))];
                return (await Promise.all(hrefs.map(href => fetch(href).then(r => (r.ok ? null : href), () => href)))).filter(Boolean);
            });
            assert.deepEqual(missing, []);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            await tab.waitForTimeout(300);
            await shot(tab, `stavby-mapa-${width}-${colorScheme}`);
            // Přiblížení: stavby čitelné
            const target = await tab.locator('[data-mark="Q40"]').boundingBox();
            await tab.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
            await tab.mouse.wheel(0, -900);
            await tab.waitForSelector('[data-cq="zoom-reset"].flex');
            await settledWidth(tab);
            await tab.waitForTimeout(300);
            await shot(tab, `stavby-priblizeni-${width}-${colorScheme}`);
            await tab.click('[data-cq="zoom-reset"]');
            await settledWidth(tab);
            // Postavit na Slovensku: tři stavby s obrázkem, názvem, účinkem a cenou
            await tapTerritory(tab, 'Q214');
            await tab.waitForSelector('[data-cq-sheet] [data-cq-build-options]');
            assert.equal(await tab.locator('[data-cq-sheet] [data-cq="build"]').count(), 3);
            assert.match((await tab.textContent('[data-cq-build-options]')).replace(/\s+/g, ' '), /Postavit Palisáda Útok ji jen pobourá 1 tah Strážní věž Bráníš i zdaleka 1 tah Důl 2 body místo 1 1 tah/);
            assert.equal(await tab.locator('[data-cq-build-options] image[href="icons/stavby/dul.webp"]').count(), 1);
            assert.equal(await tab.locator('[data-cq-sheet] [data-cq="fortify"]').count(), 0, 'Opevnit je jedna z možností Postavit');
            assert.equal(await tab.evaluate(() => [...document.querySelectorAll('[data-cq-build-options] [data-cq="build"]')].every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= window.innerWidth)), true, 'dlaždice se vejdou');
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            await tab.waitForTimeout(400);
            await shot(tab, `stavby-postavit-${width}-${colorScheme}`);
            db.force.push('fortify');
            await tab.click('[data-cq-sheet] [data-cq="build"][data-build="mine"]');
            await tab.waitForSelector('[data-cq-answer]', { timeout: 30000 });
            assert.match(await tab.textContent('[data-cq-sheet]'), /Důl · Slovensko/);
            await tab.click('[data-cq-answer="0"]');
            await tab.waitForFunction(() => /Důl postaven, \+1 bod/.test((document.querySelector('[data-cq-banner]') || {}).textContent || ''), null, { timeout: 15000 });
            assert.equal(db.calls.filter(call => call.name === 'conquest_move').pop().body.move_kind, 'mine');
            assert.equal(await tab.locator('[data-mark="Q214"] [data-icon="mine"]').count(), 1);
            assert.match(await tab.textContent('[data-cq-budget]'), /3\/5/);
            // Důl v listu území: +1 bod
            await tapTerritory(tab, 'Q36');
            await tab.waitForSelector('[data-cq-sheet] [data-cq-building="mine"]');
            assert.match(await tab.textContent('[data-cq-sheet]'), /Důl: \+1 bod[\s\S]*Na území stojí důl\. Na jedno území patří jen jedna stavba\./);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    await t.test('strážní věž na 360×640: Bránit ve štítku i v okně bitvy, obránce bez šipky odjinud, správně a nejrychleji = útok odražen', async () => {
        const db = buildings();
        const g = db.games[0];
        Object.assign(g.sieges[0].participants[0], { answered: true, picked: 2, correct: false, answer_ms: 5000 });
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => /Tahy 4\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('[data-cq-siege-open="Q40"]');
        assert.match(await tab.textContent('[data-cq-siege-open="Q40"]'), /Bránit: Rakousko\s*0:30/);
        await tab.click('[data-cq-siege-open="Q40"]');
        await tab.waitForSelector('[data-cq-sheet] [data-cq="siege-join"][data-defend]');
        assert.match((await tab.textContent('[data-cq-sheet]')).replace(/\s+/g, ' '), /Strážní věž[\s\S]*Probíhá bitva\s*bránit: 0:30[\s\S]*Petr Svoboda[\s\S]*Strážní věž hlásí útok\.[\s\S]*Obrana stojí 1 tah\.[\s\S]*Bránit/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await tab.waitForTimeout(400);
        await shot(tab, 'stavby-branit-360');
        await tab.click('[data-cq-sheet] [data-cq="siege-join"]');
        await tab.waitForSelector('[data-cq-answer]');
        const join = db.calls.filter(call => call.name === 'conquest_siege_join').pop().body;
        assert.deepEqual([join.siege, join.source], [uuid(78), null], 'obránce útočí odnikud');
        assert.equal(await tab.locator('[data-cq-arrow]').count(), 0);
        await tab.click('[data-cq-answer="0"]');
        await tab.waitForFunction(() => /Útok odražen! Území i věž zůstávají tvoje\./.test((document.querySelector('[data-cq-banner]') || {}).textContent || ''), null, { timeout: 15000 });
        await tab.waitForSelector('[data-cq-sheet] [aria-label="Výsledek bitvy"]', { timeout: 15000 });
        assert.match((await tab.textContent('[data-cq-sheet]')).replace(/\s+/g, ' '), /Útok je odražen, území i věž zůstávají tvoje\./);
        const q40 = g.territories.find(x => x.t === 'Q40');
        assert.deepEqual([q40.o, q40.b], ['u-1', 'tower']);
        assert.equal(await tab.locator('[data-mark="Q40"] [data-icon="tower"]').count(), 1);
        assert.equal(await tab.locator('[data-mark="Q40"] [data-icon="camp"]').count(), 0, 'po bitvě tábor zmizí');
        await shot(tab, 'stavby-odrazeno-360');
        // Kronika: Útok odražen
        await tab.click('[data-cq="sheet-close"]');
        await tab.waitForFunction(() => /Rakousko\s*Útok odražen/.test((document.querySelector('[data-cq-recent]') || {}).textContent || ''), null, { timeout: 15000 });
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('konec hry se stavbami: pomník vítěze na domovském území na mapě, po přehrání i v náhledu dohrané hry', async () => {
        const db = buildings();
        const g = db.games[0];
        g.sieges = [];
        g.status = 'finished';
        g.ends_at = '2026-11-11T09:00:00Z';
        g.players.find(p => p.user === 'u-1').place = 1;
        g.players.find(p => p.user === 'u-2').place = 2;
        const { context, tab, log } = await start(db, { viewport: { width: 390, height: 780 }, colorScheme: 'dark', reducedMotion: 'reduce', storage: { 'mudrlant.conquestFinale': JSON.stringify([uuid(1)]) } });
        await tab.click('#conquest-card');
        await tab.waitForSelector(`[data-cq-game="${uuid(1)}"]`);
        assert.equal(await tab.locator(`[data-cq-game="${uuid(1)}"] .cq-thumb-monument[data-icon="monument"]`).count(), 1, 'pomník v náhledu dohrané hry');
        await tab.click(`[data-cq-play="${uuid(1)}"]`);
        await tab.waitForSelector('[data-cq-result]', { timeout: 15000 });
        assert.match(await tab.textContent('[data-cq-result]'), /s dolem 2/);
        await tab.click('[data-cq="replay"]');
        await tab.waitForSelector('[data-cq-result]', { timeout: 15000 });
        await tab.click('[data-cq="sheet-close"]');
        assert.equal(await tab.locator('[data-mark="Q213"] [data-icon="monument"]').count(), 1, 'pomník po přehrání na konečné mapě');
        // Praporek v barvě vítěze: vrstva s filtrem, nebo (po předbarvení v aplikaci) jeden obrázek blob:
        assert.ok(await tab.evaluate(() => Boolean(document.querySelector('[data-mark="Q213"] [data-icon="monument"] image.cq-tint[filter="url(#cqb-cervena)"]'))
            || document.querySelector('[data-mark="Q213"] [data-icon="monument"] image[data-b]').getAttribute('href').startsWith('blob:')), 'praporek v barvě vítěze');
        assert.equal(await tab.locator('[data-icon="monument"]').count(), 1);
        assert.equal(await tab.locator('[data-mark="Q28"] [data-icon^="ruins"]').count(), 0, 'po konci hry zříceniny nejsou');
        await tab.waitForTimeout(300);
        await shot(tab, 'stavby-pomnik-390-dark');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('konec hry poprvé: území vítěze se rozzáří, kartuše s vítězem, pak list výsledků (napodruhé hned list)', async () => {
        const db = running();
        const g = db.games[0];
        g.status = 'finished';
        g.ends_at = '2026-11-11T09:00:00Z';
        g.players.find(p => p.user === 'u-1').place = 1;
        g.players.find(p => p.user === 'u-2').place = 2;
        const { context, tab, log } = await start(db, { viewport: { width: 390, height: 780 }, colorScheme: 'dark' });
        await tab.click('#conquest-card');
        await tab.click(`[data-cq-play="${uuid(1)}"]`);
        await tab.waitForSelector('.cq-finale-banner');
        assert.ok(await tab.locator('.cq-win-glow').count() > 0, 'území vítěze září');
        assert.match(await tab.textContent('.cq-finale-banner'), /Vítězství!/);
        await tab.waitForTimeout(700);
        await shot(tab, 'konec-animace-390-dark');
        await tab.waitForSelector('[data-cq-result]', { timeout: 8000 });
        await tab.waitForTimeout(500);
        await shot(tab, 'konec-390-dark');
        // Zavření listu vrátí mapu do běžného stavu, nové otevření hry už animaci nepřehraje
        await tab.click('[data-cq="sheet-close"]');
        assert.equal(await tab.locator('.cq-win-glow, .cq-finale-banner').count(), 0);
        assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.conquestFinale')).length), 1);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Okno přes celou výšku: nevyčnívá z obrazovky a samo se neposouvá (seznam přátel se posouvá uvnitř)
    const dialogFits = (tab, height) => tab.evaluate((h) => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return box.scrollHeight - box.clientHeight <= 0 && rect.top >= 0 && rect.bottom <= h; }, height);
    const toast = (tab, pattern) => tab.waitForFunction((source) => new RegExp(source).test(((document.getElementById('toast') || {}).textContent || '').trim()), pattern.source);
    await t.test('pozvánky přátel (blok 24): při zakládání výběr přátel, v lobby „Pozváno“ a Pozvat přátele; pozvaný vidí pozvánku na kartě i v Mých hrách, z upozornění i tlačítkem se přidá, jinou odmítne', async () => {
        const db = newDb();
        db.friends = { 'u-1': ['u-2', 'u-3'], 'u-2': ['u-1', 'u-3'] };
        // Eva (u-3) už dřív pozvala Petra do své hry na Asii
        db.games.push({ id: uuid(3), creator: 'u-3', map: 'asie', max_players: 3, hours: 24, period: 'day', actions: 4, visibility: 'public', code: 'ASI234', preset: null, status: 'lobby', created_at: NOW,
            players: [{ user: 'u-3', seat: 0, flag_color: 'zelena', emblem: 'drak', ready: false }] });
        db.invites = [{ game: uuid(3), user: 'u-2', by: 'u-3', declined: false }];
        const host = await start(db);
        let { tab, log } = host;
        await tab.click('#conquest-card');
        await tab.waitForSelector('#conquest-hub');
        // Založit hru: Evropa, 4 hráči, soukromá; Pozvat přátele vedle Barvy a znaku
        await tab.click('[role="tab"][data-cq-tab="create"]');
        await tab.click('[data-cq-set="map"][data-value="evropa"]');
        await tab.click('[data-cq-set="visibility"][data-value="private"]');
        while (Number(await tab.textContent('[data-cq-value="players"]')) > 4) await tab.click('[data-cq-step="players"][data-delta="-1"]');
        while (Number(await tab.textContent('[data-cq-value="players"]')) < 4) await tab.click('[data-cq-step="players"][data-delta="1"]');
        assert.match((await tab.textContent('[data-cq="invite-pick"]')).replace(/\s+/g, ' ').trim(), /^Pozvat přátele\s*Zatím nikoho$/);
        await tab.click('[data-cq="invite-pick"]');
        await tab.waitForSelector('[data-cq-friend="u-3"]');
        assert.equal(await tab.getAttribute('#dialog-overlay', 'data-title'), 'Pozvat přátele');
        assert.match(await tab.textContent('[data-cq-invite-hint]'), /Volná místa: 3\. Pozvánky odejdou, hned jak hru založíš\./);
        assert.ok(await dialogFits(tab, 640), 'okno Pozvat přátele se vejde na 360×640');
        await tab.click('[data-cq-friend="u-2"]');
        await tab.click('[data-cq-friend="u-3"]');
        assert.deepEqual(await tab.$$eval('[data-cq-friend]', els => els.map(el => el.getAttribute('aria-checked'))), ['true', 'true']);
        assert.match(await tab.textContent('[data-cq="invite-done"]'), /Pozvat \(2\)/);
        await shot(tab, 'pozvat-pratele-360');
        await tab.click('[data-cq="invite-done"]');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        assert.match((await tab.textContent('[data-cq="invite-pick"]')).replace(/\s+/g, ' ').trim(), /Pozvánky \(2\)\s*Petr Svoboda, Eva Mistr$/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'formulář s pozvanými se vejde na 360×640');
        await shot(tab, 'zalozit-pozvanky-360');
        await tab.click('[data-cq-form] button[type="submit"]');
        await tab.waitForSelector('[data-cq-lobby-detail] [data-cq-invited]');
        await toast(tab, /^Hra je založená\. Pozvánky jsou odeslané \(2\)\.$/);
        const created = db.games.find(g => g.creator === 'u-1');
        assert.deepEqual(db.calls.filter(call => call.name === 'conquest_invite').map(call => call.body), [{ game: created.id, friends: ['u-2', 'u-3'] }]);
        // Lobby: pozvaní zašedlí „Pozváno“, Pozvat přátele (volné místo zbývá); vejde se na 360×640
        assert.deepEqual(await tab.$$eval('[data-cq-invited]', els => els.map(el => el.dataset.cqInvited)), ['u-2', 'u-3']);
        assert.match((await tab.textContent('[data-cq-lobby-detail] ul')).replace(/\s+/g, ' '), /Jana Nováková \(ty\)\s*správce\s*Ještě ne\s*Petr Svoboda\s*Pozváno\s*Eva Mistr\s*Pozváno\s*Volné místo\s*$/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'lobby s pozvanými se vejde na 360×640');
        await shot(tab, 'lobby-pozvano-360');
        // Pozvat přátele z lobby: oba už pozvaní (zašedlí), volné místo 1
        await tab.click('[data-cq-lobby-detail] [data-cq="invite-pick"]');
        await tab.waitForSelector('[data-cq-friend="u-2"][disabled]');
        assert.match((await tab.textContent('[data-cq-friend="u-2"]')).replace(/\s+/g, ' '), /Petr Svoboda Pozváno/);
        assert.match(await tab.textContent('[data-cq-invite-hint]'), /Volná místa: 1\. Vyber, koho pozveš\./);
        assert.equal(await tab.getAttribute('[data-cq="invite-done"]', 'disabled'), '', 'bez výběru nejde poslat');
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await host.context.close();

        // Petr (390×780, tmavý režim): pozvánka na kartě Dobývání (od Jany, novější první) a v Mých hrách
        db.invites.sort((a, b) => (a.by === 'u-1' ? -1 : b.by === 'u-1' ? 1 : 0));
        const guest = await start(db, { viewport: { width: 390, height: 780 }, colorScheme: 'dark', storage: { ...login('tok-u2'), 'mudrlant.conquestInvitesSeen': JSON.stringify({ [created.id]: 1, [uuid(3)]: 1 }) } });
        ({ tab, log } = guest);
        await tab.waitForSelector('#conquest-wait [data-action="conquest-invite"]', { timeout: 15000 });
        assert.match((await tab.textContent('#conquest-wait')).replace(/\s+/g, ' '), /Dobývání\s*2\s*Jana Nováková tě zve Evropa · 20 min Přidat se/);
        assert.ok(await tab.$('#waiting-section #conquest-wait'), 'pozvánka je v části Čeká na tebe');
        assert.match((await tab.textContent('#conquest-card')).replace(/\s+/g, ' '), /Dobývání.*Pozvánky do her: 2/);
        assert.equal(await tab.getAttribute('#conquest-wait [data-cq-invite-badge]', 'aria-label'), 'Pozvánky do her: 2');
        assert.equal(await tab.locator('#dialog-overlay').count(), 0, 'viděné pozvánky se oknem znovu neukážou');
        await shot(tab, 'karta-pozvanka-390-dark');
        // Přidat se z karty: otevře se rozcestník (pozvánky v Mých hrách) a nad ním Barva a znak; zatím zavřít
        await tab.click('#conquest-wait [data-action="conquest-invite"]');
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Tvoje barva a znak');
        await tab.waitForSelector(`#conquest-hub [data-cq-invite="${created.id}"]`);
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        assert.equal((await tab.textContent('[data-cq-tab="mine"] [data-cq-invite-count]')).replace(/\s+/g, ' ').trim(), 'Pozvánky: 2');
        assert.match((await tab.textContent(`[data-cq-invite="${created.id}"]`)).replace(/\s+/g, ' '), /Jana Nováková tě zve do hry Evropa · 20 min · 1\/4 Odmítnout Přidat se/, 'hlavní akce vpravo');
        assert.match((await tab.textContent(`[data-cq-invite="${uuid(3)}"]`)).replace(/\s+/g, ' '), /Eva Mistr tě zve do hry Asie · 1 den · 1\/3/);
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'Moje hry s pozvánkami se vejdou na 390×780');
        await shot(tab, 'moje-hry-pozvanky-390-dark');
        // Odmítnout Evinu pozvánku
        await tab.click(`[data-cq-decline="${uuid(3)}"]`);
        await toast(tab, /^Pozvánka odmítnuta\.$/);
        await tab.waitForFunction((gid) => !document.querySelector(`[data-cq-invite="${gid}"]`), uuid(3));
        assert.ok(db.invites.find(i => i.game === uuid(3)).declined);
        // Klepnutí na upozornění „Jana Nováková tě zve do hry“: rovnou Barva a znak (barvu Jany vybrat nejde)
        await tab.evaluate((value) => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'push-open', tab: '', vyzva: '', dobyvani: value, kind: 'conquest_invite' } })), created.code);
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Tvoje barva a znak');
        assert.equal(await tab.getAttribute('[data-cq-color="cervena"]', 'disabled'), '', 'barva Jany je obsazená');
        await tab.keyboard.press('Escape');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        // Přidat se tlačítkem v Mých hrách: barva a znak, pak lobby hry (bez kódu, i když je soukromá)
        await tab.click(`[data-cq-accept="${created.id}"]`);
        await tab.waitForSelector('[data-cq-color="modra"]');
        await tab.click('[data-cq-color="modra"]');
        await tab.click('[data-cq="look-done"]');
        await tab.waitForSelector(`[data-cq-lobby-detail="${created.id}"]`);
        const join = db.calls.filter(call => call.name === 'conquest_join').pop().body;
        assert.deepEqual([join.game, join.join_code, join.colour], [created.id, '', 'modra']);
        assert.match((await tab.textContent('[data-cq-lobby-detail] ul')).replace(/\s+/g, ' '), /Jana Nováková\s*správce\s*Ještě ne\s*Petr Svoboda \(ty\)\s*Ještě ne\s*Eva Mistr\s*Pozváno\s*Volné místo\s*$/);
        assert.equal(db.invites.filter(i => i.user === 'u-2' && !i.declined).length, 0, 'pozvánka po přidání zmizela');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await shot(tab, 'pozvany-v-lobby-390-dark');
        // V Mých hrách už pozvánky nejsou (Evina odmítnutá, do Janiny hry se Petr přidal)
        await tab.click('[data-cq-lobby-detail] [data-cq="hub"]');
        await tab.click('#conquest-hub [data-cq-tab="mine"]');
        await tab.waitForSelector(`[data-cq-lobby="${created.id}"]`);
        assert.equal(await tab.locator('[data-cq-invite]').count(), 0);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await guest.context.close();
    });
    // Pozvánka po otevření aplikace (i bez upozornění): okno „Eva Mistr tě zve do Dobývání: Evropa · 3 dny“ s Přijmout /
    // Odmítnout / Později, jednou za pozvánku; odznak na řádku Dobývání a na záložce Soupeři ve spodní liště; nová pozvánka po návratu do aplikace
    await t.test('pozvánka po otevření aplikace na 360×640: okno jednou za pozvánku (Později), odznak na kartě i záložce, nová po návratu do aplikace (Odmítnout), Přijmout', async () => {
        const db = newDb();
        db.invites = [{ game: uuid(1), user: 'u-2', by: 'u-3', declined: false }];
        const promptTitle = (tab) => tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Pozvánka do Dobývání', null, { timeout: 15000 });
        const guest = await start(db, { colorScheme: 'light', storage: login('tok-u2') });
        let { tab, log, context } = guest;
        await promptTitle(tab);
        assert.match((await tab.textContent(`[data-cq-invite-prompt="${uuid(1)}"]`)).replace(/\s+/g, ' '), /Eva Mistr tě zve do Dobývání: Evropa · 3 dny/);
        assert.deepEqual(await tab.$$eval('#dialog-overlay [data-cq-prompt]', buttons => buttons.map(button => button.textContent.trim())), ['Přijmout', 'Odmítnout', 'Později']);
        assert.ok(await dialogFits(tab, 640), 'okno s pozvánkou se vejde na 360×640');
        assert.equal(await tab.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
        await tab.waitForTimeout(300);
        await shot(tab, 'pozvanka-okno-360');
        // Později: okno zmizí, pozvánka zůstane v řádku Čeká na tebe s odznakem a v odznaku záložky Soupeři
        await tab.click('#dialog-overlay [data-cq-prompt="later"]');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        await tab.waitForSelector('#conquest-wait [data-cq-invite-badge]');
        assert.equal(await tab.getAttribute('#conquest-wait [data-cq-invite-badge]', 'aria-label'), 'Pozvánka do hry');
        await tab.waitForFunction(() => { const badge = document.querySelector('#app-nav [data-nav="souperi"] [data-nav-badge]'); return Boolean(badge) && !badge.classList.contains('hidden') && badge.textContent.trim() === '1'; });
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
        await shot(tab, 'pozvanka-karta-odznak-360');
        assert.equal(db.calls.filter(call => call.name === 'conquest_decline_invite').length, 0, 'Později pozvánku neodmítne');
        // Po obnovení stránky (i na záložce Dnes) se stejná pozvánka znovu nenabízí, odznak záložky Soupeři zůstává
        await tab.evaluate(() => sessionStorage.setItem('mudrlant.nav', 'dnes'));
        await tab.reload();
        await nav.waitForHome(tab);
        assert.equal(await nav.currentTab(tab), 'dnes');
        await tab.waitForFunction(() => { const badge = document.querySelector('#app-nav [data-nav="souperi"] [data-nav-badge]'); return Boolean(badge) && !badge.classList.contains('hidden') && badge.textContent.trim() === '1'; }, null, { timeout: 15000 });
        await tab.waitForTimeout(800);
        assert.equal(await tab.locator('#dialog-overlay').count(), 0, 'viděná pozvánka nenaléhá');
        // Nová pozvánka (Jana do Česka): po návratu do aplikace (ověření nejvýš jednou za 5 minut) okno i na záložce Dnes
        db.invites.push({ game: uuid(2), user: 'u-2', by: 'u-1', declined: false });
        await tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        await tab.waitForTimeout(800);
        assert.equal(await tab.locator('#dialog-overlay').count(), 0, 'dřív než za 5 minut se server znovu neptá');
        await tab.clock.setFixedTime(new Date(Date.parse(NOW) + 6 * 60000));
        await tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        await promptTitle(tab);
        assert.match((await tab.textContent(`[data-cq-invite-prompt="${uuid(2)}"]`)).replace(/\s+/g, ' '), /Jana Nováková tě zve do Dobývání: Česko · 12 h/);
        assert.ok(await reviveDialogFits(tab, 640));
        await shot(tab, 'pozvanka-okno-navrat-360');
        await tab.click('#dialog-overlay [data-cq-prompt="decline"]');
        await toast(tab, /^Pozvánka odmítnuta\.$/);
        assert.ok(db.invites.find(i => i.game === uuid(2)).declined);
        await tab.waitForFunction(() => { const badge = document.querySelector('#app-nav [data-nav="souperi"] [data-nav-badge]'); return Boolean(badge) && !badge.classList.contains('hidden') && badge.textContent.trim() === '1'; });
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
        // Jiné zařízení (nic viděného): Přijmout → Barva a znak pro hru, do které Eva zve
        ({ tab, log, context } = await start(db, { colorScheme: 'dark', storage: login('tok-u2') }));
        await promptTitle(tab);
        await shot(tab, 'pozvanka-okno-360-dark');
        await tab.click('#dialog-overlay [data-cq-prompt="accept"]');
        await tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Tvoje barva a znak', null, { timeout: 15000 });
        await tab.waitForSelector(`#conquest-hub [data-cq-invite="${uuid(1)}"]`);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // Amerika (vysoká mapa): celé pořadí šesti hráčů pod mapou, kolo v kartuši (i poslední), námořní spoje Karibiku, Grónsko
    // a Francouzská Guyana jako území; plynulé přiblížení kolečkem a posun (měření snímků při 4× zpomaleném procesoru, PERF=1 vypíše)
    const america = ({ round = 2 } = {}) => {
        const db = newDb();
        const g = db.games[0];
        g.map = 'amerika';
        const users = ['u-1', 'u-2', 'u-3', 'u-4', 'u-5', 'u-6'];
        ['Karel Dvořák', 'Lucie Malá', 'Ondřej Veselý'].forEach((name, i) => { db.profiles[`u-${i + 4}`] = player(`u-${i + 4}`, name, '🐯'); });
        const colors = ['cervena', 'modra', 'zelena', 'zluta', 'fialova', 'oranzova'];
        g.players = users.map((user, seat) => ({ user, seat, flag_color: colors[seat], emblem: 'lev', ready: true }));
        const homes = ['Q30', 'Q155', 'Q96', 'Q739', 'Q414', 'Q16'];
        // Kola po 10 min, hra 80 min: round = období od 0 (2 = kolo 3 z 8, 7 = poslední)
        g.period = 'min10'; g.minutes = 80; g.hours = 2; g.periodNo = round;
        g.status = 'running'; g.started_at = new Date(Date.parse(NOW) - (round * 10 + 5) * 60000).toISOString(); g.ends_at = new Date(Date.parse(g.started_at) + 80 * 60000).toISOString();
        g.territories = MAPS.amerika.t.map((item, i) => ({ t: item.id, o: homes.includes(item.id) ? users[homes.indexOf(item.id)] : i % 3 ? users[i % 6] : null, l: 0, h: homes.includes(item.id), p: false }));
        g.moves = homes.map((t, i) => ({ id: i + 1, u: users[i], k: 'home', t, r: 'home', n: 0, at: NOW }));
        g.players.forEach(p => { p.score = g.territories.filter(x => x.o === p.user).length; p.score_at = NOW; });
        return db;
    };
    // Česko: Středočeský kraj dobyl hráč a Praha je (druhý prstenec téhož směru) uvnitř; klepnutí na Prahu musí vybrat Prahu, ne kraj
    await t.test('Česko: klepnutí na Prahu uvnitř dobytého Středočeského kraje vybere Prahu (ne kraj) a ukáže útok na Prahu', async () => {
        const db = newDb();
        const g = db.games[0];
        g.map = 'cesko';
        g.players = ['u-1', 'u-2'].map((user, seat) => ({ user, seat, flag_color: ['cervena', 'modra'][seat], emblem: 'lev', ready: true }));
        g.period = 'min10'; g.minutes = 80; g.hours = 2; g.periodNo = 1;
        g.status = 'running'; g.started_at = new Date(Date.parse(NOW) - 15 * 60000).toISOString(); g.ends_at = new Date(Date.parse(g.started_at) + 80 * 60000).toISOString();
        g.territories = MAPS.cesko.t.map(item => ({ t: item.id, o: item.id === 'Q188399' ? 'u-1' : item.id === 'Q1085' ? 'u-2' : item.id === 'Q46070' ? 'u-2' : null, l: 0, h: item.id === 'Q188399', p: false }));
        g.moves = [{ id: 1, u: 'u-1', k: 'home', t: 'Q188399', r: 'home', n: 0, at: NOW }, { id: 2, u: 'u-2', k: 'home', t: 'Q46070', r: 'home', n: 0, at: NOW }];
        g.players.forEach(p => { p.score = g.territories.filter(x => x.o === p.user).length; p.score_at = NOW; });
        const { context, tab, log } = await start(db, { viewport: { width: 390, height: 780 } });
        await tab.waitForFunction(() => /Tahy \d\/\d/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        const centre = await tab.evaluate(() => { const svg = document.querySelector('[data-cq-map] svg'); const point = svg.createSVGPoint(); const praha = svg.querySelector('.cq-hit[data-t="Q1085"]').getBBox(); point.x = praha.x + praha.width / 2; point.y = praha.y + praha.height / 2; const at = point.matrixTransform(svg.getScreenCTM()); return { x: at.x, y: at.y }; });
        assert.equal(await tab.evaluate(({ x, y }) => document.elementFromPoint(x, y).closest('[data-t]').dataset.t, centre), 'Q1085', 'pod prstem je Praha');
        await tab.mouse.click(centre.x, centre.y);
        await tab.waitForSelector('[data-cq-sheet] [data-cq="attack"]');
        assert.match(await tab.textContent('[data-cq-sheet]'), /Praha/);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    const openAmerica = async (db, options) => {
        const page = await start(db, options);
        await page.tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await page.tab.click('#conquest-wait [data-action="conquest-play"]');
        await page.tab.waitForSelector('#conquest-game [data-cq-map] svg');
        return page;
    };
    for (const [width, height, colorScheme, inset] of [[360, 640, 'light', 0], [390, 780, 'dark', 0], [412, 915, 'light', 56]]) {
        await t.test(`Amerika ${width}×${height}${inset ? ` s horním výřezem ${inset} px` : ''} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): celé pořadí pod mapou, kolo v kartuši, spoje Karibiku, Grónsko a Francouzská Guyana`, async () => {
            const { context, tab, log } = await start(america(), { viewport: { width, height }, colorScheme });
            await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
            await tab.click('#conquest-wait [data-action="conquest-play"]');
            await tab.waitForSelector('#conquest-game [data-cq-map] svg');
            // Hlavička aplikace ve hře nezabírá místo; horní výřez displeje (safe-area-inset-top) má na starosti lišta hry
            assert.equal(await tab.evaluate(() => getComputedStyle(document.getElementById('app-header')).display), 'none');
            if (inset) await tab.evaluate((px) => { document.getElementById('conquest-game').style.paddingTop = `${px}px`; }, inset);
            assert.equal(await tab.locator('.cq-hit').count(), MAPS.amerika.t.length);
            for (const id of ['Q223', 'Q3769']) assert.equal(await tab.locator(`.cq-hit[data-t="${id}"]`).count(), 1, `${id} je území`);
            assert.equal(await tab.locator('.cq-routes path').count(), MAPS.amerika.sea.length, 'tečkované námořní spoje');
            assert.equal((await tab.textContent('[data-cq-rounds]')).trim(), 'kolo 3 z 8');
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 });
            // Pořadí: všech šest řádků celých uvnitř panelu i obrazovky, mapa zůstane velká
            const layout = await tab.evaluate(() => {
                const panel = document.querySelector('[data-cq-panel]').getBoundingClientRect();
                const rows = [...document.querySelectorAll('[data-cq-players] li')].map(li => li.getBoundingClientRect());
                const map = document.querySelector('[data-cq-wrap]').getBoundingClientRect();
                return { rows: rows.length, hidden: rows.filter(r => r.bottom > panel.bottom + 0.5 || r.bottom > innerHeight || r.height < 10).length, map: Math.round(map.height) };
            });
            assert.equal(layout.rows, 6);
            assert.equal(layout.hidden, 0, `pořadí celé vidět: ${JSON.stringify(layout)}`);
            assert.ok(layout.map >= 220, `mapa zůstane velká: ${JSON.stringify(layout)}`);
            await tab.waitForTimeout(300);
            await shot(tab, `amerika-${width}x${height}-${colorScheme}`);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }
    await t.test('Amerika: poslední kolo v kartuši zvýrazněné; přiblížení kolečkem na Karibik', async () => {
        const { context, tab, log } = await openAmerica(america({ round: 7 }), { viewport: { width: 390, height: 780 } });
        assert.equal((await tab.textContent('[data-cq-rounds]')).trim(), 'poslední kolo');
        assert.equal(await tab.locator('[data-cq-rounds].cq-rounds-last').count(), 1);
        await shot(tab, 'amerika-posledni-kolo-390');
        const point = await tab.evaluate(() => {
            const svg = document.querySelector('[data-cq-map] svg');
            const ctm = svg.getScreenCTM();
            const label = svg.querySelector('[data-label="Q766"]');
            const x = Number(label.getAttribute('x')), y = Number(label.getAttribute('y'));
            return { x: ctm.a * x + ctm.e, y: ctm.d * y + ctm.f };
        });
        await tab.mouse.move(point.x, point.y);
        for (let i = 0; i < 6; i++) { await tab.mouse.wheel(0, -200); await tab.waitForTimeout(30); }
        await tab.waitForSelector('[data-cq="zoom-reset"].flex');
        await tab.waitForTimeout(500);
        assert.ok(await settledWidth(tab) < MAPS.amerika.w / 3, 'přiblíženo');
        assert.equal(await tab.evaluate(() => document.querySelector('[data-cq-map] svg').style.transform || ''), '', 'po gestu bez dočasné transformace');
        await shot(tab, 'amerika-karibik-390');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });
    await t.test('Amerika: plynulé přiblížení a posun mapy při 4× pomalejším procesoru (odstup snímků)', async () => {
        const { context, tab, log } = await openAmerica(america(), { viewport: { width: 390, height: 780 } });
        await tab.waitForTimeout(500);
        const cdp = await context.newCDPSession(tab);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.PERF_RATE) || 4 });
        // Gesto ze stránky: v každém snímku jedna událost (kolečko dovnitř, tažení, kolečko ven)
        const frames = await tab.evaluate(() => new Promise(resolve => {
            const holder = document.querySelector('[data-cq-map]');
            const rect = holder.getBoundingClientRect();
            const cx = rect.left + rect.width * 0.45, cy = rect.top + rect.height * 0.45;
            const times = [];
            let i = 0;
            const tick = (now) => {
                times.push(now);
                // Mapa se během gesta nikdy netransformuje jako vrstva (obří plocha by přetekla paměť grafiky telefonu: čtverečky, černá obrazovka)
                if (document.querySelector('[data-cq-map] svg').style.transform) window.cqTransformed = true;
                const at = (dx, dy) => ({ pointerId: 7, clientX: cx + dx, clientY: cy + dy, bubbles: true, isPrimary: true });
                if (i < 50) holder.dispatchEvent(new WheelEvent('wheel', { deltaY: -40, clientX: cx, clientY: cy, bubbles: true, cancelable: true }));
                else if (i === 50) holder.dispatchEvent(new PointerEvent('pointerdown', at(0, 0)));
                else if (i < 100) holder.dispatchEvent(new PointerEvent('pointermove', at((i - 50) * 4, (i - 50) * 3)));
                else if (i === 100) holder.dispatchEvent(new PointerEvent('pointerup', at(200, 150)));
                else holder.dispatchEvent(new WheelEvent('wheel', { deltaY: 40, clientX: cx, clientY: cy, bubbles: true, cancelable: true }));
                i += 1;
                if (i <= 150) requestAnimationFrame(tick); else resolve(times.slice(1).map((time, k) => time - times[k]));
            };
            requestAnimationFrame(tick);
        }));
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const sorted = [...frames].sort((a, b) => a - b);
        const stats = { frames: frames.length, mean: Number((frames.reduce((sum, f) => sum + f, 0) / frames.length).toFixed(1)), p95: Number(sorted[Math.floor(frames.length * 0.95)].toFixed(1)), max: Number(sorted[frames.length - 1].toFixed(1)), over50: frames.filter(f => f > 50).length };
        if (process.env.PERF) console.log(`Snímky přiblížení a posunu: ${JSON.stringify(stats)}${process.env.PERF === "2" ? ` ${frames.map(f => Math.round(f)).join(" ")}` : ""}`);
        assert.ok(stats.mean < 40, `průměrný snímek ${JSON.stringify(stats)}`);
        assert.ok(!(await tab.evaluate(() => window.cqTransformed)), 'mapa se během gesta netransformuje, mění se jen viewBox');
        // Po gestu: výřez mapy ve viewBox, bez dočasné transformace
        await tab.waitForTimeout(400);
        assert.equal(await tab.evaluate(() => document.querySelector('[data-cq-map] svg').style.transform || ''), '');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    // Boti pro všechny (blok 42): běžný hráč (bez vývojářského režimu) přidá boty v Založit hru i v lobby, obtížnosti míchá, odebere bota;
    // štítky botů v lobby i ve hře, XP za hru podle průměru botů; snímky Založit hru (po přestavbě) a oken s boty
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        await t.test(`boti ${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim): Založit hru s boty, lobby se štítky, odebrat a přidat bota, XP za hru`, async () => {
            const db = newDb();
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.click('#conquest-card');
            await tab.waitForSelector('#conquest-hub');
            await tab.click('[role="tab"][data-cq-tab="create"]');
            await tab.click('[data-cq-set="map"][data-value="evropa"]');
            // Hra na dny: zkušební databáze bez schématu 109 dává ve dvou odměnu jen za ni
            await tab.click('[data-cq-tempo="tazeni"]');
            await tab.waitForSelector('[data-cq-form] button[type="submit"]');
            await tab.waitForFunction(() => document.querySelectorAll('[data-cq-form] .cq-thumb-frame path').length > 10, null, { timeout: 15000 });
            assert.equal(await tab.locator('[data-cq-dev]').count(), 0, 'bez vývojářského režimu');
            assert.match((await tab.textContent('[data-cq="bots-pick"]')).replace(/\s+/g, ' '), /Bez botů\s*XP za hru: 100 %/);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'Založit hru se vejde bez posouvání');
            await shot(tab, `zalozit-${width}-${colorScheme}`);
            // Okno Boti: Super Mudrlant a Mudrlátko (obtížnosti jde míchat), XP podle průměru
            await tab.click('[data-cq="bots-pick"]');
            await tab.waitForSelector('[data-cq-bots]');
            assert.equal(await tab.locator('[data-cq-bot-level]').count(), 3);
            assert.match(await tab.textContent('[data-cq-bots]'), /Mudrlátko[^]*Mudrlant[^]*Super Mudrlant/);
            await tab.click('[data-cq-bot-step="hard"][data-delta="1"]');
            await tab.click('[data-cq-bot-step="easy"][data-delta="1"]');
            assert.equal(await tab.textContent('[data-cq-bots-xp]'), 'XP za hru: 60 %');
            await tab.click('[data-cq-bot-step="hard"][data-delta="-1"]');
            assert.equal(await tab.textContent('[data-cq-bots-xp]'), 'XP za hru: 20 %', 'jen Mudrlátko: 20 %');
            await tab.click('[data-cq-bot-step="hard"][data-delta="1"]');
            const dialogFit = await tab.evaluate(() => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return { over: box.scrollHeight - box.clientHeight, top: rect.top, bottom: rect.bottom }; });
            assert.ok(dialogFit.over <= 0 && dialogFit.top >= 0 && dialogFit.bottom <= height, `okno Boti se vejde: ${JSON.stringify(dialogFit)}`);
            await shot(tab, `boti-okno-${width}-${colorScheme}`);
            await tab.click('[data-cq-bots-done]');
            await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
            assert.match((await tab.textContent('[data-cq="bots-pick"]')).replace(/\s+/g, ' '), /2 boti\s*XP za hru: 60 %/);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'Založit hru s boty se vejde');
            await shot(tab, `zalozit-boti-${width}-${colorScheme}`);
            await tab.click('[data-cq-form] button[type="submit"]');
            await tab.waitForSelector('[data-cq-lobby-detail] [data-cq-bot-row]');
            assert.deepEqual(db.calls.filter(call => call.name === 'conquest_add_bots').map(call => [call.body.how_many, call.body.difficulty]), [[1, 'easy'], [1, 'hard']]);
            assert.deepEqual(await tab.$$eval('[data-cq-bot-row] [data-cq-bot-badge]', badges => badges.map(badge => badge.textContent.trim())), ['Bot Mudrlátko', 'Bot Super Mudrlant']);
            assert.equal(await tab.textContent('[data-cq-lobby-xp]'), 'XP za hru: 60 %');
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'lobby s boty se vejde');
            await shot(tab, `boti-lobby-${width}-${colorScheme}`);
            // Odebrat Super Mudrlanta: zbude Mudrlátko (20 % XP); přidat Mudrlanta v lobby (průměr 35 %)
            const hard = await tab.getAttribute('[data-cq-bot-row]:has([data-cq-bot-badge="hard"])', 'data-cq-bot-row');
            await tab.click(`[data-cq="bot-remove"][data-bot="${hard}"]`);
            await tab.waitForFunction(() => document.querySelectorAll('[data-cq-bot-row]').length === 1);
            assert.equal(await tab.textContent('[data-cq-lobby-xp]'), 'XP za hru: 20 %');
            assert.ok(db.calls.some(call => call.name === 'conquest_remove_bot' && call.body.bot === hard));
            await tab.click('[data-cq="bot-add"]');
            await tab.waitForSelector('[data-cq-bots]');
            assert.match(await tab.textContent('[data-cq-bots-done]'), /Přidat bota/);
            await tab.click('[data-cq-bot-step="medium"][data-delta="1"]');
            assert.equal(await tab.textContent('[data-cq-bots-xp]'), 'XP za hru: 35 %', 'v lobby počítá i s boty, kteří už ve hře jsou');
            await tab.click('[data-cq-bots-done]');
            await tab.waitForFunction(() => document.querySelectorAll('[data-cq-bot-row]').length === 2);
            assert.equal(await tab.textContent('[data-cq-lobby-xp]'), 'XP za hru: 35 %');
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });
    }

    // Rychlá hra (schéma 43): boty přidává správce lobby = kdo je v lobby nejdéle; štítek „správce lobby“; po jeho odchodu je správcem další.
    // Jména botů ze schématu se na 360×640 nezkracují v lobby (řádek Super Mudrlanta s křížkem) ani v pořadí; snímky lobby a pořadí
    await t.test('Rychlá hra: správce lobby přidává boty, ostatní ne; po jeho odchodu další; jména botů se na 360×640 nezkracují v lobby ani v pořadí', async () => {
        const db = newDb();
        const g = db.games[1];
        g.max_players = 3;
        g.players.push({ user: 'u-2', seat: 0, flag_color: 'modra', emblem: 'orel', ready: false });
        const { context, tab, log } = await start(db);
        await tab.click('#conquest-card');
        await tab.waitForSelector('#conquest-hub');
        await tab.click('[role="tab"][data-cq-tab="lobby"]');
        await tab.click(`[data-cq-join="${uuid(2)}"]`);
        await tab.waitForSelector('[data-cq-look]');
        await tab.click('[data-cq="look-done"]');
        await tab.waitForSelector('[data-cq-lobby-detail] [data-cq-admin]');
        // Petr se přidal dřív: je správce, Jana (ty) boty přidat nemůže
        assert.equal(await tab.locator('[data-cq="bot-add"]').count(), 0, 'kdo přišel později, Přidat bota nemá');
        assert.match((await tab.textContent('[data-cq-lobby-detail] li:has([data-cq-admin])')).replace(/\s+/g, ' '), /Petr Svoboda\s*správce/);
        assert.equal(await tab.locator('[data-cq-admin]').count(), 1);
        await shot(tab, 'rychla-spravce-jiny-360');
        // Petr odejde: správcem je Jana
        g.players = g.players.filter(p => p.user !== 'u-2');
        await tab.reload();
        await tab.waitForSelector('#conquest-card', { timeout: 30000 });
        await tab.click('#conquest-card');
        await tab.waitForSelector(`[data-cq-lobby="${uuid(2)}"]`);
        await tab.click(`[data-cq-lobby="${uuid(2)}"]`);
        await tab.waitForSelector('[data-cq="bot-add"]');
        assert.match((await tab.textContent('[data-cq-lobby-detail] li:has([data-cq-admin])')).replace(/\s+/g, ' '), /Jana Nováková \(ty\)\s*správce/);
        await tab.click('[data-cq="bot-add"]');
        await tab.waitForSelector('[data-cq-bots]');
        await tab.click('[data-cq-bot-step="hard"][data-delta="1"]');
        await tab.click('[data-cq-bots-done]');
        await tab.waitForSelector('[data-cq-bot-row]');
        assert.deepEqual(db.calls.filter(call => call.name === 'conquest_add_bots').map(call => call.body.difficulty), ['hard']);
        assert.equal(await tab.locator('[data-cq-bot-row] [data-cq-admin]').count(), 0, 'bot správcem není');
        // Každé jméno z nabídky v řádku Super Mudrlanta (nejširší štítek, křížek Odebrat) se vejde celé na jeden řádek
        // (text se nikdy nezkracuje třemi tečkami, dlouhé jméno by se zalomilo; boti mají jména tak krátká, že se nezalomí)
        const clipped = (row, names) => tab.evaluate(([row, names]) => {
            const el = document.querySelector(row).querySelector('span.wrap-anywhere');
            const old = el.textContent;
            const lines = () => { const range = document.createRange(); range.selectNodeContents(el); return new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top))).size; };
            const bad = names.filter(name => { el.textContent = name; return lines() > 1 || el.scrollWidth > el.clientWidth; }).map(name => { el.textContent = name; return `${name} (${lines()} ř., ${el.scrollWidth} > ${el.clientWidth})`; });
            el.textContent = old;
            return bad;
        }, [row, names]);
        const all = [...BOT_NAMES.easy, ...BOT_NAMES.medium, ...BOT_NAMES.hard];
        assert.ok(all.length >= 60, `jmen ${all.length}`);
        assert.deepEqual(await clipped('[data-cq-bot-row]:has([data-cq-bot-badge="hard"])', all), [], 'lobby: žádné jméno bota se nezkrátí');
        assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'lobby se správcem a botem se vejde');
        await shot(tab, 'rychla-spravce-boti-360');
        // Druhý bot: hra je plná a začne; v pořadí (tři hráči, plné štítky) se jména také nezkracují
        await tab.click('[data-cq="bot-add"]');
        await tab.waitForSelector('[data-cq-bots]');
        await tab.click('[data-cq-bot-step="medium"][data-delta="1"]');
        await tab.click('[data-cq-bots-done]');
        await tab.waitForSelector('#conquest-game [data-cq-players] [data-cq-bot-badge="hard"]', { timeout: 15000 });
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        await tab.waitForTimeout(500);
        await shot(tab, 'rychla-boti-poradi-360');
        assert.deepEqual(await clipped('#conquest-game .cq-rank-row:has([data-cq-bot-badge="hard"])', all), [], 'pořadí: žádné jméno bota se nezkrátí');
        assert.deepEqual(await clipped('#conquest-game .cq-rank-row:has([data-cq-bot-badge="medium"])', all), []);
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    await t.test('boti ve hře: štítek s obtížností v pořadí a kronice; poslední kolo dohrané všemi = konec hry hned, výsledek s XP podle botů', async () => {
        const db = running();
        db.endEarly = true;
        db.xpShare = 50;
        const g = db.games[0];
        g.actions = 1;
        g.ends_at = '2026-11-12T10:00:00Z';
        db.profiles['bot-7'] = player('bot-7', 'Ozubec', '🤖');
        g.players.push({ user: 'bot-7', seat: 2, flag_color: 'zelena', emblem: 'drak', ready: true, bot: 'medium', score: 1, score_at: NOW });
        g.territories.find(x => x.t === 'Q29').o = 'bot-7';
        g.moves.push({ id: 3, u: 'bot-7', k: 'attack', t: 'Q29', r: 'capture', n: 0, at: NOW, ok: true, l: 0 });
        g.moves.push({ id: 4, u: 'u-2', k: 'fortify', t: 'Q20', r: 'fortify', n: 0, at: NOW, ok: true, l: 1 });
        g.moves.push({ id: 5, u: 'bot-7', k: 'fortify', t: 'Q29', r: 'fortify', n: 0, at: NOW, ok: true, l: 1 });
        const { context, tab, log } = await start(db, { reducedMotion: 'reduce' });
        await tab.waitForFunction(() => /Tahy 1\/1/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.equal(await tab.locator('#conquest-game [data-cq-bot-badge="medium"]').count() >= 1, true, 'štítek bota v pořadí');
        assert.match(await tab.textContent('[data-cq-next]'), /Poslední kolo · konec po dohrání/);
        await shot(tab, 'boti-hra-360');
        // Můj poslední tah: všichni dohráli poslední kolo, hra skončí hned a ukáže výsledek
        await tapTerritory(tab, 'Q213');
        await tab.click('[data-cq="build"][data-build="fortify"], [data-cq="fortify"]');
        await tab.waitForSelector('[data-cq-answer]');
        await tab.click('[data-cq-answer="0"]');
        await tab.waitForSelector('[data-cq-result]', { timeout: 15000 });
        assert.match(await tab.textContent('[data-cq-result]'), /Hra s boty: 50 % XP/);
        assert.equal(db.calls.filter(call => call.name === 'conquest_claim' && !call.body.confirm).length, 1);
        await shot(tab, 'boti-konec-hned-360');
        assert.deepEqual(log.errors, []);
        assert.deepEqual(log.csp, []);
        await context.close();
    });

    // --- Schéma 109: odměna s potvrzením a stropem, odebrání hráče, opuštění hry ---
    const xpOf = (tab) => tab.evaluate(() => { const p = JSON.parse(localStorage.getItem('mudrlant.progress') || '{}'); return [p.xp || 0, (p.counters || {}).conquestWins || 0]; });
    const dialogBox = (tab) => tab.evaluate(() => { const box = document.querySelector('#dialog-overlay > div'); const rect = box.getBoundingClientRect(); return { over: box.scrollHeight - box.clientHeight, top: rect.top, bottom: rect.bottom }; });
    // Dohraná hra tří hráčů, ve které má u-1 dané místo
    const finished = (place = 1) => {
        const db = running();
        db.v109 = true;
        const g = db.games[0];
        g.status = 'finished';
        g.ends_at = '2026-11-11T09:00:00Z';
        g.players.push({ user: 'u-3', seat: 2, flag_color: 'zelena', emblem: 'drak', ready: true, score: 1 });
        [...g.players].sort((a, b) => (a.user === 'u-1' ? -1 : b.user === 'u-1' ? 1 : 0)).forEach((p, i) => { p.place = i === 0 ? place : i < place ? i : i + 1; });
        g.moves.push({ id: 3, u: 'u-1', k: 'attack', t: 'Q40', r: 'capture', n: 1, at: NOW });
        return db;
    };
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark']]) {
        const size = `${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim)`;
        await t.test(`odebrání hráče na ${size}: správce lobby uvolní místo, odebraný dostane zprávu jednou; lobby řekne, kdy odměna nebude`, async () => {
            const db = newDb();
            db.v109 = true;
            db.rewardsLeft = 2;
            db.games.push({ id: uuid(5), creator: 'u-1', map: 'evropa', max_players: 2, hours: 1, minutes: 60, period: 'min10', actions: 3, visibility: 'private', code: 'SPR234', preset: null, status: 'lobby', created_at: NOW,
                players: [{ user: 'u-1', seat: 0, flag_color: 'cervena', emblem: 'lev', ready: true }, { user: 'u-2', seat: 1, flag_color: 'modra', emblem: 'orel', ready: false }] });
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.click('#conquest-card');
            await tab.waitForSelector(`[data-cq-lobby="${uuid(5)}"]`);
            assert.match(await tab.textContent('[data-cq-rewards-left]'), /Dnes ještě 2 hry s odměnou/);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'Moje hry se vejdou');
            await shot(tab, `109-moje-hry-${width}-${colorScheme}`);
            // Petr má otevřené lobby na druhém telefonu
            const guest = await start(db, { viewport: { width, height }, colorScheme, storage: login('tok-u2') });
            await guest.tab.click('#conquest-card');
            await guest.tab.click(`[data-cq-lobby="${uuid(5)}"]`);
            await guest.tab.waitForSelector('[data-cq-lobby-detail]');
            assert.equal(await guest.tab.locator('[data-cq="player-kick"]').count(), 0, 'odebírá jen správce');
            await tab.click(`[data-cq-lobby="${uuid(5)}"]`);
            await tab.waitForSelector('[data-cq="player-kick"][data-player="u-2"]');
            assert.match(await tab.textContent('[data-cq-reward-note="info"]'), /Ve dvou je odměna až od 20 minut hry\./);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'lobby se vejde');
            await shot(tab, `109-lobby-spravce-${width}-${colorScheme}`);
            await tab.click('[data-cq="player-kick"]');
            await tab.waitForSelector('[data-cq-ask]');
            assert.match(await tab.textContent('#dialog-overlay'), /Odebrat hráče[^]*Petr Svoboda ještě nechce hrát[^]*jen na pozvání/);
            const box = await dialogBox(tab);
            assert.ok(box.over <= 0 && box.top >= 0 && box.bottom <= height, JSON.stringify(box));
            await tab.waitForTimeout(400);
            await shot(tab, `109-odebrat-${width}-${colorScheme}`);
            await tab.click('[data-cq-ask-yes]');
            await tab.waitForFunction(() => !document.getElementById('dialog-overlay') && !document.querySelector('[data-cq="player-kick"]'));
            assert.deepEqual(db.calls.filter(call => call.name === 'conquest_kick').map(call => call.body), [{ game: uuid(5), player: 'u-2' }]);
            // Odebraný: lobby se samo zavře a přijde zpráva, po novém otevření už ne
            await guest.tab.waitForFunction(() => (document.getElementById('dialog-overlay') || { dataset: {} }).dataset.title === 'Odebrání ze hry', null, { timeout: 20000 });
            assert.match(await guest.tab.textContent('[data-cq-ask]'), /Správce lobby uvolnil tvoje místo ve hře Evropa[^]*jen na pozvání/);
            await guest.tab.waitForTimeout(400);
            await shot(guest.tab, `109-odebrany-${width}-${colorScheme}`);
            await guest.tab.click('[data-cq-ask-no]');
            assert.equal(await guest.tab.locator('[data-cq-lobby-detail]').count(), 0);
            await guest.tab.reload();
            await guest.tab.waitForSelector('#conquest-card');
            await guest.tab.click('#conquest-card');
            await guest.tab.waitForSelector('[data-cq-rewards-left]');
            await guest.tab.waitForTimeout(500);
            assert.equal(await guest.tab.locator('#dialog-overlay').count(), 0, 'zpráva jen jednou');
            for (const page of [log, guest.log]) { assert.deepEqual(page.errors, []); assert.deepEqual(page.csp, []); }
            await guest.context.close();
            await context.close();
        });

        await t.test(`opuštění hry na ${size}: vyřazený hráč v okně po ztrátě území i v Mých hrách, místo se uvolní`, async () => {
            const db = running();
            db.v109 = true;
            db.revive = true;
            db.items = { 'u-1': { revive: 0 } };
            db.games[0].territories.forEach(x => { if (x.o === 'u-1') Object.assign(x, { o: 'u-2', h: false }); });
            const { context, tab, log } = await start(db, { viewport: { width, height }, colorScheme });
            await tab.click('#conquest-card');
            await tab.waitForSelector(`[data-cq="quit"][data-game="${uuid(1)}"]`);
            assert.deepEqual(await fits(tab), { vertical: 0, page: 0, content: 0 }, 'Moje hry s tlačítkem Opustit hru se vejdou');
            await shot(tab, `109-moje-hry-opustit-${width}-${colorScheme}`);
            await tab.click(`[data-cq-play="${uuid(1)}"]`);
            await tab.waitForSelector('[data-cq-revive-none] [data-cq="quit"]', { timeout: 15000 });
            const box = await dialogBox(tab);
            assert.ok(box.over <= 0 && box.top >= 0 && box.bottom <= height, JSON.stringify(box));
            await shot(tab, `109-vyrazeni-${width}-${colorScheme}`);
            await tab.click('#dialog-overlay [data-cq="quit"]');
            await tab.waitForSelector('[data-cq-ask]');
            assert.match(await tab.textContent('[data-cq-ask]'), /uvolní se ti místo pro jinou hru[^]*dostaneš ji, až hra skončí/);
            await shot(tab, `109-opustit-${width}-${colorScheme}`);
            await tab.click('[data-cq-ask-yes]');
            await tab.waitForFunction(() => /Zatím nehraješ žádnou hru/.test((document.getElementById('conquest-hub') || {}).textContent || ''), null, { timeout: 15000 });
            assert.deepEqual(db.calls.filter(call => call.name === 'conquest_quit').map(call => call.body), [{ game: uuid(1) }]);
            assert.deepEqual(log.errors, []);
            assert.deepEqual(log.csp, []);
            await context.close();
        });

        await t.test(`výsledek na ${size}: hra nad denní strop řekne, proč odměna není, a hra s odměnou kolik jich zbývá`, async () => {
            const db = finished();
            db.noReward = 'limit';
            db.rewardsLeft = 0;
            const none = await start(db, { viewport: { width, height }, colorScheme, reducedMotion: 'reduce' });
            await none.tab.click('#conquest-card');
            await none.tab.waitForSelector('[data-cq-rewards-left="0"]');
            await shot(none.tab, `109-strop-moje-hry-${width}-${colorScheme}`);
            await none.tab.click(`[data-cq-play="${uuid(1)}"]`);
            await none.tab.waitForSelector('[data-cq-result] [data-cq-no-reward="limit"]');
            assert.match(await none.tab.textContent('[data-cq-no-reward]'), /Bez odměny[^]*Dnes už máš odměnu za 3 hry, další zítra\./);
            await shot(none.tab, `109-vysledek-strop-${width}-${colorScheme}`);
            assert.deepEqual(await xpOf(none.tab), [0, 0]);
            // Založit hru a hru ve dvou se stejným stropem
            await none.tab.click('[data-cq="hub"]');
            await none.tab.click('[role="tab"][data-cq-tab="create"]');
            await none.tab.click('[data-cq-set="map"][data-value="evropa"]');
            await none.tab.waitForSelector('[data-cq-reward-note="warn"], [data-cq-reward-note="info"], [data-cq-xp-share]');
            while (Number(await none.tab.textContent('[data-cq-value="players"]')) > 2) await none.tab.click('[data-cq-step="players"][data-delta="-1"]');
            await none.tab.waitForSelector('[data-cq-form] [data-cq-reward-note]');
            assert.deepEqual(await fits(none.tab), { vertical: 0, page: 0, content: 0 }, 'Založit hru s řádkem o odměně se vejde');
            await shot(none.tab, `109-zalozit-ve-dvou-${width}-${colorScheme}`);
            assert.deepEqual(none.log.errors, []);
            assert.deepEqual(none.log.csp, []);
            await none.context.close();
            const paid = await start(finished(), { viewport: { width, height }, colorScheme, reducedMotion: 'reduce' });
            await paid.tab.click('#conquest-card');
            await paid.tab.click(`[data-cq-play="${uuid(1)}"]`);
            await paid.tab.waitForSelector('[data-cq-result] [data-cq-reward]');
            assert.match(await paid.tab.textContent('[data-cq-reward]'), /Odznak Dobyvatelská duše · \+150 XP[^]*Dnes ještě 3 hry s odměnou/);
            await shot(paid.tab, `109-vysledek-odmena-${width}-${colorScheme}`);
            await paid.context.close();
        });
    }

    await t.test('odměna s potvrzením: XP jednou, i když se potvrzení nepodaří a aplikace se otevře znovu; pak už server nic nepošle', async () => {
        const db = finished();
        db.ackFails = true;
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => { const p = JSON.parse(localStorage.getItem('mudrlant.progress') || '{}'); return p.xp >= 150; }, null, { timeout: 15000 });
        assert.deepEqual(await xpOf(tab), [150, 1]);
        assert.equal(db.games[0].players[0].claimed, undefined, 'nepotvrzená odměna na serveru čeká');
        db.ackFails = false;
        await tab.reload();
        await tab.waitForSelector('#conquest-card', { timeout: 30000 });
        await tab.click('#conquest-card');
        await tab.waitForSelector(`[data-cq-play="${uuid(1)}"]`);
        for (let i = 0; i < 50 && !db.games[0].players[0].claimed; i++) await tab.waitForTimeout(100);
        assert.equal(db.games[0].players[0].claimed, true, 'potvrzení se zopakovalo');
        assert.deepEqual(await xpOf(tab), [150, 1], 'XP ani odznak podruhé ne');
        // Výsledek otevřený později ukáže, co hra dala
        await tab.click(`[data-cq-play="${uuid(1)}"]`);
        await tab.waitForSelector('[data-cq-result] [data-cq-reward]');
        assert.match(await tab.textContent('[data-cq-reward]'), /\+150 XP/);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    // --- Odměna do Hnízda (docs/sovicka/114-odmeny-za-duel.md): řádek ve výsledku, zápis do Hnízda jednou, proč nic ---
    const DAY = '2026-11-11';
    const nestState = (extra = {}) => ({
        v: Nest.VERSION, seed: 'dobyvani', start: Nest.addDays(DAY, -60), offer: { n: 0, next: '' }, nap: { novinkaBurza: Nest.addDays(DAY, -1) },
        c: { t0: { grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Hůhů', nameAt: 1, pet: '', at: 2, end: '', endDay: '', endCare: '', pe: -1, peAt: 0, eg: { s: 'ovalne-hladke', c: 'kremova' }, sp: 'kalous',
            got: Nest.addDays(DAY, -50), hatched: Nest.addDays(DAY, -43), w: 'forest', adult: Nest.addDays(DAY, -13), col: 'puvodni' } },
        x: {}, g: {}, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 }, ...extra
    });
    // (XP do poloviny úrovně, ať výsledek nepřekrývá zpráva o nové úrovni)
    const inNest = (extra) => ({ 'mudrlant.hnizdo': JSON.stringify(nestState(extra)), 'mudrlant.progress': JSON.stringify({ xp: 800, counters: {} }) });
    const conquestGrants = (tab) => tab.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('mudrlant.hnizdo') || '{}').g || {}).filter(([key]) => key.includes('|dobyvani|') && !key.endsWith('|prvni')).map(([key, x]) => [key.slice(0, 10), x.f]));
    // Výsledek hry se celý vejde nad mapu bez posouvání
    const resultFits = async (tab, height, text) => {
        const box = await tab.evaluate(() => { const el = document.querySelector('[data-cq-result]').closest('.cq-sheet'); const rect = el.getBoundingClientRect(); const nest = el.querySelector('[data-cq-nest]'); return { over: el.scrollHeight - el.clientHeight, wide: el.scrollWidth - el.clientWidth, top: rect.top, bottom: rect.bottom, nest: nest ? nest.scrollWidth - nest.clientWidth : 0 }; });
        assert.ok(box.over <= 0 && box.wide <= 0 && box.nest <= 0 && box.top >= 0 && box.bottom <= height + 1, `${text}: ${JSON.stringify(box)}`);
    };
    for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 780, 'dark'], [360, 640, 'dark'], [390, 780, 'light']]) {
        const size = `${width}×${height} (${colorScheme === 'dark' ? 'tmavý' : 'světlý'} režim)`;
        await t.test(`výsledek na ${size}: co hra přinesla do Hnízda, nebo proč nic`, async () => {
            const open = async (db, storage, name) => {
                const page = await start(db, { viewport: { width, height }, colorScheme, reducedMotion: 'reduce', storage });
                await page.tab.click('#conquest-card');
                await page.tab.click(`[data-cq-play="${uuid(1)}"]`);
                await page.tab.waitForSelector('[data-cq-result] [data-cq-reward], [data-cq-result] [data-cq-no-reward]', { timeout: 15000 });
                await page.tab.waitForFunction(() => [...document.querySelectorAll('[data-cq-nest] img')].every(img => img.complete));
                await page.tab.waitForTimeout(500);
                // (na snímek se počká, až zmizí zpráva o novém odznaku a úrovni)
                if (SHOTS) await page.tab.waitForFunction(() => !/nový odznak|úroveň \d|poražen \d/i.test(document.body.innerText), null, { timeout: 25000 }).catch(() => {});
                await shot(page.tab, `hnizdo-${name}-${width}-${colorScheme}`);
                await resultFits(page.tab, height, `${name} ${size}`);
                assert.deepEqual(page.log.errors, []);
                assert.deepEqual(page.log.csp, []);
                return page;
            };
            const text = async (tab, selector) => (await tab.textContent(selector)).replace(/\s+/g, ' ').trim();
            // Vítězství: 24 peříček, dva kusy materiálu a běžná věc za první vyhranou hru dne
            const won = await open(finished(), inNest(), 'vyhra');
            assert.equal(await won.tab.getAttribute('[data-cq-nest]', 'data-cq-nest'), '24');
            assert.match(await text(won.tab, '[data-cq-nest]'), /^Do Hnízda ?24 peříček/);
            assert.deepEqual(await conquestGrants(won.tab), [[DAY, 24]]);
            await won.context.close();
            // Druhé místo v boji s boty (plná hra šesti hráčů, nejdelší výsledek): polovina peříček, materiál celý
            const second = finished(2);
            const g = second.games[0];
            ['zluta', 'fialova', 'oranzova'].forEach((colour, i) => g.players.push({ user: `x-${i}`, seat: 3 + i, flag_color: colour, emblem: ['lev', 'vlk', 'medved'][i], ready: true, score: 0, place: 4 + i }));
            for (const p of g.players.filter(x => x.user !== 'u-1')) {
                const [was, now] = [p.user, `bot-${p.seat}`];
                Object.assign(p, { user: now, bot: 'medium' });
                second.profiles[now] = player(now, `Robot ${p.seat}`, '🤖');
                for (const x of g.territories) if (x.o === was) x.o = now;
                for (const m of g.moves) if (m.u === was) m.u = now;
            }
            const bots = await open(second, inNest(), 'boti');
            const share = await bots.tab.locator('[data-cq-reward-share]').count() ? Number(/(\d+) %/.exec(await bots.tab.textContent('[data-cq-reward-share]'))[1]) : 100;
            assert.match(await text(bots.tab, '[data-cq-reward]'), /Hra s boty: \d+ % XP i peříček/);
            assert.deepEqual(await conquestGrants(bots.tab), [[DAY, Math.max(2, Math.round(16 * share / 100))]]);
            await bots.context.close();
            // Poslední místo: nic a proč
            const last = await open(finished(3), inNest(), 'posledni');
            assert.match(await text(last.tab, '[data-cq-no-reward]'), /Bez XP ?Za poslední místo nejsou XP ani věci do Hnízda\./);
            assert.deepEqual(await conquestGrants(last.tab), []);
            await last.context.close();
            // Hra nad denní strop
            const over = finished();
            over.noReward = 'limit';
            over.rewardsLeft = 0;
            const limit = await open(over, inNest(), 'strop');
            assert.match(await text(limit.tab, '[data-cq-no-reward]'), /Dnes už máš odměnu za 3 hry, další zítra\./);
            assert.deepEqual([await limit.tab.locator('[data-cq-nest]').count(), await conquestGrants(limit.tab)], [0, []]);
            await limit.context.close();
            // Hnízdo ještě nezačalo: XP ano, do Hnízda nic a kde s ním začít
            const none = await open(finished(), {}, 'bez-hnizda');
            assert.match(await text(none.tab, '[data-cq-nest]'), /^Dobývání nosí i věci do Hnízda\./);
            assert.deepEqual(await xpOf(none.tab), [150, 1]);
            await none.context.close();
            // Tři odměny za Dobývání dnes už v Hnízdě jsou (hra aspoň na 12 hodin XP dá, do Hnízda ne)
            let full = Nest.parse(nestState());
            for (const [i, id] of ['x', 'y', 'z'].entries()) full = Nest.conquestReward(full, { id, place: 2, share: 100, at: Date.parse(`${DAY}T0${5 + i}:00:00Z`) }, { today: DAY, now: Date.parse(NOW) }).state;
            const plenty = await open(finished(), { ...inNest(), 'mudrlant.hnizdo': JSON.stringify(full) }, 'plno');
            assert.match(await text(plenty.tab, '[data-cq-nest="plno"]'), /Do Hnízda dají odměnu jen první 3 hry dne\./);
            assert.equal((await conquestGrants(plenty.tab)).length, 3);
            await plenty.context.close();
        });
    }

    await t.test('odměna do Hnízda: jednou i při nepovedeném potvrzení a novém otevření, na databázi 108 podle toho, co server pošle, čekající odměna dorazí', async () => {
        const reopen = async (page) => { await page.tab.reload(); await page.tab.waitForSelector('#conquest-card', { timeout: 30000 }); await page.tab.click('#conquest-card'); await page.tab.waitForSelector(`[data-cq-play="${uuid(1)}"]`); };
        const waitGrant = (tab) => tab.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('mudrlant.hnizdo') || '{}').g || {}).some(key => key.includes('|dobyvani|')), null, { timeout: 15000 });
        const db = finished();
        db.ackFails = true;
        const page = await start(db, { storage: inNest() });
        await waitGrant(page.tab);
        db.ackFails = false;
        await reopen(page);
        for (let i = 0; i < 50 && !db.games[0].players[0].claimed; i++) await page.tab.waitForTimeout(100);
        assert.equal(db.games[0].players[0].claimed, true);
        assert.deepEqual([await conquestGrants(page.tab), await xpOf(page.tab)], [[[DAY, 24]], [950, 1]]);
        await page.tab.click(`[data-cq-play="${uuid(1)}"]`);
        await page.tab.waitForSelector('[data-cq-result] [data-cq-nest="24"]');
        assert.deepEqual(page.log.errors, []);
        await page.context.close();
        // Databáze před schématem 109 (conquest_claim bez confirm vydá výsledek jednou)
        const old = finished(2);
        old.v109 = false;
        const before = await start(old, { storage: inNest() });
        await waitGrant(before.tab);
        await reopen(before);
        await before.tab.click(`[data-cq-play="${uuid(1)}"]`);
        await before.tab.waitForSelector('[data-cq-result] [data-cq-nest="16"]');
        assert.deepEqual([await conquestGrants(before.tab), await xpOf(before.tab)], [[[DAY, 16]], [900, 0]]);
        assert.deepEqual(before.log.errors, []);
        await before.context.close();
        // Odměna, která čekala na Hnízdo účtu, se připíše po otevření Dobývání a řekne si o tom jednou
        const late = running();
        late.v109 = true;
        const due = { id: uuid(9), place: 1, share: 100, at: Date.parse('2026-11-10T20:00:00Z') };
        const waiting = await start(late, { storage: { ...inNest(), 'mudrlant.conquestPaid': JSON.stringify({ 'u-1': [{ k: `dobyvani|${uuid(9)}`, x: 150, b: 1, h: { why: 'ceka', due } }] }) } });
        await waiting.tab.waitForFunction(() => /Do Hnízda dorazila odměna z Dobývání: 24 peříček a 3 věci\./.test(document.body.textContent), null, { timeout: 15000 });
        assert.deepEqual([await conquestGrants(waiting.tab), await xpOf(waiting.tab)], [[['2026-11-10', 24]], [800, 0]]);
        const book = await waiting.tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.conquestPaid'))['u-1'][0]);
        assert.equal(book.h.f, 24);
        assert.deepEqual(waiting.log.errors, []);
        await waiting.context.close();
    });

    await t.test('hra s boty: poražení roboti se počítají do robotích postaviček', async () => {
        const db = finished();
        db.profiles['bot-7'] = player('bot-7', 'Ozubec', '🤖');
        Object.assign(db.games[0].players[2], { user: 'bot-7', bot: 'medium' });
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => Object.values({ ...localStorage }).some(value => /"robots":\{"r[a-z]+":1\}/.test(value)), null, { timeout: 15000 });
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('otázka na stavbu: po zavření čeká tatáž, zapíše se až odpovědí; změna mapy během otázky se po ní načte', async () => {
        const db = running();
        db.battles = true;
        const { context, tab, log } = await start(db, { wiki: 'abort', images: 'abort', reducedMotion: 'reduce' });
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        const open = async () => {
            await tapTerritory(tab, 'Q213');
            await tab.click('[data-cq="build"][data-build="fortify"], [data-cq="fortify"]');
            await tab.waitForSelector('[data-cq-answer]', { timeout: 15000 });
            return tab.evaluate(() => document.querySelector('[data-cq-sheet]').textContent.replace(/\s+/g, ' ').trim());
        };
        const asked = () => tab.evaluate(() => { const saved = Object.values(JSON.parse(localStorage.getItem('mudrlant.conquestAsked') || '{}'))[0] || {}; return [(saved.a || []).length, Object.keys(saved.p || {}).length]; });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        const first = await open();
        assert.deepEqual(await asked(), [0, 1]);
        for (let i = 0; i < 2; i++) {
            await tab.reload();
            await tab.waitForSelector('#conquest-wait [data-action="conquest-play"]', { timeout: 30000 });
            await tab.click('#conquest-wait [data-action="conquest-play"]');
            await tab.waitForSelector('#conquest-game [data-cq-map] svg');
            assert.equal(await open(), first, 'zavřením se otázka nezmění');
        }
        // Během otázky Petr dobude Dánsko: puls to řekne, mapa se načte až po ní
        const g = db.games[0];
        g.territories.find(x => x.t === 'Q35').o = 'u-2';
        g.moves.push({ id: 90, u: 'u-2', k: 'attack', t: 'Q35', r: 'capture', n: 0, at: NOW, ok: true, l: 0 });
        const pulses = db.calls.filter(call => call.name === 'conquest_pulse').length;
        for (let i = 0; i < 100 && db.calls.filter(call => call.name === 'conquest_pulse').length < pulses + 2; i++) await tab.waitForTimeout(100);
        db.force.push('fail');
        // Odpověď se nepošle (hra se mezitím nemění mým tahem): otázku zavře návrat do Mých her a zpět, tady ji dokončí odpověď
        await tab.click('[data-cq-answer="0"]');
        await tab.waitForFunction(() => /Dánsko/.test((document.querySelector('[data-cq-recent]') || {}).textContent || ''), null, { timeout: 15000 });
        assert.deepEqual(await asked(), [1, 0], 'po odpovědi je zapsaná a už nečeká');
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('zbývající čas podle serveru: telefon s hodinami o hodinu pozadu', async () => {
        const db = running();
        db.now = '2026-11-11T11:00:00Z';
        db.games[0].ends_at = '2026-11-11T13:10:00Z';
        const { context, tab, log } = await start(db);
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        assert.match(await tab.textContent('[data-cq-clock]'), /zbývá 2 h 10 min/);
        await tab.click('[data-cq="hub"]');
        await tab.waitForSelector(`[data-cq-game="${uuid(1)}"]`);
        assert.match(await tab.textContent(`[data-cq-game="${uuid(1)}"]`), /Zbývá 2 h 10 min/);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('Založit hru: pozvaní přátelé mají přednost před boty a okno Boti s nimi počítá', async () => {
        const db = newDb();
        db.v109 = true;
        db.friends = { 'u-1': ['u-2', 'u-3'], 'u-2': ['u-1'], 'u-3': ['u-1'] };
        const { context, tab, log } = await start(db);
        await tab.click('#conquest-card');
        await tab.waitForSelector('#conquest-hub');
        await tab.click('[role="tab"][data-cq-tab="create"]');
        await tab.click('[data-cq-set="map"][data-value="evropa"]');
        while (Number(await tab.textContent('[data-cq-value="players"]')) > 4) await tab.click('[data-cq-step="players"][data-delta="-1"]');
        while (Number(await tab.textContent('[data-cq-value="players"]')) < 4) await tab.click('[data-cq-step="players"][data-delta="1"]');
        await tab.click('[data-cq="bots-pick"]');
        for (const level of ['hard', 'medium', 'easy']) await tab.click(`[data-cq-bot-step="${level}"][data-delta="1"]`);
        await tab.click('[data-cq-bots-done]');
        await tab.waitForFunction(() => !document.getElementById('dialog-overlay'));
        await tab.click('[data-cq="invite-pick"]');
        await tab.waitForSelector('[data-cq-friend="u-3"]');
        await tab.click('[data-cq-friend="u-2"]');
        await tab.click('[data-cq-friend="u-3"]');
        await tab.click('[data-cq="invite-done"]');
        await toast(tab, /^Přátelé mají přednost, na boty zbývá míst: 1\.$/);
        assert.match((await tab.textContent('[data-cq="bots-pick"]')).replace(/\s+/g, ' '), /1 bot\s*XP za hru: 100 %/, 'zbyl Super Mudrlant');
        await tab.click('[data-cq="bots-pick"]');
        assert.match((await tab.textContent('[data-cq-bots-room]')).trim(), /^Místa pro boty: 1\/1, pozvaní: 2$/);
        assert.equal(await tab.getAttribute('[data-cq-bot-step="easy"][data-delta="1"]', 'disabled'), '');
        await tab.click('[data-cq-bots-done]');
        await tab.click('[data-cq-form] button[type="submit"]');
        await tab.waitForSelector('[data-cq-lobby-detail] [data-cq-invited]');
        assert.equal(await tab.locator('[data-cq-bot-row]').count(), 1);
        assert.equal(await tab.locator('[data-cq-invited]').count(), 2);
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    await t.test('chybějící funkce Dobývání nevypne natrvalo: dlaždice se po minutě vrátí bez nového načtení', async () => {
        const db = newDb();
        db.off = true;
        const { context, tab, log } = await setup(browser);
        await backend(context, db);
        await tab.goto(`${ORIGIN}/`);
        for (let i = 0; i < 300 && !db.calls.some(call => call.name === 'conquest_lobby'); i++) await tab.waitForTimeout(100);
        await tab.waitForFunction(() => { const card = document.getElementById('conquest-card'); return !card || !card.offsetParent; }, null, { timeout: 10000 });
        db.off = false;
        await tab.clock.setFixedTime(new Date(Date.parse(NOW) + 62000));
        await nav.go(tab, 'dnes');
        await nav.go(tab, 'souperi');
        await tab.waitForFunction(() => { const card = document.getElementById('conquest-card'); return card && card.offsetParent && /Najdi hru nebo založ vlastní/.test(card.textContent); }, null, { timeout: 15000 });
        assert.deepEqual(log.errors, []);
        await context.close();
    });

    // Hudba a volba zvuku v běžící hře (hudba-ui.js, docs/sovicka/173-hudba.md)
    await t.test('hudba hraje jen v běžící hře, volba platí hned na mapě a po konci hry je ticho', async () => {
        const db = running();
        const { context, tab, log } = await start(db);
        await tab.evaluate(() => {
            const live = new Set();
            window.__hudba = () => live.size;
            const { start, stop } = AudioBufferSourceNode.prototype;
            AudioBufferSourceNode.prototype.start = function (...args) { if (this.buffer && this.buffer.duration > 60) live.add(this); return start.apply(this, args); };
            AudioBufferSourceNode.prototype.stop = function (...args) { live.delete(this); return stop.apply(this, args); };
        });
        const music = (count) => tab.waitForFunction((count) => window.__hudba() === count, count, { timeout: 20000 });
        const choose = async (id) => {
            await tab.click('#conquest-game [data-zvuk-hry]');
            await tab.click(`[data-zvuk-volba="${id}"]`);
            await tab.waitForSelector('#dialog-overlay', { state: 'detached' });
            assert.equal(await tab.getAttribute('#conquest-game [data-zvuk-hry]', 'data-zvuk-hry'), id);
            assert.ok(await tab.$('#conquest-game [data-cq-map] svg'), 'hra zůstane otevřená');
        };
        await tab.waitForFunction(() => /Tahy 5\/5/.test(document.getElementById('conquest-card').textContent), null, { timeout: 15000 });
        await tab.click('#conquest-wait [data-action="conquest-play"]');
        await tab.waitForSelector('#conquest-game [data-cq-map] svg');
        await music(1);
        await shot(tab, 'hudba');
        for (const [id, count] of [['zvuky', 0], ['hudba', 1], ['nic', 0], ['vse', 1]]) { await choose(id); await music(count); }
        db.games[0].status = 'finished';
        await tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        await music(0);
        assert.deepEqual([log.errors, log.csp], [[], []]);
        await context.close();
    });
});
