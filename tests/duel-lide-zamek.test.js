// Karetní duel proti lidem: obrazovka hry nesmí zůstat stát (docs/sovicka/98-duel-proti-lidem.md, 98.29). Zkouška 24. 12. 2026: hráči došel čas
// na karty, plocha se zamkla a zpráva ze serveru se už neukázala, protože ovladač se zámkem nic nedělá.
const test = require('node:test');
const assert = require('node:assert/strict');

const quiet = { hidden: false, addEventListener() {}, removeEventListener() {} };
global.document = quiet;
global.window = quiet;
const HraUi = require('../duel-lide-hra-ui.js');

const state = (cur, turn, phase = 'main') => ({ turn, phase, cur, win: null, p: [{ mul: true, hand: [], hero: {} }, { mul: true, hand: [], hero: {} }] });
const settled = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

// Ovladač jako v duel-ui.js: busy = zámek i přehrávání, step se zámkem hned skončí. crash = přehrávání spadne
const world = (t, { left = 1000, crash = false } = {}) => {
    t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1e6 });
    const now = () => Date.now();
    const queue = [];
    const w = { busy: false, st: state(0, 5), shown: [], fixes: 0, held: false, steps: 0 };
    w.game = {
        clock: { faze: 'main', moje: true, until: now() + left, end: now() + left, ms: left, celkem: left }, over: null, q: null, quiet: null, link: true, view: w.st,
        waiting: () => queue.length > 0, startClock: () => w.game.clock, hold: (on) => { w.held = on; }, close() {}, wake() {},
        take: () => { const msg = queue.shift(); w.game.clock = msg.clock; w.game.view = msg.view; return msg; }
    };
    w.ui = HraUi.create({ game: w.game, name: 'Jana', avatar: '', now, speed: () => 1, sound() {}, vibrate() {}, remember() {}, closed() {}, gone() {} });
    w.step = () => { w.steps += 1; if (w.busy) return; w.ui.step(); };
    w.ui.attach({
        root: () => ({ querySelector: () => null, clientHeight: 600 }), busy: () => w.busy, state: () => w.st, set: (st) => { w.st = st; }, lock: (on) => { w.busy = on; }, step: w.step,
        play: async (steps, { view, jump }) => { w.busy = true; if (crash && !jump) throw new Error('přehrávání spadlo'); await Promise.resolve(); w.st = view; w.shown.push(view.turn); w.busy = false; return true; },
        fix: () => { w.fixes += 1; w.step(); }, dropQuestion() {}, skip() {}, say() {}, hush() {}, live() {}, modal: () => null, swapDone() {}, setHtml: () => false
    });
    t.after(() => w.ui.close());
    w.step();
    w.send = (cur, turn) => { queue.push({ view: state(cur, turn), steps: [{ events: [{ type: 'end' }], state: state(cur, turn) }], q: null, over: null, clock: { faze: 'main', moje: cur === 0, until: now() + 60000, end: now() + 60000, ms: 60000 } }); };
    w.tick = async (ms) => { t.mock.timers.tick(ms); await settled(); };
    return w;
};

test('duel proti lidem: po konci času se plocha zamkne a zpráva ze serveru ji zase odemkne', async (t) => {
    const w = world(t);
    await w.tick(1250);
    assert.equal(w.busy, true, 'po konci času se už nehraje');
    w.send(1, 6);
    w.ui.news();
    await settled();
    assert.deepEqual([w.shown, w.st.turn, w.busy, w.held], [[6], 6, false, false], 'je vidět tah soupeře');
    w.send(0, 7);
    w.ui.news();
    await settled();
    assert.deepEqual([w.shown, w.st.cur, w.busy], [[6, 7], 0, false], 'a pak zase vlastní tah');
});

test('duel proti lidem: poslední karta dorazila pozdě, server poslal hotový stav a zámek se uvolní', async (t) => {
    const w = world(t);
    await w.tick(1250);
    w.game.clock = { faze: 'topic', moje: false, until: 9e9, ms: 10000 };
    w.ui.fix({ state: state(1, 6, 'topic'), text: '' });
    assert.deepEqual([w.busy, w.st.turn, w.fixes], [false, 6, 1]);
    // Server dal hráči čas navíc: smí hrát dál
    const more = world((t.mock.timers.reset(), t));
    await more.tick(1250);
    assert.equal(more.busy, true);
    more.game.clock = { ...more.game.clock, until: Date.now() + 20000, end: Date.now() + 20000 };
    await more.tick(250);
    assert.equal(more.busy, false);
});

test('duel proti lidem: zpráva, o které se obrazovka nedozvěděla, se ukáže sama a zaseknuté přehrávání hru nezastaví', async (t) => {
    const w = world(t, { left: 60000 });
    w.send(1, 6);
    await w.tick(250);
    assert.deepEqual(w.shown, [6], 'pojistka se ptá sama');
    // Ovladač zůstal zamčený po chybě: nejdéle po 15 sekundách se zpráva ukáže
    w.busy = true;
    w.send(0, 7);
    w.ui.news();
    for (let i = 0; i < 40; i++) await w.tick(250);
    assert.deepEqual(w.shown, [6], 'běžné přehrávání nic nepřeruší');
    for (let i = 0; i < 24; i++) await w.tick(250);
    assert.deepEqual([w.shown, w.busy], [[6, 7], false]);
});

test('duel proti lidem: chyba při přehrávání tahu ukáže hotový stav a hra jede dál', async (t) => {
    t.mock.method(console, 'error', () => {});
    const w = world(t, { left: 60000, crash: true });
    w.send(1, 6);
    w.ui.news();
    await settled();
    assert.deepEqual([w.shown, w.st.turn, w.busy, w.held], [[6], 6, false, false]);
    assert.equal(console.error.mock.callCount(), 1);
});

test('Kdo na tahu jen přemýšlí, není odpojený: hláška přijde až po delší době, než jak často se telefony ptají', () => {
    const sql = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
    const ask = JSON.parse(sql.match(/\('ptej', '(\{[^']+\})'/)[1]);
    assert.ok(ask.tah > 0 && ask.ceka > 0);
    assert.ok(HraUi.SILENT >= ask.tah + ask.ceka + 3000, `${HraUi.SILENT} proti ${JSON.stringify(ask)}`);
});
