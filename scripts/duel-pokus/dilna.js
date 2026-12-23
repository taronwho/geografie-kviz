// Rozdělí hry na všechna jádra (JADRA = kolik vláken). duels([{ a, b, n, … }]) a cards({ how, n, … }) vrací hotové součty
'use strict';
const { Worker, isMainThread, parentPort } = require('worker_threads');
const os = require('os');
const Arena = require('./arena.js');

if (!isMainThread) {
    parentPort.on('message', ({ id, kind, task }) => {
        try { parentPort.postMessage({ id, out: kind === 'karty' ? Arena.runCards(task) : Arena.runDuel(task) }); } catch (e) { parentPort.postMessage({ id, error: String(e && e.stack || e) }); }
    });
}
const CORES = Number(process.env.JADRA) || os.cpus().length;
let workers = null;
let queue = [];
const waiting = new Map();
let nextId = 0;
const feed = (w) => { const job = queue.shift(); w.busy = Boolean(job); if (job) w.postMessage(job); };
const start = () => {
    workers = Array.from({ length: CORES }, () => {
        const w = new Worker(__filename);
        w.on('message', ({ id, out, error }) => { const { resolve, reject } = waiting.get(id); waiting.delete(id); feed(w); if (error) reject(new Error(error)); else resolve(out); });
        w.on('error', (e) => { console.error(e); process.exit(1); });
        w.busy = false;
        return w;
    });
};
const run = (kind, task) => new Promise((resolve, reject) => {
    if (!workers) start();
    const id = ++nextId;
    waiting.set(id, { resolve, reject });
    queue.push({ id, kind, task });
    const free = workers.find(w => !w.busy);
    if (free) feed(free);
});
const split = (n, size) => Array.from({ length: Math.ceil(n / size) }, (_, i) => [i * size, Math.min(n, (i + 1) * size)]);
const side = (x) => { if (typeof x !== 'string') return x; const [how, deck = 'bezne'] = x.split('/'); return { how, deck }; };
// decks = pojmenované balíčky navíc ({ jméno: { ids, prio } }), sides jako 'silny/bezne' nebo { how, deck, opt }
const duel = async (a, b, n, { decks = {}, chunk = 20, ...rest } = {}) => {
    const pair = [a, b].map(side).map(x => ({ ...x, deck: (typeof x.deck === 'string' && decks[x.deck]) || x.deck }));
    const parts = await Promise.all(split(n, chunk).map(([from, to]) => run('hry', { a: pair[0], b: pair[1], from, to, ...rest })));
    return Arena.stats(Arena.merge(parts));
};
const cards = async (how, n, rest = {}) => Arena.mergeCards(await Promise.all(split(n, 100).map(([from, to]) => run('karty', { how, from, to, ...rest }))));
const stop = () => { if (workers) for (const w of workers) w.terminate(); workers = null; };

// Nejlepší balíček z běžných a vzácných druhů (nebo podle pool) podle síly druhů pro daný způsob hry
const { K } = Arena;
const BV = (id) => ['B', 'V'].includes(K.SPECIES[id].t);
const best = (power, pool = BV) => ({ ids: K.SPECIES_IDS.filter(pool).sort((x, y) => (power[y] || 0) - (power[x] || 0)).slice(0, 12), prio: Object.keys(K.OTHERS).sort((x, y) => (power[y] || 0) - (power[x] || 0)) });
module.exports = { ...Arena, duel, cards, best, BV, stop, CORES };
