// Databáze duelu proti lidem v paměti (není to test): stejné rozhraní jako tests/duel-lide-db.js open(), ale bez PostgreSQL, aby test
// spojení (tests/duel-lide.test.js) i hra ve dvou oknech (tests/e2e-duel-lide.test.js) běžely všude. Umí jen to, co potřebuje pozvánka,
// hledání náhodného soupeře (všichni mají stejnou úroveň) a jedna hra: funkce bloku 102 ve supabase/schema.sql pod stejnými jmény a se stejnými odpověďmi. Správnost SQL hlídají SQL testy.
// Hodnoty se ukládají a vrací jako jsonb: kopie s klíči v pořadí podle délky a abecedy, stejně jako v databázi.
'use strict';
const crypto = require('node:crypto');
const { DAY } = require('./duel-lide-hnizdo.js');
const Rating = require('../rating.js');

const jsonb = (x) => (Array.isArray(x) ? x.map(v => (v === undefined ? null : jsonb(v))) : x && typeof x === 'object'
    ? Object.fromEntries(Object.keys(x).filter(k => x[k] !== undefined).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(k => [k, jsonb(x[k])])) : x);
const fail = (details, message) => { throw Object.assign(new Error(message), { code: 'P0001', details }); };
const no = (message = 'Tahle hra není tvoje.') => { throw Object.assign(new Error(message), { code: '42501' }); };

