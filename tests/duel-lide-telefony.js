// Dva telefony (duel-lide.js) se skutečnou logikou serveru nad databází v paměti (není to test): společné pro tests/duel-lide.test.js
// a tests/duel-lide-michani.test.js. Čas i síť řídí test.
'use strict';
const assert = require('node:assert/strict');
const L = require('./duel-lide-db.js');
const Pamet = require('./duel-lide-pamet.js');
const Lide = require('../duel-lide.js');

const { id } = L;
const built = L.build();
const MOTOR = built.motor.otisk;
const [A, B] = [id(1), id(2)];
const plain = (x) => JSON.parse(JSON.stringify(x));
const breathe = async () => { for (let i = 0; i < 6; i++) await new Promise(done => setImmediate(done)); };

// Dva telefony a server. Každý telefon má vlastní síť: net(co, body) před odesláním řekne { tam, zpet (ms), ztrata: 'tam' | 'zpet' | 'chyba' }
// bundles = balíky, na kterých hra běží (třeba starší karty, než má telefon)
const world = async ({ nests = { [A]: L.playerNest(), [B]: null }, more = {}, bundles = built } = {}) => {
    const motor = bundles.motor.otisk;
    const db = Pamet.open();
    db.player(A, 'Karel', nests[A]); db.player(B, 'Jana', nests[B]);
    db.friends(A, B);
    db.set('pristup', 'vsichni');
    const server = await L.serve(db, L.pagesOf(bundles), more);
    let timers = [], n = 0;
    const later = (fn, ms) => { timers.push({ id: (n += 1), at: db.clock.t + Math.max(0, ms), fn }); return n; };
    const cancel = (timer) => { timers = timers.filter(t => t.id !== timer); };
    // Posune čas a cestou spustí, co má přijít na řadu
    const run = async (ms, until = () => false) => {
        const end = db.clock.t + ms;
        await breathe();
        while (!until()) {
            const next = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
            if (!next) { db.clock.t = Math.max(db.clock.t, end); return; }
            cancel(next.id);
            db.clock.t = Math.max(db.clock.t, next.at);
            next.fn();
            await breathe();
        }
    };
    const phone = (uid) => {
        const p = { uid, net: () => ({}), sent: [], gone: null, fixes: [], links: [], news: 0, keys: 0 };
        const via = (co, body, go) => new Promise((resolve, reject) => {
            const { tam = 40, zpet = 40, ztrata = '' } = p.net(co, body) || {};
            p.sent.push({ co, body: plain(body || {}), at: db.clock.t });
            if (ztrata === 'chyba') { later(() => reject(new Error('síť')), tam); return; }
            if (ztrata === 'tam') return;
            later(() => { go().then(r => { if (ztrata !== 'zpet') later(() => resolve(r === undefined ? null : plain(r)), zpet); }, e => later(() => reject(Object.assign(new Error(e.message), { kod: e.details || 'server', status: e.code === 'PGRST202' ? 404 : 400 })), zpet)); }, tam);
        });
        p.call = (body) => via(body.co, body, () => server.post(uid, plain(body)));
        p.rpc = (name, args) => via(name, args, () => db.as(uid, name, args));
        p.env = (hra) => ({
            id: hra, device: `telefon-${uid.slice(-1)}`, call: p.call, rpc: p.rpc, now: () => db.clock.t, later, cancel, key: () => `klic-${uid.slice(-1)}-${(p.keys += 1)}`,
            onNews: () => { p.news += 1; }, onFix: (x) => p.fixes.push(x), onLink: (ok) => p.links.push(ok), onGone: (kod, text) => { p.gone = { kod, text }; }
        });
        p.lobby = (extra = {}) => Lide.createLobby({ rpc: p.rpc, call: p.call, motor, priprava: bundles.priprava.otisk, later, cancel, now: () => db.clock.t, saveNest: async () => true, ...extra });
        p.play = (hra) => { p.game = Lide.createGame(p.env(hra)); return p.game; };
        p.tahy = () => p.sent.filter(x => x.co === 'tah');
        return p;
    };
    // Slib, který čeká na síť: čas běží, dokud neskončí
    const wait = async (promise, ms = 60000) => { let done = false, out, bad; promise.then(x => { done = true; out = x; }, e => { done = true; bad = e; }); await run(ms, () => done); if (bad) throw bad; assert.ok(done, 'odpověď nepřišla včas'); return out; };
    const phones = [phone(A), phone(B)];
    const start = async () => {
        for (const p of phones) assert.deepEqual(await L.prepare(db, server, p.uid, nests[p.uid], motor), { ok: true });
        const { id: invite } = await db.as(A, 'duel_invite', { p_friend: B, p_motor: motor });
        const { hra } = await db.as(B, 'duel_invite_answer', { p_id: invite, p_answer: 'ano', p_motor: motor });
        for (const p of phones) { const r = await wait(p.play(hra).enter()); assert.equal(r.stav, 'hraje'); }
        return hra;
    };
    const truth = (hra, side) => L.Server.create().look(db.games.get(hra).state, side, db.clock.t).view;
    return { db, server, phones, run, wait, start, truth, later, cancel };
};

module.exports = { built, MOTOR, A, B, plain, breathe, world };