const open = () => {
    const clock = { t: Date.parse(`${DAY}T12:00:00Z`) };
    const settings = { pristup: 'dev', zkusebni: [], plno: false, pauza: 0, ptej: { ceka: 3000, tah: 15000, pozadi: 10000, domu: 5000 }, davka: 8000 };
    const people = new Map(), pairs = [], offers = new Map(), invites = [], games = new Map(), motors = new Map(), queue = new Map();
    const now = () => clock.t;
    const access = (uid) => settings.pristup === 'vsichni' || settings.zkusebni.includes(uid);
    const FULL = 'Hry proti lidem mají do konce měsíce plno. S botem hrát můžeš dál.';
    const check = (uid, game = false) => { if (!uid) no('Přihlas se.'); if (!access(uid)) fail('zavreno', 'Hra proti lidem zatím není otevřená.'); if (game && settings.plno) fail('plno', FULL); };
    // Liga duelu (duel_rate a duel_league): rating a ohodnocené hry hráče { game, foe, outcome, delta, after, capped }
    const ratings = new Map();
    const rated = (uid) => { if (!ratings.has(uid)) ratings.set(uid, { rating: 1000, peak: 1000, games: [] }); return ratings.get(uid); };
    const rate = (g) => {
        if (!g.rated || g.win === null) return;
        const [a, b] = g.players.map(p => rated(p.uid));
        const score = g.win === 0 ? 1 : g.win === 1 ? 0 : 0.5;
        const capped = a.games.filter(x => x.foe === g.players[1].uid && !x.capped).length >= 3;
        const delta = capped ? 0 : Math.round(24 * (score - 1 / (1 + 10 ** ((b.rating - a.rating) / 400))));
        [a, b].forEach((x, side) => {
            x.rating += side ? -delta : delta;
            x.peak = Math.max(x.peak, x.rating);
            x.games.push({ game: g.id, foe: g.players[1 - side].uid, outcome: g.win === -1 ? 'draw' : g.win === side ? 'win' : 'loss', delta: side ? -delta : delta, after: x.rating, capped });
        });
    };
    const month = () => new Date(now()).toISOString().slice(0, 7);
    const person = (uid) => { const p = people.get(uid); return p ? { id: uid, display_name: p.name, avatar: p.avatar, color: p.color, frame: null, title_pref: null, xp: 0, owl: null, prestige: 0, rating: rated(uid).rating, liga: Rating.leagueFor(rated(uid).rating).id, her: rated(uid).games.length } : { id: null, display_name: 'Smazaný hráč' }; };
    const activeGame = (uid) => [...games.values()].find(g => g.players.some(p => p.uid === uid && p.active));
    const alive = (i) => i.status === 'ceka' && i.seen > now() - 45000 && i.at > now() - (i.preparing ? 900000 : 600000);
    const ready = (uid, motor) => {
        const o = offers.get(uid);
        if (!o || !o.side || o.saved < now() - 3600000) fail('balicek', 'Nejdřív si připrav balíček.');
        if (o.motor !== motor) fail('verze', 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.');
        return o;
    };
    const result = (g, side) => ({ vysledek: g.win === null ? 'zrusena' : g.win === -1 ? 'draw' : g.win === side ? 'win' : 'loss', proc: g.why, pocita: g.rated, xp: g.players[side].xp, vyzvednuto: Boolean(g.players[side].claimed), liga: leagueOf(g, side) });
    const leagueOf = (g, side) => { const x = rated(g.players[side].uid).games.find(r => r.game === g.id); return x ? { zmena: x.delta, rating: x.after, liga: Rating.leagueFor(x.after).id, nad_limit: x.capped } : null; };
    const offerOf = (uid) => { if (!offers.has(uid)) offers.set(uid, { seed: crypto.randomBytes(16).toString('hex') }); return offers.get(uid); };
    // Hra začne: balíčky jsou použité, hledání i vlastní pozvánky obou končí
    const begin = (g) => {
        g.status = 'nova';
        for (const { uid } of g.players) { offers.get(uid).used = now(); queue.delete(uid); for (const i of invites) if (i.from === uid && i.status === 'ceka') i.status = 'zrusena'; }
    };
    // Nepotvrzený soupeř: kdo se neozval, přestane hledat, druhý hledá dál
    const tidy = (uid) => {
        for (const g of [...games.values()]) {
            if (g.status !== 'ceka' || g.until >= now() || !g.players.some(p => p.uid === uid)) continue;
            for (const p of g.players) if (!p.ok) queue.delete(p.uid);
            games.delete(g.id);
        }
    };
    const make = (from, to, motor, { kind = 'pritel', ok = [true, true], setups = [from, to].map(uid => offers.get(uid).side), first = null } = {}) => {
        const g = { id: crypto.randomUUID(), status: 'ceka', until: now() + 20000, kind, motor, ver: 0, state: null, turn: null, deadline: null, first, win: null, next: null, why: null, rated: false, changed: now(), ended: 0, events: [],
            players: [from, to].map((uid, i) => ({ uid, ok: ok[i], active: true, seen: now(), device: null, view: null, klic: null, xp: 0, again: false, setup: setups[i] })) };
        if (ok[0] && ok[1]) begin(g);
        games.set(g.id, g);
        return g;
    };
    const again = (g, side) => ({ ja: g.players[side].again, on: g.players[1 - side].again, do: Math.max(0, 60000 - (now() - g.ended)), hra: g.next });
    const versions = (mine, theirs) => (mine === theirs ? 'stejna' : (motors.get(mine) || { at: 0 }).at > (motors.get(theirs) || { at: 0 }).at ? 'jeho_stara' : 'moje_stara');

    const service = {
        duel_motor_get: ({ p_otisk }) => (motors.has(p_otisk) ? motors.get(p_otisk).code : null),
        duel_motor_put: ({ p_otisk, p_kod }) => { if (!motors.has(p_otisk)) motors.set(p_otisk, { code: p_kod, at: now() + motors.size }); return null; },
        duel_prep_load: ({ p_user }) => { check(p_user); return { seminko: offerOf(p_user).seed, den: DAY, hnizdo: people.get(p_user).nest }; },
        duel_prep_save: ({ p_user, p_seed, p_motor, p_side }) => { const o = offers.get(p_user); if (!o || o.seed !== p_seed) return false; Object.assign(o, { side: jsonb(p_side), motor: p_motor, saved: now() }); return true; },
        duel_load: ({ p_game, p_user, p_device }) => {
            const g = games.get(p_game);
            const side = g ? g.players.findIndex(p => p.uid === p_user) : -1;
            if (side < 0) return null;
            const me = g.players[side];
            if (p_device && me.device && me.device !== p_device) return { jinde: true };
            const heard = g.players.map(p => p.seen);
            me.seen = now();
            me.device = me.device || p_device || null;
            return { stav: g.status, druh: g.kind, strana: side, motor: g.motor, ver: g.ver, hra: g.state, zacina: g.first, slyset: heard, ted: now(), klic: me.klic, zprava: me.view,
                strany: g.status === 'nova' ? g.players.map(p => ({ ...p.setup, name: people.get(p.uid).name })) : null };
        },
        duel_commit: ({ p_game, p_user, p_ver, p_data }) => {
            const g = games.get(p_game);
            if (!g || !['nova', 'hraje'].includes(g.status) || g.ver !== p_ver) return null;
            const me = g.players.findIndex(p => p.uid === p_user);
            if (me < 0) return null;
            Object.assign(g, { status: 'hraje', ver: p_ver + 1, state: jsonb(p_data.hra), turn: p_data.tah, deadline: p_data.termin, first: g.first === null ? p_data.zacina : g.first, changed: now() });
            g.players.forEach((p, side) => {
                p.view = jsonb({ ...p_data.zpravy[side], steps: [] });
                if (side === me) p.klic = p_data.klic; else g.events.push({ side, ver: p_ver + 1, msg: jsonb(p_data.zpravy[side]), at: now() });
            });
            if (!p_data.konec) return { ver: g.ver };
            const end = p_data.konec;
            Object.assign(g, { status: end.side === null ? 'zrusena' : 'konec', win: end.side, why: end.why, rated: end.rated && end.side !== null, turn: null, deadline: null, ended: now() });
            g.players.forEach((p, side) => { p.active = false; p.xp = end.xp[side]; });
            rate(g);
            return { ver: g.ver, vysledek: result(g, me) };
        }
    };
    const player = {
        duel_home: (uid, { p_motor }) => {
            if (!access(uid)) return { pristup: false };
            tidy(uid);
            for (const i of invites) if (i.from === uid && i.status === 'ceka' && i.seen > now() - 45000) i.seen = now();
            const mine = invites.filter(i => i.from === uid && i.at > now() - 900000).at(-1);
            const g = activeGame(uid);
            const side = g ? g.players.findIndex(p => p.uid === uid) : -1;
            const q = queue.get(uid);
            return { pristup: true, plno: settings.plno, ja: person(uid), liga: { nejlepsi: null, vyhry: rated(uid).games.filter(x => x.outcome === 'win').length }, hra: g ? { id: g.id, stav: g.status, druh: g.kind, strana: side, potvrdit: !g.players[side].ok, souper: person(g.players[1 - side].uid) } : null,
                odmeny: [...games.values()].flatMap(x => x.players.flatMap((p, s) => (p.uid === uid && !p.claimed && x.status === 'konec' ? [{ hra: x.id, druh: x.kind, kdy: new Date(x.ended).toISOString(), souper: person(x.players[1 - s].uid), ...result(x, s) }] : []))),
                zvou: invites.filter(i => i.to === uid && alive(i)).map(i => ({ id: i.id, od: person(i.from), verze: versions(p_motor, i.motor), do: Math.max(0, 600000 - (now() - i.at)) })),
                pozval: mine ? { id: mine.id, komu: person(mine.to), hra: mine.game || null, stav: mine.status === 'ceka' && !alive(mine) ? 'vyprsela' : mine.status === 'ceka' && mine.preparing ? 'pripravuje' : mine.status } : null,
                hleda: q && q.seen > now() - 30000 ? { od: now() - q.since, bot: q.waiting } : null, pristi: settings.ptej.domu, davka: settings.davka };
        },
        duel_offer: (uid, { p_new }) => {
            check(uid);
            if (p_new && offers.has(uid) && offers.get(uid).used) offers.delete(uid);
            const o = offerOf(uid);
            return { seminko: o.seed, pouzita: Boolean(o.used), hotovo: Boolean(o.side && o.saved > now() - 3600000), motor: o.motor || null };
        },
        duel_queue_join: (uid, { p_motor, p_waiting = false }) => {
            check(uid, true);
            tidy(uid);
            const running = activeGame(uid);
            if (running) return { stav: 'hra', hra: running.id };
            ready(uid, p_motor);
            if (settings.pauza > now()) fail('pauza', `Dnes už víckrát tvoje hra skončila hned na začátku. Další soupeř se najde za ${Math.ceil((settings.pauza - now()) / 60000)} min.`);
            const old = queue.get(uid);
            const me = { uid, motor: p_motor, waiting: Boolean(p_waiting), since: old && old.seen >= now() - 30000 ? old.since : now(), seen: now() };
            queue.set(uid, me);
            const foe = [...queue.values()].filter(q => q.uid !== uid && q.motor === p_motor && q.seen > now() - 30000 && !activeGame(q.uid)).sort((a, b) => a.since - b.since)[0];
            if (!foe) return { stav: 'hledam', od: now() - me.since, pristi: settings.ptej.ceka };
            return { stav: 'hra', hra: make(uid, foe.uid, p_motor, { kind: 'nahodny', ok: [!me.waiting, !foe.waiting] }).id };
        },
        duel_queue_leave: (uid) => { queue.delete(uid); return null; },
        duel_confirm: (uid, { p_game, p_yes }) => {
            tidy(uid);
            const g = games.get(p_game);
            const me = g && g.players.find(p => p.uid === uid);
            if (!me) return { stav: 'neni' };
            if (g.status !== 'ceka') return { stav: g.status };
            if (!p_yes) { queue.delete(uid); games.delete(p_game); return { stav: 'neni' }; }
            me.ok = true;
            if (g.players.some(p => !p.ok)) return { stav: 'ceka' };
            begin(g);
            return { stav: 'nova' };
        },
        duel_invite: (uid, { p_friend, p_motor }) => {
            check(uid, true);
            tidy(uid);
            if (!pairs.some(p => p.includes(uid) && p.includes(p_friend))) fail('pritel', 'Pozvat jde jen přítele.');
            if (!access(p_friend)) fail('zavreno', 'Tvůj přítel hru proti lidem zatím nemá otevřenou.');
            if (activeGame(uid)) fail('hra', 'Nejdřív dohraj rozehranou hru.');
            ready(uid, p_motor);
            const his = invites.find(i => i.from === p_friend && i.to === uid && alive(i));
            if (his) return { stav: 'zve_te', id: his.id };
            const old = invites.find(i => i.from === uid && i.to === p_friend && i.motor === p_motor && alive(i));
            if (old) { old.seen = now(); return { stav: 'ceka', id: old.id }; }
            for (const i of invites) if (i.from === uid && i.status === 'ceka') i.status = 'zrusena';
            const i = { id: crypto.randomUUID(), from: uid, to: p_friend, motor: p_motor, status: 'ceka', at: now(), seen: now(), preparing: 0 };
            invites.push(i);
            return { stav: 'ceka', id: i.id };
        },
        duel_invite_cancel: (uid, { p_id }) => { const i = invites.find(x => x.id === p_id && x.from === uid && x.status === 'ceka'); if (i) i.status = 'zrusena'; return null; },
        duel_invite_answer: (uid, { p_id, p_answer, p_motor }) => {
            tidy(uid);
            const i = invites.find(x => x.id === p_id && x.to === uid);
            if (i && i.status === 'prijata') return { stav: 'hra', hra: i.game };
            if (!i || !alive(i)) fail('pryc', 'Pozvánka už neplatí.');
            if (p_answer === 'ne') { i.status = 'odmitnuta'; return { stav: 'odmitnuta' }; }
            check(uid, true);
            if (p_answer === 'pripravuje') { i.preparing = i.preparing || now(); return { stav: 'ceka' }; }
            if (activeGame(uid)) fail('hra', 'Nejdřív dohraj rozehranou hru.');
            if (activeGame(i.from)) fail('pryc', 'Tvůj přítel už hraje s někým jiným.');
            if (p_motor !== i.motor) fail('verze', versions(p_motor, i.motor) === 'jeho_stara' ? 'Čeká se, až si tvůj přítel aktualizuje aplikaci.' : 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.');
            ready(uid, p_motor);
            i.status = 'prijata';
            i.game = make(i.from, uid, i.motor).id;
            return { stav: 'hra', hra: i.game };
        },
        duel_pulse: (uid, { p_game, p_ver = 0, p_device = null, p_take = false, p_background = false }) => {
            const g = games.get(p_game);
            if (!g) return { stav: 'neni' };
            const side = g.players.findIndex(p => p.uid === uid);
            if (side < 0) no();
            const me = g.players[side];
            if (p_device && me.device && me.device !== p_device && !p_take) return { stav: g.status, ver: g.ver, jinde: true, pristi: settings.ptej.pozadi };
            me.seen = now();
            me.device = p_device || me.device;
            g.events = g.events.filter(e => e.side !== side || e.ver > p_ver);
            const out = { stav: g.status, ver: g.ver, strana: side, jinde: false, pristi: p_background ? settings.ptej.pozadi : g.status === 'hraje' && g.turn === side ? settings.ptej.tah : settings.ptej.ceka };
            if (g.status === 'ceka') return { ...out, potvrdit: !me.ok, do: Math.max(0, g.until - now()) };
            if (g.ver > p_ver) {
                let list = g.events.filter(e => e.side === side).map(e => ({ ver: e.ver, stari: Math.max(0, now() - e.at), m: e.msg }));
                const skok = p_ver === 0 || list.length !== g.ver - p_ver;
                if (skok) list = me.view ? [{ ver: me.view.ver, stari: Math.max(0, now() - g.changed), m: me.view }] : [];
                Object.assign(out, { zpravy: list, skok });
            }
            if (g.status === 'hraje') Object.assign(out, { pozde: now() > g.deadline + 3000, ticho: Math.max(0, now() - g.players[1 - side].seen) });
            else if (['konec', 'zrusena'].includes(g.status)) Object.assign(out, { vysledek: result(g, side), odveta: g.status === 'konec' ? again(g, side) : null });
            return out;
        },
        duel_claim: (uid, { p_game }) => {
            const g = games.get(p_game);
            const side = g ? g.players.findIndex(p => p.uid === uid) : -1;
            if (side < 0) no();
            if (!['konec', 'zrusena'].includes(g.status)) throw Object.assign(new Error('Hra ještě neskončila.'), { code: '22023' });
            const fresh = !g.players[side].claimed;
            g.players[side].claimed = true;
            return { ...result(g, side), claimed_now: fresh };
        },
        duel_league: (uid, { p_player }) => {
            const x = rated(p_player || uid);
            const n = (outcome) => x.games.filter(r => r.outcome === outcome).length;
            return { rating: x.rating, liga: Rating.leagueFor(x.rating).id, her: x.games.length, vyhry: n('win'), prohry: n('loss'), remizy: n('draw'), month: month(), best: null,
                seasons: x.games.length ? [{ month: month(), league: Rating.leagueFor(x.peak).id, peak: x.peak, games: x.games.length, finished: false }] : [] };
        },
        duel_rematch: (uid, { p_game }) => {
            check(uid);
            const g = games.get(p_game);
            const side = g ? g.players.findIndex(p => p.uid === uid) : -1;
            if (side < 0) no();
            if (g.next) return again(g, side);
            if (g.status !== 'konec' || g.ended < now() - 60000 || g.players.some(p => activeGame(p.uid))) fail('pryc', 'Na odvetu už je pozdě.');
            g.players[side].again = true;
            if (g.players[1 - side].again) g.next = make(g.players[0].uid, g.players[1].uid, g.motor, { setups: g.players.map(p => p.setup), first: 1 - g.first }).id;
            return again(g, side);
        }
    };
    const run = async (table, name, ...args) => { if (!table[name]) throw Object.assign(new Error(`Funkce ${name} v testovací databázi není`), { code: 'PGRST202' }); return jsonb(table[name](...args.map(a => (a && typeof a === 'object' ? JSON.parse(JSON.stringify(a)) : a)))); };
    return {
        clock, games, invites, offers, queue, settings, now, rated,
        rpc: (name, args = {}) => run(service, name, args),
        as: (uid, name, args = {}) => (uid ? run(player, name, uid, args) : Promise.resolve().then(() => no('Přihlas se.'))),
        setup: () => {}, drop: () => {},
        player: (uid, name, nest = null, look = {}) => { people.set(uid, { name, nest, avatar: '🦊', color: 'emerald', ...look }); },
        nest: (uid, nest) => { people.get(uid).nest = nest; },
        friends: (a, b) => { pairs.push([a, b]); },
        set: (key, value) => { settings[key] = value; }
    };
};
module.exports = { open };
